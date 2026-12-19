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
import { inlineArrowKeys, resolveDirection } from '../../../utils/direction';
import { startPointerDrag } from '../../../utils/drag';
import { fillTemplate } from '../../../utils/format';
import { formatNumber } from '../../../utils/number-format';
import { resolveLocale } from '../../../utils/locale';
import { adoptHostAria } from '../../../utils/form-control';
import { adoptStrays, observeChildren } from '../../../utils/observe-children';
import { hasModifier } from '../../../utils/keys';
import { whileConnected } from '../../../utils/while-connected';
import { SrStatus } from '../../../utils/sr-status';
import { quoteSelectorValue } from '../../../utils/selector';
import type {
  EmptyTortillaReorderItem,
  ReorderMoveAction,
  ReorderMoveButton,
} from './reorder-item';
import { type LiveMode } from '../../../utils/live';

type ItemEl = HTMLElement & EmptyTortillaReorderItem;

/** How close (px) to the scrolling box's edge a dragging pointer starts to scroll it. */
const EDGE_ZONE = 48;
/** The most a frame of edge auto-scroll moves (px), reached with the pointer at the very edge. */
const EDGE_MAX_STEP = 16;
/** `handleHint`'s defaults, by the list's axis. */
const HINT_VERTICAL = 'Use the up and down arrow keys to move it';
const HINT_HORIZONTAL = 'Use the left and right arrow keys to move it';

export interface ReorderChangeDetail {
  /** Every item's `value`, in the new order (this list's). */
  order: string[];
  /** The item that moved. */
  value: string;
  /** Its index before the move (in the list it left). */
  from: number;
  /** Its index after the move (in the list it landed in). */
  to: number;
  /** `group`: the label of the list the item left, when it changed lists. */
  fromList?: string;
  /** `group`: the label of the list the item landed in, when it changed lists. */
  toList?: string;
}

type ReorderEl = HTMLElement & {
  ariaLabel?: string | null;
  manual?: boolean;
  group?: string;
  orientation?: 'vertical' | 'horizontal';
  adopt(el: HTMLElement, index: number, fromList: string): Promise<void>;
};

