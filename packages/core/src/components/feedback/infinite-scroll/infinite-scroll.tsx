import { Component, Element, Event, EventEmitter, Prop, State, Watch, h } from '@stencil/core';
import { SrStatus } from '../../../utils/sr-status';
import { fillTemplate, formatCount, type CountTemplate } from '../../../utils/format';
import { resolveLocale } from '../../../utils/locale';
import { formatNumber } from '../../../utils/number-format';
import { FOCUSABLE_SELECTOR, containsDeep, getActiveElement } from '../../../utils/focusable';
import { whileConnected } from '../../../utils/while-connected';
import { observeSentinel, type SentinelObserver } from '../../../utils/sentinel';
import { type LiveMode } from '../../../utils/live';

/** The default "items loaded" announcement, by plural form of the number added. */
const LOADED_RANGE_LABEL: CountTemplate = {
  one: 'Item {from} loaded',
  other: 'Items {from} to {to} loaded',
};

/**
 * `empty-tortilla-infinite-scroll` — asks for more content as the reader nears the end.
 *
 * Wrap the list. A sentinel sits after it; when the sentinel scrolls into view (an
 * `IntersectionObserver` — no scroll listener), `emptyTortillaInfiniteScrollLoadMore` fires. Set `loading`
 * while you fetch and clear it when the items are in; set `done` when there is nothing left.
 *
 * ```html
 * <empty-tortilla-infinite-scroll>
 *   <ul>…</ul>
 * </empty-tortilla-infinite-scroll>
 * ```
 *
 * ## There is always a button
 * Scrolling is not the only way to reach the end of a list. A keyboard user tabbing through it,
 * a screen-reader user reading it, a reader who wants to decide when more arrives — the
 * sentinel area always holds a "Load more" `<button>` that fires the same event, and `manual`
 * turns the observer off so the button is the only trigger. While `loading` it is
 * `aria-disabled` — not `disabled`, which would throw its focus to `<body>` — and it
 * disappears when `done`.
 *
 * ## Focus follows the load
 * When the button asked for the load and still has focus when it ends, focus moves to the
 * first new item (BBC GEL "Load more"), so a keyboard user carries on reading where the new
 * content starts instead of being left at the bottom. An item that is not focusable gets
 * `tabindex="-1"` for as long as it holds focus. Loads the sentinel started never move focus,
 * even when the button happens to be focused.
 * When `done` hides the button while it has focus (the last page was empty, or `done` came on
 * its own), focus moves to the `end` part instead of falling to `<body>`, which likewise gets
 * `tabindex="-1"` while it holds focus.
 * Items are the slotted list's children (or the slotted elements when there is no single
 * list); `itemSelector` names them otherwise. `focusNewItems=false` leaves focus alone.
 *
 * ## It announces what happened
 * A polite live region says `loadingLabel` when a load starts, `loadedRangeLabel` ("Items 11
 * to 20 loaded", numbers through `Intl.NumberFormat`) when it ends — or `loadedLabel` when no
 * item was added or none can be counted — and `endLabel` when `done` — because new content appearing below the fold is invisible to
 * someone who cannot see the fold. A last load (`done` set with `loading` cleared) ends on
 * `endLabel`: alone when it added nothing, after the range (`loadedEndLabel`) when it did.
 *
 * ## The scroll container
 * By default the viewport is the scroll container. A list that scrolls inside its own box
 * names it with `root`, a selector resolved from the document (or the closest match up the
 * tree when it starts with `closest:`), so the observer measures against the right edge.
 *
 * ## Slots
 * - (default) — the list
 * - `loading` — shown while `loading`; falls back to a composed `empty-tortilla-spinner`
 * - `end` — shown when `done`; falls back to `endLabel`
 *
 * ## Styling
 * - **Tailwind**: `outerClass`, `contentClass`, `footerClass`, `loadMoreClass`, `spinnerClass`
 * - **State CSS**: `[data-empty-tortilla-component-name="infinite-scroll"][data-state="loading"|"done"|"idle"]`
 *
 * The outer element carries no `data-part`; select it with
 * `[data-empty-tortilla-component-name="infinite-scroll"]` or the `empty-tortilla-infinite-scroll` tag.
 * @part content - Wrapper around the list
 * @part footer - The area after the list holding the button, the loading and the end content
 * @part sentinel - The observed element
 * @part load-more - The `<button>` that requests more
 * @part loading - Wrapper around the loading content
 * @part end - Wrapper around the end content
 * @part status - The visually-hidden live region
 */
@Component({
  tag: 'empty-tortilla-infinite-scroll',
  shadow: false,
})
export class EmptyTortillaInfiniteScroll {
  @Element() host!: HTMLElement;

  /** A load is in progress. */
  @Prop({ reflect: true }) loading: boolean = false;

  /** There is nothing more to load. */
  @Prop({ reflect: true }) done: boolean = false;

  /** Only the button asks for more; the sentinel is not observed. */
  @Prop() manual: boolean = false;

  /** Selector for the scroll container. Empty means the viewport. Prefix `closest:` to search upwards. */
  @Prop() root?: string;

