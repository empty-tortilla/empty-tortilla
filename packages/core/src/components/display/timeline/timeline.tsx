import { Component, Element, Event, EventEmitter, Listen, Prop, h } from '@stencil/core';
import { inlineArrowKeys } from '../../../utils/direction';
import { hasModifier } from '../../../utils/keys';
import { adoptStrays, observeChildren } from '../../../utils/observe-children';
import { nextRovingIndex } from '../../../utils/roving-focus';
import { adoptHostAria } from '../../../utils/form-control';
import { whileConnected } from '../../../utils/while-connected';
import { Announcer, COMMIT_SETTLE_MS, contentText } from '../../../utils/announcer';
import { fillTemplate } from '../../../utils/format';
import { type LiveMode } from '../../../utils/live';
import { SR_ONLY_STYLE } from '../../../utils/visually-hidden';

interface TimelineItemElement extends HTMLElement {
  _last?: boolean;
  _listDisabled?: boolean;
  selected?: boolean;
  label?: string;
}

const ITEM_BTN = 'button[data-part="item"]';

/**
 * `empty-tortilla-timeline` — headless clickable event sequence.
 *
 * Use with `empty-tortilla-timeline-item` children:
 * ```html
 * <empty-tortilla-timeline aria-label="Order history">
 *   <empty-tortilla-timeline-item value="placed" label="Order placed">
 *     <span slot="time">9:41 AM</span>
 *   </empty-tortilla-timeline-item>
 *   <empty-tortilla-timeline-item value="shipped" label="Shipped" selected>
 *     <span slot="time">2:15 PM</span>
 *   </empty-tortilla-timeline-item>
 * </empty-tortilla-timeline>
 * ```
 *
 * ## Selection is fully consumer-controlled
 * There is no `value`/`defaultValue` prop here and no internal "which item
 * is current" state — that would mean this component silently owns
 * business state that belongs to the consuming app. Each
 * `empty-tortilla-timeline-item` accepts its own `selected` boolean
 * directly; you decide which one (if any) is true. Clicking an item (or
 * activating it via keyboard) only *tells* you what happened — via
 * `emptyTortillaTimelineItemClick` on the item, relayed here as
 * `emptyTortillaTimelineChange` for convenience — it never flips `selected` on its
 * own. A typical consumer listens for that event and re-renders with the
 * clicked item's `selected` set to `true` (see the Storybook "Selectable"
 * story for a worked example).
 *
 * ## A selection is confirmed
 * The selected item carries `aria-current="true"`, which a reader says when it lands on the
 * item ("Payment confirmed, button, current"). No reader says anything when `aria-current`
 * changes under the focus, so Enter on an item was followed by silence. The timeline therefore
 * confirms it: when an item the user activated is the selected one `COMMIT_SETTLE_MS` (400 ms)
 * later — time for your handler to set `selected`, in any framework — it says
 * `selectedAnnouncement` ("Payment confirmed selected") once, through one visually hidden
 * announcer (`[data-part="announcer"]`, `utils/announcer.ts`) at the urgency of `live`.
 * Nothing is said for an item that was selected already, for one your handler left
 * unselected, or for a `selected` set from script: only for a change the user just made. A
 * handler that takes longer than that (it waits for a request) can say it itself.
 *
 * ## Keyboard
 * Each item renders as a real `<button>`, and every enabled one is a Tab stop: a list is not
 * a composite widget, so nothing would tell a screen-reader user that the arrow keys are the
 * way through. The arrow keys move focus between items too, as a shortcut. A native
 * `<button>` already activates on Enter/Space for free — no custom key handling needed for
 * that.
 * - `ArrowUp`/`ArrowDown` (vertical) or `ArrowLeft`/`ArrowRight`
 *   (horizontal) — move focus to the previous/next enabled item, wrapping
 * - `Home`/`End` — jump focus to the first/last enabled item
 * - `Enter`/`Space`/click — fires the click event (native button activation)
 * - With Alt, Ctrl or Meta held the arrows and Home/End are the browser's (Alt+ArrowLeft is Back)
 *
 * Items added or removed after load (a feed that grows, an oldest entry pruned) are picked
 * up: one appended or prepended to the host joins the list in place, and only the new last
 * item drops its connector.
 *
 * The last item never gets a `[data-part="connector"]` element — mirrors
 * `empty-tortilla-breadcrumb`'s `_first` technique (a mutable internal
 * prop the parent sets directly on each child instance) so consumer CSS
 * never has to special-case hiding a trailing connector line itself.
 *
 * ## Slots
 * - (default) — `empty-tortilla-timeline-item` elements
 *
 * ## Styling
 * - **Tailwind**: use `outerClass`, `listClass` props
 * - **CSS**: target `[data-empty-tortilla-component-name="timeline"]`, `[data-part="list"]`
 * - **Note**: each `empty-tortilla-timeline-item` child also has its own `[data-empty-tortilla-component-name="timeline"]`,
 *   so a bare `[data-empty-tortilla-component-name="timeline"]` CSS rule matches every item too — target
 *   `[data-empty-tortilla-component-name="timeline"]` (this component) or
 *   `[data-empty-tortilla-component-name="timeline-item"]` (each item) to disambiguate.
 * - **Orientation**: `[data-orientation="horizontal"]` / `[data-orientation="vertical"]`
 * - **Selection**: `[data-part="item"][data-state="selected"]` (also
 *   carries `aria-current="true"`) — driven directly by each item's own
 *   `selected` prop, see `empty-tortilla-timeline-item`.
 *
 * The outer element (the outer `<div>` element) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="timeline"]` or the `empty-tortilla-timeline` tag.
 * @part list - The `<div role="list">` containing all items
 * @part announcer - Visually hidden announcer: the confirmation of a selection (see "A selection is confirmed")
 */
