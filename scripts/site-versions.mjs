// Decides what a deploy is made of, puts it together in apps/site/dist and writes
// versions.json. It works on a tree built by scripts/build-pages.mjs, so it runs after it.
//
//   node scripts/site-versions.mjs               → in Actions: with the builds attached to the
//                                                  GitHub Releases; anywhere else: no releases
//   node scripts/site-versions.mjs --plan        → only says which build the root gets, and so
//                                                  which tree build-pages.mjs has to build
//   node scripts/site-versions.mjs --from <dir>  → with the builds in <dir>, no network
//   node scripts/site-versions.mjs --latest-only → no releases (scripts/build-pages.mjs runs
//                                                  this, so its output is deployable as it is)
//   … --ahead=yes|no                             → does not ask git whether the branch is ahead
//                                                  of the release: to try either out
//   … --store                                    → keeps the root's build on its release (see
//                                                  below); the deploy of the default branch
//   SITE_MAX_VERSIONS=20                         → how many snapshots a deploy keeps, newest first
//
// The root of the site shows a release, so what a visitor reads there is what npm installs.
// "The release" is the newest one that is not a prerelease and has a build for the root.
// A deploy compares the commit it builds with that release's tag:
//
//   - `packages/` is the same: the commit's components are the released ones. The root is the
//     commit's own build, so a change to the site alone is live at once, and with --store
//     that build is kept on the release in place of the one before.
//   - `packages/` differs: the branch is ahead of the release. The root is the build kept on
//     the release, and the commit's build goes under `next/`, where every page says that it
//     is not released (`scripts/build-pages.mjs --next`).
//   - No release has a build for the root: the root is the commit's own build.
//
// GitHub Pages is one artifact, replaced whole at every deploy: nothing stays from the deploy
// before. So what is not built from the commit is kept as assets of the GitHub Releases, and
// every deploy puts it back:
//
//   release tag   <core package name>@<version>   @empty-tortilla/core@0.1.0, the tag
//                                                 changesets/action gives the core package
//   assets        site-<version>.tar.gz           the snapshot of 0.1.0, served at <base>v/0.1.0/
//                 site-root-<version>.tar.gz      the build of 0.1.0 for the root
//
// Each archive holds a tree's files at its top, build.json among them, which says what the
// tree was built as. The After release workflow attaches both; --store replaces the second.
//
// versions.json, at the site root, is what the version pickers read (apps/site/src/versions.ts
// and apps/storybook/.storybook/version-switcher.ts):
//
//   {
//     "latest": { "version": "0.1.0", "path": "" },
//     "next": { "path": "next/" },
//     "releases": [
//       { "version": "0.1.0", "path": "v/0.1.0/" },
//       { "version": "0.0.9", "path": "v/0.0.9/" }
//     ]
//   }
//
// `latest` is the site at the root and the version it shows. `next` is there only while the
// branch is ahead of the release. `releases` are the snapshots in this deploy, newest first.
// Each `path` is relative to the site root and ends with a slash (the root's is empty).
//
// At most SITE_MAX_VERSIONS snapshots go into a deploy (a snapshot is about 20 MB, mostly
// Storybook, and a Pages site may not pass 1 GB). A snapshot that cannot be had (a missing or
// broken asset, one built for another base path) is left out with a warning and the deploy
// goes on. Two things stop it. Not being able to list the releases: deploying then would take
// every version off the site. And a root build that cannot be used while the branch is
// ahead: the root would show what is not released.
import { execFileSync, spawnSync } from 'node:child_process';
import {
  appendFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const siteDist = path.join(root, 'apps/site/dist');
const corePackage = JSON.parse(readFileSync(path.join(root, 'packages/core/package.json'), 'utf8'));

// A version becomes a folder and a part of every URL under it: semver, with no build metadata.
const SEMVER = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(-[0-9A-Za-z-]+(\.[0-9A-Za-z-]+)*)?$/;
const TAG_PREFIX = `${corePackage.name}@`;
const snapshotAsset = (version) => `site-${version}.tar.gz`;
const rootAsset = (version) => `site-root-${version}.tar.gz`;
/** The root's build on its way in: see `keepOnRelease`. */
const incomingRootAsset = (version) => `site-root-${version}.incoming.tar.gz`;
const ROOT_ASSET = /^site-root-(.+)\.tar\.gz$/;
const SNAPSHOT_ASSET = /^site-(.+)\.tar\.gz$/;
/** What scripts/build-pages.mjs leaves in a tree: the kind, version and base it was built as. */
const RECORD = 'build.json';
/** Where the site of a branch that is ahead of the release goes, under the site root. */
const NEXT = 'next/';

// In Actions a warning or an error is an annotation on the run, and an annotation is one line.
const inActions = process.env.GITHUB_ACTIONS === 'true';
const warn = (message) => console.warn(inActions ? `::warning::${message}` : `warning: ${message}`);
/** What a failed command said (its stderr), or the error's own message, on one line. */
const reasonOf = (error) =>
  String(error.stderr || error.message)
    .trim()
    .replace(/\s*\n\s*/g, '; ');

function options() {
  const args = process.argv.slice(2);
  const found = { from: undefined, latestOnly: false, plan: false, store: false, ahead: undefined };
  for (let i = 0; i < args.length; i += 1) {
    if (args[i] === '--latest-only') found.latestOnly = true;
    else if (args[i] === '--plan') found.plan = true;
    else if (args[i] === '--store') found.store = true;
    else if (args[i] === '--ahead=yes') found.ahead = true;
    else if (args[i] === '--ahead=no') found.ahead = false;
    else if (args[i] === '--from' && args[i + 1]) {
      i += 1;
      found.from = args[i];
    } else if (args[i].startsWith('--from=')) found.from = args[i].slice('--from='.length);
    else throw new Error(`Unknown argument: ${args[i]}`);
  }
  return found;
}

/** The base path of the latest site: the rule scripts/build-pages.mjs builds it with. */
function siteBase() {
  return process.env.SITE_BASE ? process.env.SITE_BASE.replace(/\/?$/, '/') : '/';
}

function maxVersions() {
  const asked = process.env.SITE_MAX_VERSIONS;
  if (asked === undefined || asked === '') return 20;
  const count = Number(asked);
  if (!Number.isInteger(count) || count < 0) {
    throw new Error(`SITE_MAX_VERSIONS is not a count: "${asked}"`);
  }
  return count;
}

/**
 * Semver order, oldest first. A prerelease is older than its release; two prereleases
 * compare part by part: numbers as numbers and below words, words by their characters, and
 * with all else equal the one with fewer parts is older.
 */
function compareVersions(a, b) {
  const parse = (version) => {
    const dash = version.indexOf('-');
    return {
      core: (dash < 0 ? version : version.slice(0, dash)).split('.').map(Number),
      pre: dash < 0 ? [] : version.slice(dash + 1).split('.'),
    };
  };
  const x = parse(a);
  const y = parse(b);
  for (let i = 0; i < 3; i += 1) {
    if (x.core[i] !== y.core[i]) return x.core[i] - y.core[i];
  }
  if (!x.pre.length || !y.pre.length) return (x.pre.length ? 0 : 1) - (y.pre.length ? 0 : 1);
  for (let i = 0; i < Math.max(x.pre.length, y.pre.length); i += 1) {
    const p = x.pre[i];
    const q = y.pre[i];
    if (p === undefined) return -1;
    if (q === undefined) return 1;
    if (p === q) continue;
    const pNumber = /^\d+$/.test(p);
    const qNumber = /^\d+$/.test(q);
    if (pNumber && qNumber) return Number(p) - Number(q);
    if (pNumber !== qNumber) return pNumber ? -1 : 1;
    return p < q ? -1 : 1;
  }
  return 0;
}
const newestFirst = (a, b) => compareVersions(b.version, a.version);
const isPrerelease = (version) => version.includes('-');

const capture = (command, args) =>
  execFileSync(command, args, {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    maxBuffer: 64 * 1024 * 1024,
  });
const git = (...args) => spawnSync('git', args, { cwd: root, encoding: 'utf8' });

// ── The releases, and the builds each one has ──────────────────────────────────────────────
// A release is `{ version }` with, for each build it has, a function that gives the archive's
// path: `snapshot` and `root`. One from GitHub also has `keep`, which stores a root build on it.

/** The releases a folder stands for: one per version its archives are named after. */
function releasesInFolder(dir) {
  const folder = path.resolve(dir);
  if (!existsSync(folder)) throw new Error(`--from: no folder at ${folder}`);
  const found = new Map();
  for (const name of readdirSync(folder)) {
    const rootOf = ROOT_ASSET.exec(name)?.[1];
    const version = rootOf ?? SNAPSHOT_ASSET.exec(name)?.[1];
    if (version === undefined) continue;
    if (!SEMVER.test(version)) {
      warn(`${name} is not named after a version: left out`);
      continue;
    }
    if (!found.has(version)) found.set(version, { version });
    found.get(version)[rootOf === undefined ? 'snapshot' : 'root'] = () => path.join(folder, name);
  }
  return [...found.values()];
}

/**
 * The repository's published releases tagged `<core package>@<version>`, with the builds
 * attached to each. An archive is downloaded only when it is asked for.
 */
function releasesOfRepo(repo, downloads) {
  let listing;
  try {
    // One line per published release: its tag, then each asset that is there whole, as its
    // name and the time it was uploaded, tab-separated.
    listing = capture('gh', [
      'api',
      '--paginate',
      `repos/${repo}/releases?per_page=100`,
      '--jq',
      '.[] | select(.draft | not) | [.tag_name] + [.assets[] | select(.state == "uploaded") | "\\(.name)|\\(.created_at)"] | @tsv',
    ]);
  } catch (error) {
    // Deploying without the list would take every version off the site: the run stops.
    throw new Error(`Could not list the releases of ${repo}: ${reasonOf(error)}`, {
      cause: error,
    });
  }
  const found = [];
  for (const line of listing.split('\n')) {
    const [tag, ...assets] = line.split('\t');
    if (!tag.startsWith(TAG_PREFIX)) continue;
    const version = tag.slice(TAG_PREFIX.length);
    if (!SEMVER.test(version)) continue;
    const uploaded = new Map(assets.map((asset) => asset.split('|')));
    const dir = path.join(downloads, version);
    const fetched = (name) => () => {
      mkdirSync(dir, { recursive: true });
      const download = () =>
        capture('gh', [
          'release',
          'download',
          tag,
          '--repo',
          repo,
          '--pattern',
          name,
          '--dir',
          dir,
          '--clobber',
        ]);
      // Once more on a failure: one dropped connection should not take a version off the site.
      try {
        download();
      } catch {
        download();
      }
      return path.join(dir, name);
    };
    const release = { version };
    if (uploaded.has(snapshotAsset(version))) release.snapshot = fetched(snapshotAsset(version));
    // The root's build has two names while a new one is on its way in (`keepOnRelease`): the
    // one uploaded last is the one to serve.
    const roots = [rootAsset(version), incomingRootAsset(version)]
      .filter((name) => uploaded.has(name))
      .sort((a, b) => uploaded.get(b).localeCompare(uploaded.get(a)));
    if (roots.length) release.root = fetched(roots[0]);
    release.keep = (archive) => keepOnRelease(repo, tag, version, archive);
    found.push(release);
  }
  return found;
}

/**
 * Stores a root build on its release, in place of the one before. Replacing an asset is
 * deleting it and uploading the new one, and a deploy that is cancelled in between (a newer
 * push cancels the run) would leave the release with no build for the root. So the new one is
 * uploaded under a second name first: at every moment one of the two is there whole.
 */
function keepOnRelease(repo, tag, version, archive) {
  const incoming = path.join(path.dirname(archive), incomingRootAsset(version));
  cpSync(archive, incoming);
  const upload = (file) =>
    capture('gh', ['release', 'upload', tag, file, '--repo', repo, '--clobber']);
  upload(incoming);
  upload(archive);
  try {
    capture('gh', [
      'release',
      'delete-asset',
      tag,
      incomingRootAsset(version),
      '--repo',
      repo,
      '--yes',
    ]);
  } catch {
    // Left beside the same build under its own name: the next one replaces it.
  }
}

// ── Which build the root gets ──────────────────────────────────────────────────────────────

/** Whether the tag is in this checkout. An Actions checkout holds one commit: it is fetched. */
function haveTag(tag) {
  const there = () =>
    git('rev-parse', '--quiet', '--verify', `refs/tags/${tag}^{commit}`).status === 0;
  if (there()) return true;
  if (!inActions) return false;
  git('fetch', '--quiet', '--depth=1', 'origin', `+refs/tags/${tag}:refs/tags/${tag}`);
  return there();
}

/**
 * Whether the commit checked out holds other packages than a release: `packages/` compared
 * with the release's tag. The rest of the repository is the site's own, and may differ.
 */
function branchIsAhead(version) {
  const tag = `${TAG_PREFIX}${version}`;
  if (!haveTag(tag)) {
    throw new Error(
      `The tag ${tag} is not in this checkout, so the commit cannot be compared with the release: fetch the tags, or say --ahead=yes or --ahead=no`,
    );
  }
  const { status, stderr } = git('diff', '--quiet', `refs/tags/${tag}`, 'HEAD', '--', 'packages');
  if (status === 0) return false;
  if (status === 1) return true;
  throw new Error(`Could not compare packages/ with ${tag}: ${String(stderr).trim()}`);
}

/**
 * The root's build: the branch's own (`root: 'branch'`), or the one kept on the release the
 * branch is ahead of (`root: 'release'`). `release` is the release the root shows, if any.
 */
function planOf(releases, ahead) {
  const stable = releases.filter(({ version }) => !isPrerelease(version)).sort(newestFirst);
  const release = stable.find((candidate) => candidate.root);
  if (stable.length && stable[0] !== release) {
    // Between a release and the end of its After release run, or after a run that failed.
    const { version } = stable[0];
    warn(
      `The release ${version} has no build for the root (${rootAsset(version)}), so ${release ? `the root stays at ${release.version}` : 'the root shows the branch'}: run the After release workflow with that version`,
    );
  }
  if (!release) return { root: 'branch', why: 'no release has a build for the root yet' };
  return (ahead ?? branchIsAhead(release.version))
    ? { root: 'release', release, why: `the branch is ahead of it and goes under ${NEXT}` }
    : { root: 'branch', release, why: `its packages are those of ${release.version}` };
}

const describePlan = (plan) =>
  plan.root === 'release'
    ? `The root: the build of the release ${plan.release.version} (${plan.why})`
    : `The root: the branch's own build (${plan.why})`;

// ── Putting the trees together ─────────────────────────────────────────────────────────────

/** What a tree says it was built as, or nothing for one that does not say. */
function recordOf(dir) {
  const file = path.join(dir, RECORD);
  return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
}
const describeBuild = ({ kind, version, base }) =>
  `${kind ?? 'an unknown kind of build'} of ${version ?? 'an unknown version'} for ${base ?? 'an unknown base'}`;

/**
 * Unpacks one archive into a folder of its own. Throws, leaving nothing behind, when it is
 * not the tree that is wanted there: a tree's pages carry the base path they were built for
 * and only work at it.
 */
function unpack(archive, target, wanted) {
  const names = capture('tar', ['-tzf', archive]).split('\n').filter(Boolean);
  // Nothing may land outside the tree's own folder.
  const outside = names.find((name) => path.isAbsolute(name) || name.split('/').includes('..'));
  if (outside) throw new Error(`the entry "${outside}" would be written outside its folder`);
  // A link can point anywhere, and what is written through it lands there. A site has none.
  const link = capture('tar', ['-tvzf', archive])
    .split('\n')
    .find((line) => /^[lh]/.test(line));
  if (link) throw new Error(`it holds a link (${link.trim()})`);

  rmSync(target, { recursive: true, force: true });
  mkdirSync(target, { recursive: true });
  try {
    capture('tar', ['-xzf', archive, '-C', target]);
    if (!existsSync(path.join(target, 'index.html'))) throw new Error('it has no index.html');
    const built = recordOf(target);
    if (
      built.kind !== wanted.kind ||
      built.version !== wanted.version ||
      built.base !== wanted.base
    ) {
      throw new Error(
        `it is ${describeBuild(built)}, and what goes there is ${describeBuild(wanted)}: build it again (run the After release workflow by hand with this version)`,
      );
    }
  } catch (error) {
    rmSync(target, { recursive: true, force: true });
    throw error;
  }
}

/**
 * The branch is ahead: the tree in apps/site/dist, built for `next/`, moves there, and the
 * release's build takes the root. Nothing is touched before that build is unpacked and found
 * to be the right one.
 */
function rootFromRelease(release, built, base, work) {
  const nextBase = `${base}${NEXT}`;
  if (built.kind !== 'next' || built.base !== nextBase) {
    throw new Error(
      `The branch is ahead of the release ${release.version}, so its site goes under ${nextBase}: build it with \`node scripts/build-pages.mjs --next\` (the tree at ${siteDist} is ${describeBuild(built)})`,
    );
  }
  const rootTree = path.join(work, 'root');
  try {
    unpack(release.root(), rootTree, { kind: 'latest', version: release.version, base });
  } catch (error) {
    throw new Error(
      `The build of the release ${release.version} for the root cannot be used: ${reasonOf(error)}`,
      { cause: error },
    );
  }
  const nextTree = path.join(work, 'next');
  cpSync(siteDist, nextTree, { recursive: true });
  rmSync(siteDist, { recursive: true, force: true });
  cpSync(rootTree, siteDist, { recursive: true });
  cpSync(nextTree, path.join(siteDist, NEXT), { recursive: true });
  console.log(`  ${release.version} → ${base}`);
  console.log(`  the branch → ${nextBase}`);
}

/**
 * The root is the branch's own build, which is the tree in apps/site/dist. With `store` and a
 * release whose packages it holds, the tree is kept on that release, for the deploys that
 * find the branch ahead of it.
 */
function rootFromBranch(release, built, base, work, store) {
  if ((built.kind ?? 'latest') !== 'latest' || (built.base ?? base) !== base) {
    throw new Error(
      `The root is the branch's own build, for ${base}: build it with \`pnpm pages:build\` (the tree at ${siteDist} is ${describeBuild(built)})`,
    );
  }
  // What an earlier run of this script put there is not this deploy's, and not the root's.
  for (const added of ['v', NEXT]) {
    rmSync(path.join(siteDist, added), { recursive: true, force: true });
  }
  if (!store || !release?.keep) return;
  const asset = rootAsset(release.version);
  if (built.version !== release.version) {
    warn(
      `The root's build is not kept on the release ${release.version}: it shows ${built.version ?? 'no version'}`,
    );
    return;
  }
  try {
    const archive = path.join(work, asset);
    // versions.json is the deploy's, written anew each time.
    capture('tar', ['-czf', archive, '--exclude=./versions.json', '-C', siteDist, '.']);
    release.keep(archive);
    console.log(`  kept on the release ${release.version} as ${asset}`);
  } catch (error) {
    warn(
      `The root's build could not be kept on the release ${release.version} (${reasonOf(error)}): while the branch is ahead of that release, the root shows the build kept before`,
    );
  }
}

function main() {
  const { from, latestOnly, plan: planOnly, store, ahead } = options();
  const base = siteBase();
  const keep = maxVersions();
  const repo = process.env.GITHUB_REPOSITORY;
  const token = process.env.GH_TOKEN || process.env.GITHUB_TOKEN;

  const work = mkdtempSync(path.join(os.tmpdir(), 'site-versions-'));
  try {
    let source;
    let releases = [];
    if (latestOnly) {
      source = 'none asked for (--latest-only)';
    } else if (from) {
      source = `the folder ${path.resolve(from)}`;
      releases = releasesInFolder(from);
    } else if (repo && token) {
      source = `the releases of ${repo}`;
      releases = releasesOfRepo(repo, work);
    } else {
      source = 'none: not in GitHub Actions and no --from <dir>';
    }
    releases.sort(newestFirst);
    console.log(`Releases: ${source}`);

    const plan = planOf(releases, ahead);
    console.log(describePlan(plan));
    if (planOnly) {
      // For the workflow: which tree to build, and a line of the run's summary.
      if (process.env.GITHUB_OUTPUT)
        appendFileSync(process.env.GITHUB_OUTPUT, `root=${plan.root}\n`);
      if (process.env.GITHUB_STEP_SUMMARY) {
        appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${describePlan(plan)}.\n`);
      }
      return;
    }

    if (!existsSync(path.join(siteDist, 'index.html'))) {
      throw new Error(`No site at ${siteDist}: run \`pnpm pages:build\` first`);
    }
    const built = recordOf(siteDist);
    if (plan.root === 'release') rootFromRelease(plan.release, built, base, work);
    else rootFromBranch(plan.release, built, base, work, store);

    const snapshots = releases.filter((release) => release.snapshot);
    const leftOut = snapshots.slice(keep).map(({ version }) => version);
    if (leftOut.length) {
      console.log(
        `Keeping the ${keep} newest snapshots (SITE_MAX_VERSIONS); left out: ${leftOut.join(', ')}`,
      );
    }
    const listed = [];
    for (const { version, snapshot } of snapshots.slice(0, keep)) {
      const at = `v/${version}/`;
      try {
        unpack(snapshot(), path.join(siteDist, at), { kind: 'snapshot', version, base: base + at });
        listed.push({ version, path: at });
        console.log(`  ${version} → ${base}${at}`);
      } catch (error) {
        warn(`The snapshot of ${version} is left out: ${reasonOf(error)}`);
      }
    }

    const latest =
      plan.root === 'release'
        ? plan.release.version
        : (built.version ?? process.env.SITE_VERSION ?? corePackage.version);
    const versions = {
      latest: { version: latest, path: '' },
      ...(plan.root === 'release' && { next: { path: NEXT } }),
      releases: listed,
    };
    writeFileSync(path.join(siteDist, 'versions.json'), `${JSON.stringify(versions, null, 2)}\n`);
    const names = listed.map(({ version }) => version).join(', ');
    console.log(
      `versions.json: latest ${latest}${versions.next ? ', next' : ''}, ${listed.length} ${listed.length === 1 ? 'release' : 'releases'}${names ? ` (${names})` : ''}`,
    );
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

try {
  main();
} catch (error) {
  console.error(inActions ? `::error::${error.message}` : `error: ${error.message}`);
  process.exitCode = 1;
}
