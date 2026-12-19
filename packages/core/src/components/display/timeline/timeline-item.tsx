import { Component, Element, Event, EventEmitter, Prop, State, h } from '@stencil/core';
import { hasDefaultSlotContent } from '../../../utils/slots';
import { uniqueId } from '../../../utils/id';

/**
 * `empty-tortilla-timeline-item` — a single, selectable event within
 * `empty-tortilla-timeline`.
 *
 * The host itself carries `role="listitem"` (set in `componentWillRender`,
 * same technique `empty-tortilla-breadcrumb-item` uses) — the parent
 * timeline's list is `role="list"` on a `<div>` rather than a real `<ol>`
 * for the same reason, see its doc comment. `[data-empty-tortilla-component-name="timeline-item"]` here is
 * just a styling wrapper *inside* the listitem-role host, not itself the
 * listitem.
 *
 * The actual interactive/focusable surface is the real `<button
 * data-part="item">` wrapping the marker and content. Selection is fully
 * consumer-controlled: this component has no idea which item (if any) is
 * "current" on its own — it just renders whatever `selected` you pass it
 * and fires a click event. The parent timeline only manages roving
 * `tabindex` (keyboard focus mechanics, not selection) after each render;
 * `aria-current`/`data-state` for selection are set right here, driven
 * directly by the `selected` prop.
 *
 * ## Slots
 * - `marker` — custom marker/icon content; the `[data-part="marker"]` element
 *   itself always renders (empty, styleable) even with no slot content, so a
 *   plain CSS dot (`width`/`height`/`border-radius`/`background`) needs no slot at all
 * - `time` — timestamp/date, rendered before the main content
 * - (default) — event content; falls back to the `label` prop. The fallback
 *   is detected from the host's own child nodes rather than a native
 *   `<slot>{fallback}</slot>`: Stencil's light-DOM slot polyfill hides a
 *   default slot's fallback whenever a sibling named slot (here, `time`) has
 *   content, which would silently drop `label` in the common case.
 *
 * ## Name and description
 * The button is named by the event — the default slot, or `label` (the `label` part, through
 * `aria-labelledby`) — and described by the `time` slot (`aria-describedby`), so a reader says
 * "Order placed, button, Mon 9:41 AM" rather than the two run together from the content
 * ("Mon 9:41 AMOrder placed"), whatever the styles. A slotted `time` element keeps an `id` of
 * its own, or is given one. An item with no event text is named by its time, as before.
 *
 * ## Styling
 * - **Tailwind**: use `outerClass`, `itemClass`, `markerClass`, `connectorClass`, `contentClass`, `labelClass` props
 * - **CSS**: target `[data-empty-tortilla-component-name="timeline-item"]`, `[data-part="item"]`, `[data-part="marker"]`, `[data-part="connector"]`, `[data-part="content"]`, `[data-part="label"]`
 * - **State CSS**: `[data-part="item"][data-state="selected|disabled|default"]`, `[data-empty-tortilla-component-name="timeline-item"][data-last]` for the trailing item
 *
 * The outer element — the `<div>` inside the `role="listitem"` host that wraps this item's
 * content — carries no `data-part`; select it with `[data-empty-tortilla-component-name="timeline-item"]` or the `empty-tortilla-timeline-item` tag.
 * @part item - The `<button>` — this item's actual clickable/focusable surface
 * @part marker - The marker `<span>`
 * @part connector - The connecting-line `<span>` (omitted on the last item — see the parent's doc comment)
 * @part content - The content `<div>` wrapping the `time` slot and main content
 * @part label - The `<span>` around the main content (the default slot or `label`): the button's name
 */
@Component({
  tag: 'empty-tortilla-timeline-item',
  shadow: false,
})
export class EmptyTortillaTimelineItem {
  @Element() host!: HTMLElement;

  // --- Identity ---

  /** The value emitted in `emptyTortillaTimelineItemClick` when this item is clicked. */
  @Prop() value?: string;

  // --- Content ---

  /** Event content fallback when no default slot content is provided. */
  @Prop() label?: string;

  // --- State ---

  /**
   * Whether this item is the current/active one. Purely presentational —
   * the consumer decides and sets it (e.g. in response to
   * `emptyTortillaTimelineItemClick`/`emptyTortillaTimelineChange`); this component
   * never sets it itself.
   */
  @Prop({ reflect: true }) selected?: boolean;

  /** Disables this item: not clickable, skipped by keyboard navigation. */
  @Prop({ reflect: true }) disabled?: boolean;

