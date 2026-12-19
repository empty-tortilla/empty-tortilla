import { Component, Element, Event, EventEmitter, Method, Prop, Watch, h } from '@stencil/core';
import { readHash, setDisclosureHidden, writeHash } from '../../../utils/disclosure';
import { uniqueId } from '../../../utils/id';

/**
 * `empty-tortilla-collapsible` — single expandable region with trigger + content.
 *
 * A simpler alternative to `empty-tortilla-accordion` when you only need one
 * collapsible region (e.g. show/hide details, expand/collapse panel). Also
 * known elsewhere as "Disclosure" (the WAI-ARIA APG pattern name this
 * component implements — see the ARIA note below); named `collapsible` here
 * to match the more common naming in the wider component-library ecosystem
 * (Radix, Base UI, Ark UI), and to pair naturally with `empty-tortilla-accordion`
 * (which composes this component internally for each of its items).
 *
 * ## Slots
 * - `trigger`      — the clickable header; falls back to the `triggerText` prop
 * - `trigger-icon` — optional icon (e.g. chevron) on the trigger; rotates via `data-state`
 * - (default)      — the collapsible content
 *
 * ## Styling
 * - **Tailwind**: use `*Class` props
 * - **CSS**: target `[data-empty-tortilla-component-name="collapsible"]` for the outer element, then
 *   `[data-part="trigger"|"trigger-icon"|"content"]` within it
 * - **State CSS**: `[data-state="open"]`, `[data-state="closed"]`
 *
 * ## Open state and events
 * `open` is the state (set it, or call `show()`/`hide()`); `defaultOpen` the start state when
 * `open` is not set. `emptyTortillaCollapsibleOpen`/`Close` fire when the user opens or closes
 * it (the trigger, find in page, the URL fragment) and when `open` changes from outside, never
 * for the state it loads in. In `manual` mode they are requests: the state is the composing
 * component's to change.
 *
 * ## Reduced motion
 * When `disableAnimations` is `true`, `data-no-animation` is added to the outer element.
 *
 * ## Find in page
 * With `hiddenUntilFound`, closed content is `hidden="until-found"` instead of `hidden`: still out
 * of view and out of the accessibility tree, but the browser's find-in-page (and a fragment link
 * into it) reaches it and the collapsible opens on the browser's `beforematch` event. The browser
 * shows such content with `content-visibility: hidden`, so a padding or border on the content
 * part stays visible while closed — put those on an inner element. Browsers without support fall
 * back to plain `hidden`.
 *
 * ## URL fragment
 * With `syncHash` and an `id` on the host, the collapsible opens when the URL fragment is that id
 * (on load and on `hashchange`) and writes the id to the fragment when it opens (removing it when
 * it closes) — through `history.replaceState`, so the page neither scrolls nor gains history
 * entries.
 *
 * ## ARIA
 * Implements the WAI-ARIA APG "Disclosure (Show/Hide)" pattern:
 * https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/
 *
 * The outer element (outer `<div>`) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="collapsible"]` or the `empty-tortilla-collapsible` tag.
 * @part heading      - `<div>` around the trigger; `role="heading"` + `aria-level` only with `headingLevel`
 * @part trigger      - The `<button>` toggle
 * @part trigger-icon - `<span>` wrapping the trigger-icon slot
 * @part content      - The collapsible content `<div>`
 */
@Component({
  tag: 'empty-tortilla-collapsible',
  shadow: false,
})
export class EmptyTortillaCollapsible {
  @Element() host!: HTMLElement;

  private collapsibleId?: string;
  private contentEl?: HTMLElement;

  /** Set once loaded: the state the collapsible loads in (`defaultOpen`, the URL fragment) is not a change. */
  private _loaded = false;

  componentWillLoad() {
    this.collapsibleId = this.collapsibleId ?? uniqueId('empty-tortilla-collapsible');
    // Once, at load: a node moved later keeps the state the user left it in.
    if (!this.open && this.defaultOpen) this.open = true;
    // The fragment opens it before the first render, so it paints open. Read only after load,
    // a collapsible built inside an animation frame painted one frame closed first.
    this.handleHashChange();
  }