@Component({
  tag: 'empty-tortilla-timeline',
  shadow: false,
})
export class EmptyTortillaTimeline {
  @Element() host!: HTMLElement;

  // --- Behavior ---

  /**
   * Which way the items run. Sets `data-orientation` for your styles to lay the items out (the
   * component adds no layout of its own) and picks the arrow keys that move between items:
   * Up/Down when vertical, Left/Right when horizontal.
   */
  @Prop() orientation: 'vertical' | 'horizontal' = 'vertical';

  /** Disables every item (removes the whole timeline from the tab order). */
  @Prop({ reflect: true }) disabled?: boolean;

  // --- Accessibility ---

  /** Accessible label for the list of events. An `aria-label` on the host is moved here. */
  @Prop({ mutable: true }) ariaLabel: string | null = null;

  /**
   * `aria-labelledby` pointing to an element that labels the list of events. An
   * `aria-labelledby` on the host is moved here.
   */
  @Prop({ mutable: true }) ariaLabelledby?: string;

  /**
   * Said once an item the user activated has become the selected one; `{label}` is the item's
   * name. An empty string says nothing. See "A selection is confirmed".
   */
  @Prop() selectedAnnouncement: string = '{label} selected';

  /** How the confirmation of a selection is announced: `'polite'` (default), `'assertive'` or `'off'`. */
  @Prop() live: LiveMode = 'polite';

  // --- Class props ---

  /** CSS class(es) on the outer `<div>`. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the `<div role="list">`. */
  @Prop() listClass?: string;

  // --- Events ---

  /**
   * Relays each item's click. A convenience so you can listen once at the
   * parent instead of on every item — this component never reads `selected`
   * anywhere, so emitting this is the *only* thing it does in response to a
   * click; updating `selected` on the right item is entirely up to you.
   */
  @Event() emptyTortillaTimelineChange!: EventEmitter<{ value: string; label: string }>;

  /** The rendered `role="list"` box, which late items are adopted into. */
  private listEl?: HTMLElement;

