import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaMenubar } from './menubar';
import { EmptyTortillaMenubarMenu } from './menubar-menu';
import { EmptyTortillaMenu } from '../menu/menu';
import { EmptyTortillaMenuItem } from '../menu/menu-item';
import { EmptyTortillaDropdownMenu } from '../../overlay/dropdown-menu/dropdown-menu';
import { EmptyTortillaPopover } from '../../overlay/popover/popover';

const COMPONENTS = [
  EmptyTortillaMenubar,
  EmptyTortillaMenubarMenu,
  EmptyTortillaDropdownMenu,
  EmptyTortillaPopover,
  EmptyTortillaMenu,
  EmptyTortillaMenuItem,
];

const BASIC_HTML = `
  <empty-tortilla-menubar aria-label="Main">
    <empty-tortilla-menubar-menu value="file" trigger-text="File">
      <empty-tortilla-menu-item value="new">New</empty-tortilla-menu-item>
      <empty-tortilla-menu-item value="open">Open</empty-tortilla-menu-item>
    </empty-tortilla-menubar-menu>
    <empty-tortilla-menubar-menu value="edit" trigger-text="Edit">
      <empty-tortilla-menu-item value="undo">Undo</empty-tortilla-menu-item>
    </empty-tortilla-menubar-menu>
  </empty-tortilla-menubar>
`;

