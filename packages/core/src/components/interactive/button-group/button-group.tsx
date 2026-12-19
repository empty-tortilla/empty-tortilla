import { Component, Element, Prop, Watch, h } from '@stencil/core';
import { observeChildren } from '../../../utils/observe-children';
import { whileConnected } from '../../../utils/while-connected';
import { adoptHostAria } from '../../../utils/form-control';

type ButtonEl = HTMLElement & { disabled?: boolean };

/**
 * `empty-tortilla-button-group` — headless visually-joined button group.
 *
 * Typical use: a segmented set of related actions or view toggles that read as one
 * unit — a text-alignment picker (Left/Center/Right), a view switcher (List/Grid),
 * pagination-style page-size buttons — rendered as touching, seamlessly-joined
 * buttons rather than separate ones with gaps between them.
 *
 * ```html
 * <empty-tortilla-button-group aria-label="Text alignment">
 *   <empty-tortilla-button label="Left"></empty-tortilla-button>
 *   <empty-tortilla-button label="Center"></empty-tortilla-button>
 *   <empty-tortilla-button label="Right"></empty-tortilla-button>
 * </empty-tortilla-button-group>
 * ```
 *
 * Not a replacement for `empty-tortilla-toggle-group`: this component has no concept
 * of a "selected" button at all — it's a pure layout/grouping wrapper around plain
 * `empty-tortilla-button` elements, each firing its own independent `emptyTortillaButtonClick`.
 * Reach for `toggle-group` instead when exactly one (or a fixed set) of the buttons
 * should represent a persistent selected state.
 *
 * Consumer places `empty-tortilla-button` children directly — this component owns
 * no button data itself, matching `empty-tortilla-timeline`/`empty-tortilla-avatar-group`'s
 * consumer-controlled-content architecture. Purely structural: no default joined-border
 * styling is applied (headless, no default styles) — join the buttons yourself, e.g.
 * `[data-empty-tortilla-component-name="button-group"] > *:not(:first-child) { margin-inline-start: -1px; }` plus
 * zeroing the inner border-radius on non-edge buttons (round only the first button's
 * leading corners and the last button's trailing corners).
 *
 * Setting `disabled` on the group cascades to every child `empty-tortilla-button`, including
 * one added while the group is disabled (native `<button disabled>` gives no equivalent "disable
 * this whole toolbar" cascade, so the group does it directly). Turning it off again re-enables
 * exactly the buttons the group disabled, never a button the consumer disabled for its own
 * reason.
 *
 * ## Slots
 * - (default) — the buttons
 *
 * ## Styling
 * - **Tailwind**: use `outerClass` prop
 * - **CSS**: target `[data-empty-tortilla-component-name="button-group"]`
 * - **Note**: each `empty-tortilla-button` child also has its own `[data-empty-tortilla-component-name="button-group"]`, so a
 *   bare `[data-empty-tortilla-component-name="button-group"]` CSS rule matches every button too — target
 *   `[data-empty-tortilla-component-name="button-group"]` to reach only this root.
 * - **Orientation CSS**: `[data-orientation="horizontal"]`, `[data-orientation="vertical"]` —
 *   `orientation` only affects this CSS hook and the buttons' own visual joining
 *   direction (horizontal row vs. vertical stack) — it carries no ARIA meaning.
 *   Deliberately not reflected as `aria-orientation`: that ARIA property is only
 *   valid on roles like `toolbar`/`slider`/`separator`, not `group` (axe:
 *   `aria-allowed-attr`). Reach for `role="toolbar"` plus real roving-tabindex
 *   arrow-key navigation instead of this component if you need an actual ARIA
 *   toolbar, not just visually-joined buttons.
 *
 * The outer element (outer container `<div>`, `role="group"`) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="button-group"]` or the `empty-tortilla-button-group` tag.
 */
@Component({
  tag: 'empty-tortilla-button-group',
  shadow: false,
})
export class EmptyTortillaButtonGroup {
  @Element() host!: HTMLElement;

  // --- Layout / semantics ---

  /**
   * Layout orientation. CSS-hook only (`data-orientation`) — no ARIA meaning,
   * see the class doc comment for why.
   */
  @Prop() orientation: 'horizontal' | 'vertical' = 'horizontal';

  /**
   * Accessible name for the group — recommended, since `role="group"` has no default label. A
   * host `aria-label` moves here.
   */
  @Prop({ mutable: true }) ariaLabel: string | null = null;

  /** Id(s) of the element(s) that name the group. A host `aria-labelledby` moves here. */
  @Prop({ mutable: true }) ariaLabelledby?: string;

  // --- State ---

  /** Disables every child `empty-tortilla-button`. */
  @Prop({ reflect: true }) disabled?: boolean;

  // --- Class props ---

  /** CSS class(es) on the outer `<div>`. */
  @Prop() outerClass?: string;

  /** The button observer; re-attached after a DOM move. */
  private wiring = whileConnected(() =>
    observeChildren(this.host, () => this.syncButtons(), { subtree: true }),
  );

  private getButtons(): HTMLElement[] {
    return Array.from(this.host.querySelectorAll<HTMLElement>('empty-tortilla-button'));
  }

  /** The buttons this group disabled, so turning `disabled` off re-enables exactly those. */
  private disabledByGroup = new Set<ButtonEl>();

  private syncButtons() {
    if (this.disabled) {
      this.getButtons().forEach((btn: ButtonEl) => {
        // A button the consumer disabled is theirs: it stays disabled when the group is enabled.
        if (btn.disabled || this.disabledByGroup.has(btn)) return;
        btn.disabled = true;
        this.disabledByGroup.add(btn);
      });
      return;
    }
    this.disabledByGroup.forEach((btn) => {
      btn.disabled = false;
    });
    this.disabledByGroup.clear();
  }

  @Watch('disabled')
  onDisabledChange() {
    this.syncButtons();
  }

  componentWillLoad() {
    Object.assign(
      this,
      adoptHostAria(this.host, {
        ariaLabel: this.ariaLabel ?? undefined,
        ariaLabelledby: this.ariaLabelledby,
      }),
    );
    this.syncButtons();
  }

  componentDidLoad() {
    this.wiring.start();
  }

  connectedCallback() {
    if (this.wiring.resume()) this.syncButtons();
  }

  disconnectedCallback() {
    this.wiring.stop();
  }

  render() {
    const orientation = this.orientation || 'horizontal';

    return (
      <div
        data-empty-tortilla-component-name="button-group"
        data-orientation={orientation}
        class={this.outerClass}
        role="group"
        aria-label={this.ariaLabel ?? undefined}
        aria-labelledby={this.ariaLabelledby}
      >
        <slot />
      </div>
    );
  }
}
