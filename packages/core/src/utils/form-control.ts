import type { EventEmitter } from '@stencil/core';
import { uniqueId } from './id';
import { isComposing } from './keys';
import { hasSlotContent } from './slots';

/**
 * The pieces every form-associated control repeats.
 *
 * Stencil components cannot share a base class — decorators, `formDisabledCallback` and the
 * `@State() formDisabled` field must live on each class — but everything around them can be
 * one function each. Before this file those functions existed as fourteen copies of
 * `attachInternals`, fourteen of `syncValidity`, ten of `buildDescribedby`, and nineteen of a
 * `getState()` ladder written in three different priority orders. Now there is one of each.
 *
 * The rules these helpers implement, and how to apply them to a component, are in
 * `docs/form-controls.md`: `formControl` (the host submits, validates, resets and restores),
 * `commitChange` (a cancelable Change), `watchHostWrites` (a same-value write re-syncs),
 * `adoptHostAria` (a host `aria-label` moves to the control) and `requestFormSubmit` (Enter
 * submits). `pnpm audit:forms` checks every value control uses them.
 */

/**
 * The validation message of a control that was given none. `empty-tortilla-form` reads it as
 * "no message of its own" and shows its translatable `invalidLabel` instead.
 */
export const GENERIC_INVALID_MESSAGE = 'This field is invalid';

/** Each control's host, for `syncValidity` to find the error text the control rendered. */
const hostOf = new WeakMap<ElementInternals, HTMLElement>();
const hosts = new WeakSet<Element>();

/**
 * A boolean attribute's value as its prop: absent or `"false"` is off, anything else on. Call it
 * from an `@AttrDeserialize()` method that names every boolean prop of a form-associated
 * component that defaults to true.
 *
 * On a form-associated component Stencil reads a boolean attribute the way the browser reads
 * `disabled`: present is true whatever it says, `"false"` included. That is right for a prop
 * that starts off, and leaves one that starts on with no attribute to turn it off, where every
 * other component takes `attr="false"`. `pnpm audit:forms` checks each such prop is named.
 */
export function booleanAttribute(value: string | null): boolean {
  return value !== null && value !== 'false';
}

/**
 * `ElementInternals` for a form-associated host, or `undefined` where the platform (or
 * mock-doc) does not provide it. Call once from `connectedCallback` and cache the result.
 */
export function attachFormInternals(host: HTMLElement): ElementInternals | undefined {
  const internals = (
    host as HTMLElement & { attachInternals?(): ElementInternals }
  ).attachInternals?.();
  if (internals) {
    hostOf.set(internals, host);
    hosts.add(host);
  }
  return internals;
}

/**
 * The error text a control shows without an `errorText` prop — the content of its `error`
 * slot (rendered into the `error` part). A nested control's own error is not this host's.
 */
function shownErrorText(internals: ElementInternals): string | undefined {
  const host = hostOf.get(internals);
  if (!host) return undefined;
  for (const el of Array.from(host.querySelectorAll('[data-part="error"], [slot="error"]'))) {
    let owner = el.parentElement;
    while (owner && !hosts.has(owner)) owner = owner.parentElement;
    const text = owner === host ? el.textContent?.trim() : '';
    if (text) return text;
  }
  return undefined;
}

/**
 * Mirrors an `invalid` prop into the host's constraint-validation state. `flags` names the
 * validity bit to raise instead of `customError` — `{ tooLong: true }` for a soft `maxlength`,
 * `{ valueMissing: true }` for an empty `required` control.
 *
 * `message` is the validation message; when it is empty, the text of the control's `error`
 * slot is used (internals from `attachFormInternals` know their host), then an English
 * fallback.
 *
 * `anchor` is the focusable element inside the host that the browser reports the failure
 * against: when a native submit is blocked it focuses the anchor and shows `message` there,
 * exactly as for an invalid `<input>`. Without one the host — not focusable — is the anchor,
 * so the browser blocks the submit silently and logs "An invalid form control … is not
 * focusable". Pass the control's own input, editor or first focusable item; it does not exist
 * before the first render, so callers re-sync once it does (`componentDidLoad` /
 * `componentDidRender`). A missing or detached anchor falls back to the host.
 */
