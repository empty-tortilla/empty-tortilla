import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaSkeleton } from './skeleton';

describe('empty-tortilla-skeleton', () => {
  describe('rendering', () => {
    it('renders its outer element with role="status", never aria-busy', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSkeleton],
        html: `<empty-tortilla-skeleton></empty-tortilla-skeleton>`,
      });
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="skeleton"]')!;
      expect(root.getAttribute('role')).toBe('status');
      expect(root.hasAttribute('aria-busy')).toBe(false);
    });

    it('defaults variant to "text"', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSkeleton],
        html: `<empty-tortilla-skeleton></empty-tortilla-skeleton>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="skeleton"]')!
          .getAttribute('data-variant'),
      ).toBe('text');
    });

    it('reflects each variant on data-variant', async () => {
      for (const variant of ['text', 'circle', 'rect'] as const) {
        const page = await newSpecPage({
          components: [EmptyTortillaSkeleton],
          html: `<empty-tortilla-skeleton variant="${variant}"></empty-tortilla-skeleton>`,
        });
        expect(
          page
            .root!.querySelector('[data-empty-tortilla-component-name="skeleton"]')!
            .getAttribute('data-variant'),
        ).toBe(variant);
      }
    });

    it('applies width/height inline styles', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSkeleton],
        html: `<empty-tortilla-skeleton width="200px" height="1rem"></empty-tortilla-skeleton>`,
      });
      const root = page.root!.querySelector(
        '[data-empty-tortilla-component-name="skeleton"]',
      ) as HTMLElement;
      expect(root.style.width).toBe('200px');
      expect(root.style.height).toBe('1rem');
      // `display` is the consumer's (a class or stylesheet must win), never an inline style.
      expect(root.style.display).toBe('');
    });

    it('sets data-no-animation when disableAnimations is true', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSkeleton],
        html: `<empty-tortilla-skeleton disable-animations></empty-tortilla-skeleton>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="skeleton"]')!
          .hasAttribute('data-no-animation'),
      ).toBe(true);
    });

    it('says loadingLabel as its text, once: no aria-label repeating it', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSkeleton],
        html: `<empty-tortilla-skeleton loading-label="Loading user profile"></empty-tortilla-skeleton>`,
      });
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="skeleton"]')!;
      // A status needs no name when its text says it; both were read in browse mode.
      expect(root.hasAttribute('aria-label')).toBe(false);
      await new Promise((r) => setTimeout(r, 150));
      await page.waitForChanges();
      expect(root.textContent?.trim()).toBe('Loading user profile');
    });

    it('applies outerClass', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSkeleton],
        html: `<empty-tortilla-skeleton outer-class="my-skel"></empty-tortilla-skeleton>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="skeleton"]')!
          .classList.contains('my-skel'),
      ).toBe(true);
    });
  });

  describe('accessibility', () => {
    it('passes axe audit', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSkeleton],
        html: `<empty-tortilla-skeleton></empty-tortilla-skeleton>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe audit — with custom loadingLabel', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSkeleton],
        html: `<empty-tortilla-skeleton loading-label="Loading user profile"></empty-tortilla-skeleton>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });
  });
});
