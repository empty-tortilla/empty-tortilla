#!/usr/bin/env node
// Stories sweep — responsive, accessibility and mobile checks over every Storybook story.
//
// Runs against a built Storybook (`apps/storybook/storybook-static`), served by this script on
// a free port. For each story it records:
//   responsive — horizontal overflow and clipped elements at 1440/1024/768/375/320 px (320 px is
//                the WCAG 1.4.10 reflow width), and again at 320 px under the 1.4.12 text-spacing
//                overrides, plus text clipped by its own box under those overrides;
//   a11y       — axe (wcag2a/2aa/21a/21aa/22aa) on the canvas, a focus-indicator check on every
//                Tab stop (an outline or box-shadow that appears with focus, on the element, a
//                pseudo-element or an ancestor; a resting shadow or a transparent outline does
//                not count; where the styles show nothing, a picture with and without focus
//                decides), the same walk under forced colors (outlines only), running
//                animations under prefers-reduced-motion, and axe + containment after opening
//                the first popup trigger (aria-haspopup / aria-expanded="false") at 375 px: a
//                popup past an inline edge, or past the top or bottom where scrolling cannot
//                reach it;
//   mobile     — touch emulation at 375 px: targets under 24×24 CSS px without the spacing
//                exception (2.5.8), controls named only by `title`, and text inputs whose label
//                suggests a number/email/phone with no matching type or inputmode.
//
//   theme      — the axe pass, the popup pass and a near-white-surface probe run once per theme
//                (`&globals=theme:light|dark`, the toolbar switch in `.storybook/preview.ts`), so a
//                story that is only readable on a white canvas shows up.
//
// Plays never run: `navigator.webdriver` is forced to false, so `inTestRunner` plays stay idle and
// every story is checked at rest, as a person sees it.
//
// Usage: node scripts/sweep-stories.mjs [options]
//   --workers 10          parallel browser contexts
//   --only a,b            only stories whose id contains one of these (e.g. form-switch,form-radio)
//   --styled              only the `Tailwind — …` / `CSS — …` stories
//   --themes light,dark   which themes to check (default both)
//   --base <url>          sweep a running Storybook (http://localhost:6006) instead of serving
//                         apps/storybook/storybook-static
//   --out <file.jsonl>    where to append records (default .cache/sweep-stories.jsonl)
//   --shots <dir>         also write one PNG per story: light and dark side by side, 720 px each;
//                         with --shots-mobile a second one at 375 px
//                         and a third with the first popup open, when the story has one
//   --quick               only the per-theme axe pass (and the shots): the fast loop while
//                         restyling a story; run without it before calling the story done
//   --report              print the findings of this run, one block per story; overflow in a
//                         bare story is printed as a note, not a finding (see findingsOf)
//   --fresh               start the output file over;  --retry-errors  redo the errored stories
// Output: the JSONL (appended per story, so a rerun resumes) and, at the end, the same records
// as one JSON array next to it.
/* global document, window, getComputedStyle, Navigator, requestAnimationFrame, setTimeout, fetch */
import { createServer } from 'node:http';
import {
  readFileSync,
  existsSync,
  appendFileSync,
  writeFileSync,
  statSync,
  mkdirSync,
} from 'node:fs';
import { join, extname, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(join(root, 'packages/core/package.json'));
const { chromium } = require('@playwright/test');
const { default: AxeBuilder } = await import(require.resolve('@axe-core/playwright'));

const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i === -1 ? fallback : args[i + 1];
};
const WORKERS = Number(opt('workers', 10));
const ONLY = opt('only', '').split(',').filter(Boolean);
const STYLED = args.includes('--styled');
const THEMES = opt('themes', 'light,dark').split(',').filter(Boolean);
const EXTERNAL = opt('base', '').replace(/\/$/, '');
const SHOTS = opt('shots', '') && resolve(opt('shots', ''));
const SHOTS_MOBILE = args.includes('--shots-mobile');
const REPORT = args.includes('--report');
const QUICK = args.includes('--quick');
const FRESH = args.includes('--fresh');
const RETRY = args.includes('--retry-errors');
const STATIC = join(root, 'apps/storybook/storybook-static');
const JSONL = opt('out', '') ? resolve(opt('out', '')) : join(root, '.cache/sweep-stories.jsonl');
const JSON_OUT = JSONL.replace(/\.jsonl$/, '') + '.json';
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
mkdirSync(dirname(JSONL), { recursive: true });
const WIDTHS = [1440, 1024, 768, 375, 320];
const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

// --- static server ---------------------------------------------------------------------------
const TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.map': 'application/json',
};
const server = createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  let file = join(STATIC, path);
  if (!file.startsWith(STATIC)) return res.writeHead(403).end();
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  if (!existsSync(file)) return res.writeHead(404).end();
  res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
  res.end(readFileSync(file));
});
if (!EXTERNAL) await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = EXTERNAL || `http://127.0.0.1:${server.address().port}`;

// --- story list ------------------------------------------------------------------------------
const index = EXTERNAL
  ? (await (await fetch(`${BASE}/index.json`)).json()).entries
  : JSON.parse(readFileSync(join(STATIC, 'index.json'), 'utf8')).entries;
