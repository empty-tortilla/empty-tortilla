import { Component, Element, Prop, h } from '@stencil/core';
import { hasSlotContent } from '../../../utils/slots';
import { resolveDirection } from '../../../utils/direction';
import { SR_ONLY_STYLE } from '../../../utils/visually-hidden';
import { liveAttrs, type LiveMode } from '../../../utils/live';

/**
 * `empty-tortilla-status` — a status dot with a real, readable meaning.
 *
 * Two shapes, one component:
 *
 * - **Inline** (the default) — a dot beside a label, for a row in a list of servers or people.
 * - **Indicator** — pass `indicator` and slot the thing being marked, and the dot is pinned to
 *   its corner: the presence dot on an avatar, the unread pip on a bell. This is the half a
 *   consumer cannot trivially hand-roll, since it needs a positioned wrapper, a logical
 *   offset that survives RTL, and a translate that keeps the dot centred on the corner rather
 *   than tucked inside it.
 *
 * ```html
 * <empty-tortilla-status status="online" label="Online"></empty-tortilla-status>
 *
 * <empty-tortilla-status indicator status="online" placement="bottom-end">
 *   <img src="avatar.jpg" alt="Ada Lovelace" />
 * </empty-tortilla-status>
 * ```
 *
 * ## The colour is never the message
 * A bare coloured dot is meaningless to a screen reader and ambiguous to anyone who cannot
 * separate the hues — and status colours are conventionally red and green, the single worst
 * pair for that. So the dot is always `aria-hidden` decoration, and the meaning is carried by
 * text: visible when `label` is given, visually hidden otherwise. There is no configuration to
 * turn that off.
 *
 * `live="polite"` adds `role="status"` + `aria-live="polite"` for an indicator that *changes*
 * while the page is open (a peer coming online), so the change is announced rather than merely
 * present (`"assertive"` interrupts instead). Leave it `"off"` (the default) for a status
 * rendered once on load, or a list of them will announce in chorus.
 *
 * ## Slots
 * - _(default)_ — in `indicator` mode, the element the dot is pinned to; ignored otherwise
 * - `label` — the visible label; falls back to the `label` prop
 * - `dot` — replaces the default dot entirely with your own glyph (a count, an icon)
 *
 * ## Styling
 * - **Tailwind**: `outerClass`/`dotClass`/`labelClass`
 * - **CSS**: target `[data-empty-tortilla-component-name="status"]` for the outer element, then
 *   `[data-part="dot"|"label"]` within it
 * - **State CSS**: `[data-empty-tortilla-component-name="status"][data-state="online"|"offline"|…]`
 *
 * The outer element (outer `<span>`; positioned in `indicator` mode) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="status"]` or the `empty-tortilla-status` tag.
 * @part anchor - `<span>` wrapping the slotted content, `indicator` mode only
 * @part dot - The indicator itself, `aria-hidden`
 * @part label - Label `<span>`, visible when there is label content
 */
@Component({
  tag: 'empty-tortilla-status',
  shadow: false,
})
export class EmptyTortillaStatus {
  @Element() host!: HTMLElement;

  /**
   * The status. The listed values are conventions rather than a closed set — any string is
   * accepted and reflected onto `data-state`, so a domain with its own vocabulary
   * (`deploying`, `quarantined`) styles the same way.
   */
  @Prop({ reflect: true }) status: string = 'default';

  /** Visible label. Falls back to the `label` slot; when neither is given, `statusLabel`
   * is rendered visually hidden so the dot is still announced. */
  @Prop() label?: string;

  /**
   * What assistive tech reads when there is no visible label. Defaults to the `status` value
   * itself, which is usually already a word ("online"); set it to translate or to say
   * something more useful than a machine token.
   */
  @Prop() statusLabel?: string;

  /**
   * How urgently a screen reader hears this status change: `'off'` (default) is not a live
   * region, `'polite'` waits for a pause, `'assertive'` interrupts. See the class doc.
   */
  @Prop() live: LiveMode = 'off';

  /**
   * Pins the dot to the corner of the slotted content instead of sitting inline beside a
   * label — the presence dot on an avatar, the unread pip on a bell.
   */
  @Prop({ reflect: true }) indicator?: boolean;

