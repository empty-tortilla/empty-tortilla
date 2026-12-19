import { Component, Element, Prop, h } from '@stencil/core';
import { observeChildren } from '../../../utils/observe-children';
import { whileConnected } from '../../../utils/while-connected';
import { uniqueId } from '../../../utils/id';
import { FOCUSABLE_SELECTOR } from '../../../utils/focusable';
import { inputGroupLayout, writeDescription } from '../../../utils/describe-control';

/**
 * `empty-tortilla-input-group` — generic prefix/suffix/icon addon wrapper.
 *
 * A decorative box around a single control (a native `<input>`, `<select>`, or any
 * custom element) with optional leading/trailing content — a currency symbol, a unit
 * label, an icon, a copy/clear button. It holds no value and owns no interaction of
 * its own: the wrapped control keeps its own `id`/label/validation/events exactly as
 * if it weren't wrapped at all. `invalid`/`disabled` are visual-only mirrors the
 * consumer sets explicitly to match the wrapped control's own state (the same
 * "explicit wins over discovered" convention `empty-tortilla-field` already uses).
 *
 * ## How the addons are read
 * The one thing it writes: the `start` and `end` text describe the wrapped control, so a
 * reader says "Amount, entry, $ USD" as focus lands on it, not only in browse mode, where the
 * addons are loose text beside it. The addon wrappers carry ids and the control's
 * `aria-describedby` (a library control's `ariaDescribedby` prop, which it renders on its
 * role element) lists them after any description it already had, which is kept — the
 * description computation every reader and browser shares. Description, not name: the name
 * stays the control's label ("Amount"), and the unit qualifies the value. An addon that holds
 * a control (a copy or a clear button) is its own stop, read on its own, so it is left out,
 * and an addon with no text (an icon) adds nothing. The control is the single element in the
 * default slot, as `empty-tortilla-field` finds it; with none or several, nothing is written.
 *
 * Inside an `empty-tortilla-field`, the field looks through this box: its label, helper and
 * error go to the wrapped control, and the addons join that description ("Amount, entry, Before
 * tax, $ USD").
 *
 * ```html
 * <empty-tortilla-input-group>
 *   <span slot="start">$</span>
 *   <input type="number" placeholder="0.00" />
 *   <span slot="end">USD</span>
 * </empty-tortilla-input-group>
 * ```
 *
 * ## Why this doesn't compose `empty-tortilla-text-field` (or any other input)
 * This is deliberately control-agnostic, not a "text-field with addons" — the wrapped
 * control can be a native `<input>`/`<select>`, `empty-tortilla-autocomplete`, or any
 * third-party element. Hard-wiring a specific composed input here would remove that
 * (nothing to wrap a `<select>` with) and would duplicate `empty-tortilla-text-field`'s
 * own `prefix`/`suffix` slots, which already solve "icon next to the input" when a
 * full text-field (with its own label/helper/error) is what you want. Reach for
 * `empty-tortilla-input-group` instead when you need addon chrome around a control
 * that isn't a text-field at all, or a bare `<input>` without that label/helper/error
 * chrome (a toolbar filter, a table-cell editor). It still composes with the rest of
 * the library at the one layer that fits a generic wrapper: slot content — see the
 * `WithIcon`/`WithSelect` stories, which slot in `empty-tortilla-icon` and a native
 * `<select>` respectively to demonstrate that generality concretely.
 *
 * ## Slots
 * - `start` — content before the control (e.g. an icon, a currency symbol)
 * - (default) — the wrapped control
 * - `end` — content after the control (e.g. a unit, a clear/copy button)
 *
 * ## Styling
 * - **Tailwind**: use `outerClass`, `startClass`, `endClass`
 * - **CSS**: target `[data-part="..."]` selectors
 * - **State CSS**: `[data-empty-tortilla-component-name="input-group"][data-state="invalid"]`, `[data-state="disabled"]`
 *   (mirrors whatever the consumer sets via the `invalid`/`disabled` props — this
 *   component doesn't compute either itself)
 *
 * The outer element (outer container `<div>`) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="input-group"]` or the `empty-tortilla-input-group` tag.
 * @part start - `<span>` wrapping the `start` slot
 * @part end - `<span>` wrapping the `end` slot
 */
@Component({
  tag: 'empty-tortilla-input-group',
  shadow: false,
})
export class EmptyTortillaInputGroup {
  @Element() host!: HTMLElement;

  private _id = uniqueId('empty-tortilla-input-group');
  private _rootEl?: HTMLElement;
  /** The addon ids last written into the control's description. */
  private _written = new Set<string>();
  /** Re-reads the addons and the control on every change under the host (see "How the addons are read"). */
  private wiring = whileConnected(() =>
    observeChildren(this.host, () => this.describeControl(), {
      subtree: true,
      characterData: true,
    }),
  );

  // --- State (visual mirrors only — see class doc comment) ---

  /** Mirrors the wrapped control's invalid state, for `data-state`/styling only. */
  @Prop({ reflect: true }) invalid?: boolean;

  /** Mirrors the wrapped control's disabled state, for `data-state`/styling only. */
  @Prop({ reflect: true }) disabled?: boolean;

  // --- Class props ---

  /** CSS class(es) on the outer `<div>`. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the `start` slot wrapper. */
  @Prop() startClass?: string;

  /** CSS class(es) on the `end` slot wrapper. */
  @Prop() endClass?: string;

  componentDidLoad() {
    this.describeControl();
    this.wiring.start();
  }

  connectedCallback() {
    if (this.wiring.resume()) this.describeControl();
  }

  disconnectedCallback() {
    this.wiring.stop();
  }

  /** The `start`/`end` text into the control's description (see "How the addons are read"). */
  private describeControl() {
    const root = this._rootEl;
    if (!root) return;
    const { addons, control } = inputGroupLayout(root);
    if (!control) return;
    const ids = addons
      .filter((el) => !!el.textContent?.trim() && !el.querySelector(FOCUSABLE_SELECTOR))
      .map((el) => el.id);
    writeDescription(control, this._written, ids);
    this._written = new Set(ids);
  }

  render() {
    const state = this.disabled ? 'disabled' : this.invalid ? 'invalid' : 'default';

    return (
      <div
        data-empty-tortilla-component-name="input-group"
        data-state={state}
        class={this.outerClass}
        ref={(el) => (this._rootEl = el)}
      >
        <span data-part="start" id={`${this._id}-start`} class={this.startClass}>
          <slot name="start" />
        </span>
        <slot />
        <span data-part="end" id={`${this._id}-end`} class={this.endClass}>
          <slot name="end" />
        </span>
      </div>
    );
  }
}
