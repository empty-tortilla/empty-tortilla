import { vi } from 'vitest';
import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaNavigationMenu } from './empty-tortilla-navigation-menu';
import { EmptyTortillaNavigationMenuItem } from './empty-tortilla-navigation-menu-item';
import { EmptyTortillaCollapsible } from '../../overlay/collapsible/collapsible';

const COMPONENTS = [
  EmptyTortillaNavigationMenu,
  EmptyTortillaNavigationMenuItem,
  EmptyTortillaCollapsible,
];

const BASIC = `
  <empty-tortilla-navigation-menu aria-label="Main navigation">
    <empty-tortilla-navigation-menu-item value="products">
      <span slot="trigger">Products</span>
      <div slot="content">Products submenu</div>
    </empty-tortilla-navigation-menu-item>
    <empty-tortilla-navigation-menu-item value="docs">
      <span slot="trigger">Docs</span>
      <div slot="content">Docs submenu</div>
    </empty-tortilla-navigation-menu-item>
    <empty-tortilla-navigation-menu-item value="about">
      <span slot="trigger">About</span>
      <div slot="content">About submenu</div>
    </empty-tortilla-navigation-menu-item>
  </empty-tortilla-navigation-menu>
`;

describe('empty-tortilla-navigation-menu', () => {
  // ── Rendering ───────────────────────────────────────────────────────────────

  describe('rendering', () => {
    it('renders its outer element as a <nav>', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BASIC });
      expect(
        page.root!.querySelector('nav[data-empty-tortilla-component-name="navigation-menu"]'),
      ).not.toBeNull();
    });

    it('renders aria-label on nav', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BASIC });
      expect(page.root!.querySelector('nav')!.getAttribute('aria-label')).toBe('Main navigation');
    });

    it('renders data-orientation="horizontal" by default', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BASIC });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="navigation-menu"]')!
          .getAttribute('data-orientation'),
      ).toBe('horizontal');
    });

    it('renders data-orientation="vertical" when set', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-navigation-menu aria-label="Nav" orientation="vertical">
          <empty-tortilla-navigation-menu-item value="a">
            <span slot="trigger">A</span>
            <div slot="content">C</div>
          </empty-tortilla-navigation-menu-item>
        </empty-tortilla-navigation-menu>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="navigation-menu"]')!
          .getAttribute('data-orientation'),
      ).toBe('vertical');
    });

    it('renders <div data-part="list" role="list">', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BASIC });
      const list = page.root!.querySelector('div[data-part="list"]');
      expect(list).not.toBeNull();
      expect(list!.getAttribute('role')).toBe('list');
    });

    it('renders a trigger button for each item with content slot', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BASIC });
      const triggers = page.root!.querySelectorAll('button[data-part="trigger"]');
      expect(triggers).toHaveLength(3);
    });

    it('renders a content panel for each item', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BASIC });
      const panels = page.root!.querySelectorAll('[data-part="content"]');
      expect(panels).toHaveLength(3);
    });

    it('all content panels are hidden by default', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BASIC });
      const panels = page.root!.querySelectorAll<HTMLElement>('[data-part="content"]');
      panels.forEach((panel) => expect(panel.hidden).toBe(true));
    });

    it('all triggers are collapsed by default (aria-expanded=false)', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BASIC });
      const triggers = page.root!.querySelectorAll<HTMLButtonElement>(
        'button[data-part="trigger"]',
      );
      triggers.forEach((btn) => expect(btn.getAttribute('aria-expanded')).toBe('false'));
    });

    it('trigger is a disclosure: aria-expanded + aria-controls, no aria-haspopup', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BASIC });
      const trigger = page.root!.querySelector('[data-part="trigger"]')!;
      expect(trigger.getAttribute('aria-expanded')).toBe('false');
      expect(trigger.getAttribute('aria-controls')).toBeTruthy();
      expect(trigger.hasAttribute('aria-haspopup')).toBe(false);
    });
  });

  // ── Open / close ────────────────────────────────────────────────────────────

  describe('open/close via click', () => {
    it('clicking a trigger fires emptyTortillaNavigationMenuItemActivate and opens that item', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BASIC });
      const triggers = page.root!.querySelectorAll<HTMLButtonElement>(
        'button[data-part="trigger"]',
      );
      const events: Array<string | null> = [];
      page.root!.addEventListener('emptyTortillaNavigationMenuChange', (e: Event) => {
        events.push((e as CustomEvent).detail);
      });

      triggers[0].click();
      await page.waitForChanges();

      expect(events).toHaveLength(1);
      expect(events[0]).toBe('products');

      const panels = page.root!.querySelectorAll<HTMLElement>('[data-part="content"]');
      expect(panels[0].hidden).toBe(false);
      expect(triggers[0].getAttribute('aria-expanded')).toBe('true');
    });

    it('clicking the same trigger again closes the item', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BASIC });
      const triggers = page.root!.querySelectorAll<HTMLButtonElement>(
        'button[data-part="trigger"]',
      );
      const events: Array<string | null> = [];
      page.root!.addEventListener('emptyTortillaNavigationMenuChange', (e: Event) => {
        events.push((e as CustomEvent).detail);
      });

      triggers[0].click();
      await page.waitForChanges();
      triggers[0].click();
      await page.waitForChanges();

      expect(events[1]).toBeNull();
      const panels = page.root!.querySelectorAll<HTMLElement>('[data-part="content"]');
      expect(panels[0].hidden).toBe(true);
    });

    it('mouseleave does not close a click-locked submenu', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BASIC });
      const triggers = page.root!.querySelectorAll<HTMLButtonElement>(
        'button[data-part="trigger"]',
      );
      const panels = page.root!.querySelectorAll<HTMLElement>('[data-part="content"]');

      triggers[0].click();
      await page.waitForChanges();
      expect(panels[0].hidden).toBe(false); // click-locked open

      // Simulate mouseleave on the item — should not close the locked submenu
      const item = page.root!.querySelector<HTMLElement>(
        '[data-empty-tortilla-component-name="navigation-menu-item"]',
      )!;
      item.dispatchEvent(new MouseEvent('mouseleave', { bubbles: false }));
      await page.waitForChanges();
      expect(panels[0].hidden).toBe(false); // still open
    });

    it('clicking a second trigger closes first and opens second', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BASIC });
      const triggers = page.root!.querySelectorAll<HTMLButtonElement>(
        'button[data-part="trigger"]',
      );
      const panels = page.root!.querySelectorAll<HTMLElement>('[data-part="content"]');

      triggers[0].click();
      await page.waitForChanges();
      triggers[1].click();
      await page.waitForChanges();

      expect(panels[0].hidden).toBe(true);
      expect(panels[1].hidden).toBe(false);
    });

    it('disabled item trigger does not open', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-navigation-menu aria-label="Nav">
          <empty-tortilla-navigation-menu-item value="a" disabled>
            <span slot="trigger">A</span>
            <div slot="content">C</div>
          </empty-tortilla-navigation-menu-item>
        </empty-tortilla-navigation-menu>`,
      });
      const events: unknown[] = [];
      page.root!.addEventListener('emptyTortillaNavigationMenuChange', () => events.push(1));
      const trigger = page.root!.querySelector<HTMLButtonElement>('button[data-part="trigger"]')!;
      trigger.click();
      await page.waitForChanges();
      expect(events).toHaveLength(0);
    });
  });

  // ── Controlled mode ─────────────────────────────────────────────────────────

  describe('controlled mode', () => {
    it('defaultValue opens the specified item on mount', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-navigation-menu aria-label="Nav" default-value="docs">
          <empty-tortilla-navigation-menu-item value="products">
            <span slot="trigger">Products</span><div slot="content">P</div>
          </empty-tortilla-navigation-menu-item>
          <empty-tortilla-navigation-menu-item value="docs">
            <span slot="trigger">Docs</span><div slot="content">D</div>
          </empty-tortilla-navigation-menu-item>
        </empty-tortilla-navigation-menu>`,
      });
      const panels = page.root!.querySelectorAll<HTMLElement>('[data-part="content"]');
      expect(panels[0].hidden).toBe(true);
      expect(panels[1].hidden).toBe(false);
    });

    it('value prop controls which item is open', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-navigation-menu aria-label="Nav" value="products">
          <empty-tortilla-navigation-menu-item value="products">
            <span slot="trigger">Products</span><div slot="content">P</div>
          </empty-tortilla-navigation-menu-item>
          <empty-tortilla-navigation-menu-item value="docs">
            <span slot="trigger">Docs</span><div slot="content">D</div>
          </empty-tortilla-navigation-menu-item>
        </empty-tortilla-navigation-menu>`,
      });
      const panels = page.root!.querySelectorAll<HTMLElement>('[data-part="content"]');
      expect(panels[0].hidden).toBe(false);
      expect(panels[1].hidden).toBe(true);
    });
  });

  describe('value model', () => {
    const TWO = `<empty-tortilla-navigation-menu aria-label="Nav">
      <empty-tortilla-navigation-menu-item value="products">
        <span slot="trigger">Products</span><div slot="content">P</div>
      </empty-tortilla-navigation-menu-item>
      <empty-tortilla-navigation-menu-item value="docs">
        <span slot="trigger">Docs</span><div slot="content">D</div>
      </empty-tortilla-navigation-menu-item>
    </empty-tortilla-navigation-menu>`;

    it('a prevented Change keeps the item closed', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: TWO });
      page.root!.addEventListener('emptyTortillaNavigationMenuChange', (e) => e.preventDefault());
      page.root!.querySelector<HTMLButtonElement>('button[data-part="trigger"]')!.click();
      await page.waitForChanges();
      expect((page.root as any).value).toBeNull();
      expect(page.root!.querySelector<HTMLElement>('[data-part="content"]')!.hidden).toBe(true);
    });

    it('value, show() and hide() from script fire nothing', async () => {
      const spy = vi.fn();
      const page = await newSpecPage({ components: COMPONENTS, html: TWO });
      page.root!.addEventListener('emptyTortillaNavigationMenuChange', spy);
      const nav = page.root as any;
      nav.value = 'docs';
      await page.waitForChanges();
      const panels = page.root!.querySelectorAll<HTMLElement>('[data-part="content"]');
      expect(panels[1].hidden).toBe(false);
      await nav.show('products');
      await page.waitForChanges();
      expect(panels[0].hidden).toBe(false);
      expect(nav.value).toBe('products');
      await nav.hide();
      await page.waitForChanges();
      expect(panels[0].hidden).toBe(true);
      expect(nav.value).toBeNull();
      expect(spy).not.toHaveBeenCalled();
    });

    it('moves a host aria-label onto the nav landmark', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: TWO });
      expect(page.root!.hasAttribute('aria-label')).toBe(false);
      expect(page.root!.querySelector('nav')!.getAttribute('aria-label')).toBe('Nav');
    });
  });

  // ── data-state ──────────────────────────────────────────────────────────────

  describe('data-state', () => {
    it('item has data-state="closed" by default', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BASIC });
      const items = page.root!.querySelectorAll<HTMLElement>(
        '[data-empty-tortilla-component-name="navigation-menu-item"]',
      );
      items.forEach((item) => expect(item.getAttribute('data-state')).toBe('closed'));
    });

    it('item has data-state="open" when opened', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BASIC });
      const triggers = page.root!.querySelectorAll<HTMLButtonElement>(
        'button[data-part="trigger"]',
      );
      triggers[0].click();
      await page.waitForChanges();
      const items = page.root!.querySelectorAll<HTMLElement>(
        '[data-empty-tortilla-component-name="navigation-menu-item"]',
      );
      expect(items[0].getAttribute('data-state')).toBe('open');
      expect(items[1].getAttribute('data-state')).toBe('closed');
    });
  });

  describe('current section', () => {
    const CURRENT = `
      <empty-tortilla-navigation-menu aria-label="Main navigation">
        <empty-tortilla-navigation-menu-item value="products">
          <span slot="trigger">Products</span>
          <ul slot="content"><li><a href="#a" aria-current="page">Analytics</a></li></ul>
        </empty-tortilla-navigation-menu-item>
        <empty-tortilla-navigation-menu-item value="docs">
          <span slot="trigger">Docs</span>
          <ul slot="content"><li><a href="#d" aria-current="false">Guides</a></li></ul>
        </empty-tortilla-navigation-menu-item>
      </empty-tortilla-navigation-menu>`;

    it('marks the trigger of the item whose panel holds the current link', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: CURRENT });
      const triggers = page.root!.querySelectorAll('button[data-part="trigger"]');
      const items = page.root!.querySelectorAll(
        '[data-empty-tortilla-component-name="navigation-menu-item"]',
      );
      expect(triggers[0].getAttribute('aria-current')).toBe('true');
      expect(items[0].getAttribute('data-current')).toBe('true');
      expect(triggers[1].hasAttribute('aria-current')).toBe(false);
      expect(items[1].hasAttribute('data-current')).toBe(false);
    });

    it('keeps the mark across opening and closing the panel', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: CURRENT });
      const trigger = () =>
        page.root!.querySelector<HTMLButtonElement>('button[data-part="trigger"]')!;
      trigger().click();
      await page.waitForChanges();
      expect(trigger().getAttribute('aria-current')).toBe('true');
      trigger().click();
      await page.waitForChanges();
      expect(trigger().getAttribute('aria-current')).toBe('true');
    });

    it('leaves plain items and BASIC menus unmarked', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BASIC });
      expect(page.root!.querySelector('[aria-current]')).toBeNull();
    });
  });

  // ── Axe ─────────────────────────────────────────────────────────────────────

  describe('axe', () => {
    it('has no violations — default', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BASIC });
      expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
    });

    it('has no violations — item open', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BASIC });
      const trigger = page.root!.querySelector<HTMLButtonElement>('button[data-part="trigger"]')!;
      trigger.click();
      await page.waitForChanges();
      expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
    });

    it('has no violations — vertical orientation', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-navigation-menu aria-label="Nav" orientation="vertical">
          <empty-tortilla-navigation-menu-item value="a">
            <span slot="trigger">A</span><div slot="content">Content</div>
          </empty-tortilla-navigation-menu-item>
        </empty-tortilla-navigation-menu>`,
      });
      expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
    });
  });
});
