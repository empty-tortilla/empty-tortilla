#!/usr/bin/env node
/* global URL, console */
// Adds `.js` to the relative import specifiers in dist that have no extension. The generated
// sources (`./angular-component-lib/utils`, `./value-accessor`, `./proxies`) omit it, which a
// bundler accepts and Node's ESM loader does not: without this, `import('@empty-tortilla/angular')`
// fails in Node (SSR, Vitest, Jest).
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const spec = /(\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)(['"])(\.{1,2}\/[^'"]*)\2/g;

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const file = join(dir, name);
    return statSync(file).isDirectory() ? walk(file) : [file];
  });
}

let changed = 0;
for (const file of walk(dist).filter((f) => /\.(js|d\.ts)$/.test(f))) {
  const text = readFileSync(file, 'utf8');
  const next = text.replace(spec, (all, lead, quote, path) => {
    if (/\.(m?js|json)$/.test(path)) return all;
    const target = resolve(dirname(file), path);
    const withExt = existsSync(`${target}.js`)
      ? `${path}.js`
      : existsSync(join(target, 'index.js'))
        ? `${path}/index.js`
        : null;
    if (!withExt) throw new Error(`add-js-extensions: cannot resolve ${path} from ${file}`);
    return `${lead}${quote}${withExt}${quote}`;
  });
  if (next !== text) {
    writeFileSync(file, next);
    changed++;
  }
}
console.log(`add-js-extensions: ${changed} files updated`);