  // --- State ---

  /** Whether the collapsible is open. Set it to open or close it; it follows the user too. */
  @Prop({ mutable: true, reflect: true }) open: boolean = false;

  /** Whether the collapsible starts open, when `open` is not set. Read once, at load. */
  @Prop() defaultOpen?: boolean;

  /** Disables the trigger. */
  @Prop({ reflect: true }) disabled: boolean = false;

  /** Fallback trigger text when the `trigger` slot is empty. */
  @Prop() triggerText?: string;

  /** When `true`, sets `data-no-animation` on the outer element for reduced-motion CSS. */
  @Prop() disableAnimations?: boolean;

  /**
   * When `true`, activating the trigger does NOT toggle `open` internally —
   * it only emits `emptyTortillaCollapsibleOpen` or `emptyTortillaCollapsibleClose`
   * as a request, and the actual `open` prop must be set externally by a parent
   * component. Used by `empty-tortilla-accordion-item`, which composes this
   * component and needs authority over open/closed state across all its
   * siblings (to enforce single/multiple-open exclusivity) rather than
   * letting each item toggle itself independently.
   */
  @Prop() manual?: boolean;

  /**
   * When `true`, closed content is `hidden="until-found"` rather than `hidden`, so find-in-page
   * reaches it and opens the collapsible (see "Find in page" above).
   */
  @Prop() hiddenUntilFound?: boolean;

  /**
   * When `true` and the host has an `id`, the open state follows the URL fragment: the
   * collapsible opens when the fragment is its id, and writes or clears the fragment as it opens
   * or closes. Ignored in `manual` mode (the composing component owns the fragment).
   */
  @Prop() syncHash?: boolean;

  /**
   * Heading level (1-6) for the trigger. When set, the `<div data-part="heading">` around the
   * trigger `<button>` gets `role="heading"` and `aria-level={headingLevel}`, so the header shows
   * up in a screen reader's heading navigation (the APG Accordion pattern). Unset (or outside 1-6)
   * leaves that `<div>` without a role: the plain Disclosure pattern.
   */
  @Prop() headingLevel?: number;

  // --- Class props ---

  /** CSS class(es) on the outer `<div>`. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the `<div data-part="heading">` around the trigger. */
  @Prop() headingClass?: string;

  /** CSS class(es) on the trigger `<button>`. */
  @Prop() triggerClass?: string;

  /** CSS class(es) on the trigger-icon `<span>`. */
  @Prop() triggerIconClass?: string;

  /** CSS class(es) on the content `<div>`. */
  @Prop() contentClass?: string;

  // --- Events ---

  /**
   * Fires when the collapsible opens (or, in `manual` mode, when opening is requested — the
   * consumer must then set `open` itself).
   */
  @Event() emptyTortillaCollapsibleOpen!: EventEmitter<void>;

  /**
   * Fires when the collapsible closes (or, in `manual` mode, when closing is requested — the
   * consumer must then set `open` itself).
   */
  @Event() emptyTortillaCollapsibleClose!: EventEmitter<void>;

  /** Opens the collapsible. */
  @Method()
  async show() {
    this.open = true;
  }

  /** Closes the collapsible. */
  @Method()
  async hide() {
    this.open = false;
  }

  connectedCallback() {
    // Only the fragment wiring comes back on a reconnect; `defaultOpen` was applied at load.
    if (typeof window !== 'undefined') window.addEventListener('hashchange', this.handleHashChange);
  }

  componentDidLoad() {
    this._loaded = true;
  }

  disconnectedCallback() {
    if (typeof window !== 'undefined')
      window.removeEventListener('hashchange', this.handleHashChange);
  }

  componentDidRender() {
    // Managed here, not through the JSX `hidden`, which can only write a boolean.
    if (this.contentEl && this.hiddenUntilFound) {
      setDisclosureHidden(this.contentEl, !this.open, true);
    }
  }

