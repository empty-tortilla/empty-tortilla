import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaPagination } from './pagination';

const COMPONENTS = [EmptyTortillaPagination];

describe('empty-tortilla-pagination', () => {
  describe('rendering', () => {
    it('renders a nav element', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-pagination page="1" total-pages="10"></empty-tortilla-pagination>`,
      });
      expect(page.root!.querySelector('nav')).not.toBeNull();
    });

    it('renders a nav selectable by component name', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-pagination page="1" total-pages="10"></empty-tortilla-pagination>`,
      });
      expect(
        page.root!.querySelector('nav[data-empty-tortilla-component-name="pagination"]'),
      ).not.toBeNull();
    });

    it('renders data-part="list" on ul', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-pagination page="1" total-pages="10"></empty-tortilla-pagination>`,
      });
      expect(page.root!.querySelector('ul[data-part="list"]')).not.toBeNull();
    });

    it('renders prev and next buttons', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-pagination page="5" total-pages="10"></empty-tortilla-pagination>`,
      });
      expect(page.root!.querySelector('[data-part="previous-button"]')).not.toBeNull();
      expect(page.root!.querySelector('[data-part="next-button"]')).not.toBeNull();
    });

    it('applies outerClass', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-pagination page="1" total-pages="10" outer-class="my-nav"></empty-tortilla-pagination>`,
      });
      expect(page.root!.querySelector('nav')!.classList.contains('my-nav')).toBe(true);
    });

    it('applies listClass', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-pagination page="1" total-pages="10" list-class="my-list"></empty-tortilla-pagination>`,
      });
      expect(page.root!.querySelector('ul')!.classList.contains('my-list')).toBe(true);
    });
  });

  describe('page range calculation', () => {
    it('shows all pages when total is small (5 pages)', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-pagination page="3" total-pages="5"></empty-tortilla-pagination>`,
      });
      const pageButtons = page.root!.querySelectorAll('[data-part="page-button"]');
      expect(pageButtons.length).toBe(5);
      const ellipses = page.root!.querySelectorAll('[data-part="ellipsis"]');
      expect(ellipses.length).toBe(0);
    });

    it('shows ellipsis in the middle (page=5, total=10)', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-pagination page="5" total-pages="10"></empty-tortilla-pagination>`,
      });
      const pageButtons = page.root!.querySelectorAll('[data-part="page-button"]');
      // Should show: 1, ..., 4, 5, 6, ..., 10
      expect(pageButtons.length).toBe(5); // 1, 4, 5, 6, 10
      const ellipses = page.root!.querySelectorAll('[data-part="ellipsis"]');
      expect(ellipses.length).toBe(2);
    });

    it('shows left ellipsis only (page=9, total=10)', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-pagination page="9" total-pages="10"></empty-tortilla-pagination>`,
      });
      const ellipses = page.root!.querySelectorAll('[data-part="ellipsis"]');
      expect(ellipses.length).toBe(1);
    });

    it('shows right ellipsis only (page=2, total=10)', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-pagination page="2" total-pages="10"></empty-tortilla-pagination>`,
      });
      const ellipses = page.root!.querySelectorAll('[data-part="ellipsis"]');
      expect(ellipses.length).toBe(1);
    });

    it('respects siblingCount prop', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-pagination page="10" total-pages="20" sibling-count="2"></empty-tortilla-pagination>`,
      });
      const pageButtons = page.root!.querySelectorAll('[data-part="page-button"]');
      // Should show: 1, ..., 8, 9, 10, 11, 12, ..., 20
      expect(pageButtons.length).toBe(7); // 1, 8, 9, 10, 11, 12, 20
      const ellipses = page.root!.querySelectorAll('[data-part="ellipsis"]');
      expect(ellipses.length).toBe(2);
    });

    /** The slots as text: page numbers, and `…` for an ellipsis. */
    const slots = (root: HTMLElement) =>
      Array.from(root.querySelectorAll('[data-part="page-button"], [data-part="ellipsis"]')).map(
        (el) => (el.getAttribute('data-part') === 'ellipsis' ? '…' : el.textContent!.trim()),
      );

    it.each([
      [1, '1 2 3 4 5 … 10'],
      [4, '1 2 3 4 5 … 10'],
      [5, '1 … 4 5 6 … 10'],
      [7, '1 … 6 7 8 9 10'],
      [10, '1 … 6 7 8 9 10'],
    ])('near either end the window slides in, never shrinks (page %i of 10)', async (n, want) => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-pagination page="${n}" total-pages="10"></empty-tortilla-pagination>`,
      });
      expect(slots(page.root!).join(' ')).toBe(want);
    });

    it.each([
      [24, 0, true],
      [10, 1, true],
      [20, 2, true],
      [8, 1, true],
      [10, 1, false],
      [12, 0, false],
      [4, 4, false],
      [5, 1, true],
      [1, 1, true],
    ])(
      'keeps the same number of slots on every page (%i pages, siblingCount %i, showFirstLast %s)',
      async (total, siblings, firstLast) => {
        const page = await newSpecPage({
          components: COMPONENTS,
          html: `<empty-tortilla-pagination page="1" total-pages="${total}" sibling-count="${siblings}" show-first-last="${firstLast}"></empty-tortilla-pagination>`,
        });
        const el = page.root as HTMLElement & { page: number; showFirstLast: boolean };
        el.showFirstLast = firstLast;
        const expected = Math.min(total, siblings * 2 + 3 + (firstLast ? 2 : 0));
        for (let n = 1; n <= total; n++) {
          el.page = n;
          await page.waitForChanges();
          const shown = slots(page.root!);
          expect(shown).toHaveLength(expected);
          expect(shown).toContain(String(n));
          if (firstLast) {
            expect(shown[0]).toBe('1');
            expect(shown[shown.length - 1]).toBe(String(total));
          }
          // Numbers rise, and an ellipsis always stands for two pages or more.
          const numbers = shown.map((s) => (s === '…' ? NaN : Number(s)));
          numbers.forEach((num, i) => {
            if (Number.isNaN(num)) {
              const before = i > 0 ? numbers[i - 1] : 0;
              const after = i < numbers.length - 1 ? numbers[i + 1] : total + 1;
              expect(after - before).toBeGreaterThan(2);
            } else if (i > 0 && !Number.isNaN(numbers[i - 1])) {
              expect(num).toBe(numbers[i - 1] + 1);
            }
          });
        }
      },
    );
  });

  describe('states', () => {
    it('current page button has aria-current="page"', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-pagination page="3" total-pages="5"></empty-tortilla-pagination>`,
      });
      const activeBtn = page.root!.querySelector('[data-part="page-button"][aria-current="page"]');
      expect(activeBtn).not.toBeNull();
      expect(activeBtn!.textContent).toContain('3');
    });

    it('current page button has data-state="active"', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-pagination page="3" total-pages="5"></empty-tortilla-pagination>`,
      });
      const activeBtn = page.root!.querySelector('[data-part="page-button"][data-state="active"]');
      expect(activeBtn).not.toBeNull();
      expect(activeBtn!.textContent).toContain('3');
    });

    it('prev button is disabled on page 1', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-pagination page="1" total-pages="10"></empty-tortilla-pagination>`,
      });
      const prevBtn = page.root!.querySelector('[data-part="previous-button"]')!;
      expect(prevBtn.hasAttribute('disabled')).toBe(true);
      expect(prevBtn.getAttribute('data-state')).toBe('disabled');
    });

    it('next button is disabled on last page', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-pagination page="10" total-pages="10"></empty-tortilla-pagination>`,
      });
      const nextBtn = page.root!.querySelector('[data-part="next-button"]')!;
      expect(nextBtn.hasAttribute('disabled')).toBe(true);
      expect(nextBtn.getAttribute('data-state')).toBe('disabled');
    });

    it('prev and next buttons are enabled in the middle', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-pagination page="5" total-pages="10"></empty-tortilla-pagination>`,
      });
      const prevBtn = page.root!.querySelector('[data-part="previous-button"]')!;
      const nextBtn = page.root!.querySelector('[data-part="next-button"]')!;
      expect(prevBtn.hasAttribute('disabled')).toBe(false);
      expect(nextBtn.hasAttribute('disabled')).toBe(false);
    });
  });

  describe('ARIA', () => {
    it('nav has aria-label="Pagination"', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-pagination page="1" total-pages="10"></empty-tortilla-pagination>`,
      });
      expect(page.root!.querySelector('nav')!.getAttribute('aria-label')).toBe('Pagination');
    });

    it('page buttons have aria-label="Page N"', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-pagination page="1" total-pages="3"></empty-tortilla-pagination>`,
      });
      const pageButtons = page.root!.querySelectorAll('[data-part="page-button"]');
      pageButtons.forEach((btn, i) => {
        expect(btn.getAttribute('aria-label')).toBe(`Page ${i + 1}`);
      });
    });

    it('prev button has aria-label', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-pagination page="5" total-pages="10"></empty-tortilla-pagination>`,
      });
      const prevBtn = page.root!.querySelector('[data-part="previous-button"]');
      expect(prevBtn!.getAttribute('aria-label')).toBe('Previous page');
    });

    it('next button has aria-label', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-pagination page="5" total-pages="10"></empty-tortilla-pagination>`,
      });
      const nextBtn = page.root!.querySelector('[data-part="next-button"]');
      expect(nextBtn!.getAttribute('aria-label')).toBe('Next page');
    });

    it('ellipsis has aria-hidden="true"', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-pagination page="5" total-pages="10"></empty-tortilla-pagination>`,
      });
      const ellipses = page.root!.querySelectorAll('[data-part="ellipsis"]');
      ellipses.forEach((el) => {
        expect(el.getAttribute('aria-hidden')).toBe('true');
      });
    });

    it('custom previousLabel and nextLabel', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-pagination page="5" total-pages="10" previous-label="Go back" next-label="Go forward"></empty-tortilla-pagination>`,
      });
      expect(
        page.root!.querySelector('[data-part="previous-button"]')!.getAttribute('aria-label'),
      ).toBe('Go back');
      expect(
        page.root!.querySelector('[data-part="next-button"]')!.getAttribute('aria-label'),
      ).toBe('Go forward');
    });
  });

  describe('accessibility', () => {
    it('passes axe — middle page', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-pagination page="5" total-pages="10"></empty-tortilla-pagination>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe — first page', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-pagination page="1" total-pages="10"></empty-tortilla-pagination>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe — last page', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-pagination page="10" total-pages="10"></empty-tortilla-pagination>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe — few pages (no ellipsis)', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-pagination page="3" total-pages="5"></empty-tortilla-pagination>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });
  });

  const norm = (t: string | null | undefined) => (t ?? '').replace(/\s/g, ' ');
  describe('number formatting', () => {
    it('shows and names page numbers in the locale digits', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaPagination],
        html: `<empty-tortilla-pagination page="2" total-pages="5" locale="ar-EG"></empty-tortilla-pagination>`,
      });
      const btn = page.root!.querySelector(
        '[data-part="page-button"][aria-label="Page ٣"], [aria-label="Page ٣"]',
      );
      expect(btn).not.toBeNull();
      expect(norm(btn!.textContent)).toBe('٣');
    });
  });

  describe('value model', () => {
    const current = (page: any) =>
      page.root!.querySelector('[aria-current="page"]')!.textContent!.trim();

    it('a click writes page and fires the bare number', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-pagination default-page="3" total-pages="10"></empty-tortilla-pagination>`,
      });
      const events: unknown[] = [];
      page.root!.addEventListener('emptyTortillaPaginationChange', (e) =>
        events.push((e as CustomEvent).detail),
      );
      page.root!.querySelector<HTMLButtonElement>('[data-part="next-button"]')!.click();
      await page.waitForChanges();
      expect(events).toEqual([4]);
      expect((page.root as any).page).toBe(4);
      expect(current(page)).toBe('4');
    });

    it('a prevented Change keeps the current page', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-pagination page="3" total-pages="10"></empty-tortilla-pagination>`,
      });
      page.root!.addEventListener('emptyTortillaPaginationChange', (e) => e.preventDefault());
      page.root!.querySelector<HTMLButtonElement>('[data-part="next-button"]')!.click();
      await page.waitForChanges();
      expect((page.root as any).page).toBe(3);
      expect(current(page)).toBe('3');
    });

    it('takes the page language when locale is unset, and numberFormat as JSON', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<div lang="ar-EG"><empty-tortilla-pagination page="3" total-pages="5" number-format='{"useGrouping":false}'></empty-tortilla-pagination></div>`,
      });
      const btn = page.body.querySelector('[aria-current="page"]')!;
      expect(btn.textContent!.trim()).toBe('٣');
    });
  });
});
