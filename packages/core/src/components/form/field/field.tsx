import { Component, Element, Prop, State, Watch, h } from '@stencil/core';
import { adoptStrays, observeChildren } from '../../../utils/observe-children';
import { whileConnected } from '../../../utils/while-connected';
import { uniqueId } from '../../../utils/id';
import { hasHelper } from '../../../utils/form-control';
import {
  inputGroupLayout,
  isForwardingControl,
  writeDescription,
  type ForwardingControl,
} from '../../../utils/describe-control';
import { hasSlotContent } from '../../../utils/slots';
import { liveAttrs, type LiveMode } from '../../../utils/live';

/** The wrapper the field looks through to find its control (see "Slots"). */
const INPUT_GROUP_TAG = 'empty-tortilla-input-group';

/** Whether a component's render created `el` (Stencil's own mark), rather than the page. */
const rendered = (el: Element): boolean => !!(el as unknown as Record<string, unknown>)['s-hn'];

/**
 * `empty-tortilla-field` — generic field wrapper composing label + a slotted control +
 * helper/error text.
 *
 * Wraps a single, fully custom or external control with the same label/helper/error chrome
 * every form component in this library already builds in — for a consumer who wants that
 * chrome around a control this library doesn't ship, or who's composing one from raw HTML.
 * Internally composes `empty-tortilla-label` (forwarding `label`/`start`/`end`/`required-indicator`
 * straight through by slot name) for the label itself.
 *
 * ## Slots
 * - (default) — the control. If it's a single element with no reserved `slot` attribute and
 *   no `id`, `empty-tortilla-field` generates one, wires it into the label's `for` and the
 *   control's own `aria-describedby`. Set an explicit `for` prop to skip this discovery
 *   entirely — the consumer is then responsible for `id`/`aria-describedby` themselves,
 *   exactly like a raw `<label for>` always has been.
 *
 *   `for`/`id` alone only works for a natively "labelable" element (`<input>`, `<select>`,
 *   `<textarea>`, a real `<button>`, etc.) — it does **not** establish an accessible name for
 *   an ARIA widget like `role="listbox"`/`role="combobox"`, and an `aria-describedby` on a
 *   custom element's host describes nothing when the role sits on an element inside it.
 *   So a library control (an `empty-tortilla-*` element with `ariaLabelledby` and
 *   `ariaDescribedby` props: `listbox`, `calendar`, `knob`, `slider`, `switch`,
 *   `toggle-group`, `transfer`, `tree`, `radio`, and the text controls) is wired through
 *   those props, which it renders on its role element: `ariaLabelledby` is the field's label
 *   (given an id, `labelId` or `<control id>-label`) unless the control is named already
 *   (its own `ariaLabelledby` or `ariaLabel`), and `ariaDescribedby` gets the helper and
 *   error ids after any the consumer gave it. So "Favorite fruit, list box, Pick one" in
 *   every reader, by the accessible-name and description computations' first rule. A
 *   consumer's own `aria-labelledby` on such a widget still works, as the Default story
 *   shows. Any other custom element gets the host attribute, as a native control does.
 *
 *   An `empty-tortilla-input-group` is a box around a control, not a control: the field looks
 *   through it and wires the single control inside (native or library, as above). The label's
 *   `for`, the name and the description land on the element that takes focus, and the group's
 *   own `start`/`end` text stays in that description next to the helper. With no control in
 *   the group, or several, nothing is wired, as with several controls in the field itself.
 *
 *   A control added after load (a framework's conditional child, `appendChild`) is picked up
 *   as it arrives: moved into the `control` part and wired like one that was there from the
 *   start. Removing the control and adding another wires the new one. This is for a field the
 *   page wrote; a field rendered by another Stencil component is left to that component's
 *   renderer.
 * - `label` — forwarded to the nested `empty-tortilla-label`'s own `label` slot
 * - `start` / `end` — forwarded to the nested `empty-tortilla-label`'s `start`/`end` slots
 * - `required-indicator` — forwarded to the nested `empty-tortilla-label`'s own slot
 * - `helper` — helper text below the control; falls back to the `helperText` prop
 * - `error` — error message; only rendered when `invalid` is set; falls back to `errorText`
 *
 * ## Styling
 * - **Tailwind**: use `outerClass`, `controlClass`, `helperClass`, `errorClass`, plus
 *   the label-forwarded `labelClass`/`startClass`/`endClass`/`requiredIndicatorClass`
 * - **CSS**: target `[data-part="..."]` selectors — the label's own parts (`start`/`end`/
 *   `required-indicator`) live one level deeper, inside the nested `empty-tortilla-label`
 * - **State CSS**: `[data-empty-tortilla-component-name="field"][data-state="invalid"]`, `[data-state="disabled"]`
 *
 * A *group* of controls under one legend is `empty-tortilla-fieldset`, which carries the same
 * helper/error/required chrome around a native `<fieldset>`; this component is for exactly one.
 *
 * `hideLabel` drops the label and keeps the rest: a control that lays its own label out
 * beside the box (`checkbox`) or names a group of widgets through `aria-labelledby`
 * (`time-picker inline`) composes this component for helper/error only.
 *
 * The outer element (outer `<div>`) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="field"]` or the `empty-tortilla-field` tag.
 * @part control - `<div>` wrapping the default-slot control content
 * @part helper - Helper text `<span>`; rendered only when there is helper text (`helperText`
 *   or the `helper` slot), so a margin on it adds no space under a field without one
 * @part error - Error message `<span>`, `role="alert"`
 */
