import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaAspectRatio } from './aspect-ratio';

describe('empty-tortilla-aspect-ratio', () => {
  describe('rendering', () => {
    it('renders its outer element', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaAspectRatio],
        html: `<empty-tortilla-aspect-ratio><img alt="" src="x.png"/></empty-tortilla-aspect-ratio>`,
      });
      expect(
        page.root!.querySelector('[data-empty-tortilla-component-name="aspect-ratio"]'),
      ).not.toBeNull();
    });

    it('defaults to 1 / 1 aspect ratio', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaAspectRatio],
        html: `<empty-tortilla-aspect-ratio></empty-tortilla-aspect-ratio>`,
      });
      const root = page.root!.querySelector(
        '[data-empty-tortilla-component-name="aspect-ratio"]',
      ) as HTMLElement;
      expect(root.style.aspectRatio).toBe('1 / 1');
    });

    it('applies custom ratio string', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaAspectRatio],
        html: `<empty-tortilla-aspect-ratio ratio="16 / 9"></empty-tortilla-aspect-ratio>`,
      });
      const root = page.root!.querySelector(
        '[data-empty-tortilla-component-name="aspect-ratio"]',
      ) as HTMLElement;
      expect(root.style.aspectRatio).toBe('16 / 9');
    });

    it('applies outerClass', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaAspectRatio],
        html: `<empty-tortilla-aspect-ratio outer-class="my-ar"></empty-tortilla-aspect-ratio>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="aspect-ratio"]')!
          .classList.contains('my-ar'),
      ).toBe(true);
    });

    it('passes slotted content through (light DOM)', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaAspectRatio],
        html: `<empty-tortilla-aspect-ratio><span class="child">Hi</span></empty-tortilla-aspect-ratio>`,
      });
      expect(page.root!.querySelector('.child')).not.toBeNull();
    });
  });

  describe('accessibility', () => {
    it('passes axe audit', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaAspectRatio],
        html: `<empty-tortilla-aspect-ratio ratio="16 / 9"><img src="x.png" alt="placeholder"/></empty-tortilla-aspect-ratio>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });
  });
});
