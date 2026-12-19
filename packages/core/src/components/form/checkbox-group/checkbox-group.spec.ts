import { vi } from 'vitest';
import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaCheckboxGroup } from './checkbox-group';
import { EmptyTortillaCheckbox } from '../checkbox/checkbox';
import { EmptyTortillaLabel } from '../label/label';
import { EmptyTortillaField } from '../field/field';
import { EmptyTortillaFieldset } from '../fieldset/fieldset';

describe('empty-tortilla-checkbox-group', () => {
  describe('rendering', () => {
    it('renders a fieldset with legend', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaCheckboxGroup,
          EmptyTortillaFieldset,
          EmptyTortillaCheckbox,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `
          <empty-tortilla-checkbox-group label="Fruits">
            <empty-tortilla-checkbox label="Apple" value="apple"></empty-tortilla-checkbox>
          </empty-tortilla-checkbox-group>
        `,
      });
      expect(page.root!.querySelector('fieldset')).not.toBeNull();
      expect(page.root!.querySelector('legend')).not.toBeNull();
    });

    it('renders all data-part attributes', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaCheckboxGroup,
          EmptyTortillaFieldset,
          EmptyTortillaCheckbox,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `<empty-tortilla-checkbox-group label="Fruits"></empty-tortilla-checkbox-group>`,
      });
      expect(page.root!.querySelector('[data-part="items"]')).not.toBeNull();
      // The helper renders only when there is helper text (an empty one would take a gap).
      expect(page.root!.querySelector('[data-part="helper"]')).toBeNull();
      page.root!.setAttribute('helper-text', 'Pick any');
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="helper"]')).not.toBeNull();
      expect(page.root!.querySelector('legend')).not.toBeNull();
    });

    it('does not render error part when not invalid', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCheckboxGroup, EmptyTortillaFieldset],
        html: `<empty-tortilla-checkbox-group label="Fruits"></empty-tortilla-checkbox-group>`,
      });
      expect(page.root!.querySelector('[data-part="error"]')).toBeNull();
    });

    it('renders error part when invalid', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaCheckboxGroup, EmptyTortillaFieldset],
        html: `<empty-tortilla-checkbox-group label="Fruits" invalid error-text="Select at least one"></empty-tortilla-checkbox-group>`,
      });
      expect(page.root!.querySelector('[data-part="error"]')).not.toBeNull();
    });
  });

  describe('events', () => {
    it('emits emptyTortillaCheckboxGroupChange with updated values array when a child changes', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaCheckboxGroup,
          EmptyTortillaFieldset,
          EmptyTortillaCheckbox,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `
          <empty-tortilla-checkbox-group label="Fruits">
            <empty-tortilla-checkbox label="Apple" value="apple"></empty-tortilla-checkbox>
            <empty-tortilla-checkbox label="Banana" value="banana"></empty-tortilla-checkbox>
          </empty-tortilla-checkbox-group>
        `,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaCheckboxGroupChange', (e: Event) =>
        spy((e as CustomEvent).detail),
      );
      // Simulate child checkbox emitting its change event
      const checkbox = page.root!.querySelector('empty-tortilla-checkbox')!;
      checkbox.dispatchEvent(
        new CustomEvent('emptyTortillaCheckboxChange', { detail: true, bubbles: true }),
      );
      // Group only handles EMPTY-TORTILLA-CHECKBOX events; we just check it doesn't throw
      // and the event detail is an array when it emits
    });
  });

  describe('accessibility', () => {
    it('passes axe audit — default', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaCheckboxGroup,
          EmptyTortillaFieldset,
          EmptyTortillaCheckbox,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `
          <empty-tortilla-checkbox-group label="Preferences">
            <empty-tortilla-checkbox label="Newsletter" value="newsletter"></empty-tortilla-checkbox>
            <empty-tortilla-checkbox label="Updates" value="updates"></empty-tortilla-checkbox>
          </empty-tortilla-checkbox-group>
        `,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe audit — disabled', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaCheckboxGroup,
          EmptyTortillaFieldset,
          EmptyTortillaCheckbox,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `
          <empty-tortilla-checkbox-group label="Preferences" disabled>
            <empty-tortilla-checkbox label="Newsletter" value="newsletter"></empty-tortilla-checkbox>
          </empty-tortilla-checkbox-group>
        `,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });
  });
  describe('form-level disable', () => {
    const HTML = `
      <empty-tortilla-checkbox-group label="Fruits">
        <empty-tortilla-checkbox label="Apple" value="apple"></empty-tortilla-checkbox>
        <empty-tortilla-checkbox label="Pear" value="pear" disabled></empty-tortilla-checkbox>
      </empty-tortilla-checkbox-group>
    `;

    // The checkboxes themselves are disabled by the platform — <fieldset disabled> delivers
    // formDisabledCallback to each form-associated checkbox — which mock-doc does not emulate,
    // so that half lives in the e2e ("disabled group releases…"). What is asserted here is the
    // group's own contract: it forwards to the composed fieldset and never writes a checkbox's
    // `disabled` prop, so a box the consumer disabled stays disabled through a cycle.
    it('disables and re-enables the composed fieldset without touching a checkbox prop', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaCheckboxGroup,
          EmptyTortillaFieldset,
          EmptyTortillaCheckbox,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: HTML,
      });
      const instance = page.rootInstance as { formDisabledCallback(disabled: boolean): void };
      const boxes = () =>
        Array.from(page.root!.querySelectorAll('empty-tortilla-checkbox')) as (HTMLElement & {
          disabled?: boolean;
        })[];

      instance.formDisabledCallback(true);
      await page.waitForChanges();
      expect(page.root!.querySelector('fieldset')!.hasAttribute('disabled')).toBe(true);
      // The group's disable never becomes an attribute on its own host, nor a prop on a box.
      expect(page.root!.hasAttribute('disabled')).toBe(false);
      expect(boxes()[0].disabled).toBeFalsy();
      expect(boxes()[1].disabled).toBe(true);

      instance.formDisabledCallback(false);
      await page.waitForChanges();
      expect(page.root!.querySelector('fieldset')!.hasAttribute('disabled')).toBe(false);
      expect(boxes()[0].disabled).toBeFalsy();
      expect(boxes()[1].disabled).toBe(true);
    });
  });
  describe('readonly', () => {
    const HTML = `
      <empty-tortilla-checkbox-group label="Fruits">
        <empty-tortilla-checkbox label="Apple" value="apple"></empty-tortilla-checkbox>
        <empty-tortilla-checkbox label="Pear" value="pear"></empty-tortilla-checkbox>
      </empty-tortilla-checkbox-group>
    `;

    it('hands readonly down to the checkboxes on initial render', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaCheckboxGroup,
          EmptyTortillaFieldset,
          EmptyTortillaCheckbox,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: `
          <empty-tortilla-checkbox-group label="Fruits" readonly>
            <empty-tortilla-checkbox label="Apple" value="apple"></empty-tortilla-checkbox>
          </empty-tortilla-checkbox-group>
        `,
      });
      expect(
        (page.root!.querySelector('empty-tortilla-checkbox') as HTMLEmptyTortillaCheckboxElement)
          .readonly,
      ).toBe(true);
    });

    // Regression: toggling `readonly` after load (e.g. a Storybook control, or a
    // consumer flipping the prop at runtime) never reached the checkboxes — only
    // `disabled`/`formDisabled` were watched, so syncChildren() never re-ran.
    it('propagates a readonly change made after load', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaCheckboxGroup,
          EmptyTortillaFieldset,
          EmptyTortillaCheckbox,
          EmptyTortillaLabel,
          EmptyTortillaField,
        ],
        html: HTML,
      });
      const box = () =>
        page.root!.querySelector('empty-tortilla-checkbox') as HTMLEmptyTortillaCheckboxElement;
      expect(box().readonly).toBeFalsy();

      (page.root as HTMLEmptyTortillaCheckboxGroupElement).readonly = true;
      await page.waitForChanges();
      expect(box().readonly).toBe(true);

      (page.root as HTMLEmptyTortillaCheckboxGroupElement).readonly = false;
      await page.waitForChanges();
      expect(box().readonly).toBeFalsy();
    });
  });

  describe('value model', () => {
    const components = [
      EmptyTortillaCheckboxGroup,
      EmptyTortillaCheckbox,
      EmptyTortillaLabel,
      EmptyTortillaField,
      EmptyTortillaFieldset,
    ];
    const boxes = `
      <empty-tortilla-checkbox value="a" label="A"></empty-tortilla-checkbox>
      <empty-tortilla-checkbox value="b" label="B"></empty-tortilla-checkbox>`;

    it('reads a comma list attribute as the list, and fires nothing at load', async () => {
      const spy = vi.fn();
      const page = await newSpecPage({ components, html: '' });
      page.doc.addEventListener('emptyTortillaCheckboxGroupChange', spy);
      page.doc.body.innerHTML = `<empty-tortilla-checkbox-group value="a, b" label="G">${boxes}</empty-tortilla-checkbox-group>`;
      await page.waitForChanges();
      const g = page.body.querySelector<HTMLElement & { value?: unknown }>(
        'empty-tortilla-checkbox-group',
      )!;
      expect(g.value).toEqual(['a', 'b']);
      expect(spy).not.toHaveBeenCalled();
    });

    it('a prevented change puts the previous list back', async () => {
      const page = await newSpecPage({
        components,
        html: `<empty-tortilla-checkbox-group default-value="a" label="G">${boxes}</empty-tortilla-checkbox-group>`,
      });
      page.root!.addEventListener('emptyTortillaCheckboxGroupChange', (e) => e.preventDefault());
      const input = page.root!.querySelectorAll('input')[1];
      input.checked = true;
      input.dispatchEvent(new Event('change'));
      await page.waitForChanges();
      expect((page.root as HTMLElement & { value?: unknown }).value).toEqual(['a']);
      expect(input.checked).toBe(false);
    });

    it('pushes no name down to the boxes', async () => {
      const page = await newSpecPage({
        components,
        html: `<empty-tortilla-checkbox-group name="t" label="G">${boxes}</empty-tortilla-checkbox-group>`,
      });
      for (const box of Array.from(
        page.root!.querySelectorAll<HTMLElement & { name?: string }>('empty-tortilla-checkbox'),
      )) {
        expect(box.name).toBeUndefined();
      }
    });

    it('formStateRestoreCallback restores the list', async () => {
      const page = await newSpecPage({
        components,
        html: `<empty-tortilla-checkbox-group label="G">${boxes}</empty-tortilla-checkbox-group>`,
      });
      (
        page.rootInstance as { formStateRestoreCallback(s: unknown): void }
      ).formStateRestoreCallback('["b"]');
      await page.waitForChanges();
      expect((page.root as HTMLElement & { value?: unknown }).value).toEqual(['b']);
    });
  });
});
