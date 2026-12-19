import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaInputGroup } from './input-group';

describe('empty-tortilla-input-group', () => {
  describe('rendering', () => {
    it('renders root, start, and end parts', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaInputGroup],
        html: `<empty-tortilla-input-group><input /></empty-tortilla-input-group>`,
      });
      expect(
        page.root!.querySelector('[data-empty-tortilla-component-name="input-group"]'),
      ).not.toBeNull();
      expect(page.root!.querySelector('[data-part="start"]')).not.toBeNull();
      expect(page.root!.querySelector('[data-part="end"]')).not.toBeNull();
    });

    it('renders the default-slotted control inside root', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaInputGroup],
        html: `<empty-tortilla-input-group><input data-testid="ctrl" /></empty-tortilla-input-group>`,
      });
      expect(page.root!.querySelector('[data-testid="ctrl"]')).not.toBeNull();
    });

    it('sets data-empty-tortilla-component-name on root', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaInputGroup],
        html: `<empty-tortilla-input-group><input /></empty-tortilla-input-group>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="input-group"]')!
          .getAttribute('data-empty-tortilla-component-name'),
      ).toBe('input-group');
    });
  });

  describe('state', () => {
    it('data-state is "default" by default', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaInputGroup],
        html: `<empty-tortilla-input-group><input /></empty-tortilla-input-group>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="input-group"]')!
          .getAttribute('data-state'),
      ).toBe('default');
    });

    it('data-state is "invalid" when invalid prop is set', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaInputGroup],
        html: `<empty-tortilla-input-group invalid><input /></empty-tortilla-input-group>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="input-group"]')!
          .getAttribute('data-state'),
      ).toBe('invalid');
    });

    it('data-state is "disabled" when disabled prop is set', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaInputGroup],
        html: `<empty-tortilla-input-group disabled><input /></empty-tortilla-input-group>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="input-group"]')!
          .getAttribute('data-state'),
      ).toBe('disabled');
    });

    it('disabled takes precedence over invalid', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaInputGroup],
        html: `<empty-tortilla-input-group disabled invalid><input /></empty-tortilla-input-group>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="input-group"]')!
          .getAttribute('data-state'),
      ).toBe('disabled');
    });

    it('never touches the wrapped control — invalid/disabled are visual mirrors only', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaInputGroup],
        html: `<empty-tortilla-input-group disabled invalid><input /></empty-tortilla-input-group>`,
      });
      const input = page.root!.querySelector('input')!;
      expect(input.hasAttribute('disabled')).toBe(false);
      expect(input.hasAttribute('aria-invalid')).toBe(false);
    });
  });

  describe('class props', () => {
    it('applies outerClass, startClass, endClass to their parts', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaInputGroup],
        html: `
          <empty-tortilla-input-group
            outer-class="r"
            start-class="s"
            end-class="e"
          >
            <input />
          </empty-tortilla-input-group>
        `,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="input-group"]')!
          .classList.contains('r'),
      ).toBe(true);
      expect(page.root!.querySelector('[data-part="start"]')!.classList.contains('s')).toBe(true);
      expect(page.root!.querySelector('[data-part="end"]')!.classList.contains('e')).toBe(true);
    });
  });

  describe('accessibility', () => {
    it('passes axe audit — default', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaInputGroup],
        html: `<empty-tortilla-input-group><input aria-label="Amount" /></empty-tortilla-input-group>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe audit — invalid state', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaInputGroup],
        html: `<empty-tortilla-input-group invalid><input aria-label="Amount" aria-invalid="true" /></empty-tortilla-input-group>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });
  });
});

describe('empty-tortilla-input-group — the addons describe the control', () => {
  const make = (inner: string, after = '') =>
    newSpecPage({
      components: [EmptyTortillaInputGroup],
      html: `<div><empty-tortilla-input-group>${inner}</empty-tortilla-input-group>${after}</div>`,
    });
  const ids = (el: Element) => (el.getAttribute('aria-describedby') ?? '').split(' ');
  const text = (page: any, id: string) => page.doc.querySelector(`[id="${id}"]`)?.textContent;

  it('the start and end text describe the control, after the description it had', async () => {
    const page = await make(
      `<span slot="start">$</span><input aria-label="Amount" aria-describedby="hint" /><span slot="end">USD</span>`,
      `<span id="hint">Up to 100</span>`,
    );
    await page.waitForChanges();
    const input = page.root!.querySelector('input')!;
    const described = ids(input);
    expect(described[0]).toBe('hint');
    expect(described.slice(1).map((id) => text(page, id))).toEqual(['$', 'USD']);
  });

  it('an addon holding a control (a button) is not read as the description', async () => {
    const page = await make(
      `<span slot="start">$</span><input aria-label="Amount" /><button slot="end">Copy</button>`,
    );
    await page.waitForChanges();
    const input = page.root!.querySelector('input')!;
    expect(ids(input).map((id) => text(page, id))).toEqual(['$']);
  });

  it('no addon text, no description', async () => {
    const bare = await make(`<input aria-label="Amount" />`);
    await bare.waitForChanges();
    expect(bare.root!.querySelector('input')!.hasAttribute('aria-describedby')).toBe(false);
  });

  it('passes axe with the addons wired', async () => {
    const page = await make(
      `<span slot="start">$</span><input aria-label="Amount" /><span slot="end">USD</span>`,
    );
    await page.waitForChanges();
    expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
  });
});