export function syncValidity(
  internals: ElementInternals | undefined,
  invalid: boolean | undefined,
  message?: string,
  flags: ValidityStateFlags = { customError: true },
  anchor?: HTMLElement | null,
): void {
  if (!internals) return;
  if (!invalid) {
    internals.setValidity({});
    return;
  }
  // A message in the error slot instead of the `errorText` prop is the message too: the
  // browser shows it in its bubble. The English fallback is only for a control that was given
  // no error text at all (the consumer translates it by giving `errorText` or the slot, and
  // `empty-tortilla-form` shows its own `invalidLabel` in place of it).
  const text = message || shownErrorText(internals) || GENERIC_INVALID_MESSAGE;
  if (anchor?.isConnected) {
    try {
      internals.setValidity(flags, text, anchor);
      return;
    } catch {
      // Not a descendant of the host (a stale ref): report against the host instead.
    }
  }
  internals.setValidity(flags, text);
}

/**
 * Whether a control has helper text to describe it by — the `helperText` prop *or* content in
 * the documented `helper` slot. Both render into the composed field's `${id}-helper` span, so
 * both belong in `aria-describedby`: pass the result as `describedBy`'s `helper`. One spelling
 * for every control (`audit:composition` rejects `helper: !!this.helperText`).
 */
export function hasHelper(host: Element, helperText?: string): boolean {
  return !!helperText || hasSlotContent(host, 'helper');
}

export interface DescribedByParts {
  /** Include `${id}-helper`. */
  helper?: boolean;
  /** Include `${id}-error`. */
  error?: boolean;
  /** Include `${id}-count` (a character count). */
  count?: boolean;
  /** Consumer-supplied ids to append verbatim (an `ariaDescribedby` prop). */
  extra?: string;
}

/**
 * The `aria-describedby` value for a control whose helper and error text carry the
 * `${id}-helper` / `${id}-error` ids — the convention `empty-tortilla-field` renders, so a
 * control composing it computes the same ids without ever reading the DOM.
 * Returns `undefined` rather than `''` — an empty attribute is a dangling reference.
 */
export function describedBy(id: string, parts: DescribedByParts): string | undefined {
  const ids: string[] = [];
  if (parts.helper) ids.push(`${id}-helper`);
  if (parts.error) ids.push(`${id}-error`);
  if (parts.count) ids.push(`${id}-count`);
  if (parts.extra) ids.push(parts.extra);
  return ids.join(' ') || undefined;
}

export interface ControlStateFlags {
  disabled?: boolean;
  readonly?: boolean;
  invalid?: boolean;
  focused?: boolean;
}

/**
 * The `data-state` ladder every form control publishes, in one fixed order:
 * `disabled` › `readonly` › `invalid` › `focused` › `fallback`.
 *
 * Disabled outranks everything because a disabled control cannot be focused or edited, so its
 * other states are moot; read-only outranks invalid because a locked value cannot be corrected;
 * focus is the most transient and so ranks last. Components with states of their own
 * (`indeterminate`, `open`, `editing`) pass them as `fallback`.
 */
export function controlState(flags: ControlStateFlags, fallback = 'default'): string {
  if (flags.disabled) return 'disabled';
  if (flags.readonly) return 'readonly';
  if (flags.invalid) return 'invalid';
  if (flags.focused) return 'focused';
  return fallback;
}

// --- Host form participation --------------------------------------------------------------

/**
 * The inner native control's `form` attribute. No `<form>` has an empty id, so with
 * `form={NO_FORM}` the inner `<input>` has no form owner: it is never submitted, reset,
 * validated or implicitly submitted on Enter by a form, and the host does all of that in its
 * place — which is what makes the host's own `form="id"` work. Its `validity` still works, for
 * `nativeValidity` to mirror.
 */
