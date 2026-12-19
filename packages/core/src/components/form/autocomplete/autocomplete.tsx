import { Component, Element, Event, EventEmitter, Prop, State, Watch, h } from '@stencil/core';
import type { SearchFilterMode } from '../../../utils/search-match';
import type { Placement, Strategy } from '../../../utils/floating';
import {
  NO_FORM,
  adoptHostAria,
  commitChange,
  formControl,
  watchHostWrites,
} from '../../../utils/form-control';
import { type LiveMode } from '../../../utils/live';
import type { CountTemplate } from '../../../utils/format';
import { hasSlotContent } from '../../../utils/slots';

interface ComboboxElement extends HTMLElement {
  value?: string | string[] | null;
  inputValue?: string;
}

/**
 * The composed combobox has no form owner (`form=""` matches no form): this host is the form
 * control, so the combobox is never submitted, validated or reset by a form on its own.
 */
const NO_FORM_OWNER = { form: NO_FORM };

/**
 * `empty-tortilla-autocomplete` — free-text input with filtered suggestions.
 *
 * The committed value is always whatever text is in the input, whether or not it matches a
 * suggestion. Suggestions are a pure assist — clicking one fills the input with its text,
 * but typing something that matches nothing and blurring away commits that arbitrary text
 * as-is (no revert, no "must pick one of these" constraint). Use `empty-tortilla-combobox`
 * instead when the value must be one of a fixed set of options.
 *
 * Implements WAI-ARIA APG's "Editable Combobox With List Autocomplete" pattern.
 *
 * ```html
 * <empty-tortilla-autocomplete label="City" .suggestions=${['Paris', 'Prague', 'Perth']}>
 * </empty-tortilla-autocomplete>
 * ```
 *
 * ## Composition
 * This is a preset: `empty-tortilla-combobox` with `allowCustomValue`, its `options` fed from
 * `suggestions` and no toggle button, as its own tag with free-text semantics. Every part —
 * `input-wrapper`, `input`, `listbox`, `option`, `helper`, `error` — is the combobox's, under
 * the same names. Its events are stopped here and re-emitted as this component's own:
 * `emptyTortillaComboboxInputChange` becomes `emptyTortillaAutocompleteInput` (the text), and
 * `emptyTortillaComboboxChange` becomes `emptyTortillaAutocompleteChange` (the committed text).
 * `placement`, `strategy` and `zIndex` pass to the combobox's popover.
 *
 * ## Value and form
 * `value` is the text in the input: typing writes it and fires `emptyTortillaAutocompleteInput`;
 * picking a suggestion, Enter or leaving the field commits it and fires
 * `emptyTortillaAutocompleteChange`, which is cancelable — `preventDefault()` puts the last
 * committed text back. Setting `value` from script fires nothing and always updates the input.
 * `defaultValue` is the start text when `value` is unset.
 *
 * The host submits the text under `name` (`""` when empty), follows `form="id"`, returns to
 * `defaultValue` (else the text it loaded with) on a form reset, is restored by the browser and
 * is disabled by a `<fieldset disabled>`. `required` makes an empty field invalid
 * (`valueMissing`, with `requiredMessage`), reported against the input; the host has
 * `checkValidity()`, `reportValidity()`, `setCustomValidity()`, `validity` and
 * `validationMessage`. Enter with no suggestion highlighted submits the form.
 *
 * ## Names
 * `label` (or the `label` slot) names the input; without one, `ariaLabel` (a host `aria-label`
 * moves to it) or `ariaLabelledby` does, then a `<label for>` pointing at the host.
 *
 * ## Announcements
 * The combobox's: once typing pauses, the number of suggestions (`resultsLabel`, "3 results");
 * a picked suggestion (`selectedAnnouncement`) a moment after the list closes, so it is read
 * after the screen reader presents the input again rather than dropped by it. Each is one
 * whole entry in a live region that is always there, which every reader reads the same way.
 *
 * ## Slots
 * - `label` — label text; falls back to the `label` prop
 * - `helper` — helper text below the input; falls back to the `helperText` prop
 * - `error` — error message; falls back to the `errorText` prop; only rendered when `invalid` is set
 *
 * ## Styling
 * - **Tailwind**: use `*Class` props
 * - **CSS**: target `[data-part="..."]` selectors
 * - **State CSS**: `[data-part="input"][data-state="invalid"]`, `[data-state="disabled"]`
 * - Option states: `[data-part="option"][data-state="active"]`
 *
 * The outer element (the host itself — its only child is the composed combobox) carries no
 * `data-part`; select it with `[data-empty-tortilla-component-name="autocomplete"]` or the
 * `empty-tortilla-autocomplete` tag.
 * @part input-wrapper - `<div>` wrapping the input
 * @part input - The `<input>` element, `role="combobox"`
 * @part listbox - `<ul role="listbox">` of filtered suggestions
 * @part option - `<li role="option">` for each suggestion
 * @part match - `<mark>` around the matched text of a suggestion (`highlightMatches`)
 * @part loading - Loading `<div>` (`loading`)
 * @part helper - Helper text `<span>`
 * @part error - Error message `<span>`
 */
