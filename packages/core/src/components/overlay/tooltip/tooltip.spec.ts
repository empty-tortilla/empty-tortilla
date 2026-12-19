import { vi } from 'vitest';
import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaTooltip } from './tooltip';
import { EmptyTortillaPopover } from '../popover/popover';

describe('empty-tortilla-tooltip', () => {
  describe('rendering', () => {
    it('renders the tooltip bubble with role="tooltip"', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaTooltip, EmptyTortillaPopover],
        html: `
          <empty-tortilla-tooltip>
            <button slot="trigger">Hover me</button>
            Tooltip content
          </empty-tortilla-tooltip>
        `,
      });
      const bubble = page.root!.querySelector('[data-empty-tortilla-component-name="tooltip"]');
      expect(bubble).not.toBeNull();
      expect(bubble!.getAttribute('role')).toBe('tooltip');
    });

    it('is hidden by default (data-state="closed")', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaTooltip, EmptyTortillaPopover],
        html: `
          <empty-tortilla-tooltip>
            <button slot="trigger">Hover me</button>
            Tooltip content
          </empty-tortilla-tooltip>
        `,
      });
      const bubble = page.root!.querySelector('[data-empty-tortilla-component-name="tooltip"]');
      expect(bubble!.getAttribute('data-state')).toBe('closed');
      expect(bubble!.hasAttribute('hidden')).toBe(true);
    });

    it('renders the arrow when showArrow is true (default)', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaTooltip, EmptyTortillaPopover],
        html: `
          <empty-tortilla-tooltip>
            <button slot="trigger">Hover me</button>
            Tooltip content
          </empty-tortilla-tooltip>
        `,
      });
      const arrowEl = page.root!.querySelector('[data-part="arrow"]');
      expect(arrowEl).not.toBeNull();
    });

    it('does not render the arrow when show-arrow="false"', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaTooltip, EmptyTortillaPopover],
        html: `
          <empty-tortilla-tooltip show-arrow="false">
            <button slot="trigger">Hover me</button>
            Tooltip content
          </empty-tortilla-tooltip>
        `,
      });
      const arrowEl = page.root!.querySelector('[data-part="arrow"]');
      expect(arrowEl).toBeNull();
    });

    it('tooltip bubble has a unique id', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaTooltip, EmptyTortillaPopover],
        html: `
          <empty-tortilla-tooltip>
            <button slot="trigger">Hover me</button>
            Tooltip content
          </empty-tortilla-tooltip>
        `,
      });
      const bubble = page.root!.querySelector('[data-empty-tortilla-component-name="tooltip"]');
      expect(bubble!.id).toMatch(/^empty-tortilla-tooltip-[0-9a-f-]+$/);
    });

    it('applies outerClass to the bubble', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaTooltip, EmptyTortillaPopover],
        html: `
          <empty-tortilla-tooltip outer-class="my-tooltip">
            <button slot="trigger">Hover me</button>
            Content
          </empty-tortilla-tooltip>
        `,
      });
      const bubble = page.root!.querySelector('[data-empty-tortilla-component-name="tooltip"]');
      expect(bubble!.classList.contains('my-tooltip')).toBe(true);
    });

    it('applies panelClass to the panel that holds the bubble and the arrow', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaTooltip, EmptyTortillaPopover],
        html: `
          <empty-tortilla-tooltip panel-class="my-panel">
            <button slot="trigger">Hover me</button>
            Content
          </empty-tortilla-tooltip>
        `,
      });
      const panel = page.root!.querySelector('[data-part="panel"]')!;
      expect(panel.classList.contains('my-panel')).toBe(true);
      // One element appears for both: the entrance animation on it carries the arrow too.
      const bubble = page.root!.querySelector('[data-empty-tortilla-component-name="tooltip"]')!;
      const arrow = page.root!.querySelector('[data-part="arrow"]')!;
      expect(bubble.parentElement).toBe(panel);
      expect(arrow.parentElement).toBe(panel);
    });

    it('applies arrowClass to the arrow', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaTooltip, EmptyTortillaPopover],
        html: `
          <empty-tortilla-tooltip arrow-class="my-arrow">
            <button slot="trigger">Hover me</button>
            Content
          </empty-tortilla-tooltip>
        `,
      });
      const arrowEl = page.root!.querySelector('[data-part="arrow"]');
      expect(arrowEl!.classList.contains('my-arrow')).toBe(true);
    });
  });

  describe('open/close state', () => {
    it('show() method opens the tooltip', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaTooltip, EmptyTortillaPopover],
        html: `
          <empty-tortilla-tooltip>
            <button slot="trigger">Hover me</button>
            Content
          </empty-tortilla-tooltip>
        `,
      });
      await (page.rootInstance as EmptyTortillaTooltip).show();
      await page.waitForChanges();
      const bubble = page.root!.querySelector('[data-empty-tortilla-component-name="tooltip"]');
      expect(bubble!.getAttribute('data-state')).toBe('open');
      expect(bubble!.hasAttribute('hidden')).toBe(false);
    });

    it('hide() method closes the tooltip', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaTooltip, EmptyTortillaPopover],
        html: `
          <empty-tortilla-tooltip>
            <button slot="trigger">Hover me</button>
            Content
          </empty-tortilla-tooltip>
        `,
      });
      await (page.rootInstance as EmptyTortillaTooltip).show();
      await page.waitForChanges();
      await (page.rootInstance as EmptyTortillaTooltip).hide();
      await page.waitForChanges();
      const bubble = page.root!.querySelector('[data-empty-tortilla-component-name="tooltip"]');
      expect(bubble!.getAttribute('data-state')).toBe('closed');
      expect(bubble!.hasAttribute('hidden')).toBe(true);
    });

    it('emits emptyTortillaTooltipOpen when opening', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaTooltip, EmptyTortillaPopover],
        html: `
          <empty-tortilla-tooltip>
            <button slot="trigger">Hover me</button>
            Content
          </empty-tortilla-tooltip>
        `,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaTooltipOpen', spy);
      await (page.rootInstance as EmptyTortillaTooltip).show();
      await page.waitForChanges();
      expect(spy).toHaveBeenCalledTimes(1);
    });

    it('emits emptyTortillaTooltipClose when closing', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaTooltip, EmptyTortillaPopover],
        html: `
          <empty-tortilla-tooltip>
            <button slot="trigger">Hover me</button>
            Content
          </empty-tortilla-tooltip>
        `,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaTooltipClose', spy);
      await (page.rootInstance as EmptyTortillaTooltip).show();
      await page.waitForChanges();
      await (page.rootInstance as EmptyTortillaTooltip).hide();
      await page.waitForChanges();
      expect(spy).toHaveBeenCalledTimes(1);
    });
  });

  describe('accessibility', () => {
    it('passes axe audit — closed (tooltip hidden)', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaTooltip, EmptyTortillaPopover],
        html: `
          <empty-tortilla-tooltip>
            <button slot="trigger">Settings</button>
            Open settings
          </empty-tortilla-tooltip>
        `,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe audit — open (tooltip visible)', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaTooltip, EmptyTortillaPopover],
        html: `
          <empty-tortilla-tooltip>
            <button slot="trigger">Settings</button>
            Open settings
          </empty-tortilla-tooltip>
        `,
      });
      await (page.rootInstance as EmptyTortillaTooltip).show();
      await page.waitForChanges();
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });
  });

  describe('aria-describedby', () => {
    it('adds its id to an existing aria-describedby list instead of replacing it', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaTooltip, EmptyTortillaPopover],
        html: `
          <empty-tortilla-tooltip>
            <button slot="trigger" aria-describedby="hint error">Trigger</button>
            Content
          </empty-tortilla-tooltip>
        `,
      });
      const id = page.root!.querySelector('[role="tooltip"]')!.id;
      const trigger = page.root!.querySelector('button')!;
      expect(trigger.getAttribute('aria-describedby')).toBe(`hint error ${id}`);
    });

    it('re-wiring after a move neither duplicates its id nor drops the others', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaTooltip, EmptyTortillaPopover],
        html: `
          <div id="a"><empty-tortilla-tooltip>
            <button slot="trigger" aria-describedby="hint">Trigger</button>
            Content
          </empty-tortilla-tooltip></div><div id="b"></div>
        `,
      });
      const tooltip = page.body.querySelector('empty-tortilla-tooltip')!;
      const id = tooltip.querySelector('[role="tooltip"]')!.id;
      page.body.querySelector('#b')!.appendChild(tooltip);
      await page.waitForChanges();
      page.body.querySelector('#a')!.appendChild(tooltip);
      await page.waitForChanges();
      const trigger = tooltip.querySelector('button')!;
      expect(trigger.getAttribute('aria-describedby')).toBe(`hint ${id}`);
    });

    it('removes only its own id when it is removed', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaTooltip, EmptyTortillaPopover],
        html: `
          <empty-tortilla-tooltip>
            <button slot="trigger" aria-describedby="hint">Trigger</button>
            Content
          </empty-tortilla-tooltip>
        `,
      });
      const tooltip = page.body.querySelector('empty-tortilla-tooltip')!;
      const trigger = tooltip.querySelector('button')!;
      tooltip.remove();
      await page.waitForChanges();
      expect(trigger.getAttribute('aria-describedby')).toBe('hint');
    });
  });

  describe('hoverable bubble (WCAG 1.4.13) and touch long press', () => {
    const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
    const pointer = (type: string, pointerType: string) => {
      const ev = new Event(type, { bubbles: true });
      Object.defineProperty(ev, 'pointerType', { value: pointerType });
      return ev;
    };
    const setup = async (attrs = '') => {
      const page = await newSpecPage({
        components: [EmptyTortillaTooltip, EmptyTortillaPopover],
        html: `
          <empty-tortilla-tooltip open-delay="0" close-delay="40" ${attrs}>
            <button slot="trigger">Hover me</button>
            Content
          </empty-tortilla-tooltip>
        `,
      });
      const trigger = page.root!.querySelector('button')!;
      const bubble = page.root!.querySelector<HTMLElement>(
        '[data-empty-tortilla-component-name="tooltip"]',
      )!;
      return { page, trigger, bubble };
    };

    it('stays open while the pointer moves from the trigger onto the bubble', async () => {
      const { page, trigger, bubble } = await setup();
      trigger.dispatchEvent(new Event('mouseenter'));
      await sleep(5);
      await page.waitForChanges();
      expect(bubble.getAttribute('data-state')).toBe('open');
      trigger.dispatchEvent(new Event('mouseleave'));
      bubble.dispatchEvent(new Event('mouseenter'));
      await sleep(80);
      await page.waitForChanges();
      expect(bubble.getAttribute('data-state')).toBe('open');
      bubble.dispatchEvent(new Event('mouseleave'));
      await sleep(80);
      await page.waitForChanges();
      expect(bubble.getAttribute('data-state')).toBe('closed');
    });

    it('closes after closeDelay when the pointer leaves for elsewhere', async () => {
      const { page, trigger, bubble } = await setup();
      trigger.dispatchEvent(new Event('mouseenter'));
      await sleep(5);
      trigger.dispatchEvent(new Event('mouseleave'));
      await sleep(80);
      await page.waitForChanges();
      expect(bubble.getAttribute('data-state')).toBe('closed');
    });

    describe('the gap between the trigger and the bubble', () => {
      const rect = (left: number, top: number, width: number, height: number) =>
        ({ left, top, width, height, right: left + width, bottom: top + height }) as DOMRect;
      const at = (type: string, x: number, y: number, bubbles = false) =>
        Object.assign(new Event(type, { bubbles }), { clientX: x, clientY: y });
      /** The trigger at 100,100 (80×30); the panel 12 px below it, wider than it. */
      const laidOut = async () => {
        const made = await setup();
        made.trigger.getBoundingClientRect = () => rect(100, 100, 80, 30);
        made.page.root!.querySelector<HTMLElement>('[data-part="panel"]')!.getBoundingClientRect =
          () => rect(80, 142, 120, 40);
        made.trigger.dispatchEvent(new Event('mouseenter'));
        await sleep(5);
        await made.page.waitForChanges();
        expect(made.bubble.getAttribute('data-state')).toBe('open');
        return made;
      };

      it('a pointer resting in the gap keeps it open, past the close delay', async () => {
        const { page, trigger, bubble } = await laidOut();
        trigger.dispatchEvent(at('mouseleave', 140, 131));
        await sleep(120);
        await page.waitForChanges();
        expect(bubble.getAttribute('data-state')).toBe('open');
        // Still in the band, under the part of the panel that is wider than the trigger.
        page.body.dispatchEvent(at('mousemove', 195, 138, true));
        await sleep(120);
        await page.waitForChanges();
        expect(bubble.getAttribute('data-state')).toBe('open');
      });

      it('leaving the gap for neither starts the close delay', async () => {
        const { page, trigger, bubble } = await laidOut();
        trigger.dispatchEvent(at('mouseleave', 140, 131));
        await sleep(60);
        page.body.dispatchEvent(at('mousemove', 400, 136, true));
        await sleep(20);
        await page.waitForChanges();
        expect(bubble.getAttribute('data-state')).toBe('open');
        await sleep(80);
        await page.waitForChanges();
        expect(bubble.getAttribute('data-state')).toBe('closed');
      });

      it('from the gap onto the bubble and back to the trigger, it never closes', async () => {
        const { page, trigger, bubble } = await laidOut();
        trigger.dispatchEvent(at('mouseleave', 140, 131));
        await sleep(60);
        bubble.dispatchEvent(at('mousemove', 140, 150, true));
        bubble.dispatchEvent(new Event('mouseenter'));
        await sleep(80);
        bubble.dispatchEvent(at('mouseleave', 140, 141));
        await sleep(80);
        trigger.dispatchEvent(new Event('mouseenter'));
        await sleep(80);
        await page.waitForChanges();
        expect(bubble.getAttribute('data-state')).toBe('open');
      });

      it('a leave on any other side of the trigger closes as before', async () => {
        const { page, trigger, bubble } = await laidOut();
        // Above the trigger: the panel is below.
        trigger.dispatchEvent(at('mouseleave', 140, 99));
        await sleep(80);
        await page.waitForChanges();
        expect(bubble.getAttribute('data-state')).toBe('closed');
      });
    });

    describe('shown to keyboard focus', () => {
      /** The spec DOM tracks no active element: the trigger is named as it. */
      const focused = async () => {
        const made = await setup();
        let active: Element | null = made.trigger;
        Object.defineProperty(made.page.doc, 'activeElement', {
          configurable: true,
          get: () => active,
        });
        made.trigger.dispatchEvent(new Event('focus'));
        await sleep(5);
        await made.page.waitForChanges();
        expect(made.bubble.getAttribute('data-state')).toBe('open');
        return { ...made, blur: () => (active = null) };
      };

      it('stays when a pointer passes over the trigger or the bubble and leaves', async () => {
        const { page, trigger, bubble } = await focused();
        trigger.dispatchEvent(new Event('mouseenter'));
        trigger.dispatchEvent(new Event('mouseleave'));
        await sleep(80);
        await page.waitForChanges();
        expect(bubble.getAttribute('data-state')).toBe('open');
        bubble.dispatchEvent(new Event('mouseenter'));
        bubble.dispatchEvent(new Event('mouseleave'));
        await sleep(80);
        await page.waitForChanges();
        expect(bubble.getAttribute('data-state')).toBe('open');
      });

      it('closes when focus leaves', async () => {
        const { page, trigger, bubble, blur } = await focused();
        blur();
        trigger.dispatchEvent(new Event('blur'));
        await sleep(20);
        await page.waitForChanges();
        expect(bubble.getAttribute('data-state')).toBe('closed');
      });

      it('once dismissed, a hover shows it and the end of that hover closes it', async () => {
        const { page, trigger, bubble } = await focused();
        await (page.root as any).hide();
        await page.waitForChanges();
        expect(bubble.getAttribute('data-state')).toBe('closed');
        trigger.dispatchEvent(new Event('mouseenter'));
        await sleep(5);
        await page.waitForChanges();
        expect(bubble.getAttribute('data-state')).toBe('open');
        trigger.dispatchEvent(new Event('mouseleave'));
        await sleep(80);
        await page.waitForChanges();
        expect(bubble.getAttribute('data-state')).toBe('closed');
      });
    });

    it('opens on a touch held for touchDelay, and closes touchCloseDelay after the lift', async () => {
      const { page, trigger, bubble } = await setup('touch-delay="30" touch-close-delay="40"');
      trigger.dispatchEvent(pointer('pointerdown', 'touch'));
      await sleep(60);
      await page.waitForChanges();
      expect(bubble.getAttribute('data-state')).toBe('open');
      trigger.dispatchEvent(pointer('pointerup', 'touch'));
      await sleep(20);
      await page.waitForChanges();
      expect(bubble.getAttribute('data-state')).toBe('open');
      await sleep(60);
      await page.waitForChanges();
      expect(bubble.getAttribute('data-state')).toBe('closed');
    });

    it('a short tap does not open it, even with the compatibility mouseenter', async () => {
      const { page, trigger, bubble } = await setup('touch-delay="50"');
      trigger.dispatchEvent(pointer('pointerover', 'touch'));
      trigger.dispatchEvent(pointer('pointerdown', 'touch'));
      await sleep(10);
      trigger.dispatchEvent(pointer('pointerup', 'touch'));
      trigger.dispatchEvent(new Event('mouseenter'));
      await sleep(80);
      await page.waitForChanges();
      expect(bubble.getAttribute('data-state')).toBe('closed');
    });

    it('a mouse pointerdown does not start the long press', async () => {
      const { page, trigger, bubble } = await setup('touch-delay="10"');
      trigger.dispatchEvent(pointer('pointerdown', 'mouse'));
      await sleep(40);
      await page.waitForChanges();
      expect(bubble.getAttribute('data-state')).toBe('closed');
    });
  });
});