const isStyled = (name) => /^(Tailwind|CSS) —/.test(name);
let stories = Object.values(index)
  .filter((e) => e.type === 'story')
  .map((e) => ({ id: e.id, title: e.title, name: e.name }));
if (ONLY.length) stories = stories.filter((s) => ONLY.some((o) => s.id.includes(o)));
if (STYLED) stories = stories.filter((s) => isStyled(s.name));
if (FRESH && existsSync(JSONL)) writeFileSync(JSONL, '');
if (RETRY && existsSync(JSONL)) {
  // Drop the records that hit a harness error, so this run sweeps those stories again.
  const kept = readFileSync(JSONL, 'utf8')
    .split('\n')
    .filter(Boolean)
    .filter((l) => !JSON.parse(l).errors.length);
  writeFileSync(JSONL, kept.map((l) => l + '\n').join(''));
}
const done = new Set(
  existsSync(JSONL)
    ? readFileSync(JSONL, 'utf8')
        .split('\n')
        .filter(Boolean)
        .map((l) => JSON.parse(l).id)
    : [],
);
const todo = stories.filter((s) => !done.has(s.id));
console.log(`${stories.length} stories, ${done.size} already swept, ${todo.length} to go`);

// --- in-page probes (serialised into the page) -----------------------------------------------
const INIT = () => {
  Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false });
};

/** Waits for the canvas to render; then, softly, for every library element to hydrate. */
async function ready(page) {
  await page.waitForFunction(
    () => {
      const r = document.querySelector('#storybook-root');
      return !!r && r.children.length > 0;
    },
    null,
    { timeout: 10000 },
  );
  // An element a story renders but never registers stays unhydrated forever; don't fail on it.
  await page
    .waitForFunction(
      () =>
        ![...document.querySelectorAll('*')].some(
          (e) => e.tagName.startsWith('EMPTY-TORTILLA-') && !e.classList.contains('hydrated'),
        ),
      null,
      { timeout: 4000 },
    )
    .catch(() => {});
  await page.evaluate(
    () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))),
  );
}

/** Overflow + clipped elements at the current viewport width. */
const LAYOUT = () => {
  const vw = document.documentElement.clientWidth;
  const overflow = document.documentElement.scrollWidth - vw;
  const describe = (e) => {
    const part = e.getAttribute('data-part');
    const name = e.getAttribute('data-empty-tortilla-component-name');
    return (
      e.tagName.toLowerCase() +
      (name ? `[name=${name}]` : '') +
      (part ? `[part=${part}]` : '') +
      (e.id ? `#${e.id.slice(0, 30)}` : '')
    );
  };
  // An element is "clipped" when it lies past the viewport's inline edges and no ancestor is a
  // scroll container or clips on purpose (a carousel track, a marquee).
  const clipsOnPurpose = (e) => {
    for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) {
      const s = getComputedStyle(a);
      if (/(auto|scroll|hidden|clip)/.test(s.overflowX)) return true;
    }
    return false;
  };
  const clipped = [];
  for (const e of document.querySelectorAll('#storybook-root *')) {
    const r = e.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    const s = getComputedStyle(e);
    if (s.visibility === 'hidden' || s.position === 'fixed') continue;
    if ((r.right > vw + 1 || r.left < -1) && !clipsOnPurpose(e)) {
      clipped.push(describe(e));
      if (clipped.length >= 6) break;
    }
  }
  return { overflow: overflow > 1 ? overflow : 0, clipped };
};

/** Text clipped by its own box (overflow hidden/clip) — the 1.4.12 failure mode. */
const TEXT_CLIP = () => {
  const out = [];
  for (const e of document.querySelectorAll('#storybook-root *')) {
    const s = getComputedStyle(e);
    if (!/(hidden|clip)/.test(s.overflowX + s.overflowY)) continue;
    // An ellipsis says "there is more": single-line (`text-overflow`) or multi-line (a line clamp).
    const clamp = s.webkitLineClamp || s.getPropertyValue('-webkit-line-clamp');
    if (
      s.textOverflow === 'ellipsis' ||
      (clamp && clamp !== 'none') ||
      e.matches('[class*="sr-only"],[data-part*="sr"]')
    )
      continue;
    const hasText = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (!hasText) continue;
    if (e.clientWidth <= 2 && e.clientHeight <= 2) continue; // visually-hidden pattern
    if (e.scrollHeight > e.clientHeight + 2 || e.scrollWidth > e.clientWidth + 2) {
      out.push(
        e.tagName.toLowerCase() +
          (e.getAttribute('data-part') ? `[part=${e.getAttribute('data-part')}]` : ''),
      );
      if (out.length >= 6) break;
    }
  }
  return out;
};

const TEXT_SPACING_CSS =
  '* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; } p { margin-bottom: 2em !important; }';

/**
 * What can draw a focus indicator on an element: its outline, box-shadow, border and background,
 * and the same on its `::before` / `::after`. Read once before the first Tab (`SNAPSHOT_REST`) and
 * again on each stop (`FOCUS_RING`), so an indicator is something that CHANGED with focus — a
 * card's resting shadow or a transparent outline is not one.
 */
