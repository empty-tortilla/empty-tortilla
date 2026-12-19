import { createRequire } from 'module';
import { fileURLToPath } from 'url';
import { defineVitestConfig } from '@stencil/vitest/config';
import type { Plugin } from 'vitest/config';

const _require = createRequire(import.meta.url);

/**
 * Vite plugin that transforms Stencil component source files (.tsx with @Component)
 * using Stencil's own compiler (`transpileSync`). This strips decorators and injects
 * the static COMPILER_META getter that newSpecPage relies on.
 */
function stencilComponentTransform(): Plugin {
  const { transpileSync } = _require(
    '@stencil/core/compiler',
  ) as typeof import('@stencil/core/compiler');

  return {
    name: 'stencil-component-transform',
    enforce: 'pre',
    transform(code, id) {
      if (
        !id.endsWith('.tsx') ||
        id.includes('node_modules') ||
        id.includes('.spec.') ||
        !code.includes('@Component(')
      ) {
        return null;
      }
      const result = transpileSync(code, {
        file: id,
        // No export wrapper. The option is typed as a string; Stencil reads 'null' as null.
        componentExport: 'null',
        componentMetadata: 'compilerstatic',
        coreImportPath: '@stencil/core/internal/testing',
        currentDirectory: process.cwd(),
      });
      if (result.diagnostics?.length) {
        const errors = result.diagnostics.filter((d) => d.level === 'error');
        if (errors.length) {
          this.error(errors.map((d) => d.messageText).join('\n'));
        }
      }
      return { code: result.code, map: result.map ?? null };
    },
  };
}

const jestEnvironmentNodeStub = fileURLToPath(
  new URL('./src/__stubs__/jest-environment-node.ts', import.meta.url),
);

export default defineVitestConfig({
  stencilConfig: './stencil.config.ts',
  oxc: {},
  resolve: {
    alias: {
      'jest-environment-node': jestEnvironmentNodeStub,
    },
  },
  test: {
    coverage: {
      provider: 'v8',
      // Every source file that ships runtime code: the components, the shared `src/utils`,
      // the icon store, the prehydrate global and the components' own `.ts` helpers
      // (calendar-utils, scheduler-utils, …). Keep in step with INCLUDE in
      // scripts/coverage-merge.mjs, which gates the merged figure over the same set.
      include: ['src/**/*.{ts,tsx}'],
      exclude: [
        // the tests themselves
        'src/**/*.spec.ts',
        'src/**/*.e2e.ts',
        'src/**/*.stories.ts',
        // test and story support, never shipped (package.json `files` leaves them out)
        'src/__stubs__/**',
        'src/test-utils/**',
        'src/test-setup.ts',
        'src/e2e-*.ts',
        'src/story-utils.ts',
        // generated type declarations
        'src/components.d.ts',
        // barrels: every `index.ts` only re-exports and declares types (no statement to run)
        'src/**/index.ts',
      ],
      // No thresholds here. The bar (90% on every metric) is defined over the merged specs +
      // e2e + plays figure and gated by `pnpm coverage` (scripts/coverage-merge.mjs --gate);
      // a spec-only floor under it would be a second, weaker bar that nothing ran
      // (coverage-run.mjs switched it off, and `pnpm test` runs without --coverage).
    },
    server: {
      deps: {
        inline: ['@stencil/core', 'axe-core'],
      },
    },
    projects: [
      {
        plugins: [stencilComponentTransform()],
        test: {
          name: 'spec',
          globals: true,
          testTimeout: 10_000,
          include: ['src/**/*.spec.ts'],
          environment: 'node',
          setupFiles: ['./src/test-setup.ts'],
          server: {
            deps: {
              inline: ['@stencil/core', 'axe-core'],
            },
          },
        },
      },
    ],
  },
});
