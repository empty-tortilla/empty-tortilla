import { vi } from 'vitest';
import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaRadio } from './radio';
import { EmptyTortillaLabel } from '../label/label';

describe('empty-tortilla-radio', () => {
  describe('rendering', () => {
    it('renders a radio input and label', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaRadio, EmptyTortillaLabel],
        html: `<empty-tortilla-radio label="Option A" value="a"></empty-tortilla-radio>`,
      });
      expect(page.root!.querySelector('input[type="radio"]')).not.toBeNull();
      expect(page.root!.querySelector('label')).not.toBeNull();
    });

    it('links label to input via htmlFor/id', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaRadio, EmptyTortillaLabel],
        html: `<empty-tortilla-radio label="Option A" value="a"></empty-tortilla-radio>`,
      });
      const label = page.root!.querySelector('label')!;
      const input = page.root!.querySelector('input')!;
      expect(label.getAttribute('for')).toBe(input.getAttribute('id'));
    });

    it('renders all data-part attributes', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaRadio, EmptyTortillaLabel],
        html: `<empty-tortilla-radio label="Option A" value="a"></empty-tortilla-radio>`,
      });
      for (const part of ['field', 'input']) {
        expect(page.root!.querySelector(`[data-part="${part}"]`)).not.toBeNull();
      }
      expect(page.root!.querySelector('empty-tortilla-label')).not.toBeNull();
    });

    it('sets the value attribute on the input', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaRadio, EmptyTortillaLabel],
        html: `<empty-tortilla-radio label="Option A" value="option-a"></empty-tortilla-radio>`,
      });
      expect(page.root!.querySelector('input')!.getAttribute('value')).toBe('option-a');
    });
  });

  describe('state', () => {
    it('sets data-state="checked" when checked', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaRadio, EmptyTortillaLabel],
        html: `<empty-tortilla-radio label="Option A" value="a" checked></empty-tortilla-radio>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="radio"]')!
          .getAttribute('data-state'),
      ).toBe('checked');
    });

    it('sets data-state="disabled" when disabled', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaRadio, EmptyTortillaLabel],
        html: `<empty-tortilla-radio label="Option A" value="a" disabled></empty-tortilla-radio>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="radio"]')!
          .getAttribute('data-state'),
      ).toBe('disabled');
    });

    it('sets data-state="unchecked" by default', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaRadio, EmptyTortillaLabel],
        html: `<empty-tortilla-radio label="Option A" value="a"></empty-tortilla-radio>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="radio"]')!
          .getAttribute('data-state'),
      ).toBe('unchecked');
    });
  });

  describe('events', () => {
    it('emits emptyTortillaRadioChange with its value when changed', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaRadio, EmptyTortillaLabel],
        html: `<empty-tortilla-radio label="Option A" value="opt-a"></empty-tortilla-radio>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaRadioChange', (e: Event) =>
        spy((e as CustomEvent).detail),
      );
      const input = page.root!.querySelector<HTMLInputElement>('input')!;
      input.checked = true;
      input.dispatchEvent(new Event('change'));
      expect(spy).toHaveBeenCalledWith('opt-a');
    });
  });

  describe('accessibility', () => {
    it('passes axe audit — default', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaRadio, EmptyTortillaLabel],
        html: `<fieldset><legend>Group</legend><empty-tortilla-radio label="Option A" value="a"></empty-tortilla-radio></fieldset>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe audit — checked', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaRadio, EmptyTortillaLabel],
        html: `<fieldset><legend>Group</legend><empty-tortilla-radio label="Option A" value="a" checked></empty-tortilla-radio></fieldset>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });
  });
  describe('form-level disable', () => {
    // These components are form-associated only so the platform hands them
    // formDisabledCallback — the single way a custom element learns it sits inside a
    // disabled <fieldset>. The group's disable stays out of the `disabled` prop, so it
    // can be released again.
    it('applies and then releases a disable coming from the form', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaRadio, EmptyTortillaLabel],
        html: `<empty-tortilla-radio label="Option A" value="a"></empty-tortilla-radio>`,
      });
      const instance = page.rootInstance as { formDisabledCallback(disabled: boolean): void };

      instance.formDisabledCallback(true);
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-state="disabled"]')).not.toBeNull();
      expect(page.root!.hasAttribute('disabled')).toBe(false);

      instance.formDisabledCallback(false);
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-state="disabled"]')).toBeNull();
    });
  });

  describe('value model', () => {
    it('seeds checked from defaultChecked and fires nothing at load', async () => {
      const spy = vi.fn();
      const page = await newSpecPage({
        components: [EmptyTortillaRadio, EmptyTortillaLabel],
        html: '',
      });
      page.doc.addEventListener('emptyTortillaRadioChange', spy);
      page.doc.body.innerHTML = `<empty-tortilla-radio value="a" default-checked label="A"></empty-tortilla-radio>`;
      await page.waitForChanges();
      expect(
        page.body.querySelector<HTMLElement & { checked?: boolean }>('empty-tortilla-radio')!
          .checked,
      ).toBe(true);
      expect(spy).not.toHaveBeenCalled();
    });

    it('a prevented pick puts the previous one back in a standalone set', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaRadio, EmptyTortillaLabel],
        html: `
          <empty-tortilla-radio id="a" name="s" value="a" checked label="A"></empty-tortilla-radio>
          <empty-tortilla-radio id="b" name="s" value="b" label="B"></empty-tortilla-radio>`,
      });
      page.doc.addEventListener('emptyTortillaRadioChange', (e) => e.preventDefault());
      const b = page.body.querySelector<HTMLElement & { checked?: boolean }>('#b')!;
      const a = page.body.querySelector<HTMLElement & { checked?: boolean }>('#a')!;
      const input = b.querySelector('input')!;
      input.checked = true;
      input.dispatchEvent(new Event('change'));
      await page.waitForChanges();
      expect([a.checked, b.checked]).toEqual([true, false]);
      expect(input.checked).toBe(false);
    });

    it('formStateRestoreCallback restores a standalone radio without an event', async () => {
      const spy = vi.fn();
      const page = await newSpecPage({
        components: [EmptyTortillaRadio, EmptyTortillaLabel],
        html: `<empty-tortilla-radio name="s" value="a" label="A"></empty-tortilla-radio>`,
      });
      page.root!.addEventListener('emptyTortillaRadioChange', spy);
      (
        page.rootInstance as { formStateRestoreCallback(s: unknown): void }
      ).formStateRestoreCallback('["a"]');
      await page.waitForChanges();
      expect((page.root as HTMLElement & { checked?: boolean }).checked).toBe(true);
      expect(spy).not.toHaveBeenCalled();
    });
  });
});
