#!/usr/bin/env node
/**
 * One coverage figure for the library — `pnpm coverage` (see `coverage-run.mjs`).
 *
 * The unit specs run in mock-doc, which has no layout, no selection, no pointer capture and
 * no canvas, so a large share of every component's behaviour is only ever executed by the
 * browser tests. A coverage number taken from the specs alone therefore says little about
 * what is tested. This script merges:
 *
 *   1. `packages/core/coverage/coverage-final.json` — the specs (Vitest, v8 provider, which
 *      converts V8 coverage with `ast-v8-to-istanbul` against the source)
 *   2. `packages/core/coverage/e2e/*.json` — raw V8 script coverage the e2e fixture in
 *      `src/e2e-fixtures.ts` records per test (`COVERAGE=1 playwright test --project=chromium`),
 *      converted here with the same `ast-v8-to-istanbul`, through the `www` build's source
 *      maps — which exist for every served chunk only in the unminified build
 *      (`COVERAGE=1 stencil build`)
 *
 * Both sources then describe the same original files, but each numbers its statements,
 * functions and branches in its own order, so the merge keys them by **source range**
 * (start line:column → end line) and adds the counts. Anything less — merging by index, or
 * mixing a line-based converter in — inflates the totals and can pull a file below its
 * spec-only figure.
 *
 *   3. `apps/storybook/coverage/plays/*.json` — the Storybook plays, recorded per stories
 *      file by `scripts/coverage-stories.mjs` the same way (Vitest's own browser coverage
 *      records only a handful of the pre-built chunks, so it is not used), through the
 *      `dist/components` chunks' source maps
 *
 * Reports on every source file that ships runtime code — `src/**\/*.{ts,tsx}` without the
 * tests, the test and story support, the generated `components.d.ts` and the re-export-only
 * `index.ts` barrels (the same set as `coverage.include` in packages/core/vitest.config.ts) —
 * so the shared `src/utils` and the components' `.ts` helpers count as much as the
 * components do. Writes `coverage/merged/` (html, json-summary, lcov) at the repo root.
 *
 * `--suites specs,e2e[,stories]` says which inputs to read (default: all three, whatever is
 * present). `--gate` exits 1 when a suite named in `--suites` contributes nothing (no file, or
 * no script it can map — plays run against a minified build that has no source maps, say), and
 * when any of lines, statements, functions or branches is under
 * `THRESHOLD` (90 — the bar set 2026-09-15), listing the files under it so the gap is
 * actionable. The bar is defined over all three suites, so `pnpm coverage` (all three, locally
 * and in CI's scheduled run, .github/workflows/coverage.yml) gates and `pnpm coverage:quick`
 * (specs + e2e) reports without gating.
 */
import { existsSync, readdirSync, readFileSync, mkdirSync } from 'node:fs';
import { join, resolve, relative, dirname, isAbsolute } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { mergeScriptCovs } from '@bcoe/v8-coverage';
import * as acorn from 'acorn';
import convert from 'ast-v8-to-istanbul';
import libCoverage from 'istanbul-lib-coverage';
import libReport from 'istanbul-lib-report';
import reports from 'istanbul-reports';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const CORE = join(ROOT, 'packages/core');
const THRESHOLD = Number(process.env.COVERAGE_THRESHOLD ?? 90);
const argv = process.argv.slice(2);
const suitesArg = argv[argv.indexOf('--suites') + 1];
const SUITES = new Set(
  argv.includes('--suites') && suitesArg ? suitesArg.split(',') : ['specs', 'e2e', 'stories'],
);
const GATE = argv.includes('--gate');
const SRC = join(CORE, 'src/');
// Keep in step with `coverage.include` / `exclude` in packages/core/vitest.config.ts.
const INCLUDE = (file) => {
  if (!file.startsWith(SRC) || !/\.tsx?$/.test(file)) return false;
  const rel = file.slice(SRC.length);
  return !(
    // the tests themselves
    (
      /\.(spec|e2e|stories)\.tsx?$/.test(rel) ||
      // test and story support, never shipped
      /^(__stubs__|test-utils)\//.test(rel) ||
      /^(test-setup|story-utils|e2e-[^/]+)\.ts$/.test(rel) ||
      // generated type declarations
      rel === 'components.d.ts' ||
      // barrels: every `index.ts` only re-exports and declares types
      /(^|\/)index\.ts$/.test(rel)
    )
  );
};

