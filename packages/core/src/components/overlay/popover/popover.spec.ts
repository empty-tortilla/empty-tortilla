import { vi } from 'vitest';
import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaPopover } from './popover';

describe('empty-tortilla-popover', () => {
  describe('rendering', () => {
    it('renders root, trigger wrapper, and panel', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaPopover],
        html: `
          <empty-tortilla-popover>
            <button slot="trigger">Open</button>
            <p>Panel content</p>
          </empty-tortilla-popover>
        `,
      });
      expect(
        page.root!.querySelector('[data-empty-tortilla-component-name="popover"]'),
      ).not.toBeNull();
      expect(page.root!.querySelector('[data-part="trigger"]')).not.toBeNull();
      expect(page.root!.querySelector('[data-part="panel"]')).not.toBeNull();
    });

    it('panel is hidden by default', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaPopover],
        html: `
          <empty-tortilla-popover>
            <button slot="trigger">Open</button>
            <p>Panel</p>
          </empty-tortilla-popover>
        `,
      });
      const panel = page.root!.querySelector('[data-part="panel"]');
      expect(panel!.getAttribute('data-state')).toBe('closed');
      expect(panel!.hasAttribute('hidden')).toBe(true);
    });

    it('panel has role="dialog" when label is provided', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaPopover],
        html: `
          <empty-tortilla-popover label="Settings">
            <button slot="trigger">Open</button>
            <p>Panel</p>
          </empty-tortilla-popover>
        `,
      });
      const panel = page.root!.querySelector('[data-part="panel"]');
      expect(panel!.getAttribute('role')).toBe('dialog');
      expect(panel!.getAttribute('aria-label')).toBe('Settings');
    });

    it('without a label, the panel that takes focus (focusOnOpen) is a dialog named by its trigger', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaPopover],
        html: `
          <empty-tortilla-popover>
            <button slot="trigger">Open</button>
            <p>Panel</p>
          </empty-tortilla-popover>
        `,
      });
      const panel = page.root!.querySelector('[data-part="panel"]')!;
      const trigger = page.root!.querySelector('[data-part="trigger"]')!;
      expect(panel.getAttribute('role')).toBe('dialog');
      expect(panel.getAttribute('aria-labelledby')).toBe(trigger.id);
      expect(panel.getAttribute('tabindex')).toBe('-1');
      expect(panel.hasAttribute('aria-modal')).toBe(false);
    });

    it('panel has no role when label is not provided and focusOnOpen is false, or in hover/manual mode', async () => {
      for (const attrs of ['focus-on-open="false"', 'open-on="hover"', 'open-on="manual"']) {
        const page = await newSpecPage({
          components: [EmptyTortillaPopover],
          html: `
            <empty-tortilla-popover ${attrs}>
              <button slot="trigger">Open</button>
              <p>Panel</p>
            </empty-tortilla-popover>
          `,
        });
        const panel = page.root!.querySelector('[data-part="panel"]')!;
        expect(panel.getAttribute('role')).toBeNull();
        expect(panel.hasAttribute('aria-labelledby')).toBe(false);
        expect(panel.hasAttribute('tabindex')).toBe(false);
      }
    });

    it('defaultOpen opens the panel on load', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaPopover],
        html: `
          <empty-tortilla-popover default-open>
            <button slot="trigger">Open</button>
            <p>Panel</p>
          </empty-tortilla-popover>
        `,
      });
      const panel = page.root!.querySelector('[data-part="panel"]');
      expect(panel!.getAttribute('data-state')).toBe('open');
      expect(panel!.hasAttribute('hidden')).toBe(false);
    });

    it('does not render arrow by default', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaPopover],
        html: `
          <empty-tortilla-popover>
            <button slot="trigger">Open</button>
            <p>Panel</p>
          </empty-tortilla-popover>
        `,
      });
      expect(page.root!.querySelector('[data-part="arrow"]')).toBeNull();
    });

    it('renders arrow when show-arrow is set', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaPopover],
        html: `
          <empty-tortilla-popover show-arrow>
            <button slot="trigger">Open</button>
            <p>Panel</p>
          </empty-tortilla-popover>
        `,
      });
      expect(page.root!.querySelector('[data-part="arrow"]')).not.toBeNull();
    });

    it('applies panelClass to the panel', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaPopover],
        html: `
          <empty-tortilla-popover panel-class="my-panel">
            <button slot="trigger">Open</button>
            <p>Panel</p>
          </empty-tortilla-popover>
        `,
      });
      expect(page.root!.querySelector('[data-part="panel"]')!.classList.contains('my-panel')).toBe(
        true,
      );
    });
  });

  describe('open / close', () => {
    it('show() opens the panel', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaPopover],
        html: `
          <empty-tortilla-popover>
            <button slot="trigger">Open</button>
            <p>Panel</p>
          </empty-tortilla-popover>
        `,
      });
      await (page.rootInstance as EmptyTortillaPopover).show();
      await page.waitForChanges();
      const panel = page.root!.querySelector('[data-part="panel"]');
      expect(panel!.getAttribute('data-state')).toBe('open');
      expect(panel!.hasAttribute('hidden')).toBe(false);
    });

    it('hide() closes the panel', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaPopover],
        html: `
          <empty-tortilla-popover default-open>
            <button slot="trigger">Open</button>
            <p>Panel</p>
          </empty-tortilla-popover>
        `,
      });
      await (page.rootInstance as EmptyTortillaPopover).hide();
      await page.waitForChanges();
      const panel = page.root!.querySelector('[data-part="panel"]');
      expect(panel!.getAttribute('data-state')).toBe('closed');
      expect(panel!.hasAttribute('hidden')).toBe(true);
    });

    it('emits emptyTortillaPopoverOpen when opening', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaPopover],
        html: `
          <empty-tortilla-popover>
            <button slot="trigger">Open</button>
            <p>Panel</p>
          </empty-tortilla-popover>
        `,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaPopoverOpen', spy);
      await (page.rootInstance as EmptyTortillaPopover).show();
      await page.waitForChanges();
      expect(spy).toHaveBeenCalledTimes(1);
    });

    it('emits emptyTortillaPopoverClose when closing', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaPopover],
        html: `
          <empty-tortilla-popover default-open>
            <button slot="trigger">Open</button>
            <p>Panel</p>
          </empty-tortilla-popover>
        `,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaPopoverClose', spy);
      await (page.rootInstance as EmptyTortillaPopover).hide();
      await page.waitForChanges();
      expect(spy).toHaveBeenCalledTimes(1);
    });

    it('controlled open prop opens and closes panel', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaPopover],
        html: `
          <empty-tortilla-popover>
            <button slot="trigger">Open</button>
            <p>Panel</p>
          </empty-tortilla-popover>
        `,
      });
      const instance = page.rootInstance as any;
      instance.open = true;
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="panel"]')!.getAttribute('data-state')).toBe(
        'open',
      );

      instance.open = false;
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="panel"]')!.getAttribute('data-state')).toBe(
        'closed',
      );
    });
  });

  describe('openOn', () => {
    it('openOn="dblclick": show()/hide() still work', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaPopover],
        html: `
          <empty-tortilla-popover open-on="dblclick">
            <button slot="trigger">Double-click me</button>
            <p>Panel</p>
          </empty-tortilla-popover>
        `,
      });
      await (page.rootInstance as EmptyTortillaPopover).show();
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="panel"]')!.getAttribute('data-state')).toBe(
        'open',
      );
      await (page.rootInstance as EmptyTortillaPopover).hide();
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="panel"]')!.getAttribute('data-state')).toBe(
        'closed',
      );
    });

    it('openOn="hover": show()/hide() still work', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaPopover],
        html: `
          <empty-tortilla-popover open-on="hover">
            <button slot="trigger">Hover me</button>
            <p>Hover panel</p>
          </empty-tortilla-popover>
        `,
      });
      await (page.rootInstance as EmptyTortillaPopover).show();
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="panel"]')!.getAttribute('data-state')).toBe(
        'open',
      );
      await (page.rootInstance as EmptyTortillaPopover).hide();
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="panel"]')!.getAttribute('data-state')).toBe(
        'closed',
      );
    });

    it('openOn="hover": emits emptyTortillaPopoverOpen on show()', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaPopover],
        html: `
          <empty-tortilla-popover open-on="hover">
            <button slot="trigger">Hover me</button>
            <p>Panel</p>
          </empty-tortilla-popover>
        `,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaPopoverOpen', spy);
      await (page.rootInstance as EmptyTortillaPopover).show();
      await page.waitForChanges();
      expect(spy).toHaveBeenCalledTimes(1);
    });
  });

  describe('accessibility', () => {
    it('passes axe audit — closed', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaPopover],
        html: `
          <empty-tortilla-popover label="Popover">
            <button slot="trigger">Open popover</button>
            <p>Popover content</p>
          </empty-tortilla-popover>
        `,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe audit — open', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaPopover],
        html: `
          <empty-tortilla-popover label="Popover">
            <button slot="trigger">Open popover</button>
            <p>Popover content</p>
          </empty-tortilla-popover>
        `,
      });
      await (page.rootInstance as EmptyTortillaPopover).show();
      await page.waitForChanges();
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe audit — openOn="hover"', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaPopover],
        html: `
          <empty-tortilla-popover open-on="hover" label="Info card">
            <button slot="trigger">Hover me</button>
            <p>Hover panel content</p>
          </empty-tortilla-popover>
        `,
      });
      await (page.rootInstance as EmptyTortillaPopover).show();
      await page.waitForChanges();
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });
  });

  it('watches its panel’s size only while open', async () => {
    const made: { watched: Set<Element> }[] = [];
    vi.stubGlobal(
      'ResizeObserver',
      class {
        watched = new Set<Element>();
        constructor() {
          made.push(this);
        }
        observe(el: Element) {
          this.watched.add(el);
        }
        unobserve(el: Element) {
          this.watched.delete(el);
        }
        disconnect() {
          this.watched.clear();
        }
      },
    );
    try {
      const page = await newSpecPage({
        components: [EmptyTortillaPopover],
        html: `<empty-tortilla-popover><button slot="trigger">Open</button><p>Body</p></empty-tortilla-popover>`,
      });
      const el = page.rootInstance as EmptyTortillaPopover;
      const panel = page.root!.querySelector('[data-part="panel"]')!;
      expect(made).toEqual([]);
      await el.show();
      await page.waitForChanges();
      expect(made.length).toBe(1);
      expect(made[0].watched.has(panel)).toBe(true);
      await el.hide();
      await page.waitForChanges();
      expect(made[0].watched.size).toBe(0);
      // Open again, then out of the document: a new watch, and that one goes too.
      await el.show();
      await page.waitForChanges();
      expect(made.length).toBe(2);
      expect(made[1].watched.has(panel)).toBe(true);
      page.root!.remove();
      expect(made[1].watched.size).toBe(0);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('attaches its window listeners only while open, and a host aria-label names the panel', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaPopover],
      html: `<empty-tortilla-popover aria-label="Filters"><button slot="trigger">Open</button><p>Body</p></empty-tortilla-popover>`,
    });
    const add = vi.spyOn(page.win, 'addEventListener');
    const remove = vi.spyOn(page.win, 'removeEventListener');
    const el = page.rootInstance as EmptyTortillaPopover;
    expect(add).not.toHaveBeenCalled();
    await el.show();
    await page.waitForChanges();
    expect(add.mock.calls.map((c) => c[0]).sort()).toEqual(
      ['click', 'keydown', 'pointerdown', 'resize', 'scroll'].sort(),
    );
    await el.hide();
    await page.waitForChanges();
    expect(remove.mock.calls.map((c) => c[0]).sort()).toEqual(
      ['click', 'keydown', 'pointerdown', 'resize', 'scroll'].sort(),
    );
    const panel = page.root!.querySelector('[data-part="panel"]')!;
    expect(panel.getAttribute('role')).toBe('dialog');
    expect(panel.getAttribute('aria-label')).toBe('Filters');
    expect(page.root!.hasAttribute('aria-label')).toBe(false);
  });
});
