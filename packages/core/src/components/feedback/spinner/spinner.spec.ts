import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaSpinner } from './spinner';

/** Waits out the delay before the region takes its text. */
const speak = async (page: { waitForChanges(): Promise<void> }) => {
  await new Promise((r) => setTimeout(r, 150));
  await page.waitForChanges();
};

describe('empty-tortilla-spinner', () => {
  describe('rendering', () => {
    it('renders its outer element with role="status" and aria-live="polite", never aria-busy', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSpinner],
        html: `<empty-tortilla-spinner></empty-tortilla-spinner>`,
      });
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="spinner"]')!;
      expect(root.getAttribute('role')).toBe('status');
      expect(root.hasAttribute('aria-busy')).toBe(false);
      expect(root.getAttribute('aria-live')).toBe('polite');
    });

    it('defaults loadingLabel to "Loading" as its SR text, with no aria-label repeating it', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSpinner],
        html: `<empty-tortilla-spinner></empty-tortilla-spinner>`,
      });
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="spinner"]')!;
      expect(root.hasAttribute('aria-label')).toBe(false);
      // The region is inserted empty and takes its text a moment later, so it is announced.
      expect(root.textContent?.trim()).toBe('');
      await speak(page);
      expect(root.textContent?.trim()).toBe('Loading');
    });

    it('uses loadingLabel as its SR text', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSpinner],
        html: `<empty-tortilla-spinner loading-label="Loading results"></empty-tortilla-spinner>`,
      });
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="spinner"]')!;
      expect(root.hasAttribute('aria-label')).toBe(false);
      await speak(page);
      expect(root.textContent?.trim()).toBe('Loading results');
    });

    it('applies size as inline width/height', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSpinner],
        html: `<empty-tortilla-spinner size="2rem"></empty-tortilla-spinner>`,
      });
      const root = page.root!.querySelector(
        '[data-empty-tortilla-component-name="spinner"]',
      ) as HTMLElement;
      expect(root.style.width).toBe('2rem');
      expect(root.style.height).toBe('2rem');
    });

    it('omits inline style when size is not set', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSpinner],
        html: `<empty-tortilla-spinner></empty-tortilla-spinner>`,
      });
      const root = page.root!.querySelector(
        '[data-empty-tortilla-component-name="spinner"]',
      ) as HTMLElement;
      expect(root.getAttribute('style')).toBeNull();
    });

    it('sets data-no-animation when disableAnimations is true', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSpinner],
        html: `<empty-tortilla-spinner disable-animations></empty-tortilla-spinner>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="spinner"]')!
          .hasAttribute('data-no-animation'),
      ).toBe(true);
    });

    it('omits data-no-animation by default', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSpinner],
        html: `<empty-tortilla-spinner></empty-tortilla-spinner>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="spinner"]')!
          .hasAttribute('data-no-animation'),
      ).toBe(false);
    });

    it('applies outerClass', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSpinner],
        html: `<empty-tortilla-spinner outer-class="my-spinner"></empty-tortilla-spinner>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="spinner"]')!
          .classList.contains('my-spinner'),
      ).toBe(true);
    });
  });

  describe('accessibility', () => {
    it('passes axe audit', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSpinner],
        html: `<empty-tortilla-spinner></empty-tortilla-spinner>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe audit — with custom loadingLabel', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSpinner],
        html: `<empty-tortilla-spinner loading-label="Loading results"></empty-tortilla-spinner>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });
  });
});
