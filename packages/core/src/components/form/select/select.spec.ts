import { vi } from 'vitest';
import { newSpecPage, type SpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaSelect } from './select';
import { EmptyTortillaField } from '../field/field';
import { EmptyTortillaLabel } from '../label/label';
import { EmptyTortillaPopover } from '../../overlay/popover/popover';
import { EmptyTortillaListbox } from '../listbox/listbox';
import { EmptyTortillaListboxOption } from '../listbox/listbox-option';
import { EmptyTortillaCheckbox } from '../checkbox/checkbox';

const CUSTOM = [
  EmptyTortillaSelect,
  EmptyTortillaLabel,
  EmptyTortillaPopover,
  EmptyTortillaListbox,
  EmptyTortillaListboxOption,
  EmptyTortillaCheckbox,
  EmptyTortillaField,
];

const OPTIONS = `
  <option value="fr">France</option>
  <option value="de">Germany</option>
  <option value="it" disabled>Italy</option>
`;

describe('empty-tortilla-select', () => {
  describe('rendering', () => {
    it('renders a label and select element', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSelect, EmptyTortillaLabel, EmptyTortillaField],
        html: `
          <empty-tortilla-select label="Country">
            <option value="us">United States</option>
          </empty-tortilla-select>
        `,
      });
      expect(page.root!.querySelector('label')).not.toBeNull();
      expect(page.root!.querySelector('select')).not.toBeNull();
    });

    it('links label to select via htmlFor/id', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSelect, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-select label="Country"></empty-tortilla-select>`,
      });
      const label = page.root!.querySelector('label')!;
      const select = page.root!.querySelector('select')!;
      expect(label.getAttribute('for')).toBe(select.getAttribute('id'));
    });

    it('renders all data-part attributes', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSelect, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-select label="Country" helper-text="Hint"></empty-tortilla-select>`,
      });
      for (const part of ['select-wrapper', 'select', 'helper']) {
        expect(page.root!.querySelector(`[data-part="${part}"]`)).not.toBeNull();
      }
      expect(page.root!.querySelector('empty-tortilla-label')).not.toBeNull();
    });

    it('renders a disabled placeholder option when placeholder prop is set', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSelect, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-select label="Country" placeholder="Pick a country"></empty-tortilla-select>`,
      });
      const placeholderOption = page.root!.querySelector('option[disabled]');
      expect(placeholderOption).not.toBeNull();
      expect(placeholderOption!.textContent).toBe('Pick a country');
    });

    it('does not render error part when not invalid', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSelect, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-select label="Country"></empty-tortilla-select>`,
      });
      expect(page.root!.querySelector('[data-part="error"]')).toBeNull();
    });

    it('renders error part when invalid', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSelect, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-select label="Country" invalid error-text="Required"></empty-tortilla-select>`,
      });
      expect(page.root!.querySelector('[data-part="error"]')).not.toBeNull();
    });
  });

  describe('state', () => {
    it('sets data-state="disabled" when disabled', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSelect, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-select label="Country" disabled></empty-tortilla-select>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="select"]')!
          .getAttribute('data-state'),
      ).toBe('disabled');
    });

    it('sets aria-invalid on the select when invalid', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSelect, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-select label="Country" invalid></empty-tortilla-select>`,
      });
      expect(page.root!.querySelector('select')!.getAttribute('aria-invalid')).toBe('true');
    });
  });

  describe('events', () => {
    it('emits emptyTortillaSelectChange with the selected value', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSelect, EmptyTortillaLabel, EmptyTortillaField],
        html: `
          <empty-tortilla-select label="Country">
            <option value="us">United States</option>
            <option value="ca">Canada</option>
          </empty-tortilla-select>
        `,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaSelectChange', (e: Event) =>
        spy((e as CustomEvent).detail),
      );
      const select = page.root!.querySelector<HTMLSelectElement>('select')!;
      select.value = 'ca';
      select.dispatchEvent(new Event('change'));
      expect(spy).toHaveBeenCalledWith('ca');
    });
  });

  describe('accessibility', () => {
    it('passes axe audit — default', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSelect, EmptyTortillaLabel, EmptyTortillaField],
        html: `
          <empty-tortilla-select label="Country">
            <option value="us">United States</option>
          </empty-tortilla-select>
        `,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe audit — invalid', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSelect, EmptyTortillaLabel, EmptyTortillaField],
        html: `
          <empty-tortilla-select label="Country" invalid error-text="Select a country">
            <option value="us">United States</option>
          </empty-tortilla-select>
        `,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe audit — disabled', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaSelect, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-select label="Country" disabled></empty-tortilla-select>`,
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
        components: [EmptyTortillaSelect, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-select label="Country"><option value="us">United States</option></empty-tortilla-select>`,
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
        components: [EmptyTortillaSelect, EmptyTortillaLabel, EmptyTortillaField],
        html: `<empty-tortilla-select disabled label="Country"><option value="us">United States</option></empty-tortilla-select>`,
      });
      const instance = page.rootInstance as { formDisabledCallback(disabled: boolean): void };
      instance.formDisabledCallback(true);
      await page.waitForChanges();
      instance.formDisabledCallback(false);
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-state="disabled"]')).not.toBeNull();
    });
  });

  describe('custom mode (native=false)', () => {
    it('renders a listbox trigger button, a floating panel and one option per <option>', async () => {
      const page = await newSpecPage({
        components: CUSTOM,
        html: `<empty-tortilla-select label="Country" native="false" placeholder="Pick one">${OPTIONS}</empty-tortilla-select>`,
      });
      await page.waitForChanges();
      expect(page.root!.querySelector('select')).toBeNull();
      const trigger = page.root!.querySelector('[data-part="trigger-button"]')!;
      expect(trigger.tagName).toBe('BUTTON');
      expect(trigger.getAttribute('aria-haspopup')).toBe('listbox');
      expect(trigger.getAttribute('aria-expanded')).toBe('false');
      expect(page.root!.querySelector('[data-part="trigger-label"]')!.textContent).toBe('Pick one');
      expect(page.root!.querySelector('[data-part="chevron"]')).not.toBeNull();
      expect(page.root!.querySelector('[data-part="panel"]')!.hasAttribute('hidden')).toBe(true);
      expect(page.root!.querySelector('[role="listbox"]')).not.toBeNull();
      // Closed, the list holds no rows: they are rendered when it opens.
      expect(page.root!.querySelectorAll('[role="option"]')).toHaveLength(0);
      (page.root as HTMLElement & { open: boolean }).open = true;
      await page.waitForChanges();
      expect(page.root!.querySelectorAll('[role="option"]')).toHaveLength(3);
      expect(page.root!.querySelectorAll('[role="option"]')[2].getAttribute('aria-disabled')).toBe(
        'true',
      );
    });

    it('the label is linked to the trigger and names the listbox', async () => {
      const page = await newSpecPage({
        components: CUSTOM,
        html: `<empty-tortilla-select label="Country" native="false">${OPTIONS}</empty-tortilla-select>`,
      });
      await page.waitForChanges();
      const trigger = page.root!.querySelector('[data-part="trigger-button"]')!;
      const label = page.root!.querySelector('label')!;
      expect(label.getAttribute('for')).toBe(trigger.id);
      expect(trigger.getAttribute('role')).toBe('combobox');
      // The APG select-only combobox: the popup listbox is named by the label, not by the
      // trigger (a combobox's own name is its value, which a button does not have).
      expect(page.root!.querySelector('[role="listbox"]')!.getAttribute('aria-labelledby')).toBe(
        label.id,
      );
    });

    it('open prop opens the panel; a value shows its option label on the trigger', async () => {
      const page = await newSpecPage({
        components: CUSTOM,
        html: `<empty-tortilla-select label="Country" native="false" value="de">${OPTIONS}</empty-tortilla-select>`,
      });
      await page.waitForChanges();
      const label = page.root!.querySelector('[data-part="trigger-label"]')!;
      expect(label.textContent).toBe('Germany');
      expect(label.getAttribute('data-state')).toBe('selected');
      (page.rootInstance as EmptyTortillaSelect).open = true;
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="panel"]')!.hasAttribute('hidden')).toBe(false);
      expect(
        page.root!.querySelector('[data-part="trigger-button"]')!.getAttribute('aria-expanded'),
      ).toBe('true');
    });

    it('a listbox selection sets the value and emits emptyTortillaSelectChange once', async () => {
      const page = await newSpecPage({
        components: CUSTOM,
        html: `<empty-tortilla-select label="Country" native="false">${OPTIONS}</empty-tortilla-select>`,
      });
      await page.waitForChanges();
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaSelectChange', (e: Event) =>
        spy((e as CustomEvent).detail),
      );
      (page.rootInstance as EmptyTortillaSelect).open = true;
      await page.waitForChanges();
      page.root!.querySelectorAll<HTMLElement>('[role="option"]')[1]!.click();
      await page.waitForChanges();
      expect(spy).toHaveBeenCalledTimes(1);
      expect(spy).toHaveBeenCalledWith('de');
      expect((page.rootInstance as EmptyTortillaSelect).value).toBe('de');
    });

    it('multiple: a multi-selectable listbox with a select-all row; value is an array', async () => {
      const page = await newSpecPage({
        components: CUSTOM,
        html: `<empty-tortilla-select label="Countries" multiple>${OPTIONS}</empty-tortilla-select>`,
      });
      await page.waitForChanges();
      expect(
        page.root!.querySelector('[role="listbox"]')!.getAttribute('aria-multiselectable'),
      ).toBe('true');
      expect(page.root!.querySelector('[data-part="select-all-row"]')).not.toBeNull();
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaSelectChange', (e: Event) =>
        spy((e as CustomEvent).detail),
      );
      (page.rootInstance as EmptyTortillaSelect).open = true;
      await page.waitForChanges();
      const options = page.root!.querySelectorAll<HTMLElement>('[role="option"]');
      options[0]!.click();
      options[1]!.click();
      await page.waitForChanges();
      expect(spy).toHaveBeenLastCalledWith(['fr', 'de']);
      expect(page.root!.querySelector('[data-part="trigger-label"]')!.textContent).toBe(
        '2 of 3 selected',
      );
    });

    it("multiple: counts the selection in the locale's digits", async () => {
      const page = await newSpecPage({
        components: CUSTOM,
        html: `<empty-tortilla-select label="Countries" multiple locale="ar-EG">${OPTIONS}</empty-tortilla-select>`,
      });
      (page.rootInstance as EmptyTortillaSelect).open = true;
      await page.waitForChanges();
      const options = page.root!.querySelectorAll<HTMLElement>('[role="option"]');
      options[0]!.click();
      options[1]!.click();
      await page.waitForChanges();
      const ar = (n: number) => n.toLocaleString('ar-EG');
      expect(page.root!.querySelector('[data-part="trigger-label"]')!.textContent).toBe(
        `${ar(2)} of ${ar(3)} selected`,
      );
    });

    it('passes axe audit — custom', async () => {
      const page = await newSpecPage({
        components: CUSTOM,
        html: `<empty-tortilla-select label="Country" native="false">${OPTIONS}</empty-tortilla-select>`,
      });
      await page.waitForChanges();
      expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
    });
  });

  describe('optgroup in custom mode', () => {
    const GROUPED = `
      <option value="none">None</option>
      <optgroup label="Europe">
        <option value="fr">France</option>
        <option value="de">Germany</option>
      </optgroup>
      <optgroup label="Asia" disabled>
        <option value="jp">Japan</option>
      </optgroup>
    `;

    it('keeps each optgroup as a role="group" named by its label', async () => {
      const page = await newSpecPage({
        components: CUSTOM,
        html: `<empty-tortilla-select label="Country" native="false" open>${GROUPED}</empty-tortilla-select>`,
      });
      await page.waitForChanges();
      const groups = page.root!.querySelectorAll('[data-part="group-options"]');
      expect(groups).toHaveLength(2);
      expect(groups[0].getAttribute('role')).toBe('group');
      const label = (g: Element) =>
        page.root!.querySelector(`#${g.getAttribute('aria-labelledby')}`)!.textContent;
      expect(Array.from(groups).map(label)).toEqual(['Europe', 'Asia']);
      expect(groups[0].querySelectorAll('[role="option"]')).toHaveLength(2);
      expect(page.root!.querySelectorAll('[role="option"]')).toHaveLength(4);
    });

    it('a disabled optgroup disables its options', async () => {
      const page = await newSpecPage({
        components: CUSTOM,
        html: `<empty-tortilla-select label="Country" native="false" open>${GROUPED}</empty-tortilla-select>`,
      });
      await page.waitForChanges();
      const japan = Array.from(page.root!.querySelectorAll('[role="option"]')).find(
        (o) => o.textContent === 'Japan',
      )!;
      expect(japan.getAttribute('aria-disabled')).toBe('true');
    });

    it('passes axe with groups', async () => {
      const page = await newSpecPage({
        components: CUSTOM,
        html: `<empty-tortilla-select label="Country" native="false">${GROUPED}</empty-tortilla-select>`,
      });
      (page.rootInstance as EmptyTortillaSelect).open = true;
      await page.waitForChanges();
      expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
    });
  });
});

