/**
 * A popup's content while the popup closes.
 *
 * An owner draws its panel's content only while the panel is open: a closed select keeps no
 * `<li>` per option, a closed date picker no grid of days. But the popover does not hide a
 * closing panel at once. It keeps it shown, with focus where it was, until it has returned
 * focus to the trigger two frames later (`returnFocus` in `empty-tortilla-popover`: a reader
 * reads the trigger's state as it finds it when focus lands). Content removed at the close
 * takes the focused element with it, and for those two frames focus rests on nothing, or on a
 * list with nothing in it. NVDA said so: the document's name after a day or a cascader leaf
 * was picked ("form-date-picker--default, document"), "list" as a select closed, and the
 * picker's open button read once more as "expanded" from its stale copy of the page.
 *
 * So the content stays as long as it holds focus: `shown(open)` is true while the panel is
 * open, and after the close until focus has left the panel (the popover's return, or the user
 * going elsewhere). Content that did not hold focus at the close goes at once, as before.
 */
import { getActiveElement } from './focusable';

/**
 * The longest a closed panel's content is kept when no focus move ends the hold (the popover
 * returns focus after 32 ms; this is the net under it).
 */
const HOLD_MS = 250;

export interface ClosingContent {
  /**
   * In the owner's render: whether the panel's content is drawn. Call it once per render with
   * the owner's `open`; it notes the close itself.
   */
  shown(open: boolean): boolean;
  /** On disconnect: the hold and its listener go. */
  drop(): void;
}

export function createClosingContent(opts: {
  /** The popover's panel: the element whose content is held. */
  panel(): Element | null | undefined;
  /** Renders the owner again once the hold has ended. */
  update(): void;
}): ClosingContent {
  let wasOpen = false;
  let held: Element | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const onFocusOut = (e: Event) => {
    const to = (e as FocusEvent).relatedTarget as Node | null;
    // Still inside the panel (a month's grid redrawn under the cursor moves focus within it).
    if (to && held?.contains(to)) return;
    end(true);
  };

  const end = (render: boolean) => {
    if (!held) return;
    held.removeEventListener('focusout', onFocusOut);
    held = null;
    clearTimeout(timer);
    timer = undefined;
    if (render) opts.update();
  };

  return {
    shown(open) {
      if (open) {
        end(false);
        wasOpen = true;
        return true;
      }
      if (wasOpen) {
        wasOpen = false;
        const panel = opts.panel();
        const active = typeof document === 'undefined' ? null : getActiveElement();
        if (panel && active && active !== panel && panel.contains(active)) {
          held = panel;
          panel.addEventListener('focusout', onFocusOut);
          timer = setTimeout(() => end(true), HOLD_MS);
        }
      }
      return held !== null;
    },
    drop() {
      end(false);
      wasOpen = false;
    },
  };
}