export const NO_FORM = '';

/** One submitted entry. */
export type FormEntry = string | File;

/**
 * What a control submits under its `name`: nothing (`null`, `undefined` or `[]`), one entry,
 * or one entry per item of a list (a multiple select, a range's two ends).
 */
export type FormSubmission = FormEntry | readonly FormEntry[] | null | undefined;

/** A failed constraint: the validity flags to raise, and the message to show. */
export interface ControlValidity {
  flags: ValidityStateFlags;
  /** The control's own message; empty falls back to its error slot, then `GENERIC_INVALID_MESSAGE`. */
  message?: string;
}

export interface FormControlOptions {
  /** The `name` prop. The entries are keyed by it, so a name set as a property submits too. */
  name(): string | undefined;
  /** The submission now (see `FormSubmission`). Called on every `sync()`. */
  value(): FormSubmission;
  /**
   * The focusable element inside the host: a blocked submit focuses it and shows the message
   * there, and a click on a `<label for="host-id">` reaches it. `undefined` before the first
   * render (the host is used meanwhile).
   */
  anchor(): HTMLElement | null | undefined;
  /** The control's own validity problem (`required`, `invalid`, a soft limit), or none. */
  validity?(): ControlValidity | null | undefined;
  /** Disabled (the prop or a `<fieldset disabled>`): nothing is submitted or validated. */
  disabled?(): boolean;
  /** Read-only: submitted, but never invalid (the platform bars it from validation). */
  readonly?(): boolean;
  /**
   * The browser restores the control (Back without the page cache, autofill): the entries it
   * last submitted, as strings. Apply them as a programmatic write — no events.
   */
  restore?(entries: string[]): void;
  /**
   * What a click on an external label does to the anchor: `'focus'` (text controls, the
   * default) or `'click'` (checkables: the click toggles, as a label does for a checkbox).
   */
  labelClick?: 'focus' | 'click';
}

export interface FormControl {
  /** The host's `ElementInternals`; `undefined` before `connect()` or without platform support. */
  readonly internals: ElementInternals | undefined;
  /**
   * From `connectedCallback`. Attaches the internals (once per host), gives the host the
   * native validity API (`checkValidity()`, `reportValidity()`, `setCustomValidity()`,
   * `validity`, `validationMessage`, `willValidate`, `form`, `labels`), wires external label
   * clicks, and syncs. Safe to call again after a move.
   */
  connect(host: HTMLElement): void;
  /** From `disconnectedCallback`: unwires the label click. `connect()` restores it. */
  disconnect(): void;
  /**
   * Writes the submission and the validity to the form. Call it from `componentDidRender`
   * (the anchor exists from then on, and every prop or state change renders); it is cheap
   * and skips an unchanged value.
   */
  sync(): void;
  /** The host's form — the `form="id"` one, else the ancestor — or `null`. */
  form(): HTMLFormElement | null;
  /**
   * The ids of the labels that point at the host (`<label for="host-id">`, a wrapping
   * `<label>`), for the anchor's `aria-labelledby` when the control has no name of its own;
   * `undefined` when there are none. A label without an id is given one.
   */
  labelIds(): string | undefined;
  /** From `formStateRestoreCallback(state)`: parses the saved state and calls `restore`. */
  restore(state: unknown): void;
  /**
   * From a single-line field's `keydown`: on Enter (not while an IME composes), once the
   * event has finished dispatching, and only if nothing called `preventDefault()` on it,
   * calls `emit` (the `<Name>Submit` event) and then, unless that was prevented, submits the
   * host's form with `requestFormSubmit`.
   */
  submitOnEnter(e: KeyboardEvent, emit: () => Event | undefined): void;
}

