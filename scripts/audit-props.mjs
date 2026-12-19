#!/usr/bin/env node
/**
 * Boolean-prop audit — every boolean `@Prop()` is named the way the platform names booleans.
 *
 * A boolean prop is a bare word or phrase, as HTML and ARIA spell theirs: `disabled`, `open`,
 * `multiple`, `loop`, `loading`, `closeOnEscape`. It carries no `is` / `should` / `has` prefix,
 * and its default twin none either (`defaultCollapsed`, never `defaultIsCollapsed`): a
 * light-DOM component's props are its attributes, and `is-loading` reads oddly next to a
 * native `disabled`.
 *
 * Where HTML or ARIA already has the name, the prop is spelled as the platform spells the
 * attribute: `readonly`, `autoplay`, `autofocus`, not the DOM property's camel case
 * (`readOnly`, `autoPlay`, `autoFocus`). `NEAR_MISSES` below is the short list of spellings
 * refused for that reason, each with the name to use.
 *
 * What it checks, per component `.tsx` under `packages/core/src/components` (specs, e2e and
 * stories skipped): every property with a `@Prop()` decorator typed `boolean` (alone, or with
 * `undefined` / `null`), or untyped with a `true` / `false` initialiser,
 *   - does not start with `is` / `should` / `has` + an upper-case letter,
 *   - does not start with `defaultIs` / `defaultShould` / `defaultHas` + an upper-case letter,
 *   - does not start with `auto` + an upper-case letter: the platform writes its `auto…`
 *     booleans as one word (`autoplay`, `autofocus`), so `autoStart` is `autostart`,
 *   - is not one of `NEAR_MISSES`.
 * An `@internal` prop a parent component writes (its name starts with `_`: `_last`) is checked
 * by the same rule after the underscore, so `_isLast` is refused as `_last`.
 *
 * Usage: `pnpm audit:props`. Exit 1 when anything is reported, so it can gate CI.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const COMPONENTS = join(ROOT, 'packages/core/src/components');

/**
 * Names the rule refuses that a component keeps anyway. Empty, and meant to stay so. To add
 * one, key it `'<tag>.<prop>'` and give the reason as the value, with who decided and when:
 *
 *   'empty-tortilla-example.hasPopup': 'mirrors aria-haspopup (maintainers, 2026-12-01)',
 *
 * An entry that matches no refused prop (the prop is gone or renamed) is reported: remove it.
 */
const EXCEPTIONS = {};

const PREFIXED = /^(?:is|should|has)(?=[A-Z])/;
const PREFIXED_TWIN = /^default(?:Is|Should|Has)(?=[A-Z])/;
/** `autoStart` → `autostart`: the word after `auto` joins it, lower-case, as in `autoplay`. */
const AUTO_WORD = /^auto([A-Z][a-z0-9]*)/;

/**
 * Platform names spelled another way: the refused spelling → the attribute as HTML or ARIA
 * writes it. Short on purpose — the obvious ones only; the prefix rule catches the rest.
 */
const NEAR_MISSES = {
  readOnly: 'readonly',
  noValidate: 'novalidate',
  isOpen: 'open',
  isDisabled: 'disabled',
  isChecked: 'checked',
  isSelected: 'selected',
  isRequired: 'required',
  isReadOnly: 'readonly',
  isHidden: 'hidden',
};

const lowerFirst = (s) => s[0].toLowerCase() + s.slice(1);

/** The name to use instead of a refused `name`, or null when `name` is fine. */
const better = (name) => {
  if (name.startsWith('_')) {
    const use = better(name.slice(1));
    return use && `_${use}`;
  }
  if (NEAR_MISSES[name]) return NEAR_MISSES[name];
  if (AUTO_WORD.test(name)) return name.replace(AUTO_WORD, (_, w) => `auto${w.toLowerCase()}`);
  if (PREFIXED.test(name)) return lowerFirst(name.replace(PREFIXED, ''));
  if (PREFIXED_TWIN.test(name)) return `default${name.replace(PREFIXED_TWIN, '')}`;
  return null;
};

