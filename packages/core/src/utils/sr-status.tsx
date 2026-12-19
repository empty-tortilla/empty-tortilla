import { h, type FunctionalComponent } from '@stencil/core';
import { liveAttrs, type LiveMode } from './live';
import { SR_ONLY_STYLE } from './visually-hidden';

/**
 * A visually-hidden live region for a component's own announcements — "3 results", "Moved to
 * column 2 of 5", the newly selected option — rendered the one right way: `role="status"` with
 * `aria-live="polite"` (or `role="alert"` with `"assertive"`), `aria-atomic` so a change is read
 * as a whole phrase, and the clip-rect recipe so it exists only for assistive tech.
 *
 * Its urgency is always the component's `live` (or `<region>Live`) prop, passed as `live`:
 * `pnpm audit:live` rejects an `<SrStatus>` without one. `off` keeps the region in place but
 * silent — a carousel on autoplay passes `off` so it never narrates every slide.
 *
 * Seven components carried this span with three different attribute sets before it was one
 * function; `data-table`'s `reorder-status` and the pickers' announcements are all this now.
 */
export const SrStatus: FunctionalComponent<{
  /** The current announcement; an empty string clears the region. */
  text?: string;
  /** How urgently it speaks (see `utils/live.ts`); anything else reads as `polite`. */
  live?: LiveMode;
  /** `data-part` for the span, when a component names it. */
  part?: string;
}> = ({ text, live, part }) => (
  <span data-part={part} {...liveAttrs(live, 'polite')} aria-atomic="true" style={SR_ONLY_STYLE}>
    {text}
  </span>
);

/**
 * The next text for a live region that may have to say the same thing twice — "a is already
 * added" after a second duplicate, "Moved to position 2" after a second press at the end. A
 * live region reads only a *change*, so an identical phrase is given a trailing no-break space
 * (and loses it on the next repeat): the text differs, the speech does not. Every component
 * that can repeat a phrase sets its `<SrStatus text>` through this (`audit:composition`
 * rejects a local copy of the trick).
 */
export function nextAnnouncement(previous: string | undefined, text: string): string {
  if (!text) return '';
  return previous === text ? `${text}\u00a0` : text;
}
