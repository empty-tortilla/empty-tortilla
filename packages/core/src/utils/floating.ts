import {
  arrow,
  computePosition,
  flip,
  offset as fuOffset,
  shift,
  type Placement,
  type ReferenceElement,
  type Strategy,
} from '@floating-ui/dom';

import { resolveDirection } from './direction';

export type { Placement, ReferenceElement, Strategy };

/**
 * A placement whose side may be logical: `start` is the left in a left-to-right page and the
 * right in a right-to-left one, `end` the other way round. The alignment suffix (`-start`,
 * `-end`) is already logical in Floating UI.
 */
export type LogicalPlacement =
  | Placement
  | 'start'
  | 'start-start'
  | 'start-end'
  | 'end'
  | 'end-start'
  | 'end-end';

/**
 * The physical viewport edge for a side that may be logical (`start`/`end`, see
 * `LogicalPlacement`) in `el`'s writing direction.
 */
export function physicalSide(
  side: 'top' | 'right' | 'bottom' | 'left' | 'start' | 'end' | undefined,
  el: Element | null | undefined,
): 'top' | 'right' | 'bottom' | 'left' | undefined {
  if (side !== 'start' && side !== 'end') return side || undefined;
  const rtl = resolveDirection(el) === 'rtl';
  return (side === 'start') !== rtl ? 'left' : 'right';
}

/** The physical placement for `placement` in `el`'s writing direction. */
export function resolvePlacement(
  placement: LogicalPlacement | undefined,
  el: Element | null | undefined,
): Placement | undefined {
  if (!placement) return undefined;
  const [side, align] = placement.split('-');
  if (side !== 'start' && side !== 'end') return placement as Placement;
  const rtl = resolveDirection(el) === 'rtl';
  const physical = (side === 'start') !== rtl ? 'left' : 'right';
  return (align ? `${physical}-${align}` : physical) as Placement;
}

export interface PositionFloatingOptions {
  /** Preferred side and alignment. Defaults to `bottom`. */
  placement?: Placement;
  /** Gap in px between the reference and the floating element. Defaults to `8`. */
  offset?: number;
  /** CSS positioning strategy written onto the floating element. Defaults to `absolute`. */
  strategy?: Strategy;
  /** Arrow element to place against the reference, when the panel has one. */
  arrowEl?: HTMLElement | null;
  /** Viewport padding respected by `shift`. Defaults to `8`. */
  padding?: number;
}

/** The side of the floating element the arrow sits on, for each resolved placement side. */
const ARROW_STATIC_SIDE: Record<string, string> = {
  top: 'bottom',
  right: 'left',
  bottom: 'top',
  left: 'right',
};

/**
 * The latest `positionFloating` call for each floating element. Floating UI measures in
 * microtasks, and a call whose collision handling resets the placement takes more of them: an
 * earlier call can finish after a later one.
 */
const latestCall = new WeakMap<HTMLElement, object>();

/** What `placeOnResize` keeps for a panel: told by `positionFloating` each time it is placed. */
interface SizeWatch {
  placed(reference: ReferenceElement): void;
}

const sizeWatches = new WeakMap<HTMLElement, SizeWatch>();

/** An element's size as layout has it: a transform (an opening animation's scale) is not in it. */
function sizeOf(el: Element): string {
  const box = el as HTMLElement;
  if (typeof box.offsetWidth === 'number') return `${box.offsetWidth}x${box.offsetHeight}`;
  const rect = el.getBoundingClientRect();
  return `${rect.width}x${rect.height}`;
}

/**
 * The elements whose sizes make up `el`'s: itself and, through an inline or contents box, its
 * children. A custom element is `display: inline` until a stylesheet says otherwise, and an
 * inline box reports no size of its own to a `ResizeObserver`: the button inside it does.
 */
function sizedBoxes(el: Element, boxes: Element[] = []): Element[] {
  boxes.push(el);
  const display = getComputedStyle(el).display;
  if (display === 'inline' || display === 'contents')
    for (const child of Array.from(el.children)) sizedBoxes(child, boxes);
  return boxes;
}

/**
 * Re-places an open panel when its own size changes, or its reference's, for a reason no
 * scroll or resize event reports: content that arrives late, text spacing or a font applied,
 * a list that is filtered, a trigger that wraps onto a second line. `place` is the caller's
 * own placement, the one its scroll and resize listeners run, and must go through
 * `positionFloating`; the returned function stops the watching. Call it when the panel opens
 * and stop it when the panel closes or leaves the document, as with those listeners.
 *
 * Placing can itself change the panel's size (a flip changes the width available to it), so
 * this settles rather than chases: `positionFloating` notes the sizes as they are once the
 * panel is placed, a report of those same sizes is skipped, and `place` runs in the next
 * animation frame, once however many reports a frame brings. The reference is whatever the
 * latest placement used, so a changed anchor is followed; a virtual reference is watched
 * through its `contextElement`, and one without is not watched.
 *
 * Does nothing where there is no `ResizeObserver` (the spec environment).
 */
