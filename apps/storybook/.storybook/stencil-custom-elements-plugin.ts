import fs from 'node:fs';
import path from 'node:path';
import type { Plugin } from 'vite';

const VIRTUAL_ID = 'virtual:stencil-custom-elements';
const RESOLVED_ID = '\0' + VIRTUAL_ID;

/**
 * Registers every Stencil custom element via static, per-tag imports of the
 * `dist-custom-elements` output (`@empty-tortilla/core/components/<tag>.js`,
 * `customElementsExportBehavior: 'auto-define-custom-elements'` — importing
 * one for its side effect is enough to register it) instead of the lazy
 * `@empty-tortilla/core/loader` (`defineCustomElements()`).
 *
 * Why: the loader's `bootstrapLazy()` computes each component's chunk URL at
 * runtime from a JSON bundle-id table, not from statically-analyzable import
 * specifiers — Vite/Rollup can't discover those chunks during a production
 * build, so `pnpm storybook:build`'s output never contains any component code
 * and every custom element stays permanently un-hydrated when deployed
 * statically (confirmed for all components, not any one in particular).
 * Static `import '.../<tag>.js'` specifiers, by
 * contrast, are ordinary entries in the module graph that Rollup bundles and
 * copies like any other import — this works identically in dev and in a
 * static production build.
 *
 * Reads packages/core/dist/docs.json (already used by stencil-docs-plugin.ts)
 * once at Vite config-load time for the same race-avoidance reason documented
 * there, and generates one `import` line per component tag as a virtual
 * module — the loop lives in generated *content*, so each resulting import
 * specifier is still a literal string Rollup can see.
 */
export function stencilCustomElementsPlugin(): Plugin {
  const docsPath = path.resolve(import.meta.dirname, '../../../packages/core/dist/docs.json');
  const docs = JSON.parse(fs.readFileSync(docsPath, 'utf-8'));
  const tags: string[] = docs.components.map((c: { tag: string }) => c.tag).sort();

  return {
    name: 'stencil-custom-elements',
    enforce: 'pre',
    resolveId(id) {
      if (id === VIRTUAL_ID) return RESOLVED_ID;
    },
    load(id) {
      if (id === RESOLVED_ID) {
        return tags.map((tag) => `import '@empty-tortilla/core/components/${tag}.js';`).join('\n');
      }
    },
  };
}
