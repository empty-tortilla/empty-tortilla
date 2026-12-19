import { test as base, expect } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

export { expect };
export type { Page, Locator } from '@playwright/test';

/** The options a test (or a describe) can set with `test.use({ … })`. */
export interface E2EOptions {
  /**
   * An uncaught exception or unhandled rejection on the page fails the test, even when every
   * assertion passed: a handler that throws after doing half its work is a bug the asserted
   * attribute may not show. A test that provokes an error on purpose lists it here, as `true`
   * (any error) or a pattern the message must match. Default `false`.
   */
  allowPageErrors: boolean | RegExp;
}

/**
 * The `test` every `*.e2e.ts` imports — Playwright's, with two additions:
 *
 * 1. Every page of the test's context is watched for `pageerror` (an uncaught exception or an
 *    unhandled rejection). If any fired, the test fails when it ends, listing them, unless it
 *    opted out with `test.use({ allowPageErrors })`.
 * 2. Under `COVERAGE=1` and in Chromium, the page records V8 script coverage for the whole test
 *    and writes it to `coverage/e2e/` when the test ends. `scripts/coverage-merge.mjs` maps
 *    those hits back to `src/` through the build's source maps and merges them with the unit
 *    coverage, so the coverage figure counts what the browser tests exercise — most of the
 *    pointer, layout and selection behaviour that mock-doc cannot run — rather than only what
 *    the specs reach.
 */
const collect = !!process.env.COVERAGE;
const OUT = join(process.cwd(), 'coverage', 'e2e');

export const test = base.extend<E2EOptions & { pageErrors: Error[] }>({
  allowPageErrors: [false, { option: true }],

  // The errors every page of this test's context raised (fixture, so `page` can read them).
  pageErrors: async ({ context }, use) => {
    const errors: Error[] = [];
    const watch = (p: import('@playwright/test').Page) => p.on('pageerror', (e) => errors.push(e));
    context.pages().forEach(watch);
    context.on('page', watch);
    await use(errors);
  },

  page: async ({ page, browserName, pageErrors, allowPageErrors }, use, testInfo) => {
    const on = collect && browserName === 'chromium';
    if (on) await page.coverage.startJSCoverage({ resetOnNavigation: false });
    await use(page);
    if (on) await recordCoverage(page, testInfo);

    const unexpected = pageErrors.filter((e) =>
      allowPageErrors === true
        ? false
        : allowPageErrors instanceof RegExp
          ? !allowPageErrors.test(e.message)
          : true,
    );
    // A test that already failed keeps its own message; the page errors are then noise.
    if (unexpected.length && testInfo.status === testInfo.expectedStatus) {
      throw new Error(
        `uncaught error${unexpected.length > 1 ? 's' : ''} on the page:\n` +
          unexpected.map((e) => `  ${e.stack ?? e.message}`).join('\n') +
          `\n(a test that means to provoke one sets test.use({ allowPageErrors: /…/ }))`,
      );
    }
  },
});

async function recordCoverage(
  page: import('@playwright/test').Page,
  testInfo: import('@playwright/test').TestInfo,
) {
  let entries: Awaited<ReturnType<typeof page.coverage.stopJSCoverage>>;
  try {
    entries = await page.coverage.stopJSCoverage();
  } catch {
    // The page is gone (a closed context, a crashed test): nothing to record.
    return;
  }
  const ours = entries.filter((e) => /\/build\/[^/]+\.js$/.test(e.url));
  if (!ours.length) return;
  mkdirSync(OUT, { recursive: true });
  const id = createHash('sha1').update(testInfo.testId).digest('hex').slice(0, 16);
  writeFileSync(
    join(OUT, `${id}-${testInfo.retry}.json`),
    JSON.stringify(ours.map(({ url, functions }) => ({ url, functions }))),
  );
}
