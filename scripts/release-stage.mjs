// Stages the published packages on npm: the last step of `pnpm release`, after its gates.
//
//   node scripts/release-stage.mjs            → stages every package npm does not have at its version
//   node scripts/release-stage.mjs --dry-run  → packs them and sends nothing
//
// A staged version is on the registry and nobody can install it. It becomes the published
// version when a maintainer approves it with their second factor: on npmjs.com (account
// settings → Staged Packages) or with `npm stage approve <stage id>`. So what this runs with,
// a token or the repository's trusted publisher, can put a version up for approval and cannot
// publish one.
//
// A version that npm gives out already is left alone, so a run can be repeated once some are
// approved. A version that is staged already is another matter: the registry refuses to stage
// it a second time, and this stops there. What is staged has to be rejected first, or approved.
import { spawn } from 'node:child_process';
import { appendFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { onNpm, publishedPackages, readJson, root, STAGED_PACKAGES } from './release-packages.mjs';

const dryRun = process.argv.includes('--dry-run');
const inActions = process.env.GITHUB_ACTIONS === 'true';

/**
 * The dist-tag the versions take when they are approved. It is part of what is staged: it
 * cannot be changed afterwards. `latest`, unless the changesets are in prerelease mode, which
 * names its own. A prerelease that got its version by another road has no tag to take, and
 * must not take `latest`.
 */
function distTag(version) {
  const file = path.join(root, '.changeset/pre.json');
  const pre = existsSync(file) ? readJson(file) : undefined;
  if (pre?.mode === 'pre') return pre.tag;
  if (version.includes('-')) {
    throw new Error(
      `${version} is a prerelease and nothing says which dist-tag it takes: enter prerelease mode with \`pnpm changeset pre enter <tag>\`.`,
    );
  }
  return 'latest';
}

/** Runs a command, shows what it says as it says it, and gives that back with the exit code. */
function run(command, args, cwd) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { cwd, stdio: ['ignore', 'pipe', 'pipe'] });
    let said = '';
    child.stdout.on('data', (chunk) => {
      said += chunk;
      process.stdout.write(chunk);
    });
    child.stderr.on('data', (chunk) => {
      said += chunk;
      process.stderr.write(chunk);
    });
    child.on('error', reject);
    child.on('close', (code) => resolve({ code, said }));
  });
}

async function stage() {
  const packages = publishedPackages();
  const staged = [];
  for (const pkg of packages) {
    const id = `${pkg.name}@${pkg.version}`;
    if (await onNpm(pkg.name, pkg.version)) {
      console.log(`${id} is on npm already: left alone.`);
      continue;
    }
    console.log(`\nStaging ${id}${dryRun ? ' (dry run)' : ''}`);
    const { code, said } = await run(
      'pnpm',
      [
        'stage',
        'publish',
        '--access',
        'public',
        '--tag',
        distTag(pkg.version),
        // The commit is on the release branch, and the build has just written into the tree.
        '--no-git-checks',
        ...(dryRun ? ['--dry-run'] : []),
      ],
      pkg.dir,
    );
    if (code !== 0) {
      const before = staged.length
        ? ` Staged before it, by this run: ${staged.map((s) => s.id).join(', ')}.`
        : '';
      throw new Error(
        `${id} was not staged: what pnpm said is above.${before} A version that is staged cannot be staged again: before the release is started again, reject what is staged of it (${STAGED_PACKAGES}, or \`npm stage reject <stage id>\`).`,
      );
    }
    // pnpm ends with "+ <name>@<version> (staged with id <stage id>)".
    staged.push({ id, stageId: /\(staged with id ([^)\s]+)\)/.exec(said)?.[1] });
  }
  return staged;
}

try {
  const staged = await stage();
  if (dryRun || staged.length === 0) {
    console.log(dryRun ? '\nDry run: nothing was sent.' : '\nNothing to stage.');
  } else {
    const lines = staged.map(
      (s) => `- \`${s.id}\`${s.stageId ? `, stage id \`${s.stageId}\`` : ''}`,
    );
    const summary = [
      `Staged on npm, and waiting for a maintainer's approval (${STAGED_PACKAGES}, or \`npm stage approve <stage id>\`):`,
      '',
      ...lines,
      '',
    ].join('\n');
    console.log(`\n${summary}`);
    if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary);
  }
} catch (error) {
  // In Actions an error is an annotation on the run, and an annotation is one line.
  const message = error.message.replace(/\s*\n\s*/g, '; ');
  console.error(inActions ? `::error::${message}` : `error: ${message}`);
  process.exitCode = 1;
}
