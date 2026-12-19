import { newSpecPage } from '@stencil/core/testing';
import type { ComputePositionReturn } from '@floating-ui/dom';

// Floating UI measures layout, which mock-doc does not have: its middleware factories and
// `computePosition` are replaced, so what is under test is what `positionFloating` asks for
// and what it writes back.
const fu = vi.hoisted(() => ({
  result: null as unknown as Partial<ComputePositionReturn>,
  computePosition: vi.fn(),
}));
vi.mock('@floating-ui/dom', () => ({
  offset: (n: number) => ({ name: 'offset', options: n }),
  flip: (o: object) => ({ name: 'flip', options: o }),
  shift: (o: object) => ({ name: 'shift', options: o }),
  arrow: (o: object) => ({ name: 'arrow', options: o }),
  computePosition: fu.computePosition,
}));

import { physicalSide, placeOnResize, positionFloating, resolvePlacement } from './floating';

async function elements(dir = 'ltr') {
  const page = await newSpecPage({
    components: [],
    html: `<div dir="${dir}"><button id="ref"></button><div id="panel"><span id="arrow"></span></div></div>`,
  });
  const $ = (id: string) => page.doc.querySelector(`#${id}`) as HTMLElement;
  return { ref: $('ref'), panel: $('panel'), arrowEl: $('arrow') };
}

describe('physicalSide', () => {
  it('passes a physical side through and maps an empty one to undefined', async () => {
    const { ref } = await elements();
    expect(physicalSide('top', ref)).toBe('top');
    expect(physicalSide('left', ref)).toBe('left');
    expect(physicalSide(undefined, ref)).toBeUndefined();
  });

  it('maps start/end by the element’s direction', async () => {
    const ltr = (await elements('ltr')).ref;
    const rtl = (await elements('rtl')).ref;
    expect([physicalSide('start', ltr), physicalSide('end', ltr)]).toEqual(['left', 'right']);
    expect([physicalSide('start', rtl), physicalSide('end', rtl)]).toEqual(['right', 'left']);
    expect(physicalSide('start', null)).toBe('left');
  });
});

describe('resolvePlacement', () => {
  it('keeps a physical placement and its alignment', async () => {
    const { ref } = await elements('rtl');
    expect(resolvePlacement('bottom-start', ref)).toBe('bottom-start');
    expect(resolvePlacement('left', ref)).toBe('left');
    expect(resolvePlacement(undefined, ref)).toBeUndefined();
  });

  it('turns a logical side physical and keeps the (already logical) alignment', async () => {
    const ltr = (await elements('ltr')).ref;
    const rtl = (await elements('rtl')).ref;
    expect(resolvePlacement('start', ltr)).toBe('left');
    expect(resolvePlacement('end-start', ltr)).toBe('right-start');
    expect(resolvePlacement('start-end', rtl)).toBe('right-end');
    expect(resolvePlacement('end', rtl)).toBe('left');
  });
});

