#!/usr/bin/env node
/**
 * `pnpm coverage` — the coverage run, in the order the pieces need, with the build restored
 * afterwards whatever happens.
 *
 *   1. unit specs with coverage            (packages/core, Vitest v8 → coverage-final.json;
 *                                           no thresholds there: the merge below is the gate)
 *   2. `COVERAGE=1 stencil build`          (production outputs without terser, so every
 *                                           served chunk keeps its source map — see
 *                                           `stencil.config.ts`)
 *   3. chromium e2e under COVERAGE=1       (src/e2e-fixtures.ts records V8 coverage per test)
 *   4. Storybook plays                     (scripts/coverage-stories.mjs, V8 coverage per
 *                                           stories file: 1,531 stories in a little over two
 *                                           minutes since 2026-11-18, when the step stopped
 *                                           navigating once per story — it had been an hour
 *                                           for 900, and out of the local run for that)
 *   5. scripts/coverage-merge.mjs          (one report, gated at 90% on every metric)
 *   6. a normal `pnpm build`               (minified outputs back, wrappers formatted)
 *
 * About five minutes in all; the last line says what each step took. `--quick`
 * (`pnpm coverage:quick`) leaves step 4 out and reports the two-suite figure without gating
 * it — the bar is defined over all three suites. CI runs the full command on a schedule
 * (.github/workflows/coverage.yml).
 *
 * The specs come first because the Stencil test runner performs its own dev build, which
 * would otherwise overwrite the unminified outputs the browser suites are reading.
 * A failing step fails the run (exit code: the first failure's), but every step after it still
 * runs, so the merged figure is printed whatever happened; only a failed build (step 2) stops
 * the run early. Step 6 runs regardless.
 */
import { spawnSync } from 'node:child_process';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const took = [];
const run = (label, cmd, args, opts = {}) => {
  console.log(`\n▶ ${label}: ${cmd} ${args.join(' ')}`);
  const t0 = Date.now();
  const r = spawnSync(cmd, args, { stdio: 'inherit', cwd: ROOT, ...opts });
  took.push(`${label} ${Math.round((Date.now() - t0) / 1000)}s`);
  return r.status ?? 1;
};
const core = ['--filter', '@empty-tortilla/core'];

const quick = process.argv.includes('--quick');

// A failing test step (a test that failed, a play that timed out) fails the run, but the
// later steps still run: the merge's figure and its list of files under the bar are wanted
// most when something is wrong, and once step 6 has restored the minified build the recorded
// e2e and play coverage can no longer be mapped. Only the unminified build stops the run, as
// nothing after it could be measured.
let status = 0;
const steps = [
  { stopsRun: false, step: () => run('unit specs', 'pnpm', [...core, 'test:coverage']) },
  { stopsRun: true, step: () => run('unminified build', 'pnpm', [...core, 'build:coverage']) },
  { stopsRun: false, step: () => run('chromium e2e', 'pnpm', [...core, 'test:e2e:coverage']) },
  ...(quick
    ? []
    : [
        {
          stopsRun: false,
          step: () => run('storybook plays', 'node', ['scripts/coverage-stories.mjs']),
        },
      ]),
  {
    stopsRun: false,
    step: () =>
      run('merge', 'node', [
        'scripts/coverage-merge.mjs',
        ...(quick ? ['--suites', 'specs,e2e'] : ['--suites', 'specs,e2e,stories', '--gate']),
      ]),
  },
];
const failed = [];
for (const { step, stopsRun } of steps) {
  const code = step();
  if (code === 0) continue;
  failed.push(took[took.length - 1].replace(/ \d+s$/, ''));
  status ||= code;
  if (stopsRun) break;
}
const restored = run('restore the production build', 'pnpm', [...core, 'build']);
console.log(`\ntime: ${took.join(' · ')}`);
if (failed.length) console.log(`FAILED: ${failed.join(', ')}`);
process.exit(status || restored);
