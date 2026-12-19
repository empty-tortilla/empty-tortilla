import {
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
import { fillTemplate } from '../../../utils/format';
import { formatNumber } from '../../../utils/number-format';
import { resolveLocale } from '../../../utils/locale';
import { hasSlotContent } from '../../../utils/slots';
import { adoptStrays, observeChildren } from '../../../utils/observe-children';
import { whileConnected } from '../../../utils/while-connected';
import { ScrollRegion } from '../../../utils/scroll-region';
import { isOwnEvent } from '../../../utils/shield-events';

/**
 * What activating the `+N` overflow indicator does.
 *
 * - `'none'` (default) — nothing built in; the component only emits
 *   `emptyTortillaAvatarGroupOverflowClick` and the consumer decides what happens.
 * - `'expand'` — un-hides the overflowed avatars in place, toggling back on a
 *   second activation.
 * - `'popover'` — opens an `empty-tortilla-popover` anchored to the indicator.
 * - `'dialog'` — opens a modal `empty-tortilla-dialog` (focus trap, scroll lock).
 */
export type AvatarGroupOverflowAction = 'none' | 'expand' | 'popover' | 'dialog';

/** How the overflow popover is positioned (`overflowAction="popover"`). */
export type AvatarGroupPopoverStrategy = 'absolute' | 'fixed';

/**
 * `empty-tortilla-avatar-group` — headless stacked-avatar layout.
 *
 * Typical use: "who's assigned to this task" / "who's in this conversation" —
 * a compact row of overlapping avatars, collapsing to a `+N` indicator once
 * there are more people than fit.
 *
 * ```html
 * <empty-tortilla-avatar-group max="4">
 *   <empty-tortilla-avatar name="Ada Lovelace"></empty-tortilla-avatar>
 *   <empty-tortilla-avatar name="Grace Hopper"></empty-tortilla-avatar>
 *   <!-- … -->
 * </empty-tortilla-avatar-group>
 * ```
 *
 * Place `empty-tortilla-avatar` children directly — the group owns no avatar
 * data itself. When `max` is set and more avatars
 * are present than that, the excess avatars are hidden (native `hidden`
 * attribute) and an overflow indicator — itself an `empty-tortilla-avatar` —
 * is appended, composing `empty-tortilla-avatar` for both regular items and
 * the overflow indicator.
 *
 * ## What the `+N` indicator does (`overflowAction`)
 * The indicator is always a real `<button>` (focusable, `Enter`/`Space` activate
 * it) that emits `emptyTortillaAvatarGroupOverflowClick`. What *else* it does is up to
 * `overflowAction`:
 *
 * | `overflowAction` | Behavior |
 * | --- | --- |
 * | `'none'` (default) | Event only — headless, bring your own UI |
 * | `'expand'` | Un-hides the overflowed avatars in place; activating again re-collapses |
 * | `'popover'` | Opens an `empty-tortilla-popover` anchored to the indicator |
 * | `'dialog'` | Opens a modal `empty-tortilla-dialog` (focus trap + scroll lock) |
 *
 * For every action other than `'none'`, `open` reflects the current reveal state
 * (expanded / panel open) and is settable to drive it programmatically (as are `show()` and
 * `hide()`); `defaultOpen` sets the state it starts in. When the user opens or closes it,
 * `emptyTortillaAvatarGroupOpenChange` fires with the new state; nothing fires at load or for
 * a change made from script. The indicator carries `aria-expanded`,
 * and the label swaps to `collapseLabel` while expanded.
 *
 * That swap is deliberate, and only `'expand'` has it. Elsewhere (spoiler, sidebar) a toggle
 * keeps one name and lets `aria-expanded` carry the state, so the state is heard once. Here the
 * visible text itself changes, from "+3" to "Show fewer", and a control's name has to contain
 * the text it shows (WCAG 2.5.3, Label in Name): someone who says "click Show fewer" must hit
 * it. `aria-expanded` stays as well, because a change of it is what every reader announces
 * when the button is pressed; a name that changes under the focus is not announced everywhere.
 * "Show fewer, expanded" says the state twice, and neither half is wrong.
 *
 * `'popover'`/`'dialog'` show the `overflow-content` slot; with that slot empty
 * they fall back to a plain `<ul>` of the hidden avatars' names (read from each
 * avatar's `name`, then `alt`, then its text content).
 *
 * ## Clickable avatars
 * Wrap each avatar in your own `<button>`/`<a>` — the group hides that wrapper
 * rather than the avatar inside it, so an overflowed item leaves nothing behind
 * in the tab order. A wrapper holding more than one avatar is left alone and the
 * avatar itself is hidden instead.
 *
 * ```html
 * <empty-tortilla-avatar-group max="3" overflow-action="dialog">
 *   <empty-tortilla-avatar name="Ada Lovelace"></empty-tortilla-avatar>
 *   <!-- … -->
 *   <div slot="overflow-content">…your own member list…</div>
 * </empty-tortilla-avatar-group>
 * ```
 *
 * Purely structural: no default stacking/overlap styling is applied (headless,
 * no default styles) — overlap the avatars yourself, e.g. Tailwind's `-space-x-*`
 * on the outer element, or a `[data-empty-tortilla-component-name="avatar-group"] > * + * { margin-inline-start: -8px; }`
 * CSS rule. The overflow button also carries default UA button chrome (border,
 * padding) until you style or reset it — e.g. `overflow-class="appearance-none
 * border-0 bg-transparent p-0"` in Tailwind, or `all: unset` in plain CSS. With
 * `overflowAction="popover"` the button sits inside the popover's own root `<div>`
 * rather than directly in the group root, so style it via `[data-part="overflow"]`
 * (and the wrapper via `overflowWrapperClass`) instead of positional selectors.
 *
 * ## Slots
 * - (default) — the avatars (`empty-tortilla-avatar` elements)
 * - `overflow` — custom content for the overflow indicator's fallback; falls back to `+N`
 * - `collapse` — indicator content while expanded (`overflowAction="expand"`); falls back to `collapseLabel`
 * - `overflow-content` — body of the popover/dialog; falls back to a `<ul>` of hidden names.
 *   Avatars placed in here are panel content, not group items: they are never
 *   counted towards `max` and never hidden.
 *
 * ## Styling
 * - **Tailwind**: use `outerClass`/`overflowClass`/`overflowAvatarClass`/`overflowWrapperClass`/`overflowOverlayClass`/`overflowPanelClass`/`overflowListClass` props
 * - **CSS**: target `[data-empty-tortilla-component-name="avatar-group"]`/`[data-part="overflow"]`/`[data-part="overflow-list"]`
 * - **State CSS**: `[data-empty-tortilla-component-name="avatar-group"][data-state="open"]`, `[data-state="closed"]`
 *
 * The outer element (outer container `<div>`) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="avatar-group"]` or the `empty-tortilla-avatar-group` tag.
 * @part overflow - Overflow indicator `<button>`, only rendered when `max` is exceeded
 * @part overflow-count - `<span>` holding the `+N` face of the indicator (`overflowAction="expand"`)
 * @part overflow-collapse - `<span>` holding the collapse face of the indicator (`overflowAction="expand"`)
 * @part overflow-list - Fallback `<ul>` of hidden names inside the popover/dialog. Capped in
 *   height by your CSS so it scrolls, it becomes a tab stop named by the panel heading while it
 *   overflows (it stays a list)
 * @part overflow-item - `<li>` inside the fallback list
 */
@Component({
  tag: 'empty-tortilla-avatar-group',
  shadow: false,
})
export class EmptyTortillaAvatarGroup {
  @Element() host!: HTMLElement;

  // --- Content ---

  /**
   * Maximum number of items to show before collapsing the rest into a `+N`
   * overflow indicator. Leave unset to show every item.
   */
  @Prop() max?: number;

  // --- Overflow behavior ---

  /**
   * What activating the `+N` indicator does: `'none'` (event only, the default),
   * `'expand'`, `'popover'`, or `'dialog'`.
   */
  @Prop() overflowAction: AvatarGroupOverflowAction = 'none';

  /**
   * Whether the overflow is currently revealed — expanded in place, or the
   * popover/dialog open. Settable to drive the reveal programmatically; reflected
   * so `[open]` is styleable. Ignored while `overflowAction` is `'none'`.
   */
  @Prop({ mutable: true, reflect: true }) open?: boolean;

  /** Whether the overflow starts revealed when `open` is unset. */
  @Prop() defaultOpen?: boolean;

  /**
   * How the overflow popover is positioned (`overflowAction="popover"`). `'absolute'` (the
   * default) suits a group in normal flow; `'fixed'` lets the panel escape a scrolling or
   * clipping container (a table cell, a dialog body).
   */
  @Prop() strategy: AvatarGroupPopoverStrategy = 'absolute';

  /** Inline `z-index` for the overflow popover's panel. Unset by default. */
  @Prop() zIndex?: number;

  /** Distance in px between the overflow popover's panel and the indicator. */
  @Prop() offset: number = 8;

  /** Accessible name for the indicator while the overflow is revealed. */
  @Prop() collapseLabel: string = 'Show fewer';

  /**
   * Heading for the popover/dialog, and the popover's accessible name; `{count}` is the
   * number of hidden items.
   */
  @Prop() overflowHeading: string = '{count} more';

  /** Accessible name of the overflow indicator while collapsed; `{count}` is the number of hidden items. */
  @Prop() overflowLabel: string = '+{count} more';

  /** BCP 47 locale for the numbers this component shows; the page's own when unset. */
  @Prop() locale?: string;

  // --- Class props ---

  /** CSS class(es) on the outer `<div>`. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the overflow indicator's `<button>`. */
  @Prop() overflowClass?: string;

  /** CSS class(es) forwarded to the overflow indicator avatar's `outerClass`. */
  @Prop() overflowAvatarClass?: string;

  /** CSS class(es) on the popover root wrapping the indicator (`overflowAction="popover"`). */
  @Prop() overflowWrapperClass?: string;

  /** CSS class(es) on the popover/dialog panel (`overflowAction="popover"|"dialog"`). */
  @Prop() overflowPanelClass?: string;

  /** CSS class(es) on the dialog's backdrop overlay (`overflowAction="dialog"`). */
  @Prop() overflowOverlayClass?: string;

  /** CSS class(es) on the fallback `<ul>` of hidden names. */
  @Prop() overflowListClass?: string;

  // --- Events ---

  /**
   * Fires when the `+N` overflow indicator is clicked or activated via keyboard —
   * for every `overflowAction`, including the built-in ones.
   */
  @Event() emptyTortillaAvatarGroupOverflowClick!: EventEmitter<{ count: number }>;

  /**
   * Fires when the user opens or closes the overflow reveal; the detail is the new state.
   * Never fires at load or for a change made from script.
   */
  @Event() emptyTortillaAvatarGroupOpenChange!: EventEmitter<boolean>;

  // --- Methods ---

  /** Reveals the overflow (expands it, or opens the popover or dialog). Fires no event. */
  @Method()
  async show(): Promise<void> {
    this.open = true;
  }

  /** Hides the overflow again. Fires no event. */
  @Method()
  async hide(): Promise<void> {
    this.open = false;
  }

  // --- Internal state ---

  @State() private overflowCount = 0;

  /** Accessible names of the hidden items, for the popover/dialog fallback list. */
  @State() private hiddenNames: string[] = [];

  /**
   * Last computed hidden-name list, joined — see the change guard in syncItems().
   * Starts as null, not '', so the very first sync always assigns: a lone unnamed
   * hidden avatar also joins to '', and that would otherwise look unchanged and
   * leave `hiddenNames` undefined.
   */
  private hiddenNamesKey: string | null = null;

  private get hasOverflowSlot(): boolean {
    return hasSlotContent(this.host, 'overflow');
  }

  private get hasCollapseSlot(): boolean {
    return hasSlotContent(this.host, 'collapse');
  }

  private get hasOverflowContentSlot(): boolean {
    return hasSlotContent(this.host, 'overflow-content');
  }

  // Read through these two rather than the props directly: a non-mutable @Prop's
  // declared default isn't applied when the attribute is absent, so `this.overflowAction`
  // / `this.collapseLabel` can be undefined at render time.
  private get action(): AvatarGroupOverflowAction {
    return this.overflowAction || 'none';
  }

  private get collapseText(): string {
    return this.collapseLabel || 'Show fewer';
  }

  /** The overflow is revealed in place only for `expand` — the panels keep items hidden. */
  private get isExpanded(): boolean {
    return !!this.open && this.action === 'expand';
  }

  // Everything the group renders for the overflow — the indicator, the
  // popover/dialog it may sit in, and the consumer's `overflow-content` — holds
  // avatars that are not group items. `overflow-content` has to be matched by its
  // slot attribute as well as by the panel it renders into: while the panel is
  // closed (or the action is `expand`/`none`) that content is still sitting in
  // the host's light DOM, unrelocated.
  private isOverflowUI(el: HTMLElement): boolean {
    return (
      !!el.closest('[data-part="overflow"]') ||
      !!el.closest('[data-overflow-ui]') ||
      !!el.closest('[slot="overflow-content"]')
    );
  }

  // Every empty-tortilla-avatar descendant is a stacked "item", excluding the
  // overflow indicator's own internal avatar (via closest()). Deliberately a
  // subtree query (matches empty-tortilla-radio-group's notifyChildren()
  // pattern) rather than this.host.children: for shadow:false components, real
  // slotted content sits as direct children of host only until the first
  // render, after which Stencil relocates it one level deeper, inside the
  // rendered [data-empty-tortilla-component-name="avatar-group"] div — this.host.children stops finding it the
  // moment a later re-render (e.g. from the MutationObserver below) happens.
  private getItems(): HTMLElement[] {
    return Array.from(this.host.querySelectorAll<HTMLElement>('empty-tortilla-avatar')).filter(
      (el) => !this.isOverflowUI(el),
    );
  }

  // What actually gets hidden for a given item. Avatars are usually direct
  // children of the outer element, but a clickable group wraps each one in a <button> (or
  // link) — hiding the avatar alone would leave that wrapper visible and still in
  // the tab order, so hide the wrapper instead. Only ever the wrapper that stands
  // for exactly one avatar: a single container around the whole set stays visible.
  private hideTarget(avatar: HTMLElement): HTMLElement {
    // Direct-children scan rather than a `:scope >` selector — Stencil's mock-doc selector
    // engine rejects `:scope` ("unsupported pseudo") in unit tests.
    //
    // Matched on the component name, which is what identifies a component's outer element.
    // When this read silently returned undefined it fell back to `this.host`, and the walk
    // below then climbed one level too far and hid the entire group instead of one wrapper.
    const root =
      (Array.from(this.host.children).find(
        (child) => child.getAttribute('data-empty-tortilla-component-name') === 'avatar-group',
      ) as HTMLElement | undefined) ?? this.host;
    let el: HTMLElement = avatar;
    while (el.parentElement && el.parentElement !== root && el.parentElement !== this.host) {
      el = el.parentElement;
    }
    if (el !== avatar && el.querySelectorAll('empty-tortilla-avatar').length !== 1) return avatar;
    return el;
  }

  private itemName(el: HTMLElement): string {
    // Property first: a framework wrapper (or lit's `.name=`) sets `name` as a property, and
    // avatar does not reflect it, so the attribute is missing and textContent is the initials.
    const avatar = el as HTMLElement & { name?: string; alt?: string };
    return (
      avatar.name ||
      el.getAttribute('name') ||
      avatar.alt ||
      el.getAttribute('alt') ||
      (el.textContent || '').trim()
    );
  }

  private syncItems() {
    const items = this.getItems();
    const max = this.max;
    const capped = max && max > 0 ? Math.min(max, items.length) : items.length;
    // While expanded every item shows; the overflow count still counts against
    // `max`, so the indicator stays rendered (as the collapse control) and keeps
    // reporting how many items the group is over by.
    const visibleCount = this.isExpanded ? items.length : capped;

    items.forEach((avatar, i) => {
      const item = this.hideTarget(avatar);
      if (i < visibleCount) {
        item.removeAttribute('hidden');
        item.style.removeProperty('display');
      } else {
        item.setAttribute('hidden', '');
        // The `hidden` attribute alone hides via a UA-stylesheet `[hidden]{display:none}`
        // rule — low specificity, easily overridden by any consumer CSS that sets
        // `display` on the item tag itself (common when sizing/shaping an avatar).
        // An inline style wins the cascade over external rules regardless of their
        // specificity, so pair `hidden` (semantics/AT) with this (visual guarantee).
        item.style.setProperty('display', 'none');
      }
    });

    this.overflowCount = max && max > 0 && items.length > max ? items.length - max : 0;

    // Names of the items past `max` — the popover/dialog fallback list. Assigned
    // only on an actual change: syncItems() also runs from the MutationObserver,
    // and an unconditional array assignment would re-render on every mutation.
    // Compared through a plain field rather than by reading `hiddenNames` back —
    // Stencil doesn't apply a @State field initializer until the first assignment,
    // so the state value is still undefined on the componentWillLoad() pass.
    const names = items.slice(capped).map((item) => this.itemName(item));
    const key = names.join('\u0000');
    if (key !== this.hiddenNamesKey) {
      this.hiddenNamesKey = key;
      this.hiddenNames = names;
    }
  }

  @Watch('max')
  @Watch('overflowAction')
  onOverflowConfigChange() {
    this.syncItems();
  }

  @Watch('open')
  onOpenChange(next?: boolean, prev?: boolean) {
    if (!!next === !!prev) return;
    this.syncItems();
  }

  /** A user action changed the reveal: write it and tell the page. */
  private setOpenByUser(next: boolean) {
    if (!!this.open === next) return;
    this.open = next;
    this.emptyTortillaAvatarGroupOpenChange.emit(next);
  }

  componentWillLoad() {
    if (this.open === undefined) this.open = !!this.defaultOpen;
    // State mutated here, not componentDidLoad — avoids Stencil's "prop changed
    // during componentDidLoad, causes an extra re-render" warning.
    this.syncItems();
  }

  componentDidLoad() {
    this.wiring.start();
  }

  componentDidRender() {
    this.listRegion.sync(this.listEl);
  }

  connectedCallback() {
    // After a DOM move: track the children again, and catch up on what changed meanwhile.
    if (this.wiring.resume()) this.syncItems();
  }

  disconnectedCallback() {
    this.wiring.stop();
  }

  /** The group's own rendered root, where the items live once rendered. */
  private rootEl?: HTMLElement;

  /**
   * The items live one level down, inside the rendered root, after the first render — so the
   * whole subtree is watched (a removed avatar is noticed too), and a renamed one re-names the
   * hidden list. An avatar appended to the host is adopted into the root, after the last item
   * and before the overflow UI, so it lands in insertion order. Re-attached after a DOM move.
   */
  private wiring = whileConnected(() =>
    observeChildren(
      this.host,
      () => {
        const root = this.rootEl;
        if (root) {
          const overflow = Array.from(root.children).find(
            (c) => c.getAttribute('data-part') === 'overflow' || c.hasAttribute('data-overflow-ui'),
          );
          adoptStrays(this.host, root, {
            accept: (c) => !c.hasAttribute('slot'),
            before: overflow ?? null,
          });
        }
        this.syncItems();
      },
      { subtree: true, attributeFilter: ['name', 'alt'] },
    ),
  );

  private handleOverflowClick = () => {
    this.emptyTortillaAvatarGroupOverflowClick.emit({ count: this.overflowCount });
    // `popover`/`dialog` own their open state and toggle it from this same click
    // (the indicator sits in their `trigger` slot) — toggling here too would
    // immediately undo them. Their events feed `open` back to us instead.
    if (this.action === 'expand') {
      this.setOpenByUser(!this.open);
    }
  };

  // Only the composed popover's or dialog's own events: a popover or dialog of the same kind
  // inside the overflow list emits the same names through it, and its close must not close
  // the list.
  // A panel that opens or closes on its own did so for the user (the indicator click, Escape,
  // an outside click); one that follows a write to `open` finds the state already matching.
  private handlePanelOpen = (e: Event) => {
    if (!isOwnEvent(e)) return;
    this.setOpenByUser(true);
  };

  private handlePanelClose = (e: Event) => {
    if (!isOwnEvent(e)) return;
    this.setOpenByUser(false);
  };

  private get headingText(): string {
    return fillTemplate(this.overflowHeading || '{count} more', {
      count: formatNumber(this.overflowCount, resolveLocale(this.host, this.locale)),
    });
  }

  private listEl?: HTMLElement;
  /** A height-capped fallback list is a named tab stop while it scrolls; it keeps its list role. */
  private listRegion = new ScrollRegion(() => this.headingText, { role: false });

  private renderOverflowButton() {
    const collapsing = this.isExpanded;
    const label = collapsing
      ? this.collapseText
      : fillTemplate(this.overflowLabel ?? '+{count} more', {
          count: formatNumber(this.overflowCount, resolveLocale(this.host, this.locale)),
        });
    const inPanel = this.action === 'popover' || this.action === 'dialog';

    const countContent = this.hasOverflowSlot ? (
      <slot name="overflow" />
    ) : (
      `+${formatNumber(this.overflowCount, resolveLocale(this.host, this.locale))}`
    );
    const collapseContent = this.hasCollapseSlot ? <slot name="collapse" /> : this.collapseText;

    // In expand mode both faces of the indicator are rendered and toggled with
    // `hidden`, rather than swapped in and out of the tree: for shadow:false
    // components Stencil relocates slotted light DOM into a <slot> the first time
    // that slot renders, so a `collapse` slot that only appears once expanded
    // comes up empty. Other actions never swap, so they render the count alone.
    const content =
      this.action === 'expand'
        ? [
            <span data-part="overflow-count" hidden={collapsing}>
              {countContent}
            </span>,
            <span data-part="overflow-collapse" hidden={!collapsing}>
              {collapseContent}
            </span>,
          ]
        : countContent;

    return (
      <button
        type="button"
        slot={inPanel ? 'trigger' : undefined}
        data-part="overflow"
        data-state={this.open ? 'open' : 'closed'}
        class={this.overflowClass}
        aria-label={label}
        // Only claim expand/collapse semantics when something actually expands;
        // with `overflowAction="none"` the button is a plain activation target.
        aria-expanded={this.action === 'none' ? undefined : this.open ? 'true' : 'false'}
        onClick={this.handleOverflowClick}
      >
        <empty-tortilla-avatar
          /* live-not-forwarded: the "+N" avatar has no image, so no loading placeholder speaks */
          outerClass={this.overflowAvatarClass}
          alt={label}
        >
          {content}
        </empty-tortilla-avatar>
      </button>
    );
  }

  private renderOverflowContent() {
    if (this.hasOverflowContentSlot) return <slot name="overflow-content" />;
    return (
      <ul data-part="overflow-list" class={this.overflowListClass} ref={(el) => (this.listEl = el)}>
        {this.hiddenNames.map((name) => (
          <li data-part="overflow-item">{name}</li>
        ))}
      </ul>
    );
  }

  private renderOverflow() {
    const heading = this.headingText;

    if (this.action === 'popover') {
      return (
        // display:contents keeps the popover host itself out of the group's
        // layout; its own root div stays as the indicator's flex/grid item.
        <empty-tortilla-popover
          // The disclosure model, as before: focus stays on the indicator (see popover "Focus").
          focusOnOpen={false}
          data-overflow-ui
          style={{ display: 'contents' }}
          open={!!this.open}
          label={heading}
          strategy={this.strategy || 'absolute'}
          zIndex={this.zIndex}
          offset={this.offset ?? 8}
          outerClass={this.overflowWrapperClass}
          panelClass={this.overflowPanelClass}
          onEmptyTortillaPopoverOpen={this.handlePanelOpen}
          onEmptyTortillaPopoverClose={this.handlePanelClose}
        >
          {this.renderOverflowButton()}
          {this.renderOverflowContent()}
        </empty-tortilla-popover>
      );
    }

    if (this.action === 'dialog') {
      return (
        <empty-tortilla-dialog
          data-overflow-ui
          style={{ display: 'contents' }}
          open={!!this.open}
          heading={heading}
          overlayClass={this.overflowOverlayClass}
          panelClass={this.overflowPanelClass}
          onEmptyTortillaDialogOpen={this.handlePanelOpen}
          onEmptyTortillaDialogClose={this.handlePanelClose}
        >
          {this.renderOverflowButton()}
          {this.renderOverflowContent()}
        </empty-tortilla-dialog>
      );
    }

    return this.renderOverflowButton();
  }

  render() {
    return (
      <div
        data-empty-tortilla-component-name="avatar-group"
        data-state={this.open ? 'open' : 'closed'}
        class={this.outerClass}
        ref={(el) => (this.rootEl = el as HTMLElement)}
      >
        <slot />
        {this.overflowCount > 0 && this.renderOverflow()}
      </div>
    );
  }
}