/**
 * `empty-tortilla-reorder` — a list whose items the user can put in a different order, with a
 * keyboard and with a pointer.
 *
 * Each item has a handle. Focus the handle and press the arrow keys along the list's axis to
 * move the item one place; `Home`/`End` move it to either end. Or press the handle and drag: the
 * item it would land on shows `data-state="drag-over"` until the pointer is released. The
 * keyboard path is not an alternative bolted on to the drag — both call the same `move`, and
 * the drag can be turned off (`dragToReorder`) while the keys cannot.
 *
 * ```html
 * <empty-tortilla-reorder aria-label="Playlist">
 *   <empty-tortilla-reorder-item value="a" label="Intro"></empty-tortilla-reorder-item>
 *   <empty-tortilla-reorder-item value="b" label="Verse"></empty-tortilla-reorder-item>
 * </empty-tortilla-reorder>
 * ```
 *
 * ## It moves the DOM, unless you tell it not to
 * The items are the consumer's own elements, so by default a move re-inserts the item element
 * at its new place and fires `emptyTortillaReorderChange` with the new `order`. A framework that owns
 * the children's order itself (rendering them from an array) should set `manual`: nothing is
 * moved, the event still fires, and the framework re-renders from the new order.
 *
 * ## Every move is announced
 * Moving an item is a visual change with no focus change to imply it — the handle keeps focus
 * exactly where it was — so `movedLabel` is spoken through a polite live region on every move.
 *
 * ## Without dragging (`moveButtons`)
 * A drag is not something every pointer user can do (WCAG 2.5.7), and the arrow keys are not a
 * pointer alternative. `moveButtons` gives every item four single-tap buttons — one place
 * earlier, one later, to the start, to the end — rendered by the item after its content
 * (`[data-part="move-button"][data-action]`). They are separate from the drag (`dragToReorder`
 * leaves them alone) and from the handle; each is a Tab stop, named from
 * `movePreviousLabel`/`moveNextLabel`/`moveFirstLabel`/`moveLastLabel`, disabled where the item
 * already is at that end, and moves through the same `move` (announced, `emptyTortillaReorderChange`).
 * Focus stays on the button pressed, or goes to the item's handle when that button has just
 * become disabled.
 *
 * ## Keys, buttons and screen readers
 * Each handle is described by `handleHint` ("Use the up and down arrow keys to move it"), read
 * after its name, so the keys are said where they work. They work wherever the reader passes
 * keys to the page: in NVDA's and JAWS's focus mode, with Orca's focus mode, and with
 * VoiceOver on macOS. The handle is a button, and in browse mode (NVDA and JAWS on Windows,
 * Orca on Linux) the reader keeps the arrows to move its reading cursor, so they never reach
 * the handle; TalkBack on Android and VoiceOver on iOS cannot send arrow keys at all. That is
 * how a button is meant to behave, so the handle stays a plain button (no `application` role
 * or other trick that would change it for one reader).
 *
 * **`moveButtons` is the path that works in every screen reader and on touch.** Its buttons
 * are activated with Enter or Space, a double tap, or a click, which every reader passes on in
 * every mode, and each move is announced as with the keys. Turn it on wherever a screen-reader
 * or touch user has to reorder; the arrows stay as the faster path for whoever can use them.
 *
 * ## Dragging past the visible part
 * A drag held near the edge of the box that scrolls the list (the nearest scrolling ancestor, or
 * the page) scrolls it along the list's axis, faster the closer the pointer is, and keeps going
 * while the pointer rests there. On touch the handle is `touch-action: none`, so this is the only
 * way a drag reaches an item that is off screen.
 *
 * ## Between lists (`group`)
 * Lists that share a `group` accept each other's items. A pointer drag can land on another
 * list's item (or on an empty list); with the keyboard, Ctrl/⌘ + the arrows across the list's
 * axis (Left/Right for a vertical list, Up/Down for a horizontal one, mirrored under RTL) send
 * the focused item to the previous/next list of the group at the same position. The item's
 * element moves into the other list (unless `manual`), both lists fire `emptyTortillaReorderChange`
 * — the detail carries `fromList`/`toList`, the lists' labels — the target announces
 * `movedToListLabel`, and focus follows the item's handle.
 *
 * ## Slots
 * - (default) — `empty-tortilla-reorder-item` elements
 *
 * ## Styling
 * - **Tailwind**: `outerClass`, `listClass`
 * - **State CSS**: `[data-empty-tortilla-component-name="reorder"][data-orientation="horizontal"]`,
 *   `empty-tortilla-reorder[data-drag-over="true"]` on a group's list while a drag from another list hovers it
 *
 * The outer element carries no `data-part`; select it with
 * `[data-empty-tortilla-component-name="reorder"]` or the `empty-tortilla-reorder` tag.
 * @part list - The `role="list"` wrapper around the items
 * @part status - The visually-hidden live region announcing each move
 */
@Component({
  tag: 'empty-tortilla-reorder',
  shadow: false,
})
export class EmptyTortillaReorder {
  @Element() host!: HTMLElement;

  /** Axis the list runs along. Decides which arrow keys move an item, and which pointer axis counts. */
  @Prop({ reflect: true }) orientation: 'vertical' | 'horizontal' = 'vertical';

  /** Disables every handle. */
  @Prop({ reflect: true }) disabled?: boolean;

  /** Let a pointer drag move an item. The keyboard path is always on. */
  @Prop() dragToReorder: boolean = true;

  /** Report moves without moving the item elements. See the class doc. */
  @Prop() manual: boolean = false;

  /**
   * Accessible name for the list; also the list's name in the announcements of a move between
   * lists. A host `aria-label` moves here.
   */
  @Prop({ mutable: true }) ariaLabel: string | null = 'Reorderable list';

  /** Id(s) of the element(s) that name the list. A host `aria-labelledby` moves here. */
  @Prop({ mutable: true }) ariaLabelledby?: string;

  /** Template for each handle's accessible name. `{item}` is the item's label. */
  @Prop() handleLabel: string = 'Reorder {item}';

