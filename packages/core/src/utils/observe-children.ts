/**
 * The child-registry pattern, once: a component that reads its light-DOM children (options,
 * items, slides, panels) re-reads them whenever they change. Twelve components carried their own
 * observe/disconnect pair with a `typeof MutationObserver` guard; this is that pair.
 *
 * Returns the function that stops observing — hold it and call it from `disconnectedCallback`.
 * Where there is no `MutationObserver` (SSR, mock-doc) the callback never fires and the returned
 * function is a no-op, so callers need no guard of their own.
 */
export interface ObserveChildrenOptions {
  /**
   * Watch the whole subtree rather than direct children only. A `shadow: false` component's
   * slotted content is relocated one level down into its rendered output, so a component that
   * reads *its own slot's* content usually needs this.
   */
  subtree?: boolean;
  /** Also fire when one of these attributes changes on a watched element. */
  attributeFilter?: string[];
  /** Also fire when a text node's data changes (a streamed message growing in place). */
  characterData?: boolean;
}

/**
 * The callback receives the batch of records, for the callers that need to know *what*
 * changed — the chat scroller counts appended elements and tells a prepend from an append by
 * the records' siblings. Most callers ignore the argument and re-read their children.
 */
export function observeChildren(
  host: Element,
  onChange: (records: MutationRecord[]) => void,
  options: ObserveChildrenOptions = {},
): () => void {
  if (typeof MutationObserver === 'undefined') return () => {};
  const observer = new MutationObserver((records) => onChange(records));
  const init: MutationObserverInit = { childList: true, subtree: !!options.subtree };
  if (options.characterData) init.characterData = true;
  if (options.attributeFilter) {
    init.attributes = true;
    init.attributeFilter = options.attributeFilter;
  }
  observer.observe(host, init);
  return () => observer.disconnect();
}

/** What `observeMutations` returns: stop observing, or take the records not delivered yet. */
export interface MutationWatch {
  stop(): void;
  /** The records queued since the last delivery, read now (the callback will not see them). */
  take(): MutationRecord[];
}

/**
 * Every kind of mutation under `target`, with the observer's own `init` — for a component that
 * checks *what* changed rather than re-reading its children (an editor checking what an edit
 * added), and must read the pending records synchronously, before the callback runs (`take()`
 * from an `input` listener). `null` where there is no `MutationObserver`.
 */
export function observeMutations(
  target: Node,
  onChange: (records: MutationRecord[]) => void,
  init: MutationObserverInit,
): MutationWatch | null {
  if (typeof MutationObserver === 'undefined') return null;
  const observer = new MutationObserver((records) => onChange(records));
  observer.observe(target, init);
  return { stop: () => observer.disconnect(), take: () => observer.takeRecords() };
}

/**
 * Pull a `shadow: false` component's late children into its rendered container, in document
 * order. The light-DOM slot polyfill relocates children only at render, so an element appended
 * to the host after load (`appendChild`, a framework's conditional child) stays a direct child
 * of the host: outside the `role="list"` / `menu` / `tablist` box it belongs in, outside the
 * handlers delegated on that box, and relocated out of order by the next render. Call it from
 * the observer callback before re-reading the children.
 *
 * Skips the component's own rendered root (any child containing `target`) and every child
 * `accept` rejects (a named slot that lives elsewhere). Moving a child fires the observer once
 * more; the second pass finds nothing to move, so it converges. Returns whether it moved any.
 */
export interface AdoptStraysOptions {
  /** Which direct children to adopt; default every element. */
  accept?: (child: HTMLElement) => boolean;
  /** Insert before this child of `target` (an indicator, a trailing control) instead of last. */
  before?: Node | null;
}

export function adoptStrays(
  host: Element,
  target: Element | null | undefined,
  options: AdoptStraysOptions = {},
): boolean {
  if (!target) return false;
  const before = options.before && options.before.parentNode === target ? options.before : null;
  let moved = false;
  for (const child of Array.from(host.children)) {
    if (!(child instanceof HTMLElement) || child.contains(target)) continue;
    if (options.accept && !options.accept(child)) continue;
    target.insertBefore(child, before);
    moved = true;
  }
  return moved;
}
