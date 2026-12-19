import {
  Component,
  Element,
  Event,
  EventEmitter,
  Method,
  Prop,
  State,
  Watch,
  h,
} from '@stencil/core';
import {
  adoptHostAria,
  commitChange,
  controlState,
  formControl,
  watchHostWrites,
  type ControlValidity,
} from '../../../utils/form-control';
import { detachFromForm, relaySubmit, textValidity } from '../../../utils/composed-field';
import { formatNumber } from '../../../utils/number-format';
import { numberFormatter } from '../../../utils/intl';
import { resolveLocale } from '../../../utils/locale';
import { jsonProp } from '../../../utils/prop-value';
import { fillTemplate } from '../../../utils/format';
import { hasSlotContent } from '../../../utils/slots';
import { toAsciiDigits } from '../../../utils/digits';
import { lastOnStep, roundToPrecision } from '../../../utils/range-value';
import { hasModifier, isComposing } from '../../../utils/keys';
import { SrStatus, nextAnnouncement } from '../../../utils/sr-status';
import { type LiveMode } from '../../../utils/live';

type TextFieldEl = HTMLElement & {
  value?: string;
  getInputElement?: () => Promise<HTMLInputElement | HTMLTextAreaElement | null>;
};

/** What typed text reads as: a number, nothing yet (empty, a lone sign), or not a number. */
export type ParsedNumber = { kind: 'number'; value: number } | { kind: 'empty' } | { kind: 'bad' };

/** `v` when it is a finite number, else `null` — `value=""` arrives as `NaN`. */
function finiteOrNull(v: unknown): number | null {
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
}

