import { vi } from 'vitest';
import { newSpecPage, SpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaOverflowList } from './overflow-list';
import { EmptyTortillaDropdownMenu } from '../../overlay/dropdown-menu/dropdown-menu';
import { EmptyTortillaPopover } from '../../overlay/popover/popover';
import { EmptyTortillaMenu } from '../../navigation/menu/menu';
import { EmptyTortillaMenuItem } from '../../navigation/menu/menu-item';

const ITEMS = [
  '<button type="button" data-value="a">Alpha</button>',
  '<button type="button" data-value="b" data-label="Beta (β)">Beta</button>',
  '<a href="#c">Gamma</a>',
  '<button type="button" disabled>Delta</button>',
].join('');

async function mount(attrs = ''): Promise<SpecPage> {
  return newSpecPage({
    components: [
      EmptyTortillaOverflowList,
      EmptyTortillaDropdownMenu,
      EmptyTortillaPopover,
      EmptyTortillaMenu,
      EmptyTortillaMenuItem,
    ],
    html: `<empty-tortilla-overflow-list ${attrs}>${ITEMS}</empty-tortilla-overflow-list>`,
  });
}
const outer = (page: SpecPage) =>
  page.root!.querySelector<HTMLElement>('[data-empty-tortilla-component-name="overflow-list"]')!;
const items = (page: SpecPage) =>
  Array.from(page.root!.querySelector('[data-part="items"]')!.children).filter(
    (c) => !c.matches('empty-tortilla-dropdown-menu'),
  ) as HTMLElement[];

/** mock-doc has no layout; give the list a width and the items widths of their own. */
function size(page: SpecPage, listWidth: number, itemWidths: number[]) {
  const list = page.root!.querySelector<HTMLElement>('[data-part="list"]')!;
  Object.defineProperty(list, 'clientWidth', { value: listWidth, configurable: true });
  items(page).forEach((el, i) =>
    Object.defineProperty(el, 'offsetWidth', { value: itemWidths[i], configurable: true }),
  );
}

describe('empty-tortilla-overflow-list', () => {
  it('renders the items in a non-wrapping row and no menu while everything fits', async () => {
    const page = await mount();
    const list = page.root!.querySelector<HTMLElement>('[data-part="list"]')!;
    expect(list.style.flexWrap).toBe('nowrap');
    expect(items(page)).toHaveLength(4);
    size(page, 1000, [100, 100, 100, 100]);
    (page.rootInstance as any).measure();
    await page.waitForChanges();
    expect(outer(page).getAttribute('data-state')).toBe('fits');
    expect(page.root!.querySelector('[data-part="more"]')).toBeNull();
    expect(items(page).some((el) => el.hidden)).toBe(false);
  });

  it('folds the items that do not fit beside the trigger into a menu, from the end', async () => {
    const page = await mount('gap="10"');
    const change = vi.fn();
    page.root!.addEventListener('emptyTortillaOverflowListChange', change);
    // 4 × 100 + 3 × 10 = 430 > 300; the trigger stand-in is 48 + gap.
    size(page, 300, [100, 100, 100, 100]);
    (page.rootInstance as any).measure();
    await page.waitForChanges();
    expect(outer(page).getAttribute('data-state')).toBe('overflowing');
    const els = items(page);
    expect(els.map((e) => e.hidden)).toEqual([false, false, true, true]);
    expect(els[2].getAttribute('data-overflow')).toBe('true');
    expect(change.mock.calls[0][0].detail).toEqual({ hidden: 2 });
    const menuItems = Array.from(page.root!.querySelectorAll('empty-tortilla-menu-item'));
    expect(menuItems.map((m) => (m as any).value)).toEqual(['2', '3']);
    expect(menuItems.map((m) => m.textContent!.trim())).toEqual(['Gamma', 'Delta']);
    expect((menuItems[1] as any).disabled).toBe(true);
  });

  it('collapseFrom="start" folds from the beginning and minVisible keeps items in the row', async () => {
    const page = await mount('collapse-from="start" min-visible="3"');
    size(page, 120, [100, 100, 100, 100]);
    (page.rootInstance as any).measure();
    await page.waitForChanges();
    // Three must stay whatever the width; folding from the start hides the first one.
    expect(items(page).map((e) => e.hidden)).toEqual([true, false, false, false]);
  });

  it('data-value and data-label name the menu entries; choosing one clicks the item and reports it', async () => {
    const page = await mount();
    size(page, 150, [100, 100, 100, 100]);
    (page.rootInstance as any).measure();
    await page.waitForChanges();
    const els = items(page);
    expect(els.map((e) => e.hidden)).toEqual([false, true, true, true]);
    const menuItems = Array.from(page.root!.querySelectorAll('empty-tortilla-menu-item'));
    expect((menuItems[0] as any).value).toBe('b');
    expect(menuItems[0].textContent!.trim()).toBe('Beta (β)');
    const clicked = vi.fn();
    els[1].addEventListener('click', clicked);
    const select = vi.fn();
    page.root!.addEventListener('emptyTortillaOverflowListSelect', select);
    page
      .root!.querySelector('empty-tortilla-menu')!
      .dispatchEvent(
        new CustomEvent('emptyTortillaMenuSelect', { detail: { value: 'b' }, bubbles: true }),
      );
    await page.waitForChanges();
    expect(clicked).toHaveBeenCalledTimes(1);
    expect(select).toHaveBeenCalledTimes(1);
    expect(select.mock.calls[0][0].detail.index).toBe(1);
    expect(select.mock.calls[0][0].detail.element).toBe(els[1]);
  });

  it('applies class props and the labels', async () => {
    const page = await mount(
      'outer-class="o" list-class="l" more-label="Plus" menu-label="Hidden tools" trigger-class="t" menu-item-class="mi"',
    );
    size(page, 150, [100, 100, 100, 100]);
    (page.rootInstance as any).measure();
    await page.waitForChanges();
    expect(outer(page).classList.contains('o')).toBe(true);
    expect(page.root!.querySelector('[data-part="list"]')!.classList.contains('l')).toBe(true);
    const more = page.root!.querySelector('[data-part="more"]') as any;
    expect(more.label).toBe('Plus');
    expect(more.menuLabel).toBe('Hidden tools');
    expect(more.triggerButtonClass).toBe('t');
    expect(more.itemClass).toBe('mi');
  });

  it('passes axe while fitting and while overflowing', async () => {
    const page = await mount();
    expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
  });

  it('passes axe while overflowing', async () => {
    const page = await mount();
    size(page, 150, [100, 100, 100, 100]);
    (page.rootInstance as any).measure();
    await page.waitForChanges();
    expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
  });
});