  private announcer = new Announcer();
  /** The pending check of the item the user last activated (see "A selection is confirmed"). */
  private confirmTimer?: ReturnType<typeof setTimeout>;

  /** The item observer; re-attached after a DOM move. */
  private wiring = whileConnected(() =>
    observeChildren(this.host, () => this.onChildrenChanged(), { subtree: true }),
  );

  // --- Lifecycle ---

  connectedCallback() {
    if (this.wiring.resume()) this.onChildrenChanged();
  }

  componentWillLoad() {
    // A host aria-label names a role-less custom element: it moves to the list.
    const aria = adoptHostAria(this.host, {
      ariaLabel: this.ariaLabel ?? undefined,
      ariaLabelledby: this.ariaLabelledby,
    });
    if (aria.ariaLabel) this.ariaLabel = aria.ariaLabel;
    if (aria.ariaLabelledby) this.ariaLabelledby = aria.ariaLabelledby;
    // Before the items' first render: an item renders once the timeline has, so the last one
    // paints without its connector. Told only after load, a timeline built inside an
    // animation frame (a framework's render, a panel opening) painted the last connector for
    // one frame.
    this.syncItems();
  }

  componentDidLoad() {
    this.syncItems();
    this.wiring.start();
  }

  disconnectedCallback() {
    this.wiring.stop();

    // reconnect: a confirmation still waiting is dropped with the timeline, and the next
    // activation starts its own check; the announcer writes through the same container.
    clearTimeout(this.confirmTimer);
    this.confirmTimer = undefined;
    this.announcer.stop();
  }

  componentDidRender() {
    this.syncItems();
  }

  // --- Private ---

  /**
   * Items came or went (or a new item rendered its button): adopt any item left on the host
   * into the list — before the existing items when it was put before them — and re-sync.
   * Idempotent, so the mutations it causes settle.
   */
  private onChildrenChanged() {
    const list = this.listEl;
    if (list) {
      const isItem = (el: HTMLElement) =>
        el.tagName.toLowerCase() === 'empty-tortilla-timeline-item';
      const root = list.parentElement;
      const before = (el: HTMLElement) =>
        !!root && !!(el.compareDocumentPosition(root) & Node.DOCUMENT_POSITION_FOLLOWING);
      adoptStrays(this.host, list, {
        accept: (el) => isItem(el) && before(el),
        before: list.firstChild,
      });
      adoptStrays(this.host, list, { accept: isItem });
    }
    this.syncItems();
  }

  private getItems(): TimelineItemElement[] {
    return Array.from(
      this.host.querySelectorAll<TimelineItemElement>('empty-tortilla-timeline-item'),
    );
  }

  private getButtons(): HTMLButtonElement[] {
    return Array.from(this.host.querySelectorAll<HTMLButtonElement>(ITEM_BTN));
  }

  private getEnabledButtons(): HTMLButtonElement[] {
    // Paired with items and checked via each item's own reflected `disabled`
    // attribute (not `btn.hasAttribute('disabled')`) for the same reason as
    // in `syncItems()` — right after a whole-list disable/enable toggle, the
    // item's own re-render (which writes the button's `disabled` attribute)
    // hasn't necessarily run yet, so the button's attribute can be stale.
    const items = this.getItems();
    return this.getButtons().filter((_btn, i) => {
      const item = items[i];
      return !(this.disabled || !!item?.hasAttribute('disabled'));
    });
  }

  /**
   * Purely navigational bookkeeping: which item is last (for the
   * connector) and force-disable. Never touches
   * `aria-current`/`data-state` for selection — that's entirely owned by
   * each item's own `selected` prop now, see `timeline-item.tsx`.
   */
  private syncItems() {
    const items = this.getItems();

    items.forEach((item, i) => {
      item._last = i === items.length - 1;
      // Force-disable every item when the whole timeline is disabled, via
      // the item's own internal `_listDisabled` channel — never write the
      // `disabled` attribute directly onto its rendered button, since the
      // item's own render() recomputes `data-state`/`aria-current`/the
      // button's `disabled` attribute from its props on every render and
      // would just overwrite a direct DOM write on its next re-render.
      item._listDisabled = !!this.disabled;
    });
  }

