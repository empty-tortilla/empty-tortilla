import { vi } from 'vitest';
import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaDropdownMenu } from './dropdown-menu';
import { EmptyTortillaPopover } from '../popover/popover';
import { EmptyTortillaMenu } from '../../navigation/menu/menu';
import { EmptyTortillaMenuItem } from '../../navigation/menu/menu-item';

const COMPONENTS = [
  EmptyTortillaDropdownMenu,
  EmptyTortillaPopover,
  EmptyTortillaMenu,
  EmptyTortillaMenuItem,
];

const HTML = `
  <empty-tortilla-dropdown-menu label="Options">
    <empty-tortilla-menu-item value="edit">Edit</empty-tortilla-menu-item>
    <empty-tortilla-menu-item value="delete">Delete</empty-tortilla-menu-item>
  </empty-tortilla-dropdown-menu>
`;

describe('empty-tortilla-dropdown-menu', () => {
  describe('rendering', () => {
    it('renders a menu button: aria-haspopup, aria-expanded, aria-controls → the panel', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: HTML });
      const trigger = page.root!.querySelector('[data-part="trigger-button"]')!;
      const panel = page.root!.querySelector('[data-part="panel"]')!;
      expect(trigger.tagName).toBe('BUTTON');
      expect(trigger.textContent).toBe('Options');
      expect(trigger.getAttribute('aria-haspopup')).toBe('menu');
      expect(trigger.getAttribute('aria-expanded')).toBe('false');
      expect(trigger.getAttribute('aria-controls')).toBe(panel.id);
      expect(panel.hasAttribute('hidden')).toBe(true);
      expect(page.root!.getAttribute('data-empty-tortilla-component-name')).toBe('dropdown-menu');
      expect(page.root!.getAttribute('data-state')).toBe('closed');
    });

    it('gives every element a distinct id (the composed popover does not reuse the trigger id)', async () => {
      for (const html of [
        HTML,
        `<empty-tortilla-dropdown-menu label="Options">
          <button slot="trigger">Custom</button>
          <empty-tortilla-menu-item value="edit">Edit</empty-tortilla-menu-item>
        </empty-tortilla-dropdown-menu>`,
      ]) {
        const page = await newSpecPage({ components: COMPONENTS, html });
        const ids = Array.from(page.body.querySelectorAll('[id]')).map((el) => el.id);
        expect(ids.length).toBeGreaterThan(1);
        expect(new Set(ids).size).toBe(ids.length);
      }
    });

    it('names the menu by the trigger, or by menuLabel', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: HTML });
      const trigger = page.root!.querySelector('[data-part="trigger-button"]')!;
      const menu = page.root!.querySelector('[role="menu"]')!;
      expect(menu.getAttribute('aria-labelledby')).toBe(trigger.id);

      const named = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-dropdown-menu label="Options" menu-label="Row actions"><empty-tortilla-menu-item value="a">A</empty-tortilla-menu-item></empty-tortilla-dropdown-menu>`,
      });
      expect(named.root!.querySelector('[role="menu"]')!.getAttribute('aria-label')).toBe(
        'Row actions',
      );
    });

    it('a trigger slot replaces the built-in button', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-dropdown-menu menu-label="More">
          <button slot="trigger" id="mine">⋯</button>
          <empty-tortilla-menu-item value="a">A</empty-tortilla-menu-item>
        </empty-tortilla-dropdown-menu>`,
      });
      expect(page.root!.querySelector('[data-part="trigger-button"]')).toBeNull();
      // The popover wires the slotted trigger itself.
      expect(page.root!.querySelector('#mine')!.getAttribute('aria-expanded')).toBe('false');
    });
  });

  describe('open / close', () => {
    it('show()/hide() open the panel and emit Open/Close once per change', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: HTML });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaDropdownMenuOpen', () => spy(true));
      page.root!.addEventListener('emptyTortillaDropdownMenuClose', () => spy(false));
      await (page.rootInstance as EmptyTortillaDropdownMenu).show();
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="panel"]')!.hasAttribute('hidden')).toBe(false);
      expect(
        page.root!.querySelector('[data-part="trigger-button"]')!.getAttribute('aria-expanded'),
      ).toBe('true');
      expect(page.root!.getAttribute('data-state')).toBe('open');
      await (page.rootInstance as EmptyTortillaDropdownMenu).hide();
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="panel"]')!.hasAttribute('hidden')).toBe(true);
      expect(spy.mock.calls.map((c) => c[0])).toEqual([true, false]);
    });

    it('selecting an item emits emptyTortillaDropdownMenuSelect and closes', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: HTML });
      await (page.rootInstance as EmptyTortillaDropdownMenu).show();
      await page.waitForChanges();
      const select = vi.fn();
      page.root!.addEventListener('emptyTortillaDropdownMenuSelect', (e: Event) =>
        select((e as CustomEvent).detail),
      );
      page.root!.querySelectorAll<HTMLElement>('[role="menuitem"]')[1]!.click();
      await page.waitForChanges();
      expect(select).toHaveBeenCalledWith({ value: 'delete', checked: undefined });
      expect(page.root!.querySelector('[data-part="panel"]')!.hasAttribute('hidden')).toBe(true);
    });

    it('closeOnSelect=false keeps the menu open after a selection', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-dropdown-menu label="View" close-on-select="false">
          <empty-tortilla-menu-item value="grid" type="menuitemcheckbox">Grid</empty-tortilla-menu-item>
        </empty-tortilla-dropdown-menu>`,
      });
      await (page.rootInstance as EmptyTortillaDropdownMenu).show();
      await page.waitForChanges();
      page.root!.querySelector<HTMLElement>('[role="menuitemcheckbox"]')!.click();
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="panel"]')!.hasAttribute('hidden')).toBe(false);
    });

    it('Escape closes (the composed popover listens on the window)', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: HTML });
      await (page.rootInstance as EmptyTortillaDropdownMenu).show();
      await page.waitForChanges();
      page.win.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="panel"]')!.hasAttribute('hidden')).toBe(true);
    });

    it('ArrowDown on the trigger opens', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: HTML });
      page
        .root!.querySelector<HTMLElement>('[data-part="trigger-button"]')!
        .dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      await page.waitForChanges();
      expect(page.root!.getAttribute('data-state')).toBe('open');
    });

    it('disabling closes and disables the trigger', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: HTML });
      const instance = page.rootInstance as EmptyTortillaDropdownMenu;
      await instance.show();
      await page.waitForChanges();
      instance.disabled = true;
      await page.waitForChanges();
      expect(page.root!.getAttribute('data-state')).toBe('closed');
      expect(
        page.root!.querySelector('[data-part="trigger-button"]')!.hasAttribute('disabled'),
      ).toBe(true);
    });
  });

  describe('accessibility', () => {
    it('passes axe audit — closed', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: HTML });
      expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
    });

    it('passes axe audit — open', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: HTML });
      await (page.rootInstance as EmptyTortillaDropdownMenu).show();
      await page.waitForChanges();
      expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
    });
  });

  it('forwards `anchor` to the composed popover, for a trigger with no box of its own', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaDropdownMenu, EmptyTortillaPopover, EmptyTortillaMenu],
      html: `<empty-tortilla-dropdown-menu anchor="#dial button"></empty-tortilla-dropdown-menu>`,
    });
    const popover = page.root!.querySelector('empty-tortilla-popover') as unknown as {
      anchor?: string;
    };
    expect(popover.anchor).toBe('#dial button');
  });
});
