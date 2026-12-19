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
import { inlineArrowKeys } from '../../../utils/direction';
import {
  readHash,
  setDisclosureHidden,
  supportsUntilFound,
  writeHash,
} from '../../../utils/disclosure';
import { getFocusableElements } from '../../../utils/focusable';
import { adoptStrays, observeChildren } from '../../../utils/observe-children';
import { hasModifier } from '../../../utils/keys';
import { whileConnected } from '../../../utils/while-connected';
import { applyRovingTabindex, nextRovingIndex } from '../../../utils/roving-focus';
import { uniqueId } from '../../../utils/id';
import { adoptHostAria, commitChange } from '../../../utils/form-control';

interface TabPanelElement extends HTMLElement {
  tabId?: string;
}

/**
 * A tab trigger: a `data-tab-id` element in the `tabs` slot — slotted directly, or nested in a
 * slotted wrapper (an `empty-tortilla-overflow-list` that folds the tabs that do not fit).
 */
const TAB_SELECTOR = '[slot="tabs"][data-tab-id], [slot="tabs"] [data-tab-id]';

/**
 * Reachable by the arrow keys and eligible for the Tab stop: not disabled, and not hidden — a
 * tab an overflow-list folded into its menu is reached through that menu instead.
 */
const isNavigableTab = (tab: HTMLElement) =>
  !tab.hasAttribute('disabled') &&
  tab.getAttribute('aria-disabled') !== 'true' &&
  !tab.hasAttribute('hidden');

/**
 * `empty-tortilla-tabs` — headless tab container.
 *
 * Use with `empty-tortilla-tab-panel` children and slotted tab buttons:
 * ```html
 * <empty-tortilla-tabs default-value="tab1">
 *   <button slot="tabs" data-tab-id="tab1">Tab 1</button>
 *   <button slot="tabs" data-tab-id="tab2">Tab 2</button>
 *   <empty-tortilla-tab-panel tab-id="tab1">Panel 1</empty-tortilla-tab-panel>
 *   <empty-tortilla-tab-panel tab-id="tab2">Panel 2</empty-tortilla-tab-panel>
 * </empty-tortilla-tabs>
 * ```
 *
 * ## Slots
 * - `tabs` — tab trigger buttons with `data-tab-id` attributes, slotted directly or inside one
 *   slotted wrapper such as `empty-tortilla-overflow-list` (folded, `hidden` tabs are skipped by
 *   the arrow keys and never hold the Tab stop)
 * - (default) — `empty-tortilla-tab-panel` elements
 *
 * ## Folded tabs
 * Nested in an `empty-tortilla-overflow-list`, the tabs that do not fit fold into its "more"
 * menu. While the selected tab is folded, the menu's trigger carries `data-selected="true"`
 * (style it as a selected tab; naming it after the tab through the list's `moreLabel` tells a
 * screen reader too), and in the menu the folded tabs are `menuitemradio` entries, the selected
 * one checked (`data-state="checked"`, `aria-checked="true"`).
 *
 * ## Find in page and URL fragment
 * - `hiddenUntilFound` hides inactive panels with `hidden="until-found"`: find-in-page reaches
 *   their text and selecting the match selects its tab (the browser's `beforematch`). Such a
 *   panel is hidden with `content-visibility: hidden`, which needs a block box — a panel whose
 *   computed `display` is `inline` gets `display: block` inline while it is hidden this way.
 * - `syncHash` selects the tab whose `data-tab-id` is the URL fragment (on load and on
 *   `hashchange`) and writes the selected tab's id to the fragment — through
 *   `history.replaceState`, so nothing scrolls and no history entries pile up.
 *
 * ## Selected tab
 * `value` is the selected tab's `data-tab-id`. Selecting a tab (a click, the arrow keys, Enter in
 * `manual` mode, a find-in-page match, the URL fragment) writes it and fires
 * `emptyTortillaTabsChange` with the new id; cancel that event and the previous tab stays
 * selected. `defaultValue` is the tab selected at load when `value` is unset. Writing `value` or
 * calling `setActiveTab()` from script selects a tab and fires nothing.
 *
 * A tab that is disabled, enabled, renamed or added after load is picked up as it changes.
 *
 * ## Nesting
 * A tabs inside another's panel is its own widget: each instance manages only the tabs and
 * panels whose nearest `empty-tortilla-tabs` is itself, and ignores the inner one's clicks and
 * keys. Both emit `emptyTortillaTabsChange`, and the inner one's bubbles through the outer: compare
 * `event.target`.
 *
 * ## Name
 * Name the tablist with `ariaLabel` (or `ariaLabelledby`, the id of a visible heading) — a page with
 * two tab sets otherwise announces two unnamed tab lists. It lands on whichever element carries
 * `role="tablist"` (the list, or the wrapper the tabs are nested in).
 *
 * The outer element (the outer `<div>` element) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="tabs"]` or the `empty-tortilla-tabs` tag.
 * @part list - The `<div role="tablist">` element
 * @part indicator - A `<span>` inside the tab list for sliding indicator use cases
 */
