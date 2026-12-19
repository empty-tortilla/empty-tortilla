import {
  Component,
  Element,
  Event,
  EventEmitter,
  Listen,
  Method,
  Prop,
  State,
  Watch,
  forceUpdate,
  h,
} from '@stencil/core';
import { createClosingContent } from '../../../utils/closing-content';
import { createTypeableTrigger } from '../../../utils/typeable-trigger';
import {
  TypeableTriggerLabel,
  TypeableTriggerShell,
  segmentedLabelId,
} from '../../../utils/typeable-trigger-shell';
import { fillTemplate } from '../../../utils/format';
import { SrStatus, nextAnnouncement } from '../../../utils/sr-status';
import { liveAttrs, type LiveMode } from '../../../utils/live';
import { hasSlotContent } from '../../../utils/slots';
import {
  assembleISOTime,
  formatDisplayTime,
  getPeriod,
  normalizeTimeValue,
  parseISOTime,
  parseTypedTime,
  to12Hour,
  to24Hour,
} from '../calendar/calendar-utils';
import {
  adoptHostAria,
  commitChange,
  controlState,
  describedBy as describedByIds,
  formControl,
  hasHelper,
  joinIds,
  watchHostWrites,
} from '../../../utils/form-control';
import type { Placement, Strategy } from '../../../utils/floating';
import { hourCycle as localeHourCycle, resolveLocale } from '../../../utils/locale';
import {
  SegmentField,
  createSegmentEditor,
  type SegmentEditorOwner,
} from '../../../utils/segment-field';
import {
  localeDayPeriods,
  localeSegmentShape,
  type SegmentState,
  type SegmentType,
} from '../../../utils/date-segments';
import { uniqueId } from '../../../utils/id';
import { formatNumber } from '../../../utils/number-format';
import { centerInScrollBox } from '../../../utils/scroll-within';
import { focusWhenReady, isRendered } from '../../../utils/focusable';
import { whenReady } from '../../../utils/when-ready';

/**
 * A column whose listbox shows the value it was given and is laid out. The listbox renders after
 * this component: until then its list is missing, hidden (not hydrated) or on the old selection.
 */
function columnSettled(column: Element): boolean {
  const box = column.querySelector<HTMLElement & { value?: unknown }>('empty-tortilla-listbox');
  const list = box?.querySelector<HTMLElement>('[role="listbox"]');
  if (!box || !list || !isRendered(list)) return false;
  const shown = list.querySelector('[data-part="option"][data-state~="selected"]');
  const want = box.value === undefined || box.value === null ? null : String(box.value);
  return (shown?.getAttribute('data-value') ?? null) === want;
}

/**
 * `empty-tortilla-time-picker` — headless time picker with spin columns.
 *
 * A trigger `<input>` opens a panel with scrollable hour, minute (and optionally
 * second + AM/PM) columns. The trigger can also be typed into directly — text is
 * parsed with `parseTypedTime` (locale-derived hour/minute/meridiem shape via
 * `Intl`, falling back to a fixed permissive `H:mm[:ss][ AM/PM]` pattern) and
 * committed on blur/Enter; unparseable text reverts to the last committed value, is
 * shown in the `error` part and announced, and fires `emptyTortillaTimePickerInvalidInput`.
 * Emptying the text clears the value. The value is an ISO time string ("HH:mm" or
 * "HH:mm:ss") or `null`; anything else given as `value` (`25:00`) is read as no value, as a
 * native time input does.
 *
 * ## Value and events
 * A pick in a column, a completed segmented entry or a typed time writes `value` and fires
 * `emptyTortillaTimePickerChange` with it (`null` when cleared). The event is cancelable:
 * `preventDefault()` puts the previous value back. Writing `value` from script fires nothing.
 * `defaultValue` is the start value when `value` is unset, and what a form reset returns to.
 * The hour cycle (`hourCycle`) and the `locale` follow the page's language when unset.
 *
 * ## Forms
 * Form-associated: with a `name` (as an attribute or a property) the host submits the time,
 * `""` when empty, as a native time input does. `required` makes an empty picker invalid
 * (`requiredMessage`), `invalid` makes it invalid with `errorText`; a read-only picker is never
 * invalid. The host's `form="id"`, a `<label for="host-id">`, a form reset and the browser's
 * state restore work as on a native control. Inline, inside `empty-tortilla-date-picker`, the
 * picker leaves all of this to the date picker.
 *
 * ## Composition
 * The floating panel — positioning against the input, outside-click and Escape dismissal,
 * focus return to the input — is `empty-tortilla-popover` in `manual` mode; this component
 * owns the typeable trigger and its combobox semantics. The panel is `role="dialog"` but
 * deliberately not `aria-modal`: focus is not trapped and the page stays interactive. The input
 * opens the panel (a click, Enter, ArrowDown), and so does the open button after it:
 * `tabindex="-1"`, not a Tab stop, there for a pointer and for a touch screen reader, whose
 * activation of an edit field only brings up the keyboard (see `utils/typeable-trigger-shell`).
 *
 * ## Composition
 * Each spin column is `empty-tortilla-listbox` in its data-driven mode, with selection
 * following focus: `ArrowUp`/`ArrowDown` move and commit at once, `Home`/`End` jump, typing
 * jumps to a matching value, and a click commits. This component only assembles the columns'
 * values into one ISO time. Each column's list is named by its visible label (`column-label`,
 * through `aria-labelledby`), so the label is read once, as the list's name, and never as
 * loose text of the panel beside the next one. The label is `aria-hidden` for the same reason:
 * the panel is a dialog named `panelLabel` (with `label`, through `panelNameFormat`: "Pick a
 * time — Meeting time"), and a dialog that holds text of its own is spoken by that text as
 * focus enters it (Orca reads a dialog's content in place of its name; NVDA and JAWS can add
 * it after the name), so the labels were heard as the panel ("Hour Min") and again as the
 * lists' names. Hidden, they still name their lists: the accessible-name computation follows
 * `aria-labelledby` into hidden nodes in every browser. So the panel reads as its name and
 * role, then the focused list as "Hour, list box".
 *
 * ## Inline mode
 * With `inline`, the spin columns render on their own — no trigger, no popover, no
 * `role="dialog"`. That is the primitive form a composed control embeds, the way
 * `empty-tortilla-calendar` is embedded by `empty-tortilla-date-picker`;
 * `empty-tortilla-date-time-picker` uses it for its whole time half. The
 * `input-wrapper`, `trigger`, `open-button`, `icon` and `panel` parts are not rendered in that
 * mode; everything else — columns, options, state, class props, keyboard
 * handling — is identical. The label itself renders as a bare `<span>` in this
 * mode (there's no `for`-able trigger to associate with) — instead it's given an
 * id and the `columns` div becomes a `role="group"` that points `aria-labelledby` back at
 * it, and `aria-describedby` at the helper and error text. Inline renders the `helper` and
 * `error` spans itself, after the columns, and only when there is a helper or an error to
 * show, so an embedded picker leaves no empty `helper` part behind (and a change to `invalid`
 * or `helperText` leaves the columns, and focus in them, where they are). The columns start
 * scrolled to the selection, and follow a `value` set from outside.
 *
 * ## Slots
 * - `label` — label content; falls back to the `label` prop. Composed via
 *   `empty-tortilla-label` (see its own doc comment) — only rendered when `label` is
 *   set or a `label`-slotted element is present in popover mode (additive,
 *   non-breaking); inline mode keeps the plain `label` prop only (see above).
 * - `icon` — a clock icon, inside the open button (which draws a chevron when the slot is empty)
 *
 * ## Styling
 * - **CSS**: target `[data-part="..."]` selectors
 * - Option states: `[data-part="option"][data-state~="selected"]`, `[data-state~="active"]`, `[data-state="disabled"]`, `[data-state="default"]` — a token list, matched with `~=`
 * - Column targeting: `[data-part="column"][data-column="hour|minute|second|period"]` (the options inside are the composed listbox's `[data-part="option"]`)
 *
 * The outer element (outer wrapper `<div>`) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="time-picker"]` or the `empty-tortilla-time-picker` tag.
 * @part input-wrapper - `<div>` wrapping the trigger input and the open button (the popover's anchor)
 * @part trigger - `<input>` that opens the time panel and accepts typed text
 * @part icon - `<span>` inside the open button for a clock icon (slot "icon")
 * @part footer - `<div>` at the end of the panel for the `footer` slot (a Done button that sets `open = false`, say); rendered only when the slot has content
 * @part segments - `inputMode="segmented"`: the `role="group"` of segments
 * @part segment - Each `role="spinbutton"` `<span>` (`data-type="hour|minute|second|dayPeriod"`, `data-state="empty|filled"`)
 * @part separator - The literal between segments (`aria-hidden`)
 * @part open-button - The `<button>` that opens the panel, named after it; holds the icon. A Tab stop in segmented mode; `tabindex="-1"` after the text input (reached by pointer or a screen reader's cursor)
 * @part panel - `<div role="dialog">` containing the spin columns (rendered by the composed popover)
 * @part columns - Flex container wrapping all spin columns (`role="group"` named by the label in inline and segmented modes)
 * @part column - Wrapper for a single spin column
 * @part column-label - `<span aria-hidden="true">` label above a column ("Hour", "Min", etc.), the name of its list by reference
 * @part column-list - The composed `empty-tortilla-listbox` host of a column; its `<ul role="listbox">` is one level deeper (`columnListClass` lands on that `<ul>`)
 * @part option - `<li role="option">` for each selectable value (rendered by the composed listbox)
 * @part helper - Helper-text `<span>` (the composed field's in popover mode; inline, rendered only with helper text)
 * @part error - Error-message `<span>` (role="alert"; the composed field's in popover mode)
 *
 * In popover mode the label, helper and error chrome is `empty-tortilla-field`, one level
 * deeper — its `control` part wraps the popover. Inline mode has no labelable control to tie a
 * `<label>` to, so it keeps its own `<span>` label (see above) and renders its own helper and
 * error spans, with the field's ids (`${id}-helper` / `${id}-error`).
 */
