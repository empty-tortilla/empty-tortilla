#!/usr/bin/env node
/**
 * Event-name audit — every event carries its component's name, and no two components share one.
 *
 * Until 2026-11 every component emitted the same handful of names (`…Change`, `…Open`, `…Close`,
 * `…Select`): a switch inside a form fired the form's listener, a popover closing inside a dialog
 * closed the dialog, and every composer needed `isOwnEvent` guards to tell its own event from a
 * child's bubbled one. The rule since 2026-11-15: each event should never collide and should
 * be specific enough — `emptyTortillaSwitchChange`, `emptyTortillaFormChange`,
 * `emptyTortillaDialogClose`. The rename left the detail shapes alone. This script keeps it true,
 * and runs with the other audits (`audit:names`, `audit:stories`, `audit:composition`, …).
 *
 * What it checks:
 *
 *   A. no two components declare the same event name (`@Event()` in
 *      `packages/core/src/components/**\/*.tsx`, or its `eventName:` option)
 *   B. every event starts with `emptyTortilla` + the component's PascalCase name (the tag without
 *      `empty-tortilla-`): `empty-tortilla-tag-input` → `emptyTortillaTagInput…`, and not with a
 *      longer tag's (`empty-tortilla-tree` declaring `emptyTortillaTreeItemFoo` squats in
 *      `empty-tortilla-tree-item`'s namespace)
 *   C. no retired name (a shared pre-rename name that no component emits any more, `RETIRED`
 *      below) is left anywhere in `packages/core/src`, `apps`, `docs`, `README.md` or `scripts` —
 *      as a string, a binding (`@x`, `(x)`, `on:x`, `onX`, Svelte's `onx`, Vue's `@empty-tortilla-x`)
 *      or prose. A listener on a retired name is dead: nothing fires it.
 *   D. a story or e2e template binds `@emptyTortillaX` / `onEmptyTortillaX` on an
 *      `<empty-tortilla-tag>` only when X is that tag's own event, and only to a name some
 *      component emits (a typo is as dead as a retired name). Listening on a parent for a child's
 *      bubbled event is sometimes the point (one listener on the tree for every item's click): say
 *      so with an `events-bubbled: <why>` comment in the binding itself — its expression
 *      (`@x=${/* events-bubbled: … *\/ fn}`) or its stretch of the line since the previous
 *      binding — or, for the tag's first such binding, in the comment lines right above the tag.
 *   E. every Vue `componentModels` / Angular `valueAccessorConfigs` entry in
 *      `packages/core/stencil.config.ts` names one element, and the event it names is that
 *      element's own (a model wired to another component's event never updates).
 *   F. an internal `new CustomEvent('emptyTortillaX', …)` in `packages/core/src` carries the
 *      dispatching component's prefix too, unless an `events-relay: <why>` comment marks a
 *      deliberate relay of another component's event
 *
 * Usage: `pnpm audit:events`. Exit 1 when anything is reported, so it can gate CI.
 */
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const SELF = fileURLToPath(import.meta.url);
const ROOT = join(dirname(SELF), '..');
const COMPONENTS = join(ROOT, 'packages/core/src/components');

/**
 * The shared names the 2026-11 rename retired, as `emptyTortilla` + this action, and (last line)
 * the per-component open-state events that became `…Open` / `…Close` on 2026-11-22. Each one is no
 * component's event any more; one that becomes a component's event again (a component named
 * `empty-tortilla-x` whose event is exactly `emptyTortillaX`) drops out of check C on its own.
 */
const RETIRED =
  `AccordionTrigger Action ActiveChange Attach Blur Cancel Change Check Clear Click Close
  CollapseChange Complete Confirm Copy CopyError DateSelect Dismiss Edit Error EventClick EventMove
  Finish Focus Hide Highlight Input InputChange Invalid Lap Load LoadMore LoadOlder MentionClick
  MenubarItemSelect Move NavItemActivate NavItemEnter NavItemLeave Open OpenChange OverflowClick
  RangeChange Refresh Reject Remove Resize Reveal Search Select Skip SnapChange Submit TagAdd
  TagEdit TagReject TagRemove TargetMissing Tick VisibilityChange
  DropdownMenuOpenChange ContextMenuOpenChange PopconfirmOpenChange CollapsibleChange`
    .split(/\s+/)
    .filter(Boolean)
    .map((action) => `emptyTortilla${action}`);

