#!/usr/bin/env node
/**
 * `pnpm audit:licenses`: every third-party package the published packages need, and every icon
 * set this repo bundles, must carry a licence on the allowlist below. Fails on anything else,
 * including a licence that is missing or cannot be read.
 *
 * What it checks:
 * 1. The packages we publish (core, react, vue, angular, svelte): their `dependencies`,
 *    `optionalDependencies` and `peerDependencies`, then the `dependencies` and
 *    `optionalDependencies` of each of those, all the way down. devDependencies are not
 *    checked: they never reach an app that installs the library. Each package is read from
 *    its installed `package.json`, so run `pnpm install` first.
 * 2. Every icon set a workspace package depends on (`@iconify-json/*`, `@iconify-icons/*`):
 *    these are bundled into the site and Storybook. Their licence comes from the set's own
 *    metadata (`info.json`, or the `@iconify-icons` entry's `info` export), which is the
 *    licence of the artwork, not just of the package.
 *
 * Usage: `node scripts/audit-licenses.mjs [--verbose]`. `--verbose` lists every package.
 */
import { existsSync, readFileSync, readdirSync, realpathSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const VERBOSE = process.argv.includes('--verbose');

/** The packages that are published to npm. */
const PUBLISHED = ['core', 'react', 'vue', 'angular', 'svelte'].map((p) =>
  join(ROOT, 'packages', p),
);

/**
 * Licences any dependency may have (SPDX ids). All are permissive: use, change and ship,
 * commercially too, with no duty to publish our source. The only duty is to keep the
 * copyright notice, which bundlers and npm already do.
 */
const CODE_LICENCES = new Map([
  ['MIT', 'permissive; keep the notice'],
  ['MIT-0', 'MIT without even the notice'],
  ['ISC', 'MIT in other words'],
  ['0BSD', 'public-domain-like; no conditions'],
  ['BSD-2-Clause', 'permissive; keep the notice'],
  ['BSD-3-Clause', 'BSD-2 plus: do not use the authors’ names to endorse'],
  ['Apache-2.0', 'permissive; keep the notice and NOTICE file; carries a patent grant'],
  ['BlueOak-1.0.0', 'permissive, modern wording; keep the notice'],
  ['Unlicense', 'public domain dedication'],
  ['CC0-1.0', 'public domain dedication'],
]);

/**
 * Extra licences an icon set may have: they suit artwork and fonts, not code.
 * - CC-BY-4.0: free to use and change, but the author must be credited wherever the art
 *   is shown. Allowed for icon artwork; a set under it needs a credit line where it is used.
 * - OFL-1.1: the SIL Open Font License, for icon fonts and fonts. Free to use and embed;
 *   the font itself may not be sold on its own.
 * Not allowed for anything: share-alike (CC-BY-SA, GPL, LGPL, MPL: changes or the whole work
 * must use the same licence), non-commercial (CC-BY-NC) and no-derivatives (CC-BY-ND).
 */
const ARTWORK_LICENCES = new Map([
  ...CODE_LICENCES,
  ['CC-BY-4.0', 'credit the author where the art is shown'],
  ['OFL-1.1', 'fonts: free to use and embed, not to sell on its own'],
]);

const ICON_SET_SCOPES = ['@iconify-json/', '@iconify-icons/'];

const failures = [];
const rows = [];

function readJson(file) {
  return JSON.parse(readFileSync(file, 'utf8'));
}

/** The licence expression a `package.json` declares, or undefined. */
function declaredLicence(pkg) {
  if (typeof pkg.license === 'string') return pkg.license.trim();
  if (pkg.license && typeof pkg.license.type === 'string') return pkg.license.type.trim();
  if (Array.isArray(pkg.licenses) && pkg.licenses.length) {
    const ids = pkg.licenses.map((l) => (typeof l === 'string' ? l : l?.type)).filter(Boolean);
    return ids.length ? `(${ids.join(' OR ')})` : undefined;
  }
  return undefined;
}

/**
 * Whether an SPDX expression is allowed: `A OR B` needs one side, `A AND B` both, and
 * `A WITH exception` is refused (an exception needs a person to read it).
 */
function allowed(expression, list) {
  const tokens = expression.replace(/[()]/g, ' $& ').trim().split(/\s+/);
  let i = 0;
  const or = () => {
    let ok = and();
    while (tokens[i] === 'OR') {
      i++;
      ok = and() || ok;
    }
    return ok;
  };
  const and = () => {
    let ok = factor();
    while (tokens[i] === 'AND') {
      i++;
      ok = factor() && ok;
    }
    return ok;
  };
  const factor = () => {
    const t = tokens[i++];
    if (t === '(') {
      const ok = or();
      if (tokens[i++] !== ')') throw new Error('unbalanced brackets');
      return ok;
    }
    if (!t || t === ')' || t === 'AND' || t === 'OR') throw new Error(`unexpected "${t}"`);
    if (tokens[i] === 'WITH') {
      i += 2;
      return false;
    }
    return list.has(t.replace(/\+$/, ''));
  };
  try {
    const ok = or();
    return i === tokens.length && ok;
  } catch {
    return false;
  }
}

/** The installed directory of `name`, seen from `fromDir` (Node's lookup, symlinks followed). */
function findPackage(name, fromDir) {
  let dir = fromDir;
  for (;;) {
    const candidate = join(dir, 'node_modules', name, 'package.json');
    if (existsSync(candidate)) return realpathSync(dirname(candidate));
    const parent = dirname(dir);
    if (parent === dir) return undefined;
    dir = parent;
  }
}

function check(label, licence, list, where) {
  const ok = !!licence && allowed(licence, list);
  rows.push({ ok, label, licence: licence ?? '(none)', where });
  if (!ok) {
    failures.push(
      `${label}: ${licence ? `"${licence}" is not on the allowlist` : 'no licence declared'}` +
        ` (${where})`,
    );
  }
}

// ── 1. Production dependencies of the published packages ─────────────────────────────────
const seen = new Set();

function walk(pkgDir, via, fields) {
  const pkg = readJson(join(pkgDir, 'package.json'));
  for (const field of fields) {
    const optional = field === 'optionalDependencies' || field === 'peerDependencies';
    for (const name of Object.keys(pkg[field] ?? {})) {
      const peerOptional =
        field === 'peerDependencies' && pkg.peerDependenciesMeta?.[name]?.optional;
      const dir = findPackage(name, realpathSync(pkgDir));
      if (!dir) {
        if (optional || peerOptional) continue;
        failures.push(
          `${name}: needed by ${pkg.name} but not installed, so its licence is unknown`,
        );
        continue;
      }
      if (seen.has(dir)) continue;
      seen.add(dir);
      const dep = readJson(join(dir, 'package.json'));
      check(`${dep.name}@${dep.version}`, declaredLicence(dep), CODE_LICENCES, `${via} > ${name}`);
      walk(dir, `${via} > ${name}`, ['dependencies', 'optionalDependencies']);
    }
  }
}

for (const dir of PUBLISHED) {
  const pkg = readJson(join(dir, 'package.json'));
  check(`${pkg.name} (ours)`, declaredLicence(pkg), CODE_LICENCES, 'published');
  walk(dir, pkg.name, ['dependencies', 'optionalDependencies', 'peerDependencies']);
}

// ── 2. Bundled icon sets ─────────────────────────────────────────────────────────────────
const workspaces = [
  ROOT,
  ...['packages', 'apps'].flatMap((group) =>
    readdirSync(join(ROOT, group), { withFileTypes: true })
      .filter((e) => e.isDirectory() && existsSync(join(ROOT, group, e.name, 'package.json')))
      .map((e) => join(ROOT, group, e.name)),
  ),
];

/** The licence the set's own metadata gives its artwork. */
async function iconSetLicence(dir, pkg) {
  const infoJson = join(dir, 'info.json');
  if (existsSync(infoJson)) return readJson(infoJson).license?.spdx;
  const entry = pkg.exports?.['.']?.default ?? pkg.module ?? pkg.main;
  if (entry && pkg.type === 'module') {
    const info = (await import(pathToFileURL(join(dir, entry)).href)).default;
    return info?.license?.spdx;
  }
  return undefined;
}

const seenSets = new Set();
for (const ws of workspaces) {
  const pkg = readJson(join(ws, 'package.json'));
  const names = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies });
  for (const name of names.filter((n) => ICON_SET_SCOPES.some((s) => n.startsWith(s)))) {
    const where = `icon set, used by ${pkg.name}`;
    const dir = findPackage(name, ws);
    if (!dir) {
      failures.push(`${name}: used by ${pkg.name} but not installed, so its licence is unknown`);
      continue;
    }
    if (seenSets.has(dir)) continue;
    seenSets.add(dir);
    const setPkg = readJson(join(dir, 'package.json'));
    const label = `${setPkg.name}@${setPkg.version}`;
    let licence;
    try {
      licence = await iconSetLicence(dir, setPkg);
    } catch (error) {
      failures.push(`${label}: could not read the set's licence metadata (${error.message})`);
      continue;
    }
    check(label, licence, ARTWORK_LICENCES, where);
  }
}

// ── Report ──────────────────────────────────────────────────────────────────────────────
if (VERBOSE) {
  for (const r of rows)
    console.log(`${r.ok ? 'ok  ' : 'FAIL'}  ${r.label}  ${r.licence}  (${r.where})`);
}
const sets = rows.filter((r) => r.where.startsWith('icon set'));
console.log(
  `licences: ${rows.length - sets.length} packages and ${sets.length} icon sets checked` +
    (sets.length ? ` (${sets.map((r) => `${r.label} ${r.licence}`).join(', ')})` : ''),
);
if (failures.length) {
  console.error(`\nlicences: ${failures.length} problem(s):`);
  for (const f of failures) console.error(`  - ${f}`);
  console.error(
    '\nEach licence must be on the allowlist in scripts/audit-licenses.mjs. Replace the package, ' +
      'or, if its licence is acceptable, add it there with the reason.',
  );
  process.exit(1);
}
console.log('licences: all allowed');
