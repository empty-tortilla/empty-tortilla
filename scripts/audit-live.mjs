#!/usr/bin/env node
/**
 * Live-region audit — every announcement's urgency is the consumer's to set.
 *
 * A screen reader hears a live region politely (it waits for a pause), assertively (it
 * interrupts) or not at all. Which one is right depends on the page: a result count that
 * interrupts every keystroke is noise, an error that waits behind a paragraph is missed. So no
 * component decides it for good: each live region takes its urgency from a prop typed
 * `LiveMode` (`'polite' | 'assertive' | 'off'`, `packages/core/src/utils/live.ts`) — `live`
 * when the component has one region, `<region>Live` (`errorLive`, `resultsLive`) when it has
 * several — with the component's own default: every region has a default, and every default
 * can be overridden, including turned off.
 *
 * What it reports, per component `.tsx` under `packages/core/src/components` and shared JSX
 * under `packages/core/src/utils`:
 *
 *   L1  a literal `aria-live="…"`, or a literal live role (`role="status"`, `"alert"`, `"log"`,
 *       `"timer"`, `"marquee"`), in JSX: the urgency is fixed. Use `{...liveAttrs(this.x, …)}`
 *       in a component, `{...liveAttrs(live, …)}` in a shared functional component. The same
 *       for an `aria-live={…}` expression, or a `role={…}` expression holding a live role, that
 *       reads no live prop (no `live` parameter in shared JSX), and for an `<output>`, which
 *       is a polite live region by itself: its opening tag needs `{...liveAttrs(…)}` or an
 *       `aria-live={…}` that reads one.
 *   L2  a shared live functional component — one in `utils/` that calls `liveAttrs` (`SrStatus`,
 *       `ClockFace`) — used with no `live=`: it would always speak at its own default.
 *   L3  a `live=` on such a functional component, or a `liveAttrs(…)` / `liveMode(…)` call in a
 *       component, whose value reads no `live`/`*Live` prop of the component (`this.live`,
 *       `this.errorLive`).
 *   L4  a prop named `live` or `*Live` not typed `LiveMode`: one concept, one type.
 *   L5  a library component rendered inside another (a field inside a text field, a spinner
 *       inside block-ui) without each of its `live`/`*Live` props passed on: the inner region
 *       would be out of the consumer's reach. When the inner region can never speak there (it
 *       is `aria-hidden`, never given an error), say so inside the opening tag:
 *
 *           <empty-tortilla-spinner
 *             /* live-not-forwarded: hidden from assistive tech; block-ui's own region speaks *\/
 *
 *       A reason that starts with a prop name and a colon (`errorLive: …`) covers that prop
 *       only; otherwise it covers all of them.
 *   L6  `setAttribute('aria-live', …)` with a literal other than `'off'`, or with `'off'` and no
 *       `live-forced-off: <reason>` comment on one of the two lines above it.
 *
 * Usage:
 *   pnpm audit:live
 *
 * Exit code 1 when anything is reported.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..');
const ROOT = join(REPO, 'packages/core/src/components');
const UTILS = join(REPO, 'packages/core/src/utils');

/**
 * Props that end in `Live` or are called `live` but are not about announcing. Each needs a
 * reason; keep this list empty if at all possible. A boolean switch takes another name
 * (relative-time's `tick`, once `live`), so `live` and `*Live` stay free
 * for urgency.
 */
const NOT_ANNOUNCEMENT = {};

const walk = (dir, out = []) => {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full, out);
    else if (name.endsWith('.tsx') && !/\.(spec|e2e|stories)\./.test(name)) out.push(full);
  }
  return out;
};

