import { forceUpdate, h, type FunctionalComponent } from '@stencil/core';
import { createClosingContent } from './closing-content';
import { ChevronDownIcon } from './icons';
import { hasModifier } from './keys';
import { isOwnEvent } from './shield-events';

/**
 * The select-only combobox trigger — the `<button role="combobox">` that opens a popup of
 * choices in an `empty-tortilla-popover` — and the gestures around it.
 *
 * `select`'s custom mode and `cascader` each carried a copy of this block, and the copies
 * drifted: only one opened on the arrow keys, closed when Tab left the popup or kept the
 * popover's own open/close events from reaching the consumer. One trigger and one controller
 * now, so a fix lands in both.
 *
 * ## The gestures (APG select-only combobox)
 * - `ArrowDown` / `ArrowUp` (Alt allowed: Alt+ArrowDown is the platform's "open") open the
 *   closed popup; `Enter`/`Space` are the button's own click, which the popover turns into a
 *   toggle. Neither opens a disabled or read-only control.
 * - A click while read-only is stopped before the popover's trigger wrapper sees it.
 * - Focus moving between the trigger and the popup is not a blur: `focusEntered` runs when
 *   focus comes into the control from outside it, `focusLeft` when it leaves.
 * - Focus leaving for another element on the page (Tab out of the popup, a click on another
 *   field) closes the popup, so it never stays open over the field that now has focus. Focus
 *   falling to `<body>` while the popup is open (a click on non-focusable panel padding)
 *   leaves it open and is not yet a leave: focus coming back into the control cancels it, and
 *   it is reported only if the popup then closes with focus still outside (the popover's
 *   outside-click dismissal of a real click elsewhere). Focus that `Tab` takes to nothing is
 *   the user leaving all the same, and closes the popup: with nothing after the control to
 *   land on (it is last on the page, or last in its frame), the focus goes to the browser or
 *   to the page around the frame, and no element of this document is named as taking it
 *   (`handleKeyDownWithin`).
 * - The composed popover's `emptyTortillaPopoverOpen` / `emptyTortillaPopoverClose` are stopped at the
 *   popover and folded into the owner's `open`, so a consumer only sees the owner's events. A
 *   popover nested in the panel (a consumer's own) bubbles the same names through it: those are
 *   left alone, not taken for the panel's.
 * - `opened` / `closed` run on every open-state change after load — a gesture, a write of the
 *   owner's `open`, `show()` / `hide()` — so the owner's Open / Close events follow its state.
 *   The popover reports nothing for the state it loads in, so neither does the owner.
 *
 * ## The popup's content as it closes (`showsContent`)
 * The owner draws the popup's content while it is open, and a moment longer: a closing popup
 * keeps what holds focus until the popover has returned focus to the trigger
 * (`utils/closing-content.ts`). Removed at the close, the options left the list they were in
 * focused and empty for two frames, and a cascader's columns left focus on nothing.
 *
 * A touch reader's pick needs nothing more here. Focus is in the popup and comes back to the
 * trigger, a focus change the reader follows: TalkBack ends on the trigger and reads it with
 * its new value, four picks of four in the select and in the cascader (2026-12-09). The
 * owners whose field keeps focus all along (combobox, mention) present it again instead:
 * `utils/option-focus.ts`.
 */

export interface SelectTriggerOwner {
  /** The owner's host element: focus inside it is focus inside the control. */
  host(): HTMLElement;
  isDisabled(): boolean;
  isReadonly(): boolean;
  isOpen(): boolean;
  /** Set the owner's `open` (the popover follows it). */
  setOpen(open: boolean): void;
  /** The popover opened, by any route: seed the popup and move focus into it. */
  opened(): void;
  /** The popover closed, by any route. */
  closed?(): void;
  /** Focus came into the control from outside it. */
  focusEntered?(e: FocusEvent): void;
  /** Focus left the control. */
  focusLeft?(e: FocusEvent): void;
}