describe('positionFloating', () => {
  beforeEach(() => {
    fu.computePosition.mockReset();
    fu.computePosition.mockImplementation(async () => fu.result);
  });

  it('writes the computed position with the default strategy, offset and padding', async () => {
    const { ref, panel } = await elements();
    fu.result = { x: 12, y: 34, placement: 'bottom', middlewareData: {} };
    await positionFloating(ref, panel);
    const [r, f, opts] = fu.computePosition.mock.calls[0];
    expect(r).toBe(ref);
    expect(f).toBe(panel);
    expect(opts.placement).toBe('bottom');
    expect(opts.strategy).toBe('absolute');
    expect(opts.middleware).toEqual([
      { name: 'offset', options: 8 },
      { name: 'flip', options: {} },
      { name: 'shift', options: { padding: 8 } },
    ]);
    expect(panel.style.position).toBe('absolute');
    expect(panel.style.left).toBe('12px');
    expect(panel.style.top).toBe('34px');
  });

  it('keeps a side placement on its side unless neither side has the width; top/bottom only flip', async () => {
    const { ref, panel } = await elements();
    fu.result = { x: 0, y: 0, placement: 'right', middlewareData: {} };
    await positionFloating(ref, panel, { placement: 'right-start', offset: 4, padding: 2 });
    expect(fu.computePosition.mock.calls[0][2].middleware).toEqual([
      { name: 'offset', options: 4 },
      // The height running out flips the alignment at most; the width running out on both
      // sides sends it above or below.
      { name: 'flip', options: { crossAxis: 'alignment', fallbackAxisSideDirection: 'end' } },
      { name: 'shift', options: { padding: 2 } },
    ]);
    await positionFloating(ref, panel, { placement: 'top-end' });
    expect(fu.computePosition.mock.calls[1][2].middleware[1]).toEqual({
      name: 'flip',
      options: {},
    });
  });

  it('an earlier call that finishes after a later one writes nothing', async () => {
    const { ref, panel } = await elements();
    // The first call (the old placement) takes longer than the second (the new one), as a
    // flip's reset does.
    let finishFirst!: () => void;
    fu.computePosition
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            finishFirst = () => resolve({ x: 8, y: 288, placement: 'bottom', middlewareData: {} });
          }),
      )
      .mockImplementationOnce(async () => ({
        x: 178,
        y: 132,
        placement: 'right',
        middlewareData: {},
      }));
    const first = positionFloating(ref, panel, { placement: 'bottom' });
    await positionFloating(ref, panel, { placement: 'right' });
    finishFirst();
    await first;
    expect(panel.style.left).toBe('178px');
    expect(panel.style.top).toBe('132px');
  });

  it('uses the fixed strategy when asked', async () => {
    const { ref, panel } = await elements();
    fu.result = { x: 1, y: 2, placement: 'bottom', middlewareData: {} };
    await positionFloating(ref, panel, { strategy: 'fixed' });
    expect(fu.computePosition.mock.calls[0][2].strategy).toBe('fixed');
    expect(panel.style.position).toBe('fixed');
  });

  it('puts the strategy on the panel before measuring it, not after', async () => {
    // A panel still in flow measures against its nearest positioned ancestor: its first frame
    // would land off by that ancestor's offset until the next reposition.
    const { ref, panel } = await elements();
    let measuredAs = '';
    fu.computePosition.mockImplementation(async (_r: unknown, f: HTMLElement) => {
      measuredAs = f.style.position;
      return { x: 5, y: 6, placement: 'bottom', middlewareData: {} };
    });
    await positionFloating(ref, panel, { strategy: 'fixed' });
    expect(measuredAs).toBe('fixed');
    await positionFloating(ref, panel);
    expect(measuredAs).toBe('absolute');
    expect(panel.style.position).toBe('absolute');
  });

  it('places the arrow on the side facing the reference, for the resolved placement', async () => {
    const { ref, panel, arrowEl } = await elements();
    arrowEl.style.right = '3px';
    // asked for bottom, flipped to top: the arrow sits on the panel's bottom edge
    fu.result = {
      x: 0,
      y: 0,
      placement: 'top-start',
      middlewareData: { arrow: { x: 20, centerOffset: 0 } },
    };
    await positionFloating(ref, panel, { arrowEl });
    expect(fu.computePosition.mock.calls[0][2].middleware[3]).toEqual({
      name: 'arrow',
      options: { element: arrowEl },
    });
    expect(arrowEl.style.left).toBe('20px');
    expect(arrowEl.style.top).toBe('');
    expect(arrowEl.style.right).toBe('');
    expect(arrowEl.style.bottom).toBe('-4px');

    fu.result = {
      x: 0,
      y: 0,
      placement: 'left',
      middlewareData: { arrow: { y: 7, centerOffset: 0 } },
    };
    await positionFloating(ref, panel, { arrowEl, placement: 'left' });
    expect(arrowEl.style.top).toBe('7px');
    expect(arrowEl.style.left).toBe('');
    expect(arrowEl.style.right).toBe('-4px');
  });

  it('leaves the arrow alone when Floating UI places none', async () => {
    const { ref, panel, arrowEl } = await elements();
    arrowEl.style.left = '5px';
    fu.result = { x: 0, y: 0, placement: 'bottom', middlewareData: {} };
    await positionFloating(ref, panel, { arrowEl });
    expect(arrowEl.style.left).toBe('5px');
  });

  it('accepts a virtual reference (a point)', async () => {
    const { panel } = await elements();
    const point = { getBoundingClientRect: () => ({ x: 5, y: 5, width: 0, height: 0 }) as DOMRect };
    fu.result = { x: 5, y: 5, placement: 'bottom-start', middlewareData: {} };
    await positionFloating(point, panel, { placement: 'bottom-start' });
    expect(fu.computePosition.mock.calls[0][0]).toBe(point);
    expect(panel.style.left).toBe('5px');
  });
});

