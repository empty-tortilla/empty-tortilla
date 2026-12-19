import { vi } from 'vitest';
import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaAlert } from './alert';

/** Past the settle delay and the announcer's first-write wait. */
const settle = async (page: { waitForChanges(): Promise<void> }) => {
  await page.waitForChanges();
  await new Promise((r) => setTimeout(r, 300));
  await page.waitForChanges();
};

/** Each entry of one lane of the alert's announcer: one text node each, never child blocks. */
const entries = (page: { root?: Element | null }, lane: string) =>
  Array.from(
    page.root!.querySelectorAll(`[data-part="announcement"] [data-lane="${lane}"] > div`),
  ).map((entry) => (entry.children.length ? 'child blocks' : entry.textContent));

describe('empty-tortilla-alert', () => {
  describe('rendering', () => {
    it('the box is not a live region: its announcer reads title and description once, whole', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaAlert],
        html: `<empty-tortilla-alert heading="Heads up"><span slot="description">Read this.</span></empty-tortilla-alert>`,
      });
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="alert"]')!;
      // A role="status"/"alert" box filling in over several mutations is read in pieces.
      expect(root.hasAttribute('role')).toBe(false);
      expect(root.hasAttribute('aria-live')).toBe(false);
      const lanes = page.root!.querySelectorAll('[data-part="announcement"] [data-lane]');
      expect(Array.from(lanes).map((l) => l.getAttribute('aria-live'))).toEqual([
        'polite',
        'assertive',
      ]);
      // Nothing is written at once: the lanes exist first, the text arrives in one entry.
      expect(entries(page, 'polite')).toEqual([]);
      await settle(page);
      expect(entries(page, 'polite')).toEqual(['Heads up. Read this.']);
      expect(entries(page, 'assertive')).toEqual([]);
      // Re-rendered with the same text: not read again.
      (page.root as any).dismissLabel = 'Close';
      await settle(page);
      expect(entries(page, 'polite')).toHaveLength(1);
    });

    it('an error is read assertively; a changed heading is read again; off says nothing', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaAlert],
        html: `<empty-tortilla-alert variant="error" heading="Error!"></empty-tortilla-alert>`,
      });
      await settle(page);
      expect(entries(page, 'assertive')).toEqual(['Error!']);
      (page.root as any).heading = 'Still failing';
      await settle(page);
      expect(entries(page, 'assertive')).toEqual(['Error!', 'Still failing']);
      const off = await newSpecPage({
        components: [EmptyTortillaAlert],
        html: `<empty-tortilla-alert live="off" heading="On load"></empty-tortilla-alert>`,
      });
      await settle(off);
      expect([...entries(off, 'polite'), ...entries(off, 'assertive')]).toEqual([]);
    });

    it('a dismissed alert says nothing more', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaAlert],
        html: `<empty-tortilla-alert dismissible heading="Saved"></empty-tortilla-alert>`,
      });
      page.root!.querySelector<HTMLButtonElement>('[data-part="close-button"]')!.click();
      await settle(page);
      expect(entries(page, 'polite')).toEqual([]);
    });

    it('sets data-variant attribute on the outer element', async () => {
      for (const variant of ['info', 'success', 'warning', 'error'] as const) {
        const page = await newSpecPage({
          components: [EmptyTortillaAlert],
          html: `<empty-tortilla-alert variant="${variant}" heading="Test"></empty-tortilla-alert>`,
        });
        expect(
          page
            .root!.querySelector('[data-empty-tortilla-component-name="alert"]')!
            .getAttribute('data-variant'),
        ).toBe(variant);
      }
    });

    it('renders title prop in the title part', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaAlert],
        html: `<empty-tortilla-alert heading="Something went wrong"></empty-tortilla-alert>`,
      });
      expect(page.root!.querySelector('[data-part="title"]')!.textContent).toContain(
        'Something went wrong',
      );
    });

    it('does not render a dismiss button when dismissible is false', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaAlert],
        html: `<empty-tortilla-alert heading="Note"></empty-tortilla-alert>`,
      });
      expect(page.root!.querySelector('[data-part="close-button"]')).toBeNull();
    });

    it('renders a dismiss button when dismissible is true', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaAlert],
        html: `<empty-tortilla-alert heading="Note" dismissible></empty-tortilla-alert>`,
      });
      const btn = page.root!.querySelector('[data-part="close-button"]');
      expect(btn).not.toBeNull();
      expect(btn!.getAttribute('aria-label')).toBe('Dismiss');
    });

    it('applies class props to parts', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaAlert],
        html: `<empty-tortilla-alert
          heading="Test"
          outer-class="my-root"
          title-class="my-title"
          description-class="my-desc"
        ></empty-tortilla-alert>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="alert"]')!
          .classList.contains('my-root'),
      ).toBe(true);
      expect(page.root!.querySelector('[data-part="title"]')!.classList.contains('my-title')).toBe(
        true,
      );
      expect(
        page.root!.querySelector('[data-part="description"]')!.classList.contains('my-desc'),
      ).toBe(true);
    });
  });

  describe('dismiss behaviour', () => {
    it('clicking the dismiss button hides the outer element', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaAlert],
        html: `<empty-tortilla-alert heading="Note" dismissible></empty-tortilla-alert>`,
      });
      const btn = page.root!.querySelector<HTMLButtonElement>('[data-part="close-button"]')!;
      btn.click();
      await page.waitForChanges();
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="alert"]')!
          .hasAttribute('hidden'),
      ).toBe(true);
    });

    it('emits emptyTortillaAlertDismiss when close button is clicked', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaAlert],
        html: `<empty-tortilla-alert heading="Note" dismissible></empty-tortilla-alert>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaAlertDismiss', spy);
      page.root!.querySelector<HTMLButtonElement>('[data-part="close-button"]')!.click();
      await page.waitForChanges();
      expect(spy).toHaveBeenCalledTimes(1);
    });
  });

  describe('accessibility', () => {
    it('passes axe audit — info variant', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaAlert],
        html: `<empty-tortilla-alert heading="Information alert" variant="info">
          <span slot="description">This is an informational message.</span>
        </empty-tortilla-alert>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe audit — error variant', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaAlert],
        html: `<empty-tortilla-alert heading="Error occurred" variant="error">
          <span slot="description">Please fix the errors below.</span>
        </empty-tortilla-alert>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe audit — dismissible', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaAlert],
        html: `<empty-tortilla-alert heading="Dismissible alert" dismissible>
          <span slot="description">You can close this.</span>
        </empty-tortilla-alert>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });
  });
});
