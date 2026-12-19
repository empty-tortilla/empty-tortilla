import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaDataTablePrimitive } from './empty-tortilla-data-table-primitive';

describe('empty-tortilla-data-table-primitive', () => {
  describe('rendering', () => {
    it('renders root, wrapper, and table data-parts', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaDataTablePrimitive],
        html: `<empty-tortilla-data-table-primitive label="Test table"></empty-tortilla-data-table-primitive>`,
      });
      expect(
        page.root!.querySelector('[data-empty-tortilla-component-name="data-table-primitive"]'),
      ).not.toBeNull();
      expect(page.root!.querySelector('[data-part="wrapper"]')).not.toBeNull();
      expect(page.root!.querySelector('[data-part="table"]')).not.toBeNull();
    });

    it('sets aria-label on the table from label prop', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaDataTablePrimitive],
        html: `<empty-tortilla-data-table-primitive label="Users"></empty-tortilla-data-table-primitive>`,
      });
      const table = page.root!.querySelector('[data-part="table"]')!;
      expect(table.getAttribute('aria-label')).toBe('Users');
    });

    it('does not render aria-label when label prop is absent', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaDataTablePrimitive],
        html: `<empty-tortilla-data-table-primitive></empty-tortilla-data-table-primitive>`,
      });
      const table = page.root!.querySelector('[data-part="table"]')!;
      expect(table.hasAttribute('aria-label')).toBe(false);
    });

    it('renders caption element when caption prop is set', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaDataTablePrimitive],
        html: `<empty-tortilla-data-table-primitive caption="User list"></empty-tortilla-data-table-primitive>`,
      });
      const caption = page.root!.querySelector('[data-part="caption"]');
      expect(caption).not.toBeNull();
      expect(caption!.textContent).toContain('User list');
    });

    it('renders the caption from the caption slot alone', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaDataTablePrimitive],
        html: `<empty-tortilla-data-table-primitive><span slot="caption">Rich <b>caption</b></span></empty-tortilla-data-table-primitive>`,
      });
      const caption = page.root!.querySelector('[data-part="caption"]');
      expect(caption).not.toBeNull();
      const span = caption!.querySelector('span[slot="caption"]')!;
      expect(span).not.toBeNull();
      expect(span.hasAttribute('hidden')).toBe(false);
      expect(caption!.textContent).toContain('Rich caption');
    });

    it('does not render caption element when caption prop is absent', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaDataTablePrimitive],
        html: `<empty-tortilla-data-table-primitive label="Users"></empty-tortilla-data-table-primitive>`,
      });
      expect(page.root!.querySelector('[data-part="caption"]')).toBeNull();
    });

    it('applies outerClass to the outer element div', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaDataTablePrimitive],
        html: `<empty-tortilla-data-table-primitive label="T" outer-class="custom-root"></empty-tortilla-data-table-primitive>`,
      });
      const root = page.root!.querySelector(
        '[data-empty-tortilla-component-name="data-table-primitive"]',
      )!;
      expect(root.classList.contains('custom-root')).toBe(true);
    });

    it('applies tableClass to table element', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaDataTablePrimitive],
        html: `<empty-tortilla-data-table-primitive label="T" table-class="w-full"></empty-tortilla-data-table-primitive>`,
      });
      const table = page.root!.querySelector('[data-part="table"]')!;
      expect(table.classList.contains('w-full')).toBe(true);
    });
  });

  describe('loading state', () => {
    it('sets aria-busy on table when loading=true', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaDataTablePrimitive],
        html: `<empty-tortilla-data-table-primitive label="Users" loading="true"></empty-tortilla-data-table-primitive>`,
      });
      const table = page.root!.querySelector('[data-part="table"]')!;
      expect(table.getAttribute('aria-busy')).toBe('true');
    });

    it('does not set aria-busy when loading=false', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaDataTablePrimitive],
        html: `<empty-tortilla-data-table-primitive label="Users"></empty-tortilla-data-table-primitive>`,
      });
      const table = page.root!.querySelector('[data-part="table"]')!;
      expect(table.hasAttribute('aria-busy')).toBe(false);
    });

    it('renders loading container when loading=true', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaDataTablePrimitive],
        html: `<empty-tortilla-data-table-primitive label="Users" loading="true"></empty-tortilla-data-table-primitive>`,
      });
      expect(page.root!.querySelector('[data-part="loading"]')).not.toBeNull();
    });

    it('does not render loading container when loading=false', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaDataTablePrimitive],
        html: `<empty-tortilla-data-table-primitive label="Users"></empty-tortilla-data-table-primitive>`,
      });
      expect(page.root!.querySelector('[data-part="loading"]')).toBeNull();
    });

    it('reflects loading attribute on host', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaDataTablePrimitive],
        html: `<empty-tortilla-data-table-primitive label="Users" loading="true"></empty-tortilla-data-table-primitive>`,
      });
      expect(page.root!.hasAttribute('loading')).toBe(true);
    });
  });

  describe('empty state', () => {
    it('renders empty container when empty=true', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaDataTablePrimitive],
        html: `<empty-tortilla-data-table-primitive label="Users" empty="true"></empty-tortilla-data-table-primitive>`,
      });
      expect(page.root!.querySelector('[data-part="empty"]')).not.toBeNull();
    });

    it('does not render empty container when empty=false', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaDataTablePrimitive],
        html: `<empty-tortilla-data-table-primitive label="Users"></empty-tortilla-data-table-primitive>`,
      });
      expect(page.root!.querySelector('[data-part="empty"]')).toBeNull();
    });

    it('renders default "No data" text in empty slot fallback', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaDataTablePrimitive],
        html: `<empty-tortilla-data-table-primitive label="Users" empty="true"></empty-tortilla-data-table-primitive>`,
      });
      const empty = page.root!.querySelector('[data-part="empty"]')!;
      expect(empty.textContent).toContain('No data');
    });

    it('reflects empty attribute on host', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaDataTablePrimitive],
        html: `<empty-tortilla-data-table-primitive label="Users" empty="true"></empty-tortilla-data-table-primitive>`,
      });
      expect(page.root!.hasAttribute('empty')).toBe(true);
    });
  });

  describe('accessibility', () => {
    it('passes axe audit — default', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaDataTablePrimitive],
        html: `<empty-tortilla-data-table-primitive label="Users"></empty-tortilla-data-table-primitive>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe audit — with caption', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaDataTablePrimitive],
        html: `<empty-tortilla-data-table-primitive caption="User list"></empty-tortilla-data-table-primitive>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe audit — loading state', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaDataTablePrimitive],
        html: `<empty-tortilla-data-table-primitive label="Users" loading="true"></empty-tortilla-data-table-primitive>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe audit — empty state', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaDataTablePrimitive],
        html: `<empty-tortilla-data-table-primitive label="Users" empty="true"></empty-tortilla-data-table-primitive>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });
  });
});
