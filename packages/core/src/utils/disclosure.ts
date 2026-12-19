/**
 * Shared helpers for disclosure-style components (collapsible, accordion, tabs): closed content
 * that find-in-page can still reach (`hidden="until-found"`), and the opt-in sync of the open
 * section with the URL fragment.
 */

/**
 * Whether the browser implements `hidden="until-found"` and its `beforematch` event. Where it
 * does not (Firefox before 139, mock-doc), the value would be read as a plain `hidden` anyway,
 * but the content would never be revealed by a match — so callers fall back to plain `hidden`.
 */
export function supportsUntilFound(): boolean {
  return typeof HTMLElement !== 'undefined' && 'onbeforematch' in HTMLElement.prototype;
}

/**
 * Shows or hides `el`. Hidden with `untilFound` (and browser support) is
 * `hidden="until-found"`: the content stays out of view and out of the accessibility tree but
 * is searchable, and the browser fires `beforematch` on `el` before revealing a match.
 * Writes only on a change, since callers observe `hidden` mutations.
 */
export function setDisclosureHidden(el: HTMLElement, hidden: boolean, untilFound: boolean) {
  if (!hidden) {
    if (el.hasAttribute('hidden')) el.removeAttribute('hidden');
    return;
  }
  const value = untilFound && supportsUntilFound() ? 'until-found' : '';
  if (el.getAttribute('hidden') !== value) el.setAttribute('hidden', value);
}

/** The URL fragment without its `#`, decoded; `''` when there is none. */
export function readHash(): string {
  if (typeof location === 'undefined') return '';
  const raw = location.hash.replace(/^#/, '');
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

/**
 * Sets the URL fragment to `value` (or clears it with `null`) through `history.replaceState`:
 * unlike assigning `location.hash` it neither scrolls to a matching id nor adds a history entry
 * per click, and fires no `hashchange` back at the component.
 */
export function writeHash(value: string | null) {
  if (typeof location === 'undefined' || typeof history === 'undefined') return;
  if (readHash() === (value ?? '')) return;
  const url = new URL(location.href);
  url.hash = value ? encodeURIComponent(value) : '';
  // An empty hash still leaves a trailing `#` in `url.href`; drop it.
  const href = value ? url.href : url.href.replace(/#$/, '');
  history.replaceState(history.state, '', href);
}
