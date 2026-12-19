import { defineConfig } from 'vitest/config';
import { storybookTest } from '@storybook/addon-vitest/vitest-plugin';
import tailwindcss from '@tailwindcss/vite';
import { playwright } from '@vitest/browser-playwright';
import path from 'path';
import { stencilDocsPlugin } from './.storybook/stencil-docs-plugin';

export default defineConfig({
  plugins: [
    stencilDocsPlugin(),
    tailwindcss(),
    storybookTest({
      configDir: path.join(import.meta.dirname, '.storybook'),
    }),
  ],
  test: {
    name: 'storybook',
    testTimeout: 10_000,
    browser: {
      enabled: true,
      headless: true,
      provider: playwright(),
      instances: [{ browser: 'chromium' }],
    },
    setupFiles: ['./test-setup.ts', '.storybook/preview.ts'],
    // V8 coverage over the served `dist/components` build, mapped back to `src/` through its
    // source maps; merged with the spec and e2e figures by `scripts/coverage-merge.mjs`.
    // No `coverage` here: Vitest's browser-mode coverage records only a handful of the
    // pre-built `dist/components` chunks the stories load. The plays are measured by
    // `scripts/coverage-stories.mjs` (Playwright, V8 coverage per story) instead.
  },
});
