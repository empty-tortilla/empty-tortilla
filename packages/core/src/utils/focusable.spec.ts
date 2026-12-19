import { newSpecPage } from '@stencil/core/testing';
import {
  containsDeep,
  createFocusReturn,
  findFocusableTarget,
  focusProgrammatically,
  focusWhenReady,
  getActiveElement,
  getFocusableElements,
  getTabbableElements,
  initialFocusTarget,
} from './focusable';

async function root(html: string) {
  const page = await newSpecPage({ components: [], html });
  return page.doc.querySelector<HTMLElement>('#root')!;
}

describe('getFocusableElements', () => {
  it('returns focusable descendants in document order', async () => {
    const el = await root(
      `<div id="root"><button id="a"></button><span>x</span><a id="b" href="#">l</a><input id="c" /></div>`,
    );
    expect(getFocusableElements(el).map((e) => e.id)).toEqual(['a', 'b', 'c']);
  });

  it('skips disabled controls and tabindex="-1"', async () => {
    const el = await root(
      `<div id="root"><button id="a" disabled></button><div id="b" tabindex="-1"></div><div id="c" tabindex="0"></div></div>`,
    );
    expect(getFocusableElements(el).map((e) => e.id)).toEqual(['c']);
  });

  it('skips anything inside a hidden or aria-hidden subtree', async () => {
    const el = await root(
      `<div id="root"><div hidden><button id="a"></button></div><div aria-hidden="true"><button id="b"></button></div><button id="c"></button></div>`,
    );
    expect(getFocusableElements(el).map((e) => e.id)).toEqual(['c']);
  });
});

describe('getTabbableElements', () => {
  it('drops controls with a negative tabindex (roving items, a clear button)', async () => {
    const el = await root(
      `<div id="root"><button id="a"></button><button id="b" tabindex="-1"></button><input id="c" tabindex="-1" /><a id="d" href="#" tabindex="-1">l</a><button id="e"></button></div>`,
    );
    expect(getTabbableElements(el).map((e) => e.id)).toEqual(['a', 'e']);
    // Still focusable from script.
    expect(getFocusableElements(el).map((e) => e.id)).toEqual(['a', 'b', 'c', 'd', 'e']);
  });

  it('collapses a radio group to its checked radio, or its first when none is checked', async () => {
    const el = await root(
      `<div id="root">
        <input type="radio" name="x" id="x1" /><input type="radio" name="x" id="x2" checked /><input type="radio" name="x" id="x3" />
        <input type="radio" name="y" id="y1" /><input type="radio" name="y" id="y2" />
        <input type="radio" id="lone" />
      </div>`,
    );
    expect(getTabbableElements(el).map((e) => e.id)).toEqual(['x2', 'y1', 'lone']);
  });

  it('skips inert subtrees and the controls of a disabled fieldset (outside its first legend)', async () => {
    const el = await root(
      `<div id="root">
        <div inert><button id="a"></button></div>
        <fieldset disabled><legend><button id="in-legend"></button></legend><button id="b"></button><a id="link" href="#">l</a></fieldset>
        <button id="c"></button>
      </div>`,
    );
    expect(getTabbableElements(el).map((e) => e.id)).toEqual(['in-legend', 'link', 'c']);
  });

  it('skips the contents of a closed details, but not its summary', async () => {
    const el = await root(
      `<div id="root"><details><summary id="s">More</summary><button id="a"></button></details><details open><summary id="s2">Open</summary><button id="b"></button></details></div>`,
    );
    expect(getTabbableElements(el).map((e) => e.id)).toEqual(['s', 's2', 'b']);
  });

  it('counts editing hosts and media with controls as stops', async () => {
    const el = await root(
      `<div id="root"><div id="ed" contenteditable="true"></div><div id="no" contenteditable="false"></div><video id="v" controls></video><video id="bare"></video><audio id="au" controls></audio><div id="ed2" contenteditable="" tabindex="-1"></div></div>`,
    );
    expect(getTabbableElements(el).map((e) => e.id)).toEqual(['ed', 'v', 'au']);
  });

  it('orders positive tabindex values first, ascending, then document order', async () => {
    const el = await root(
      `<div id="root"><button id="a"></button><button id="b" tabindex="2"></button><button id="c" tabindex="1"></button><button id="d"></button><button id="e" tabindex="1"></button></div>`,
    );
    expect(getTabbableElements(el).map((e) => e.id)).toEqual(['c', 'e', 'b', 'a', 'd']);
  });
});

