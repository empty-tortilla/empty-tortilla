import { newSpecPage } from '@stencil/core/testing';
import { vi } from 'vitest';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaLink } from './link';

describe('empty-tortilla-link', () => {
  describe('rendering', () => {
    it('renders an <a> when href is a safe value', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaLink],
        html: `<empty-tortilla-link href="https://example.com" label="Example"></empty-tortilla-link>`,
      });
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="link"]')!;
      expect(root.tagName).toBe('A');
      expect(root.getAttribute('href')).toBe('https://example.com');
      expect(root.getAttribute('data-state')).toBe('default');
    });

    it('falls back to label when no default slot content is provided', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaLink],
        html: `<empty-tortilla-link href="https://example.com" label="Example"></empty-tortilla-link>`,
      });
      expect(
        page.root!.querySelector('[data-empty-tortilla-component-name="link"]')!.textContent,
      ).toContain('Example');
    });

    it('prefers slotted default content over the label fallback when both are present', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaLink],
        html: `<empty-tortilla-link href="https://example.com" label="Fallback">Slotted text</empty-tortilla-link>`,
      });
      expect(
        page.root!.querySelector('[data-empty-tortilla-component-name="link"]')!.textContent,
      ).toContain('Slotted text');
    });

    it('renders a <span> when href is absent', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaLink],
        html: `<empty-tortilla-link label="No href"></empty-tortilla-link>`,
      });
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="link"]')!;
      expect(root.tagName).toBe('SPAN');
      expect(root.hasAttribute('role')).toBe(false);
    });

    it('renders a <span> when href has an unsafe scheme', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaLink],
        html: `<empty-tortilla-link href="javascript:alert(1)" label="Unsafe"></empty-tortilla-link>`,
      });
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="link"]')!;
      expect(root.tagName).toBe('SPAN');
    });

    it('applies outerClass to the outer element', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaLink],
        html: `<empty-tortilla-link href="https://example.com" label="Example" outer-class="text-blue-600"></empty-tortilla-link>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="link"]')!
          .getAttribute('class'),
      ).toBe('text-blue-600');
    });

    it('renders start-icon and end-icon parts', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaLink],
        html: `<empty-tortilla-link href="https://example.com" label="Example"></empty-tortilla-link>`,
      });
      expect(page.root!.querySelector('[data-part="start-icon"]')).not.toBeNull();
      expect(page.root!.querySelector('[data-part="end-icon"]')).not.toBeNull();
    });
  });

  describe('disabled state', () => {
    it('renders a <span role="link" aria-disabled="true"> when disabled, even with a safe href', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaLink],
        html: `<empty-tortilla-link href="https://example.com" label="Example" disabled></empty-tortilla-link>`,
      });
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="link"]')!;
      expect(root.tagName).toBe('SPAN');
      expect(root.getAttribute('role')).toBe('link');
      expect(root.getAttribute('aria-disabled')).toBe('true');
      expect(root.getAttribute('data-state')).toBe('disabled');
    });
  });

  describe('external / target / rel', () => {
    it('defaults target=_blank and rel="noopener noreferrer" when external is set', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaLink],
        html: `<empty-tortilla-link href="https://example.com" label="Example" external></empty-tortilla-link>`,
      });
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="link"]')!;
      expect(root.getAttribute('target')).toBe('_blank');
      expect(root.getAttribute('rel')).toBe('noopener noreferrer');
    });

    it('does not set target/rel when external is false (default)', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaLink],
        html: `<empty-tortilla-link href="https://example.com" label="Example"></empty-tortilla-link>`,
      });
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="link"]')!;
      expect(root.hasAttribute('target')).toBe(false);
      expect(root.hasAttribute('rel')).toBe(false);
    });

    it('an explicit target overrides the external default', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaLink],
        html: `<empty-tortilla-link href="https://example.com" label="Example" external target="_self"></empty-tortilla-link>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="link"]')!
          .getAttribute('target'),
      ).toBe('_self');
    });

    it('an explicit rel overrides the external default', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaLink],
        html: `<empty-tortilla-link href="https://example.com" label="Example" external rel="nofollow"></empty-tortilla-link>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="link"]')!
          .getAttribute('rel'),
      ).toBe('nofollow');
    });
  });

  describe('click event', () => {
    it('emits emptyTortillaLinkClick on click', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaLink],
        html: `<empty-tortilla-link href="https://example.com" label="Example"></empty-tortilla-link>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaLinkClick', spy);
      page
        .root!.querySelector('[data-empty-tortilla-component-name="link"]')!
        .dispatchEvent(new MouseEvent('click'));
      await page.waitForChanges();
      expect(spy).toHaveBeenCalledTimes(1);
    });
  });

  describe('ARIA passthrough', () => {
    it('gives a role-less fallback <span> its label as text, not as a prohibited aria-label', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaLink],
        html: `<empty-tortilla-link aria-label="Settings" aria-describedby="hint"></empty-tortilla-link>`,
      });
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="link"]')!;
      expect(root.tagName).toBe('SPAN');
      expect(root.hasAttribute('role')).toBe(false);
      expect(root.hasAttribute('aria-label')).toBe(false);
      // aria-describedby is global: allowed on a generic element.
      expect(root.getAttribute('aria-describedby')).toBe('hint');
      expect(root.textContent).toContain('Settings');
    });

    it('reads only the label, not the visible text as well, like an aria-label would', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaLink],
        html: `<empty-tortilla-link aria-label="Home"><span class="seen">Go home</span><span slot="start-icon">*</span></empty-tortilla-link>`,
      });
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="link"]')!;
      const spoken = Array.from(root.querySelectorAll('*'))
        .filter((el) => !el.closest('[aria-hidden="true"]') && el.children.length === 0)
        .map((el) => el.textContent)
        .join('');
      expect(spoken).toBe('Home');
      expect(root.querySelector('.seen')!.closest('[aria-hidden="true"]')).not.toBeNull();
      expect(root.querySelector('[data-part="start-icon"]')!.getAttribute('aria-hidden')).toBe(
        'true',
      );
    });

    it('keeps role=link with its aria-label when disabled', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaLink],
        html: `<empty-tortilla-link href="https://example.com" aria-label="Settings" disabled></empty-tortilla-link>`,
      });
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="link"]')!;
      expect(root.getAttribute('role')).toBe('link');
      expect(root.getAttribute('aria-label')).toBe('Settings');
      expect(root.textContent).not.toContain('Settings');
    });

    it('applies aria-label and aria-describedby to the outer element, not the host', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaLink],
        html: `<empty-tortilla-link href="https://example.com" aria-label="Read more" aria-describedby="hint"></empty-tortilla-link>`,
      });
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="link"]')!;
      expect(root.getAttribute('aria-label')).toBe('Read more');
      expect(root.getAttribute('aria-describedby')).toBe('hint');
      expect(page.root!.hasAttribute('aria-label')).toBe(false);
      expect(page.root!.hasAttribute('aria-describedby')).toBe(false);
    });

    it('moves aria-current to the <a>, and follows the current prop afterwards', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaLink],
        html: `<empty-tortilla-link href="/docs/" aria-current="page">Docs</empty-tortilla-link>`,
      });
      const a = () => page.root!.querySelector('a')!;
      expect(a().getAttribute('aria-current')).toBe('page');
      expect(page.root!.hasAttribute('aria-current')).toBe(false);
      (page.root as HTMLElement & { current?: string }).current = undefined;
      await page.waitForChanges();
      expect(a().hasAttribute('aria-current')).toBe(false);
    });

    it('puts aria-current on a disabled role="link" too', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaLink],
        html: `<empty-tortilla-link href="/docs/" aria-current="step" disabled>Docs</empty-tortilla-link>`,
      });
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="link"]')!;
      expect(root.getAttribute('role')).toBe('link');
      expect(root.getAttribute('aria-current')).toBe('step');
    });
  });

  describe('accessibility', () => {
    it('passes axe audit (enabled link)', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaLink],
        html: `<empty-tortilla-link href="https://example.com" label="Example"></empty-tortilla-link>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe audit (disabled link)', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaLink],
        html: `<empty-tortilla-link href="https://example.com" label="Example" disabled></empty-tortilla-link>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });
  });
});
