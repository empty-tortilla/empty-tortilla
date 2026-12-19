#!/usr/bin/env node
/* global URL, console, process */
// Points the built wrappers at the package's own runtime (dist/runtime.js) instead of
// `@stencil/react-output-target/runtime`, which is a devDependency: see src/runtime.ts.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = fileURLToPath(new URL('../dist/components/', import.meta.url));
const from = /(['"])@stencil\/react-output-target\/runtime\1/g;
let files = 0;
for (const name of readdirSync(dir)) {
  if (!/\.(js|d\.ts)$/.test(name)) continue;
  const file = join(dir, name);
  const text = readFileSync(file, 'utf8');
  const next = text.replace(from, "'../runtime.js'");
  if (next !== text) {
    writeFileSync(file, next);
    files++;
  }
}
const left = readdirSync(dir).filter((name) =>
  readFileSync(join(dir, name), 'utf8').includes('@stencil/react-output-target'),
);
if (left.length) {
  console.error(`use-local-runtime: still importing the output target: ${left.join(', ')}`);
  process.exit(1);
}
console.log(`use-local-runtime: ${files} files now import ../runtime.js`);