@Component({
  tag: 'empty-tortilla-tabs',
  shadow: false,
})
export class EmptyTortillaTabs {
  @Element() host!: HTMLElement;

  private tabsId?: string;
  /**
   * Panel content can change without the tabs re-rendering (a panel that loads its content
   * later), and an overflow-list can fold a tab away (`hidden`); the panel's Tab stop and the
   * tablist's roving stop both depend on those. A tab or panel appended to the host after load
   * is adopted first — a tab into the tablist, before the indicator; a panel after the others —
   * so a `role="tab"` never sits outside its `tablist`. Re-attached after a DOM move.
   */
  private wiring = whileConnected(() =>
    observeChildren(
      this.host,
      () => {
        const list = this.listEl;
        if (list) {
          adoptStrays(this.host, list, {
            accept: (c) => c.getAttribute('slot') === 'tabs',
            before: Array.from(list.children).find(
              (c) => c.getAttribute('data-part') === 'indicator',
            ),
          });
          adoptStrays(this.host, list.parentElement, { accept: (c) => !c.hasAttribute('slot') });
        }
        this.syncAria();
      },
      {
        subtree: true,
        // A tab disabled, enabled or renamed after load moves the Tab stop and the ids.
        attributeFilter: ['hidden', 'disabled', 'aria-disabled', 'data-tab-id', 'tab-id'],
      },
    ),
  );
  private listEl?: HTMLElement;

  // --- Props ---

  /** The selected tab's `data-tab-id`. See "Selected tab". */
  @Prop({ mutable: true }) value?: string;

  /** The tab selected at load when `value` is unset. */
  @Prop() defaultValue?: string;

  /** Orientation of the tab list. */
  @Prop({ mutable: true }) orientation: 'horizontal' | 'vertical' = 'horizontal';

  /** Activation mode: `automatic` selects on focus, `manual` requires Enter/Space. */
  @Prop({ mutable: true }) activationMode: 'automatic' | 'manual' = 'automatic';

  /** Inactive panels are `hidden="until-found"`, so find-in-page reaches them. */
  @Prop() hiddenUntilFound?: boolean;

  /** Keeps the selected tab and the URL fragment in step (`data-tab-id` = fragment). */
  @Prop() syncHash?: boolean;

  /**
   * Accessible name for the tablist. Ignored when `ariaLabelledby` is set. A host `aria-label`
   * moves here.
   */
  @Prop({ mutable: true }) ariaLabel: string | null = null;

  /**
   * Id of a visible element that names the tablist (`aria-labelledby`). An `aria-labelledby`
   * written on the host moves here.
   */
  @Prop({ mutable: true }) ariaLabelledby?: string;

  // --- Class props ---

  /** CSS class(es) on the outer `<div>`. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the tablist `<div>`. */
  @Prop() listClass?: string;

  /** CSS class(es) applied to each tab button. */
  @Prop() tabClass?: string;

  /** CSS class(es) on the indicator `<span>`. */
  @Prop() indicatorClass?: string;

  /** The selected tab id, `''` when none. */
  private get _selected(): string {
    return this.value ?? '';
  }

  // --- Events ---

  /**
   * Fires when the user selects a tab, with its `data-tab-id`. Cancelable: the previous tab then
   * stays selected.
   */
  @Event({ cancelable: true }) emptyTortillaTabsChange!: EventEmitter<string>;

  // --- Watchers ---

