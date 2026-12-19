// What the release scripts share: which packages are published, and whether npm gives out a
// version of them. It is imported (release-plan.mjs, release-stage.mjs, release-wait.mjs):
// run on its own it does nothing.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

export const root = path.resolve(import.meta.dirname, '..');
export const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));

/** Where a maintainer approves or rejects what is staged. */
export const STAGED_PACKAGES = 'npmjs.com → account settings → Staged Packages';

/**
 * The status the Release workflow puts on the commit it staged: pending once every package
 * is staged from it, success once npm gives them out.
 */
export const STATUS_CONTEXT = 'npm';

// The registry the packages are published to (setup-node's `registry-url` in the workflow).
const registry = (process.env.npm_config_registry ?? 'https://registry.npmjs.org').replace(
  /\/$/,
  '',
);

/** The packages that are published: the ones in packages/ that are not private. */
export function publishedPackages() {
  const dir = path.join(root, 'packages');
  return readdirSync(dir)
    .map((folder) => path.join(dir, folder))
    .filter((folder) => existsSync(path.join(folder, 'package.json')))
    .map((folder) => ({ dir: folder, manifest: readJson(path.join(folder, 'package.json')) }))
    .filter(({ manifest }) => !manifest.private)
    .map(({ dir: folder, manifest }) => ({
      dir: folder,
      name: manifest.name,
      version: manifest.version,
    }));
}

/**
 * Whether npm gives out a version of a package: whether it can be installed. A staged version
 * cannot, until it is approved, and a package whose first version is staged has only a
 * placeholder there (0.0.0-stage).
 */
export async function onNpm(name, version) {
  const response = await fetch(`${registry}/${name.replace('/', '%2f')}`, {
    // The short form of the package's document: its versions, without their readmes.
    headers: { accept: 'application/vnd.npm.install-v1+json' },
  }).catch((error) => {
    // fetch says "fetch failed", and why is in the cause.
    throw new Error(
      `The registry did not answer for ${name} (${error.cause?.message ?? error.message})`,
    );
  });
  if (response.status === 404) return false;
  if (!response.ok) throw new Error(`The registry answered ${response.status} for ${name}`);
  const { versions = {} } = await response.json();
  return Object.hasOwn(versions, version);
}

/** The names, of these, that npm does not give out at a version. */
export async function missingFromNpm(names, version) {
  const there = await Promise.all(names.map((name) => onNpm(name, version)));
  return names.filter((_, index) => !there[index]);
}