export interface SelectTriggerController {
  /** Open or close from the owner's own gesture, written through to the popover. */
  setOpen: (open: boolean) => void;
  /** The trigger's click: stopped while read-only. */
  handleClick: (e: MouseEvent) => void;
  /** The trigger's keydown; returns `true` when it handled the key. */
  handleKeyDown: (e: KeyboardEvent) => boolean;
  /** The composed popover's `emptyTortillaPopoverOpen`, stopped and settled in the owner. */
  relayPopoverOpen: (e: CustomEvent<void>) => void;
  /** The composed popover's `emptyTortillaPopoverClose`, stopped and settled in the owner. */
  relayPopoverClose: (e: CustomEvent<void>) => void;
  /** `focusin` on the owner's outer element. */
  handleFocusIn: (e: FocusEvent) => void;
  /** `focusout` on the owner's outer element. */
  handleFocusOut: (e: FocusEvent) => void;
  /**
   * `keydown` on the owner's outer element (from the trigger or from anywhere in the popup):
   * a `Tab` is noted, so the `focusout` it causes is read as the user leaving even when no
   * element takes the focus.
   */
  handleKeyDownWithin: (e: KeyboardEvent) => void;
  /**
   * In the owner's render: whether the popup's content is drawn — while open, and while it
   * closes with focus still inside (see "The popup's content as it closes").
   */
  showsContent: () => boolean;
  /** On disconnect: a content still held is let go. */
  disconnect: () => void;
}

export function createSelectTrigger(owner: SelectTriggerOwner): SelectTriggerController {
  // Duck-typed rather than `instanceof Node`, which a test DOM may not provide as a global.
  const isElement = (node: EventTarget | null): node is Element =>
    !!node && (node as Node).nodeType === 1;
  const inside = (node: EventTarget | null) => isElement(node) && owner.host().contains(node);

  /** A `Tab` is being handled: the focus move it makes comes within this task. */
  let tabbing = false;

  /** Focus fell to nothing while the popup was open: a leave only if the popup closes on it. */
  let pendingLeave: FocusEvent | undefined;
  const settlePendingLeave = () => {
    const e = pendingLeave;
    pendingLeave = undefined;
    if (e && !inside(owner.host().ownerDocument?.activeElement ?? null)) owner.focusLeft?.(e);
  };

  /**
   * Opens or closes from here (a key, focus leaving), written through to the popover as well.
   * The popover sets its own `open` when it closes itself (Escape, an outside click); a reopen
   * before the owner has re-rendered would render `open={true}` over a vnode that still holds
   * `true`, which the diff skips — the popover would stay shut while the owner says open.
   */
  const write = (open: boolean) => owner.setOpen(open);

  const popover = () =>
    owner.host().querySelector<HTMLElement & { open?: boolean }>('empty-tortilla-popover');

  const content = createClosingContent({
    // The popover's own panel: the first in document order (a consumer's nested one comes later).
    panel: () => popover()?.querySelector('[data-part="panel"]'),
    update: () => forceUpdate(owner.host()),
  });

  const setOpen = (open: boolean) => {
    write(open);
    const el = popover();
    if (el && el.open !== open) el.open = open;
  };

  return {
    setOpen,

    handleClick: (e) => {
      // preventDefault alone doesn't stop this click from bubbling to the popover's own
      // trigger-wrapper click listener — stopPropagation is what keeps the panel closed.
      if (owner.isReadonly()) {
        e.preventDefault();
        e.stopPropagation();
      }
    },

    handleKeyDown: (e) => {
      if (owner.isDisabled() || owner.isReadonly() || owner.isOpen()) return false;
      if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && !hasModifier(e, ['alt'])) {
        e.preventDefault();
        setOpen(true);
        return true;
      }
      return false;
    },

    relayPopoverOpen: (e) => {
      // A consumer's own popover inside the panel: its event, not the panel's.
      if (!isOwnEvent(e)) return;
      e.stopPropagation();
      write(true);
      owner.opened();
    },

    relayPopoverClose: (e) => {
      if (!isOwnEvent(e)) return;
      e.stopPropagation();
      write(false);
      owner.closed?.();
      settlePendingLeave();
    },

    handleFocusIn: (e) => {
      // Back from nothing while the popup stayed open: still the same visit.
      if (pendingLeave) {
        pendingLeave = undefined;
        return;
      }
      if (inside(e.relatedTarget)) return;
      owner.focusEntered?.(e);
    },

    handleFocusOut: (e) => {
      const to = e.relatedTarget;
      if (inside(to)) return;
      // To nothing, by a press on the popup's own padding: not yet a leave. By `Tab`, it is one.
      if (!to && owner.isOpen() && !tabbing) {
        pendingLeave = e;
        return;
      }
      pendingLeave = undefined;
      owner.focusLeft?.(e);
      if ((isElement(to) || tabbing) && owner.isOpen()) setOpen(false);
    },

    handleKeyDownWithin: (e) => {
      if (e.key !== 'Tab') return;
      tabbing = true;
      setTimeout(() => (tabbing = false));
    },

    showsContent: () => content.shown(owner.isOpen()),

    disconnect: () => content.drop(),
  };
}

