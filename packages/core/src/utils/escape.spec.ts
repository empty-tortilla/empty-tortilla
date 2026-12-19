import { newSpecPage } from '@stencil/core/testing';
import { layersOver, openEscapeLayer, watchEscapeLayers, type EscapeLayer } from './escape';

describe('the shared Escape stack', () => {
  let doc: Document;
  const open: EscapeLayer[] = [];
  const layer = (el: Element, modal = false, takes = () => true) => {
    const l = openEscapeLayer({ element: () => el, modal, takesEscape: takes });
    open.push(l);
    return l;
  };
  const div = (parent: Element) => parent.appendChild(doc.createElement('div'));

  beforeEach(async () => {
    const page = await newSpecPage({ components: [], html: '' });
    doc = page.doc;
  });
  afterEach(() => {
    open.splice(0).forEach((l) => l.close());
  });

  it('the layer opened last takes Escape; closing it hands the key down', () => {
    const a = layer(div(doc.body));
    const b = layer(div(doc.body));
    expect(b.isTop()).toBe(true);
    expect(a.isTop()).toBe(false);
    b.close();
    expect(a.isTop()).toBe(true);
  });

  it('reports whether it is on the stack; close is idempotent', () => {
    const a = layer(div(doc.body));
    expect(a.open).toBe(true);
    a.close();
    a.close();
    expect(a.open).toBe(false);
    expect(a.isTop()).toBe(false);
  });

  it('a layer whose element left the page, or that has none, never takes Escape', () => {
    const a = layer(div(doc.body));
    const gone = div(doc.body);
    const b = layer(gone);
    gone.remove();
    expect(a.isTop()).toBe(true);
    const none = openEscapeLayer({ element: () => null });
    open.push(none);
    expect(none.isTop()).toBe(false);
    expect(a.isTop()).toBe(true);
    expect(b.isTop()).toBe(false);
  });

  it('a modal layer blocks a layer opened before it that it does not contain', () => {
    const popover = layer(div(doc.body));
    const dialog = div(doc.body);
    const modal = layer(dialog, true);
    expect(modal.isTop()).toBe(true);
    expect(popover.isTop()).toBe(false);
    // A layer opened over the modal (a tour) is above it.
    const tour = layer(div(doc.body));
    expect(tour.isTop()).toBe(true);
    tour.close();
    // One inside it is above it too.
    const inner = layer(div(dialog));
    expect(inner.isTop()).toBe(true);
  });

  it('the innermost candidate wins over one opened later around it', () => {
    const outerEl = div(doc.body);
    const inner = layer(div(outerEl));
    layer(outerEl, true);
    expect(inner.isTop()).toBe(true);
  });

  it('a layer that takes no Escape is passed over, and a detached one is gone', () => {
    const a = layer(div(doc.body));
    const off = layer(div(doc.body), false, () => false);
    expect(off.isTop()).toBe(false);
    expect(a.isTop()).toBe(true);
    const gone = div(doc.body);
    layer(gone);
    gone.remove();
    expect(a.isTop()).toBe(true);
  });

  it('decides once per key press, whatever the first layer does to the stack', () => {
    const a = layer(div(doc.body));
    const b = layer(div(doc.body));
    const e = new KeyboardEvent('keydown', { key: 'Escape' });
    expect(b.isTop(e)).toBe(true);
    b.close();
    expect(a.isTop(e)).toBe(false);
    expect(a.isTop()).toBe(true);
  });

  it('layersOver: the layers opened after a modal one, by its element', () => {
    const before = div(doc.body);
    const panel = div(doc.body);
    const inside = div(panel);
    const over = div(doc.body);
    layer(before);
    layer(panel, true);
    expect(layersOver(panel)).toEqual([]);
    layer(inside);
    const tour = layer(over);
    expect(layersOver(panel)).toEqual([inside, over]);
    tour.close();
    expect(layersOver(panel)).toEqual([inside]);
    // Not a modal layer's element: nothing is over it.
    expect(layersOver(before)).toEqual([]);
    expect(layersOver(over)).toEqual([]);
  });

  it('watchEscapeLayers: told of every open and close, until stopped', () => {
    const seen = vi.fn();
    const stop = watchEscapeLayers(seen);
    const a = layer(div(doc.body));
    expect(seen).toHaveBeenCalledTimes(1);
    a.close();
    expect(seen).toHaveBeenCalledTimes(2);
    // Closing again changes nothing, and says nothing.
    a.close();
    expect(seen).toHaveBeenCalledTimes(2);
    stop();
    layer(div(doc.body));
    expect(seen).toHaveBeenCalledTimes(2);
  });
});
