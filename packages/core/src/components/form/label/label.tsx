import { Component, Element, Prop, Watch, forceUpdate, h } from '@stencil/core';
import { SR_ONLY_STYLE } from '../../../utils/visually-hidden';

/** The tag `empty-tortilla-label` renders as (its `as` prop). */
export type LabelTag = 'label' | 'legend' | 'span';
/** The slot the label text is read from (its `contentSlotName` prop). */
export type ContentSlotName = 'label' | 'legend' | 'default';

/**
 * `empty-tortilla-label` — generic, reusable labeling primitive.
 *
 * Renders as a real `<label>` (the default), a `<legend>` (for grouped controls inside a
 * native `<fieldset>`), or a bare `<span>` (for controls that can't take a native `for`
 * association, wired instead via `aria-labelledby` using this component's `id`). Supports
 * optional leading/trailing content (an icon, avatar, image, badge, `<kbd>` — anything) via
 * `start`/`end` slots, and an optional, fully customizable required-field indicator.
 *
 * Composed internally by every form/grouping component in this library that needs a label —
 * see each component's own docs for how it wires `for`/`labelId` in.
 * Purely presentational: it never reaches into the DOM to alter an associated control's state.
 *
 * ## Slots
 * - `label` / `legend` / (default) — label text; which one is active is controlled by the
 *   `contentSlotName` prop. Falls back to the `label` prop.
 * - `start` — content before the label text (e.g. `<empty-tortilla-icon>`, `<empty-tortilla-avatar>`)
 * - `end` — content after the label text
 * - `required-indicator` — overrides the required-field indicator's content entirely; falls
 *   back to the `requiredIndicatorText` prop
 *
 * The required indicator is hidden from screen readers: the control it labels says
 * "required" itself (`aria-required`). A label whose control cannot — a group's legend — sets
 * `requiredText`, which is read with the label text and not shown.
 *
 * ## Styling
 * - **Tailwind**: use `outerClass`, `startClass`, `endClass`, `requiredIndicatorClass`
 * - **CSS**: target `[data-part="..."]` selectors
 * - **State CSS**: `[data-empty-tortilla-component-name="label"][data-state="invalid"]` (state vocabulary is whatever
 *   the composing parent passes through the `state` prop — this component defines none of its own)
 *
 * The outer element (the rendered outer element (`<label>`, `<legend>`, or `<span>` depending on `as`)) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="label"]` or the `empty-tortilla-label` tag.
 * @part start - `<span>` wrapping the `start` slot
 * @part end - `<span>` wrapping the `end` slot
 * @part required-indicator - `<span>` wrapping the `required-indicator` slot; only rendered when `required` is set
 * @part required-text - Visually hidden `<span>` with `requiredText`; only rendered when `required` and `requiredText` are set
 */
@Component({
  tag: 'empty-tortilla-label',
  shadow: false,
})
export class EmptyTortillaLabel {
  @Element() host!: HTMLElement;

  componentWillLoad() {
    // Custom elements default to display:inline, which sits as an extra,
    // non-participating box between this component's real rendered tag (<label>/
    // <legend>/<span>) and whatever it's composed into. Most consumers never notice —
    // but a <legend> specifically must be a literal DOM child of its <fieldset> for
    // the browser's native cutout-border rendering to apply, and this host sits
    // between them; a bare inline box can also introduce a subtle few-px layout
    // shift elsewhere (same class of bug as timeline-item's own display:contents
    // fix). display:contents removes the host from the box tree so the real
    // rendered tag behaves, for layout and native-rendering purposes, as if it
    // were the direct child of this component's own parent — restoring both.
    if (!this.host.style.display) {
      this.host.style.display = 'contents';
    }
  }

  // --- Content ---

  /** Text fallback for whichever slot `contentSlotName` selects. */
  @Prop() label?: string;

  /**
   * Which slot name the primary text content listens on. Lets this one component be composed
   * wherever a consuming component's own public slot is already named differently:
   * - `'label'` (default) — `<slot name="label">`, matching the dominant convention across
   *   text-field/select/combobox/checkbox/etc.
   * - `'legend'` — `<slot name="legend">`, for composing inside fieldset/radio-group/checkbox-group.
   * - `'default'` — a bare unnamed `<slot>`, for composing inside switch (whose public slot
   *   is unnamed).
   */
  @Prop() contentSlotName: ContentSlotName = 'label';

