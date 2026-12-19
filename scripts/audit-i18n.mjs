#!/usr/bin/env node
/**
 * i18n audit — finds user-visible English baked into a component with no way to override it.
 *
 * A headless library ships behaviour, not copy. Every string a user can read or hear has to be
 * a prop, or a consumer outside the English-speaking world simply cannot use that component:
 * unlike CSS, there is no hook to override a literal in the render.
 *
 * What counts as user-visible:
 *   - `aria-label` / `aria-description` / `title` / `placeholder` written as a literal in JSX
 *   - a bare text node in JSX that is prose rather than punctuation or a symbol
 *   - an expression that evaluates to prose: a template literal, a ternary of two literals, or
 *     JSX text mixed with `{…}` (the "expression tier", see `scanExpressions`)
 *
 *   - a NUMBER shown raw: `String(n)`, `.toString()`, `.toFixed()` or an arithmetic template
 *     landing in JSX text, in `aria-valuetext`/`aria-label`/`title`/`placeholder`, or in the
 *     values of a `fillTemplate()` call — every number a component shows goes through
 *     `Intl.NumberFormat` (`utils/number-format.ts`), so a raw one is the numeric form of a
 *     hard-coded string (the "number tier", see `scanNumbers`; 2026-09-26)
 *
 *   - a NUMBER-TYPED expression rendered as is: `{count}`, `{items.length}`, `{date.getDate()}`
 *     in JSX text or a spoken attribute, a number inside a template literal or a `+`
 *     concatenation there, or a number-typed `fillTemplate()` value. The regex tiers cannot tell
 *     `{count}` from `{label}`; the type checker can (the "type tier", see `scanTypes`;
 *     2026-10-04). A deliberate raw number carries a `i18n-raw-number: <reason>` comment on the
 *     line before it.
 *
 * What it cannot see, so keep reading renders by hand: a single word (`'Yes'`), a literal passed
 * as a plain function argument, prose starting with a glyph (`'‹ Prev'`), and a number that is
 * converted into a string variable first and rendered later.
 *
 * Both are reported only when the literal is NOT itself the fallback of a prop, since
 * `{this.closeLabel ?? 'Close'}` is overridable and therefore fine.
 *
 * JSDoc blocks are stripped first: nearly every component's doc comment contains an example
 * with `placeholder="Select a location"`, and counting those buries the real findings — the
 * same false-positive class that inflated `audit:parts` before it excluded them.
 *
 * Usage:
 *   pnpm audit:i18n            # report components with unreachable copy
 *   pnpm audit:i18n --all      # also list the prose props that ARE overridable
 */

import { readFileSync } from 'fs';
import { join, dirname, basename } from 'path';
import { fileURLToPath } from 'url';
import { readdirSync, statSync } from 'fs';
import ts from 'typescript';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const COMPONENTS = join(ROOT, 'packages/core/src/components');
const showAll = process.argv.includes('--all');

function walk(dir) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else if (entry.endsWith('.tsx')) out.push(full);
  }
  return out;
}

/** Removes block and line comments so JSDoc examples are not mistaken for rendered markup. */
const stripComments = (src) => src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

