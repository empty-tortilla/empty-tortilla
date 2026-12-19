/**
 * Calls `onOutside` on the first press that lands outside `host`, and returns the function
 * that stops listening. The listener is document-level because the click that should dismiss
 * a menu is, by definition, one the component never receives itself.
 *
 * A mouse or pen press dismisses on `pointerdown`, at once — a right-click elsewhere closes a
 * context menu before the next one opens. A touch waits until it turns out to be a tap: Chrome
 * fires `pointerdown` at `touchstart`, so a finger that starts scrolling the page outside an
 * open panel would otherwise close it before the user can read it. The touch dismisses on its
 * `pointerup` (or the `click` that follows, whichever comes first); a touch the browser takes
 * for a scroll ends in `pointercancel` and dismisses nothing (Radix's and React Aria's
 * dismissable layers do the same).
 *
 * Returns a no-op cleanup where there is no `document` (SSR), so callers can hold the returned
 * function unconditionally.
 */
export function onPointerDownOutside(
  host: Element,
  onOutside: (e: PointerEvent) => void,
): () => void {
  if (typeof document === 'undefined') return () => {};
  const isOutside = (e: Event) => !host.contains(e.target as Node);
  /** The outside touch that may still become a tap. */
  let pendingTouch: PointerEvent | null = null;

  const down = (e: PointerEvent) => {
    pendingTouch = null;
    if (!isOutside(e)) return;
    if (e.pointerType === 'touch') pendingTouch = e;
    else onOutside(e);
  };
  const settle = (e: Event) => {
    const touch = pendingTouch;
    if (!touch) return;
    if (e.type === 'pointercancel') {
      pendingTouch = null;
      return;
    }
    const id = (e as PointerEvent).pointerId;
    if (e.type === 'pointerup' && id !== undefined && id !== touch.pointerId) return;
    pendingTouch = null;
    onOutside(touch);
  };

  document.addEventListener('pointerdown', down);
  document.addEventListener('pointerup', settle);
  document.addEventListener('pointercancel', settle);
  document.addEventListener('click', settle);
  return () => {
    pendingTouch = null;
    document.removeEventListener('pointerdown', down);
    document.removeEventListener('pointerup', settle);
    document.removeEventListener('pointercancel', settle);
    document.removeEventListener('click', settle);
  };
}