/** Source with comments blanked out (kept as spaces so offsets and line numbers hold). */
function blankComments(src) {
  let out = '';
  let i = 0;
  let quote = null;
  while (i < src.length) {
    const c = src[i];
    const n = src[i + 1];
    if (quote) {
      out += c;
      if (c === '\\') {
        out += n ?? '';
        i += 2;
        continue;
      }
      if (c === quote) quote = null;
      i++;
    } else if (c === '/' && n === '*') {
      const end = src.indexOf('*/', i + 2);
      const stop = end < 0 ? src.length : end + 2;
      out += src.slice(i, stop).replace(/[^\n]/g, ' ');
      i = stop;
    } else if (c === '/' && n === '/') {
      const end = src.indexOf('\n', i);
      const stop = end < 0 ? src.length : end;
      out += ' '.repeat(stop - i);
      i = stop;
    } else {
      if (c === '"' || c === "'" || c === '`') quote = c;
      out += c;
      i++;
    }
  }
  return out;
}

/**
 * The opening tag that starts at `start` (the `<`), as `[start, end)`: braces, strings and
 * arrow functions inside attribute values are skipped, so `ref={(el) => …}` does not end it.
 */
function openingTagEnd(src, start) {
  let depth = 0;
  let quote = null;
  for (let i = start + 1; i < src.length; i++) {
    const c = src[i];
    if (quote) {
      if (c === '\\') i++;
      else if (c === quote) quote = null;
    } else if (c === '"' || c === "'" || c === '`') quote = c;
    else if (c === '{') depth++;
    else if (c === '}') depth--;
    else if (c === '>' && depth === 0) return i + 1;
  }
  return src.length;
}

const lineOf = (src, index) => src.slice(0, index).split('\n').length;

// ── Shared JSX in utils: no literal live attributes there either, and every functional
// component that renders a live region (it calls liveAttrs) must be given a `live` where used.
const utilFiles = walk(UTILS).filter((f) => !/[\\/]live\.ts$/.test(f));
const liveFunctional = new Set();
for (const file of utilFiles) {
  const raw = readFileSync(file, 'utf8');
  for (const m of raw.matchAll(/export const (\w+):\s*FunctionalComponent[\s\S]*?(?=\nexport |$)/g))
    if (/\bliveAttrs\(/.test(m[0])) liveFunctional.add(m[1]);
}

// ── Every component's tag and its `live`/`*Live` props.
const files = walk(ROOT);
const components = files.map((file) => {
  const raw = readFileSync(file, 'utf8');
  const tag = /tag:\s*'([^']+)'/.exec(raw)?.[1];
  const props = [
    ...raw.matchAll(/@Prop\([^)]*\)\s+(live|\w+Live)\s*(\?)?\s*(?::\s*([^=;]+?))?\s*(?:=|;)/g),
  ].map((m) => ({ name: m[1], type: (m[3] ?? '').trim(), index: m.index }));
  return { file, raw, code: blankComments(raw), tag, props };
});
const liveProps = new Map(
  components
    .filter((c) => c.tag)
    .map((c) => [c.tag, c.props.map((p) => p.name).filter((n) => !NOT_ANNOUNCEMENT[c.tag]?.[n])]),
);

const findings = [];
const report = (c, index, rule, message) =>
  findings.push(`${relative(REPO, c.file)}:${lineOf(c.raw, index)}  ${rule}  ${message}`);

const LIVE_ROLES = ['status', 'alert', 'log', 'timer', 'marquee'];
const LIVE_ROLE_LITERAL = new RegExp(`['"\`](?:${LIVE_ROLES.join('|')})['"\`]`);

/** The `{…}` expression that starts at `open` (the `{`), braces and strings skipped. */
function braceExpression(src, open) {
  let depth = 0;
  let quote = null;
  for (let i = open; i < src.length; i++) {
    const c = src[i];
    if (quote) {
      if (c === '\\') i++;
      else if (c === quote) quote = null;
    } else if (c === '"' || c === "'" || c === '`') quote = c;
    else if (c === '{') depth++;
    else if (c === '}' && --depth === 0) return src.slice(open + 1, i);
  }
  return src.slice(open + 1);
}