@Component({
  tag: 'empty-tortilla-autocomplete',
  shadow: false,
  formAssociated: true,
})
export class EmptyTortillaAutocomplete {
  @Element() host!: HTMLElement;

  /** The text the field loaded with: the reset target when there is no `defaultValue`. */
  private loadedValue?: string;
  /** The text last committed (a Change that stood): what a rejected commit returns to. */
  private committed = '';

  private fc = formControl({
    name: () => this.name,
    value: () => this.value ?? '',
    anchor: () => this.host.querySelector<HTMLElement>('[data-part="input"]'),
    validity: () => {
      if (this.invalid) return { flags: { customError: true }, message: this.errorText };
      if (this.required && !this.value) {
        return {
          flags: { valueMissing: true },
          message: this.requiredMessage ?? 'Fill in this field',
        };
      }
      return undefined;
    },
    disabled: () => this.isDisabled,
    readonly: () => !!this.readonly,
    restore: ([v]) => {
      this.value = v ?? '';
    },
  });

  // --- Content ---

  /** Label text fallback (use `label` slot for rich content). */
  @Prop() label?: string;

  /** Helper text shown below the input. */
  @Prop() helperText?: string;

  /** Error message shown when `invalid` is set. */
  @Prop() errorText?: string;

  /** Placeholder text for the input. */
  @Prop() placeholder?: string;

  // --- Value ---

  /** The input's text, whatever it is. Typing writes it; setting it fires no event. */
  @Prop({ mutable: true }) value?: string;

  /** The start text when `value` is unset, and what a form reset returns to. */
  @Prop() defaultValue?: string;

  // --- Suggestions ---

  /** Candidate suggestion strings shown in the dropdown, filtered against the typed text. */
  @Prop() suggestions: string[] = [];

  /** One or more built-in match modes (OR-composed) — see `search-match.ts`'s own docs
   *  for the full list. Defaults to `'contains'`. */
  @Prop() filterMode: SearchFilterMode | SearchFilterMode[] = 'contains';

  /** Suggestions render only once the typed text reaches this length. Default `0`. */
  @Prop() minQueryLength?: number;

  /** Caps the number of suggestions shown, best-scored first. */
  @Prop() maxResults?: number;

  /** Suggestions are being fetched: the list is `aria-busy`, shows and announces `loadingText`. */
  @Prop() loading?: boolean;

  /** Shown in the open list while `loading`, and announced to assistive tech. */
  @Prop() loadingText: string = 'Loading…';

  /** Wrap the part of each suggestion the typed text matched in a `<mark>` (`match` part). */
  @Prop() highlightMatches?: boolean;

