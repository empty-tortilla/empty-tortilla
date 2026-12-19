#!/usr/bin/env node
/**
 * `pnpm test:screenshots` — the screenshot assertions, run in Playwright's Docker image.
 *
 * A screenshot only matches where its baseline was made: fonts and text rendering differ from
 * one machine to the next. CI's Screenshots job compares them in
 * `mcr.microsoft.com/playwright:v<version>-noble`; this runs the same image here, so a
 * difference seen locally is the one CI will see, and a baseline written here is one CI accepts.
 *
 *   pnpm test:screenshots                     compare: chromium, firefox and webkit
 *   pnpm test:screenshots --project=webkit    one engine (the option can be repeated)
 *   pnpm test:screenshots:update              rewrite the baselines that differ or are missing
 *   pnpm test:screenshots src/…/button.e2e.ts -g 'default state'
 *
 * Without file arguments it runs the e2e files that contain `toHaveScreenshot`; file arguments
 * replace that list. Every other argument goes to `playwright test`. A compare never writes a
 * baseline, missing ones included (`--update-snapshots=none`); `--update` passes
 * `--update-snapshots=changed`. `--dry-run` prints the `docker run` command and stops.
 *
 * The container mounts the repository, runs as the calling user (so the files it writes are
 * that user's, and because Firefox does not start as root with another user's HOME) and uses
 * the host's node_modules: they are linux glibc builds, which is what the image is. Its web
 * server listens inside the container, so a run on the host at the same time is not disturbed.
 * `E2E_IMAGE=1` is set in it. It tests the build in `packages/core/www` and does not make one.
 *
 * The image tag comes from the installed @playwright/test. CI's workflow names the same image
 * by hand, so every run first checks the two agree; `--check` does only that (CI runs it).
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const CORE = join(ROOT, 'packages', 'core');
const WORKFLOW = '.github/workflows/ci.yml';
// Where the repository is mounted in the container, and the port its web server listens on
// (the host's default is 3333).
const MOUNT = '/work';
const PORT = '3399';
const PROJECTS = ['chromium', 'firefox', 'webkit'];
// The `playwright test` options that take a value as a separate argument: the word after one
// is not a file.
const TAKES_VALUE = new Set(
  (
    '--browser -c --config -g --grep --grep-invert --global-timeout -j --workers --max-failures ' +
    '--output --repeat-each --reporter --retries --shard --test-list --test-list-invert ' +
    '--timeout --trace --tsconfig --update-source-method'
  ).split(' '),
);

const fail = (message) => {
  console.error(`e2e-image: ${message}`);
  process.exit(1);
};

// ── Arguments ────────────────────────────────────────────────────────────────────────────────
const flags = { update: false, dryRun: false, check: false };
const projects = [];
const files = [];
const rest = [];
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i++) {
  const arg = argv[i];
  if (arg === '--update') flags.update = true;
  else if (arg === '--dry-run') flags.dryRun = true;
  else if (arg === '--check') flags.check = true;
  else if (arg === '--project') projects.push(argv[++i]);
  else if (arg.startsWith('--project=')) projects.push(arg.slice('--project='.length));
  else if (TAKES_VALUE.has(arg)) rest.push(arg, argv[++i]);
  else if (arg.startsWith('-')) rest.push(arg);
  else files.push(arg);
}

// ── The image, and that CI names the same one ────────────────────────────────────────────────
const require = createRequire(join(CORE, 'package.json'));
const { version } = require('@playwright/test/package.json');
const image = `mcr.microsoft.com/playwright:v${version}-noble`;

const named = readFileSync(join(ROOT, WORKFLOW), 'utf8')
  .split('\n')
  .flatMap((line, i) =>
    [...line.matchAll(/mcr\.microsoft\.com\/playwright:[\w.-]+/g)].map((m) => ({
      image: m[0],
      line: i + 1,
    })),
  );
if (!named.length)
  fail(`${WORKFLOW} names no Playwright image; its Screenshots job should run in ${image}.`);
const other = named.filter((n) => n.image !== image);
if (other.length)
  fail(
    `${WORKFLOW} runs the screenshots in another image than the installed Playwright ${version}: ` +
      other.map((n) => `line ${n.line} has ${n.image}`).join(', ') +
      `. Change it to ${image}.`,
  );
if (flags.check) {
  console.log(`e2e-image: ${WORKFLOW} names ${image}, the installed Playwright's image.`);
  process.exit(0);
}

// ── The tests ────────────────────────────────────────────────────────────────────────────────
const www = process.env.E2E_WWW ?? 'www';
if (!existsSync(join(CORE, www, 'build', 'empty-tortilla.esm.js')))
  fail(
    `there is no build to test in packages/core/${www}. Run \`pnpm --filter @empty-tortilla/core build\` first.`,
  );

const screenshotFiles = readdirSync(join(CORE, 'src'), { recursive: true, withFileTypes: true })
  .filter((e) => e.isFile() && e.name.endsWith('.e2e.ts'))
  .map((e) => join(e.parentPath, e.name))
  .filter((file) => readFileSync(file, 'utf8').includes('toHaveScreenshot'))
  .map((file) => relative(CORE, file))
  .sort();

const playwright = [
  'node',
  'node_modules/@playwright/test/cli.js',
  'test',
  ...(files.length ? files : screenshotFiles),
  ...(projects.length ? projects : PROJECTS).map((p) => `--project=${p}`),
  `--update-snapshots=${flags.update ? 'changed' : 'none'}`,
  ...rest,
];
const docker = [
  'run',
  '--rm',
  // Signals reach Playwright, so Ctrl-C stops the run and its browsers.
  '--init',
  // Chromium needs more shared memory than a container's default.
  '--ipc=host',
  ...(process.stdout.isTTY ? ['--interactive', '--tty'] : []),
  `--user=${process.getuid()}:${process.getgid()}`,
  // The calling user has no home in the image; Firefox and npm need one they can write to.
  '--env=HOME=/tmp',
  '--env=E2E_IMAGE=1',
  `--env=E2E_PORT=${PORT}`,
  ...(process.env.E2E_WWW ? [`--env=E2E_WWW=${www}`] : []),
  `--volume=${ROOT}:${MOUNT}`,
  `--workdir=${MOUNT}/packages/core`,
  image,
  ...playwright,
];

if (flags.dryRun) {
  const quote = (s) => (/^[\w@%+=:,./-]+$/.test(s) ? s : `'${s.replaceAll("'", `'\\''`)}'`);
  console.log(['docker', ...docker].map(quote).join(' '));
  process.exit(0);
}

// ── The run ──────────────────────────────────────────────────────────────────────────────────
const daemon = spawnSync('docker', ['info', '--format', '{{.ServerVersion}}'], { stdio: 'ignore' });
if (daemon.error)
  fail('Docker is not installed (https://docs.docker.com/engine/install/); it runs the image.');
if (daemon.status !== 0)
  fail(
    'the Docker daemon is not reachable. Start it with `sudo systemctl start docker`, then run this again.',
  );

console.log(
  `e2e-image: ${files.length ? `${files.length} file argument(s)` : `${screenshotFiles.length} files with screenshots`}` +
    ` in ${image}, ${flags.update ? 'updating the baselines that differ' : 'comparing only'}`,
);
// Ctrl-C goes to docker as well (same terminal), which stops the container: wait for it.
process.on('SIGINT', () => {});
const run = spawnSync('docker', docker, { stdio: 'inherit' });
process.exit(run.status ?? 1);
