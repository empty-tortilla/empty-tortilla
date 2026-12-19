import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaTableOfContents } from './table-of-contents';

const make = async (html: string, items?: unknown[]) => {
  const page = await newSpecPage({ components: [EmptyTortillaTableOfContents], html });
  if (items) {
    (page.root as any).items = items;
    await page.waitForChanges();
  }
  return page;
};

const FLAT = [
  { id: 'a', text: 'Getting started', level: 2 },
  { id: 'b', text: 'Installation', level: 3 },
  { id: 'c', text: 'Usage', level: 3 },
  { id: 'd', text: 'API', level: 2 },
];

const links = (page: any) =>
  Array.from(page.root!.querySelectorAll('[data-part="link"]')).map((el: any) => el.textContent);

describe('empty-tortilla-table-of-contents', () => {
  it('renders a named nav landmark', async () => {
    const page = await make(
      `<empty-tortilla-table-of-contents></empty-tortilla-table-of-contents>`,
      FLAT,
    );
    const nav = page.root!.querySelector(
      '[data-empty-tortilla-component-name="table-of-contents"]',
    )!;
    expect(nav.tagName.toLowerCase()).toBe('nav');
    expect(nav.getAttribute('aria-label')).toBe('Table of contents');
  });

  it('lets the landmark name be translated', async () => {
    const page = await make(
      `<empty-tortilla-table-of-contents aria-label="Sommaire"></empty-tortilla-table-of-contents>`,
      FLAT,
    );
    expect(
      page
        .root!.querySelector('[data-empty-tortilla-component-name="table-of-contents"]')!
        .getAttribute('aria-label'),
    ).toBe('Sommaire');
  });

  it('links every entry to its heading', async () => {
    const page = await make(
      `<empty-tortilla-table-of-contents></empty-tortilla-table-of-contents>`,
      FLAT,
    );
    expect(links(page)).toEqual(['Getting started', 'Installation', 'Usage', 'API']);
    expect(page.root!.querySelector('[data-part="link"]')!.getAttribute('href')).toBe('#a');
  });

  describe('nesting', () => {
    it('nests deeper headings inside their parent', async () => {
      const page = await make(
        `<empty-tortilla-table-of-contents></empty-tortilla-table-of-contents>`,
        FLAT,
      );
      const top = page.root!.querySelector('[data-part="list"]')!;
      const topItems = Array.from(top.children);
      // Two h2s at the top level…
      expect(topItems).toHaveLength(2);
      // …and the two h3s nested under the first, which is what tells a screen reader that
      // "Installation" sits under "Getting started".
      const nested = topItems[0]!.querySelector('[data-part="list"]')!;
      expect(nested.children).toHaveLength(2);
      expect(topItems[1]!.querySelector('[data-part="list"]')).toBeNull();
    });

    it('nests a depth jump one level, not two', async () => {
      const page = await make(
        `<empty-tortilla-table-of-contents></empty-tortilla-table-of-contents>`,
        [
          { id: 'a', text: 'Top', level: 2 },
          { id: 'b', text: 'Deep', level: 4 },
        ],
      );
      const top = page.root!.querySelector('[data-part="list"]')!;
      const nested = top.children[0]!.querySelector('[data-part="list"]')!;
      // An h2 followed by an h4 is an authoring gap; rendering two rungs would leave an empty
      // list in the middle.
      expect(nested.children).toHaveLength(1);
      expect(nested.querySelector('[data-part="list"]')).toBeNull();
    });

    it('keeps an entry shallower than the first rather than dropping it', async () => {
      const page = await make(
        `<empty-tortilla-table-of-contents></empty-tortilla-table-of-contents>`,
        [
          { id: 'a', text: 'Deep first', level: 3 },
          { id: 'b', text: 'Shallow after', level: 2 },
        ],
      );
      expect(links(page)).toEqual(['Deep first', 'Shallow after']);
    });

    it('publishes the level for styling', async () => {
      const page = await make(
        `<empty-tortilla-table-of-contents></empty-tortilla-table-of-contents>`,
        FLAT,
      );
      const items = page.root!.querySelectorAll('[data-part="item"]');
      expect(items[0]!.getAttribute('data-level')).toBe('2');
      expect(items[1]!.getAttribute('data-level')).toBe('3');
    });
  });

  describe('active entry', () => {
    it('marks it with aria-current="location", not "page"', async () => {
      const page = await make(
        `<empty-tortilla-table-of-contents active-id="c"></empty-tortilla-table-of-contents>`,
        FLAT,
      );
      const active = page.root!.querySelector('[data-part="link"][data-state="active"]')!;
      expect(active.textContent).toBe('Usage');
      // "page" would claim the link targets the page you are already on; this is a position
      // within it, and screen readers announce the two differently.
      expect(active.getAttribute('aria-current')).toBe('location');
      expect(page.root!.querySelectorAll('[aria-current]')).toHaveLength(1);
    });

    it('marks nothing when there is no active entry', async () => {
      const page = await make(
        `<empty-tortilla-table-of-contents></empty-tortilla-table-of-contents>`,
        FLAT,
      );
      expect(page.root!.querySelectorAll('[data-part="link"][data-state="active"]')).toHaveLength(
        0,
      );
    });

    it('emits when a link is clicked', async () => {
      const page = await make(
        `<empty-tortilla-table-of-contents></empty-tortilla-table-of-contents>`,
        FLAT,
      );
      const seen: string[] = [];
      page.root!.addEventListener('emptyTortillaTableOfContentsChange', (e: Event) =>
        seen.push((e as CustomEvent<string>).detail),
      );
      page.root!.querySelectorAll<HTMLElement>('[data-part="link"]')[1]!.click();
      await page.waitForChanges();
      expect(seen).toEqual(['b']);
      expect(page.rootInstance.activeId).toBe('b');
    });

    it('does not re-emit for the entry already active', async () => {
      const page = await make(
        `<empty-tortilla-table-of-contents active-id="a"></empty-tortilla-table-of-contents>`,
        FLAT,
      );
      const seen: string[] = [];
      page.root!.addEventListener('emptyTortillaTableOfContentsChange', () => seen.push('x'));
      page.root!.querySelectorAll<HTMLElement>('[data-part="link"]')[0]!.click();
      await page.waitForChanges();
      expect(seen).toEqual([]);
    });
  });

  it('renders no list at all with no entries', async () => {
    const page = await make(
      `<empty-tortilla-table-of-contents></empty-tortilla-table-of-contents>`,
    );
    expect(page.root!.querySelector('[data-part="list"]')).toBeNull();
  });

  it('forwards class props to the parts they name', async () => {
    const page = await make(
      `<empty-tortilla-table-of-contents outer-class="n" list-class="l" item-class="i" link-class="k"></empty-tortilla-table-of-contents>`,
      FLAT,
    );
    expect(page.root!.querySelector('nav')!.className).toContain('n');
    expect(page.root!.querySelector('[data-part="list"]')!.className).toContain('l');
    expect(page.root!.querySelector('[data-part="item"]')!.className).toContain('i');
    expect(page.root!.querySelector('[data-part="link"]')!.className).toContain('k');
  });

  it('passes axe', async () => {
    const page = await make(
      `<empty-tortilla-table-of-contents active-id="b"></empty-tortilla-table-of-contents>`,
      FLAT,
    );
    expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
  });

  describe('scroll-spy wiring (fake IntersectionObserver)', () => {
    let observers: FakeIO[] = [];
    class FakeIO {
      observed: Element[] = [];
      disconnected = false;
      constructor(
        public callback: IntersectionObserverCallback,
        public options: IntersectionObserverInit,
      ) {
        observers.push(this);
      }
      observe(el: Element) {
        this.observed.push(el);
      }
      unobserve() {}
      disconnect() {
        this.disconnected = true;
      }
      takeRecords() {
        return [];
      }
    }
    const live = () => observers.filter((o) => !o.disconnected);
    const HEADINGS = `<h2 id="a">A</h2><h2 id="b">B</h2>`;
    const ITEMS = [
      { id: 'a', text: 'A', level: 2 },
      { id: 'b', text: 'B', level: 2 },
    ];

    beforeEach(() => {
      observers = [];
      (globalThis as any).IntersectionObserver = FakeIO;
    });
    afterEach(() => {
      delete (globalThis as any).IntersectionObserver;
    });

    it('observes the headings when items are assigned after load', async () => {
      const page = await make(
        `${HEADINGS}<empty-tortilla-table-of-contents></empty-tortilla-table-of-contents>`,
      );
      expect(live()).toHaveLength(0);
      (page.body.querySelector('empty-tortilla-table-of-contents') as any).items = ITEMS;
      await page.waitForChanges();
      expect(live()).toHaveLength(1);
      expect(live()[0].observed.map((e) => e.id)).toEqual(['a', 'b']);
    });

    it('rebuilds the observer with the new band when scrollOffset changes', async () => {
      const page = await make(
        `${HEADINGS}<empty-tortilla-table-of-contents></empty-tortilla-table-of-contents>`,
      );
      const toc = page.body.querySelector('empty-tortilla-table-of-contents') as any;
      toc.items = ITEMS;
      await page.waitForChanges();
      toc.scrollOffset = 64;
      await page.waitForChanges();
      expect(live()).toHaveLength(1);
      expect(live()[0].options.rootMargin).toBe('-64px 0px -80% 0px');
    });

    it('stops spying when manualActive turns on, and resumes when it turns off', async () => {
      const page = await make(
        `${HEADINGS}<empty-tortilla-table-of-contents></empty-tortilla-table-of-contents>`,
      );
      const toc = page.body.querySelector('empty-tortilla-table-of-contents') as any;
      toc.items = ITEMS;
      await page.waitForChanges();
      toc.manualActive = true;
      await page.waitForChanges();
      expect(live()).toHaveLength(0);
      toc.manualActive = false;
      await page.waitForChanges();
      expect(live()).toHaveLength(1);
    });

    it('re-arms the spy after a DOM move', async () => {
      const page = await make(
        `${HEADINGS}<div id="x"><empty-tortilla-table-of-contents></empty-tortilla-table-of-contents></div><div id="y"></div>`,
      );
      const toc = page.body.querySelector('empty-tortilla-table-of-contents') as any;
      toc.items = ITEMS;
      await page.waitForChanges();
      page.body.querySelector('#y')!.appendChild(toc);
      await page.waitForChanges();
      expect(live()).toHaveLength(1);
      expect(live()[0].observed.map((e) => e.id)).toEqual(['a', 'b']);
    });

    it('a heading leaving the band downward hands the location back to the one above', async () => {
      const page = await make(
        `${HEADINGS}<empty-tortilla-table-of-contents></empty-tortilla-table-of-contents>`,
      );
      const toc = page.body.querySelector('empty-tortilla-table-of-contents') as any;
      toc.items = ITEMS;
      await page.waitForChanges();
      const a = page.body.querySelector('#a') as HTMLElement;
      const b = page.body.querySelector('#b') as HTMLElement;
      const at = (el: HTMLElement, top: number) =>
        (el.getBoundingClientRect = () => ({ top, bottom: top + 20 }) as DOMRect);
      const band = { top: 0, bottom: 160 } as DOMRectReadOnly;
      const fire = (target: Element, isIntersecting: boolean) =>
        live()[0].callback(
          [{ target, isIntersecting, rootBounds: band } as unknown as IntersectionObserverEntry],
          live()[0] as unknown as IntersectionObserver,
        );
      // B's heading at the top of the band: B is being read.
      at(a, -900);
      at(b, 10);
      fire(b, true);
      await page.waitForChanges();
      expect(toc.activeId).toBe('b');
      // Scrolled back up into A's body: B's heading drops below the band.
      at(a, -300);
      at(b, 600);
      fire(b, false);
      await page.waitForChanges();
      expect(toc.activeId).toBe('a');
    });
  });

  describe('assigned heading ids', () => {
    it('slugs any script, drops diacritics, and suffixes only on a collision', async () => {
      const page = await make(
        `<article id="doc">
          <h2>Привет мир</h2><h2>مرحبا</h2><h2>日本語</h2><h2>Café Über</h2><h2>Café Über</h2>
        </article>
        <empty-tortilla-table-of-contents content="#doc" levels="2"></empty-tortilla-table-of-contents>`,
      );
      await page.waitForChanges();
      const ids = Array.from(page.body.querySelectorAll('#doc h2')).map((h) => h.id);
      expect(ids).toEqual(['привет-мир', 'مرحبا', '日本語', 'cafe-uber', 'cafe-uber-2']);
    });

    it('keeps an id stable when a heading is added above it', async () => {
      const page = await make(
        `<article id="doc"><h2>Install</h2></article>
        <empty-tortilla-table-of-contents content="#doc" levels="2"></empty-tortilla-table-of-contents>`,
      );
      await page.waitForChanges();
      expect(page.body.querySelector('#doc h2')!.id).toBe('install');
    });
  });
});
