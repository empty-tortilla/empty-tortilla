import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaEmptyState } from './empty-state';

describe('empty-tortilla-empty-state', () => {
  describe('rendering', () => {
    it('renders its outer element and title parts, with the heading fallback', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaEmptyState],
        html: `<empty-tortilla-empty-state heading="No results"></empty-tortilla-empty-state>`,
      });
      expect(
        page.root!.querySelector('[data-empty-tortilla-component-name="empty-state"]'),
      ).not.toBeNull();
      const title = page.root!.querySelector('[data-part="title"]');
      expect(title).not.toBeNull();
      expect(title!.textContent).toBe('No results');
    });

    it('does not render icon/description/actions parts when nothing is provided', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaEmptyState],
        html: `<empty-tortilla-empty-state heading="No results"></empty-tortilla-empty-state>`,
      });
      expect(page.root!.querySelector('[data-part="icon"]')).toBeNull();
      expect(page.root!.querySelector('[data-part="description"]')).toBeNull();
      expect(page.root!.querySelector('[data-part="actions"]')).toBeNull();
    });

    it('renders icon part when the icon slot has content', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaEmptyState],
        html: `<empty-tortilla-empty-state heading="No results"><span slot="icon">📭</span></empty-tortilla-empty-state>`,
      });
      expect(page.root!.querySelector('[data-part="icon"]')).not.toBeNull();
    });

    it('renders description part from the description prop', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaEmptyState],
        html: `<empty-tortilla-empty-state heading="No results" description="Try a different search."></empty-tortilla-empty-state>`,
      });
      const description = page.root!.querySelector('[data-part="description"]');
      expect(description).not.toBeNull();
      expect(description!.textContent).toBe('Try a different search.');
    });

    it('renders description part when the description slot has content, without the prop', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaEmptyState],
        html: `<empty-tortilla-empty-state heading="No results"><span slot="description">Custom</span></empty-tortilla-empty-state>`,
      });
      expect(page.root!.querySelector('[data-part="description"]')).not.toBeNull();
    });

    it('renders actions part when the actions slot has content', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaEmptyState],
        html: `<empty-tortilla-empty-state heading="No results"><button slot="actions">Retry</button></empty-tortilla-empty-state>`,
      });
      expect(page.root!.querySelector('[data-part="actions"]')).not.toBeNull();
    });

    it('does not set role/aria-live by default', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaEmptyState],
        html: `<empty-tortilla-empty-state heading="No results"></empty-tortilla-empty-state>`,
      });
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="empty-state"]')!;
      expect(root.hasAttribute('role')).toBe(false);
      expect(root.hasAttribute('aria-live')).toBe(false);
    });

    it('sets role="status" and aria-live="polite" when live is polite', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaEmptyState],
        html: `<empty-tortilla-empty-state heading="No results" live="polite"></empty-tortilla-empty-state>`,
      });
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="empty-state"]')!;
      expect(root.getAttribute('role')).toBe('status');
      expect(root.getAttribute('aria-live')).toBe('polite');
    });

    it('applies outerClass, iconClass, titleClass, descriptionClass, actionsClass', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaEmptyState],
        html: `<empty-tortilla-empty-state
          heading="No results"
          description="Try again"
          outer-class="root-x"
          icon-class="icon-x"
          title-class="title-x"
          description-class="description-x"
          actions-class="actions-x"
        ><span slot="icon">📭</span><button slot="actions">Retry</button></empty-tortilla-empty-state>`,
      });
      expect(
        page.root!.querySelector('[data-empty-tortilla-component-name="empty-state"]')!.className,
      ).toBe('root-x');
      expect(page.root!.querySelector('[data-part="icon"]')!.className).toBe('icon-x');
      expect(page.root!.querySelector('[data-part="title"]')!.className).toBe('title-x');
      expect(page.root!.querySelector('[data-part="description"]')!.className).toBe(
        'description-x',
      );
      expect(page.root!.querySelector('[data-part="actions"]')!.className).toBe('actions-x');
    });
  });

  describe('accessibility', () => {
    it('passes axe audit — title only', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaEmptyState],
        html: `<empty-tortilla-empty-state heading="No results"></empty-tortilla-empty-state>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe audit — full (icon, description, actions)', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaEmptyState],
        html: `<empty-tortilla-empty-state heading="No results" description="Try a different search."><span slot="icon" aria-hidden="true">📭</span><button slot="actions">Retry</button></empty-tortilla-empty-state>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe audit — live', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaEmptyState],
        html: `<empty-tortilla-empty-state heading="No results" live="polite"></empty-tortilla-empty-state>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });
  });

  describe('status', () => {
    const make = (html: string) => newSpecPage({ components: [EmptyTortillaEmptyState], html });

    const root = (page: any) =>
      page.root!.querySelector('[data-empty-tortilla-component-name="empty-state"]')!;

    it('defaults to the empty status', async () => {
      const page = await make(
        `<empty-tortilla-empty-state heading="None"></empty-tortilla-empty-state>`,
      );
      expect(root(page).getAttribute('data-status')).toBe('empty');
    });

    it('publishes the status for styling', async () => {
      const page = await make(
        `<empty-tortilla-empty-state status="error" heading="Payment failed"></empty-tortilla-empty-state>`,
      );
      expect(root(page).getAttribute('data-status')).toBe('error');
    });

    it('live alone sets the urgency, whatever the status', async () => {
      // An error the reader has to act on is usually paired with live="assertive".
      const err = await make(
        `<empty-tortilla-empty-state live="assertive" status="error" heading="Payment failed"></empty-tortilla-empty-state>`,
      );
      expect(root(err).getAttribute('role')).toBe('alert');
      expect(root(err).getAttribute('aria-live')).toBe('assertive');

      for (const status of ['empty', 'success', 'warning', 'info', 'error']) {
        const page = await make(
          `<empty-tortilla-empty-state live="polite" status="${status}" heading="x"></empty-tortilla-empty-state>`,
        );
        expect(root(page).getAttribute('role')).toBe('status');
        expect(root(page).getAttribute('aria-live')).toBe('polite');
      }
    });

    it('announces nothing at all without live, whatever the status', async () => {
      const page = await make(
        `<empty-tortilla-empty-state status="error" heading="Payment failed"></empty-tortilla-empty-state>`,
      );
      // A status page rendered on navigation is not a live region — the reader arrives at it.
      expect(root(page).hasAttribute('role')).toBe(false);
      expect(root(page).hasAttribute('aria-live')).toBe(false);
    });

    it('passes axe as an error result', async () => {
      const page = await make(
        `<empty-tortilla-empty-state live status="error" heading="Payment failed" description="Your card was declined."></empty-tortilla-empty-state>`,
      );
      expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
    });
  });
});