  /** Announced to assistive tech when a suggestion is chosen; `{label}` is its text. */
  @Prop() selectedAnnouncement: string = '{label} selected';

  /**
   * Announced once typing pauses: how many suggestions match (`{count}`, through `Intl` for
   * `locale`). One text, or one per plural form (`{ one, other, … }`; JSON in HTML). Set
   * `loading` while suggestions are fetched, and the count waits for them.
   */
  @Prop() resultsLabel: CountTemplate = { one: '{count} result', other: '{count} results' };

  /** BCP 47 locale for the numbers this component says; the closest `lang` when unset. */
  @Prop() locale?: string;

  // --- State ---

  /** Marks the field as invalid, showing the error slot/message. */
  @Prop({ reflect: true }) invalid?: boolean;

  /** Disables the input. */
  @Prop({ reflect: true }) disabled?: boolean;

  /** An empty field is invalid (`valueMissing`), and blocks its form's submit. */
  @Prop() required?: boolean;

  /** The validation message while `required` and empty. */
  @Prop() requiredMessage: string = 'Fill in this field';

  /** Makes the input read-only — suggestions never open. */
  @Prop({ reflect: true }) readonly?: boolean;

  // --- Input attributes ---

  /** The name the text submits under. Works as an attribute or a property. */
  @Prop() name?: string;

  /** `autocomplete` attribute forwarded to the native input. Defaults to `"off"` —
   *  this component provides its own suggestion UI, so the browser's native
   *  autofill dropdown would otherwise compete with it for the same keystrokes. */
  @Prop() autocomplete: string = 'off';

  // --- ARIA ---

  /** Overrides the auto-generated id used to link label and input. */
  @Prop() inputId?: string;

  /** Additional description element IDs (space-separated). */
  @Prop() ariaDescribedby?: string;

  /** Accessible name when there is no visible label. A host `aria-label` moves here. */
  @Prop({ mutable: true }) ariaLabel: string | null = null;

  /** Id(s) of the element(s) that name the input. A host `aria-labelledby` moves here. */
  @Prop({ mutable: true }) ariaLabelledby?: string;

  // --- Popup ---

  /** Where the suggestions open relative to the input. */
  @Prop() placement: Placement = 'bottom-start';

  /**
   * CSS positioning of the suggestions. `fixed` keeps them whole inside a scrolling, clipped or
   * transformed container (a dialog body).
   */
  @Prop() strategy: Strategy = 'absolute';

  /** An inline `z-index` for the suggestions, when they open inside a stacking context. */
  @Prop() zIndex?: number;

  // --- Class props (forwarded to the inner combobox) ---

  /** CSS class(es) on the outer `<div>`. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the `<label>`. */
  @Prop() labelClass?: string;

  /** CSS class(es) on the input wrapper `<div>`. */
  @Prop() inputWrapperClass?: string;

  /** CSS class(es) on the loading `<div>`. */
  @Prop() loadingClass?: string;

  /** CSS class(es) on each `<mark>` around matched text. */
  @Prop() matchClass?: string;

  /** CSS class(es) on the `<input>`. */
  @Prop() inputClass?: string;

  /** CSS class(es) on the floating panel (forwarded to combobox's `panelClass`). */
  @Prop() panelClass?: string;

  /** CSS class(es) on each option `<li>`. */
  @Prop() optionClass?: string;

  /** CSS class(es) on the helper `<span>`. */
  @Prop() helperClass?: string;

  /** CSS class(es) on the error `<span>`. */
  @Prop() errorClass?: string;

  /**
   * How urgently a screen reader hears this component's announcements (the result count, the option picked): `'polite'` (default) waits for a pause, `'assertive'` interrupts, `'off'` says nothing.
   */
  @Prop() live: LiveMode = 'polite';

  /**
   * How urgently a screen reader hears the error message when it appears: `'polite'` (default) waits for a pause, `'assertive'` interrupts, `'off'` says nothing.
   */
  @Prop() errorLive: LiveMode = 'polite';