describe('empty-tortilla-menubar', () => {
  describe('rendering', () => {
    it('renders its outer element and list parts', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BASIC_HTML });
      expect(
        page.root!.querySelector('[data-empty-tortilla-component-name="menubar"]'),
      ).not.toBeNull();
      expect(page.root!.querySelector('[data-part="list"]')).not.toBeNull();
    });

    it('list has role="menubar"', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BASIC_HTML });
      expect(page.root!.querySelector('[data-part="list"]')!.getAttribute('role')).toBe('menubar');
    });

    it('list has aria-label when provided', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BASIC_HTML });
      expect(page.root!.querySelector('[data-part="list"]')!.getAttribute('aria-label')).toBe(
        'Main',
      );
    });

    it('applies outerClass to the outer element element', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-menubar outer-class="my-bar" aria-label="Menu"><empty-tortilla-menubar-menu value="f" trigger-text="F"><empty-tortilla-menu-item value="x">X</empty-tortilla-menu-item></empty-tortilla-menubar-menu></empty-tortilla-menubar>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="menubar"]')!
          .classList.contains('my-bar'),
      ).toBe(true);
    });

    it('renders two menu triggers', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BASIC_HTML });
      const triggers = page.root!.querySelectorAll('button[data-part="trigger-button"]');
      expect(triggers).toHaveLength(2);
    });

    it('menu panels are hidden when closed', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BASIC_HTML });
      const panels = Array.from(page.root!.querySelectorAll('[data-part="panel"]'));
      expect(panels).toHaveLength(2);
      panels.forEach((panel) => expect(panel.hasAttribute('hidden')).toBe(true));
    });
  });

  describe('menubar-menu', () => {
    it('trigger has role="menuitem"', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BASIC_HTML });
      const trigger = page.root!.querySelector('button[data-part="trigger-button"]')!;
      expect(trigger.getAttribute('role')).toBe('menuitem');
    });

    it('trigger has aria-haspopup="menu"', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BASIC_HTML });
      const trigger = page.root!.querySelector('button[data-part="trigger-button"]')!;
      expect(trigger.getAttribute('aria-haspopup')).toBe('menu');
    });

    it('trigger has aria-expanded="false" when closed', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BASIC_HTML });
      const trigger = page.root!.querySelector('button[data-part="trigger-button"]')!;
      expect(trigger.getAttribute('aria-expanded')).toBe('false');
    });

    it('trigger shows triggerText', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BASIC_HTML });
      const triggers = page.root!.querySelectorAll('button[data-part="trigger-button"]');
      expect(triggers[0].textContent?.trim()).toBe('File');
      expect(triggers[1].textContent?.trim()).toBe('Edit');
    });

    it('one trigger holds the Tab stop, the rest are tabindex="-1"', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BASIC_HTML });
      const triggers = Array.from(
        page.root!.querySelectorAll('button[data-part="trigger-button"]'),
      );
      expect(triggers.map((t) => t.getAttribute('tabindex'))).toEqual(['0', '-1']);
    });

    it('a disabled menu never holds the Tab stop', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-menubar aria-label="M">
          <empty-tortilla-menubar-menu value="a" trigger-text="A" disabled></empty-tortilla-menubar-menu>
          <empty-tortilla-menubar-menu value="b" trigger-text="B"></empty-tortilla-menubar-menu>
        </empty-tortilla-menubar>`,
      });
      const triggers = Array.from(
        page.root!.querySelectorAll('button[data-part="trigger-button"]'),
      );
      expect(triggers.map((t) => t.getAttribute('tabindex'))).toEqual(['-1', '0']);
    });

    it('disabled menu trigger has disabled attribute', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-menubar aria-label="M"><empty-tortilla-menubar-menu value="f" trigger-text="F" disabled><empty-tortilla-menu-item value="x">X</empty-tortilla-menu-item></empty-tortilla-menubar-menu></empty-tortilla-menubar>`,
      });
      const trigger = page.root!.querySelector<HTMLButtonElement>(
        'button[data-part="trigger-button"]',
      )!;
      expect(trigger.hasAttribute('disabled')).toBe(true);
    });
  });

  describe('menu-item (composed)', () => {
    it('item has role="menuitem"', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-menubar aria-label="M"><empty-tortilla-menubar-menu value="f" trigger-text="F" open><empty-tortilla-menu-item value="new">New</empty-tortilla-menu-item></empty-tortilla-menubar-menu></empty-tortilla-menubar>`,
      });
      const item = page.root!.querySelector('[data-empty-tortilla-component-name="menu-item"]')!;
      expect(item.getAttribute('role')).toBe('menuitem');
    });

    it('the composed menu keeps one roving Tab stop on its first enabled item', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-menubar aria-label="M"><empty-tortilla-menubar-menu value="f" trigger-text="F" open><empty-tortilla-menu-item value="new">New</empty-tortilla-menu-item></empty-tortilla-menubar-menu></empty-tortilla-menubar>`,
      });
      const item = page.root!.querySelector<HTMLElement>(
        '[data-empty-tortilla-component-name="menu-item"]',
      )!;
      expect(item.getAttribute('tabindex')).toBe('0');
    });

    it('disabled item has aria-disabled="true"', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-menubar aria-label="M"><empty-tortilla-menubar-menu value="f" trigger-text="F" open><empty-tortilla-menu-item value="x" disabled>X</empty-tortilla-menu-item></empty-tortilla-menubar-menu></empty-tortilla-menubar>`,
      });
      const item = page.root!.querySelector('[data-empty-tortilla-component-name="menu-item"]')!;
      expect(item.getAttribute('aria-disabled')).toBe('true');
    });
  });

  describe('open/close behavior', () => {
    it('clicking trigger opens the menu panel', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BASIC_HTML });
      const trigger = page.root!.querySelector<HTMLElement>('button[data-part="trigger-button"]')!;
      trigger.click();
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="panel"]')!.hasAttribute('hidden')).toBe(false);
      expect(trigger.getAttribute('aria-expanded')).toBe('true');
    });

    it('clicking the same trigger again closes the menu', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BASIC_HTML });
      const trigger = page.root!.querySelector<HTMLElement>('button[data-part="trigger-button"]')!;
      trigger.click();
      await page.waitForChanges();
      trigger.click();
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="panel"]')!.hasAttribute('hidden')).toBe(true);
      expect(trigger.getAttribute('aria-expanded')).toBe('false');
    });

    it('clicking a second trigger closes the first and opens the second', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BASIC_HTML });
      const triggers = page.root!.querySelectorAll<HTMLElement>(
        'button[data-part="trigger-button"]',
      );
      triggers[0].click();
      await page.waitForChanges();
      triggers[1].click();
      await page.waitForChanges();
      expect(triggers[0].getAttribute('aria-expanded')).toBe('false');
      expect(triggers[1].getAttribute('aria-expanded')).toBe('true');
    });

    it('open menu renders panel with role="menu"', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BASIC_HTML });
      const trigger = page.root!.querySelector<HTMLElement>('button[data-part="trigger-button"]')!;
      trigger.click();
      await page.waitForChanges();
      const panel = page.root!.querySelector('[data-part="panel"] [role="menu"]')!;
      expect(panel).not.toBeNull();
    });

    it('panel aria-labelledby references trigger id', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BASIC_HTML });
      const trigger = page.root!.querySelector<HTMLElement>('button[data-part="trigger-button"]')!;
      trigger.click();
      await page.waitForChanges();
      const panel = page.root!.querySelector('[data-part="panel"] [role="menu"]')!;
      expect(panel.getAttribute('aria-labelledby')).toBe(trigger.id);
    });
  });

  describe('accessibility', () => {
    it('passes axe — closed menus', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BASIC_HTML });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe — open menu', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BASIC_HTML });
      const trigger = page.root!.querySelector<HTMLElement>('button[data-part="trigger-button"]')!;
      trigger.click();
      await page.waitForChanges();
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });
  });
});
