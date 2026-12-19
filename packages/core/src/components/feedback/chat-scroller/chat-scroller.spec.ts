import { vi } from 'vitest';
import { newSpecPage, SpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaChatScroller } from './chat-scroller';
import { EmptyTortillaScrollArea } from '../../display/scroll-area/scroll-area';

const LIST = '<ol id="thread"><li>Hi</li><li>Hello</li></ol>';

async function mount(attrs = '', inner = LIST): Promise<SpecPage> {
  return newSpecPage({
    components: [EmptyTortillaChatScroller, EmptyTortillaScrollArea],
    html: `<empty-tortilla-chat-scroller ${attrs}>${inner}</empty-tortilla-chat-scroller>`,
  });
}
const root = (page: SpecPage) =>
  page.root!.querySelector<HTMLElement>('[data-empty-tortilla-component-name="chat-scroller"]')!;
const part = (page: SpecPage, name: string) =>
  page.root!.querySelector<HTMLElement>(`[data-part="${name}"]`)!;
const viewport = (page: SpecPage) => part(page, 'viewport');

/**
 * Mock-doc lays nothing out: the viewport's scroll metrics are stubbed per test, and a scroll
 * event is dispatched by hand. `scrollHeight` 1000, `clientHeight` 300: the end is reached at
 * `scrollTop` 700, the default threshold puts "at the end" at 652 and above.
 */
function geometry(page: SpecPage, scrollTop: number, scrollHeight = 1000, clientHeight = 300) {
  const vp = viewport(page);
  Object.defineProperty(vp, 'scrollHeight', { value: scrollHeight, configurable: true });
  Object.defineProperty(vp, 'clientHeight', { value: clientHeight, configurable: true });
  // The log starts at the end: settle there first, so a lower `scrollTop` reads as the reader
  // moving up (content growth never lowers it, and is told apart by that).
  Object.defineProperty(vp, 'scrollTop', {
    value: scrollHeight - clientHeight,
    writable: true,
    configurable: true,
  });
  vp.dispatchEvent(new Event('scroll'));
  vp.scrollTop = scrollTop;
}
const scroll = (page: SpecPage) => viewport(page).dispatchEvent(new Event('scroll'));