export function placeOnResize(floating: HTMLElement, place: () => unknown): () => void {
  if (typeof ResizeObserver === 'undefined') return () => {};

  /** Each watched element's size when the panel was last placed; none before the first time. */
  let sizes = new Map<Element, string | undefined>([[floating, undefined]]);
  let frame: number | null = null;
  const observer = new ResizeObserver((entries) => {
    if (frame !== null || entries.every((e) => sizes.get(e.target) === sizeOf(e.target))) return;
    frame = requestAnimationFrame(() => {
      frame = null;
      place();
    });
  });
  observer.observe(floating);

  const watch: SizeWatch = {
    placed(reference) {
      const anchor = 'nodeType' in reference ? reference : reference.contextElement;
      const now = new Map<Element, string | undefined>();
      for (const el of [floating, ...(anchor ? sizedBoxes(anchor) : [])]) now.set(el, sizeOf(el));
      for (const el of sizes.keys()) if (!now.has(el)) observer.unobserve(el);
      for (const el of now.keys()) if (!sizes.has(el)) observer.observe(el);
      sizes = now;
    },
  };
  sizeWatches.set(floating, watch);

  return () => {
    observer.disconnect();
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
    // A panel watched a second time keeps its second watch when the first is stopped late.
    if (sizeWatches.get(floating) === watch) sizeWatches.delete(floating);
  };
}

/**
 * Positions `floating` against `reference` with flip and shift collision handling, writing the
 * strategy as inline `position` before measuring and the result as inline `left`/`top`, and
 * places the arrow when one is given. A caller that shows the panel and calls this in the same
 * task (a render and its `componentDidRender`) has it in place before the first paint: the
 * measuring settles in microtasks.
 *
 * Only the latest call for a floating element writes: one started before it (the anchor and
 * the placement both changing in one render, a tour moving to its next step) that finishes
 * after it is dropped, rather than putting the panel back where the old settings had it.
 *
 * This is the block `popover`, `tooltip` and `combobox` each carried a copy of. `reference`
 * accepts a floating-ui virtual element (`{ getBoundingClientRect }`) as well as a real one,
 * which is how a context menu anchors to the pointer.
 *
 * A panel under `placeOnResize` has its size and its reference's noted once it is written, so
 * the size change this very placement causes is not taken for a new one.
 */
export async function positionFloating(
  reference: ReferenceElement,
  floating: HTMLElement,
  options: PositionFloatingOptions = {},
): Promise<void> {
  const strategy = options.strategy ?? 'absolute';
  const placementOption = options.placement ?? 'bottom';
  const side = placementOption.split('-')[0];
  const middleware = [
    fuOffset(options.offset ?? 8),
    // A side placement (`left`/`right`) stays beside the reference while either side has the
    // width: running out of height (near the bottom of the viewport) is `shift`'s, which moves
    // it up along its side, and may flip its alignment (`right-start` to `right-end`). Only
    // when neither side has the width does it fall back below or above the reference: `shift`
    // moves along the cross axis only, so on a narrow screen nothing else would pull the panel
    // back inside the viewport. Without `crossAxis: 'alignment'` the lack of height alone sent
    // it below or above its trigger.
    // Top/bottom placements keep the plain opposite-side flip — a listbox must never jump
    // beside its trigger.
    flip(
      side === 'left' || side === 'right'
        ? { crossAxis: 'alignment', fallbackAxisSideDirection: 'end' }
        : {},
    ),
    shift({ padding: options.padding ?? 8 }),
  ];
  if (options.arrowEl) middleware.push(arrow({ element: options.arrowEl }));

  // The strategy goes on before measuring, as Floating UI requires. A panel still in flow
  // (its first open) measures against the nearest positioned ancestor instead of the viewport
  // and at its in-flow width, so its first frame lands off by that ancestor's offset — at the
  // top left of a card — and only the next reposition puts it where it belongs.
  floating.style.position = strategy;

  const call = {};
  latestCall.set(floating, call);
  const { x, y, placement, middlewareData } = await computePosition(reference, floating, {
    placement: placementOption,
    strategy,
    middleware,
  });
  if (latestCall.get(floating) !== call) return;

  Object.assign(floating.style, { left: `${x}px`, top: `${y}px` });
  sizeWatches.get(floating)?.placed(reference);

  if (options.arrowEl && middlewareData.arrow) {
    const { x: ax, y: ay } = middlewareData.arrow;
    const side = ARROW_STATIC_SIDE[placement.split('-')[0]];
    Object.assign(options.arrowEl.style, {
      left: ax != null ? `${ax}px` : '',
      top: ay != null ? `${ay}px` : '',
      right: '',
      bottom: '',
      [side]: '-4px',
    });
  }
}