  /**
   * How to move an item with the keyboard: every handle's description, read after its name.
   * Default "Use the up and down arrow keys to move it" (vertical) or "… left and right …"
   * (horizontal). An empty string turns the description off. See "Keys, buttons and screen
   * readers" above.
   */
  @Prop() handleHint?: string;

  /** Template for the announcement after a move. `{item}`, `{position}` and `{total}` are substituted. */
  @Prop() movedLabel: string = '{item} moved to position {position} of {total}';

  /**
   * Render move buttons on every item — the single-pointer way to reorder, for anyone who cannot
   * drag (WCAG 2.5.7). Independent of `dragToReorder`. See "Without dragging" above.
   */
  @Prop() moveButtons: boolean = false;

  /**
   * Name of the "one place earlier" button; `{item}` is the item's label. Default
   * "Move {item} up" (vertical) or "Move {item} back" (horizontal).
   */
  @Prop() movePreviousLabel?: string;

  /** Name of the "one place later" button. Default "Move {item} down" / "Move {item} forward". */
  @Prop() moveNextLabel?: string;

  /** Name of the "to the start" button. Default "Move {item} to top" / "Move {item} to start". */
  @Prop() moveFirstLabel?: string;

  /** Name of the "to the end" button. Default "Move {item} to bottom" / "Move {item} to end". */
  @Prop() moveLastLabel?: string;

  /** Lists sharing this name accept each other's items (see above). */
  @Prop({ reflect: true }) group?: string;

  /** Spoken by the list an item landed in; `{item}`, `{list}`, `{position}`, `{total}`. */
  @Prop() movedToListLabel: string = '{item} moved to {list}, position {position} of {total}';

  /** CSS class(es) on the outer element. */
  @Prop() outerClass?: string;

  /**
   * BCP 47 locale for the numbers in labels and announcements. Unset, the closest `[lang]`, then
   * `<html lang>`, then the browser.
   */
  @Prop() locale?: string;

  /** CSS class(es) on the list wrapper. */
  @Prop() listClass?: string;

  /**
   * How urgently a screen reader hears this component's announcements: `'polite'` (default)
   * waits for a pause, `'assertive'` interrupts, `'off'` says nothing.
   */
  @Prop() live: LiveMode = 'polite';

  /** Fires after an item moves, with the new order. */
  @Event() emptyTortillaReorderChange!: EventEmitter<ReorderChangeDetail>;

  @State() private message = '';

  /** The `role="list"` box the items live in. */
  private listEl?: HTMLElement;

  /**
   * Items added, removed, moved or renamed later (by us or the consumer) get their props
   * re-pushed. One appended to the host after load is adopted into the list first, where the
   * keyboard and pointer handlers are delegated and `role="list"` holds it. Re-attached after a
   * DOM move.
   */
  private wiring = whileConnected(() =>
    observeChildren(
      this.host,
      () => {
        adoptStrays(this.host, this.listEl, { accept: (c) => !c.hasAttribute('slot') });
        this.syncItems();
      },
      { subtree: true, attributeFilter: ['label'] },
    ),
  );
  private dragValue: string | null = null;
  private dragOverValue: string | null = null;
  /** `group`: the peer list the pointer is over, when it is not this one. */
  private dragOverList: ReorderEl | null = null;
  /** The item a real move just moved, and the move button that did it, to re-focus after the render. */
  private refocus: { value: string; to: number; action?: ReorderMoveAction } | null = null;
  /** The dragging pointer's last position, which edge auto-scroll re-targets from each frame. */
  private dragPoint: { clientX: number; clientY: number } | null = null;
  /** The box a drag scrolls at its edges, found on the drag's first move. */
  private dragScroller: HTMLElement | null = null;
  private edgeFrame = 0;

  @Watch('disabled')
  @Watch('handleLabel')
  @Watch('handleHint')
  @Watch('moveButtons')
  @Watch('movePreviousLabel')
  @Watch('moveNextLabel')
  @Watch('moveFirstLabel')
  @Watch('moveLastLabel')
  @Watch('orientation')
  onPropsChange() {
    this.syncItems();
  }

  componentWillLoad() {
    Object.assign(
      this,
      adoptHostAria(this.host, {
        ariaLabel: this.ariaLabel ?? undefined,
        ariaLabelledby: this.ariaLabelledby,
      }),
    );
    this.syncItems();
  }