@Component({
  tag: 'empty-tortilla-time-picker',
  shadow: false,
  formAssociated: true,
})
export class EmptyTortillaTimePicker {
  @Element() host!: HTMLElement;

  private _generatedId?: string;
  /** The value the picker loaded with: the reset target when there is no `defaultValue`. */
  private _loaded?: string | null;

  /**
   * Rendered by a composing picker (`data-composed`, the date picker's time half): that
   * picker submits, validates and resets; this one takes no part in forms.
   */
  private get _composed(): boolean {
    return this.host.hasAttribute('data-composed');
  }

  private fc = formControl({
    name: () => (this._composed ? undefined : this.name),
    // An empty time submits "", as a native time input does.
    value: () => (this._composed ? null : (this.value ?? '')),
    anchor: () => this._anchor(),
    validity: () => {
      if (this._composed) return null;
      if (this.invalid) return { flags: { customError: true }, message: this.errorText };
      if (this.required && !this.value) {
        return { flags: { valueMissing: true }, message: this.requiredMessage };
      }
      return null;
    },
    disabled: () => this.isDisabled,
    readonly: () => !!this.readonly,
    restore: ([v]) => {
      this.value = normalizeTimeValue(v);
    },
  });

  /** The focusable element a blocked submit and an outside `<label>` reach. */
  private _anchor(): HTMLElement | null {
    return this.host.querySelector<HTMLElement>(
      '[data-part="trigger"], [data-part="segment"], [data-part="column"] [role="listbox"]',
    );
  }

  // ─── Props ───────────────────────────────────────────────────────────────────

  /** Visible label for the picker. */
  @Prop() label?: string;

  /**
   * The picker's name when it has no visible `label` (the trigger input's, the segment group's
   * or the inline columns'). A host `aria-label` moves here.
   */
  @Prop({ mutable: true }) ariaLabel: string | null = null;

  /** Ids of the elements that name the picker, in place of `label`. A host `aria-labelledby` moves here. */
  @Prop({ mutable: true }) ariaLabelledby?: string;

  /** Form field name: the time is submitted under it. Works as an attribute or a property. */
  @Prop() name?: string;

  /** Placeholder shown in the trigger when no time is selected. */
  @Prop() placeholder: string = 'Pick a time';

  /**
   * Accessible name of the popup panel (`role="dialog"`) and of the segmented open button
   * when there is no `label`; with a `label` it is combined with it through
   * `panelNameFormat`. (Unlike `date-picker`'s `panelLabel`, which replaces the whole name.)
   */
  @Prop() panelLabel: string = 'Pick a time';

  /**
   * The panel's and the open button's name when `label` is set: `{panel}` is `panelLabel`,
   * `{label}` the field's label — reorder them for your language.
   */
  @Prop() panelNameFormat: string = '{panel} — {label}';

  /**
   * Announced after a time is typed; `{value}` is the time as displayed. A pick in a column is
   * not announced: the column already says the option.
   */
  @Prop() selectedAnnouncement: string = 'Selected: {value}';

  /**
   * Announced when typed text could not be parsed and the previous value was restored;
   * `{text}` is what was typed.
   */
  @Prop() invalidInputAnnouncement: string =
    'Could not understand "{text}" — reverted to previous value';

  /** Heading of the hours column. */
  @Prop() hourLabel: string = 'Hour';

  /** Heading of the minutes column. */
  @Prop() minuteLabel: string = 'Min';

  /** Heading of the seconds column (`showSeconds`). */
  @Prop() secondLabel: string = 'Sec';