describe('empty-tortilla-chat-scroller', () => {
  it('renders a named log inside a scroll-area viewport, following, with the jump button hidden', async () => {
    const page = await mount('label="Team chat"');
    expect(root(page).getAttribute('data-state')).toBe('following');
    expect(root(page).getAttribute('data-unread')).toBe('0');
    expect(page.root!.hasAttribute('follow')).toBe(true);
    const log = part(page, 'content');
    expect(log.getAttribute('role')).toBe('log');
    // A log by role, never the live region: the announcer beside it reads each message whole.
    expect(log.getAttribute('aria-live')).toBe('off');
    expect(log.getAttribute('tabindex')).toBe('-1');
    expect(log.getAttribute('aria-label')).toBe('Team chat');
    const lanes = part(page, 'message-status').querySelectorAll('[data-lane]');
    expect(Array.from(lanes).map((l) => l.getAttribute('aria-live'))).toEqual([
      'polite',
      'assertive',
    ]);
    expect(viewport(page).contains(part(page, 'message-status'))).toBe(false);
    expect(log.querySelector('#thread li')!.textContent).toBe('Hi');
    expect(viewport(page).contains(log)).toBe(true);
    expect(part(page, 'jump').hasAttribute('hidden')).toBe(true);
    expect(part(page, 'top-sentinel').hasAttribute('hidden')).toBe(true);
    expect(part(page, 'status').textContent).toBe('');
  });

  it('stops following when the reader scrolls away and resumes within the threshold', async () => {
    const page = await mount();
    const change = vi.fn();
    page.root!.addEventListener('emptyTortillaChatScrollerChange', change);
    geometry(page, 100);
    scroll(page);
    await page.waitForChanges();
    expect(page.rootInstance.follow).toBe(false);
    expect(page.root!.hasAttribute('follow')).toBe(false);
    expect(root(page).getAttribute('data-state')).toBe('paused');
    expect(change.mock.calls.at(-1)![0].detail).toEqual({ follow: false, unread: 0 });
    // 660 from the top is 40 px from the end: inside the default 48 px threshold.
    geometry(page, 660);
    scroll(page);
    await page.waitForChanges();
    expect(page.rootInstance.follow).toBe(true);
    expect(change.mock.calls.at(-1)![0].detail).toEqual({ follow: true, unread: 0 });
    // A tighter threshold: the same spot is now "away".
    const tight = await mount('threshold="10"');
    geometry(tight, 660);
    scroll(tight);
    await tight.waitForChanges();
    expect(tight.rootInstance.follow).toBe(false);
  });

  it('counts messages appended while paused, formats the count for the locale and clears on jump', async () => {
    const page = await mount('locale="ar-EG"');
    const change = vi.fn();
    page.root!.addEventListener('emptyTortillaChatScrollerChange', change);
    geometry(page, 0);
    scroll(page);
    await page.waitForChanges();
    // Mock-doc has no MutationObserver: feed the observer callback the records it would see.
    const list = page.root!.querySelector('#thread')!;
    const added = page.doc.createElement('li');
    added.textContent = 'New';
    list.appendChild(added);
    const another = page.doc.createElement('li');
    another.textContent = 'Newer';
    list.appendChild(another);
    (page.rootInstance as any).handleMutations([
      { type: 'childList', addedNodes: [added, another], previousSibling: list, nextSibling: null },
      { type: 'characterData', addedNodes: [], previousSibling: null, nextSibling: null },
    ]);
    const spaces = (t: string | null) => (t ?? '').replace(/\s/g, ' ');
    await page.waitForChanges();
    expect(root(page).getAttribute('data-unread')).toBe('2');
    expect(part(page, 'jump').hasAttribute('hidden')).toBe(false);
    expect(spaces(part(page, 'jump').textContent)).toBe('Jump to latest (٢)');
    expect(change.mock.calls.at(-1)![0].detail).toEqual({ follow: false, unread: 2 });
    // The announcement is debounced so a burst reads once.
    expect(part(page, 'status').textContent).toBe('');
    await new Promise((r) => setTimeout(r, 450));
    await page.waitForChanges();
    expect(spaces(part(page, 'status').textContent)).toBe('٢ new messages');

    part(page, 'jump').click();
    await page.waitForChanges();
    expect(page.rootInstance.follow).toBe(true);
    expect(root(page).getAttribute('data-unread')).toBe('0');
    expect(part(page, 'jump').hasAttribute('hidden')).toBe(true);
    expect(part(page, 'status').textContent).toBe('');
    expect(change.mock.calls.at(-1)![0].detail).toEqual({ follow: true, unread: 0 });
  });

  it('takes the labels as props', async () => {
    const page = await mount(
      'jump-label="Voir les {count} nouveaux" unread-label="{count} nouveaux messages"',
    );
    geometry(page, 0);
    scroll(page);
    const li = page.doc.createElement('li');
    page.root!.querySelector('#thread')!.appendChild(li);
    (page.rootInstance as any).handleMutations([
      { type: 'childList', addedNodes: [li], previousSibling: null, nextSibling: null },
    ]);
    await page.waitForChanges();
    expect(part(page, 'jump').textContent).toBe('Voir les 1 nouveaux');
    await new Promise((r) => setTimeout(r, 450));
    await page.waitForChanges();
    expect(part(page, 'status').textContent).toBe('1 nouveaux messages');
  });

  it('markRead clears the count without scrolling; scrollToBottom resumes following', async () => {
    const page = await mount();
    const change = vi.fn();
    page.root!.addEventListener('emptyTortillaChatScrollerChange', change);
    geometry(page, 0);
    scroll(page);
    const li = page.doc.createElement('li');
    page.root!.querySelector('#thread')!.appendChild(li);
    (page.rootInstance as any).handleMutations([
      { type: 'childList', addedNodes: [li], previousSibling: null, nextSibling: null },
    ]);
    await page.waitForChanges();
    expect(root(page).getAttribute('data-unread')).toBe('1');
    await (page.root as any).markRead();
    await page.waitForChanges();
    expect(root(page).getAttribute('data-unread')).toBe('0');
    expect(page.rootInstance.follow).toBe(false);
    expect(viewport(page).scrollTop).toBe(0);
    expect(change.mock.calls.at(-1)![0].detail).toEqual({ follow: false, unread: 0 });

    await (page.root as any).scrollToBottom({ behavior: 'auto' });
    await page.waitForChanges();
    expect(page.rootInstance.follow).toBe(true);
    // 1000 − 300: the viewport was moved to its end.
    expect(viewport(page).scrollTop).toBe(700);
  });

  it('keeps the reader anchored when older messages are prepended, and emits for more on demand', async () => {
    const page = await mount('load-older');
    expect(part(page, 'top-sentinel').hasAttribute('hidden')).toBe(false);
    const older = vi.fn();
    page.root!.addEventListener('emptyTortillaChatScrollerLoadOlder', older);
    geometry(page, 100);
    scroll(page);
    await page.waitForChanges();
    // 200 px of older messages arrive at the top: the viewport grows and the offset follows.
    Object.defineProperty(viewport(page), 'scrollHeight', { value: 1200, configurable: true });
    const list = page.root!.querySelector('#thread')!;
    const first = list.firstElementChild!;
    const old = page.doc.createElement('li');
    list.insertBefore(old, first);
    (page.rootInstance as any).handleMutations([
      { type: 'childList', addedNodes: [old], previousSibling: null, nextSibling: first },
    ]);
    await page.waitForChanges();
    expect(viewport(page).scrollTop).toBe(300);
    expect(root(page).getAttribute('data-unread')).toBe('0');
    // No IntersectionObserver in mock-doc: the sentinel path is the e2e's; the emitter exists.
    page.rootInstance.emptyTortillaChatScrollerLoadOlder.emit();
    expect(older).toHaveBeenCalledTimes(1);
  });

  it('elements added inside a message are not messages, wherever they land', async () => {
    const page = await mount();
    geometry(page, 100);
    scroll(page);
    await page.waitForChanges();
    const list = page.root!.querySelector('#thread')!;
    const old = list.firstElementChild!;
    const chip = page.doc.createElement('span');
    old.appendChild(chip);
    const lead = page.doc.createElement('b');
    old.insertBefore(lead, old.firstChild);
    (page.rootInstance as any).handleMutations([
      {
        type: 'childList',
        target: old,
        addedNodes: [chip],
        previousSibling: null,
        nextSibling: null,
      },
      {
        type: 'childList',
        target: old,
        addedNodes: [lead],
        previousSibling: null,
        nextSibling: old.lastChild,
      },
    ]);
    await page.waitForChanges();
    expect(root(page).getAttribute('data-unread')).toBe('0');
    expect(viewport(page).scrollTop).toBe(100);
  });

  it('the log never changes its urgency, loading older messages or not', async () => {
    const page = await mount('load-older');
    const log = part(page, 'content');
    page.root!.loadingOlder = true;
    await page.waitForChanges();
    expect(log.getAttribute('aria-live')).toBe('off');
    page.root!.loadingOlder = false;
    await new Promise((r) => setTimeout(r, 100));
    await page.waitForChanges();
    expect(log.getAttribute('aria-live')).toBe('off');
  });

  it('setting follow back to true from outside scrolls to the end', async () => {
    // `behavior="auto"`: mock-doc's `scrollTo` moves nothing, the instant path sets `scrollTop`.
    const page = await mount('behavior="auto"');
    geometry(page, 0);
    scroll(page);
    await page.waitForChanges();
    expect(page.rootInstance.follow).toBe(false);
    (page.root as any).follow = true;
    await page.waitForChanges();
    expect(viewport(page).scrollTop).toBe(700);
    expect(root(page).getAttribute('data-state')).toBe('following');
  });

  it('a pin deferred to the next frame yields when the reader has already scrolled up', async () => {
    // Content grows while following and the reader flicks upward in the same frame: the pin runs
    // a frame later, finds the viewport far above where the log left it, and hands over.
    const raf = globalThis.requestAnimationFrame;
    const frames: FrameRequestCallback[] = [];
    globalThis.requestAnimationFrame = ((cb: FrameRequestCallback) => {
      frames.push(cb);
      return frames.length;
    }) as typeof requestAnimationFrame;
    try {
      const page = await mount('behavior="auto"');
      const change = vi.fn();
      page.root!.addEventListener('emptyTortillaChatScrollerChange', change);
      geometry(page, 700);
      scroll(page);
      await page.waitForChanges();
      expect(page.rootInstance.follow).toBe(true);
      const list = page.root!.querySelector('#thread')!;
      const grow = () => {
        const li = page.doc.createElement('li');
        li.textContent = 'More';
        list.appendChild(li);
        (page.rootInstance as any).handleMutations([
          { type: 'childList', addedNodes: [li], previousSibling: list, nextSibling: null },
        ]);
      };
      grow();
      expect(frames).toHaveLength(1);
      viewport(page).scrollTop = 100; // the reader moved before the frame
      frames.shift()!(0);
      await page.waitForChanges();
      expect(viewport(page).scrollTop).toBe(100);
      expect(page.rootInstance.follow).toBe(false);
      expect(change.mock.calls.at(-1)![0].detail).toEqual({ follow: false, unread: 0 });
      // The same growth with the reader still at the end pins as usual.
      (page.root as any).follow = true;
      await page.waitForChanges();
      expect(viewport(page).scrollTop).toBe(700);
      grow();
      frames.shift()!(0);
      await page.waitForChanges();
      expect(viewport(page).scrollTop).toBe(700);
      expect(page.rootInstance.follow).toBe(true);
    } finally {
      globalThis.requestAnimationFrame = raf;
    }
  });

  it('a finished stream counts as a new message once, and pins while following', async () => {
    const raf = globalThis.requestAnimationFrame;
    const frames: FrameRequestCallback[] = [];
    globalThis.requestAnimationFrame = ((cb: FrameRequestCallback) => {
      frames.push(cb);
      return frames.length;
    }) as typeof requestAnimationFrame;
    try {
      const page = await mount('behavior="auto"');
      const change = vi.fn();
      page.root!.addEventListener('emptyTortillaChatScrollerChange', change);
      const list = page.root!.querySelector('#thread')!;
      const feed = (records: Partial<MutationRecord>[]) =>
        (page.rootInstance as any).handleMutations(records);
      const busy = (text: string) => {
        const li = page.doc.createElement('li');
        li.textContent = text;
        li.setAttribute('aria-busy', 'true');
        list.appendChild(li);
        feed([
          { type: 'childList', addedNodes: [li] as any, previousSibling: list, nextSibling: null },
        ]);
        return li;
      };
      const finish = (li: Element) => {
        li.removeAttribute('aria-busy');
        feed([
          { type: 'attributes', target: li, attributeName: 'aria-busy', addedNodes: [] as any },
        ]);
      };

      // Following: a streaming reply appears, the reader scrolls up before it completes.
      geometry(page, 700);
      scroll(page);
      await page.waitForChanges();
      const reply = busy('');
      await page.waitForChanges();
      expect(root(page).getAttribute('data-streaming')).toBe('true');
      expect(root(page).getAttribute('data-unread')).toBe('0');
      frames.shift()?.(0);
      geometry(page, 100);
      scroll(page);
      await page.waitForChanges();
      expect(page.rootInstance.follow).toBe(false);
      // Tokens landing inside the busy message are not messages.
      const token = page.doc.createElement('span');
      reply.appendChild(token);
      feed([
        { type: 'childList', addedNodes: [token] as any, previousSibling: null, nextSibling: null },
      ]);
      await page.waitForChanges();
      expect(root(page).getAttribute('data-unread')).toBe('0');
      // The stream ends: that is the new message — counted once.
      finish(reply);
      await page.waitForChanges();
      expect(root(page).getAttribute('data-unread')).toBe('1');
      expect(root(page).getAttribute('data-streaming')).toBeNull();
      expect(change.mock.calls.at(-1)![0].detail).toEqual({ follow: false, unread: 1 });
      // A marker that toggles again never re-counts.
      reply.setAttribute('aria-busy', 'true');
      feed([
        { type: 'attributes', target: reply, attributeName: 'aria-busy', addedNodes: [] as any },
      ]);
      finish(reply);
      await page.waitForChanges();
      expect(root(page).getAttribute('data-unread')).toBe('1');

      // Paused: a streaming message appended now is counted on arrival, not again at its end.
      const late = busy('');
      await page.waitForChanges();
      expect(root(page).getAttribute('data-unread')).toBe('2');
      finish(late);
      await page.waitForChanges();
      expect(root(page).getAttribute('data-unread')).toBe('2');

      // Following again: a stream that ends pins once more and counts nothing.
      part(page, 'jump').click();
      await page.waitForChanges();
      expect(page.rootInstance.follow).toBe(true);
      geometry(page, 700);
      const live = busy('');
      frames.shift()?.(0);
      Object.defineProperty(viewport(page), 'scrollHeight', { value: 1100, configurable: true });
      const pin = vi.spyOn(page.rootInstance as any, 'pin');
      finish(live);
      expect(frames).toHaveLength(1);
      frames.shift()!(0);
      await page.waitForChanges();
      expect(pin).toHaveBeenCalled();
      expect(viewport(page).scrollTop).toBe(800);
      expect(root(page).getAttribute('data-unread')).toBe('0');
    } finally {
      globalThis.requestAnimationFrame = raf;
    }
  });

  it('applies class props', async () => {
    const page = await mount(
      'load-older outer-class="o" viewport-class="v" content-class="c" jump-class="j" top-sentinel-class="s"',
    );
    expect(root(page).classList.contains('o')).toBe(true);
    expect(viewport(page).classList.contains('v')).toBe(true);
    expect(part(page, 'content').classList.contains('c')).toBe(true);
    expect(part(page, 'jump').classList.contains('j')).toBe(true);
    expect(part(page, 'top-sentinel').classList.contains('s')).toBe(true);
  });

  it('passes axe following and paused', async () => {
    const page = await mount('label="Team chat"');
    expect((await axe(page.root as HTMLElement)).violations).toEqual([]);
    geometry(page, 0);
    scroll(page);
    const li = page.doc.createElement('li');
    page.root!.querySelector('#thread')!.appendChild(li);
    (page.rootInstance as any).handleMutations([
      { type: 'childList', addedNodes: [li], previousSibling: null, nextSibling: null },
    ]);
    await page.waitForChanges();
    expect((await axe(page.root as HTMLElement)).violations).toEqual([]);
  });

  describe('anchored turns and jump mode', () => {
    const rect = (el: Element, r: Partial<DOMRect>) =>
      Object.defineProperty(el, 'getBoundingClientRect', { value: () => r, configurable: true });
    const append = (page: SpecPage, own: boolean) => {
      const li = page.doc.createElement('li');
      if (own) li.setAttribute('data-own', 'true');
      const list = page.root!.querySelector('#thread')!;
      list.appendChild(li);
      (page.rootInstance as any).handleMutations([
        { type: 'childList', addedNodes: [li], previousSibling: list.lastChild, nextSibling: null },
      ]);
      return li;
    };
    const sync = () => {
      const raf = globalThis.requestAnimationFrame;
      globalThis.requestAnimationFrame = ((cb: FrameRequestCallback) => {
        cb(0);
        return 0;
      }) as typeof requestAnimationFrame;
      return () => (globalThis.requestAnimationFrame = raf);
    };

    it("scrolls the reader's own turn to the top, sizes the spacer, and counts nothing beneath it", async () => {
      const restore = sync();
      try {
        const page = await mount(`behavior="auto" anchor-turns="li[data-own='true']"`);
        geometry(page, 700);
        scroll(page);
        await page.waitForChanges();
        rect(viewport(page), { top: 0 });
        rect(part(page, 'content'), { bottom: 600 });
        const turn = page.doc.createElement('li');
        turn.setAttribute('data-own', 'true');
        rect(turn, { top: 500 });
        const list = page.root!.querySelector('#thread')!;
        list.appendChild(turn);
        (page.rootInstance as any).handleMutations([
          { type: 'childList', addedNodes: [turn], previousSibling: list, nextSibling: null },
        ]);
        await page.waitForChanges();
        expect(root(page).getAttribute('data-state')).toBe('anchored');
        expect(page.rootInstance.follow).toBe(false);
        expect(part(page, 'anchor-spacer').style.height).toBe('200px');
        expect(viewport(page).scrollTop).toBe(1200);

        append(page, false);
        await page.waitForChanges();
        expect(root(page).getAttribute('data-unread')).toBe('0');
        expect(part(page, 'jump').hasAttribute('hidden')).toBe(true);
      } finally {
        restore();
      }
    });

    it('lets go when the reader scrolls up; later messages count as unread again', async () => {
      const restore = sync();
      try {
        const page = await mount(`behavior="auto" anchor-turns="li[data-own='true']"`);
        geometry(page, 700);
        scroll(page);
        append(page, true);
        await page.waitForChanges();
        await new Promise((r) => setTimeout(r, 5)); // the placement scroll settles
        expect(root(page).getAttribute('data-state')).toBe('anchored');
        viewport(page).scrollTop = 100;
        scroll(page);
        await page.waitForChanges();
        expect(root(page).getAttribute('data-state')).toBe('paused');
        expect(part(page, 'anchor-spacer').style.height).toBe('0px');
        append(page, false);
        await page.waitForChanges();
        expect(root(page).getAttribute('data-unread')).toBe('1');
      } finally {
        restore();
      }
    });

    it('holds the anchored turn in place when content above it changes height', async () => {
      const restore = sync();
      try {
        const page = await mount(`behavior="auto" anchor-turns="li[data-own='true']"`);
        geometry(page, 700);
        scroll(page);
        await page.waitForChanges();
        const vp = viewport(page);
        // Laid out as a browser would: the turn sits at 1000 px in the content plus whatever
        // grew above it, and its box moves as the viewport scrolls.
        let above = 0;
        const turnY = () => 1000 + above;
        rect(vp, { top: 0 });
        Object.defineProperty(part(page, 'content'), 'getBoundingClientRect', {
          value: () => ({ bottom: turnY() + 100 - vp.scrollTop }),
          configurable: true,
        });
        const list = page.root!.querySelector('#thread')!;
        const turn = page.doc.createElement('li');
        turn.setAttribute('data-own', 'true');
        Object.defineProperty(turn, 'getBoundingClientRect', {
          value: () => ({ top: turnY() - vp.scrollTop }),
          configurable: true,
        });
        list.appendChild(turn);
        const instance = page.rootInstance as any;
        instance.handleMutations([{ type: 'childList', addedNodes: [turn] }]);
        await page.waitForChanges();
        await new Promise((r) => setTimeout(r, 5)); // the placement scroll settles
        expect(vp.scrollTop).toBe(1000);
        expect(part(page, 'anchor-spacer').style.height).toBe('200px');
        // The log holds the turn itself: the browser's scroll anchoring is off meanwhile.
        expect(vp.style.getPropertyValue('overflow-anchor')).toBe('none');

        // A reply above the turn grows by 40 px: the log scrolls 40 px with it.
        above = 40;
        instance.handleMutations([{ type: 'characterData', target: list.firstChild }]);
        await page.waitForChanges();
        expect(vp.scrollTop).toBe(1040);
        expect(part(page, 'anchor-spacer').style.height).toBe('200px');

        // The reader's own scroll is never undone: the turn has not moved in the content.
        vp.scrollTop = 1100;
        scroll(page);
        instance.handleMutations([{ type: 'characterData', target: list.firstChild }]);
        await page.waitForChanges();
        expect(vp.scrollTop).toBe(1100);
        expect(root(page).getAttribute('data-state')).toBe('anchored');

        // Letting go hands scroll anchoring back to the browser.
        vp.scrollTop = 200;
        scroll(page);
        await page.waitForChanges();
        expect(root(page).getAttribute('data-state')).toBe('paused');
        expect(vp.style.getPropertyValue('overflow-anchor')).toBe('');
      } finally {
        restore();
      }
    });

    it('anchors nothing without anchorTurns, or for a message that does not match', async () => {
      const plain = await mount('behavior="auto"');
      geometry(plain, 700);
      scroll(plain);
      append(plain, true);
      await plain.waitForChanges();
      expect(root(plain).getAttribute('data-state')).toBe('following');
      expect(part(plain, 'anchor-spacer').hasAttribute('hidden')).toBe(true);

      const other = await mount(`behavior="auto" anchor-turns="li[data-own='true']"`);
      geometry(other, 700);
      scroll(other);
      append(other, false);
      await other.waitForChanges();
      expect(root(other).getAttribute('data-state')).toBe('following');
    });

    it('jumpMode="paused" offers the jump with nothing unread, under its own label', async () => {
      const page = await mount('jump-mode="paused" jump-label-read="Back to now"');
      geometry(page, 0);
      scroll(page);
      await page.waitForChanges();
      expect(root(page).getAttribute('data-unread')).toBe('0');
      expect(part(page, 'jump').hasAttribute('hidden')).toBe(false);
      expect(part(page, 'jump').textContent).toBe('Back to now');

      const byDefault = await mount();
      geometry(byDefault, 0);
      scroll(byDefault);
      await byDefault.waitForChanges();
      expect(part(byDefault, 'jump').hasAttribute('hidden')).toBe(true);
    });
  });
});