// ── range-keyed merging ─────────────────────────────────────────────────────────
// Columns differ between the two transforms (esbuild's TSX for the specs, Stencil's compiler
// for the build — a decorated class field starts at the decorator in one and at the name in
// the other) and end columns are `null` in one of them, so a range is its start and end
// lines. Two statements on one line merge into one; that is the price of lining the sources up.
const rangeKey = (r) => `${r.start?.line ?? 0}-${r.end?.line ?? 0}`;

/** A file's coverage re-keyed by source range, so two conversions of it line up. */
function keyed(fc) {
  const out = { path: fc.path, statementMap: {}, s: {}, fnMap: {}, f: {}, branchMap: {}, b: {} };
  for (const [i, loc] of Object.entries(fc.statementMap)) {
    const k = rangeKey(loc);
    out.statementMap[k] ??= loc;
    out.s[k] = (out.s[k] ?? 0) + (fc.s[i] ?? 0);
  }
  for (const [i, fn] of Object.entries(fc.fnMap)) {
    const k = rangeKey(fn.loc);
    out.fnMap[k] ??= fn;
    out.f[k] = (out.f[k] ?? 0) + (fc.f[i] ?? 0);
  }
  for (const [i, br] of Object.entries(fc.branchMap)) {
    const k = `${br.type}@${rangeKey(br.loc)}`;
    out.branchMap[k] ??= br;
    const counts = fc.b[i] ?? [];
    const prev = out.b[k] ?? [];
    const len = Math.max(prev.length, counts.length);
    out.b[k] = Array.from({ length: len }, (_, j) => (prev[j] ?? 0) + (counts[j] ?? 0));
  }
  return out;
}

/** Adds `b` into `a` (both range-keyed), in place. */
function add(a, b) {
  for (const k of Object.keys(b.statementMap)) {
    a.statementMap[k] ??= b.statementMap[k];
    a.s[k] = (a.s[k] ?? 0) + b.s[k];
  }
  for (const k of Object.keys(b.fnMap)) {
    a.fnMap[k] ??= b.fnMap[k];
    a.f[k] = (a.f[k] ?? 0) + b.f[k];
  }
  for (const k of Object.keys(b.branchMap)) {
    a.branchMap[k] ??= b.branchMap[k];
    const prev = a.b[k] ?? [];
    const next = b.b[k];
    const len = Math.max(prev.length, next.length);
    a.b[k] = Array.from({ length: len }, (_, j) => (prev[j] ?? 0) + (next[j] ?? 0));
  }
  return a;
}

const files = new Map(); // abs path → range-keyed coverage
/** Each requested suite → the measured files it reported on (a suite with none is a fault). */
const contributed = new Map([...SUITES].map((s) => [s, new Set()]));
const take = (data, suite) => {
  for (const [file, fc] of Object.entries(data)) {
    const abs = isAbsolute(file) ? file : resolve(CORE, file);
    if (!INCLUDE(abs)) continue;
    contributed.get(suite)?.add(abs);
    const k = keyed({ ...fc, path: abs });
    files.set(abs, files.has(abs) ? add(files.get(abs), k) : k);
  }
};
const sources = [];

// 1. specs
const specJson = join(CORE, 'coverage/coverage-final.json');
if (!SUITES.has('specs')) {
  // skipped by --suites
} else if (existsSync(specJson)) {
  take(JSON.parse(readFileSync(specJson, 'utf8')), 'specs');
  sources.push('specs');
} else {
  console.warn(
    `no spec coverage at ${relative(ROOT, specJson)} — run the unit suite with --coverage`,
  );
}

