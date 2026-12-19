import { newSpecPage } from '@stencil/core/testing';
import { vi } from 'vitest';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaSidebar } from './sidebar';

const NAV = `<span slot="header">Acme</span><nav aria-label="Main"><a href="#">Home</a></nav><span slot="footer">v1</span>`;

const make = (attrs = '', children = NAV) =>
  newSpecPage({
    components: [EmptyTortillaSidebar],
    html: `<empty-tortilla-sidebar ${attrs}>${children}</empty-tortilla-sidebar>`,
  });

const aside = (page: any) => page.root!.querySelector('aside')!;
const toggle = (page: any) => page.root!.querySelector('[data-part="toggle"]')!;
const content = (page: any) => page.root!.querySelector('[data-part="content"]')!;

describe('empty-tortilla-sidebar', () => {
  describe('rendering', () => {
    it('is a labelled aside, expanded, with a toggle that controls the content', async () => {
      const page = await make('aria-label="Main navigation"');
      expect(aside(page).getAttribute('aria-label')).toBe('Main navigation');
      expect(aside(page).getAttribute('data-state')).toBe('expanded');
      expect(aside(page).getAttribute('data-side')).toBe('start');
      expect(toggle(page).getAttribute('aria-expanded')).toBe('true');
      expect(toggle(page).getAttribute('aria-controls')).toBe(content(page).id);
      expect(toggle(page).getAttribute('aria-label')).toBe('Sidebar');
    });

    it('renders the header and footer slots, and hides an empty footer', async () => {
      const page = await make('', '<nav aria-label="Main"><a href="#">Home</a></nav>');
      expect(page.root!.querySelector('[data-part="footer"]')!.hasAttribute('hidden')).toBe(true);
      // The header stays for the toggle.
      expect(page.root!.querySelector('[data-part="header"]')!.hasAttribute('hidden')).toBe(false);
    });

    it('keeps the header slot mounted but hidden when there is nothing to show', async () => {
      const page = await make(
        'collapsible="false"',
        '<nav aria-label="Main"><a href="#">Home</a></nav>',
      );
      expect(toggle(page)).toBeNull();
      expect(page.root!.querySelector('[data-part="header"]')!.hasAttribute('hidden')).toBe(true);
    });

    it('publishes the end side and takes an explicit content id', async () => {
      const page = await make('side="end" content-id="nav-content"');
      expect(aside(page).getAttribute('data-side')).toBe('end');
      expect(content(page).id).toBe('nav-content');
      expect(toggle(page).getAttribute('aria-controls')).toBe('nav-content');
    });

    it('points the default arrow the way the sidebar moves, for either side', async () => {
      const start = await make('');
      expect(toggle(start).textContent).toContain('‹');
      toggle(start).click();
      await start.waitForChanges();
      expect(toggle(start).textContent).toContain('›');

      const end = await make('side="end"');
      expect(toggle(end).textContent).toContain('›');
      toggle(end).click();
      await end.waitForChanges();
      expect(toggle(end).textContent).toContain('‹');
    });
  });

  describe('collapsing', () => {
    it('the toggle collapses and expands with one name, aria-expanded saying the state, and emits', async () => {
      const page = await make('toggle-label="Navigation latérale"');
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaSidebarChange', spy);
      toggle(page).click();
      await page.waitForChanges();
      expect(aside(page).getAttribute('data-state')).toBe('collapsed');
      expect(page.root!.hasAttribute('collapsed')).toBe(true);
      expect(toggle(page).getAttribute('aria-expanded')).toBe('false');
      expect(toggle(page).getAttribute('aria-label')).toBe('Navigation latérale');
      expect(spy.mock.calls[0][0].detail).toBe(true);
      toggle(page).click();
      await page.waitForChanges();
      expect(aside(page).getAttribute('data-state')).toBe('expanded');
      expect(toggle(page).getAttribute('aria-expanded')).toBe('true');
      expect(toggle(page).getAttribute('aria-label')).toBe('Navigation latérale');
    });

    it('the content stays in the DOM while collapsed', async () => {
      const page = await make('collapsed');
      expect(aside(page).getAttribute('data-state')).toBe('collapsed');
      expect(content(page).querySelector('a')).not.toBeNull();
      expect(content(page).hasAttribute('hidden')).toBe(false);
    });

    it('defaultCollapsed sets the initial state without controlling it', async () => {
      const page = await make('default-collapsed');
      expect(aside(page).getAttribute('data-state')).toBe('collapsed');
      await page.rootInstance.toggle();
      await page.waitForChanges();
      expect(aside(page).getAttribute('data-state')).toBe('expanded');
    });
  });

  describe('value model', () => {
    it('a prevented Change keeps the sidebar expanded', async () => {
      const page = await make();
      page.root!.addEventListener('emptyTortillaSidebarChange', (e) => e.preventDefault());
      toggle(page).click();
      await page.waitForChanges();
      expect(aside(page).getAttribute('data-state')).toBe('expanded');
      expect(page.root!.hasAttribute('collapsed')).toBe(false);
    });

    it('fires nothing at load, for a script write or for toggle()', async () => {
      const spy = vi.fn();
      const page = await newSpecPage({ components: [EmptyTortillaSidebar], html: '' });
      page.doc.addEventListener('emptyTortillaSidebarChange', spy);
      page.body.innerHTML = `<empty-tortilla-sidebar default-collapsed>${NAV}</empty-tortilla-sidebar>`;
      await page.waitForChanges();
      const host = page.body.querySelector('empty-tortilla-sidebar') as any;
      expect(host.collapsed).toBe(true);
      host.collapsed = false;
      await page.waitForChanges();
      await host.toggle();
      await page.waitForChanges();
      expect(host.collapsed).toBe(true);
      expect(spy).not.toHaveBeenCalled();
    });

    it('an explicit collapsed wins over defaultCollapsed', async () => {
      const page = await make('collapsed="false" default-collapsed');
      expect(aside(page).getAttribute('data-state')).toBe('expanded');
    });

    it('moves a host aria-label onto the aside', async () => {
      const page = await make('aria-label="Docs"');
      expect(page.root!.hasAttribute('aria-label')).toBe(false);
      expect(aside(page).getAttribute('aria-label')).toBe('Docs');
    });
  });

  describe('Ctrl/⌘+B', () => {
    const press = (target: EventTarget, init: KeyboardEventInit) => {
      const e = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init });
      target.dispatchEvent(e);
      return e;
    };

    it('toggles with Ctrl+B and ⌘+B', async () => {
      const page = await make();
      press(page.doc, { key: 'b', ctrlKey: true });
      await page.waitForChanges();
      expect(aside(page).getAttribute('data-state')).toBe('collapsed');
      press(page.doc, { key: 'B', metaKey: true });
      await page.waitForChanges();
      expect(aside(page).getAttribute('data-state')).toBe('expanded');
    });

    it('leaves editable fields their Ctrl+B', async () => {
      const page = await make(
        '',
        `${NAV}<input id="f" /><div id="ed" contenteditable="true"></div>`,
      );
      press(page.doc.getElementById('f')!, { key: 'b', ctrlKey: true });
      press(page.doc.getElementById('ed')!, { key: 'b', ctrlKey: true });
      await page.waitForChanges();
      expect(aside(page).getAttribute('data-state')).toBe('expanded');
    });

    it('ignores plain B, other modifiers, handled events, and an empty shortcut', async () => {
      const page = await make();
      press(page.doc, { key: 'b' });
      press(page.doc, { key: 'b', ctrlKey: true, shiftKey: true });
      const handled = new KeyboardEvent('keydown', {
        key: 'b',
        ctrlKey: true,
        bubbles: true,
        cancelable: true,
      });
      handled.preventDefault();
      page.doc.dispatchEvent(handled);
      await page.waitForChanges();
      expect(aside(page).getAttribute('data-state')).toBe('expanded');

      const off = await make('keyboard-shortcut=""');
      press(off.doc, { key: 'b', ctrlKey: true });
      await off.waitForChanges();
      expect(aside(off).getAttribute('data-state')).toBe('expanded');
    });

    it('uses another letter when asked, and does nothing when not collapsible', async () => {
      const page = await make('keyboard-shortcut="s"');
      press(page.doc, { key: 'b', ctrlKey: true });
      press(page.doc, { key: 's', ctrlKey: true });
      await page.waitForChanges();
      expect(aside(page).getAttribute('data-state')).toBe('collapsed');

      const fixed = await make('collapsible="false"');
      press(fixed.doc, { key: 'b', ctrlKey: true });
      await fixed.waitForChanges();
      expect(aside(fixed).getAttribute('data-state')).toBe('expanded');
    });
  });

  describe('accessibility', () => {
    it('passes axe expanded and collapsed', async () => {
      const page = await make('aria-label="Main navigation"');
      expect((await axe(page.root as HTMLElement)).violations).toEqual([]);
      page.rootInstance.collapsed = true;
      await page.waitForChanges();
      expect((await axe(page.root as HTMLElement)).violations).toEqual([]);
    });
  });
});