describe('empty-tortilla-select — keyboard', () => {
  const trigger = (page: { root?: Element | null }) =>
    page.root!.querySelector<HTMLButtonElement>('[data-part="trigger-button"]')!;
  const key = (el: Element, k: string) => {
    const e = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true });
    el.dispatchEvent(e);
    return e;
  };

  it('ArrowDown on the closed trigger opens it, and the open hands focus to the listbox', async () => {
    const raf = vi.spyOn(globalThis, 'requestAnimationFrame').mockImplementation((cb) => {
      cb(0);
      return 0;
    });
    try {
      const page = await newSpecPage({
        components: CUSTOM,
        html: `<empty-tortilla-select label="Country" native="false">${OPTIONS}</empty-tortilla-select>`,
      });
      await page.waitForChanges();
      const list = page.root!.querySelector<HTMLElement>('[role="listbox"]')!;
      const focus = vi.spyOn(list, 'focus');
      expect(key(trigger(page), 'ArrowDown').defaultPrevented).toBe(true);
      await page.waitForChanges();
      expect((page.rootInstance as EmptyTortillaSelect).open).toBe(true);
      expect(trigger(page).getAttribute('aria-expanded')).toBe('true');
      // The popover's open event reaches the select, which focuses the listbox.
      page
        .root!.querySelector('empty-tortilla-popover')!
        .dispatchEvent(new CustomEvent('emptyTortillaPopoverOpen', { bubbles: true }));
      expect(focus).toHaveBeenCalled();
    } finally {
      raf.mockRestore();
    }
  });

  it('multiple: Delete on the trigger clears the selection and emits []', async () => {
    const page = await newSpecPage({
      components: CUSTOM,
      html: `<empty-tortilla-select label="Countries" multiple>${OPTIONS}</empty-tortilla-select>`,
    });
    (page.rootInstance as EmptyTortillaSelect).open = true;
    await page.waitForChanges();
    const options = page.root!.querySelectorAll<HTMLElement>('[role="option"]');
    options[0]!.click();
    options[1]!.click();
    (page.rootInstance as EmptyTortillaSelect).open = false;
    await page.waitForChanges();
    const spy = vi.fn();
    page.root!.addEventListener('emptyTortillaSelectChange', (e: Event) =>
      spy((e as CustomEvent).detail),
    );
    expect(key(trigger(page), 'Delete').defaultPrevented).toBe(true);
    await page.waitForChanges();
    expect(spy).toHaveBeenCalledWith([]);
    expect(page.root!.querySelectorAll('[role="option"][aria-selected="true"]')).toHaveLength(0);
    // Nothing left to clear: Delete is left alone.
    expect(key(trigger(page), 'Delete').defaultPrevented).toBe(false);
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it('multiple: Delete inside the open list clears too; single mode ignores Delete', async () => {
    const page = await newSpecPage({
      components: CUSTOM,
      html: `<empty-tortilla-select label="Countries" multiple>${OPTIONS}</empty-tortilla-select>`,
    });
    (page.rootInstance as EmptyTortillaSelect).open = true;
    await page.waitForChanges();
    page.root!.querySelectorAll<HTMLElement>('[role="option"]')[0]!.click();
    await page.waitForChanges();
    key(page.root!.querySelector('[role="listbox"]')!, 'Delete');
    await page.waitForChanges();
    expect(page.root!.querySelectorAll('[role="option"][aria-selected="true"]')).toHaveLength(0);

    const single = await newSpecPage({
      components: CUSTOM,
      html: `<empty-tortilla-select label="Country" native="false" value="de">${OPTIONS}</empty-tortilla-select>`,
    });
    await single.waitForChanges();
    expect(key(trigger(single), 'Delete').defaultPrevented).toBe(false);
    expect((single.rootInstance as EmptyTortillaSelect).value).toBe('de');
  });

  it('readonly multiple: Delete changes nothing', async () => {
    const page = await newSpecPage({
      components: CUSTOM,
      html: `<empty-tortilla-select label="Countries" multiple readonly>${OPTIONS}</empty-tortilla-select>`,
    });
    await page.waitForChanges();
    const spy = vi.fn();
    page.root!.addEventListener('emptyTortillaSelectChange', spy);
    key(trigger(page), 'Delete');
    expect(spy).not.toHaveBeenCalled();
  });
});