const internalsOf = new WeakMap<HTMLElement, ElementInternals>();
const apiHosts = new WeakMap<HTMLElement, { current?: FormControlState }>();

interface FormControlState {
  internals?: ElementInternals;
  custom: string;
  sync(): void;
}

/**
 * Re-reads a library control's validity now, rather than at its next render. For
 * `empty-tortilla-form`, which sets a control's `invalid` back and asks the form for its
 * validity in the same task: a control that syncs its validity on render (a checkbox, a
 * radio group) would otherwise still report the `invalid` it had a moment ago. A no-op for an
 * element that is not one of the library's `formControl` hosts.
 */
export function syncControlValidity(host: Element): void {
  apiHosts.get(host as HTMLElement)?.current?.sync();
}

/** `value` as a list of entries. */
function entriesOf(value: FormSubmission): FormEntry[] {
  if (value === null || value === undefined) return [];
  if (Array.isArray(value))
    return (value as FormEntry[]).filter((v) => v !== null && v !== undefined);
  return [value as FormEntry];
}

/**
 * The native validity API on the host, delegating to its internals. Form-associated custom
 * elements do not get it from the platform; native code (`form.elements[i].checkValidity()`),
 * `empty-tortilla-form`'s summary and framework form libraries all expect it.
 */
function defineHostApi(host: HTMLElement, slot: { current?: FormControlState }) {
  const i = () => slot.current?.internals;
  // A framework that sets `form` as a property (it is `in` the element once defined here)
  // must still associate the control: the setter writes the attribute, as `form="id"` would.
  const preForm = Object.getOwnPropertyDescriptor(host, 'form');
  const props: PropertyDescriptorMap = {
    validity: { get: () => i()?.validity },
    validationMessage: { get: () => i()?.validationMessage ?? '' },
    willValidate: { get: () => i()?.willValidate ?? false },
    labels: { get: () => i()?.labels },
    form: {
      get: () => i()?.form ?? null,
      set: (v: unknown) =>
        v === null || v === undefined || v === ''
          ? host.removeAttribute('form')
          : host.setAttribute('form', String(v)),
    },
    checkValidity: { value: () => i()?.checkValidity() ?? true },
    reportValidity: { value: () => i()?.reportValidity() ?? true },
    setCustomValidity: {
      value: (message: unknown) => {
        const state = slot.current;
        if (!state) return;
        state.custom = message === null || message === undefined ? '' : String(message);
        state.sync();
      },
    },
  };
  for (const [key, desc] of Object.entries(props)) {
    Object.defineProperty(host, key, { configurable: true, enumerable: false, ...desc });
  }
  if (preForm && 'value' in preForm && typeof preForm.value === 'string') {
    host.setAttribute('form', preForm.value);
  }
}

/**
 * The host form participation of one value control: the host submits under
 * `name` through `ElementInternals` — so `form="id"`, reset, state restore and
 * `<fieldset disabled>` work as on a native control — validates with the control's own
 * messages anchored on its inner element, and exposes the native validity API. The inner
 * native inputs carry no `name` and `form={NO_FORM}`.
 *
 * ```ts
 * private fc = formControl({
 *   name: () => this.name,
 *   value: () => this.value ?? '',
 *   anchor: () => this.inputEl,
 *   validity: () => (this.invalid ? { flags: { customError: true }, message: this.errorText } : null),
 *   disabled: () => this.isDisabled,
 *   readonly: () => !!this.readonly,
 *   restore: ([v]) => (this.value = v ?? ''),
 * });
 * connectedCallback() { this.fc.connect(this.host); }
 * disconnectedCallback() { this.fc.disconnect(); }
 * componentDidRender() { this.fc.sync(); }
 * formStateRestoreCallback(state: unknown) { this.fc.restore(state); }
 * ```
 *
 * The component still declares `formAssociated: true`, `formResetCallback` (back to
 * `defaultValue`) and `formDisabledCallback` itself: Stencil only calls those on the class.
 */
