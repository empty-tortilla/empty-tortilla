import { vi } from 'vitest';
import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaAccordion } from './accordion';
import { EmptyTortillaAccordionItem } from './accordion-item';
import { EmptyTortillaCollapsible } from '../../overlay/collapsible/collapsible';

const COMPONENTS = [EmptyTortillaAccordion, EmptyTortillaAccordionItem, EmptyTortillaCollapsible];

/** Pretends the browser implements `hidden="until-found"` (mock-doc does not). */
function withUntilFound() {
  Object.defineProperty(HTMLElement.prototype, 'onbeforematch', {
    value: null,
    configurable: true,
    writable: true,
  });
  return () => {
    delete (HTMLElement.prototype as unknown as Record<string, unknown>).onbeforematch;
  };
}

const ACCORDION_HTML = `
  <empty-tortilla-accordion>
    <empty-tortilla-accordion-item value="item-1" trigger-text="Section 1">
      <span slot="content">Content 1</span>
    </empty-tortilla-accordion-item>
    <empty-tortilla-accordion-item value="item-2" trigger-text="Section 2">
      <span slot="content">Content 2</span>
    </empty-tortilla-accordion-item>
  </empty-tortilla-accordion>
`;

describe('empty-tortilla-accordion', () => {
  describe('rendering', () => {
    it('renders the outer container', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: ACCORDION_HTML });
      expect(
        page.root!.querySelector('[data-empty-tortilla-component-name="accordion-item"]'),
      ).not.toBeNull();
    });

    it('renders accordion items', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: ACCORDION_HTML });
      const items = page.root!.querySelectorAll('empty-tortilla-accordion-item');
      expect(items).toHaveLength(2);
    });

    it('items start closed by default', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: ACCORDION_HTML });
      const triggers = page.root!.querySelectorAll('[data-part="trigger"]');
      triggers.forEach((t) => {
        expect(t.getAttribute('aria-expanded')).toBe('false');
      });
    });

    it('opens the defaultValue item on load', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `
          <empty-tortilla-accordion default-value="item-1">
            <empty-tortilla-accordion-item value="item-1" trigger-text="S1">
              <span slot="content">C1</span>
            </empty-tortilla-accordion-item>
          </empty-tortilla-accordion>
        `,
      });
      await page.waitForChanges();
      const trigger = page.root!.querySelector('[data-part="trigger"]')!;
      expect(trigger.getAttribute('aria-expanded')).toBe('true');
    });
  });

  describe('ARIA', () => {
    it('trigger controls its content region via aria-controls / id', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: ACCORDION_HTML });
      const trigger = page.root!.querySelector('[data-part="trigger"]')!;
      const controlsId = trigger.getAttribute('aria-controls')!;
      expect(page.root!.querySelector(`#${controlsId}`)).not.toBeNull();
    });

    it('content region is labelled by its trigger via aria-labelledby', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: ACCORDION_HTML });
      const trigger = page.root!.querySelector('[data-part="trigger"]')!;
      const content = page.root!.querySelector('[data-part="content"]')!;
      expect(content.getAttribute('aria-labelledby')).toBe(trigger.getAttribute('id'));
    });
  });

  describe('data-state', () => {
    it('item has data-state="closed" when not open', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: ACCORDION_HTML });
      // The accordion itself also renders a [data-empty-tortilla-component-name="accordion"] div (no data-state).
      // Query specifically from within an accordion-item to get the item's root.
      const item = page.root!.querySelector(
        'empty-tortilla-accordion-item [data-empty-tortilla-component-name="collapsible"]',
      )!;
      expect(item.getAttribute('data-state')).toBe('closed');
    });
  });

  describe('accessibility', () => {
    it('passes axe audit — all closed', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: ACCORDION_HTML });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe audit — one item open', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `
          <empty-tortilla-accordion default-value="item-1">
            <empty-tortilla-accordion-item value="item-1" trigger-text="Section 1">
              <span slot="content">Content here</span>
            </empty-tortilla-accordion-item>
            <empty-tortilla-accordion-item value="item-2" trigger-text="Section 2">
              <span slot="content">More content</span>
            </empty-tortilla-accordion-item>
          </empty-tortilla-accordion>
        `,
      });
      await page.waitForChanges();
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe audit — disabled item', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `
          <empty-tortilla-accordion>
            <empty-tortilla-accordion-item value="item-1" trigger-text="Section 1" disabled>
              <span slot="content">Content</span>
            </empty-tortilla-accordion-item>
          </empty-tortilla-accordion>
        `,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });
  });

  describe('programmatic API', () => {
    it('openAll() opens all items', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `
          <empty-tortilla-accordion multiple>
            <empty-tortilla-accordion-item value="item-1" trigger-text="Section 1">
              <span slot="content">Content 1</span>
            </empty-tortilla-accordion-item>
            <empty-tortilla-accordion-item value="item-2" trigger-text="Section 2">
              <span slot="content">Content 2</span>
            </empty-tortilla-accordion-item>
          </empty-tortilla-accordion>
        `,
      });
      await (page.root as any).openAll();
      await page.waitForChanges();
      const items = page.root!.querySelectorAll<any>('empty-tortilla-accordion-item');
      items.forEach((item) => {
        expect(item.open).toBe(true);
      });
    });

    it('closeAll() closes all open items', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `
          <empty-tortilla-accordion multiple>
            <empty-tortilla-accordion-item value="item-1" trigger-text="Section 1">
              <span slot="content">Content 1</span>
            </empty-tortilla-accordion-item>
            <empty-tortilla-accordion-item value="item-2" trigger-text="Section 2">
              <span slot="content">Content 2</span>
            </empty-tortilla-accordion-item>
          </empty-tortilla-accordion>
        `,
      });
      await (page.root as any).openAll();
      await page.waitForChanges();
      await (page.root as any).closeAll();
      await page.waitForChanges();
      const items = page.root!.querySelectorAll<any>('empty-tortilla-accordion-item');
      items.forEach((item) => {
        expect(item.open).toBe(false);
      });
    });
  });

  describe('maxOpen', () => {
    const THREE_ITEM_ACCORDION = `
      <empty-tortilla-accordion multiple max-open="2">
        <empty-tortilla-accordion-item value="item-1" trigger-text="Section 1">
          <span slot="content">Content 1</span>
        </empty-tortilla-accordion-item>
        <empty-tortilla-accordion-item value="item-2" trigger-text="Section 2">
          <span slot="content">Content 2</span>
        </empty-tortilla-accordion-item>
        <empty-tortilla-accordion-item value="item-3" trigger-text="Section 3">
          <span slot="content">Content 3</span>
        </empty-tortilla-accordion-item>
      </empty-tortilla-accordion>
    `;

    it('defaults to unlimited (Infinity) when unset — even though newSpecPage() clobbers the raw class-field default to undefined, the inline fallback at point-of-use keeps behavior correct', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `
          <empty-tortilla-accordion multiple>
            <empty-tortilla-accordion-item value="item-1" trigger-text="Section 1">
              <span slot="content">Content 1</span>
            </empty-tortilla-accordion-item>
            <empty-tortilla-accordion-item value="item-2" trigger-text="Section 2">
              <span slot="content">Content 2</span>
            </empty-tortilla-accordion-item>
            <empty-tortilla-accordion-item value="item-3" trigger-text="Section 3">
              <span slot="content">Content 3</span>
            </empty-tortilla-accordion-item>
          </empty-tortilla-accordion>
        `,
      });
      const triggers = page.root!.querySelectorAll<HTMLButtonElement>('[data-part="trigger"]');
      const items = page.root!.querySelectorAll<any>('empty-tortilla-accordion-item');
      triggers[0].click();
      await page.waitForChanges();
      triggers[1].click();
      await page.waitForChanges();
      triggers[2].click();
      await page.waitForChanges();
      // All 3 stay open — no cap by default.
      items.forEach((item) => expect(item.open).toBe(true));
    });

    it('opening beyond the cap evicts the oldest-opened item (FIFO)', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: THREE_ITEM_ACCORDION });
      const triggers = page.root!.querySelectorAll<HTMLButtonElement>('[data-part="trigger"]');
      const items = page.root!.querySelectorAll<any>('empty-tortilla-accordion-item');

      triggers[0].click();
      await page.waitForChanges();
      triggers[1].click();
      await page.waitForChanges();
      // At the cap (2 open): item-1 and item-2.
      expect(items[0].open).toBe(true);
      expect(items[1].open).toBe(true);
      expect(items[2].open).toBe(false);

      triggers[2].click();
      await page.waitForChanges();
      // item-1 (oldest) evicted to make room for item-3; item-2 stays.
      expect(items[0].open).toBe(false);
      expect(items[1].open).toBe(true);
      expect(items[2].open).toBe(true);
    });

    it('toggling an already-open item closes it without triggering eviction', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: THREE_ITEM_ACCORDION });
      const triggers = page.root!.querySelectorAll<HTMLButtonElement>('[data-part="trigger"]');
      const items = page.root!.querySelectorAll<any>('empty-tortilla-accordion-item');

      triggers[0].click();
      await page.waitForChanges();
      triggers[1].click();
      await page.waitForChanges();
      triggers[1].click(); // close item-2 again — should not evict item-1
      await page.waitForChanges();

      expect(items[0].open).toBe(true);
      expect(items[1].open).toBe(false);
    });

    it('openAll() opens only the first maxOpen items, not literally all', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: THREE_ITEM_ACCORDION });
      await (page.root as any).openAll();
      await page.waitForChanges();
      const items = page.root!.querySelectorAll<any>('empty-tortilla-accordion-item');
      expect(items[0].open).toBe(true);
      expect(items[1].open).toBe(true);
      expect(items[2].open).toBe(false);
    });

    it('has no effect when multiple is false (already capped at 1)', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `
          <empty-tortilla-accordion max-open="2">
            <empty-tortilla-accordion-item value="item-1" trigger-text="Section 1">
              <span slot="content">Content 1</span>
            </empty-tortilla-accordion-item>
            <empty-tortilla-accordion-item value="item-2" trigger-text="Section 2">
              <span slot="content">Content 2</span>
            </empty-tortilla-accordion-item>
          </empty-tortilla-accordion>
        `,
      });
      const triggers = page.root!.querySelectorAll<HTMLButtonElement>('[data-part="trigger"]');
      const items = page.root!.querySelectorAll<any>('empty-tortilla-accordion-item');
      triggers[0].click();
      await page.waitForChanges();
      triggers[1].click();
      await page.waitForChanges();
      expect(items[0].open).toBe(false);
      expect(items[1].open).toBe(true);
    });

    it('treats an explicit 0 as unlimited, not a literal cap of zero', async () => {
      // Real Storybook Controls behavior: clicking "Set number" on a control
      // whose arg is undefined initializes it to 0, not to the prop's actual
      // documented default — this must not collapse every open item to none.
      const attrOnlyPage = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-accordion multiple max-open="0"></empty-tortilla-accordion>`,
      });
      expect((attrOnlyPage.root as any).maxOpen).toBe(0);

      const html = `
        <empty-tortilla-accordion multiple max-open="0">
          <empty-tortilla-accordion-item value="item-1" trigger-text="Section 1">
            <span slot="content">Content 1</span>
          </empty-tortilla-accordion-item>
          <empty-tortilla-accordion-item value="item-2" trigger-text="Section 2">
            <span slot="content">Content 2</span>
          </empty-tortilla-accordion-item>
        </empty-tortilla-accordion>
      `;
      const page = await newSpecPage({ components: COMPONENTS, html });
      const triggers = page.root!.querySelectorAll<HTMLButtonElement>('[data-part="trigger"]');
      const items = page.root!.querySelectorAll<any>('empty-tortilla-accordion-item');
      triggers[0].click();
      await page.waitForChanges();
      triggers[1].click();
      await page.waitForChanges();
      expect(items[0].open).toBe(true);
      expect(items[1].open).toBe(true);
    });

    it('treats NaN (e.g. an emptied Storybook number control) as unlimited', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `
          <empty-tortilla-accordion multiple>
            <empty-tortilla-accordion-item value="item-1" trigger-text="Section 1">
              <span slot="content">Content 1</span>
            </empty-tortilla-accordion-item>
            <empty-tortilla-accordion-item value="item-2" trigger-text="Section 2">
              <span slot="content">Content 2</span>
            </empty-tortilla-accordion-item>
          </empty-tortilla-accordion>
        `,
      });
      (page.root as unknown as { maxOpen: number }).maxOpen = NaN;
      await page.waitForChanges();

      const triggers = page.root!.querySelectorAll<HTMLButtonElement>('[data-part="trigger"]');
      const items = page.root!.querySelectorAll<any>('empty-tortilla-accordion-item');
      triggers[0].click();
      await page.waitForChanges();
      triggers[1].click();
      await page.waitForChanges();
      expect(items[0].open).toBe(true);
      expect(items[1].open).toBe(true);
    });

    it('treats a negative maxOpen as unlimited', async () => {
      const html = `
        <empty-tortilla-accordion multiple max-open="-1">
          <empty-tortilla-accordion-item value="item-1" trigger-text="Section 1">
            <span slot="content">Content 1</span>
          </empty-tortilla-accordion-item>
          <empty-tortilla-accordion-item value="item-2" trigger-text="Section 2">
            <span slot="content">Content 2</span>
          </empty-tortilla-accordion-item>
        </empty-tortilla-accordion>
      `;
      const page = await newSpecPage({ components: COMPONENTS, html });
      const triggers = page.root!.querySelectorAll<HTMLButtonElement>('[data-part="trigger"]');
      const items = page.root!.querySelectorAll<any>('empty-tortilla-accordion-item');
      triggers[0].click();
      await page.waitForChanges();
      triggers[1].click();
      await page.waitForChanges();
      expect(items[0].open).toBe(true);
      expect(items[1].open).toBe(true);
    });
  });

  describe('live prop changes (@Watch on multiple/maxOpen)', () => {
    const THREE_ITEM_MULTIPLE = `
      <empty-tortilla-accordion multiple>
        <empty-tortilla-accordion-item value="item-1" trigger-text="Section 1">
          <span slot="content">Content 1</span>
        </empty-tortilla-accordion-item>
        <empty-tortilla-accordion-item value="item-2" trigger-text="Section 2">
          <span slot="content">Content 2</span>
        </empty-tortilla-accordion-item>
        <empty-tortilla-accordion-item value="item-3" trigger-text="Section 3">
          <span slot="content">Content 3</span>
        </empty-tortilla-accordion-item>
      </empty-tortilla-accordion>
    `;

    it('flipping multiple to false immediately closes all but the most-recently-opened item', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: THREE_ITEM_MULTIPLE });
      const triggers = page.root!.querySelectorAll<HTMLButtonElement>('[data-part="trigger"]');
      const items = page.root!.querySelectorAll<any>('empty-tortilla-accordion-item');

      triggers[0].click();
      await page.waitForChanges();
      triggers[1].click();
      await page.waitForChanges();
      triggers[2].click();
      await page.waitForChanges();
      expect(items[0].open && items[1].open && items[2].open).toBe(true);

      (page.root as any).multiple = false;
      await page.waitForChanges();

      const openCount = [...items].filter((item) => item.open).length;
      expect(openCount).toBe(1);
      // The most recently opened (item-3) is the one that survives.
      expect(items[2].open).toBe(true);
    });

    it('flipping multiple to false with 0 or 1 item open is a no-op', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: THREE_ITEM_MULTIPLE });
      const triggers = page.root!.querySelectorAll<HTMLButtonElement>('[data-part="trigger"]');
      const items = page.root!.querySelectorAll<any>('empty-tortilla-accordion-item');

      triggers[0].click();
      await page.waitForChanges();

      (page.root as any).multiple = false;
      await page.waitForChanges();

      expect(items[0].open).toBe(true);
    });

    it('lowering maxOpen live evicts the oldest items down to the new cap', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: THREE_ITEM_MULTIPLE });
      const triggers = page.root!.querySelectorAll<HTMLButtonElement>('[data-part="trigger"]');
      const items = page.root!.querySelectorAll<any>('empty-tortilla-accordion-item');

      triggers[0].click();
      await page.waitForChanges();
      triggers[1].click();
      await page.waitForChanges();
      triggers[2].click();
      await page.waitForChanges();
      expect(items[0].open && items[1].open && items[2].open).toBe(true);

      (page.root as any).maxOpen = 1;
      await page.waitForChanges();

      const openCount = [...items].filter((item) => item.open).length;
      expect(openCount).toBe(1);
      // The most recently opened (item-3) is the one that survives (oldest evicted first).
      expect(items[2].open).toBe(true);
    });

    it('raising maxOpen live does not open anything new', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: THREE_ITEM_MULTIPLE });
      const triggers = page.root!.querySelectorAll<HTMLButtonElement>('[data-part="trigger"]');
      const items = page.root!.querySelectorAll<any>('empty-tortilla-accordion-item');

      triggers[0].click();
      await page.waitForChanges();

      (page.root as any).maxOpen = 5;
      await page.waitForChanges();

      expect(items[0].open).toBe(true);
      expect(items[1].open).toBe(false);
      expect(items[2].open).toBe(false);
    });
  });

  describe('hiddenUntilFound', () => {
    let restore: () => void;
    beforeEach(() => (restore = withUntilFound()));
    afterEach(() => restore());

    it('passes until-found to every item and opens the item a match lands in', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: ACCORDION_HTML.replace(
          '<empty-tortilla-accordion>',
          '<empty-tortilla-accordion hidden-until-found>',
        ),
      });
      await page.waitForChanges();
      const contents = page.root!.querySelectorAll<HTMLElement>('[data-part="content"]');
      expect(contents[0].getAttribute('hidden')).toBe('until-found');
      expect(contents[1].getAttribute('hidden')).toBe('until-found');
      contents[1].removeAttribute('hidden');
      contents[1].dispatchEvent(new Event('beforematch', { bubbles: true }));
      await page.waitForChanges();
      const triggers = page.root!.querySelectorAll('[data-part="trigger"]');
      expect(triggers[1].getAttribute('aria-expanded')).toBe('true');
      expect(triggers[0].getAttribute('aria-expanded')).toBe('false');
      expect(contents[1].hasAttribute('hidden')).toBe(false);
    });
  });

  describe('syncHash', () => {
    it('opens the item named by the fragment on load, over defaultValue', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        url: 'http://testing.stenciljs.com/#item-2',
        html: ACCORDION_HTML.replace(
          '<empty-tortilla-accordion>',
          '<empty-tortilla-accordion sync-hash default-value="item-1">',
        ),
      });
      await page.waitForChanges();
      const triggers = page.root!.querySelectorAll('[data-part="trigger"]');
      expect(triggers[1].getAttribute('aria-expanded')).toBe('true');
      expect(triggers[0].getAttribute('aria-expanded')).toBe('false');
    });

    it('follows hashchange and writes the opened item to the fragment', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: ACCORDION_HTML.replace(
          '<empty-tortilla-accordion>',
          '<empty-tortilla-accordion sync-hash>',
        ),
      });
      const triggers = page.root!.querySelectorAll<HTMLElement>('[data-part="trigger"]');
      location.hash = '#item-1';
      window.dispatchEvent(new Event('hashchange'));
      await page.waitForChanges();
      expect(triggers[0].getAttribute('aria-expanded')).toBe('true');

      const replace = vi.spyOn(history, 'replaceState');
      triggers[1].click();
      await page.waitForChanges();
      expect(triggers[1].getAttribute('aria-expanded')).toBe('true');
      expect(replace).toHaveBeenCalledWith(history.state, '', expect.stringContaining('#item-2'));
      replace.mockRestore();
      location.hash = '';
    });

    it('ignores the fragment without sync-hash', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        url: 'http://testing.stenciljs.com/#item-2',
        html: ACCORDION_HTML,
      });
      await page.waitForChanges();
      const triggers = page.root!.querySelectorAll('[data-part="trigger"]');
      expect(triggers[1].getAttribute('aria-expanded')).toBe('false');
    });
  });

  describe('nested accordions', () => {
    const NESTED = `
      <empty-tortilla-accordion id="outer">
        <empty-tortilla-accordion-item value="o1" trigger-text="Outer 1">
          <div slot="content">
            <empty-tortilla-accordion id="inner">
              <empty-tortilla-accordion-item value="i1" trigger-text="Inner 1">
                <span slot="content">I1</span>
              </empty-tortilla-accordion-item>
              <empty-tortilla-accordion-item value="i2" trigger-text="Inner 2">
                <span slot="content">I2</span>
              </empty-tortilla-accordion-item>
            </empty-tortilla-accordion>
          </div>
        </empty-tortilla-accordion-item>
        <empty-tortilla-accordion-item value="o2" trigger-text="Outer 2">
          <span slot="content">O2</span>
        </empty-tortilla-accordion-item>
      </empty-tortilla-accordion>
    `;
    const item = (page: any, value: string) =>
      page.body.querySelector(`empty-tortilla-accordion-item[value="${value}"]`) as any;
    const trigger = (page: any, value: string) =>
      item(page, value).querySelector('[data-part="trigger"]') as HTMLButtonElement;

    it('toggling an inner item leaves the outer item that contains it open', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: NESTED });
      trigger(page, 'o1').click();
      await page.waitForChanges();
      trigger(page, 'i1').click();
      await page.waitForChanges();
      expect(item(page, 'o1').open).toBe(true);
      expect(item(page, 'i1').open).toBe(true);
    });

    it('opening another outer item does not write open on the inner items', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: NESTED });
      trigger(page, 'o1').click();
      await page.waitForChanges();
      trigger(page, 'i1').click();
      await page.waitForChanges();
      trigger(page, 'o2').click();
      await page.waitForChanges();
      expect(item(page, 'o1').open).toBe(false);
      expect(item(page, 'i1').open).toBe(true);
    });

    it('openAll() on the outer accordion opens only its own items', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: NESTED.replace(
          '<empty-tortilla-accordion id="outer">',
          '<empty-tortilla-accordion id="outer" multiple>',
        ),
      });
      await (page.body.querySelector('#outer') as any).openAll();
      await page.waitForChanges();
      expect(item(page, 'o1').open).toBe(true);
      expect(item(page, 'o2').open).toBe(true);
      expect(item(page, 'i1').open).toBeFalsy();
    });

    it("a nested accordion's emptyTortillaAccordionChange inside the content does not toggle the item", async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: ACCORDION_HTML });
      const items = page.root!.querySelectorAll<any>('empty-tortilla-accordion-item');
      const span = items[0].querySelector('[slot="content"]') as HTMLElement;
      const heard = vi.fn();
      page.body.addEventListener('emptyTortillaAccordionChange', heard);
      span.dispatchEvent(
        new CustomEvent('emptyTortillaAccordionChange', { bubbles: true, detail: true }),
      );
      await page.waitForChanges();
      expect(items[0].open).toBeFalsy();
      // The foreign event is not swallowed by the item either.
      expect(heard).toHaveBeenCalledTimes(1);
    });
  });

  describe('emptyTortillaAccordionChange', () => {
    it('reports the resulting open values, including an eviction by maxOpen', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: ACCORDION_HTML.replace(
          '<empty-tortilla-accordion>',
          '<empty-tortilla-accordion multiple max-open="1">',
        ),
      });
      const changes: string[][] = [];
      page.root!.addEventListener('emptyTortillaAccordionChange', (e: Event) => {
        if (e.target === page.root) changes.push((e as CustomEvent).detail);
      });
      const triggers = page.root!.querySelectorAll<HTMLButtonElement>('[data-part="trigger"]');
      triggers[0].click();
      await page.waitForChanges();
      triggers[1].click();
      await page.waitForChanges();
      triggers[1].click();
      await page.waitForChanges();
      expect(changes).toEqual([['item-1'], ['item-2'], []]);
    });

    it('fires for a find-in-page open and not for openAll()/closeAll()', async () => {
      const restore = withUntilFound();
      try {
        const page = await newSpecPage({
          components: COMPONENTS,
          html: ACCORDION_HTML.replace(
            '<empty-tortilla-accordion>',
            '<empty-tortilla-accordion hidden-until-found multiple>',
          ),
        });
        await page.waitForChanges();
        const heard = vi.fn();
        page.root!.addEventListener('emptyTortillaAccordionChange', (e: Event) => {
          if (e.target === page.root) heard((e as CustomEvent).detail);
        });
        await (page.root as any).openAll();
        await (page.root as any).closeAll();
        await page.waitForChanges();
        expect(heard).not.toHaveBeenCalled();
        const contents = page.root!.querySelectorAll<HTMLElement>('[data-part="content"]');
        contents[1].removeAttribute('hidden');
        contents[1].dispatchEvent(new Event('beforematch', { bubbles: true }));
        await page.waitForChanges();
        expect(heard).toHaveBeenCalledWith(['item-2']);
      } finally {
        restore();
      }
    });

    it('stops the internal item event at the accordion', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: ACCORDION_HTML });
      const heard = vi.fn();
      page.body.addEventListener('emptyTortillaAccordionItemTrigger', heard);
      page.root!.querySelector<HTMLButtonElement>('[data-part="trigger"]')!.click();
      await page.waitForChanges();
      expect(heard).not.toHaveBeenCalled();
    });
  });

  describe('headingLevel', () => {
    it('wraps each trigger in role=heading with the accordion level', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: ACCORDION_HTML.replace(
          '<empty-tortilla-accordion>',
          '<empty-tortilla-accordion heading-level="3">',
        ),
      });
      await page.waitForChanges();
      const headings = page.root!.querySelectorAll('[data-part="heading"]');
      expect(headings).toHaveLength(2);
      headings.forEach((h) => {
        expect(h.getAttribute('role')).toBe('heading');
        expect(h.getAttribute('aria-level')).toBe('3');
        expect(h.firstElementChild!.matches('button[data-part="trigger"]')).toBe(true);
      });
    });

    it('an item takes its own level when the accordion sets none; no level renders no wrapper', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `
          <empty-tortilla-accordion>
            <empty-tortilla-accordion-item value="a" trigger-text="A" heading-level="4">
              <span slot="content">A</span>
            </empty-tortilla-accordion-item>
            <empty-tortilla-accordion-item value="b" trigger-text="B">
              <span slot="content">B</span>
            </empty-tortilla-accordion-item>
          </empty-tortilla-accordion>`,
      });
      const items = page.root!.querySelectorAll('empty-tortilla-accordion-item');
      expect(items[0].querySelector('[role="heading"]')!.getAttribute('aria-level')).toBe('4');
      expect(items[1].querySelector('[role="heading"]')).toBeNull();
    });

    it('passes axe with heading levels set', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: ACCORDION_HTML.replace(
          '<empty-tortilla-accordion>',
          '<empty-tortilla-accordion heading-level="2">',
        ),
      });
      await page.waitForChanges();
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });
  });
});