  /** Heading of the AM/PM column (`hourCycle="12"`). */
  @Prop() periodLabel: string = 'AM/PM';

  /**
   * `text` (default): one typeable input that parses what is typed on blur/Enter; a click,
   * Enter or ArrowDown on it opens the panel, and so does the `open-button` after it.
   * `segmented`: a group of `role="spinbutton"` segments — hour, minute (second, AM/PM) in the
   * locale's own order — that the arrows step and typed digits fill; the value commits as soon
   * as every segment is set. The panel opens from the `open-button` (or Enter on a segment).
   * Ignored when `inline`. Any other value behaves as `text`.
   */
  // Typed `string`, not a union: the type has to be identical to `HTMLElement.inputMode` in
  // lib.dom, or the element interface does not compile (TS2320). Only `segmented` is compared.
  @Prop() inputMode: string = 'text';

  /** Placeholder of an empty hour segment. */
  @Prop() hourPlaceholder: string = 'hh';

  /** Placeholder of an empty minute segment. */
  @Prop() minutePlaceholder: string = 'mm';

  /** Placeholder of an empty second segment. */
  @Prop() secondPlaceholder: string = 'ss';

  /** Placeholder of an empty AM/PM segment. */
  @Prop() periodPlaceholder: string = '--';

  /** Helper text shown below the trigger. */
  @Prop() helperText?: string;

  /** Error message shown when `invalid` is set. */
  @Prop() errorText?: string;

  /** The time as ISO "HH:mm" or "HH:mm:ss", or `null` for none. See the class doc. */
  @Prop({ mutable: true }) value?: string | null;

  /** The start value when `value` is unset, and what a form reset returns to. */
  @Prop() defaultValue?: string;

  /** Step size for minute options (e.g. 15 shows 0, 15, 30, 45). */
  @Prop() minuteStep: number = 1;

  /** Step size for second options. */
  @Prop() secondStep: number = 1;

  /** Whether to show a seconds column. */
  @Prop() showSeconds: boolean = false;

  /**
   * 12 = 12-hour format with AM/PM column; 24 = 24-hour format. Unset, the locale's own
   * clock (`en-US` 12, `de` 24).
   */
  @Prop() hourCycle?: 12 | 24;

  /** BCP 47 locale used for display formatting. Unset, the page's language (the closest `lang`). */
  @Prop() locale?: string;

  /** Whether the time panel is open. Ignored when `inline`. */
  @Prop({ mutable: true }) open: boolean = false;

  /** Whether the panel starts open when `open` is unset. Ignored when `inline`. */
  @Prop() defaultOpen?: boolean;

  /** Where the panel floats relative to the input wrapper. Ignored when `inline`. */
  @Prop() placement: Placement = 'bottom-start';

  /**
   * How the panel is positioned: `fixed` keeps it visible when the picker sits in a scrolling or
   * clipping container (a dialog body, a table cell). Ignored when `inline`.
   */
  @Prop() strategy: Strategy = 'absolute';

  /** The panel's `z-index`. Ignored when `inline`. */
  @Prop() zIndex?: number;

  /**
   * Renders the spin columns on their own, with no trigger and no popover — the
   * inline primitive behind a composed control, the way `empty-tortilla-calendar` is
   * for `empty-tortilla-date-picker`. `empty-tortilla-date-time-picker` embeds it
   * this way inside its own panel.
   */
  @Prop() inline: boolean = false;

  /** Disables the trigger button. */
  @Prop({ reflect: true }) disabled?: boolean;
  /**
   * Locks the value without switching the control off: it stays focusable, tabbable
   * and selectable, and is announced read-only rather than disabled. Inherited from
   * an ancestor `empty-tortilla-fieldset` with `readonly` set.
   */
  @Prop({ reflect: true }) readonly?: boolean;

  /** Marks the picker as invalid, showing the error message. */
  @Prop({ reflect: true }) invalid?: boolean;

  /**
   * An empty picker is invalid: the label's marker, `aria-required` on the trigger (each
   * segment when segmented), and the form will not submit.
   */
  @Prop({ reflect: true }) required?: boolean;

  /** The message of an empty required picker; the browser's own when unset. */
  @Prop() requiredMessage?: string;

  /** When `true`, sets `data-no-animation` on the panel so transitions can be skipped. */
  @Prop({ reflect: true }) disableAnimations?: boolean;

  // --- Class props ---
  /** CSS class(es) on the outer element. */
  @Prop() outerClass?: string;
  /** CSS class(es) on the label. */
  @Prop() labelClass?: string;
  /** CSS class(es) on the `input-wrapper` part. */
  @Prop() inputWrapperClass?: string;
  /** CSS class(es) on the `trigger` input. */
  @Prop() triggerClass?: string;
  /** CSS class(es) on the `icon` part. */
  @Prop() iconClass?: string;
  /** CSS class(es) on the segment group (`inputMode="segmented"`). */
  @Prop() segmentsClass?: string;
  /** CSS class(es) on each segment. */
  @Prop() segmentClass?: string;
  /** CSS class(es) on each separator between segments. */
  @Prop() separatorClass?: string;
  /** CSS class(es) on the `open-button` part, the button that opens the panel (both input modes). */
  @Prop() openButtonClass?: string;
  /** CSS class(es) on the `panel` part. */
  @Prop() panelClass?: string;
  /** CSS class(es) on the `columns` part. */
  @Prop() columnsClass?: string;
  /** CSS class(es) on each `column`. */
  @Prop() columnClass?: string;
  /** CSS class(es) on each `column-label`. */
  @Prop() columnLabelClass?: string;
  /** CSS class(es) on each column's list (the `<ul role="listbox">` inside `column-list`). */
  @Prop() columnListClass?: string;
  /** CSS class(es) on each `option`. */
  @Prop() optionClass?: string;
  /** CSS class(es) on the `helper` part. */
  @Prop() helperClass?: string;
  /** CSS class(es) on the `error` part. */
  @Prop() errorClass?: string;
  /** CSS class(es) on the panel footer (`footer` slot; rendered only when the slot has content). */
  @Prop() footerClass?: string;

  /**
   * How urgently a screen reader hears this component's announcements (the time just picked):
   * `'polite'` (default) waits for a pause, `'assertive'` interrupts, `'off'` says nothing.
   */
  @Prop() live: LiveMode = 'polite';

  /**
   * How urgently a screen reader hears the error message when it appears: `'polite'`
   * (default) waits for a pause, `'assertive'` interrupts, `'off'` says nothing.
   */
  @Prop() errorLive: LiveMode = 'polite';

  // ─── Events ──────────────────────────────────────────────────────────────────

  /**
   * The user changed the time: the ISO time "HH:mm" or "HH:mm:ss", or `null` when cleared.
   * Cancelable: `preventDefault()` restores the previous value.
   */
  @Event({ cancelable: true }) emptyTortillaTimePickerChange!: EventEmitter<string | null>;