export function formControl(options: FormControlOptions): FormControl {
  let host: HTMLElement | undefined;
  let lastKey: string | undefined;
  const state: FormControlState = {
    internals: undefined,
    custom: '',
    sync: () => sync(),
  };

  const onClick = (e: MouseEvent) => {
    // A label's click is forwarded to the host itself; a click inside the control is its own.
    if (!host || e.target !== host || options.disabled?.()) return;
    const anchor = options.anchor();
    if (!anchor || anchor === host) return;
    if (options.labelClick === 'click') anchor.click();
    anchor.focus();
  };

  function sync() {
    const internals = state.internals;
    // mock-doc's internals are a stub without these.
    if (!internals || typeof internals.setFormValue !== 'function') return;
    const disabled = options.disabled?.() ?? false;
    const entries = disabled ? [] : entriesOf(options.value());
    const name = options.name();
    const strings = entries.every((e) => typeof e === 'string');
    const saved = strings ? JSON.stringify(entries) : null;
    const key = strings ? `${disabled}\u0000${name ?? ''}\u0000${saved}` : undefined;
    if (key === undefined || key !== lastKey) {
      lastKey = key;
      let value: FormData | null = null;
      if (name && entries.length) {
        value = new FormData();
        for (const entry of entries) value.append(name, entry);
      }
      try {
        internals.setFormValue(value, saved);
      } catch {
        internals.setFormValue(value);
      }
    }
    const exempt = disabled || (options.readonly?.() ?? false);
    const own = exempt ? undefined : (options.validity?.() ?? undefined);
    const anchor = options.anchor();
    if (!exempt && state.custom) {
      syncValidity(internals, true, state.custom, { ...own?.flags, customError: true }, anchor);
    } else if (own) {
      syncValidity(internals, true, own.message, own.flags, anchor);
    } else {
      syncValidity(internals, false);
    }
  }

  function form(): HTMLFormElement | null {
    // The internals know `form="id"`; without them (mock-doc), the ancestor form.
    if (state.internals && 'form' in state.internals) return state.internals.form;
    return (host?.closest('form') as HTMLFormElement | null) ?? null;
  }

  return {
    get internals() {
      return state.internals;
    },
    connect(el: HTMLElement) {
      host = el;
      if (!state.internals) {
        state.internals = internalsOf.get(el) ?? attachFormInternals(el);
        if (state.internals) internalsOf.set(el, state.internals);
      }
      let slot = apiHosts.get(el);
      if (!slot) {
        slot = {};
        apiHosts.set(el, slot);
        if (state.internals) defineHostApi(el, slot);
      }
      slot.current = state;
      el.removeEventListener('click', onClick);
      el.addEventListener('click', onClick);
      lastKey = undefined;
      sync();
    },
    disconnect() {
      host?.removeEventListener('click', onClick);
    },
    sync,
    form,
    labelIds() {
      if (!host) return undefined;
      let labels: HTMLLabelElement[];
      const native = !!state.internals && 'labels' in state.internals;
      if (native) {
        try {
          labels = Array.from(state.internals!.labels ?? []) as HTMLLabelElement[];
        } catch {
          labels = [];
        }
      } else {
        // mock-doc: the same set, found by hand.
        const id = host.id;
        const root = host.getRootNode() as Document | ShadowRoot;
        const byFor = id
          ? Array.from(root.querySelectorAll?.('label[for]') ?? []).filter(
              (l) => l.getAttribute('for') === id,
            )
          : [];
        const wrapping = host.parentElement?.closest('label');
        labels = [...byFor, ...(wrapping ? [wrapping] : [])] as HTMLLabelElement[];
      }
      const ids = labels.map((l) => l.id || (l.id = uniqueId('empty-tortilla-label')));
      return ids.join(' ') || undefined;
    },
    restore(saved: unknown) {
      if (!options.restore) return;
      let entries: string[] = [];
      if (typeof saved === 'string') {
        try {
          const parsed = JSON.parse(saved) as unknown;
          entries = Array.isArray(parsed) ? parsed.map(String) : [saved];
        } catch {
          entries = [saved];
        }
      } else if (typeof FormData !== 'undefined' && saved instanceof FormData) {
        saved.forEach((v) => {
          if (typeof v === 'string') entries.push(v);
        });
      }
      options.restore(entries);
    },
    submitOnEnter(e: KeyboardEvent, emit: () => Event | undefined) {
      if (e.key !== 'Enter' || isComposing(e)) return;
      // After the dispatch: a composing ancestor that handles Enter itself (a link field
      // inside an editor) prevents the keydown, exactly as that stops a native implicit submit.
      setTimeout(() => {
        if (e.defaultPrevented) return;
        const submitted = emit();
        if (submitted?.defaultPrevented) return;
        requestFormSubmit(form());
      }, 0);
    },
  };
}

