// For more info, see https://github.com/storybookjs/eslint-plugin-storybook#configuration-flat-config-format
import storybook from 'eslint-plugin-storybook';

// @ts-check
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import prettierConfig from 'eslint-config-prettier';

export default tseslint.config(
  // Ignore generated and built output
  {
    ignores: [
      '**/dist/**',
      '**/www/**',
      '**/www-*/**',
      '**/node_modules/**',
      '**/.turbo/**',
      // Storybook static build output
      '**/storybook-static/**',
      // Auto-generated framework wrappers — do not lint
      'packages/react/src/components/**',
      'packages/vue/src/components/**',
      'packages/angular/src/directives/**',
      // …except the two accessors written by hand.
      '!packages/angular/src/directives/list-value-accessor.ts',
      '!packages/angular/src/directives/pressed-value-accessor.ts',
      'packages/svelte/src/components.ts',
    ],
  }, // Base JS rules
  js.configs.recommended, // TypeScript rules
  ...tseslint.configs.recommended, // Disable rules that conflict with Prettier
  prettierConfig, // Node.js scripts — add browser/node globals
  {
    files: ['scripts/**'],
    languageOptions: {
      globals: {
        process: 'readonly',
        console: 'readonly',
        __dirname: 'readonly',
        __filename: 'readonly',
        require: 'readonly',
        module: 'readonly',
        exports: 'readonly',
        URL: 'readonly',
        Buffer: 'readonly',
      },
    },
  }, // Stencil tsx files — h is the JSX factory, used implicitly by the compiler
  {
    files: ['**/*.tsx'],
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        { varsIgnorePattern: '^h$', argsIgnorePattern: '^_' },
      ],
    },
  }, // Project-wide overrides
  {
    rules: {
      // Allow empty interfaces (common in Stencil component index files)
      '@typescript-eslint/no-empty-object-type': 'off',
      // Allow explicit any in auto-generated/interop code
      '@typescript-eslint/no-explicit-any': 'warn',
      // Stencil components use class fields without initializers
      '@typescript-eslint/no-non-null-assertion': 'warn',
    },
  }, // Test and spec files — non-null assertions and any are idiomatic in DOM test assertions
  {
    files: ['**/*.spec.ts', '**/*.e2e.ts'],
    rules: {
      '@typescript-eslint/no-non-null-assertion': 'off',
      '@typescript-eslint/no-explicit-any': 'off',
    },
  }, // E2E files, type-aware: an un-awaited web-first assertion (`expect(locator).toHave…`,
  // `expect.poll`) or page call never fails the test, so a missing `await` is an error. The
  // program is packages/core/tsconfig.test.json, the one `pnpm typecheck:tests` checks.
  {
    files: ['packages/core/src/**/*.e2e.ts'],
    languageOptions: {
      parserOptions: {
        project: './packages/core/tsconfig.test.json',
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/await-thenable': 'error',
    },
  }, // Stories files — Storybook/Stencil interop requires any and non-null assertions
  {
    files: ['**/*.stories.ts'],
    rules: {
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-non-null-assertion': 'off',
    },
  }, // Storybook config — Vite config types don't cover all options
  {
    files: ['apps/storybook/.storybook/**'],
    rules: {
      '@typescript-eslint/no-explicit-any': 'off',
    },
  }, // Smoke app entry points — idiomatic DOM assertions in framework mount calls
  {
    files: [
      'apps/react-smoke/**',
      'apps/svelte-smoke/**',
      'apps/vue-smoke/**',
      'apps/angular-smoke/**',
      'apps/solid-smoke/**',
    ],
    rules: {
      '@typescript-eslint/no-non-null-assertion': 'off',
    },
  }, // Test infrastructure — Playwright/vitest interop requires window/global casting
  {
    files: ['packages/core/src/test-setup.ts', 'packages/core/src/e2e-utils.ts'],
    rules: {
      '@typescript-eslint/no-explicit-any': 'off',
    },
  },
  storybook.configs['flat/recommended'],
);
