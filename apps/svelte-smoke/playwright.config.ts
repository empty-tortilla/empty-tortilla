import { defineConfig } from '@playwright/test';

// `SMOKE_PORT` lets two checkouts run the smoke at once without one reusing the other's server
// (and so testing the other's build).
const PORT = Number(process.env.SMOKE_PORT ?? 5175);

export default defineConfig({
  timeout: 60_000,
  testMatch: '**/smoke.ts',
  use: { baseURL: `http://localhost:${PORT}` },
  webServer: {
    command: `pnpm preview --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
  },
  projects: [{ name: 'chromium', use: { browserName: 'chromium' } }],
});
