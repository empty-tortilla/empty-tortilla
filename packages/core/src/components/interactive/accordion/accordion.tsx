import {
  Component,
  Element,
  Event,
  EventEmitter,
  Listen,
  Method,
  Prop,
  Watch,
  h,
} from '@stencil/core';
import { readHash, writeHash } from '../../../utils/disclosure';
import { commitChange } from '../../../utils/form-control';
import { observeChildren } from '../../../utils/observe-children';
import { toList } from '../../../utils/prop-value';
import { whileConnected } from '../../../utils/while-connected';

interface AccordionItemElement extends HTMLElement {
  value?: string;
  open?: boolean;
  disabled?: boolean;
  hiddenUntilFound?: boolean;
  headingLevel?: number;
}

/**
 * `empty-tortilla-accordion` — headless accordion container.
 *
 * Use with `empty-tortilla-accordion-item` children:
 * ```html
 * <empty-tortilla-accordion>
 *   <empty-tortilla-accordion-item value="item-1">
 *     <span slot="trigger">Section 1</span>
 *     <p slot="content">Content 1</p>
 *   </empty-tortilla-accordion-item>
 * </empty-tortilla-accordion>
 * ```
 *
 * The outer element (the outer `<div>` element) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="accordion"]` or the `empty-tortilla-accordion` tag.
 *
 * ## Open items
 * `value` lists the `value` of every open item (in HTML, a comma list). Opening or closing an
 * item (a trigger, find-in-page, the URL fragment with `syncHash`) writes it and fires
 * `emptyTortillaAccordionChange` with the new list; cancel that event and the items go back.
 * `defaultValue` lists the items open at load when `value` is unset. Writing `value`,
 * `openAll()` and `closeAll()` open and close items from script and fire nothing. An item added
 * after load opens if its value is listed.
 *
 * ## Headings
 * Every item's trigger sits in a heading (`role="heading"`, `aria-level` 3 by default), so a
 * screen-reader user can move between the sections by heading (APG Accordion). Set
 * `headingLevel` to fit the page outline.
 *
 * ## Find in page and URL fragment
 * - `hiddenUntilFound` makes every item's closed content `hidden="until-found"`: the browser's
 *   find-in-page reaches it and the matching item opens (subject to `multiple`/`maxOpen`, like a
 *   click). See `empty-tortilla-collapsible` for the styling caveat.
 * - `syncHash` opens the item whose `value` is the URL fragment (on load, where it wins over
 *   `defaultValue`, and on `hashchange`), and writes the value of the item the user opens to the
 *   fragment — through `history.replaceState`, so nothing scrolls. Closing that item clears it.
 *
 * ## Styling
 * - **Note**: each item is `[data-empty-tortilla-component-name="accordion-item"]` and wraps an
 *   `empty-tortilla-collapsible` with its own `data-part`s, so scope part selectors to the
 *   accordion when collapsibles are also used elsewhere on the page.
 */
@Component({
  tag: 'empty-tortilla-accordion',
  shadow: false,
})
export class EmptyTortillaAccordion {
  @Element() host!: HTMLElement;

  // --- Behavior ---

  /**
   * Allow multiple items to be open simultaneously.
   * Defaults to `false` (only one item open at a time). Changing this live
   * while more than one item is open immediately closes all but the
   * most-recently-opened one, rather than leaving stale state until the next
   * click.
   */
  @Prop() multiple: boolean = false;

  /**
   * Maximum number of items allowed open at once. Only meaningful when
   * `multiple` is `true` (a single-open accordion is already capped at 1).
   * Defaults to `Infinity` (unlimited); `0`, a negative number, or `NaN` are
   * also treated as unlimited rather than as a literal cap — see
   * `resolvedMaxOpen()` for why a real value must be a positive finite
   * number. When opening a new item would exceed this cap, the oldest-opened
   * item is closed first (FIFO) to make room — the same eviction rule
   * `empty-tortilla-toast-provider`'s own `maxVisible` uses. `openAll()`
   * respects this cap too (opens only the first `maxOpen` items in DOM
   * order), rather than being a way to bypass it. Lowering this live while
   * more items than the new cap are open immediately evicts the oldest ones
   * down to the new limit.
   */
  @Prop() maxOpen: number = Infinity;

  /**
   * The `value` of every open item, in opening order (an HTML attribute takes a comma list).
   * See "Open items".
   */
  @Prop({ mutable: true }) value?: string[] | string;

  /** The items open at load when `value` is unset (an HTML attribute takes a comma list). */
  @Prop() defaultValue?: string[] | string;

  /** Closed items' content is `hidden="until-found"`, reachable by find-in-page. */
  @Prop() hiddenUntilFound?: boolean;

  /** Keeps the open item and the URL fragment in step (item `value` = fragment). */
  @Prop() syncHash?: boolean;

