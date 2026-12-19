import { vi } from 'vitest';
import { newSpecPage, SpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaMasonry } from './masonry';

const ITEMS = `<article>A</article><article>B</article><article>C</article>`;

async function mount(attrs = ''): Promise<SpecPage> {
  return newSpecPage({
    components: [EmptyTortillaMasonry],
    html: `<empty-tortilla-masonry ${attrs}>${ITEMS}</empty-tortilla-masonry>`,
  });
}
const grid = (page: SpecPage) =>
  page.root!.querySelector<HTMLElement>('[data-empty-tortilla-component-name="masonry"]')!;

describe('empty-tortilla-masonry', () => {
  it('renders one CSS grid of auto-fill columns with a fine row unit and dense packing', async () => {
    const page = await mount();
    const g = grid(page);
    expect(g.style.display).toBe('grid');
    expect(g.style.gridTemplateColumns).toBe('repeat(auto-fill, minmax(min(240px, 100%), 1fr))');
    expect(g.style.gridAutoRows).toBe('8px');
    expect(g.style.gridAutoFlow).toBe('row dense');
    // The gap is between the columns only: under an item it is part of the item's span.
    expect(g.style.columnGap).toBe('16px');
    expect(g.style.rowGap).toBe('0px');
    expect(g.querySelectorAll('article')).toHaveLength(3);
  });

  it('columns, minColumnWidth, gap, rowUnit and dense shape the grid', async () => {
    const page = await mount('columns="3" gap="8" row-unit="4" dense="false"');
    const g = grid(page);
    expect(g.style.gridTemplateColumns).toBe('repeat(3, minmax(0, 1fr))');
    expect(g.style.gridAutoRows).toBe('4px');
    expect(g.style.gridAutoFlow).toBe('row');
    expect(g.style.columnGap).toBe('8px');
    const narrow = await mount('min-column-width="120"');
    expect(grid(narrow).style.gridTemplateColumns).toBe(
      'repeat(auto-fill, minmax(min(120px, 100%), 1fr))',
    );
  });

  it('gives every item a row span from its height (at least one row) and marks it', async () => {
    const page = await mount('row-unit="10" gap="10"');
    const items = Array.from(page.root!.querySelectorAll<HTMLElement>('article'));
    // mock-doc has no layout: every height is 0, so every span is the minimum of 1.
    (page.rootInstance as any).layout();
    for (const el of items) {
      expect(el.style.gridRowEnd).toBe('span 1');
      expect(el.getAttribute('data-masonry-span')).toBe('1');
    }
  });

  it('spans the height plus the gap in whole row units, the rows having no gap', async () => {
    const page = await mount('row-unit="8" gap="16"');
    const items = Array.from(page.root!.querySelectorAll<HTMLElement>('article'));
    // mock-doc lays nothing out: each item is given a height.
    [40, 100, 1].forEach((h, i) => {
      items[i].getBoundingClientRect = () => ({ height: h }) as DOMRect;
    });
    (page.rootInstance as any).layout();
    // ceil((h + 16) / 8): 56 / 8 = 7, 116 / 8 → 15, 17 / 8 → 3. Each span is then 56, 120 and
    // 24 px: 16, 20 and 23 px under the items, never less than the gap nor a row more.
    expect(items.map((el) => el.getAttribute('data-masonry-span'))).toEqual(['7', '15', '3']);
    expect(items.map((el) => el.style.gridRowEnd)).toEqual(['span 7', 'span 15', 'span 3']);
  });

  it('lays out in componentDidLoad, not a frame later', async () => {
    // Frames never come: only a layout run at load can give the items their spans.
    vi.stubGlobal('requestAnimationFrame', () => 0);
    const page = await mount('columns="2" gap="16" row-unit="8"');
    // Every item has its span as soon as the component has loaded: no height (mock-doc lays
    // nothing out) and the 16 px under it, two 8 px rows.
    for (const el of Array.from(page.root!.querySelectorAll<HTMLElement>('article'))) {
      expect(el.getAttribute('data-masonry-span')).toBe('2');
    }
    expect(grid(page).getAttribute('data-columns')).toBe('2');
    vi.unstubAllGlobals();
  });

  it('placement="round-robin" deals the items to the columns in turn, packed', async () => {
    const page = await mount('columns="2" placement="round-robin" dense="false"');
    (page.rootInstance as any).layout();
    const items = Array.from(page.root!.querySelectorAll<HTMLElement>('article'));
    expect(items.map((el) => el.style.gridColumnStart)).toEqual(['1', '2', '1']);
    expect(items.map((el) => el.getAttribute('data-masonry-column'))).toEqual(['1', '2', '1']);
    // Packed in its column whatever `dense` says.
    expect(grid(page).style.gridAutoFlow).toBe('row dense');
  });

  it('placement="shortest" (the default) leaves the columns to the grid', async () => {
    const page = await mount('columns="2" placement="round-robin"');
    (page.rootInstance as any).layout();
    page.root!.setAttribute('placement', 'shortest');
    await page.waitForChanges();
    (page.rootInstance as any).layout();
    for (const el of Array.from(page.root!.querySelectorAll<HTMLElement>('article'))) {
      expect(el.style.gridColumnStart).toBe('');
      expect(el.hasAttribute('data-masonry-column')).toBe(false);
    }
  });

  it("keeps an item's own column start (a wide card) unless it dealt that item", async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaMasonry],
      html: `<empty-tortilla-masonry columns="3"><article style="grid-column-start: span 2">W</article><article>B</article></empty-tortilla-masonry>`,
    });
    (page.rootInstance as any).layout();
    const [wide, plain] = Array.from(page.root!.querySelectorAll<HTMLElement>('article'));
    expect(wide.style.gridColumnStart).toBe('span 2');
    expect(plain.style.gridColumnStart).toBe('');
    // Dealt and then left to the grid again: the deal's own column is cleared.
    page.root!.setAttribute('placement', 'round-robin');
    await page.waitForChanges();
    (page.rootInstance as any).layout();
    expect(plain.style.gridColumnStart).toBe('2');
    page.root!.setAttribute('placement', 'shortest');
    await page.waitForChanges();
    (page.rootInstance as any).layout();
    expect(plain.style.gridColumnStart).toBe('');
    expect(plain.hasAttribute('data-masonry-column')).toBe(false);
  });

  it('applies the class prop and keeps the items in DOM order', async () => {
    const page = await mount('outer-class="wall"');
    expect(grid(page).classList.contains('wall')).toBe(true);
    expect(Array.from(grid(page).children).map((c) => c.textContent)).toEqual(['A', 'B', 'C']);
  });

  it('passes axe', async () => {
    const page = await mount();
    expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
  });
});
