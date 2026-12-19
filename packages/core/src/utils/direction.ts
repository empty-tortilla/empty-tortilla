/** Writing direction of the inline axis. */
export type Direction = 'ltr' | 'rtl';

/**
 * Resolves the writing direction in effect for an element.
 *
 * Two lookups, in this order, because neither alone is sufficient:
 *
 * 1. **Computed style.** Authoritative in a real browser — it accounts for a `dir` attribute
 *    anywhere up the tree *and* for a CSS `direction` declaration, which no attribute walk can
 *    see. It is checked first for that reason.
 * 2. **The nearest `[dir]` ancestor.** Stencil's mock-doc implements `getComputedStyle` but
 *    returns `undefined` for `direction`, so under `newSpecPage` the first lookup yields
 *    nothing and this one carries the whole feature. Without it every RTL unit test would
 *    silently assert LTR behaviour and pass.
 *
 * Falls back to the document element's own `dir`, then to `ltr`.
 */
export function resolveDirection(el: Element | null | undefined): Direction {
  if (!el) return 'ltr';

  if (typeof getComputedStyle === 'function') {
    try {
      const computed = getComputedStyle(el).direction;
      if (computed === 'rtl' || computed === 'ltr') return computed;
    } catch {
      // Detached nodes and mock-doc both land here; the attribute walk below covers them.
    }
  }

  const scoped = el.closest?.('[dir]')?.getAttribute('dir')?.toLowerCase();
  if (scoped === 'rtl' || scoped === 'ltr') return scoped;

  if (typeof document !== 'undefined') {
    const docDir = document.documentElement?.getAttribute('dir')?.toLowerCase();
    if (docDir === 'rtl') return 'rtl';
  }

  return 'ltr';
}

/**
 * Maps a physical arrow key to its *logical* equivalent, so a component can keep switching on
 * `ArrowLeft`/`ArrowRight` as though the world were always left-to-right.
 *
 * In an RTL layout the inline axis runs the other way: the item visually to the right of the
 * current one is the *previous* item, so `ArrowRight` must mean what `ArrowLeft` means in LTR.
 * Vertical keys and every other key pass through untouched.
 *
 * ```ts
 * switch (logicalArrowKey(e.key, this.host)) {
 *   case 'ArrowRight': // always "next along the inline axis"
 * }
 * ```
 *
 * Deliberately a key mapper rather than a "which index is next" helper: every component here
 * already has its own notion of next/previous (wrapping, skipping disabled items, expanding a
 * branch), and normalising the key leaves all of that untouched.
 */
export function logicalArrowKey(key: string, el: Element | null | undefined): string {
  if (key !== 'ArrowLeft' && key !== 'ArrowRight') return key;
  if (resolveDirection(el) !== 'rtl') return key;
  return key === 'ArrowRight' ? 'ArrowLeft' : 'ArrowRight';
}

/**
 * The pair of arrow keys that move backwards and forwards along a widget's own axis.
 *
 * A vertical widget uses `ArrowUp`/`ArrowDown`, which have no direction sensitivity — the
 * block axis does not reverse in RTL. A horizontal one uses the inline arrows, swapped under
 * RTL. Handy for components that already compute `prevKey`/`nextKey` from an `orientation`
 * prop; components that switch on raw keys should use `logicalArrowKey` instead.
 */
export function inlineArrowKeys(
  el: Element | null | undefined,
  orientation: 'horizontal' | 'vertical' = 'horizontal',
): { prevKey: string; nextKey: string } {
  if (orientation === 'vertical') return { prevKey: 'ArrowUp', nextKey: 'ArrowDown' };
  return resolveDirection(el) === 'rtl'
    ? { prevKey: 'ArrowRight', nextKey: 'ArrowLeft' }
    : { prevKey: 'ArrowLeft', nextKey: 'ArrowRight' };
}

/**
 * The sign that turns a physical horizontal pointer delta into a *logical* one: `1` in LTR,
 * `-1` in RTL. A drag along the inline axis (a splitter between a row of panels, a column
 * resize grip at the inline end) multiplies `clientX - startX` by it, so the code that maps
 * the delta onto sizes keeps reading as LTR — the pointer twin of `logicalArrowKey`.
 * Vertical deltas never need it: the block axis does not reverse in RTL.
 */
export function inlineSign(el: Element | null | undefined): 1 | -1 {
  return resolveDirection(el) === 'rtl' ? -1 : 1;
}
