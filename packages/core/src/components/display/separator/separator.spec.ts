import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaSeparator } from './separator';

describe('empty-tortilla-separator', () => {
  describe('rendering', () => {
    it('renders its outer element with role="none" by default (decorative)', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSeparator],
        html: `<empty-tortilla-separator></empty-tortilla-separator>`,
      });
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="separator"]')!;
      expect(root.getAttribute('role')).toBe('none');
      expect(root.hasAttribute('aria-orientation')).toBe(false);
    });

    it('renders role="separator" when decorative="false"', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSeparator],
        html: `<empty-tortilla-separator decorative="false"></empty-tortilla-separator>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="separator"]')!
          .getAttribute('role'),
      ).toBe('separator');
    });

    it('sets aria-orientation="vertical" when semantic + vertical', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSeparator],
        html: `<empty-tortilla-separator orientation="vertical" decorative="false"></empty-tortilla-separator>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="separator"]')!
          .getAttribute('aria-orientation'),
      ).toBe('vertical');
    });

    it('omits aria-orientation when semantic + horizontal (ARIA default)', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSeparator],
        html: `<empty-tortilla-separator decorative="false"></empty-tortilla-separator>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="separator"]')!
          .hasAttribute('aria-orientation'),
      ).toBe(false);
    });

    it('defaults data-orientation to horizontal', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSeparator],
        html: `<empty-tortilla-separator></empty-tortilla-separator>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="separator"]')!
          .getAttribute('data-orientation'),
      ).toBe('horizontal');
    });

    it('reflects vertical orientation on data-orientation', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSeparator],
        html: `<empty-tortilla-separator orientation="vertical"></empty-tortilla-separator>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="separator"]')!
          .getAttribute('data-orientation'),
      ).toBe('vertical');
    });

    it('applies outerClass', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSeparator],
        html: `<empty-tortilla-separator outer-class="my-sep"></empty-tortilla-separator>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="separator"]')!
          .classList.contains('my-sep'),
      ).toBe(true);
    });
  });

  describe('accessibility', () => {
    it('passes axe — decorative', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSeparator],
        html: `<empty-tortilla-separator></empty-tortilla-separator>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe — semantic', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSeparator],
        html: `<empty-tortilla-separator decorative="false"></empty-tortilla-separator>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });
  });
});