  @Watch('value')
  onValueChange(next?: string) {
    // Not while loading: the fragment is read then, and must not be overwritten by the default.
    if (this.syncHash && next && this._loaded) writeHash(next);
    this.syncAria();
  }

  @Watch('hiddenUntilFound')
  @Watch('ariaLabel')
  @Watch('ariaLabelledby')
  @Watch('tabClass')
  onUntilFoundChange() {
    this.syncAria();
  }

  // --- Lifecycle ---

  componentWillLoad() {
    this.tabsId = this.tabsId ?? uniqueId('empty-tortilla-tabs');
    // On the role-less host they would name nothing (axe: aria-prohibited-attr).
    Object.assign(
      this,
      adoptHostAria(this.host, {
        ariaLabel: this.ariaLabel ?? undefined,
        ariaLabelledby: this.ariaLabelledby,
      }),
    );
    if (this.orientation === undefined) this.orientation = 'horizontal';
    if (this.activationMode === undefined) this.activationMode = 'automatic';
    // With `syncHash`, a fragment naming an enabled tab wins on load, before the first render.
    const fromHash = this.syncHash ? this.hashTab() : undefined;
    if (fromHash) this.value = fromHash;
    else if (this.value == null && this.defaultValue != null) this.value = this.defaultValue;
  }

  /** Whether the load has finished (the fragment is only written after it). */
  private _loaded = false;

  /** The enabled tab the URL fragment names, if any. */
  private hashTab(): string | undefined {
    const hash = readHash();
    if (!hash) return undefined;
    const tab = this.getTabButtons().find((t) => t.getAttribute('data-tab-id') === hash);
    if (!tab || tab.hasAttribute('disabled') || tab.getAttribute('aria-disabled') === 'true')
      return undefined;
    return hash;
  }

  componentDidLoad() {
    this._loaded = true;
    this.syncAria();
    this.wiring.start();
    this.handleHashChange();
  }

  connectedCallback() {
    if (typeof window !== 'undefined') window.addEventListener('hashchange', this.handleHashChange);
    if (this.wiring.resume()) this.syncAria();
  }

  disconnectedCallback() {
    this.wiring.stop();
    if (typeof window !== 'undefined')
      window.removeEventListener('hashchange', this.handleHashChange);
  }

  /** Selects the tab the URL fragment names, when `syncHash` is set and it is an enabled tab. */
  private handleHashChange = () => {
    if (!this.syncHash) return;
    const hash = this.hashTab();
    if (!hash || hash === this._selected) return;
    this.selectTab(hash);
  };

  /**
   * Find-in-page matched text in an inactive panel (`hiddenUntilFound`): the browser has removed
   * its `hidden` and asks to reveal it — selecting its tab keeps it shown. Only a panel of this
   * tablist: a nested tabs' panels bubble their own event through here.
   */
  @Listen('beforematch')
  handleBeforeMatch(event: Event) {
    const panel = event.target as TabPanelElement;
    if (panel?.tagName !== 'EMPTY-TORTILLA-TAB-PANEL') return;
    if (panel.parentElement?.closest('empty-tortilla-tabs') !== this.host) return;
    const tabId = panel.getAttribute('tab-id') || panel.tabId;
    if (tabId) this.selectTab(tabId);
  }

  componentDidRender() {
    this.syncAria();
  }

  // --- Private ---

  /** A tab or panel of this instance — not one of a tabs nested in a panel. */
  private owns(el: Element): boolean {
    return el.closest('empty-tortilla-tabs') === this.host;
  }

  private getTabButtons(): HTMLElement[] {
    const slot = this.host.querySelectorAll<HTMLElement>(TAB_SELECTOR);
    return Array.from(slot).filter((tab) => this.owns(tab));
  }

  private getEnabledTabButtons(): HTMLElement[] {
    return this.getTabButtons().filter(isNavigableTab);
  }

  private getPanels(): TabPanelElement[] {
    const panels = this.host.querySelectorAll<TabPanelElement>('empty-tortilla-tab-panel');
    return Array.from(panels).filter((panel) => this.owns(panel));
  }

