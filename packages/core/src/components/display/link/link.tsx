import { Component, Element, Event, EventEmitter, Prop, State, h } from '@stencil/core';
import { hasDefaultSlotContent } from '../../../utils/slots';
import { SR_ONLY_STYLE } from '../../../utils/visually-hidden';
import { sanitizeHref } from '../../../utils/sanitize-href';

/**
 * `empty-tortilla-link` — headless anchor wrapper.
 *
 * Renders a real `<a>` when given a safe `href` (see `sanitizeHref` — blocks
 * unsafe schemes like `javascript:`); falls back to a `<span>` when `href`
 * is absent/unsafe or when `disabled` is set. Native `<a>` has no `disabled`
 * attribute, so a disabled link is rendered as `role="link"
 * aria-disabled="true"` on a `<span>` instead — the standard pattern (cf.
 * `empty-tortilla-breadcrumb-item`'s `current` state, which renders the same
 * way for the same reason).
 *
 * ## Slots
 * - (default) — link content; falls back to the `label` prop
 * - `start-icon` — icon placed before the content
 * - `end-icon` — icon placed after the content (typical spot for an
 *   external-link glyph when `external` is set)
 *
 * ## External links
 * Set `external` to default `target="_blank"` with a safe `rel="noopener
 * noreferrer"` (both still overridable via the `target`/`rel` props). Purely
 * a target/rel convenience — this component doesn't inject visible "opens in
 * a new tab" text; render that (or an icon in `end-icon`) yourself if your
 * design calls for it.
 *
 * ## Styling
 * - **Tailwind**: use `outerClass`, `startIconClass`, `endIconClass` props
 * - **CSS**: target `[data-empty-tortilla-component-name="link"]`, `[data-part="start-icon"]`, `[data-part="end-icon"]`
 * - **State CSS**: `[data-empty-tortilla-component-name="link"][data-state="default|disabled"]`
 *
 * The outer element (the `<a>` or `<span>` element) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="link"]` or the `empty-tortilla-link` tag.
 * @part start-icon - The `<span>` wrapping the start-icon slot
 * @part end-icon - The `<span>` wrapping the end-icon slot
 */
@Component({
  tag: 'empty-tortilla-link',
  shadow: false,
})
export class EmptyTortillaLink {
  @Element() host!: HTMLElement;

  // --- Content ---

  /** URL to link to. Renders an `<a>` when set to a safe value; see `sanitizeHref`. */
  @Prop() href?: string;

  /** Fallback text content when no default slot content is provided. */
  @Prop() label?: string;

  // --- Behavior ---

  /** Native `target` attribute passthrough. */
  @Prop() target?: '_self' | '_blank' | '_parent' | '_top';

  /** Native `rel` attribute passthrough. Overrides the `external` default. */
  @Prop() rel?: string;

  /**
   * Convenience for outbound links: defaults `target` to `_blank` (when
   * `target` isn't explicitly set) and, whenever the resolved target is
   * `_blank`, defaults `rel` to `"noopener noreferrer"` (when `rel` isn't
   * explicitly set) — `window.opener` access and referrer leakage are the
   * two well-known risks of an unguarded `target="_blank"`.
   */
  @Prop() external: boolean = false;

  /**
   * Disables the link. Native `<a>` has no `disabled` attribute, so this
   * renders a `<span role="link" aria-disabled="true">` instead of an `<a>`,
   * regardless of `href`.
   */
  @Prop({ reflect: true }) disabled?: boolean;

  // --- Class props ---

  /** CSS class(es) on the outer element. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the start-icon wrapper `<span>`. */
  @Prop() startIconClass?: string;

  /** CSS class(es) on the end-icon wrapper `<span>`. */
  @Prop() endIconClass?: string;

  // --- ARIA ---

  /**
   * Accessible label. Use when the link has no visible text (e.g. icon-only). While there is no
   * usable `href` (and it is not disabled) it is rendered as visually hidden text, since the
   * role-less fallback `<span>` cannot carry an `aria-label`; the visible content is then
   * `aria-hidden`, so only the label is read, as it would be on the `<a>`.
   */
  @Prop({ mutable: true }) ariaLabel: string | null = null;

  /** Space-separated list of element IDs that describe this link. */
  @Prop({ mutable: true }) ariaDescribedby?: string;

  /**
   * Marks the link as the current one of a set: `'page'` for the page being shown (a site
   * navigation, a table of contents), or `'step'`, `'location'`, `'date'`, `'time'`, `'true'`.
   * Rendered as `aria-current` on the `<a>` (and on a disabled `role="link"`), where a screen
   * reader announces it and a stylesheet can find it: `[aria-current]`. An `aria-current`
   * attribute on the host is moved there too.
   */
  @Prop({ mutable: true }) current?: 'page' | 'step' | 'location' | 'date' | 'time' | 'true';

