/// <reference types="vite/client" />

// Set at build time (`define` in vite.config.ts).
/** The library version this site was built from: `version` in packages/core/package.json. */
declare const __SITE_VERSION__: string;
/**
 * The base path of the latest site, where `versions.json` is. It is this build's own base
 * (`import.meta.env.BASE_URL`), except in a release's snapshot, which lives under
 * `v/<version>/` of it, and in the unreleased site, which lives under `next/` of it.
 */
declare const __SITE_ROOT__: string;

declare module 'virtual:component-index' {
  export interface ElementEntry {
    name: string;
    tag: string;
    /** The Storybook title of its story file, e.g. `Form/Switch`. */
    title: string;
    docsId: string;
  }
  export interface ComponentEntry extends ElementEntry {
    /** Sub-elements that live in the same folder, e.g. `accordion-item` under `accordion`. */
    children: ElementEntry[];
  }
  export interface ComponentGroup {
    category: string;
    components: ComponentEntry[];
  }
  const index: ComponentGroup[];
  export default index;
}
