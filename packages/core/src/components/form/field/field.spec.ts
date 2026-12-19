import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaField } from './field';
import { EmptyTortillaLabel } from '../label/label';
import { EmptyTortillaListbox } from '../listbox/listbox';
import { EmptyTortillaListboxOption } from '../listbox/listbox-option';
import { EmptyTortillaInputGroup } from '../input-group/input-group';

describe('empty-tortilla-field', () => {
  describe('rendering', () => {
    it('renders root, control wrapper, and a nested empty-tortilla-label', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-field label="Email"><input type="text" /></empty-tortilla-field>`,
      });
      expect(
        page.root!.querySelector('[data-empty-tortilla-component-name="field"]'),
      ).not.toBeNull();
      expect(page.root!.querySelector('[data-part="control"]')).not.toBeNull();
      expect(page.root!.querySelector('empty-tortilla-label')).not.toBeNull();
    });

    it('as="div" (default) renders a <div> root', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-field label="Email"><input type="text" /></empty-tortilla-field>`,
      });
      expect(
        page.root!.querySelector('[data-empty-tortilla-component-name="field"]')!.tagName,
      ).toBe('DIV');
    });
  });

  describe('control auto-discovery', () => {
    it('assigns an id to a single unnamed-slot control with no id, and wires the label for it', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-field label="Email"><input type="text" /></empty-tortilla-field>`,
      });
      const input = page.root!.querySelector('input')!;
      expect(input.id).toBeTruthy();
      const labelRoot = page.root!.querySelector<HTMLLabelElement>(
        'empty-tortilla-label [data-empty-tortilla-component-name="label"]',
      )!;
      expect(labelRoot.htmlFor).toBe(input.id);
    });

    it('writes aria-describedby onto the discovered control when helperText/invalid are set', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-field label="Email" helper-text="Hint" invalid error-text="Bad"><input type="text" /></empty-tortilla-field>`,
      });
      const input = page.root!.querySelector('input')!;
      const describedby = input.getAttribute('aria-describedby');
      expect(describedby).toContain(`${input.id}-helper`);
      expect(describedby).toContain(`${input.id}-error`);
    });

    it('leaves an existing control id untouched and reuses it', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-field label="Email"><input id="my-input" type="text" /></empty-tortilla-field>`,
      });
      const input = page.root!.querySelector('input')!;
      expect(input.id).toBe('my-input');
      const labelRoot = page.root!.querySelector<HTMLLabelElement>(
        'empty-tortilla-label [data-empty-tortilla-component-name="label"]',
      )!;
      expect(labelRoot.htmlFor).toBe('my-input');
    });

    it('skips wiring when there are zero unnamed-slot candidates', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-field label="Email"></empty-tortilla-field>`,
      });
      const labelRoot = page.root!.querySelector<HTMLLabelElement>(
        'empty-tortilla-label [data-empty-tortilla-component-name="label"]',
      )!;
      expect(labelRoot.hasAttribute('for')).toBe(false);
    });

    it('skips wiring when there is more than one unnamed-slot candidate', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-field label="Email"><input type="text" /><input type="text" /></empty-tortilla-field>`,
      });
      const inputs = page.root!.querySelectorAll('input');
      expect(inputs[0].id).toBe('');
      expect(inputs[1].id).toBe('');
      const labelRoot = page.root!.querySelector<HTMLLabelElement>(
        'empty-tortilla-label [data-empty-tortilla-component-name="label"]',
      )!;
      expect(labelRoot.hasAttribute('for')).toBe(false);
    });

    it('a slotted start/end/required-indicator child is not mistaken for the control', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-field label="Email">
          <span slot="start">@</span>
          <input type="text" />
        </empty-tortilla-field>`,
      });
      const input = page.root!.querySelector('input')!;
      expect(input.id).toBeTruthy();
      const labelRoot = page.root!.querySelector<HTMLLabelElement>(
        'empty-tortilla-label [data-empty-tortilla-component-name="label"]',
      )!;
      expect(labelRoot.htmlFor).toBe(input.id);
    });
  });

  describe('explicit for', () => {
    it('when for is set, no id/aria-describedby is written onto the control', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-field label="Email" for="my-input" helper-text="Hint"><input id="my-input" type="text" /></empty-tortilla-field>`,
      });
      const input = page.root!.querySelector('input')!;
      expect(input.hasAttribute('aria-describedby')).toBe(false);
      const labelRoot = page.root!.querySelector<HTMLLabelElement>(
        'empty-tortilla-label [data-empty-tortilla-component-name="label"]',
      )!;
      expect(labelRoot.htmlFor).toBe('my-input');
    });

    it('helper/error ids are still derived from the explicit for value', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-field label="Email" for="my-input" helper-text="Hint"><input id="my-input" type="text" /></empty-tortilla-field>`,
      });
      expect(page.root!.querySelector('[data-part="helper"]')!.id).toBe('my-input-helper');
    });
  });

  describe('slot forwarding to the nested label', () => {
    it('forwards label/start/end/required-indicator to the nested empty-tortilla-label', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-field required>
          <span slot="label">Custom label</span>
          <span slot="start">@</span>
          <span slot="end">#</span>
          <span slot="required-indicator">(required)</span>
          <input type="text" />
        </empty-tortilla-field>`,
      });
      const labelRoot = page.root!.querySelector(
        'empty-tortilla-label [data-empty-tortilla-component-name="label"]',
      )!;
      expect(labelRoot.textContent).toContain('Custom label');
      expect(labelRoot.querySelector('[data-part="start"]')!.textContent).toContain('@');
      expect(labelRoot.querySelector('[data-part="end"]')!.textContent).toContain('#');
      expect(labelRoot.querySelector('[data-part="required-indicator"]')!.textContent).toContain(
        '(required)',
      );
    });
  });

  describe('hideLabel', () => {
    it('omits the nested label but keeps helper/error ids derived from for', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-field for="ctl" hide-label helper-text="Hint" invalid error-text="Bad"><input id="ctl" type="checkbox" /></empty-tortilla-field>`,
      });
      expect(page.root!.querySelector('empty-tortilla-label')).toBeNull();
      expect(page.root!.querySelector('[data-part="helper"]')!.id).toBe('ctl-helper');
      expect(page.root!.querySelector('[data-part="error"]')!.id).toBe('ctl-error');
    });
  });

  describe('helper / error', () => {
    it('renders helper text and error text (falling back from the helper/error slots)', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-field label="Email" helper-text="Hint" invalid error-text="Bad"><input type="text" /></empty-tortilla-field>`,
      });
      expect(page.root!.querySelector('[data-part="helper"]')!.textContent).toContain('Hint');
      expect(page.root!.querySelector('[data-part="error"]')!.textContent).toContain('Bad');
    });

    it('renders no helper part without helper text or a helper slot', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-field label="Email"><input type="text" /></empty-tortilla-field>`,
      });
      expect(page.root!.querySelector('[data-part="helper"]')).toBeNull();
    });

    it('renders the helper part for slotted helper content', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-field label="Email"><input type="text" /><span slot="helper">Slotted</span></empty-tortilla-field>`,
      });
      expect(page.root!.querySelector('[data-part="helper"]')!.textContent).toContain('Slotted');
    });

    it('adds and removes the helper part as helperText changes', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-field label="Email"><input type="text" /></empty-tortilla-field>`,
      });
      const field = page.root as HTMLElement & { helperText?: string };
      field.helperText = 'Later';
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="helper"]')!.textContent).toContain('Later');
      field.helperText = undefined;
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="helper"]')).toBeNull();
    });

    it('error is only rendered when invalid is set', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-field label="Email" error-text="Bad"><input type="text" /></empty-tortilla-field>`,
      });
      expect(page.root!.querySelector('[data-part="error"]')).toBeNull();
    });

    it('error has role="alert" and aria-live="polite"', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-field label="Email" invalid error-text="Bad"><input type="text" /></empty-tortilla-field>`,
      });
      const error = page.root!.querySelector('[data-part="error"]')!;
      expect(error.getAttribute('role')).toBe('alert');
      expect(error.getAttribute('aria-live')).toBe('polite');
    });
  });

  describe('data-state', () => {
    it('reflects disabled/invalid/default onto data-state', async () => {
      const disabledPage = await newSpecPage({
        components: [EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-field label="Email" disabled><input type="text" /></empty-tortilla-field>`,
      });
      expect(
        disabledPage
          .root!.querySelector('[data-empty-tortilla-component-name="field"]')!
          .getAttribute('data-state'),
      ).toBe('disabled');

      const invalidPage = await newSpecPage({
        components: [EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-field label="Email" invalid><input type="text" /></empty-tortilla-field>`,
      });
      expect(
        invalidPage
          .root!.querySelector('[data-empty-tortilla-component-name="field"]')!
          .getAttribute('data-state'),
      ).toBe('invalid');
    });
  });

  describe('class props', () => {
    it('applies outerClass/controlWrapperClass/helperClass/errorClass to their respective parts', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-field label="Email" helper-text="Hint" invalid error-text="Bad" outer-class="r" control-wrapper-class="cw" helper-class="h" error-class="e"><input type="text" /></empty-tortilla-field>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="field"]')!
          .classList.contains('r'),
      ).toBe(true);
      expect(page.root!.querySelector('[data-part="control"]')!.classList.contains('cw')).toBe(
        true,
      );
      expect(page.root!.querySelector('[data-part="helper"]')!.classList.contains('h')).toBe(true);
      expect(page.root!.querySelector('[data-part="error"]')!.classList.contains('e')).toBe(true);
    });

    it('forwards labelClass/startClass/endClass/requiredIndicatorClass to the nested label', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-field label="Email" required label-class="lc" start-class="sc" end-class="ec" required-indicator-class="ric"><input type="text" /></empty-tortilla-field>`,
      });
      const labelRoot = page.root!.querySelector(
        'empty-tortilla-label [data-empty-tortilla-component-name="label"]',
      )!;
      expect(labelRoot.classList.contains('lc')).toBe(true);
      expect(labelRoot.querySelector('[data-part="start"]')!.classList.contains('sc')).toBe(true);
      expect(labelRoot.querySelector('[data-part="end"]')!.classList.contains('ec')).toBe(true);
      expect(
        labelRoot.querySelector('[data-part="required-indicator"]')!.classList.contains('ric'),
      ).toBe(true);
    });
  });

  describe('accessibility', () => {
    it('passes axe audit — auto-discovered control', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-field label="Email"><input type="text" /></empty-tortilla-field>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe audit — invalid with error text', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-field label="Email" invalid error-text="Required"><input type="text" /></empty-tortilla-field>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });
  });

  describe('controlClass', () => {
    it('styles the control part, and the deprecated controlWrapperClass still works alone', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-field id="a" label="A" control-class="new" control-wrapper-class="old"><input /></empty-tortilla-field>
               <empty-tortilla-field id="b" label="B" control-wrapper-class="old"><input /></empty-tortilla-field>`,
      });
      const a = page.body.querySelector('#a [data-part="control"]')!;
      const b = page.body.querySelector('#b [data-part="control"]')!;
      expect(a.className).toBe('new');
      expect(b.className).toBe('old');
    });

    it('reflects disabled and invalid', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-field label="A"><input /></empty-tortilla-field>`,
      });
      const el = page.root as HTMLElement & { disabled: boolean; invalid: boolean };
      el.disabled = true;
      el.invalid = true;
      await page.waitForChanges();
      expect(el.hasAttribute('disabled')).toBe(true);
      expect(el.hasAttribute('invalid')).toBe(true);
    });
  });
});

describe('empty-tortilla-field — a library widget is wired through its props', () => {
  const make = (inner: string, attrs = 'label="Fruit" helper-text="Pick one"') =>
    newSpecPage({
      components: [
        EmptyTortillaField,
        EmptyTortillaLabel,
        EmptyTortillaListbox,
        EmptyTortillaListboxOption,
      ],
      html: `<empty-tortilla-field ${attrs}>${inner}</empty-tortilla-field>`,
    });
  const LIST = `<empty-tortilla-listbox><empty-tortilla-listbox-option value="a" label="A"></empty-tortilla-listbox-option></empty-tortilla-listbox>`;

  it('the listbox role element is named by the label and described by the helper and error', async () => {
    const page = await make(LIST);
    await page.waitForChanges();
    const host = page.root!.querySelector('empty-tortilla-listbox')!;
    const ul = host.querySelector('[role="listbox"]')!;
    const label = page.root!.querySelector('label')!;
    expect(label.id).toBe(`${host.id}-label`);
    expect(ul.getAttribute('aria-labelledby')).toBe(label.id);
    expect(ul.getAttribute('aria-describedby')).toBe(`${host.id}-helper`);
    // Through the props: nothing on the role-less host (axe refuses a name there).
    expect(host.hasAttribute('aria-labelledby')).toBe(false);
    expect(host.hasAttribute('aria-describedby')).toBe(false);
    (page.root as any).invalid = true;
    (page.root as any).errorText = 'Required';
    await page.waitForChanges();
    await page.waitForChanges();
    expect(ul.getAttribute('aria-describedby')).toBe(`${host.id}-helper ${host.id}-error`);
    expect(await axe(page.root as HTMLElement)).toHaveNoViolations();
  });

  it('keeps the name and the description ids the consumer gave the widget', async () => {
    const page = await make(
      `<empty-tortilla-listbox aria-labelledby="own" aria-describedby="extra"><empty-tortilla-listbox-option value="a" label="A"></empty-tortilla-listbox-option></empty-tortilla-listbox>`,
    );
    await page.waitForChanges();
    const host = page.root!.querySelector('empty-tortilla-listbox')!;
    const ul = host.querySelector('[role="listbox"]')!;
    expect(ul.getAttribute('aria-labelledby')).toBe('own');
    expect(ul.getAttribute('aria-describedby')).toBe(`extra ${host.id}-helper`);
  });

  it('a field without a label names nothing', async () => {
    const page = await make(LIST, 'helper-text="Pick one"');
    await page.waitForChanges();
    const ul = page.root!.querySelector('[role="listbox"]')!;
    expect(ul.hasAttribute('aria-labelledby')).toBe(false);
    expect(ul.getAttribute('aria-describedby')).toMatch(/-helper$/);
  });
});

describe('empty-tortilla-field — looks through an input-group to its control', () => {
  const C = [EmptyTortillaField, EmptyTortillaLabel, EmptyTortillaInputGroup];

  it('labels and describes the input inside the group, not the group', async () => {
    const page = await newSpecPage({
      components: C,
      html: `<empty-tortilla-field label="Amount" helper-text="Before tax">
        <empty-tortilla-input-group><span slot="start">$</span><input type="text" /><span slot="end">USD</span></empty-tortilla-input-group>
      </empty-tortilla-field>`,
    });
    await page.waitForChanges();
    const group = page.root!.querySelector('empty-tortilla-input-group')!;
    const input = page.root!.querySelector('input')!;
    expect(input.id).toBeTruthy();
    expect(group.hasAttribute('id')).toBe(false);
    expect(group.hasAttribute('aria-describedby')).toBe(false);
    const label = page.root!.querySelector(
      'empty-tortilla-label [data-empty-tortilla-component-name="label"]',
    )!;
    expect(label.getAttribute('for')).toBe(input.id);
    // The helper and the group's own addons, all on the input.
    const ids = input.getAttribute('aria-describedby')!.split(' ');
    expect(ids).toContain(`${input.id}-helper`);
    expect(ids).toContain(group.querySelector('[data-part="start"]')!.id);
    expect(ids).toContain(group.querySelector('[data-part="end"]')!.id);
    expect(page.root!.querySelector('[data-part="helper"]')!.id).toBe(`${input.id}-helper`);
  });

  it('the error joins the description when the field turns invalid', async () => {
    const page = await newSpecPage({
      components: C,
      html: `<empty-tortilla-field label="Amount" error-text="Enter an amount">
        <empty-tortilla-input-group><span slot="start">$</span><input type="text" /></empty-tortilla-input-group>
      </empty-tortilla-field>`,
    });
    await page.waitForChanges();
    const input = page.root!.querySelector('input')!;
    expect(input.getAttribute('aria-describedby')).not.toContain('-error');
    page.root!.invalid = true;
    await page.waitForChanges();
    expect(input.getAttribute('aria-describedby')!.split(' ')).toContain(`${input.id}-error`);
  });

  it('a library control inside the group is named through its props', async () => {
    const page = await newSpecPage({
      components: [...C, EmptyTortillaListbox, EmptyTortillaListboxOption],
      html: `<empty-tortilla-field label="Unit" helper-text="Pick one">
        <empty-tortilla-input-group><span slot="start">per</span><empty-tortilla-listbox><empty-tortilla-listbox-option value="kg" label="Kilogram"></empty-tortilla-listbox-option></empty-tortilla-listbox></empty-tortilla-input-group>
      </empty-tortilla-field>`,
    });
    await page.waitForChanges();
    const list = page.root!.querySelector('[role="listbox"]')!;
    const labelId = list.getAttribute('aria-labelledby')!;
    expect(page.root!.querySelector(`#${labelId}`)!.textContent).toContain('Unit');
    const described = list.getAttribute('aria-describedby')!.split(' ');
    expect(described.some((id) => id.endsWith('-helper'))).toBe(true);
  });

  it('wires nothing when the group holds several controls', async () => {
    const page = await newSpecPage({
      components: C,
      html: `<empty-tortilla-field label="Range" helper-text="Hint">
        <empty-tortilla-input-group><input type="text" /><input type="text" /></empty-tortilla-input-group>
      </empty-tortilla-field>`,
    });
    await page.waitForChanges();
    const group = page.root!.querySelector('empty-tortilla-input-group')!;
    expect(group.hasAttribute('id')).toBe(false);
    for (const input of Array.from(page.root!.querySelectorAll('input'))) {
      expect(input.hasAttribute('id')).toBe(false);
      expect(input.hasAttribute('aria-describedby')).toBe(false);
    }
  });
});