  // --- Event delegation ---

  @Listen('emptyTortillaTimelineItemClick')
  handleItemClick(event: CustomEvent<{ value: string; label: string }>) {
    event.stopPropagation();
    if (this.disabled) return;
    const item = (event.target as HTMLElement | null)?.closest?.(
      'empty-tortilla-timeline-item',
    ) as TimelineItemElement | null;
    const wasSelected = !!item?.selected;
    // Pure relay — no selection state to update here (see class doc comment).
    this.emptyTortillaTimelineChange.emit(event.detail);
    if (item && !wasSelected) this.confirmSelection(item);
  }

  /**
   * Says that `item` is now the selected one, if it is once the consumer's handler has had
   * `COMMIT_SETTLE_MS` to mark it (see "A selection is confirmed"). A newer activation replaces
   * the check still waiting.
   */
  private confirmSelection(item: TimelineItemElement) {
    clearTimeout(this.confirmTimer);
    this.confirmTimer = setTimeout(() => {
      this.confirmTimer = undefined;
      if (!item.isConnected || !item.selected) return;
      const label = contentText(item.querySelector('[data-part="label"]')) || item.label || '';
      const template = this.selectedAnnouncement ?? '{label} selected';
      if (!template) return;
      this.announcer.announce(fillTemplate(template, { label }), this.live);
    }, COMMIT_SETTLE_MS);
  }

  @Listen('keydown')
  handleKeyDown(event: KeyboardEvent) {
    const target = (event.target as HTMLElement).closest(ITEM_BTN) as HTMLButtonElement | null;
    if (!target) return;
    // Alt+ArrowLeft is Back, Cmd+Arrow and Ctrl+Home the browser's: only the bare keys move.
    if (hasModifier(event)) return;

    const enabled = this.getEnabledButtons();
    if (enabled.length === 0) return;
    const currentIndex = enabled.indexOf(target);
    if (currentIndex === -1) return;

    // Inline arrows swap under RTL; the block axis never reverses.
    const { prevKey, nextKey } = inlineArrowKeys(
      this.host,
      (this.orientation || 'vertical') === 'horizontal' ? 'horizontal' : 'vertical',
    );

    const newIndex = nextRovingIndex(currentIndex, event.key, enabled.length, { prevKey, nextKey });
    if (newIndex != null) event.preventDefault();

    if (newIndex != null) enabled[newIndex].focus();
  }

  render() {
    const orientation = this.orientation || 'vertical';

    return (
      <div
        data-empty-tortilla-component-name="timeline"
        class={this.outerClass}
        data-orientation={orientation}
      >
        {/*
          `role="list"` on a plain <div>, not a real <ol>, because each
          child is an `empty-tortilla-timeline-item` custom element sitting
          between this list and its rendered `[data-empty-tortilla-component-name="timeline"]` content —
          a native <ol> requires <li> as a *direct* DOM child, which a
          wrapping custom element breaks (axe: "list" / native semantics).
          `empty-tortilla-timeline-item` sets `role="listitem"` on its own
          host to complete the pairing — same technique
          `empty-tortilla-breadcrumb-item` uses for the same reason.
        */}
        <div
          ref={(el) => (this.listEl = el)}
          data-part="list"
          role="list"
          class={this.listClass}
          aria-label={this.ariaLabel ?? undefined}
          aria-labelledby={this.ariaLabelledby}
        >
          <slot />
        </div>
        {/* Visually hidden announcer: the confirmation of a selection, whole (see the class doc) */}
        <div data-part="announcer" style={SR_ONLY_STYLE} ref={this.announcer.attach} />
      </div>
    );
  }
}