describe('containsDeep', () => {
  it('is true for the container itself and its descendants, false outside', async () => {
    const el = await root(`<div id="root"><span id="in"></span></div><span id="out"></span>`);
    const doc = el.ownerDocument;
    expect(containsDeep(el, el)).toBe(true);
    expect(containsDeep(el, doc.getElementById('in'))).toBe(true);
    expect(containsDeep(el, doc.getElementById('out'))).toBe(false);
    expect(containsDeep(el, null)).toBe(false);
  });
});

describe('findFocusableTarget', () => {
  it('returns the element itself when it is focusable', async () => {
    const el = await root(`<button id="root">go</button>`);
    expect(findFocusableTarget(el)).toBe(el);
  });

  it('returns the first focusable descendant of a non-focusable wrapper', async () => {
    const el = await root(`<div id="root"><span>x</span><button id="inner">go</button></div>`);
    expect(findFocusableTarget(el).id).toBe('inner');
  });

  it('falls back to the element when nothing inside is focusable', async () => {
    const el = await root(`<div id="root"><span>x</span></div>`);
    expect(findFocusableTarget(el)).toBe(el);
  });
});

/**
 * mock-doc does not track focus: in these suites `document.activeElement` follows `focus()`,
 * and an element marked `data-refuses` does not take it (hidden, or not yet hydrated).
 */
async function focusPage(html: string) {
  const page = await newSpecPage({ components: [], html });
  const doc = page.doc;
  vi.stubGlobal('document', doc);
  let active: Element | null = doc.body;
  Object.defineProperty(doc, 'activeElement', { configurable: true, get: () => active });
  for (const el of Array.from(doc.querySelectorAll<HTMLElement>('*')))
    el.focus = () => {
      if (!el.hasAttribute('data-refuses')) active = el;
    };
  const $ = (id: string) => doc.querySelector<HTMLElement>(`#${id}`)!;
  return { doc, $, setActive: (el: Element | null) => (active = el) };
}

describe('createFocusReturn', () => {
  afterEach(() => vi.unstubAllGlobals());
  const html = `<button id="trigger">Open</button><span id="wrap"><button id="inner">x</button></span>
    <div id="panel"><button id="in-panel">Close</button></div><input id="elsewhere">`;

  it('hands focus back to the element focused when the overlay opened', async () => {
    const { $, setActive } = await focusPage(html);
    const ret = createFocusReturn();
    setActive($('trigger'));
    ret.capture($('panel'));
    setActive($('in-panel'));
    const restore = ret.release($('panel'), null);
    restore();
    expect(getActiveElement()).toBe($('trigger'));
  });

  it('falls back to the trigger’s real focusable when nothing useful was focused', async () => {
    const { $, doc, setActive } = await focusPage(html);
    const ret = createFocusReturn();
    setActive(doc.body);
    ret.capture($('panel'));
    setActive($('in-panel'));
    ret.release($('panel'), $('wrap'))();
    expect(getActiveElement()).toBe($('inner'));
  });

  it('does not remember focus that was already inside the panel', async () => {
    const { $, setActive } = await focusPage(html);
    const ret = createFocusReturn();
    setActive($('in-panel'));
    ret.capture($('panel'));
    ret.release($('panel'), $('trigger'))();
    expect(getActiveElement()).toBe($('trigger'));
  });

  it('leaves focus the user moved out of the overlay where it is', async () => {
    const { $, setActive } = await focusPage(html);
    const ret = createFocusReturn();
    setActive($('trigger'));
    ret.capture($('panel'));
    const restore = ret.release($('panel'), null);
    setActive($('elsewhere'));
    restore();
    expect(getActiveElement()).toBe($('elsewhere'));
  });

  it('returns focus lost to the body, and skips a remembered element that left the page or refuses', async () => {
    const { $, doc, setActive } = await focusPage(html);
    const ret = createFocusReturn();
    setActive($('elsewhere'));
    ret.capture($('panel'));
    $('elsewhere').remove();
    setActive(doc.body);
    ret.release($('panel'), $('trigger'))();
    expect(getActiveElement()).toBe($('trigger'));

    setActive($('inner'));
    ret.capture($('panel'));
    $('inner').setAttribute('data-refuses', '');
    setActive(doc.body);
    ret.release($('panel'), $('trigger'))();
    expect(getActiveElement()).toBe($('trigger'));
  });

  it('a second release has nothing remembered', async () => {
    const { $, setActive } = await focusPage(html);
    const ret = createFocusReturn();
    setActive($('elsewhere'));
    ret.capture($('panel'));
    ret.release($('panel'), null);
    setActive($('in-panel'));
    ret.release($('panel'), null)();
    expect(getActiveElement()).toBe($('in-panel'));
  });
});

