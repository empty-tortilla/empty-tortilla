import { vi } from 'vitest';
import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaButton } from './button';

describe('empty-tortilla-button', () => {
  describe('rendering', () => {
    it('renders a <button> element', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaButton],
        html: `<empty-tortilla-button label="Click me"></empty-tortilla-button>`,
      });
      expect(page.root!.querySelector('button')).not.toBeNull();
    });

    it('renders the label prop as fallback slot content', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaButton],
        html: `<empty-tortilla-button label="Save"></empty-tortilla-button>`,
      });
      const label = page.root!.querySelector('[data-part="label"]');
      expect(label).not.toBeNull();
    });

    it('sets type="button" by default', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaButton],
        html: `<empty-tortilla-button label="Click"></empty-tortilla-button>`,
      });
      expect(page.root!.querySelector('button')!.getAttribute('type')).toBe('button');
    });

    it('renders all data-part attributes', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaButton],
        html: `<empty-tortilla-button label="Click"></empty-tortilla-button>`,
      });
      expect(
        page.root!.querySelector('[data-empty-tortilla-component-name="button"]'),
      ).not.toBeNull();
      expect(page.root!.querySelector('[data-part="label"]')).not.toBeNull();
      expect(page.root!.querySelector('[data-part="start-icon"]')).not.toBeNull();
      expect(page.root!.querySelector('[data-part="end-icon"]')).not.toBeNull();
    });
  });

  describe('class props', () => {
    it('applies outerClass to the button element', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaButton],
        html: `<empty-tortilla-button label="Click" outer-class="px-4 py-2 rounded"></empty-tortilla-button>`,
      });
      const btn = page.root!.querySelector('button')!;
      expect(btn.classList.contains('px-4')).toBe(true);
    });

    it('applies labelClass to the label span', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaButton],
        html: `<empty-tortilla-button label="Click" label-class="text-sm font-medium"></empty-tortilla-button>`,
      });
      const label = page.root!.querySelector('[data-part="label"]')!;
      expect(label.classList.contains('text-sm')).toBe(true);
    });
  });

  describe('disabled state', () => {
    it('sets disabled attribute on the button', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaButton],
        html: `<empty-tortilla-button label="Click" disabled></empty-tortilla-button>`,
      });
      const btn = page.root!.querySelector('button')!;
      expect(btn.hasAttribute('disabled')).toBe(true);
    });

    it('sets data-state="disabled" when disabled', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaButton],
        html: `<empty-tortilla-button label="Click" disabled></empty-tortilla-button>`,
      });
      const btn = page.root!.querySelector('[data-empty-tortilla-component-name="button"]')!;
      expect(btn.getAttribute('data-state')).toBe('disabled');
    });

    it('sets data-state="default" when not disabled', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaButton],
        html: `<empty-tortilla-button label="Click"></empty-tortilla-button>`,
      });
      const btn = page.root!.querySelector('[data-empty-tortilla-component-name="button"]')!;
      expect(btn.getAttribute('data-state')).toBe('default');
    });
  });

  describe('ARIA', () => {
    it('sets aria-label when provided', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaButton],
        html: `<empty-tortilla-button aria-label="Close dialog"></empty-tortilla-button>`,
      });
      const btn = page.root!.querySelector('button')!;
      expect(btn.getAttribute('aria-label')).toBe('Close dialog');
      expect(page.root!.hasAttribute('aria-label')).toBe(false);
    });

    it('moves a host role and aria-labelledby to the inner button only', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaButton],
        html: `<span id="n">Rename</span><empty-tortilla-button role="menuitem" aria-labelledby="n"></empty-tortilla-button>`,
      });
      const host = page.body.querySelector('empty-tortilla-button')!;
      const btn = host.querySelector('button')!;
      expect(host.hasAttribute('role')).toBe(false);
      expect(host.hasAttribute('aria-labelledby')).toBe(false);
      expect(btn.getAttribute('role')).toBe('menuitem');
      expect(btn.getAttribute('aria-labelledby')).toBe('n');
    });

    it('moves a role written on the host after load', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaButton],
        html: `<empty-tortilla-button label="Bold"></empty-tortilla-button>`,
      });
      page.root!.setAttribute('role', 'switch');
      await page.waitForChanges();
      expect(page.root!.hasAttribute('role')).toBe(false);
      expect(page.root!.querySelector('button')!.getAttribute('role')).toBe('switch');
    });

    it('takes a role set as a property', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaButton],
        html: `<empty-tortilla-button label="Tab"></empty-tortilla-button>`,
      });
      (page.root as HTMLElement & { role: string | null }).role = 'tab';
      await page.waitForChanges();
      expect(page.root!.querySelector('button')!.getAttribute('role')).toBe('tab');
    });
  });

  describe('events', () => {
    it('emits emptyTortillaButtonClick on click', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaButton],
        html: `<empty-tortilla-button label="Click me"></empty-tortilla-button>`,
      });
      const clickSpy = vi.fn();
      page.root!.addEventListener('emptyTortillaButtonClick', clickSpy);
      page.root!.querySelector('button')!.click();
      expect(clickSpy).toHaveBeenCalledTimes(1);
    });
  });

  describe('accessibility', () => {
    it('passes axe audit with a label', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaButton],
        html: `<empty-tortilla-button label="Submit"></empty-tortilla-button>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe audit as icon-only button with aria-label', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaButton],
        html: `<empty-tortilla-button aria-label="Open menu"></empty-tortilla-button>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe audit when disabled', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaButton],
        html: `<empty-tortilla-button label="Submit" disabled></empty-tortilla-button>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });
  });

  describe('focusableWhenDisabled', () => {
    it('stays focusable as aria-disabled and swallows activation', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaButton],
        html: `<form><empty-tortilla-button label="Save" type="submit" disabled focusable-when-disabled></empty-tortilla-button></form>`,
      });
      const host = page.body.querySelector('empty-tortilla-button')!;
      const btn = host.querySelector('button')!;
      expect(btn.hasAttribute('disabled')).toBe(false);
      expect(btn.getAttribute('aria-disabled')).toBe('true');
      expect(btn.getAttribute('data-state')).toBe('disabled');
      const spy = vi.fn();
      host.addEventListener('emptyTortillaButtonClick', spy);
      const click = new MouseEvent('click', { bubbles: true, cancelable: true });
      btn.dispatchEvent(click);
      expect(spy).not.toHaveBeenCalled();
      expect(click.defaultPrevented).toBe(true);
    });

    it("describes the button with disabledReason, keeping the consumer's description", async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaButton],
        html: `<empty-tortilla-button label="Publish" disabled focusable-when-disabled disabled-reason="Add a title first" aria-describedby="hint"></empty-tortilla-button>`,
      });
      const btn = page.root!.querySelector('button')!;
      const reason = page.root!.querySelector<HTMLElement>('[data-part="disabled-reason"]')!;
      expect(reason.textContent).toBe('Add a title first');
      expect(reason.getAttribute('aria-hidden')).toBe('true');
      expect(btn.getAttribute('aria-describedby')).toBe(`hint ${reason.id}`);
    });

    it('drops the reason and acts normally once enabled', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaButton],
        html: `<empty-tortilla-button label="Publish" disabled focusable-when-disabled disabled-reason="Add a title first"></empty-tortilla-button>`,
      });
      const host = page.root as HTMLElement & { disabled: boolean };
      host.disabled = false;
      await page.waitForChanges();
      const btn = host.querySelector('button')!;
      expect(host.querySelector('[data-part="disabled-reason"]')).toBeNull();
      expect(btn.hasAttribute('aria-describedby')).toBe(false);
      expect(btn.hasAttribute('aria-disabled')).toBe(false);
      const spy = vi.fn();
      host.addEventListener('emptyTortillaButtonClick', spy);
      btn.click();
      expect(spy).toHaveBeenCalled();
    });

    it('without the prop, a disabled button is natively disabled (unchanged)', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaButton],
        html: `<empty-tortilla-button label="Save" disabled></empty-tortilla-button>`,
      });
      expect(page.root!.querySelector('button')!.hasAttribute('disabled')).toBe(true);
    });

    it('has no axe violations when focusable and disabled with a reason', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaButton],
        html: `<empty-tortilla-button label="Publish" disabled focusable-when-disabled disabled-reason="Add a title first"></empty-tortilla-button>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });
  });
});
