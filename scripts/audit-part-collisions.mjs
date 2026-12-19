#!/usr/bin/env node
/**
 * Reports `data-part` names a component shares with something it composes.
 *
 * Those collisions are not bugs by themselves — a descendant selector matching both is often
 * what you wanted — but they are the reason `[data-part="x"]` is never a component selector on
 * its own. `root` was the worst of them and no longer exists as a part: the outer element is
 * identified by `data-empty-tortilla-component-name`, which is unique per component. This exists so the list in `apps/storybook/docs/01-theming.mdx` can be checked
 * rather than remembered, and so a new composite that introduces one is noticed.
 *
 *   node scripts/audit-part-collisions.mjs           # all shared part names
 *   node scripts/audit-part-collisions.mjs --all     # also count `root`, if it ever returns
 *
 * Two things it deliberately ignores, both of which produced false positives when they were
 * not: tags inside JSDoc examples (they are not composition), and `[data-part="x"]` inside a
 * querySelector string (that is a read, not a rendered part).
 */
import { globSync, readFileSync } from 'node:fs';

const ROOT = 'packages/core/src/components';
const files = globSync(`${ROOT}/**/*.tsx`);

const stripComments = (src) => src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

const own = new Map();
const composes = new Map();

for (const file of files) {
  const raw = readFileSync(file, 'utf8');
  const tagMatch = raw.match(/tag:\s*'(empty-tortilla-[a-z0-9-]+)'/);
  if (!tagMatch) continue;
  const tag = tagMatch[1];
  const code = stripComments(raw);

  // Negative lookbehind excludes `[data-part="x"]` selector strings.
  own.set(tag, new Set([...code.matchAll(/(?<!\[)data-part="([a-z0-9-]+)"/g)].map((m) => m[1])));
  composes.set(
    tag,
    new Set(
      [...code.matchAll(/<(empty-tortilla-[a-z0-9-]+)/g)].map((m) => m[1]).filter((t) => t !== tag),
    ),
  );
}

const descendants = (tag) => {
  const out = new Set();
  const stack = [...(composes.get(tag) ?? [])];
  while (stack.length) {
    const next = stack.pop();
    if (out.has(next)) continue;
    out.add(next);
    stack.push(...(composes.get(next) ?? []));
  }
  out.delete(tag);
  return out;
};

const includeRoot = process.argv.includes('--all');
const rows = [];

for (const tag of [...own.keys()].sort()) {
  const kids = descendants(tag);
  if (kids.size === 0) continue;

  const byPart = new Map();
  for (const kid of kids) {
    for (const part of own.get(kid) ?? []) {
      byPart.set(part, [...(byPart.get(part) ?? []), kid]);
    }
  }
  for (const part of [...(own.get(tag) ?? [])].sort()) {
    if (!byPart.has(part)) continue;
    if (part === 'root' && !includeRoot) continue;
    rows.push({ tag, part, with: byPart.get(part).sort() });
  }
}

const short = (t) => t.replace('empty-tortilla-', '');
if (rows.length === 0) {
  console.log('No shared part names between a component and anything it composes.');
} else {
  console.log(`${'COMPONENT'.padEnd(24)} ${'PART'.padEnd(16)} SHARED WITH`);
  console.log('-'.repeat(80));
  for (const r of rows) {
    console.log(`${short(r.tag).padEnd(24)} ${r.part.padEnd(16)} ${r.with.map(short).join(', ')}`);
  }
  console.log('-'.repeat(80));
  console.log(
    `${rows.length} shared name(s)${includeRoot ? '' : ' (excluding root — pass --all to include it)'}`,
  );
}