describe('focusProgrammatically', () => {
  afterEach(() => vi.unstubAllGlobals());
  // An element takes focus only with a tabindex, as an `<aside>` or a `<div>` does in a browser.
  const page = async (html: string) => {
    const p = await focusPage(html);
    for (const el of Array.from(p.doc.querySelectorAll<HTMLElement>('aside, div')))
      el.focus = () => {
        if (el.hasAttribute('tabindex')) p.setActive(el);
      };
    return p;
  };

  it('focuses an element that takes no focus with a tabindex of -1, removed on blur', async () => {
    const { $ } = await page(`<aside id="nav"><p>Links</p></aside>`);
    expect(focusProgrammatically($('nav'))).toBe(true);
    expect(getActiveElement()).toBe($('nav'));
    expect($('nav').getAttribute('tabindex')).toBe('-1');
    $('nav').dispatchEvent(new Event('blur'));
    expect($('nav').hasAttribute('tabindex')).toBe(false);
  });

  it('never touches a tabindex the page set', async () => {
    const { $ } = await page(
      `<aside id="nav" tabindex="-1"></aside><div id="d" tabindex="0"></div>`,
    );
    expect(focusProgrammatically($('nav'))).toBe(true);
    $('nav').dispatchEvent(new Event('blur'));
    expect($('nav').getAttribute('tabindex')).toBe('-1');
    expect(focusProgrammatically($('d'))).toBe(true);
    $('d').dispatchEvent(new Event('blur'));
    expect($('d').getAttribute('tabindex')).toBe('0');
  });

  it('takes its tabindex back at once when focus is refused anyway', async () => {
    const { $ } = await page(`<span id="s"></span>`);
    $('s').focus = () => {};
    expect(focusProgrammatically($('s'))).toBe(false);
    expect($('s').hasAttribute('tabindex')).toBe(false);
  });
});

describe('initialFocusTarget', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('takes the chosen element when it lies inside the panel', async () => {
    const { $ } = await focusPage(
      `<div id="panel"><button id="a">A</button><button id="b">B</button></div><button id="out">o</button>`,
    );
    expect(initialFocusTarget($('panel'), $('b'))).toBe($('b'));
    expect(initialFocusTarget($('panel'), $('out'))).toBe($('a'));
  });

  it('else the first enabled [autofocus], else the first Tab stop, else the panel', async () => {
    const { $ } = await focusPage(
      `<div id="p1"><button id="a">A</button><button id="dis" autofocus disabled>D</button><input id="auto" autofocus></div>
       <div id="p2"><span id="text">no stops</span></div>`,
    );
    // mock-doc does not reflect `disabled` to the property, as a browser does
    ($('dis') as HTMLButtonElement).disabled = true;
    expect(initialFocusTarget($('p1')).id).toBe('auto');
    expect(initialFocusTarget($('p2'), null).id).toBe('p2');
  });
});

