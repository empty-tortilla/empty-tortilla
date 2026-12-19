import { vi } from 'vitest';
import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaRadioGroup } from './radio-group';
import { EmptyTortillaRadio } from '../radio/radio';
import { EmptyTortillaLabel } from '../label/label';
import { EmptyTortillaFieldset } from '../fieldset/fieldset';

describe('empty-tortilla-radio-group', () => {
  describe('rendering', () => {
    it('renders a fieldset with role="radiogroup" and legend', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaRadioGroup,
          EmptyTortillaFieldset,
          EmptyTortillaRadio,
          EmptyTortillaLabel,
        ],
        html: `
          <empty-tortilla-radio-group label="Size">
            <empty-tortilla-radio label="Small" value="s"></empty-tortilla-radio>
          </empty-tortilla-radio-group>
        `,
      });
      const fieldset = page.root!.querySelector('fieldset')!;
      expect(fieldset).not.toBeNull();
      expect(fieldset.getAttribute('role')).toBe('radiogroup');
      expect(page.root!.querySelector('legend')).not.toBeNull();
    });

    it('renders all data-part attributes', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaRadioGroup, EmptyTortillaFieldset, EmptyTortillaLabel],
        html: `<empty-tortilla-radio-group label="Size"></empty-tortilla-radio-group>`,
      });
      expect(page.root!.querySelector('[data-part="items"]')).not.toBeNull();
      // The helper renders only when there is helper text (an empty one would take a gap).
      expect(page.root!.querySelector('[data-part="helper"]')).toBeNull();
      page.root!.setAttribute('helper-text', 'Pick any');
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="helper"]')).not.toBeNull();
      expect(page.root!.querySelector('legend')).not.toBeNull();
    });

    it('renders helper text and wires it into the fieldset description', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaRadioGroup, EmptyTortillaFieldset, EmptyTortillaLabel],
        html: `<empty-tortilla-radio-group label="Size" helper-text="Pick one"></empty-tortilla-radio-group>`,
      });
      const helper = page.root!.querySelector('[data-part="helper"]')!;
      expect(helper.textContent).toContain('Pick one');
      expect(page.root!.querySelector('fieldset')!.getAttribute('aria-describedby')).toContain(
        helper.id,
      );
    });

    it('does not render error part when not invalid', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaRadioGroup, EmptyTortillaFieldset, EmptyTortillaLabel],
        html: `<empty-tortilla-radio-group label="Size"></empty-tortilla-radio-group>`,
      });
      expect(page.root!.querySelector('[data-part="error"]')).toBeNull();
    });

    it('renders error part when invalid', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaRadioGroup, EmptyTortillaFieldset, EmptyTortillaLabel],
        html: `<empty-tortilla-radio-group label="Size" invalid error-text="Choose a size"></empty-tortilla-radio-group>`,
      });
      const error = page.root!.querySelector('[data-part="error"]')!;
      expect(error).not.toBeNull();
      expect(error.textContent).toContain('Choose a size');
    });

    it('disables the fieldset when disabled', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaRadioGroup, EmptyTortillaFieldset],
        html: `<empty-tortilla-radio-group label="Size" disabled></empty-tortilla-radio-group>`,
      });
      expect(page.root!.querySelector('fieldset')!.hasAttribute('disabled')).toBe(true);
    });
  });

  describe('events', () => {
    it('emits emptyTortillaRadioGroupChange with the selected value when a child radio changes', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaRadioGroup,
          EmptyTortillaFieldset,
          EmptyTortillaRadio,
          EmptyTortillaLabel,
        ],
        html: `
          <empty-tortilla-radio-group label="Size" name="size">
            <empty-tortilla-radio label="Small" value="s"></empty-tortilla-radio>
            <empty-tortilla-radio label="Large" value="l"></empty-tortilla-radio>
          </empty-tortilla-radio-group>
        `,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaRadioGroupChange', (e: Event) =>
        spy((e as CustomEvent).detail),
      );
      const radio = page.root!.querySelector('empty-tortilla-radio')!;
      radio.dispatchEvent(
        new CustomEvent('emptyTortillaRadioChange', { detail: 's', bubbles: true }),
      );
      expect(spy).toHaveBeenCalledWith('s');
    });
  });

  describe('accessibility', () => {
    it('passes axe audit — default', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaRadioGroup,
          EmptyTortillaFieldset,
          EmptyTortillaRadio,
          EmptyTortillaLabel,
        ],
        html: `
          <empty-tortilla-radio-group label="Shirt size">
            <empty-tortilla-radio label="Small" value="s"></empty-tortilla-radio>
            <empty-tortilla-radio label="Medium" value="m"></empty-tortilla-radio>
            <empty-tortilla-radio label="Large" value="l"></empty-tortilla-radio>
          </empty-tortilla-radio-group>
        `,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe audit — with value selected', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaRadioGroup,
          EmptyTortillaFieldset,
          EmptyTortillaRadio,
          EmptyTortillaLabel,
        ],
        html: `
          <empty-tortilla-radio-group label="Shirt size" value="m">
            <empty-tortilla-radio label="Small" value="s"></empty-tortilla-radio>
            <empty-tortilla-radio label="Medium" value="m" checked></empty-tortilla-radio>
          </empty-tortilla-radio-group>
        `,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });
  });
  describe('form-level disable', () => {
    const HTML = `
      <empty-tortilla-radio-group label="Size">
        <empty-tortilla-radio label="Small" value="s"></empty-tortilla-radio>
        <empty-tortilla-radio label="Medium" value="m" disabled></empty-tortilla-radio>
      </empty-tortilla-radio-group>
    `;

    // Regression: formDisabledCallback used to write the reflected `disabled` prop,
    // leaving a `disabled` attribute on the host that the platform could never take
    // back — the group (and every radio in it) stayed disabled after the surrounding
    // <fieldset>/form was re-enabled.
    // The radios themselves are disabled by the platform — <fieldset disabled> delivers
    // formDisabledCallback to each form-associated radio — which mock-doc does not emulate, so
    // that half lives in the e2e ("disabled group releases…"). Asserted here is the group's own
    // contract: it forwards to the composed fieldset and never writes a radio's `disabled` prop.
    it('disables and re-enables the composed fieldset without touching a radio prop', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaRadioGroup,
          EmptyTortillaFieldset,
          EmptyTortillaRadio,
          EmptyTortillaLabel,
        ],
        html: HTML,
      });
      const instance = page.rootInstance as { formDisabledCallback(disabled: boolean): void };
      const radios = () =>
        Array.from(page.root!.querySelectorAll('empty-tortilla-radio')) as (HTMLElement & {
          disabled?: boolean;
        })[];

      instance.formDisabledCallback(true);
      await page.waitForChanges();
      expect(page.root!.querySelector('fieldset')!.hasAttribute('disabled')).toBe(true);
      expect(page.root!.hasAttribute('disabled')).toBe(false);
      expect(radios()[0].disabled).toBeFalsy();
      expect(radios()[1].disabled).toBe(true);

      instance.formDisabledCallback(false);
      await page.waitForChanges();
      expect(page.root!.querySelector('fieldset')!.hasAttribute('disabled')).toBe(false);
      expect(radios()[0].disabled).toBeFalsy();
      expect(radios()[1].disabled).toBe(true);
    });
  });
  describe('readonly', () => {
    const HTML = `
      <empty-tortilla-radio-group label="Size">
        <empty-tortilla-radio label="Small" value="s"></empty-tortilla-radio>
        <empty-tortilla-radio label="Medium" value="m"></empty-tortilla-radio>
      </empty-tortilla-radio-group>
    `;

    it('hands readonly down to the radios on initial render', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaRadioGroup,
          EmptyTortillaFieldset,
          EmptyTortillaRadio,
          EmptyTortillaLabel,
        ],
        html: `
          <empty-tortilla-radio-group label="Size" readonly>
            <empty-tortilla-radio label="Small" value="s"></empty-tortilla-radio>
          </empty-tortilla-radio-group>
        `,
      });
      expect(
        (page.root!.querySelector('empty-tortilla-radio') as HTMLEmptyTortillaRadioElement)
          .readonly,
      ).toBe(true);
    });

    // Regression: toggling `readonly` after load never reached the radios — only
    // `disabled`/`formDisabled` were watched, so notifyChildren() never re-ran.
    it('propagates a readonly change made after load', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaRadioGroup,
          EmptyTortillaFieldset,
          EmptyTortillaRadio,
          EmptyTortillaLabel,
        ],
        html: HTML,
      });
      const radio = () =>
        page.root!.querySelector('empty-tortilla-radio') as HTMLEmptyTortillaRadioElement;
      expect(radio().readonly).toBeFalsy();

      (page.root as HTMLEmptyTortillaRadioGroupElement).readonly = true;
      await page.waitForChanges();
      expect(radio().readonly).toBe(true);

      (page.root as HTMLEmptyTortillaRadioGroupElement).readonly = false;
      await page.waitForChanges();
      expect(radio().readonly).toBeFalsy();
    });

    // aria-readonly is valid on radiogroup but not on radio (axe aria-allowed-attr).
    it('marks the radiogroup read-only, never the radio inputs', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaRadioGroup,
          EmptyTortillaFieldset,
          EmptyTortillaRadio,
          EmptyTortillaLabel,
        ],
        html: HTML.replace('label="Size"', 'label="Size" readonly'),
      });
      expect(page.root!.querySelector('[role="radiogroup"]')!.getAttribute('aria-readonly')).toBe(
        'true',
      );
      page.root!.querySelectorAll('input[type="radio"]').forEach((input) => {
        expect(input.hasAttribute('aria-readonly')).toBe(false);
      });
    });
  });

  describe('value model', () => {
    const components = [
      EmptyTortillaRadioGroup,
      EmptyTortillaFieldset,
      EmptyTortillaRadio,
      EmptyTortillaLabel,
    ];
    const radios = `
      <empty-tortilla-radio value="a" label="A"></empty-tortilla-radio>
      <empty-tortilla-radio value="b" label="B"></empty-tortilla-radio>`;

    it('seeds value from defaultValue and fires nothing at load', async () => {
      const spy = vi.fn();
      const page = await newSpecPage({ components, html: '' });
      page.doc.addEventListener('emptyTortillaRadioGroupChange', spy);
      page.doc.body.innerHTML = `<empty-tortilla-radio-group default-value="b" label="P">${radios}</empty-tortilla-radio-group>`;
      await page.waitForChanges();
      const g = page.body.querySelector<HTMLElement & { value?: string }>(
        'empty-tortilla-radio-group',
      )!;
      expect(g.value).toBe('b');
      expect(spy).not.toHaveBeenCalled();
    });

    it('a prevented pick keeps the value and the checked radio', async () => {
      const page = await newSpecPage({
        components,
        html: `<empty-tortilla-radio-group value="a" label="P">${radios}</empty-tortilla-radio-group>`,
      });
      page.root!.addEventListener('emptyTortillaRadioGroupChange', (e) => e.preventDefault());
      const inputs = page.root!.querySelectorAll('input');
      inputs[0].checked = false;
      inputs[1].checked = true;
      inputs[1].dispatchEvent(new Event('change'));
      await page.waitForChanges();
      expect((page.root as HTMLElement & { value?: string }).value).toBe('a');
      expect([inputs[0].checked, inputs[1].checked]).toEqual([true, false]);
    });

    it('a form reset emits only when the value changed', async () => {
      const spy = vi.fn();
      const page = await newSpecPage({
        components,
        html: `<empty-tortilla-radio-group value="a" label="P">${radios}</empty-tortilla-radio-group>`,
      });
      page.root!.addEventListener('emptyTortillaRadioGroupChange', (e) =>
        spy((e as CustomEvent).detail),
      );
      const inst = page.rootInstance as { formResetCallback(): void };
      inst.formResetCallback();
      expect(spy).not.toHaveBeenCalled();
      (page.root as HTMLElement & { value?: string }).value = 'b';
      await page.waitForChanges();
      inst.formResetCallback();
      expect(spy).toHaveBeenCalledWith('a');
    });

    it('formStateRestoreCallback restores the value', async () => {
      const page = await newSpecPage({
        components,
        html: `<empty-tortilla-radio-group label="P">${radios}</empty-tortilla-radio-group>`,
      });
      (
        page.rootInstance as { formStateRestoreCallback(s: unknown): void }
      ).formStateRestoreCallback('["b"]');
      await page.waitForChanges();
      expect((page.root as HTMLElement & { value?: string }).value).toBe('b');
    });
  });
});