  /**
   * Heading level (1-6) of every item's header: each trigger is wrapped in
   * `[data-part="heading"][role="heading"][aria-level]`, so screen-reader heading navigation
   * reaches the sections (APG Accordion). `3` by default; pick the level that fits the page
   * outline. Set, it is pushed to every item (an item added later takes it too); the default
   * leaves an item with its own `heading-level` alone. Clearing it takes that level back off the
   * items, while an item's own different `headingLevel` stays.
   */
  @Prop() headingLevel?: number = 3;

  // --- Events ---

  /**
   * Fires after the user changes which items are open (a trigger, find-in-page, or the URL
   * fragment with `syncHash`), with every `value` that is open now — so an item that `multiple`
   * off or `maxOpen` closed is reported by its absence. Cancelable: the items then go back. Not
   * fired by `openAll()`, `closeAll()` or a prop change. A nested accordion's own event bubbles
   * through: compare `event.target`.
   */
  @Event({ cancelable: true }) emptyTortillaAccordionChange!: EventEmitter<string[]>;

  /** CSS class(es) on the outer `<div>`. */
  @Prop() outerClass?: string;

  /** The open values, in opening order (the oldest first, for `maxOpen` eviction). */
  private get openValues(): Set<string> {
    return new Set(toList(this.value));
  }

  /** The items seen so far, so the observer acts only when an item is added. */
  private knownItems = new WeakSet<Element>();

  /**
   * Items added after load (async content, a framework's late render) take the open state, the
   * heading level and `hiddenUntilFound`. Re-attached after a DOM move.
   */
  private wiring = whileConnected(() =>
    observeChildren(
      this.host,
      () => {
        const items = this.getItems();
        if (items.every((item) => this.knownItems.has(item))) return;
        this.syncItems();
      },
      { subtree: true },
    ),
  );

  componentWillLoad() {
    this.levelSet = this.host.hasAttribute('heading-level') || this.headingLevel !== 3;
    if (this.value === undefined || this.value === null) this.value = toList(this.defaultValue);
    // Before the items' first render: an item renders once the accordion has, so the open
    // ones (the fragment's included) paint open. Done only after load, an accordion built
    // inside an animation frame painted a frame with the default item open, then the
    // fragment's.
    this.openFromHash();
    this.syncItems();
  }

  componentDidLoad() {
    // Again, for an item a framework appended after the accordion connected.
    this.syncItems();
    this.wiring.start();
  }

  connectedCallback() {
    if (typeof window !== 'undefined') window.addEventListener('hashchange', this.handleHashChange);
    if (this.wiring.resume()) this.syncItems();
  }

  disconnectedCallback() {
    this.wiring.stop();
    if (typeof window !== 'undefined')
      window.removeEventListener('hashchange', this.handleHashChange);
  }

  /** A write from script, or a prevented Change putting the list back: the items follow. */
  @Watch('value')
  onValueChange() {
    this.notifyChildren();
  }

  /** Every item gets the open state, the heading level and `hiddenUntilFound`. */
  private syncItems() {
    this.propagateUntilFound();
    this.propagateHeadingLevel();
    this.notifyChildren();
    this.getItems().forEach((item) => this.knownItems.add(item));
  }

  @Watch('hiddenUntilFound')
  propagateUntilFound() {
    if (this.hiddenUntilFound === undefined) return;
    this.getItems().forEach((item) => {
      if (item.hiddenUntilFound !== this.hiddenUntilFound)
        item.hiddenUntilFound = this.hiddenUntilFound;
    });
  }

  /** Whether `headingLevel` was set on the accordion (in markup or later), not left at its default. */
  private levelSet = false;

  @Watch('headingLevel')
  onHeadingLevelChange(next?: number, previous?: number) {
    this.levelSet = true;
    this.propagateHeadingLevel(next, previous);
  }

  private propagateHeadingLevel(_next?: number, previous?: number) {
    this.getItems().forEach((item) => {
      if (this.headingLevel == null) {
        // Cleared: take back the level this accordion gave, not an item's own different one.
        if (previous != null && item.headingLevel === previous) item.headingLevel = undefined;
      } else if (
        // The default level leaves an item's own `heading-level` alone; a level set on the
        // accordion is every item's.
        (this.levelSet || !item.hasAttribute('heading-level')) &&
        item.headingLevel !== this.headingLevel
      ) {
        item.headingLevel = this.headingLevel;
      }
    });
  }

  /** This accordion's own items — not those of an accordion nested in an item's content. */
  private getItems(): AccordionItemElement[] {
    return Array.from(
      this.host.querySelectorAll<AccordionItemElement>('empty-tortilla-accordion-item'),
    ).filter((item) => item.closest('empty-tortilla-accordion') === this.host);
  }

  /** A user's change: writes `value` and fires the cancelable Change. */
  private commit(next: Set<string>, afterWrite?: (value: string[]) => void) {
    const previous = toList(this.value);
    commitChange(this.emptyTortillaAccordionChange, [...next], previous, (v) => {
      this.value = v;
      afterWrite?.(v);
    });
  }

  private itemValue(item: AccordionItemElement): string | undefined {
    return item.getAttribute('value') || item.value || undefined;
  }

