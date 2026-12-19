#!/usr/bin/env node
/**
 * Forms audit — every value control takes part in its form from the host, the one way
 * `docs/form-controls.md` describes.
 *
 * A value control is a component that holds a value a form could submit: it is
 * form-associated, or it declares a `name` prop beside a `value` or `checked` prop, or it is
 * listed in `ALSO_VALUE_CONTROLS` (a value control that is neither yet). For each one:
 *
 *   form-associated   `formAssociated: true` in its `@Component`
 *   host-form         it calls `formControl(…)` from `utils/form-control` and `.connect(this.host)`:
 *                     the host submits under `name`, validates, resets and restores
 *   no-inner-name     no `<input>`, `<select>`, `<textarea>`, `<button>` or composed
 *                     `<empty-tortilla-…>` in its JSX carries `name=`: a named inner control is
 *                     a second submitter, owned by the wrong form when the host has `form="id"`
 *   cancelable-change it declares `emptyTortilla<Name>Change` (not `cancelable: false`) and
 *                     emits it through `commitChange(…)`, so `preventDefault()` restores the
 *                     previous value
 *   default-value     a `defaultValue` prop (`defaultChecked` for a control with `checked`)
 *   aria-label        an `ariaLabel` prop, the invisible name every control takes
 *   false-attribute   every boolean prop that defaults to true is named in an
 *                     `@AttrDeserialize('<prop>')` (the method returns `booleanAttribute(value)`):
 *                     on a form-associated component Stencil reads `attr="false"` as true, which
 *                     would leave such a prop with no attribute that turns it off
 *
 * `PENDING` lists the controls that do not pass yet (none today). Their failures are reported as pending and do
 * not fail the run; a pending control that passes every check fails it ("remove it from
 * PENDING"), so the list only shrinks. It ends empty.
 *
 * Usage:
 *   pnpm audit:forms            # fail on any non-pending control that breaks a rule
 *   pnpm audit:forms --strict   # ignore PENDING: every control that breaks a rule
 *   pnpm audit:forms --list     # every value control and the rules it breaks
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname, relative, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const COMPONENTS = join(ROOT, 'packages/core/src/components');
const strict = process.argv.includes('--strict');
const list = process.argv.includes('--list');

/** Value controls that are neither form-associated nor named yet. */
const ALSO_VALUE_CONTROLS = new Set([]);

/**
 * Controls that do not pass yet. Remove a tag once it passes; the run fails while a
 * passing control is still listed.
 */
const PENDING = new Set([]);

const CHECKS = [
  'form-associated',
  'host-form',
  'no-inner-name',
  'cancelable-change',
  'default-value',
  'aria-label',
  'false-attribute',
];

function walk(dir) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else if (entry.endsWith('.tsx') && !/\.(spec|e2e|stories)\.tsx$/.test(entry)) out.push(full);
  }
  return out;
}

/** The source without comments: JSDoc examples (`<input name="q">`) are not markup. */
function stripComments(src) {
  return src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/[^\n]*/g, '$1');
}

const propPattern = (name) => new RegExp(`@Prop\\([^)]*\\)\\s+${name}\\s*[?!]?\\s*:`);

/** Every opening JSX tag of a submitting element, as written (attributes included). */
function submittingTags(code) {
  const tags = [];
  const re = /<(input|select|textarea|button|empty-tortilla-[a-z-]+)\b/g;
  let m;
  while ((m = re.exec(code))) {
    let depth = 0;
    let i = m.index + m[0].length;
    for (; i < code.length; i++) {
      const ch = code[i];
      if (ch === '{') depth++;
      else if (ch === '}') depth--;
      else if (ch === '>' && depth === 0 && code[i - 1] !== '=') break;
    }
    tags.push({ tag: m[1], text: code.slice(m.index, i + 1) });
  }
  return tags;
}

/** `name=` among a tag's own attributes (outside any `{…}` expression). */
function hasNameAttribute(tagText) {
  let depth = 0;
  for (let i = 0; i < tagText.length; i++) {
    const ch = tagText[i];
    if (ch === '{') depth++;
    else if (ch === '}') depth--;
    else if (depth === 0 && /\s/.test(ch) && tagText.startsWith('name=', i + 1)) return true;
  }
  return false;
}

function pascal(tag) {
  return tag.replace(/(^|-)([a-z])/g, (_, __, c) => c.toUpperCase());
}

