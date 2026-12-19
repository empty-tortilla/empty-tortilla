// Builds one tree of the GitHub Pages artifact: the site with Storybook under storybook/.
//
//   node scripts/build-pages.mjs            → apps/site/dist: the site for the root
//   node scripts/build-pages.mjs --snapshot → the same tree, built as one release's snapshot
//   node scripts/build-pages.mjs --next     → the same tree, built as the unreleased site
//   … --site-only                           → with any of the three: core and Storybook are
//                                             built already, only the site is built
//   SITE_BASE=/my-repo/ node scripts/…      → another base path, see below
//
// The site has a domain of its own, so it is served from `/`, and that is the base path
// everywhere: in Actions as on a laptop, where `pnpm pages:preview` serves the same tree the
// workflow uploads. Nothing is derived from the repository's name. A copy published without a
// domain, at `<owner>.github.io/<repo>/`, has to say so: SITE_BASE=/<repo>/ and SITE_URL (the
// public address, which apps/site/vite.config.ts otherwise knows) wherever this script and
// scripts/site-versions.mjs run.
//
// A deploy holds up to three kinds of tree, and a tree only works at the base path it was
// built for:
//
//   latest    at `<base>`              the site of the newest release
//   snapshot  at `<base>v/<version>/`  the whole site as it was at a release (its components,
//                                      API tables and Storybook)
//   next      at `<base>next/`         the site of the default branch while it holds changes
//                                      no release has: it says so on every page
//
// A snapshot and the next site are kept out of search results, and SITE_ROOT tells them where
// the latest site is, which is where their version pickers read versions.json. `--snapshot`
// builds from the source that is checked out: the version is packages/core/package.json's
// (`--snapshot=<version>` names another, to try things out). The output is apps/site/dist
// whatever the kind, with a build.json that says what it was built as.
//
// The After release workflow builds the latest tree and the snapshot of each release and
// attaches both to the GitHub Release; scripts/site-versions.mjs decides at every deploy
// which trees it is made of, and puts them together.
import { execSync } from 'node:child_process';
import { cpSync, existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const siteDist = path.join(root, 'apps/site/dist');
const coreDist = path.join(root, 'packages/core/dist');
const storybookStatic = path.join(root, 'apps/storybook/storybook-static');
const corePackage = JSON.parse(readFileSync(path.join(root, 'packages/core/package.json'), 'utf8'));

// A version becomes a folder and a part of every URL under it: semver, with no build metadata.
const SEMVER = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(-[0-9A-Za-z-]+(\.[0-9A-Za-z-]+)*)?$/;

/** What is asked for: the kind of tree, the version it shows, and whether only the site is built. */
function options() {
  const kinds = [];
  let named;
  let siteOnly = false;
  for (const arg of process.argv.slice(2)) {
    if (arg === '--snapshot') kinds.push('snapshot');
    else if (arg.startsWith('--snapshot=')) {
      kinds.push('snapshot');
      named = arg.slice('--snapshot='.length);
    } else if (arg === '--next') kinds.push('next');
    else if (arg === '--site-only') siteOnly = true;
    else throw new Error(`Unknown argument: ${arg}`);
  }
  if (kinds.length > 1) throw new Error('One tree at a time: --snapshot or --next, not both');
  const kind = kinds[0] ?? 'latest';
  if (kind === 'snapshot') {
    const version = named ?? corePackage.version;
    if (!SEMVER.test(version)) throw new Error(`Not a version: "${version}"`);
    return { kind, version, siteOnly };
  }
  // The other two show the version of the source, or the SITE_VERSION the site build is given.
  return { kind, version: process.env.SITE_VERSION ?? corePackage.version, siteOnly };
}

/** The base path of the latest site: `/`, or SITE_BASE with a slash at its end. */
function siteBase() {
  return process.env.SITE_BASE ? process.env.SITE_BASE.replace(/\/?$/, '/') : '/';
}

const { kind, version, siteOnly } = options();
const rootBase = siteBase();
const bases = { latest: rootBase, snapshot: `${rootBase}v/${version}/`, next: `${rootBase}next/` };
const base = bases[kind];
const run = (cmd, env = {}) =>
  execSync(cmd, { cwd: root, stdio: 'inherit', env: { ...process.env, ...env } });

if (siteOnly) {
  // The second tree of one source: what the first run built is what this one shows.
  for (const built of [coreDist, storybookStatic]) {
    if (!existsSync(built)) {
      throw new Error(`--site-only: nothing is built at ${built}. Run once without it first.`);
    }
  }
} else {
  run('pnpm --filter @empty-tortilla/core build');
  run('pnpm --filter @empty-tortilla/storybook build');
}
// The site's public address, for canonical links and the sitemap, is the site build's own
// business (apps/site/vite.config.ts); a SITE_URL set here reaches it with the environment.
run('pnpm --filter @empty-tortilla/site build', {
  SITE_BASE: base,
  SITE_ROOT: rootBase,
  ...(kind === 'snapshot' && { SITE_VERSION: version }),
});

if (!existsSync(storybookStatic)) {
  throw new Error(`Storybook build produced nothing at ${storybookStatic}`);
}
rmSync(path.join(siteDist, 'storybook'), { recursive: true, force: true });
cpSync(storybookStatic, path.join(siteDist, 'storybook'), { recursive: true });

if (kind !== 'latest') {
  // A copy of pages the latest site has, older or not released yet: kept out of search
  // results, as the site's own pages are (apps/site/vite.config.ts). Storybook's two pages
  // are marked here.
  for (const page of ['index.html', 'iframe.html']) {
    const file = path.join(siteDist, 'storybook', page);
    const html = readFileSync(file, 'utf8');
    const marked = html.replace(/<head[^>]*>/i, '$&\n    <meta name="robots" content="noindex" />');
    if (marked === html) throw new Error(`No <head> to mark in ${file}`);
    writeFileSync(file, marked);
  }
}

// What the tree was built as. Its pages only work at that base, so scripts/site-versions.mjs
// checks it before putting the tree into a deploy.
writeFileSync(
  path.join(siteDist, 'build.json'),
  `${JSON.stringify({ kind, version, base, root: rootBase }, null, 2)}\n`,
);

if (kind === 'latest') {
  // versions.json with no releases yet, so the tree is deployable as it is: the version
  // pickers find a file. The deploy runs the script again, with the releases.
  run('node scripts/site-versions.mjs --latest-only');
  console.log(
    `\nPages artifact ready at ${siteDist} (base ${base}, Storybook at ${base}storybook/)`,
  );
} else {
  const what = kind === 'snapshot' ? `Snapshot of ${version}` : 'The unreleased site';
  console.log(
    `\n${what} ready at ${siteDist} (to be served at ${base}, Storybook at ${base}storybook/; the latest site at ${rootBase})`,
  );
}