const SNAPSHOT_REST = () => {
  // A border only counts while it paints: a colour on a 0px border is nothing to see. (The
  // computed width of a border with no style is 0.)
  const border = (s) =>
    s.borderWidth.split(' ').some((w) => parseFloat(w) > 0)
      ? `${s.borderColor} ${s.borderWidth} ${s.borderStyle}`
      : '';
  window.__m6border = border;
  const read = (e, pseudo) => {
    const s = getComputedStyle(e, pseudo);
    if (pseudo && (s.content === 'none' || s.display === 'none')) return null;
    return {
      o:
        s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0
          ? `${s.outlineStyle} ${s.outlineWidth} ${s.outlineColor}`
          : '',
      sh: s.boxShadow,
      bd: border(s),
      bg: `${s.backgroundColor} ${s.backgroundImage}`,
    };
  };
  const rest = new WeakMap();
  // Whatever holds focus already (an autofocus, a focus trap) is not at rest: leave its chain out.
  const held = new Set();
  let a = document.activeElement;
  while (a && a.shadowRoot && a.shadowRoot.activeElement) a = a.shadowRoot.activeElement;
  if (a && a !== document.body) for (let p = a; p; p = p.parentElement) held.add(p);
  for (const e of document.querySelectorAll('body *')) {
    if (held.has(e)) continue;
    rest.set(e, [read(e), read(e, '::before'), read(e, '::after')]);
  }
  window.__m6rest = rest;
};

/**
 * The focused element's indicator, after a real Tab press. `outline` / `shadow` are on the element
 * itself, `wrapper` on an ancestor or a pseudo-element (focus-within, `has-[:focus-visible]`),
 * `change` is a border or background change only (visible, but weak). Under forced colours pass
 * `true`: only an outline survives there, and its colour is forced, so a transparent one counts
 * (the browser repaints a focused control's border in the highlight colour there; that is a
 * `change`, not a ring).
 */
const FOCUS_RING = (forced) => {
  let a = document.activeElement;
  while (a && a.shadowRoot && a.shadowRoot.activeElement) a = a.shadowRoot.activeElement;
  if (!a || a === document.body) return null;
  const rest = window.__m6rest;
  const alpha = (c) => {
    if (!c || c === 'transparent') return 0;
    const slash = /\/\s*([\d.]+)(%?)\s*\)\s*$/.exec(c);
    if (slash) return Number(slash[1]) / (slash[2] ? 100 : 1);
    const rgba = /^rgba\((?:[^,]+,){3}\s*([\d.]+)\s*\)$/.exec(c);
    return rgba ? Number(rgba[1]) : 1;
  };
  // A box-shadow paints when one of its layers has a colour and some extent.
  const paints = (shadow) => {
    if (!shadow || shadow === 'none') return false;
    return shadow.split(/,(?![^(]*\))/).some((layer) => {
      const colour =
        /(rgba?\([^)]*\)|color\([^)]*\)|oklch\([^)]*\)|oklab\([^)]*\)|#[0-9a-f]+)/i.exec(layer);
      const lengths = (layer.replace(colour?.[0] ?? '', '').match(/-?[\d.]+px/g) ?? []).map(
        parseFloat,
      );
      return alpha(colour?.[0] ?? 'black') > 0 && lengths.some((n) => n !== 0);
    });
  };
  let outline = false;
  let shadow = false;
  let wrapper = false;
  let change = false;
  let depth = 0;
  for (let e = a; e && e !== document.body; e = e.parentElement, depth++) {
    const before = rest?.get(e);
    ['', '::before', '::after'].forEach((pseudo, i) => {
      const s = getComputedStyle(e, pseudo || undefined);
      if (pseudo && (s.content === 'none' || s.display === 'none')) return;
      const was = before?.[i];
      const own = depth === 0 && !pseudo;
      const o =
        s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0
          ? `${s.outlineStyle} ${s.outlineWidth} ${s.outlineColor}`
          : '';
      // With no resting state to compare (a node rendered since, or one that held focus on
      // load), only what is drawn close to the element is taken as its indicator.
      const isNew = (now, then) => (before ? !was || then !== now : depth <= 3);
      if (o && (forced || alpha(s.outlineColor) > 0) && isNew(o, was?.o)) {
        if (own) outline = true;
        else wrapper = true;
      }
      if (!forced && paints(s.boxShadow) && isNew(s.boxShadow, was?.sh)) {
        if (own) shadow = true;
        else wrapper = true;
      }
      if (before && was) {
        if (
          was.bd !== window.__m6border(s) ||
          was.bg !== `${s.backgroundColor} ${s.backgroundImage}`
        )
          change = true;
      }
    });
  }
  const inRoot = !!a.closest('#storybook-root');
  return {
    el:
      a.tagName.toLowerCase() +
      (a.getAttribute('role') ? `[role=${a.getAttribute('role')}]` : '') +
      (a.getAttribute('data-part') ? `[part=${a.getAttribute('data-part')}]` : ''),
    outline,
    shadow,
    wrapper,
    change,
    scriptOnly: a.getAttribute('tabindex') === '-1',
    inRoot,
  };
};

