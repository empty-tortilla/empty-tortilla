import {
  AttrDeserialize,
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
import { hasSlotContent } from '../../../utils/slots';
import { formatCount, type CountTemplate } from '../../../utils/format';
import { formatNumber } from '../../../utils/number-format';
import { resolveLocale } from '../../../utils/locale';
import { adoptStrays, observeChildren } from '../../../utils/observe-children';
import { whileConnected } from '../../../utils/while-connected';
import { createSelectTrigger, SelectTrigger } from '../../../utils/select-trigger';
import { isTypeaheadKey } from '../../../utils/typeahead';
import type { Placement, Strategy } from '../../../utils/floating';
import type { ListboxHeading, ListboxOptionData } from '../listbox/listbox';
import { inOptionOrder } from '../listbox/option-order';
import {
  booleanAttribute,
  NO_FORM,
  adoptHostAria,
  commitChange,
  controlState,
  describedBy,
  formControl,
  hasHelper,
  watchHostWrites,
} from '../../../utils/form-control';
import { uniqueId } from '../../../utils/id';
import { type LiveMode } from '../../../utils/live';

/** A value of `empty-tortilla-select`: one value, an array with `multiple`, or none. */
export type SelectValue = string | string[] | null;

interface ListboxElement extends HTMLElement {
  value?: string | string[] | null;
}

/** The rows a closed select gives its listbox: one array, so a re-render is no new list. */
const NO_ROWS: Array<ListboxOptionData | ListboxHeading> = [];

/**
 * The page's option content in the default slot: `<option>`, `<optgroup>`, and the `<hr>` a
 * native select draws as a separator (the custom control keeps it with the others, unseen).
 */
const isOptionChild = (c: HTMLElement) =>
  !c.hasAttribute('slot') && /^(?:OPTION|OPTGROUP|HR)$/.test(c.tagName);

/**
 * `empty-tortilla-select` — headless select field with label, helper, and error support.
 *
 * Place `<option>` elements (or `<optgroup>`) in the default slot.
 *
 * ## Native and custom modes
 * By default the control is a native `<select>` — the platform's own popup, keyboard and
 * assistive-tech support, unstyleable as it is. Set `native={false}` for a custom control:
 * a trigger `<button aria-haspopup="listbox">` that opens an `empty-tortilla-popover`
 * holding an `empty-tortilla-listbox` built from the same `<option>` children. Arrow keys,
 * `Home`/`End`, type-ahead, Escape, outside-click dismissal and focus return all come from
 * those two components, `PageUp`/`PageDown` included (the first/last option). `multiple` always
 * uses the custom control (a multi-select listbox with a Select all / Deselect all row), since
 * that is a control the native element does not offer in a usable form; there `Delete`, on the
 * trigger or in the open list, clears the selection, and the Select all row is one target: a
 * press anywhere on it toggles, and leaves focus where it was. `native` and `multiple` can be
 * written after load: the control changes and keeps the options and the selection.
 *
 * The custom trigger is the APG select-only combobox (the same one `cascader` uses):
 * `ArrowDown`/`ArrowUp` open it, a letter opens it on the first matching option, and focus
 * leaving the control — Tab out of the list, a click on another field — closes the
 * panel, also when nothing after the select can take the focus. In single mode `Tab` and
 * `Shift+Tab` also commit the highlighted option and close the panel, as a native select does. Moving between the trigger and the list is not a blur:
 * `emptyTortillaSelectFocus`/`emptyTortillaSelectBlur` fire once per visit to the control.
 *
 * `show()` / `hide()`, `open` and `defaultOpen` open and close the custom panel from script;
 * `emptyTortillaSelectOpen` / `emptyTortillaSelectClose` fire on every open-state change after
 * load, whatever caused it (never for the state it loads in).
 * `placement`, `strategy` and `zIndex` pass to the composed popover: `strategy="fixed"` keeps
 * the panel whole inside a scrolling or clipped container. `virtualize` renders only the options
 * in view of a long list (give the list a height through `listboxClass`). The options are
 * rendered only while the panel is open.
 *
 * ## Value and form
 * `value` is a string in single mode and an array in `multiple` (in HTML a comma list), and
 * `null` when nothing is selected. A pick writes it and fires `emptyTortillaSelectChange` with
 * the new value; it is cancelable, and `preventDefault()` puts the old value back. Setting
 * `value` from script fires nothing and always updates the display. `defaultValue` is the
 * start value when `value` is unset; without either, the `<option selected>` children are.
 * With `multiple` the values run in option order, as a native `<select multiple>` lists its
 * selection, whatever order they were picked in: a pick, a reset, a restore, `defaultValue`,
 * the Change detail and the form entries all keep it.
 *
 * The host submits in both modes: one entry per selected value under `name`, in option order,
 * nothing when nothing is selected (or the placeholder is). It follows `form="id"`, returns to
 * `defaultValue` (else the value it loaded with) on a form reset, is restored by the browser
 * and is disabled by a `<fieldset disabled>`. `required` makes an empty select invalid
 * (`valueMissing`, with `requiredMessage`), reported against the `<select>` or the trigger;
 * the host has `checkValidity()`, `reportValidity()`, `setCustomValidity()`, `validity` and
 * `validationMessage`. A read-only select is submitted but never invalid.
 *
 * ## Names
 * `label` (or the `label` slot) is the visible name. Without one, `ariaLabel` (a host
 * `aria-label` moves to it) or `ariaLabelledby` names the control and its list, then a
 * `<label for>` pointing at the host, then the placeholder.
 *
 * ## Slots
 * - `label` — label text; falls back to the `label` prop
 * - `helper` — helper text; falls back to the `helperText` prop
 * - `error` — error message; falls back to the `errorText` prop; only shown when `invalid` is set
 * - (default) — `<option>` / `<optgroup>` elements
 *
 * ## Styling
 * - **Tailwind**: use `*Class` props
 * - **CSS**: target `[data-part="..."]` selectors
 * - **State CSS**: `[data-part="..."][data-state="invalid|disabled|readonly|focused|empty|selected"]`
 *
 * The outer element (outer container `<div>`) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="select"]` or the `empty-tortilla-select` tag.
 * @part select-wrapper - `<div>` wrapping the `<select>` (native mode)
 * @part select - The `<select>` element (native mode)
 * @part trigger-button - The trigger `<button>` (custom mode; `triggerButtonClass`; the composed popover's own `trigger` part wraps it)
 * @part trigger-label - Text span inside the trigger (custom mode)
 * @part chevron - Chevron `<svg>` inside the trigger (custom mode); carries `data-open` while the panel is open — rotate it yourself
 * @part panel - The floating panel (custom mode; rendered by the composed popover)
 * @part select-all-row - Select/deselect-all row (`multiple` only); the whole row toggles, so it can be drawn as one target
 * @part option - Each `<li role="option">` (custom mode; rendered by the composed listbox)
 * @part group - A row holding one `<optgroup>`'s heading and options (custom mode; rendered by the composed listbox)
 * @part group-label - The `<optgroup>` label `<span>` (custom mode; rendered by the composed listbox)
 * @part group-options - The `<ul role="group">` around an `<optgroup>`'s options, labelled by its heading (custom mode; rendered by the composed listbox)
 * @part helper - Helper text `<span>` (rendered by the composed field)
 * @part error - Error message `<span>` (rendered by the composed field)
 *
 * The label, helper and error chrome is `empty-tortilla-field`, one level deeper — its own
 * `control` part wraps the `<select>` (or the trigger and its popover), and the label's parts
 * (`start`/`end`/`required-indicator`) sit inside the field's nested `empty-tortilla-label`.
 * In custom mode the options are the composed `empty-tortilla-listbox`'s own data rows, one
 * level deeper again: `<li data-part="option" role="option">` (`optionClass`), with
 * `data-state` `selected` / `active` / `disabled` (`[data-state~="active"]`), grouped by
 * `<optgroup>` into its `group` / `group-label` / `group-options` parts — the same markup a
 * combobox's grouped list has.
 */
@Component({
  tag: 'empty-tortilla-select',
  shadow: false,
  formAssociated: true,
})
export class EmptyTortillaSelect {
  @Element() host!: HTMLElement;

  private _generatedId!: string;
  /** The value the select loaded with: the reset target when there is no `defaultValue`. */
  private loadedValue?: SelectValue;
  private selectEl?: HTMLSelectElement;

  private fc = formControl({
    name: () => this.name,
    value: () => this.selectedValues(),
    anchor: () =>
      this.isCustom
        ? this.host.querySelector<HTMLElement>('[data-part="trigger-button"]')
        : this.selectEl,
    validity: () => {
      if (this.invalid) return { flags: { customError: true }, message: this.errorText };
      if (this.required && this.isEmpty) {
        return {
          flags: { valueMissing: true },
          message: this.requiredMessage ?? 'Select an option',
        };
      }
      return undefined;
    },
    disabled: () => this.isDisabled,
    readonly: () => !!this.readonly,
    restore: (entries) => {
      this.value = this.multiple ? inOptionOrder(entries, this.options) : (entries[0] ?? null);
    },
  });

  // --- Content ---

  /** Label text fallback (use `label` slot for rich content). */
  @Prop() label?: string;

  /** Helper text shown below the select. */
  @Prop() helperText?: string;

  /** Error message shown when `invalid` is set. */
  @Prop() errorText?: string;

  /** Placeholder text. Single mode: first disabled option. Multiple mode: trigger label when nothing is selected. */
  @Prop() placeholder?: string;

  // --- State ---

  /**
   * The selected value: a string in single mode, an array in option order with `multiple` (in
   * HTML a comma list), `null` for none. A pick writes it; setting it fires no event. Unset, it
   * is seeded from `defaultValue`, then from the `<option selected>` children.
   */
  @Prop({ mutable: true }) value?: SelectValue;

  /**
   * The start value when `value` is unset, and what a form reset returns to. With `multiple`
   * it is taken in option order.
   */
  @Prop() defaultValue?: string | string[];

  /** Marks the field as invalid, showing the error slot/message. */
  @Prop({ reflect: true }) invalid?: boolean;

  /** Disables the select. */
  @Prop({ reflect: true }) disabled?: boolean;
  /**
   * Locks the value without switching the control off: it stays focusable, tabbable
   * and selectable, and is announced read-only rather than disabled. Inherited from
   * an ancestor `empty-tortilla-fieldset` with `readonly` set.
   */
  @Prop({ reflect: true }) readonly?: boolean;

  /** An empty select is invalid (`valueMissing`), and blocks its form's submit. */
  @Prop() required?: boolean;

  /** The validation message while `required` and nothing is selected. */
  @Prop() requiredMessage: string = 'Select an option';

  /** Enables multi-select mode (always the custom control). `value` is then an array. */
  @Prop() multiple: boolean = false;

  /**
   * `true` (the default) renders a native `<select>`; `false` renders the custom control —
   * trigger button, floating panel and listbox — that can actually be styled. See the class doc.
   * It can be changed after load: the options and the selection go over to the other control.
   */
  @Prop() native: boolean = true;

  /** `native="false"` turns it off, as on any other component (`booleanAttribute`). */
  @AttrDeserialize('native')
  readBooleanAttribute(value: string | null): boolean {
    return booleanAttribute(value);
  }

  /** Custom mode: whether the panel is open. */
  @Prop({ mutable: true }) open: boolean = false;

  /** Custom mode: the panel's open state at load, when `open` is not set. */
  @Prop() defaultOpen?: boolean;

  /** Custom mode: where the panel opens relative to the trigger. */
  @Prop() placement: Placement = 'bottom-start';

  /**
   * Custom mode: the panel's CSS positioning. `fixed` keeps it whole when the select sits in a
   * scrolling, clipped or transformed container (a dialog body, a table cell).
   */
  @Prop() strategy: Strategy = 'absolute';

  /** Custom mode: an inline `z-index` for the panel, when it opens inside a stacking context. */
  @Prop() zIndex?: number;

  /**
   * Custom mode: render only the options in view of the scrolling list (a long list of
   * countries or time zones). Give the list a height and `overflow: auto` through
   * `listboxClass`. `<optgroup>` groups are flat while it is on.
   */
  @Prop() virtualize: boolean = false;
  /** Custom mode, `multiple`: label of the select-all control while not everything is selected. */
  @Prop() selectAllLabel: string = 'Select all';

  /** Custom mode, `multiple`: label of the select-all control once everything is selected. */
  @Prop() deselectAllLabel: string = 'Deselect all';

  /** Custom mode, `multiple`: trigger text once every option is selected. */
  @Prop() allSelectedLabel: string = 'All selected';

  /**
   * Custom mode, `multiple`: trigger text for a partial selection. `{count}` and `{total}`
   * are replaced; one text per plural form is allowed (`{ one, other }`, JSON in HTML).
   */
  @Prop() selectedCountLabel: CountTemplate = '{count} of {total} selected';

  /** BCP 47 locale for the numbers this component shows; the page's own when unset. */
  @Prop() locale?: string;

  // --- Config ---

  /** The name the value submits under. Works as an attribute or a property. */
  @Prop() name?: string;

  /** Overrides the auto-generated id used to link label and select. */
  @Prop() inputId?: string;

  /** Additional description element IDs (space-separated). */
  @Prop() ariaDescribedby?: string;

  /**
   * Accessible name when there is no visible label; it names the list too. A host
   * `aria-label` moves here.
   */
  @Prop({ mutable: true }) ariaLabel: string | null = null;

  /** Id(s) of the element(s) that name the select. A host `aria-labelledby` moves here. */
  @Prop({ mutable: true }) ariaLabelledby?: string;

  /** `size` attribute on the `<select>` element (single mode only). */
  @Prop() size?: number;

  // --- Class props (shared) ---

  /** CSS class(es) on the outer `<div>`. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the `<label>`. */
  @Prop() labelClass?: string;

  /** CSS class(es) on the helper `<span>`. */
  @Prop() helperClass?: string;

  /** CSS class(es) on the error `<span>`. */
  @Prop() errorClass?: string;

  // --- Class props (single mode) ---

  /** CSS class(es) on the select wrapper `<div>`. */
  @Prop() selectWrapperClass?: string;

  /** CSS class(es) on the `<select>`. */
  @Prop() selectClass?: string;

  // --- Class props (custom mode) ---

  /** CSS class(es) on the trigger `<button>` (`trigger-button` part). */
  @Prop() triggerButtonClass?: string;

  /** CSS class(es) on the trigger label `<span>`. */
  @Prop() triggerLabelClass?: string;

  /** CSS class(es) on the chevron `<svg>`. */
  @Prop() chevronClass?: string;

  /** CSS class(es) on the floating panel. */
  @Prop() panelClass?: string;

  /** CSS class(es) on the composed listbox. */
  @Prop() listboxClass?: string;

  /** CSS class(es) on every option. */
  @Prop() optionClass?: string;

  /** CSS class(es) on each `<optgroup>` row (custom mode). */
  @Prop() groupClass?: string;

  /** CSS class(es) on each `<optgroup>` heading `<span>` (custom mode). */
  @Prop() groupLabelClass?: string;

  /** CSS class(es) on the select-all row container (`multiple` only). */
  @Prop() selectAllRowClass?: string;

  /** CSS class(es) on the select-all checkbox's input (`multiple` only). */
  @Prop() selectAllCheckboxClass?: string;

  /** CSS class(es) on the select-all checkbox's label (`multiple` only). */
  @Prop() selectAllLabelClass?: string;

  /** CSS class(es) on the select-all checkbox's field wrapper (`multiple` only). */
  @Prop() selectAllFieldClass?: string;

  /**
   * How urgently a screen reader hears the error message when it appears: `'polite'`
   * (default) waits for a pause, `'assertive'` interrupts, `'off'` says nothing.
   */
  @Prop() errorLive: LiveMode = 'polite';

  // --- Events ---

  /**
   * Fires when the user changes the selection, with the new `value` (a string, or the array in
   * `multiple`, in option order). Cancelable: `preventDefault()` puts the previous value back.
   */
  @Event({ cancelable: true }) emptyTortillaSelectChange!: EventEmitter<SelectValue>;

  /** Custom mode: the panel opened (a gesture, `open`, `show()`); never at load. */
  @Event() emptyTortillaSelectOpen!: EventEmitter<void>;

  /** Custom mode: the panel closed (a gesture, a pick, `open`, `hide()`). */
  @Event() emptyTortillaSelectClose!: EventEmitter<void>;

  /** Fires when the select gains focus. */
  @Event() emptyTortillaSelectFocus!: EventEmitter<FocusEvent>;

  /** Fires when the select loses focus. */
  @Event() emptyTortillaSelectBlur!: EventEmitter<FocusEvent>;

  @State() private focused = false;
  @State() private parsedOptions: Array<{
    value: string;
    label: string;
    disabled?: boolean;
    group?: string;
    selected?: boolean;
  }> = [];

  /**
   * The option observer; re-attached after a DOM move. Custom control: re-reads the options.
   * Native: an `<option>` appended to the host after load (an async list, a framework's
   * conditional child) is adopted into the `<select>`, which the slot polyfill only fills at
   * render.
   */
  private _wiring = whileConnected(() =>
    this.isCustom
      ? observeChildren(this.host, () => this.adoptCustomOptions(), {
          subtree: true,
          // `label` and `disabled` cover an <optgroup>'s too. `characterData`: a framework
          // updates an option's text node in place rather than replacing it.
          attributeFilter: ['value', 'disabled', 'label'],
          characterData: true,
        })
      : observeChildren(this.host, () => this.adoptNativeOptions()),
  );

  private adoptNativeOptions() {
    const moved = adoptStrays(this.host, this.selectEl, { accept: isOptionChild });
    // A `value` set before its option arrived selects it now.
    if (moved) this.componentDidRender();
  }

  /** The hidden `<span>` the custom control keeps the slotted `<option>`s in. */
  private optionsEl?: HTMLElement;

  /** Native control: the placeholder `<option>` this component draws itself. */
  private placeholderEl?: HTMLOptionElement;

  /**
   * Which control the render in hand draws (`undefined` before the first): the page's options
   * sit in its container, the `<select>` or the custom control's hidden `<span>`.
   */
  private drawnCustom?: boolean;

  /** The page's options on their way from one control to the other, in their order. */
  private released: Element[] = [];

  /**
   * `native` or `multiple` written after load changes the control, and the render that draws
   * the new one removes the old one whole, the page's `<option>`s inside it included: the
   * slot polyfill does not take slotted content out of an element that is itself slotted into
   * another component (here, the field), and the new control came up empty. So the options
   * leave first, back under the host, and `adoptOptions` puts them into the new control as
   * soon as it is drawn. The observer stands still meanwhile, or it would put them back.
   */
  private releaseOptions() {
    this._wiring.stop();
    const from = this.drawnCustom ? this.optionsEl : this.selectEl;
    this.released = Array.from(from?.children ?? []).filter(
      (child) => child !== this.placeholderEl && isOptionChild(child as HTMLElement),
    );
    for (const child of this.released) this.host.appendChild(child);
    // The custom control goes with what it held for its closing panel.
    if (this.drawnCustom) this.trigger.disconnect();
    // The control about to be drawn reads them from here: the native one never kept this
    // list current, and its own placeholder is still in the document.
    this.parseOptions();
  }

  /**
   * The other half of `releaseOptions`, once the new control is drawn: the options go into it
   * in the order they had (the slot polyfill may have placed some itself, out of order), then
   * the observer comes back.
   */
  private adoptOptions() {
    const into = this.drawnCustom ? this.optionsEl : this.selectEl;
    const released = this.released;
    this.released = [];
    if (into) {
      // Still the select's: not one the page took away meanwhile.
      for (const child of released) if (this.host.contains(child)) into.appendChild(child);
    }
    this.parseOptions();
    this._wiring.resume();
    // The native `<select>` has its options now: its selection can be set.
    this.syncControl();
    this.fc.sync();
  }

  /**
   * Custom control: a late `<option>` appended to the host joins the others at the end (the
   * slot polyfill would relocate it ahead of them at the next render), then the options are
   * read again.
   */
  private adoptCustomOptions() {
    adoptStrays(this.host, this.optionsEl, { accept: isOptionChild });
    this.parseOptions();
  }

  /** Custom control: `multiple`, or `native={false}`. */
  private get isCustom(): boolean {
    return !!this.multiple || this.native === false;
  }

  // --- Lifecycle ---

  connectedCallback() {
    this.fc.connect(this.host);
    // A same-value write (a binding putting the old value back) still re-syncs the control.
    watchHostWrites(this.host, ['value'], () => this.syncControl());
    // After a DOM move: the option observer comes back and the options are read again.
    if (this._wiring.resume()) {
      if (this.isCustom) this.adoptCustomOptions();
      else this.adoptNativeOptions();
    }
  }

  componentWillLoad() {
    this._generatedId = this._generatedId ?? uniqueId('empty-tortilla-select');
    // Before the first render, so the composed listbox sees its options when it loads —
    // it only re-reads them on DOM mutations after that.
    this.parseOptions();
    if (!this.loaded) {
      this.loaded = true;
      if ((this.value === undefined || this.value === null) && this.defaultValue !== undefined) {
        this.value = this.multiple
          ? this.ordered(this.defaultValue)
          : Array.isArray(this.defaultValue)
            ? [...this.defaultValue]
            : this.defaultValue;
      }
      this.seedFromSelectedOptions();
      this.loadedValue = Array.isArray(this.value) ? [...this.value] : (this.value ?? null);
      // `open` carries the class-field default `false`, so `defaultOpen` applies when set.
      if (this.defaultOpen && !this.open) this.open = true;
    }
    Object.assign(
      this,
      adoptHostAria(this.host, {
        ariaLabel: this.ariaLabel ?? undefined,
        ariaLabelledby: this.ariaLabelledby,
      }),
    );
  }

  private loaded = false;

  /**
   * No `value`: the `<option selected>` children are the initial selection, as they are for a
   * native `<select>` — every one with `multiple`, the last one otherwise. A native single
   * select without one shows its first enabled option (unless the placeholder stands in), and
   * that is its value too.
   */
  private seedFromSelectedOptions() {
    if (this.value !== undefined && this.value !== null) return;
    const picked = this.options.filter((o) => o.selected).map((o) => o.value);
    if (picked.length) {
      this.value = this.multiple ? picked : picked[picked.length - 1];
      return;
    }
    if (!this.isCustom && !this.placeholder && !(this.size && this.size > 1)) {
      const first = this.options.find((o) => !o.disabled);
      if (first) this.value = first.value;
    }
  }

  componentDidLoad() {
    this.parseOptions();
    this._wiring.start();
  }

  disconnectedCallback() {
    this.fc.disconnect();
    this._wiring.stop();
    // reconnect: the hold on a closing panel's content lasts one close; the next open starts
    // its own.
    this.trigger.disconnect();
  }

  // --- Public API ---

  /** Custom mode: opens the panel. */
  @Method()
  async show() {
    if (!this.isCustom || this.isDisabled || this.readonly) return;
    this.open = true;
  }

  /** Custom mode: closes the panel. */
  @Method()
  async hide() {
    this.open = false;
  }

  /** The slotted `<option>`s, as the data the custom control renders from. */
  private parseOptions() {
    // Attributes, not the `value`/`disabled` IDL properties: an option's value defaults to
    // its text per HTML, and mock-doc's <option> has neither property.
    // An option inside an `<optgroup>` keeps the group's label, and a disabled group disables it.
    const own = this.placeholderEl;
    const next = Array.from(this.host.querySelectorAll<HTMLOptionElement>('option'))
      // Not the native control's placeholder, which this component draws itself.
      .filter((o) => o !== own)
      .map((o) => {
        const label = o.textContent?.trim() ?? '';
        const group = o.parentElement?.tagName === 'OPTGROUP' ? o.parentElement : null;
        return {
          value: o.getAttribute('value') ?? label,
          label,
          disabled: o.hasAttribute('disabled') || !!group?.hasAttribute('disabled'),
          group: group ? (group.getAttribute('label') ?? '') : undefined,
          selected: o.hasAttribute('selected'),
        };
      });
    const prev = this.parsedOptions ?? [];
    const same =
      next.length === prev.length &&
      next.every(
        (o, i) =>
          o.value === prev[i].value &&
          o.label === prev[i].label &&
          o.disabled === prev[i].disabled &&
          o.group === prev[i].group,
      );
    if (!same) this.parsedOptions = next;
  }

  // Inline fallbacks, not initializers alone: newSpecPage()'s first pass renders before a
  // @State initializer is applied (the same gap as for a prop's default).
  private get options(): Array<{
    value: string;
    label: string;
    disabled?: boolean;
    group?: string;
    selected?: boolean;
  }> {
    return this.parsedOptions ?? [];
  }

  /**
   * `multiple`: a value (an array, or a comma list in HTML) as the list it selects, in option
   * order.
   */
  private ordered(v: string | string[]): string[] {
    const list = Array.isArray(v) ? v : String(v).split(',');
    return inOptionOrder(list.map((s) => String(s).trim()).filter(Boolean), this.options);
  }

  /**
   * The selected values as a list (a comma list in HTML; one value in single mode); with
   * `multiple` in option order, whatever order a script wrote them in.
   */
  private selectedValues(): string[] {
    const v = this.value;
    if (v === undefined || v === null) return [];
    if (this.multiple) return this.ordered(v);
    const one = Array.isArray(v) ? v[0] : v;
    return one === undefined || one === '' ? [] : [String(one)];
  }

  /** `multiple`: the selected values. */
  private get selected(): string[] {
    return this.selectedValues();
  }

  /** Single mode: the value as a string (`undefined` when nothing is selected). */
  private get singleValue(): string | undefined {
    return this.multiple ? undefined : this.selectedValues()[0];
  }

  /** Nothing is selected — the placeholder shows and `required` is unmet. */
  private get isEmpty(): boolean {
    return this.selectedValues().length === 0;
  }

  /** The form reads the new value (and its validity) at once, not after the next render. */
  @Watch('value')
  @Watch('multiple')
  @Watch('native')
  @Watch('invalid')
  @Watch('required')
  onFormStateChange() {
    this.fc.sync();
  }

  /** The value as it is now, in the shape of `value`. */
  private current(): SelectValue {
    const list = this.selectedValues();
    return this.multiple ? list : (list[0] ?? null);
  }

  /**
   * Pushes `value` onto the control: the native `<select>`'s selection, or the composed
   * listbox's. Both keep the user's pick on their own, so a rejected pick (a prevented Change,
   * a binding writing the old value back) would otherwise go on showing.
   */
  private syncControl() {
    if (!this.isCustom) {
      const value = this.singleValue ?? '';
      if (this.selectEl && this.selectEl.value !== value) this.selectEl.value = value;
      return;
    }
    const list = this.host.querySelector<ListboxElement>('empty-tortilla-listbox');
    if (!list) return;
    const want = this.multiple ? this.selected : (this.singleValue ?? null);
    const have = list.value;
    const same = Array.isArray(want)
      ? Array.isArray(have) && have.length === want.length && have.every((v, i) => v === want[i])
      : (have ?? null) === want;
    if (!same) list.value = Array.isArray(want) ? [...want] : want;
  }

  /**
   * Back to `defaultValue` (else the value the select loaded with). A reset is not an edit,
   * but a bound model must hear it: Change fires when the value changed, and cannot be
   * prevented.
   */
  formResetCallback() {
    const before = this.selectedValues();
    const next = this.defaultValue ?? this.loadedValue ?? null;
    this.value =
      this.multiple && next !== null ? this.ordered(next) : Array.isArray(next) ? [...next] : next;
    this.syncControl();
    const after = this.selectedValues();
    if (before.length === after.length && before.every((v, i) => v === after[i])) return;
    this.emptyTortillaSelectChange.emit(this.current());
  }

  formStateRestoreCallback(state: unknown) {
    this.fc.restore(state);
  }

  componentWillRender() {
    const custom = this.isCustom;
    if (this.drawnCustom !== undefined && this.drawnCustom !== custom) {
      // The control is about to change: see `releaseOptions`. The render follows within this
      // task, so the microtask finds the new control drawn. Not `componentDidRender`: that
      // waits for the composed children's own chunks, with the options loose in the page.
      this.releaseOptions();
      queueMicrotask(() => this.adoptOptions());
    }
    this.drawnCustom = custom;
  }

  componentDidRender() {
    this.syncControl();
    // The control (the validity anchor) exists only from the first render, and changes with
    // `native`.
    this.fc.sync();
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

  // An open custom panel has to close when the control is disabled — see the same guard in
  // combobox.
  @Watch('disabled')
  @Watch('formDisabled')
  onDisabledChange() {
    if (this.isDisabled) this.open = false;
    this.fc.sync();
  }

  // --- Helpers ---

  private resolvedId(): string {
    return this.inputId ?? this._generatedId;
  }

  private buildDescribedby(): string | undefined {
    return describedBy(this.resolvedId(), {
      helper: hasHelper(this.host, this.helperText),
      error: !!this.invalid,
      extra: this.ariaDescribedby,
    });
  }

  private getState(): string {
    return controlState({
      disabled: this.isDisabled,
      readonly: this.readonly,
      invalid: this.invalid,
      focused: this.focused,
    });
  }

  // --- Single-mode handlers ---

  private handleChange = (e: Event) => {
    // A native <select> commits on change; read-only puts the old value straight back.
    const select = e.target as HTMLSelectElement;
    if (this.readonly) {
      select.value = this.singleValue ?? '';
      return;
    }
    commitChange(
      this.emptyTortillaSelectChange,
      select.value === '' ? null : select.value,
      this.singleValue ?? null,
      (v) => {
        this.value = v;
        this.syncControl();
      },
      () => this.fc.sync(),
    );
  };

  private handleFocus = (e: FocusEvent) => {
    this.focused = true;
    this.emptyTortillaSelectFocus.emit(e);
  };

  private handleBlur = (e: FocusEvent) => {
    this.focused = false;
    this.emptyTortillaSelectBlur.emit(e);
  };

  // --- Custom-mode handlers ---

  /**
   * The focusable list itself — the listbox's inner `<ul role="listbox">`, which carries the
   * `tabindex`; its host element does not, so focusing the host was a no-op that left focus on
   * the trigger and the arrow keys dead.
   */
  private listbox(): HTMLElement | null {
    return this.host.querySelector<HTMLElement>('empty-tortilla-listbox [role="listbox"]');
  }

  /** A letter typed on the closed trigger, replayed on the list once it has focus. */
  private pendingTypeahead?: string;

  /**
   * The trigger, its open/close relay and focus tracking (`utils/select-trigger.tsx`). Every
   * open/close — trigger click, keyboard, outside click, Escape, focus leaving — lands in
   * `open` exactly once.
   */
  private trigger = createSelectTrigger({
    host: () => this.host,
    isDisabled: () => this.isDisabled,
    isReadonly: () => !!this.readonly,
    isOpen: () => this.open,
    setOpen: (open) => (this.open = open),
    // The listbox takes focus so the arrow keys walk the options; it seeds its own cursor
    // on the selected option.
    opened: () => {
      this.emptyTortillaSelectOpen.emit();
      requestAnimationFrame(() => {
        const list = this.listbox();
        list?.focus();
        const key = this.pendingTypeahead;
        this.pendingTypeahead = undefined;
        if (key && list)
          list.dispatchEvent(
            new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }),
          );
      });
    },
    closed: () => this.emptyTortillaSelectClose.emit(),
    focusEntered: (e) => {
      if (this.focused) return;
      this.focused = true;
      this.emptyTortillaSelectFocus.emit(e);
    },
    focusLeft: (e) => {
      if (!this.focused) return;
      this.focused = false;
      this.emptyTortillaSelectBlur.emit(e);
    },
  });

  private handleTriggerKeyDown = (e: KeyboardEvent) => {
    if (this.trigger.handleKeyDown(e)) return;
    if (this.isDisabled || this.readonly) return;
    if (e.key === 'Delete') {
      this.clearMultiple(e);
    } else if (!this.open && isTypeaheadKey(e)) {
      // The native select's closed-state type-ahead: open on the first match.
      e.preventDefault();
      this.pendingTypeahead = e.key;
      this.trigger.setOpen(true);
    }
  };

  /** `multiple`: `Delete` on the trigger or in the list clears the selection (as in Carbon). */
  private clearMultiple(e: KeyboardEvent) {
    if (!this.multiple || this.isDisabled || this.readonly || this.selected.length === 0) return;
    e.preventDefault();
    this.emitMultiChange([]);
  }

  /**
   * The composed listbox's own event, stopped here; this component emits its own. When that is
   * prevented, the listbox's is too, so the list puts its old selection back as well.
   */
  private handleListboxChange = (e: CustomEvent<string | string[]>) => {
    e.stopPropagation();
    if (this.isDisabled || this.readonly) {
      e.preventDefault();
      return;
    }
    const stood = Array.isArray(e.detail)
      ? this.emitMultiChange(e.detail)
      : this.commitSingle(e.detail);
    if (!stood) e.preventDefault();
  };

  private commitSingle(value: string): boolean {
    return commitChange(
      this.emptyTortillaSelectChange,
      value,
      this.singleValue ?? null,
      (v) => (this.value = v),
      () => this.fc.sync(),
    );
  }

  /**
   * Single mode, `Tab`: the highlighted option is taken, as a native select and the APG
   * select-only combobox take it; the panel then closes (`handleListboxKeyDown`).
   */
  private commitActiveOption() {
    if (this.isDisabled || this.readonly) return;
    const id = this.listbox()?.getAttribute('aria-activedescendant');
    if (!id) return;
    const option = Array.from(this.host.querySelectorAll<HTMLElement>('[data-part="option"]')).find(
      (el) => el.id === id,
    );
    if (!option || option.getAttribute('aria-disabled') === 'true') return;
    const value = option.getAttribute('data-value');
    if (value === null || value === this.singleValue) return;
    this.commitSingle(value);
  }

  /** Single custom mode: a click or Enter/Space on an option commits and closes. */
  private handleListboxKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Delete') {
      this.clearMultiple(e);
      return;
    }
    if (this.multiple) return;
    if (e.key === 'Tab') {
      this.commitActiveOption();
      // Close once the browser has moved focus. Tab lands on another field, where the
      // focusout close covers it; Shift+Tab lands on the trigger, inside the control, where
      // nothing else would close the panel.
      requestAnimationFrame(() => this.trigger.setOpen(false));
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      // Let the listbox commit the active option first, then close.
      requestAnimationFrame(() => this.trigger.setOpen(false));
    }
  };

  private handleListboxClick = (e: MouseEvent) => {
    if (this.multiple) return;
    const option = (e.target as HTMLElement).closest('[role="option"]');
    if (!option || option.getAttribute('aria-disabled') === 'true') return;
    requestAnimationFrame(() => this.trigger.setOpen(false));
  };

  private toggleAll = (e: CustomEvent<boolean>) => {
    e.stopPropagation();
    if (this.isDisabled || this.readonly) return;
    const enabled = this.options.filter((o) => !o.disabled);
    const allChecked = enabled.length > 0 && this.selected.length === enabled.length;
    // A user toggle always flips the box; an event that reports the state already shown is the
    // checkbox's own form reset (it is form-associated too), not a click — ignoring it is what
    // stops form.reset() from selecting every option.
    if (e.detail === allChecked) return;
    this.emitMultiChange(allChecked ? [] : enabled.map((o) => o.value));
  };

  /**
   * The Select all row is one target: a press anywhere on it toggles, not only on the box and
   * its label. A stylesheet draws the row as the thing to press (a hover fill, a pointer), and
   * a press on the rest of it did nothing but take focus off the list, to `<body>`: the arrow
   * keys were dead until the list was clicked again. So that press moves no focus, and its
   * click is passed to the box, which toggles as it does for its own (read-only and disabled
   * included). A press on the box or its label is theirs already.
   */
  private selectAllBox(e: MouseEvent): HTMLInputElement | null {
    const row = e.currentTarget as HTMLElement;
    const target = e.target as Element | null;
    if (target?.closest?.('input, label')) return null;
    return row.querySelector<HTMLInputElement>('input[type="checkbox"]');
  }

  private handleSelectAllRowMouseDown = (e: MouseEvent) => {
    if (this.selectAllBox(e)) e.preventDefault();
  };

  private handleSelectAllRowClick = (e: MouseEvent) => {
    this.selectAllBox(e)?.click();
  };

  /** `multiple`: a user change of the selection, in option order, through the cancelable Change. */
  private emitMultiChange(values: string[]): boolean {
    return commitChange(
      this.emptyTortillaSelectChange,
      inOptionOrder(values, this.options),
      this.selected,
      (v) => (this.value = v),
      () => this.fc.sync(),
    );
  }

  /**
   * The listbox's data rows: an `<optgroup>`'s options after a wrapping heading that counts
   * them, so a loose `<option>` after the group stays outside it. Rebuilt only when the
   * options or the group class hooks change — a new array re-reads the listbox's options.
   */
  private rowsCache?: {
    options: unknown;
    groupClass?: string;
    groupLabelClass?: string;
    rows: Array<ListboxOptionData | ListboxHeading>;
  };

  private listboxRows(): Array<ListboxOptionData | ListboxHeading> {
    const options = this.options;
    const c = this.rowsCache;
    if (
      c &&
      c.options === options &&
      c.groupClass === this.groupClass &&
      c.groupLabelClass === this.groupLabelClass
    )
      return c.rows;
    const rows: Array<ListboxOptionData | ListboxHeading> = [];
    let heading: ListboxHeading | null = null;
    let current: string | undefined;
    for (const opt of options) {
      if (opt.group !== current) {
        current = opt.group;
        heading =
          opt.group === undefined
            ? null
            : {
                heading: opt.group,
                wrap: true,
                count: 0,
                class: this.groupClass,
                labelClass: this.groupLabelClass,
              };
        if (heading) rows.push(heading);
      }
      if (heading) heading.count = (heading.count ?? 0) + 1;
      rows.push({ value: opt.value, label: opt.label, disabled: opt.disabled });
    }
    this.rowsCache = {
      options,
      groupClass: this.groupClass,
      groupLabelClass: this.groupLabelClass,
      rows,
    };
    return rows;
  }

  private getTriggerLabel(): string {
    if (!this.multiple) {
      const match = this.options.find((o) => o.value === this.singleValue);
      return match?.label ?? this.placeholder ?? 'Select…';
    }
    const count = this.selected.length;
    const total = this.options.length;
    if (count === 0) return this.placeholder ?? 'Select options…';
    if (count === total) return this.allSelectedLabel ?? 'All selected';
    const locale = resolveLocale(this.host, this.locale);
    return formatCount(this.selectedCountLabel ?? '{count} of {total} selected', count, locale, {
      total: formatNumber(total, locale),
    });
  }

  // --- Renderers ---

  /** The ids that name the control without a label of its own: the prop, else `<label for>`s. */
  private labelledby(hasLabel: boolean): string | undefined {
    if (hasLabel) return undefined;
    return this.ariaLabelledby ?? (this.ariaLabel ? undefined : this.fc.labelIds());
  }

  private renderCustom() {
    const hasLabel = !!this.label || hasSlotContent(this.host, 'label');
    const labelledby = this.labelledby(hasLabel);
    const id = this.resolvedId();
    const state = this.getState();
    const describedby = this.buildDescribedby();
    const enabled = this.options.filter((o) => !o.disabled);
    const allChecked = enabled.length > 0 && this.selected.length === enabled.length;
    const someChecked = this.selected.length > 0 && !allChecked;

    return (
      <div
        data-empty-tortilla-component-name="select"
        data-state={state}
        class={this.outerClass}
        onFocusin={this.trigger.handleFocusIn}
        onFocusout={this.trigger.handleFocusOut}
        onKeyDown={this.trigger.handleKeyDownWithin}
      >
        <empty-tortilla-field
          errorLive={this.errorLive}
          for={id}
          labelId={`${id}-label`}
          label={this.label}
          required={this.required}
          invalid={this.invalid}
          state={state}
          helperText={this.helperText}
          errorText={this.errorText}
          labelClass={this.labelClass}
          helperClass={this.helperClass}
          errorClass={this.errorClass}
        >
          <slot name="label" slot="label" />

          <empty-tortilla-popover
            // Focus is this component's own: it moves it to its own list itself.
            focusOnOpen={false}
            popoverId={`${id}-popover`}
            open={this.open}
            placement={this.placement ?? 'bottom-start'}
            strategy={this.strategy ?? 'absolute'}
            zIndex={this.zIndex}
            panelClass={this.panelClass}
            onEmptyTortillaPopoverOpen={this.trigger.relayPopoverOpen}
            onEmptyTortillaPopoverClose={this.trigger.relayPopoverClose}
          >
            <SelectTrigger
              controller={this.trigger}
              id={id}
              state={state}
              labelled={hasLabel}
              ariaLabel={this.ariaLabel}
              ariaLabelledby={labelledby}
              placeholder={this.placeholder}
              text={this.getTriggerLabel()}
              empty={this.isEmpty}
              open={this.open}
              disabled={this.isDisabled}
              readonly={this.readonly}
              invalid={this.invalid}
              required={this.required}
              describedby={describedby}
              triggerClass={this.triggerButtonClass}
              triggerLabelClass={this.triggerLabelClass}
              chevronClass={this.chevronClass}
              onKeyDown={this.handleTriggerKeyDown}
            />

            {this.multiple && (
              <div
                data-part="select-all-row"
                class={this.selectAllRowClass}
                onMouseDown={this.handleSelectAllRowMouseDown}
                onClick={this.handleSelectAllRowClick}
              >
                <empty-tortilla-checkbox
                  /* live-not-forwarded: errorLive: the select-all box is never given an error; the select shows it, see `errorLive` */
                  checked={allChecked}
                  indeterminate={someChecked}
                  disabled={this.isDisabled}
                  readonly={this.readonly}
                  label={
                    allChecked
                      ? (this.deselectAllLabel ?? 'Deselect all')
                      : (this.selectAllLabel ?? 'Select all')
                  }
                  fieldClass={this.selectAllFieldClass}
                  inputClass={this.selectAllCheckboxClass}
                  labelClass={this.selectAllLabelClass}
                  onEmptyTortillaCheckboxChange={this.toggleAll}
                />
              </div>
            )}

            <empty-tortilla-listbox
              // Named by the field's label, not by the trigger: a combobox's own name is its
              // value, which is empty for a button, so a listbox labelled by it would be
              // nameless. Without a label, what names the trigger names it too.
              ariaLabelledby={hasLabel ? `${id}-label` : labelledby}
              ariaLabel={hasLabel || labelledby ? undefined : this.ariaLabel || this.placeholder}
              multiple={this.multiple}
              selectionFollowsFocus={false}
              value={this.multiple ? this.selected : (this.singleValue ?? null)}
              disabled={this.isDisabled}
              readonly={this.readonly}
              outerClass={this.listboxClass}
              optionClass={this.optionClass}
              virtualize={!!this.virtualize}
              // The listbox renders the rows, `<optgroup>` groups included — the same markup
              // the combobox's grouped list has. Only while open, and while it closes with
              // focus still in the list (`showsContent`): a closed select keeps no `<li>` per
              // option (a time-zone list holds hundreds).
              options={this.trigger.showsContent() ? this.listboxRows() : NO_ROWS}
              onEmptyTortillaListboxChange={this.handleListboxChange}
              onKeyDown={this.handleListboxKeyDown}
              onClick={this.handleListboxClick}
            />
          </empty-tortilla-popover>

          {/* Slot kept in DOM so the options can be read */}
          <span style={{ display: 'none' }} ref={(el) => (this.optionsEl = el as HTMLElement)}>
            <slot />
          </span>

          <slot name="helper" slot="helper" />
          <slot name="error" slot="error" />
        </empty-tortilla-field>
      </div>
    );
  }

  render() {
    if (this.isCustom) {
      return this.renderCustom();
    }

    const id = this.resolvedId();
    const state = this.getState();
    const describedby = this.buildDescribedby();
    const hasLabel = !!this.label || hasSlotContent(this.host, 'label');
    const labelledby = this.labelledby(hasLabel);

    return (
      <div data-empty-tortilla-component-name="select" data-state={state} class={this.outerClass}>
        <empty-tortilla-field
          errorLive={this.errorLive}
          for={id}
          label={this.label}
          required={this.required}
          invalid={this.invalid}
          state={state}
          helperText={this.helperText}
          errorText={this.errorText}
          labelClass={this.labelClass}
          helperClass={this.helperClass}
          errorClass={this.errorClass}
        >
          <slot name="label" slot="label" />

          <div data-part="select-wrapper" data-state={state} class={this.selectWrapperClass}>
            <select
              data-part="select"
              data-state={state}
              class={this.selectClass}
              id={id}
              // The host submits: the `<select>` has no name and no form owner.
              form={NO_FORM}
              disabled={this.isDisabled}
              aria-readonly={this.readonly ? 'true' : undefined}
              aria-label={hasLabel || labelledby ? undefined : (this.ariaLabel ?? undefined)}
              aria-labelledby={labelledby}
              size={this.size}
              aria-invalid={this.invalid ? 'true' : undefined}
              aria-required={this.required ? 'true' : undefined}
              aria-describedby={describedby}
              ref={(el) => (this.selectEl = el as HTMLSelectElement)}
              onChange={this.handleChange}
              onFocus={this.handleFocus}
              onBlur={this.handleBlur}
            >
              {this.placeholder && (
                <option
                  value=""
                  disabled
                  selected={this.isEmpty}
                  ref={(el) => (this.placeholderEl = el as HTMLOptionElement)}
                >
                  {this.placeholder}
                </option>
              )}
              <slot />
            </select>
          </div>

          <slot name="helper" slot="helper" />
          <slot name="error" slot="error" />
        </empty-tortilla-field>
      </div>
    );
  }
}
