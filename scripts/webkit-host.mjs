#!/usr/bin/env node
/**
 * `pnpm test:e2e:webkit` — the WebKit e2e projects (`webkit`, `mobile-safari`) on a Linux
 * machine that is not Ubuntu.
 *
 * Playwright's WebKit is built for Ubuntu 24.04 and links four libraries other distributions
 * do not ship in those versions: ICU 74, libxml2 2.9, flite and woff2 1.0.2. Where WebKit
 * already starts (Ubuntu, CI, Playwright's Docker image) this script only runs
 * `playwright test` with the arguments it was given. Anywhere else it first:
 *
 *   1. downloads the four Ubuntu 24.04 packages (pinned version and sha256 below) and unpacks
 *      their libraries into a cache directory, once. Nothing is installed on the system;
 *   2. writes, in the same cache, a copy of Playwright's browsers directory made of links, in
 *      which WebKit's launcher has the cached libraries on its library path;
 *   3. runs Playwright with `PLAYWRIGHT_BROWSERS_PATH` set to that copy.
 *
 * Step 3 is an environment variable on purpose. A launcher given as `launchOptions.executablePath`
 * in the config is lost in any test file that sets `launchOptions` itself (`test.use` replaces
 * the object: code-block.e2e.ts does, for its scrollbars); the variable reaches every worker
 * whatever a file sets, and the config is used as it is.
 *
 * The cache is `${XDG_CACHE_HOME:-~/.cache}/empty-tortilla/webkit-host` (about 65 MB;
 * `WEBKIT_HOST_CACHE` names another directory). Deleting it is safe: the next run makes it again.
 *
 *   pnpm test:e2e:webkit                                  both projects, the whole suite
 *   pnpm test:e2e:webkit --project=webkit button dialog   Playwright's own arguments pass through
 *   pnpm test:e2e:webkit --snapshots                      compare screenshots too (see below)
 *
 * Screenshots are not compared here unless `--snapshots` is given: the webkit baselines are
 * made in Playwright's image (`pnpm test:screenshots`) and this machine's fonts differ from it.
 *
 * It tests the build that is in `packages/core/www` and does not make one.
 */
