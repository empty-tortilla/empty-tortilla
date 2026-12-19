import { afterEach, vi } from 'vitest';
import { observeSentinel } from './sentinel';

/** A stand-in `IntersectionObserver` that records what it was asked to do. */
class FakeObserver {
  static last: FakeObserver;
  calls: string[] = [];
  constructor(
    public callback: (entries: Array<{ isIntersecting: boolean }>) => void,
    public init: IntersectionObserverInit,
  ) {
    FakeObserver.last = this;
  }
  observe() {
    this.calls.push('observe');
  }
  unobserve() {
    this.calls.push('unobserve');
  }
  disconnect() {
    this.calls.push('disconnect');
  }
}

describe('observeSentinel', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('observes the element with the root, margin and threshold given', () => {
    vi.stubGlobal('IntersectionObserver', FakeObserver);
    const root = {} as Element;
    observeSentinel({} as Element, { root, rootMargin: '0px 0px 200px 0px' }, () => {});
    expect(FakeObserver.last.calls).toEqual(['observe']);
    expect(FakeObserver.last.init).toEqual({
      root,
      rootMargin: '0px 0px 200px 0px',
      threshold: 0,
    });
  });

  it('reports whether any entry intersects', () => {
    vi.stubGlobal('IntersectionObserver', FakeObserver);
    const seen: boolean[] = [];
    observeSentinel({} as Element, {}, (v) => seen.push(v));
    FakeObserver.last.callback([{ isIntersecting: false }, { isIntersecting: true }]);
    FakeObserver.last.callback([{ isIntersecting: false }]);
    expect(seen).toEqual([true, false]);
  });

  it('rearm re-observes; stop disconnects, after which rearm does nothing', () => {
    vi.stubGlobal('IntersectionObserver', FakeObserver);
    const handle = observeSentinel({} as Element, {}, () => {});
    handle.rearm();
    expect(FakeObserver.last.calls).toEqual(['observe', 'unobserve', 'observe']);
    handle.stop();
    handle.rearm();
    handle.stop();
    expect(FakeObserver.last.calls).toEqual(['observe', 'unobserve', 'observe', 'disconnect']);
  });

  it('is a no-op without IntersectionObserver', () => {
    vi.stubGlobal('IntersectionObserver', undefined);
    const onChange = vi.fn();
    const handle = observeSentinel({} as Element, {}, onChange);
    expect(() => {
      handle.rearm();
      handle.stop();
    }).not.toThrow();
    expect(onChange).not.toHaveBeenCalled();
  });
});