  private get hashKey(): string | undefined {
    if (!this.syncHash || this.manual) return undefined;
    return this.host?.id || undefined;
  }

  private handleHashChange = () => {
    const key = this.hashKey;
    if (key && readHash() === key && !this.open && !this.disabled) this.open = true;
  };

  /**
   * The browser revealed a find-in-page match (or a fragment target) inside the closed content.
   * It has already removed `hidden`; opening keeps it that way. Only this content's own event —
   * a nested collapsible's bubbles through here too.
   */
  private handleBeforeMatch = (e: Event) => {
    if (e.target !== this.contentEl || this.open) return;
    if (this.manual) {
      this.emptyTortillaCollapsibleOpen.emit();
    } else {
      this.open = true;
    }
  };

  private setContentRef = (el?: HTMLElement) => {
    if (el === this.contentEl) return;
    this.contentEl?.removeEventListener('beforematch', this.handleBeforeMatch);
    this.contentEl = el;
    el?.addEventListener('beforematch', this.handleBeforeMatch);
  };

  @Watch('open')
  onOpenChange(next: boolean, prev: boolean) {
    // In `manual` mode, `open` is only ever set externally by the parent
    // (the actual, authoritative confirmation) — the "requested change" was
    // already emitted directly from toggle() below. Emitting here too would
    // create a feedback loop: parent sets `open` → this fires → parent hears
    // it as a fresh request → parent sets `open` again → ad infinitum.
    if (this.manual || !this._loaded) return;
    if (!!next !== !!prev) {
      if (next) this.emptyTortillaCollapsibleOpen.emit();
      else this.emptyTortillaCollapsibleClose.emit();
      const key = this.hashKey;
      if (key) {
        if (next) writeHash(key);
        else if (readHash() === key) writeHash(null);
      }
    }
  }

  private toggle = () => {
    if (this.disabled) return;
    if (this.manual) {
      if (this.open) this.emptyTortillaCollapsibleClose.emit();
      else this.emptyTortillaCollapsibleOpen.emit();
    } else {
      this.open = !this.open;
    }
  };

  render() {
    const state = this.disabled ? 'disabled' : this.open ? 'open' : 'closed';
    const triggerId = `${this.collapsibleId}-trigger`;
    const contentId = `${this.collapsibleId}-content`;
    const level = Math.trunc(Number(this.headingLevel));
    const isHeading = level >= 1 && level <= 6;
    const trigger = (
      <button
        data-part="trigger"
        data-state={state}
        class={this.triggerClass}
        id={triggerId}
        type="button"
        disabled={this.disabled}
        aria-expanded={this.open ? 'true' : 'false'}
        aria-controls={contentId}
        aria-disabled={this.disabled ? 'true' : undefined}
        // The trigger is a native <button>: Enter and Space reach toggle() through its click
        // (Space on keyup, once however long it is held), so there is no key handler here.
        onClick={this.toggle}
      >
        <slot name="trigger">{this.triggerText}</slot>
        <span data-part="trigger-icon" data-state={state} class={this.triggerIconClass}>
          <slot name="trigger-icon" />
        </span>
      </button>
    );

    return (
      <div
        data-empty-tortilla-component-name="collapsible"
        data-state={state}
        data-no-animation={this.disableAnimations ? '' : undefined}
        class={this.outerClass}
      >
        {/* Always rendered, so a `headingLevel` change never re-parents the button: Stencil's
            light-DOM slot relocation would push a forwarded `slot="trigger"` out of it. */}
        <div
          data-part="heading"
          role={isHeading ? 'heading' : undefined}
          aria-level={isHeading ? level : undefined}
          class={this.headingClass}
        >
          {trigger}
        </div>

        <div
          data-part="content"
          data-state={state}
          class={this.contentClass}
          id={contentId}
          role="region"
          aria-labelledby={triggerId}
          hidden={this.hiddenUntilFound ? undefined : !this.open}
          ref={this.setContentRef}
        >
          <slot />
        </div>
      </div>
    );
  }
}
