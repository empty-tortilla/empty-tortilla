/**
 * Stops a composed child's events at the child, so a consumer listening on the composite only
 * ever sees the composite's own events.
 *
 * Every event carries its component's name (`emptyTortillaListboxChange`, never a name
 * several components share), so a child's event can no longer be mistaken for the
 * composite's own. It is still noise: the listbox inside a transfer, the popover inside a tour, are
 * implementation details, and their events reaching the page would make the composite's
 * internals part of its public contract. The composite handles them and reports what they
 * mean in its own event; this keeps them from leaking out.
 *
 * ## Why not `stopImmediatePropagation()` in a host listener
 * That is the obvious approach and it is subtly wrong: `stopImmediatePropagation` only
 * suppresses listeners registered *after* the one calling it, and the registration order is not
 * the component's to control. A consumer binding through a framework template — lit's
 * `@emptyTortillaPopoverOpen=`, for instance — attaches to the element before Stencil upgrades
 * it, so their handler runs first and receives the raw inner event anyway.
 *
 * It fails silently and inconsistently: the same component passed its Playwright e2e (whose
 * spy attached after hydration, so Stencil's listener was first) while its Storybook
 * interaction test reported the inner event reaching the page.
 *
 * Stopping at the child element instead means the event never bubbles past it, and no listener
 * on the host can see it regardless of when it was registered.
 *
 * `handler` exists because a composite usually needs to *act* on the inner event as well as
 * contain it, and once the event is stopped at the child a listener on the host would never
 * run. Handling it here keeps both jobs on the one listener that is guaranteed to see it.
 *
 * @param root      the composite's host element
 * @param selector  matches the composed children whose events should be contained
 * @param names     the event names to contain
 * @param handler   optional; runs before the event is stopped
 * @param seen      pass a `WeakSet` owned by the component when the children are re-created
 *                  across renders, so each child is wired exactly once
 */
export function shieldInnerEvents(
  root: Element | null | undefined,
  selector: string,
  names: readonly string[],
  handler?: (e: Event) => void,
  seen?: WeakSet<Element>,
): void {
  if (!root) return;
  root.querySelectorAll(selector).forEach((child) => {
    if (seen) {
      if (seen.has(child)) return;
      seen.add(child);
    }
    for (const name of names) {
      child.addEventListener(name, (e: Event) => {
        handler?.(e);
        e.stopPropagation();
      });
    }
  });
}

/**
 * Whether `e` is the composed child's own event, not a same-named one bubbling up through it.
 * A composer that mirrors a composed dialog's (or popover's) open state handles that element's
 * `emptyTortillaDialogOpen` / `emptyTortillaDialogClose`. Names are unique per component, so a
 * popover or menu in the body no longer collides — but another instance of the same component
 * does: a dialog opened from inside the dialog's body emits the same names, and they bubble
 * through it. Acting on those closes the composer when the nested one closes, and stopping
 * them hides the nested one's events from the page. So a handler bound on the composed element
 * returns early unless this holds (audit:composition `composed-own-event`).
 */
export function isOwnEvent(e: Event): boolean {
  return e.target === e.currentTarget;
}
