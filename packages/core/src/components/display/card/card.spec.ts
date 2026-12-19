import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaCard } from './card';

describe('empty-tortilla-card', () => {
  describe('rendering', () => {
    it('renders its outer element and body parts', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCard],
        html: `<empty-tortilla-card>Body content</empty-tortilla-card>`,
      });
      expect(
        page.root!.querySelector('[data-empty-tortilla-component-name="card"]'),
      ).not.toBeNull();
      expect(page.root!.querySelector('[data-part="body"]')).not.toBeNull();
    });

    it('does not render header part when no header slot content is provided', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCard],
        html: `<empty-tortilla-card>Body content</empty-tortilla-card>`,
      });
      expect(page.root!.querySelector('[data-part="header"]')).toBeNull();
    });

    it('does not render footer part when no footer slot content is provided', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCard],
        html: `<empty-tortilla-card>Body content</empty-tortilla-card>`,
      });
      expect(page.root!.querySelector('[data-part="footer"]')).toBeNull();
    });

    it('renders header part when header slot content is provided', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCard],
        html: `<empty-tortilla-card><span slot="header">Title</span>Body</empty-tortilla-card>`,
      });
      expect(page.root!.querySelector('[data-part="header"]')).not.toBeNull();
    });

    it('renders footer part when footer slot content is provided', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCard],
        html: `<empty-tortilla-card>Body<span slot="footer">Actions</span></empty-tortilla-card>`,
      });
      expect(page.root!.querySelector('[data-part="footer"]')).not.toBeNull();
    });

    it('applies outerClass, headerClass, bodyClass, footerClass', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCard],
        html: `<empty-tortilla-card
          outer-class="root-x"
          header-class="header-x"
          body-class="body-x"
          footer-class="footer-x"
        ><span slot="header">Title</span>Body<span slot="footer">Actions</span></empty-tortilla-card>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="card"]')!
          .classList.contains('root-x'),
      ).toBe(true);
      expect(page.root!.querySelector('[data-part="header"]')!.classList.contains('header-x')).toBe(
        true,
      );
      expect(page.root!.querySelector('[data-part="body"]')!.classList.contains('body-x')).toBe(
        true,
      );
      expect(page.root!.querySelector('[data-part="footer"]')!.classList.contains('footer-x')).toBe(
        true,
      );
    });
  });

  describe('accessibility', () => {
    it('passes axe — body only', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCard],
        html: `<empty-tortilla-card>Body content</empty-tortilla-card>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe — with header and footer', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCard],
        html: `<empty-tortilla-card><h2 slot="header">Title</h2>Body<span slot="footer">Actions</span></empty-tortilla-card>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });
  });
});
