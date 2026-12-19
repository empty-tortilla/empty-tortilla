import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaBreadcrumb } from './breadcrumb';
import { EmptyTortillaBreadcrumbItem } from './breadcrumb-item';
import { EmptyTortillaDropdownMenu } from '../../overlay/dropdown-menu/dropdown-menu';
import { EmptyTortillaPopover } from '../../overlay/popover/popover';
import { EmptyTortillaMenu } from '../../navigation/menu/menu';
import { EmptyTortillaMenuItem } from '../../navigation/menu/menu-item';

const COMPONENTS = [
  EmptyTortillaBreadcrumb,
  EmptyTortillaBreadcrumbItem,
  EmptyTortillaDropdownMenu,
  EmptyTortillaPopover,
  EmptyTortillaMenu,
  EmptyTortillaMenuItem,
];

const BREADCRUMB_HTML = `
  <empty-tortilla-breadcrumb>
    <empty-tortilla-breadcrumb-item href="/">Home</empty-tortilla-breadcrumb-item>
    <empty-tortilla-breadcrumb-item href="/products">Products</empty-tortilla-breadcrumb-item>
    <empty-tortilla-breadcrumb-item current>Widget</empty-tortilla-breadcrumb-item>
  </empty-tortilla-breadcrumb>
`;

