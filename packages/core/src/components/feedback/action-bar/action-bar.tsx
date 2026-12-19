import { Component, Element, Event, EventEmitter, Prop, Watch, h } from '@stencil/core';
import { formatCount, type CountTemplate } from '../../../utils/format';
import { resolveLocale } from '../../../utils/locale';
import { SrStatus } from '../../../utils/sr-status';
import { FOCUSABLE_SELECTOR, containsDeep, getActiveElement } from '../../../utils/focusable';
import { type LiveMode } from '../../../utils/live';

/**
 * `empty-tortilla-action-bar` — the contextual toolbar that appears when rows are selected.
 *
 * "3 selected — Export, Archive, Delete". It shows while a selection exists and gets out of the
 * way when it does not.
 *
 * ```html
 * <empty-tortilla-action-bar count="3">
 *   <empty-tortilla-button slot="actions" label="Archive"></empty-tortilla-button>
 * </empty-tortilla-action-bar>
 * ```
 *
 * ## It announces the count, and it does so once
 * A bar that appears silently is invisible to a screen-reader user, who then has no idea an
 * action is available at all. The count is announced through a polite live region on every
 * change — but the region is rendered *whether or not* the bar is visible, because a live
 * region inserted at the same moment its text appears is frequently missed: screen readers
 * watch regions that already exist.
 *
 * ## `role="toolbar"` is deliberately not the default
 * A toolbar promises roving focus — one tab stop, arrows between the controls — and a bar that
 * claims the role without implementing it is worse than one that claims nothing. The default is
 * a labelled `role="group"`, where each action is its own tab stop. Set `toolbar` when you have
 * fewer than a handful of controls and want the single stop: the bar's content is then wrapped
 * in a composed `empty-tortilla-toolbar` (named by `label`), which makes it one Tab stop with
 * the arrow keys (mirrored under RTL) and `Home`/`End` moving between the label's controls, the
 * actions and the clear-selection button.
 *
 * ## Focus when the bar goes away
 * Clearing the selection from inside the bar (its own clear button, an action such as Delete,
 * Escape) hides the bar with focus in it. Focus then goes back to where it was before it
 * entered the bar — the row checkbox the user Tabbed in from — instead of falling to `<body>`.
 *
 * ## Escape clears
 * Escape pressed anywhere inside the visible bar fires `emptyTortillaActionBarDismiss` — the same event as
 * the clear-selection button, so the host that owns the selection decides what clearing means.
 * A control inside the bar that handles Escape itself (an open menu) calls `preventDefault()`
 * and the bar leaves it alone. `closeOnEscape={false}` turns it off.
 *
 * ## Slots
 * - `label` — rich description of the selection; falls back to the `countLabel` template
 * - `actions` — the controls
 * - `dismiss` — a custom clear-selection control, replacing the built-in one
 *
 * ## Styling
 * - **Tailwind**: `outerClass`, `labelClass`, `actionsClass`, `dismissButtonClass`
 * - **State CSS**: `[data-empty-tortilla-component-name="action-bar"][data-state="visible"]`
 *
 * The outer element carries no `data-part`; select it with
 * `[data-empty-tortilla-component-name="action-bar"]` or the `empty-tortilla-action-bar` tag.
 * @part label - The selection description
 * @part actions - Wrapper around the actions
 * @part dismiss-button - The built-in clear-selection `<button>`
 * @part status - The visually-hidden live region announcing the count
 */
@Component({
  tag: 'empty-tortilla-action-bar',
  shadow: false,
})
export class EmptyTortillaActionBar {
  @Element() host!: HTMLElement;

  /** Number of selected items. The bar shows while this is above zero. */
  @Prop() count: number = 0;

  /** Force the bar visible regardless of `count`. */
  @Prop() open?: boolean;

  /**
   * Template for the selection description and the announcement; `{count}` is the number,
   * formatted for `locale`. A string, or one per plural form for languages whose words change
   * with the count: `{ one: '{count} élément sélectionné', other: '{count} éléments
   * sélectionnés' }` (in HTML, a JSON attribute).
   */
  @Prop() countLabel: CountTemplate = '{count} selected';

  /** BCP 47 locale for the numbers this component shows; the page's own when unset. */
  @Prop() locale?: string;

  /** Accessible name for the bar. */
  @Prop() label: string = 'Selection actions';

  /** Render a clear-selection button. */
  @Prop() dismissible: boolean = true;

  /** Accessible name for the clear-selection button. */
  @Prop() dismissLabel: string = 'Clear selection';

  /**
   * Escape inside the visible bar fires `emptyTortillaActionBarDismiss`: the host clears its
   * selection, which closes the bar. Named as on dialog, sheet and popover. See the class doc.
   */
  @Prop() closeOnEscape: boolean = true;

  /** Use `role="toolbar"` with roving focus instead of a labelled group. See the class doc. */
  @Prop() toolbar: boolean = false;

  /** CSS class(es) on the outer element. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the label. */
  @Prop() labelClass?: string;

  /** CSS class(es) on the actions wrapper. */
  @Prop() actionsClass?: string;

  /** CSS class(es) on the dismiss button (`[data-part="dismiss-button"]`). */
  @Prop() dismissButtonClass?: string;

