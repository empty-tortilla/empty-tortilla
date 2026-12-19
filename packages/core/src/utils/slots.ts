/**
 * Whether a consumer filled a named slot — the check a component makes before rendering the
 * wrapper for optional content (a card's header, a dialog's description, a figure's caption).
 *
 * Works because this library's components are `shadow: false`: a slotted element stays a real
 * descendant of the host, wherever Stencil's slot polyfill relocates it. Read it in
 * `componentWillLoad` (the consumer's children are all there) or in `render()`; a component
 * that wants to react to a slot filled *after* load pairs it with `observeChildren`.
 *
 * Eighteen components carried this line, in three spellings; keep the answer in a variable
 * rather than calling it per render if the component renders often.
 */
export function hasSlotContent(host: Element, name: string): boolean {
  return host.querySelector(`[slot="${name}"]`) !== null;
}

/**
 * Whether the *default* slot has content: an element without a `slot` attribute, or non-blank
 * text. Needed where a `<slot>{fallback}</slot>` cannot be trusted — Stencil's light-DOM
 * polyfill hides a default slot's own fallback whenever a sibling named slot is filled —
 * so the component decides between slot and fallback itself.
 *
 * Read after load, pass `rendered` (the component's own rendered root, a child of the host
 * too) so it is not mistaken for content, and ask the element the slot relocated the content
 * into as well (`hasDefaultSlotContent(slotParent)`): file-upload re-reads it on a mutation.
 */
export function hasDefaultSlotContent(host: Element, rendered?: Element | null): boolean {
  return Array.from(host.childNodes).some(
    (n) =>
      (n.nodeType === 1 && n !== rendered && !(n as Element).hasAttribute('slot')) ||
      (n.nodeType === 3 && !!n.textContent && n.textContent.trim().length > 0),
  );
}
