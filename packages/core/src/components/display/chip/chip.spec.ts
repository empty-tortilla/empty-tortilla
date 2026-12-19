import { newSpecPage } from '@stencil/core/testing';
import { vi } from 'vitest';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaChip } from './chip';

describe('empty-tortilla-chip', () => {
  describe('rendering', () => {
    it('removeUntabbable keeps the close button out of the Tab order', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaChip],
        html: `<empty-tortilla-chip label="Design" removable remove-untabbable></empty-tortilla-chip>`,
      });
      expect(page.root!.querySelector('[data-part="close-button"]')!.getAttribute('tabindex')).toBe(
        '-1',
      );
    });

    it('the close button is tabbable by default', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaChip],
        html: `<empty-tortilla-chip label="Design" removable></empty-tortilla-chip>`,
      });
      expect(page.root!.querySelector('[data-part="close-button"]')!.hasAttribute('tabindex')).toBe(
        false,
      );
    });

    it('renders its outer element', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaChip],
        html: `<empty-tortilla-chip label="Design"></empty-tortilla-chip>`,
      });
      expect(
        page.root!.querySelector('[data-empty-tortilla-component-name="chip"]'),
      ).not.toBeNull();
    });

    it('falls back to label when no default slot content is provided', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaChip],
        html: `<empty-tortilla-chip label="Design"></empty-tortilla-chip>`,
      });
      expect(
        page.root!.querySelector('[data-empty-tortilla-component-name="chip"]')!.textContent,
      ).toContain('Design');
    });

    it('prefers slotted default content over the label fallback when both are present', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaChip],
        html: `<empty-tortilla-chip label="Fallback">Slotted text</empty-tortilla-chip>`,
      });
      expect(
        page.root!.querySelector('[data-empty-tortilla-component-name="chip"]')!.textContent,
      ).toContain('Slotted text');
    });

    it('does not render a close button by default', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaChip],
        html: `<empty-tortilla-chip label="Design"></empty-tortilla-chip>`,
      });
      expect(page.root!.querySelector('[data-part="close-button"]')).toBeNull();
    });

    it('applies outerClass to the outer element', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaChip],
        html: `<empty-tortilla-chip label="Design" outer-class="bg-blue-100"></empty-tortilla-chip>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="chip"]')!
          .getAttribute('class'),
      ).toBe('bg-blue-100');
    });
  });

  describe('removable', () => {
    it('renders a close button when removable is set', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaChip],
        html: `<empty-tortilla-chip label="Design" removable></empty-tortilla-chip>`,
      });
      const btn = page.root!.querySelector('[data-part="close-button"]');
      expect(btn).not.toBeNull();
      expect(btn!.getAttribute('type')).toBe('button');
    });

    it('defaults the close button aria-label to "Remove {label}"', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaChip],
        html: `<empty-tortilla-chip label="Design" removable></empty-tortilla-chip>`,
      });
      expect(
        page.root!.querySelector('[data-part="close-button"]')!.getAttribute('aria-label'),
      ).toBe('Remove Design');
    });

    it('falls back to plain "Remove" when there is no label', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaChip],
        html: `<empty-tortilla-chip removable>Slotted</empty-tortilla-chip>`,
      });
      expect(
        page.root!.querySelector('[data-part="close-button"]')!.getAttribute('aria-label'),
      ).toBe('Remove');
    });

    it('applies an explicit removeAriaLabel override', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaChip],
        html: `<empty-tortilla-chip label="Design" removable remove-aria-label="Remove Design tag"></empty-tortilla-chip>`,
      });
      expect(
        page.root!.querySelector('[data-part="close-button"]')!.getAttribute('aria-label'),
      ).toBe('Remove Design tag');
    });

    it('applies closeButtonClass to the close button', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaChip],
        html: `<empty-tortilla-chip label="Design" removable close-button-class="text-gray-400"></empty-tortilla-chip>`,
      });
      expect(page.root!.querySelector('[data-part="close-button"]')!.getAttribute('class')).toBe(
        'text-gray-400',
      );
    });

    it('emits emptyTortillaChipRemove when the close button is clicked', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaChip],
        html: `<empty-tortilla-chip label="Design" removable></empty-tortilla-chip>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaChipRemove', spy);
      page
        .root!.querySelector('[data-part="close-button"]')!
        .dispatchEvent(new MouseEvent('click'));
      await page.waitForChanges();
      expect(spy).toHaveBeenCalledTimes(1);
    });
  });

  describe('disabled state', () => {
    it('reflects disabled and sets aria-disabled on the outer element', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaChip],
        html: `<empty-tortilla-chip label="Design" disabled></empty-tortilla-chip>`,
      });
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="chip"]')!;
      expect(root.getAttribute('data-state')).toBe('disabled');
      expect(root.getAttribute('aria-disabled')).toBe('true');
    });

    it('disables the close button when disabled', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaChip],
        html: `<empty-tortilla-chip label="Design" removable disabled></empty-tortilla-chip>`,
      });
      expect(page.root!.querySelector('[data-part="close-button"]')!.hasAttribute('disabled')).toBe(
        true,
      );
    });
  });

  describe('accessibility', () => {
    it('passes axe audit (default)', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaChip],
        html: `<empty-tortilla-chip label="Design"></empty-tortilla-chip>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe audit (removable)', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaChip],
        html: `<empty-tortilla-chip label="Design" removable></empty-tortilla-chip>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe audit (disabled + removable)', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaChip],
        html: `<empty-tortilla-chip label="Design" removable disabled></empty-tortilla-chip>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });
  });
});
