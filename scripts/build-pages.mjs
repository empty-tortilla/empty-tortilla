// Assembles the GitHub Pages artifact: the site at /, Storybook at /storybook/.
//
//   node scripts/build-pages.mjs            → apps/site/dist, ready for `actions/upload-pages-artifact`
//   node scripts/build-pages.mjs --snapshot → the same tree, built as one release's snapshot
//   SITE_BASE=/my-repo/ node scripts/…      → another base path, see below
//
// The site has a domain of its own, so it is served from `/`, and that is the base path
// everywhere: in Actions as on a laptop, where `pnpm pages:preview` serves the same tree the
// workflow uploads. Nothing is derived from the repository's name. A copy published without a
// domain, at `<owner>.github.io/<repo>/`, has to say so: SITE_BASE=/<repo>/ and SITE_URL (the
// public address, which apps/site/vite.config.ts otherwise knows) wherever this script and
// scripts/site-versions.mjs run.
//
// A snapshot is the whole site as it was at a release (its components, API tables and
// Storybook), served beside the latest site under `<base>v/<version>/`. `--snapshot` builds
// one from the source that is checked out: the version is packages/core/package.json's
// (`--snapshot=<version>` names another, to try things out), the site's base is
// `<base>v/<version>/`, and SITE_ROOT tells it where the latest site is, which is where its
// version picker reads versions.json. The output is apps/site/dist all the same. The After
// release workflow builds one for each release and attaches it to the GitHub Release;
// scripts/site-versions.mjs puts them back under the latest site at every deploy.
import { execSync } from 'node:child_process';
import { cpSync, existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const siteDist = path.join(root, 'apps/site/dist');
const storybookStatic = path.join(root, 'apps/storybook/storybook-static');
const corePackage = JSON.parse(readFileSync(path.join(root, 'packages/core/package.json'), 'utf8'));

// A version becomes a folder and a part of every URL under it: semver, with no build metadata.
const SEMVER = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(-[0-9A-Za-z-]+(\.[0-9A-Za-z-]+)*)?$/;

/** The version to build a snapshot of, or nothing for the latest site. */
function snapshotVersion() {
  let version;
  for (const arg of process.argv.slice(2)) {
    if (arg === '--snapshot') version = corePackage.version;
    else if (arg.startsWith('--snapshot=')) version = arg.slice('--snapshot='.length);
    else throw new Error(`Unknown argument: ${arg}`);
  }
  if (version !== undefined && !SEMVER.test(version)) {
    throw new Error(`Not a version: "${version}"`);
  }
  return version;
}

/** The base path of the latest site: `/`, or SITE_BASE with a slash at its end. */
function siteBase() {
  return process.env.SITE_BASE ? process.env.SITE_BASE.replace(/\/?$/, '/') : '/';
}

const snapshot = snapshotVersion();
const rootBase = siteBase();
const base = snapshot ? `${rootBase}v/${snapshot}/` : rootBase;
const run = (cmd, env = {}) =>
  execSync(cmd, { cwd: root, stdio: 'inherit', env: { ...process.env, ...env } });

run('pnpm --filter @empty-tortilla/core build');
run('pnpm --filter @empty-tortilla/storybook build');
// The site's public address, for canonical links and the sitemap, is the site build's own
// business (apps/site/vite.config.ts); a SITE_URL set here reaches it with the environment.
run('pnpm --filter @empty-tortilla/site build', {
  SITE_BASE: base,
  SITE_ROOT: rootBase,
  ...(snapshot && { SITE_VERSION: snapshot }),
});

if (!existsSync(storybookStatic)) {
  throw new Error(`Storybook build produced nothing at ${storybookStatic}`);
}
rmSync(path.join(siteDist, 'storybook'), { recursive: true, force: true });
cpSync(storybookStatic, path.join(siteDist, 'storybook'), { recursive: true });

if (snapshot) {
  // An old copy of pages the latest site has: kept out of search results, as the site's own
  // pages are (apps/site/vite.config.ts). Storybook's two pages are marked here.
  for (const page of ['index.html', 'iframe.html']) {
    const file = path.join(siteDist, 'storybook', page);
    const html = readFileSync(file, 'utf8');
    const marked = html.replace(/<head[^>]*>/i, '$&\n    <meta name="robots" content="noindex" />');
    if (marked === html) throw new Error(`No <head> to mark in ${file}`);
    writeFileSync(file, marked);
  }
  // What the snapshot was built for. Its pages only work at that base, so
  // scripts/site-versions.mjs checks it before putting the snapshot into a deploy.
  writeFileSync(
    path.join(siteDist, 'snapshot.json'),
    `${JSON.stringify({ version: snapshot, base, root: rootBase }, null, 2)}\n`,
  );
  console.log(
    `\nSnapshot of ${snapshot} ready at ${siteDist} (to be served at ${base}, Storybook at ${base}storybook/; the latest site at ${rootBase})`,
  );
} else {
  // versions.json with no releases yet, so the tree is deployable as it is: the version
  // pickers find a file. The deploy runs the script again, with the releases.
  run('node scripts/site-versions.mjs --latest-only');
  console.log(
    `\nPages artifact ready at ${siteDist} (base ${base}, Storybook at ${base}storybook/)`,
  );
}