  // --- Events ---

  /** Fires on every keystroke with the current input text. */
  @Event() emptyTortillaAutocompleteInput!: EventEmitter<string>;

  /**
   * Fires when the user commits the text — a suggestion is chosen, or the input is
   * blurred/Enter is pressed with no suggestion highlighted. Cancelable: `preventDefault()`
   * puts the last committed text back.
   */
  @Event({ cancelable: true }) emptyTortillaAutocompleteChange!: EventEmitter<string>;

  /** Fires when the input gains focus. */
  @Event() emptyTortillaAutocompleteFocus!: EventEmitter<FocusEvent>;

  /** Fires when the input loses focus. */
  @Event() emptyTortillaAutocompleteBlur!: EventEmitter<FocusEvent>;

  connectedCallback() {
    this.fc.connect(this.host);
    // A same-value write (a binding putting the old text back) still re-syncs the input.
    watchHostWrites(this.host, ['value'], () => this.syncCombobox());
  }

  disconnectedCallback() {
    this.fc.disconnect();
  }

  componentWillLoad() {
    if (this.loadedValue === undefined) {
      if ((this.value === undefined || this.value === null) && this.defaultValue !== undefined) {
        this.value = this.defaultValue;
      }
      this.loadedValue = this.value ?? '';
      this.committed = this.loadedValue;
    }
    Object.assign(
      this,
      adoptHostAria(this.host, {
        ariaLabel: this.ariaLabel ?? undefined,
        ariaLabelledby: this.ariaLabelledby,
      }),
    );
    // Root is the composed combobox, so the component name lives on the host — same
    // convention as alert-dialog.
    this.host.setAttribute('data-empty-tortilla-component-name', 'autocomplete');
  }

  componentDidRender() {
    this.fc.sync();
  }

  @Watch('value')
  onValueChange() {
    this.syncCombobox();
    this.fc.sync();
  }

  @Watch('invalid')
  @Watch('required')
  onValidityInputChange() {
    this.fc.sync();
  }

  /**
   * Pushes `value` into the composed combobox as both its value and its text. Written on the
   * element, not only rendered: a render that passes the text it passed last time is skipped,
   * and the input would go on showing what the user typed.
   */
  private syncCombobox() {
    const cb = this.host.querySelector<ComboboxElement>('empty-tortilla-combobox');
    if (!cb) return;
    const text = this.value ?? '';
    cb.value = text;
    cb.inputValue = text;
  }

  /**
   * Back to `defaultValue` (else the text the field loaded with). A reset is not an edit, but
   * a bound model must hear it: Change fires when the text changed, and cannot be prevented.
   */
  formResetCallback() {
    const next = this.defaultValue ?? this.loadedValue ?? '';
    const before = this.value ?? '';
    this.value = next;
    this.committed = next;
    this.syncCombobox();
    if (next !== before) this.emptyTortillaAutocompleteChange.emit(next);
  }

  formStateRestoreCallback(state: unknown) {
    this.fc.restore(state);
  }

  /**
   * Disabled by an ancestor `<fieldset disabled>` (or the form), rather than by the
   * `disabled` prop — kept out of that reflected prop, so re-enabling the group releases the
   * control again. Read both through `isDisabled`.
   */
  @State() private formDisabled = false;

  private get isDisabled(): boolean {
    return !!this.disabled || this.formDisabled;
  }

  formDisabledCallback(disabled: boolean) {
    this.formDisabled = disabled;
  }

  // Stopped at the child and re-emitted as this component's own, so a consumer only ever
  // hears free-text semantics: a string in, a string out.

  private handleInputChange = (e: CustomEvent<{ value: string }>) => {
    e.stopPropagation();
    this.value = e.detail.value;
    this.emptyTortillaAutocompleteInput.emit(e.detail.value);
  };