  private syncAria() {
    const tabs = this.getTabButtons();
    const panels = this.getPanels();
    this.syncTablistRole(tabs);

    tabs.forEach((tab) => {
      const tabId = tab.getAttribute('data-tab-id') ?? '';
      const isSelected = tabId === this._selected;
      const isDisabled =
        tab.hasAttribute('disabled') || tab.getAttribute('aria-disabled') === 'true';

      const tabElId = this.tabElId(tabId);
      const panelElId = this.panelElId(tabId);

      tab.setAttribute('role', 'tab');
      tab.setAttribute('id', tabElId);
      tab.setAttribute('aria-selected', String(isSelected));
      tab.setAttribute('aria-controls', panelElId);
      tab.setAttribute('data-part', 'tab');
      tab.setAttribute('data-state', isDisabled ? 'disabled' : isSelected ? 'selected' : 'default');

      this.syncTabClass(tab);
    });

    // One Tab stop, on the selected tab (the APG tablist pattern, in both activation modes);
    // when no tab is selected, or the selected one is disabled, the first enabled tab takes it
    // so the tablist never drops out of the Tab order.
    applyRovingTabindex(
      tabs,
      tabs.findIndex((tab) => (tab.getAttribute('data-tab-id') ?? '') === this._selected),
      isNavigableTab,
    );
    this.syncOverflowMenu(tabs);

    panels.forEach((panel) => {
      const tabId = panel.getAttribute('tab-id') || panel.tabId;
      if (!tabId) return;

      const isSelected = tabId === this._selected;
      const tabElId = this.tabElId(tabId);
      const panelElId = this.panelElId(tabId);

      panel.setAttribute('id', panelElId);
      panel.setAttribute('role', 'tabpanel');
      panel.setAttribute('aria-labelledby', tabElId);

      // Only on a change (setDisclosureHidden checks): the observer above watches `hidden`,
      // and rewriting an unchanged attribute still queues a mutation record.
      setDisclosureHidden(panel, !isSelected, !!this.hiddenUntilFound);
      syncUntilFoundDisplay(panel);
      panel.setAttribute('data-state', isSelected ? 'open' : 'closed');
    });
    this.syncPanelTabStops();
  }

  /**
   * Ids built from a tab id. An id is one token in `aria-controls` / `aria-labelledby`, so the
   * tab id is encoded: whitespace in `data-tab-id="general settings"` would split it in two.
   */
  private tabElId(tabId: string): string {
    return `${this.tabsId}-tab-${encodeURIComponent(tabId)}`;
  }

  private panelElId(tabId: string): string {
    return `${this.tabsId}-panel-${encodeURIComponent(tabId)}`;
  }

  /** Classes `tabClass` added to each tab, so a changed `tabClass` can take back the old ones. */
  private addedTabClasses = new WeakMap<Element, Set<string>>();

  /**
   * Applies `tabClass` to a slotted tab: adds what is missing and removes what an earlier
   * `tabClass` added — never a class the consumer wrote on the tab themselves.
   */
  private syncTabClass(tab: HTMLElement) {
    const wanted = new Set((this.tabClass ?? '').split(/\s+/).filter(Boolean));
    const added = this.addedTabClasses.get(tab) ?? new Set<string>();
    added.forEach((cls) => {
      if (wanted.has(cls)) return;
      tab.classList.remove(cls);
      added.delete(cls);
    });
    wanted.forEach((cls) => {
      if (tab.classList.contains(cls)) return;
      tab.classList.add(cls);
      added.add(cls);
    });
    this.addedTabClasses.set(tab, added);
  }

  /**
   * `role="tablist"` belongs on the tabs' own parent. Slotted directly, that is this
   * component's list; nested in a wrapper (an overflow-list, whose "more" button sits beside the
   * tabs) it is the wrapper's element around them — `data-part="items"` — so the menu button is
   * not inside the tablist, which may only own tabs. The list then steps back to `role="none"`.
   */
  private syncTablistRole(tabs: HTMLElement[]) {
    const own = this.listEl;
    if (!own) return;
    const parent = tabs[0]?.parentElement;
    const nested = !!parent && parent !== own;
    if (nested) {
      if (parent.getAttribute('role') !== 'tablist') parent.setAttribute('role', 'tablist');
      parent.setAttribute('aria-orientation', this.orientation ?? 'horizontal');
      own.setAttribute('role', 'none');
      own.removeAttribute('aria-orientation');
      this.syncTablistName(parent);
      this.syncTablistName(own, true);
    } else {
      own.setAttribute('role', 'tablist');
      own.setAttribute('aria-orientation', this.orientation ?? 'horizontal');
      this.syncTablistName(own);
    }
  }