describe('empty-tortilla-select — custom mode composes the listbox (2026-11-15)', () => {
  const GROUPED = `
    <option value="none">None</option>
    <optgroup label="Europe">
      <option value="fr">France</option>
      <option value="de">Germany</option>
    </optgroup>
    <option value="other">Other</option>
  `;

  it('renders the options as the listbox data rows, with the class hooks on them', async () => {
    const page = await newSpecPage({
      components: CUSTOM,
      html: `<empty-tortilla-select label="Country" native="false" open option-class="opt" group-class="grp" group-label-class="grp-label">${GROUPED}</empty-tortilla-select>`,
    });
    await page.waitForChanges();
    expect(page.root!.querySelector('empty-tortilla-listbox-option')).toBeNull();
    const options = Array.from(page.root!.querySelectorAll('[data-part="option"]'));
    expect(options.map((o) => o.textContent)).toEqual(['None', 'France', 'Germany', 'Other']);
    expect(options.every((o) => o.getAttribute('role') === 'option')).toBe(true);
    expect(options.every((o) => o.classList.contains('opt'))).toBe(true);
    const group = page.root!.querySelector('[data-part="group"]')!;
    expect(group.classList.contains('grp')).toBe(true);
    expect(group.querySelector('[data-part="group-label"]')!.classList.contains('grp-label')).toBe(
      true,
    );
    // An option after the group is not swallowed into it.
    expect(Array.from(group.querySelectorAll('[role="option"]')).map((o) => o.textContent)).toEqual(
      ['France', 'Germany'],
    );
  });

  it('the labelled listbox keeps aria-labelledby; a placeholder-only one is named by the placeholder', async () => {
    const labelled = await newSpecPage({
      components: CUSTOM,
      html: `<empty-tortilla-select label="Country" native="false" placeholder="Pick">${OPTIONS}</empty-tortilla-select>`,
    });
    await labelled.waitForChanges();
    const list = labelled.root!.querySelector('[role="listbox"]')!;
    expect(list.getAttribute('aria-labelledby')).toBe(labelled.root!.querySelector('label')!.id);
    expect(list.hasAttribute('aria-label')).toBe(false);

    const bare = await newSpecPage({
      components: CUSTOM,
      html: `<empty-tortilla-select native="false" placeholder="Pick veg">${OPTIONS}</empty-tortilla-select>`,
    });
    await bare.waitForChanges();
    const bareList = bare.root!.querySelector('[role="listbox"]')!;
    expect(bareList.getAttribute('aria-label')).toBe('Pick veg');
    expect(bareList.hasAttribute('aria-labelledby')).toBe(false);
  });

  it('multiple: an array value seeds the selection, the trigger label and the count', async () => {
    const page = await newSpecPage({
      components: CUSTOM,
      html: `<empty-tortilla-select label="Countries" multiple open>${OPTIONS}</empty-tortilla-select>`,
    });
    (page.root as HTMLElement & { value: string[] }).value = ['fr', 'de'];
    await page.waitForChanges();
    expect(page.root!.querySelector('[data-part="trigger-label"]')!.textContent).toBe(
      '2 of 3 selected',
    );
    expect(
      Array.from(page.root!.querySelectorAll('[role="option"]')).map((o) =>
        o.getAttribute('aria-selected'),
      ),
    ).toEqual(['true', 'true', 'false']);
  });

  it('multiple: a picked selection is written back to value', async () => {
    const page = await newSpecPage({
      components: CUSTOM,
      html: `<empty-tortilla-select label="Countries" multiple>${OPTIONS}</empty-tortilla-select>`,
    });
    (page.rootInstance as EmptyTortillaSelect).open = true;
    await page.waitForChanges();
    page.root!.querySelectorAll<HTMLElement>('[role="option"]')[1]!.click();
    await page.waitForChanges();
    expect((page.root as HTMLElement & { value: string[] }).value).toEqual(['de']);
  });

  it('the chevron carries data-open while open and no inline rotation', async () => {
    const page = await newSpecPage({
      components: CUSTOM,
      html: `<empty-tortilla-select label="Country" native="false">${OPTIONS}</empty-tortilla-select>`,
    });
    (page.rootInstance as EmptyTortillaSelect).open = true;
    await page.waitForChanges();
    const chevron = page.root!.querySelector('[data-part="chevron"]')!;
    expect(chevron.getAttribute('data-open')).toBe('true');
    expect(chevron.getAttribute('style') ?? '').not.toContain('rotate');
  });

  it('the chevron is drawn at the size of the text: an unstyled trigger shows a glyph, not a box', async () => {
    for (const attrs of ['native="false"', 'multiple']) {
      const page = await newSpecPage({
        components: CUSTOM,
        html: `<empty-tortilla-select label="Country" ${attrs}>${OPTIONS}</empty-tortilla-select>`,
      });
      const chevron = page.root!.querySelector('[data-part="chevron"]')!;
      expect(chevron.getAttribute('width')).toBe('1em');
      expect(chevron.getAttribute('height')).toBe('1em');
    }
  });
});