describe('focusWhenReady', () => {
  const frames: FrameRequestCallback[] = [];
  beforeEach(() => {
    frames.length = 0;
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => frames.push(cb));
    vi.stubGlobal('cancelAnimationFrame', vi.fn());
  });
  afterEach(() => vi.unstubAllGlobals());
  const tick = () => frames.splice(0).forEach((cb) => cb(0));

  it('focuses at once when it can', async () => {
    const { $ } = await focusPage(`<button id="a">A</button>`);
    focusWhenReady(() => $('a'));
    expect(getActiveElement()).toBe($('a'));
    expect(frames).toHaveLength(0);
  });

  it('keeps trying each frame while the target is not ready or refuses', async () => {
    const { $ } = await focusPage(`<button id="a" data-refuses>A</button>`);
    let ready = false;
    focusWhenReady(() => (ready ? $('a') : null));
    tick();
    ready = true;
    tick();
    expect(getActiveElement()).not.toBe($('a'));
    $('a').removeAttribute('data-refuses');
    tick();
    expect(getActiveElement()).toBe($('a'));
    expect(frames).toHaveLength(0);
  });

  // WebKit refuses the first focus() on an element its hydrating ancestor has just shown.
  it('tries a refused focus again at once when the computed style says it is visible', async () => {
    const { $ } = await focusPage(`<button id="a" data-refuses>A</button>`);
    const a = $('a');
    const take = a.focus;
    let calls = 0;
    a.focus = () => {
      calls++;
      if (calls === 2) a.removeAttribute('data-refuses');
      take.call(a);
    };
    vi.stubGlobal('getComputedStyle', () => ({ visibility: 'visible' }));
    focusWhenReady(() => a);
    expect(getActiveElement()).toBe(a);
    expect(calls).toBe(2);
    expect(frames).toHaveLength(0);
  });

  it('does not try again at once while the element is still hidden', async () => {
    const { $ } = await focusPage(`<button id="a" data-refuses>A</button>`);
    const a = $('a');
    const take = a.focus;
    let calls = 0;
    a.focus = () => {
      calls++;
      take.call(a);
    };
    vi.stubGlobal('getComputedStyle', () => ({ visibility: 'hidden' }));
    focusWhenReady(() => a);
    expect(getActiveElement()).not.toBe(a);
    expect(calls).toBe(1);
    expect(frames).toHaveLength(1);
  });

  it('stops on false, after the frame budget, and when cancelled', async () => {
    const { $ } = await focusPage(`<button id="a" data-refuses>A</button>`);
    focusWhenReady(() => false);
    expect(frames).toHaveLength(0);

    focusWhenReady(() => $('a'), 2);
    tick();
    tick();
    expect(frames).toHaveLength(0);

    const stop = focusWhenReady(() => null);
    expect(frames).toHaveLength(1);
    stop();
    expect(cancelAnimationFrame).toHaveBeenCalled();
    tick();
    expect(frames).toHaveLength(0);
  });

  it('with a root, tries again on each change under it, without waiting for a frame', async () => {
    const { $ } = await focusPage(`<div id="root"><button id="a" data-refuses>A</button></div>`);
    let onChange: (() => void) | undefined;
    let observed: Node | undefined;
    vi.stubGlobal(
      'MutationObserver',
      class {
        constructor(cb: () => void) {
          onChange = cb;
        }
        observe(target: Node) {
          observed = target;
        }
        disconnect() {
          onChange = undefined;
        }
        takeRecords() {
          return [];
        }
      },
    );
    focusWhenReady(() => $('a'), { root: $('root') });
    expect(observed).toBe($('root'));
    expect(getActiveElement()).not.toBe($('a'));
    // The child hydrates (a class change under the root), and focus holds this time.
    $('a').removeAttribute('data-refuses');
    onChange?.();
    expect(getActiveElement()).toBe($('a'));
    expect(onChange).toBeUndefined();
  });
});