  /** Which corner the dot sits on, in `indicator` mode. */
  @Prop() placement: 'top-start' | 'top-end' | 'bottom-start' | 'bottom-end' = 'bottom-end';

  /**
   * How far the dot is nudged out of the corner, as any CSS length. The default sits it
   * straddling the edge, which is what reads as "on" the avatar rather than "inside" it.
   */
  @Prop() offset: string = '0px';

  /** CSS class(es) on the outer `<span>`. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the anchor `<span>` (`indicator` mode only). */
  @Prop() anchorClass?: string;

  /** CSS class(es) on the dot. */
  @Prop() dotClass?: string;

  /** CSS class(es) on the label `<span>`. */
  @Prop() labelClass?: string;

  /**
   * Corner placement, expressed with logical inset properties so it mirrors under RTL without
   * a second set of rules — `inset-inline-end` is the right edge in LTR and the left in RTL,
   * which is exactly what "the end corner" should mean. The translate pulls the dot half its
   * own size outwards so it straddles the edge rather than sitting inside it; it is a
   * percentage of the dot, so it stays correct whatever size the consumer styles it.
   */
  private indicatorStyle() {
    const offset = this.offset ?? '0px';
    const placement = this.placement ?? 'bottom-end';
    const [block, inline] = placement.split('-') as ['top' | 'bottom', 'start' | 'end'];

    // The insets are logical and mirror on their own, but `translate` has no logical form —
    // it is always physical. So in RTL the inline nudge has to be flipped by hand, or the dot
    // is pushed *into* the avatar instead of out past its corner. This is the same trap the
    // library-wide RTL sweep was about: mirroring half of a positioning scheme is worse than
    // mirroring none of it.
    const rtl = resolveDirection(this.host) === 'rtl';
    const outward = inline === 'end' ? 1 : -1;
    const x = `${outward * (rtl ? -1 : 1) * 50}%`;
    const y = block === 'bottom' ? '50%' : '-50%';

    return {
      position: 'absolute' as const,
      [block === 'top' ? 'insetBlockStart' : 'insetBlockEnd']: offset,
      [inline === 'start' ? 'insetInlineStart' : 'insetInlineEnd']: offset,
      transform: `translate(${x}, ${y})`,
    };
  }

  render() {
    const status = this.status ?? 'default';
    const hasVisibleLabel = !!this.label || hasSlotContent(this.host, 'label');
    const isIndicator = !!this.indicator;

    const dot = (
      <span
        data-part="dot"
        class={this.dotClass}
        // Decoration by construction: the text below is the only thing that carries meaning.
        aria-hidden="true"
        style={isIndicator ? this.indicatorStyle() : undefined}
      >
        <slot name="dot" />
      </span>
    );

    const label = hasVisibleLabel ? (
      <span data-part="label" class={this.labelClass}>
        <slot name="label">{this.label}</slot>
      </span>
    ) : (
      <span data-part="label" class={this.labelClass} style={SR_ONLY_STYLE}>
        {this.statusLabel ?? status}
      </span>
    );

    return (
      <span
        data-empty-tortilla-component-name="status"
        data-state={status}
        data-placement={isIndicator ? (this.placement ?? 'bottom-end') : undefined}
        class={this.outerClass}
        {...liveAttrs(this.live, 'off', { offIsNone: true })}
        // Inline, not a class: the dot is absolutely positioned against this box, so if the
        // consumer has not made it a containing block the dot escapes to the nearest
        // positioned ancestor — usually the page. A functional requirement of the mode, not
        // decoration.
        //
        // `display: inline-block` is part of that requirement, not a style opinion: the outer element
        // is a <span>, and an absolutely-positioned child of an *inline* containing block is
        // resolved against a fragment box, which Firefox and Chromium disagree about — the
        // dot landed on the correct corner in Chromium and the wrong one in Firefox. A
        // block-level containing block removes the ambiguity.
        style={isIndicator ? { position: 'relative', display: 'inline-block' } : undefined}
      >
        {isIndicator && (
          <span data-part="anchor" class={this.anchorClass}>
            <slot />
          </span>
        )}
        {dot}
        {label}
      </span>
    );
  }
}