  private resolvedLocale(): string {
    return resolveLocale(this.host, this.locale);
  }

  componentDidLoad() {
    this.wiring.start();
  }

  connectedCallback() {
    if (this.wiring.resume()) this.syncItems();
  }

  componentDidRender() {
    const target = this.refocus;
    if (!target) return;
    this.refocus = null;
    const handle = this.handleOf(target.value);
    const { action, to } = target;
    // The pressed move button keeps focus unless the move just took the item to that end.
    const blocked =
      action === 'previous' || action === 'first' ? to <= 0 : to >= this.items().length - 1;
    const button =
      action && !blocked
        ? handle
            ?.closest('empty-tortilla-reorder-item')
            ?.querySelector<HTMLElement>(`[data-part="move-button"][data-action="${action}"]`)
        : null;
    (button ?? handle)?.focus();
  }

  disconnectedCallback() {
    this.wiring.stop();
    // reconnect: only cancels a running drag's edge-scroll frame; the next drag starts its own.
    this.stopEdgeScroll();
  }

  /** Moves the item `value` to index `to` (clamped). Resolves with the new order, or the current one if nothing moved. */
  @Method()
  async move(value: string, to: number): Promise<string[]> {
    this.moveTo(value, to);
    return this.order();
  }

  /**
   * `group`: takes an item element from another list of the group at `index`. Called by the
   * list the item leaves; this list inserts the element (unless `manual`), announces and emits.
   */
  @Method()
  async adopt(el: HTMLElement, index: number, fromList: string): Promise<void> {
    const item = el as ItemEl;
    const targets = this.items();
    const clamped = Math.max(0, Math.min(targets.length, index));
    if (!(this.manual ?? false)) {
      const list = this.host.querySelector('[data-part="list"]');
      list?.insertBefore(el, targets[clamped] ?? null);
    }
    const order = this.order();
    const position = order.indexOf(item.value);
    this.message = fillTemplate(
      this.movedToListLabel ?? '{item} moved to {list}, position {position} of {total}',
      {
        item: this.labelOf(item),
        list: this.ariaLabel ?? 'Reorderable list',
        position: formatNumber((position === -1 ? clamped : position) + 1, this.resolvedLocale()),
        total: formatNumber(order.length || clamped + 1, this.resolvedLocale()),
      },
    );
    this.emptyTortillaReorderChange.emit({
      order,
      value: item.value,
      from: -1,
      to: position === -1 ? clamped : position,
      fromList,
      toList: this.ariaLabel ?? 'Reorderable list',
    });
    // Focus follows the item into its new list, once it has rendered there.
    requestAnimationFrame(() => {
      el.querySelector<HTMLElement>('[data-part="handle"]')?.focus();
    });
  }

  // --- Group ---

  /** Every list of this group, in document order (this one included). */
  private peers(): ReorderEl[] {
    const root = this.host.ownerDocument;
    if (!this.group || !root) return [this.host as ReorderEl];
    return Array.from(
      root.querySelectorAll<ReorderEl>(
        `empty-tortilla-reorder[group=${quoteSelectorValue(this.group)}]`,
      ),
    );
  }

  private itemsOf(list: ReorderEl): ItemEl[] {
    return Array.from(list.querySelectorAll<ItemEl>('empty-tortilla-reorder-item')).filter(
      (el) => el.closest('empty-tortilla-reorder') === list,
    );
  }

  /** Sends `value` to another list of the group at `index`; both lists emit. */
  private transfer(value: string, target: ReorderEl, index: number) {
    const items = this.items();
    const from = items.findIndex((el) => el.value === value);
    if (from === -1 || target === this.host) return;
    const el = items[from];
    const fromList = this.ariaLabel ?? 'Reorderable list';
    const toList = target.ariaLabel ?? 'Reorderable list';
    const order = items.map((it) => it.value).filter((v) => v !== value);
    void target.adopt(el, index, fromList);
    this.emptyTortillaReorderChange.emit({ order, value, from, to: index, fromList, toList });
  }