/* global fetch, AbortSignal */
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  readlinkSync,
  renameSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { basename, dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const CORE = join(ROOT, 'packages', 'core');

// The Ubuntu 24.04 (noble) packages WebKit's build links against, at the versions noble-updates
// carried on 2026-11-26. The sha256 values are the ones in Ubuntu's own package index. To move
// a pin, take the new version's sha256 from the same index; the cache directory is named after
// these pins, so a changed pin is fetched afresh.
//
// libwoff1 joined them on 2026-12-07: a rolling distribution had the same woff2 until then
// (libwoff2dec.so.1.0.2) and moved to 1.0.3, whose libraries carry the version in their name.
// Its one dependency outside libc, libbrotli1, is on any desktop system.
const PACKAGES = [
  {
    name: 'libicu74',
    version: '74.2-1ubuntu3.1',
    pool: 'main/i/icu',
    sha256: 'c9a70989678660eed9a1e904c74fa043da8bec8e2036856fc16e31ced79b04f8',
  },
  {
    name: 'libxml2',
    version: '2.9.14+dfsg-1.3ubuntu3.10',
    pool: 'main/libx/libxml2',
    sha256: 'c5a065f85c1e6f605741e365e40cad71c3ceb0e85e2791400bd35b8896e12ad1',
  },
  {
    name: 'libflite1',
    version: '2.2-6build3',
    pool: 'universe/f/flite',
    sha256: '367f1d0da5cd38759a0515eafc27aa133b2d7bf99308cac34831df0212e96b75',
  },
  {
    name: 'libwoff1',
    version: '1.0.2-2build1',
    pool: 'main/w/woff2',
    sha256: 'e23a6287ff611ff60a5a598de21f8f60f6236b6ad9443376318e6cc7914219c1',
  },
];
// Two places that keep a version after the archive has moved on (archive.ubuntu.com's pool
// drops a file as soon as a newer one replaces it): a dated snapshot of the archive, then
// Launchpad's file store, which is much slower. Both answered on 2026-11-26.
const SOURCES = [
  (file, pool) => `https://snapshot.ubuntu.com/ubuntu/20261101T000000Z/pool/${pool}/${file}`,
  (file) => `https://launchpad.net/ubuntu/+archive/primary/+files/${file}`,
];
const DEB_ARCH = 'amd64';
const DEB_LIB_DIR = 'usr/lib/x86_64-linux-gnu';

/** A problem the person can act on: printed as one message, without a stack. */
class Problem extends Error {}
const fail = (message) => {
  throw new Problem(message);
};

// ── Arguments ────────────────────────────────────────────────────────────────────────────────
const args = process.argv.slice(2);
const own = (flag) => {
  const at = args.indexOf(flag);
  if (at !== -1) args.splice(at, 1);
  return at !== -1;
};
const compareSnapshots = own('--snapshots');
if (!args.some((a) => a === '--project' || a.startsWith('--project=')))
  args.unshift('--project=webkit', '--project=mobile-safari');
// Playwright's image renders like the baselines, so a run inside it compares them.
if (!compareSnapshots && !process.env.E2E_IMAGE) args.push('--ignore-snapshots');
// Headed runs use the GTK build of WebKit, headless ones the WPE build.
const headed = args.some((a) => a === '--headed' || a === '--debug' || a === '--ui');

// The cache, outside the repository and outside any temporary directory.
const CACHE = resolve(
  process.env.WEBKIT_HOST_CACHE ||
    join(process.env.XDG_CACHE_HOME || join(homedir(), '.cache'), 'empty-tortilla/webkit-host'),
);
// Started from inside another run of this script, the variable it set is inherited: start
// again from the real browsers directory.
if (resolve(process.env.PLAYWRIGHT_BROWSERS_PATH ?? '/').startsWith(CACHE + sep))
  delete process.env.PLAYWRIGHT_BROWSERS_PATH;

const require = createRequire(join(CORE, 'package.json'));
const playwrightCli = require.resolve('@playwright/test/cli');
// `<browsers directory>/webkit-<build>/pw_run.sh`: the build number comes from the installed
// Playwright, so an upgrade needs no change here. Asked in a process of its own: loading
// Playwright replaces the global `fetch`, which this script downloads with.
const asked = spawnSync(
  process.execPath,
  ['--print', "require('@playwright/test').webkit.executablePath()"],
  { cwd: CORE, encoding: 'utf8' },
);
const webkitExecutable = asked.stdout.trim();
const webkitDir = dirname(webkitExecutable);
const browsersDir = dirname(webkitDir);

try {
  process.exitCode = await main();
} catch (error) {
  if (!(error instanceof Problem)) throw error;
  console.error(`webkit-host: ${error.message}`);
  process.exitCode = 1;
}

async function main() {
  if (asked.status !== 0 || !webkitExecutable)
    fail(`@playwright/test did not load in packages/core. Run \`pnpm install\` first.`);

  // The build under test.
  const www = resolve(CORE, process.env.E2E_WWW ?? 'www');
  const entry = join(www, 'build', 'empty-tortilla.esm.js');
  if (!existsSync(entry))
    fail(
      `there is no build to test in ${www}. Run \`pnpm --filter @empty-tortilla/core build\` first.`,
    );
  console.log(
    `webkit-host: testing the build of ${statSync(entry).mtime.toLocaleString('en-GB')} in ${www}`,
  );

  const env = { ...process.env };
  // For the config, should it come to skip screenshots outside the image by itself.
  if (compareSnapshots) env.E2E_SNAPSHOTS = '1';
  if (process.platform === 'linux') {
    if (!existsSync(webkitExecutable))
      fail(
        `WebKit is not installed (${webkitExecutable}). Run \`pnpm --filter @empty-tortilla/core exec playwright install webkit\` first.`,
      );
    const flavour = join(webkitDir, headed ? 'minibrowser-gtk' : 'minibrowser-wpe');
    const missing = missingLibraries(flavour);
    if (missing.length) {
      if (process.arch !== 'x64')
        fail(
          `WebKit cannot start (missing ${missing.join(', ')}) and this script only has the x64 Ubuntu packages.`,
        );
      const libDir = await prepareLibraries();
      const still = missingLibraries(flavour, libDir);
      if (still.length)
        fail(
          `WebKit still cannot start: this machine also lacks ${still.join(', ')}, which the Ubuntu packages here do not provide. Install them with the system's package manager.`,
        );
      env.PLAYWRIGHT_BROWSERS_PATH = shadowBrowsers(libDir);
      console.log(`webkit-host: WebKit runs with the Ubuntu 24.04 libraries in ${libDir}`);
    }
  }

  const child = spawn(process.execPath, [playwrightCli, 'test', ...args], {
    cwd: CORE,
    env,
    stdio: 'inherit',
  });
  // Ctrl-C reaches Playwright by itself (same terminal) and a second one would cut its
  // clean-up short, so it is not passed on: wait for Playwright to close its browsers.
  process.on('SIGINT', () => {});
  process.on('SIGTERM', () => child.kill('SIGTERM'));
  return new Promise((done) => child.on('exit', (code) => done(code ?? 1)));
}

// ── The libraries a WebKit build cannot find ─────────────────────────────────────────────────

/**
 * The shared libraries `ldd` cannot resolve for the binaries of one WebKit build
 * (`…/minibrowser-wpe`), searched the way its launcher searches, plus `extraDir`.
 */
function missingLibraries(buildDir, extraDir) {
  const files = ['bin', 'lib'].flatMap((sub) => {
    const dir = join(buildDir, sub);
    if (!existsSync(dir)) return [];
    return readdirSync(dir, { withFileTypes: true })
      .filter((e) => e.isFile() && (sub === 'bin' || e.name.includes('.so')))
      .map((e) => join(dir, e.name));
  });
  if (!files.length) return [];
  const path = [join(buildDir, 'lib'), join(buildDir, 'sys', 'lib'), extraDir].filter(Boolean);
  const ldd = spawnSync('ldd', files, {
    encoding: 'utf8',
    env: { ...process.env, LD_LIBRARY_PATH: path.join(':') },
  });
  // No `ldd` (or nothing it can read): nothing is known to be missing, so run as it is.
  const names = (ldd.stdout ?? '').matchAll(/^\s*(\S+) => not found/gm);
  return [...new Set([...names].map((m) => m[1]))].sort();
}

// ── The cached Ubuntu libraries ──────────────────────────────────────────────────────────────

/** Downloads, checks and unpacks the pinned packages (once); returns the libraries' directory. */
async function prepareLibraries() {
  if (CACHE.includes(':'))
    fail(`the cache path cannot contain a colon (it goes on LD_LIBRARY_PATH): ${CACHE}`);
  const pins = createHash('sha256')
    .update(PACKAGES.map((p) => p.sha256).join())
    .digest('hex');
  const home = join(CACHE, `ubuntu-24.04-${DEB_ARCH}-${pins.slice(0, 12)}`);
  const libDir = join(home, 'lib');
  if (existsSync(join(home, 'packages.json'))) return libDir;

  mkdirSync(CACHE, { recursive: true });
  // What an interrupted run left behind.
  for (const name of readdirSync(CACHE)) {
    const old = join(CACHE, name);
    if (name.startsWith('tmp-') && Date.now() - statSync(old).mtimeMs > 24 * 3600e3)
      rmSync(old, { recursive: true, force: true });
  }
  // Built beside its final place and renamed into it, so a half-made directory is never used.
  const tmp = mkdtempSync(join(CACHE, 'tmp-'));
  try {
    mkdirSync(join(tmp, 'home', 'lib'), { recursive: true });
    for (const pkg of PACKAGES) {
      const file = `${pkg.name}_${pkg.version}_${DEB_ARCH}.deb`;
      console.log(`webkit-host: fetching ${file}`);
      const deb = await download(file, pkg);
      // A .deb is an `ar` archive; its files are in the member `data.tar.zst` (or .xz, .gz).
      const data = arMember(deb, 'data.tar');
      const tarball = join(tmp, data.name);
      const unpacked = join(tmp, pkg.name);
      writeFileSync(tarball, data.bytes);
      mkdirSync(unpacked);
      untar(tarball, unpacked);
      const from = join(unpacked, DEB_LIB_DIR);
      for (const lib of readdirSync(from)) renameSync(join(from, lib), join(tmp, 'home/lib', lib));
    }
    writeFileSync(
      join(tmp, 'home', 'packages.json'),
      JSON.stringify(
        {
          note: 'Ubuntu 24.04 libraries for Playwright WebKit, unpacked by scripts/webkit-host.mjs. Safe to delete.',
          packages: PACKAGES.map(({ name, version, sha256 }) => ({ name, version, sha256 })),
        },
        null,
        2,
      ) + '\n',
    );
    try {
      renameSync(join(tmp, 'home'), home);
    } catch (error) {
      // Another run finished the same directory first: use that one.
      if (!existsSync(join(home, 'packages.json'))) throw error;
    }
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
  return libDir;
}

/** One package's bytes, from the first source that answers with the pinned sha256. */
async function download(file, pkg) {
  const problems = [];
  for (const source of SOURCES) {
    const url = source(file, pkg.pool);
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(180_000) });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const bytes = Buffer.from(await response.arrayBuffer());
      const sha256 = createHash('sha256').update(bytes).digest('hex');
      if (sha256 !== pkg.sha256) throw new Error(`sha256 is ${sha256}, expected ${pkg.sha256}`);
      return bytes;
    } catch (error) {
      problems.push(`  ${url}: ${error.cause?.message ?? error.message}`);
    }
  }
  return fail(`could not fetch ${file}:\n${problems.join('\n')}`);
}