  /**
   * The panel opened — by the user, `show()` or `open` set from script. Never at load
   * (`defaultOpen`).
   */
  @Event() emptyTortillaTimePickerOpen!: EventEmitter<void>;

  /** The panel closed — by the user, `hide()` or `open` set from script. */
  @Event() emptyTortillaTimePickerClose!: EventEmitter<void>;

  /**
   * Typed text could not be read as a time and was reverted: `{ text }` is what was typed. The
   * picker also shows and announces `invalidInputAnnouncement`.
   */
  @Event() emptyTortillaTimePickerInvalidInput!: EventEmitter<{ text: string }>;

  // ─── Methods ─────────────────────────────────────────────────────────────────

  /** Opens the panel (nothing when disabled or inline); fires `emptyTortillaTimePickerOpen`. */
  @Method()
  async show(): Promise<void> {
    if (this.isDisabled || this.inline) return;
    this.open = true;
  }

  /** Closes the panel; fires `emptyTortillaTimePickerClose`. */
  @Method()
  async hide(): Promise<void> {
    this.open = false;
  }

  // ─── State ───────────────────────────────────────────────────────────────────

  @State() private _hour: number | undefined;
  @State() private _minute: number | undefined;
  @State() private _second: number | undefined;
  @State() private _period: 'AM' | 'PM' | undefined;
  @State() private _announcement: string = '';

  /** Live text in the trigger input — mirrors the committed `value` when not editing. */
  @State() private _inputText: string = '';
  /** True while the trigger input has focus, so external `value` changes don't clobber typing. */
  @State() private _editing: boolean = false;
  /** True right after a blur/Enter commit that failed to parse — drives `aria-invalid`. */
  @State() private _inputInvalid: boolean = false;
  /** Why the typed text was refused, shown in the `error` part while `_inputInvalid` holds. */
  @State() private _inputError: string = '';

  private _panelJustOpened = false;
  // Set only when a mouse click on the trigger input is what opened the panel — the whole
  // point of a typable trigger is that focus stays there so the user can keep typing.
  // Keyboard activation (Enter while closed) leaves this unset, so opening that way still
  // moves focus into the columns, matching the old <button> trigger's keyboard behavior.
  private _suppressPanelFocusSteal = false;
  private _triggerEl?: HTMLInputElement;

  // ─── Segmented input ─────────────────────────────────────────────────────────

  private _segEditor = createSegmentEditor(this._segOwner());

  private _segOwner(): SegmentEditorOwner {
    return {
      getShape: () => this._segShape(),
      getState: () => this._segState(),
      setState: (patch, commit) => this._applySegmentPatch(patch, commit),
      getHourCycle: () => this._cycle,
      isReadonly: () => !!this.readonly,
      getLocale: () => this._locale,
      segmentEl: (type) =>
        this.host.querySelector<HTMLElement>(`[id="${this._generatedId}-seg-${type}"]`),
    };
  }

  private _segShape() {
    return localeSegmentShape(this._locale, {
      time: true,
      hourCycle: this._cycle,
      seconds: !!this.showSeconds,
    });
  }

  /** The locale in use: `locale`, else the page's language. */
  private get _locale(): string {
    return resolveLocale(this.host, this.locale);
  }

  /** The hour cycle in use: `hourCycle`, else the locale's own clock. */
  private get _cycle(): 12 | 24 {
    const set = Number(this.hourCycle);
    return set === 12 || set === 24 ? set : localeHourCycle(this._locale);
  }

  /** The column state already is the segment model. */
  private _segState(): SegmentState {
    return {
      hour: this._hour,
      minute: this._minute,
      second: this._second,
      dayPeriod: this._period,
    };
  }

  /** A segment changed: hold the part, and commit the moment the parts make a whole time. */
  private _applySegmentPatch(patch: SegmentState, commit: boolean) {
    if ('hour' in patch) this._hour = patch.hour;
    if ('minute' in patch) this._minute = patch.minute;
    if ('second' in patch) this._second = patch.second;
    if ('dayPeriod' in patch) this._period = patch.dayPeriod;
    this._setInputInvalid(false);
    // Mid-typing ("3" of "30"): shown, not yet committed.
    if (commit) this._assembleAndEmit();
  }

  /** Enter on a segment opens the panel (closed) or closes it (open), as on the text input. */
  private _handleSegmentKeyDown = (e: KeyboardEvent, type: SegmentType) => {
    if (!this._segEditor.handleKeyDown(e, type)) this._trigger.handleSegmentKeyDown(e);
  };

  /** The segment group (the open button is the shared trigger shell's). */
  private _renderSegments(
    id: string | undefined,
    state: string,
    describedBy: string | undefined,
    labelId: string | undefined,
  ) {
    return (
      <SegmentField
        shape={this._segShape()}
        state={this._segState()}
        locale={this._locale}
        hourCycle={this._cycle}
        labels={{
          day: '',
          month: '',
          year: '',
          hour: this.hourLabel ?? 'Hour',
          minute: this.minuteLabel ?? 'Min',
          second: this.secondLabel ?? 'Sec',
          dayPeriod: this.periodLabel ?? 'AM/PM',
        }}
        placeholders={{
          day: '',
          month: '',
          year: '',
          hour: this.hourPlaceholder ?? 'hh',
          minute: this.minutePlaceholder ?? 'mm',
          second: this.secondPlaceholder ?? 'ss',
          dayPeriod: this.periodPlaceholder ?? '--',
        }}
        idPrefix={`${id}-seg`}
        disabled={this.isDisabled}
        readonly={this.readonly}
        required={this.required}
        invalid={this.invalid || this._inputInvalid}
        labelledBy={labelId}
        label={this.label ?? this.ariaLabel ?? undefined}
        describedBy={describedBy}
        dataState={state}
        groupClass={this.segmentsClass}
        segmentClass={this.segmentClass}
        separatorClass={this.separatorClass}
        editor={this._segEditor}
        onKeyDown={this._handleSegmentKeyDown}
        onFocus={(type) => this._segEditor.handleFocus(type)}
        onBlur={(type) => this._segEditor.handleBlur(type)}
      />
    );
  }

  // ─── Lifecycle ───────────────────────────────────────────────────────────────

  connectedCallback() {
    this.fc.connect(this.host);
    // A same-value write (a controlled binding putting the old time back) re-syncs the display.
    watchHostWrites(this.host, ['value'], () => {
      this._parseValue();
      if (!this._editing) this._syncInputText();
    });
  }

  disconnectedCallback() {
    this.fc.disconnect();
    // reconnect: the waits last one opening (or one scroll); the next starts its own.
    this._stopPanelWaits();
    this._content.drop();
  }