/**
 * Submits `form` the way Enter in a field does: through its default button (the first submit
 * button, whose `formaction` and the like then apply; nothing happens when it is disabled),
 * else through `requestSubmit()` — so validation runs and `submit` fires, unlike
 * `form.submit()`.
 */
export function requestFormSubmit(form: HTMLFormElement | null | undefined): void {
  if (!form || typeof form.requestSubmit !== 'function') return;
  const button = Array.from(form.elements ?? []).find(
    (el) =>
      (el.tagName === 'BUTTON' && (el as HTMLButtonElement).type === 'submit') ||
      (el.tagName === 'INPUT' && /^(submit|image)$/i.test((el as HTMLInputElement).type)),
  ) as HTMLButtonElement | HTMLInputElement | undefined;
  if (button) {
    if (button.disabled) return;
    form.requestSubmit(button);
  } else {
    form.requestSubmit();
  }
}

const NATIVE_FLAGS = [
  'valueMissing',
  'typeMismatch',
  'patternMismatch',
  'tooLong',
  'tooShort',
  'rangeUnderflow',
  'rangeOverflow',
  'stepMismatch',
  'badInput',
] as const;

/**
 * An inner native control's own constraint failure (`required`, `type="email"`, `pattern`,
 * `minlength`, `min`/`max`/`step`), as the host's: the same flags and the browser's message.
 * `undefined` when it is valid or does not exist. `messages` replaces the browser's message
 * for a flag (`{ valueMissing: this.requiredMessage }`); an empty one keeps the browser's.
 */
export function nativeValidity(
  el: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement | null | undefined,
  messages: Partial<Record<(typeof NATIVE_FLAGS)[number], string | undefined>> = {},
): ControlValidity | undefined {
  const v = el?.validity;
  if (!v || v.valid) return undefined;
  const flags: ValidityStateFlags = {};
  let message = '';
  for (const flag of NATIVE_FLAGS) {
    if (!v[flag]) continue;
    flags[flag] = true;
    message ||= messages[flag] ?? '';
  }
  if (!Object.keys(flags).length) return undefined;
  return { flags, message: message || el?.validationMessage || '' };
}

// --- The value model ----------------------------------------------------------------------

/**
 * A user edit, committed: writes `next` (so a listener reading the element's `value` sees
 * it), emits the cancelable `<Name>Change` with `next` as the detail, and when a listener
 * calls `preventDefault()` writes `previous` back. Returns whether the edit stood.
 *
 * ```ts
 * commitChange(this.emptyTortillaSwitchChange, !this.checked, this.checked, (v) => (this.checked = v));
 * ```
 *
 * Only for user edits: a programmatic write, the initial value and a form reset emit nothing
 * through here.
 */
export function commitChange<T>(
  emitter: EventEmitter<T>,
  next: T,
  previous: T,
  write: (value: T) => void,
  /**
   * The form control's `sync`: brings the submitted value up to date as soon as the change
   * settles, as a native input does, rather than at the next render. Without it, FormData read
   * straight after a prevented change still holds the refused value.
   */
  sync?: () => void,
): boolean {
  write(next);
  const event = emitter.emit(next);
  const kept = !event?.defaultPrevented;
  if (!kept) write(previous);
  sync?.();
  return kept;
}

