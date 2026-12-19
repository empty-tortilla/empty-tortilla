import { h, type FunctionalComponent } from '@stencil/core';
import { logicalArrowKey } from './direction';
import { hasModifier, isComposing } from './keys';
import { toAsciiDigits } from './number-format';
import {
  dayPeriodForKey,
  expandShortYear,
  segmentRange,
  segmentText,
  segmentValueText,
  stepSegment,
  typeDigit,
  type SegmentShape,
  type SegmentState,
  type SegmentType,
} from './date-segments';

/**
 * The segmented date/time field the pickers render in `inputMode="segmented"`:
 * a `role="group"` of `role="spinbutton"` segments in the locale's own order, with the
 * literal separators between them. `SegmentField` draws it; `createSegmentEditor` owns the
 * keys — arrows step (wrapping, the year excepted), Home/End go to the ends, digits fill the
 * segment and move on when it is complete, Backspace clears (and, on an empty segment, moves
 * back), Left/Right move between segments, `a`/`p` (or a letter of the locale's own AM or PM
 * text) set the day period. Enter and Escape are left to the owner (they open, commit or
 * revert the whole field). A year left with one or two digits typed is read as the year within
 * fifty years of today (`26` is 2026, `85` is 1985), not as the year 26.
 *
 * Only unmodified keys (Shift aside) are the field's: Ctrl+P still prints, Ctrl+F finds,
 * Alt+ArrowLeft goes Back. Digits are read in any script (`٣` is 3), as the segments show them.
 *
 * ## On-screen keyboards
 * A phone raises its keyboard only for an editable element, and sends `beforeinput`/`input`
 * rather than usable keydowns (the key is "Unidentified", keyCode 229). So an enabled,
 * writable segment is `contenteditable` (with `inputmode`, no spellcheck/autocorrect/
 * autocapitalize, a transparent caret), and its `beforeinput` is cancelled and routed to the
 * same typing and clearing as the hardware keys. A change the browser would not let us cancel
 * is undone in `input` by putting the segment's own nodes back.
 *
 * ## IME composition
 * Being editable, a segment is also where an IME composes: a desktop Japanese, Chinese or
 * Korean IME left on turns the digit keys into a composition (full-width `１`), whose keydowns
 * (`isComposing`, keyCode 229) and `insertCompositionText` edits cannot be taken or cancelled.
 * So the composition is left to the IME while it is open, and when it ends the segment's own
 * nodes are put back and the committed text is typed once, as typed digits would be. The
 * period is the exception: a soft keyboard that composes letters may not end the composition
 * until much later, so its `a`/`p` takes effect at once.
 */
export type SegmentLabels = Record<SegmentType, string>;

export interface SegmentFieldProps {
  shape: SegmentShape[];
  state: SegmentState;
  locale: string;
  hourCycle: 12 | 24;
  /** `aria-label` per segment. */
  labels: SegmentLabels;
  /** Shown in an empty segment (`dd`, `mm`, `yyyy`, …). */
  placeholders: SegmentLabels;
  /** Ids are `${idPrefix}-${type}`. */
  idPrefix: string;
  disabled?: boolean;
  readonly?: boolean;
  /** `aria-required` on each spinbutton (never on the `role="group"`, which does not support it). */
  required?: boolean;
  invalid?: boolean;
  /** The group's accessible name: by reference (a label element's id) or by text. */
  labelledBy?: string;
  label?: string;
  describedBy?: string;
  dataState: string;
  groupClass?: string;
  segmentClass?: string;
  separatorClass?: string;
  /**
   * The editor for these segments. The field wires its `beforeinput`, `input` and
   * composition handlers itself — an editable segment must never be left to the browser.
   */
  editor: Pick<
    SegmentEditor,
    'handleBeforeInput' | 'handleInput' | 'handleCompositionStart' | 'handleCompositionEnd'
  >;
  onKeyDown: (e: KeyboardEvent, type: SegmentType) => void;
  onFocus?: (type: SegmentType) => void;
  onBlur?: (type: SegmentType) => void;
}

/**
 * `autocorrect="off"` as the attribute, never through JSX: Firefox and Safari have a boolean
 * `autocorrect` property on every element, which the renderer would set and which turns the
 * string "off" into "on" (the attribute then reads `on`, and a touch keyboard corrects the digits).
 * One stable ref, so it runs when the segment is created and the attribute stays.
 */
const autocorrectOff = (el?: HTMLElement | null) => {
  if (el && el.getAttribute('autocorrect') !== 'off') el.setAttribute('autocorrect', 'off');
};