  /** @internal Set by the parent timeline — true for the last item, which gets no connector. */
  @Prop({ mutable: true }) _last: boolean = false;

  /**
   * @internal Set by the parent timeline when its own `disabled` prop is
   * true. Kept separate from the `disabled` prop above (rather than the
   * parent writing into that prop directly) so a whole-list disable never
   * clobbers — or gets clobbered by — this item's own independently
   * author-set `disabled` value.
   */
  @Prop({ mutable: true }) _listDisabled: boolean = false;

  // --- Class props ---

  /** CSS class(es) on the outer `<div>`. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the `<button>`. */
  @Prop() itemClass?: string;

  /** CSS class(es) on the marker `<span>`. */
  @Prop() markerClass?: string;

  /** CSS class(es) on the connector `<span>`. */
  @Prop() connectorClass?: string;

  /** CSS class(es) on the content `<div>`. */
  @Prop() contentClass?: string;

  /** CSS class(es) on the `<span>` around the main content (the `label` part). */
  @Prop() labelClass?: string;

  // --- Events ---

  /**
   * Fires on click (when not disabled). The parent timeline relays it as
   * `emptyTortillaTimelineChange` (a convenience — listen at either level); neither
   * level updates `selected` on your behalf. Also fires on Enter/Space when
   * this item's button has focus — free native `<button>` activation
   * behavior, no custom key handling needed here.
   */
  @Event() emptyTortillaTimelineItemClick!: EventEmitter<{ value: string; label: string }>;

  @State() private _hasDefaultSlotContent = false;

  private labelId = uniqueId('timeline-item-label');

  /**
   * The ids of this item's own `time` elements, wherever the slot polyfill has put them (still
   * on the host before the first render, inside `content` after it); one is given an id when
   * it has none.
   */
  private timeIds(): string | undefined {
    const ids = Array.from(this.host.querySelectorAll<HTMLElement>('[slot="time"]'))
      .filter((el) => el.closest('empty-tortilla-timeline-item') === this.host)
      .map((el) => {
        if (!el.id) el.id = uniqueId('timeline-item-time');
        return el.id;
      });
    return ids.length ? ids.join(' ') : undefined;
  }

  componentWillLoad() {
    // Manual default-slot detection — a node counts only when
    // it has no `slot` attribute (i.e. it's actually destined for the
    // unnamed/default slot, not `marker`/`time`) and carries real content.
    this._hasDefaultSlotContent = hasDefaultSlotContent(this.host);
  }

  componentWillRender() {
    this.host.setAttribute('role', 'listitem');
    // Custom elements default to display:inline, which would otherwise sit
    // between the list and this item's own rendered content as an extra,
    // non-participating box — breaking any grid/flex layout the consumer
    // parent's [data-part="list"] applies (its children are the light-DOM
    // <empty-tortilla-timeline-item> hosts, not their inner [data-empty-tortilla-component-name="timeline-item"]
    // divs). `display: contents` removes the host from the box tree so the
    // inner root div becomes the effective grid/flex item instead.
    if (!this.host.style.display) {
      this.host.style.display = 'contents';
    }
  }

  private handleClick = () => {
    if (this.disabled || this._listDisabled) return;
    this.emptyTortillaTimelineItemClick.emit({ value: this.value ?? '', label: this.label ?? '' });
  };

  render() {
    const isDisabled = this.disabled || this._listDisabled;
    const state = isDisabled ? 'disabled' : this.selected ? 'selected' : 'default';
    // Named by the event, described by its time; with no event text, the time is the name.
    const named = this._hasDefaultSlotContent || !!this.label;

    return (
      <div
        data-empty-tortilla-component-name="timeline-item"
        data-last={this._last ? '' : undefined}
        class={this.outerClass}
      >
        <button
          data-part="item"
          type="button"
          class={this.itemClass}
          data-value={this.value}
          data-state={state}
          aria-current={this.selected ? 'true' : 'false'}
          aria-labelledby={named ? this.labelId : undefined}
          aria-describedby={named ? this.timeIds() : undefined}
          disabled={isDisabled}
          onClick={this.handleClick}
        >
          <span data-part="marker" class={this.markerClass} aria-hidden="true">
            <slot name="marker" />
          </span>
          <div data-part="content" class={this.contentClass}>
            <slot name="time" />
            <span data-part="label" id={this.labelId} class={this.labelClass}>
              {this._hasDefaultSlotContent ? <slot /> : this.label}
            </span>
          </div>
        </button>
        {!this._last && (
          <span data-part="connector" class={this.connectorClass} aria-hidden="true"></span>
        )}
      </div>
    );
  }
}
