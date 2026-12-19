import { whenReady } from './when-ready';

class FakeObserver {
  static last?: FakeObserver;
  target?: Node;
  init?: MutationObserverInit;
  disconnected = false;
  constructor(readonly callback: (records: MutationRecord[]) => void) {
    FakeObserver.last = this;
  }
  observe(target: Node, init: MutationObserverInit) {
    this.target = target;
    this.init = init;
  }
  disconnect() {
    this.disconnected = true;
  }
  takeRecords() {
    return [];
  }
  /** A DOM change under the target. */
  fire() {
    if (!this.disconnected) this.callback([]);
  }
}

describe('whenReady', () => {
  const frames: FrameRequestCallback[] = [];
  beforeEach(() => {
    frames.length = 0;
    FakeObserver.last = undefined;
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => frames.push(cb));
    vi.stubGlobal('cancelAnimationFrame', vi.fn());
    vi.stubGlobal('MutationObserver', FakeObserver);
  });
  afterEach(() => vi.unstubAllGlobals());
  const tick = () => frames.splice(0).forEach((cb) => cb(0));
  const root = {} as Node;

  it('runs the attempt at once, and waits for nothing when it succeeds', () => {
    const attempt = vi.fn(() => true);
    whenReady(attempt, { root });
    expect(attempt).toHaveBeenCalledTimes(1);
    expect(frames).toHaveLength(0);
    expect(FakeObserver.last).toBeUndefined();
  });

  it('retries once a frame for the frame budget, then stops (no root)', () => {
    const attempt = vi.fn(() => false);
    whenReady(attempt, { frames: 2 });
    tick();
    tick();
    expect(attempt).toHaveBeenCalledTimes(3);
    expect(frames).toHaveLength(0);
  });

  it('retries on every change under the root, which is every attribute and child, at any depth', () => {
    let ready = false;
    const attempt = vi.fn(() => ready);
    whenReady(attempt, { root, frames: 0 });
    const o = FakeObserver.last!;
    expect(o.target).toBe(root);
    expect(o.init).toEqual({ childList: true, subtree: true, attributes: true });
    o.fire();
    expect(attempt).toHaveBeenCalledTimes(2);
    ready = true;
    o.fire();
    expect(attempt).toHaveBeenCalledTimes(3);
    // Done: the observer is let go and later changes run nothing.
    expect(o.disconnected).toBe(true);
    o.fire();
    expect(attempt).toHaveBeenCalledTimes(3);
  });

  it('keeps watching the root after the frame budget is spent', () => {
    let ready = false;
    const attempt = vi.fn(() => ready);
    whenReady(attempt, { root, frames: 1 });
    tick();
    expect(frames).toHaveLength(0);
    const o = FakeObserver.last!;
    expect(o.disconnected).toBe(false);
    ready = true;
    o.fire();
    expect(o.disconnected).toBe(true);
  });

  it('a success on a change cancels the pending frame', () => {
    let ready = false;
    whenReady(() => ready, { root });
    expect(frames).toHaveLength(1);
    ready = true;
    FakeObserver.last!.fire();
    expect(cancelAnimationFrame).toHaveBeenCalled();
  });

  it('stop() lets go of the observer and the frame', () => {
    const attempt = vi.fn(() => false);
    const stop = whenReady(attempt, { root });
    const o = FakeObserver.last!;
    stop();
    expect(o.disconnected).toBe(true);
    expect(cancelAnimationFrame).toHaveBeenCalled();
    tick();
    o.fire();
    expect(attempt).toHaveBeenCalledTimes(1);
  });

  it('works without MutationObserver or requestAnimationFrame (one attempt)', () => {
    vi.stubGlobal('MutationObserver', undefined);
    vi.stubGlobal('requestAnimationFrame', undefined);
    const attempt = vi.fn(() => false);
    const stop = whenReady(attempt, { root });
    expect(attempt).toHaveBeenCalledTimes(1);
    expect(() => stop()).not.toThrow();
  });
});
