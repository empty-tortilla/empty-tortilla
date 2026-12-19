import { FOCUSABLE_SELECTOR, getTabbableElements } from './focusable';

/**
 * A box that takes focus only to pass it on (`tabindex="-1"` on it: never by Tab).
 *
 * Why a box would. A screen reader can move focus itself to the next thing that takes it
 * after its reading cursor (NVDA's Tab in browse mode), and a browser can report a composite
 * widget's container as one that does, whether or not it can (Firefox: every `role="grid"`,
 * `treegrid` and `tree` that is not `aria-disabled`). When the Tab stop is a row or a cell
 * inside it (a roving `tabindex`) the container takes no focus, the reader's request does
 * nothing, and it does nothing again at the next press: the widget is out of reach from the
 * text above it. With `tabindex="-1"` the container takes that focus, and `focus()` here
 * passes it to the first Tab stop inside, where Tab itself would have gone. With nothing to
 * pass it to, focus stays on the box, and the next Tab goes on from there.
 *
 * A press is not that. The focus a mouse or a finger brings to the box (a press on anything
 * in it that takes no focus of its own: a header's text, the space between two rows) is given
 * up at once: what held focus loses it and nothing takes it, as when the box took none. The
 * press is not cancelled, so text is still selected by dragging.
 *
 * The press is heard as `pointerdown`, never as a mouse event: a listener for `mousedown`,
 * `mouseup` or `click` is what browsers report as a click action, and readers then call the
 * whole widget "clickable" (NVDA with Firefox said it before every table, 2026-12-13).
 */
export interface FocusHandOver {
  /** `pointerdown` in the box (capture phase, so that a handler inside cannot hide it). */
  press(e: Event): void;
  /** `focusin` (or `focus`) on the box itself. */
  focus(e: FocusEvent): void;
}

/** Whether a press on `target` gives its focus to `box` itself: nothing between takes it. */
function pressLandsOn(box: HTMLElement, target: EventTarget | null): boolean {
  let el = target as HTMLElement | null;
  if (!el || typeof el.matches !== 'function' || !box.contains(el)) return false;
  for (; el && el !== box; el = el.parentElement) {
    if (el.hasAttribute('tabindex') || el.isContentEditable || el.matches(FOCUSABLE_SELECTOR)) {
      return false;
    }
  }
  return true;
}

/**
 * How long after a finger or a pen lifts its press can still bring focus: it comes with the
 * mouse events the browser sends after the touch. A mouse's press brings it while the button
 * is down, and is over when the button lifts.
 */
const AFTER_LIFT_MS = 400;
/** A press whose end was never heard (the pointer left the window) is forgotten after this. */
const LONGEST_PRESS_MS = 10000;

/** `box`: the element that carries `tabindex="-1"`, or nothing while it takes no focus. */
export function createFocusHandOver(box: () => HTMLElement | null | undefined): FocusHandOver {
  let pressed = false;
  let byMouse = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const forgetAfter = (ms: number) => {
    clearTimeout(timer);
    timer = setTimeout(() => (pressed = false), ms);
  };
  const lifted = () => {
    window.removeEventListener('pointerup', lifted, true);
    window.removeEventListener('pointercancel', lifted, true);
    if (byMouse) {
      clearTimeout(timer);
      pressed = false;
    } else forgetAfter(AFTER_LIFT_MS);
  };
  return {
    press(e) {
      const el = box();
      if (!el || !pressLandsOn(el, e.target)) return;
      pressed = true;
      byMouse = (e as PointerEvent).pointerType === 'mouse';
      forgetAfter(LONGEST_PRESS_MS);
      window.addEventListener('pointerup', lifted, true);
      window.addEventListener('pointercancel', lifted, true);
    },
    focus(e) {
      const el = box();
      if (!el || e.target !== el) return;
      if (pressed) {
        el.blur();
        return;
      }
      getTabbableElements(el)[0]?.focus();
    },
  };
}
