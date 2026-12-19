import { vi } from 'vitest';
import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaFab } from './fab';
import { EmptyTortillaButton } from '../button/button';

const COMPONENTS = [EmptyTortillaFab, EmptyTortillaButton];

describe('empty-tortilla-fab', () => {
  describe('rendering', () => {
    it('composes an inner empty-tortilla-button', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-fab aria-label="Compose"></empty-tortilla-fab>`,
      });
      expect(page.root!.querySelector('empty-tortilla-button')).not.toBeNull();
      expect(page.root!.querySelector('button')).not.toBeNull();
    });

    it('sets data-empty-tortilla-component-name on the host', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-fab aria-label="Compose"></empty-tortilla-fab>`,
      });
      expect(page.root!.getAttribute('data-empty-tortilla-component-name')).toBe('fab');
    });

    it('captures a plain aria-label attribute into the ariaLabel prop, forwarded to the inner button', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-fab aria-label="Compose"></empty-tortilla-fab>`,
      });
      expect(page.root!.hasAttribute('aria-label')).toBe(false);
      expect(page.root!.querySelector('button')!.getAttribute('aria-label')).toBe('Compose');
    });

    it('shows the label prop as fallback content', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-fab label="New"></empty-tortilla-fab>`,
      });
      expect(page.root!.querySelector('button')!.textContent).toContain('New');
    });
  });

  describe('positioning', () => {
    // The fixed positioning is applied to the composed <empty-tortilla-button>
    // host itself (a real DOM element, even though shadow:false) — not its own
    // inner native <button> — since that's what this component's render()
    // actually sets the style on. Setting `position: fixed` on that host
    // establishes the containing block; the inner button just flows inside it.

    it('defaults to bottom-end with a 24px offset from the safe area', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-fab aria-label="Compose"></empty-tortilla-fab>`,
      });
      const el = page.root!.querySelector<HTMLElement>('empty-tortilla-button')!;
      expect(el.style.position).toBe('fixed');
      expect(el.style.bottom).toBe('calc(24px + env(safe-area-inset-bottom, 0px))');
      expect(el.style.right).toBe('calc(24px + env(safe-area-inset-right, 0px))');
    });

    it('applies the requested corner', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-fab aria-label="Compose" position="top-start"></empty-tortilla-fab>`,
      });
      const el = page.root!.querySelector<HTMLElement>('empty-tortilla-button')!;
      expect(el.style.top).toBe('calc(24px + env(safe-area-inset-top, 0px))');
      expect(el.style.left).toBe('calc(24px + env(safe-area-inset-left, 0px))');
      expect(el.style.bottom).toBe('');
      expect(el.style.right).toBe('');
    });

    it('mirrors the inline side in a right-to-left page', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<div dir="rtl"><empty-tortilla-fab aria-label="Compose"></empty-tortilla-fab></div>`,
      });
      const el = page.body.querySelector<HTMLElement>('empty-tortilla-fab empty-tortilla-button')!;
      expect(el.style.left).toBe('calc(24px + env(safe-area-inset-left, 0px))');
      expect(el.style.right).toBe('');
    });

    it('applies a numeric offset as px', async () => {
      // A plain HTML attribute is always a string ("32", not the number 32) —
      // Stencil can't tell a union-typed `string | number` prop apart from an
      // attribute, same as empty-tortilla-icon's own `size` prop. The numeric
      // branch is only reachable via a real property assignment (`.offset=${32}`
      // in a lit template, `el.offset = 32` in vanilla JS).
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-fab aria-label="Compose" position="top-start"></empty-tortilla-fab>`,
      });
      (page.rootInstance as { offset: string | number }).offset = 32;
      await page.waitForChanges();
      const el = page.root!.querySelector<HTMLElement>('empty-tortilla-button')!;
      expect(el.style.top).toBe('calc(32px + env(safe-area-inset-top, 0px))');
      expect(el.style.left).toBe('calc(32px + env(safe-area-inset-left, 0px))');
    });

    it('applies a string offset with its own unit as-is', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-fab aria-label="Compose" offset="2rem"></empty-tortilla-fab>`,
      });
      const el = page.root!.querySelector<HTMLElement>('empty-tortilla-button')!;
      expect(el.style.bottom).toBe('calc(2rem + env(safe-area-inset-bottom, 0px))');
    });
  });

  describe('state', () => {
    it('forwards disabled to the inner button', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-fab aria-label="Compose" disabled></empty-tortilla-fab>`,
      });
      expect(page.root!.querySelector('button')!.hasAttribute('disabled')).toBe(true);
    });
  });

  describe('events', () => {
    it("emits its own emptyTortillaFabClick, not (also) the inner button's", async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-fab aria-label="Compose"></empty-tortilla-fab>`,
      });
      const innerSpy = vi.fn();
      page.root!.addEventListener('emptyTortillaButtonClick', innerSpy);
      const outerSpy = vi.fn();
      page.root!.addEventListener('emptyTortillaFabClick', outerSpy);

      page.root!.querySelector<HTMLButtonElement>('button')!.click();
      await page.waitForChanges();

      expect(outerSpy).toHaveBeenCalledTimes(1);
      expect(innerSpy).not.toHaveBeenCalled();
    });
  });

  describe('class props', () => {
    it('forwards outerClass to the inner button', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-fab aria-label="Compose" outer-class="my-fab"></empty-tortilla-fab>`,
      });
      expect(page.root!.querySelector('button')!.classList.contains('my-fab')).toBe(true);
    });
  });

  describe('accessibility', () => {
    it('passes axe audit', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-fab aria-label="Compose"></empty-tortilla-fab>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });
  });

  describe('scroll reveal and scroll action', () => {
    it('is shown, with no state attribute, when revealAfter is unset', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-fab aria-label="Compose"></empty-tortilla-fab>`,
      });
      expect(page.root!.hasAttribute('hidden')).toBe(false);
      expect(page.root!.hasAttribute('data-state')).toBe(false);
    });

    it('starts hidden — out of the tab order — with revealAfter set and nothing scrolled', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<div id="box"></div><empty-tortilla-fab aria-label="Top" reveal-after="300" scroll-target="#box"></empty-tortilla-fab>`,
      });
      const fab = page.body.querySelector('empty-tortilla-fab')!;
      expect(fab.hasAttribute('hidden')).toBe(true);
      expect(fab.getAttribute('data-state')).toBe('hidden');
    });

    it('shows once the container has scrolled past the threshold', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<div id="box"></div><empty-tortilla-fab aria-label="Top" reveal-after="300" scroll-target="#box"></empty-tortilla-fab>`,
      });
      const box = page.body.querySelector('#box') as HTMLElement;
      const fab = page.body.querySelector('empty-tortilla-fab')!;
      box.scrollTop = 500;
      box.dispatchEvent(new Event('scroll'));
      // The scroll handler reads on the next animation frame.
      await new Promise((r) => setTimeout(r, 30));
      await page.waitForChanges();
      expect(fab.hasAttribute('hidden')).toBe(false);
      expect(fab.getAttribute('data-state')).toBe('visible');
    });

    it('a click scrolls the container to the top when scrollAction is "top", and still emits', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<div id="box"></div><empty-tortilla-fab aria-label="Top" scroll-action="top" scroll-target="#box"></empty-tortilla-fab>`,
      });
      const box = page.body.querySelector('#box') as HTMLElement & { scrollTo: any };
      box.scrollTo = vi.fn();
      const spy = vi.fn();
      page.body.querySelector('empty-tortilla-fab')!.addEventListener('emptyTortillaFabClick', spy);
      page.body.querySelector('button')!.click();
      await page.waitForChanges();
      expect(spy).toHaveBeenCalledTimes(1);
      expect(box.scrollTo).toHaveBeenCalledWith(expect.objectContaining({ top: 0 }));
    });

    it('scrolls to the end for "bottom"', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<div id="box"></div><empty-tortilla-fab aria-label="End" scroll-action="bottom" scroll-target="#box"></empty-tortilla-fab>`,
      });
      const box = page.body.querySelector('#box') as HTMLElement & { scrollTo: any };
      box.scrollTo = vi.fn();
      page.body.querySelector('button')!.click();
      await page.waitForChanges();
      const arg = box.scrollTo.mock.calls[0][0];
      expect(arg.top).toBe(box.scrollHeight);
    });
  });
});