  // --- Association ---

  /**
   * Root tag to render:
   * - `'label'` (default) — a real `<label>`; `for` is rendered as `htmlFor`.
   * - `'legend'` — a `<legend>` for a native `<fieldset>`'s grouped controls; `for` is never
   *   rendered (legend has no `for` in the HTML spec). The legend sits inside this component's
   *   host, so it is not the fieldset's own child and does not name the group by itself: set
   *   `labelId` and point the fieldset's `aria-labelledby` at it.
   * - `'span'` — for controls that aren't natively labelable by `for` (e.g. a `role="button"`
   *   div); pair with `labelId` and have the composing parent set `aria-labelledby` on its
   *   own control to that id instead.
   */
  @Prop() as: LabelTag = 'label';

  /** Id of the control this label describes. Rendered as `htmlFor`, only when `as === 'label'`. */
  @Prop() for?: string;

  /**
   * Id to render on this component's own outer element. The composing parent sets this (and
   * typically wires it into its own control's `aria-labelledby`) when `as="span"` is used —
   * `empty-tortilla-label` never generates its own id.
   */
  @Prop() labelId?: string;

  /** Generic state pass-through, rendered verbatim as `data-state`. Not interpreted. */
  @Prop() state?: string;

  // --- Required indicator ---

  /** Shows the required-field indicator. */
  @Prop() required?: boolean;

  /** Fallback text for the `required-indicator` slot. */
  @Prop() requiredIndicatorText?: string;

  /**
   * Text a screen reader hears after the label when `required` is set, for a label whose
   * control cannot carry `aria-required` (a plain group's legend). Visually hidden. Leave it
   * unset when the control says "required" itself, or it is heard twice.
   */
  @Prop() requiredText?: string;

  // --- Class props ---

  /** CSS class(es) on the outer element. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the `start` slot wrapper. */
  @Prop() startClass?: string;

  /** CSS class(es) on the `end` slot wrapper. */
  @Prop() endClass?: string;

  /** CSS class(es) on the required-indicator wrapper. */
  @Prop() requiredIndicatorClass?: string;

  /**
   * A library control named by this label (`for` its host) reads its labels when it renders
   * (its accessible name is the label's text). If this label renders after it, as can happen
   * when the components' code loads in any order, the control would keep an empty name: so
   * tell it to render again once this label is in place.
   */
  componentDidLoad() {
    this.refreshTarget();
  }

  @Watch('for')
  onForChange() {
    this.refreshTarget();
  }

  private refreshTarget() {
    if (!this.for || this.as !== 'label') return;
    const target = this.host.ownerDocument?.getElementById(this.for);
    if (target && target.tagName.startsWith('EMPTY-TORTILLA-')) forceUpdate(target);
  }

  render() {
    // Inline fallbacks, not component defaults: newSpecPage()'s first pass doesn't apply a
    // non-mutable @Prop's declared initializer.
    const as = this.as || 'label';
    const contentSlotName = this.contentSlotName || 'label';
    // JSX resolves a capitalized identifier as the tag; lowercase `as` itself can't be used
    // directly in tag position (same technique as text.tsx's own dynamic-tag rendering).
    const Tag = as;

    const slotName =
      contentSlotName === 'default' ? undefined : contentSlotName === 'legend' ? 'legend' : 'label';

    return (
      <Tag
        data-empty-tortilla-component-name="label"
        data-state={this.state}
        class={this.outerClass}
        id={this.labelId}
        htmlFor={as === 'label' ? this.for : undefined}
      >
        <span data-part="start" class={this.startClass}>
          <slot name="start" />
        </span>
        {slotName ? <slot name={slotName}>{this.label}</slot> : <slot>{this.label}</slot>}
        {this.required && (
          <span
            data-part="required-indicator"
            class={this.requiredIndicatorClass}
            aria-hidden="true"
          >
            <slot name="required-indicator">{this.requiredIndicatorText ?? '*'}</slot>
          </span>
        )}
        {this.required && this.requiredText && (
          <span data-part="required-text" style={SR_ONLY_STYLE}>
            {` ${this.requiredText}`}
          </span>
        )}
        <span data-part="end" class={this.endClass}>
          <slot name="end" />
        </span>
      </Tag>
    );
  }
}