/** The first member of an `ar` archive whose name starts with `prefix`. */
function arMember(archive, prefix) {
  if (archive.toString('latin1', 0, 8) !== '!<arch>\n') fail('a downloaded package is not a .deb');
  // After the 8-byte magic: a 60-byte header (name 16, …, size 10 at offset 48), the data,
  // and a padding byte when the size is odd.
  for (let at = 8; at + 60 <= archive.length; ) {
    const name = archive
      .toString('latin1', at, at + 16)
      .trim()
      .replace(/\/$/, '');
    const size = Number(archive.toString('latin1', at + 48, at + 58).trim());
    if (name.startsWith(prefix)) return { name, bytes: archive.subarray(at + 60, at + 60 + size) };
    at += 60 + size + (size % 2);
  }
  return fail(`a downloaded package has no ${prefix} member`);
}

/**
 * Unpacks a compressed tarball. GNU tar picks the decompressor from the file's contents and
 * needs the `zstd` program for .zst; bsdtar (libarchive) reads it by itself, so it is tried
 * second.
 */
function untar(tarball, into) {
  const tried = [];
  for (const tar of ['tar', 'bsdtar']) {
    const r = spawnSync(tar, ['-xf', tarball, '-C', into], { encoding: 'utf8' });
    if (r.status === 0) return;
    tried.push(`  ${r.error ? `${tar}: not found` : r.stderr.trim().split('\n')[0]}`);
  }
  fail(
    `could not unpack ${basename(tarball)}. It needs \`tar\` with the \`zstd\` program, or \`bsdtar\`:\n${tried.join('\n')}`,
  );
}