// 2. e2e: raw V8 → istanbul through the www build's source maps, one conversion per script
const e2eDir = join(CORE, 'coverage/e2e');
if (!SUITES.has('e2e')) {
  // skipped by --suites
} else if (existsSync(e2eDir)) {
  const runs = readdirSync(e2eDir).filter((f) => f.endsWith('.json'));
  // One V8 script coverage per test per script; merged range by range (`mergeScriptCovs`),
  // never concatenated — in a concatenated list a later test's zero-count range would hide
  // an earlier test's hits on the same code.
  const byUrl = new Map();
  for (const f of runs) {
    for (const entry of JSON.parse(readFileSync(join(e2eDir, f), 'utf8'))) {
      if (!byUrl.has(entry.url)) byUrl.set(entry.url, []);
      byUrl.get(entry.url).push({ scriptId: '0', url: entry.url, functions: entry.functions });
    }
  }
  let scripts = 0;
  for (const [url, covs] of byUrl) {
    const { functions } = mergeScriptCovs(covs);
    const local = join(CORE, 'www', new URL(url).pathname);
    const mapFile = `${local}.map`;
    if (!existsSync(local) || !existsSync(mapFile)) continue;
    const code = readFileSync(local, 'utf8');
    const sourceMap = JSON.parse(readFileSync(mapFile, 'utf8'));
    // Stencil writes `sources` relative to the package (`src/components/…`), not to the map
    // file; make them absolute so the output is keyed by the real file.
    sourceMap.sources = sourceMap.sources.map((src) => {
      const i = src.indexOf('src/');
      return i >= 0 ? resolve(CORE, src.slice(i)) : resolve(dirname(mapFile), src);
    });
    const data = await convert({
      code,
      ast: acorn.parse(code, { ecmaVersion: 'latest', sourceType: 'module' }),
      // the converter keys its output from a file URL of the script on disk
      coverage: { url: pathToFileURL(local).href, functions },
      sourceMap,
    });
    take(data, 'e2e');
    scripts++;
  }
  if (scripts) sources.push(`e2e (${runs.length} tests, ${scripts} scripts)`);
} else {
  console.warn(
    `no e2e coverage at ${relative(ROOT, e2eDir)} — run COVERAGE=1 playwright test --project=chromium`,
  );
}

// 3. storybook plays: the same conversion over the dist/components chunks
const playsDir = join(ROOT, 'apps/storybook/coverage/plays');
if (!SUITES.has('stories')) {
  // skipped by --suites: `pnpm coverage:quick`
} else if (existsSync(playsDir)) {
  const runs = readdirSync(playsDir).filter((f) => f.endsWith('.json'));
  const byUrl = new Map();
  let played = 0;
  for (const f of runs) {
    // One per stories file: the ids of its stories, and the page's coverage over all of them.
    const run = JSON.parse(readFileSync(join(playsDir, f), 'utf8'));
    played += run.stories.length;
    for (const entry of run.entries) {
      if (!byUrl.has(entry.url)) byUrl.set(entry.url, []);
      byUrl.get(entry.url).push({ scriptId: '0', url: entry.url, functions: entry.functions });
    }
  }
  let scripts = 0;
  for (const [url, covs] of byUrl) {
    // Vite serves the chunks as `/@fs/<absolute path>?v=…`
    const pathname = decodeURIComponent(new URL(url).pathname);
    const local = pathname.startsWith('/@fs/') ? pathname.slice(4) : null;
    if (!local) continue;
    const mapFile = `${local}.map`;
    if (!existsSync(local) || !existsSync(mapFile)) continue;
    const { functions } = mergeScriptCovs(covs);
    const code = readFileSync(local, 'utf8');
    const sourceMap = JSON.parse(readFileSync(mapFile, 'utf8'));
    sourceMap.sources = sourceMap.sources.map((src) => {
      const i = src.indexOf('src/');
      return i >= 0 ? resolve(CORE, src.slice(i)) : resolve(dirname(mapFile), src);
    });
    take(
      await convert({
        code,
        ast: acorn.parse(code, { ecmaVersion: 'latest', sourceType: 'module' }),
        coverage: { url: pathToFileURL(local).href, functions },
        sourceMap,
      }),
      'stories',
    );
    scripts++;
  }
  if (scripts) sources.push(`stories (${played} stories, ${scripts} chunks)`);
} else {
  console.warn(
    `no story coverage at ${relative(ROOT, playsDir)} — run node scripts/coverage-stories.mjs`,
  );
}

