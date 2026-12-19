// Waits for the approval of a staged release: until npm gives out every published package at
// a version, or the time is up.
//
//   node scripts/release-wait.mjs <version> [minutes]   → 15 minutes unless said; 0 asks once
//
// It asks the registry every 15 seconds, and ends well either way: `published=true` or
// `published=false` in $GITHUB_OUTPUT tells the Release workflow whether to finish the
// release now or to leave that to a later run.
import { appendFileSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';
import { missingFromNpm, publishedPackages, STAGED_PACKAGES } from './release-packages.mjs';

const EVERY_MS = 15_000;
const inActions = process.env.GITHUB_ACTIONS === 'true';
const [version, minutes = '15'] = process.argv.slice(2);

if (!version || !(Number(minutes) >= 0)) {
  console.error('usage: node scripts/release-wait.mjs <version> [minutes]');
  process.exit(1);
}

const names = publishedPackages().map((pkg) => pkg.name);
const until = Date.now() + Number(minutes) * 60_000;
let missing = names;

console.log(
  `Waiting for the approval of ${version} (${STAGED_PACKAGES}), ${minutes} minutes at most.`,
);
for (;;) {
  try {
    const now = await missingFromNpm(names, version);
    if (now.length !== missing.length) {
      console.log(`On npm: ${names.length - now.length} of ${names.length}.`);
    }
    missing = now;
  } catch (error) {
    // The registry not answering once is no reason to stop waiting.
    console.log(`${error.message}: asking again.`);
  }
  if (missing.length === 0 || Date.now() >= until) break;
  await sleep(EVERY_MS);
}

const published = missing.length === 0;
if (process.env.GITHUB_OUTPUT)
  appendFileSync(process.env.GITHUB_OUTPUT, `published=${published}\n`);
if (published) {
  console.log(`${version} is on npm.`);
} else {
  const message = `${version} is staged and not approved yet (${missing.join(', ')}). Approve it (${STAGED_PACKAGES}), then start the Release workflow again: it finishes the release.`;
  console.log(inActions ? `::warning::${message}` : message);
  if (process.env.GITHUB_STEP_SUMMARY) {
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${message}\n`);
  }
}
