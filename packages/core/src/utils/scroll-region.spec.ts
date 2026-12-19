import { newSpecPage } from '@stencil/core/testing';
import { ScrollRegion } from './scroll-region';

/** A box whose overflow mock-doc cannot compute: the layout numbers are set by hand. */
async function box(overflowing: boolean) {
  const page = await newSpecPage({ components: [], html: `<div id="box"></div>` });
  const el = page.doc.querySelector('#box') as HTMLElement;
  el.style.overflow = 'auto';
  Object.defineProperty(el, 'clientWidth', { configurable: true, value: 100 });
  Object.defineProperty(el, 'scrollWidth', {
    configurable: true,
    get: () => (overflowing ? 300 : 100),
  });
  Object.defineProperty(el, 'clientHeight', { configurable: true, value: 50 });
  Object.defineProperty(el, 'scrollHeight', { configurable: true, value: 50 });
  return el;
}

describe('ScrollRegion', () => {
  const realGetComputedStyle = globalThis.getComputedStyle;
  beforeAll(() => {
    (globalThis as any).getComputedStyle = (el: HTMLElement) => ({
      overflowX: el.style.overflow,
      overflowY: el.style.overflow,
    });
  });
  afterAll(() => {
    (globalThis as any).getComputedStyle = realGetComputedStyle;
  });

  it('takes tabindex, role and the label while the box overflows', async () => {
    const el = await box(true);
    const region = new ScrollRegion(() => 'Users');
    region.sync(el);
    expect(el.getAttribute('tabindex')).toBe('0');
    expect(el.getAttribute('role')).toBe('region');
    expect(el.getAttribute('aria-label')).toBe('Users');
  });

  it('follows a changed label while the box keeps overflowing', async () => {
    const el = await box(true);
    let label: string | undefined = 'Orders';
    const region = new ScrollRegion(() => label);
    region.sync(el);
    label = 'Commandes';
    region.sync(el);
    expect(el.getAttribute('aria-label')).toBe('Commandes');
    label = undefined;
    region.sync(el);
    expect(el.hasAttribute('aria-label')).toBe(false);
    expect(el.getAttribute('role')).toBe('region');
  });

  it('takes its attributes back on disconnect, so a later sync starts afresh', async () => {
    const el = await box(true);
    const region = new ScrollRegion(() => 'Users');
    region.sync(el);
    region.disconnect();
    expect(el.hasAttribute('tabindex')).toBe(false);
    expect(el.hasAttribute('role')).toBe(false);
    expect(el.hasAttribute('aria-label')).toBe(false);
    region.sync(el);
    expect(el.getAttribute('tabindex')).toBe('0');
  });

  it('leaves a consumer tabindex alone on disconnect', async () => {
    const el = await box(true);
    el.setAttribute('tabindex', '-1');
    const region = new ScrollRegion(() => 'Users');
    region.sync(el);
    region.disconnect();
    expect(el.getAttribute('tabindex')).toBe('-1');
  });

  it('leaves a box it does not own alone', async () => {
    const el = await box(true);
    el.setAttribute('tabindex', '-1');
    const region = new ScrollRegion(() => 'Users');
    region.sync(el);
    expect(el.hasAttribute('role')).toBe(false);
    expect(el.hasAttribute('aria-label')).toBe(false);
  });

  it('gives the attributes back when the box stops overflowing', async () => {
    let over = true;
    const page = await newSpecPage({ components: [], html: `<div id="box"></div>` });
    const el = page.doc.querySelector('#box') as HTMLElement;
    el.style.overflow = 'auto';
    Object.defineProperty(el, 'clientWidth', { configurable: true, value: 100 });
    Object.defineProperty(el, 'scrollWidth', { configurable: true, get: () => (over ? 300 : 100) });
    const region = new ScrollRegion(() => 'Log');
    region.sync(el);
    expect(el.getAttribute('tabindex')).toBe('0');
    over = false;
    region.sync(el);
    expect(el.hasAttribute('tabindex')).toBe(false);
    expect(el.hasAttribute('role')).toBe(false);
    expect(el.hasAttribute('aria-label')).toBe(false);
  });

  it('only counts an axis that scrolls: overflow visible never does', async () => {
    const el = await box(true);
    el.style.overflow = 'visible';
    new ScrollRegion(() => 'Users').sync(el);
    expect(el.hasAttribute('tabindex')).toBe(false);
  });

  it('role: false makes a named tab stop that keeps its own role', async () => {
    const el = await box(true);
    el.setAttribute('role', 'list');
    const region = new ScrollRegion(() => 'Items', { role: false });
    region.sync(el);
    expect(el.getAttribute('tabindex')).toBe('0');
    expect(el.getAttribute('role')).toBe('list');
    expect(el.getAttribute('aria-label')).toBe('Items');
    region.disconnect();
    expect(el.getAttribute('role')).toBe('list');
    expect(el.hasAttribute('tabindex')).toBe(false);
  });

  it('onOverflow reports each change and writes nothing to the box', async () => {
    let over = true;
    const page = await newSpecPage({ components: [], html: `<div id="box"></div>` });
    const el = page.doc.querySelector('#box') as HTMLElement;
    el.style.overflow = 'auto';
    Object.defineProperty(el, 'clientWidth', { configurable: true, value: 100 });
    Object.defineProperty(el, 'scrollWidth', { configurable: true, get: () => (over ? 300 : 100) });
    const heard: boolean[] = [];
    const region = new ScrollRegion(() => 'Log', { onOverflow: (o) => heard.push(o) });
    region.sync(el);
    region.sync(el);
    expect(heard).toEqual([true]);
    expect(el.hasAttribute('tabindex')).toBe(false);
    expect(el.hasAttribute('role')).toBe(false);
    expect(el.hasAttribute('aria-label')).toBe(false);
    over = false;
    region.sync(el);
    expect(heard).toEqual([true, false]);
    // After a disconnect (a DOM move) the next sync reports afresh.
    region.disconnect();
    region.sync(el);
    expect(heard).toEqual([true, false, false]);
  });

  it('an empty label leaves the region unnamed', async () => {
    const el = await box(true);
    el.setAttribute('aria-label', 'stale');
    new ScrollRegion(() => '').sync(el);
    expect(el.getAttribute('tabindex')).toBe('0');
    expect(el.hasAttribute('aria-label')).toBe(false);
  });

  it('does nothing without a box or without getComputedStyle', async () => {
    const region = new ScrollRegion(() => 'x');
    expect(() => region.sync(null)).not.toThrow();
    const el = await box(true);
    const saved = globalThis.getComputedStyle;
    (globalThis as any).getComputedStyle = undefined;
    try {
      region.sync(el);
    } finally {
      (globalThis as any).getComputedStyle = saved;
    }
    expect(el.hasAttribute('tabindex')).toBe(false);
  });

  describe('re-checks on its own', () => {
    const resize: { cb?: () => void; observed: Element[]; disconnected: number } = {
      observed: [],
      disconnected: 0,
    };
    const mutation: { cb?: (r: Partial<MutationRecord>[]) => void; disconnected: number } = {
      disconnected: 0,
    };
    beforeEach(() => {
      resize.observed = [];
      resize.disconnected = 0;
      mutation.disconnected = 0;
      vi.stubGlobal(
        'ResizeObserver',
        class {
          constructor(cb: () => void) {
            resize.cb = cb;
          }
          observe(el: Element) {
            resize.observed.push(el);
          }
          disconnect() {
            resize.disconnected++;
          }
        },
      );
      vi.stubGlobal(
        'MutationObserver',
        class {
          constructor(cb: (r: Partial<MutationRecord>[]) => void) {
            mutation.cb = cb;
          }
          observe() {}
          disconnect() {
            mutation.disconnected++;
          }
        },
      );
    });
    afterEach(() => vi.unstubAllGlobals());

    it('watches the box and its children for a resize, and syncs on one', async () => {
      let over = false;
      const page = await newSpecPage({
        components: [],
        html: `<div id="box"><p id="one"></p><p id="two"></p></div>`,
      });
      const el = page.doc.querySelector('#box') as HTMLElement;
      el.style.overflow = 'auto';
      Object.defineProperty(el, 'clientHeight', { configurable: true, value: 50 });
      Object.defineProperty(el, 'scrollHeight', {
        configurable: true,
        get: () => (over ? 200 : 50),
      });
      const region = new ScrollRegion(() => 'Chat');
      region.sync(el);
      expect(resize.observed.map((e) => e.id)).toEqual(['box', 'one', 'two']);
      expect(el.hasAttribute('tabindex')).toBe(false);
      over = true;
      resize.cb!();
      expect(el.getAttribute('tabindex')).toBe('0');
    });

    it('watches each added child, and re-checks when children arrive', async () => {
      let over = false;
      const el = await box(false);
      Object.defineProperty(el, 'scrollWidth', {
        configurable: true,
        get: () => (over ? 300 : 100),
      });
      const region = new ScrollRegion(() => 'Log');
      region.sync(el);
      const added = el.ownerDocument.createElement('p');
      const text = el.ownerDocument.createTextNode('t');
      el.appendChild(added);
      over = true;
      mutation.cb!([{ addedNodes: [added, text] as unknown as NodeList }]);
      expect(resize.observed.includes(added)).toBe(true);
      expect(resize.observed.includes(text as unknown as Element)).toBe(false);
      expect(el.getAttribute('tabindex')).toBe('0');
    });

    it('a new box swaps the observers; disconnect stops them', async () => {
      const a = await box(false);
      const b = await box(false);
      const region = new ScrollRegion(() => 'x');
      region.sync(a);
      region.sync(a); // same box: no new observers
      expect(resize.disconnected).toBe(0);
      region.sync(b);
      expect(resize.disconnected).toBe(1);
      expect(mutation.disconnected).toBe(1);
      region.disconnect();
      expect(resize.disconnected).toBe(2);
      expect(mutation.disconnected).toBe(2);
    });
  });
});
