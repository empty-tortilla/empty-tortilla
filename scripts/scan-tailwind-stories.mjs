#!/usr/bin/env node
/**
 * Which stories render a Tailwind utility class without being Tailwind stories?
 *
 * A story gets Tailwind's preflight (its reset) only inside `[data-tailwind-story]`, the
 * wrapper `apps/storybook/.storybook/preview.ts` puts around a Tailwind story (one named
 * `Tailwind — …`, or with `parameters: { tailwind: true }`). Every other story renders on the
 * browser's own defaults. A story outside the wrapper that still carries utility classes
 * (from a render helper, a shared wrapper, a decorator, an arg) is half styled: the classes
 * apply, the reset they were written against does not. `pnpm audit:theme` catches the
 * classes it can see in the source; this script catches the rest, at runtime.
 *
 * It opens every story of a running Storybook (the first of each file by URL, the rest
 * switched to in the same page, as `scripts/coverage-stories.mjs` does), with plays off
 * (`navigator.webdriver` reads false, so `inTestRunner()` skips them: the story at rest, as a
 * person sees it). A utility class is any class the page's Tailwind stylesheet has a rule
 * for, so a plain-CSS story whose own class name happens to be a utility (`grid`,
 * `sr-only`) is reported too: Tailwind's rule reaches it as well.
 *
 *   node scripts/scan-tailwind-stories.mjs                 every story (Storybook on 6006)
 *   node scripts/scan-tailwind-stories.mjs form/switch     only files whose path contains this
 *   STORYBOOK_PORT=6451 node scripts/scan-tailwind-stories.mjs --json out.json
 *
 * Exit code 1 when a story is reported.
 */
/* global fetch, window, document, navigator, requestAnimationFrame, CSSStyleRule, CSSLayerBlockRule */
import { writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const PORT = Number(process.env.STORYBOOK_PORT ?? 6006);
const BASE = `http://localhost:${PORT}`;
const args = process.argv.slice(2);
const jsonAt = args.indexOf('--json');
const JSON_OUT = jsonAt >= 0 ? args[jsonAt + 1] : undefined;
const ONLY = args.filter((a, i) => !a.startsWith('--') && (jsonAt < 0 || i !== jsonAt + 1));
const WORKERS = 4;

let index;
try {
  index = await (await fetch(`${BASE}/index.json`)).json();
} catch {
  console.error(`no Storybook on ${BASE}: start one (pnpm storybook) or set STORYBOOK_PORT`);
  process.exit(2);
}
const stories = Object.values(index.entries).filter(
  (e) => e.type === 'story' && (!ONLY.length || ONLY.some((p) => e.importPath.includes(p))),
);
const groups = [...Map.groupBy(stories, (s) => s.importPath).values()];

const browser = await chromium.launch();

const settled = (page, id) =>
  page.waitForFunction(
    (storyId) => {
      const render = window.__STORYBOOK_PREVIEW__?.currentRender;
      return (
        render?.id === storyId &&
        ['finished', 'completed', 'errored', 'aborted'].includes(render.phase) &&
        render.phase
      );
    },
    id,
    { timeout: 30_000 },
  );

/** In the page: the utility classes rendered outside a Tailwind wrapper, and the story's flag. */
function inspect() {
  if (!window.__etUtilities) {
    // Every class a rule of the Tailwind sheet's `utilities` layer is written for: the first
    // class of each selector (`.hover\:bg-x:hover` is `hover:bg-x`). A rule nested in a
    // utility's (the dev server's `&:is(:where(.group):hover *)`) names other elements'
    // classes, not a utility, so only the outer rules count.
    const sheet = [...document.querySelectorAll('style')].find((s) =>
      /tailwindcss v\d/.test(s.textContent ?? ''),
    )?.sheet;
    const set = new Set();
    const unescape = (s) =>
      s
        .replace(/\\([0-9a-fA-F]{1,6}) ?/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
        .replace(/\\(.)/g, '$1');
    const walk = (rules, inUtilities) => {
      for (const rule of rules) {
        const utilities =
          inUtilities || (rule instanceof CSSLayerBlockRule && rule.name === 'utilities');
        if (utilities && rule instanceof CSSStyleRule) {
          for (const m of rule.selectorText.matchAll(
            /\.((?:\\[0-9a-fA-F]{1,6} ?|\\[^0-9a-fA-F]|[\w-])+)/g,
          )) {
            set.add(unescape(m[1]));
            break;
          }
        }
        if (rule.cssRules && !(rule instanceof CSSStyleRule)) walk(rule.cssRules, utilities);
      }
    };
    if (sheet) walk(sheet.cssRules, false);
    window.__etUtilities = set;
  }
  const utilities = window.__etUtilities;
  const root = document.getElementById('storybook-root');
  const outside = new Set();
  let inside = 0;
  for (const el of root?.querySelectorAll('[class]') ?? []) {
    const tokens = (el.getAttribute('class') ?? '').split(/\s+/).filter((t) => utilities.has(t));
    if (!tokens.length) continue;
    if (el.closest('[data-tailwind-story]')) inside += tokens.length;
    else tokens.forEach((t) => outside.add(t));
  }
  const parameters = window.__STORYBOOK_PREVIEW__?.currentRender?.story?.parameters ?? {};
  return {
    utilities: utilities.size,
    tailwind: parameters.tailwind,
    wrapped: !!root?.querySelector('[data-tailwind-story]'),
    inside,
    outside: [...outside],
  };
}

const results = [];
const failures = [];
const queue = [...groups];
const worker = async () => {
  const context = await browser.newContext();
  // Plays off: the story at rest, the way a person opens it.
  await context.addInitScript(() =>
    Object.defineProperty(navigator, 'webdriver', { get: () => false }),
  );
  const page = await context.newPage();
  for (let group = queue.shift(); group; group = queue.shift()) {
    let loaded = false;
    for (const story of group) {
      try {
        if (loaded) {
          await page.evaluate((storyId) => {
            window.__STORYBOOK_ADDONS_CHANNEL__.emit('setCurrentStory', {
              storyId,
              viewMode: 'story',
            });
          }, story.id);
        } else {
          await page.goto(`${BASE}/iframe.html?viewMode=story&id=${story.id}`);
        }
        await settled(page, story.id);
        loaded = true;
        await page.evaluate(
          () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
        );
        results.push({
          id: story.id,
          title: story.title,
          name: story.name,
          file: story.importPath,
          ...(await page.evaluate(inspect)),
        });
      } catch (e) {
        loaded = false;
        failures.push(`${story.id}: ${String(e.message).split('\n')[0]}`);
      }
    }
  }
  await context.close();
};
await Promise.all(Array.from({ length: WORKERS }, worker));
await browser.close();

results.sort((a, b) => a.id.localeCompare(b.id));
if (JSON_OUT) writeFileSync(JSON_OUT, JSON.stringify(results, null, 1));
const reported = results.filter((r) => r.outside.length);
for (const r of reported) {
  const shown = r.outside.slice(0, 8).join(' ');
  const more = r.outside.length > 8 ? ` … +${r.outside.length - 8}` : '';
  console.log(`${r.file.replace(/^.*\/components\//, '')}  ${r.id}  "${r.name}"  ${shown}${more}`);
}
for (const f of failures) console.log(`not rendered  ${f}`);
console.log(
  `\n${results.length} of ${stories.length} stories scanned; ${reported.length} render Tailwind utility classes outside a Tailwind story` +
    (failures.length ? `; ${failures.length} did not render` : ''),
);
process.exit(reported.length || failures.length ? 1 : 0);
