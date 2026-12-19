#!/usr/bin/env node
/**
 * Run the Storybook plays for the stories files staged in the current commit — nothing else.
 *
 * The full plays suite (900 stories through a real browser) is too slow for a commit hook and
 * runs on CI's schedule instead (.github/workflows/coverage.yml). What a commit does change
 * is the handful of stories it touches, so the pre-commit runs exactly those through the
 * Storybook vitest project (`apps/storybook`, `@storybook/addon-vitest`, headless chromium).
 * Needs a current `packages/core/dist` — the hook builds core just before this step.
 *
 * Usage: `node scripts/test-changed-stories.mjs [files…]` — with no arguments the staged
 * `*.stories.ts` files are used (`git diff --cached`); with arguments, those files.
 * Exits 0 when there is nothing to run.
 */
import { spawnSync } from 'node:child_process';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

let files = process.argv.slice(2);
if (files.length === 0) {
  const staged = spawnSync(
    'git',
    ['diff', '--cached', '--name-only', '--diff-filter=ACMR', '--', '*.stories.ts'],
    { cwd: ROOT, encoding: 'utf8' },
  );
  files = staged.stdout.split('\n').filter(Boolean);
}
files = files.filter((f) => f.endsWith('.stories.ts')).map((f) => resolve(ROOT, f));

if (files.length === 0) {
  console.log('stories: none changed, nothing to run');
  process.exit(0);
}

console.log(`stories: running the plays of ${files.length} changed file(s)`);
for (const f of files) console.log(`  ${f.replace(ROOT + '/', '')}`);
const r = spawnSync(
  'pnpm',
  ['--filter', '@empty-tortilla/storybook', 'exec', 'vitest', 'run', ...files],
  {
    cwd: ROOT,
    stdio: 'inherit',
  },
);
process.exit(r.status ?? 1);
