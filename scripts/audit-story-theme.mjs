#!/usr/bin/env node
/**
 * Story theme audit — every colour a story paints has a light and a dark answer.
 *
 * The styled stories are what an adopter copies, and they are one design: the demo theme in
 * `apps/storybook/.storybook/story-theme.css` (custom properties, each a `light-dark()` pair)
 * and the Tailwind utilities `tailwind.css` maps onto it. A story that reaches past the theme
 * for `bg-gray-100` or `#374151` looks right on a white canvas and unreadable on a dark one,
 * and nothing else notices: axe runs in one theme, the plays assert behaviour. This script is
 * the gate.
 *
 * What it reports. First, about the theme itself:
 *
 *   T0  a token pair in `story-theme.css` that misses its contrast: every text token on every
 *       neutral surface, every `on-*` on its fill and `*-fg` on its `*-soft` at 4.5:1 (WCAG
 *       1.4.3); fills, the focus ring and `line-strong` against the surfaces at 3:1 (1.4.11) —
 *       in both themes. The stories can only be as readable as the theme.
 *
 * Then, per `*.stories.ts` under `packages/core/src/components`:
 *
 *   T1  a Tailwind colour utility from the stock palette (`text-gray-700`, `bg-white`,
 *       `border-indigo-600/40`, `shadow-black/10`) or with a literal colour in an arbitrary
 *       value (`bg-[#fff]`) that has no `dark:` twin for the same property in the same class
 *       string. Theme utilities (`bg-surface`, `text-fg-muted`, `border-line`, `outline-ring`,
 *       `bg-danger-soft` …) need no twin: they flip on their own.
 *   T2  a literal colour in CSS, an inline style, an SVG attribute or a prop value (`#rrggbb`,
 *       `rgb()`, `hsl()`, `oklch()`, `white`/`black` as a colour value) outside a
 *       `light-dark(…)` pair. Use `var(--demo-…)`, or `light-dark(a, b)` for a one-off.
 *   T3  Tailwind outside a Tailwind story. Tailwind's reset applies only inside a Tailwind
 *       story (`apps/storybook/.storybook/preview.ts`): one named `Tailwind — …`, or with
 *       `parameters: { tailwind: true }`. Every other story renders on the browser's own
 *       defaults, so a utility class in one is half a design. Reported: a `Tailwind — …`
 *       story with `tailwind: false`, a `CSS — …` or Default story with `tailwind: true`, and
 *       any other story that renders a Tailwind utility — checked with Tailwind's own parser
 *       against `tailwind.css`, so `grid`, `sr-only` and `end` are utilities too, and a CSS
 *       story's own class must not be one. The classes looked at: class attributes and
 *       `*-class` / `.xClass` bindings, `xClass:` args, the constants they name, the file's
 *       `meta`, and the render helpers the story calls; plus any string in the story that is
 *       nothing but two or more utilities. `scripts/scan-tailwind-stories.mjs` checks the
 *       rendered page for whatever this misses.
 *
 * A colour that is meant to be the same in both themes (a brand swatch, a chart series, a
 * photo placeholder, the value a colour picker edits) says so:
 *
 *   demo-theme-raw: <reason>            exempts its own line and the next one
 *   demo-theme-raw-start: <reason>      … exempts everything up to
 *   demo-theme-raw-end
 *
 * in whatever comment syntax the spot allows (`//`, CSS or HTML comment).
 *
 * Usage:
 *   pnpm audit:theme                     every stories file
 *   pnpm audit:theme form/switch slider  only files whose path contains one of these
 *   pnpm audit:theme --summary           counts per file instead of every finding
 *
 * Exit code 1 when anything is reported.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, dirname, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..');
const ROOT = join(REPO, 'packages/core/src/components');
const args = process.argv.slice(2);
const SUMMARY = args.includes('--summary');
const filters = args.filter((a) => !a.startsWith('--'));

const walk = (d, out = []) => {
  for (const n of readdirSync(d)) {
    const p = join(d, n);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (n.endsWith('.stories.ts')) out.push(p);
  }
  return out;
};

const PALETTE =
  'slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose';
const PROPS =
  'bg|text|border(?:-[trblxyse])?|ring-offset|ring|outline|fill|stroke|from|via|to|divide|placeholder|decoration|accent|caret|inset-shadow|inset-ring|shadow';
// A colour utility: property, then a stock colour or an arbitrary value holding a literal.
const UTILITY = new RegExp(
  `(?<![\\w-])(${PROPS})-(?:(?:${PALETTE})-(?:50|[1-9]00|950)|white|black|\\[[^\\]\\s]*(?:#[0-9a-fA-F]{3,8}|rgba?\\(|hsla?\\(|oklch\\()[^\\]\\s]*\\])(?:\\/\\d+)?(?![\\w-])`,
  'g',
);
const LITERAL = /#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab|lab|lch|color-mix)\(/g;
const NAMED = new RegExp(
  '(?<![\\w-])(?:color|background(?:-color)?|border(?:-[a-z-]+)?|outline(?:-color)?|fill|stroke|box-shadow|text-shadow|caret-color|accent-color|text-decoration(?:-color)?)\\s*[:=]\\s*["\']?[^;"\'{}]*?\\b(white|black)\\b',
  'g',
);

/** Blanks `[start, end)` in place, keeping newlines so line numbers survive. */
const blank = (chars, start, end) => {
  for (let i = start; i < end; i++) if (chars[i] !== '\n') chars[i] = ' ';
};