  private handleChange = (e: CustomEvent<string | string[] | null>) => {
    e.stopPropagation();
    const text = Array.isArray(e.detail) ? (e.detail[0] ?? '') : (e.detail ?? '');
    const stood = commitChange(
      this.emptyTortillaAutocompleteChange,
      text,
      this.committed,
      (v) => {
        this.value = v;
      },
      () => this.fc.sync(),
    );
    if (stood) this.committed = text;
    // Rejected: the combobox puts its own text back too.
    else e.preventDefault();
  };

  private handleFocus = (e: CustomEvent<FocusEvent>) => {
    e.stopPropagation();
    this.emptyTortillaAutocompleteFocus.emit(e.detail);
  };

  private handleBlur = (e: CustomEvent<FocusEvent>) => {
    e.stopPropagation();
    this.emptyTortillaAutocompleteBlur.emit(e.detail);
  };

  private stop = (e: Event) => e.stopPropagation();

  /**
   * Enter in the input with no suggestion highlighted submits this host's form, as Enter in a
   * text field does (the combobox inside has no form of its own). A pick prevents the key.
   */
  private handleKeyDown = (e: KeyboardEvent) => {
    if ((e.target as Element | null)?.getAttribute?.('data-part') !== 'input') return;
    this.fc.submitOnEnter(e, () => undefined);
  };

  render() {
    // Without a visible label of its own, a `<label for>` pointing at this host names the input.
    const ownName = !!this.label || !!this.ariaLabel || hasSlotContent(this.host, 'label');
    const labelledby = this.ariaLabelledby ?? (ownName ? undefined : this.fc.labelIds());
    return (
      <empty-tortilla-combobox
        {...NO_FORM_OWNER}
        live={this.live}
        errorLive={this.errorLive}
        allowCustomValue
        hideTriggerButton
        options={this.suggestions || []}
        filterMode={this.filterMode || 'contains'}
        minQueryLength={this.minQueryLength}
        maxResults={this.maxResults}
        loading={this.loading}
        loadingText={this.loadingText}
        selectedAnnouncement={this.selectedAnnouncement ?? '{label} selected'}
        resultsLabel={this.resultsLabel ?? { one: '{count} result', other: '{count} results' }}
        locale={this.locale}
        highlightMatches={this.highlightMatches}
        loadingClass={this.loadingClass}
        matchClass={this.matchClass}
        label={this.label}
        helperText={this.helperText}
        errorText={this.errorText}
        placeholder={this.placeholder}
        value={this.value}
        inputValue={this.value ?? ''}
        invalid={this.invalid}
        disabled={this.isDisabled}
        // The field's own validity is this host's; the combobox only shows the state.
        required={this.required}
        readonly={this.readonly}
        autocomplete={this.autocomplete ?? 'off'}
        inputId={this.inputId}
        ariaDescribedby={this.ariaDescribedby}
        ariaLabel={this.ariaLabel ?? undefined}
        ariaLabelledby={labelledby}
        placement={this.placement ?? 'bottom-start'}
        strategy={this.strategy ?? 'absolute'}
        zIndex={this.zIndex}
        outerClass={this.outerClass}
        labelClass={this.labelClass}
        inputWrapperClass={this.inputWrapperClass}
        inputClass={this.inputClass}
        panelClass={this.panelClass}
        optionClass={this.optionClass}
        helperClass={this.helperClass}
        errorClass={this.errorClass}
        onEmptyTortillaComboboxInputChange={this.handleInputChange}
        onEmptyTortillaComboboxChange={this.handleChange}
        onEmptyTortillaComboboxFocus={this.handleFocus}
        onEmptyTortillaComboboxBlur={this.handleBlur}
        onEmptyTortillaComboboxOpen={this.stop}
        onEmptyTortillaComboboxClose={this.stop}
        onKeyDown={this.handleKeyDown}
      >
        <slot name="label" slot="label" />
        <slot name="helper" slot="helper" />
        <slot name="error" slot="error" />
      </empty-tortilla-combobox>
    );
  }
}