export interface SelectTriggerProps {
  controller: SelectTriggerController;
  /** The trigger's id — the field's label points at it. */
  id: string;
  /** The `data-state` the owner publishes. */
  state: string;
  /** The popup's role, for `aria-haspopup`. */
  popup?: 'listbox' | 'tree';
  /** The field has a visible label; otherwise `ariaLabel`, then the placeholder, names the trigger. */
  labelled: boolean;
  /** The invisible name (the owner's `ariaLabel`): it names the trigger when there is no label. */
  ariaLabel?: string | null;
  /** Ids of elements that name the trigger (the owner's `ariaLabelledby`, or external labels). */
  ariaLabelledby?: string;
  placeholder?: string;
  /** The text the trigger shows: the selection, or the placeholder. */
  text: string;
  /** Nothing is selected (the `trigger-label` part's `data-state`). */
  empty: boolean;
  open: boolean;
  disabled: boolean;
  readonly?: boolean;
  invalid?: boolean;
  required?: boolean;
  describedby?: string;
  triggerClass?: string;
  triggerLabelClass?: string;
  chevronClass?: string;
  /** Replaces the controller's keydown (an owner with keys of its own calls it first). */
  onKeyDown?: (e: KeyboardEvent) => void;
}

/**
 * The trigger button, slotted into the composed popover's `trigger` slot: the
 * `trigger-button` part holding the `trigger-label` text and the `chevron`.
 */
export const SelectTrigger: FunctionalComponent<SelectTriggerProps> = (p) => (
  <button
    slot="trigger"
    data-part="trigger-button"
    data-state={p.state}
    type="button"
    id={p.id}
    class={p.triggerClass}
    // The APG select-only combobox: the trigger is the combobox, the popup its listbox (or
    // tree). It takes no name from its content (that is its value), so without a label it is
    // named by `ariaLabel`, then by the placeholder.
    role="combobox"
    aria-label={p.labelled || p.ariaLabelledby ? undefined : p.ariaLabel || p.placeholder}
    aria-labelledby={p.labelled ? undefined : p.ariaLabelledby}
    aria-haspopup={p.popup ?? 'listbox'}
    aria-expanded={p.open ? 'true' : 'false'}
    aria-describedby={p.describedby}
    aria-invalid={p.invalid ? 'true' : undefined}
    aria-required={p.required ? 'true' : undefined}
    aria-readonly={p.readonly ? 'true' : undefined}
    disabled={p.disabled}
    onClick={p.controller.handleClick}
    onKeyDown={p.onKeyDown ?? p.controller.handleKeyDown}
  >
    <span
      data-part="trigger-label"
      data-state={p.empty ? 'empty' : 'selected'}
      class={p.triggerLabelClass}
    >
      {p.text}
    </span>
    {/* `1em`: an unstyled trigger shows a glyph the size of its text, not the box an SVG with
        no dimensions fills; a stylesheet's own width and height still win. */}
    <ChevronDownIcon open={p.open} class={p.chevronClass} size="1em" />
  </button>
);
