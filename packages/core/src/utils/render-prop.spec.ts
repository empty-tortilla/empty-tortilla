import { h, type VNode } from '@stencil/core';
import { newSpecPage } from '@stencil/core/testing';
import { renderProp } from './render-prop';

/** Renders `renderProp(value)` into a `<div id="cell">`, as a cell renderer would. */
async function render(value: () => unknown) {
  const page = await newSpecPage({
    components: [],
    template: () => h('div', { id: 'cell' }, renderProp(value()) as VNode),
  });
  return page;
}

describe('renderProp', () => {
  it('passes strings, numbers, booleans and empties through for Stencil to render', () => {
    expect(renderProp('Ada')).toBe('Ada');
    expect(renderProp(42)).toBe(42);
    expect(renderProp(false)).toBe(false);
    expect(renderProp(null)).toBeNull();
    expect(renderProp(undefined)).toBeUndefined();
  });

  it('passes a VNode through untouched', () => {
    const vnode = h('b', null, 'bold');
    expect(renderProp(vnode)).toBe(vnode);
  });

  it('places a DOM node as itself inside a wrapper span, keeping its listeners', async () => {
    let clicks = 0;
    const page = await newSpecPage({ components: [], html: '' });
    const button = page.doc.createElement('button');
    button.textContent = 'Edit';
    button.addEventListener('click', () => clicks++);
    const rendered = await newSpecPage({
      components: [],
      template: () => h('div', { id: 'cell' }, renderProp(button) as VNode),
    });
    const span = rendered.doc.querySelector('#cell > span')!;
    expect(span.firstChild).toBe(button);
    (span.firstChild as HTMLElement).click();
    expect(clicks).toBe(1);
  });

  it('keeps the node in place when a re-render hands back an equal one', async () => {
    const page = await render(() => null);
    const doc = page.doc;
    const make = (text: string) => {
      const b = doc.createElement('button');
      b.textContent = text;
      return b;
    };
    const first = make('Edit Alice');
    const cell = doc.createElement('span');
    doc.body.appendChild(cell);
    const ref = refOf(renderProp(first));
    ref(cell);
    expect(cell.firstChild).toBe(first);
    // same markup, a fresh node: the one in place stays
    ref(cell);
    refOf(renderProp(make('Edit Alice')))(cell);
    expect(cell.firstChild).toBe(first);
    expect(cell.childNodes.length).toBe(1);
    // changed markup: replaced
    const next = make('Edit Alicia');
    refOf(renderProp(next))(cell);
    expect(cell.firstChild).toBe(next);
    expect(cell.childNodes.length).toBe(1);
  });

  it('moves focus to the same place in changed content, so it does not fall to the body', async () => {
    const page = await render(() => null);
    const doc = page.doc;
    let active: Element | null = null;
    Object.defineProperty(doc, 'activeElement', { configurable: true, get: () => active });
    const make = (name: string) => {
      const row = doc.createElement('div');
      row.append(doc.createTextNode(name), doc.createElement('button'));
      const button = row.lastChild as HTMLElement;
      button.focus = () => {
        active = button;
      };
      return row;
    };
    const cell = doc.createElement('span');
    doc.body.appendChild(cell);
    refOf(renderProp(make('Alice')))(cell);
    active = cell.querySelector('button');
    const next = make('Alicia');
    refOf(renderProp(next))(cell);
    expect(active).toBe(next.querySelector('button'));
  });

  it('a ref with no element (the span leaving) does nothing; a plain object is not a Node', async () => {
    const page = await render(() => null);
    const ref = refOf(renderProp(page.doc.createElement('i')));
    expect(() => ref(undefined)).not.toThrow();
    const notANode = { nodeType: 1 };
    expect(renderProp(notANode)).toBe(notANode);
  });
});

/** The `ref` callback of the wrapper span `renderProp` returns for a Node. */
function refOf(vnode: unknown): (el?: HTMLElement) => void {
  const attrs = (vnode as { $attrs$?: { ref?: (el?: HTMLElement) => void } }).$attrs$;
  if (!attrs?.ref) throw new Error('no ref: renderProp did not wrap a Node');
  return attrs.ref;
}