const ATTRS = ['aria-label', 'aria-description', 'aria-placeholder', 'title', 'placeholder'];
const attrRe = new RegExp(`(${ATTRS.join('|')})=["']([^"'{}]{3,80})["']`, 'g');
// Prose text nodes: `>Some words<`. Must contain a space — a single capitalised word between
// angle brackets is far more often a TypeScript generic (`Promise<T>`, `EventEmitter<void>`)
// than rendered copy, and counting those was the first false-positive class this script hit.
const textRe = />\s*([A-Z][A-Za-z]*[ ][A-Za-z ,.'’-]{1,60})\s*</g;

// Tier 2 — expressions. Copy is just as unreachable when it is not a literal attribute or a
// bare text node: a template literal (`Slide ${i} of ${n}`), a ternary of two literals
// (`? 'Pause autoplay' : 'Start autoplay'`), or JSX text mixed with `{…}` (`Page {n} of {m}`).
// The first sweep of this script missed fourteen strings of those shapes.
// A candidate counts as prose when, with every `${…}`/`{…}` collapsed to a placeholder, it still
// holds a real word next to another word or a placeholder. Markup (`<`, `="`, URLs) and
// developer-facing text (an `Error(`, a `console.` call) are skipped; a `?? '…'` prop fallback is
// not a ternary, and `?? \`…\`` is likewise left alone.
const collapse = (s) => s.replace(/\$\{[^}]*\}/g, ' X ').replace(/\{[^}]*\}/g, ' X ');
// A "word" is three or more letters, or one of the short function words prose is built from —
// so a CSS unit (`px`) or a tag (`svg`) beside a placeholder does not read as a sentence.
const WORD = '(?:[A-Za-z]{3,}|of|to|in|on|at|by|or|an|is|no|up|as)';
const proseRe = new RegExp(`\\b${WORD}\\s+(?:${WORD}|X)\\b|\\bX\\s+${WORD}\\b`);
const cssFnRe =
  /\b(?:linear-gradient|radial-gradient|translate[XYZ]?|rotate|scale|blur|calc|var|url|rgba?|hsla?)\(/;
const looksLikeProse = (s) =>
  !/[<]|="|:\/\//.test(s) && !cssFnRe.test(s) && proseRe.test(collapse(s));
// Developer-facing text (an Error, a console message, an event payload) within the statement.
const devFacing = (before) => /console\.|Error\(|warn\(|\.emit\(/.test(before);
// A prop fallback: `this.label ?? '…'` (or a template/ternary inside one), whether the `??`
// sits on the same line or closes the previous one.
const isFallback = (line, column, before) =>
  line.slice(0, column).includes('??') || /\?\?\s*\(?\s*$/.test(before.trimEnd());
// JSX text that is one `{expression}` is not text — the template and ternary tiers read it.
const isSingleExpression = (value) => {
  if (!value.startsWith('{') || !value.endsWith('}')) return false;
  let depth = 0;
  for (let i = 0; i < value.length; i += 1) {
    if (value[i] === '{') depth += 1;
    else if (value[i] === '}') {
      depth -= 1;
      if (depth === 0 && i < value.length - 1) return false;
    }
  }
  return depth === 0;
};
const templateRe = /`([^`]*)`/g;
const ternaryRe = /(?<![?])\?\s*'([^']{3,80})'\s*:\s*'([^']{0,80})'/g;
const jsxTextExprRe = />([^<>]*\{[^<>]*\}[^<>]*)</g;

// Tier 3 — numbers. A raw conversion (`String(n)`, `.toString()`, `.toFixed(1)`) or an
// arithmetic template (`${i + 1} of ${n}`) is fine in an id, a form value, a style or an ARIA
// number (`aria-valuenow` must be a plain number), and wrong wherever a person reads it: JSX
// text, the spoken attributes, or the values handed to `fillTemplate()`. `formatNumber()` /
// `toLocaleString()` in the same expression clears it.
const numberConversionRe =
  /\bString\((?:[^()]|\([^()]*\))*\)|\.toString\(\)|\.toFixed\(\d*\)|\$\{(?:[^{}]|\{[^{}]*\})*(?:Math\.(?:round|floor|ceil|trunc|abs|max|min)\(|[+\-*/]\s*\d|\d\s*[+\-*/]|\.length\b|\b(?:count|total|index|page|percent|remaining|elapsed)\b)(?:[^{}]|\{[^{}]*\})*\}/g;
// Values of a `fillTemplate(template, { key: expr })` call: a plain numeric expression.
const templateValuesRe = /fillTemplate\(\s*[^,]+,\s*\{([^}]*)\}/g;
const numericExprRe =
  /(?:[+\-*/]\s*\d|\d\s*[+\-*/]|\.length\b|Math\.\w+\(|\b(?:count|total|index|page|percent|remaining|elapsed|position|size)\b)/;
const formatted = (expr) => /formatNumber\(|formatBytes\(|toLocaleString\(|Intl\./.test(expr);
const VISIBLE_ATTRS =
  /^(?:aria-valuetext|aria-label|aria-description|aria-placeholder|title|placeholder|alt)$/;
// Where a raw number is expected: the nearest unclosed JSX attribute before the match.
const enclosingAttr = (before) => {
  const m = /[\s(]([\w:-]+)=\{(?:[^{}]|\{(?:[^{}]|\{[^{}]*\})*\})*$/.exec(before);
  return m ? m[1] : undefined;
};
// JSX text, not an arrow function body: `>{` and `> {` after a tag, never `=> {`.
// (A statement — `;` — between the `{` and the match means a function body, not JSX.)
const inJsxText = (before) => /(?<![=-])>\s*\{(?:[^{};]|\{[^{}]*\})*$/.test(before);
// `String(x)` of something that is text already (a header, a key, a label) is not a number.
const stringish = (expr) =>
  /\bString\(\s*[\w.]*(?:header|key|label|name|text|title|id|value\b)/i.test(expr);
const inTemplateValues = (before) => /fillTemplate\((?:[^()]|\([^()]*\))*\{[^}]*$/.test(before);

const findings = [];
const overridable = [];

function scanNumbers(src, name) {
  for (const m of src.matchAll(numberConversionRe)) {
    if (formatted(m[0]) || stringish(m[0])) continue;
    const before = src.slice(Math.max(0, m.index - 400), m.index);
    if (devFacing(before)) continue;
    const attr = enclosingAttr(before);
    let where;
    if (attr) {
      if (!VISIBLE_ATTRS.test(attr)) continue;
      where = attr;
    } else if (inJsxText(before)) where = 'jsx-text';
    else if (inTemplateValues(before)) where = 'template-values';
    else continue;
    findings.push({ name, kind: 'number:' + where, value: m[0] });
  }
  for (const m of src.matchAll(templateValuesRe)) {
    for (const pair of m[1].split(',')) {
      const [key, ...rest] = pair.split(':');
      const expr = rest.join(':').trim();
      if (!expr || !numericExprRe.test(expr) || formatted(expr)) continue;
      // `String(…)` values were reported by the first loop.
      if (/\bString\(|\.toString\(|\.toFixed\(/.test(expr)) continue;
      findings.push({ name, kind: 'number:template-values', value: `${key.trim()}: ${expr}` });
    }
  }
}

// Tier 4 — types. The number tier above sees conversions (`String(n)`) and arithmetic, never a
// plain `{count}`: to a regex that is the same as `{label}`. The type checker is not fooled. One
// program over the component sources (under a second); every JSX expression in text or a spoken
// attribute, and every `fillTemplate()` value, whose type includes `number` is a raw number —
// unless it goes through a formatter, or is a consumer's own render result (`renderProp`, `_rp`),
// which is theirs to format.
const typeFindings = new Map();
const isNumberType = (t) =>
  t.isUnion()
    ? t.types.some(isNumberType)
    : Boolean(t.flags & (ts.TypeFlags.NumberLike | ts.TypeFlags.BigIntLike));
const passThrough = (expr, sf) => /\b(?:renderProp|_rp)\(/.test(expr.getText(sf));
// `// i18n-raw-number: <reason>` (or `{/* … */}` in JSX) within the two lines above.
const exempted = (node, sf) => {
  const { line } = sf.getLineAndCharacterOfPosition(node.getStart(sf));
  const from = sf.getPositionOfLineAndCharacter(Math.max(0, line - 2), 0);
  return /i18n-raw-number:\s*\S/.test(sf.text.slice(from, node.getStart(sf)));
};

function scanTypes() {
  const configPath = join(ROOT, 'packages/core/tsconfig.json');
  const config = ts.getParsedCommandLineOfConfigFile(
    configPath,
    {},
    {
      ...ts.sys,
      onUnRecoverableConfigFileDiagnostic: () => {},
    },
  );
  const files = config.fileNames.filter((f) => f.startsWith(COMPONENTS) && f.endsWith('.tsx'));
  const program = ts.createProgram(files, config.options);
  const checker = program.getTypeChecker();
  const numeric = (expr) => isNumberType(checker.getTypeAtLocation(expr));
  const report = (sf, node, kind) => {
    if (exempted(node, sf)) return;
    const name = basename(sf.fileName, '.tsx');
    const { line } = sf.getLineAndCharacterOfPosition(node.getStart(sf));
    const value = `${node.getText(sf).replace(/\s+/g, ' ').slice(0, 60)} (line ${line + 1})`;
    if (!typeFindings.has(value + name)) typeFindings.set(value + name, { name, kind, value });
  };
  // Numbers hiding inside a string-building expression: template spans and `'…' + n`.
  const scanInside = (sf, expr, kind) => {
    const visit = (n) => {
      if (
        ts.isCallExpression(n) &&
        /formatNumber|formatBytes|toLocaleString|Intl\./.test(n.expression.getText(sf))
      )
        return;
      // A nested element is visited on its own; its `style={{ … }}` is not text.
      if (
        ts.isArrowFunction(n) ||
        ts.isFunctionExpression(n) ||
        ts.isJsxElement(n) ||
        ts.isJsxSelfClosingElement(n)
      )
        return;
      if (ts.isTemplateSpan(n) && numeric(n.expression) && !passThrough(n.expression, sf))
        report(sf, n.expression, kind);
      if (
        ts.isBinaryExpression(n) &&
        n.operatorToken.kind === ts.SyntaxKind.PlusToken &&
        !numeric(n)
      ) {
        for (const side of [n.left, n.right]) if (numeric(side)) report(sf, side, kind);
      }
      ts.forEachChild(n, visit);
    };
    visit(expr);
  };
  for (const sf of program.getSourceFiles()) {
    if (!files.includes(sf.fileName)) continue;
    const visit = (n) => {
      if (ts.isJsxExpression(n) && n.expression) {
        const p = n.parent;
        let kind;
        if (ts.isJsxElement(p) || ts.isJsxFragment(p)) kind = 'number:jsx-text';
        else if (ts.isJsxAttribute(p) && VISIBLE_ATTRS.test(p.name.getText(sf)))
          kind = 'number:' + p.name.getText(sf);
        if (kind) {
          if (numeric(n.expression) && !passThrough(n.expression, sf))
            report(sf, n.expression, kind);
          else scanInside(sf, n.expression, kind);
        }
      }
      if (
        ts.isCallExpression(n) &&
        n.expression.getText(sf) === 'fillTemplate' &&
        n.arguments[1] &&
        ts.isObjectLiteralExpression(n.arguments[1])
      ) {
        for (const prop of n.arguments[1].properties) {
          const value = ts.isPropertyAssignment(prop)
            ? prop.initializer
            : ts.isShorthandPropertyAssignment(prop)
              ? prop.name
              : undefined;
          if (value && numeric(value)) report(sf, value, 'number:template-values');
        }
      }
      ts.forEachChild(n, visit);
    };
    visit(sf);
  }
}

function scanExpressions(src, name) {
  const context = (index) => {
    const before = src.slice(Math.max(0, index - 240), index);
    const lineStart = src.lastIndexOf('\n', index - 1) + 1;
    return {
      before,
      line: src.slice(lineStart, src.indexOf('\n', index)),
      column: index - lineStart,
    };
  };
  for (const m of src.matchAll(templateRe)) {
    const value = m[1];
    if (!value.includes(' ') || !looksLikeProse(value)) continue;
    const { before, line, column } = context(m.index);
    if (devFacing(before) || isFallback(line, column, before)) continue;
    findings.push({ name, kind: 'template', value });
  }
  for (const m of src.matchAll(ternaryRe)) {
    if (!looksLikeProse(m[1]) && !looksLikeProse(m[2])) continue;
    const { before, line, column } = context(m.index);
    if (devFacing(before) || isFallback(line, column, before)) continue;
    findings.push({ name, kind: 'ternary', value: `${m[1]} | ${m[2]}` });
  }
  for (const m of src.matchAll(jsxTextExprRe)) {
    const value = m[1].replace(/\s+/g, ' ').trim();
    // Code, not JSX text: a statement, a decorator or a call between two angle brackets.
    if (value.length > 200 || /[;=@]|\(\)|\bthis\.|\breturn\b|\bconst\b|\basync\b/.test(value))
      continue;
    if (isSingleExpression(value) || !looksLikeProse(value)) continue;
    findings.push({ name, kind: 'jsx-text', value });
  }
}

for (const file of walk(COMPONENTS)) {
  const raw = readFileSync(file, 'utf8');
  const src = stripComments(raw);
  const name = basename(file, '.tsx');

  for (const [, attr, value] of src.matchAll(attrRe)) {
    findings.push({ name, kind: attr, value });
  }
  for (const [, value] of src.matchAll(textRe)) {
    findings.push({ name, kind: 'text', value: value.trim() });
  }
  scanExpressions(src, name);
  scanNumbers(src, name);
  for (const [, prop, value] of src.matchAll(
    /@Prop\(\)\s+(\w+)[?]?:\s*string\s*=\s*'([^']{2,80})'/g,
  )) {
    if (/label|text|message|title|placeholder|announce|hint|caption/i.test(prop)) {
      overridable.push({ name, prop, value });
    }
  }
}

scanTypes();
// A raw template the number tier already reported is not reported twice.
const regexFindings = [...findings];
for (const f of typeFindings.values()) {
  const expr = f.value.replace(/ \(line \d+\)$/, '');
  if (!regexFindings.some((g) => g.name === f.name && String(g.value).includes(expr)))
    findings.push(f);
}

const pad = (s, n) => String(s).padEnd(n);
if (findings.length === 0) {
  console.log('No unreachable user-visible copy found.');
} else {
  console.log(pad('COMPONENT', 26) + pad('WHERE', 18) + 'STRING');
  console.log('-'.repeat(88));
  for (const f of findings.sort((a, b) => a.name.localeCompare(b.name))) {
    console.log(pad(f.name, 26) + pad(f.kind, 18) + JSON.stringify(f.value));
  }
  console.log('-'.repeat(88));
}
console.log(
  `${findings.length} string(s) a consumer cannot translate (numbers shown raw included); ${overridable.length} prose prop(s) that they can.`,
);

if (showAll && overridable.length) {
  console.log('\nOverridable prose props:');
  for (const o of overridable.sort((a, b) => a.name.localeCompare(b.name))) {
    console.log(`  ${pad(o.name, 26)} ${pad(o.prop, 26)} ${JSON.stringify(o.value)}`);
  }
}

// Non-zero when anything is unreachable, so it can gate CI later.
process.exit(findings.length > 0 ? 1 : 0);
