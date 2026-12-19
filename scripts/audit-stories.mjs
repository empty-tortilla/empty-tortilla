#!/usr/bin/env node
/**
 * Stories audit — finds a component prop the Storybook Controls panel cannot drive, or drives
 * without showing what the story renders.
 *
 * Every story is a live demo, and the Controls panel is how a reader finds out what a prop
 * does. A control that exists but is not bound in the story's render is a dead control: the
 * reader moves it, nothing happens, and they conclude the prop is broken. A prop with no
 * control at all is invisible. A control that reads "Set string" while the story plainly
 * renders a value is unlinked: the panel and the canvas disagree, and the reader cannot tell
 * what the prop is currently set to. A component with no stories file has no panel at all.
 * All of these are the same drift — a prop or a component added without touching stories —
 * and this script is the gate against it.
 *
 * What it checks, per `*.stories.ts` under `packages/core/src/components`, against the
 * `@Prop()`s of the component named in its `component:` field:
 *
 *   A. every controllable prop has an `argTypes` entry
 *   B. every story's render reads `args` at all
 *   C. every story binds every controllable prop, directly (`args.x`) or through a helper
 *      called with `args` / `{ ...args }` / another story's `render`
 *   D. every `argTypes` entry is either a prop or referenced as `args.x` somewhere
 *   E. every story SEEDS every prop it renders with a value — in `meta.args` or the story's
 *      own `args` — so the panel shows that value instead of an unset control. A prop renders
 *      with a value when the component declares a literal default (`@Prop() size = 'md'`) or
 *      the story's template supplies one (`args.x ?? 'md'`, `Boolean(args.x)`, `!!args.x`).
 *      Mutable (two-way) props are exempt: a seeded `false` is a *defined* value and would
 *      override the component's own initial state (`open` vs `defaultOpen`).
 *   F. every component (`tag:` in a `.tsx`) is the `component:` of at least one stories file —
 *      child components (`*-item`, `*-option`, …) included; they get their own file, with the
 *      first child of a parent bound to args and the rest as fixed context
 *   G. a prop typed as a union of string literals gets a `select` / `radio` / `inline-radio`
 *      control, never free text
 *   H. a `control: false` entry states why in `description` — "set by the parent", "driven by
 *      this story itself" — so an auditor can tell a deliberate exception from a gap
 *   I. every `play:` is wrapped in `inTestRunner(...)` from `src/story-utils.ts`, so it runs
 *      under the test runner only and a person opening the story gets the component at rest
 *      (2026-09-15: an unwrapped play typed over a hands-on QA and hid what a control does).
 *      A play written as a method (`play() {…}`) or assigned (`Story.play = …`) is refused too.
 *   J. every stories file has at least one styled pair — a `Tailwind — X` story and a `CSS — X`
 *      story with the same X — and every styled story has its twin: every
 *      component has at least one Tailwind and one CSS story, and a styled pair for each big
 *      variation. Child components (`*-item`, `*-option`) included: their pair renders them
 *      inside their parent.
 *   K. nothing inside a `waitFor(...)` callback changes the DOM — adds or removes a node,
 *      writes an attribute, a class or an inline style — itself or through a helper of the
 *      file. `waitFor` re-runs its callback on every mutation of the document, so a callback
 *      that mutates re-triggers itself in a microtask loop: the tab freezes, the test never
 *      times out and the run never ends (2026-11-16: a play probed a theme colour with a
 *      throwaway `<span>` inside `waitFor`). Read the value before the `waitFor`;
 *      `themeColor()` from `src/story-utils.ts` is safe either way.
 *   L. every Default story — the export named `Default`, and any story whose name starts with
 *      "Default" — renders bare markup (a default story has no styles;
 *      the `Tailwind — …` / `CSS — …` pairs carry the look). What it renders — its
 *      render, the meta's render when it has none, the meta's decorators, and every helper or
 *      constant of the file those reach — may not hold a `<style>` element, a `class`,
 *      `*-class` or `.*Class` value the file writes (a literal or a constant; a parameter's
 *      value is its caller's business), an inline `style` (attribute or script), an
 *      `args.xClass ?? '…'` fallback, or `tailwind: true`; and its args (spread and meta args
 *      included) may not seed a `*Class` arg with a value. `stateMarks: true` is fine: it only
 *      marks state. Layout the canvas cannot do without (a fixed-height box for a scroll
 *      container, a sized parent for an aspect ratio) and story chrome outside the component
 *      carry a comment `default-unstyled-exception: <reason>` — on the offending line, inside
 *      the tag that holds it, or in the comment directly above that tag.
 *   M. every binding on an `<empty-tortilla-*>` tag names something that component reads: a
 *      property binding (`.fooBar=`) a prop, an attribute (`foo-bar=`, `?foo-bar=`) a prop
 *      that has an attribute, per `src/components.d.ts`; or a global one (`class`, `slot`,
 *      `aria-*`, `data-*`, `role`, `name`, `value` …). A renamed prop left bound in a story
 *      lands on the element as an expando and the component silently ignores it (2026-11-22:
 *      number-field's `incrementBtnClass`, renamed away, left the steppers unstyled).
 *   N. no story sends its frame anywhere: no link in a story exits the Storybook iframe.
 *      The canvas is an iframe: a link to another URL replaces the
 *      story with that page, an empty `href=""` reloads it, `mailto:` hands it to another app,
 *      `target="_blank"` opens another page and `_top` / `_parent` replace Storybook itself. So
 *      every `href` the file writes — an attribute or a property binding (`href="…"`,
 *      `.href=${…}`), a data key (`href: '…'`), a script write (`a.href = …`,
 *      `setAttribute('href', …)`) — is a `#fragment` (`#docs`, `` `#${id}` ``, `'#' + id`) or
 *      a read of another href (`args.href`, `link.href`, checked where its `href:` is written),
 *      and no `target` it writes is `_blank`, `_parent` or `_top`. A download link (`download`
 *      on the tag, or `x.download =` beside `x.href =`) saves a file and stays. A story that
 *      keeps a leaving target on purpose (a link's `external`) prevents the click itself, and
 *      the plays suite fails any play whose click or submit still navigates
 *      (`apps/storybook/test-setup.ts`). A genuinely needed case carries
 *      `story-link-exception: <reason>` on the line, inside the tag or in the comment right
 *      above it.
 *   O. every key seeded in args names something the story renders with: a prop of a component
 *      the file renders (the `component:` and every other `<empty-tortilla-*>` tag in it, per
 *      `src/components.d.ts`, as in M), an event handler (`on…`), or an arg of the story's own
 *      that has an `argTypes` entry (which D holds to being read as `args.x`). Checked in the
 *      meta's `args`, every story's `args`, and every shared object of the file they name or
 *      spread (`args: RANGE_ARGS`, `args: { ...RANGE_ARGS, … }`), spreads inside those
 *      included; another story's args (`...Default.args`) are checked where that story writes
 *      them. `args` is untyped, so nothing else sees a seed left under an old name: the control
 *      for the real prop shows unset and the story no longer renders the state it was written
 *      to show (2026-11-23: a prop rename left such keys in 19 stories files, found by hand).
 *      A genuinely needed key carries `story-arg-exception: <reason>` on its line or in the
 *      comment right above it.
 *
 * Not controllable — never reported by A/C/E: function props, Element/Node props, id plumbing
 * (`*Id`, `ariaDescribedby`, `ariaLabelledby`). Arrays and objects ARE controllable
 * (`control: 'object'`). A story may also opt a prop out:
 *
 *   - `argTypes: { x: { control: false, description: '…' } }` on the meta — the parent
 *     component writes `x` (a slide's `active`), Controls never could
 *   - the same on a story — that story drives `x` itself (a gallery rendering one per value)
 *   - `parameters: { controls: { disable: true } }` on a story — a gallery with nothing for a
 *     control to do at all
 *
 * Exit code 1 when anything is reported, so it can gate CI like `audit:i18n`.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = 'packages/core/src/components';
const walk = (d, out = []) => {
  for (const n of readdirSync(d)) {
    const p = join(d, n);
    if (statSync(p).isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
};
const files = walk(ROOT);

const LIT = `'(?:[^'\\\\\\n]|\\\\.)*'|"(?:[^"\\\\\\n]|\\\\.)*"|\`(?:[^\`$\\n]|\\$(?!\\{))*\`|-?\\d+(?:\\.\\d+)?|true|false`;
const isLit = (s) => new RegExp(`^(?:${LIT})$`).test(s);

// ── component props ──────────────────────────────────────────────────────────────
const blankComments = (s) =>
  s
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
    .replace(/(^|[^:'"`])\/\/[^\n]*/g, (m, a) => a + ' '.repeat(m.length - a.length));

