/**
 * The two questions every keyboard handler asks before it acts on a key: is an IME
 * composition open, and is a modifier held that this binding does not own.
 *
 * ## Composition
 * While an IME (Japanese, Chinese, Korean, …) is composing, Enter accepts a candidate, the
 * arrows walk the candidate list and Escape dismisses it. Those keydowns belong to the IME:
 * a text-input handler returns before it reads `e.key`. Chrome and Firefox set `isComposing`;
 * Safari fires the confirming Enter just after `compositionend` with `keyCode` 229 and
 * `isComposing` false, which is why both are tested (the UI Events pattern).
 *
 * ## Modifiers
 * Alt+ArrowLeft is Back and Alt+ArrowRight Forward on Windows and Linux, Cmd+Arrow moves the
 * caret to a line edge on macOS, Ctrl+P prints, Ctrl+F finds. A binding that cancels those and
 * does its own thing instead takes a browser or OS shortcut away (APG: "do not override browser
 * and OS key commands"). So a handler acts only on the modifiers its pattern binds — Shift for
 * a range, Ctrl+Home in a grid, Alt+ArrowDown to open a combobox — and leaves the rest alone.
 */

/** A modifier key, as `hasModifier` names the ones a binding owns. */
export type Modifier = 'shift' | 'ctrl' | 'alt' | 'meta';

/** The modifier flags `hasModifier` reads; a `KeyboardEvent` or a `MouseEvent` both fit. */
export interface ModifierState {
  shiftKey: boolean;
  ctrlKey: boolean;
  altKey: boolean;
  metaKey: boolean;
}

/**
 * Whether an IME composition owns this event — `isComposing`, or the `keyCode` 229
 * ("Process") browsers send for a key the IME consumed. A text-input `keydown` handler returns
 * on it before it looks at `e.key`; an `input` handler (an `InputEvent` carries `isComposing`
 * too) leaves splitting and committing until the composition ends.
 */
export function isComposing(e: Pick<KeyboardEvent, 'isComposing'> & { keyCode?: number }): boolean {
  return !!e.isComposing || e.keyCode === 229;
}

/**
 * Whether a modifier the binding does not own is held. `allowed` lists the ones it does:
 * the default allows Shift alone, so `hasModifier(e)` means "Alt, Ctrl or Meta is down";
 * `hasModifier(e, [])` also counts Shift; `hasModifier(e, ['shift', 'ctrl'])` lets
 * Ctrl+Shift+Home through and still stops Alt and Meta.
 *
 * ```ts
 * if (hasModifier(e)) return; // Alt+ArrowLeft stays the browser's Back
 * ```
 */
export function hasModifier(e: ModifierState, allowed: readonly Modifier[] = ['shift']): boolean {
  return (
    (e.shiftKey && !allowed.includes('shift')) ||
    (e.ctrlKey && !allowed.includes('ctrl')) ||
    (e.altKey && !allowed.includes('alt')) ||
    (e.metaKey && !allowed.includes('meta'))
  );
}
