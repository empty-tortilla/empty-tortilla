import { newSpecPage } from '@stencil/core/testing';
import { createClosingContent } from './closing-content';

describe('a popup’s content while the popup closes', () => {
  let panel: HTMLElement;
  let day: HTMLElement;
  let other: HTMLElement;
  let outside: HTMLElement;
  let active: Element | null;
  let update: ReturnType<typeof vi.fn<() => void>>;

  /** A `focusout` from `from`, as the browser sends it when focus goes to `to`. */
  const focusOut = (from: Element, to: Element | null) => {
    const e = new Event('focusout', { bubbles: true });
    Object.defineProperty(e, 'relatedTarget', { value: to });
    from.dispatchEvent(e);
  };

  beforeEach(async () => {
    vi.useFakeTimers();
    await newSpecPage({
      components: [],
      html: `<div id="panel"><button id="day">9</button><button id="other">10</button></div><button id="outside"></button>`,
    });
    panel = document.getElementById('panel')!;
    day = document.getElementById('day')!;
    other = document.getElementById('other')!;
    outside = document.getElementById('outside')!;
    active = document.body;
    Object.defineProperty(document, 'activeElement', { configurable: true, get: () => active });
    update = vi.fn<() => void>();
  });
  afterEach(() => vi.useRealTimers());

  const make = () => createClosingContent({ panel: () => panel, update });

  it('is drawn while open, and not at all before the first opening', () => {
    const content = make();
    expect(content.shown(false)).toBe(false);
    expect(content.shown(true)).toBe(true);
    expect(content.shown(true)).toBe(true);
  });

  it('stays after the close while it holds focus, and goes when focus has left the panel', () => {
    const content = make();
    content.shown(true);
    active = day;
    expect(content.shown(false)).toBe(true);
    // Rendered again meanwhile: still held, nothing re-armed.
    expect(content.shown(false)).toBe(true);
    expect(update).not.toHaveBeenCalled();

    // The popover returns focus to the trigger.
    active = outside;
    focusOut(day, outside);
    expect(update).toHaveBeenCalledTimes(1);
    expect(content.shown(false)).toBe(false);
  });

  it('goes at once when it did not hold focus at the close', () => {
    const content = make();
    content.shown(true);
    active = outside;
    expect(content.shown(false)).toBe(false);
    active = document.body;
    content.shown(true);
    expect(content.shown(false)).toBe(false);
    // Focus on the panel itself: nothing inside it would be removed under the focus.
    content.shown(true);
    active = panel;
    expect(content.shown(false)).toBe(false);
    expect(update).not.toHaveBeenCalled();
  });

  it('a focus move inside the panel keeps the hold', () => {
    const content = make();
    content.shown(true);
    active = day;
    content.shown(false);
    active = other;
    focusOut(day, other);
    expect(update).not.toHaveBeenCalled();
    expect(content.shown(false)).toBe(true);
    // Focus lost to nothing (the focused element was removed): the hold has no reason left.
    active = document.body;
    focusOut(other, null);
    expect(update).toHaveBeenCalledTimes(1);
    expect(content.shown(false)).toBe(false);
  });

  it('is let go after a quarter of a second when no focus move ends the hold', () => {
    const content = make();
    content.shown(true);
    active = day;
    content.shown(false);
    vi.advanceTimersByTime(249);
    expect(update).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(update).toHaveBeenCalledTimes(1);
    expect(content.shown(false)).toBe(false);
    // The listener went with it.
    focusOut(day, outside);
    expect(update).toHaveBeenCalledTimes(1);
  });

  it('opened again while held: drawn as open, and the old hold reports nothing', () => {
    const content = make();
    content.shown(true);
    active = day;
    content.shown(false);
    expect(content.shown(true)).toBe(true);
    focusOut(day, outside);
    vi.runAllTimers();
    expect(update).not.toHaveBeenCalled();
  });

  it('drop: the hold, its timer and its listener go, and nothing is rendered', () => {
    const content = make();
    content.shown(true);
    active = day;
    content.shown(false);
    content.drop();
    focusOut(day, outside);
    vi.runAllTimers();
    expect(update).not.toHaveBeenCalled();
    expect(content.shown(false)).toBe(false);
  });

  it('no panel: nothing to hold', () => {
    const content = createClosingContent({ panel: () => null, update });
    content.shown(true);
    active = day;
    expect(content.shown(false)).toBe(false);
  });
});