/**
 * L1 over one file's JSX: literal live attributes, live attribute expressions that read no live
 * prop, and `<output>` elements (implicitly `aria-live="polite"`) left at that default.
 * `readsLive(expr)` says whether an expression takes its value from the consumer.
 */
function liveAttributeRule(c, code, readsLive, where) {
  for (const m of code.matchAll(/\baria-live=["']([^"']*)["']/g))
    report(
      c,
      m.index,
      'L1',
      `literal aria-live="${m[1]}"${where}: take it from a live prop (liveAttrs)`,
    );
  for (const m of code.matchAll(/\brole=["']([^"']+)["']/g))
    if (LIVE_ROLES.includes(m[1]))
      report(
        c,
        m.index,
        'L1',
        `literal role="${m[1]}"${where} is a live region: take it from a live prop (liveAttrs)`,
      );
  for (const m of code.matchAll(/\baria-live=\{/g)) {
    const expr = braceExpression(code, m.index + m[0].length - 1);
    if (!readsLive(expr))
      report(c, m.index, 'L1', `aria-live={${expr.trim()}}${where} reads no live prop`);
  }
  for (const m of code.matchAll(/\brole=\{/g)) {
    const expr = braceExpression(code, m.index + m[0].length - 1);
    if (LIVE_ROLE_LITERAL.test(expr) && !readsLive(expr))
      report(
        c,
        m.index,
        'L1',
        `role={${expr.trim()}}${where} can be a live role and reads no live prop`,
      );
  }
  for (const m of code.matchAll(/<output(?=[\s>/])/g)) {
    const tagText = code.slice(m.index, openingTagEnd(code, m.index));
    const spread = /\{\s*\.\.\.\s*liveAttrs\(/.test(tagText);
    const attr = /\baria-live=\{/.exec(tagText);
    const readsAttr = attr && readsLive(braceExpression(tagText, attr.index + attr[0].length - 1));
    if (!spread && !readsAttr)
      report(
        c,
        m.index,
        'L1',
        `<output>${where} is a polite live region by itself: give it {...liveAttrs(this.x, …)}`,
      );
  }
}
const readsLiveProp = (expr, c) =>
  c.props.some(
    (p) => !NOT_ANNOUNCEMENT[c.tag]?.[p.name] && new RegExp(`\\bthis\\.${p.name}\\b`).test(expr),
  );

for (const c of components) {
  const { code, raw } = c;

  // L1 — live attributes and <output> in JSX.
  liveAttributeRule(c, code, (expr) => readsLiveProp(expr, c), '');

  // L2 / L3 — shared live functional components (SrStatus, ClockFace).
  for (const name of liveFunctional) {
    for (const m of code.matchAll(new RegExp(`<${name}\\b`, 'g'))) {
      const tagText = code.slice(m.index, openingTagEnd(code, m.index));
      const live = /\blive=\{([\s\S]*?)\}\s*(?=\w+=|\/?>|$)/.exec(tagText);
      if (!live)
        report(
          c,
          m.index,
          'L2',
          `<${name}> without live=: it would always speak at its own default`,
        );
      else if (!readsLiveProp(live[1], c))
        report(c, m.index, 'L3', `<${name} live={${live[1].trim()}}> reads no live/*Live prop`);
    }
  }

  // L3 — liveAttrs / liveMode calls.
  for (const m of code.matchAll(/\b(liveAttrs|liveMode)\(/g)) {
    if (/utils\/live/.test(c.file)) continue;
    // The first argument: up to the first top-level comma or closing parenthesis.
    let depth = 0;
    let i = m.index + m[0].length;
    const from = i;
    for (; i < code.length; i++) {
      const ch = code[i];
      if (ch === '(' || ch === '{' || ch === '[') depth++;
      else if (ch === ')' || ch === '}' || ch === ']') {
        if (depth === 0) break;
        depth--;
      } else if (ch === ',' && depth === 0) break;
    }
    const arg = code.slice(from, i);
    if (!readsLiveProp(arg, c))
      report(c, m.index, 'L3', `${m[1]}(${arg.trim()}, …) reads no live/*Live prop`);
  }

  // L4 — live/*Live props are LiveMode.
  for (const p of c.props) {
    if (NOT_ANNOUNCEMENT[c.tag]?.[p.name]) continue;
    if (p.type !== 'LiveMode')
      report(
        c,
        p.index,
        'L4',
        `@Prop() ${p.name} is typed "${p.type || '(inferred)'}", not LiveMode`,
      );
  }

  // L5 — inner library components get their live props passed on.
  for (const [tag, names] of liveProps) {
    if (tag === c.tag || names.length === 0) continue;
    for (const m of code.matchAll(new RegExp(`<${tag}(?=[\\s>/])`, 'g'))) {
      const end = openingTagEnd(code, m.index);
      const passed = code.slice(m.index, end);
      const original = raw.slice(m.index, end);
      const marks = [...original.matchAll(/live-not-forwarded:\s*([^*]*)\*\//g)].map((x) =>
        x[1].trim(),
      );
      const coversAll = marks.some((r) => !/^\w+Live:|^live:/.test(r));
      for (const name of names) {
        if (new RegExp(`\\b${name}=`).test(passed)) continue;
        if (coversAll || marks.some((r) => r.startsWith(`${name}:`))) continue;
        report(
          c,
          m.index,
          'L5',
          `<${tag}> is not given ${name}= (pass it on, or mark live-not-forwarded: with a reason)`,
        );
      }
    }
  }

  // L6 — aria-live set from script.
  for (const m of code.matchAll(/setAttribute\(\s*['"]aria-live['"]\s*,\s*([^)]*)\)/g)) {
    const value = m[1].trim();
    const literal = /^['"]([^'"]*)['"]$/.exec(value)?.[1];
    if (literal === undefined) {
      if (!readsLiveProp(value, c))
        report(c, m.index, 'L6', `setAttribute('aria-live', ${value}) reads no live/*Live prop`);
      continue;
    }
    if (literal !== 'off') {
      report(c, m.index, 'L6', `setAttribute('aria-live', '${literal}'): take it from a live prop`);
      continue;
    }
    const line = lineOf(raw, m.index);
    const above = raw
      .split('\n')
      .slice(Math.max(0, line - 3), line - 1)
      .join('\n');
    if (!/live-forced-off:\s*\S/.test(above))
      report(
        c,
        m.index,
        'L6',
        "setAttribute('aria-live', 'off') without a live-forced-off: <reason> comment above it",
      );
  }
}

// L1 in shared JSX.
for (const file of utilFiles) {
  const raw = readFileSync(file, 'utf8');
  const code = blankComments(raw);
  const c = { file, raw };
  // Shared JSX takes its urgency from a `live` parameter (or a `*Live` one).
  liveAttributeRule(c, code, (expr) => /\b(live|\w+Live)\b/.test(expr), ' in shared JSX');
}

const regionCount = components.reduce(
  (n, c) => n + c.props.filter((p) => !NOT_ANNOUNCEMENT[c.tag]?.[p.name]).length,
  0,
);
for (const [tag, props] of Object.entries(NOT_ANNOUNCEMENT))
  for (const [name, why] of Object.entries(props))
    console.log(`note: ${tag} ${name} — not an announcement: ${why}`);
if (findings.length) {
  console.log(findings.join('\n'));
  console.log(`\n${findings.length} live region(s) the consumer cannot fully control.`);
  process.exit(1);
}
console.log(
  `Every live region takes its urgency from a prop: ${regionCount} live/*Live props across ${
    components.filter((c) => c.props.some((p) => !NOT_ANNOUNCEMENT[c.tag]?.[p.name])).length
  } components.`,
);
