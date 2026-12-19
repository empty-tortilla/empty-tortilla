import { newSpecPage } from '@stencil/core/testing';
import { createOutsideInert, type OutsideInert } from './outside-inert';
import { openEscapeLayer, type EscapeLayer } from './escape';

describe('the page outside a modal panel', () => {
  const held: OutsideInert[] = [];
  const layers: EscapeLayer[] = [];
  const hold = (panel: HTMLElement | null) => {
    const h = createOutsideInert(() => panel);
    held.push(h);
    h.hold();
    return h;
  };
  const inert = () =>
    Array.from(document.querySelectorAll('[inert]')).map((el) => el.id || el.tagName.toLowerCase());

  beforeEach(async () => {
    await newSpecPage({
      components: [],
      html: `
        <header id="site"></header>
        <main id="main">
          <button id="before"></button>
          <div id="host"><div id="trigger"></div><div id="overlay"><div id="panel"><button id="in"></button></div></div></div>
          <button id="after"></button>
        </main>
        <footer id="foot"></footer>`,
    });
  });
  afterEach(() => {
    held.splice(0).forEach((h) => h.release());
    layers.splice(0).forEach((l) => l.close());
  });

  const el = (id: string) => document.getElementById(id)!;

  it('makes the siblings of the panel and of each of its ancestors inert, and only those', () => {
    const h = hold(el('panel'));
    expect(h.held).toBe(true);
    expect(inert()).toEqual(['site', 'before', 'trigger', 'after', 'foot']);
    // The way down to the panel, and the panel's own content, are untouched.
    for (const id of ['main', 'host', 'overlay', 'panel', 'in'])
      expect(el(id).hasAttribute('inert')).toBe(false);
    h.release();
    expect(h.held).toBe(false);
    expect(inert()).toEqual([]);
  });

  it('hold and release are idempotent', () => {
    const h = hold(el('panel'));
    h.hold();
    h.release();
    h.release();
    expect(inert()).toEqual([]);
  });

  it('leaves an element that was inert already to whoever made it so', () => {
    el('site').setAttribute('inert', '');
    const h = hold(el('panel'));
    expect(inert()).toContain('site');
    h.release();
    expect(inert()).toEqual(['site']);
  });

  it('keeps [data-no-inert] and the way down to it; its own siblings are not kept', () => {
    el('foot').innerHTML =
      '<p id="chrome"></p><div id="widget" data-no-inert><button id="chat"></button></div>';
    hold(el('panel'));
    expect(inert()).toEqual(['site', 'before', 'trigger', 'after', 'chrome']);
    expect(el('widget').closest('[inert]')).toBeNull();
  });

  it('several holders: the page is inert around the last one, the others included; closing it hands the page back to the one before', () => {
    document.body.insertAdjacentHTML(
      'beforeend',
      '<div id="confirm"><div id="panel2"></div></div>',
    );
    hold(el('panel'));
    const second = hold(el('panel2'));
    // The first dialog's subtree is behind the second now.
    expect(el('panel').closest('[inert]')?.id).toBe('main');
    expect(el('panel2').closest('[inert]')).toBeNull();
    second.release();
    expect(el('panel').closest('[inert]')).toBeNull();
    expect(el('confirm').hasAttribute('inert')).toBe(true);
  });

  it('a holder whose panel left the page holds nothing', () => {
    hold(el('panel'));
    el('host').remove();
    // Another change brings the state up to date (in the page, the dialog releases on disconnect).
    const other = hold(null);
    expect(inert()).toEqual([]);
    other.release();
  });

  it('a layer drawn over the modal one stays usable, from the moment it opens', () => {
    document.body.insertAdjacentHTML(
      'beforeend',
      '<div id="tour"><button id="next"></button></div>',
    );
    layers.push(openEscapeLayer({ element: () => el('panel'), modal: true }));
    hold(el('panel'));
    expect(el('tour').hasAttribute('inert')).toBe(true);
    const tour = openEscapeLayer({ element: () => el('tour') });
    layers.push(tour);
    expect(el('tour').hasAttribute('inert')).toBe(false);
    expect(el('before').hasAttribute('inert')).toBe(true);
    tour.close();
    expect(el('tour').hasAttribute('inert')).toBe(true);
  });

  it('a layer that was open before the modal one is behind it', () => {
    document.body.insertAdjacentHTML('beforeend', '<div id="menu"></div>');
    layers.push(openEscapeLayer({ element: () => el('menu') }));
    layers.push(openEscapeLayer({ element: () => el('panel'), modal: true }));
    hold(el('panel'));
    expect(el('menu').hasAttribute('inert')).toBe(true);
  });

  it('never touches <head>', () => {
    hold(el('panel'));
    expect(document.head.hasAttribute('inert')).toBe(false);
  });
});