@Component({
  tag: 'empty-tortilla-field',
  shadow: false,
})
export class EmptyTortillaField {
  @Element() host!: HTMLElement;

  /** The child observer, wired while connected so a moved field keeps tracking its control. */
  private wiring = whileConnected(() =>
    // subtree: true — for a shadow:false component, the host's own DIRECT children are
    // this component's own rendered output (there's no shadow boundary), so the unnamed
    // slot's real content ends up one level deeper, relocated inside [data-part="control"]
    // by Stencil's own render/patch step. Watching the whole subtree (rather than just
    // direct children) is what actually observes that relocated content changing.
    observeChildren(this.host, () => this.resync(), { subtree: true, attributeFilter: ['id'] }),
  );
  /** Id we generated for the discovered control ourselves, so a later resync can tell a
   *  consumer-supplied id apart from one of our own and safely replace only the latter. */
  private _generatedControlId: string | null = null;

  // --- Association ---

  /**
   * Explicit id of the control this field describes. When set, auto-discovery is skipped
   * entirely. When unset, `empty-tortilla-field` auto-discovers a single, unreserved-slot
   * direct-child control and wires it up itself (see the `## Slots` doc above).
   */
  @Prop() for?: string;

  // --- Label pass-through ---

  /** Text fallback for the label's `label`/`legend` slot. */
  @Prop() label?: string;

  /**
   * Omits the nested label entirely. For a composing control that renders its own label
   * somewhere `field`'s label-first layout cannot put it — beside the box, as `checkbox`
   * does — but still wants this component's helper/error chrome and ids. `for` stays the
   * base for those ids (`<for>-helper`, `<for>-error`).
   */
  @Prop() hideLabel?: boolean;

  /**
   * `id` for the nested label, so a control that cannot be named by `for` — a `role="group"`
   * or `role="slider"` div — can point `aria-labelledby` at it.
   */
  @Prop() labelId?: string;

  /** CSS class(es) on the nested label's root. */
  @Prop() labelClass?: string;

  /** CSS class(es) on the label's `start` slot wrapper. */
  @Prop() startClass?: string;

  /** CSS class(es) on the label's `end` slot wrapper. */
  @Prop() endClass?: string;

  /** Shows the label's required-field indicator. */
  @Prop() required?: boolean;

  /** Fallback text for the label's `required-indicator` slot. */
  @Prop() requiredIndicatorText?: string;

  /** CSS class(es) on the label's required-indicator wrapper. */
  @Prop() requiredIndicatorClass?: string;

  // --- State ---

  /** Visual/`data-state` only — not cascaded onto the slotted control. */
  @Prop({ reflect: true }) disabled?: boolean;

  /**
   * Overrides the derived `data-state` (and the nested label's `state`) — for a composing
   * control whose own state ladder (`focused`, `readonly`, `open`…) is richer than the
   * disabled/invalid/default this component derives on its own.
   */
  @Prop() state?: string;

  /** Marks the field as invalid, showing the error slot/message. */
  @Prop({ reflect: true }) invalid?: boolean;

  // --- Helper / error ---

  /** Helper text shown below the control. */
  @Prop() helperText?: string;

  /** Error message shown when `invalid` is set. */
  @Prop() errorText?: string;

