import { vi } from 'vitest';
import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaCheckbox } from './checkbox';
import { EmptyTortillaLabel } from '../label/label';
import { EmptyTortillaField } from '../field/field';

describe('empty-tortilla-checkbox', () => {
  describe('rendering', () => {
    it('renders a checkbox input and label', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCheckbox, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-checkbox label="Accept terms"></empty-tortilla-checkbox>`,
      });
      expect(page.root!.querySelector('input[type="checkbox"]')).not.toBeNull();
      expect(page.root!.querySelector('label')).not.toBeNull();
    });

    it('links label to input via htmlFor/id', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCheckbox, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-checkbox label="Accept"></empty-tortilla-checkbox>`,
      });
      const label = page.root!.querySelector('label')!;
      const input = page.root!.querySelector('input')!;
      expect(label.getAttribute('for')).toBe(input.getAttribute('id'));
    });

    it('renders all data-part attributes', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCheckbox, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-checkbox label="Accept" helper-text="Hint"></empty-tortilla-checkbox>`,
      });
      for (const part of ['field', 'input', 'helper']) {
        expect(page.root!.querySelector(`[data-part="${part}"]`)).not.toBeNull();
      }
      expect(page.root!.querySelector('empty-tortilla-label')).not.toBeNull();
    });

    it('renders no helper part when it has no helper text, so a helper margin adds no space', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCheckbox, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-checkbox label="Accept"></empty-tortilla-checkbox>`,
      });
      expect(page.root!.querySelector('[data-part="helper"]')).toBeNull();
      expect(page.root!.querySelector('input')!.hasAttribute('aria-describedby')).toBe(false);
    });

    it('does not render error part when not invalid', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCheckbox, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-checkbox label="Accept"></empty-tortilla-checkbox>`,
      });
      expect(page.root!.querySelector('[data-part="error"]')).toBeNull();
    });

    it('renders error part when invalid', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCheckbox, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-checkbox label="Accept" invalid error-text="Required"></empty-tortilla-checkbox>`,
      });
      expect(page.root!.querySelector('[data-part="error"]')).not.toBeNull();
    });
  });

  describe('state', () => {
    it('sets data-state="checked" when checked', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCheckbox, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-checkbox label="Accept" checked></empty-tortilla-checkbox>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="checkbox"]')!
          .getAttribute('data-state'),
      ).toBe('checked');
    });

    it('sets data-state="disabled" when disabled', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCheckbox, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-checkbox label="Accept" disabled></empty-tortilla-checkbox>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="checkbox"]')!
          .getAttribute('data-state'),
      ).toBe('disabled');
    });

    it('sets aria-invalid on the input when invalid', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCheckbox, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-checkbox label="Accept" invalid></empty-tortilla-checkbox>`,
      });
      expect(page.root!.querySelector('input')!.getAttribute('aria-invalid')).toBe('true');
    });
  });

  describe('events', () => {
    it('emits emptyTortillaCheckboxChange with the new boolean when toggled', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCheckbox, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-checkbox label="Accept"></empty-tortilla-checkbox>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaCheckboxChange', (e: Event) =>
        spy((e as CustomEvent).detail),
      );
      const input = page.root!.querySelector<HTMLInputElement>('input')!;
      input.checked = true;
      input.dispatchEvent(new Event('change'));
      expect(spy).toHaveBeenCalledWith(true);
    });
  });

  describe('form reset', () => {
    it('formResetCallback emits nothing when the state did not change', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCheckbox, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-checkbox label="Accept" checked></empty-tortilla-checkbox>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaCheckboxChange', spy);
      (page.rootInstance as { formResetCallback(): void }).formResetCallback();
      await page.waitForChanges();
      expect(spy).not.toHaveBeenCalled();
    });

    it('formResetCallback restores the initial state, writes the input, and emits once', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCheckbox, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-checkbox label="Accept" checked></empty-tortilla-checkbox>`,
      });
      (page.root as HTMLElement & { checked: boolean }).checked = false;
      await page.waitForChanges();
      const input = page.root!.querySelector<HTMLInputElement>('input')!;
      // What the platform's reset does to an input with no `checked` attribute.
      input.checked = false;
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaCheckboxChange', (e: Event) =>
        spy((e as CustomEvent).detail),
      );
      (page.rootInstance as { formResetCallback(): void }).formResetCallback();
      await page.waitForChanges();
      expect(input.checked).toBe(true);
      expect(spy).toHaveBeenCalledTimes(1);
      expect(spy).toHaveBeenCalledWith(true);
    });
  });

  describe('accessible name', () => {
    it('renders ariaLabel and ariaLabelledby on the input', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCheckbox, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-checkbox aria-label="Select row" aria-labelledby="h1"></empty-tortilla-checkbox>`,
      });
      const input = page.root!.querySelector('input')!;
      expect(input.getAttribute('aria-label')).toBe('Select row');
      expect(input.getAttribute('aria-labelledby')).toBe('h1');
    });
  });

  describe('accessibility', () => {
    it('passes axe audit — default', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCheckbox, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-checkbox label="Accept terms"></empty-tortilla-checkbox>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe audit — invalid', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCheckbox, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-checkbox label="Accept" invalid error-text="Required"></empty-tortilla-checkbox>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe audit — disabled', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCheckbox, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-checkbox label="Accept" disabled></empty-tortilla-checkbox>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });
  });
  describe('form-level disable', () => {
    // Regression: formDisabledCallback used to write the reflected `disabled` prop,
    // which left a `disabled` attribute on the host — indistinguishable from one the
    // consumer set — so the platform never reported the change back and re-enabling
    // the surrounding <fieldset>/form left the control disabled forever.
    it('applies and then releases a disable coming from the form', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCheckbox, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-checkbox label="Accept terms"></empty-tortilla-checkbox>`,
      });
      const instance = page.rootInstance as { formDisabledCallback(disabled: boolean): void };

      instance.formDisabledCallback(true);
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-state="disabled"]')).not.toBeNull();
      // The prop stays the consumer's alone — no attribute left on the host.
      expect(page.root!.hasAttribute('disabled')).toBe(false);

      instance.formDisabledCallback(false);
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-state="disabled"]')).toBeNull();
    });

    it('stays disabled while the disabled prop is set, whatever the form says', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCheckbox, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-checkbox disabled label="Accept terms"></empty-tortilla-checkbox>`,
      });
      const instance = page.rootInstance as { formDisabledCallback(disabled: boolean): void };
      instance.formDisabledCallback(true);
      await page.waitForChanges();
      instance.formDisabledCallback(false);
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-state="disabled"]')).not.toBeNull();
    });
  });
  describe('readonly', () => {
    // Read-only locks the value without switching the control off — it stays
    // focusable and is announced read-only rather than disabled.
    it('refuses the change and is marked read-only, not disabled', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCheckbox, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-checkbox label="Save" readonly></empty-tortilla-checkbox>`,
      });
      const input = page.root!.querySelector('input')!;
      input.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
      await page.waitForChanges();
      expect((input as HTMLInputElement).checked).toBe(false);
      expect(input.getAttribute('aria-readonly')).toBe('true');
      expect((input as HTMLInputElement).disabled).toBe(false);
      expect(page.root!.querySelectorAll('[disabled]')).toHaveLength(0);
    });
  });

  describe('value model', () => {
    const components = [EmptyTortillaCheckbox, EmptyTortillaLabel, EmptyTortillaField];

    it('seeds checked from defaultChecked and fires nothing at load', async () => {
      const spy = vi.fn();
      const page = await newSpecPage({ components, html: '' });
      page.doc.addEventListener('emptyTortillaCheckboxChange', spy);
      page.doc.body.innerHTML = `<empty-tortilla-checkbox default-checked label="A"></empty-tortilla-checkbox>`;
      await page.waitForChanges();
      const el = page.body.querySelector<HTMLElement & { checked?: boolean }>(
        'empty-tortilla-checkbox',
      )!;
      expect(el.checked).toBe(true);
      expect(spy).not.toHaveBeenCalled();
    });

    it('a prevented change puts the box back', async () => {
      const page = await newSpecPage({
        components,
        html: `<empty-tortilla-checkbox label="A"></empty-tortilla-checkbox>`,
      });
      page.root!.addEventListener('emptyTortillaCheckboxChange', (e) => e.preventDefault());
      const input = page.root!.querySelector('input')!;
      input.checked = true;
      input.dispatchEvent(new Event('change'));
      await page.waitForChanges();
      expect((page.root as HTMLElement & { checked?: boolean }).checked).toBe(false);
      expect(input.checked).toBe(false);
    });

    it('formStateRestoreCallback restores the saved state without an event', async () => {
      const spy = vi.fn();
      const page = await newSpecPage({
        components,
        html: `<empty-tortilla-checkbox label="A"></empty-tortilla-checkbox>`,
      });
      page.root!.addEventListener('emptyTortillaCheckboxChange', spy);
      (
        page.rootInstance as { formStateRestoreCallback(s: unknown): void }
      ).formStateRestoreCallback('["on"]');
      await page.waitForChanges();
      expect((page.root as HTMLElement & { checked?: boolean }).checked).toBe(true);
      expect(spy).not.toHaveBeenCalled();
    });

    it('the input carries no name and no form owner', async () => {
      const page = await newSpecPage({
        components,
        html: `<empty-tortilla-checkbox name="tos" label="A"></empty-tortilla-checkbox>`,
      });
      const input = page.root!.querySelector('input')!;
      expect(input.hasAttribute('name')).toBe(false);
      expect(input.getAttribute('form')).toBe('');
    });
  });
});
