import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaLabel, type ContentSlotName, type LabelTag } from './label';

describe('empty-tortilla-label', () => {
  describe('rendering', () => {
    it('renders a <label> by default with the label prop as text', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaLabel],
        html: `<empty-tortilla-label label="Email"></empty-tortilla-label>`,
      });
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="label"]')!;
      expect(root.tagName).toBe('LABEL');
      expect(root.textContent?.trim()).toContain('Email');
    });

    it('renders start/end wrapper spans unconditionally', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaLabel],
        html: `<empty-tortilla-label label="Email"></empty-tortilla-label>`,
      });
      expect(page.root!.querySelector('[data-part="start"]')).not.toBeNull();
      expect(page.root!.querySelector('[data-part="end"]')).not.toBeNull();
    });

    it('does not render a required-indicator part when required is unset', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaLabel],
        html: `<empty-tortilla-label label="Email"></empty-tortilla-label>`,
      });
      expect(page.root!.querySelector('[data-part="required-indicator"]')).toBeNull();
    });
  });

  describe('as', () => {
    it('as="label" (default) renders htmlFor from the for prop', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaLabel],
        html: `<empty-tortilla-label label="Email" for="email-input"></empty-tortilla-label>`,
      });
      const root = page.root!.querySelector<HTMLLabelElement>(
        '[data-empty-tortilla-component-name="label"]',
      )!;
      expect(root.tagName).toBe('LABEL');
      expect(root.htmlFor).toBe('email-input');
    });

    it('as="legend" renders a <legend> and omits htmlFor even if for is set', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaLabel],
        html: `<empty-tortilla-label as="legend" label="Shipping address" for="ignored"></empty-tortilla-label>`,
      });
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="label"]')!;
      expect(root.tagName).toBe('LEGEND');
      expect(root.hasAttribute('for')).toBe(false);
    });

    it('as="span" renders a <span> and omits htmlFor, honoring label-id instead', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaLabel],
        html: `<empty-tortilla-label as="span" label="Notifications" for="ignored" label-id="sw-label"></empty-tortilla-label>`,
      });
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="label"]')!;
      expect(root.tagName).toBe('SPAN');
      expect(root.hasAttribute('for')).toBe(false);
      expect(root.id).toBe('sw-label');
    });
  });

  describe('contentSlotName', () => {
    // Stencil's non-shadow slot polyfill doesn't render a literal <slot> element — the
    // fallback-content marker is a <slot-fb name="..."> (see feedback-e2e-patterns memory);
    // check that marker's name to confirm the right slot is wired, rather than relying on a
    // <slot> element that doesn't exist in this shadow:false render mode.
    it('default ("label") listens on a named "label" slot', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaLabel],
        html: `<empty-tortilla-label label="Fallback"></empty-tortilla-label>`,
      });
      const fb = page.root!.querySelector('[data-empty-tortilla-component-name="label"] slot-fb');
      expect(fb?.getAttribute('name')).toBe('label');
    });

    it('"legend" listens on a named "legend" slot', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaLabel],
        html: `<empty-tortilla-label content-slot-name="legend" label="Fallback"></empty-tortilla-label>`,
      });
      const fb = page.root!.querySelector('[data-empty-tortilla-component-name="label"] slot-fb');
      expect(fb?.getAttribute('name')).toBe('legend');
    });

    it('"default" renders a bare unnamed slot', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaLabel],
        html: `<empty-tortilla-label content-slot-name="default" label="Fallback"></empty-tortilla-label>`,
      });
      const fb = page.root!.querySelector('[data-empty-tortilla-component-name="label"] slot-fb');
      expect(fb?.hasAttribute('name')).toBe(false);
    });
  });

  describe('required indicator', () => {
    it('shows the required-indicator part, defaulting to "*", when required is set', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaLabel],
        html: `<empty-tortilla-label label="Email" required></empty-tortilla-label>`,
      });
      const indicator = page.root!.querySelector('[data-part="required-indicator"]');
      expect(indicator).not.toBeNull();
      expect(indicator!.textContent?.trim()).toBe('*');
      expect(indicator!.getAttribute('aria-hidden')).toBe('true');
    });

    it('required-indicator-text overrides the default fallback', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaLabel],
        html: `<empty-tortilla-label label="Email" required required-indicator-text="(required)"></empty-tortilla-label>`,
      });
      expect(
        page.root!.querySelector('[data-part="required-indicator"]')!.textContent?.trim(),
      ).toBe('(required)');
    });

    it('an empty required-indicator-text renders no visible fallback text', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaLabel],
        html: `<empty-tortilla-label label="Email" required required-indicator-text=""></empty-tortilla-label>`,
      });
      expect(
        page.root!.querySelector('[data-part="required-indicator"]')!.textContent?.trim(),
      ).toBe('');
    });
  });

  describe('data-state pass-through', () => {
    it('renders whatever string is passed via state, uninterpreted', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaLabel],
        html: `<empty-tortilla-label label="Email" state="invalid"></empty-tortilla-label>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="label"]')!
          .getAttribute('data-state'),
      ).toBe('invalid');
    });
  });

  describe('class props', () => {
    it('applies outerClass/startClass/endClass/requiredIndicatorClass to their respective parts', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaLabel],
        html: `<empty-tortilla-label label="Email" required outer-class="r" start-class="s" end-class="e" required-indicator-class="ri"></empty-tortilla-label>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="label"]')!
          .classList.contains('r'),
      ).toBe(true);
      expect(page.root!.querySelector('[data-part="start"]')!.classList.contains('s')).toBe(true);
      expect(page.root!.querySelector('[data-part="end"]')!.classList.contains('e')).toBe(true);
      expect(
        page.root!.querySelector('[data-part="required-indicator"]')!.classList.contains('ri'),
      ).toBe(true);
    });
  });

  describe('accessibility', () => {
    it('passes axe audit — standalone label', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaLabel],
        html: `<empty-tortilla-label label="Email" for="email-input"></empty-tortilla-label><input id="email-input" />`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}<input id="email-input" /></main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe audit — required', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaLabel],
        html: `<empty-tortilla-label label="Email" for="email-input" required></empty-tortilla-label><input id="email-input" required />`,
      });
      const results = await axe(
        `<main>${page.root!.outerHTML}<input id="email-input" required /></main>`,
      );
      expect(results).toHaveNoViolations();
    });

    it('passes axe audit — as="legend" inside a fieldset', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaLabel],
        html: `<fieldset><empty-tortilla-label as="legend" label="Shipping address"></empty-tortilla-label><input /></fieldset>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });
  });

  describe('requiredText', () => {
    it('renders the words, visually hidden, only with required', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaLabel],
        html: `<empty-tortilla-label label="Toppings" required required-text="required"></empty-tortilla-label>`,
      });
      const text = page.root!.querySelector('[data-part="required-text"]') as HTMLElement;
      expect(text.textContent).toBe(' required');
      expect(text.style.position).toBe('absolute');
      // The visible marker stays hidden from screen readers.
      expect(
        page.root!.querySelector('[data-part="required-indicator"]')!.getAttribute('aria-hidden'),
      ).toBe('true');
      page.root!.removeAttribute('required');
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="required-text"]')).toBeNull();
    });

    it('renders nothing without requiredText', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaLabel],
        html: `<empty-tortilla-label label="Email" required></empty-tortilla-label>`,
      });
      expect(page.root!.querySelector('[data-part="required-text"]')).toBeNull();
    });

    it('exports its prop types', () => {
      const as: LabelTag = 'legend';
      const slot: ContentSlotName = 'default';
      expect([as, slot]).toEqual(['legend', 'default']);
    });
  });
});
