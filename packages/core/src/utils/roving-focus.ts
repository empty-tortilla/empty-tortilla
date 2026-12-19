/**
 * The arithmetic of a roving-tabindex widget, shared by every component that moves a single
 * Tab stop between its children with the arrow keys (`toggle-group`, `stepper`, `timeline`,
 * `menu`, `tabs`).
 *
 * Only the index maths lives here. Which keys are "previous" and "next" comes from
 * `inlineArrowKeys` in `./direction`, so RTL is handled by the caller passing the already
 * normalised pair; and which element to focus stays the caller's decision, because every
 * widget has its own notion of what an enabled child is.
 */

export interface RovingKeys {
  prevKey: string;
  nextKey: string;
  /**
   * `false` stops at both ends instead of wrapping: for rows of a grid, where the APG's arrows
   * do not wrap (a list of tabs or menu items does). The default wraps.
   */
  wrap?: boolean;
}

/**
 * The index the cursor should move to for `key`, wrapping at both ends (staying on the end item
 * with `wrap: false`), with `Home`/`End` jumping to the edges — or `null` when `key` is not a
 * navigation key or there is nothing to move between. `current` may be `-1` (nothing focused
 * yet): `nextKey` then lands on the first item and `prevKey` on the last.
 */
export function nextRovingIndex(
  current: number,
  key: string,
  length: number,
  keys: RovingKeys,
): number | null {
  if (length === 0) return null;
  switch (key) {
    case keys.prevKey:
      if (current > 0) return current - 1;
      return keys.wrap === false && current === 0 ? 0 : length - 1;
    case keys.nextKey:
      if (current >= 0 && current < length - 1) return current + 1;
      return keys.wrap === false && current === length - 1 ? length - 1 : 0;
    case 'Home':
      return 0;
    case 'End':
      return length - 1;
    default:
      return null;
  }
}

/**
 * Writes the roving `tabindex` onto a set of elements: `0` on the one at `activeIndex`, `-1`
 * on every other. When `activeIndex` points at nothing enabled, the first enabled element
 * becomes the Tab stop instead, so the widget never falls out of the tab order.
 */
export function applyRovingTabindex(
  elements: HTMLElement[],
  activeIndex: number,
  isEnabled: (el: HTMLElement, index: number) => boolean = () => true,
): void {
  let tabbable = -1;
  elements.forEach((el, i) => {
    const on = i === activeIndex && isEnabled(el, i);
    el.setAttribute('tabindex', on ? '0' : '-1');
    if (on) tabbable = i;
  });
  if (tabbable === -1) {
    const first = elements.findIndex((el, i) => isEnabled(el, i));
    if (first !== -1) elements[first].setAttribute('tabindex', '0');
  }
}