/** `v` rounded to `digits` fraction digits without binary drift (1.005 → 1.01). */
function roundTo(v: number, digits: number): number {
  if (digits >= 15 || !Number.isFinite(v)) return v;
  if (/e/i.test(String(v))) return Number(v.toFixed(Math.min(100, digits)));
  const shifted = Math.round(Number(`${v}e${digits}`));
  return Number(`${shifted}e-${digits}`);
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * How long after a repeating hold's release a pointer click still counts as that release's own.
 * It follows at once; the margin covers a browser that delays a tap's click.
 */
const HOLD_CLICK_MS = 1000;

/**
 * `empty-tortilla-number-field` — headless number input with increment and
 * decrement buttons.
 *
 * ## Composition
 * The field itself — label, input, helper and error text, the
 * `aria-describedby`/`aria-invalid` wiring, focus state — is `empty-tortilla-text-field`,
 * rendered inside this component with the decrement and increment buttons slotted into its
 * `prefix` and `suffix` positions. This component owns what is numeric: formatting, parsing,
 * the range, stepping and rounding.
 *
 * ## Numbers in the reader's locale (the APG spinbutton)
 * A native `<input type="number">` shows Western digits with no grouping in every locale, so
 * the input is `type="text"` with `inputmode="decimal"` and `role="spinbutton"`
 * (`aria-valuenow`/`-valuemin`/`-valuemax`, `aria-valuetext` = the formatted value). The value
 * is shown through `Intl.NumberFormat` (`locale`, `numberFormat` — currency, percent, units;
 * `decimals` fixes the fraction digits) whenever the field is not being typed in. Typed text
 * is read back in the same locale: its digits (any numbering system), group and decimal
 * separators, a leading or trailing minus, accounting parentheses `($5.00)` as a negative,
 * and the format's own currency sign, percent sign or unit. A plain `.` or `,` that is
 * neither of the locale's separators is read as the decimal separator: it has no other
 * meaning there, and it is the key a keypad or a Latin keyboard offers (`1.5` in Arabic or
 * Persian, whose own mark is `٫`; `1.5` in French, which groups with a space). Where both are
 * the locale's own (English, German), each keeps its meaning.
 *
 * A group separator is one only where it groups: after one to three digits, with a full group
 * after it (three digits, or the locale's own sizes: Indian `12,34,567` reads too). `3.000,5`
 * is 3000.5 in German and `1,234.5` is 1234.5 in English; `3000.5` and `1.50` in German, `1,5`
 * in English, are the other convention's decimal mark and are refused, not read as 30 005,
 * 150 and 15. (`1.500` in German is 1500: that is what it means there.) While it is typed, a
 * last group still short of its digits is a number on its way (`1,0` towards `1,000`: no
 * value, no error); it is refused when the text is committed.
 *
 * Anything else — `1e3`, `1.2K`, `2026-01` — is not a number either. Text that is refused
 * stays in the field, its value is `null`, and it is invalid (`badInput`, `badInputMessage`)
 * until the text is fixed. A percent is the fraction
 * (`25%` is `0.25`). Compact, scientific and engineering `notation` are ignored: the field
 * always shows every digit it submits.
 *
 * The value is rounded to the digits the format shows (`decimals`, or the format's maximum
 * fraction digits; a percent keeps two more), so the number shown is the number submitted.
 *
 * The on-screen keyboard is `inputmode="decimal"` (`numeric` with `decimals={0}` and `min` ≥ 0).
 * Neither phone keypad has a minus key on every platform (the iPhone's never does), so set
 * `min={0}` where negatives are impossible, and `fieldInputMode="text"` where a negative must be
 * typed on a phone; the decrement button can always go below zero.
 *
 * ## Value and form
 * `value` is the current number, `null` when the field is empty. Typing updates it and fires
 * `emptyTortillaNumberFieldInput`; a value outside `min`/`max` is kept while typing (the field
 * is then `rangeUnderflow` / `rangeOverflow`) and brought into range when the text is
 * committed — leaving the field, or Enter — which fires `emptyTortillaNumberFieldChange`.
 * A step (keys or buttons) commits at once. Change is cancelable: `preventDefault()` puts the
 * previously committed number back. Writing `value` from script, even the number it already
 * holds, always updates the field and fires nothing. `defaultValue` is the start value and what
 * a form reset returns to (without one, the value the field loaded with).
 *
 * The host takes part in its form: it submits the plain number (`1234.5`) under `name` (an
 * empty field sends `""`), follows `form="id"`, resets, is restored by the browser, and is
 * disabled by a `<fieldset disabled>`. A read-only field is submitted but never invalid. Its
 * validity — `required` (`requiredMessage`), `invalid` (`errorText`), the range and
 * not-a-number checks above — is the host's (`checkValidity()`, `reportValidity()`,
 * `setCustomValidity()`, `validity`, `validationMessage`), reported against the input. A
 * `<label for>` pointing at the host names the input and focuses it. Enter fires
 * `emptyTortillaNumberFieldSubmit`, then submits the form unless that event was prevented.
 *
 * ## Keyboard and pointer
 * ArrowUp/ArrowDown step by `step` to the next value on the step grid, which starts at `min`
 * (at 0 without one), as a native number input does; Shift+Arrow and PageUp/PageDown by
 * `largeStep` (ten steps when unset); Home/End jump to `min`/`max` when they are set. A step
 * button steps on its click — the up-event, so a touch that turns into a page scroll, or a
 * press dragged off the button, changes nothing. Holding it down repeats the step (after
 * 400 ms, every 60 ms) until it is released; the click that ends a hold does not add one more,
 * by mouse or by finger.
 *
 * The field is one Tab stop, the input: the step buttons are out of the Tab order
 * (`tabindex="-1"`, as the APG spinbutton has them), since the arrow keys do what they do.
 * They stay buttons to a pointer, to a touch screen reader's swipe and to a desktop reader's
 * browse mode, and a click still leaves focus on the button.
 *
 * A step from a button is announced through a polite live region (`step-status`), with the
 * value as shown — focus stays on the button, so the spinbutton's own value is not read. At
 * `min`/`max` the button that cannot step is `aria-disabled="true"` (and
 * `data-state="disabled"`) rather than natively disabled: it keeps focus, so pressing
 * Increment up to the maximum does not drop focus to `<body>`.
 *
 * ## Slots
 * - `label` — label text; falls back to the `label` prop
 * - `helper` — helper text; falls back to the `helperText` prop
 * - `error` — error message; falls back to the `errorText` prop; shown when `invalid` is set
 * - `increment-icon` — icon inside the increment button (defaults to +)
 * - `decrement-icon` — icon inside the decrement button (defaults to −)
 *
 * ## Styling
 * - **Tailwind**: use `*Class` props
 * - **CSS**: target `[data-part="..."]` selectors — the composed text-field's own parts
 *   (`input-wrapper`, `prefix`, `input`, `suffix`, `helper`, `error`) live one level deeper
 *
 * The outer element (outer container `<div>`) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="number-field"]` or the `empty-tortilla-number-field` tag.
 * @part decrement-button - The decrement `<button>` (inside the text-field's `prefix` span)
 * @part increment-button - The increment `<button>` (inside the text-field's `suffix` span)
 * @part step-status - Visually hidden live region announcing the value after a button step
 *
 * The label is composed via `empty-tortilla-label` — its own parts (`start`/`end`/
 * `required-indicator`) live one level deeper, inside `empty-tortilla-number-field
 * empty-tortilla-label`.
 */
@Component({
  tag: 'empty-tortilla-number-field',
  shadow: false,
  formAssociated: true,
})
export class EmptyTortillaNumberField {
  @Element() host!: HTMLElement;

  /** The value the field loaded with: the reset target when there is no `defaultValue`. */
  private loadedValue?: number | null;
  /** The value as last committed (or when focus arrived): what a prevented Change restores. */
  private committed: number | null = null;
  /** Set around this component's own `value` writes, which are not outside writes. */
  private selfWrite = false;

  private fc = formControl({
    name: () => this.name,
    // An empty number field submits "", as a native one does.
    value: () => (this.current === null ? '' : String(this.current)),
    anchor: () => this.inputEl,
    validity: () => this.ownValidity(),
    disabled: () => this.isDisabled,
    readonly: () => !!this.readonly,
    restore: ([text]) => {
      const n = text === undefined || text === '' ? null : Number(text);
      this.typing = false;
      this.badInput = false;
      this.value = finiteOrNull(n);
      this.showValue();
    },
  });

  // --- Content ---

  /** Label text fallback. */
  @Prop() label?: string;

  /** Helper text. */
  @Prop() helperText?: string;

  /** Error message (shown when `invalid` is set). */
  @Prop() errorText?: string;

  /** Accessible label for the increment button. */
  @Prop({ mutable: true }) incrementLabel: string = 'Increment';

  /** Accessible label for the decrement button. */
  @Prop({ mutable: true }) decrementLabel: string = 'Decrement';

  // --- Value / constraints ---

  /**
   * The current number, `null` when empty. A user edit updates it; writing it always updates
   * the field, even with the number it already holds.
   */
  @Prop({ mutable: true }) value?: number | null;

  /** The start value when `value` is unset, and what a form reset returns to. */
  @Prop() defaultValue?: number | null;

  /** Minimum allowed value; also where the step grid starts. */
  @Prop() min?: number;

  /** Maximum allowed value. */
  @Prop() max?: number;

  /** Step amount for increment/decrement. */
  @Prop({ mutable: true }) step: number = 1;

  /** Step for Shift+Arrow and PageUp/PageDown; ten `step`s when unset. */
  @Prop() largeStep?: number;

  /** Number of fraction digits shown, and kept in the value (see the class doc). */
  @Prop() decimals?: number;

  /** BCP 47 locale for showing and reading the value; the closest `lang` when unset. */
  @Prop() locale?: string;

  /**
   * `Intl.NumberFormat` options for the shown value — `{ style: 'currency', currency: 'EUR' }`,
   * `{ style: 'percent' }` (the value is the fraction, `0.25` shows `25%`), `{ style: 'unit',
   * unit: 'kilogram' }`. `decimals`, when set, fixes the fraction digits on top of these. In
   * HTML: a JSON attribute, `number-format='{"style":"currency","currency":"EUR"}'`.
   */
  @Prop() numberFormat?: Intl.NumberFormatOptions | string;

  // --- State ---

  /** Marks the field as invalid. */
  @Prop({ reflect: true }) invalid?: boolean;

  /**
   * Locks the value without switching the control off: it stays focusable, tabbable
   * and selectable, and is announced read-only rather than disabled. Inherited from
   * an ancestor `empty-tortilla-fieldset` with `readonly` set.
   */
  @Prop({ reflect: true }) readonly?: boolean;

  /** Disables the field and both buttons. */
  @Prop({ reflect: true }) disabled?: boolean;

  /** Marks the field as required. */
  @Prop({ reflect: true }) required?: boolean;

  /** The message for an empty required field; the browser's own when unset. */
  @Prop() requiredMessage?: string;

  /** The message while the text is not a number. */
  @Prop() badInputMessage: string = 'Enter a number.';

  /** The message while a typed value is below `min`; `{min}` is the minimum as shown. */
  @Prop() rangeUnderflowMessage: string = 'Enter {min} or more.';

  /** The message while a typed value is above `max`; `{max}` is the maximum as shown. */
  @Prop() rangeOverflowMessage: string = 'Enter {max} or less.';

  // --- Config ---

  /** The name the value is submitted under. Works as an attribute or a property. */
  @Prop() name?: string;

  /**
   * Overrides the input's `inputmode` (`decimal`, or `numeric` with `decimals={0}` and
   * `min` ≥ 0). `'text'` brings up a keyboard with a minus key on every phone. Named
   * `fieldInputMode`, as on text-field and input-mask: `inputMode` is a non-optional
   * `HTMLElement` property.
   */
  @Prop() fieldInputMode?: string;

  // --- ARIA / ID ---

  /** Override the auto-generated input id. */
  @Prop() inputId?: string;

  /** Additional description element IDs. */
  @Prop() ariaDescribedby?: string;

  /**
   * Accessible name for the input when there is no visible label. Rendered on the input, not
   * on the host.
   */
  @Prop({ mutable: true }) ariaLabel: string | null = null;

  /** Id(s) of the element(s) that name the input. Rendered on the input. */
  @Prop({ mutable: true }) ariaLabelledby?: string;

  // --- Class props ---

  /** CSS class(es) on the outer `<div>`. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the `<label>`. */
  @Prop() labelClass?: string;

  /** CSS class(es) on the input wrapper `<div>`. */
  @Prop() inputWrapperClass?: string;

  /** CSS class(es) on the decrement `<button>`. */
  @Prop() decrementButtonClass?: string;

  /** CSS class(es) on the `<input>`. */
  @Prop() inputClass?: string;

  /** CSS class(es) on the increment `<button>`. */
  @Prop() incrementButtonClass?: string;

  /** CSS class(es) on the helper `<span>`. */
  @Prop() helperClass?: string;

  /** CSS class(es) on the error `<span>`. */
  @Prop() errorClass?: string;

  /**
   * How urgently a screen reader hears this component's announcements: `'polite'` (default)
   * waits for a pause, `'assertive'` interrupts, `'off'` says nothing.
   */
  @Prop() live: LiveMode = 'polite';

  /**
   * How urgently a screen reader hears the error message when it appears: `'polite'` (default) waits for a pause, `'assertive'` interrupts, `'off'` says nothing.
   */
  @Prop() errorLive: LiveMode = 'polite';

  // --- Events ---

  /** Fires while typing, whenever the typed number changes, with it (`null` when empty or not a number). */
  @Event() emptyTortillaNumberFieldInput!: EventEmitter<number | null>;

  /**
   * Fires when the user commits a number (leaving the field, Enter, a step), with it (`null`
   * when empty). Cancelable: `preventDefault()` restores the number committed before.
   */
  @Event({ cancelable: true }) emptyTortillaNumberFieldChange!: EventEmitter<number | null>;

  /**
   * Fires on Enter, with the committed number. The form is then submitted, unless this event
   * is prevented.
   */
  @Event({ cancelable: true }) emptyTortillaNumberFieldSubmit!: EventEmitter<number | null>;

  /** Fires when the input loses focus. */
  @Event() emptyTortillaNumberFieldBlur!: EventEmitter<FocusEvent>;

  /** Fires when the input gains focus. */
  @Event() emptyTortillaNumberFieldFocus!: EventEmitter<FocusEvent>;

  @State() private focused = false;

  /** The input's text: the formatted value, or what is being typed while focused. */
  @State() private text = '';

  /** The text is not a number (see the class doc). */
  @State() private badInput = false;

  /** Press-and-hold timers on a step button. */
  private holdTimer?: ReturnType<typeof setTimeout>;
  /** A press is down on a step button: from its `pointerdown` to its up, leave or cancel. */
  private pressing = false;
  /** The press that is down has repeated. */
  private repeated = false;
  /** When a repeating hold ended on its button: the pointer click that follows must not step again. */
  private heldAt = -Infinity;

  /** The last button-step announcement (`step-status`). */
  @State() private announcement = '';

  private fieldEl?: TextFieldEl;
  /** The composed text-field's input, resolved once through its `getInputElement()`. */
  private inputEl?: HTMLInputElement;

  private typing = false;

  connectedCallback() {
    this.fc.connect(this.host);
    // A same-value write (a binding putting the old number back) still reaches the input.
    watchHostWrites(this.host, ['value'], () => {
      if (this.selfWrite) return;
      this.typing = false;
      this.badInput = false;
      this.showValue();
    });
  }

  disconnectedCallback() {
    // reconnect: a hold starts with the next press; there is nothing to re-wire.
    this.stopHold();
    this.fc.disconnect();
  }

  componentWillLoad() {
    if (this.loadedValue === undefined) {
      if (this.value === undefined && this.defaultValue !== undefined) {
        this.value = finiteOrNull(this.defaultValue);
      }
      // Unset, `""` or not a number: no value, read as `null`.
      if (finiteOrNull(this.value) === null) this.value = null;
      this.loadedValue = this.current;
      this.committed = this.loadedValue;
    }
    if (this.step === undefined) this.step = 1;
    if (this.incrementLabel === undefined) this.incrementLabel = 'Increment';
    if (this.decrementLabel === undefined) this.decrementLabel = 'Decrement';
    Object.assign(
      this,
      adoptHostAria(this.host, {
        ariaLabel: this.ariaLabel ?? undefined,
        ariaLabelledby: this.ariaLabelledby,
      }),
    );
    this.text = this.format(this.current);
  }

  /** `value` as a number or `null` (never `undefined` or `NaN`). */
  private get current(): number | null {
    return finiteOrNull(this.value);
  }

  @Watch('value')
  onValueChange(next: unknown) {
    // `value=""` (or any non-number) is "no value", not NaN.
    if (next !== null && next !== undefined && finiteOrNull(next) === null) {
      this.write(null);
      return;
    }
    this.fc.sync();
    // Typing sets the value as it goes; the text the reader typed is left alone until commit.
    if (!this.typing) this.text = this.format(this.current);
  }

  @Watch('locale')
  @Watch('numberFormat')
  @Watch('decimals')
  onFormatChange() {
    if (!this.typing && !this.badInput) this.text = this.format(this.current);
  }

  @Watch('invalid')
  @Watch('errorText')
  @Watch('required')
  @Watch('requiredMessage')
  @Watch('min')
  @Watch('max')
  onValidityChange() {
    this.fc.sync();
  }

  /** This component's own write of `value` (not an outside write: no re-sync of the text). */
  private write(v: number | null) {
    this.selfWrite = true;
    try {
      this.value = v;
    } finally {
      this.selfWrite = false;
    }
  }

  /** Shows the value formatted, on the input too when the text state did not change. */
  private showValue() {
    this.text = this.format(this.current);
    if (this.fieldEl) this.fieldEl.value = this.text;
  }

  // --- Formatting and reading ---

  private get localeTag(): string {
    return resolveLocale(this.host, this.locale);
  }

  /** `numberFormat` with the notation forced to standard (see the class doc). */
  private baseOptions(): Intl.NumberFormatOptions {
    const given = jsonProp<Intl.NumberFormatOptions>(this.numberFormat) ?? {};
    const options = { ...given } as Intl.NumberFormatOptions & {
      notation?: string;
      compactDisplay?: string;
    };
    delete options.notation;
    delete options.compactDisplay;
    return options;
  }

  private formatOptions(): Intl.NumberFormatOptions {
    const options = this.baseOptions();
    if (this.decimals !== undefined && this.decimals !== null && this.decimals >= 0) {
      options.minimumFractionDigits = this.decimals;
      options.maximumFractionDigits = this.decimals;
    } else if (options.maximumFractionDigits === undefined && options.style !== 'currency') {
      // Intl rounds to three digits by default; a typed 1.23456 must not show as 1.235.
      options.maximumFractionDigits = 20;
    }
    return options;
  }

  private formatter(): Intl.NumberFormat {
    try {
      return numberFormatter(this.localeTag, this.formatOptions());
    } catch {
      return numberFormatter(this.localeTag);
    }
  }

  private format(value: number | null | undefined): string {
    if (value === null || value === undefined || !Number.isFinite(value)) return '';
    return formatNumber(value, this.localeTag, this.formatOptions());
  }

  /**
   * The value rounded to the digits the format shows: `decimals`, else the format's maximum
   * fraction digits. A percent shows the value ×100, so it keeps two digits more.
   */
  private round(val: number): number {
    let digits: number;
    try {
      digits = this.formatter().resolvedOptions().maximumFractionDigits ?? 20;
    } catch {
      return val;
    }
    if (this.baseOptions().style === 'percent') digits += 2;
    return roundTo(val, digits);
  }

  /**
   * Text in the field's locale back to a number (see the class doc for what is accepted).
   * `typing`: the text is still being typed, so a last group short of its digits is not an
   * error yet (`empty`, a number on its way); without it the same text is `bad`.
   */
  private parseText(raw: string, typing = false): ParsedNumber {
    const nf = this.formatter();
    // `formatToParts` is ES2018; the lib typings in use stop at ES2017 (see `formatBytes`).
    const toParts = (n: number) =>
      (
        nf as unknown as { formatToParts(n: number): { type: string; value: string }[] }
      ).formatToParts(n);
    const parts = [...toParts(-12345.6), ...toParts(12345.6)];
    const group = parts.find((p) => p.type === 'group')?.value;
    const decimal = parts.find((p) => p.type === 'decimal')?.value ?? '.';
    const minus = parts.find((p) => p.type === 'minusSign')?.value;
    const affixes = Array.from(
      new Set(
        parts
          .filter((p) => ['currency', 'percentSign', 'unit', 'literal'].includes(p.type))
          .map((p) => p.value.trim())
          .filter(Boolean),
      ),
    ).sort((a, b) => b.length - a.length);

    // Any numbering system's digits to ASCII first — Persian typed on an English page too.
    let text = toAsciiDigits(raw);
    const native = Array.from(formatNumber(9876543210, this.localeTag, { useGrouping: false }));
    if (native.join('') !== '9876543210' && native.length === 10) {
      native.forEach((d, i) => {
        text = text.split(d).join(String(9 - i));
      });
    }
    // Spaces (and a no-break space group separator typed as a plain one) carry nothing.
    const spaceGroup = !!group && /\s/.test(group);
    text = text.replace(/[\s\u00a0\u202f]/g, '');
    for (const affix of affixes) text = text.split(affix.replace(/\s/g, '')).join('');
    if (text === '') return { kind: 'empty' };

    let negative = false;
    if (text.startsWith('(') && text.endsWith(')')) {
      negative = true;
      text = text.slice(1, -1);
    }
    const signs = ['-', '−', ...(minus ? [minus] : [])];
    for (const sign of signs) {
      if (text.startsWith(sign)) {
        negative = !negative;
        text = text.slice(sign.length);
        break;
      }
      if (text.endsWith(sign)) {
        negative = !negative;
        text = text.slice(0, -sign.length);
        break;
      }
    }
    if (text.startsWith('+')) text = text.slice(1);
    // The decimal separator, and a plain `.` or `,` this locale gives no meaning to: it can
    // only be meant as one (class doc). Where both are the locale's own, nothing is added.
    const decimals = [decimal, ...['.', ','].filter((c) => c !== decimal && c !== group)];
    // A sign, a bracket or a separator on its own: a number on its way.
    if (text === '' || text === '(' || decimals.includes(text)) return { kind: 'empty' };

    const g = group && !spaceGroup ? escapeRegExp(group) : null;
    const d = `(?:${decimals.map(escapeRegExp).join('|')})`;
    let whole = '\\d+';
    let onItsWay: RegExp | undefined;
    if (g) {
      // A group separator only where it groups (class doc). The sizes are the locale's, read
      // off a long number: the last group (three everywhere) and the ones before it (two in
      // Indian grouping, 12,34,567). Dropped wherever it stood, the other convention's decimal
      // mark was read as one: `3000.5` in German was 30 005.
      const runs = toParts(123456789012)
        .filter((p) => p.type === 'integer')
        .map((p) => Array.from(p.value).length);
      const last = runs[runs.length - 1] || 3;
      const inner = runs.length > 2 ? runs[runs.length - 2] : last;
      const lead = `\\d{1,${Math.max(last, inner)}}`;
      const middle = inner === last ? `\\d{${last}}` : `(?:\\d{${inner}}|\\d{${last}})`;
      const start = `${lead}(?:${g}${middle})*${g}`;
      whole = `(?:${start}\\d{${last}}|\\d+)`;
      onItsWay = new RegExp(`^${start}\\d{0,${last - 1}}$`);
    }
    const re = new RegExp(`^(?:${whole}(?:${d}\\d*)?|${d}\\d+)$`);
    if (!re.test(text)) {
      // `1,` and `1,0` on the way to `1,000`: not an error until the text is committed.
      return typing && onItsWay?.test(text) ? { kind: 'empty' } : { kind: 'bad' };
    }
    if (g) text = text.split(group!).join('');
    for (const mark of decimals) text = text.split(mark).join('.');
    let n = parseFloat(text);
    if (!Number.isFinite(n)) return { kind: 'bad' };
    if (negative) n = -n;
    if (this.baseOptions().style === 'percent') n = n / 100;
    return { kind: 'number', value: n };
  }

  // --- Validity ---

  private ownValidity(): ControlValidity | undefined {
    if (this.invalid) return { flags: { customError: true }, message: this.errorText };
    if (this.badInput)
      return { flags: { badInput: true }, message: this.badInputMessage ?? 'Enter a number.' };
    const v = this.current;
    if (v !== null && this.min !== undefined && this.min !== null && v < this.min) {
      return {
        flags: { rangeUnderflow: true },
        message: fillTemplate(this.rangeUnderflowMessage ?? 'Enter {min} or more.', {
          min: this.format(this.min),
        }),
      };
    }
    if (v !== null && this.max !== undefined && this.max !== null && v > this.max) {
      return {
        flags: { rangeOverflow: true },
        message: fillTemplate(this.rangeOverflowMessage ?? 'Enter {max} or less.', {
          max: this.format(this.max),
        }),
      };
    }
    return textValidity({
      control: this.inputEl,
      value: v === null ? '' : String(v),
      required: this.required,
      requiredMessage: this.requiredMessage,
    });
  }

  /**
   * Back to `defaultValue` (else the loaded value). A reset is not an edit, but a bound model
   * must hear it: Change fires when the value changed, and cannot be prevented.
   */
  formResetCallback() {
    const next = finiteOrNull(this.defaultValue ?? this.loadedValue ?? null);
    const changed = next !== this.current;
    this.typing = false;
    this.badInput = false;
    this.write(next);
    this.committed = next;
    this.showValue();
    this.fc.sync();
    if (changed) this.emptyTortillaNumberFieldChange.emit(next);
  }

  formStateRestoreCallback(state: unknown) {
    this.fc.restore(state);
  }

  /**
   * Disabled by an ancestor `<fieldset disabled>` (or the form), rather than by the
   * `disabled` prop. Deliberately separate state: writing the form's disabled state
   * back into the reflected `disabled` prop would leave a `disabled` attribute on the
   * host that is indistinguishable from one the consumer set, and the platform then
   * never reports the change back — so re-enabling the group would leave the control
   * disabled forever. Read both through `isDisabled`.
   */
  @State() private formDisabled = false;

  private get isDisabled(): boolean {
    return !!this.disabled || this.formDisabled;
  }

  formDisabledCallback(disabled: boolean) {
    this.formDisabled = disabled;
  }

  /** Moves focus to the input. */
  @Method()
  async setFocus(): Promise<void> {
    this.inputEl?.focus();
  }

  private getState(): string {
    return controlState({
      disabled: this.isDisabled,
      readonly: this.readonly,
      invalid: this.invalid || this.badInput,
      focused: this.focused,
    });
  }

  private clamp(val: number): number {
    let result = val;
    if (this.min !== undefined && this.min !== null) result = Math.max(this.min, result);
    if (this.max !== undefined && this.max !== null) result = Math.min(this.max, result);
    return result;
  }

  private isAtMin(): boolean {
    const v = this.current;
    return this.min !== undefined && this.min !== null && v !== null && v <= this.min;
  }

  private isAtMax(): boolean {
    const v = this.current;
    return this.max !== undefined && this.max !== null && v !== null && v >= this.max;
  }

  /** A user commit of `next`: Input when it differs from the value, then a cancelable Change. */
  private commitValue(next: number | null) {
    const previous = this.committed;
    if (next !== this.current) {
      this.write(next);
      this.emptyTortillaNumberFieldInput.emit(next);
    }
    if (next !== previous) {
      commitChange(
        this.emptyTortillaNumberFieldChange,
        next,
        previous,
        (v) => this.write(v),
        () => this.fc.sync(),
      );
    }
    this.committed = this.current;
    this.showValue();
  }

  /** The typed text settles: into range, rounded, formatted — unless it is not a number. */
  private commitTyped() {
    if (!this.typing && !this.badInput) return;
    // What passed as a number on its way while it was typed (`1,5`) is judged as it stands.
    if (this.typing && !this.badInput && this.parseText(this.text).kind === 'bad') {
      this.badInput = true;
    }
    this.typing = false;
    if (this.badInput) {
      // The text stays as typed (and invalid); the value is already `null`.
      if (this.committed !== null) {
        commitChange(
          this.emptyTortillaNumberFieldChange,
          null,
          this.committed,
          (v) => {
            this.write(v);
            if (v !== null) {
              this.badInput = false;
              this.showValue();
            }
          },
          () => this.fc.sync(),
        );
        this.committed = this.current;
      }
      return;
    }
    const v = this.current;
    this.commitValue(v === null ? null : this.round(this.clamp(v)));
  }

  /**
   * The next value on the step grid (from `min`, else 0) in `dir`, `size` away — so from an
   * off-grid 3 with `min=1 step=5` ArrowUp gives 6, as a native `stepUp()` does — inside the
   * range, at the step's precision.
   */
  private stepTarget(dir: 1 | -1, size: number): number {
    const step = this.step > 0 ? this.step : 1;
    const base = this.min ?? 0;
    // From empty, as from 0 (then into range).
    const current = this.current ?? 0;
    const target = (current - base) / step + (dir * size) / step;
    let k = dir > 0 ? Math.floor(target + 1e-9) : Math.ceil(target - 1e-9);
    if (dir > 0 && base + k * step <= current) k++;
    if (dir < 0 && base + k * step >= current) k--;
    let next = roundToPrecision(base + k * step, step, base);
    if (this.max !== undefined && this.max !== null) {
      next = Math.min(next, this.min !== undefined ? lastOnStep(step, base, this.max) : this.max);
    }
    if (this.min !== undefined && this.min !== null) next = Math.max(next, this.min);
    return next;
  }

  /** Steps `size` in `dir` (a commit). */
  private stepBy(dir: 1 | -1, size: number) {
    // Inert rather than disabled while read-only — see the class doc.
    if (this.readonly || this.isDisabled) return;
    this.typing = false;
    this.badInput = false;
    this.commitValue(this.round(this.stepTarget(dir, size)));
  }

  private setTo(target: number) {
    if (this.readonly || this.isDisabled) return;
    this.typing = false;
    this.badInput = false;
    this.commitValue(this.round(target));
  }

  private get largeStepSize(): number {
    return this.largeStep ?? (this.step ?? 1) * 10;
  }

  private atBound(direction: 1 | -1): boolean {
    return direction > 0 ? this.isAtMax() : this.isAtMin();
  }

  /**
   * A step button's activation — a pointer click, Enter/Space, a screen reader's double-tap.
   * The click that ends a repeating hold (`detail` > 0: a pointer, right after the release) is
   * swallowed; one with `detail` 0 (keyboard, AT, `element.click()`) never is. At its bound
   * the button is inert.
   */
  private handleStepClick(direction: 1 | -1, e?: MouseEvent) {
    const endsHold = (e?.detail ?? 0) > 0 && Date.now() - this.heldAt < HOLD_CLICK_MS;
    this.heldAt = -Infinity;
    if (endsHold) return;
    if (this.atBound(direction)) return;
    this.stepBy(direction, this.step ?? 1);
    this.announce();
  }

  private handleIncrement = (e?: MouseEvent) => this.handleStepClick(1, e);

  private handleDecrement = (e?: MouseEvent) => this.handleStepClick(-1, e);

  /** The value as shown, for the live region — read once per button step or hold. */
  private announce() {
    if (this.readonly || this.isDisabled) return;
    this.announcement = nextAnnouncement(this.announcement, this.format(this.current));
  }

  /**
   * Press and hold: nothing on the down-event (the click steps), then a repeat after a pause
   * until released — so a touch that becomes a scroll, or a press dragged off, changes nothing.
   */
  private startHold(direction: 1 | -1, e: PointerEvent) {
    if (e.button !== 0) return;
    this.stopHold();
    this.pressing = true;
    this.repeated = false;
    this.heldAt = -Infinity;
    if (this.atBound(direction) || this.readonly || this.isDisabled) return;
    const repeat = () => {
      this.repeated = true;
      this.stepBy(direction, this.step ?? 1);
      if (!this.atBound(direction)) this.holdTimer = setTimeout(repeat, 60);
    };
    this.holdTimer = setTimeout(repeat, 400);
  }

  private stopHold = () => {
    if (this.holdTimer) clearTimeout(this.holdTimer);
    this.holdTimer = undefined;
  };

  /**
   * The press ended on the button. A hold that repeated is over and is said now, and the click
   * this release brings is not one more step. It is said here, not on that click: a phone may
   * send none after a long press.
   */
  private endHold = () => {
    this.stopHold();
    if (!this.pressing) return;
    this.pressing = false;
    if (!this.repeated) return;
    this.repeated = false;
    this.heldAt = Date.now();
    this.announce();
  };

  /**
   * The press left the button or was taken over (a scroll): no click follows. A finger also
   * "leaves" the button as it lifts, after its `pointerup`: that press has ended on the button
   * already, and its click is on the way (taking this for a leave let that click step once
   * more).
   */
  private cancelHold = () => {
    if (!this.pressing) return;
    this.pressing = false;
    this.stopHold();
    if (this.repeated) this.announce();
    this.repeated = false;
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    if ((e.target as HTMLElement).getAttribute('data-part') !== 'input') return;
    // The IME's while it composes (ArrowDown picks a candidate); Alt/Ctrl/Meta combinations are
    // the text field's or the browser's (Cmd+ArrowUp moves the caret to the start on macOS).
    if (isComposing(e) || hasModifier(e)) return;
    // Shift+Home / Shift+End select to the start / end of the text; only Shift+Arrow is ours.
    if (e.shiftKey && (e.key === 'Home' || e.key === 'End')) return;
    const step = this.step ?? 1;
    let handled = true;
    switch (e.key) {
      case 'ArrowUp':
        this.stepBy(1, e.shiftKey ? this.largeStepSize : step);
        break;
      case 'ArrowDown':
        this.stepBy(-1, e.shiftKey ? this.largeStepSize : step);
        break;
      case 'PageUp':
        this.stepBy(1, this.largeStepSize);
        break;
      case 'PageDown':
        this.stepBy(-1, this.largeStepSize);
        break;
      case 'Home':
        if (this.min !== undefined && this.min !== null) this.setTo(this.min);
        else handled = false;
        break;
      case 'End':
        if (this.max !== undefined && this.max !== null) this.setTo(this.max);
        else handled = false;
        break;
      default:
        handled = false;
    }
    if (handled) e.preventDefault();
  };

  // --- Composed text-field relay ---
  // Stopped at the child and re-emitted as this component's own, so a consumer never sees
  // the inner field's string-typed events alongside the numeric ones.

  private handleInnerInput = (e: CustomEvent<string>) => {
    e.stopPropagation();
    if (this.readonly) return;
    const raw = e.detail;
    this.typing = true;
    this.text = raw;
    const parsed = this.parseText(raw, true);
    this.badInput = parsed.kind === 'bad';
    // Kept as typed — not brought into range until the commit (see the class doc).
    const next = parsed.kind === 'number' ? parsed.value : null;
    if (next !== this.current) {
      this.write(next);
      this.emptyTortillaNumberFieldInput.emit(next);
    } else {
      this.fc.sync();
    }
  };

  private handleInnerChange = (e: CustomEvent<string>) => {
    e.stopPropagation();
    this.commitTyped();
  };

  private handleInnerSubmit = (e: CustomEvent<string>) => {
    this.commitTyped();
    relaySubmit(
      e,
      () => this.emptyTortillaNumberFieldSubmit.emit(this.current),
      () => this.fc.form(),
    );
  };

  private handleInnerFocus = (e: CustomEvent<FocusEvent>) => {
    e.stopPropagation();
    this.focused = true;
    this.committed = this.current;
    // The focused spinbutton reports its own value from here.
    this.announcement = '';
    this.emptyTortillaNumberFieldFocus.emit(e.detail);
  };

  private handleInnerBlur = (e: CustomEvent<FocusEvent>) => {
    e.stopPropagation();
    this.focused = false;
    // Whatever was typed settles into the formatted (in-range, rounded) value.
    this.commitTyped();
    this.emptyTortillaNumberFieldBlur.emit(e.detail);
  };

  /**
   * The text-field's `<input>` is resolved once, through the method it exposes for exactly
   * this (as input-mask does), rather than by a selector on every render.
   */
  componentDidLoad() {
    this.fieldEl?.getInputElement?.().then((input) => {
      this.inputEl = (input as HTMLInputElement | null) ?? undefined;
      this.syncControl();
      this.fc.sync();
    });
  }

  componentDidRender() {
    this.syncControl();
    this.fc.sync();
  }

  /**
   * The spinbutton semantics live on the composed text-field's input, which has no props for
   * them; written after every render so they always match the value.
   */
  private syncControl() {
    const input = this.inputEl;
    if (!input?.isConnected) return;
    input.setAttribute('role', 'spinbutton');
    const set = (name: string, v: number | string | null | undefined) =>
      v === undefined || v === null || v === ''
        ? input.removeAttribute(name)
        : input.setAttribute(name, String(v));
    set('aria-valuenow', this.current);
    set('aria-valuemin', this.min);
    set('aria-valuemax', this.max);
    set('aria-valuetext', this.badInput ? this.text : this.format(this.current));
    input.setAttribute('spellcheck', 'false');
  }

  render() {
    const state = this.getState();
    const noOwnName = !this.label && !hasSlotContent(this.host, 'label') && !this.ariaLabel;
    const showError = this.invalid || this.badInput;

    return (
      <div
        data-empty-tortilla-component-name="number-field"
        data-state={state}
        class={this.outerClass}
      >
        <empty-tortilla-text-field
          ref={(el) => {
            this.fieldEl = el as unknown as TextFieldEl | undefined;
            // The host is the form control; the composed field is in no form.
            detachFromForm(this.fieldEl);
          }}
          live={this.live}
          errorLive={this.errorLive}
          type="text"
          // A numeric keypad has no minus sign; only offered when negatives are impossible.
          // `fieldInputMode` overrides (see the class doc).
          fieldInputMode={
            this.fieldInputMode ||
            (this.decimals === 0 && (this.min ?? -1) >= 0 ? 'numeric' : 'decimal')
          }
          autocomplete="off"
          label={this.label}
          helperText={this.helperText}
          errorText={
            this.invalid || !this.badInput
              ? this.errorText
              : (this.badInputMessage ?? 'Enter a number.')
          }
          value={this.text}
          invalid={showError}
          disabled={this.isDisabled}
          readonly={this.readonly}
          required={this.required}
          inputId={this.inputId}
          ariaDescribedby={this.ariaDescribedby}
          ariaLabel={this.ariaLabel ?? undefined}
          ariaLabelledby={this.ariaLabelledby ?? (noOwnName ? this.fc.labelIds() : undefined)}
          labelClass={this.labelClass}
          inputWrapperClass={this.inputWrapperClass}
          inputClass={this.inputClass}
          helperClass={this.helperClass}
          errorClass={this.errorClass}
          onEmptyTortillaTextFieldInput={this.handleInnerInput}
          onEmptyTortillaTextFieldChange={this.handleInnerChange}
          onEmptyTortillaTextFieldSubmit={this.handleInnerSubmit}
          onEmptyTortillaTextFieldFocus={this.handleInnerFocus}
          onEmptyTortillaTextFieldBlur={this.handleInnerBlur}
          onKeyDown={this.handleKeyDown}
        >
          <slot name="label" slot="label" />
          <slot name="helper" slot="helper" />
          <slot name="error" slot="error" />

          <button
            slot="prefix"
            data-part="decrement-button"
            data-state={this.isDisabled || this.isAtMin() ? 'disabled' : state}
            class={this.decrementButtonClass}
            type="button"
            // Not a Tab stop: the input is the field's one, and its arrow keys step (class doc).
            tabindex={-1}
            // Natively disabled only with the field; at `min` inert but focusable (class doc).
            disabled={this.isDisabled}
            aria-disabled={!this.isDisabled && this.isAtMin() ? 'true' : undefined}
            aria-label={this.decrementLabel ?? 'Decrement'}
            onPointerDown={(e: PointerEvent) => this.startHold(-1, e)}
            onPointerUp={this.endHold}
            onPointerLeave={this.cancelHold}
            onPointerCancel={this.cancelHold}
            onClick={this.handleDecrement}
          >
            <slot name="decrement-icon">−</slot>
          </button>

          <button
            slot="suffix"
            data-part="increment-button"
            data-state={this.isDisabled || this.isAtMax() ? 'disabled' : state}
            class={this.incrementButtonClass}
            type="button"
            tabindex={-1}
            // Natively disabled only with the field; at `max` inert but focusable (class doc).
            disabled={this.isDisabled}
            aria-disabled={!this.isDisabled && this.isAtMax() ? 'true' : undefined}
            aria-label={this.incrementLabel ?? 'Increment'}
            onPointerDown={(e: PointerEvent) => this.startHold(1, e)}
            onPointerUp={this.endHold}
            onPointerLeave={this.cancelHold}
            onPointerCancel={this.cancelHold}
            onClick={this.handleIncrement}
          >
            <slot name="increment-icon">+</slot>
          </button>
        </empty-tortilla-text-field>
        <SrStatus live={this.live} part="step-status" text={this.announcement} />
      </div>
    );
  }
}
