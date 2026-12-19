import fs from 'node:fs';
import path from 'node:path';
import type { Plugin } from 'vite';

const VIRTUAL_ID = 'virtual:stencil-docs';
const RESOLVED_ID = '\0' + VIRTUAL_ID;

// Snapshots packages/core/dist/docs.json at vite config-load time and exposes
// it as a virtual module. core's dist/ is shared with `stencil-test`, which
// runs `stencil build --dev` in parallel and clobbers dist/ mid-test —
// reading the file once up-front removes that race.
export function stencilDocsPlugin(): Plugin {
  const docsPath = path.resolve(import.meta.dirname, '../../../packages/core/dist/docs.json');
  const docsContent = fs.readFileSync(docsPath, 'utf-8');

  return {
    name: 'stencil-docs',
    enforce: 'pre',
    resolveId(id) {
      if (id === VIRTUAL_ID) return RESOLVED_ID;
    },
    load(id) {
      if (id === RESOLVED_ID) {
        return `export default ${docsContent};`;
      }
    },
  };
}
