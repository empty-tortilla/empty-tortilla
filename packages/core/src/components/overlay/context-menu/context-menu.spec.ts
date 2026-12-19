import { vi } from 'vitest';
import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaContextMenu } from './context-menu';
import { EmptyTortillaPopover } from '../popover/popover';
import { EmptyTortillaDropdownMenu } from '../dropdown-menu/dropdown-menu';
import { EmptyTortillaMenu } from '../../navigation/menu/menu';
import { EmptyTortillaMenuItem } from '../../navigation/menu/menu-item';

const COMPONENTS = [
  EmptyTortillaContextMenu,
  EmptyTortillaDropdownMenu,
  EmptyTortillaPopover,
  EmptyTortillaMenu,
  EmptyTortillaMenuItem,
];

const HTML = `
  <empty-tortilla-context-menu>
    <div slot="trigger">Right-click me</div>
    <empty-tortilla-menu-item value="copy">Copy</empty-tortilla-menu-item>
    <empty-tortilla-menu-item value="delete" disabled>Delete</empty-tortilla-menu-item>
  </empty-tortilla-context-menu>
`;

describe('empty-tortilla-context-menu', () => {
  describe('rendering', () => {
    it('renders root, trigger, panel and the composed menu', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: HTML });
      expect(
        page.root!.querySelector('[data-empty-tortilla-component-name="context-menu"]'),
      ).not.toBeNull();
      expect(page.root!.querySelector('[data-part="trigger"]')).not.toBeNull();
      expect(page.root!.querySelector('[data-part="panel"]')).not.toBeNull();
      expect(page.root!.querySelector('[role="menu"]')).not.toBeNull();
      expect(page.root!.querySelectorAll('[role="menuitem"]')).toHaveLength(2);
    });

    it('panel is hidden by default', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: HTML });
      const panel = page.root!.querySelector('[data-part="panel"]')!;
      expect(panel.getAttribute('data-state')).toBe('closed');
      expect(panel.hasAttribute('hidden')).toBe(true);
    });

    it('the trigger is focusable so the keyboard can reach the menu', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: HTML });
      expect(page.root!.querySelector('[data-part="trigger"]')!.getAttribute('tabindex')).toBe('0');
    });

    it('aria-label names the menu, and moves off the host', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-context-menu aria-label="Actions"><div slot="trigger">x</div><empty-tortilla-menu-item value="a">A</empty-tortilla-menu-item></empty-tortilla-context-menu>`,
      });
      expect(page.root!.querySelector('[role="menu"]')!.getAttribute('aria-label')).toBe('Actions');
      expect(page.root!.hasAttribute('aria-label')).toBe(false);
    });

    it('the trigger area is a named group described by the keyboard hint', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-context-menu trigger-label="report.pdf"><div slot="trigger">x</div><empty-tortilla-menu-item value="a">A</empty-tortilla-menu-item></empty-tortilla-context-menu>`,
      });
      const trigger = page.root!.querySelector('[data-part="trigger"]')!;
      expect(trigger.getAttribute('role')).toBe('group');
      expect(trigger.getAttribute('aria-label')).toBe('report.pdf');
      const hint = page.root!.querySelector(`#${trigger.getAttribute('aria-describedby')}`)!;
      expect(hint.textContent).toBe('Press Shift+F10 or the Menu key for actions');
      // Hidden, so it is the description only: as content inside the area it was read twice.
      expect(hint.hasAttribute('hidden')).toBe(true);
      expect(trigger.contains(hint)).toBe(true);
    });

    it('show() opens and hide() closes, each emitting once; nothing at load', async () => {
      const seen: string[] = [];
      const page = await newSpecPage({ components: COMPONENTS, html: '' });
      page.doc.addEventListener('emptyTortillaContextMenuOpen', () => seen.push('open'));
      page.doc.addEventListener('emptyTortillaContextMenuClose', () => seen.push('close'));
      page.body.innerHTML = HTML.replace(
        '<empty-tortilla-context-menu>',
        '<empty-tortilla-context-menu default-open>',
      );
      await page.waitForChanges();
      const cm = page.body.querySelector(
        'empty-tortilla-context-menu',
      ) as unknown as EmptyTortillaContextMenu;
      expect(seen).toEqual([]);
      await cm.hide();
      await page.waitForChanges();
      await cm.show();
      await page.waitForChanges();
      expect(seen).toEqual(['close', 'open']);
    });
  });

  describe('open / close', () => {
    it('right-click opens the panel and emits emptyTortillaContextMenuOpen', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: HTML });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaContextMenuOpen', () => spy(true));
      page.root!.addEventListener('emptyTortillaContextMenuClose', () => spy(false));
      page
        .root!.querySelector<HTMLElement>('[data-part="trigger"]')!
        .dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, clientX: 10, clientY: 20 }));
      await page.waitForChanges();
      expect(spy).toHaveBeenCalledWith(true);
      expect(page.root!.querySelector('[data-part="panel"]')!.getAttribute('data-state')).toBe(
        'open',
      );
    });

    it('selecting an item emits emptyTortillaContextMenuSelect with the value and closes', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: HTML });
      const instance = page.rootInstance as EmptyTortillaContextMenu;
      instance.open = true;
      await page.waitForChanges();
      const select = vi.fn();
      const openChange = vi.fn();
      page.root!.addEventListener('emptyTortillaContextMenuSelect', (e: Event) =>
        select((e as CustomEvent).detail),
      );
      page.root!.addEventListener('emptyTortillaContextMenuOpen', () => openChange(true));
      page.root!.addEventListener('emptyTortillaContextMenuClose', () => openChange(false));
      page.root!.querySelector<HTMLElement>('[role="menuitem"]')!.click();
      await page.waitForChanges();
      expect(select).toHaveBeenCalledWith({ value: 'copy', checked: undefined });
      expect(openChange).toHaveBeenCalledWith(false);
      expect(page.root!.querySelector('[data-part="panel"]')!.hasAttribute('hidden')).toBe(true);
    });

    it('a disabled item does not emit', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: HTML });
      (page.rootInstance as EmptyTortillaContextMenu).open = true;
      await page.waitForChanges();
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaContextMenuSelect', spy);
      page.root!.querySelectorAll<HTMLElement>('[role="menuitem"]')[1]!.click();
      expect(spy).not.toHaveBeenCalled();
    });
  });

  describe('keyboard activation', () => {
    it('opens on ContextMenu key and emits emptyTortillaContextMenuOpen', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: HTML });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaContextMenuOpen', () => spy(true));
      page.root!.addEventListener('emptyTortillaContextMenuClose', () => spy(false));
      page.root!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ContextMenu', bubbles: true }));
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="panel"]')!.getAttribute('data-state')).toBe(
        'open',
      );
      expect(spy).toHaveBeenCalledWith(true);
    });

    it('opens on Shift+F10 key', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: HTML });
      page.root!.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'F10', shiftKey: true, bubbles: true }),
      );
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="panel"]')!.getAttribute('data-state')).toBe(
        'open',
      );
    });
  });

  describe('accessibility', () => {
    it('passes axe audit — closed', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: HTML });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe audit — open', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: HTML });
      (page.rootInstance as EmptyTortillaContextMenu).open = true;
      await page.waitForChanges();
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });
  });

  describe('composition', () => {
    it('composes dropdown-menu in its manual mode: one menu relay, not a copy of it', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: HTML });
      const dd = page.root!.querySelector('empty-tortilla-dropdown-menu') as HTMLElement & {
        openOn?: string;
      };
      expect(dd).not.toBeNull();
      expect(dd.openOn).toBe('manual');
      // No menu-button glue on a right-click area.
      const trigger = page.root!.querySelector('[data-part="trigger"]')!;
      expect(trigger.hasAttribute('aria-haspopup')).toBe(false);
      expect(trigger.hasAttribute('aria-expanded')).toBe(false);
      expect(page.root!.querySelector('[data-part="trigger-button"]')).toBeNull();
    });

    it('suppresses the iOS touch callout on the trigger area', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: HTML });
      const trigger = page.root!.querySelector<HTMLElement>('[data-part="trigger"]')!;
      expect(trigger.getAttribute('style') ?? '').toContain('-webkit-touch-callout: none');
    });
  });

  describe('dismissal', () => {
    it('a pointer press outside (any button) closes it', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `${HTML}<p id="outside">Outside</p>`,
      });
      const cm = page.body.querySelector('empty-tortilla-context-menu') as HTMLElement & {
        open: boolean;
      };
      cm.querySelector<HTMLElement>('[data-part="trigger"]')!.dispatchEvent(
        new MouseEvent('contextmenu', { bubbles: true, clientX: 10, clientY: 20 }),
      );
      await page.waitForChanges();
      expect(cm.open).toBe(true);
      const down = new Event('pointerdown', { bubbles: true });
      Object.assign(down, { pointerType: 'mouse', button: 2 });
      page.body.querySelector('#outside')!.dispatchEvent(down);
      await page.waitForChanges();
      expect(cm.open).toBe(false);
    });
  });

  describe('touch long press', () => {
    const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
    const touch = (type: string, x = 30, y = 40) => {
      const e = new Event(type, { bubbles: true });
      Object.assign(e, {
        pointerType: 'touch',
        isPrimary: true,
        pointerId: 1,
        clientX: x,
        clientY: y,
      });
      return e;
    };
    const setup = async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: HTML.replace(
          '<empty-tortilla-context-menu>',
          '<empty-tortilla-context-menu long-press-delay="30">',
        ),
      });
      const cm = page.root as HTMLElement & { open: boolean };
      return { page, cm, trigger: cm.querySelector<HTMLElement>('[data-part="trigger"]')! };
    };

    it('a press held for longPressDelay opens the menu', async () => {
      const { page, cm, trigger } = await setup();
      const spy = vi.fn();
      cm.addEventListener('emptyTortillaContextMenuOpen', () => spy(true));
      cm.addEventListener('emptyTortillaContextMenuClose', () => spy(false));
      trigger.dispatchEvent(touch('pointerdown'));
      await sleep(60);
      await page.waitForChanges();
      expect(cm.open).toBe(true);
      // Android follows with a native contextmenu: handled, not a second open.
      const ctx = new MouseEvent('contextmenu', {
        bubbles: true,
        cancelable: true,
        clientX: 30,
        clientY: 40,
      });
      trigger.dispatchEvent(ctx);
      await page.waitForChanges();
      expect(ctx.defaultPrevented).toBe(true);
      expect(spy.mock.calls).toEqual([[true]]);
    });

    it('a tap does not open it', async () => {
      const { page, cm, trigger } = await setup();
      trigger.dispatchEvent(touch('pointerdown'));
      await sleep(10);
      trigger.dispatchEvent(touch('pointerup'));
      await sleep(60);
      await page.waitForChanges();
      expect(cm.open).toBeFalsy();
    });

    it('a move beyond the tolerance does not open it', async () => {
      const { page, cm, trigger } = await setup();
      trigger.dispatchEvent(touch('pointerdown', 30, 40));
      trigger.dispatchEvent(touch('pointermove', 30, 80));
      await sleep(60);
      await page.waitForChanges();
      expect(cm.open).toBeFalsy();
    });
  });
});