/** The focused element's box plus a margin for a ring around it, clipped to the viewport. */
const FOCUS_BOX = () => {
  let a = document.activeElement;
  while (a && a.shadowRoot && a.shadowRoot.activeElement) a = a.shadowRoot.activeElement;
  if (!a || a === document.body) return null;
  const r = a.getBoundingClientRect();
  const x = Math.max(0, Math.floor(r.left) - 10);
  const y = Math.max(0, Math.floor(r.top) - 10);
  const right = Math.min(document.documentElement.clientWidth, Math.ceil(r.right) + 10);
  const bottom = Math.min(document.documentElement.clientHeight, Math.ceil(r.bottom) + 10);
  if (right - x < 1 || bottom - y < 1) return null;
  window.__m6focused = a;
  return { x, y, width: right - x, height: bottom - y, sig: `${a.tagName}.${a.className}` };
};

/**
 * Near-white painted surfaces — run in the dark theme, where one is almost always a colour the
 * story forgot to theme (a hard-coded `#fff` panel). Small marks (a thumb, a dot) are skipped.
 */
const LIGHT_SURFACES = () => {
  const out = [];
  const seen = new Set();
  for (const e of document.querySelectorAll('body *')) {
    if (e.closest('#storybook-docs, .sb-wrapper, script, style')) continue;
    const r = e.getBoundingClientRect();
    if (r.width < 24 || r.height < 24 || r.width * r.height < 900) continue;
    const s = getComputedStyle(e);
    if (s.visibility === 'hidden' || s.display === 'none' || Number(s.opacity) < 0.5) continue;
    const m = /rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)/.exec(s.backgroundColor);
    if (!m) continue;
    const [red, green, blue, alpha] = [m[1], m[2], m[3], m[4] ?? 1].map(Number);
    if (alpha < 0.9) continue;
    const lin = (v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
    const lum = 0.2126 * lin(red) + 0.7152 * lin(green) + 0.0722 * lin(blue);
    if (lum < 0.8) continue;
    const part = e.getAttribute('data-part');
    const label =
      e.tagName.toLowerCase() +
      (part ? `[part=${part}]` : '') +
      (e.className && typeof e.className === 'string'
        ? `.${e.className.trim().split(/\s+/).slice(0, 2).join('.')}`
        : '') +
      ` ${Math.round(r.width)}x${Math.round(r.height)} ${s.backgroundColor}`;
    if (seen.has(label)) continue;
    seen.add(label);
    out.push(label);
    if (out.length >= 6) break;
  }
  return out;
};

const RUNNING_ANIMATIONS = () =>
  document
    .getAnimations()
    .filter((an) => {
      if (an.playState !== 'running') return false;
      const t = an.effect?.getComputedTiming?.();
      return t && (t.duration > 0 || t.iterations === Infinity);
    })
    .map((an) => {
      const target = an.effect?.target;
      const el = target
        ? target.tagName.toLowerCase() +
          (target.getAttribute?.('data-part') ? `[part=${target.getAttribute('data-part')}]` : '')
        : '?';
      return `${an.animationName ?? an.transitionProperty ?? an.constructor.name}@${el}`;
    })
    .slice(0, 6);