  componentWillLoad() {
    this._generatedId = this._generatedId ?? uniqueId('empty-tortilla-time-picker');
    if (this._loaded === undefined) {
      if (this.value === undefined && this.defaultValue !== undefined) {
        this.value = this.defaultValue;
      }
      if (this.defaultOpen && !this.open && !this.inline) this.open = true;
      this._loaded = normalizeTimeValue(this.value);
    }
    this._normalizeValue();
    Object.assign(
      this,
      adoptHostAria(this.host, {
        ariaLabel: this.ariaLabel ?? undefined,
        ariaLabelledby: this.ariaLabelledby,
      }),
    );
    this._parseValue();
    this._syncInputText();
  }

  componentDidRender() {
    this._trigger.syncDom(this._triggerEl, this._inputText);
    // The anchor (the trigger, a segment or a column) exists only from the first render.
    this.fc.sync();
  }

  /** A value that is not a time (`25:00`, a typo) is no value, as on a native time input. */
  private _normalizeValue() {
    if (this.value === undefined) return;
    const normal = normalizeTimeValue(this.value);
    if (normal !== this.value) this.value = normal;
  }

  /** Back to `defaultValue` (else the loaded time); fires Change once if that is a change. */
  formResetCallback() {
    if (this._composed) return;
    const next = normalizeTimeValue(this.defaultValue ?? this._loaded);
    const changed = next !== (this.value ?? null);
    this._editing = false;
    this._setInputInvalid(false);
    this._announcement = '';
    this.value = next;
    this._parseValue();
    this._syncInputText();
    this.fc.sync();
    if (changed) this.emptyTortillaTimePickerChange.emit(next);
  }

  formStateRestoreCallback(state: unknown) {
    if (!this._composed) this.fc.restore(state);
  }

  componentDidLoad() {
    this._openEvents = true;
    // Inline, the columns are visible from the first render: no opening scrolls them, so
    // they start on the selection here.
    if (this.inline) this._scrollToSelection();
  }

  @Watch('value')
  onValueChange() {
    this._normalizeValue();
    this.fc.sync();
    this._parseValue();
    if (!this._editing) this._syncInputText();
    // A value set from outside (not a pick in the columns, which is in view already) moves
    // the inline columns to it.
    if (this.inline && !this._picking) this._scrollAfterRender = true;
  }

  /** Set while a column pick commits, so the value it sets does not scroll its own column. */
  private _picking = false;
  /** Inline: scroll the columns to the selection once the new value has rendered. */
  private _scrollAfterRender = false;

  @Watch('open')
  onOpenChange(isOpen: boolean) {
    if (isOpen) this._panelJustOpened = true;
    else this._stopPanelWaits();
    this._emitOpenState(isOpen);
  }

  @Watch('hourCycle')
  @Watch('locale')
  onCycleChange() {
    this._parseValue();
    if (!this._editing) this._syncInputText();
  }

  componentDidUpdate() {
    if (this._scrollAfterRender) {
      this._scrollAfterRender = false;
      this._scrollToSelection();
    }
    if (this._panelJustOpened && this.open) {
      this._panelJustOpened = false;
      // A pointer open keeps focus in the input (the whole point of a typeable trigger); a
      // keyboard open moves it into the first column. The scroll to the selection happens
      // either way.
      const stealFocus = !this._suppressPanelFocusSteal;
      this._suppressPanelFocusSteal = false;
      // At open time, not in the listbox: the panel is `hidden` until the popover opens, and
      // scrollIntoView on a hidden option is a no-op — the composed listboxes cannot know
      // when their panel becomes visible. This is the one scroll the owner has to do.
      this._scrollToSelection();
      // The first column's listbox takes focus; its cursor already sits on the selection.
      if (stealFocus) this._focusFirstColumn();
    }
  }

  /** Stops the wait for the columns to be laid out (see `_scrollToSelection`). */
  private _stopScrollWait?: () => void;
  /** Stops the wait for the first column to take focus (see `_focusFirstColumn`). */
  private _stopFocusWait?: () => void;

  /**
   * Centres each column on its selected option, scrolling that column only: `scrollIntoView`
   * would centre the option in the page too, moving the field the user just tapped
   * (`utils/scroll-within`). Done once every column shows the value this component gave it,
   * laid out: the columns' listboxes render after this component (in a panel that just opened
   * they are new, and cannot be measured until they are hydrated). The wait retries on each DOM
   * change, so the scroll lands before the frame that first paints them (`utils/when-ready`).
   */
  private _scrollToSelection() {
    this._stopScrollWait?.();
    this._stopScrollWait = whenReady(
      () => {
        if (!this.inline && !this.open) return true;
        const columns = Array.from(this.host.querySelectorAll('[data-part="column"]'));
        if (columns.length === 0 || !columns.every(columnSettled)) return false;
        this.host
          .querySelectorAll<HTMLElement>('[data-part="option"][data-state~="selected"]')
          .forEach((el) => centerInScrollBox(el, el.closest('[data-part="column"]')));
        return true;
      },
      { root: this.host },
    );
  }

  private _stopPanelWaits() {
    this._stopScrollWait?.();
    this._stopScrollWait = undefined;
    this._stopFocusWait?.();
    this._stopFocusWait = undefined;
  }

  // ─── Helpers ─────────────────────────────────────────────────────────────────

  /**
   * Focuses the first column's list as soon as it can take focus. The first column's listbox,
   * not the first `[role="listbox"]` in the panel: the columns are created when the panel opens
   * and each listbox renders its list a moment later, in any order, so straight after the
   * opening click the first list there may be the minutes'. An ArrowDown pressed that soon
   * waits for the hour list.
   */
  private _focusFirstColumn() {
    this._stopFocusWait?.();
    this._stopFocusWait = focusWhenReady(
      () =>
        this.open
          ? this.host
              .querySelector('[data-part="column"] empty-tortilla-listbox')
              ?.querySelector<HTMLElement>('[role="listbox"]')
          : false,
      { root: this.host },
    );
  }

  private _parseValue() {
    if (!this.value) {
      this._hour = undefined;
      this._minute = undefined;
      this._second = undefined;
      this._period = undefined;
      return;
    }
    const { hours, minutes, seconds } = parseISOTime(this.value);
    if (this._cycle === 12) {
      this._period = getPeriod(hours);
      this._hour = to12Hour(hours);
    } else {
      this._hour = hours;
      this._period = undefined;
    }
    this._minute = minutes;
    this._second = seconds;
  }

  /**
   * The columns (or segments) make a whole time: commit it. Not announced — the column's
   * listbox already says the option, and a spinbutton its value (each step would otherwise
   * be read twice).
   */
  private _assembleAndEmit() {
    if (this._hour === undefined || this._minute === undefined) return;
    let hours24: number;
    if (this._cycle === 12) {
      if (this._period === undefined) return;
      hours24 = to24Hour(this._hour, this._period);
    } else {
      hours24 = this._hour;
    }
    const val = this.showSeconds
      ? assembleISOTime(hours24, this._minute, this._second ?? 0)
      : assembleISOTime(hours24, this._minute);
    // A successful column-based selection always supersedes any stale invalid-typed-text
    // indicator — e.g. the user's blur (from clicking into the panel) may have just reverted
    // unparseable text right before this column click landed.
    this._setInputInvalid(false);
    this._commit(val);
  }

