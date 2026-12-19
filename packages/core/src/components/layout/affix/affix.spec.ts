import { vi } from 'vitest';
import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaAffix } from './affix';

/**
 * mock-doc has no real IntersectionObserver — install a
 * controllable fake before each test that captures the callback/observed
 * element so tests can drive intersection changes directly, and restore the
 * real global afterward.
 */
let capturedCallback: IntersectionObserverCallback | undefined;
let capturedOptions: IntersectionObserverInit | undefined;
let observedEl: Element | undefined;
let disconnectSpy: () => void;
let observerCount = 0;

class FakeIntersectionObserver {
  constructor(callback: IntersectionObserverCallback, options?: IntersectionObserverInit) {
    capturedCallback = callback;
    capturedOptions = options;
    observerCount++;
  }
  observe(el: Element) {
    observedEl = el;
  }
  unobserve() {}
  disconnect() {
    disconnectSpy();
  }
  takeRecords() {
    return [];
  }
}

function fireIntersection(isIntersecting: boolean, top: number, rootTop?: number) {
  const rootBounds = rootTop === undefined ? null : { top: rootTop };
  capturedCallback!(
    [{ isIntersecting, boundingClientRect: { top }, rootBounds } as IntersectionObserverEntry],
    {} as IntersectionObserver,
  );
}