export const SegmentField: FunctionalComponent<SegmentFieldProps> = (p) => (
  <div
    data-part="segments"
    data-state={p.dataState}
    class={p.groupClass}
    role="group"
    aria-labelledby={p.labelledBy}
    aria-label={p.labelledBy ? undefined : p.label}
    aria-describedby={p.describedBy}
  >
    {p.shape.map((s) => {
      if (s.type === 'literal') {
        return (
          <span data-part="separator" class={p.separatorClass} aria-hidden="true">
            {s.value}
          </span>
        );
      }
      const value = p.state[s.type];
      const { min, max } = segmentRange(s.type, p.state, p.hourCycle);
      const now =
        s.type === 'dayPeriod' ? (value === 'PM' ? 1 : value === 'AM' ? 0 : undefined) : value;
      const text = segmentText(s.type, value, p.locale);
      const type = s.type;
      const editable = !p.disabled && !p.readonly;
      // Stencil's JSX types have no `onBeforeinput`; the listener is wired all the same.
      const inputHandlers = {
        onBeforeinput: (e: InputEvent) => p.editor.handleBeforeInput(e, type),
        onInput: (e: InputEvent) => p.editor.handleInput(e, type),
        onCompositionstart: (e: CompositionEvent) => p.editor.handleCompositionStart(e, type),
        onCompositionend: (e: CompositionEvent) => p.editor.handleCompositionEnd(e, type),
      } as Record<string, unknown>;
      return (
        <span
          data-part="segment"
          data-type={s.type}
          data-state={value === undefined ? 'empty' : 'filled'}
          class={p.segmentClass}
          role="spinbutton"
          id={`${p.idPrefix}-${s.type}`}
          tabindex={p.disabled ? -1 : 0}
          aria-label={p.labels[s.type]}
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuenow={now}
          aria-valuetext={segmentValueText(s.type, value, p.locale)}
          aria-readonly={p.readonly ? 'true' : undefined}
          aria-required={p.required ? 'true' : undefined}
          aria-disabled={p.disabled ? 'true' : undefined}
          aria-invalid={p.invalid ? 'true' : undefined}
          inputmode={type === 'dayPeriod' ? 'text' : 'numeric'}
          contenteditable={editable ? 'true' : 'false'}
          spellcheck={false}
          autocapitalize="off"
          ref={autocorrectOff}
          style={editable ? { caretColor: 'transparent' } : undefined}
          data-placeholder={p.placeholders[s.type]}
          {...inputHandlers}
          onKeyDown={(e: KeyboardEvent) => p.onKeyDown(e, s.type)}
          onFocus={() => p.onFocus?.(s.type)}
          onBlur={() => p.onBlur?.(s.type)}
        >
          {text || p.placeholders[s.type]}
        </span>
      );
    })}
  </div>
);

export interface SegmentEditorOwner {
  getShape(): SegmentShape[];
  getState(): SegmentState;
  /**
   * Merge a change into the state. `commit` is false while a segment is still being typed
   * (a second digit may follow): the owner shows the part but does not emit yet; every other
   * change — a completed segment, an arrow, Home/End, Backspace, a blur — commits.
   */
  setState(patch: SegmentState, commit: boolean): void;
  getHourCycle(): 12 | 24;
  isReadonly(): boolean;
  /** The element to move focus to for a segment type, or nothing when it is not rendered. */
  segmentEl(type: SegmentType): HTMLElement | null | undefined;
  /** A value the year starts from when stepped while empty (the current year, say). */
  yearFrom?(): number;
  /** The locale whose AM/PM letters pick the day period (`a`/`p` always do). */
  getLocale?(): string;
}

export interface SegmentEditor {
  /** Returns true when the key was handled. */
  handleKeyDown(e: KeyboardEvent, type: SegmentType): boolean;
  /**
   * An on-screen keyboard's edit: always cancelled; typed digits (and `a`/`p` on the period)
   * fill the segments as keys would, a deletion clears.
   */
  handleBeforeInput(e: InputEvent, type: SegmentType): void;
  /**
   * The browser changed the segment anyway (an edit it would not let us cancel): undo that —
   * unless an IME composition is still open there, which is left alone until it ends.
   */
  handleInput(e: InputEvent, type: SegmentType): void;
  /** An IME composition starts in a segment: remember the segment's nodes as they are. */
  handleCompositionStart(e: CompositionEvent, type: SegmentType): void;
  /** It ends: put the segment's nodes back and type the committed text, once. */
  handleCompositionEnd(e: CompositionEvent, type: SegmentType): void;
  /** Focus moved to a segment: the typing buffer starts over. */
  handleFocus(type: SegmentType): void;
  /** Focus left a segment: a half-typed value is committed as it stands. */
  handleBlur(type: SegmentType): void;
}

