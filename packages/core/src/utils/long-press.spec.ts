import { vi } from 'vitest';
import { newSpecPage } from '@stencil/core/testing';
import { onLongPress } from './long-press';

async function surface() {
  const page = await newSpecPage({ components: [], html: `<div id="pad"></div>` });
  return page.doc.querySelector('#pad') as HTMLElement;
}

/** A pointer event as mock-doc can carry one: a plain Event with the pointer fields on it. */
function pointer(type: string, init: Partial<PointerEvent> = {}): PointerEvent {
  const e = new Event(type, { bubbles: true, cancelable: true }) as PointerEvent;
  Object.assign(e, {
    pointerId: 1,
    isPrimary: true,
    pointerType: 'touch',
    clientX: 10,
    clientY: 10,
    ...init,
  });
  return e;
}

describe('onLongPress', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  const setup = async (extra: Partial<Parameters<typeof onLongPress>[1]> = {}) => {
    const el = await surface();
    const fired: PointerEvent[] = [];
    const ends: boolean[] = [];
    const stop = onLongPress(el, {
      delay: () => 500,
      onLongPress: (e) => fired.push(e),
      onEnd: (f) => ends.push(f),
      ...extra,
    });
    return { el, fired, ends, stop };
  };

  it('fires once a touch is held for the delay, with the starting coordinates', async () => {
    const { el, fired, ends } = await setup();
    el.dispatchEvent(pointer('pointerdown', { clientX: 40, clientY: 60 }));
    vi.advanceTimersByTime(499);
    expect(fired).toHaveLength(0);
    vi.advanceTimersByTime(1);
    expect(fired).toHaveLength(1);
    expect([fired[0].clientX, fired[0].clientY]).toEqual([40, 60]);
    el.dispatchEvent(pointer('pointerup'));
    expect(ends).toEqual([true]);
  });

  // mock-doc dispatches target-first with no capture phase, so the swallow shows as the
  // click's `defaultPrevented` once dispatch is over; a browser stops it before the target.
  const click = (el: Element) => {
    const e = new Event('click', { bubbles: true, cancelable: true });
    el.dispatchEvent(e);
    return e.defaultPrevented;
  };

  it('swallows the click that follows a fired long press, and only that one', async () => {
    const { el, fired } = await setup();
    el.dispatchEvent(pointer('pointerdown'));
    vi.advanceTimersByTime(500);
    expect(fired).toHaveLength(1);
    el.dispatchEvent(pointer('pointerup'));
    expect(click(el)).toBe(true);
    expect(click(el)).toBe(false);
  });

  it('a tap keeps its click, and a swallow that finds no click expires', async () => {
    const { el } = await setup();
    el.dispatchEvent(pointer('pointerdown'));
    vi.advanceTimersByTime(100);
    el.dispatchEvent(pointer('pointerup'));
    expect(click(el)).toBe(false);
    el.dispatchEvent(pointer('pointerdown'));
    vi.advanceTimersByTime(500);
    el.dispatchEvent(pointer('pointerup'));
    vi.advanceTimersByTime(1000);
    expect(click(el)).toBe(false);
  });

  it('a new press disarms the swallow: no trailing click came (iOS), the next tap is kept', async () => {
    const { el } = await setup();
    el.dispatchEvent(pointer('pointerdown'));
    vi.advanceTimersByTime(500);
    el.dispatchEvent(pointer('pointerup'));
    const item = el.ownerDocument.createElement('button');
    el.ownerDocument.body.appendChild(item);
    item.dispatchEvent(pointer('pointerdown', { pointerId: 2 }));
    item.dispatchEvent(pointer('pointerup', { pointerId: 2 }));
    expect(click(item)).toBe(false);
  });

  it('a tap (lifted before the delay) does not fire', async () => {
    const { el, fired, ends } = await setup();
    el.dispatchEvent(pointer('pointerdown'));
    vi.advanceTimersByTime(200);
    el.dispatchEvent(pointer('pointerup'));
    vi.advanceTimersByTime(1000);
    expect(fired).toHaveLength(0);
    expect(ends).toEqual([false]);
  });

  it('moving beyond the tolerance (a scroll) abandons the press', async () => {
    const { el, fired } = await setup();
    el.dispatchEvent(pointer('pointerdown', { clientX: 10, clientY: 10 }));
    el.dispatchEvent(pointer('pointermove', { clientX: 14, clientY: 13 }));
    vi.advanceTimersByTime(100);
    el.dispatchEvent(pointer('pointermove', { clientX: 10, clientY: 30 }));
    vi.advanceTimersByTime(1000);
    expect(fired).toHaveLength(0);
  });

  it('a pointercancel abandons the press', async () => {
    const { el, fired, ends } = await setup();
    el.dispatchEvent(pointer('pointerdown'));
    el.dispatchEvent(pointer('pointercancel'));
    vi.advanceTimersByTime(1000);
    expect(fired).toHaveLength(0);
    expect(ends).toEqual([false]);
  });

  it('ignores a mouse button held down and a secondary touch', async () => {
    const { el, fired } = await setup();
    el.dispatchEvent(pointer('pointerdown', { pointerType: 'mouse' }));
    vi.advanceTimersByTime(1000);
    el.dispatchEvent(pointer('pointerdown', { isPrimary: false }));
    vi.advanceTimersByTime(1000);
    expect(fired).toHaveLength(0);
  });

  it('pointerTypes widens who can long-press', async () => {
    const { el, fired } = await setup({ pointerTypes: ['touch', 'pen'] });
    el.dispatchEvent(pointer('pointerdown', { pointerType: 'pen' }));
    vi.advanceTimersByTime(500);
    expect(fired).toHaveLength(1);
  });

  it('the teardown drops a press in progress and stops listening', async () => {
    const { el, fired, stop } = await setup();
    el.dispatchEvent(pointer('pointerdown'));
    stop();
    vi.advanceTimersByTime(1000);
    el.dispatchEvent(pointer('pointerdown'));
    vi.advanceTimersByTime(1000);
    expect(fired).toHaveLength(0);
  });
});
