import { newSpecPage } from '@stencil/core/testing';
import { centerInScrollBox } from './scroll-within';

/**
 * mock-doc has no layout: each box's overflow, sizes and rects are stubbed, so the walk and the
 * arithmetic are what is under test.
 */
async function setup() {
  const page = await newSpecPage({
    components: [],
    html: `<div id="page"><div id="boundary"><div id="list"><div id="wrap"><div id="item"></div></div></div></div></div>`,
  });
  const $ = (id: string) => page.doc.querySelector(`#${id}`) as HTMLElement;
  const overflow = new Map<Element, string>();
  vi.stubGlobal('getComputedStyle', (el: Element) => ({
    overflowY: overflow.get(el) ?? 'visible',
  }));
  const box = (
    el: HTMLElement,
    o: { scrollHeight: number; clientHeight: number; clientTop?: number; top: number },
  ) => {
    Object.defineProperty(el, 'scrollHeight', { value: o.scrollHeight, configurable: true });
    Object.defineProperty(el, 'clientHeight', { value: o.clientHeight, configurable: true });
    Object.defineProperty(el, 'clientTop', { value: o.clientTop ?? 0, configurable: true });
    el.getBoundingClientRect = () => ({ top: o.top, height: o.clientHeight }) as DOMRect;
    el.scrollTop = 0;
  };
  const item = $('item');
  item.getBoundingClientRect = () => ({ top: 300, height: 20 }) as DOMRect;
  return { $, overflow, box, item };
}

describe('centerInScrollBox', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('centres the element in the first box that scrolls', async () => {
    const { $, overflow, box, item } = await setup();
    const list = $('list');
    overflow.set(list, 'auto');
    box(list, { scrollHeight: 1000, clientHeight: 100, clientTop: 2, top: 100 });
    centerInScrollBox(item, $('boundary'));
    // 300 - 100 - 2 - (100 - 20) / 2
    expect(list.scrollTop).toBe(158);
  });

  it('passes over a box with overflow scroll that has nothing to scroll', async () => {
    const { $, overflow, box, item } = await setup();
    const wrap = $('wrap');
    const list = $('list');
    overflow.set(wrap, 'scroll');
    box(wrap, { scrollHeight: 50, clientHeight: 50, top: 0 });
    overflow.set(list, 'scroll');
    box(list, { scrollHeight: 500, clientHeight: 100, top: 250 });
    centerInScrollBox(item, $('boundary'));
    expect(wrap.scrollTop).toBe(0);
    expect(list.scrollTop).toBe(10);
  });

  it('never scrolls a box outside the boundary', async () => {
    const { $, overflow, box, item } = await setup();
    const outer = $('page');
    overflow.set(outer, 'auto');
    box(outer, { scrollHeight: 2000, clientHeight: 400, top: 0 });
    centerInScrollBox(item, $('boundary'));
    expect(outer.scrollTop).toBe(0);
  });

  it('can scroll the boundary itself', async () => {
    const { $, overflow, box, item } = await setup();
    const boundary = $('boundary');
    overflow.set(boundary, 'auto');
    box(boundary, { scrollHeight: 900, clientHeight: 200, top: 0 });
    centerInScrollBox(item, boundary);
    expect(boundary.scrollTop).toBe(210);
  });

  it('does nothing without a boundary or without getComputedStyle', async () => {
    const { $, overflow, box, item } = await setup();
    const list = $('list');
    overflow.set(list, 'auto');
    box(list, { scrollHeight: 1000, clientHeight: 100, top: 100 });
    centerInScrollBox(item, null);
    expect(list.scrollTop).toBe(0);
    vi.stubGlobal('getComputedStyle', undefined);
    centerInScrollBox(item, $('boundary'));
    expect(list.scrollTop).toBe(0);
  });
});