  /** `label` / `ariaLabelledby` on the element that is the tablist; off one that stepped back. */
  private syncTablistName(el: HTMLElement, clear = false) {
    const labelledby = clear ? undefined : this.ariaLabelledby;
    const label = clear || labelledby ? undefined : (this.ariaLabel ?? undefined);
    for (const [name, value] of [
      ['aria-labelledby', labelledby],
      ['aria-label', label],
    ] as const) {
      if (value) {
        if (el.getAttribute(name) !== value) el.setAttribute(name, value);
      } else if (el.hasAttribute(name)) {
        el.removeAttribute(name);
      }
    }
  }

  /**
   * Tabs nested in an `empty-tortilla-overflow-list`: its "more" menu shows where the selection
   * is. The menu's trigger carries `data-selected="true"` while the selected tab is folded into
   * the menu, and each folded tab's menu entry is a `menuitemradio`, checked for the selected
   * tab (`data-state="checked"`, `aria-checked="true"`). An entry is matched to its tab the way
   * the overflow-list builds it: by the tab's `data-value`, else its index among the list's items.
   */
  private syncOverflowMenu(tabs: HTMLElement[]) {
    const items = tabs[0]?.parentElement;
    const list = items?.closest<HTMLElement>('empty-tortilla-overflow-list');
    if (!items || !list || !this.owns(list)) return;
    const more = Array.from(list.querySelectorAll<HTMLElement>('[data-part="more"]')).find(
      (el) => el.closest('empty-tortilla-overflow-list') === list,
    );
    if (!more) return;

    const selected = tabs.find((tab) => (tab.getAttribute('data-tab-id') ?? '') === this._selected);
    const trigger = more.querySelector<HTMLElement>(
      '[slot="trigger"], [data-part="trigger-button"]',
    );
    if (trigger) {
      if (selected?.hasAttribute('hidden')) {
        if (trigger.getAttribute('data-selected') !== 'true')
          trigger.setAttribute('data-selected', 'true');
      } else if (trigger.hasAttribute('data-selected')) {
        trigger.removeAttribute('data-selected');
      }
    }

    // The overflow-list's entry values: `data-value`, else the item's index among its items.
    const byValue = new Map<string, HTMLElement>();
    Array.from(items.children)
      .filter(
        (c): c is HTMLElement =>
          c instanceof HTMLElement &&
          c.getAttribute('slot') !== 'trigger' &&
          c.getAttribute('data-part') !== 'more',
      )
      .forEach((item, index) => {
        if (tabs.includes(item)) byValue.set(item.dataset.value ?? String(index), item);
      });
    more
      .querySelectorAll<
        HTMLElement & { value?: string; type?: string; checked?: boolean }
      >('empty-tortilla-menu-item')
      .forEach((entry) => {
        const tab = byValue.get(entry.value ?? entry.getAttribute('value') ?? '');
        if (!tab) return;
        if (entry.type !== 'menuitemradio') entry.type = 'menuitemradio';
        const checked = tab === selected;
        if (!!entry.checked !== checked) entry.checked = checked;
      });
  }

  /**
   * The APG tabs pattern: "When the tabpanel does not contain any focusable elements or the
   * first element with content is not focusable, the tabpanel should set `tabindex="0"`."
   * Without it a keyboard user tabbing out of the tablist skips a text-only panel entirely and
   * cannot scroll it. A panel that opens on a focusable element (a form) keeps no stop of its
   * own, so Tab lands on that element directly rather than on the panel first.
   */
  private syncPanelTabStops() {
    this.getPanels().forEach((panel) => {
      const needsStop = !panel.hasAttribute('hidden') && panelNeedsTabStop(panel);
      if (needsStop) {
        if (panel.getAttribute('tabindex') !== '0') panel.setAttribute('tabindex', '0');
      } else if (panel.hasAttribute('tabindex')) {
        panel.removeAttribute('tabindex');
      }
    });
  }

  /** Selects the tab with this `data-tab-id` from script, as writing `value` does. Fires nothing. */
  @Method()
  async setActiveTab(tabId: string) {
    this.value = tabId;
  }

