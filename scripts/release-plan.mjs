// Decides what a run of the Release workflow does. It reads; it changes nothing.
//
//   node scripts/release-plan.mjs → says what would be released from the commit checked out
//
// The five packages share one version (`fixed` in .changeset/config.json), and one tag marks a
// release: `<core package>@<version>`, the tag the site finds its snapshots by
// (scripts/site-versions.mjs). The Release workflow puts it, with its GitHub Release, on the
// commit it published. That commit is not on the default branch: the workflow makes it on
// `release/v<version>`, out of the branch and `changeset version`, and a pull request brings
// it back. So whether something is released already is asked of the files, not of the history:
//
//   - The version in packages/core/package.json has its tag, and the files here are the files
//     at that tag: this is that release, merged back. Nothing to release.
//   - Otherwise the pending changesets name the next version. If that version has its tag, it
//     is released and its pull request is not merged yet: an error, since releasing now would
//     publish the same version from other files.
//   - No pending changeset: nothing says which version the changes make. An error too.
//
// In Actions the decision goes to $GITHUB_OUTPUT (`release`, and with `release=true` also
// `version`, `tag` and `branch`) and one line of it to the run's summary.
import { spawnSync } from 'node:child_process';
import {
  appendFileSync,
  existsSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
} from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));
const core = readJson(path.join(root, 'packages/core/package.json'));
const tagOf = (version) => `${core.name}@${version}`;
const branchOf = (version) => `release/v${version}`;
const inActions = process.env.GITHUB_ACTIONS === 'true';

const git = (...args) => spawnSync('git', args, { cwd: root, encoding: 'utf8' });

function hasTag(tag) {
  return git('rev-parse', '--quiet', '--verify', `refs/tags/${tag}^{commit}`).status === 0;
}

/** Whether the commit checked out holds the same files as a tag (its history may differ). */
function sameFilesAs(tag) {
  const { status, stderr } = git('diff', '--quiet', `refs/tags/${tag}`, 'HEAD', '--');
  if (status === 0) return true;
  if (status === 1) return false;
  throw new Error(`Could not compare the files with ${tag}: ${stderr.trim()}`);
}

/** The names of the packages that are published: the ones in packages/ that are not private. */
function publishedPackages() {
  const dir = path.join(root, 'packages');
  return readdirSync(dir)
    .map((name) => path.join(dir, name, 'package.json'))
    .filter((file) => existsSync(file))
    .map(readJson)
    .filter((pkg) => !pkg.private)
    .map((pkg) => pkg.name);
}

/**
 * The version the pending changesets give the published packages, or nothing when no
 * changeset is pending. They are released together, so one version is the only answer.
 */
function nextVersion() {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'release-plan-'));
  const file = path.join(dir, 'plan.json');
  try {
    // `changeset status` joins --output to the folder it runs in: a relative path.
    const status = spawnSync(
      path.join(root, 'node_modules/.bin/changeset'),
      ['status', '--output', path.relative(root, file)],
      { cwd: root, encoding: 'utf8' },
    );
    if (status.status !== 0 || !existsSync(file)) {
      const said = `${status.stdout ?? ''}${status.stderr ?? ''}`.trim() || status.error?.message;
      throw new Error(`\`changeset status\` failed: ${said}`);
    }
    const { releases } = readJson(file);
    const versions = new Set(
      publishedPackages().map(
        (name) => releases.find((r) => r.name === name && r.type !== 'none')?.newVersion,
      ),
    );
    if (versions.size !== 1) {
      throw new Error(
        `The packages are released together, and the changesets give them different versions (${[...versions].map((v) => v ?? 'none').join(', ')}): see \`fixed\` in .changeset/config.json`,
      );
    }
    return [...versions][0];
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function plan() {
  const current = core.version;
  const released = hasTag(tagOf(current));
  if (released && sameFilesAs(tagOf(current))) {
    return {
      release: false,
      reason: `Nothing to release: ${current} is released (${tagOf(current)}) and this is the same as its tag.`,
    };
  }
  const version = nextVersion();
  if (version === undefined) {
    throw new Error(
      released
        ? `There are changes since ${tagOf(current)} and no changeset says which version they make: add one with \`pnpm changeset\`.`
        : `No changeset says which version to release: add one with \`pnpm changeset\`.`,
    );
  }
  if (hasTag(tagOf(version))) {
    throw new Error(
      `${version} is released already (${tagOf(version)}) and this branch does not have it yet: merge the pull request from ${branchOf(version)} first.`,
    );
  }
  return {
    release: true,
    version,
    tag: tagOf(version),
    branch: branchOf(version),
    reason: `To release: ${version} (${current} is the version here; tag ${tagOf(version)}, branch ${branchOf(version)}).`,
  };
}

try {
  const { reason, ...outputs } = plan();
  console.log(reason);
  if (process.env.GITHUB_OUTPUT) {
    const lines = Object.entries(outputs).map(([key, value]) => `${key}=${value}\n`);
    appendFileSync(process.env.GITHUB_OUTPUT, lines.join(''));
  }
  if (process.env.GITHUB_STEP_SUMMARY)
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${reason}\n`);
} catch (error) {
  // In Actions an error is an annotation on the run, and an annotation is one line.
  const message = error.message.replace(/\s*\n\s*/g, '; ');
  console.error(inActions ? `::error::${message}` : `error: ${message}`);
  process.exitCode = 1;
}