const controls = [];
for (const file of walk(COMPONENTS)) {
  const src = readFileSync(file, 'utf8');
  const tagMatch = src.match(/@Component\(\{[^}]*?\btag:\s*'empty-tortilla-([^']+)'/s);
  if (!tagMatch) continue;
  const tag = tagMatch[1];
  const code = stripComments(src);
  const formAssociated = /@Component\(\{[^}]*formAssociated:\s*true/s.test(code);
  const named = propPattern('name').test(code);
  const valued = propPattern('value').test(code) || propPattern('checked').test(code);
  if (!formAssociated && !(named && valued) && !ALSO_VALUE_CONTROLS.has(tag)) continue;

  const failed = [];
  if (!formAssociated) failed.push('form-associated');
  if (!/\bformControl\(/.test(code) || !/\.connect\(this\.host\)/.test(code)) {
    failed.push('host-form');
  }
  const named$ = submittingTags(code).filter((t) => hasNameAttribute(t.text));
  if (named$.length) failed.push('no-inner-name');
  const changeName = `emptyTortilla${pascal(tag)}Change`;
  const decl = code.match(new RegExp(`@Event\\(([^)]*)\\)\\s+${changeName}\\b`));
  if (!decl || /cancelable:\s*false/.test(decl[1]) || !/\bcommitChange\(/.test(code)) {
    failed.push('cancelable-change');
  }
  const checkable = propPattern('checked').test(code);
  if (!propPattern(checkable ? 'defaultChecked' : 'defaultValue').test(code)) {
    failed.push('default-value');
  }
  if (!propPattern('ariaLabel').test(code)) failed.push('aria-label');
  const unread = formAssociated
    ? [...code.matchAll(/@Prop\([^)]*\)\s+(\w+)\s*[?!]?\s*(?::\s*boolean\s*)?=\s*true\s*;/g)]
        .map((m) => m[1])
        .filter((prop) => !new RegExp(`@AttrDeserialize\\(\\s*'${prop}'\\s*\\)`).test(code))
    : [];
  if (unread.length) failed.push('false-attribute');
  controls.push({
    tag,
    file: relative(ROOT, file),
    failed,
    detail: [...named$.map((t) => `<${t.tag} name=…>`), ...unread.map((prop) => `${prop} = true`)],
  });
}

const known = new Set(controls.map((c) => c.tag));
const errors = [];
const pending = [];
for (const c of controls) {
  const isPending = !strict && PENDING.has(c.tag);
  if (c.failed.length === 0) {
    if (isPending)
      errors.push(
        `${c.tag}: passes every rule — remove it from PENDING in ${basename(fileURLToPath(import.meta.url))}`,
      );
    continue;
  }
  const line = `${c.tag} (${c.file}): ${c.failed.join(', ')}${c.detail.length ? ` — ${[...new Set(c.detail)].join(' ')}` : ''}`;
  if (isPending) pending.push(line);
  else errors.push(line);
}
for (const tag of PENDING) {
  if (!known.has(tag))
    errors.push(`${tag}: in PENDING but not a value control (renamed or removed?)`);
}

if (list) {
  for (const c of controls.sort((a, b) => a.tag.localeCompare(b.tag))) {
    const mark = c.failed.length ? (PENDING.has(c.tag) ? 'pending' : 'FAIL') : 'ok';
    console.log(`${mark.padEnd(8)} ${c.tag.padEnd(18)} ${c.failed.join(', ')}`);
  }
  console.log('');
}

const migrated = controls.filter((c) => c.failed.length === 0).length;
if (pending.length && strict) {
  // --strict folds the pending list into errors (above); nothing to add here.
}
if (pending.length) {
  const counts = Object.fromEntries(CHECKS.map((k) => [k, 0]));
  for (const c of controls) if (PENDING.has(c.tag)) for (const k of c.failed) counts[k]++;
  console.log(
    `audit:forms — ${migrated} of ${controls.length} value controls migrated; ${pending.length} pending (` +
      CHECKS.filter((k) => counts[k])
        .map((k) => `${k}: ${counts[k]}`)
        .join(', ') +
      ').',
  );
}
if (errors.length) {
  console.error(`\naudit:forms — ${errors.length} problem(s):`);
  for (const e of errors) console.error(`  ✗ ${e}`);
  console.error('\nThe rules and how to apply them: docs/form-controls.md');
  process.exit(1);
}
console.log(`audit:forms — ok (${controls.length} value controls checked).`);
