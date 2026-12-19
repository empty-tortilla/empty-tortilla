#!/usr/bin/env node
/**
 * Storybook plays as a coverage source — the third input of `scripts/coverage-merge.mjs`.
 *
 * Vitest's browser-mode coverage records only a handful of the pre-built `dist/components`
 * chunks the stories load, so the plays are measured the way the e2e are: a Playwright page
 * opens the stories of the running Storybook (`iframe.html?id=…`), the play runs because the
 * page is automated (`inTestRunner()` — `navigator.webdriver` is true), and the page's V8
 * script coverage is written per stories file to `apps/storybook/coverage/plays/`. Only the
 * core chunks count (`/packages/core/dist/…` URLs); the merge maps them back to `src/` through
 * the chunks' source maps, which the `COVERAGE=1` build keeps.
 *
 * Needs a Storybook dev server on `PORT` (6006) serving the unminified build; starts one
 * itself when none answers, and stops it again. A story whose play errors is reported and
 * counted, not skipped silently — the run exits 1 when any did.
 *
 * One navigation per stories file, not per story: the file's first story is opened by URL and
 * the rest are switched to in the same page, the way the sidebar does it (`setCurrentStory` on
 * the preview's channel). A navigation re-requests several hundred modules from the dev
 * server and was most of a story's six seconds; the files are what Vitest isolates too, so
 * the stories of one file already share a page there. A story that does not finish after a
 * switch is given a navigation of its own before it is called broken.
 *
 * The files are independent, so several pages take them off one queue side by side, each
 * page with its own browser context and its own coverage (`COVERAGE_WORKERS`, by default half
 * the cores, at most eight). The first file still runs alone, so the dev server optimises its
 * dependencies once rather than under every page at the same moment.
 *
 *   node scripts/coverage-stories.mjs                      every story
 *   node scripts/coverage-stories.mjs form/switch slider   only files whose path contains one of these
 *
 * `COVERAGE_NAVIGATE=1` opens every story on a page of its own instead (the slow way, ten times
 * the time) — the cross-check for the switching: on the same build the two cover the same
 * lines, give or take what a play's timing reaches.
 */
/* global fetch, setTimeout, window */
import { spawn } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.STORYBOOK_PORT ?? 6006);
const BASE = `http://localhost:${PORT}`;
const OUT = join(ROOT, 'apps/storybook/coverage/plays');
const PLAY_TIMEOUT = 30_000;
const WORKERS = Math.max(
  1,
  Number(process.env.COVERAGE_WORKERS) || Math.min(8, Math.floor(availableParallelism() / 2)),
);
const ONLY = process.argv.slice(2).filter((arg) => !arg.startsWith('-'));
const NAVIGATE = process.env.COVERAGE_NAVIGATE === '1';

const up = async () => {
  try {
    const r = await fetch(`${BASE}/index.json`);
    return r.ok;
  } catch {
    return false;
  }
};

let server;
if (!(await up())) {
  console.log(`no Storybook on :${PORT} — starting one`);
  server = spawn(
    'pnpm',
    [
      '--filter',
      '@empty-tortilla/storybook',
      'exec',
      'storybook',
      'dev',
      '-p',
      String(PORT),
      '--ci',
      '--no-open',
    ],
    {
      cwd: ROOT,
      stdio: 'ignore',
    },
  );
  const t0 = Date.now();
  while (!(await up())) {
    if (Date.now() - t0 > 180_000) throw new Error('Storybook did not come up in 3 minutes');
    await new Promise((r) => setTimeout(r, 1000));
  }
}

const index = await (await fetch(`${BASE}/index.json`)).json();
const stories = Object.values(index.entries).filter(
  (e) => e.type === 'story' && (!ONLY.length || ONLY.some((part) => e.importPath.includes(part))),
);
// One group per stories file, in the index's order.
const groups = [...Map.groupBy(stories, (story) => story.importPath).values()];
console.log(`${stories.length} stories in ${groups.length} files`);
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
let failed = 0;
let done = 0;
let retried = 0;

const firstLine = (e) => String(e.message).split('\n')[0];
const finished = (phase) => phase === 'finished' || phase === 'completed';