  /** Keyboard: the item goes to the previous/next list of the group at the same index. */
  private transferBy(value: string, delta: number) {
    const peers = this.peers();
    const i = peers.indexOf(this.host as ReorderEl);
    const target = peers[i + delta];
    if (!target) return;
    const index = this.order().indexOf(value);
    this.transfer(value, target, index);
  }

  // --- Items ---

  private items(): ItemEl[] {
    return Array.from(this.host.querySelectorAll<ItemEl>('empty-tortilla-reorder-item')).filter(
      (el) => el.closest('empty-tortilla-reorder') === this.host,
    );
  }

  private order(): string[] {
    return this.items().map((el) => el.value);
  }

  private labelOf(el: ItemEl): string {
    return el.label ?? el.textContent?.trim() ?? el.value;
  }

  private handleOf(value: string): HTMLButtonElement | null {
    const el = this.items().find((it) => it.value === value);
    return el?.querySelector<HTMLButtonElement>('[data-part="handle"]') ?? null;
  }

  private syncItems() {
    // Pushed as properties, not attributes: a child component reads its `@Prop()`s from the
    // element's properties, and an attribute set before hydration can be missed.
    const items = this.items();
    const hint = this.hint();
    items.forEach((el, index) => {
      el.groupDisabled = !!this.disabled;
      el.handleLabel = fillTemplate(this.handleLabel ?? 'Reorder {item}', {
        item: this.labelOf(el),
      });
      el.handleHint = hint;
      const buttons = this.moveButtons ? this.moveButtonsFor(el, index, items.length) : undefined;
      // Only on a change: a fresh array re-renders the item, every time the list syncs.
      if (JSON.stringify(buttons) !== JSON.stringify(el.moveButtons)) el.moveButtons = buttons;
    });
  }

  /** `handleHint`, or the default for this list's axis; empty turns the description off. */
  private hint(): string {
    const horizontal = (this.orientation ?? 'vertical') === 'horizontal';
    return this.handleHint ?? (horizontal ? HINT_HORIZONTAL : HINT_VERTICAL);
  }

  /** The four move buttons of the item at `index`, named and glyphed for this list's axis. */
  private moveButtonsFor(el: ItemEl, index: number, total: number): ReorderMoveButton[] {
    const horizontal = (this.orientation ?? 'vertical') === 'horizontal';
    const rtl = horizontal && resolveDirection(this.host) === 'rtl';
    const item = this.labelOf(el);
    const label = (template: string) => fillTemplate(template, { item });
    // i18n-raw-number: none — the glyphs are decorative arrows, hidden from assistive tech.
    const glyphs = !horizontal
      ? { previous: '↑', next: '↓', first: '⤒', last: '⤓' }
      : rtl
        ? { previous: '→', next: '←', first: '⇥', last: '⇤' }
        : { previous: '←', next: '→', first: '⇤', last: '⇥' };
    return [
      {
        action: 'previous',
        label: label(
          this.movePreviousLabel ?? (horizontal ? 'Move {item} back' : 'Move {item} up'),
        ),
        glyph: glyphs.previous,
        disabled: index === 0,
      },
      {
        action: 'next',
        label: label(
          this.moveNextLabel ?? (horizontal ? 'Move {item} forward' : 'Move {item} down'),
        ),
        glyph: glyphs.next,
        disabled: index === total - 1,
      },
      {
        action: 'first',
        label: label(
          this.moveFirstLabel ?? (horizontal ? 'Move {item} to start' : 'Move {item} to top'),
        ),
        glyph: glyphs.first,
        disabled: index === 0,
      },
      {
        action: 'last',
        label: label(
          this.moveLastLabel ?? (horizontal ? 'Move {item} to end' : 'Move {item} to bottom'),
        ),
        glyph: glyphs.last,
        disabled: index === total - 1,
      },
    ];
  }

  // --- Moving ---