// ── A browsers directory whose WebKit finds the libraries ────────────────────────────────────

/**
 * Makes (or brings up to date) a directory that stands in for Playwright's browsers directory:
 * links to everything in it, except that this Playwright's WebKit build is a real directory
 * whose two launchers (`minibrowser-wpe/MiniBrowser`, `minibrowser-gtk/MiniBrowser`) are
 * Playwright's own with `libDir` added to their library path. Returns its path.
 */
function shadowBrowsers(libDir) {
  // One per browsers directory, so checkouts with different ones do not rewrite each other's.
  const id = createHash('sha256').update(browsersDir).digest('hex').slice(0, 8);
  const shadow = join(CACHE, `browsers-${id}`);
  const build = basename(webkitDir);
  const marker = 'DEPENDENCIES_VALIDATED';

  mirror(browsersDir, shadow, (name) => {
    // Another checkout's WebKit build, wrapped by its own run of this script: leave it.
    if (name !== build) return name.startsWith('webkit-') && isRealDirectory(join(shadow, name));
    mirror(
      webkitDir,
      join(shadow, build),
      (entry) => {
        if (entry === marker) return true;
        if (!entry.startsWith('minibrowser-')) return false;
        const real = join(webkitDir, entry);
        mirror(real, join(shadow, build, entry), (file) => {
          if (file !== 'MiniBrowser') return false;
          writeIfChanged(join(shadow, build, entry, file), launcher(real, libDir));
          return true;
        });
        return true;
      },
      (entry) => entry === marker,
    );
    // Playwright checks a browser's libraries with `ldd` unless this file is recent; its check
    // does not go through the launcher, so it would report the cached libraries as missing.
    // `missingLibraries` has made the same check with them.
    writeFileSync(join(shadow, build, marker), '');
    return true;
  });
  return shadow;
}

