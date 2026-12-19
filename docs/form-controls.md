# Form controls

How every value control (a component that holds a value a form could submit) takes part in its
form, and the shared helpers that do it. `pnpm audit:forms` checks the rules on every value
control; text-field, switch and slider are the reference implementations.

Event names are written short here: `<Name>Change` stands for `emptyTortilla<Name>Change`
(`emptyTortillaSwitchChange`, for one), and the same for `<Name>Input` and `<Name>Submit`.

## The rules

**Values.** `value` is the current value. A user edit writes it and then fires
`<Name>Change`. Writing `value` from script, even with the value it already holds, always
updates the display and fires nothing. `defaultValue` is the start value when `value` is unset
and what a form reset returns to; without one, reset returns to the value the control loaded
with (what a native `<input value>` does). The same pairs apply to `checked`/`defaultChecked`
and `open`/`defaultOpen`. No event fires at load or for a programmatic write. A form reset
fires `<Name>Change` once if the value changed (so a bound model hears it); it cannot be
prevented.

**Events.** `<Name>Input` fires on every change while editing (typing, dragging), only on
controls that edit continuously. `<Name>Change` fires with the committed value and is
cancelable: `preventDefault()` restores the previous committed value. `<Name>Submit` fires on
Enter in a single-line field; the form is then submitted unless the event (or the keydown) was
prevented.