  // --- Events ---

  /** Fires on click of the rendered `<a>`. Never fires when `disabled` (no `<a>` is rendered). */
  @Event() emptyTortillaLinkClick!: EventEmitter<MouseEvent>;

  /**
   * Whether the consumer put real content in the default slot. Resolved here rather than
   * left to a `<slot>` with JSX fallback children: Stencil's light-DOM polyfill counts *any* child node
   * as assigned content — a whitespace text node or an HTML comment included — and hides the
   * `<slot-fb>` fallback when it finds one, so pretty-printed markup with the closing tag on
   * its own line would silently render nothing. `hasDefaultSlotContent` ignores blank text
   * and comments. (Browser-only: mock-doc does not reproduce it.)
   */
  @State() private hasSlottedContent = false;

  componentWillLoad() {
    this.hasSlottedContent = hasDefaultSlotContent(this.host);
    // Capture prop values before stripping ARIA attributes from the host.
    // Stencil syncs attribute removals back to props, so we must save the
    // values first to avoid losing them before render.
    const ariaLabel = this.ariaLabel ?? this.host.getAttribute('aria-label');
    const ariaDescribedby = this.ariaDescribedby ?? this.host.getAttribute('aria-describedby');
    const current = this.current ?? this.host.getAttribute('aria-current');
    // Strip ARIA attributes from the host so they don't sit on a role-less
    // custom element (axe: aria-prohibited-attr / wcag412).
    this.host.removeAttribute('aria-label');
    this.host.removeAttribute('aria-describedby');
    this.host.removeAttribute('aria-current');
    if (ariaLabel) this.ariaLabel = ariaLabel;
    if (ariaDescribedby) this.ariaDescribedby = ariaDescribedby;
    if (current) this.current = current as EmptyTortillaLink['current'];
  }

  private handleClick = (e: MouseEvent) => {
    this.emptyTortillaLinkClick.emit(e);
  };

  render() {
    const isDisabled = !!this.disabled;
    const safeHref = this.href ? sanitizeHref(this.href) : undefined;
    const renderAsAnchor = !!safeHref && !isDisabled;
    const state = isDisabled ? 'disabled' : 'default';

    const target = this.target ?? (this.external ? '_blank' : undefined);
    const rel = this.rel ?? (target === '_blank' ? 'noopener noreferrer' : undefined);

    // The role-less fallback carries its name as hidden text, so the visible content is hidden
    // from assistive tech the way an aria-label would replace it (no "Go home Home").
    const spokenLabel = !renderAsAnchor && !isDisabled && this.ariaLabel ? this.ariaLabel : '';
    const hide = spokenLabel ? 'true' : undefined;
    const text = this.hasSlottedContent ? <slot /> : this.label;
    const content = [
      <span data-part="start-icon" class={this.startIconClass} aria-hidden={hide}>
        <slot name="start-icon" />
      </span>,
      spokenLabel ? <span aria-hidden="true">{text}</span> : text,
      <span data-part="end-icon" class={this.endIconClass} aria-hidden={hide}>
        <slot name="end-icon" />
      </span>,
    ];

    return renderAsAnchor ? (
      <a
        data-empty-tortilla-component-name="link"
        data-state={state}
        class={this.outerClass}
        href={safeHref}
        target={target}
        rel={rel}
        aria-label={this.ariaLabel ?? undefined}
        aria-describedby={this.ariaDescribedby}
        aria-current={this.current}
        onClick={this.handleClick}
      >
        {content}
      </a>
    ) : (
      // Disabled: a `role="link"`, which may be named. Without a usable href (missing, or
      // refused by sanitizeHref) it is a role-less span, which may not: aria-label there is
      // prohibited and dropped, so the name is visually hidden text instead (aria-describedby
      // is global, so it stays).
      <span
        data-empty-tortilla-component-name="link"
        data-state={state}
        class={this.outerClass}
        role={isDisabled ? 'link' : undefined}
        aria-disabled={isDisabled ? 'true' : undefined}
        aria-label={isDisabled ? (this.ariaLabel ?? undefined) : undefined}
        aria-describedby={this.ariaDescribedby}
        aria-current={isDisabled ? this.current : undefined}
      >
        {content}
        {spokenLabel && <span style={SR_ONLY_STYLE}>{spokenLabel}</span>}
      </span>
    );
  }
}
