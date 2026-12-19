/**
 * A field that owns a popup list keeps DOM focus and points at the list's options
 * (`aria-activedescendant`). The options are focusable all the same (`tabindex="-1"`: see
 * "Options are focusable, never Tab stops" in `empty-tortilla-listbox`), and a screen reader's
 * activation of one focuses it before clicking it. The listbox hands that focus straight back
 * to the field, so the field gets a blur and, in the same task, a focus: a hand-over, not the
 * user leaving. An owner that answers its field's blur (closing the list, committing the text,
 * telling the consumer) asks this first and stays as it is, so the click that follows still
 * finds the option to pick.
 *
 * ## After the pick: the field is presented again
 * The reader's own cursor was on the option, and the option goes with the list. TalkBack then
 * drops its cursor to the top of the page (the document, or the browser's toolbar), though DOM
 * focus never left the field: a reader follows a focus *change*, and there is none. So a pick
 * made this way (`recent()`) ends with one: the owner takes focus off the field and puts it
 * back `REPRESENT_MS` later, when the option is gone. The reader lands on the field and reads
 * it with its new value. Tried on a plain page with TalkBack (2026-12-06/07): focus moved
 * before the list hides, as it hides, or off and on again within one task leaves the cursor at
 * the top; off at the pick and on again 120 ms after the list is hidden keeps it on the field.
 * A pick by key, by mouse or by a plain tap never goes through an option's focus, and is left
 * alone.
 *
 * `createRepresenter` is that leave and return, for an owner whose field keeps focus all
 * along (the combobox's input, a mention's field). It is the owner's own move, not the
 * user's: the owner's blur and focus handlers ask `leaving()` / `returning()` and stand
 * still, and the native `focusout` / `focusin` (`owns()`) stop at the owner's host. Focus
 * that goes elsewhere in between stays there, and the leave is then reported as the real one
 * it turned out to be. An owner whose popup takes focus and gives it back to a trigger (the
 * select, the cascader) makes a focus change by closing, and needs none of this.
 */
import { getActiveElement } from './focusable';

/**
 * How long after a reader's pick the field takes focus again: the list is hidden a frame or
 * two after the pick, and the reader must have seen its cursor's element go (120 ms after
 * that, as tried).
 */
export const REPRESENT_MS = 150;

/** How long after an option's focus a click still counts as the reader's own (it follows at once). */
const RECENT_MS = 1000;

export interface OptionFocusHandOver {
  /** In the field's blur handler: whether focus went to one of the popup's own options. */
  leaving(e: FocusEvent): boolean;
  /** In the field's focus handler: whether this focus is that hand-over coming back. */
  returning(): boolean;
  /**
   * Whether a hand-over has just come back: the click that follows is a reader's activation of
   * the option, not a pointer's. `forget()` ends it early (the user went on by key).
   */
  recent(): boolean;
  forget(): void;
}

/**
 * Whether a native focus event (`focusin` or `focusout`) is one half of a hand-over between
 * `field` and one of `popup`'s options. The owner stops these at its host: none of them is the
 * control being left, and an ancestor that answers a native `focusout` (a form that checks on
 * blur) would take the first for exactly that, and show "required" in the middle of a pick.
 */
export function isHandOverEvent(
  e: FocusEvent,
  field: Element | null | undefined,
  popup: Element | null | undefined,
): boolean {
  if (!field || !popup) return false;
  const isOption = (n: EventTarget | null) =>
    !!n && (n as Element).getAttribute?.('role') === 'option' && popup.contains(n as Node);
  return (
    (e.target === field && isOption(e.relatedTarget)) ||
    (isOption(e.target) && e.relatedTarget === field)
  );
}

/** `popup` is the element that holds the list (resolved on each blur: it may be re-created). */
export function createOptionFocusHandOver(
  popup: () => Element | null | undefined,
): OptionFocusHandOver {
  let lent = false;
  let returnedAt = -Infinity;
  return {
    leaving(e) {
      const next = e.relatedTarget as Element | null;
      const root = popup();
      lent =
        !!next && !!root && next.getAttribute?.('role') === 'option' && root.contains(next as Node);
      // The listbox gives focus back within the task. If nothing did (no element controls the
      // list), the next focus is an ordinary one.
      if (lent) setTimeout(() => (lent = false));
      return lent;
    },
    returning() {
      const was = lent;
      lent = false;
      if (was) returnedAt = Date.now();
      return was;
    },
    recent() {
      return Date.now() - returnedAt < RECENT_MS;
    },
    forget() {
      returnedAt = -Infinity;
    },
  };
}

export interface Representer {
  /** Focus leaves `el` now and returns `REPRESENT_MS` later, unless it has gone elsewhere. */
  run(el: HTMLElement): void;
  /** Between the leave and the return. */
  active(): boolean;
  /**
   * In the owner's blur handler: whether this blur is the leave. It is kept, and handed to
   * `left` if focus turns out to have gone elsewhere.
   */
  leaving(e: FocusEvent): boolean;
  /** In the owner's focus handler: whether this focus is the return (or the user back early). */
  returning(): boolean;
  /** Whether a native focus event is the leave or the return: the owner stops it at its host. */
  owns(e: Event): boolean;
  /** On disconnect, or when the owner goes on otherwise: no return follows. */
  cancel(): void;
}

export function createRepresenter(opts: {
  /**
   * Focus went to another element during the gap: the leave was a real one. A native
   * `focusout` (bubbling, with that element as `relatedTarget`) has just been sent from the
   * element for whoever listens above; `e` is the blur that was kept.
   */
  left(e: FocusEvent): void;
  /** Focus is back on the element. */
  returned?(): void;
}): Representer {
  let el: HTMLElement | null = null;
  let kept: FocusEvent | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  return {
    run(target) {
      if (typeof document === 'undefined') return;
      clearTimeout(timer);
      el = target;
      kept = undefined;
      target.blur();
      timer = setTimeout(() => {
        timer = undefined;
        const blur = kept;
        kept = undefined;
        const active = getActiveElement();
        if (!active || active === document.body) {
          // Still `el`: the owner's focus handler takes this for the return.
          if (target.isConnected) target.focus({ preventScroll: true });
          el = null;
          opts.returned?.();
          return;
        }
        el = null;
        // The user came back by themselves, or never left by a blur the owner saw.
        if (active === target || !blur) return;
        target.dispatchEvent(
          new FocusEvent('focusout', { bubbles: true, composed: true, relatedTarget: active }),
        );
        opts.left(blur);
      }, REPRESENT_MS);
    },
    active: () => el !== null,
    leaving(e) {
      if (!el) return false;
      kept = e;
      return true;
    },
    returning() {
      if (!el) return false;
      kept = undefined;
      return true;
    },
    owns: (e) => el !== null && e.target === el,
    cancel() {
      clearTimeout(timer);
      timer = undefined;
      el = null;
      kept = undefined;
    },
  };
}