  /**
   * How urgently a screen reader hears this component's announcements: `'polite'` (default)
   * waits for a pause, `'assertive'` interrupts, `'off'` says nothing.
   */
  @Prop() live: LiveMode = 'polite';

  /** Fires when the clear-selection control is used, or Escape is pressed inside the bar. */
  @Event() emptyTortillaActionBarDismiss!: EventEmitter<void>;

  private get visible(): boolean {
    return this.open ?? (this.count ?? 0) > 0;
  }

  private get text(): string {
    return formatCount(
      this.countLabel ?? '{count} selected',
      this.count ?? 0,
      resolveLocale(this.host, this.locale),
    );
  }

  private barEl?: HTMLElement;
  /** Where focus was before it entered the bar: where it goes back when the bar hides. */
  private returnFocusTo?: HTMLElement;

  @Watch('count')
  @Watch('open')
  onVisibilityInputChange() {
    // The live region's text is derived, and it is already in the DOM, so the change is what
    // gets announced. Focus is this watcher's: it runs before the render that hides the bar.
    const bar = this.barEl;
    if (this.visible || !bar) return;
    const active = getActiveElement();
    if (!active || !containsDeep(bar, active)) return;
    const back = this.returnFocusTo;
    this.returnFocusTo = undefined;
    if (back && back.isConnected && !containsDeep(bar, back)) back.focus();
  }

  /**
   * The `tabindex` each control had before the composed toolbar wrote its roving one (`null`:
   * none). Turning `toolbar` off puts them back, so every control is its own Tab stop again.
   */
  private tabindexBefore?: Map<Element, string | null>;
  /** The last render was in toolbar mode. */
  private wasToolbar = false;

  componentWillLoad() {
    if (this.toolbar) this.recordTabindex();
  }

  @Watch('toolbar')
  onToolbarChange(on: boolean) {
    if (on) this.recordTabindex();
  }

  componentDidRender() {
    const toolbar = this.toolbar ?? false;
    if (this.wasToolbar && !toolbar) this.restoreTabindex();
    this.wasToolbar = toolbar;
  }

  private recordTabindex() {
    const before = new Map<Element, string | null>();
    this.host
      .querySelectorAll(`${FOCUSABLE_SELECTOR},[tabindex]`)
      .forEach((el) => before.set(el, el.getAttribute('tabindex')));
    this.tabindexBefore = before;
  }

  private restoreTabindex() {
    const before = this.tabindexBefore;
    this.tabindexBefore = undefined;
    this.barEl?.querySelectorAll('[tabindex]').forEach((el) => {
      const value = el.getAttribute('tabindex');
      // A control added while in toolbar mode has no record: only the toolbar's own values go.
      const recorded = before?.get(el);
      const original =
        recorded !== undefined ? recorded : value === '0' || value === '-1' ? null : value;
      if (original === null) el.removeAttribute('tabindex');
      else if (original !== value) el.setAttribute('tabindex', original);
    });
  }

  private handleFocusIn = (e: FocusEvent) => {
    const from = e.relatedTarget as HTMLElement | null;
    if (from && this.barEl && !containsDeep(this.barEl, from)) this.returnFocusTo = from;
  };

  private handleDismiss = () => {
    this.emptyTortillaActionBarDismiss.emit();
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'Escape' || e.defaultPrevented) return;
    if (this.closeOnEscape === false || !this.visible) return;
    e.preventDefault();
    this.emptyTortillaActionBarDismiss.emit();
  };

  render() {
    const visible = this.visible;
    const toolbar = this.toolbar ?? false;
    const label = this.label ?? 'Selection actions';
    const content = [
      <span data-part="label" class={this.labelClass}>
        <slot name="label">{this.text}</slot>
      </span>,
      <span data-part="actions" class={this.actionsClass}>
        <slot name="actions" />
      </span>,
      this.dismissible !== false && (
        <span data-part="dismiss-slot">
          <slot name="dismiss">
            <button
              type="button"
              data-part="dismiss-button"
              class={this.dismissButtonClass}
              aria-label={this.dismissLabel ?? 'Clear selection'}
              onClick={this.handleDismiss}
            />
          </slot>
        </span>
      ),
    ];

    return (
      <div
        data-empty-tortilla-component-name="action-bar"
        data-state={visible ? 'visible' : 'hidden'}
        class={this.outerClass}
      >
        {/*
          Rendered whether or not the bar is showing: a live region inserted at the same moment
          its text appears is frequently missed, because screen readers watch regions that
          already exist. Empty text when hidden clears it without removing it.
        */}
        <SrStatus live={this.live} part="status" text={visible ? this.text : ''} />

        <div
          data-part="bar"
          hidden={!visible}
          // A toolbar promises roving focus; a group only promises that these belong together.
          // In toolbar mode the composed toolbar carries the role and the name.
          role={toolbar ? undefined : 'group'}
          aria-label={toolbar ? undefined : label}
          ref={(el) => (this.barEl = el)}
          onKeyDown={this.handleKeyDown}
          onFocusin={this.handleFocusIn}
        >
          {toolbar ? (
            <empty-tortilla-toolbar label={label}>{content}</empty-tortilla-toolbar>
          ) : (
            content
          )}
        </div>
      </div>
    );
  }
}