/**
 * Playwright's launcher for one WebKit build, with two lines changed: its own directory is
 * written out (the copy does not live there) and `libDir` ends the library path. Anything
 * else it sets is kept, whatever a later Playwright adds.
 */
function launcher(realDir, libDir) {
  const stock = readFileSync(join(realDir, 'MiniBrowser'), 'utf8');
  const quote = (s) => `'${s.replaceAll("'", `'\\''`)}'`;
  const itsDir = 'MYDIR="$(dirname $(readlink -f $0))"\n';
  const itsPath = 'export LD_LIBRARY_PATH="${MYDIR}/lib:${MYDIR}/sys/lib"\n';
  if (!stock.includes(itsDir) || !stock.includes(itsPath))
    fail(
      `Playwright's WebKit launcher (${join(realDir, 'MiniBrowser')}) no longer has the lines this script rewrites; update scripts/webkit-host.mjs.`,
    );
  return stock
    .replace(itsDir, () => `# Written by scripts/webkit-host.mjs.\nMYDIR=${quote(realDir)}\n`)
    .replace(itsPath, () => `${itsPath.slice(0, -1)}:${quote(libDir)}\n`);
}

/**
 * Makes `copy` a directory holding a link to every entry of `real`, and nothing else.
 * `make(name)` may provide an entry itself and return true; `keep(name)` is true for an entry
 * of `copy` that stays although `real` has none. Safe to run again, and from two runs at once.
 * It only ever removes links and files inside `copy`: `rmSync` does not follow a link.
 */
function mirror(real, copy, make, keep = () => false) {
  // A link here (an earlier run linked what this one wraps) would lead into `real` itself.
  if (!isRealDirectory(copy)) rmSync(copy, { force: true });
  mkdirSync(copy, { recursive: true });
  const names = readdirSync(real);
  for (const name of names) {
    if (make(name)) continue;
    const target = join(real, name);
    const link = join(copy, name);
    if (linkTarget(link) === target) continue;
    rmSync(link, { recursive: true, force: true });
    try {
      symlinkSync(target, link);
    } catch (error) {
      // Another run made it in the meantime.
      if (linkTarget(link) !== target) throw error;
    }
  }
  for (const name of readdirSync(copy))
    if (!names.includes(name) && !keep(name))
      rmSync(join(copy, name), { recursive: true, force: true });
}

function linkTarget(path) {
  try {
    return readlinkSync(path);
  } catch {
    return undefined;
  }
}

/** A directory itself, not a link to one. */
function isRealDirectory(path) {
  try {
    return lstatSync(path).isDirectory();
  } catch {
    return false;
  }
}

/** Writes an executable file in one step, and only when its content differs. */
function writeIfChanged(path, content) {
  try {
    if (readFileSync(path, 'utf8') === content) return;
  } catch {
    // Not there yet.
  }
  // Not beside `path`: another run's `mirror` would take it for a stray entry and remove it.
  const tmp = join(CACHE, `tmp-${process.pid}`);
  writeFileSync(tmp, content, { mode: 0o755 });
  renameSync(tmp, path);
}