  /** Returns the index the item landed on, or -1 when nothing moved. */
  private moveTo(value: string, to: number): number {
    const items = this.items();
    const from = items.findIndex((el) => el.value === value);
    if (from === -1) return -1;
    const clamped = Math.max(0, Math.min(items.length - 1, to));
    if (clamped === from) return -1;

    const order = items.map((el) => el.value);
    order.splice(from, 1);
    order.splice(clamped, 0, value);

    if (!(this.manual ?? false)) {
      const el = items[from];
      // Insert before the element now at the target slot; past the end means append. Moving
      // the node drops focus from its handle, so it is restored after the render.
      const before = clamped > from ? items[clamped].nextSibling : items[clamped];
      el.parentNode?.insertBefore(el, before);
      // The move buttons' disabled ends follow the new order in the same render.
      this.syncItems();
    }

    this.message = fillTemplate(
      this.movedLabel ?? '{item} moved to position {position} of {total}',
      {
        item: this.labelOf(items[from]),
        position: formatNumber(clamped + 1, this.resolvedLocale()),
        total: formatNumber(items.length, this.resolvedLocale()),
      },
    );
    this.emptyTortillaReorderChange.emit({ order, value, from, to: clamped });
    return clamped;
  }

  /**
   * Moves `value` by `delta` places and keeps focus on it — only when something moved: a no-op
   * press (ArrowUp on the first item) leaves nothing behind for a later render to act on.
   */
  private moveBy(value: string, delta: number, action?: ReorderMoveAction) {
    const from = this.order().indexOf(value);
    if (from === -1) return;
    const to = this.moveTo(value, from + delta);
    if (to !== -1) this.refocus = { value, to, action };
  }

  // --- Move buttons (delegated on the list, like the keys) ---

  private handleClick = (e: MouseEvent) => {
    const button = (e.target as HTMLElement | null)?.closest?.<HTMLButtonElement>(
      '[data-part="move-button"]',
    );
    if (!button || button.hasAttribute('disabled') || this.disabled) return;
    const item = button.closest<ItemEl>('empty-tortilla-reorder-item');
    if (!item || item.disabled || item.closest('empty-tortilla-reorder') !== this.host) return;
    const action = button.getAttribute('data-action') as ReorderMoveAction | null;
    const total = this.items().length;
    const delta = { previous: -1, next: 1, first: -total, last: total }[action ?? 'next'];
    if (!action || delta === undefined) return;
    this.moveBy(item.value, delta, action);
  };

  // --- Keyboard (delegated on the list, so items stay dumb) ---

  private handleKeyDown = (e: KeyboardEvent) => {
    const item = this.itemFromEvent(e);
    if (!item) return;
    const vertical = (this.orientation ?? 'vertical') === 'vertical';
    const { prevKey, nextKey } = inlineArrowKeys(this.host, vertical ? 'vertical' : 'horizontal');
    const total = this.items().length;
    if (this.group && (e.ctrlKey || e.metaKey)) {
      // Across the list's axis: to the previous or next list of the group.
      const across = inlineArrowKeys(this.host, vertical ? 'horizontal' : 'vertical');
      if (e.key === across.prevKey || e.key === across.nextKey) {
        e.preventDefault();
        this.transferBy(item.value, e.key === across.prevKey ? -1 : 1);
      }
      return;
    }
    // Outside the group branch above, a modified key is not a move (Alt+ArrowUp, Cmd+Arrow).
    if (hasModifier(e)) return;
    if (e.key === prevKey) {
      e.preventDefault();
      this.moveBy(item.value, -1);
    } else if (e.key === nextKey) {
      e.preventDefault();
      this.moveBy(item.value, 1);
    } else if (e.key === 'Home') {
      e.preventDefault();
      this.moveBy(item.value, -total);
    } else if (e.key === 'End') {
      e.preventDefault();
      this.moveBy(item.value, total);
    }
  };

  private itemFromEvent(e: Event): ItemEl | null {
    if (this.disabled) return null;
    const target = e.target as HTMLElement | null;
    if (!target?.closest?.('[data-part="handle"]')) return null;
    const item = target.closest<ItemEl>('empty-tortilla-reorder-item');
    if (!item || item.disabled || item.closest('empty-tortilla-reorder') !== this.host) return null;
    return item;
  }

  // --- Pointer drag ---

