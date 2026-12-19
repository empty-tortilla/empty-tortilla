import { defineConfig, devices } from '@playwright/test';

// The static server's port. `E2E_PORT` lets two checkouts run their suites at once without one
// reusing the other's server (and so testing the other's build).
const PORT = Number(process.env.E2E_PORT ?? 3333);
// The directory served. `E2E_WWW` points a run at a copy of the build (`cp -r www www-a`), so a
// rebuild in the same checkout cannot change the files under a run that is still going.
const WWW = process.env.E2E_WWW ?? 'www';
const CI = !!process.env.CI;

export default defineConfig({
  timeout: 60_000,
  // No retries locally: a test that needs a second go is a flake to fix, and a retry hides it.
  // One on CI, where the runners are slower and shared; the reporters below list every test
  // that passed only on its retry as flaky, so a retry is never silent.
  retries: CI ? 1 : 0,
  // A `test.only` left in a commit would turn the CI run into a one-test run.
  forbidOnly: CI,
  // `list` ends with a "flaky" count and the flaky tests' names. On CI, `github` adds an
  // annotation on each failing or flaky test and `html` keeps the traces of both (the
  // workflow uploads `playwright-report/`).
  reporter: CI
    ? [['list'], ['github'], ['html', { open: 'never', outputFolder: 'playwright-report' }]]
    : 'list',
  workers: '50%',
  testMatch: '**/*.e2e.ts',
  use: {
    baseURL: `http://localhost:${PORT}`,
    // The retry keeps a trace, so a CI flake can be read without reproducing it.
    trace: 'on-first-retry',
  },
  webServer: {
    // http-server is a devDependency of this package: a pinned version. `--no` makes npx
    // fail rather than download one if it is missing.
    command: `npx --no http-server ${WWW} -p ${PORT} -c-1 --cors`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !CI,
    timeout: 30_000,
    stdout: 'ignore',
  },
  projects: [
    {
      name: 'chromium',
      use: { browserName: 'chromium' },
    },
    {
      name: 'firefox',
      use: { browserName: 'firefox' },
    },
    {
      name: 'webkit',
      use: { browserName: 'webkit' },
    },
    // Mobile (2026-10-14): touch, a phone viewport and `isMobile`, over the suites tagged `@mobile`
    // plus the reflow test. Screenshots are desktop baselines, so these projects skip them.
    // `mobile-chrome` runs locally (`test:e2e:mobile`); `mobile-safari` needs webkit: CI, or
    // `pnpm test:e2e:webkit` on a developer machine.
    {
      name: 'mobile-chrome',
      use: { ...devices['Pixel 7'] },
      grep: /@mobile/,
      ignoreSnapshots: true,
    },
    {
      name: 'mobile-safari',
      use: { ...devices['iPhone 14'] },
      grep: /@mobile/,
      ignoreSnapshots: true,
    },
  ],
  snapshotPathTemplate: '{testDir}/__screenshots__/{testFilePath}/{projectName}/{arg}{ext}',
  // Every baseline comes from Playwright's image (`pnpm test:screenshots`, CI's Screenshots job;
  // all three sets regenerated there 2026-11-28), and fonts render differently anywhere else.
  // So screenshots are compared only inside it (E2E_IMAGE) or on request (E2E_SNAPSHOTS, set by
  // `pnpm test:e2e:webkit --snapshots`); a run on a host or a bare CI runner skips them.
  ignoreSnapshots: !process.env.E2E_IMAGE && !process.env.E2E_SNAPSHOTS,
});