  /**
   * How urgently a screen reader hears the error message when it appears: `'polite'`
   * (default) waits for a pause, `'assertive'` interrupts, `'off'` says nothing. The message
   * is `role="alert"` while it speaks and loses the role when off.
   */
  @Prop() errorLive: LiveMode = 'polite';

  // --- Class props ---

  /** CSS class(es) on the outer element. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the `control` part, the `<div>` wrapping the slotted control. */
  @Prop() controlClass?: string;

  /**
   * The former name of `controlClass`, still honoured when `controlClass` is unset.
   * @deprecated Use `controlClass`.
   */
  @Prop() controlWrapperClass?: string;

  /** CSS class(es) on the helper `<span>`. */
  @Prop() helperClass?: string;

  /** CSS class(es) on the error `<span>`. */
  @Prop() errorClass?: string;

  // --- Internal state ---

  /** Id of the auto-discovered control, once `syncControl()` has resolved one. Drives a
   *  re-render so the label's `for` and the helper/error ids pick it up once known — the
   *  first render (before `componentDidLoad`) has no control id yet when `for` is unset. */
  @State() private _controlId?: string;

  /** The label id last written to a library control's `ariaLabelledby` (see "Slots"). */
  private _forwardedLabelledby?: string;

  /** The discovered control is a library control wired through its props (see "Slots"). */
  @State() private _forwards = false;

  /** Whether the `helper` slot is filled: re-read on a mutation, so a hint slotted after load
   *  renders the helper part (which is left out while there is no helper text at all). */
  @State() private _helperSlotted = false;

  componentWillLoad() {
    this._helperSlotted = hasSlotContent(this.host, 'helper');
  }

  componentDidLoad() {
    this.syncControl();
    this.wiring.start();
  }

  /** The description follows the helper and the error at once, not at the next DOM change. */
  @Watch('invalid')
  @Watch('helperText')
  @Watch('label')
  @Watch('hideLabel')
  onDescriptionChange() {
    this.syncControl();
  }

  connectedCallback() {
    // After a move: observe again, and pick up whatever changed while detached.
    if (this.wiring.resume()) this.resync();
  }

  disconnectedCallback() {
    this.wiring.stop();
  }

  private resync() {
    // A control appended to the host after load stays its direct child: the slot polyfill
    // relocates children only at a render. It is moved into the control box, where it belongs
    // and where `findControl` looks. Content for a named slot (label, start, end, helper,
    // error) is left where it is: those slots sit elsewhere, and a render places them.
    //
    // Only what the page itself put there. A field another component renders (a text field's,
    // a select's) and any child a component's render created belong to the renderer, which
    // puts its nodes back under the host before each patch and relocates them after: moving
    // one in between left the two fighting over it (controls stuck mid-update, a page that
    // stopped answering). The renderer marks every element it creates with the tag of the
    // component that rendered it (`s-hn`); the page's own elements carry no such mark.
    if (!rendered(this.host))
      adoptStrays(this.host, this.host.querySelector('[data-part="control"]'), {
        accept: (el) => !el.hasAttribute('slot') && !rendered(el),
      });
    const slotted = hasSlotContent(this.host, 'helper');
    if (slotted !== this._helperSlotted) this._helperSlotted = slotted;
    this.syncControl();
  }

  /**
   * The single element Stencil relocated into the unnamed default slot's rendered position
   * ([data-part="control"]), if there's exactly one. Deliberately scoped to that wrapper
   * rather than `this.host.children` — for a shadow:false component the host's own direct
   * children ARE this component's own rendered root (see the MutationObserver comment above),
   * not the original slotted content.
   */
  private findControl(): HTMLElement | undefined {
    const wrapper = this.host.querySelector<HTMLElement>('[data-part="control"]');
    if (!wrapper) return undefined;
    const candidates = Array.from(wrapper.children).filter(
      (el) => el.tagName.toLowerCase() !== 'slot-fb',
    );
    const only = candidates.length === 1 ? (candidates[0] as HTMLElement) : undefined;
    if (only?.tagName.toLowerCase() !== INPUT_GROUP_TAG) return only;
    // A box around the control (see "Slots"): the control is the one inside it. Until the
    // group has rendered there is nothing to wire, and its rendering is a mutation under this
    // host, so the observer comes back here. Never the group's host: it has no role.
    const root = Array.from(only.children).find(
      (el) => el.getAttribute('data-empty-tortilla-component-name') === 'input-group',
    );
    return root ? inputGroupLayout(root).control : undefined;
  }

