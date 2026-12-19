import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaBadge } from './badge';

describe('empty-tortilla-badge', () => {
  describe('rendering', () => {
    it('renders a span element', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaBadge],
        html: `<empty-tortilla-badge label="New"></empty-tortilla-badge>`,
      });
      expect(page.root!.querySelector('span')).not.toBeNull();
    });

    it('renders slot content', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaBadge],
        html: `<empty-tortilla-badge><span>Custom</span></empty-tortilla-badge>`,
      });
      expect(
        page.root!.querySelector('[data-empty-tortilla-component-name="badge"]'),
      ).not.toBeNull();
    });

    it('renders label prop as fallback', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaBadge],
        html: `<empty-tortilla-badge label="New"></empty-tortilla-badge>`,
      });
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="badge"]')!;
      expect(root.textContent).toContain('New');
    });

    it('root is selectable by component name', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaBadge],
        html: `<empty-tortilla-badge label="New"></empty-tortilla-badge>`,
      });
      expect(
        page.root!.querySelector('[data-empty-tortilla-component-name="badge"]'),
      ).not.toBeNull();
    });

    it('applies outerClass', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaBadge],
        html: `<empty-tortilla-badge label="New" outer-class="px-2 py-1 rounded-full bg-blue-100 text-blue-800"></empty-tortilla-badge>`,
      });
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="badge"]')!;
      expect(root.classList.contains('px-2')).toBe(true);
    });

    it('mirrors an ariaLabel set as a property onto the host, and follows it', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaBadge],
        html: `<empty-tortilla-badge label="3"></empty-tortilla-badge>`,
      });
      const el = page.root as HTMLElement & { ariaLabel?: string | null };
      el.ariaLabel = '3 unread';
      await page.waitForChanges();
      expect(el.getAttribute('role')).toBe('img');
      expect(el.getAttribute('aria-label')).toBe('3 unread');
      el.ariaLabel = '5 unread';
      await page.waitForChanges();
      expect(el.getAttribute('aria-label')).toBe('5 unread');
      el.ariaLabel = null;
      await page.waitForChanges();
      expect(el.hasAttribute('aria-label')).toBe(false);
      expect(el.hasAttribute('role')).toBe(false);
    });

    it('aria-label set when ariaLabel prop provided', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaBadge],
        html: `<empty-tortilla-badge label="3" aria-label="3 unread notifications"></empty-tortilla-badge>`,
      });
      expect(page.root!.getAttribute('aria-label')).toBe('3 unread notifications');
    });
  });

  describe('accessibility', () => {
    it('passes axe — with label content', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaBadge],
        html: `<empty-tortilla-badge label="New"></empty-tortilla-badge>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe — with ariaLabel prop', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaBadge],
        html: `<empty-tortilla-badge label="3" aria-label="3 unread notifications"></empty-tortilla-badge>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });
  });
});