  private handlePointerDown = (e: PointerEvent) => {
    if (!(this.dragToReorder ?? true) || e.button !== 0) return;
    const item = this.itemFromEvent(e);
    if (!item) return;
    const handle = (e.target as HTMLElement).closest<HTMLElement>('[data-part="handle"]');
    if (!handle) return;
    // A second finger while one drags is refused before it touches the drag state.
    const started = startPointerDrag(
      e,
      {
        onMove: (ev) => this.dragMove(ev),
        // A cancelled pointer (the browser took the gesture) abandons the drag.
        onEnd: (ev) => this.endDrag(ev.type === 'pointercancel'),
      },
      handle,
      // One drag per list: the items share the drag state.
      { owner: this.host },
    );
    if (!started) return;
    e.preventDefault();
    this.dragValue = item.value;
    this.setDragState(item.value, 'dragging');
  };

  /**
   * The list under the pointer decides the target first, then the item within it: two columns
   * side by side share the same vertical range, so projecting the pointer onto the source list's
   * items alone would keep it the target no matter which column the pointer is over. Outside every
   * list the source list is projected along its own axis, so a drag drifting off its box still
   * reorders. Inside another list the pointer lands on an item, in the gap before an item, or on
   * the empty space at the end (append).
   */
  private updateDragOver(e: { clientX: number; clientY: number }) {
    const inside = (rect: DOMRect) =>
      e.clientX >= rect.left &&
      e.clientX <= rect.right &&
      e.clientY >= rect.top &&
      e.clientY <= rect.bottom;
    const host = this.host as ReorderEl;
    let hit: ReorderEl | null = null;
    if (this.group) {
      for (const peer of this.peers()) {
        const list = peer.querySelector('[data-part="list"]');
        if (list && inside(list.getBoundingClientRect())) {
          hit = peer;
          break;
        }
      }
    }
    const overList = hit && hit !== host ? hit : null;
    const horizontal =
      ((overList ? overList.orientation : this.orientation) ?? 'vertical') === 'horizontal';
    // Measured along the list's inline flow: in a right-to-left horizontal list the first item
    // is the rightmost, so "before an item" is to its right.
    const sign = horizontal && resolveDirection(overList ?? host) === 'rtl' ? -1 : 1;
    const pointer = (horizontal ? e.clientX : e.clientY) * sign;
    const items = (overList ? this.itemsOf(overList) : this.items()).filter(
      (el) => el.value !== this.dragValue && !el.disabled,
    );
    let over: string | null = null;
    for (const el of items) {
      const rect = el.getBoundingClientRect();
      const edges = horizontal ? [rect.left * sign, rect.right * sign] : [rect.top, rect.bottom];
      const start = Math.min(edges[0], edges[1]);
      const end = Math.max(edges[0], edges[1]);
      if (pointer >= start && pointer <= end) {
        over = el.value;
        break;
      }
      // In another list, the gap before an item means "before it"; past the last, append.
      if (overList && pointer < start) {
        over = el.value;
        break;
      }
    }
    if (over === this.dragOverValue && overList === this.dragOverList) return;
    if (this.dragOverValue) this.setDragState(this.dragOverValue, undefined, this.dragOverList);
    if (this.dragOverList && this.dragOverList !== overList)
      this.dragOverList.removeAttribute('data-drag-over');
    this.dragOverValue = over;
    this.dragOverList = overList;
    if (over) this.setDragState(over, 'drag-over', overList);
    if (overList) overList.setAttribute('data-drag-over', 'true');
  }

  private dragMove(e: PointerEvent) {
    this.dragPoint = { clientX: e.clientX, clientY: e.clientY };
    this.updateDragOver(this.dragPoint);
    if (!this.edgeFrame) this.edgeScroll();
  }

  /** The nearest ancestor of the list that scrolls along `horizontal`'s axis, else the page. */
  private scrollBox(horizontal: boolean): HTMLElement {
    for (let el: HTMLElement | null = this.listEl ?? this.host; el; el = el.parentElement) {
      const style = getComputedStyle(el);
      const overflow = horizontal ? style.overflowX : style.overflowY;
      const room = horizontal
        ? el.scrollWidth > el.clientWidth + 1
        : el.scrollHeight > el.clientHeight + 1;
      if (room && (overflow === 'auto' || overflow === 'scroll')) return el;
    }
    return (document.scrollingElement as HTMLElement | null) ?? document.documentElement;
  }