// Storybook's preview reports the render phases; a story ends in `finished` (`completed`
// before Storybook 10), a broken one in `errored` or `aborted`. The render is asked for by id:
// right after a switch the preview still holds the previous story's, which has finished too.
const settled = (page, story) =>
  page
    .waitForFunction(
      (id) => {
        const render = window.__STORYBOOK_PREVIEW__?.currentRender;
        if (render?.id !== id) return false;
        return ['finished', 'completed', 'errored', 'aborted'].includes(render.phase)
          ? render.phase
          : false;
      },
      story.id,
      { timeout: PLAY_TIMEOUT },
    )
    .then((h) => h.jsonValue());

/** The story on a page of its own: a navigation, so nothing an earlier story did is left. */
const open = async (page, story) => {
  await page.goto(`${BASE}/iframe.html?viewMode=story&id=${story.id}`, { waitUntil: 'load' });
  return settled(page, story);
};

/** The story in the page that is already open, the way the sidebar changes story. */
const switchTo = async (page, story) => {
  await page.evaluate((storyId) => {
    window.__STORYBOOK_ADDONS_CHANNEL__.emit('setCurrentStory', { storyId, viewMode: 'story' });
  }, story.id);
  return settled(page, story);
};

/** Every story of one file on `page`, played once each; the phase each one ended in. */
const playFile = async (page, group) => {
  const phases = [];
  let loaded = false;
  for (const story of group) {
    let phase;
    try {
      phase = await (loaded && !NAVIGATE ? switchTo(page, story) : open(page, story));
      loaded = true;
    } catch (e) {
      phase = `timeout (${firstLine(e)})`;
    }
    if (!finished(phase)) {
      // Once more on a fresh navigation before calling it broken. That covers what an earlier
      // story of the file left behind, and the dev server reloading the page under us (it
      // does when it re-optimises: `net::ERR_ABORTED`, or a play that stalls).
      retried++;
      try {
        phase = await open(page, story);
        loaded = true;
      } catch (e) {
        phase = `timeout (${firstLine(e)})`;
        loaded = false;
      }
    }
    phases.push(phase);
  }
  return phases;
};

/** One stories file measured on `page`; returns the page to carry on with. */
const measure = async (page, group) => {
  let phases;
  let entries = [];
  // A crashed target loses the file's coverage: once more on a fresh page, then give up on
  // the file rather than on the run.
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      await page.coverage.startJSCoverage({ resetOnNavigation: false });
      phases = await playFile(page, group);
      entries = await page.coverage.stopJSCoverage();
      break;
    } catch (e) {
      phases = group.map(() => `crashed (${firstLine(e)})`);
      await page.close().catch(() => {});
      page = await browser.newPage();
    }
  }
  const ours = entries.filter((e) => e.url.includes('/packages/core/dist/'));
  const name = group[0].importPath.replace(/^.*\/components\//, '').replace(/[^\w.-]+/g, '-');
  writeFileSync(
    join(OUT, `${name}.json`),
    JSON.stringify({
      file: group[0].importPath,
      stories: group.map((story) => story.id),
      entries: ours.map(({ url, functions }) => ({ url, functions })),
    }),
  );
  group.forEach((story, i) => {
    if (finished(phases[i])) return;
    failed++;
    console.log(`  ✘ ${story.id}: ${phases[i]}`);
  });
  const before = done;
  done += group.length;
  if (Math.floor(done / 100) > Math.floor(before / 100)) {
    console.log(`  ${done}/${stories.length}`);
  }
  return page;
};

const queue = [...groups];
const worker = async (page) => {
  for (let group = queue.shift(); group; group = queue.shift()) page = await measure(page, group);
  await page.close().catch(() => {});
};

// The first file alone (its first story is what makes the dev server optimise its
// dependencies), then the rest of the queue across the workers.
if (queue.length) {
  const first = await measure(await browser.newPage(), queue.shift());
  console.log(`${WORKERS} page(s) side by side`);
  await Promise.all([
    worker(first),
    ...Array.from({ length: WORKERS - 1 }, async () => worker(await browser.newPage())),
  ]);
}
await browser.close();
server?.kill();
console.log(
  `${done - failed}/${stories.length} stories played to completion` +
    (retried ? ` (${retried} on a second try, on a page of their own)` : '') +
    ` → ${OUT}`,
);
process.exit(failed ? 1 : 0);