  /** How far ahead of the sentinel to fire, as an `IntersectionObserver` root margin. */
  @Prop() rootMargin: string = '0px 0px 200px 0px';

  /** Accessible name of the load-more button. */
  @Prop() loadMoreLabel: string = 'Load more';

  /** Announced when a load starts; also the composed spinner's label. */
  @Prop() loadingLabel: string = 'Loading more';

  /** Announced when a load ends. */
  @Prop() loadedLabel: string = 'More items loaded';

  /**
   * Announced when a load ends and added items; `{from}` and `{to}` are the 1-based positions of
   * the first and last new item, `{count}` how many arrived. A string, or one per plural form
   * of `{count}` (`{ one: 'Item {from} loaded', other: 'Items {from} to {to} loaded' }`, the
   * default; in HTML a JSON attribute).
   */
  @Prop() loadedRangeLabel: CountTemplate = LOADED_RANGE_LABEL;

  /** Move focus to the first new item when the load-more button asked for the load. */
  @Prop() focusNewItems: boolean = true;

  /** Selector for the list items, scoped to the content; empty means the slotted list's children. */
  @Prop() itemSelector?: string;

  /** BCP 47 locale for the numbers in announcements; the page's own when unset. */
  @Prop() locale?: string;

  /** Announced, and shown in the footer, when `done`. */
  @Prop() endLabel: string = 'No more items';

  /**
   * Announced when the last load (`done`) added items: `{loaded}` is `loadedRangeLabel` filled
   * in, `{end}` is `endLabel`.
   */
  @Prop() loadedEndLabel: string = '{loaded} {end}';

  /** CSS class(es) on the outer element. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the content wrapper. */
  @Prop() contentClass?: string;

  /** CSS class(es) on the footer. */
  @Prop() footerClass?: string;

  /** CSS class(es) on the load-more button (`[data-part="load-more"]`). */
  @Prop() loadMoreClass?: string;

  /** CSS class(es) on the composed spinner (forwarded to its `outerClass`). */
  @Prop() spinnerClass?: string;

  /**
   * How urgently a screen reader hears this component's announcements: `'polite'` (default)
   * waits for a pause, `'assertive'` interrupts, `'off'` says nothing.
   */
  @Prop() live: LiveMode = 'polite';

  /** Fires when more content is wanted — from the sentinel or the button. */
  @Event() emptyTortillaInfiniteScrollLoadMore!: EventEmitter<void>;

  @State() private message = '';

  private sentinelEl?: HTMLElement;
  private contentEl?: HTMLElement;
  private buttonEl?: HTMLButtonElement;
  private endEl?: HTMLElement;
  private observer?: SentinelObserver;
  /** Item count when the current load started, and whether the button asked for it. */
  private countAtStart = -1;
  private focusAtStart = false;
  /** Who made the latest request: the button (`true`) or the sentinel. */
  private requestedByButton = false;
  /** `done` moved focus from the button to the end part while a load was finishing. */
  private handedToEnd = false;

  @Watch('loading')
  onLoadingChange(loading: boolean, was: boolean) {
    if (loading) {
      this.message = this.loadingLabel ?? 'Loading more';
      this.countAtStart = this.getItems().length;
      this.focusAtStart = this.requestedByButton;
      this.requestedByButton = false;
    } else if (was) {
      // Consumers usually append the items and clear `loading` in the same task; read the list
      // after the DOM has settled so the new items are counted.
      setTimeout(() => this.finishLoad(), 0);
      // The sentinel may still be in view after a short page — re-observing makes the observer
      // report its current state instead of waiting for it to change.
      this.observer?.rearm();
    }
  }

  private finishLoad() {
    const items = this.getItems();
    const before = this.countAtStart;
    const added = before >= 0 ? items.length - before : 0;
    const done = this.done ?? false;
    const end = this.endLabel ?? 'No more items';
    const active = document.activeElement;
    // Focus is still where the load left it: on the button, or on the end part `done` handed
    // it to when it hid the button.
    const stillOnButton =
      (!!this.buttonEl && active === this.buttonEl) ||
      (this.handedToEnd && !!this.endEl && active === this.endEl);
    if (added > 0) {
      const locale = resolveLocale(this.host, this.locale);
      const range = formatCount(this.loadedRangeLabel ?? LOADED_RANGE_LABEL, added, locale, {
        from: formatNumber(before + 1, locale),
        to: formatNumber(items.length, locale),
      });
      this.message = done
        ? fillTemplate(this.loadedEndLabel ?? '{loaded} {end}', { loaded: range, end })
        : range;
      if ((this.focusNewItems ?? true) && this.focusAtStart && stillOnButton) {
        this.focusItem(items[before]);
      }
    } else {
      this.message = done ? end : (this.loadedLabel ?? 'More items loaded');
    }
    this.countAtStart = -1;
    this.focusAtStart = false;
    this.handedToEnd = false;
  }

  /** The list items: `itemSelector` matches, else the single slotted list's children, else the slotted elements. */
  private getItems(): HTMLElement[] {
    const content = this.contentEl;
    if (!content) return [];
    if (this.itemSelector)
      return Array.from(content.querySelectorAll<HTMLElement>(this.itemSelector));
    const slotted = Array.from(content.children) as HTMLElement[];
    if (slotted.length === 1 && slotted[0].children.length > 0)
      return Array.from(slotted[0].children) as HTMLElement[];
    return slotted;
  }