const propsByTag = {};
for (const f of files.filter((f) => f.endsWith('.tsx'))) {
  const raw = readFileSync(f, 'utf8');
  const tag = raw.match(/tag:\s*'([^']+)'/)?.[1];
  if (!tag) continue;
  const src = blankComments(raw);
  const props = [];
  const re =
    /@Prop\((\{[^}]*\})?\)\s+(?:readonly\s+)?([A-Za-z_$][\w$]*)([?!])?\s*(?::\s*((?:[^=;{]|\{[^}]*\})+?))?\s*(?:=\s*([\s\S]*?))?;\s*\n/g;
  for (const m of src.matchAll(re))
    props.push({
      name: m[2],
      type: (m[4] ?? '').replace(/\s+/g, ' ').trim(),
      mutable: /mutable:\s*true/.test(m[1] ?? ''),
      default: m[5]?.trim(),
    });
  propsByTag[tag] = props;
}

const UNCONTROLLABLE_NAME = (n) =>
  /Id$/.test(n) || n.startsWith('_') || n === 'ariaDescribedby' || n === 'ariaLabelledby';
const UNCONTROLLABLE_TYPE = (t) => /^\(|=>|Element|TemplateResult|Node|Function|Map|Set/.test(t);
const controllable = (p) => !UNCONTROLLABLE_NAME(p.name) && !UNCONTROLLABLE_TYPE(p.type);
// `'a' | 'b'` (optionally `| undefined`): a closed vocabulary, so a select
const isLiteralUnion = (t) => {
  const parts = t
    .split('|')
    .map((s) => s.trim())
    .filter((s) => s && s !== 'undefined');
  return parts.length > 1 && parts.every((s) => /^'[^']*'$/.test(s));
};

// top-level keys of an object literal body (`a: 1, b: { c: 2 }` → a, b), depth-aware
const topLevelKeys = (body) => {
  const keys = [];
  let depth = 0;
  let i = 0;
  let expectKey = true;
  while (i < body.length) {
    const ch = body[i];
    if (ch === "'" || ch === '"' || ch === '`') {
      const q = ch;
      i++;
      while (i < body.length && body[i] !== q) i += body[i] === '\\' ? 2 : 1;
      i++;
      continue;
    }
    if ('{[('.includes(ch)) depth++;
    else if ('}])'.includes(ch)) depth--;
    else if (depth === 0 && ch === ',') expectKey = true;
    else if (depth === 0 && expectKey && /[A-Za-z_$]/.test(ch)) {
      const m = body.slice(i).match(/^([A-Za-z_$][\w$]*)\s*:/);
      if (m) keys.push(m[1]);
      expectKey = false;
      i += m ? m[0].length : 1;
      continue;
    }
    i++;
  }
  return keys;
};
// the body of `<indent>args: { … }` at a given indent, multi-line or inline
const argsBody = (text, indent) => {
  const m =
    text.match(
      new RegExp(`^ {${indent}}args:\\s*\\{\\n([\\s\\S]*?)\\n {${indent}}\\},?\\n`, 'm'),
    ) ?? text.match(new RegExp(`^ {${indent}}args:\\s*\\{([^\\n]*)\\},?\\n`, 'm'));
  return m?.[1] ?? '';
};
const argTypesBlockOf = (text) =>
  text.match(/^ {2}argTypes:\s*\{([\s\S]*?)\n {2}\},?\n/m)?.[1] ?? '';
// entries of an argTypes block: name → its own text
const argTypeEntries = (block) => {
  const out = {};
  const keys = [...block.matchAll(/^\s{4}([A-Za-z_$][\w$]*)\s*:/gm)];
  keys.forEach((m, i) => {
    out[m[1]] = block.slice(m.index, keys[i + 1]?.index ?? block.length);
  });
  return out;
};

/**
 * Rule M: what a component tag accepts, from the generated `components.d.ts` (tracked, so no
 * build is needed): a property binding (`.fooBar=`) must name a prop — the `LocalJSX`
 * interface — and an attribute (`foo-bar=`, `?foo-bar=`) a prop that has an attribute — the
 * `…Attributes` interface, kebab-cased the way Stencil names them. Anything else lands on the
 * element as an expando or a dead attribute and the component never sees it (2026-11-22: a
 * story bound `incrementBtnClass` long after the prop was renamed, and the steppers went
 * unstyled with no error anywhere).
 */
const DTS = readFileSync('packages/core/src/components.d.ts', 'utf8');
const kebab = (n) => n.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
const dtsInterfaces = (section) => {
  const out = {};
  for (const m of section.matchAll(/^ {4}interface (\w+) \{\n([\s\S]*?)^ {4}\}/gm))
    out[m[1]] = [...m[2].matchAll(/^ {8}"([^"]+)"\??:/gm)].map((x) => x[1]);
  return out;
};
const localJsx = dtsInterfaces(
  DTS.slice(
    DTS.indexOf('declare namespace LocalJSX {'),
    DTS.indexOf('interface IntrinsicElements'),
  ),
);
const tagApi = {};
for (const [, tag, iface] of DTS.matchAll(/^ {8}"(empty-tortilla-[\w-]+)": Omit<(\w+),/gm))
  tagApi[tag] = {
    props: new Set((localJsx[iface] ?? []).filter((n) => !/^on[A-Z]/.test(n))),
    attrs: new Set((localJsx[`${iface}Attributes`] ?? []).map(kebab)),
  };
// what any element takes, component or not
const GLOBAL_ATTR =
  /^(?:class|id|style|slot|part|exportparts|role|hidden|inert|lang|dir|title|tabindex|accesskey|autofocus|autocapitalize|contenteditable|draggable|enterkeyhint|inputmode|is|nonce|popover|spellcheck|translate|name|value|form|for|aria-[a-z-]+|data-[\w-]+)$/;
const GLOBAL_PROP =
  /^(?:id|className|classList|style|slot|role|hidden|inert|lang|dir|title|tabIndex|accessKey|autofocus|autocapitalize|contentEditable|draggable|enterKeyHint|inputMode|nonce|popover|spellcheck|translate|innerHTML|textContent|dataset|name|value|form|aria[A-Z]\w*)$/;
// the end of a `${…}` whose `{` is at `open - 1`: braces balanced, strings and nested
// template literals skipped
const skipInterpolation = (text, open) => {
  let depth = 1;
  let i = open;
  while (i < text.length && depth) {
    const ch = text[i];
    if (ch === "'" || ch === '"') {
      for (i++; i < text.length && text[i] !== ch && text[i] !== '\n'; )
        i += text[i] === '\\' ? 2 : 1;
    } else if (ch === '`') {
      for (i++; i < text.length && text[i] !== '`'; ) {
        if (text[i] === '\\') i += 2;
        else if (text[i] === '$' && text[i + 1] === '{') i = skipInterpolation(text, i + 2);
        else i++;
      }
    } else if (ch === '{') depth++;
    else if (ch === '}') depth--;
    i++;
  }
  return i;
};
// every binding on every `<empty-tortilla-…>` opening tag of a text: [tag, name, offset]
const componentBindings = (text) => {
  const out = [];
  for (const m of text.matchAll(/<(empty-tortilla-[\w-]+)(?=[\s>/])/g)) {
    let i = m.index + m[0].length;
    while (i < text.length) {
      while (/\s/.test(text[i])) i++;
      if (text[i] === '>' || (text[i] === '/' && text[i + 1] === '>')) break;
      if (text[i] === '$' && text[i + 1] === '{') {
        i = skipInterpolation(text, i + 2); // an element part: `${ref(x)}`
        continue;
      }
      const name = text.slice(i).match(/^[^\s=>/]+/)?.[0];
      if (!name) break;
      out.push([m[1], name, i]);
      i += name.length;
      while (/\s/.test(text[i])) i++;
      if (text[i] !== '=') continue;
      i++;
      while (/\s/.test(text[i])) i++;
      if (text[i] === '"' || text[i] === "'") {
        const q = text[i];
        for (i++; i < text.length && text[i] !== q; )
          i = text[i] === '$' && text[i + 1] === '{' ? skipInterpolation(text, i + 2) : i + 1;
        i++;
      } else if (text[i] === '$' && text[i + 1] === '{') i = skipInterpolation(text, i + 2);
      else while (i < text.length && !/[\s>]/.test(text[i])) i++;
    }
  }
  return out;
};

/**
 * Rule N: what a story writes as an `href` or a `target`, and whether it keeps the frame on the
 * story. A value stays when it is a `#fragment` literal (`'#a'`, `` `#${id}` ``, `'#' + id`),
 * nothing at all (`nothing`, `undefined`), or a read of another `href` (`args.href`,
 * `link.href`) — that one is checked where its `href:` is written.
 */
const LINK_EXCEPTION = /story-link-exception:\s*\S/;
const LEAVING_TARGET = /^_(?:blank|parent|top)$/i;
// the expression at `i`, up to the first `,` `;` or line end outside brackets (or the closing
// bracket it sits in); strings, template literals and their `${…}` skipped
const expressionAt = (text, i) => {
  let depth = 0;
  let j = i;
  for (; j < text.length; j++) {
    const ch = text[j];
    if (ch === "'" || ch === '"') {
      for (j++; j < text.length && text[j] !== ch && text[j] !== '\n'; )
        j += text[j] === '\\' ? 2 : 1;
    } else if (ch === '`') {
      for (j++; j < text.length && text[j] !== '`'; ) {
        if (text[j] === '\\') j += 2;
        else if (text[j] === '$' && text[j + 1] === '{') j = skipInterpolation(text, j + 2);
        else j++;
      }
    } else if ('([{'.includes(ch)) depth++;
    else if (')]}'.includes(ch)) {
      if (!depth) break;
      depth--;
    } else if (!depth && (ch === ',' || ch === ';' || ch === '\n')) break;
  }
  return text.slice(i, j).trim();
};
// the branches of a top-level `a ? b : c`, or null when the expression is not one
const ternaryBranches = (expr) => {
  let depth = 0;
  let q = -1;
  for (let i = 0; i < expr.length; i++) {
    const ch = expr[i];
    if (ch === "'" || ch === '"' || ch === '`') {
      for (i++; i < expr.length && expr[i] !== ch; ) i += expr[i] === '\\' ? 2 : 1;
    } else if ('([{'.includes(ch)) depth++;
    else if (')]}'.includes(ch)) depth--;
    else if (!depth && ch === '?' && !'.?'.includes(expr[i + 1]) && expr[i - 1] !== '?') {
      if (q < 0) q = i;
    } else if (!depth && ch === ':' && q >= 0)
      return [expr.slice(q + 1, i).trim(), expr.slice(i + 1).trim()];
  }
  return null;
};
const staysInStory = (expr) => {
  const e = expr.trim().replace(/^\((.*)\)$/s, '$1');
  if (/^(?:nothing|undefined|null)$/.test(e)) return true;
  if (/^['"`]/.test(e)) return e[1] === '#';
  if (/^(?:[A-Za-z_$][\w$]*\??\.)+href$/.test(e)) return true;
  const branches = ternaryBranches(e);
  return !!branches && branches.every(staysInStory);
};
// the literal string an expression is, or null (`'_blank'` → `_blank`)
const literalOf = (expr) => expr.trim().match(/^(['"`])([^'"`$]*)\1$/)?.[2] ?? null;
// an attribute value at `i` (just past `=`): [static text or null, the `${…}` expression or null]
const attrValueAt = (text, i) => {
  const q = text[i];
  if (q === '"' || q === "'") {
    let j = i + 1;
    while (j < text.length && text[j] !== q)
      j = text[j] === '$' && text[j + 1] === '{' ? skipInterpolation(text, j + 2) : j + 1;
    const value = text.slice(i + 1, j);
    return value.startsWith('${') ? [null, interpolation(value, 2)] : [value, null];
  }
  if (q === '$' && text[i + 1] === '{') return [null, interpolation(text, i + 2)];
  return [text.slice(i).match(/^[^\s>]*/)[0], null];
};

/**
 * Rule O: what an args object seeds. The entries of the object literal whose `{` is at `open`:
 * its own keys (`a: 1`, `'a-b': 1`, shorthand `a`) as [name, offset] and its spreads
 * (`...RANGE_ARGS`, `...Default.args`) as [expression, offset]. Nested objects, strings and
 * template literals are skipped. `args` is an untyped object, so the type checker accepts any
 * key in it: only this rule sees a seed left under a prop's old name.
 */
const ARG_EXCEPTION = /story-arg-exception:\s*\S/;
const objectEntries = (text, open) => {
  const keys = [];
  const spreads = [];
  let depth = 0;
  let expectKey = true;
  for (let i = open + 1; i < text.length; i++) {
    const ch = text[i];
    if (!depth && expectKey && !/[\s,]/.test(ch)) {
      const rest = text.slice(i, i + 200);
      const spread = rest.match(/^\.\.\.\s*([A-Za-z_$][\w$.]*)/);
      const key = rest.match(/^(?:([A-Za-z_$][\w$]*)|(['"])([^'"\n]*)\2)\s*(?=[:,}(]|$)/);
      if (spread) spreads.push([spread[1], i]);
      else if (key) keys.push([key[1] ?? key[3], i]);
      expectKey = false;
    }
    if (ch === "'" || ch === '"') {
      for (i++; i < text.length && text[i] !== ch && text[i] !== '\n'; )
        i += text[i] === '\\' ? 2 : 1;
    } else if (ch === '`') {
      for (i++; i < text.length && text[i] !== '`'; ) {
        if (text[i] === '\\') i += 2;
        else if (text[i] === '$' && text[i + 1] === '{') i = skipInterpolation(text, i + 2);
        else i++;
      }
    } else if ('{[('.includes(ch)) depth++;
    else if ('}])'.includes(ch)) {
      if (!depth) break;
      depth--;
    } else if (!depth && ch === ',') expectKey = true;
  }
  return { keys, spreads };
};

// ── stories ──────────────────────────────────────────────────────────────────────
/**
 * Rule K: a call or an assignment that changes the document — a node added, removed or
 * replaced, an attribute, a class or an inline style written. `waitFor` observes all of them.
 */
const MUTATES_DOM =
  /\b(?:createElement|appendChild|insertBefore|insertAdjacent\w+|replaceChildren|replaceWith|setAttribute|removeAttribute|toggleAttribute)\(|\.(?:append|prepend|before|after|remove)\(|\.classList\.(?:add|remove|toggle|replace)\(|\.style\.(?:setProperty|removeProperty)\(|\.(?:innerHTML|outerHTML|textContent|className|cssText)\s*=[^=]|\.style\.[\w$]+\s*=[^=]/;

/**
 * Rule L: whether a class or style expression carries a look — a non-empty string literal in
 * it (`'p-2'`, `` `w-${n}` ``), as opposed to an empty one (`class=""`, `args.x ?? ''`).
 */
const STRING_LIT = /'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`(?:[^`\\]|\\.)*`/g;
const nonEmptyLiteral = (expr) =>
  [...expr.matchAll(STRING_LIT)].some((m) =>
    m[0]
      .slice(1, -1)
      .replace(/\$\{[^}]*\}/g, '')
      .trim(),
  );
// the expression of a `${…}` starting at `open` (just past the `{`), brace-balanced
const interpolation = (text, open) => {
  let depth = 1;
  let i = open;
  for (; i < text.length && depth; i++) {
    if (text[i] === '{') depth++;
    else if (text[i] === '}') depth--;
  }
  return text.slice(open, i - 1);
};
const DEFAULT_EXCEPTION = /default-unstyled-exception:\s*\S/;
const isDefaultStory = (exportName, body) => {
  const visible =
    body.match(/^ {2}name:\s*(['"`])([^'"`]*)\1/m)?.[2] ??
    exportName.replace(/([a-z0-9])([A-Z])/g, '$1 $2');
  return exportName === 'Default' || /^Default\b/.test(visible);
};

const findings = [];
let storiesChecked = 0;
const storiedTags = new Set();

for (const f of files.filter((f) => f.endsWith('.stories.ts'))) {
  const src = readFileSync(f, 'utf8');
  const tag = src.match(/component:\s*'([^']+)'/)?.[1];
  if (!tag || !propsByTag[tag]) continue;
  storiedTags.add(tag);

  // J
  const styledNames = [...src.matchAll(/^\s+name:\s*(['"`])((?:Tailwind|CSS) — [^'"`]+)\1/gm)].map(
    (m) => m[2],
  );
  const tw = new Set(styledNames.filter((n) => n.startsWith('Tailwind')).map((n) => n.slice(11)));
  const css = new Set(styledNames.filter((n) => n.startsWith('CSS')).map((n) => n.slice(6)));
  if (!tw.size || !css.size)
    findings.push(`${f}: no styled pair (needs a "Tailwind — X" and a "CSS — X" story)`);
  for (const x of tw)
    if (!css.has(x)) findings.push(`${f}: "Tailwind — ${x}" has no "CSS — ${x}" twin`);
  for (const x of css)
    if (!tw.has(x)) findings.push(`${f}: "CSS — ${x}" has no "Tailwind — ${x}" twin`);

  const allProps = propsByTag[tag];
  const props = allProps.filter(controllable);
  // D accepts any prop, controllable or not: a `control: false` entry for a function prop is
  // documentation, not a dead control.
  const names = new Set(allProps.map((p) => p.name));

  const metaBlock = src.match(/^const meta[\s\S]*?^\};\n/m)?.[0] ?? '';
  const metaArgTypes = argTypeEntries(argTypesBlockOf(metaBlock));
  const argKeys = Object.keys(metaArgTypes);
  const metaArgKeys = new Set(topLevelKeys(argsBody(metaBlock, 2)));
  const metaSelfDriven = new Set();

  // A
  for (const p of props)
    if (!argKeys.includes(p.name)) findings.push(`${f}: no control for prop "${p.name}"`);
  // D, G, H
  for (const [k, entry] of Object.entries(metaArgTypes)) {
    if (!names.has(k) && !/^on[A-Z]/.test(k) && !new RegExp(`args\\.${k}\\b`).test(src))
      findings.push(`${f}: argTypes "${k}" is neither a prop nor read as args.${k}`);
    const p = allProps.find((p) => p.name === k);
    if (/control:\s*false/.test(entry)) {
      metaSelfDriven.add(k);
      if (p && controllable(p) && !/description:/.test(entry))
        findings.push(`${f}: argTypes "${k}" is control: false with no description saying why`);
    } else if (
      p &&
      isLiteralUnion(p.type) &&
      !/control:\s*(?:'(?:select|radio|inline-radio)'|\{\s*type:\s*'(?:select|radio|inline-radio)')/.test(
        entry,
      )
    )
      findings.push(`${f}: argTypes "${k}" is a literal union but not a select/radio control`);
  }

  // per-story scope: the story body plus every helper it hands args to, transitively
  const parts = src.split(/(?=^export const [A-Za-z0-9_]+: Story)/m).slice(1);
  const storyBodies = {};
  for (const part of parts) storyBodies[part.match(/export const ([A-Za-z0-9_]+)/)[1]] = part;

  const helperDef = (h) =>
    src.match(new RegExp(`(?:const|function) ${h}\\b[\\s\\S]*?\\n(?:\`;|};|}|\\);)\\n`))?.[0] ?? '';

  // a story with no `render:` of its own inherits the meta's
  const metaRender = metaBlock.match(/^ {2}render:\s*([^\n]+)/m)?.[1] ?? '';

  const scopeOf = (name, seen = new Set()) => {
    if (seen.has(name)) return '';
    seen.add(name);
    // a story's play() is not its render: reading args there binds nothing
    let scope = (storyBodies[name] ?? helperDef(name)).replace(
      /^ {2}play:[\s\S]*?\n {2}\}\)?,?\n/m,
      '',
    );
    if (storyBodies[name] && !/^ {2}render:/m.test(scope)) scope += `\n  render: ${metaRender}\n`;
    const calls = [...scope.matchAll(/([A-Za-z_$][\w$]*)\(\s*(?:\{\s*\.\.\.)?args\b/g)].map(
      (m) => m[1],
    );
    const refs = [...scope.matchAll(/render:\s*([A-Za-z_$][\w$]*)\s*[,\n]/g)].map((m) => m[1]);
    const delegates = [...scope.matchAll(/([A-Za-z_$][\w$]*)\.render\b/g)].map((m) => m[1]);
    for (const h of [...calls, ...refs, ...delegates]) scope += scopeOf(h, seen);
    return scope;
  };

  // I — the property (`play: …`), and the two other ways to give a story a play: method syntax
  // (`play() {…}`, `async play({ … }) {…}`) and an assignment (`Story.play = …`).
  for (const m of src.matchAll(/^ +play: (?!inTestRunner\()([^\n]*)/gm))
    findings.push(`${f}: play not wrapped in inTestRunner(): play: ${m[1].trim()}`);
  for (const m of src.matchAll(/^ +(?:async +)?play *\(([^\n]*)/gm))
    findings.push(
      `${f}: play written as a method, not play: inTestRunner(...): play(${m[1].trim()}`,
    );
  for (const m of src.matchAll(/^[ \w$]*\b[A-Za-z_$][\w$]*\.play *= *(?!inTestRunner\()([^\n]*)/gm))
    findings.push(`${f}: play assigned without inTestRunner(): .play = ${m[1].trim()}`);

  // K — directly, or through a top-level helper of this file that the callback calls. A name
  // declared inside the play itself (`const rows = () => …`) shadows a helper and is not one.
  const helperDefs = {};
  const declares = (code, name) =>
    new RegExp(`\\n[ \\t]+(?:const|let|var|function) ${name}\\b`).test(code);
  const mutationIn = (code, isLocal, seen = new Set()) => {
    const direct = code.match(MUTATES_DOM);
    if (direct) return direct[0].trim();
    for (const [, h] of code.matchAll(/(?<![.\w$])([A-Za-z_$][\w$]*)\(/g)) {
      if (seen.has(h) || isLocal(h)) continue;
      seen.add(h);
      const def = (helperDefs[h] ??= helperDef(h));
      if (!def) continue;
      const body = def.slice(def.indexOf(h) + h.length);
      const inner = mutationIn(body, (name) => declares(body, name), seen);
      if (inner) return `${h}() → ${inner}`;
    }
    return null;
  };
  for (const m of src.matchAll(/\bwaitFor\(/g)) {
    let end = m.index + m[0].length;
    for (let depth = 1; depth && end < src.length; end++) {
      if (src[end] === '(') depth++;
      else if (src[end] === ')') depth--;
    }
    // from the start of the top-level statement the call sits in, to the call
    const before = src.slice(0, m.index);
    const enclosing = before.slice(
      before.search(
        /\n(?:export )?(?:const|function) (?![\s\S]*\n(?:export )?(?:const|function) )/,
      ),
    );
    const mutation = mutationIn(src.slice(m.index + m[0].length, end), (name) =>
      declares(enclosing, name),
    );
    if (mutation) {
      const line = before.split('\n').length;
      findings.push(
        `${f}:${line}: waitFor callback changes the DOM (${mutation}), which re-runs it forever — read the value before the waitFor`,
      );
    }
  }

  // L — what a Default renders: its own body (play aside), the meta's render when it has
  // none, the meta's decorators, and every top-level helper or constant those reach.
  const blank = blankComments(src).replace(/<!--[\s\S]*?-->/g, (m) => m.replace(/[^\n]/g, ' '));
  const srcLines = src.split('\n');
  const lineOf = (pos) => src.slice(0, pos).split('\n').length;
  const defs = {};
  const tops = [...src.matchAll(/^(?:export )?(?:const|let|function) ([A-Za-z_$][\w$]*)/gm)];
  tops.forEach((m, i) => (defs[m[1]] = [m.index, tops[i + 1]?.index ?? src.length]));
  const metaStart = metaBlock ? src.indexOf(metaBlock) : -1;
  const metaSection = (key) => {
    const m =
      metaStart >= 0 &&
      metaBlock.match(new RegExp(`^ {2}${key}:[\\s\\S]*?(?=^ {2}[A-Za-z]+:|^\\};)`, 'm'));
    return m ? [metaStart + m.index, metaStart + m.index + m[0].length] : null;
  };
  // a top-level constant (not a function) whose value holds a non-empty string
  const constCarries = (expr) =>
    [...expr.matchAll(/(?<![.\w$])([A-Za-z_$][\w$]*)/g)].some(([, id]) => {
      if (!defs[id] || storyBodies[id] || id === 'meta') return false;
      const def = blank.slice(...defs[id]);
      return nonEmptyLiteral(def.slice(def.search(/[=(]/) + 1));
    });
  const carries = (expr) =>
    /\b(?:classMap|styleMap)\(/.test(expr) || nonEmptyLiteral(expr) || constCarries(expr);
  const renderRanges = (name) => {
    const ranges = [];
    const seen = new Set([name, 'meta']);
    const add = (start, end) => {
      ranges.push([start, end]);
      const text = blank.slice(start, end);
      // a name in code position (`${x}`, `x(`, `render: x`, `...x`), not a word of prose
      for (const m of text.matchAll(
        /(?<=(?:[{(,=:[?!&|+;]|\.\.\.|=>|\breturn)\s*)([A-Za-z_$][\w$]*)\b(?!\s*=[^=>])|(?<![.\w$-])([A-Za-z_$][\w$]*)(?=\s*\()/g,
      )) {
        const h = m[1] ?? m[2];
        if (!defs[h] || seen.has(h)) continue;
        const after = text.slice(m.index + h.length);
        const before = text.slice(0, m.index).trimEnd();
        // an object key (`render: …`), not a reference — unless it is a ternary's branch
        if (/^\s*:(?!:)/.test(after) && !before.endsWith('?')) continue;
        const spread = before.endsWith('...');
        if (storyBodies[h] && !spread && !/^\.render\b/.test(after)) continue;
        seen.add(h);
        addDef(h);
      }
    };
    const addDef = (h) => {
      const [s, e] = defs[h];
      const play = blank.slice(s, e).match(/^ {2}play:[\s\S]*?\n {2}\}\)?,?\n/m);
      if (!play) return add(s, e);
      add(s, s + play.index);
      add(s + play.index + play[0].length, e);
    };
    addDef(name);
    const own = blank.slice(...defs[name]);
    const inherited = [
      !/^ {2}render:/m.test(own) && metaSection('render'),
      metaSection('decorators'),
    ];
    for (const r of inherited) if (r) add(...r);
    return ranges;
  };
  // the `<name …` tag a position sits inside, or -1 when it is not inside one
  const tagOpenOf = (pos) => {
    for (let i = pos; i >= 0; i--) {
      if (blank[i] === '<' && /[A-Za-z]/.test(blank[i + 1] ?? '')) {
        let depth = 0;
        for (let j = i; j < pos; j++) {
          if (blank[j] === '$' && blank[j + 1] === '{') {
            depth++;
            j++;
          } else if (blank[j] === '{' && depth) depth++;
          else if (blank[j] === '}' && depth) depth--;
          else if (blank[j] === '>' && !depth) return -1;
        }
        return i;
      }
      if ((blank[i] === '>' && blank[i - 1] !== '=') || blank[i] === '`') return -1;
    }
    return -1;
  };
  // the escape comment: on the line, inside the tag, or in the comment right above the tag
  const exceptedBy = (pattern) => (pos) => {
    const line = lineOf(pos) - 1;
    const open = tagOpenOf(pos);
    const top = open >= 0 ? lineOf(open) - 1 : line;
    const own = srcLines.slice(top, line + 1).join('\n');
    if (pattern.test(own)) return true;
    const above = [];
    let closer = '';
    for (let k = top - 1; k >= 0; k--) {
      const t = srcLines[k].trim();
      if (closer) {
        above.push(t);
        if (t.includes(closer)) closer = '';
        continue;
      }
      if (/^(?:\/\/|\/\*|\*|<!--)/.test(t)) {
        above.push(t);
        if (t.startsWith('<!--') && !t.includes('-->')) break;
        continue;
      }
      // the last line of a comment that opened higher up: read on to its opener
      const opener = t.endsWith('-->') ? '<!--' : t.endsWith('*/') ? '/*' : '';
      if (!opener) break;
      above.push(t);
      if (!t.includes(opener)) closer = opener;
    }
    return pattern.test(above.join('\n'));
  };
  const excepted = exceptedBy(DEFAULT_EXCEPTION);
  // `args: { … }` at an indent, as key → [value text, offset in `text`]
  const argEntries = (text, indent) => {
    const m = text.match(new RegExp(`^ {${indent}}args:\\s*\\{`, 'm'));
    if (!m) return {};
    const out = {};
    let depth = 1;
    let i = m.index + m[0].length;
    let key = null;
    let valueStart = 0;
    const close = () => {
      if (key) out[key] = [text.slice(valueStart, i).trim(), valueStart];
      key = null;
    };
    for (; i < text.length && depth; i++) {
      const ch = text[i];
      if (ch === "'" || ch === '"' || ch === '`') {
        for (i++; i < text.length && text[i] !== ch; ) i += text[i] === '\\' ? 2 : 1;
        continue;
      }
      if ('{[('.includes(ch)) depth++;
      else if ('}])'.includes(ch) && --depth === 0) break;
      else if (depth === 1 && ch === ',') close();
      else if (depth === 1 && !key && /[A-Za-z_$]/.test(ch)) {
        const k = text.slice(i).match(/^([A-Za-z_$][\w$]*)\s*:/);
        if (k) {
          key = k[1];
          i += k[0].length - 1;
          valueStart = i + 1;
        }
      }
    }
    close();
    return out;
  };
  const metaArgEntries =
    metaStart >= 0 ? argEntries(blank.slice(metaStart, metaStart + metaBlock.length), 2) : {};
  const metaTailwind = /^ {2}parameters:[^\n]*(?:\n {4}[^\n]*)*?tailwind:\s*true/m.test(metaBlock);
  const reportedL = new Set();

  // M — every binding on a component tag names something the component reads
  for (const [t, name, at] of componentBindings(blank)) {
    const api = tagApi[t];
    if (!api || name.startsWith('@')) continue;
    const isProp = name.startsWith('.');
    const bare = name.replace(/^[.?]/, '');
    const known = isProp
      ? api.props.has(bare) || GLOBAL_PROP.test(bare)
      : api.attrs.has(bare) || GLOBAL_ATTR.test(bare);
    if (known) continue;
    const hint = isProp
      ? ''
      : api.attrs.has(kebab(bare))
        ? ` (attributes are kebab-case: ${kebab(bare)})`
        : api.props.has(bare)
          ? ` (a prop with no attribute: bind it as .${bare})`
          : '';
    findings.push(
      `${f}:${lineOf(at)}: <${t}> binds "${name}", which is not ${isProp ? 'a prop' : 'an attribute'} of ${t}${hint} — the component never reads it`,
    );
  }

  // O — every key seeded in args names a prop of a component the file renders, or a story's
  // own arg (one with an `argTypes` entry, which rule D holds to being read).
  const fileTags = [
    ...new Set([
      tag,
      ...[...blank.matchAll(/<(empty-tortilla-[\w-]+)(?=[\s>/])/g)].map((m) => m[1]),
    ]),
  ];
  const declaredArgs = new Set(
    [...blank.matchAll(/^ {2,4}argTypes:\s*\{/gm)].flatMap((m) =>
      objectEntries(blank, m.index + m[0].length - 1).keys.map(([k]) => k),
    ),
  );
  const isSeedable = (key) =>
    /^on[A-Z]/.test(key) ||
    declaredArgs.has(key) ||
    fileTags.some((t) => tagApi[t]?.props.has(key));
  const argExcepted = exceptedBy(ARG_EXCEPTION);
  const checkedObjects = new Set();
  const checkSeeds = (open, where) => {
    const { keys, spreads } = objectEntries(blank, open);
    for (const [key, at] of keys)
      if (!isSeedable(key) && !argExcepted(at))
        findings.push(
          `${f}:${lineOf(at)}: ${where} seeds "${key}", which is not a prop of ${fileTags.join(', ')} nor an arg with an argTypes entry — nothing reads it, and the control it stood for shows unset (a needed case: "story-arg-exception: <reason>")`,
        );
    for (const [expr] of spreads) checkShared(expr);
  };
  // a shared object of the file (`const RANGE_ARGS = { … }`), once; another story's args
  // (`...Default.args`) are checked where that story writes them
  const checkShared = (expr) => {
    if (!defs[expr] || storyBodies[expr] || checkedObjects.has(expr)) return;
    checkedObjects.add(expr);
    const [start, end] = defs[expr];
    const m = blank.slice(start, end).match(/^(?:export )?const [A-Za-z_$][\w$]*[^=\n]*=\s*\{/);
    if (m) checkSeeds(start + m[0].length - 1, expr);
  };
  for (const [name, [start, end]] of [
    ['the meta', metaStart >= 0 ? [metaStart, metaStart + metaBlock.length] : [0, 0]],
    ...Object.keys(storyBodies).map((n) => [n, defs[n]]),
  ]) {
    const m = blank.slice(start, end).match(/^ {2}args:\s*(?:(\{)|([A-Za-z_$][\w$]*)\s*[,\n])/m);
    if (m?.[1]) checkSeeds(start + m.index + m[0].length - 1, name);
    else if (m) checkShared(m[2]);
  }

  // N — every href the file writes is a #fragment, and no target it writes leaves the frame
  const linkExcepted = exceptedBy(LINK_EXCEPTION);
  const leave = (pos, what) => {
    if (!linkExcepted(pos))
      findings.push(
        `${f}:${lineOf(pos)}: ${what} — the canvas is an iframe, so a story's links are #fragments that stay in it (a needed case: "story-link-exception: <reason>")`,
      );
  };
  // a download saves a file and stays: `download` on the tag, or `x.download =` beside `x.href =`
  const downloadTag = (pos) => {
    const open = tagOpenOf(pos);
    if (open < 0) return false;
    let end = pos;
    while (end < blank.length && !(blank[end] === '>' && blank[end - 1] !== '=')) end++;
    return /\sdownload[\s=>]/.test(blank.slice(open, end + 1));
  };
  const downloadWrite = (obj, pos) => {
    const line = lineOf(pos) - 1;
    return new RegExp(`\\b${obj.replace(/\$/g, '\\$')}\\.download\\s*=`).test(
      srcLines.slice(Math.max(0, line - 4), line + 5).join('\n'),
    );
  };
  // markup: `href="…"`, `href=${…}`, `.href=${…}`, `target="…"`
  for (const m of blank.matchAll(/(?<=\s)\.?(href|target)=(?!=)/g)) {
    const [text, expr] = attrValueAt(blank, m.index + m[0].length);
    if (m[1] === 'href') {
      if (downloadTag(m.index)) continue;
      if (text !== null ? !text.trimStart().startsWith('#') : !staysInStory(expr))
        leave(m.index, `${m[0]}${text !== null ? `"${text}"` : `\${${expr}}`} is not a #fragment`);
    } else {
      const value = text ?? literalOf(expr ?? '');
      if (value && LEAVING_TARGET.test(value.trim()))
        leave(m.index, `target="${value}" opens another page or replaces Storybook`);
    }
  }
  // data and script: `href: …`, `x.href = …`, `setAttribute('href', …)`, and the same for target
  for (const m of blank.matchAll(
    /(?<![\w$.'"-])(href|target)\??\s*:(?!:)\s*|([A-Za-z_$][\w$]*)\.(href|target)\s*=(?![=>])\s*|\bsetAttribute\(\s*(['"])(href|target)\4\s*,\s*/g,
  )) {
    const key = m[1] ?? m[3] ?? m[5];
    const at = m.index + m[0].length;
    // an argTypes entry (`href: { control: 'text' }`) or a type (`href: string`) is no value
    if (m[1] && /^(?:\{|(?:string|undefined|null)\b)/.test(blank.slice(at))) continue;
    const expr = expressionAt(blank, at);
    const shown = `${m[0].trim()} ${expr}${m[4] ? ')' : ''}`;
    if (key === 'href') {
      if (m[2] && downloadWrite(m[2], m.index)) continue;
      if (!staysInStory(expr)) leave(m.index, `${shown} is not a #fragment`);
    } else if (LEAVING_TARGET.test(literalOf(expr) ?? ''))
      leave(m.index, `${shown} opens another page or replaces Storybook`);
  }

  for (const [name, part] of Object.entries(storyBodies)) {
    if (!isDefaultStory(name, part)) continue;
    const hits = [];
    const [bodyStart] = defs[name];
    const hit = (pos, what) => hits.push([pos, what]);
    // its args over those of a story it spreads (`...Default`), over the meta's
    const argsOf = (story, seen = new Set()) => {
      if (seen.has(story)) return {};
      seen.add(story);
      const text = blank.slice(...defs[story]);
      const spread = text.match(/^ {2}\.\.\.([A-Za-z_$][\w$]*),/m)?.[1];
      const at = (entries) =>
        Object.fromEntries(
          Object.entries(entries).map(([k, [v, o]]) => [k, [v, defs[story][0] + o]]),
        );
      return { ...(storyBodies[spread] ? argsOf(spread, seen) : {}), ...at(argEntries(text, 2)) };
    };
    const metaArgs = Object.fromEntries(
      Object.entries(metaArgEntries).map(([k, [v, o]]) => [k, [v, metaStart + o]]),
    );
    for (const [k, [v, at]] of Object.entries({ ...metaArgs, ...argsOf(name) }))
      if (/Class$/.test(k) && !/^(?:''|""|``|undefined|null|nothing)?$/.test(v))
        hit(at, `seeds ${k} with a value`);
    const twOwn = part.match(
      /^ {2}parameters:[^\n]*(?:\n {4}[^\n]*)*?tailwind:\s*(true|false)/m,
    )?.[1];
    if ((twOwn ?? (metaTailwind ? 'true' : 'false')) === 'true')
      hit(bodyStart, 'turns Tailwind on (tailwind: true)');
    for (const [start, end] of renderRanges(name)) {
      const text = blank.slice(start, end);
      for (const m of text.matchAll(/<style\b|createElement\(\s*['"]style['"]/g))
        hit(start + m.index, 'renders a <style> element');
      for (const m of text.matchAll(
        /(?<=[\s<])(\.?[A-Za-z][\w-]*)=(?:"([^"]*)"|'([^']*)'|\$\{)/g,
      )) {
        const attr = m[1];
        const kind =
          attr === 'style'
            ? 'an inline style'
            : attr === 'class' || /-class$/.test(attr) || /^\.(?:\w+Class|className)$/.test(attr)
              ? `a class (${attr})`
              : null;
        if (!kind) continue;
        const stat = m[2] ?? m[3];
        const exprs =
          stat === undefined
            ? [interpolation(text, m.index + m[0].length)]
            : [...stat.matchAll(/\$\{/g)].map((x) => interpolation(stat, x.index + 2));
        const plain = stat?.replace(/\$\{[^}]*\}/g, '').trim();
        if (plain || exprs.some(carries)) hit(start + m.index, `gives ${kind}`);
      }
      for (const m of text.matchAll(
        /\.(?:className|style\.cssText|style\.[\w$]+)\s*=(?!=)([^\n]*)|\.(?:classList\.(?:add|toggle)|style\.setProperty|setAttribute\(\s*['"](?:class|style)['"]\s*,)\s*\(?([^\n]*)/g,
      ))
        if (carries(m[1] ?? m[2])) hit(start + m.index, 'writes a class or style from script');
      for (const m of text.matchAll(/args\.(\w+Class)\s*(?:\?\?|\|\|)\s*([^\n,;}]+)/g))
        if (carries(m[2])) hit(start + m.index, `falls back to a value for ${m[1]}`);
    }
    // a look handed to a helper by name from the story itself (`{ wrapperStyle: '…' }`)
    const ownText = blank.slice(...defs[name]).replace(/^ {2}play:[\s\S]*?\n {2}\}\)?,?\n/m, '');
    for (const m of ownText.matchAll(/\b(\w*(?:[Cc]lass|[Ss]tyle)|cls)\s*:\s*(?!\{)([^\n,}]+)/g))
      if (carries(m[2])) hit(bodyStart + m.index, `hands ${m[1]} a value`);
    for (const [pos, what] of hits) {
      if (reportedL.has(lineOf(pos)) || excepted(pos)) continue;
      reportedL.add(lineOf(pos));
      findings.push(
        `${f}:${lineOf(pos)} › ${name}: Default story ${what} — a Default renders bare markup; the look belongs to the Tailwind/CSS pair (layout the canvas needs: "default-unstyled-exception: <reason>")`,
      );
    }
  }

  for (const [name, part] of Object.entries(storyBodies)) {
    storiesChecked++;
    if (/controls:\s*\{\s*disable:\s*true/.test(part)) continue;
    const storyArgTypes = argTypeEntries(argTypesBlockOf(part));
    const selfDriven = new Set(metaSelfDriven);
    for (const [k, entry] of Object.entries(storyArgTypes))
      if (/control:\s*false/.test(entry)) selfDriven.add(k);
    const scope = scopeOf(name);
    const bound = new Set([...scope.matchAll(/args\.([A-Za-z_$][\w$]*)/g)].map((m) => m[1]));
    if (!bound.size) {
      findings.push(`${f} › ${name}: render never reads args (every control is dead here)`);
      continue;
    }
    const unbound = props
      .filter((p) => !bound.has(p.name) && !selfDriven.has(p.name))
      .map((p) => p.name);
    if (unbound.length) findings.push(`${f} › ${name}: not bound: ${unbound.join(', ')}`);

    // E
    const seeded = new Set([...metaArgKeys, ...topLevelKeys(argsBody(part, 2))]);
    const unseeded = [];
    for (const p of props) {
      if (p.mutable || selfDriven.has(p.name) || seeded.has(p.name)) continue;
      const templateDefault =
        new RegExp(`args\\.${p.name}\\s*\\?\\?\\s*(?:${LIT})`).test(scope) ||
        new RegExp(`(?:Boolean\\(|!!)args\\.${p.name}\\b`).test(scope);
      const componentDefault = p.default !== undefined && isLit(p.default);
      if (templateDefault || componentDefault) unseeded.push(p.name);
    }
    if (unseeded.length)
      findings.push(
        `${f} › ${name}: rendered with a default but not seeded in args (control shows unset): ${unseeded.join(', ')}`,
      );
  }
}

// F
for (const tag of Object.keys(propsByTag))
  if (!storiedTags.has(tag)) findings.push(`${tag}: no stories file names it as component:`);

if (findings.length) {
  console.log(findings.join('\n'));
  console.log(`\n${findings.length} finding(s) across ${storiesChecked} stories`);
  process.exit(1);
}
console.log(`stories audit: ${storiesChecked} stories, 0 findings`);