const SKIP_DIRS = new Set([
  'node_modules',
  'dist',
  'www',
  'build',
  'storybook-static',
  'test-results',
  'playwright-report',
  'coverage',
  '__screenshots__',
  '.angular',
  '.svelte-kit',
  '.vite',
  '.turbo',
  'out',
]);
const TEXT = /\.(?:[cm]?[jt]sx?|md|mdx|html|vue|svelte|json)$/;

const walk = (dir, accept, out = []) => {
  for (const entry of readdirSync(dir)) {
    if (SKIP_DIRS.has(entry)) continue;
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) walk(full, accept, out);
    else if (accept(entry)) out.push(full);
  }
  return out;
};

const pascal = (tag) =>
  tag
    .replace(/^empty-tortilla-/, '')
    .split('-')
    .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
    .join('');

// Comments become blank text rather than vanishing, so a reported line number is the file's.
const stripComments = (src) =>
  src
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
    .replace(/(^|[^:'"`\\])\/\/.*$/gm, (m, lead) => lead + ' '.repeat(m.length - lead.length));

const lineOf = (src, index) => src.slice(0, index).split('\n').length;

const findings = [];
const report = (rule, file, line, message) =>
  findings.push(`${relative(ROOT, file)}${line ? `:${line}` : ''}  [${rule}] ${message}`);

// ── A, B: the declared events, per component ───────────────────────────────────────────────
/** tag → Set of its event names */
const eventsOf = new Map();
/** event name → [tag, file, line][] */
const owners = new Map();
let declared = 0;
/** [tag, name, file, line] of every prefix-correct declaration, for the namespace check */
const declaredBy = [];

for (const file of walk(COMPONENTS, (e) => e.endsWith('.tsx') && !/\.(spec|e2e)\./.test(e))) {
  const raw = readFileSync(file, 'utf8');
  const src = stripComments(raw);
  const tag = src.match(/tag:\s*'(empty-tortilla-[a-z0-9-]+)'/)?.[1];
  if (!tag) continue;
  const events = eventsOf.get(tag) ?? new Set();
  eventsOf.set(tag, events);
  for (const m of src.matchAll(
    /@Event\(\s*(\{[^)]*\})?\s*\)\s*(?:(?:public|private|protected|readonly)\s+)*(\w+)\s*[!?]?\s*:/g,
  )) {
    const name = m[1]?.match(/eventName:\s*['"]([^'"]+)['"]/)?.[1] ?? m[2];
    const line = lineOf(src, m.index);
    declared++;
    events.add(name);
    if (!owners.has(name)) owners.set(name, []);
    owners.get(name).push([tag, file, line]);
    const prefix = `emptyTortilla${pascal(tag)}`;
    if (!name.startsWith(prefix))
      report('B', file, line, `${tag} declares "${name}" — its events start with "${prefix}"`);
    else declaredBy.push([tag, name, file, line]);
  }
}
// A prefix-correct name can still sit inside a longer tag's namespace. The data table's two
// column events predate the rename and the owner kept the data table's names as they were: they
// are the table reporting a change to one of its columns, and the column declares only its
// internal `emptyTortillaDataTableColumnRegister`.
const NAMESPACE_BASELINE = new Set([
  'emptyTortillaDataTableColumnResize',
  'emptyTortillaDataTableColumnReorder',
]);
const prefixes = [...eventsOf.keys()].map((tag) => [tag, `emptyTortilla${pascal(tag)}`]);
for (const [tag, name, file, line] of declaredBy) {
  const own = `emptyTortilla${pascal(tag)}`;
  if (NAMESPACE_BASELINE.has(name)) continue;
  const squatted = prefixes.find(
    ([other, prefix]) =>
      other !== tag &&
      prefix.length > own.length &&
      name.startsWith(prefix) &&
      /^(?:[A-Z]|$)/.test(name.slice(prefix.length)),
  );
  if (squatted)
    report(
      'B',
      file,
      line,
      `${tag} declares "${name}", inside ${squatted[0]}'s namespace "${squatted[1]}" — name the action so it cannot read as ${squatted[0]}'s event`,
    );
}
for (const [name, list] of owners) {
  const tags = [...new Set(list.map(([tag]) => tag))];
  if (tags.length > 1)
    for (const [, file, line] of list)
      report(
        'A',
        file,
        line,
        `"${name}" is declared by ${tags.length} components: ${tags.join(', ')}`,
      );
}
const allEvents = new Set(owners.keys());

// ── F: hand-dispatched events follow the same rule ─────────────────────────────────────────
// An internal `dispatchEvent(new CustomEvent('emptyTortillaX', …))` reaches a consumer's
// listener as surely as an `@Event()` does. It carries the dispatching component's prefix; one
// that deliberately fires another component's event (driving a composed child) says why with
// an `events-relay: <why>` comment on its line or the two above.
let dispatched = 0;
for (const file of walk(
  join(ROOT, 'packages/core/src'),
  (e) => /\.tsx?$/.test(e) && !/\.(spec|e2e|stories)\.|\.d\.ts$/.test(e),
)) {
  const raw = readFileSync(file, 'utf8');
  const src = stripComments(raw);
  const tag = src.match(/tag:\s*'(empty-tortilla-[a-z0-9-]+)'/)?.[1];
  const lines = raw.split('\n');
  for (const m of src.matchAll(/new CustomEvent(?:<[^>]*>)?\(\s*['"`](emptyTortilla\w+)['"`]/g)) {
    dispatched++;
    const line = lineOf(src, m.index);
    if (/events-relay:/.test(lines.slice(Math.max(0, line - 3), line).join('\n'))) continue;
    const prefix = tag ? `emptyTortilla${pascal(tag)}` : null;
    if (prefix && m[1].startsWith(prefix) && !owners.get(m[1])?.some(([t]) => t !== tag)) continue;
    report(
      'F',
      file,
      line,
      tag
        ? `${tag} dispatches "${m[1]}" — give it the "${prefix}" prefix, or mark a deliberate relay "events-relay: <why>"`
        : `"${m[1]}" dispatched outside a component — mark it "events-relay: <why>" or move it into the component`,
    );
  }
}

// ── C: retired names anywhere on the consumer surface ──────────────────────────────────────
const retired = RETIRED.filter((name) => !allEvents.has(name));
const kebab = (camel) => camel.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
const actions = retired.map((n) => n.slice('emptyTortilla'.length));
// camelCase in any position (a string, `@x`, `(x)`, `on:x`), React/Solid `onEmptyTortillaX`,
// Svelte 5 `onemptyTortillaX`; Vue's kebab listener and the all-lowercase Svelte spelling only
// as a binding (`empty-tortilla-select` alone is a tag, not an event).
const RETIRED_RE = new RegExp(
  `\\b(?:emptyTortilla|onEmptyTortilla|onemptyTortilla)(?:${actions.join('|')})\\b` +
    `|(?:@|v-on:)empty-tortilla(?:${actions.map(kebab).join('|')})(?=[.=\\s>])` +
    `|\\bonemptytortilla(?:${actions.map((a) => a.toLowerCase()).join('|')})(?==)`,
  'g',
);
const SURFACE = ['packages/core/src', 'apps', 'docs', 'README.md', 'scripts'].map((p) =>
  join(ROOT, p),
);
let scanned = 0;
for (const root of SURFACE) {
  if (!existsSync(root)) continue;
  const files = statSync(root).isDirectory() ? walk(root, (e) => TEXT.test(e)) : [root];
  for (const file of files) {
    if (file === SELF) continue;
    scanned++;
    const src = readFileSync(file, 'utf8');
    for (const m of src.matchAll(RETIRED_RE))
      report(
        'C',
        file,
        lineOf(src, m.index),
        `"${m[0]}" — a retired event name, no component emits it: use the component's own (emptyTortilla<Name><Action>)`,
      );
  }
}

// ── D: a binding on an element is that element's own event ─────────────────────────────────
/**
 * Every `<empty-tortilla-x …>` opening tag in a template: its tag, start and end. Walks past
 * `${…}` expressions (arrow functions carry `>`) and quoted attribute values.
 */
function* openingTags(src) {
  const re = /<(empty-tortilla-[a-z0-9-]+)(?=[\s>/])/g;
  for (let m; (m = re.exec(src)); ) {
    let i = m.index + m[0].length;
    let depth = 0;
    let quote = null;
    for (; i < src.length; i++) {
      const c = src[i];
      if (depth > 0) {
        if (c === '{') depth++;
        else if (c === '}') depth--;
      } else if (c === '{') {
        depth = 1; // `${…}` (its `$` is plain text here) or a JSX expression
      } else if (quote) {
        if (c === quote) quote = null;
      } else if (c === '"' || c === "'") {
        quote = c;
      } else if (c === '>') {
        break;
      }
    }
    yield { tag: m[1], start: m.index, end: i };
  }
}
/** The end of a binding's value: past its balanced `${…}` / `{…}`, else past the bare token. */
const valueEnd = (src, from) => {
  let i = src.indexOf('=', from) + 1;
  while (src[i] === ' ' || src[i] === '$') i++;
  if (src[i] !== '{') return src.slice(i).search(/[\s>]|$/) + i;
  for (let depth = 0; i < src.length; i++) {
    if (src[i] === '{') depth++;
    else if (src[i] === '}' && --depth === 0) return i + 1;
  }
  return src.length;
};
// A comment line on its own: `<!-- … -->` (also right after a template's opening backtick),
// `// …`, `/* … */` or a ` * …` continuation.
const COMMENT_LINE = /^\s*(?:(?:.*`\s*)?<!--.*-->|\/\/.*|\/\*.*|\*.*)\s*$/;
let bindings = 0;
let bubbled = 0;
const TEMPLATES = walk(COMPONENTS, (e) => /\.(stories|e2e)\.ts$/.test(e));
for (const file of TEMPLATES) {
  const src = readFileSync(file, 'utf8');
  const lines = src.split('\n');
  for (const { tag, start, end } of openingTags(src)) {
    const own = eventsOf.get(tag);
    if (!own) continue;
    // The comment lines directly above the tag (stopping at the first line that is not one),
    // when the tag opens its line: one after `</a>` on the same line is not what they describe.
    const tagLine = lineOf(src, start);
    const above = [];
    if (/^\s*$/.test(src.slice(src.lastIndexOf('\n', start) + 1, start)))
      for (let l = tagLine - 2; l >= 0 && COMMENT_LINE.test(lines[l]); l--) above.unshift(lines[l]);
    let lastEnd = start; // where the previous binding's value ended
    let foreign = 0; // non-own bindings seen on this tag so far
    for (const m of src.slice(start, end).matchAll(/(?:@|\bon)([eE]mptyTortilla[A-Z]\w*)\s*=/g)) {
      const name = `e${m[1].slice(1)}`;
      const at = start + m.index;
      const stop = valueEnd(src, at);
      // The binding's stretch: from the previous binding (or the start of its line, whichever
      // is later) through its own value.
      const lineStart = src.lastIndexOf('\n', at) + 1;
      const stretch = src.slice(Math.max(lastEnd, lineStart), stop);
      lastEnd = stop;
      if (!allEvents.has(name)) {
        if (!retired.includes(name))
          report(
            'D',
            file,
            lineOf(src, at),
            `<${tag}> binds ${name}, which no component emits — a typo? ${tag}'s events: ${[...own].join(', ') || '(none)'}`,
          );
        continue; // a retired name is check C's
      }
      bindings++;
      if (own.has(name)) continue;
      const context = foreign++ === 0 ? `${above.join('\n')}\n${stretch}` : stretch;
      if (/events-bubbled:/.test(context)) {
        bubbled++;
        continue;
      }
      const owner = owners.get(name)?.[0]?.[0];
      report(
        'D',
        file,
        lineOf(src, at),
        `<${tag}> binds ${name}, which is ${owner}'s event — bind it on the <${owner}>, or mark a deliberate parent listener with "events-bubbled: <why>"`,
      );
    }
  }
}

// ── E: framework wiring names the element's own event ──────────────────────────────────────
const config = readFileSync(join(ROOT, 'packages/core/stencil.config.ts'), 'utf8');
let wired = 0;
for (const m of config.matchAll(
  /(elements|elementSelectors):\s*\[([^\]]*)\][^}]*?event:\s*'(\w+)'|event:\s*'(\w+)'[^}]*?(elements|elementSelectors):\s*\[([^\]]*)\]/g,
)) {
  const list = (m[2] ?? m[6]).match(/'[^']+'/g)?.map((s) => s.slice(1, -1)) ?? [];
  const event = m[3] ?? m[4];
  const line = lineOf(config, m.index);
  wired++;
  if (list.length !== 1) {
    report(
      'E',
      join(ROOT, 'packages/core/stencil.config.ts'),
      line,
      `${list.length} elements share one "${event}" wiring — each element emits its own event, so give each its own entry`,
    );
    continue;
  }
  if (!eventsOf.get(list[0])?.has(event))
    report(
      'E',
      join(ROOT, 'packages/core/stencil.config.ts'),
      line,
      `${list[0]} is wired to "${event}", which it does not emit`,
    );
}

if (findings.length) {
  for (const f of findings) console.log(f);
  console.log(`\n${findings.length} finding(s)`);
  process.exit(1);
}
console.log(
  `event names audit: ${declared} events across ${eventsOf.size} components, all prefixed and unique; ` +
    `${retired.length} retired names absent from ${scanned} files; ` +
    `${bindings} template bindings on their own element (${bubbled} marked events-bubbled); ` +
    `${wired} framework wirings on their element's own event; ${dispatched} dispatched events prefixed`,
);
