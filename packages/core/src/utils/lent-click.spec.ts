import { newSpecPage } from '@stencil/core/testing';
import { vi } from 'vitest';
import { createLentClicks } from './lent-click';

const TABLE = `
  <button id="outside">outside</button>
  <div id="host">
    <div id="row">
      <span id="cell"><b id="text">a cell</b><button id="inner">inner</button></span>
      <span id="plain">no handler</span>
    </div>
  </div>`;

async function mount() {
  const page = await newSpecPage({ components: [], html: TABLE });
  const at = (selector: string) => page.body.querySelector<HTMLElement>(selector)!;
  return { page, at, host: at('#host') };
}

/**
 * The capture phase by hand (the spec DOM only bubbles): a root that keeps the listener it is
 * given, `down(target)` to bring a click to it as a browser does on the click's way down, and
 * `up(event)` to let the click go on through the elements.
 */
async function mountWithCapture() {
  const m = await mount();
  let listener: ((e: Event) => void) | null = null;
  const root = {
    addEventListener: vi.fn((_type: string, fn: (e: Event) => void) => (listener = fn)),
    removeEventListener: vi.fn(() => (listener = null)),
  };
  (m.host as unknown as { getRootNode: () => unknown }).getRootNode = () => root;
  const down = (target: Element) => {
    const e = new Event('click', { bubbles: true });
    Object.assign(e, { target, eventPhase: 1 });
    listener?.(e);
    return e;
  };
  const up = (e: Event) => (e.target as Element).dispatchEvent(e);
  return { ...m, root, down, up, listening: () => listener !== null };
}