describe('empty-tortilla-breadcrumb', () => {
  describe('rendering', () => {
    it('renders a nav element', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BREADCRUMB_HTML });
      expect(page.root!.querySelector('nav')).not.toBeNull();
    });

    it('renders a list container with role="list"', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BREADCRUMB_HTML });
      expect(page.root!.querySelector('[role="list"]')).not.toBeNull();
    });

    it('renders list items', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BREADCRUMB_HTML });
      await page.waitForChanges();
      const items = page.root!.querySelectorAll('empty-tortilla-breadcrumb-item');
      expect(items.length).toBe(3);
    });

    it('root nav is selectable by component name', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BREADCRUMB_HTML });
      expect(
        page.root!.querySelector('nav[data-empty-tortilla-component-name="breadcrumb"]'),
      ).not.toBeNull();
    });

    it('data-part="list" on list container', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BREADCRUMB_HTML });
      expect(page.root!.querySelector('[data-part="list"]')).not.toBeNull();
    });

    it('applies outerClass', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-breadcrumb outer-class="my-nav"><empty-tortilla-breadcrumb-item label="Home"></empty-tortilla-breadcrumb-item></empty-tortilla-breadcrumb>`,
      });
      expect(page.root!.querySelector('nav')!.classList.contains('my-nav')).toBe(true);
    });

    it('applies listClass', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-breadcrumb list-class="my-list"><empty-tortilla-breadcrumb-item label="Home"></empty-tortilla-breadcrumb-item></empty-tortilla-breadcrumb>`,
      });
      expect(page.root!.querySelector('[data-part="list"]')!.classList.contains('my-list')).toBe(
        true,
      );
    });
  });

  describe('ARIA', () => {
    it('nav has aria-label="Breadcrumb" by default', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BREADCRUMB_HTML });
      expect(page.root!.querySelector('nav')!.getAttribute('aria-label')).toBe('Breadcrumb');
    });

    it('custom aria-label', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-breadcrumb aria-label="Navigation"><empty-tortilla-breadcrumb-item label="Home"></empty-tortilla-breadcrumb-item></empty-tortilla-breadcrumb>`,
      });
      expect(page.root!.querySelector('nav')!.getAttribute('aria-label')).toBe('Navigation');
    });

    // `ariaLabel` is `string | null`, as lib.dom types it: neither `null` nor an empty string
    // leaves the landmark unnamed.
    it('falls back to "Breadcrumb" when ariaLabel is set to null or an empty string', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BREADCRUMB_HTML });
      const host = page.root as HTMLEmptyTortillaBreadcrumbElement;
      for (const empty of [null, '']) {
        host.ariaLabel = 'Trail';
        await page.waitForChanges();
        expect(host.querySelector('nav')!.getAttribute('aria-label')).toBe('Trail');
        host.ariaLabel = empty;
        await page.waitForChanges();
        expect(host.querySelector('nav')!.getAttribute('aria-label')).toBe('Breadcrumb');
      }
    });

    it('current item has aria-current="page"', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BREADCRUMB_HTML });
      const currentItem = page.root!.querySelector('empty-tortilla-breadcrumb-item[current]');
      const span = currentItem!.querySelector('[aria-current="page"]');
      expect(span).not.toBeNull();
    });

    it('non-current items do not have aria-current', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BREADCRUMB_HTML });
      const items = page.root!.querySelectorAll('empty-tortilla-breadcrumb-item:not([current])');
      items.forEach((item) => {
        const ariaCurrent = item.querySelector('[aria-current]');
        expect(ariaCurrent).toBeNull();
      });
    });
  });

  describe('breadcrumb-item rendering', () => {
    it('renders an anchor when href is provided', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BREADCRUMB_HTML });
      const firstItem = page.root!.querySelector('empty-tortilla-breadcrumb-item[href="/"]');
      expect(firstItem!.querySelector('a')).not.toBeNull();
    });

    it('renders a span when current is true (even with href)', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `
          <empty-tortilla-breadcrumb>
            <empty-tortilla-breadcrumb-item href="/test" current>Current</empty-tortilla-breadcrumb-item>
          </empty-tortilla-breadcrumb>
        `,
      });
      const item = page.root!.querySelector('empty-tortilla-breadcrumb-item');
      expect(item!.querySelector('a')).toBeNull();
      expect(item!.querySelector('span[data-part="link"]')).not.toBeNull();
    });

    it('renders a span when no href is provided', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `
          <empty-tortilla-breadcrumb>
            <empty-tortilla-breadcrumb-item label="Text only"></empty-tortilla-breadcrumb-item>
          </empty-tortilla-breadcrumb>
        `,
      });
      const item = page.root!.querySelector('empty-tortilla-breadcrumb-item');
      expect(item!.querySelector('a')).toBeNull();
      expect(item!.querySelector('span[data-part="link"]')).not.toBeNull();
    });

    it('uses label prop as fallback', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `
          <empty-tortilla-breadcrumb>
            <empty-tortilla-breadcrumb-item label="Fallback"></empty-tortilla-breadcrumb-item>
          </empty-tortilla-breadcrumb>
        `,
      });
      const link = page.root!.querySelector('[data-part="link"]')!;
      expect(link.textContent).toContain('Fallback');
    });

    it('first item does not have a separator', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BREADCRUMB_HTML });
      await page.waitForChanges();
      const firstItem = page.root!.querySelector('empty-tortilla-breadcrumb-item');
      const separator = firstItem!.querySelector('[data-part="separator"]');
      expect(separator).toBeNull();
    });

    it('non-first items have a separator', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BREADCRUMB_HTML });
      await page.waitForChanges();
      const items = page.root!.querySelectorAll('empty-tortilla-breadcrumb-item');
      for (let i = 1; i < items.length; i++) {
        const separator = items[i].querySelector('[data-part="separator"]');
        expect(separator).not.toBeNull();
      }
    });

    it('separator has aria-hidden="true"', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BREADCRUMB_HTML });
      await page.waitForChanges();
      const separators = page.root!.querySelectorAll('[data-part="separator"]');
      separators.forEach((sep) => {
        expect(sep.getAttribute('aria-hidden')).toBe('true');
      });
    });

    it('applies itemClass props', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `
          <empty-tortilla-breadcrumb>
            <empty-tortilla-breadcrumb-item outer-class="my-item" link-class="my-link" separator-class="my-sep" href="/test">Test</empty-tortilla-breadcrumb-item>
          </empty-tortilla-breadcrumb>
        `,
      });
      await page.waitForChanges();
      const item = page.root!.querySelector('empty-tortilla-breadcrumb-item');
      expect(item!.classList.contains('my-item')).toBe(true);
      expect(item!.querySelector('[data-part="link"]')!.classList.contains('my-link')).toBe(true);
    });

    it('outerClass adds and removes its own tokens, never the host’s other classes', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `
          <empty-tortilla-breadcrumb>
            <empty-tortilla-breadcrumb-item class="keep" outer-class="a b" href="/">Home</empty-tortilla-breadcrumb-item>
          </empty-tortilla-breadcrumb>
        `,
      });
      await page.waitForChanges();
      const item = page.root!.querySelector('empty-tortilla-breadcrumb-item') as any;
      // mock-doc's classList is not iterable; the attribute is the same list.
      const classes = () => (item.getAttribute('class') ?? '').split(/\s+/).filter(Boolean);
      expect(classes()).toEqual(expect.arrayContaining(['a', 'b', 'keep']));
      item.outerClass = 'b c';
      await page.waitForChanges();
      expect(classes()).toEqual(expect.arrayContaining(['b', 'c', 'keep']));
      expect(classes()).not.toContain('a');
      item.outerClass = undefined;
      await page.waitForChanges();
      expect(classes()).toContain('keep');
      expect(classes()).not.toContain('b');
      expect(classes()).not.toContain('c');
    });
  });

  describe('maxVisible', () => {
    const LONG_HTML = `
      <empty-tortilla-breadcrumb max-visible="3">
        <empty-tortilla-breadcrumb-item href="/" label="Home"></empty-tortilla-breadcrumb-item>
        <empty-tortilla-breadcrumb-item href="/a" label="A"></empty-tortilla-breadcrumb-item>
        <empty-tortilla-breadcrumb-item href="/b" label="B"></empty-tortilla-breadcrumb-item>
        <empty-tortilla-breadcrumb-item href="/c" label="C"></empty-tortilla-breadcrumb-item>
        <empty-tortilla-breadcrumb-item current label="Current"></empty-tortilla-breadcrumb-item>
      </empty-tortilla-breadcrumb>
    `;

    it('injects an overflow item when count > maxVisible', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: LONG_HTML });
      await page.waitForChanges();
      const overflowItem = page.root!.querySelector('[data-part="overflow-item"]');
      expect(overflowItem).not.toBeNull();
    });

    it('overflow trigger is a menu button with the overflow text', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: LONG_HTML });
      await page.waitForChanges();
      await page.waitForChanges();
      const btn = page.root!.querySelector(
        '[data-part="overflow"] [data-part="trigger-button"]',
      ) as HTMLElement;
      expect(btn).not.toBeNull();
      expect(btn.textContent).toBe('...');
      expect(btn.getAttribute('aria-haspopup')).toBe('menu');
      expect(btn.getAttribute('aria-label')).toBe('Show more breadcrumbs');
    });

    it('overflow menu is hidden by default', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: LONG_HTML });
      await page.waitForChanges();
      await page.waitForChanges();
      const panel = page.root!.querySelector('[data-part="overflow"] [data-part="panel"]')!;
      expect(panel.hasAttribute('hidden')).toBe(true);
    });

    it('no overflow when count <= maxVisible', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `
          <empty-tortilla-breadcrumb max-visible="5">
            <empty-tortilla-breadcrumb-item href="/" label="Home"></empty-tortilla-breadcrumb-item>
            <empty-tortilla-breadcrumb-item href="/a" label="A"></empty-tortilla-breadcrumb-item>
            <empty-tortilla-breadcrumb-item current label="Current"></empty-tortilla-breadcrumb-item>
          </empty-tortilla-breadcrumb>
        `,
      });
      await page.waitForChanges();
      const overflowItem = page.root!.querySelector('[data-part="overflow-item"]');
      expect(overflowItem).toBeNull();
    });

    it('maxVisible <= 0 collapses all items into dropdown', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `
          <empty-tortilla-breadcrumb max-visible="0">
            <empty-tortilla-breadcrumb-item href="/" label="Home"></empty-tortilla-breadcrumb-item>
            <empty-tortilla-breadcrumb-item current label="Current"></empty-tortilla-breadcrumb-item>
          </empty-tortilla-breadcrumb>
        `,
      });
      await page.waitForChanges();
      const overflowItem = page.root!.querySelector('[data-part="overflow-item"]');
      expect(overflowItem).not.toBeNull();
      // All items should be hidden
      const items = page.root!.querySelectorAll('empty-tortilla-breadcrumb-item');
      items.forEach((item) => expect(item.hasAttribute('hidden')).toBe(true));
    });

    it('collapsed items appear as links in the overflow menu', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: LONG_HTML });
      await page.waitForChanges();
      // maxVisible=3 with 5 items: left=1(Home), collapsed=[A,B,C], right=2(C, Current) — wait
      // actually: leftCount=floor(3/2)=1, rightCount=ceil(3/2)=2
      // left=[Home], right=[C, Current], collapsed=[A, B]
      // So overflow menu should have A and B
      await page.waitForChanges();
      const menuItems = page.root!.querySelectorAll(
        '[data-part="overflow"] empty-tortilla-menu-item',
      );
      expect(menuItems.length).toBe(2);
      // A crumb with an href becomes a real link inside the menu.
      expect(menuItems[0]!.querySelector('a[href="/a"]')).not.toBeNull();
    });

    it('overflow has separator when preceded by left items', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: LONG_HTML });
      await page.waitForChanges();
      const overflowItem = page.root!.querySelector('[data-part="overflow-item"]')!;
      const sep = overflowItem.querySelector('[data-part="separator"]');
      expect(sep).not.toBeNull();
    });

    it('overflow has no separator when it is the first element (maxVisible=1)', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `
          <empty-tortilla-breadcrumb max-visible="1">
            <empty-tortilla-breadcrumb-item href="/" label="Home"></empty-tortilla-breadcrumb-item>
            <empty-tortilla-breadcrumb-item href="/a" label="A"></empty-tortilla-breadcrumb-item>
            <empty-tortilla-breadcrumb-item current label="Current"></empty-tortilla-breadcrumb-item>
          </empty-tortilla-breadcrumb>
        `,
      });
      await page.waitForChanges();
      const overflowItem = page.root!.querySelector('[data-part="overflow-item"]')!;
      const sep = overflowItem.querySelector('[data-part="separator"]');
      expect(sep).toBeNull();
    });

    it('collapsed items carry hidden and inline display:none; raising maxVisible clears both', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: LONG_HTML });
      await page.waitForChanges();
      const items = Array.from(
        page.root!.querySelectorAll('empty-tortilla-breadcrumb-item'),
      ) as HTMLElement[];
      expect(items[1].hasAttribute('hidden')).toBe(true);
      expect(items[1].style.display).toBe('none');
      expect(items[0].style.display).toBe('');
      (page.root as any).maxVisible = 10;
      await page.waitForChanges();
      for (const item of items) {
        expect(item.hasAttribute('hidden')).toBe(false);
        expect(item.style.display).toBe('');
      }
    });

    it('updating twice with nothing changed keeps the same overflow item', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: LONG_HTML });
      await page.waitForChanges();
      const first = page.root!.querySelector('[data-part="overflow-item"]');
      (page.rootInstance as any).updateOverflow();
      (page.rootInstance as any).updateOverflow();
      expect(page.root!.querySelector('[data-part="overflow-item"]')).toBe(first);
    });

    it('the overflow parts take their class props, forwarded to the composed menu', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `
          <empty-tortilla-breadcrumb max-visible="2" overflow-item-class="oi" overflow-class="ow"
            overflow-trigger-class="ot" overflow-panel-class="op" overflow-menu-class="om"
            overflow-menu-item-class="omi">
            <empty-tortilla-breadcrumb-item href="/" label="Home"></empty-tortilla-breadcrumb-item>
            <empty-tortilla-breadcrumb-item href="/a" label="A"></empty-tortilla-breadcrumb-item>
            <empty-tortilla-breadcrumb-item href="/b" label="B"></empty-tortilla-breadcrumb-item>
            <empty-tortilla-breadcrumb-item current label="Current"></empty-tortilla-breadcrumb-item>
          </empty-tortilla-breadcrumb>
        `,
      });
      await page.waitForChanges();
      await page.waitForChanges();
      const li = page.root!.querySelector('[data-part="overflow-item"]')!;
      expect(li.classList.contains('oi')).toBe(true);
      expect(li.querySelector('[data-part="overflow"]')!.classList.contains('ow')).toBe(true);
      const menu = li.querySelector('empty-tortilla-dropdown-menu') as any;
      expect(menu.triggerClass).toBe('ot');
      expect(menu.panelClass).toBe('op');
      expect(menu.menuClass).toBe('om');
      expect(menu.itemClass).toBe('omi');
    });
  });

  describe('accessibility', () => {
    it('passes axe — default breadcrumb', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BREADCRUMB_HTML });
      await page.waitForChanges();
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe — single item', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `
          <empty-tortilla-breadcrumb>
            <empty-tortilla-breadcrumb-item current>Home</empty-tortilla-breadcrumb-item>
          </empty-tortilla-breadcrumb>
        `,
      });
      await page.waitForChanges();
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });
  });
});