  /**
   * One frame of edge auto-scroll: a pointer within `EDGE_ZONE` of the scrolling box's edge
   * (clipped to the viewport) scrolls the box toward it and re-targets the drop under the pointer,
   * then asks for the next frame — so a pointer resting there, sending no moves, keeps scrolling.
   * It stops when the pointer leaves the zone, the box can scroll no further, or the drag ends.
   */
  private edgeScroll = () => {
    this.edgeFrame = 0;
    const point = this.dragPoint;
    if (!point || !this.dragValue) return;
    const horizontal = (this.orientation ?? 'vertical') === 'horizontal';
    const box = (this.dragScroller ??= this.scrollBox(horizontal));
    const page = box === document.scrollingElement || box === document.documentElement;
    const rect = page ? null : box.getBoundingClientRect();
    const start = Math.max(rect ? (horizontal ? rect.left : rect.top) : 0, 0);
    const end = Math.min(
      rect ? (horizontal ? rect.right : rect.bottom) : Infinity,
      horizontal ? window.innerWidth : window.innerHeight,
    );
    const zone = Math.min(EDGE_ZONE, (end - start) / 4);
    const pos = horizontal ? point.clientX : point.clientY;
    const depth =
      pos < start + zone ? pos - (start + zone) : pos > end - zone ? pos - (end - zone) : 0;
    if (!depth || zone <= 0) return;
    const step = Math.sign(depth) * Math.ceil(Math.min(Math.abs(depth) / zone, 1) * EDGE_MAX_STEP);
    const before = horizontal ? box.scrollLeft : box.scrollTop;
    box.scrollBy({
      left: horizontal ? step : 0,
      top: horizontal ? 0 : step,
      behavior: 'instant' as ScrollBehavior,
    });
    if ((horizontal ? box.scrollLeft : box.scrollTop) === before) return;
    this.updateDragOver(point);
    this.edgeFrame = requestAnimationFrame(this.edgeScroll);
  };

  private stopEdgeScroll() {
    if (this.edgeFrame) cancelAnimationFrame(this.edgeFrame);
    this.edgeFrame = 0;
    this.dragPoint = null;
    this.dragScroller = null;
  }

  private endDrag(cancelled = false) {
    this.stopEdgeScroll();
    const value = this.dragValue;
    const over = this.dragOverValue;
    const overList = this.dragOverList;
    if (value) this.setDragState(value, undefined);
    if (over) this.setDragState(over, undefined, overList);
    if (overList) overList.removeAttribute('data-drag-over');
    this.dragValue = null;
    this.dragOverValue = null;
    this.dragOverList = null;
    if (!value || cancelled) return;
    if (overList) {
      const targets = this.itemsOf(overList);
      const index = over ? targets.findIndex((it) => it.value === over) : targets.length;
      this.transfer(value, overList, index < 0 ? targets.length : index);
      return;
    }
    if (!over) return;
    const moved = this.moveTo(value, this.order().indexOf(over));
    if (moved !== -1) this.refocus = { value, to: moved };
  }

  private setDragState(
    value: string,
    state: 'dragging' | 'drag-over' | undefined,
    list: ReorderEl | null = null,
  ) {
    const items = list ? this.itemsOf(list) : this.items();
    const el = items.find((it) => it.value === value);
    if (el) el.dragState = state;
  }

  render() {
    return (
      <div
        data-empty-tortilla-component-name="reorder"
        data-orientation={this.orientation ?? 'vertical'}
        data-state={this.disabled ? 'disabled' : 'default'}
        class={this.outerClass}
      >
        <SrStatus live={this.live} part="status" text={this.message} />
        <div
          data-part="list"
          role="list"
          ref={(el) => (this.listEl = el as HTMLElement)}
          aria-label={this.ariaLabelledby ? undefined : (this.ariaLabel ?? 'Reorderable list')}
          aria-labelledby={this.ariaLabelledby}
          class={this.listClass}
          onKeyDown={this.handleKeyDown}
          onPointerDown={this.handlePointerDown}
          onClick={this.handleClick}
        >
          <slot />
        </div>
      </div>
    );
  }
}