const walk = (dir, out = []) => {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) walk(full, out);
    else if (entry.endsWith('.tsx') && !/\.(spec|e2e|stories)\.tsx$/.test(entry)) out.push(full);
  }
  return out;
};

/** `boolean`, `boolean | undefined`, `boolean | null` … — a union of nothing else. */
const isBooleanType = (node) => {
  if (!node) return false;
  if (node.kind === ts.SyntaxKind.BooleanKeyword) return true;
  if (ts.isParenthesizedTypeNode(node)) return isBooleanType(node.type);
  if (ts.isUnionTypeNode(node)) {
    let sawBoolean = false;
    for (const t of node.types) {
      if (t.kind === ts.SyntaxKind.BooleanKeyword) sawBoolean = true;
      else if (
        ts.isLiteralTypeNode(t) &&
        (t.literal.kind === ts.SyntaxKind.TrueKeyword ||
          t.literal.kind === ts.SyntaxKind.FalseKeyword)
      )
        sawBoolean = true;
      else if (t.kind === ts.SyntaxKind.UndefinedKeyword) continue;
      else if (ts.isLiteralTypeNode(t) && t.literal.kind === ts.SyntaxKind.NullKeyword) continue;
      else return false;
    }
    return sawBoolean;
  }
  return false;
};

const isPropDecorator = (d) => {
  const e = d.expression;
  return ts.isCallExpression(e) && ts.isIdentifier(e.expression) && e.expression.text === 'Prop';
};

const findings = [];
const usedExceptions = new Set();
let components = 0;
let booleans = 0;
let internal = 0;

for (const file of walk(COMPONENTS)) {
  const src = readFileSync(file, 'utf8');
  const tag = src.match(/tag:\s*'(empty-tortilla-[a-z0-9-]+)'/)?.[1];
  if (!tag) continue;
  components++;
  const sf = ts.createSourceFile(file, src, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const visit = (node) => {
    if (ts.isPropertyDeclaration(node)) {
      const decorators = ts.canHaveDecorators(node) ? (ts.getDecorators(node) ?? []) : [];
      if (decorators.some(isPropDecorator) && ts.isIdentifier(node.name)) {
        const init = node.initializer;
        const boolean =
          isBooleanType(node.type) ||
          (!node.type &&
            init &&
            (init.kind === ts.SyntaxKind.TrueKeyword || init.kind === ts.SyntaxKind.FalseKeyword));
        const name = node.name.text;
        if (boolean) {
          if (name.startsWith('_')) internal++;
          else booleans++;
          const use = better(name);
          const key = `${tag}.${name}`;
          if (use && key in EXCEPTIONS) usedExceptions.add(key);
          else if (use) {
            const { line } = sf.getLineAndCharacterOfPosition(node.name.getStart(sf));
            findings.push(`${relative(ROOT, file)}:${line + 1}  ${key}  →  ${use}`);
          }
        }
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
}

for (const key of Object.keys(EXCEPTIONS))
  if (!usedExceptions.has(key))
    findings.push(
      `scripts/audit-props.mjs  EXCEPTIONS['${key}'] matches no refused prop: remove it`,
    );

if (findings.length) {
  console.error(
    `props audit: ${findings.length} boolean prop(s) not named the way the platform names booleans:\n`,
  );
  for (const f of findings) console.error(`  ${f}`);
  console.error(
    '\nA boolean prop is a bare word or phrase (`loading`, `open`, `closeOnEscape`): no is / should / ' +
      'has prefix, no `defaultIs…` twin, and a name HTML or ARIA already has is spelled as its ' +
      'attribute (`readonly`, `autoplay`). Rename it and every caller; a name that has to stay ' +
      'needs a reason in EXCEPTIONS (scripts/audit-props.mjs).',
  );
  process.exit(1);
}
console.log(
  `props audit: ${booleans} boolean props across ${components} components, none prefixed ` +
    `is/should/has and none misspelling a platform name (plus ${internal} internal \`_\` props, ` +
    `${Object.keys(EXCEPTIONS).length} exceptions)`,
);