// ── report ──────────────────────────────────────────────────────────────────────
const merged = libCoverage.createCoverageMap({});
for (const [file, fc] of files)
  merged.addFileCoverage(libCoverage.createFileCoverage({ ...fc, path: file }));

const outDir = join(ROOT, 'coverage/merged');
mkdirSync(outDir, { recursive: true });
const context = libReport.createContext({
  dir: outDir,
  coverageMap: merged,
  defaultSummarizer: 'nested',
});
for (const type of ['html', 'json-summary', 'lcov']) reports.create(type).execute(context);

const total = merged.getCoverageSummary();
const pct = (k) => total[k].pct;
console.log(`coverage (merged: ${sources.join(' + ')}) — ${merged.files().length} files`);
for (const k of ['statements', 'branches', 'functions', 'lines'])
  console.log(
    `  ${k.padEnd(10)} ${String(pct(k)).padStart(6)}%  (${total[k].covered}/${total[k].total})`,
  );

const below = merged
  .files()
  .map((f) => ({
    f: relative(SRC, f),
    s: merged.fileCoverageFor(f).toSummary(),
  }))
  .filter(
    ({ s }) =>
      s.lines.pct < THRESHOLD ||
      s.functions.pct < THRESHOLD ||
      s.branches.pct < THRESHOLD ||
      s.statements.pct < THRESHOLD,
  )
  .sort((a, b) => a.s.lines.pct - b.s.lines.pct);
if (below.length) {
  console.log(
    `\nfiles under ${THRESHOLD}% on some metric (lines / branches / functions / statements):`,
  );
  for (const { f, s } of below)
    console.log(
      `  ${f.padEnd(70)} ${s.lines.pct}  ${s.branches.pct}  ${s.functions.pct}  ${s.statements.pct}`,
    );
}
console.log(`\nreport: ${relative(ROOT, join(outDir, 'index.html'))}`);

const failing = ['statements', 'branches', 'functions', 'lines'].filter((k) => pct(k) < THRESHOLD);
// A suite that was asked for but mapped onto no measured file: its input is missing, or its
// scripts had no source maps (plays against a reused, minified dev server). The figure would
// then silently be the other suites' alone.
const empty = [...contributed].filter(([, set]) => set.size === 0).map(([s]) => s);
if (empty.length)
  console.log(
    `\n${GATE ? 'FAIL' : 'warning'}: no coverage from ${empty.join(', ')} — the figure above leaves ${empty.length > 1 ? 'them' : 'it'} out`,
  );
if (GATE && empty.length) {
  process.exit(1);
} else if (!GATE) {
  console.log(
    failing.length
      ? `\ninfo: ${failing.join(', ')} under ${THRESHOLD}% in this ${sources.length}-suite figure — the bar is checked over all three suites by \`pnpm coverage\``
      : `\ninfo: every metric at or above ${THRESHOLD}% in this ${sources.length}-suite figure`,
  );
} else if (failing.length) {
  console.log(`\nFAIL: ${failing.join(', ')} under ${THRESHOLD}%`);
  process.exit(1);
} else {
  console.log(`\nOK: every metric at or above ${THRESHOLD}%`);
}
