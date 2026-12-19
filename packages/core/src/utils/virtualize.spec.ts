import { vi } from 'vitest';
import { createWindow } from './virtualize';

describe('virtualize', () => {
  it('renders the first page from the estimate when the container has no layout', () => {
    const onChange = vi.fn();
    const win = createWindow({ count: 1000, estimate: 40, overscan: 6, onChange });
    // 600 px of fallback viewport at 40 px a row: 15 rows, plus 6 of overscan.
    expect(win.state).toEqual({ start: 0, end: 21, padStart: 0, padEnd: (1000 - 21) * 40 });
    expect(onChange).not.toHaveBeenCalled();
  });

  it('moves with the scroll position of the container and reports the change', () => {
    const onChange = vi.fn();
    const scrollEl = {
      scrollTop: 0,
      clientHeight: 200,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    } as unknown as HTMLElement;
    const win = createWindow({ count: 100, estimate: 20, overscan: 2, scrollEl, onChange });
    expect(win.state).toEqual({ start: 0, end: 12, padStart: 0, padEnd: 88 * 20 });
    (scrollEl as any).scrollTop = 1000; // rows 50–59 in view
    win.refresh();
    expect(win.state).toEqual({ start: 48, end: 62, padStart: 48 * 20, padEnd: 38 * 20 });
    expect(onChange).toHaveBeenCalledTimes(1);
    win.refresh();
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('keeps pinned rows rendered and clamps the window to the count', () => {
    const scrollEl = {
      scrollTop: 0,
      clientHeight: 100,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    } as unknown as HTMLElement;
    const pins = [90];
    const win = createWindow({
      count: 100,
      estimate: 10,
      overscan: 1,
      scrollEl,
      pinned: () => pins,
      onChange: () => {},
    });
    expect(win.state.start).toBe(0);
    expect(win.state.end).toBe(91);
    pins.length = 0;
    win.update({ count: 5 });
    expect(win.state).toEqual({ start: 0, end: 5, padStart: 0, padEnd: 0 });
  });

  it("pinnedAs 'islands': a pinned row far outside the view does not widen the window", () => {
    const scrollEl = {
      scrollTop: 0,
      clientHeight: 100,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    } as unknown as HTMLElement;
    const pins = [3];
    const win = createWindow({
      count: 10000,
      estimate: 10,
      overscan: 1,
      scrollEl,
      pinned: () => pins,
      pinnedAs: 'islands',
      onChange: () => {},
    });
    // Row 3 is inside the window: no island.
    expect(win.state).toEqual({ start: 0, end: 11, padStart: 0, padEnd: 9989 * 10, islands: [] });
    (scrollEl as any).scrollTop = 4000 * 10; // rows 4000–4009 in view
    win.refresh();
    expect(win.state.start).toBe(3999);
    expect(win.state.end).toBe(4011);
    expect(win.state.islands).toEqual([3]);
    // The window keeps its own pads: the island's height is the caller's to split out.
    expect(win.state.padStart).toBe(3999 * 10);
    pins[0] = 9000;
    win.refresh();
    expect(win.state.islands).toEqual([9000]);
    pins.length = 0;
    win.refresh();
    expect(win.state.islands).toEqual([]);
  });

  it('scrolls to an index at the top, centred, or only when out of view', () => {
    const scrollEl = {
      scrollTop: 0,
      clientHeight: 100,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    } as unknown as HTMLElement;
    const win = createWindow({
      count: 100,
      estimate: 10,
      overscan: 0,
      scrollEl,
      onChange: () => {},
    });
    win.scrollToIndex(50);
    expect((scrollEl as any).scrollTop).toBe(500);
    expect(win.state.start).toBe(50);
    win.scrollToIndex(50, 'center');
    expect((scrollEl as any).scrollTop).toBe(455);
    (scrollEl as any).scrollTop = 500;
    win.scrollToIndex(55, 'nearest'); // already in view: 550–560 within 500–600
    expect((scrollEl as any).scrollTop).toBe(500);
    win.scrollToIndex(70, 'nearest'); // below: bottom-aligned
    expect((scrollEl as any).scrollTop).toBe(610);
    win.scrollToIndex(999); // clamped to the last row
    expect((scrollEl as any).scrollTop).toBe(990);
  });

  it('offsets follow the estimate until a row is measured', () => {
    const win = createWindow({ count: 10, estimate: 30, onChange: () => {} });
    expect(win.offsetOf(3)).toBe(90);
    expect(win.offsetOf(10)).toBe(300);
    expect(win.offsetOf(50)).toBe(300);
    win.destroy();
  });
});

describe('virtualize — observed rows', () => {
  const observed = new Set<unknown>();
  const original = (globalThis as { ResizeObserver?: unknown }).ResizeObserver;
  beforeEach(() => {
    observed.clear();
    (globalThis as { ResizeObserver?: unknown }).ResizeObserver = class {
      observe(el: unknown) {
        observed.add(el);
      }
      unobserve(el: unknown) {
        observed.delete(el);
      }
      disconnect() {
        observed.clear();
      }
    };
  });
  afterEach(() => {
    (globalThis as { ResizeObserver?: unknown }).ResizeObserver = original;
  });

  const row = () => ({ isConnected: true }) as unknown as Element & { isConnected: boolean };

  it('lets go of a row re-rendered as a new element, and of rows that left the document', () => {
    const win = createWindow({ count: 100, estimate: 20, onChange: () => {} });
    const first = Array.from({ length: 10 }, row);
    first.forEach((el, i) => win.measure(i, el));
    expect(observed.size).toBe(10);
    expect(win.observedCount).toBe(10);

    // Row 3 renders again as a new element: the old one is not held any more.
    const again = row();
    win.measure(3, again);
    expect(observed.has(first[3])).toBe(false);
    expect(observed.has(again)).toBe(true);
    expect(observed.size).toBe(10);

    // Scrolling on: rows 0–4 leave the document, and the next render's update lets them go.
    first.slice(0, 5).forEach((el) => ((el as { isConnected: boolean }).isConnected = false));
    (again as { isConnected: boolean }).isConnected = false;
    win.update({ count: 100 });
    expect(win.observedCount).toBe(5);
    expect(observed.size).toBe(5);
  });

  it('an element a keyed list moved to another row is held for that row only', () => {
    const win = createWindow({ count: 10, estimate: 20, onChange: () => {} });
    const a = row();
    win.measure(0, a);
    win.measure(1, a);
    expect(win.observedCount).toBe(1);
    expect(observed.size).toBe(1);
  });

  it('rows past a shrunk count are let go', () => {
    const win = createWindow({ count: 10, estimate: 20, onChange: () => {} });
    Array.from({ length: 10 }, row).forEach((el, i) => win.measure(i, el));
    win.update({ count: 4 });
    expect(win.observedCount).toBe(4);
    win.destroy();
    expect(win.observedCount).toBe(0);
  });
});

describe('virtualize — scroll, resize and updates', () => {
  type Entry = { target: Element; contentRect: { height: number } };
  let resize: ((entries: Entry[]) => void) | undefined;
  const frames: FrameRequestCallback[] = [];
  beforeEach(() => {
    resize = undefined;
    frames.length = 0;
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(cb: (entries: Entry[]) => void) {
          resize = cb;
        }
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => frames.push(cb));
    vi.stubGlobal('cancelAnimationFrame', vi.fn());
  });
  afterEach(() => vi.unstubAllGlobals());

  /** A scroll container: its listeners are kept so a test can fire `scroll`. */
  function container(clientHeight = 100) {
    const listeners = new Set<() => void>();
    return {
      scrollTop: 0,
      clientHeight,
      addEventListener: vi.fn((_: string, fn: () => void) => listeners.add(fn)),
      removeEventListener: vi.fn((_: string, fn: () => void) => listeners.delete(fn)),
      scroll() {
        listeners.forEach((fn) => fn());
      },
      listeners,
    };
  }
  const flush = () => frames.splice(0).forEach((cb) => cb(0));

  it('a scroll schedules one recompute per frame', () => {
    const onChange = vi.fn();
    const box = container();
    const win = createWindow({
      count: 100,
      estimate: 10,
      overscan: 0,
      scrollEl: box as unknown as HTMLElement,
      onChange,
    });
    box.scrollTop = 500;
    box.scroll();
    box.scroll();
    expect(frames).toHaveLength(1);
    expect(onChange).not.toHaveBeenCalled();
    flush();
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(win.state.start).toBe(50);
  });

  it('a measured row’s real height replaces the estimate', () => {
    const onChange = vi.fn();
    const win = createWindow({ count: 50, estimate: 20, overscan: 0, onChange });
    const el = {
      isConnected: true,
      getBoundingClientRect: () => ({ height: 55 }),
    } as unknown as Element;
    const other = { isConnected: true } as unknown as Element;
    win.measure(0, el);
    expect(win.offsetOf(1)).toBe(20);
    // contentRect 0 (an inline box): the bounding rect is read instead; unknown targets skipped
    resize!([
      { target: el, contentRect: { height: 0 } },
      { target: other, contentRect: { height: 99 } },
    ]);
    flush();
    expect(win.offsetOf(1)).toBe(55);
    expect(onChange).toHaveBeenCalled();
    // the same height again changes nothing and schedules nothing
    resize!([{ target: el, contentRect: { height: 55 } }]);
    expect(frames).toHaveLength(0);
  });

  it('update() takes a new estimate, overscan, fallback height, pins and container', () => {
    const onChange = vi.fn();
    const win = createWindow({ count: 1000, estimate: 10, overscan: 0, onChange });
    expect(win.state.end).toBe(60); // 600 px fallback / 10
    win.update({ estimate: 20 });
    expect(win.state.end).toBe(30);
    win.update({ overscan: 5 });
    expect(win.state.end).toBe(35);
    win.update({ fallbackHeight: 200 });
    expect(win.state.end).toBe(15);
    win.update({ pinned: () => [500] });
    expect(win.state.end).toBe(501);

    const a = container(100);
    win.update({ pinned: () => [], scrollEl: a as unknown as HTMLElement });
    expect(a.listeners.size).toBe(1);
    const b = container(100);
    win.update({ scrollEl: b as unknown as HTMLElement });
    expect(a.listeners.size).toBe(0);
    expect(b.listeners.size).toBe(1);
    win.update({ scrollEl: null });
    expect(b.listeners.size).toBe(0);
  });

  it('scrollToIndex does nothing without a container, and clamps the index', () => {
    const win = createWindow({ count: 10, estimate: 10, onChange: () => {} });
    expect(() => win.scrollToIndex(3)).not.toThrow();
    const box = container(30);
    win.update({ scrollEl: box as unknown as HTMLElement });
    win.scrollToIndex(99);
    expect(box.scrollTop).toBe(90);
    win.scrollToIndex(-5);
    expect(box.scrollTop).toBe(0);
  });

  it('an empty list renders nothing, with an empty islands list in islands mode', () => {
    const win = createWindow({ count: 0, estimate: 10, pinnedAs: 'islands', onChange: () => {} });
    expect(win.state).toEqual({ start: 0, end: 0, padStart: 0, padEnd: 0, islands: [] });
    const plain = createWindow({ count: 0, estimate: 10, onChange: () => {} });
    expect(plain.state).toEqual({ start: 0, end: 0, padStart: 0, padEnd: 0 });
  });

  it('islands are reported once each, ascending, and pins out of range are ignored', () => {
    const win = createWindow({
      count: 1000,
      estimate: 10,
      overscan: 0,
      pinnedAs: 'islands',
      pinned: () => [900, 400, 900, -1, 5000, 3],
      onChange: () => {},
    });
    expect(win.state.islands).toEqual([400, 900]);
    expect(win.state.end).toBe(60);
  });

  it('destroy cancels a pending frame and stops listening', () => {
    const box = container();
    const win = createWindow({
      count: 100,
      estimate: 10,
      scrollEl: box as unknown as HTMLElement,
      onChange: () => {},
    });
    box.scroll();
    win.destroy();
    expect(cancelAnimationFrame).toHaveBeenCalled();
    expect(box.listeners.size).toBe(0);
  });

  it('without requestAnimationFrame a scroll recomputes at once', () => {
    vi.stubGlobal('requestAnimationFrame', undefined);
    const onChange = vi.fn();
    const box = container();
    createWindow({ count: 100, estimate: 10, scrollEl: box as unknown as HTMLElement, onChange });
    box.scrollTop = 400;
    box.scroll();
    expect(onChange).toHaveBeenCalledTimes(1);
  });
});