const TARGETS = () => {
  const SEL =
    'a[href],button,input:not([type=hidden]),select,textarea,summary,[role=button],[role=checkbox],[role=radio],[role=switch],[role=tab],[role=menuitem],[role=option],[role=slider],[role=link],[role=spinbutton],[role=treeitem],[role=gridcell][tabindex],[tabindex]:not([tabindex="-1"])';
  const vis = [];
  for (const e of document.querySelectorAll(
    `#storybook-root ${SEL.split(',').join(',#storybook-root ')}`,
  )) {
    const r = e.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    const s = getComputedStyle(e);
    if (s.visibility === 'hidden' || s.opacity === '0' || s.pointerEvents === 'none') continue;
    if (e.closest('[inert],[aria-hidden="true"]')) continue;
    // Inline exception: a link inside a run of text.
    if (e.tagName === 'A' && s.display === 'inline') {
      const p = e.parentElement;
      if (p && [...p.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
    }
    vis.push({ e, r });
  }
  // A visually-hidden native input under a larger custom control is not the target.
  const small = [];
  for (const { e, r } of vis) {
    if (r.width >= 24 && r.height >= 24) continue;
    if (r.width <= 2 || r.height <= 2) continue;
    // Spacing exception: a 24 px circle on its centre touches no other target's circle.
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    const crowded = vis.some(({ e: o, r: q }) => {
      if (o === e || o.contains(e) || e.contains(o)) return false;
      const ox = q.left + q.width / 2;
      const oy = q.top + q.height / 2;
      return Math.hypot(ox - cx, oy - cy) < 24;
    });
    if (!crowded) continue;
    small.push(
      `${e.tagName.toLowerCase()}${e.getAttribute('role') ? `[role=${e.getAttribute('role')}]` : ''}${e.getAttribute('data-part') ? `[part=${e.getAttribute('data-part')}]` : ''} ${Math.round(r.width)}x${Math.round(r.height)}`,
    );
    if (small.length >= 6) break;
  }
  // Named only by title — the name is a hover tooltip on touch.
  const titleOnly = [];
  for (const { e } of vis) {
    if (!e.hasAttribute('title')) continue;
    if (e.getAttribute('aria-label') || e.getAttribute('aria-labelledby')) continue;
    if ((e.textContent || '').trim()) continue;
    titleOnly.push(
      e.tagName.toLowerCase() +
        (e.getAttribute('data-part') ? `[part=${e.getAttribute('data-part')}]` : ''),
    );
  }
  // Inputs whose label suggests a keypad the input does not ask for.
  const keypad = [];
  for (const i of document.querySelectorAll('#storybook-root input')) {
    if (!['text', ''].includes(i.getAttribute('type') ?? '')) continue;
    if (i.getAttribute('inputmode') || i.getAttribute('role') === 'combobox') continue;
    const label = [
      i.getAttribute('aria-label'),
      i.getAttribute('placeholder'),
      i.getAttribute('name'),
      i.getAttribute('autocomplete'),
      i.labels?.[0]?.textContent,
      i.getAttribute('aria-labelledby') &&
        document.getElementById(i.getAttribute('aria-labelledby'))?.textContent,
    ]
      .filter(Boolean)
      .join(' ');
    if (
      /\b(phone|tel|e-?mail|zip|postal|post ?code|otp|pin|amount|quantity|qty|age|price)\b/i.test(
        label,
      )
    )
      keypad.push(label.trim().slice(0, 40));
  }
  return { small, titleOnly: titleOnly.slice(0, 6), keypad: keypad.slice(0, 6) };
};

/** Opens the first popup trigger in the canvas; returns its description or null. */
const OPEN_FIRST_POPUP = () => {
  const t = document.querySelector(
    '#storybook-root [aria-haspopup]:not([aria-haspopup="false"]):not([disabled]), #storybook-root [aria-expanded="false"]:not([disabled])',
  );
  if (!t) return null;
  t.scrollIntoView({ block: 'center' });
  t.click();
  return (
    t.tagName.toLowerCase() + (t.getAttribute('role') ? `[role=${t.getAttribute('role')}]` : '')
  );
};

/**
 * Visible popups that cannot be brought into view. Past an inline edge always counts. Past the
 * top or bottom counts only when scrolling cannot reach it: a popup pinned to the viewport
 * (`position: fixed`, the top layer, or a locked page), or one above the start of the document. A popup inside a
 * scroll container (a time-picker column) is measured by the part its container shows.
 */
const POPUP_CONTAINMENT = () => {
  const vw = document.documentElement.clientWidth;
  const vh = document.documentElement.clientHeight;
  // A scroll lock (an open modal) pins everything: the page cannot scroll to what is cut off.
  const locked = [document.documentElement, document.body].some((el) =>
    /(hidden|clip)/.test(getComputedStyle(el).overflowY),
  );
  const out = [];
  for (const e of document.querySelectorAll(
    '[role=dialog],[role=alertdialog],[role=listbox],[role=menu],[role=tooltip],[data-part=panel],[popover]',
  )) {
    const box = e.getBoundingClientRect();
    if (!box.width || !box.height) continue;
    const s = getComputedStyle(e);
    if (s.display === 'none' || s.visibility === 'hidden') continue;
    const r = { left: box.left, right: box.right, top: box.top, bottom: box.bottom };
    let pinned = locked || s.position === 'fixed' || e.matches(':popover-open, dialog:modal');
    for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) {
      const as = getComputedStyle(a);
      if (as.position === 'fixed') pinned = true;
      const q = a.getBoundingClientRect();
      if (/(auto|scroll|hidden|clip)/.test(as.overflowX)) {
        r.left = Math.max(r.left, q.left);
        r.right = Math.min(r.right, q.right);
      }
      if (/(auto|scroll|hidden|clip)/.test(as.overflowY)) {
        r.top = Math.max(r.top, q.top);
        r.bottom = Math.min(r.bottom, q.bottom);
      }
    }
    if (r.right <= r.left || r.bottom <= r.top) continue; // scrolled out of its container
    const inline = r.left < -1 || r.right > vw + 1;
    const block = pinned
      ? r.top < -1 || r.bottom > vh + 1
      : r.top + document.documentElement.scrollTop < -1;
    if (inline || block)
      out.push(
        `${e.getAttribute('role') ?? e.getAttribute('data-part') ?? e.tagName.toLowerCase()} [${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.right)},${Math.round(r.bottom)}] in ${vw}x${vh}${pinned ? ' (pinned)' : ''}`,
      );
  }
  return out.slice(0, 4);
};

// --- per-story sweep -------------------------------------------------------------------------
async function axe(page) {
  // An entrance animation caught half way (text fading in) reads as low contrast: let the ones
  // that end, end. A spinner never does, so it is left running.
  await page.evaluate(() =>
    Promise.race([
      Promise.allSettled(
        document
          .getAnimations()
          .filter(
            (an) =>
              an.playState === 'running' &&
              an.effect?.getComputedTiming?.().iterations !== Infinity,
          )
          .map((an) => an.finished),
      ),
      new Promise((done) => setTimeout(done, 1000)),
    ]),
  );
  // Storybook's a11y addon may still run its own axe (another version) after render; wait it out.
  let res;
  for (let attempt = 0; ; attempt++) {
    try {
      res = await new AxeBuilder({ page }).include('#storybook-root').withTags(AXE_TAGS).analyze();
      break;
    } catch (e) {
      if (attempt >= 8 || !/already running|unknown rule/.test(String(e.message))) throw e;
      await page.waitForTimeout(400);
    }
  }
  return res.violations.map((v) => ({
    id: v.id,
    impact: v.impact,
    nodes: v.nodes.length,
    sample: v.nodes.slice(0, 2).map((n) => String(n.target.join(' ')).slice(0, 120)),
  }));
}

async function load(page, id, theme = 'light') {
  await page.goto(
    `${BASE}/iframe.html?id=${id}&viewMode=story&globals=a11y.manual:!true;theme:${theme}`,
    { waitUntil: 'load' },
  );
  await ready(page);
}

/**
 * An indicator the page's own styles cannot show us: one drawn on a pseudo-element no script can
 * read (a range input's thumb). The last resort when the styles say "none": take the element's
 * picture with focus and without, and see whether anything moved.
 */
async function paintsOnFocus(page, cache) {
  const box = await page.evaluate(FOCUS_BOX);
  if (!box) return false;
  const { sig, ...clip } = box;
  if (cache.has(sig)) return cache.get(sig);
  const shot = () => page.screenshot({ clip, animations: 'disabled', caret: 'hide' });
  const focused = await shot();
  await page.evaluate(() => window.__m6focused.blur());
  const blurred = await shot();
  // The keyboard was the last input, so this focus is `:focus-visible` again.
  await page.evaluate(() => window.__m6focused.focus({ preventScroll: true }));
  const differs = !focused.equals(blurred);
  cache.set(sig, differs);
  return differs;
}

/**
 * Tab through the canvas; every stop needs a visible indicator. Returns the stops that lack one
 * (`missing`, one line per kind of element, and `missingAt`, every such stop by number), the ones
 * shown by a border or background change alone (`weak`), and the first stop. Under forced colours
 * (`forced`) only an outline counts.
 */
async function focusWalk(page, forced = false) {
  const missingAt = {};
  const weakAt = {};
  const pixels = new Map();
  let stops = 0;
  let first = null;
  await page.mouse.click(1, 1);
  await page.evaluate(SNAPSHOT_REST);
  for (let i = 0; i < 40; i++) {
    await page.keyboard.press('Tab');
    let f = await page.evaluate(FOCUS_RING, forced);
    if (i === 0) first = f;
    if (!f || !f.inRoot) {
      if (stops) break; // left the canvas
      continue;
    }
    if (!stops) first = f;
    stops++;
    const shown = (x) => x.outline || x.shadow || x.wrapper || x.painted;
    if (!shown(f)) {
      // A ring that fades in (a transition on the outline colour) reads as absent on its first frame.
      await page.waitForTimeout(300);
      f = (await page.evaluate(FOCUS_RING, forced)) ?? f;
      if (!shown(f) && !f.change) f.painted = await paintsOnFocus(page, pixels);
      if (stops === 1) first = f;
    }
    if (shown(f)) continue;
    const label = `${f.el}${f.scriptOnly ? ' (tabindex=-1, focused by script)' : ''}`;
    if (f.change && !forced) weakAt[stops] = label;
    else missingAt[stops] = label;
  }
  // One line per kind of element: "stop 3: button[part=item] ×12".
  const lines = (at) => {
    const kinds = new Map();
    for (const [stop, label] of Object.entries(at)) {
      const kind = kinds.get(label) ?? { stop, count: 0 };
      kind.count++;
      kinds.set(label, kind);
    }
    return [...kinds]
      .map(([label, k]) => `stop ${k.stop}: ${label}${k.count > 1 ? ` ×${k.count}` : ''}`)
      .slice(0, 8);
  };
  return { stops, missing: lines(missingAt), weak: lines(weakAt), missingAt, first };
}

/** Light and dark, 720 px each, side by side in one image (or 375 px each for the mobile shot). */
async function shoot(ctx, story) {
  // Crop to what the story paints, not to the viewport: most stories are a few lines tall.
  const contentHeight = () => {
    let bottom = 0;
    for (const e of document.querySelectorAll('body *')) {
      const r = e.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      if (getComputedStyle(e).visibility === 'hidden') continue;
      bottom = Math.max(bottom, r.bottom);
    }
    return Math.min(1100, Math.max(96, Math.ceil(bottom) + 16));
  };
  const grab = async (page, theme, width, popup) => {
    await load(page, story.id, theme);
    await page.setViewportSize({ width, height: 600 });
    if (popup) {
      if (!(await page.evaluate(OPEN_FIRST_POPUP))) return null;
      await page.waitForTimeout(450);
    } else await page.waitForTimeout(250);
    const height = await page.evaluate(contentHeight);
    return (
      await page.screenshot({ clip: { x: 0, y: 0, width, height }, animations: 'disabled' })
    ).toString('base64');
  };
  const sheet = async (width, suffix, popup = false) => {
    const shots = [];
    for (const theme of THEMES) {
      const data = await grab(ctx.desk, theme, width, popup);
      if (!data) return;
      shots.push([theme, data]);
    }
    await ctx.desk.setViewportSize({
      width: width * shots.length + 16 * (shots.length + 1),
      height: 600,
    });
    await ctx.desk.setContent(
      `<body style="margin:0;padding:16px;background:#888;display:flex;gap:16px;align-items:flex-start;font:12px system-ui">${shots
        .map(
          ([theme, data]) =>
            `<figure style="margin:0"><figcaption style="color:#fff;padding:0 0 4px">${theme}${popup ? ', first popup open' : ''}</figcaption><img style="display:block" width="${width}" src="data:image/png;base64,${data}"></figure>`,
        )
        .join('')}</body>`,
    );
    await ctx.desk.waitForTimeout(50);
    await ctx.desk.screenshot({ path: join(SHOTS, `${story.id}${suffix}.png`), fullPage: true });
  };
  await sheet(720, '');
  await sheet(720, '.open', true);
  if (SHOTS_MOBILE) await sheet(375, '.mobile');
}

async function sweepStory(ctx, story) {
  const rec = { id: story.id, title: story.title, name: story.name, errors: [] };
  const step = async (label, fn) => {
    try {
      await fn();
    } catch (e) {
      rec.errors.push(`${label}: ${String(e.message).split('\n')[0].slice(0, 160)}`);
    }
  };

  // Responsive + axe + focus ring (desktop context).
  const p = ctx.desk;
  await step('load', () => load(p, story.id));
  rec.layout = {};
  for (const w of QUICK ? [] : WIDTHS) {
    await step(`layout@${w}`, async () => {
      await p.setViewportSize({ width: w, height: 800 });
      await p.waitForTimeout(80);
      rec.layout[w] = await p.evaluate(LAYOUT);
    });
  }
  if (!QUICK)
    await step('textSpacing', async () => {
      await p.setViewportSize({ width: 320, height: 800 });
      await p.addStyleTag({ content: TEXT_SPACING_CSS });
      await p.waitForTimeout(80);
      rec.textSpacing = { ...(await p.evaluate(LAYOUT)), textClipped: await p.evaluate(TEXT_CLIP) };
    });
  // Once per theme: axe at rest, then with the first popup open. The light results keep their
  // old place on the record (`axe`, `popup`); the dark ones sit under `dark`.
  for (const theme of THEMES) {
    const into = theme === 'light' ? rec : (rec[theme] = {});
    await step(`axe[${theme}]`, async () => {
      await load(p, story.id, theme);
      await p.setViewportSize({ width: 1024, height: 800 });
      into.axe = await axe(p);
      if (theme === 'dark') into.lightSurfaces = await p.evaluate(LIGHT_SURFACES);
    });
    if (theme === THEMES[0] && !QUICK) {
      await step('focus', async () => {
        const { first, ...walk } = await focusWalk(p);
        rec.focus = first;
        rec.focusWalk = walk;
      });
    }
    await step(`popup[${theme}]`, async () => {
      if (QUICK) return;
      await load(p, story.id, theme);
      await p.setViewportSize({ width: 375, height: 700 });
      const trigger = await p.evaluate(OPEN_FIRST_POPUP);
      if (!trigger) return;
      await p.waitForTimeout(450);
      into.popup = {
        trigger,
        outside: await p.evaluate(POPUP_CONTAINMENT),
        axe: await axe(p),
      };
      if (theme === 'dark') into.popup.lightSurfaces = await p.evaluate(LIGHT_SURFACES);
    });
  }

  // Forced colors + reduced motion.
  const f = ctx.forced;
  await step('forced', async () => {
    if (QUICK) return;
    await load(f, story.id);
    rec.reducedMotion = await f.evaluate(RUNNING_ANIMATIONS);
    const { first, ...walk } = await focusWalk(f, true);
    rec.forcedFocus = first;
    rec.forcedWalk = walk;
  });

  // Mobile.
  const m = ctx.mobile;
  await step('mobile', async () => {
    if (QUICK) return;
    await load(m, story.id);
    rec.mobile = await m.evaluate(TARGETS);
  });
  if (SHOTS) await step('shots', () => shoot(ctx, story));
  return rec;
}

// --- report ----------------------------------------------------------------------------------
/**
 * The findings of one record as lines, and its notes. Both empty when the story is clean.
 *
 * In a bare story (any story not named `Tailwind — …` / `CSS — …`) overflow past the viewport,
 * at a width or under text spacing, is a note and not a finding (sweep O2, user 2026-11-28): bare
 * markup is laid out by browser defaults and the demo content, and the stylesheet that makes it
 * reflow is the consumer's. Read each note all the same: it is a finding after all when what
 * overflows was sized by the library (an inline style or a fixed size the component writes).
 * Text clipped by its own box stays a finding in every story: in bare markup only the library,
 * or a story's `default-unstyled-exception` geometry, can clip.
 */
function findingsOf(r) {
  const out = [];
  const notes = [];
  const bare = !isStyled(r.name ?? '');
  const reflow = bare ? notes : out;
  for (const e of r.errors ?? []) out.push(`harness error — ${e}`);
  for (const [w, l] of Object.entries(r.layout ?? {})) {
    if (l.overflow || l.clipped.length)
      reflow.push(
        `reflow @${w}px — overflow ${l.overflow}px; past the edge: ${l.clipped.join(', ') || '—'}`,
      );
  }
  const ts = r.textSpacing;
  if (ts && (ts.overflow || ts.clipped.length))
    reflow.push(
      `text spacing @320px — overflow ${ts.overflow}px; past the edge: ${ts.clipped.join(', ') || '—'}`,
    );
  if (ts?.textClipped.length)
    out.push(`text spacing @320px — clipped text: ${ts.textClipped.join(', ')}`);
  const axeLines = (label, list) => {
    for (const v of list ?? [])
      out.push(`axe ${label} — ${v.id} (${v.impact}) ×${v.nodes}: ${v.sample.join(' | ')}`);
  };
  axeLines('[light]', r.axe);
  axeLines('[light, popup open]', r.popup?.axe);
  axeLines('[dark]', r.dark?.axe);
  axeLines('[dark, popup open]', r.dark?.popup?.axe);
  if (r.popup?.outside?.length)
    out.push(`popup leaves the 375px viewport — ${r.popup.outside.join('; ')}`);
  for (const s of new Set([
    ...(r.dark?.lightSurfaces ?? []),
    ...(r.dark?.popup?.lightSurfaces ?? []),
  ]))
    out.push(`near-white surface in the dark theme — ${s}`);
  for (const m of r.focusWalk?.missing ?? []) out.push(`no visible focus indicator — ${m}`);
  for (const m of r.focusWalk?.weak ?? [])
    out.push(`focus shown only by a border or background change — ${m}`);
  // Lost in forced colours: a stop with no outline there that does have an indicator normally
  // (a stop with none at all is already listed above; the two walks number their stops alike).
  const lost = new Map();
  for (const [stop, label] of Object.entries(r.forcedWalk?.missingAt ?? {})) {
    if (r.focusWalk?.missingAt?.[stop]) continue;
    const kind = lost.get(label) ?? { stop, count: 0 };
    kind.count++;
    lost.set(label, kind);
  }
  for (const [label, k] of lost)
    out.push(
      `focus indicator lost in forced colors — stop ${k.stop}: ${label}${k.count > 1 ? ` ×${k.count}` : ''} (use an outline, not a box-shadow)`,
    );
  if (r.reducedMotion?.length)
    out.push(`motion under prefers-reduced-motion — ${r.reducedMotion.join(', ')}`);
  if (r.mobile?.small?.length) out.push(`touch targets under 24px — ${r.mobile.small.join(', ')}`);
  if (r.mobile?.titleOnly?.length)
    out.push(`named only by title — ${r.mobile.titleOnly.join(', ')}`);
  if (r.mobile?.keypad?.length) out.push(`no type/inputmode for — ${r.mobile.keypad.join(', ')}`);
  return { findings: out, notes };
}

// --- run -------------------------------------------------------------------------------------
const browser = await chromium.launch();
async function makeCtx() {
  const desk = await (
    await browser.newContext({ viewport: { width: 1440, height: 800 } })
  ).newPage();
  const forced = await (
    await browser.newContext({
      viewport: { width: 1024, height: 800 },
      forcedColors: 'active',
      reducedMotion: 'reduce',
    })
  ).newPage();
  const mobile = await (
    await browser.newContext({
      viewport: { width: 375, height: 740 },
      deviceScaleFactor: 3,
      isMobile: true,
      hasTouch: true,
    })
  ).newPage();
  for (const pg of [desk, forced, mobile]) await pg.addInitScript(INIT);
  return { desk, forced, mobile };
}

let next = 0;
let finished = 0;
const started = Date.now();
async function worker() {
  let ctx = await makeCtx();
  while (next < todo.length) {
    const story = todo[next++];
    let rec;
    try {
      rec = await Promise.race([
        sweepStory(ctx, story),
        new Promise((_, rej) => setTimeout(() => rej(new Error('story timeout 90s')), 90000)),
      ]);
    } catch (e) {
      rec = { id: story.id, title: story.title, name: story.name, errors: [String(e.message)] };
      // A hung page poisons the context; start over with fresh ones.
      for (const pg of Object.values(ctx))
        await pg
          .context()
          .close()
          .catch(() => {});
      ctx = await makeCtx();
    }
    appendFileSync(JSONL, JSON.stringify(rec) + '\n');
    finished++;
    if (finished % 25 === 0 || finished === todo.length) {
      const rate = finished / ((Date.now() - started) / 1000);
      console.log(
        `${finished}/${todo.length} (${rate.toFixed(2)}/s, ~${Math.round((todo.length - finished) / rate / 60)} min left)`,
      );
    }
  }
  for (const pg of Object.values(ctx))
    await pg
      .context()
      .close()
      .catch(() => {});
}
await Promise.all(Array.from({ length: Math.min(WORKERS, todo.length || 1) }, worker));
await browser.close();
if (!EXTERNAL) server.close();

const all = readFileSync(JSONL, 'utf8')
  .split('\n')
  .filter(Boolean)
  .map((l) => JSON.parse(l));
writeFileSync(JSON_OUT, JSON.stringify(all, null, 0));
console.log(`wrote ${all.length} records to ${JSON_OUT}`);

if (REPORT) {
  const ids = new Set(stories.map((s) => s.id));
  let dirty = 0;
  let noted = 0;
  for (const r of all.filter((x) => ids.has(x.id))) {
    const { findings, notes } = findingsOf(r);
    if (!findings.length && !notes.length) continue;
    if (findings.length) dirty++;
    else noted++;
    console.log(`\n${r.id}  (${r.title} › ${r.name})`);
    for (const l of findings) console.log(`  - ${l}`);
    for (const l of notes) console.log(`  · note (bare story): ${l}`);
  }
  console.log(
    `\n${dirty} of ${ids.size} stories have findings; ${noted} more have notes only ` +
      '(bare-story overflow: a finding only when the library sized what overflows)',
  );
}
// The index fetch can leave a keep-alive socket open for a minute or more; don't wait on it.
process.exit(0);