  /** A user edit: written, then the cancelable Change; a prevented one puts the old time back. */
  private _commit(next: string | null): boolean {
    const previous = this.value ?? null;
    if (next === previous) return true;
    this._picking = true;
    const stood = commitChange(
      this.emptyTortillaTimePickerChange,
      next,
      previous,
      (v) => {
        this.value = v;
      },
      () => this.fc.sync(),
    );
    this._picking = false;
    if (!stood) {
      this._parseValue();
      this._syncInputText();
    }
    return stood;
  }

  private _selectedText(val: string): string {
    return fillTemplate(this.selectedAnnouncement ?? 'Selected: {value}', {
      value: formatDisplayTime(val, this._locale, this._cycle),
    });
  }

  /** Marks (or clears) refused typed text, and the reason the `error` part shows for it. */
  private _setInputInvalid(invalid: boolean, reason = '') {
    this._inputInvalid = invalid;
    this._inputError = invalid ? reason : '';
  }

  /** The panel's name, and the segmented open button's: `panelLabel`, with the label if any. */
  private _dialogName(): string {
    const panel = this.panelLabel ?? 'Pick a time';
    return this.label
      ? fillTemplate(this.panelNameFormat ?? '{panel} — {label}', { panel, label: this.label })
      : panel;
  }

  /** Resync the trigger input's text from the committed `value` — skipped while editing. */
  private _syncInputText() {
    this._inputText = this.value
      ? formatDisplayTime(this.value, this._locale, this._cycle, this.showSeconds)
      : '';
  }

  /** Parse and commit whatever is currently typed, or revert if it doesn't parse. */
  private _commitInput() {
    if (this.isDisabled || this.readonly) {
      this._syncInputText();
      return;
    }
    const text = this._inputText.trim();
    // Emptied: the time is cleared (an empty optional picker is valid).
    if (text === '') {
      this._setInputInvalid(false);
      this._commit(null);
      this._syncInputText();
      return;
    }
    // The text this component wrote itself is the value already.
    const shown = this.value
      ? formatDisplayTime(this.value, this._locale, this._cycle, this.showSeconds).trim()
      : '';
    if (text === shown) {
      this._setInputInvalid(false);
      return;
    }
    const parsed = parseTypedTime(text, { hourCycle: this._cycle, locale: this._locale });
    if (parsed === null) {
      const reason = fillTemplate(
        this.invalidInputAnnouncement ??
          'Could not understand "{text}" — reverted to previous value',
        { text },
      );
      this._setInputInvalid(true, reason);
      // The same mistake twice is announced twice (utils/sr-status).
      this._announcement = nextAnnouncement(this._announcement, reason);
      this.emptyTortillaTimePickerInvalidInput.emit({ text });
      this._syncInputText();
      return;
    }
    this._setInputInvalid(false);
    const { hours, minutes, seconds } = parseISOTime(parsed);
    const val = this.showSeconds
      ? assembleISOTime(hours, minutes, seconds)
      : assembleISOTime(hours, minutes);
    if (val !== this.value && this._commit(val)) {
      this._announcement = nextAnnouncement(this._announcement, this._selectedText(val));
    }
    this._syncInputText();
  }

  private _getHours(): number[] {
    if (this._cycle === 12) return Array.from({ length: 12 }, (_, i) => i + 1);
    return Array.from({ length: 24 }, (_, i) => i);
  }

  private _getMinutes(): number[] {
    // `|| 1` before the clamp, not just `Math.max(1, …)`: a framework wrapper or a lit
    // binding that passes an explicit `undefined` clobbers the class-field default,
    // and `Math.max(1, undefined)` is NaN — `i += NaN` ends the loop after one pass, so the
    // minute column offered a single option and no time could be completed.
    const step = Math.max(1, this.minuteStep || 1);
    const result: number[] = [];
    for (let i = 0; i < 60; i += step) result.push(i);
    return result;
  }

  private _getSeconds(): number[] {
    // Same NaN trap as _getMinutes above.
    const step = Math.max(1, this.secondStep || 1);
    const result: number[] = [];
    for (let i = 0; i < 60; i += step) result.push(i);
    return result;
  }

  private _getState(): string {
    return controlState(
      {
        disabled: this.isDisabled,
        readonly: this.readonly,
        invalid: this.invalid || this._inputInvalid,
      },
      this.open ? 'open' : 'closed',
    );
  }

  /**
   * The panel's content is drawn while it is open, and while it closes with focus still inside
   * it: removed at the close, it took the focused element with it two frames before the popover
   * returned focus, and a screen reader announced the page in between
   * (`utils/closing-content.ts`).
   */
  private _content = createClosingContent({
    panel: () => this.host.querySelector('empty-tortilla-popover [data-part="panel"]'),
    update: () => forceUpdate(this.host),
  });

  /**
   * The typeable-trigger gestures (focus/click/type/blur/Enter, the popover relay, the DOM
   * sync) are `utils/typeable-trigger.ts`'s; this component supplies the state they drive and
   * `_commitInput`, which is the only part that knows what the text means.
   */
  private _trigger = createTypeableTrigger({
    isDisabled: () => this.isDisabled,
    isReadonly: () => !!this.readonly,
    isOpen: () => !!this.open,
    setOpen: (next) => this._setOpen(next),
    commit: () => this._commitInput(),
    revert: () => this._syncInputText(),
    setText: (text) => (this._inputText = text),
    setEditing: (editing) => (this._editing = editing),
    setInputInvalid: (invalid) => this._setInputInvalid(invalid),
    suppressPanelFocusSteal: () => (this._suppressPanelFocusSteal = true),
    focusPanel: () => this._focusFirstColumn(),
  });

  // The four column selectors below refuse while disabled: a panel that was already
  // open when the component was disabled would otherwise keep committing values from
  // clicks and arrow keys alike.
  private _selectHour = (h: number) => {
    if (this.isDisabled || this.readonly) return;
    this._hour = h;
    this._defaultPeriod();
    this._assembleAndEmit();
  };

  private _selectMinute = (m: number) => {
    if (this.isDisabled || this.readonly) return;
    this._minute = m;
    this._defaultPeriod();
    this._assembleAndEmit();
  };

  private _selectSecond = (s: number) => {
    if (this.isDisabled || this.readonly) return;
    this._second = s;
    this._defaultPeriod();
    this._assembleAndEmit();
  };

