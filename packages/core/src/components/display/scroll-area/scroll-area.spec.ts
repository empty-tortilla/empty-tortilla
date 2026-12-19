import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaScrollArea } from './scroll-area';

describe('empty-tortilla-scroll-area', () => {
  describe('rendering', () => {
    it('renders its outer element and viewport parts', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaScrollArea],
        html: `<empty-tortilla-scroll-area></empty-tortilla-scroll-area>`,
      });
      expect(
        page.root!.querySelector('[data-empty-tortilla-component-name="scroll-area"]'),
      ).not.toBeNull();
      expect(page.root!.querySelector('[data-part="viewport"]')).not.toBeNull();
    });

    it('defaults to vertical orientation', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaScrollArea],
        html: `<empty-tortilla-scroll-area></empty-tortilla-scroll-area>`,
      });
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="scroll-area"]')!;
      expect(root.getAttribute('data-orientation')).toBe('vertical');
    });

    it('applies orientation prop', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaScrollArea],
        html: `<empty-tortilla-scroll-area orientation="horizontal"></empty-tortilla-scroll-area>`,
      });
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="scroll-area"]')!;
      expect(root.getAttribute('data-orientation')).toBe('horizontal');
    });

    it('applies both orientation', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaScrollArea],
        html: `<empty-tortilla-scroll-area orientation="both"></empty-tortilla-scroll-area>`,
      });
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="scroll-area"]')!;
      expect(root.getAttribute('data-orientation')).toBe('both');
    });

    it('defaults to classic type', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaScrollArea],
        html: `<empty-tortilla-scroll-area></empty-tortilla-scroll-area>`,
      });
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="scroll-area"]')!;
      expect(root.getAttribute('data-type')).toBe('classic');
    });

    it('applies overlay type', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaScrollArea],
        html: `<empty-tortilla-scroll-area type="overlay"></empty-tortilla-scroll-area>`,
      });
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="scroll-area"]')!;
      expect(root.getAttribute('data-type')).toBe('overlay');
    });

    it('applies outerClass to the outer element', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaScrollArea],
        html: `<empty-tortilla-scroll-area outer-class="my-scroll"></empty-tortilla-scroll-area>`,
      });
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="scroll-area"]')!;
      expect(root.classList.contains('my-scroll')).toBe(true);
    });

    it('applies viewportClass to viewport part', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaScrollArea],
        html: `<empty-tortilla-scroll-area viewport-class="my-viewport"></empty-tortilla-scroll-area>`,
      });
      const viewport = page.root!.querySelector('[data-part="viewport"]')!;
      expect(viewport.classList.contains('my-viewport')).toBe(true);
    });

    it('viewport is no tab stop while nothing scrolls (ScrollRegion adds it on overflow)', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaScrollArea],
        html: `<empty-tortilla-scroll-area aria-label="Log output"></empty-tortilla-scroll-area>`,
      });
      const viewport = page.root!.querySelector('[data-part="viewport"]')!;
      expect(viewport.hasAttribute('tabindex')).toBe(false);
      expect(viewport.hasAttribute('role')).toBe(false);
    });
  });

  describe('aria-label / landmark', () => {
    it('no role by default', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaScrollArea],
        html: `<empty-tortilla-scroll-area></empty-tortilla-scroll-area>`,
      });
      const viewport = page.root!.querySelector('[data-part="viewport"]')!;
      expect(viewport.getAttribute('role')).toBeNull();
    });

    // role=region + aria-label while the viewport overflows: a layout question, see the e2e.
  });

  describe('accessibility', () => {
    it('passes axe — default', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaScrollArea],
        html: `<empty-tortilla-scroll-area></empty-tortilla-scroll-area>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe — with aria-label', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaScrollArea],
        html: `<empty-tortilla-scroll-area aria-label="Log output"></empty-tortilla-scroll-area>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });
  });
});
