import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaText } from './text';

describe('empty-tortilla-text', () => {
  describe('rendering', () => {
    it('renders its outer element', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaText],
        html: `<empty-tortilla-text label="Test"></empty-tortilla-text>`,
      });
      expect(
        page.root!.querySelector('[data-empty-tortilla-component-name="text"]'),
      ).not.toBeNull();
    });

    it('defaults to variant="body" rendered as a <p>', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaText],
        html: `<empty-tortilla-text label="Test"></empty-tortilla-text>`,
      });
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="text"]')!;
      expect(root.tagName).toBe('P');
      expect(root.getAttribute('data-variant')).toBe('body');
    });

    it.each([
      ['h1', 'H1'],
      ['h2', 'H2'],
      ['h3', 'H3'],
      ['h4', 'H4'],
      ['h5', 'H5'],
      ['h6', 'H6'],
      ['body', 'P'],
      ['caption', 'SPAN'],
      ['blockquote', 'BLOCKQUOTE'],
    ])('renders variant="%s" as a <%s>', async (variant, expectedTag) => {
      const page = await newSpecPage({
        components: [EmptyTortillaText],
        html: `<empty-tortilla-text variant="${variant}" label="Test"></empty-tortilla-text>`,
      });
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="text"]')!;
      expect(root.tagName).toBe(expectedTag);
      expect(root.getAttribute('data-variant')).toBe(variant);
    });

    it('falls back to the label prop when no slot content is provided', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaText],
        html: `<empty-tortilla-text label="Fallback text"></empty-tortilla-text>`,
      });
      expect(page.root!.textContent).toContain('Fallback text');
    });

    it('applies outerClass to the outer element', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaText],
        html: `<empty-tortilla-text outer-class="text-lg font-bold" label="Test"></empty-tortilla-text>`,
      });
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="text"]')!;
      expect(root.getAttribute('class')).toBe('text-lg font-bold');
    });
  });

  describe('as override', () => {
    it('renders the overridden tag instead of the variant default', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaText],
        html: `<empty-tortilla-text variant="h2" as="div" label="Test"></empty-tortilla-text>`,
      });
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="text"]')!;
      expect(root.tagName).toBe('DIV');
      expect(root.getAttribute('data-variant')).toBe('h2');
    });

    it('adds role="heading" + aria-level when a heading variant is overridden away from its native tag', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaText],
        html: `<empty-tortilla-text variant="h2" as="div" label="Test"></empty-tortilla-text>`,
      });
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="text"]')!;
      expect(root.getAttribute('role')).toBe('heading');
      expect(root.getAttribute('aria-level')).toBe('2');
    });

    it('does not add role/aria-level when the overridden tag matches the variant default', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaText],
        html: `<empty-tortilla-text variant="body" as="p" label="Test"></empty-tortilla-text>`,
      });
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="text"]')!;
      expect(root.getAttribute('role')).toBeNull();
      expect(root.getAttribute('aria-level')).toBeNull();
    });

    it('does not add role/aria-level for non-heading variants', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaText],
        html: `<empty-tortilla-text variant="caption" as="div" label="Test"></empty-tortilla-text>`,
      });
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="text"]')!;
      expect(root.getAttribute('role')).toBeNull();
      expect(root.getAttribute('aria-level')).toBeNull();
    });
  });

  describe('accessibility', () => {
    it('passes axe audit (default body variant)', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaText],
        html: `<empty-tortilla-text label="Test"></empty-tortilla-text>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe audit (heading variant overridden to div, with role+aria-level)', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaText],
        html: `<empty-tortilla-text variant="h2" as="div" label="Test"></empty-tortilla-text>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });
  });
});