  /**
   * A 12-hour pick in the columns with no period yet: AM, shown selected in its column, so an
   * hour and a minute make a time (the period column changes it). Segments keep the period
   * empty until it is typed.
   */
  private _defaultPeriod() {
    if (this._cycle === 12 && this._period === undefined) this._period = 'AM';
  }

  private _selectPeriod = (p: 'AM' | 'PM') => {
    if (this.isDisabled || this.readonly) return;
    this._period = p;
    this._assembleAndEmit();
  };

  // ─── Listeners ───────────────────────────────────────────────────────────────

  /** Escape while open discards the typed text and closes (utils/typeable-trigger). */
  @Listen('keydown')
  handleKeyDown(event: KeyboardEvent) {
    this._trigger.handleEscape(event);
  }

  // ─── Open state ──────────────────────────────────────────────────────────────

  /**
   * The one place this component changes `open` itself (a click, Enter, a day picked, or the
   * composed popover's own outside click or Escape, through the relay). The `open` watcher fires
   * `emptyTortillaTimePickerOpen` / `…Close`, for these and for a write from script alike.
   */
  private _setOpen(next: boolean) {
    if (this.open === next) return;
    this.open = next;
  }

  /** Set once loaded: an `open` at load (`defaultOpen`, the attribute) fires nothing. */
  private _openEvents = false;

  /** Every open-state change after load fires Open or Close, once. */
  private _emitOpenState(isOpen: boolean) {
    if (!this._openEvents) return;
    if (isOpen) this.emptyTortillaTimePickerOpen.emit();
    else this.emptyTortillaTimePickerClose.emit();
  }

  // ─── Column renderer ──────────────────────────────────────────────────────────

  private _renderColumn<T extends number | string>(
    label: string,
    colName: string,
    options: T[],
    selected: T | undefined,
    onSelect: (val: T) => void,
    format: (v: T) => string,
  ) {
    const data = options.map((opt) => ({ value: String(opt), label: format(opt) }));
    const byValue = new Map(options.map((opt) => [String(opt), opt] as const));
    // The visible label names its column by reference, and is hidden as text: read as loose
    // text of the panel, the labels were the panel's own content ("Hour Min", which a reader
    // speaks for a dialog it enters), then each was read again as its list's name.
    const labelId = `${this._generatedId}-column-${colName}`;
    return (
      <div data-part="column" data-column={colName} class={this.columnClass}>
        <span
          data-part="column-label"
          id={labelId}
          class={this.columnLabelClass}
          aria-hidden="true"
        >
          {label}
        </span>
        <empty-tortilla-listbox
          data-part="column-list"
          // Structural, not visual: the composed listbox's host sits between the column and
          // its `<ul>` (where `columnListClass` lands). As a plain block it would grow to the
          // whole list and let the column overflow the panel; as a shrinkable flex column it
          // hands the column's height down, so `min-height: 0; flex: 1; overflow-y: auto` on
          // the `<ul>` — or on this host, for a stylesheet — makes the column scroll.
          style={{ display: 'flex', flexDirection: 'column', minHeight: '0', flex: '1 1 auto' }}
          options={data}
          value={selected !== undefined ? String(selected) : undefined}
          ariaLabelledby={labelId}
          disabled={this.isDisabled}
          readonly={this.readonly}
          outerClass={this.columnListClass}
          optionClass={this.optionClass}
          onEmptyTortillaListboxChange={(e: CustomEvent<string | string[]>) => {
            // The column's own event is stopped: this component emits the assembled time.
            e.stopPropagation();
            if (typeof e.detail !== 'string') return;
            const picked = byValue.get(e.detail);
            if (picked !== undefined) onSelect(picked);
          }}
        />
      </div>
    );
  }

  // ─── Render ───────────────────────────────────────────────────────────────────

  /**
   * Disabled by an ancestor `<fieldset disabled>` (or the form), rather than by the
   * `disabled` prop — kept out of that reflected prop on purpose, so re-enabling the
   * group releases the control again. Same pattern as empty-tortilla-text-field.
   */
  @State() private formDisabled = false;

  private get isDisabled(): boolean {
    return !!this.disabled || this.formDisabled;
  }

  formDisabledCallback(disabled: boolean) {
    this.formDisabled = disabled;
  }

  @Watch('disabled')
  @Watch('formDisabled')
  onDisabledChange() {
    if (this.isDisabled) this._setOpen(false);
    if (this.isDisabled) this._setInputInvalid(false);
  }

  /**
   * Option labels already formatted for `locale`: every keystroke re-renders the columns, and
   * one `formatNumber` (one `Intl.NumberFormat`) per option per render is ~150 formatters.
   */
  private _digitLabels?: { locale: string; pad: Map<number, string>; plain: Map<number, string> };

  private _digitLabel(n: number, locale: string, pad: boolean): string {
    if (this._digitLabels?.locale !== locale) {
      this._digitLabels = { locale, pad: new Map(), plain: new Map() };
    }
    const cache = pad ? this._digitLabels.pad : this._digitLabels.plain;
    let text = cache.get(n);
    if (text === undefined) {
      text = formatNumber(n, locale, { minimumIntegerDigits: pad ? 2 : 1, useGrouping: false });
      cache.set(n, text);
    }
    return text;
  }

  /** The spin columns themselves — shared by the inline and popover renders. */
  private _renderColumns() {
    // The locale's own digits, as the trigger and the segments show them.
    const locale = this._locale;
    const padTwo = (n: number) => this._digitLabel(n, locale, true);
    const plain = (n: number) => this._digitLabel(n, locale, false);
    const periods = localeDayPeriods(locale);
    return [
      this._renderColumn(
        this.hourLabel ?? 'Hour',
        'hour',
        this._getHours(),
        this._hour,
        this._selectHour,
        this._cycle === 12 ? plain : padTwo,
      ),
      this._renderColumn(
        this.minuteLabel ?? 'Min',
        'minute',
        this._getMinutes(),
        this._minute,
        this._selectMinute,
        padTwo,
      ),
      this.showSeconds &&
        this._renderColumn(
          this.secondLabel ?? 'Sec',
          'second',
          this._getSeconds(),
          this._second,
          this._selectSecond,
          padTwo,
        ),
      this._cycle === 12 &&
        this._renderColumn(
          this.periodLabel ?? 'AM/PM',
          'period',
          ['AM', 'PM'],
          this._period,
          this._selectPeriod,
          // The values stay AM/PM; the labels are the locale's (ja: 午前 / 午後).
          (v: string) => (v === 'PM' ? periods.pm : periods.am),
        ),
    ];
  }

