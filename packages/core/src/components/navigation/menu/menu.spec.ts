import { vi } from 'vitest';
import { newSpecPage, type SpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaMenu } from './menu';
import { EmptyTortillaMenuItem } from './menu-item';

const COMPONENTS = [EmptyTortillaMenu, EmptyTortillaMenuItem];

const HTML = `
  <empty-tortilla-menu aria-label="Actions">
    <empty-tortilla-menu-item value="cut">Cut</empty-tortilla-menu-item>
    <empty-tortilla-menu-item value="copy">Copy</empty-tortilla-menu-item>
    <empty-tortilla-menu-item value="paste" disabled>Paste</empty-tortilla-menu-item>
    <empty-tortilla-menu-item value="delete">Delete</empty-tortilla-menu-item>
  </empty-tortilla-menu>
`;

const roots = (page: SpecPage) =>
  Array.from(
    page.root!.querySelectorAll<HTMLElement>('[data-empty-tortilla-component-name="menu-item"]'),
  );

describe('empty-tortilla-menu', () => {
  describe('rendering', () => {
    it('renders role="menu" with the accessible name and role="menuitem" children', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: HTML });
      const menu = page.root!.querySelector('[data-empty-tortilla-component-name="menu"]')!;
      expect(menu.getAttribute('role')).toBe('menu');
      expect(menu.getAttribute('aria-label')).toBe('Actions');
      expect(menu.getAttribute('data-orientation')).toBe('vertical');
      expect(menu.hasAttribute('aria-orientation')).toBe(false);
      expect(page.root!.querySelectorAll('[role="menuitem"]')).toHaveLength(4);
    });

    it('horizontal orientation sets aria-orientation', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-menu orientation="horizontal" aria-label="A"><empty-tortilla-menu-item value="a">A</empty-tortilla-menu-item></empty-tortilla-menu>`,
      });
      const menu = page.root!.querySelector('[data-empty-tortilla-component-name="menu"]')!;
      expect(menu.getAttribute('aria-orientation')).toBe('horizontal');
    });

    it('keeps one roving Tab stop: the first enabled item', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: HTML });
      expect(roots(page).map((el) => el.getAttribute('tabindex'))).toEqual(['0', '-1', '-1', '-1']);
    });

    it('a disabled item is aria-disabled and never the Tab stop', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-menu aria-label="A">
          <empty-tortilla-menu-item value="a" disabled>A</empty-tortilla-menu-item>
          <empty-tortilla-menu-item value="b">B</empty-tortilla-menu-item>
        </empty-tortilla-menu>`,
      });
      const [a, b] = roots(page);
      expect(a.getAttribute('aria-disabled')).toBe('true');
      expect(a.getAttribute('data-state')).toBe('disabled');
      expect(a.getAttribute('tabindex')).toBe('-1');
      expect(b.getAttribute('tabindex')).toBe('0');
    });

    it('itemClass is written onto every item', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-menu aria-label="A" item-class="row"><empty-tortilla-menu-item value="a">A</empty-tortilla-menu-item></empty-tortilla-menu>`,
      });
      expect(roots(page)[0].classList.contains('row')).toBe(true);
    });
  });

  describe('menu-item', () => {
    it('an href renders a real link', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-menu aria-label="A"><empty-tortilla-menu-item value="docs" href="/docs">Docs</empty-tortilla-menu-item></empty-tortilla-menu>`,
      });
      const root = roots(page)[0];
      expect(root.tagName).toBe('A');
      expect(root.getAttribute('href')).toBe('/docs');
      expect(root.getAttribute('role')).toBe('menuitem');
    });

    it('menuitemcheckbox toggles checked and reports it', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-menu aria-label="A"><empty-tortilla-menu-item value="bold" type="menuitemcheckbox">Bold</empty-tortilla-menu-item></empty-tortilla-menu>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaMenuSelect', (e: Event) =>
        spy((e as CustomEvent).detail),
      );
      const root = roots(page)[0];
      expect(root.getAttribute('role')).toBe('menuitemcheckbox');
      expect(root.getAttribute('aria-checked')).toBe('false');
      root.click();
      await page.waitForChanges();
      expect(spy).toHaveBeenCalledWith({ value: 'bold', checked: true });
      expect(root.getAttribute('aria-checked')).toBe('true');
      expect(root.getAttribute('data-state')).toBe('checked');
    });

    it('renders icon, label and shortcut parts', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-menu aria-label="A"><empty-tortilla-menu-item value="a"><span slot="icon">i</span>Save<kbd slot="shortcut">⌘S</kbd></empty-tortilla-menu-item></empty-tortilla-menu>`,
      });
      for (const part of ['icon', 'label', 'shortcut']) {
        expect(page.root!.querySelector(`[data-part="${part}"]`)).not.toBeNull();
      }
    });
  });

  describe('events', () => {
    it('clicking an item emits emptyTortillaMenuSelect with its value, once, from the menu', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: HTML });
      const select = vi.fn();
      const internal = vi.fn();
      page.root!.addEventListener('emptyTortillaMenuSelect', (e: Event) =>
        select((e as CustomEvent).detail),
      );
      // Listened for above the host: the item's own internal event is stopped at the menu.
      page.body.addEventListener('emptyTortillaMenuItemSelect', internal);
      roots(page)[1].click();
      expect(select).toHaveBeenCalledTimes(1);
      expect(select).toHaveBeenCalledWith({ value: 'copy', checked: undefined });
      expect(internal).not.toHaveBeenCalled();
    });

    it('Enter and Space activate; a disabled item does not', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: HTML });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaMenuSelect', (e: Event) =>
        spy((e as CustomEvent).detail.value),
      );
      const [cut, , paste] = roots(page);
      cut.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      cut.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
      paste.click();
      paste.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      expect(spy.mock.calls.map((c) => c[0])).toEqual(['cut', 'cut']);
    });
  });

  describe('keyboard', () => {
    it('focusFirst()/focusLast() move focus and the Tab stop', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: HTML });
      const instance = page.rootInstance as EmptyTortillaMenu;
      await instance.focusLast();
      await page.waitForChanges();
      expect(roots(page).map((el) => el.getAttribute('tabindex'))).toEqual(['-1', '-1', '-1', '0']);
      await instance.focusFirst();
      await page.waitForChanges();
      expect(roots(page)[0].getAttribute('tabindex')).toBe('0');
    });

    it('ArrowDown/ArrowUp wrap and skip disabled items; Home/End jump', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: HTML });
      const menu = page.root!.querySelector<HTMLElement>(
        '[data-empty-tortilla-component-name="menu"]',
      )!;
      const focusedIndex = () => roots(page).findIndex((el) => el.getAttribute('tabindex') === '0');
      const press = (key: string) =>
        menu.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));

      await (page.rootInstance as EmptyTortillaMenu).focusFirst();
      press('ArrowDown');
      expect(focusedIndex()).toBe(1);
      press('ArrowDown'); // skips the disabled "paste"
      expect(focusedIndex()).toBe(3);
      press('ArrowDown'); // wraps
      expect(focusedIndex()).toBe(0);
      press('ArrowUp'); // wraps back
      expect(focusedIndex()).toBe(3);
      press('Home');
      expect(focusedIndex()).toBe(0);
      press('End');
      expect(focusedIndex()).toBe(3);
      press('PageUp');
      expect(focusedIndex()).toBe(0);
      press('PageDown');
      expect(focusedIndex()).toBe(3);
    });

    it('type-ahead jumps to the next item starting with the typed text', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: HTML });
      const menu = page.root!.querySelector<HTMLElement>(
        '[data-empty-tortilla-component-name="menu"]',
      )!;
      await (page.rootInstance as EmptyTortillaMenu).focusFirst();
      menu.dispatchEvent(new KeyboardEvent('keydown', { key: 'd', bubbles: true }));
      expect(roots(page)[3].getAttribute('tabindex')).toBe('0');
    });
  });

  describe('type-ahead names', () => {
    it('matches the label, not the text in the icon slot', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-menu aria-label="Edit">
          <empty-tortilla-menu-item value="cut"><span slot="icon" aria-hidden="true">X</span>Cut</empty-tortilla-menu-item>
          <empty-tortilla-menu-item value="copy"><span slot="icon" aria-hidden="true">content_copy</span>Copy</empty-tortilla-menu-item>
          <empty-tortilla-menu-item value="paste"><span slot="icon" aria-hidden="true">X</span>Paste</empty-tortilla-menu-item>
        </empty-tortilla-menu>`,
      });
      const menu = page.root!.querySelector<HTMLElement>(
        '[data-empty-tortilla-component-name="menu"]',
      )!;
      await (page.rootInstance as EmptyTortillaMenu).focusFirst();
      menu.dispatchEvent(new KeyboardEvent('keydown', { key: 'p', bubbles: true }));
      expect(roots(page)[2].getAttribute('tabindex')).toBe('0');
    });
  });

  describe('menuitemradio groups', () => {
    const RADIOS = `<empty-tortilla-menu aria-label="View">
      <empty-tortilla-menu-item value="name" type="menuitemradio" checked>Name</empty-tortilla-menu-item>
      <empty-tortilla-menu-item value="date" type="menuitemradio">Date</empty-tortilla-menu-item>
      <empty-tortilla-menu-item value="size" type="menuitemradio">Size</empty-tortilla-menu-item>
      <empty-tortilla-separator decorative="false"></empty-tortilla-separator>
      <empty-tortilla-menu-item value="asc" type="menuitemradio" checked>Ascending</empty-tortilla-menu-item>
      <empty-tortilla-menu-item value="desc" type="menuitemradio">Descending</empty-tortilla-menu-item>
      <div role="group" aria-label="Density">
        <empty-tortilla-menu-item value="compact" type="menuitemradio" checked>Compact</empty-tortilla-menu-item>
        <empty-tortilla-menu-item value="comfy" type="menuitemradio">Comfortable</empty-tortilla-menu-item>
      </div>
    </empty-tortilla-menu>`;
    const checked = (page: any) => roots(page).map((el) => el.getAttribute('aria-checked'));

    it('checking a radio unchecks the one checked before it in its group', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: RADIOS });
      roots(page)[1].click();
      await page.waitForChanges();
      expect(checked(page).slice(0, 3)).toEqual(['false', 'true', 'false']);
    });

    it('radios on either side of a separator, or in a role="group", are separate groups', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: RADIOS });
      roots(page)[4].click();
      await page.waitForChanges();
      expect(checked(page)).toEqual(['true', 'false', 'false', 'false', 'true', 'true', 'false']);
      roots(page)[6].click();
      await page.waitForChanges();
      expect(checked(page)).toEqual(['true', 'false', 'false', 'false', 'true', 'false', 'true']);
    });
  });

  describe('accessibility', () => {
    it('passes axe audit', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: HTML });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });
  });
});