  private focusItem(item: HTMLElement | undefined) {
    if (!item) return;
    if (!item.matches(FOCUSABLE_SELECTOR)) {
      item.setAttribute('tabindex', '-1');
      item.addEventListener('blur', () => item.removeAttribute('tabindex'), { once: true });
    }
    item.focus();
  }

  @Watch('done')
  onDoneChange(done: boolean) {
    if (done) {
      this.message = this.endLabel ?? 'No more items';
      this.observer?.stop();
      this.observer = undefined;
      // The render that follows hides the button: a focused one would drop focus to <body>.
      const end = this.endEl;
      if (this.buttonEl && document.activeElement === this.buttonEl && end) {
        end.hidden = false; // the render shows it too; it must take focus now
        this.focusItem(end);
        this.handedToEnd = this.countAtStart >= 0;
      }
    } else {
      // A reset (a new filter, a reloaded list) shows the button again and hides the end part:
      // focus the end part holds goes back to the button rather than to <body>.
      const end = this.endEl;
      const button = this.buttonEl;
      if (end && button && containsDeep(end, getActiveElement())) {
        button.hidden = false; // the render shows it too; it must take focus now
        button.focus();
      }
      this.wiring.restart();
    }
  }

  @Watch('manual')
  @Watch('root')
  @Watch('rootMargin')
  onObserverConfigChange() {
    // Only while wired: an observer made on a detached element is outside the teardown. The
    // next `resume()` builds one with the current options anyway.
    this.wiring.restart();
  }

  componentDidLoad() {
    this.wiring.start();
  }

  componentDidRender() {
    // The `done` watcher un-hides the part it hands focus to before the render does. When
    // `done` flips back before that render runs, the render sees no change and leaves the part
    // showing: put both back in step with `done`.
    const done = this.done ?? false;
    if (this.buttonEl) this.buttonEl.hidden = done;
    if (this.endEl) this.endEl.hidden = !done;
  }

  connectedCallback() {
    // After a DOM move the sentinel is observed again.
    this.wiring.resume();
  }

  disconnectedCallback() {
    this.wiring.stop();
  }

  /** The sentinel's observer; re-created after a DOM move. */
  private wiring = whileConnected(() => {
    this.setupObserver();
    return () => {
      this.observer?.stop();
      this.observer = undefined;
    };
  });

  private resolveRoot(): Element | null {
    const root = this.root;
    if (!root) return null;
    if (root.startsWith('closest:')) return this.host.closest(root.slice('closest:'.length));
    return document.querySelector(root);
  }

  private setupObserver() {
    this.observer?.stop();
    this.observer = undefined;
    if ((this.manual ?? false) || (this.done ?? false) || !this.sentinelEl) return;
    this.observer = observeSentinel(
      this.sentinelEl,
      { root: this.resolveRoot(), rootMargin: this.rootMargin ?? '0px 0px 200px 0px' },
      (visible) => {
        if (visible) this.request(false);
      },
    );
  }

  private request(fromButton: boolean) {
    if ((this.loading ?? false) || (this.done ?? false)) return;
    // Recorded for the load this request starts: only the button's moves focus.
    this.requestedByButton = fromButton;
    this.emptyTortillaInfiniteScrollLoadMore.emit();
  }

  private handleClick = () => this.request(true);

  render() {
    const loading = this.loading ?? false;
    const done = this.done ?? false;
    const state = done ? 'done' : loading ? 'loading' : 'idle';
    return (
      <div
        data-empty-tortilla-component-name="infinite-scroll"
        data-state={state}
        class={this.outerClass}
      >
        <SrStatus live={this.live} part="status" text={this.message} />
        <div data-part="content" class={this.contentClass} ref={(el) => (this.contentEl = el)}>
          <slot />
        </div>
        <div data-part="footer" class={this.footerClass}>
          <div
            data-part="sentinel"
            ref={(el) => (this.sentinelEl = el)}
            style={{ height: '1px', pointerEvents: 'none' }}
          />
          <div data-part="loading" hidden={!loading}>
            <slot name="loading">
              <empty-tortilla-spinner
                /* live-not-forwarded: hidden from assistive tech; this component's own region speaks, see `live` */
                aria-hidden="true"
                loadingLabel={this.loadingLabel ?? 'Loading more'}
                outerClass={this.spinnerClass}
              ></empty-tortilla-spinner>
            </slot>
          </div>
          <button
            type="button"
            data-part="load-more"
            class={this.loadMoreClass}
            hidden={done}
            aria-disabled={loading ? 'true' : undefined}
            ref={(el) => (this.buttonEl = el)}
            onClick={this.handleClick}
          >
            {this.loadMoreLabel ?? 'Load more'}
          </button>
          <div data-part="end" hidden={!done} ref={(el) => (this.endEl = el)}>
            <slot name="end">{this.endLabel ?? 'No more items'}</slot>
          </div>
        </div>
      </div>
    );
  }
}