const watched = new WeakMap<HTMLElement, Map<string, (prop: string) => void>>();

/**
 * Calls `onWrite(prop)` whenever one of `props` is written on the host from outside — even
 * with the value it already holds. Stencil skips a same-value write: no watcher, no render.
 * That write is how a controlled binding puts the old value back after the control changed
 * itself, so without this the inner DOM keeps showing the rejected value. `onWrite` re-syncs
 * the inner DOM (and any state derived from the prop) from the prop.
 *
 * Call it from `connectedCallback`; it installs once per host and prop. In the custom-elements
 * build the component's own `this.value = …` goes through the host too, so `onWrite` must be
 * idempotent and must never write the prop or emit.
 */
export function watchHostWrites(
  host: HTMLElement,
  props: readonly string[],
  onWrite: (prop: string) => void,
): void {
  let mine = watched.get(host);
  if (!mine) watched.set(host, (mine = new Map()));
  for (const prop of props) {
    const known = mine.has(prop);
    mine.set(prop, onWrite);
    if (known) continue;
    let proto: object | null = Object.getPrototypeOf(host);
    let desc: PropertyDescriptor | undefined;
    while (proto && !(desc = Object.getOwnPropertyDescriptor(proto, prop))) {
      proto = Object.getPrototypeOf(proto);
    }
    if (!desc?.set || !desc.get) continue;
    const { get, set } = desc;
    const own = Object.getOwnPropertyDescriptor(host, prop);
    const map = mine;
    Object.defineProperty(host, prop, {
      configurable: true,
      enumerable: true,
      get() {
        return get.call(this);
      },
      set(value: unknown) {
        set.call(this, value);
        map.get(prop)?.(prop);
      },
    });
    // A value written before the component defined itself: through the accessor now.
    if (own && 'value' in own) (host as unknown as Record<string, unknown>)[prop] = own.value;
  }
}

// --- Names --------------------------------------------------------------------------------

export interface HostAria {
  ariaLabel?: string;
  ariaLabelledby?: string;
}

/**
 * A host `aria-label` / `aria-labelledby` names nothing on a role-less host (and axe flags
 * it): the control inside must carry the name. Reads them from the props or the attributes,
 * removes the attributes from the host, and returns the values for the `ariaLabel` /
 * `ariaLabelledby` props (both `mutable: true`), which the component renders on its control.
 *
 * ```ts
 * componentWillLoad() {
 *   Object.assign(
 *     this,
 *     adoptHostAria(this.host, {
 *       ariaLabel: this.ariaLabel ?? undefined,
 *       ariaLabelledby: this.ariaLabelledby,
 *     }),
 *   );
 * }
 * ```
 */
export function adoptHostAria(host: HTMLElement, current: HostAria): HostAria {
  const ariaLabel = current.ariaLabel ?? host.getAttribute('aria-label') ?? undefined;
  const ariaLabelledby =
    current.ariaLabelledby ?? host.getAttribute('aria-labelledby') ?? undefined;
  // Removing the attribute resets the prop (Stencil's attribute callback): the values were read first.
  host.removeAttribute('aria-label');
  host.removeAttribute('aria-labelledby');
  const out: HostAria = {};
  if (ariaLabel) out.ariaLabel = ariaLabel;
  if (ariaLabelledby) out.ariaLabelledby = ariaLabelledby;
  return out;
}

/** Space-separated id lists joined, empty parts dropped; `undefined` when nothing is left. */
export function joinIds(...lists: Array<string | null | undefined | false>): string | undefined {
  return lists.filter(Boolean).join(' ').split(/\s+/).filter(Boolean).join(' ') || undefined;
}