**Event detail.** The detail is the value itself, the shape of the `value` prop: `string`,
`boolean`, `number`, `string[]` for several values, `[start, end]` for a range, and `null` for
"no value" on controls that can have none (a text field's empty value is `""`). Every value
control emits this shape. Extra information that is not the value (labels, which thumb) is not
in the detail; read it from the control, or from its own event.

**Order of several values.** Where a native control has an order, follow it: select and listbox
`multiple` and checkbox-group keep `value`, the Change detail and the submitted entries in option
(document) order, whatever order they were picked in (`inOptionOrder` in
`packages/core/src/components/form/listbox/option-order.ts`). Tag-like pickers (combobox `multiple`, tag-input) keep
pick order, which is what their chips show.

**Forms.** The host submits: it is form-associated and calls `setFormValue(FormData)` keyed
by the `name` prop, so a name set as a property works and a list submits one entry per item.
Inner native inputs carry no `name` and `form=""` (no form owner). So the host's `form="id"`,
`<label for="host-id">`, reset, state restore (Back without the page cache) and
`<fieldset disabled>` all work as on a native control. Disabled: nothing is submitted.
Read-only: submitted, never invalid. Empty follows the nearest native control: a text field
sends `""`; an unchecked switch or checkbox and a select with nothing chosen send nothing.

**Validity.** It goes through the host's internals, with the control's own messages
(`required` as `valueMissing`, `invalid` + `errorText` as `customError`, a soft limit as
`tooLong`, native `type`/`pattern`/`min` checks mirrored from the inner input), reported
against the inner focusable element. The host has `checkValidity()`, `reportValidity()`,
`setCustomValidity()`, `validity`, `validationMessage`, `willValidate`, `form` and `labels`.

**Names.** `label` is the visible name; `ariaLabel` / `ariaLabelledby` (both
`mutable: true`) name the control without one. A host `aria-label` or `aria-labelledby`
moves to the inner control. A `<label for="host-id">` names the inner control when it has no
name of its own, and clicking it focuses (or, for a checkable, clicks) the control.

**Boolean attributes.** `attr="false"` turns off a boolean prop that defaults to true
(`<empty-tortilla-select native="false">`), as on every other component. A form-associated
component has to say so itself: Stencil reads a boolean attribute on one the way the browser
reads `disabled`, where present is true whatever the value. So every boolean prop that defaults
to true is named in an `@AttrDeserialize('<prop>')` whose method returns
`booleanAttribute(value)`. A prop that defaults to false has none: leave the attribute out to
have it off, since `disabled="false"` is disabled to the browser and so to the control.

**Locale.** An unset `locale` means the closest `[lang]`, then `<html lang>`, then the
browser. First day of week and hour cycle come from the locale unless a prop sets them. Count
text is a string or `{ one, other, … }` chosen with `Intl.PluralRules`. A date-only string
(`2026-03-15`) is a local date.

## The helpers

All in `packages/core/src/utils`.

### `form-control.ts`

| Helper                                                | What it does                                                                                                                                                                                                 |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `formControl(options): FormControl`                   | The host's form participation. See below.                                                                                                                                                                    |
| `NO_FORM`                                             | `''`. Render the inner native input with `form={NO_FORM}`: it then has no form owner.                                                                                                                        |
| `nativeValidity(el, messages?)`                       | The inner input's failing flags and browser message, as a `ControlValidity`; `messages` replaces a flag's message (`{ valueMissing: this.requiredMessage }`).                                                |
| `commitChange(emitter, next, previous, write, sync?)` | Writes `next`, emits the Change with `next`, writes `previous` back when it is prevented, then calls `sync` (pass `() => this.fc.sync()`, so `FormData` is current at once). Returns whether the edit stood. |
| `watchHostWrites(host, props, onWrite)`               | Calls `onWrite(prop)` on every outside write of `props`, even a same-value one, which Stencil skips. `onWrite` re-syncs the inner DOM; it must be idempotent and never write the prop.                       |
| `adoptHostAria(host, current)`                        | Moves a host `aria-label` / `aria-labelledby` into the props: in `componentWillLoad`, call it with the two props' current values and assign what it returns (as the switch below does).                      |
| `joinIds(...lists)`                                   | Joins id lists for `aria-labelledby` / `aria-describedby`, `undefined` when empty.                                                                                                                           |
| `requestFormSubmit(form)`                             | Submits as Enter does: through the default button (nothing if it is disabled), else `requestSubmit()`.                                                                                                       |
| `booleanAttribute(value)`                             | A boolean attribute's value as its prop: absent or `"false"` is off. For the `@AttrDeserialize()` of the props that default to true.                                                                         |
| `GENERIC_INVALID_MESSAGE`                             | The fallback message of a control given none; `empty-tortilla-form` shows its `invalidLabel` instead.                                                                                                        |

`formControl` takes:

```ts
formControl({
  name: () => string | undefined,        // the entries are keyed by it
  value: () => FormSubmission,           // string | File | (string | File)[] | null | undefined
  anchor: () => HTMLElement | null | undefined, // the inner focusable element
  validity?: () => ControlValidity | null | undefined, // { flags, message? }
  disabled?: () => boolean,              // nothing submitted or validated
  readonly?: () => boolean,              // submitted, never invalid
  restore?: (entries: string[]) => void, // the browser restores the control
  labelClick?: 'focus' | 'click',        // what a <label for=host> click does (default 'focus')
})
```

and returns `{ internals, connect(host), disconnect(), sync(), form(), labelIds(), restore(state), submitOnEnter(e, emit) }`:
`connect` from `connectedCallback` (attaches internals once per host, defines the host's
validity API, wires the label click); `disconnect` from `disconnectedCallback`; `sync` from
`componentDidRender` and from a `@Watch` on the value (so `FormData` is current before the
render); `labelIds()` for the anchor's `aria-labelledby` when the control has no name of its
own; `restore(state)` from `formStateRestoreCallback`; `submitOnEnter(e, emit)` from the
single-line input's `keydown`.

### Elsewhere

| File               | Helpers                                                                                                                                                                                                             |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `locale.ts`        | `resolveLocale(host, locale?)` → a tag; `weekInfo(locale)` → `{ firstDay (0 = Sunday), weekend, minimalDays }`; `hourCycle(locale)` → `12 \| 24`; `parseLocalDate(value)` → `Date \| null`; `toLocalISODate(date)`  |
| `intl.ts`          | Cached `numberFormatter`, `dateTimeFormatter`, `pluralRules`, `collator` (one instance per locale and options; they throw on bad options)                                                                           |
| `format.ts`        | `CountTemplate` (`string \| { other, one?, few?, …, '=0'? }`, JSON in HTML); `pickPlural(template, count, locale)`; `formatCount(template, count, locale, values?)` fills `{count}` through Intl                    |
| `number-format.ts` | `formatNumber` formats through the cached formatter; pass `resolveLocale(this.host, this.locale)`                                                                                                                   |
| `prop-value.ts`    | `toList(value)` → `string[]` from an array, a JSON array or a comma list; `jsonProp(value)` parses an object or array prop given as a JSON attribute (type the prop `T \| string` so Stencil gives it an attribute) |
| `range-value.ts`   | `snapToStep` stops at `lastOnStep(step, min, max)`, where a native range stops                                                                                                                                      |

## Writing a value control

1. `formAssociated: true`. Declare `defaultValue` (or `defaultChecked`), `ariaLabel` and
   `ariaLabelledby` (`mutable: true`), and `required` / `requiredMessage` where a value can be
   missing. Document `name` as "works as an attribute or a property".
2. Add the `formControl({ … })` field; call `connect` / `disconnect` / `sync` /
   `restore` as above. Never call `attachInternals()` or `setFormValue()` yourself.
3. Give inner native inputs no `name` and render them with `form={NO_FORM}`; a composed
   library control gets no `name` either (see "Composing another value control"). No hidden
   inputs.
4. In `componentWillLoad`: seed `value` from `defaultValue` when unset, remember the loaded
   value, and adopt the host's ARIA names with `adoptHostAria` (as the switch below does).
5. Emit every user commit through `commitChange` with the bare value; `@Event({ cancelable:
true })`. Make `formResetCallback` return to `defaultValue ?? loaded` and emit only when
   the value changed. Never emit in a watcher or at load.
6. Where the display can differ from the prop (a native input, a thumb), push the prop onto the
   DOM in `componentDidRender` and in `watchHostWrites(this.host, ['value'], …)`.
7. Single-line fields: `onKeyDown={(e) => this.fc.submitOnEnter(e, () => this.emptyTortilla<Name>Submit.emit(value))}`.
8. Name the anchor: `aria-labelledby={this.ariaLabelledby ?? (noOwnName ? this.fc.labelIds() : undefined)}`.
9. Write the stories (every prop bound and seeded), the specs and the e2e (FormData with `name`
   set as a property, `form="id"`, reset, prevented Change, no event at load);
   `pnpm audit:forms` must pass.

The switch, abridged:

```tsx
@Component({ tag: 'empty-tortilla-switch', shadow: false, formAssociated: true })
export class EmptyTortillaSwitch {
  @Prop({ mutable: true, reflect: true }) checked?: boolean;
  @Prop() defaultChecked?: boolean;
  @Prop({ mutable: true }) ariaLabel: string | null = null;
  @Prop({ mutable: true }) ariaLabelledby?: string;
  @Event({ cancelable: true }) emptyTortillaSwitchChange!: EventEmitter<boolean>;
  private loaded?: boolean;

  private fc = formControl({
    name: () => this.name,
    value: () => (this.checked ? (this.value ?? 'on') : null), // off submits nothing
    anchor: () => this.host.querySelector<HTMLElement>('[data-part="track"] button'),
    validity: () =>
      this.required && !this.checked
        ? { flags: { valueMissing: true }, message: this.requiredMessage }
        : undefined,
    disabled: () => this.isDisabled,
    readonly: () => !!this.readonly,
    restore: (entries) => (this.checked = entries.length > 0),
    labelClick: 'click',
  });

  connectedCallback() {
    this.fc.connect(this.host);
  }
  disconnectedCallback() {
    this.fc.disconnect();
  }
  componentWillLoad() {
    if (this.checked === undefined) this.checked = !!this.defaultChecked;
    this.loaded ??= this.checked;
    Object.assign(
      this,
      adoptHostAria(this.host, {
        ariaLabel: this.ariaLabel ?? undefined,
        ariaLabelledby: this.ariaLabelledby,
      }),
    );
  }
  @Watch('checked') onChecked() {
    this.fc.sync();
  }
  componentDidRender() {
    this.fc.sync();
  }
  formResetCallback() {
    const next = this.defaultChecked ?? this.loaded ?? false;
    if (next === this.checked) return;
    this.checked = next;
    this.emptyTortillaSwitchChange.emit(next);
  }
  formStateRestoreCallback(state: unknown) {
    this.fc.restore(state);
  }

  private handleToggle = () => {
    const was = !!this.checked;
    commitChange(
      this.emptyTortillaSwitchChange,
      !was,
      was,
      (v) => (this.checked = v),
      () => this.fc.sync(),
    );
  };
}
```

## Composing another value control

- A component that renders another value control inside it (textarea, password-input,
  input-mask and number-field render text-field) submits from its own host and passes no
  `name` down. The inner host is
  form-associated too, so take it out of every form: `detachFromForm(el)` from
  `utils/composed-field.ts`, called in the inner host's `ref`.
- `textValidity({ control, value, invalid, errorText, required, requiredMessage, tooLong })`
  (same file) builds the outer host's validity from the inner field; `relaySubmit(inner, emit,
form)` turns the inner field's Submit into the outer one's.
- A composer that handles Enter itself in a composed single-line field (a link field inside an
  editor) calls `preventDefault()` on the keydown: `submitOnEnter` then does nothing, as a
  prevented keydown stops a native implicit submit.
- A composer that listens to an inner control's events reads the bare value (`e.detail`).

## Testing

- mock-doc has no constraint validation, and its elements read an own getter as `undefined`,
  so the host's validity API and `FormData` are tested in e2e. Specs cover the value model:
  `commitChange`, reset, restore (`formStateRestoreCallback('["x"]')`), no events at load.
- In e2e, read `new FormData(form).getAll(name)` after setting `name` as a property; check
  `form="id"`, a prevented Change, that the inner input has no `name` attribute and no form
  owner (`form === null`), and a `<label for="host-id">`.
- The `component.form.e2e.ts` files of text-field, switch and slider are the templates.
