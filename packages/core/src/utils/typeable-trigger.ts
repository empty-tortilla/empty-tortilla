/**
 * The input half of a typeable picker trigger — the text input that opens a panel on click,
 * lets the user type a value instead of picking one, and commits or reverts on blur/Enter.
 *
 * `date-picker` and `time-picker` carried this block verbatim (five handlers, the DOM sync, the
 * popover relay); only what they parse differs. The controller owns the gestures; the owner
 * supplies the state it drives and the parse-and-commit step, through the callbacks below.
 *
 * ## The gestures
 * - focus → editing; blur → not editing, then commit (parse the text, or revert it).
 * - click opens the panel without moving focus out of the input; a second click is caret
 *   placement, never a toggle. Only `disabled` blocks it — read-only still opens, matching
 *   `calendar`'s "read-only still navigates".
 * - typing updates the text and clears a previous invalid mark (native `readOnly` already
 *   blocks the keystroke; the guard covers a programmatic `input`).
 * - Enter while closed opens the panel (as the old `<button>` trigger did — focus moves in);
 *   Enter while open commits and closes, like blur. An Enter that confirms an IME composition
 *   (`isComposing`) is the IME's, and so is Alt/Ctrl/Meta+Enter: neither opens nor commits.
 * - The input is `role="combobox"`, so it takes the combobox keys too (APG Date Picker
 *   Combobox): ArrowDown or Alt+ArrowDown while closed opens the panel with focus moving in,
 *   as Enter does; ArrowDown while open moves focus into the panel (`focusPanel`); Alt+ArrowUp
 *   while open commits and closes, like Enter. Ctrl/Meta chords and an IME's arrows are left
 *   alone.
 * - Escape anywhere in the picker while the panel is open (`handleEscape`, the host's
 *   keydown) discards the uncommitted text and closes; the popover returns focus to the input.
 * - `inputMode="segmented"` has no input: Enter on a segment (`handleSegmentKeyDown`, after
 *   the segment editor has had the key) opens the closed panel and closes the open one.
 * - The open button, in both modes, toggles the panel (`toggle`); opening moves focus in.
 *
 * The markup around these gestures — the `input-wrapper`, the `trigger` input or the segments,
 * the `open-button` with its `icon`, and the segmented field's span label — is
 * `TypeableTriggerShell` / `TypeableTriggerLabel` in `utils/typeable-trigger-shell.tsx`.
 */
import { hasModifier, isComposing } from './keys';
import { isOwnEvent } from './shield-events';

export interface TypeableTriggerOwner {
  isDisabled(): boolean;
  isReadonly(): boolean;
  isOpen(): boolean;
  /** Open or close the panel, emitting the owner's open-change event when it changes. */
  setOpen(next: boolean): void;
  /** Parse and commit what is typed, or revert to the committed value. */
  commit(): void;
  /** Discard what is typed: the text goes back to the committed value (Escape). */
  revert(): void;
  setText(text: string): void;
  setEditing(editing: boolean): void;
  setInputInvalid(invalid: boolean): void;
  /** A pointer click is opening the panel: keep focus in the input, do not move it in. */
  suppressPanelFocusSteal(): void;
  /**
   * ArrowDown while the panel is already open (a click opened it and focus stayed in the
   * input): move focus to the panel's entry point — the day grid, the first column.
   */
  focusPanel(): void;
}

export interface TypeableTrigger {
  handleFocus: () => void;
  handleClick: () => void;
  handleInput: (e: Event) => void;
  handleBlur: () => void;
  handleKeyDown: (e: KeyboardEvent) => void;
  /** The host's keydown: Escape while open discards the typed text and closes. */
  handleEscape: (e: KeyboardEvent) => void;
  /**
   * A segment's keydown the segment editor left alone (`inputMode="segmented"`): Enter opens
   * the closed panel and closes the open one.
   */
  handleSegmentKeyDown: (e: KeyboardEvent) => void;
  /** The open button's click: open or close the panel. */
  toggle: () => void;
  /**
   * The composed popover's own open/close, stopped and folded into the owner's `setOpen`. A
   * consumer's popover inside the panel (in a footer, say) emits the same events through it:
   * those are not the picker's, and go on to the page untouched.
   */
  relayPopoverOpen: (e: CustomEvent<void>) => void;
  relayPopoverClose: (e: CustomEvent<void>) => void;
  /**
   * Push the text onto the input's DOM value after every render. A controlled `value={…}`
   * binding can silently no-op when the diff sees the vnode value match the value from the
   * render *before* native typing changed the real DOM — type, then revert to the same text in
   * one batched update, exactly what an unparseable-text revert does.
   */
  syncDom: (input: HTMLInputElement | undefined, text: string) => void;
}

export function createTypeableTrigger(owner: TypeableTriggerOwner): TypeableTrigger {
  return {
    handleFocus: () => owner.setEditing(true),

    handleClick: () => {
      if (owner.isDisabled()) return;
      if (!owner.isOpen()) {
        owner.suppressPanelFocusSteal();
        owner.setOpen(true);
      }
    },

    handleInput: (e: Event) => {
      if (owner.isReadonly()) return;
      owner.setText((e.target as HTMLInputElement).value);
      owner.setInputInvalid(false);
    },

    handleBlur: () => {
      owner.setEditing(false);
      owner.commit();
    },

    handleKeyDown: (e: KeyboardEvent) => {
      if (isComposing(e)) return;
      if (e.key === 'ArrowDown' && !hasModifier(e, ['alt'])) {
        if (owner.isOpen()) {
          if (e.altKey) return;
          e.preventDefault();
          owner.focusPanel();
          return;
        }
        if (owner.isDisabled()) return;
        e.preventDefault();
        owner.setOpen(true);
        return;
      }
      if (e.key === 'ArrowUp' && e.altKey && !hasModifier(e, ['alt'])) {
        if (!owner.isOpen()) return;
        e.preventDefault();
        owner.commit();
        owner.setOpen(false);
        return;
      }
      if (e.key !== 'Enter' || hasModifier(e)) return;
      e.preventDefault();
      if (!owner.isOpen()) {
        if (owner.isDisabled()) return;
        owner.setOpen(true);
        return;
      }
      owner.commit();
      owner.setOpen(false);
    },

    handleEscape: (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || !owner.isOpen()) return;
      e.preventDefault();
      owner.setEditing(false);
      owner.revert();
      owner.setOpen(false);
    },

    handleSegmentKeyDown: (e: KeyboardEvent) => {
      // Ctrl/Alt/Meta+Enter and an IME's confirming Enter are not the open/close toggle.
      if (e.key !== 'Enter' || hasModifier(e) || isComposing(e)) return;
      e.preventDefault();
      if (!owner.isOpen()) {
        if (!owner.isDisabled()) owner.setOpen(true);
      } else {
        owner.setOpen(false);
      }
    },

    toggle: () => owner.setOpen(!owner.isOpen()),

    relayPopoverOpen: (e: CustomEvent<void>) => {
      if (!isOwnEvent(e)) return;
      e.stopPropagation();
      owner.setOpen(true);
    },

    relayPopoverClose: (e: CustomEvent<void>) => {
      if (!isOwnEvent(e)) return;
      e.stopPropagation();
      owner.setOpen(false);
    },

    syncDom: (input, text) => {
      if (input && input.value !== text) input.value = text;
    },
  };
}