/** The file with every span that needs no finding blanked out. */
function mask(src) {
  const chars = [...src];
  // light-dark( … ) with balanced parentheses, across lines; and a color-mix( … ) whose every
  // colour is a theme token, `transparent` or `currentColor` (it stays themed).
  const spans = [];
  for (const m of src.matchAll(/light-dark\(|color-mix\(/g)) {
    let depth = 1;
    let i = m.index + m[0].length;
    while (i < src.length && depth > 0) {
      if (src[i] === '(') depth++;
      else if (src[i] === ')') depth--;
      i++;
    }
    const body = src.slice(m.index, i);
    const themedMix =
      m[0] === 'color-mix(' &&
      !/#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab|lab|lch)\(|\b(?:white|black)\b/.test(
        body.replace(/var\(--demo-[\w-]+\)/g, ''),
      );
    if (m[0] === 'light-dark(' || themedMix) spans.push([m.index, i]);
  }
  for (const [a, b] of spans) blank(chars, a, b);
  // Exempt lines and blocks.
  const lines = src.split('\n');
  let offset = 0;
  let inBlock = false;
  let carry = false;
  for (const line of lines) {
    const end = offset + line.length;
    const starts = /demo-theme-raw-start:\s*\S/.test(line);
    const ends = /demo-theme-raw-end/.test(line);
    const single = /demo-theme-raw:\s*\S/.test(line);
    if (starts) inBlock = true;
    if (inBlock || single || carry) blank(chars, offset, end);
    carry = single;
    if (ends) inBlock = false;
    offset = end + 1;
  }
  return chars.join('');
}

/** The class string around `index`: out to the nearest quote or backtick on each side. */
function classString(text, index) {
  let a = index;
  while (a > 0 && !/['"`]/.test(text[a - 1]) && index - a < 1500) a--;
  let b = index;
  while (b < text.length && !/['"`]/.test(text[b]) && b - index < 1500) b++;
  return text.slice(a, b);
}

const group = (prop) =>
  /^border/.test(prop) ? 'border' : /^(from|via|to)$/.test(prop) ? 'gradient' : prop;

function audit(file) {
  const src = readFileSync(file, 'utf8');
  const text = mask(src);
  const lineOf = (i) => src.slice(0, i).split('\n').length;
  const found = [];

  // T1 — stock-palette utilities with no dark twin.
  const utilitySpans = [];
  for (const m of text.matchAll(UTILITY)) {
    utilitySpans.push([m.index, m.index + m[0].length]);
    // The token this utility sits in, variants included.
    let s = m.index;
    while (s > 0 && !/[\s'"`]/.test(text[s - 1])) s--;
    const token = text.slice(s, m.index + m[0].length);
    if (/(?:^|:)dark:/.test(token)) continue; // this one IS the dark twin
    const prop = group(m[1]);
    const twin = classString(text, m.index)
      .split(/\s+/)
      .some((t) => {
        if (!/(?:^|:)dark:/.test(t)) return false;
        const u = t.slice(t.lastIndexOf(':') + 1).replace(/^!/, '');
        const p = new RegExp(`^(${PROPS})-`).exec(u);
        return !!p && group(p[1]) === prop;
      });
    if (!twin)
      found.push([
        lineOf(m.index),
        'T1',
        `${token} — no dark: twin; use a theme utility or pair it`,
      ]);
  }

  // T2 — literal colours outside light-dark().
  const inUtility = (i) => utilitySpans.some(([a, b]) => i >= a && i < b);
  for (const m of text.matchAll(LITERAL)) {
    if (inUtility(m.index)) continue;
    const before = text.slice(Math.max(0, m.index - 12), m.index);
    if (m[0].startsWith('#')) {
      if (/&$/.test(before)) continue; // &#128269;
      if (/(?:href=["']|url\(["']?|aria-[a-z]+=["'])$/.test(before)) continue; // #fragment
      if (![4, 5, 7, 9].includes(m[0].length)) continue; // not a colour-length hex
      if (/[\w-]$/.test(before)) continue; // part of a longer word
    }
    const line = src.split('\n')[lineOf(m.index) - 1].trim();
    found.push([
      lineOf(m.index),
      'T2',
      `${line.slice(0, 90)} — literal colour; use var(--demo-…) or light-dark()`,
    ]);
  }
  for (const m of text.matchAll(NAMED)) {
    const line = src.split('\n')[lineOf(m.index) - 1].trim();
    found.push([
      lineOf(m.index),
      'T2',
      `${line.slice(0, 90)} — "${m[1]}" as a colour; use var(--demo-…)`,
    ]);
  }

  found.push(...auditTailwind(src, lineOf));

  // One finding per line and rule is enough to send someone there.
  const seen = new Set();
  return found
    .sort((a, b) => a[0] - b[0])
    .filter(([line, rule, msg]) => {
      const key = rule === 'T1' ? `${line}:${msg}` : `${line}:${rule}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

/**
 * Tailwind's own answer to "is this class a utility?", for the stories' stylesheet (so the
 * theme utilities count: `bg-surface`, `text-fg-muted`). `__unstable__loadDesignSystem` is
 * the parser Tailwind's editor tooling uses; it is not a stable API, so a Tailwind upgrade
 * that breaks this line breaks T3 loudly rather than letting it pass.
 */
async function loadUtilityCheck() {
  const storybook = join(REPO, 'apps/storybook');
  const req = createRequire(join(storybook, 'package.json'));
  const tailwind = await import(
    pathToFileURL(req.resolve('tailwindcss').replace(/\.js$/, '.mjs')).href
  );
  const entry = join(storybook, '.storybook/tailwind.css');
  const loadStylesheet = async (id, base) => {
    const path = id.startsWith('.')
      ? resolve(base, id)
      : req.resolve(id === 'tailwindcss' ? 'tailwindcss/index.css' : id);
    return { path, base: dirname(path), content: readFileSync(path, 'utf8') };
  };
  const system = await tailwind.__unstable__loadDesignSystem(readFileSync(entry, 'utf8'), {
    base: dirname(entry),
    loadStylesheet,
  });
  const known = new Map();
  return (token) => {
    if (!known.has(token)) known.set(token, system.candidatesToCss([token])[0] != null);
    return known.get(token);
  };
}
const isUtility = await loadUtilityCheck();

/** The end of the JS expression that starts at `i`: the first `,` `;` or closing bracket at depth 0. */
function expressionEnd(text, i) {
  // Open brackets, innermost last: '`' is a template literal, '${' one of its holes.
  const stack = [];
  let inClass;
  for (; i < text.length; i++) {
    const c = text[i];
    if (stack.at(-1) === '`') {
      if (c === '\\') i++;
      else if (c === '`') stack.pop();
      else if (c === '$' && text[i + 1] === '{') (stack.push('${'), i++);
    } else if (c === '/' && text[i + 1] === '/') {
      // A comment's "aren't" or "(see …" is not code.
      i = text.indexOf('\n', i);
      if (i < 0) return text.length;
    } else if (c === '/' && text[i + 1] === '*') {
      i = text.indexOf('*/', i + 2) + 1;
      if (i <= 0) return text.length;
    } else if (c === '/' && /(?:^|[(,=:[!&|?{};])\s*$/.test(text.slice(Math.max(0, i - 40), i))) {
      // A regex literal (`/^rgb\(/`): its brackets are not code either.
      for (i++, inClass = false; i < text.length && text[i] !== '\n'; i++) {
        if (text[i] === '\\') i++;
        else if (text[i] === '[') inClass = true;
        else if (text[i] === ']') inClass = false;
        else if (text[i] === '/' && !inClass) break;
      }
    } else if (c === "'" || c === '"') {
      for (i++; i < text.length && text[i] !== c && text[i] !== '\n'; i++)
        if (text[i] === '\\') i++;
    } else if (c === '`' || c === '(' || c === '[' || c === '{') stack.push(c);
    else if (c === ')' || c === ']' || c === '}') {
      if (!stack.length) return i;
      stack.pop(); // closing a '${' puts us back in its template literal
    } else if (!stack.length && (c === ',' || c === ';')) return i;
  }
  return i;
}

/** The string literals in a piece of JS, template literals' static text included. */
const literals = (code) =>
  [...code.matchAll(/'((?:\\.|[^'\\\n])*)'|"((?:\\.|[^"\\\n])*)"|`((?:\\.|[^`\\])*)`/g)].map((m) =>
    (m[1] ?? m[2] ?? m[3]).replace(/\$\{[^}]*\}/g, ' '),
  );

/** The top-level declarations of a stories file: name → source, story exports aside. */
function declarations(src) {
  const out = new Map();
  const starts = [
    ...src.matchAll(/^(?:export\s+)?(?:const|let|var|(?:async\s+)?function\*?)\s+(\w+)/gm),
  ];
  for (const m of starts) {
    // A story (an exported object) is not a helper: each story is audited on its own.
    if (
      /^export const \w+\s*(?::[^=\n]+)?=\s*\{/.test(src.slice(m.index, src.indexOf('\n', m.index)))
    )
      continue;
    // A declaration runs to the next line that starts a new statement at column 0.
    const rest = src.slice(m.index + m[0].length);
    const next = /\n(?=[A-Za-z_$@/])/.exec(rest);
    out.set(m[1], src.slice(m.index, m.index + m[0].length + (next?.index ?? rest.length)));
  }
  return out;
}

/**
 * The class strings in `code`: class attributes, `*-class` attributes, `.xClass` bindings,
 * `xClass:` / `class:` / `className:` values, `className =`, `classList.add(…)`. Returns the
 * literal strings and the identifiers named in those spots.
 */
function classSpots(code) {
  const strings = [];
  const names = [];
  const take = (expr) => {
    if (/^\s*\{/.test(expr)) return; // an argTypes entry, not a value
    // A conditional (`tw ? 'flex' : 'row'`, `args.x ?? TW_DEFAULT`) is how a helper shared by
    // both stacks picks its classes; which branch a story takes is the runtime scan's call.
    if (
      /\?|\|\||&&/.test(
        expr.replace(/'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`/g, ''),
      )
    )
      return;
    strings.push(...literals(expr));
    for (const m of expr
      .replace(/'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"/g, '')
      .matchAll(/(?<![\w$.])[A-Za-z_$][\w$]*/g))
      names.push(m[0]);
  };
  // class="…" / label-class='…' (static text, and whatever its ${…} hold)
  for (const m of code.matchAll(
    /(?<![\w$.-])(?:class|className|[\w-]+-class)=(?:"([^"]*)"|'([^']*)')/g,
  )) {
    // The static text, and each ${…} hole (balanced: a hole can hold a template of its own).
    const value = m[1] ?? m[2];
    let text = '';
    for (let i = 0; i < value.length; i++) {
      if (value[i] !== '$' || value[i + 1] !== '{') {
        text += value[i];
        continue;
      }
      const end = expressionEnd(value, i + 2);
      take(value.slice(i + 2, end));
      text += ' ';
      i = end;
    }
    strings.push(text);
  }
  // class=${…} / label-class=${…} / .outerClass=${…}
  for (const m of code.matchAll(/(?<![\w$-])(?:\.?\w*[cC]lass(?:Name)?|[\w-]+-class)=\$\{/g)) {
    const start = m.index + m[0].length;
    take(code.slice(start, expressionEnd(code, start)));
  }
  // outerClass: '…' / class: … / className: …
  for (const m of code.matchAll(/(?<![\w$.-])(['"]?)(\w*Class|class|className)\1\s*:\s*/g)) {
    const start = m.index + m[0].length;
    take(code.slice(start, expressionEnd(code, start)));
  }
  // el.className = '…'; el.classList.add('…'); el.setAttribute('class', '…')
  for (const m of code.matchAll(
    /\.className\s*=(?!=)\s*|\.classList\.(?:add|toggle|replace)\(|\.setAttribute\(\s*['"]class['"]\s*,/g,
  )) {
    const start = m.index + m[0].length;
    take(code.slice(start, expressionEnd(code, start)));
  }
  return { strings, names };
}

/** T3 — Tailwind only where the story is a Tailwind story. */
function auditTailwind(src, lineOf) {
  const found = [];
  const decls = declarations(src);
  const tokens = (s) => s.split(/\s+/).filter((t) => t && !/[$`]/.test(t));
  const utilitiesIn = (strings) => strings.flatMap(tokens).filter(isUtility);
  // A string made of nothing but utilities, two or more: a class list wherever it is passed.
  const classLists = (code) =>
    literals(code).filter((s) => {
      const t = tokens(s);
      return t.length > 1 && t.every(isUtility);
    });

  /**
   * Every utility `code` (a story, or `meta`) renders: its class spots and class lists; the
   * constants named in a class spot, anywhere down the line; the class lists of the constants
   * it passes on (a class map handed to a helper); and the class spots of the helpers it
   * calls, and of the helpers those call.
   */
  const rendered = (code) => {
    const hits = new Set();
    // Comments name things they do not render ("see TW_TOASTS").
    const bare = (text) => text.replace(/\/\*[\s\S]*?\*\/|(^|\s)\/\/[^\n]*/g, '$1');
    const add = (list) => list.forEach((u) => hits.add(u));
    const asClass = new Set();
    const asCode = new Set();
    const isHelper = (n) =>
      /^[^=]*=\s*(?:async\s+)?(?:\(|\w+\s*=>)|^(?:export\s+)?(?:async\s+)?function/.test(
        decls.get(n),
      );
    const visit = (code, top) => {
      const text = bare(code);
      const { strings, names } = classSpots(text);
      add(utilitiesIn(strings));
      if (top) add(classLists(text).flatMap(tokens));
      // A declaration named in a class spot holds classes: every string in it counts.
      for (const n of names) {
        if (!decls.has(n) || asClass.has(n)) continue;
        asClass.add(n);
        add(utilitiesIn(literals(bare(decls.get(n)))));
      }
      for (const m of text.matchAll(/(?<![\w$.'"-])[A-Za-z_$][\w$]*/g)) {
        const n = m[0];
        if (!decls.has(n) || asCode.has(n)) continue;
        asCode.add(n);
        if (isHelper(n)) visit(decls.get(n), false);
        else if (top) add(classLists(bare(decls.get(n))).flatMap(tokens));
      }
    };
    visit(code, true);
    return [...hits];
  };

  const meta = /^(?:const meta\b[^=]*=|export default)\s*\{[\s\S]*?^\}.*$/m.exec(src);
  const metaTailwind = meta && /\btailwind:\s*true\b/.test(meta[0]);
  const metaHits = meta ? rendered(meta[0]) : [];
  let plainStories = 0;

  const stories = [...src.matchAll(/^export const (\w+)\s*(?::\s*\w+(?:<[^>]*>)?)?\s*=\s*\{/gm)];
  for (const m of stories) {
    // The story object itself, not the helpers declared after it.
    const body = src.slice(m.index, expressionEnd(src, m.index + m[0].length - 1));
    // The story's name: its own `name:` (two spaces in), or the one Storybook makes of the export.
    const name =
      /^ {2}name:\s*(['"`])(.*?)\1/m.exec(body)?.[2] ?? m[1].replace(/([a-z])([A-Z])/g, '$1 $2');
    const flag = /\btailwind:\s*(true|false)\b/.exec(body)?.[1];
    const on = flag === 'true' || (flag === undefined && metaTailwind);
    const at = lineOf(m.index);
    const label = `${m[1]} ("${name}")`;
    if (name.startsWith('Tailwind')) {
      if (flag === 'false')
        found.push([at, 'T3', `${label} — a Tailwind story turns Tailwind off`]);
      continue;
    }
    if (on && name.startsWith('CSS'))
      found.push([at, 'T3', `${label} — a CSS story is not a Tailwind story; drop tailwind: true`]);
    if (on && name.startsWith('Default'))
      found.push([at, 'T3', `${label} — a Default story is bare; drop tailwind: true`]);
    if (on) continue;
    plainStories++;
    const hits = rendered(body);
    if (hits.length)
      found.push([
        at,
        'T3',
        `${label} — Tailwind ${hits.length > 1 ? 'utilities' : 'utility'} ${hits.slice(0, 6).join(' ')}${hits.length > 6 ? ' …' : ''} outside a Tailwind story; use plain CSS (rename a class that is one), or mark it parameters: { tailwind: true }`,
      ]);
  }
  if (metaHits.length && plainStories && !metaTailwind)
    found.push([
      lineOf(meta.index),
      'T3',
      `meta — Tailwind ${metaHits.slice(0, 6).join(' ')} reaches every story that is not a Tailwind one; move it into the Tailwind stories`,
    ]);
  return found;
}

/** T0 — the theme's own pairs, in both themes. */
function auditTheme() {
  const css = readFileSync(join(REPO, 'apps/storybook/.storybook/story-theme.css'), 'utf8');
  const token = { light: {}, dark: {} };
  for (const m of css.matchAll(
    /--demo-([\w-]+):\s*light-dark\(\s*(#[0-9a-fA-F]{6})\s*,\s*(#[0-9a-fA-F]{6})\s*\)/g,
  )) {
    token.light[m[1]] = m[2];
    token.dark[m[1]] = m[3];
  }
  const lum = (hex) => {
    const [r, g, b] = [1, 3, 5]
      .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const ratio = (a, b) => {
    const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
  };
  const neutral = ['bg', 'surface', 'subtle', 'muted'];
  const status = ['accent', 'danger', 'success', 'warning', 'info'];
  const pairs = []; // [foreground, background, minimum]
  for (const bg of neutral) {
    for (const fg of ['fg', 'fg-muted', 'fg-subtle', ...status.map((s) => `${s}-fg`)])
      pairs.push([fg, bg, 4.5]);
    pairs.push(['line-strong', bg, 3], ['ring', bg, 3], ['accent', bg, 3]);
  }
  for (const fg of ['fg', 'fg-muted']) pairs.push([fg, 'emphasis', 4.5]);
  for (const s of status) {
    pairs.push([`on-${s}`, s, 4.5], [`${s}-fg`, `${s}-soft`, 4.5]);
    pairs.push(['fg', `${s}-soft`, 4.5], ['fg-muted', `${s}-soft`, 4.5]);
    for (const bg of ['bg', 'surface', 'subtle']) pairs.push([s, bg, 3]);
  }
  pairs.push(['on-accent', 'accent-hover', 4.5], ['bg', 'fg', 4.5]);
  for (const st of ['danger', 'success', 'warning', 'info'])
    pairs.push([`on-${st}`, `${st}-hover`, 4.5]);
  pairs.push(['bg', 'fg-hover', 4.5], ['fg', 'highlight', 4.5]);
  for (let i = 1; i <= 8; i++)
    for (const bg of ['bg', 'surface', 'subtle']) pairs.push([`cat-${i}`, bg, 3]);
  const found = [];
  for (const theme of ['light', 'dark']) {
    for (const [fg, bg, min] of pairs) {
      const a = token[theme][fg];
      const b = token[theme][bg];
      if (!a || !b) {
        found.push(
          `T0  --demo-${a ? bg : fg} is missing or not a light-dark(#rrggbb, #rrggbb) pair`,
        );
        continue;
      }
      const r = ratio(a, b);
      if (r < min)
        found.push(
          `T0  ${theme}: --demo-${fg} (${a}) on --demo-${bg} (${b}) is ${r.toFixed(2)}:1, needs ${min}:1`,
        );
    }
  }
  return [...new Set(found)];
}

const files = walk(ROOT)
  .sort()
  .filter((f) => !filters.length || filters.some((s) => f.includes(s)));
let total = 0;
let dirty = 0;
if (!filters.length) {
  const theme = auditTheme();
  total += theme.length;
  for (const line of theme) console.log(`apps/storybook/.storybook/story-theme.css  ${line}`);
}
for (const file of files) {
  const findings = audit(file);
  if (!findings.length) continue;
  total += findings.length;
  dirty++;
  const rel = relative(REPO, file);
  if (SUMMARY) {
    const by = (r) => findings.filter((f) => f[1] === r).length;
    console.log(
      `${String(findings.length).padStart(5)}  T1 ${by('T1')}  T2 ${by('T2')}  T3 ${by('T3')}  ${rel}`,
    );
  } else {
    for (const [line, rule, msg] of findings) console.log(`${rel}:${line}  ${rule}  ${msg}`);
  }
}
if (total) {
  console.log(`\n${total} finding(s) in ${dirty} of ${files.length} stories file(s)`);
  process.exit(1);
}
console.log(`story theme audit: ${files.length} stories file(s), every colour themed`);
