#!/usr/bin/env node
/**
 * Component-name audit — every component's outer element carries
 * `data-empty-tortilla-component-name="<name>"`, and each name belongs to exactly one component.
 *
 * The attribute is the library's one stable hook for "this component's own root" (the
 * `data-part="root"` it replaced was ambiguous across composed components — decision
 * 2026-09-05). A component without it cannot be selected by a stylesheet or a test without
 * leaning on its tag; two components sharing a name make `[data-empty-tortilla-component-name=x]`
 * match the wrong one inside a composition. Both are silent until someone hits them, so this
 * runs with the other audits (`audit:stories`, `audit:parts`, `audit:i18n`, `audit:composition`).
 *
 * What it checks, per `packages/core/src/components/**\/*.tsx` that declares a `tag:` (a renderless
 * component whose `render()` returns `null`, such as `data-table-column`, is skipped):
 *
 *   A. the file sets `data-empty-tortilla-component-name` — in JSX, or imperatively through
 *      `setAttribute('data-empty-tortilla-component-name', …)` (fab, copy-button, accordion-item,
 *      alert-dialog and data-table attach it in a lifecycle hook)
 *   B. the value is the component's own name: the tag without the `empty-tortilla-` prefix
 *   C. no two components use the same value
 *
 * Usage: `pnpm audit:names`. Exit 1 when anything is reported, so it can gate CI.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const COMPONENTS = join(ROOT, 'packages/core/src/components');

const walk = (dir, out = []) => {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) walk(full, out);
    else if (entry.endsWith('.tsx') && !/\.(spec|e2e|stories)\.tsx$/.test(entry)) out.push(full);
  }
  return out;
};

const findings = [];
const byName = new Map();
let components = 0;

for (const file of walk(COMPONENTS)) {
  const src = readFileSync(file, 'utf8');
  const tag = src.match(/tag:\s*'(empty-tortilla-[a-z0-9-]+)'/)?.[1];
  if (!tag) continue;
  // A renderless component (`render() { return null; }` — a data-table column is one) has no
  // element to carry the attribute; it is documented as the convention's one exception.
  if (/render\(\)\s*\{\s*return null;\s*\}/.test(src)) continue;
  components++;
  const rel = relative(ROOT, file);
  const expected = tag.replace(/^empty-tortilla-/, '');
  const values = new Set();
  // A JSX attribute on a rendered element — not a selector string such as
  // `[data-empty-tortilla-component-name="tree-item"]`, which is a component looking up another.
  for (const m of src.matchAll(
    /(?<![[\w-])data-empty-tortilla-component-name=["']([^"']+)["'](?!\])/g,
  ))
    values.add(m[1]);
  for (const m of src.matchAll(
    /setAttribute\(\s*['"]data-empty-tortilla-component-name['"]\s*,\s*['"]([^'"]+)['"]/g,
  ))
    values.add(m[1]);
  if (values.size === 0) {
    findings.push(`${rel}: no data-empty-tortilla-component-name on the outer element`);
    continue;
  }
  for (const v of values) {
    if (v !== expected)
      findings.push(
        `${rel}: data-empty-tortilla-component-name="${v}" but the tag is ${tag} (expected "${expected}")`,
      );
    if (!byName.has(v)) byName.set(v, []);
    byName.get(v).push(rel);
  }
}
for (const [name, files] of byName) {
  if (files.length > 1)
    findings.push(`"${name}" is used by ${files.length} components: ${files.join(', ')}`);
}

if (findings.length) {
  for (const f of findings) console.log(f);
  console.log(`\n${findings.length} finding(s) across ${components} components`);
  process.exit(1);
}
console.log(
  `component names audit: ${components} components, every outer element named, all names unique`,
);