  /** A user's selection: writes `value` and fires the cancelable Change. */
  private selectTab(tabId: string) {
    const previous = this.value;
    if (tabId === this._selected) return;
    commitChange<string>(this.emptyTortillaTabsChange, tabId, previous as string, (v) => {
      this.value = v;
    });
  }

  // --- Event delegation ---

  @Listen('click')
  handleClick(event: MouseEvent) {
    const target = (event.target as HTMLElement).closest(TAB_SELECTOR) as HTMLElement | null;
    // A nested tabs' tab is that instance's to handle.
    if (!target || !this.owns(target)) return;
    if (target.hasAttribute('disabled') || target.getAttribute('aria-disabled') === 'true') return;

    const tabId = target.getAttribute('data-tab-id') ?? '';
    this.selectTab(tabId);
    target.focus();
  }

  @Listen('keydown')
  handleKeyDown(event: KeyboardEvent) {
    const target = (event.target as HTMLElement).closest(TAB_SELECTOR) as HTMLElement | null;
    if (!target || !this.owns(target)) return;
    // Alt+ArrowLeft is Back, Cmd+ArrowLeft too on macOS: neither moves nor selects a tab.
    if (hasModifier(event)) return;

    const enabledTabs = this.getEnabledTabButtons();
    if (enabledTabs.length === 0) return;

    const currentIndex = enabledTabs.indexOf(target);
    if (currentIndex === -1) return;

    if (event.key === 'Enter' || event.key === ' ') {
      if (this.activationMode === 'manual') {
        event.preventDefault();
        this.selectTab(target.getAttribute('data-tab-id') ?? '');
      }
      return;
    }

    // The inline arrows swap under RTL — the tab visually to the right is the *previous*
    // one — while the block axis (vertical orientation) never reverses.
    const newIndex = nextRovingIndex(
      currentIndex,
      event.key,
      enabledTabs.length,
      inlineArrowKeys(this.host, this.orientation === 'horizontal' ? 'horizontal' : 'vertical'),
    );
    if (newIndex === null) return;
    event.preventDefault();

    const newTab = enabledTabs[newIndex];
    newTab.focus();
    if (this.activationMode === 'automatic') {
      this.selectTab(newTab.getAttribute('data-tab-id') ?? '');
    }
  }

  render() {
    return (
      <div data-empty-tortilla-component-name="tabs" class={this.outerClass}>
        <div
          data-part="list"
          class={this.listClass}
          role="tablist"
          aria-orientation={this.orientation}
          ref={(el) => (this.listEl = el)}
        >
          <slot name="tabs" />
          <span data-part="indicator" class={this.indicatorClass}></span>
        </div>
        <slot />
      </div>
    );
  }
}

/**
 * `hidden="until-found"` hides through `content-visibility: hidden`, which does nothing on an
 * inline box — and a custom element's default `display` is `inline`. Such a panel gets an inline
 * `display: block` while it is hidden that way (marked, so it is removed again afterwards and a
 * consumer's own inline display is never touched).
 */
function syncUntilFoundDisplay(panel: HTMLElement) {
  const untilFound = panel.getAttribute('hidden') === 'until-found' && supportsUntilFound();
  const marked = panel.hasAttribute('data-until-found-display');
  if (untilFound && !marked) {
    if (getComputedStyle(panel).display !== 'inline') return;
    panel.style.display = 'block';
    panel.setAttribute('data-until-found-display', '');
  } else if (!untilFound && marked) {
    panel.style.removeProperty('display');
    panel.removeAttribute('data-until-found-display');
  }
}

/**
 * True when the panel has no focusable element, or readable text comes before the first one —
 * the two cases where APG gives the panel itself a Tab stop.
 */
function panelNeedsTabStop(panel: HTMLElement): boolean {
  const first = getFocusableElements(panel)[0];
  if (!first) return true;
  if (typeof document === 'undefined' || !document.createTreeWalker) return false;
  const walker = document.createTreeWalker(panel, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    // Text inside the first focusable element is its label, not content before it.
    if (first.contains(node)) return false;
    if (first.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING) return false;
    if ((node.textContent ?? '').trim()) return true;
  }
  return false;
}