  /**
   * Opens the item the URL fragment names, if `syncHash` is set and it is a closed, enabled item.
   * Returns whether it opened one.
   */
  private openFromHash(): boolean {
    if (!this.syncHash) return false;
    const hash = readHash();
    if (!hash || this.openValues.has(hash)) return false;
    const item = this.getItems().find((i) => this.itemValue(i) === hash);
    if (!item || item.disabled || item.hasAttribute('disabled')) return false;
    this.commit(this.toggled(hash));
    return true;
  }

  private handleHashChange = () => {
    this.openFromHash();
  };

  // `multiple`/`maxOpen` changing live (e.g. from a Storybook Controls panel,
  // or a consumer toggling a prop) must immediately re-normalize whatever is
  // *currently* open against the new constraint — otherwise stale state sits
  // there until the next click reshuffles it. Same class of gap as marquee's
  // own missing @Watch on speed/direction/gap earlier this project.
  @Watch('multiple')
  @Watch('maxOpen')
  onConstraintsChange() {
    const maxOpen = this.resolvedMaxOpen();
    const current = this.openValues;
    let next = current;

    if (!this.multiple && next.size > 1) {
      // Keep only the most-recently-opened item.
      const values = [...next];
      next = new Set([values[values.length - 1]]);
    } else if (this.multiple && next.size > maxOpen) {
      next = new Set(next);
      while (next.size > maxOpen) {
        const oldest = next.values().next().value;
        if (oldest === undefined) break;
        next.delete(oldest);
      }
    }

    if (next !== current) this.value = [...next];
  }

  @Listen('emptyTortillaAccordionItemTrigger')
  handleItemTrigger(event: CustomEvent<{ value: string }>) {
    // The item event is internal: it ends here, so an outer accordion never hears a nested one's.
    event.stopPropagation();
    const item = event.target as Element | null;
    if (item?.closest?.('empty-tortilla-accordion') !== this.host) return;
    const { value } = event.detail;
    // The fragment is written with the value, so a Change listener reads it current (and a
    // prevented Change puts it back too).
    this.commit(this.toggled(value), (open) => {
      if (!this.syncHash) return;
      if (open.includes(value)) writeHash(value);
      else if (readHash() === value) writeHash(null);
    });
  }

  /** The open set with `value` toggled — under the `multiple`/`maxOpen` rules. */
  private toggled(value: string): Set<string> {
    const current = this.openValues;
    if (!this.multiple) return current.has(value) ? new Set() : new Set([value]);
    const next = new Set(current);
    if (next.has(value)) {
      next.delete(value);
    } else {
      this.evictOldestIfAtCap(next);
      next.add(value);
    }
    return next;
  }

  /**
   * Opens all accordion items. In single mode (`multiple` off) it opens the first one only.
   * When `maxOpen` is set, opens only the first `maxOpen` items in DOM order rather than
   * literally all of them — this method is not a way to bypass the cap. Fires nothing.
   */
  @Method()
  async openAll() {
    const items = this.getItems();
    const values = new Set<string>();
    const maxOpen = this.multiple ? this.resolvedMaxOpen() : 1;
    items.forEach((item) => {
      if (values.size >= maxOpen) return;
      const val = item.getAttribute('value') || item.value;
      if (val) values.add(val);
    });
    this.value = [...values];
  }

  /** Evicts the oldest-opened value from `next` if adding one more would exceed `maxOpen`. */
  private evictOldestIfAtCap(next: Set<string>) {
    const maxOpen = this.resolvedMaxOpen();
    if (next.size < maxOpen) return;
    // Set iteration order is insertion order — the first value is the oldest.
    const oldest = next.values().next().value;
    if (oldest !== undefined) next.delete(oldest);
  }

  /**
   * Normalizes `maxOpen` into a real, usable cap: only a positive finite
   * number counts as an actual limit — everything else (`undefined`, `NaN`,
   * `0`, negative numbers, `Infinity` itself) means unlimited. This covers
   * both the usual class-field-default clobbering (an external
   * assignment of `undefined`) AND a real, observed Storybook Controls
   * quirk: clicking "Set number" on a control whose arg is `undefined`
   * initializes it to `0`, not to the prop's actual documented default —
   * treating `0` as a literal cap of zero would silently collapse every
   * open item down to none.
   */
  private resolvedMaxOpen(): number {
    return this.maxOpen > 0 && Number.isFinite(this.maxOpen) ? this.maxOpen : Infinity;
  }

  /** Closes all accordion items. Fires nothing. */
  @Method()
  async closeAll() {
    this.value = [];
  }

  private notifyChildren() {
    const open = this.openValues;
    this.getItems().forEach((item) => {
      const val = item.getAttribute('value') || item.value;
      if (val) item.open = open.has(val);
    });
  }

  render() {
    return (
      <div data-empty-tortilla-component-name="accordion" class={this.outerClass}>
        <slot />
      </div>
    );
  }
}
