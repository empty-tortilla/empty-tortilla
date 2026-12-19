import { Env } from '@stencil/core';

/**
 * Keeps a component invisible from its `customElements.define` until its first render
 * (Stencil's `hydrated` class), instead of showing its raw tag for a frame. Every component
 * module calls this with its own tag before defining it (the `prehydrate-register` plugin in
 * stencil.config.ts), so importing a single component is enough, and a page only carries rules
 * for the components it imports. The declarations come from stencil.config.ts, shared with
 * dist/prehydrate.css.
 *
 * One constructed stylesheet for the page, not a <style>: `style-src` in a Content Security
 * Policy does not apply to it, so a strict policy needs no nonce. An engine without
 * constructable stylesheets (before Safari 16.4) skips the hiding and shows the raw tag for a
 * frame, as it would without this. It runs once per component module, so no rule repeats.
 */
const SHEET = Symbol.for('empty-tortilla.prehydrate');

export function hidePrehydration(tag: string) {
  try {
    // Kept on the global, so two copies of the library on one page share one sheet.
    const scope = globalThis as typeof globalThis & { [SHEET]?: CSSStyleSheet };
    let sheet = scope[SHEET];
    if (!sheet) {
      sheet = scope[SHEET] = new CSSStyleSheet();
      sheet.insertRule(Env.PREHYDRATE_KEYFRAMES ?? '');
      document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
    }
    sheet.insertRule(
      `:where(${tag}):where(:defined:not(.hydrated)){${Env.PREHYDRATE_HIDE}}`,
      sheet.cssRules.length,
    );
  } catch {
    // No `document` (server rendering) or no constructable stylesheets: nothing to hide.
  }
}