describe('empty-tortilla-affix', () => {
  beforeEach(() => {
    capturedCallback = undefined;
    capturedOptions = undefined;
    observedEl = undefined;
    disconnectSpy = vi.fn();
    observerCount = 0;
    (globalThis as any).IntersectionObserver = FakeIntersectionObserver;
  });

  afterEach(() => {
    delete (globalThis as any).IntersectionObserver;
  });

  describe('rendering', () => {
    it('renders root, sentinel, and content parts', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaAffix],
        html: `<empty-tortilla-affix><div>Content</div></empty-tortilla-affix>`,
      });
      expect(
        page.root!.querySelector('[data-empty-tortilla-component-name="affix"]'),
      ).not.toBeNull();
      expect(page.root!.querySelector('[data-part="sentinel"]')).not.toBeNull();
      expect(page.root!.querySelector('[data-part="content"]')).not.toBeNull();
    });

    it('data-state is "default" initially', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaAffix],
        html: `<empty-tortilla-affix><div>Content</div></empty-tortilla-affix>`,
      });
      expect(page.root!.querySelector('[data-part="content"]')!.getAttribute('data-state')).toBe(
        'default',
      );
    });

    it('observes the sentinel element with an IntersectionObserver', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaAffix],
        html: `<empty-tortilla-affix><div>Content</div></empty-tortilla-affix>`,
      });
      expect(observedEl).toBe(page.root!.querySelector('[data-part="sentinel"]'));
    });

    it('applies offset to the observer rootMargin', async () => {
      await newSpecPage({
        components: [EmptyTortillaAffix],
        html: `<empty-tortilla-affix offset="40"><div>Content</div></empty-tortilla-affix>`,
      });
      expect(capturedOptions!.rootMargin).toBe('-40px 0px 0px 0px');
    });

    it('falls back to 0 for rootMargin when offset is unset (real browsers throw a SyntaxError on "-undefinedpx ...")', async () => {
      await newSpecPage({
        components: [EmptyTortillaAffix],
        html: `<empty-tortilla-affix><div>Content</div></empty-tortilla-affix>`,
      });
      expect(capturedOptions!.rootMargin).toBe('-0px 0px 0px 0px');
    });
  });

  describe('pin behavior', () => {
    it('pins when the sentinel scrolls above the (offset-adjusted) viewport top', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaAffix],
        html: `<empty-tortilla-affix><div>Content</div></empty-tortilla-affix>`,
      });
      fireIntersection(false, -10);
      await page.waitForChanges();

      const content = page.root!.querySelector<HTMLElement>('[data-part="content"]')!;
      expect(content.getAttribute('data-state')).toBe('pinned');
      expect(content.style.position).toBe('fixed');
    });

    it('does not pin when the sentinel is merely not intersecting but still below the top (top >= 0)', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaAffix],
        html: `<empty-tortilla-affix><div>Content</div></empty-tortilla-affix>`,
      });
      fireIntersection(false, 5);
      await page.waitForChanges();

      const content = page.root!.querySelector<HTMLElement>('[data-part="content"]')!;
      expect(content.getAttribute('data-state')).toBe('default');
    });

    it('pins as soon as the sentinel crosses the offset line, not only once it is above 0 (gradual scroll)', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaAffix],
        html: `<empty-tortilla-affix offset="16"><div>Content</div></empty-tortilla-affix>`,
      });
      // A wheel step leaves the sentinel just above the offset-shrunk root's top edge.
      fireIntersection(false, 10, 16);
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="content"]')!.getAttribute('data-state')).toBe(
        'pinned',
      );
    });

    it('does not pin when the sentinel is off-screen below the offset-shrunk root', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaAffix],
        html: `<empty-tortilla-affix offset="16"><div>Content</div></empty-tortilla-affix>`,
      });
      fireIntersection(false, 900, 16);
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="content"]')!.getAttribute('data-state')).toBe(
        'default',
      );
    });

    it('unpins when the sentinel scrolls back into view', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaAffix],
        html: `<empty-tortilla-affix><div>Content</div></empty-tortilla-affix>`,
      });
      fireIntersection(false, -10);
      await page.waitForChanges();
      fireIntersection(true, 0);
      await page.waitForChanges();

      const content = page.root!.querySelector<HTMLElement>('[data-part="content"]')!;
      expect(content.getAttribute('data-state')).toBe('default');
      expect(content.style.position).toBe('');
    });

    it('emits emptyTortillaAffixChange when pinned state changes', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaAffix],
        html: `<empty-tortilla-affix><div>Content</div></empty-tortilla-affix>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaAffixChange', (e: Event) =>
        spy((e as CustomEvent).detail),
      );
      fireIntersection(false, -10);
      await page.waitForChanges();
      expect(spy).toHaveBeenCalledWith(true);
    });

    it('does not emit again for a redundant identical state', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaAffix],
        html: `<empty-tortilla-affix><div>Content</div></empty-tortilla-affix>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaAffixChange', spy);
      fireIntersection(false, -10);
      await page.waitForChanges();
      fireIntersection(false, -20);
      await page.waitForChanges();
      expect(spy).toHaveBeenCalledTimes(1);
    });

    it('locks root min-height while pinned to avoid a layout jump', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaAffix],
        html: `<empty-tortilla-affix><div>Content</div></empty-tortilla-affix>`,
      });
      fireIntersection(false, -10);
      await page.waitForChanges();
      const root = page.root!.querySelector<HTMLElement>(
        '[data-empty-tortilla-component-name="affix"]',
      )!;
      // mock-doc's getBoundingClientRect() returns all-zero rects, so the locked
      // value is 0px here — the real assertion is that a value gets set at all,
      // not what it measures to (real measurement is covered by the e2e test).
      expect(root.style.minHeight).toBe('0px');
    });

    it('ignores intersection changes while disabled', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaAffix],
        html: `<empty-tortilla-affix disabled><div>Content</div></empty-tortilla-affix>`,
      });
      fireIntersection(false, -10);
      await page.waitForChanges();
      const content = page.root!.querySelector<HTMLElement>('[data-part="content"]')!;
      expect(content.getAttribute('data-state')).toBe('default');
    });

    it('unpins immediately when disabled is set while pinned', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaAffix],
        html: `<empty-tortilla-affix><div>Content</div></empty-tortilla-affix>`,
      });
      fireIntersection(false, -10);
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="content"]')!.getAttribute('data-state')).toBe(
        'pinned',
      );

      (page.rootInstance as { disabled?: boolean }).disabled = true;
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="content"]')!.getAttribute('data-state')).toBe(
        'default',
      );
    });
  });

  describe('class props', () => {
    it('applies outerClass/contentClass to their parts', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaAffix],
        html: `<empty-tortilla-affix outer-class="r" content-class="c"><div>Content</div></empty-tortilla-affix>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="affix"]')!
          .classList.contains('r'),
      ).toBe(true);
      expect(page.root!.querySelector('[data-part="content"]')!.classList.contains('c')).toBe(true);
    });
  });

  describe('lifecycle', () => {
    it('rebuilds the observer with the new rootMargin when offset changes after load', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaAffix],
        html: `<empty-tortilla-affix><div>Content</div></empty-tortilla-affix>`,
      });
      expect(capturedOptions!.rootMargin).toBe('-0px 0px 0px 0px');
      page.root!.offset = 100;
      await page.waitForChanges();
      expect(disconnectSpy).toHaveBeenCalled();
      expect(capturedOptions!.rootMargin).toBe('-100px 0px 0px 0px');
      expect(observedEl).toBe(page.root!.querySelector('[data-part="sentinel"]'));
    });

    it('re-observes the sentinel when re-enabled, so a page already scrolled past pins', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaAffix],
        html: `<empty-tortilla-affix disabled><div>Content</div></empty-tortilla-affix>`,
      });
      const before = observerCount;
      page.root!.disabled = false;
      await page.waitForChanges();
      expect(observerCount).toBe(before + 1);
      fireIntersection(false, -500, 0);
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="content"]')!.getAttribute('data-state')).toBe(
        'pinned',
      );
    });

    it('re-wires the observer after a DOM move', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaAffix],
        html: `<div id="a"><empty-tortilla-affix><div>Content</div></empty-tortilla-affix></div><div id="b"></div>`,
      });
      const affix = page.body.querySelector('empty-tortilla-affix')!;
      const before = observerCount;
      page.body.querySelector('#b')!.appendChild(affix);
      await page.waitForChanges();
      expect(disconnectSpy).toHaveBeenCalled();
      expect(observerCount).toBe(before + 1);
      expect(observedEl).toBe(affix.querySelector('[data-part="sentinel"]'));
    });
  });

  describe('cleanup', () => {
    it('disconnects the observer on disconnectedCallback', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaAffix],
        html: `<empty-tortilla-affix><div>Content</div></empty-tortilla-affix>`,
      });
      page.root!.remove();
      await page.waitForChanges();
      expect(disconnectSpy).toHaveBeenCalled();
    });
  });

  describe('accessibility', () => {
    it('passes axe audit — default', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaAffix],
        html: `<empty-tortilla-affix><button>Content</button></empty-tortilla-affix>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe audit — pinned', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaAffix],
        html: `<empty-tortilla-affix><button>Content</button></empty-tortilla-affix>`,
      });
      fireIntersection(false, -10);
      await page.waitForChanges();
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });
  });
});