/** A typed digit in any script as its ASCII digit (`٣` → `3`, `३` → `3`), or `undefined`. */
function asciiDigit(ch: string): string | undefined {
  return /^\p{Nd}$/u.test(ch) ? toAsciiDigits(ch) : undefined;
}

const READONLY_KEYS = /^(?:ArrowUp|ArrowDown|Home|End|Backspace|Delete|[aApP])$/;

export function createSegmentEditor(owner: SegmentEditorOwner): SegmentEditor {
  let buffer = '';
  let bufferFor: SegmentType | undefined;
  /** The segment's own nodes and text before an edit the browser may apply anyway. */
  let snapshot: { el: Element; nodes: [Node, string | null][] } | undefined;
  /** The open IME composition: its segment, and whether the period already took its letter. */
  let composing: { el: Element | null; typed: boolean } | undefined;

  const takeSnapshot = (el: Element | null) => {
    snapshot = el
      ? {
          el,
          nodes: Array.from(el.childNodes, (n): [Node, string | null] => [
            n,
            n.nodeType === 3 ? (n as Text).data : null,
          ]),
        }
      : undefined;
  };
  /** Puts `el`'s snapshotted nodes and text back, so the tree is what Stencil wrote. */
  const restore = (el: Element | null) => {
    if (snapshot && el && snapshot.el === el) {
      const { nodes } = snapshot;
      el.replaceChildren(...nodes.map(([n]) => n));
      for (const [n, data] of nodes) if (data !== null) (n as Text).data = data;
    }
    snapshot = undefined;
  };

  const types = (): SegmentType[] =>
    owner
      .getShape()
      .filter((s) => s.type !== 'literal')
      .map((s) => s.type as SegmentType);
  /** Focuses the neighbouring segment and returns its type (or `type` at either end). */
  const focusRelative = (type: SegmentType, delta: number): SegmentType => {
    const all = types();
    const i = all.indexOf(type);
    const next = all[i + delta];
    if (next) owner.segmentEl(next)?.focus();
    return next ?? type;
  };
  const set = (type: SegmentType, value: number | 'AM' | 'PM' | undefined, commit = true) => {
    const patch: SegmentState = {};
    (patch as Record<string, unknown>)[type] = value;
    owner.setState(patch, commit);
  };

  /**
   * One typed character — from a key or an on-screen keyboard. Returns the segment typing
   * continues in (the next one once this one is complete), or `undefined` when `ch` means
   * nothing to the segment.
   */
  const typeChar = (type: SegmentType, ch: string): SegmentType | undefined => {
    if (type === 'dayPeriod') {
      const period = dayPeriodForKey(ch, owner.getLocale?.() ?? 'en');
      if (!period) return undefined;
      set(type, period);
      return focusRelative(type, 1);
    }
    const digit = asciiDigit(ch);
    if (digit === undefined) return undefined;
    if (bufferFor !== type) {
      buffer = '';
      bufferFor = type;
    }
    const typed = typeDigit(type, buffer, digit, owner.getState(), owner.getHourCycle());
    buffer = typed.buffer;
    set(type, typed.value, typed.complete);
    if (!typed.complete) return type;
    buffer = '';
    return focusRelative(type, 1);
  };

  /** Typed text — an on-screen keyboard's insert or a committed composition — char by char. */
  const typeText = (type: SegmentType, text: string) => {
    let at: SegmentType | undefined = type;
    for (const ch of text) {
      if (!at) break;
      at = typeChar(at, ch) ?? at;
    }
  };

  /** Backspace / Delete: clears the segment; Backspace on an empty one moves back instead. */
  const clear = (type: SegmentType, backwards: boolean) => {
    buffer = '';
    if (owner.getState()[type] === undefined && backwards) focusRelative(type, -1);
    else set(type, undefined);
  };

  return {
    handleFocus(type) {
      if (bufferFor !== type) {
        buffer = '';
        bufferFor = type;
      }
    },

    handleBlur(type) {
      if (bufferFor === type && buffer) {
        // "26" in the year is 2026, not the year 26 (which the rest of the platform reads as 1926).
        if (type === 'year' && buffer.length <= 2) {
          owner.setState({ year: expandShortYear(Number(buffer), buffer.length) }, true);
        } else {
          owner.setState({}, true);
        }
      }
      buffer = '';
      bufferFor = undefined;
    },

    handleKeyDown(e, type) {
      // Browser and OS shortcuts (Ctrl+P, Ctrl+F, Alt+ArrowLeft, Cmd+digit) are not the
      // field's, and neither is a key an IME or an on-screen keyboard owns: that one arrives
      // again as `beforeinput`.
      if (hasModifier(e) || isComposing(e)) return false;
      const key = logicalArrowKey(e.key, e.currentTarget as Element);
      const state = owner.getState();
      const cycle = owner.getHourCycle();
      const current = state[type];

      if (key === 'ArrowLeft' || key === 'ArrowRight') {
        e.preventDefault();
        focusRelative(type, key === 'ArrowLeft' ? -1 : 1);
        return true;
      }
      if (owner.isReadonly()) {
        // Read-only: the arrows still move between segments (above); the editing keys are
        // cancelled so nothing changes, and every other key (Enter, Escape, Tab, a letter)
        // goes on to the owner and the browser.
        if (!READONLY_KEYS.test(e.key) && asciiDigit(e.key) === undefined) return false;
        e.preventDefault();
        return true;
      }
      if (type === 'dayPeriod') {
        if (e.key === 'ArrowUp' || e.key === 'ArrowDown' || e.key === 'Home' || e.key === 'End') {
          e.preventDefault();
          const toPM = e.key === 'End' || (e.key !== 'Home' && current !== 'PM');
          set(type, toPM ? 'PM' : 'AM');
          return true;
        }
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault();
        buffer = '';
        const from = type === 'year' ? owner.yearFrom?.() : undefined;
        const numeric = current as number | undefined;
        set(type, stepSegment(type, numeric, e.key === 'ArrowUp' ? 1 : -1, state, cycle, from));
        return true;
      } else if (e.key === 'Home' || e.key === 'End') {
        e.preventDefault();
        buffer = '';
        const { min, max } = segmentRange(type, state, cycle);
        set(type, e.key === 'Home' ? min : max);
        return true;
      }
      if (e.key === 'Backspace' || e.key === 'Delete') {
        e.preventDefault();
        clear(type, e.key === 'Backspace');
        return true;
      }
      if (e.key.length > 0 && [...e.key].length === 1 && typeChar(type, e.key) !== undefined) {
        e.preventDefault();
        return true;
      }
      return false;
    },

    handleBeforeInput(e, type) {
      const el = e.currentTarget as Element | null;
      // A composition keeps the nodes it started from; every other edit snapshots its own.
      if (!(composing && composing.el === el && snapshot?.el === el)) takeSnapshot(el);
      // Every edit is ours to make (or refuse): the segment's text is rendered from state.
      if (e.cancelable) e.preventDefault();
      if (owner.isReadonly()) return;
      if (e.inputType === 'insertText' || e.inputType === 'insertReplacementText') {
        typeText(type, e.data ?? '');
      } else if (e.inputType.startsWith('delete')) {
        clear(type, e.inputType.includes('Backward'));
      }
    },

    handleInput(e, type) {
      const el = e.currentTarget as Element | null;
      if (composing && composing.el === el && type !== 'dayPeriod') {
        // The open composition is the IME's: its end restores the nodes and types.
        return;
      }
      if (composing && composing.el === el) {
        // A keyboard that composes letters still means the period by them, and may hold the
        // composition open for a long time: each update is undone (the next one snapshots
        // afresh) and the period takes its letter now, once.
        restore(el);
        if (!composing.typed && e.data && !owner.isReadonly()) {
          composing.typed = typeChar(type, e.data.slice(-1)) !== undefined;
        }
        return;
      }
      // Only reached when `beforeinput` could not be cancelled: put the segment's own nodes and
      // text back, so the rendered tree is what Stencil wrote.
      restore(el);
    },

    handleCompositionStart(e) {
      const el = e.currentTarget as Element | null;
      takeSnapshot(el);
      composing = { el, typed: false };
    },

    handleCompositionEnd(e, type) {
      const el = e.currentTarget as Element | null;
      const typed = composing?.typed ?? false;
      composing = undefined;
      restore(el);
      if (owner.isReadonly() || typed) return;
      // Full-width (and every other script's) digits are digits: asciiDigit maps them.
      typeText(type, e.data ?? '');
    },
  };
}
