import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaResizableGroup } from './resizable-group';
import { EmptyTortillaResizablePanel } from './resizable-panel';
import { EmptyTortillaResizableHandle } from './resizable-handle';

const COMPONENTS = [
  EmptyTortillaResizableGroup,
  EmptyTortillaResizablePanel,
  EmptyTortillaResizableHandle,
];

async function makePage(html: string) {
  return newSpecPage({ components: COMPONENTS, html });
}

describe('empty-tortilla-resizable-panel', () => {
  // ── Group rendering ───────────────────────────────────────────────────────

  describe('resizable-group rendering', () => {
    it('renders its outer element with the component name', async () => {
      const page = await makePage(`
        <empty-tortilla-resizable-group>
          <empty-tortilla-resizable-panel>A</empty-tortilla-resizable-panel>
          <empty-tortilla-resizable-handle></empty-tortilla-resizable-handle>
          <empty-tortilla-resizable-panel>B</empty-tortilla-resizable-panel>
        </empty-tortilla-resizable-group>
      `);
      expect(
        page.root!.querySelector('[data-empty-tortilla-component-name="resizable-panel"]'),
      ).not.toBeNull();
    });

    it('has data-orientation="horizontal" by default', async () => {
      const page = await makePage(`
        <empty-tortilla-resizable-group>
          <empty-tortilla-resizable-panel>A</empty-tortilla-resizable-panel>
          <empty-tortilla-resizable-handle></empty-tortilla-resizable-handle>
          <empty-tortilla-resizable-panel>B</empty-tortilla-resizable-panel>
        </empty-tortilla-resizable-group>
      `);
      const root = page.root!.querySelector(
        '[data-empty-tortilla-component-name="resizable-group"]',
      )!;
      expect(root.getAttribute('data-orientation')).toBe('horizontal');
    });

    it('has data-orientation="vertical" when the orientation prop is set', async () => {
      const page = await makePage(`
        <empty-tortilla-resizable-group orientation="vertical">
          <empty-tortilla-resizable-panel>A</empty-tortilla-resizable-panel>
          <empty-tortilla-resizable-handle></empty-tortilla-resizable-handle>
          <empty-tortilla-resizable-panel>B</empty-tortilla-resizable-panel>
        </empty-tortilla-resizable-group>
      `);
      const root = page.root!.querySelector(
        '[data-empty-tortilla-component-name="resizable-group"]',
      )!;
      expect(root.getAttribute('data-orientation')).toBe('vertical');
    });
  });

  // ── Panel rendering ───────────────────────────────────────────────────────

  describe('resizable-panel rendering', () => {
    it('renders a root selectable by component name', async () => {
      const page = await makePage(
        `<empty-tortilla-resizable-panel>Content</empty-tortilla-resizable-panel>`,
      );
      expect(
        page.root!.querySelector('[data-empty-tortilla-component-name="resizable-panel"]'),
      ).not.toBeNull();
    });
  });

  // ── Handle rendering ──────────────────────────────────────────────────────

  describe('resizable-handle rendering', () => {
    it('renders role="separator"', async () => {
      const page = await makePage(
        `<empty-tortilla-resizable-handle></empty-tortilla-resizable-handle>`,
      );
      const root = page.root!.querySelector(
        '[data-empty-tortilla-component-name="resizable-handle"]',
      )!;
      expect(root.getAttribute('role')).toBe('separator');
    });

    it('sits in a role="application", so a reader with a browse mode hands it the arrow keys', async () => {
      const page = await makePage(
        `<empty-tortilla-resizable-handle></empty-tortilla-resizable-handle>`,
      );
      const host = page.root!.matches('empty-tortilla-resizable-handle')
        ? page.root!
        : page.root!.querySelector('empty-tortilla-resizable-handle')!;
      expect(host.getAttribute('role')).toBe('application');
      // Named like the handle: what a browsing reader says for the region.
      expect(host.getAttribute('aria-label')).toBe('Resize');
      // The separator is the application's one focusable element, and keeps its own name.
      const separator = host.querySelector('[role="separator"]')!;
      expect(separator.getAttribute('aria-label')).toBe('Resize');
      expect(separator.getAttribute('tabindex')).toBe('0');
      (host as HTMLElement & { resizeLabel: string }).resizeLabel = 'Resize the sidebar';
      await page.waitForChanges();
      expect(host.getAttribute('aria-label')).toBe('Resize the sidebar');
      expect(separator.getAttribute('aria-label')).toBe('Resize the sidebar');
      expect(await axe(`<main>${host.outerHTML}</main>`)).toHaveNoViolations();
    });

    it('keeps a role the page put on the host', async () => {
      const page = await makePage(
        `<empty-tortilla-resizable-handle role="none"></empty-tortilla-resizable-handle>`,
      );
      const host = page.root!.matches('empty-tortilla-resizable-handle')
        ? page.root!
        : page.root!.querySelector('empty-tortilla-resizable-handle')!;
      expect(host.getAttribute('role')).toBe('none');
      // Not the component's region: not the component's to name.
      expect(host.hasAttribute('aria-label')).toBe(false);
    });

    it('keeps a name the page gave the region', async () => {
      const page = await makePage(
        `<empty-tortilla-resizable-handle aria-label="Sidebar width"></empty-tortilla-resizable-handle>`,
      );
      const host = page.root!.matches('empty-tortilla-resizable-handle')
        ? page.root!
        : page.root!.querySelector('empty-tortilla-resizable-handle')!;
      expect(host.getAttribute('role')).toBe('application');
      expect(host.getAttribute('aria-label')).toBe('Sidebar width');
      (host as HTMLElement & { resizeLabel: string }).resizeLabel = 'Resize the sidebar';
      await page.waitForChanges();
      expect(host.getAttribute('aria-label')).toBe('Sidebar width');
    });

    it('has aria-valuenow="50" by default', async () => {
      const page = await makePage(
        `<empty-tortilla-resizable-handle></empty-tortilla-resizable-handle>`,
      );
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="resizable-handle"]')!
          .getAttribute('aria-valuenow'),
      ).toBe('50');
    });

    it('has aria-valuemin="0" and aria-valuemax="100"', async () => {
      const page = await makePage(
        `<empty-tortilla-resizable-handle></empty-tortilla-resizable-handle>`,
      );
      const root = page.root!.querySelector(
        '[data-empty-tortilla-component-name="resizable-handle"]',
      )!;
      expect(root.getAttribute('aria-valuemin')).toBe('0');
      expect(root.getAttribute('aria-valuemax')).toBe('100');
    });

    it('is focusable (tabIndex=0) by default', async () => {
      const page = await makePage(
        `<empty-tortilla-resizable-handle></empty-tortilla-resizable-handle>`,
      );
      const root = page.root!.querySelector(
        '[data-empty-tortilla-component-name="resizable-handle"]',
      ) as HTMLElement;
      expect(root.tabIndex).toBe(0);
    });

    it('reflects disabled', async () => {
      const page = await makePage(
        `<empty-tortilla-resizable-handle></empty-tortilla-resizable-handle>`,
      );
      (page.root as any).disabled = true;
      await page.waitForChanges();
      expect(page.root!.hasAttribute('disabled')).toBe(true);
    });

    it('has data-state="dragging" while the group drags it', async () => {
      const page = await makePage(
        `<empty-tortilla-resizable-handle></empty-tortilla-resizable-handle>`,
      );
      const inner = () =>
        page.root!.querySelector('[data-empty-tortilla-component-name="resizable-handle"]')!;
      expect(inner().getAttribute('data-state')).toBe('default');
      (page.root as any).dragging = true;
      await page.waitForChanges();
      expect(inner().getAttribute('data-state')).toBe('dragging');
    });

    it('is not focusable when disabled', async () => {
      const page = await makePage(
        `<empty-tortilla-resizable-handle disabled></empty-tortilla-resizable-handle>`,
      );
      const root = page.root!.querySelector(
        '[data-empty-tortilla-component-name="resizable-handle"]',
      ) as HTMLElement;
      expect(root.tabIndex).toBe(-1);
    });

    it('has aria-disabled="true" when disabled', async () => {
      const page = await makePage(
        `<empty-tortilla-resizable-handle disabled></empty-tortilla-resizable-handle>`,
      );
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="resizable-handle"]')!
          .getAttribute('aria-disabled'),
      ).toBe('true');
    });

    it('has aria-label="Resize"', async () => {
      const page = await makePage(
        `<empty-tortilla-resizable-handle></empty-tortilla-resizable-handle>`,
      );
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="resizable-handle"]')!
          .getAttribute('aria-label'),
      ).toBe('Resize');
    });
  });

  // ── Size initialization ───────────────────────────────────────────────────

  describe('size initialization', () => {
    it('distributes equal sizes when no defaultSize is set', async () => {
      const page = await makePage(`
        <empty-tortilla-resizable-group>
          <empty-tortilla-resizable-panel></empty-tortilla-resizable-panel>
          <empty-tortilla-resizable-handle></empty-tortilla-resizable-handle>
          <empty-tortilla-resizable-panel></empty-tortilla-resizable-panel>
        </empty-tortilla-resizable-group>
      `);
      const comp = page.rootInstance as any;
      await page.waitForChanges();
      expect(comp.sizes).toEqual([50, 50]);
    });

    it('respects defaultSize on panels', async () => {
      const page = await makePage(`
        <empty-tortilla-resizable-group>
          <empty-tortilla-resizable-panel default-size="30"></empty-tortilla-resizable-panel>
          <empty-tortilla-resizable-handle></empty-tortilla-resizable-handle>
          <empty-tortilla-resizable-panel default-size="70"></empty-tortilla-resizable-panel>
        </empty-tortilla-resizable-group>
      `);
      const comp = page.rootInstance as any;
      await page.waitForChanges();
      expect(comp.sizes).toEqual([30, 70]);
    });

    it('fills unset panel from remaining space', async () => {
      const page = await makePage(`
        <empty-tortilla-resizable-group>
          <empty-tortilla-resizable-panel default-size="30"></empty-tortilla-resizable-panel>
          <empty-tortilla-resizable-handle></empty-tortilla-resizable-handle>
          <empty-tortilla-resizable-panel></empty-tortilla-resizable-panel>
        </empty-tortilla-resizable-group>
      `);
      const comp = page.rootInstance as any;
      await page.waitForChanges();
      expect(comp.sizes).toEqual([30, 70]);
    });
  });

  // ── computeInitialSizes ───────────────────────────────────────────────────

  describe('computeInitialSizes (three panels)', () => {
    it('equally distributes three panels', async () => {
      const page = await makePage(`
        <empty-tortilla-resizable-group>
          <empty-tortilla-resizable-panel></empty-tortilla-resizable-panel>
          <empty-tortilla-resizable-handle></empty-tortilla-resizable-handle>
          <empty-tortilla-resizable-panel></empty-tortilla-resizable-panel>
          <empty-tortilla-resizable-handle></empty-tortilla-resizable-handle>
          <empty-tortilla-resizable-panel></empty-tortilla-resizable-panel>
        </empty-tortilla-resizable-group>
      `);
      const comp = page.rootInstance as any;
      await page.waitForChanges();
      const approx = comp.sizes.map((s: number) => Math.round(s * 10) / 10);
      expect(approx).toEqual([33.3, 33.3, 33.3]);
    });
  });

  // ── applyLayout ───────────────────────────────────────────────────────────

  describe('applyLayout', () => {
    it('sets flexBasis on panel elements matching sizes', async () => {
      const page = await makePage(`
        <empty-tortilla-resizable-group>
          <empty-tortilla-resizable-panel default-size="40"></empty-tortilla-resizable-panel>
          <empty-tortilla-resizable-handle></empty-tortilla-resizable-handle>
          <empty-tortilla-resizable-panel default-size="60"></empty-tortilla-resizable-panel>
        </empty-tortilla-resizable-group>
      `);
      await page.waitForChanges();
      const panels = Array.from(
        page.root!.querySelectorAll('empty-tortilla-resizable-panel'),
      ) as HTMLElement[];
      expect(panels[0].style.flexBasis).toBe('40%');
      expect(panels[1].style.flexBasis).toBe('60%');
    });

    it('sets value prop on handle matching left panel size', async () => {
      const page = await makePage(`
        <empty-tortilla-resizable-group>
          <empty-tortilla-resizable-panel default-size="40"></empty-tortilla-resizable-panel>
          <empty-tortilla-resizable-handle></empty-tortilla-resizable-handle>
          <empty-tortilla-resizable-panel default-size="60"></empty-tortilla-resizable-panel>
        </empty-tortilla-resizable-group>
      `);
      const comp = page.rootInstance as any;
      await page.waitForChanges();
      expect(comp.handles[0].value).toBe(40);
    });
  });

  // ── Keyboard resize ───────────────────────────────────────────────────────

  describe('keyboard resize', () => {
    it('ArrowRight increases left panel by 1%', async () => {
      const page = await makePage(`
        <empty-tortilla-resizable-group>
          <empty-tortilla-resizable-panel default-size="50"></empty-tortilla-resizable-panel>
          <empty-tortilla-resizable-handle></empty-tortilla-resizable-handle>
          <empty-tortilla-resizable-panel default-size="50"></empty-tortilla-resizable-panel>
        </empty-tortilla-resizable-group>
      `);
      const comp = page.rootInstance as any;
      await page.waitForChanges();

      const handle = page.root!.querySelector('empty-tortilla-resizable-handle')!;
      handle.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
      await page.waitForChanges();

      expect(comp.sizes[0]).toBe(51);
      expect(comp.sizes[1]).toBe(49);
    });

    it('ArrowUp / ArrowDown move the handle of a vertical group', async () => {
      const page = await makePage(`
        <empty-tortilla-resizable-group orientation="vertical">
          <empty-tortilla-resizable-panel default-size="50"></empty-tortilla-resizable-panel>
          <empty-tortilla-resizable-handle></empty-tortilla-resizable-handle>
          <empty-tortilla-resizable-panel default-size="50"></empty-tortilla-resizable-panel>
        </empty-tortilla-resizable-group>
      `);
      const comp = page.rootInstance as any;
      await page.waitForChanges();
      const handle = page.root!.querySelector('empty-tortilla-resizable-handle')!;
      handle.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }));
      await page.waitForChanges();
      expect(comp.sizes).toEqual([49, 51]);
      handle.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      handle.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      await page.waitForChanges();
      expect(comp.sizes).toEqual([51, 49]);
      // The inline arrows do nothing on a vertical group.
      handle.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
      await page.waitForChanges();
      expect(comp.sizes).toEqual([51, 49]);
    });

    it('ArrowLeft decreases left panel by 1%', async () => {
      const page = await makePage(`
        <empty-tortilla-resizable-group>
          <empty-tortilla-resizable-panel default-size="50"></empty-tortilla-resizable-panel>
          <empty-tortilla-resizable-handle></empty-tortilla-resizable-handle>
          <empty-tortilla-resizable-panel default-size="50"></empty-tortilla-resizable-panel>
        </empty-tortilla-resizable-group>
      `);
      const comp = page.rootInstance as any;
      await page.waitForChanges();

      const handle = page.root!.querySelector('empty-tortilla-resizable-handle')!;
      handle.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
      await page.waitForChanges();

      expect(comp.sizes[0]).toBe(49);
      expect(comp.sizes[1]).toBe(51);
    });

    it('Shift+ArrowRight steps by 10%', async () => {
      const page = await makePage(`
        <empty-tortilla-resizable-group>
          <empty-tortilla-resizable-panel default-size="50"></empty-tortilla-resizable-panel>
          <empty-tortilla-resizable-handle></empty-tortilla-resizable-handle>
          <empty-tortilla-resizable-panel default-size="50"></empty-tortilla-resizable-panel>
        </empty-tortilla-resizable-group>
      `);
      const comp = page.rootInstance as any;
      await page.waitForChanges();

      const handle = page.root!.querySelector('empty-tortilla-resizable-handle')!;
      handle.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowRight', shiftKey: true, bubbles: true }),
      );
      await page.waitForChanges();

      expect(comp.sizes[0]).toBe(60);
      expect(comp.sizes[1]).toBe(40);
    });

    it('Home collapses left panel to its minSize', async () => {
      const page = await makePage(`
        <empty-tortilla-resizable-group>
          <empty-tortilla-resizable-panel default-size="50" min-size="10"></empty-tortilla-resizable-panel>
          <empty-tortilla-resizable-handle></empty-tortilla-resizable-handle>
          <empty-tortilla-resizable-panel default-size="50"></empty-tortilla-resizable-panel>
        </empty-tortilla-resizable-group>
      `);
      const comp = page.rootInstance as any;
      await page.waitForChanges();

      const handle = page.root!.querySelector('empty-tortilla-resizable-handle')!;
      handle.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
      await page.waitForChanges();

      expect(comp.sizes[0]).toBe(10);
      expect(comp.sizes[1]).toBe(90);
    });

    it('End expands left panel to its maxSize', async () => {
      const page = await makePage(`
        <empty-tortilla-resizable-group>
          <empty-tortilla-resizable-panel default-size="50" max-size="80"></empty-tortilla-resizable-panel>
          <empty-tortilla-resizable-handle></empty-tortilla-resizable-handle>
          <empty-tortilla-resizable-panel default-size="50"></empty-tortilla-resizable-panel>
        </empty-tortilla-resizable-group>
      `);
      const comp = page.rootInstance as any;
      await page.waitForChanges();

      const handle = page.root!.querySelector('empty-tortilla-resizable-handle')!;
      handle.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
      await page.waitForChanges();

      expect(comp.sizes[0]).toBe(80);
      expect(comp.sizes[1]).toBe(20);
    });

    it('disabled handle ignores keyboard events', async () => {
      const page = await makePage(`
        <empty-tortilla-resizable-group>
          <empty-tortilla-resizable-panel default-size="50"></empty-tortilla-resizable-panel>
          <empty-tortilla-resizable-handle disabled></empty-tortilla-resizable-handle>
          <empty-tortilla-resizable-panel default-size="50"></empty-tortilla-resizable-panel>
        </empty-tortilla-resizable-group>
      `);
      const comp = page.rootInstance as any;
      await page.waitForChanges();

      const handle = page.root!.querySelector('empty-tortilla-resizable-handle')!;
      handle.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
      await page.waitForChanges();

      expect(comp.sizes[0]).toBe(50);
      expect(comp.sizes[1]).toBe(50);
    });

    it('keyboard emits emptyTortillaResizableGroupChange', async () => {
      const page = await makePage(`
        <empty-tortilla-resizable-group>
          <empty-tortilla-resizable-panel default-size="50"></empty-tortilla-resizable-panel>
          <empty-tortilla-resizable-handle></empty-tortilla-resizable-handle>
          <empty-tortilla-resizable-panel default-size="50"></empty-tortilla-resizable-panel>
        </empty-tortilla-resizable-group>
      `);
      await page.waitForChanges();
      const changes: any[] = [];
      (page.root as any).addEventListener('emptyTortillaResizableGroupChange', (e: CustomEvent) =>
        changes.push(e.detail),
      );
      const handle = page.root!.querySelector('empty-tortilla-resizable-handle')!;
      handle.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
      await page.waitForChanges();
      expect(changes[0]).toEqual([51, 49]);
    });
  });

  describe('keyboard modifiers', () => {
    it('Alt, Ctrl or Meta + Arrow is left to the browser; Shift still steps by 10%', async () => {
      const page = await makePage(`
        <empty-tortilla-resizable-group>
          <empty-tortilla-resizable-panel default-size="50"></empty-tortilla-resizable-panel>
          <empty-tortilla-resizable-handle></empty-tortilla-resizable-handle>
          <empty-tortilla-resizable-panel default-size="50"></empty-tortilla-resizable-panel>
        </empty-tortilla-resizable-group>
      `);
      const comp = page.rootInstance as any;
      await page.waitForChanges();
      const handle = page.root!.querySelector('empty-tortilla-resizable-handle')!;
      const press = async (init: KeyboardEventInit) => {
        const e = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init });
        handle.dispatchEvent(e);
        await page.waitForChanges();
        return e.defaultPrevented;
      };
      expect(await press({ key: 'ArrowLeft', altKey: true })).toBe(false);
      expect(await press({ key: 'ArrowRight', ctrlKey: true })).toBe(false);
      expect(await press({ key: 'End', metaKey: true })).toBe(false);
      expect(comp.sizes[0]).toBe(50);
      expect(await press({ key: 'ArrowRight', shiftKey: true })).toBe(true);
      expect(comp.sizes[0]).toBe(60);
    });
  });

  // ── Min/max constraints ───────────────────────────────────────────────────

  describe('min/max constraints', () => {
    it('keyboard does not exceed maxSize of left panel', async () => {
      const page = await makePage(`
        <empty-tortilla-resizable-group>
          <empty-tortilla-resizable-panel default-size="79" max-size="80"></empty-tortilla-resizable-panel>
          <empty-tortilla-resizable-handle></empty-tortilla-resizable-handle>
          <empty-tortilla-resizable-panel default-size="21"></empty-tortilla-resizable-panel>
        </empty-tortilla-resizable-group>
      `);
      const comp = page.rootInstance as any;
      await page.waitForChanges();
      const handle = page.root!.querySelector('empty-tortilla-resizable-handle')!;
      handle.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowRight', shiftKey: true, bubbles: true }),
      );
      await page.waitForChanges();
      expect(comp.sizes[0]).toBe(80);
    });

    it('keyboard does not go below minSize of right panel', async () => {
      const page = await makePage(`
        <empty-tortilla-resizable-group>
          <empty-tortilla-resizable-panel default-size="70"></empty-tortilla-resizable-panel>
          <empty-tortilla-resizable-handle></empty-tortilla-resizable-handle>
          <empty-tortilla-resizable-panel default-size="30" min-size="25"></empty-tortilla-resizable-panel>
        </empty-tortilla-resizable-group>
      `);
      const comp = page.rootInstance as any;
      await page.waitForChanges();
      const handle = page.root!.querySelector('empty-tortilla-resizable-handle')!;
      handle.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowRight', shiftKey: true, bubbles: true }),
      );
      await page.waitForChanges();
      expect(comp.sizes[1]).toBe(25);
      expect(comp.sizes[0]).toBe(75);
    });
  });

  // ── Accessibility ─────────────────────────────────────────────────────────

  describe('accessibility', () => {
    it('axe passes — horizontal two-panel', async () => {
      const page = await makePage(`
        <empty-tortilla-resizable-group aria-label="Code editor">
          <empty-tortilla-resizable-panel>Panel A</empty-tortilla-resizable-panel>
          <empty-tortilla-resizable-handle></empty-tortilla-resizable-handle>
          <empty-tortilla-resizable-panel>Panel B</empty-tortilla-resizable-panel>
        </empty-tortilla-resizable-group>
      `);
      await page.waitForChanges();
      const results = await axe(page.root!);
      expect(results.violations).toEqual([]);
    });

    it('axe passes — disabled handle', async () => {
      const page = await makePage(`
        <empty-tortilla-resizable-group aria-label="Layout">
          <empty-tortilla-resizable-panel>A</empty-tortilla-resizable-panel>
          <empty-tortilla-resizable-handle disabled></empty-tortilla-resizable-handle>
          <empty-tortilla-resizable-panel>B</empty-tortilla-resizable-panel>
        </empty-tortilla-resizable-group>
      `);
      await page.waitForChanges();
      const results = await axe(page.root!);
      expect(results.violations).toEqual([]);
    });
  });

  // ── Collapsible panels ────────────────────────────────────────────────────

  describe('collapsible panels', () => {
    const THREE = `
      <empty-tortilla-resizable-group>
        <empty-tortilla-resizable-panel default-size="30" min-size="20" collapsible collapsed-size="5"></empty-tortilla-resizable-panel>
        <empty-tortilla-resizable-handle></empty-tortilla-resizable-handle>
        <empty-tortilla-resizable-panel default-size="50" min-size="10"></empty-tortilla-resizable-panel>
        <empty-tortilla-resizable-handle></empty-tortilla-resizable-handle>
        <empty-tortilla-resizable-panel default-size="20" min-size="10"></empty-tortilla-resizable-panel>
      </empty-tortilla-resizable-group>
    `;

    async function setup(html = THREE) {
      const page = await makePage(html);
      await page.waitForChanges();
      const comp = page.rootInstance as any;
      const changes: number[][] = [];
      const collapses: Array<{ index: number; collapsed: boolean }> = [];
      page.root!.addEventListener('emptyTortillaResizableGroupChange', (e) =>
        changes.push((e as CustomEvent).detail),
      );
      page.root!.addEventListener('emptyTortillaResizableGroupCollapseChange', (e) =>
        collapses.push((e as CustomEvent).detail),
      );
      const panels = Array.from(page.root!.querySelectorAll('empty-tortilla-resizable-panel'));
      const handles = Array.from(page.root!.querySelectorAll('empty-tortilla-resizable-handle'));
      const key = async (k: string, i = 0) => {
        handles[i].dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
        await page.waitForChanges();
      };
      return { page, comp, changes, collapses, panels, handles, key };
    }

    it('marks collapsible panels expanded', async () => {
      const { panels } = await setup();
      expect(panels[0].getAttribute('data-state')).toBe('expanded');
      expect(panels[1].hasAttribute('data-state')).toBe(false);
    });

    it('collapse() folds to collapsedSize and gives the space to the next panel', async () => {
      const { page, comp, panels, changes, collapses } = await setup();
      await comp.collapse(0);
      await page.waitForChanges();
      expect(comp.sizes).toEqual([5, 75, 20]);
      expect(panels[0].getAttribute('data-state')).toBe('collapsed');
      expect(collapses).toEqual([{ index: 0, collapsed: true }]);
      expect(changes.at(-1)).toEqual([5, 75, 20]);
    });

    it('a panel collapsed to 0 % is inert until it expands', async () => {
      // Focus moving to the handle is covered in e2e (mock-doc has no focus).
      const { page, comp, panels } = await setup(
        THREE.replace('collapsed-size="5"', 'collapsed-size="0"'),
      );
      await comp.collapse(0);
      await page.waitForChanges();
      expect(panels[0].hasAttribute('inert')).toBe(true);
      await comp.expand(0);
      await page.waitForChanges();
      expect(panels[0].hasAttribute('inert')).toBe(false);
    });

    it('a panel collapsed to a visible size (a rail) is not inert', async () => {
      const { page, comp, panels } = await setup();
      await comp.collapse(0);
      await page.waitForChanges();
      expect(panels[0].hasAttribute('inert')).toBe(false);
    });

    it('expand() restores the size it had before collapsing', async () => {
      const { page, comp, panels, collapses } = await setup();
      await comp.collapse(0);
      await comp.expand(0);
      await page.waitForChanges();
      expect(comp.sizes).toEqual([30, 50, 20]);
      expect(panels[0].getAttribute('data-state')).toBe('expanded');
      expect(collapses.at(-1)).toEqual({ index: 0, collapsed: false });
    });

    it('ignores collapse() on a panel that is not collapsible', async () => {
      const { comp } = await setup();
      await comp.collapse(1);
      expect(comp.sizes).toEqual([30, 50, 20]);
    });

    it('the panel’s own collapse()/expand() reach the group', async () => {
      const { page, comp, panels } = await setup();
      await (panels[0] as any).collapse();
      await page.waitForChanges();
      expect(comp.sizes[0]).toBe(5);
      await (panels[0] as any).expand();
      await page.waitForChanges();
      expect(comp.sizes[0]).toBe(30);
    });

    it('Enter on the handle toggles the collapsible panel before it', async () => {
      const { comp, key } = await setup();
      await key('Enter');
      expect(comp.sizes[0]).toBe(5);
      await key('Enter');
      expect(comp.sizes[0]).toBe(30);
    });

    it('Enter toggles the panel after the handle when only that one is collapsible', async () => {
      const { comp, key } = await setup(`
        <empty-tortilla-resizable-group>
          <empty-tortilla-resizable-panel default-size="60"></empty-tortilla-resizable-panel>
          <empty-tortilla-resizable-handle></empty-tortilla-resizable-handle>
          <empty-tortilla-resizable-panel default-size="40" min-size="20" collapsible></empty-tortilla-resizable-panel>
        </empty-tortilla-resizable-group>
      `);
      await key('Enter');
      expect(comp.sizes).toEqual([100, 0]);
    });

    it('Home snaps a collapsible panel shut instead of stopping at minSize', async () => {
      const { comp, key, panels, collapses } = await setup();
      await key('Home');
      expect(comp.sizes[0]).toBe(5);
      expect(panels[0].getAttribute('data-state')).toBe('collapsed');
      expect(collapses).toEqual([{ index: 0, collapsed: true }]);
    });

    it('a resize that lands below halfway snaps shut, above halfway stops at minSize', async () => {
      const { comp } = await setup();
      // Halfway between collapsedSize 5 and minSize 20 is 12.5.
      expect(comp.resizePair(0, [30, 50, 20], -17)[0]).toBe(20);
      expect(comp.resizePair(0, [30, 50, 20], -18)[0]).toBe(5);
      // A drag back out of collapsed follows the same halfway line.
      expect(comp.resizePair(0, [5, 75, 20], 7)[0]).toBe(5);
      expect(comp.resizePair(0, [5, 75, 20], 8)[0]).toBe(20);
    });

    it('an arrow key that grows a collapsed panel opens it at minSize', async () => {
      const { page, comp, key, collapses } = await setup();
      await comp.collapse(0);
      await page.waitForChanges();
      await key('ArrowRight');
      expect(comp.sizes[0]).toBe(20);
      expect(collapses.at(-1)).toEqual({ index: 0, collapsed: false });
      await key('ArrowLeft');
      expect(comp.sizes[0]).toBe(20);
    });

    it('a collapsible panel with minSize 0 only folds through collapse()', async () => {
      const { page, comp, key, panels } = await setup(`
        <empty-tortilla-resizable-group>
          <empty-tortilla-resizable-panel default-size="40" collapsible></empty-tortilla-resizable-panel>
          <empty-tortilla-resizable-handle></empty-tortilla-resizable-handle>
          <empty-tortilla-resizable-panel default-size="60"></empty-tortilla-resizable-panel>
        </empty-tortilla-resizable-group>
      `);
      await key('Home');
      expect(comp.sizes[0]).toBe(0);
      expect(panels[0].getAttribute('data-state')).toBe('expanded');
      await key('End');
      await comp.collapse(0);
      await page.waitForChanges();
      expect(panels[0].getAttribute('data-state')).toBe('collapsed');
      await key('ArrowLeft');
      expect(panels[0].getAttribute('data-state')).toBe('collapsed');
    });

    it('reset() restores the initial sizes and expands', async () => {
      const { page, comp, key, panels } = await setup();
      await comp.collapse(0);
      await key('ArrowRight', 1);
      await comp.reset();
      await page.waitForChanges();
      expect(comp.sizes).toEqual([30, 50, 20]);
      expect(panels[0].getAttribute('data-state')).toBe('expanded');
    });

    it('double-clicking a handle resets, unless resetOnDoubleClick is off', async () => {
      const { page, comp, key, handles } = await setup();
      await key('ArrowRight');
      handles[0].dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
      await page.waitForChanges();
      expect(comp.sizes).toEqual([30, 50, 20]);

      (page.root as any).resetOnDoubleClick = false;
      await page.waitForChanges();
      await key('ArrowRight');
      handles[0].dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
      await page.waitForChanges();
      expect(comp.sizes[0]).toBe(31);
    });

    it('passes axe with a collapsed panel', async () => {
      const { page, comp } = await setup();
      await comp.collapse(0);
      await page.waitForChanges();
      const results = await axe(page.root!);
      expect(results.violations).toEqual([]);
    });
  });

  describe('later changes', () => {
    const TWO = `
      <empty-tortilla-resizable-group>
        <empty-tortilla-resizable-panel default-size="30"></empty-tortilla-resizable-panel>
        <empty-tortilla-resizable-handle></empty-tortilla-resizable-handle>
        <empty-tortilla-resizable-panel></empty-tortilla-resizable-panel>
      </empty-tortilla-resizable-group>
    `;

    it('re-lays the panels and handles out when orientation changes after load', async () => {
      const page = await makePage(TWO);
      await page.waitForChanges();
      (page.root as any).orientation = 'vertical';
      await page.waitForChanges();
      const panels = Array.from(
        page.root!.querySelectorAll<HTMLElement>('empty-tortilla-resizable-panel'),
      );
      const handle = page.root!.querySelector('empty-tortilla-resizable-handle') as any;
      expect(handle.orientation).toBe('vertical');
      expect(panels[0].style.height).toBe('30%');
      expect(panels[0].style.width).toBe('100%');
      expect(panels[1].style.height).toBe('70%');
      expect(
        handle
          .querySelector('[data-empty-tortilla-component-name="resizable-handle"]')
          .getAttribute('aria-orientation'),
      ).toBe('horizontal');
    });

    it('reads a panel defaultSize set as a property, not only the attribute', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: '<div id="mount"></div>' });
      const group = page.doc.createElement('empty-tortilla-resizable-group');
      const a = page.doc.createElement('empty-tortilla-resizable-panel') as any;
      a.defaultSize = 25;
      const handle = page.doc.createElement('empty-tortilla-resizable-handle');
      const b = page.doc.createElement('empty-tortilla-resizable-panel');
      group.append(a, handle, b);
      page.doc.querySelector('#mount')!.appendChild(group);
      await page.waitForChanges();
      expect(a.style.flexBasis).toBe('25%');
      expect((b as HTMLElement).style.flexBasis).toBe('75%');
    });
  });

  describe('after a DOM move', () => {
    it('keeps the sizes and collapsed state when the panels are the same', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<div id="a"><empty-tortilla-resizable-group>
          <empty-tortilla-resizable-panel collapsible></empty-tortilla-resizable-panel>
          <empty-tortilla-resizable-handle></empty-tortilla-resizable-handle>
          <empty-tortilla-resizable-panel></empty-tortilla-resizable-panel>
          <empty-tortilla-resizable-handle></empty-tortilla-resizable-handle>
          <empty-tortilla-resizable-panel></empty-tortilla-resizable-panel>
        </empty-tortilla-resizable-group></div><div id="b"></div>`,
      });
      const group = page.body.querySelector('empty-tortilla-resizable-group') as any;
      await group.resizeBy(1, 10);
      await group.collapse(0);
      await page.waitForChanges();
      const bases = () =>
        Array.from(group.querySelectorAll('empty-tortilla-resizable-panel')).map(
          (p: any) => p.style.flexBasis,
        );
      const before = bases();
      expect(before[0]).toBe('0%');
      const changes: unknown[] = [];
      group.addEventListener('emptyTortillaResizableGroupChange', (e: CustomEvent) =>
        changes.push(e.detail),
      );
      page.body.querySelector('#b')!.appendChild(group);
      await page.waitForChanges();
      expect(bases()).toEqual(before);
      expect(
        group.querySelector('empty-tortilla-resizable-panel')!.getAttribute('data-state'),
      ).toBe('collapsed');
      expect(changes).toEqual([]);
    });
  });

  describe('separator range and controls (APG window splitter)', () => {
    it('reports the primary panel limits as aria-valuemin/max and points aria-controls at it', async () => {
      const page = await makePage(`
        <empty-tortilla-resizable-group>
          <empty-tortilla-resizable-panel default-size="30" min-size="20" max-size="60"></empty-tortilla-resizable-panel>
          <empty-tortilla-resizable-handle></empty-tortilla-resizable-handle>
          <empty-tortilla-resizable-panel></empty-tortilla-resizable-panel>
        </empty-tortilla-resizable-group>
      `);
      await page.waitForChanges();
      const first = page.root!.querySelector('empty-tortilla-resizable-panel')!;
      const sep = page.root!.querySelector(
        '[data-empty-tortilla-component-name="resizable-handle"]',
      )!;
      expect(sep.getAttribute('aria-valuemin')).toBe('20');
      expect(sep.getAttribute('aria-valuemax')).toBe('60');
      expect(first.id).not.toBe('');
      expect(sep.getAttribute('aria-controls')).toBe(first.id);
    });

    it('bounds the range by the next panel too, and keeps a consumer id', async () => {
      const page = await makePage(`
        <empty-tortilla-resizable-group>
          <empty-tortilla-resizable-panel id="side" default-size="30"></empty-tortilla-resizable-panel>
          <empty-tortilla-resizable-handle></empty-tortilla-resizable-handle>
          <empty-tortilla-resizable-panel min-size="25" max-size="80"></empty-tortilla-resizable-panel>
        </empty-tortilla-resizable-group>
      `);
      await page.waitForChanges();
      const sep = page.root!.querySelector(
        '[data-empty-tortilla-component-name="resizable-handle"]',
      )!;
      // The pair spans 100 %: the next panel's max 80 leaves at least 20, its min 25 at most 75.
      expect(sep.getAttribute('aria-valuemin')).toBe('20');
      expect(sep.getAttribute('aria-valuemax')).toBe('75');
      expect(sep.getAttribute('aria-controls')).toBe('side');
    });

    it('a collapsible primary panel reaches down to its collapsed size', async () => {
      const page = await makePage(`
        <empty-tortilla-resizable-group>
          <empty-tortilla-resizable-panel default-size="30" min-size="20" collapsible collapsed-size="5"></empty-tortilla-resizable-panel>
          <empty-tortilla-resizable-handle></empty-tortilla-resizable-handle>
          <empty-tortilla-resizable-panel></empty-tortilla-resizable-panel>
        </empty-tortilla-resizable-group>
      `);
      await page.waitForChanges();
      const sep = page.root!.querySelector(
        '[data-empty-tortilla-component-name="resizable-handle"]',
      )!;
      expect(sep.getAttribute('aria-valuemin')).toBe('5');
    });
  });

  describe('resizeBy() (a non-drag pointer alternative, WCAG 2.5.7)', () => {
    it('moves a handle by a percentage, within the limits, and emits a change', async () => {
      const page = await makePage(`
        <empty-tortilla-resizable-group>
          <empty-tortilla-resizable-panel default-size="30" max-size="45"></empty-tortilla-resizable-panel>
          <empty-tortilla-resizable-handle></empty-tortilla-resizable-handle>
          <empty-tortilla-resizable-panel></empty-tortilla-resizable-panel>
        </empty-tortilla-resizable-group>
      `);
      await page.waitForChanges();
      const changes: number[][] = [];
      page.root!.addEventListener('emptyTortillaResizableGroupChange', (e) =>
        changes.push((e as CustomEvent).detail),
      );
      const group = page.root as any;
      await group.resizeBy(0, 10);
      await page.waitForChanges();
      expect(group.querySelector('empty-tortilla-resizable-panel').style.flexBasis).toBe('40%');
      expect(changes).toEqual([[40, 60]]);
      await group.resizeBy(0, 10);
      await page.waitForChanges();
      expect(changes[1]).toEqual([45, 55]);
      // Out of range: no handle 5.
      await group.resizeBy(5, 10);
      expect(changes).toHaveLength(2);
    });
  });

  describe('focus styling hook', () => {
    it('outerClass lands on the focusable separator, so a :focus-visible class can match', async () => {
      const page = await makePage(
        `<empty-tortilla-resizable-handle outer-class="ring"></empty-tortilla-resizable-handle>`,
      );
      const focusable = page.root!.querySelector('[tabindex="0"]')!;
      expect(focusable.getAttribute('role')).toBe('separator');
      expect(focusable.classList.contains('ring')).toBe(true);
    });
  });
});