describe('placeOnResize', () => {
  /** A `ResizeObserver` that reports when the test says so. */
  class FakeObserver {
    static made: FakeObserver[] = [];
    watched = new Set<Element>();
    constructor(private callback: (entries: { target: Element }[]) => void) {
      FakeObserver.made.push(this);
    }
    observe(el: Element) {
      this.watched.add(el);
    }
    unobserve(el: Element) {
      this.watched.delete(el);
    }
    disconnect() {
      this.watched.clear();
    }
    /** What the browser does after layout: one entry for each watched element given. */
    report(...els: Element[]) {
      this.callback(els.filter((el) => this.watched.has(el)).map((target) => ({ target })));
    }
  }

  /** The animation frames asked for and not yet run or cancelled. */
  let frames: Map<number, () => void>;
  const runFrame = () => {
    const pending = Array.from(frames.values());
    frames.clear();
    pending.forEach((fn) => fn());
  };
  /** Layout, which mock-doc does not have: the size each element has right now. */
  const resize = (el: Element, width: number, height: number) => {
    Object.defineProperty(el, 'offsetWidth', { value: width, configurable: true });
    Object.defineProperty(el, 'offsetHeight', { value: height, configurable: true });
  };

  beforeEach(() => {
    FakeObserver.made = [];
    frames = new Map();
    let id = 0;
    vi.stubGlobal('ResizeObserver', FakeObserver);
    vi.stubGlobal('requestAnimationFrame', (fn: () => void) => (frames.set(++id, fn), id));
    vi.stubGlobal('cancelAnimationFrame', (handle: number) => frames.delete(handle));
    vi.stubGlobal('getComputedStyle', (el: Element) => ({
      display: el.getAttribute('data-display') ?? 'block',
    }));
    fu.computePosition.mockReset();
    fu.computePosition.mockImplementation(async () => ({
      x: 1,
      y: 2,
      placement: 'bottom',
      middlewareData: {},
    }));
  });
  afterEach(() => vi.unstubAllGlobals());

  /** A panel under watch whose `place` is the real placement against `ref`. */
  async function watched() {
    const { ref, panel } = await elements();
    resize(panel, 100, 40);
    resize(ref, 60, 24);
    const place = vi.fn(() => positionFloating(ref, panel));
    const stop = placeOnResize(panel, place);
    return { ref, panel, place, stop, observer: FakeObserver.made[0] };
  }

  it('does nothing where there is no ResizeObserver', async () => {
    vi.stubGlobal('ResizeObserver', undefined);
    const { panel } = await elements();
    const place = vi.fn();
    const stop = placeOnResize(panel, place);
    expect(FakeObserver.made).toEqual([]);
    expect(() => stop()).not.toThrow();
    expect(place).not.toHaveBeenCalled();
  });

  it('watches the panel from the start and its reference from the first placement', async () => {
    const { ref, panel, observer } = await watched();
    expect(Array.from(observer.watched)).toEqual([panel]);
    await positionFloating(ref, panel);
    expect(Array.from(observer.watched)).toEqual([panel, ref]);
  });

  it('places in the next frame when the panel has a new size, once however many reports come', async () => {
    const { ref, panel, place, observer } = await watched();
    await positionFloating(ref, panel);

    resize(panel, 180, 40);
    observer.report(panel);
    expect(place).not.toHaveBeenCalled();
    resize(panel, 220, 40);
    observer.report(panel);
    expect(frames.size).toBe(1);
    runFrame();
    expect(place).toHaveBeenCalledTimes(1);
    await place.mock.results[0].value;

    // A second change after that placement is a new one.
    resize(panel, 220, 90);
    observer.report(panel);
    runFrame();
    expect(place).toHaveBeenCalledTimes(2);
  });

  it('skips a report of the size the panel was placed at: the first one, and the placement’s own', async () => {
    const { ref, panel, place, observer } = await watched();
    await positionFloating(ref, panel);
    // The browser's first report for each element it starts to watch.
    observer.report(panel, ref);
    expect(frames.size).toBe(0);

    // Placing changes the panel's size (a flip left it less room): noted once it is written.
    fu.computePosition.mockImplementationOnce(async () => {
      resize(panel, 80, 60);
      return { x: 3, y: 4, placement: 'top', middlewareData: {} };
    });
    resize(panel, 100, 50);
    observer.report(panel);
    runFrame();
    await place.mock.results[0].value;
    observer.report(panel);
    expect(frames.size).toBe(0);
    expect(place).toHaveBeenCalledTimes(1);
  });

  it('places a panel that reports a size before it was ever placed', async () => {
    const { panel, place, observer } = await watched();
    observer.report(panel);
    runFrame();
    expect(place).toHaveBeenCalledTimes(1);
  });

  it('places when the reference changes size', async () => {
    const { ref, panel, place, observer } = await watched();
    await positionFloating(ref, panel);
    resize(ref, 60, 48);
    observer.report(ref);
    runFrame();
    expect(place).toHaveBeenCalledTimes(1);
  });

  it('follows the reference of the latest placement', async () => {
    const { ref, panel, observer } = await watched();
    const other = ref.ownerDocument.createElement('button');
    await positionFloating(ref, panel);
    await positionFloating(other, panel);
    expect(Array.from(observer.watched)).toEqual([panel, other]);
  });

  it('watches a virtual reference through its context element, and a bare one not at all', async () => {
    const { ref, panel, observer } = await watched();
    const rect = () => ({ x: 5, y: 5, width: 0, height: 0 }) as DOMRect;
    await positionFloating({ getBoundingClientRect: rect, contextElement: ref }, panel);
    expect(Array.from(observer.watched)).toEqual([panel, ref]);
    await positionFloating({ getBoundingClientRect: rect }, panel);
    expect(Array.from(observer.watched)).toEqual([panel]);
  });

  it('watches what an inline or contents reference holds, which has the size it lacks', async () => {
    const { ref, panel, place, observer } = await watched();
    ref.setAttribute('data-display', 'inline');
    const wrapper = ref.ownerDocument.createElement('span');
    wrapper.setAttribute('data-display', 'contents');
    const inner = ref.ownerDocument.createElement('button');
    wrapper.appendChild(inner);
    ref.appendChild(wrapper);
    resize(inner, 60, 24);
    await positionFloating(ref, panel);
    expect(Array.from(observer.watched)).toEqual([panel, ref, wrapper, inner]);

    resize(inner, 60, 48);
    observer.report(inner);
    runFrame();
    expect(place).toHaveBeenCalledTimes(1);
  });

  it('reads the box of a reference with no offset size (an SVG element)', async () => {
    const { panel, observer } = await watched();
    let width = 16;
    const icon = {
      nodeType: 1,
      children: [],
      getAttribute: () => null,
      getBoundingClientRect: () => ({ width, height: 16 }),
    } as unknown as Element;
    await positionFloating(icon, panel);
    observer.report(icon);
    expect(frames.size).toBe(0);
    width = 24;
    observer.report(icon);
    expect(frames.size).toBe(1);
  });

  it('stopped: nothing is watched, a frame already asked for is dropped, placements note nothing', async () => {
    const { ref, panel, place, stop, observer } = await watched();
    await positionFloating(ref, panel);
    resize(panel, 180, 40);
    observer.report(panel);
    expect(frames.size).toBe(1);
    stop();
    expect(observer.watched.size).toBe(0);
    expect(frames.size).toBe(0);
    await positionFloating(ref, panel);
    expect(observer.watched.size).toBe(0);
    expect(place).not.toHaveBeenCalled();
    // A second stop is harmless.
    expect(() => stop()).not.toThrow();
  });

  it('a first watch stopped late leaves the panel’s second watch in place', async () => {
    const { ref, panel, stop } = await watched();
    const stopSecond = placeOnResize(panel, vi.fn());
    const second = FakeObserver.made[1];
    stop();
    await positionFloating(ref, panel);
    expect(Array.from(second.watched)).toEqual([panel, ref]);
    stopSecond();
  });
});