describe('createLentClicks', () => {
  afterEach(() => vi.useRealTimers());

  describe('with a capture phase', () => {
    it('listens on the root the host lives in, in the capture phase, and stops', async () => {
      const { host, root, listening } = await mountWithCapture();
      const stop = createLentClicks(() => host).listen();
      expect(root.addEventListener).toHaveBeenCalledWith('click', expect.any(Function), true);
      expect(listening()).toBe(true);
      stop();
      expect(root.removeEventListener).toHaveBeenCalledWith('click', expect.any(Function), true);
    });

    it('an element carries no click listener until a click is on its way to it', async () => {
      const { host, at, down, up } = await mountWithCapture();
      const added = vi.spyOn(at('#cell'), 'addEventListener');
      const run = vi.fn();
      const clicks = createLentClicks(() => host);
      clicks.ref(run)(at('#cell'));
      clicks.listen();
      expect(added).not.toHaveBeenCalled();

      const e = down(at('#text'));
      expect(added).toHaveBeenCalledWith('click', expect.any(Function));
      // On its way down nothing has run yet: the handlers below the cell come first.
      expect(run).not.toHaveBeenCalled();
      up(e);
      expect(run).toHaveBeenCalledTimes(1);
      expect(run).toHaveBeenCalledWith(e);
    });

    it('runs the innermost element first, then its ancestors, once each', async () => {
      const { host, at, down, up } = await mountWithCapture();
      const order: string[] = [];
      const clicks = createLentClicks(() => host);
      clicks.ref(() => order.push('row'))(at('#row'));
      clicks.ref(() => order.push('cell'))(at('#cell'));
      clicks.listen();
      const e = down(at('#text'));
      up(e);
      // The same click going through again finds no listener left.
      up(e);
      expect(order).toEqual(['cell', 'row']);
    });

    it('a click that a handler below stops never reaches the element', async () => {
      const { host, at, down, up } = await mountWithCapture();
      const run = vi.fn();
      const clicks = createLentClicks(() => host);
      clicks.ref(run)(at('#cell'));
      clicks.listen();
      at('#inner').addEventListener('click', (e) => e.stopPropagation());
      up(down(at('#inner')));
      expect(run).not.toHaveBeenCalled();
    });

    it('takes the listener back by the next task, heard or not', async () => {
      vi.useFakeTimers();
      const { host, at, down } = await mountWithCapture();
      const removed = vi.spyOn(at('#cell'), 'removeEventListener');
      const run = vi.fn();
      const clicks = createLentClicks(() => host);
      clicks.ref(run)(at('#cell'));
      clicks.listen();
      // Stopped on its way: the click never comes up to the cell.
      down(at('#text'));
      expect(removed).not.toHaveBeenCalled();
      vi.advanceTimersByTime(0);
      expect(removed).toHaveBeenCalledWith('click', expect.any(Function));
      // A click the root never met finds nothing on the cell.
      at('#text').click();
      expect(run).not.toHaveBeenCalled();
    });

    it('lends for one click only: another click going by meanwhile is not that one', async () => {
      const { host, at, down, up } = await mountWithCapture();
      const seen: Event[] = [];
      const clicks = createLentClicks(() => host);
      clicks.ref((e) => seen.push(e))(at('#cell'));
      clicks.listen();
      const first = down(at('#text'));
      // A handler below sets off a second click before the first has come up.
      const second = down(at('#inner'));
      up(second);
      expect(seen).toEqual([second]);
      up(first);
      expect(seen).toEqual([second, first]);
    });

    it('stopping takes back what is lent at once', async () => {
      const { host, at, down, up } = await mountWithCapture();
      const run = vi.fn();
      const clicks = createLentClicks(() => host);
      clicks.ref(run)(at('#cell'));
      const stop = clicks.listen();
      const e = down(at('#text'));
      stop();
      up(e);
      expect(run).not.toHaveBeenCalled();
    });

    it('ignores a click outside the host, on the host itself, and on an element with nothing to run', async () => {
      const { host, at, down, up } = await mountWithCapture();
      const run = vi.fn();
      const clicks = createLentClicks(() => host);
      clicks.ref(run)(at('#cell'));
      clicks.listen();
      up(down(at('#outside')));
      up(down(host));
      up(down(at('#plain')));
      expect(run).not.toHaveBeenCalled();
    });

    it('an element whose ref is given nothing forgets its handler', async () => {
      const { host, at, down, up } = await mountWithCapture();
      const run = vi.fn();
      const clicks = createLentClicks(() => host);
      clicks.ref(run)(at('#cell'));
      clicks.ref(undefined)(at('#cell'));
      // A ref called with no element (the element left the page) changes nothing.
      expect(() => clicks.ref(run)(null)).not.toThrow();
      clicks.listen();
      up(down(at('#text')));
      expect(run).not.toHaveBeenCalled();
    });
  });

  describe('in a DOM that only bubbles', () => {
    it('runs the handlers when the click arrives at the root, innermost first', async () => {
      const { host, at } = await mount();
      const order: string[] = [];
      const clicks = createLentClicks(() => host);
      clicks.ref(() => order.push('row'))(at('#row'));
      clicks.ref(() => order.push('cell'))(at('#cell'));
      const stop = clicks.listen();
      at('#text').click();
      expect(order).toEqual(['cell', 'row']);
      stop();
      at('#text').click();
      expect(order).toEqual(['cell', 'row']);
    });

    it('a handler that stops the click keeps it from the ancestors', async () => {
      const { host, at } = await mount();
      const row = vi.fn();
      const clicks = createLentClicks(() => host);
      clicks.ref(row)(at('#row'));
      clicks.ref((e) => e.stopPropagation())(at('#cell'));
      clicks.listen();
      at('#text').click();
      expect(row).not.toHaveBeenCalled();
    });

    it('a click stopped below never arrives', async () => {
      const { host, at } = await mount();
      const run = vi.fn();
      const clicks = createLentClicks(() => host);
      clicks.ref(run)(at('#cell'));
      clicks.listen();
      at('#inner').addEventListener('click', (e) => e.stopPropagation());
      at('#inner').click();
      expect(run).not.toHaveBeenCalled();
    });
  });

  it('listens to nothing while there is no host', () => {
    const stop = createLentClicks(() => null).listen();
    expect(() => stop()).not.toThrow();
  });
});