describe('empty-tortilla-select — value model, names and open state (2026-11-21)', () => {
  type SelectEl = HTMLElement & {
    value?: string | string[] | null;
    open: boolean;
    show(): Promise<void>;
    hide(): Promise<void>;
  };
  const reset = (page: SpecPage) =>
    (page.rootInstance as { formResetCallback(): void }).formResetCallback();

  it('fires no Change at load; defaultValue seeds the value', async () => {
    const page = await newSpecPage({ components: CUSTOM, html: '' });
    const spy = vi.fn();
    page.doc.addEventListener('emptyTortillaSelectChange', spy);
    page.body.innerHTML = `<empty-tortilla-select label="Country" native="false" default-value="de">${OPTIONS}</empty-tortilla-select>`;
    await page.waitForChanges();
    const el = page.body.querySelector('empty-tortilla-select') as SelectEl;
    expect(el.value).toBe('de');
    expect(el.querySelector('[data-part="trigger-label"]')!.textContent).toBe('Germany');
    expect(spy).not.toHaveBeenCalled();
  });

  it('a native select without a selected option takes its first enabled option as the value', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaSelect, EmptyTortillaLabel, EmptyTortillaField],
      html: `<empty-tortilla-select label="Country">${OPTIONS}</empty-tortilla-select>`,
    });
    expect((page.root as SelectEl).value).toBe('fr');
  });

  it('a prevented native Change puts the previous value back on the <select>', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaSelect, EmptyTortillaLabel, EmptyTortillaField],
      html: `<empty-tortilla-select label="Country" value="fr">${OPTIONS}</empty-tortilla-select>`,
    });
    page.root!.addEventListener('emptyTortillaSelectChange', (e) => e.preventDefault());
    const select = page.root!.querySelector('select')!;
    select.value = 'de';
    select.dispatchEvent(new Event('change'));
    await page.waitForChanges();
    expect((page.root as SelectEl).value).toBe('fr');
    expect(select.value).toBe('fr');
  });

  it('a prevented custom pick leaves the listbox on the old option', async () => {
    const page = await newSpecPage({
      components: CUSTOM,
      html: `<empty-tortilla-select label="Country" native="false" open value="fr">${OPTIONS}</empty-tortilla-select>`,
    });
    await page.waitForChanges();
    page.root!.addEventListener('emptyTortillaSelectChange', (e) => e.preventDefault());
    page.root!.querySelectorAll<HTMLElement>('[role="option"]')[1].click();
    await page.waitForChanges();
    expect((page.root as SelectEl).value).toBe('fr');
    const list = page.root!.querySelector('empty-tortilla-listbox')!;
    expect(list.value).toBe('fr');
    const selected = Array.from(page.root!.querySelectorAll('[role="option"]')).map((o) =>
      o.getAttribute('data-state'),
    );
    expect(selected[0]).toContain('selected');
    expect(selected[1]).not.toContain('selected');
  });

  it('a form reset returns to the loaded value and fires Change only when it changed', async () => {
    const page = await newSpecPage({
      components: CUSTOM,
      html: `<empty-tortilla-select label="Country" native="false" value="fr">${OPTIONS}</empty-tortilla-select>`,
    });
    const spy = vi.fn();
    page.root!.addEventListener('emptyTortillaSelectChange', (e) => spy((e as CustomEvent).detail));
    reset(page);
    expect(spy).not.toHaveBeenCalled();
    (page.root as SelectEl).value = 'de';
    reset(page);
    expect((page.root as SelectEl).value).toBe('fr');
    expect(spy).toHaveBeenCalledWith('fr');
  });

  it('the browser restores the value without an event, in option order', async () => {
    const page = await newSpecPage({
      components: CUSTOM,
      html: `<empty-tortilla-select label="Countries" multiple name="c">${OPTIONS}</empty-tortilla-select>`,
    });
    const spy = vi.fn();
    page.root!.addEventListener('emptyTortillaSelectChange', spy);
    (page.rootInstance as { formStateRestoreCallback(s: unknown): void }).formStateRestoreCallback(
      '["de","fr"]',
    );
    expect((page.root as SelectEl).value).toEqual(['fr', 'de']);
    expect(spy).not.toHaveBeenCalled();
  });

  it('multiple: picks land in option order, like a native <select multiple>', async () => {
    const page = await newSpecPage({
      components: CUSTOM,
      html: `<empty-tortilla-select label="Countries" multiple open>${OPTIONS}</empty-tortilla-select>`,
    });
    await page.waitForChanges();
    const spy = vi.fn();
    page.root!.addEventListener('emptyTortillaSelectChange', (e) => spy((e as CustomEvent).detail));
    const options = () => page.root!.querySelectorAll<HTMLElement>('[role="option"]');
    options()[1].click(); // Germany first
    await page.waitForChanges();
    options()[0].click(); // then France
    await page.waitForChanges();
    expect(spy.mock.calls.map((c) => c[0])).toEqual([['de'], ['fr', 'de']]);
    expect((page.root as SelectEl).value).toEqual(['fr', 'de']);
    expect(page.root!.querySelector('empty-tortilla-listbox')!.value).toEqual(['fr', 'de']);
  });

  it('multiple: defaultValue and a form reset are in option order', async () => {
    const page = await newSpecPage({
      components: CUSTOM,
      html: `<empty-tortilla-select label="Countries" multiple name="c" default-value="de,fr">${OPTIONS}</empty-tortilla-select>`,
    });
    const el = page.root as SelectEl;
    expect(el.value).toEqual(['fr', 'de']);
    const spy = vi.fn();
    el.addEventListener('emptyTortillaSelectChange', (e) => spy((e as CustomEvent).detail));
    el.value = ['de'];
    await page.waitForChanges();
    reset(page);
    expect(el.value).toEqual(['fr', 'de']);
    expect(spy).toHaveBeenCalledWith(['fr', 'de']);
  });

  it('ariaLabel names a label-less trigger and its list; a host aria-label moves there', async () => {
    const page = await newSpecPage({
      components: CUSTOM,
      html: `<empty-tortilla-select aria-label="Country" native="false" placeholder="Pick" open>${OPTIONS}</empty-tortilla-select>`,
    });
    await page.waitForChanges();
    expect(page.root!.hasAttribute('aria-label')).toBe(false);
    const trigger = page.root!.querySelector('[data-part="trigger-button"]')!;
    expect(trigger.getAttribute('aria-label')).toBe('Country');
    expect(page.root!.querySelector('[role="listbox"]')!.getAttribute('aria-label')).toBe(
      'Country',
    );

    const native = await newSpecPage({
      components: [EmptyTortillaSelect, EmptyTortillaLabel, EmptyTortillaField],
      html: `<empty-tortilla-select aria-label="Country">${OPTIONS}</empty-tortilla-select>`,
    });
    expect(native.root!.querySelector('select')!.getAttribute('aria-label')).toBe('Country');
  });

  it('the native <select> and the trigger carry no name and no form owner', async () => {
    const native = await newSpecPage({
      components: [EmptyTortillaSelect, EmptyTortillaLabel, EmptyTortillaField],
      html: `<empty-tortilla-select label="Country" name="c">${OPTIONS}</empty-tortilla-select>`,
    });
    const select = native.root!.querySelector('select')!;
    expect(select.hasAttribute('name')).toBe(false);
    expect(select.getAttribute('form')).toBe('');
  });

  it('show(), hide() and a click open and close the panel, each firing Open or Close', async () => {
    const page = await newSpecPage({
      components: CUSTOM,
      html: `<empty-tortilla-select label="Country" native="false">${OPTIONS}</empty-tortilla-select>`,
    });
    const open = vi.fn();
    const close = vi.fn();
    page.root!.addEventListener('emptyTortillaSelectOpen', open);
    page.root!.addEventListener('emptyTortillaSelectClose', close);
    await (page.root as SelectEl).show();
    await page.waitForChanges();
    expect((page.root as SelectEl).open).toBe(true);
    await (page.root as SelectEl).hide();
    await page.waitForChanges();
    expect((page.root as SelectEl).open).toBe(false);
    expect(open).toHaveBeenCalledOnce();
    expect(close).toHaveBeenCalledOnce();
    page.root!.querySelector<HTMLElement>('[data-part="trigger-button"]')!.click();
    await page.waitForChanges();
    expect((page.root as SelectEl).open).toBe(true);
    expect(open).toHaveBeenCalledTimes(2);
  });

  it('defaultOpen opens the panel at load, with its options, and fires nothing', async () => {
    const page = await newSpecPage({ components: CUSTOM, html: '' });
    const spy = vi.fn();
    page.doc.addEventListener('emptyTortillaSelectOpen', spy);
    page.body.innerHTML = `<empty-tortilla-select label="Country" native="false" default-open>${OPTIONS}</empty-tortilla-select>`;
    await page.waitForChanges();
    expect(spy).not.toHaveBeenCalled();
    const el = page.body.querySelector('empty-tortilla-select') as SelectEl;
    expect(el.open).toBe(true);
    expect(el.querySelectorAll('[role="option"]')).toHaveLength(3);
  });

  it('forwards placement, strategy and zIndex to the popover', async () => {
    const page = await newSpecPage({
      components: CUSTOM,
      html: `<empty-tortilla-select label="Country" native="false" placement="top-start" strategy="fixed" z-index="40">${OPTIONS}</empty-tortilla-select>`,
    });
    const popover = page.root!.querySelector('empty-tortilla-popover') as HTMLElement & {
      placement: string;
      strategy: string;
      zIndex: number;
    };
    expect(popover.placement).toBe('top-start');
    expect(popover.strategy).toBe('fixed');
    expect(popover.zIndex).toBe(40);
  });

  it('selectedCountLabel takes plural forms', async () => {
    const page = await newSpecPage({
      components: CUSTOM,
      html: `<empty-tortilla-select label="Countries" multiple>${OPTIONS}</empty-tortilla-select>`,
    });
    const el = page.root as SelectEl & { selectedCountLabel: unknown };
    el.selectedCountLabel = { one: '{count} country of {total}', other: '{count} countries' };
    el.value = ['fr'];
    await page.waitForChanges();
    expect(page.root!.querySelector('[data-part="trigger-label"]')!.textContent).toBe(
      '1 country of 3',
    );
  });
});
