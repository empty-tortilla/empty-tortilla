import { newSpecPage } from '@stencil/core/testing';
import { adoptStrays, observeChildren, observeMutations } from './observe-children';

/**
 * `adoptStrays` — the late-child adoption twelve light-DOM components call from their child
 * observer. A host with a rendered container (`#box`) and children appended after load.
 */
async function host(html: string) {
  const page = await newSpecPage({ components: [], html: `<div id="host">${html}</div>` });
  const el = page.doc.querySelector<HTMLElement>('#host')!;
  return { host: el, box: el.querySelector<HTMLElement>('#box')!, doc: page.doc };
}

const ids = (el: Element) => Array.from(el.children).map((c) => c.id);

describe('adoptStrays', () => {
  it('moves late children into the container, in document order, after what is there', async () => {
    const { host: h, box } = await host(
      `<div id="root"><ul id="box"><li id="a"></li></ul></div><li id="b"></li><li id="c"></li>`,
    );
    expect(adoptStrays(h, box)).toBe(true);
    expect(ids(box)).toEqual(['a', 'b', 'c']);
    expect(ids(h)).toEqual(['root']);
  });

  it('skips the rendered root, the child that contains the container', async () => {
    const { host: h, box } = await host(`<div id="root"><ul id="box"></ul></div>`);
    expect(adoptStrays(h, box)).toBe(false);
    expect(h.querySelector('#root > #box')).not.toBeNull();
  });

  it('inserts before `before` when it is a child of the container', async () => {
    const { host: h, box } = await host(
      `<div id="root"><ul id="box"><li id="a"></li><li id="end"></li></ul></div><li id="b"></li>`,
    );
    adoptStrays(h, box, { before: box.querySelector('#end') });
    expect(ids(box)).toEqual(['a', 'b', 'end']);
  });

  it('ignores a `before` that is not a child of the container and appends instead', async () => {
    const { host: h, box } = await host(
      `<div id="root"><ul id="box"><li id="a"></li></ul><span id="elsewhere"></span></div><li id="b"></li>`,
    );
    adoptStrays(h, box, { before: h.querySelector('#elsewhere') });
    expect(ids(box)).toEqual(['a', 'b']);
    adoptStrays(h, box, { before: null });
    expect(ids(box)).toEqual(['a', 'b']);
  });

  it('leaves the children `accept` rejects (a named slot) on the host', async () => {
    const { host: h, box } = await host(
      `<div id="root"><ul id="box"></ul></div><span id="label" slot="label"></span><li id="b"></li>`,
    );
    adoptStrays(h, box, { accept: (c) => !c.hasAttribute('slot') });
    expect(ids(box)).toEqual(['b']);
    expect(ids(h)).toEqual(['root', 'label']);
  });

  it('converges: a second call finds nothing to move', async () => {
    const { host: h, box } = await host(`<div id="root"><ul id="box"></ul></div><li id="b"></li>`);
    expect(adoptStrays(h, box)).toBe(true);
    expect(adoptStrays(h, box)).toBe(false);
    expect(ids(box)).toEqual(['b']);
  });

  it('does nothing before the container is rendered', async () => {
    const { host: h } = await host(`<li id="b"></li>`);
    expect(adoptStrays(h, undefined)).toBe(false);
    expect(adoptStrays(h, null)).toBe(false);
    expect(ids(h)).toEqual(['b']);
  });
});

/** A stand-in MutationObserver (mock-doc has none) that records what it was asked to watch. */
class FakeObserver {
  static last: FakeObserver;
  target?: Node;
  init?: MutationObserverInit;
  disconnected = false;
  queued: MutationRecord[] = [];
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
    const out = this.queued;
    this.queued = [];
    return out;
  }
}

describe('observeChildren', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('is a no-op without MutationObserver', () => {
    vi.stubGlobal('MutationObserver', undefined);
    const stop = observeChildren({} as Element, () => {});
    expect(() => stop()).not.toThrow();
  });

  it('watches direct children by default and hands the records to the callback', () => {
    vi.stubGlobal('MutationObserver', FakeObserver);
    const host = {} as Element;
    const seen: MutationRecord[][] = [];
    const stop = observeChildren(host, (r) => seen.push(r));
    const o = FakeObserver.last;
    expect(o.target).toBe(host);
    expect(o.init).toEqual({ childList: true, subtree: false });
    const records = [{ type: 'childList' }] as MutationRecord[];
    o.callback(records);
    expect(seen).toEqual([records]);
    stop();
    expect(o.disconnected).toBe(true);
  });

  it('adds the subtree, attribute and character-data options asked for', () => {
    vi.stubGlobal('MutationObserver', FakeObserver);
    observeChildren({} as Element, () => {}, {
      subtree: true,
      attributeFilter: ['value', 'disabled'],
      characterData: true,
    });
    expect(FakeObserver.last.init).toEqual({
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['value', 'disabled'],
    });
  });
});

describe('observeMutations', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('is null without MutationObserver', () => {
    vi.stubGlobal('MutationObserver', undefined);
    expect(observeMutations({} as Node, () => {}, { childList: true })).toBeNull();
  });

  it('observes with the given init, delivers batches, takes pending records and stops', () => {
    vi.stubGlobal('MutationObserver', FakeObserver);
    const target = {} as Node;
    const seen: MutationRecord[][] = [];
    const init = { characterData: true, subtree: true };
    const watch = observeMutations(target, (r) => seen.push(r), init)!;
    const o = FakeObserver.last;
    expect(o.target).toBe(target);
    expect(o.init).toBe(init);
    o.callback([{ type: 'characterData' } as MutationRecord]);
    expect(seen).toHaveLength(1);
    o.queued = [{ type: 'childList' } as MutationRecord];
    expect(watch.take()).toEqual([{ type: 'childList' }]);
    expect(watch.take()).toEqual([]);
    watch.stop();
    expect(o.disconnected).toBe(true);
  });
});