  /**
   * Explicit `for` wins over discovery (see the `for` prop's own doc comment) — when set,
   * this performs no id/`aria-describedby` writes at all. Otherwise finds the single
   * unreserved-slot control (skipped entirely if there's zero or more than one — a
   * documented limitation, not a silent failure, mirroring `input-otp`'s own existing
   * "can't cleanly associate with one element" situation), assigns it an id if it doesn't
   * have one, and writes `aria-describedby` onto it (accumulating with whatever
   * `aria-describedby` it may already carry, replacing only entries this component itself
   * previously wrote).
   */
  private syncControl() {
    if (this.for) return;

    const control = this.findControl();
    if (!control) return;

    let controlId = control.id;
    if (!controlId) {
      controlId = this._generatedControlId ?? uniqueId('empty-tortilla-field');
      this._generatedControlId = controlId;
      control.setAttribute('id', controlId);
    } else if (this._generatedControlId && controlId !== this._generatedControlId) {
      // The consumer replaced the id we generated with their own — stop tracking it.
      this._generatedControlId = null;
    }

    const describedbyIds = [
      ...(hasHelper(this.host, this.helperText) ? [`${controlId}-helper`] : []),
      ...(this.invalid ? [`${controlId}-error`] : []),
    ];
    // Ours are `<id>-helper` / `<id>-error`, for the current id and the one before it (an id
    // the consumer replaced leaves its entries behind otherwise).
    const ours = new Set<string>();
    for (const base of [controlId, this._controlId]) {
      if (base) ours.add(`${base}-helper`).add(`${base}-error`);
    }
    writeDescription(control, ours, describedbyIds);
    const forwards = isForwardingControl(control);
    if (forwards) this.forwardLabel(control, controlId);

    if (forwards !== this._forwards) this._forwards = forwards;
    if (controlId !== this._controlId) this._controlId = controlId;
  }

  /**
   * A library control is named through its `ariaLabelledby` prop, which it renders on its role
   * element (see "Slots"): the field's label, unless the control has a name of its own (one
   * the consumer gave it, or an `ariaLabel`), which is kept.
   */
  private forwardLabel(control: ForwardingControl, controlId: string) {
    const labelled = !this.hideLabel && (!!this.label || hasSlotContent(this.host, 'label'));
    const labelId = this.labelId ?? `${controlId}-label`;
    const current = control.ariaLabelledby || undefined;
    const ownName = (!!current && current !== this._forwardedLabelledby) || !!control.ariaLabel;
    const next = ownName ? current : labelled ? labelId : undefined;
    if (next !== current) control.ariaLabelledby = next;
    this._forwardedLabelledby = !ownName && next ? next : undefined;
  }

  render() {
    const state = this.state ?? (this.disabled ? 'disabled' : this.invalid ? 'invalid' : 'default');
    const resolvedFor = this.for ?? this._controlId;
    // A library control is named by reference: the label needs an id (see "Slots").
    const labelId =
      this.labelId ?? (this._forwards && this._controlId ? `${this._controlId}-label` : undefined);

    return (
      <div data-empty-tortilla-component-name="field" data-state={state} class={this.outerClass}>
        {!this.hideLabel && (
          <empty-tortilla-label
            for={resolvedFor}
            labelId={labelId}
            label={this.label}
            required={this.required}
            requiredIndicatorText={this.requiredIndicatorText}
            state={state}
            outerClass={this.labelClass}
            startClass={this.startClass}
            endClass={this.endClass}
            requiredIndicatorClass={this.requiredIndicatorClass}
          >
            <slot name="label" />
            <slot name="start" />
            <slot name="end" />
            <slot name="required-indicator" />
          </empty-tortilla-label>
        )}

        <div
          data-part="control"
          data-state={state}
          class={this.controlClass ?? this.controlWrapperClass}
        >
          <slot />
        </div>

        {(this._helperSlotted || !!this.helperText) && (
          <span
            data-part="helper"
            data-state={state}
            class={this.helperClass}
            id={resolvedFor ? `${resolvedFor}-helper` : undefined}
          >
            <slot name="helper">{this.helperText}</slot>
          </span>
        )}

        {this.invalid && (
          <span
            data-part="error"
            data-state="invalid"
            class={this.errorClass}
            id={resolvedFor ? `${resolvedFor}-error` : undefined}
            {...liveAttrs(this.errorLive, 'polite', { role: 'alert' })}
          >
            <slot name="error">{this.errorText}</slot>
          </span>
        )}
      </div>
    );
  }
}
