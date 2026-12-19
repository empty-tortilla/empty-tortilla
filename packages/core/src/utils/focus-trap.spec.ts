import { newSpecPage } from '@stencil/core/testing';
import { createFocusTrap } from './focus-trap';

describe('createFocusTrap scroll lock', () => {
  let document: Document;
  beforeEach(async () => {
    const page = await newSpecPage({ components: [], html: '' });
    document = page.doc;
    vi.stubGlobal('document', page.doc);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('is reference-counted: releasing one of two traps keeps the page locked', () => {
    const panel = document.createElement('div');
    document.body.appendChild(panel);
    const a = createFocusTrap(() => panel);
    const b = createFocusTrap(() => panel);
    a.activate();
    b.activate();
    expect(document.body.style.overflow).toBe('hidden');
    b.deactivate();
    expect(document.body.style.overflow).toBe('hidden');
    a.deactivate();
    expect(document.body.style.overflow).toBe('');
  });

  it("restores the page's own inline overflow, and a second deactivate cannot underflow", () => {
    document.body.style.overflow = 'clip';
    const panel = document.createElement('div');
    const a = createFocusTrap(() => panel);
    const b = createFocusTrap(() => panel);
    a.activate();
    a.deactivate();
    a.deactivate();
    expect(document.body.style.overflow).toBe('clip');
    b.activate();
    expect(document.body.style.overflow).toBe('hidden');
    b.deactivate();
    expect(document.body.style.overflow).toBe('clip');
  });

  it('lockScroll: false leaves the body alone', () => {
    document.body.style.overflow = 'auto';
    const t = createFocusTrap(() => null, { lockScroll: false });
    t.activate();
    expect(document.body.style.overflow).toBe('auto');
    t.deactivate();
    expect(document.body.style.overflow).toBe('auto');
  });
});

describe('createFocusTrap keyboard', () => {
  let doc: Document;
  let active: Element | null;
  beforeEach(async () => {
    const page = await newSpecPage({
      components: [],
      html: `<button id="before">Before</button>
        <div id="panel"><button id="a">A</button><input id="b"><button id="c">C</button></div>
        <div id="empty"></div>
        <div id="positive"><button id="p1" tabindex="2">P1</button><button id="p2" tabindex="1">P2</button></div>`,
    });
    doc = page.doc;
    vi.stubGlobal('document', page.doc);
    active = null;
    // mock-doc does not track focus: activeElement follows `focus()` here.
    Object.defineProperty(doc, 'activeElement', { configurable: true, get: () => active });
    for (const el of Array.from(doc.querySelectorAll('button, input, div')))
      (el as HTMLElement).focus = () => {
        active = el;
      };
    // no frames: initial focus runs at once
    vi.stubGlobal('requestAnimationFrame', undefined);
  });
  afterEach(() => vi.unstubAllGlobals());

  const $ = (id: string) => doc.querySelector(`#${id}`) as HTMLElement;
  const tab = (shiftKey = false) => {
    const e = new KeyboardEvent('keydown', {
      key: 'Tab',
      shiftKey,
      bubbles: true,
      cancelable: true,
    });
    doc.dispatchEvent(e);
    return e;
  };

  it('moves focus into the panel on activation: initialFocus, else the first stop', () => {
    const t = createFocusTrap(() => $('panel'), { lockScroll: false });
    t.activate();
    expect(active).toBe($('a'));
    t.deactivate();
    active = null;
    const u = createFocusTrap(() => $('panel'), { lockScroll: false, initialFocus: () => $('c') });
    u.activate();
    expect(active).toBe($('c'));
    u.deactivate();
  });

  it('leaves focus where a composing component already put it inside the panel', () => {
    active = $('b');
    const t = createFocusTrap(() => $('panel'), { lockScroll: false });
    t.activate();
    expect(active).toBe($('b'));
    t.deactivate();
  });

  it('wraps from the last stop to the first, and Shift+Tab from the first to the last', () => {
    const t = createFocusTrap(() => $('panel'), { lockScroll: false });
    t.activate();
    active = $('c');
    expect(tab().defaultPrevented).toBe(true);
    expect(active).toBe($('a'));
    expect(tab(true).defaultPrevented).toBe(true);
    expect(active).toBe($('c'));
    t.deactivate();
  });

  it('leaves a Tab in the middle of the panel to the browser', () => {
    const t = createFocusTrap(() => $('panel'), { lockScroll: false });
    t.activate();
    active = $('a');
    expect(tab().defaultPrevented).toBe(false);
    expect(active).toBe($('a'));
    t.deactivate();
  });

  it('sends focus lost to the body to the first stop (Shift: the last)', () => {
    const t = createFocusTrap(() => $('panel'), { lockScroll: false });
    t.activate();
    active = doc.body;
    tab();
    expect(active).toBe($('a'));
    active = doc.body;
    tab(true);
    expect(active).toBe($('c'));
    t.deactivate();
  });

  it('leaves focus that is on purpose outside the panel', () => {
    const t = createFocusTrap(() => $('panel'), { lockScroll: false });
    t.activate();
    active = $('before');
    expect(tab().defaultPrevented).toBe(false);
    expect(active).toBe($('before'));
    t.deactivate();
  });

  // Focus on a non-stop (the panel itself, clicked text, WebKit's Tab from the pressed node)
  // depends on `compareDocumentPosition`, which mock-doc lacks: the dialog and sheet e2e suites
  // cover it.

  it('holds focus on a panel with no stops', () => {
    const t = createFocusTrap(() => $('empty'), { lockScroll: false });
    t.activate();
    expect(active).toBe($('empty'));
    active = doc.body;
    expect(tab().defaultPrevented).toBe(true);
    expect(active).toBe($('empty'));
    t.deactivate();
  });

  it('walks a panel with positive tabindex stops in its own sequence', () => {
    const t = createFocusTrap(() => $('positive'), { lockScroll: false });
    t.activate();
    const first = active;
    const other = first === $('p1') ? $('p2') : $('p1');
    expect(tab().defaultPrevented).toBe(true);
    expect(active).toBe(other);
    tab();
    expect(active).toBe(first);
    t.deactivate();
  });

  it('ignores a Tab something inside already handled, and other keys', () => {
    const t = createFocusTrap(() => $('panel'), { lockScroll: false });
    t.activate();
    active = $('c');
    $('c').addEventListener('keydown', (e) => e.preventDefault());
    const e = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
    $('c').dispatchEvent(e);
    expect(active).toBe($('c'));
    doc.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(active).toBe($('c'));
    t.deactivate();
  });

  it('only the top trap handles Tab; the one beneath takes over when it goes', () => {
    const outer = createFocusTrap(() => $('panel'), { lockScroll: false });
    const inner = createFocusTrap(() => $('empty'), { lockScroll: false });
    outer.activate();
    inner.activate();
    active = $('c');
    tab();
    expect(active).toBe($('empty'));
    inner.deactivate();
    active = $('c');
    tab();
    expect(active).toBe($('a'));
    outer.deactivate();
    expect(outer.active).toBe(false);
  });

  it('a removed trap no longer handles keys', () => {
    const t = createFocusTrap(() => $('panel'), { lockScroll: false });
    t.activate();
    expect(t.active).toBe(true);
    t.activate(); // a second activate is a no-op
    t.deactivate();
    active = $('c');
    expect(tab().defaultPrevented).toBe(false);
  });

  it('runs onEscape once the dispatch has finished, unless something inside handled it', async () => {
    vi.useFakeTimers();
    try {
      const onEscape = vi.fn(() => true);
      const t = createFocusTrap(() => $('panel'), { lockScroll: false, onEscape });
      t.activate();
      doc.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      expect(onEscape).not.toHaveBeenCalled();
      vi.runAllTimers();
      expect(onEscape).toHaveBeenCalledTimes(1);

      const handled = new KeyboardEvent('keydown', {
        key: 'Escape',
        bubbles: true,
        cancelable: true,
      });
      $('a').addEventListener('keydown', (e) => e.preventDefault(), { once: true });
      $('a').dispatchEvent(handled);
      vi.runAllTimers();
      expect(onEscape).toHaveBeenCalledTimes(1);
      t.deactivate();
    } finally {
      vi.useRealTimers();
    }
  });
});