  render() {
    const id = this._generatedId;
    const triggerId = `${id}-trigger`;
    const state = this._getState();
    // Refused typed text shows its reason in the error part, unless the consumer's own error
    // (`invalid`, or a slotted error) is there.
    const inputError =
      !this.invalid && this._inputInvalid && !hasSlotContent(this.host, 'error')
        ? this._inputError
        : '';
    const showError = !!this.invalid || !!inputError;

    const describedBy = describedByIds(triggerId, {
      helper: hasHelper(this.host, this.helperText),
      error: showError,
    });
    // No visible label: `ariaLabelledby`, else an outside `<label for="host-id">`.
    const outsideLabels =
      this.label || this.ariaLabel || hasSlotContent(this.host, 'label')
        ? undefined
        : this.fc.labelIds();
    const labelledBy = joinIds(
      this.ariaLabelledby,
      this.ariaLabelledby ? undefined : outsideLabels,
    );

    // Only meaningful in inline mode: the popover branch already associates its
    // trigger `<input>` with the label via `for`/`htmlFor`, so the columns there
    // need no separate reference. Inline has no trigger at all — the columns div
    // is the only thing a screen reader lands on, so it needs its own association.
    const segmented = !this.inline && this.inputMode === 'segmented';
    // Segmented: the group is named by reference (utils/typeable-trigger-shell), the `label`
    // slot as well as the prop; inline keeps the plain `label` prop only.
    const ownLabelId = this.inline
      ? this.label
        ? `${id}-label`
        : undefined
      : segmentedLabelId(this.host, id, segmented, this.label);
    const labelId = ownLabelId ?? labelledBy;

    // A group, so the name is allowed (a role-less <div> may not be named) and two inline
    // pickers (start / end) are told apart. Inline, the columns are the whole control, so they
    // are also described by the helper and error spans inline renders (`${id}-helper` /
    // `${id}-error`) —
    // a group even without a label, or that description would sit on a generic element.
    const panelOpen = this._content.shown(!!this.open);
    const columns = (
      <div
        data-part="columns"
        class={this.columnsClass}
        role={labelId || this.inline ? 'group' : undefined}
        aria-labelledby={labelId}
        aria-label={!labelId && this.inline ? (this.ariaLabel ?? undefined) : undefined}
        aria-describedby={
          this.inline
            ? describedByIds(id ?? '', {
                helper: hasHelper(this.host, this.helperText),
                error: showError,
              })
            : undefined
        }
      >
        {/* Popover mode: the columns (two to four listboxes of up to 60 options) exist only
            while the panel is open, and while it closes with focus still in them. */}
        {(this.inline || panelOpen) && this._renderColumns()}
      </div>
    );

    // Inline: the columns and nothing else — no trigger to open, no dialog to close,
    // no aria-modal, and no field: there is no single control for a `<label for>` to name —
    // the columns are a group, named through `aria-labelledby` by the span label rendered
    // here instead.
    if (this.inline) {
      // The helper and error spans are rendered here, after the columns, and only with
      // something to show. The composed field always rendered a helper span, empty or not, and a
      // composing picker's own `[data-part="helper"]` rule styled it (date-picker's time section
      // gained a gap under the columns that way). Putting the field in only when there was
      // something to show was worse: the label and columns then changed parent when `invalid` or
      // `helperText` changed, so Stencil rebuilt them, focus in a column fell to <body> and the
      // scroll positions reset. Here they always share one parent, and the spans come and go
      // after them. The ids are the field's convention (`${id}-helper` / `${id}-error`), which
      // `describedByIds` above points at.
      return (
        <div
          data-empty-tortilla-component-name="time-picker"
          data-state={state}
          class={this.outerClass}
        >
          {this.label && (
            <empty-tortilla-label
              as="span"
              labelId={ownLabelId}
              label={this.label}
              state={state}
              outerClass={this.labelClass}
            />
          )}
          {columns}
          {hasHelper(this.host, this.helperText) && (
            <span
              data-part="helper"
              data-state={state}
              class={this.helperClass}
              id={`${id}-helper`}
            >
              <slot name="helper">{this.helperText}</slot>
            </span>
          )}
          {showError && (
            <span
              data-part="error"
              data-state="invalid"
              class={this.errorClass}
              id={`${id}-error`}
              {...liveAttrs(this.errorLive, 'polite', { role: 'alert' })}
            >
              <slot name="error">{this.invalid ? this.errorText : inputError}</slot>
            </span>
          )}
        </div>
      );
    }

    const popoverId = `${id}-popover`;
    const popoverPanelId = `${popoverId}-panel`;

    return (
      <div
        data-empty-tortilla-component-name="time-picker"
        data-state={state}
        class={this.outerClass}
      >
        <empty-tortilla-field
          errorLive={this.errorLive}
          for={triggerId}
          label={this.label}
          hideLabel={segmented}
          required={this.required}
          invalid={showError}
          state={state}
          helperText={this.helperText}
          errorText={this.invalid ? this.errorText : inputError}
          labelClass={this.labelClass}
          helperClass={this.helperClass}
          errorClass={this.errorClass}
        >
          <TypeableTriggerLabel
            host={this.host}
            segmented={segmented}
            labelId={ownLabelId}
            label={this.label}
            required={this.required}
            state={state}
            labelClass={this.labelClass}
          />

          <empty-tortilla-popover
            openOn="manual"
            popoverId={popoverId}
            open={this.open}
            placement={this.placement ?? 'bottom-start'}
            strategy={this.strategy ?? 'absolute'}
            zIndex={this.zIndex}
            label={this._dialogName()}
            panelClass={this.panelClass}
            disableAnimations={this.disableAnimations}
            onEmptyTortillaPopoverOpen={this._trigger.relayPopoverOpen}
            onEmptyTortillaPopoverClose={this._trigger.relayPopoverClose}
          >
            <TypeableTriggerShell
              trigger={this._trigger}
              segmented={segmented}
              state={state}
              open={!!this.open}
              panelId={popoverPanelId}
              disabled={this.isDisabled}
              readonly={this.readonly}
              required={this.required}
              invalid={this.invalid || this._inputInvalid}
              triggerId={triggerId}
              text={this._inputText}
              placeholder={this.placeholder}
              describedBy={describedBy}
              ariaLabel={this.label ? undefined : this.ariaLabel}
              ariaLabelledby={labelledBy}
              inputRef={(el) => (this._triggerEl = el)}
              dialogName={this._dialogName()}
              hasIcon={hasSlotContent(this.host, 'icon')}
              inputWrapperClass={this.inputWrapperClass}
              triggerClass={this.triggerClass}
              iconClass={this.iconClass}
              openButtonClass={this.openButtonClass}
            >
              {segmented && this._renderSegments(id, state, describedBy, labelId)}
            </TypeableTriggerShell>

            {columns}
            {hasSlotContent(this.host, 'footer') && (
              <div data-part="footer" class={this.footerClass}>
                <slot name="footer" />
              </div>
            )}
          </empty-tortilla-popover>
          <slot name="helper" slot="helper" />
          <slot name="error" slot="error" />
        </empty-tortilla-field>

        <SrStatus text={this._announcement} live={this.live} />
      </div>
    );
  }
}
