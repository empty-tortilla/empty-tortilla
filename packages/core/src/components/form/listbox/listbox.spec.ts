import { newSpecPage } from '@stencil/core/testing';
import { vi } from 'vitest';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaListbox } from './listbox';
import { EmptyTortillaListboxOption } from './listbox-option';

const THREE_OPTIONS = `
  <empty-tortilla-listbox-option value="apple" label="Apple"></empty-tortilla-listbox-option>
  <empty-tortilla-listbox-option value="banana" label="Banana"></empty-tortilla-listbox-option>
  <empty-tortilla-listbox-option value="cherry" label="Cherry"></empty-tortilla-listbox-option>
`;

describe('empty-tortilla-listbox', () => {
  describe('rendering', () => {
    it('renders its outer element with role="listbox"', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaListbox, EmptyTortillaListboxOption],
        html: `<empty-tortilla-listbox aria-label="Fruit">${THREE_OPTIONS}</empty-tortilla-listbox>`,
      });
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="listbox"]')!;
      expect(root.getAttribute('role')).toBe('listbox');
      expect(root.tagName).toBe('UL');
    });

    it('renders each option with role="option"', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaListbox, EmptyTortillaListboxOption],
        html: `<empty-tortilla-listbox aria-label="Fruit">${THREE_OPTIONS}</empty-tortilla-listbox>`,
      });
      const options = page.root!.querySelectorAll(
        '[data-empty-tortilla-component-name="listbox-option"]',
      );
      expect(options).toHaveLength(3);
      options.forEach((o) => expect(o.getAttribute('role')).toBe('option'));
    });

    it('applies aria-label', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaListbox, EmptyTortillaListboxOption],
        html: `<empty-tortilla-listbox aria-label="Fruit">${THREE_OPTIONS}</empty-tortilla-listbox>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="listbox"]')!
          .getAttribute('aria-label'),
      ).toBe('Fruit');
    });

    it('applies outerClass to the outer element and optionClass to every option', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaListbox, EmptyTortillaListboxOption],
        html: `<empty-tortilla-listbox aria-label="Fruit" outer-class="border" option-class="px-2">${THREE_OPTIONS}</empty-tortilla-listbox>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="listbox"]')!
          .getAttribute('class'),
      ).toBe('border');
      const options = page.root!.querySelectorAll(
        '[data-empty-tortilla-component-name="listbox-option"]',
      );
      options.forEach((o) => expect(o.getAttribute('class')).toBe('px-2'));
    });
  });

  describe('options are focusable, never Tab stops', () => {
    it('every option carries tabindex="-1", slotted or data-driven, enabled or not', async () => {
      const slotted = await newSpecPage({
        components: [EmptyTortillaListbox, EmptyTortillaListboxOption],
        html: `<empty-tortilla-listbox aria-label="Fruit">${THREE_OPTIONS}
          <empty-tortilla-listbox-option value="date" label="Date" disabled></empty-tortilla-listbox-option>
        </empty-tortilla-listbox>`,
      });
      const tabindexes = (page: any) =>
        Array.from(page.root!.querySelectorAll('[role="option"]')).map((o: any) =>
          o.getAttribute('tabindex'),
        );
      expect(tabindexes(slotted)).toEqual(['-1', '-1', '-1', '-1']);
      // The list itself stays the one Tab stop.
      expect(slotted.root!.querySelector('[role="listbox"]')!.getAttribute('tabindex')).toBe('0');

      const data = await newSpecPage({
        components: [EmptyTortillaListbox],
        html: `<empty-tortilla-listbox aria-label="Sizes"></empty-tortilla-listbox>`,
      });
      (data.root as any).options = [
        { value: 's', label: 'Small' },
        { heading: 'More' },
        { value: 'm', label: 'Medium', disabled: true },
      ];
      await data.waitForChanges();
      expect(tabindexes(data)).toEqual(['-1', '-1']);
      // A heading row is not an option, and takes no focus.
      expect(data.root!.querySelector('[data-part="group"]')!.hasAttribute('tabindex')).toBe(false);
    });

    it('an owner-driven list takes no Tab stop of its own, and its options are focusable all the same', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaListbox],
        html: `<empty-tortilla-listbox aria-label="Sizes"></empty-tortilla-listbox>`,
      });
      (page.root as any).managedFocus = false;
      (page.root as any).options = [{ value: 's', label: 'Small' }];
      await page.waitForChanges();
      expect(page.root!.querySelector('[role="listbox"]')!.hasAttribute('tabindex')).toBe(false);
      expect(page.root!.querySelector('[role="option"]')!.getAttribute('tabindex')).toBe('-1');
    });
  });

  describe('selection', () => {
    it('marks the option matching `value` as selected', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaListbox, EmptyTortillaListboxOption],
        html: `<empty-tortilla-listbox aria-label="Fruit" value="banana">${THREE_OPTIONS}</empty-tortilla-listbox>`,
      });
      const options = Array.from(
        page.root!.querySelectorAll('[data-empty-tortilla-component-name="listbox-option"]'),
      );
      expect(options[1].getAttribute('aria-selected')).toBe('true');
      // Single-select seeds `_activeIndex` to the selected option too (selection follows
      // focus) — both tokens are present; see the "selected + active" describe block below.
      expect(options[1].getAttribute('data-state')).toBe('selected active');
      expect(options[0].getAttribute('aria-selected')).toBe('false');
    });

    it('uses defaultValue for uncontrolled initial selection', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaListbox, EmptyTortillaListboxOption],
        html: `<empty-tortilla-listbox aria-label="Fruit" default-value="cherry">${THREE_OPTIONS}</empty-tortilla-listbox>`,
      });
      const options = Array.from(
        page.root!.querySelectorAll('[data-empty-tortilla-component-name="listbox-option"]'),
      );
      expect(options[2].getAttribute('aria-selected')).toBe('true');
    });

    it('emits emptyTortillaListboxChange with {value, label} on click', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaListbox, EmptyTortillaListboxOption],
        html: `<empty-tortilla-listbox aria-label="Fruit">${THREE_OPTIONS}</empty-tortilla-listbox>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaListboxChange', spy);
      const options = page.root!.querySelectorAll(
        '[data-empty-tortilla-component-name="listbox-option"]',
      );
      options[1].dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await page.waitForChanges();
      expect(spy).toHaveBeenCalledTimes(1);
      expect((spy.mock.calls[0][0] as CustomEvent).detail).toEqual('banana');
    });

    it('does not select a disabled option on click', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaListbox, EmptyTortillaListboxOption],
        html: `<empty-tortilla-listbox aria-label="Fruit">
          <empty-tortilla-listbox-option value="apple" label="Apple"></empty-tortilla-listbox-option>
          <empty-tortilla-listbox-option value="banana" label="Banana" disabled></empty-tortilla-listbox-option>
        </empty-tortilla-listbox>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaListboxChange', spy);
      const options = page.root!.querySelectorAll(
        '[data-empty-tortilla-component-name="listbox-option"]',
      );
      options[1].dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await page.waitForChanges();
      expect(spy).not.toHaveBeenCalled();
    });

    it('sets aria-disabled="true" on a disabled option and omits it on enabled options', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaListbox, EmptyTortillaListboxOption],
        html: `<empty-tortilla-listbox aria-label="Fruit">
          <empty-tortilla-listbox-option value="apple" label="Apple"></empty-tortilla-listbox-option>
          <empty-tortilla-listbox-option value="banana" label="Banana" disabled></empty-tortilla-listbox-option>
        </empty-tortilla-listbox>`,
      });
      const options = page.root!.querySelectorAll(
        '[data-empty-tortilla-component-name="listbox-option"]',
      );
      expect(options[0].hasAttribute('aria-disabled')).toBe(false);
      expect(options[1].getAttribute('aria-disabled')).toBe('true');
    });
  });

  describe('keyboard navigation', () => {
    it('ArrowDown selects the first option when nothing is active', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaListbox, EmptyTortillaListboxOption],
        html: `<empty-tortilla-listbox aria-label="Fruit">${THREE_OPTIONS}</empty-tortilla-listbox>`,
      });
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="listbox"]')!;
      root.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      await page.waitForChanges();
      const options = page.root!.querySelectorAll(
        '[data-empty-tortilla-component-name="listbox-option"]',
      );
      expect(options[0].getAttribute('aria-selected')).toBe('true');
    });

    it('ArrowDown then ArrowDown moves to the second option', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaListbox, EmptyTortillaListboxOption],
        html: `<empty-tortilla-listbox aria-label="Fruit">${THREE_OPTIONS}</empty-tortilla-listbox>`,
      });
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="listbox"]')!;
      root.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      root.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      await page.waitForChanges();
      const options = page.root!.querySelectorAll(
        '[data-empty-tortilla-component-name="listbox-option"]',
      );
      expect(options[1].getAttribute('aria-selected')).toBe('true');
    });

    it('ArrowUp from the first option stays on the first option (no wrap)', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaListbox, EmptyTortillaListboxOption],
        html: `<empty-tortilla-listbox aria-label="Fruit" value="apple">${THREE_OPTIONS}</empty-tortilla-listbox>`,
      });
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="listbox"]')!;
      root.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }));
      await page.waitForChanges();
      const options = page.root!.querySelectorAll(
        '[data-empty-tortilla-component-name="listbox-option"]',
      );
      expect(options[0].getAttribute('aria-selected')).toBe('true');
    });

    it('End selects the last option', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaListbox, EmptyTortillaListboxOption],
        html: `<empty-tortilla-listbox aria-label="Fruit">${THREE_OPTIONS}</empty-tortilla-listbox>`,
      });
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="listbox"]')!;
      root.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
      await page.waitForChanges();
      const options = page.root!.querySelectorAll(
        '[data-empty-tortilla-component-name="listbox-option"]',
      );
      expect(options[2].getAttribute('aria-selected')).toBe('true');
    });

    it('Home selects the first option', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaListbox, EmptyTortillaListboxOption],
        html: `<empty-tortilla-listbox aria-label="Fruit" value="cherry">${THREE_OPTIONS}</empty-tortilla-listbox>`,
      });
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="listbox"]')!;
      root.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
      await page.waitForChanges();
      const options = page.root!.querySelectorAll(
        '[data-empty-tortilla-component-name="listbox-option"]',
      );
      expect(options[0].getAttribute('aria-selected')).toBe('true');
    });

    it('skips disabled options when navigating', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaListbox, EmptyTortillaListboxOption],
        html: `<empty-tortilla-listbox aria-label="Fruit" value="apple">
          <empty-tortilla-listbox-option value="apple" label="Apple"></empty-tortilla-listbox-option>
          <empty-tortilla-listbox-option value="banana" label="Banana" disabled></empty-tortilla-listbox-option>
          <empty-tortilla-listbox-option value="cherry" label="Cherry"></empty-tortilla-listbox-option>
        </empty-tortilla-listbox>`,
      });
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="listbox"]')!;
      root.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      await page.waitForChanges();
      const options = page.root!.querySelectorAll(
        '[data-empty-tortilla-component-name="listbox-option"]',
      );
      expect(options[2].getAttribute('aria-selected')).toBe('true');
    });

    it('sets aria-activedescendant to the active option id', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaListbox, EmptyTortillaListboxOption],
        html: `<empty-tortilla-listbox aria-label="Fruit">${THREE_OPTIONS}</empty-tortilla-listbox>`,
      });
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="listbox"]')!;
      root.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      await page.waitForChanges();
      const options = page.root!.querySelectorAll(
        '[data-empty-tortilla-component-name="listbox-option"]',
      );
      expect(root.getAttribute('aria-activedescendant')).toBe(options[0].id);
      expect(options[0].id).toBeTruthy();
    });

    it('does not respond to keyboard when disabled', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaListbox, EmptyTortillaListboxOption],
        html: `<empty-tortilla-listbox aria-label="Fruit" disabled>${THREE_OPTIONS}</empty-tortilla-listbox>`,
      });
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="listbox"]')!;
      root.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      await page.waitForChanges();
      const options = page.root!.querySelectorAll(
        '[data-empty-tortilla-component-name="listbox-option"]',
      );
      options.forEach((o) => expect(o.getAttribute('aria-selected')).toBe('false'));
    });
  });

  describe('disabled state', () => {
    it('sets tabindex=-1 and aria-disabled on the outer element when disabled', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaListbox, EmptyTortillaListboxOption],
        html: `<empty-tortilla-listbox aria-label="Fruit" disabled>${THREE_OPTIONS}</empty-tortilla-listbox>`,
      });
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="listbox"]')!;
      expect(root.getAttribute('tabindex')).toBe('-1');
      expect(root.getAttribute('aria-disabled')).toBe('true');
      expect(root.getAttribute('data-state')).toBe('disabled');
    });

    it('sets tabindex=0 when enabled', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaListbox, EmptyTortillaListboxOption],
        html: `<empty-tortilla-listbox aria-label="Fruit">${THREE_OPTIONS}</empty-tortilla-listbox>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="listbox"]')!
          .getAttribute('tabindex'),
      ).toBe('0');
    });
  });

  describe('accessibility', () => {
    it('passes axe audit', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaListbox, EmptyTortillaListboxOption],
        html: `<empty-tortilla-listbox aria-label="Fruit" value="apple">${THREE_OPTIONS}</empty-tortilla-listbox>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe audit when disabled', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaListbox, EmptyTortillaListboxOption],
        html: `<empty-tortilla-listbox aria-label="Fruit" disabled>${THREE_OPTIONS}</empty-tortilla-listbox>`,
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
        components: [EmptyTortillaListbox, EmptyTortillaListboxOption],
        html: `<empty-tortilla-listbox aria-label="Fruit">${THREE_OPTIONS}</empty-tortilla-listbox>`,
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

  describe('selectionFollowsFocus', () => {
    it('is on by default: ArrowDown commits the option it lands on', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaListbox, EmptyTortillaListboxOption],
        html: `<empty-tortilla-listbox aria-label="Fruit">${THREE_OPTIONS}</empty-tortilla-listbox>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaListboxChange', spy);
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="listbox"]')!;
      root.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      await page.waitForChanges();

      expect((page.root as HTMLElement & { value?: string }).value).toBe('apple');
      expect(spy).toHaveBeenCalledTimes(1);
    });

    it('when false, ArrowDown moves the cursor without committing or emitting', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaListbox, EmptyTortillaListboxOption],
        html: `<empty-tortilla-listbox aria-label="Fruit" selection-follows-focus="false">${THREE_OPTIONS}</empty-tortilla-listbox>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaListboxChange', spy);
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="listbox"]')!;
      root.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      await page.waitForChanges();

      const options = page.root!.querySelectorAll(
        '[data-empty-tortilla-component-name="listbox-option"]',
      );
      // The cursor moved (data-state), but nothing was selected and nothing was emitted.
      expect(options[0].getAttribute('data-state')?.split(/\s+/)).toContain('active');
      expect(options[0].getAttribute('aria-selected')).toBe('false');
      expect((page.root as HTMLElement & { value?: string }).value).toBeUndefined();
      expect(spy).not.toHaveBeenCalled();
    });

    it('when false, Enter still commits the cursor’s option', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaListbox, EmptyTortillaListboxOption],
        html: `<empty-tortilla-listbox aria-label="Fruit" selection-follows-focus="false">${THREE_OPTIONS}</empty-tortilla-listbox>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaListboxChange', spy);
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="listbox"]')!;
      root.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      root.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      await page.waitForChanges();

      expect((page.root as HTMLElement & { value?: string }).value).toBe('apple');
      expect(spy).toHaveBeenCalledTimes(1);
    });

    it('Home/End and type-ahead also stop committing when it is false', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaListbox, EmptyTortillaListboxOption],
        html: `<empty-tortilla-listbox aria-label="Fruit" selection-follows-focus="false">${THREE_OPTIONS}</empty-tortilla-listbox>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaListboxChange', spy);
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="listbox"]')!;
      // All three cursor paths route through the same helper — assert they agree, since they
      // previously each carried their own copy of the commit-on-move branch.
      root.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
      root.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
      root.dispatchEvent(new KeyboardEvent('keydown', { key: 'c', bubbles: true }));
      await page.waitForChanges();

      expect((page.root as HTMLElement & { value?: string }).value).toBeUndefined();
      expect(spy).not.toHaveBeenCalled();
    });
  });

  // Cursor-placement-on-focus (the cursor lent to a single-select list with nothing selected
  // included) is deliberately NOT unit tested: mock-doc fires no focus
  // handler at all — verified empirically that `el.focus()`, `dispatchEvent(new FocusEvent
  // ('focus'))` and `dispatchEvent(new Event('focus'))` all leave the handler uncalled, so any
  // assertion here would either fail or (worse) pass for the wrong reason, since
  // `_rebuildOptions()` independently seeds the cursor whenever `value` is set. Covered in
  // listbox.e2e.ts against a real browser instead.

  describe('multiple mode', () => {
    it('renders aria-multiselectable="true" on the outer element', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaListbox, EmptyTortillaListboxOption],
        html: `<empty-tortilla-listbox aria-label="Fruit" multiple>${THREE_OPTIONS}</empty-tortilla-listbox>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="listbox"]')!
          .getAttribute('aria-multiselectable'),
      ).toBe('true');
    });

    it('clicking an option toggles it into value without affecting others', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaListbox, EmptyTortillaListboxOption],
        html: `<empty-tortilla-listbox aria-label="Fruit" multiple>${THREE_OPTIONS}</empty-tortilla-listbox>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaListboxChange', spy);
      const options = page.root!.querySelectorAll(
        '[data-empty-tortilla-component-name="listbox-option"]',
      );
      options[0].dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await page.waitForChanges();
      options[2].dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await page.waitForChanges();

      expect(options[0].getAttribute('aria-selected')).toBe('true');
      expect(options[1].getAttribute('aria-selected')).toBe('false');
      expect(options[2].getAttribute('aria-selected')).toBe('true');
      expect(spy).toHaveBeenCalledTimes(2);
      expect((spy.mock.calls[1][0] as CustomEvent).detail).toEqual(['apple', 'cherry']);
    });

    it('keeps the selection in option order, whatever order it was picked in (like a native <select multiple>)', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaListbox, EmptyTortillaListboxOption],
        html: `<empty-tortilla-listbox aria-label="Fruit" name="fruit" multiple>${THREE_OPTIONS}</empty-tortilla-listbox>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaListboxChange', spy);
      const options = page.root!.querySelectorAll(
        '[data-empty-tortilla-component-name="listbox-option"]',
      );
      for (const i of [2, 0, 1]) {
        options[i].dispatchEvent(new MouseEvent('click', { bubbles: true }));
        await page.waitForChanges();
      }
      expect(spy.mock.calls.map((c) => (c[0] as CustomEvent).detail)).toEqual([
        ['cherry'],
        ['apple', 'cherry'],
        ['apple', 'banana', 'cherry'],
      ]);
      expect((page.root as HTMLElement & { value?: string[] }).value).toEqual([
        'apple',
        'banana',
        'cherry',
      ]);
    });

    it('a value written out of order from script is read in option order', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaListbox, EmptyTortillaListboxOption],
        html: `<empty-tortilla-listbox aria-label="Fruit" multiple value="cherry,apple">${THREE_OPTIONS}</empty-tortilla-listbox>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaListboxChange', spy);
      page
        .root!.querySelectorAll('[data-empty-tortilla-component-name="listbox-option"]')[1]
        .dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await page.waitForChanges();
      expect((spy.mock.calls[0][0] as CustomEvent).detail).toEqual(['apple', 'banana', 'cherry']);
    });

    it('clicking an already-selected option removes only that option', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaListbox, EmptyTortillaListboxOption],
        html: `<empty-tortilla-listbox aria-label="Fruit" multiple>${THREE_OPTIONS}</empty-tortilla-listbox>`,
      });
      (page.rootInstance as { value: string[] }).value = ['apple', 'banana'];
      await page.waitForChanges();

      const options = page.root!.querySelectorAll(
        '[data-empty-tortilla-component-name="listbox-option"]',
      );
      options[0].dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await page.waitForChanges();

      expect(options[0].getAttribute('aria-selected')).toBe('false');
      expect(options[1].getAttribute('aria-selected')).toBe('true');
    });

    it('respects defaultValue (uncontrolled) on first load', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaListbox, EmptyTortillaListboxOption],
        html: '',
      });
      // Set properties before insertion, same pattern avatar-group's own dynamic-add
      // test uses — a pre-upgrade property write is preserved once the element
      // connects, so componentWillLoad's defaultValue seeding sees it.
      const el = page.doc.createElement('empty-tortilla-listbox') as HTMLElement & {
        multiple: boolean;
        defaultValue: string[];
        ariaLabel: string;
      };
      el.multiple = true;
      el.defaultValue = ['banana', 'cherry'];
      el.ariaLabel = 'Fruit';
      el.innerHTML = THREE_OPTIONS;
      page.body.appendChild(el);
      await page.waitForChanges();

      const options = el.querySelectorAll('[data-empty-tortilla-component-name="listbox-option"]');
      expect(options[0].getAttribute('aria-selected')).toBe('false');
      expect(options[1].getAttribute('aria-selected')).toBe('true');
      expect(options[2].getAttribute('aria-selected')).toBe('true');
    });

    it('ArrowDown moves the active option without selecting it', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaListbox, EmptyTortillaListboxOption],
        html: `<empty-tortilla-listbox aria-label="Fruit" multiple>${THREE_OPTIONS}</empty-tortilla-listbox>`,
      });
      const root = page.root!.querySelector(
        '[data-empty-tortilla-component-name="listbox"]',
      ) as HTMLElement;
      root.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      await page.waitForChanges();

      const options = page.root!.querySelectorAll(
        '[data-empty-tortilla-component-name="listbox-option"]',
      );
      expect(options[0].getAttribute('data-state')).toBe('active');
      expect(options[0].getAttribute('aria-selected')).toBe('false');
    });

    it('Space toggles the active option after arrowing to it', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaListbox, EmptyTortillaListboxOption],
        html: `<empty-tortilla-listbox aria-label="Fruit" multiple>${THREE_OPTIONS}</empty-tortilla-listbox>`,
      });
      const root = page.root!.querySelector(
        '[data-empty-tortilla-component-name="listbox"]',
      ) as HTMLElement;
      root.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      await page.waitForChanges();
      root.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
      await page.waitForChanges();

      const options = page.root!.querySelectorAll(
        '[data-empty-tortilla-component-name="listbox-option"]',
      );
      expect(options[0].getAttribute('aria-selected')).toBe('true');
    });

    it('carries both "selected" and "active" tokens on an option that is both, so neither is lost', async () => {
      // Regression test: `data-state` used to be a single mutually-exclusive value that
      // prioritized "selected" over "active" — an already-selected option could never show
      // as active, making it impossible for a consumer to tell where keyboard focus was once
      // it landed on a selected item. Space-separated tokens (matched with `~=`, the same
      // convention `combobox`'s own option list already uses) let both be true at once.
      const page = await newSpecPage({
        components: [EmptyTortillaListbox, EmptyTortillaListboxOption],
        html: `<empty-tortilla-listbox aria-label="Fruit" multiple>${THREE_OPTIONS}</empty-tortilla-listbox>`,
      });
      (page.rootInstance as { value: string[] }).value = ['apple'];
      await page.waitForChanges();

      const root = page.root!.querySelector(
        '[data-empty-tortilla-component-name="listbox"]',
      ) as HTMLElement;
      root.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      await page.waitForChanges();

      const options = page.root!.querySelectorAll(
        '[data-empty-tortilla-component-name="listbox-option"]',
      );
      expect(options[0].getAttribute('aria-selected')).toBe('true');
      const state = options[0].getAttribute('data-state')!;
      expect(state.split(' ')).toEqual(expect.arrayContaining(['selected', 'active']));
    });
  });

  describe('multiple mode — ranges', () => {
    const mountMulti = async (values?: string[]) => {
      const page = await newSpecPage({
        components: [EmptyTortillaListbox, EmptyTortillaListboxOption],
        html: `<empty-tortilla-listbox aria-label="Fruit" multiple>
          <empty-tortilla-listbox-option value="apple" label="Apple"></empty-tortilla-listbox-option>
          <empty-tortilla-listbox-option value="banana" label="Banana"></empty-tortilla-listbox-option>
          <empty-tortilla-listbox-option value="cherry" label="Cherry"></empty-tortilla-listbox-option>
          <empty-tortilla-listbox-option value="durian" label="Durian" disabled></empty-tortilla-listbox-option>
          <empty-tortilla-listbox-option value="elderberry" label="Elderberry"></empty-tortilla-listbox-option>
        </empty-tortilla-listbox>`,
      });
      if (values) {
        (page.rootInstance as { value: string[] }).value = values;
        await page.waitForChanges();
      }
      const root = page.root!.querySelector(
        '[data-empty-tortilla-component-name="listbox"]',
      ) as HTMLElement;
      const key = async (k: string, init: KeyboardEventInit = {}) => {
        root.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, ...init }));
        await page.waitForChanges();
      };
      const selected = () =>
        Array.from(
          page.root!.querySelectorAll('[data-empty-tortilla-component-name="listbox-option"]'),
        )
          .filter((li) => li.getAttribute('aria-selected') === 'true')
          .map((li) => li.closest('empty-tortilla-listbox-option')!.getAttribute('value'));
      return { page, root, key, selected };
    };

    it('Shift+ArrowDown extends from the anchor; Shift+ArrowUp shrinks that range again', async () => {
      const { page, key, selected } = await mountMulti();
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaListboxChange', spy);
      await key('ArrowDown'); // apple: the anchor
      await key(' '); // toggled on
      await key('ArrowDown', { shiftKey: true }); // apple..banana
      await key('ArrowDown', { shiftKey: true }); // apple..cherry
      expect(selected()).toEqual(['apple', 'banana', 'cherry']);
      await key('ArrowUp', { shiftKey: true }); // back to apple..banana
      expect(selected()).toEqual(['apple', 'banana']);
      expect((spy.mock.calls.at(-1)![0] as CustomEvent).detail).toEqual(['apple', 'banana']);
    });

    it('a range skips disabled options and keeps selections made outside it', async () => {
      const { key, selected } = await mountMulti(['elderberry']);
      await key('Home'); // apple, the anchor
      await key('End', { shiftKey: true }); // apple..elderberry, minus durian
      expect(selected()).toEqual(['apple', 'banana', 'cherry', 'elderberry']);
      await key('ArrowUp', { shiftKey: true }); // shrinks to apple..cherry; elderberry was outside
      expect(selected()).toEqual(['apple', 'banana', 'cherry', 'elderberry']);
    });

    it('Shift+click selects from the last plain click to the clicked option', async () => {
      const { page, selected } = await mountMulti();
      const options = page.root!.querySelectorAll(
        '[data-empty-tortilla-component-name="listbox-option"]',
      );
      options[1].dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await page.waitForChanges();
      options[4].dispatchEvent(new MouseEvent('click', { bubbles: true, shiftKey: true }));
      await page.waitForChanges();
      expect(selected()).toEqual(['banana', 'cherry', 'elderberry']);
      // A plain click re-anchors and toggles as before.
      options[0].dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await page.waitForChanges();
      expect(selected()).toEqual(['apple', 'banana', 'cherry', 'elderberry']);
    });

    it('a range upwards still reports the selection in option order', async () => {
      const { page } = await mountMulti(['elderberry']);
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaListboxChange', spy);
      const options = page.root!.querySelectorAll(
        '[data-empty-tortilla-component-name="listbox-option"]',
      );
      options[2].dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await page.waitForChanges();
      options[0].dispatchEvent(new MouseEvent('click', { bubbles: true, shiftKey: true }));
      await page.waitForChanges();
      expect(spy.mock.calls.map((c) => (c[0] as CustomEvent).detail)).toEqual([
        ['cherry', 'elderberry'],
        ['apple', 'banana', 'cherry', 'elderberry'],
      ]);
    });

    it('Ctrl+A and ⌘+A select every enabled option; once they all are, it clears the selection', async () => {
      const { page, key, selected } = await mountMulti();
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaListboxChange', spy);
      await key('a', { ctrlKey: true });
      expect(selected()).toEqual(['apple', 'banana', 'cherry', 'elderberry']);
      await key('a', { metaKey: true });
      expect(selected()).toEqual([]);
      expect(spy).toHaveBeenCalledTimes(2);
      expect(spy.mock.calls[1][0].detail).toEqual([]);
      // Completed by hand counts the same.
      (page.root as any).value = ['apple', 'banana', 'cherry', 'elderberry'];
      await page.waitForChanges();
      await key('a', { ctrlKey: true });
      expect(selected()).toEqual([]);
    });

    it('a Shift+mousedown is cancelled so no text gets selected; a plain one is not', async () => {
      const { page } = await mountMulti();
      const root = page.root!.querySelector('[role="listbox"]')!;
      const shift = new MouseEvent('mousedown', {
        bubbles: true,
        cancelable: true,
        shiftKey: true,
      });
      root.dispatchEvent(shift);
      expect(shift.defaultPrevented).toBe(true);
      const plain = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
      root.dispatchEvent(plain);
      expect(plain.defaultPrevented).toBe(false);
    });

    it('ranges over data-driven options too, and never in readonly', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaListbox],
        html: `<empty-tortilla-listbox aria-label="Letters" multiple></empty-tortilla-listbox>`,
      });
      (page.rootInstance as any).options = ['a', 'b', 'c', 'd'].map((v) => ({
        value: v,
        label: v,
      }));
      await page.waitForChanges();
      const root = page.root!.querySelector(
        '[data-empty-tortilla-component-name="listbox"]',
      ) as HTMLElement;
      root.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      root.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'End', bubbles: true, shiftKey: true }),
      );
      await page.waitForChanges();
      expect((page.rootInstance as any).value).toEqual(['a', 'b', 'c', 'd']);
      (page.rootInstance as any).readonly = true;
      (page.rootInstance as any).value = [];
      await page.waitForChanges();
      root.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', bubbles: true, ctrlKey: true }));
      root.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Home', bubbles: true, shiftKey: true }),
      );
      await page.waitForChanges();
      expect((page.rootInstance as any).value).toEqual([]);
    });
  });

  describe('data-driven options with external focus (managedFocus=false)', () => {
    const make = async (extra = '') => {
      const page = await newSpecPage({
        components: [EmptyTortillaListbox],
        html: `<empty-tortilla-listbox aria-label="Fruit" listbox-id="lb" ${extra}></empty-tortilla-listbox>`,
      });
      const instance = page.rootInstance as EmptyTortillaListbox;
      instance.managedFocus = false;
      instance.options = [
        { heading: 'Fruit', class: 'fruit-heading' },
        { value: 'apple', label: 'Apple' },
        { value: 'banana', label: 'Banana', disabled: true },
        { value: 'cherry', label: 'Cherry', state: 'recent' },
      ];
      instance.activeIndex = 0;
      await page.waitForChanges();
      return page;
    };

    it('renders its own rows: a heading and options with stable ids, no tabindex on the list', async () => {
      const page = await make();
      const ul = page.root!.querySelector('ul')!;
      expect(ul.id).toBe('lb');
      expect(ul.hasAttribute('tabindex')).toBe(false);
      expect(ul.hasAttribute('aria-activedescendant')).toBe(false);
      expect(
        page.root!.querySelector('[data-part="group"] [data-part="group-label"]')!.textContent,
      ).toBe('Fruit');
      expect(page.root!.querySelector('[data-part="group"]')!.className).toBe('fruit-heading');
      const options = page.root!.querySelectorAll('[data-part="option"]');
      expect(options).toHaveLength(3);
      expect(options[0].id).toBe('lb-option-0');
      expect(options[0].getAttribute('data-state')).toBe('active');
      expect(options[1].getAttribute('aria-disabled')).toBe('true');
      expect(options[2].getAttribute('data-state')).toBe('recent');
    });

    it('busy marks the list aria-busy for an owner still fetching its options', async () => {
      const page = await make('busy');
      expect(page.root!.querySelector('ul')!.getAttribute('aria-busy')).toBe('true');
    });

    it('a click on the already selected option still emits, since the owner needs every click', async () => {
      const page = await make('value="apple"');
      const change = vi.fn();
      page.root!.addEventListener('emptyTortillaListboxChange', change);
      (page.root!.querySelectorAll('[data-part="option"]')[0] as HTMLElement).click();
      await page.waitForChanges();
      expect(change).toHaveBeenCalledTimes(1);
      expect(change.mock.calls[0][0].detail).toEqual('apple');
    });

    it("follows the owner's activeIndex and combines it with the selection", async () => {
      const page = await make('value="cherry"');
      const instance = page.rootInstance as EmptyTortillaListbox;
      instance.activeIndex = 2;
      await page.waitForChanges();
      const options = page.root!.querySelectorAll('[data-part="option"]');
      expect(options[0].getAttribute('data-state')).toBe('default');
      expect(options[2].getAttribute('data-state')).toBe('selected active');
      expect(options[2].getAttribute('aria-selected')).toBe('true');
    });

    it('a click still selects and emits; a pointer over an option reports emptyTortillaListboxActiveChange', async () => {
      const page = await make();
      const change = vi.fn();
      const active = vi.fn();
      page.root!.addEventListener('emptyTortillaListboxChange', (e: Event) =>
        change((e as CustomEvent).detail),
      );
      page.root!.addEventListener('emptyTortillaListboxActiveChange', (e: Event) =>
        active((e as CustomEvent).detail),
      );
      const options = page.root!.querySelectorAll<HTMLElement>('[data-part="option"]');
      options[2].dispatchEvent(new MouseEvent('mouseenter'));
      expect(active).toHaveBeenCalledWith({ index: 2 });
      options[2].click();
      expect(change).toHaveBeenCalledWith('cherry');
      // A disabled option is inert either way.
      options[1].click();
      expect(change).toHaveBeenCalledTimes(1);
    });

    it('activeIsSelected puts aria-selected on the active option only; data-state is unchanged', async () => {
      const page = await make('value="cherry" active-is-selected');
      const instance = page.rootInstance as EmptyTortillaListbox;
      const options = () => page.root!.querySelectorAll('[data-part="option"]');
      // Active is apple, the value is cherry: the option aria-activedescendant names is the
      // selected one for assistive tech (APG combobox popups); the styling states stay put.
      expect(options()[0].getAttribute('aria-selected')).toBe('true');
      expect(options()[0].getAttribute('data-state')).toBe('active');
      expect(options()[2].getAttribute('aria-selected')).toBe('false');
      expect(options()[2].getAttribute('data-state')).toBe('selected');
      instance.activeIndex = 2;
      await page.waitForChanges();
      expect(options()[0].getAttribute('aria-selected')).toBe('false');
      expect(options()[2].getAttribute('aria-selected')).toBe('true');
      expect(options()[2].getAttribute('data-state')).toBe('selected active');
      // No active option: nothing claims selection.
      instance.activeIndex = -1;
      await page.waitForChanges();
      for (const o of Array.from(options())) expect(o.getAttribute('aria-selected')).toBe('false');
    });

    it('activeIsSelected leaves a multiple list on its own selection', async () => {
      const page = await make('multiple active-is-selected');
      const instance = page.rootInstance as EmptyTortillaListbox;
      instance.value = ['cherry'];
      await page.waitForChanges();
      const options = page.root!.querySelectorAll('[data-part="option"]');
      expect(options[0].getAttribute('aria-selected')).toBe('false');
      expect(options[2].getAttribute('aria-selected')).toBe('true');
    });

    it('activeIsSelected applies to slotted options as well', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaListbox, EmptyTortillaListboxOption],
        html: `<empty-tortilla-listbox aria-label="Fruit" value="banana" active-is-selected>${THREE_OPTIONS}</empty-tortilla-listbox>`,
      });
      const instance = page.rootInstance as EmptyTortillaListbox;
      instance.managedFocus = false;
      instance.activeIndex = 2;
      await page.waitForChanges();
      const options = Array.from(
        page.root!.querySelectorAll('[data-empty-tortilla-component-name="listbox-option"]'),
      );
      expect(options.map((o) => o.getAttribute('aria-selected'))).toEqual([
        'false',
        'false',
        'true',
      ]);
      expect(options[1].getAttribute('data-state')).toBe('selected');
    });

    it('without activeIsSelected, aria-selected follows the value, not the active option', async () => {
      const page = await make('value="cherry"');
      const options = page.root!.querySelectorAll('[data-part="option"]');
      expect(options[0].getAttribute('aria-selected')).toBe('false');
      expect(options[2].getAttribute('aria-selected')).toBe('true');
    });

    it('renderOption customises the row content', async () => {
      const page = await make();
      const instance = page.rootInstance as EmptyTortillaListbox;
      instance.renderOption = (option) => `→ ${option.label}`;
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="option"]')!.textContent).toBe('→ Apple');
    });
  });

  describe('option props set as properties', () => {
    it('re-reads an option whose value changed as a property, so selection follows the value', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaListbox, EmptyTortillaListboxOption],
        html: `<empty-tortilla-listbox multiple>
          <empty-tortilla-listbox-option value="a" label="A"></empty-tortilla-listbox-option>
          <empty-tortilla-listbox-option value="b" label="B"></empty-tortilla-listbox-option>
        </empty-tortilla-listbox>`,
      });
      page.rootInstance.value = ['b'];
      await page.waitForChanges();
      const lis = () =>
        Array.from(
          page.root!.querySelectorAll('[data-empty-tortilla-component-name="listbox-option"]'),
        ).map((li) => li.getAttribute('aria-selected'));
      expect(lis()).toEqual(['false', 'true']);
      // Swap the values in place, as a property — the way a framework, or transfer, re-renders.
      const opts = page.root!.querySelectorAll<HTMLElement & { value: string }>(
        'empty-tortilla-listbox-option',
      );
      opts[0].value = 'b';
      opts[1].value = 'a';
      await page.waitForChanges();
      // The highlight followed the value to its new row, not the row it was on.
      expect(lis()).toEqual(['true', 'false']);
    });
  });

  describe('virtualisation (virtualize, data mode)', () => {
    const make = async (extra = '') => {
      const page = await newSpecPage({
        components: [EmptyTortillaListbox],
        html: `<empty-tortilla-listbox aria-label="Cities" listbox-id="lb" virtualize option-height="30" overscan="2" ${extra}></empty-tortilla-listbox>`,
      });
      const instance = page.rootInstance as EmptyTortillaListbox;
      instance.options = [
        { heading: 'Cities' },
        ...Array.from({ length: 500 }, (_, i) => ({ value: `c${i}`, label: `City ${i}` })),
      ];
      await page.waitForChanges();
      await page.waitForChanges();
      return page;
    };
    const options = (page: any) => page.root!.querySelectorAll('[data-part="option"]');

    it('renders only the first page of options, with set-size attributes and spacers', async () => {
      const page = await make();
      // 600 px fallback viewport at 30 px a row = 20 rows (one is the heading), plus overscan 2.
      expect(page.root!.querySelector('[data-part="group"]')).not.toBeNull();
      expect(options(page).length).toBe(21);
      expect(options(page)[0].getAttribute('aria-setsize')).toBe('500');
      expect(options(page)[0].getAttribute('aria-posinset')).toBe('1');
      expect(options(page)[20].getAttribute('aria-posinset')).toBe('21');
      const spacers = page.root!.querySelectorAll('[data-part="spacer"]');
      expect(spacers.length).toBe(1);
      expect((spacers[0] as HTMLElement).style.height).toBe(`${(501 - 22) * 30}px`);
      expect(spacers[0].getAttribute('role')).toBe('presentation');
    });

    it('keeps the active option rendered wherever it is, so aria-activedescendant resolves', async () => {
      const page = await make('managed-focus="false" active-index="400"');
      // The window is extended to the active row: options 0–400 are in the DOM, the rest padded.
      expect(options(page).length).toBe(401);
      const active = page.root!.querySelector('[id="lb-option-400"]');
      expect(active).not.toBeNull();
      expect(active!.getAttribute('aria-posinset')).toBe('401');
      (page.root as any).activeIndex = 100;
      await page.waitForChanges();
      await page.waitForChanges();
      expect(options(page).length).toBe(101);
      expect(page.root!.querySelector('[id="lb-option-400"]')).toBeNull();
    });

    it('passes axe', async () => {
      const page = await make();
      expect(await axe(page.root as HTMLElement)).toHaveNoViolations();
    });
  });

  describe('wrapped groups', () => {
    const make = async (wrap: boolean) => {
      const page = await newSpecPage({
        components: [EmptyTortillaListbox],
        html: `<empty-tortilla-listbox aria-label="Food" listbox-id="lb"></empty-tortilla-listbox>`,
      });
      const instance = page.rootInstance as EmptyTortillaListbox;
      instance.managedFocus = false;
      instance.options = [
        { value: 'water', label: 'Water' },
        { heading: 'Fruit', wrap },
        { value: 'apple', label: 'Apple' },
        { value: 'pear', label: 'Pear' },
        { heading: 'Veg', wrap },
        { value: 'leek', label: 'Leek' },
      ];
      await page.waitForChanges();
      return page;
    };

    it('nests the options after a wrap heading in a role="group" labelled by it', async () => {
      const page = await make(true);
      const groups = page.root!.querySelectorAll('[role="group"]');
      expect(groups).toHaveLength(2);
      const label = page.root!.querySelector(`#${groups[0].getAttribute('aria-labelledby')}`)!;
      expect(label.textContent).toBe('Fruit');
      expect(Array.from(groups[0].querySelectorAll('[role="option"]')).map((o) => o.id)).toEqual([
        'lb-option-1',
        'lb-option-2',
      ]);
      // Ungrouped options before the first heading stay outside any group.
      expect(page.root!.querySelector('#lb-option-0')!.closest('[role="group"]')).toBeNull();
      expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
    });

    it('keeps rows flat without wrap', async () => {
      const page = await make(false);
      expect(page.root!.querySelector('[role="group"]')).toBeNull();
      expect(page.root!.querySelectorAll('[data-part="group"]')).toHaveLength(2);
    });
  });
});

describe('empty-tortilla-listbox — no list marker', () => {
  // A bare `<ul>`/`<li>` draws a `::marker` ("• "), which Chromium and Firefox expose as text
  // of the item: Orca read an option named by reference as only "• ". See "Option names".
  const noMarker = (el: Element | null) =>
    expect(el?.getAttribute('style') ?? '').toMatch(/list-style:\s*none/);

  it('slotted options: the list and every option item carry list-style none', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaListbox, EmptyTortillaListboxOption],
      html: `<empty-tortilla-listbox aria-label="Fruit">${THREE_OPTIONS}</empty-tortilla-listbox>`,
    });
    noMarker(page.root!.querySelector('[role="listbox"]'));
    const items = page.root!.querySelectorAll('[role="option"]');
    expect(items).toHaveLength(3);
    items.forEach(noMarker);
  });

  it('data options: the list, groups, headings, options and spacers carry list-style none', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaListbox],
      html: `<empty-tortilla-listbox aria-label="Food" listbox-id="lb"></empty-tortilla-listbox>`,
    });
    const instance = page.rootInstance as EmptyTortillaListbox;
    instance.managedFocus = false;
    instance.options = [
      { value: 'water', label: 'Water' },
      { heading: 'Fruit', wrap: true },
      { value: 'apple', label: 'Apple' },
      { heading: 'Veg' },
      { value: 'leek', label: 'Leek' },
    ];
    await page.waitForChanges();
    noMarker(page.root!.querySelector('[role="listbox"]'));
    noMarker(page.root!.querySelector('[role="group"]'));
    const rows = page.root!.querySelectorAll('li');
    expect(rows.length).toBe(5);
    rows.forEach(noMarker);
  });

  it('virtualized: the spacer rows carry list-style none too', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaListbox],
      html: `<empty-tortilla-listbox aria-label="Cities" listbox-id="lb" virtualize option-height="30" overscan="2"></empty-tortilla-listbox>`,
    });
    const instance = page.rootInstance as EmptyTortillaListbox;
    instance.options = Array.from({ length: 500 }, (_, i) => ({
      value: `c${i}`,
      label: `City ${i}`,
    }));
    await page.waitForChanges();
    await page.waitForChanges();
    const spacers = page.root!.querySelectorAll('[data-part="spacer"]');
    expect(spacers.length).toBeGreaterThan(0);
    spacers.forEach(noMarker);
  });
});

describe('empty-tortilla-listbox — PageUp/PageDown, orientation and grid', () => {
  const SIX = ['a', 'b', 'c', 'd', 'e', 'f']
    .map(
      (v) =>
        `<empty-tortilla-listbox-option value="${v}" label="${v.toUpperCase()}"${v === 'e' ? ' disabled' : ''}></empty-tortilla-listbox-option>`,
    )
    .join('');

  const setup = async (attrs: string) => {
    const page = await newSpecPage({
      components: [EmptyTortillaListbox, EmptyTortillaListboxOption],
      html: `<empty-tortilla-listbox aria-label="Letters" ${attrs}>${SIX}</empty-tortilla-listbox>`,
    });
    const root = page.root!.querySelector<HTMLElement>(
      '[data-empty-tortilla-component-name="listbox"]',
    )!;
    const press = async (key: string, init: KeyboardEventInit = {}) => {
      const e = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
      root.dispatchEvent(e);
      await page.waitForChanges();
      return e;
    };
    const value = () => (page.root as HTMLElement & { value?: string }).value;
    return { page, root, press, value };
  };

  it('PageDown/PageUp jump to the last/first enabled option', async () => {
    const { press, value } = await setup('value="b"');
    await press('PageDown');
    expect(value()).toBe('f');
    await press('PageUp');
    expect(value()).toBe('a');
  });

  it('Shift+PageDown extends a multiple-mode range to the last option', async () => {
    const { page, press } = await setup('multiple');
    await press('ArrowDown');
    await press('PageDown', { shiftKey: true });
    expect((page.root as HTMLElement & { value?: string[] }).value).toEqual([
      'a',
      'b',
      'c',
      'd',
      'f',
    ]);
  });

  it('is vertical by default: no aria-orientation, ArrowRight moves nothing', async () => {
    const { root, press, value } = await setup('');
    expect(root.hasAttribute('aria-orientation')).toBe(false);
    expect(root.getAttribute('data-orientation')).toBe('vertical');
    const e = await press('ArrowRight');
    expect(e.defaultPrevented).toBe(false);
    expect(value()).toBeUndefined();
  });

  it('horizontal: aria-orientation, ArrowRight/ArrowLeft move, ArrowDown is left to the page', async () => {
    const { root, press, value } = await setup('orientation="horizontal"');
    expect(root.getAttribute('aria-orientation')).toBe('horizontal');
    expect(root.getAttribute('data-orientation')).toBe('horizontal');
    await press('ArrowRight');
    await press('ArrowRight');
    expect(value()).toBe('b');
    await press('ArrowLeft');
    expect(value()).toBe('a');
    const e = await press('ArrowDown');
    expect(e.defaultPrevented).toBe(false);
    expect(value()).toBe('a');
  });

  it('horizontal under RTL swaps the inline arrows', async () => {
    const { press, value } = await setup('orientation="horizontal" dir="rtl" value="b"');
    await press('ArrowLeft');
    expect(value()).toBe('c');
    await press('ArrowRight');
    expect(value()).toBe('b');
  });

  it('grid: inline arrows step one option, ArrowUp/ArrowDown one row of `columns`', async () => {
    const { root, press, value } = await setup('layout="grid" columns="2" value="a"');
    expect(root.getAttribute('data-layout')).toBe('grid');
    expect(root.hasAttribute('aria-orientation')).toBe(false);
    await press('ArrowDown');
    expect(value()).toBe('c');
    await press('ArrowRight');
    expect(value()).toBe('d');
    await press('ArrowUp');
    expect(value()).toBe('b');
  });

  it('grid: a row move skips a disabled option in the column and stops at the last row', async () => {
    // Columns of 2: a b / c d / e(disabled) f — down from c lands nowhere (e disabled, then past the end).
    const { press, value } = await setup('layout="grid" columns="2" value="c"');
    await press('ArrowDown');
    expect(value()).toBe('c');
    await press('ArrowRight'); // d
    await press('ArrowDown'); // f
    expect(value()).toBe('f');
    await press('ArrowDown');
    expect(value()).toBe('f');
  });

  it('grid with no columns and no layout falls back to one column', async () => {
    const { press, value } = await setup('layout="grid" value="a"');
    await press('ArrowDown');
    expect(value()).toBe('b');
  });

  it('passes axe as a horizontal list and as a grid', async () => {
    for (const attrs of ['orientation="horizontal"', 'layout="grid" columns="3"']) {
      const { page } = await setup(attrs);
      expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
    }
  });
});

describe('empty-tortilla-listbox — value model and form (2026-11-21)', () => {
  const COMPONENTS = [EmptyTortillaListbox, EmptyTortillaListboxOption];
  const click = (root: HTMLElement, i: number) =>
    root
      .querySelectorAll('[data-empty-tortilla-component-name="listbox-option"]')
      [i].dispatchEvent(new MouseEvent('click', { bubbles: true }));
  type ListboxEl = HTMLElement & {
    value?: string | string[] | null;
    formResetCallback?: () => void;
  };

  it('fires no Change at load, for a defaultValue either', async () => {
    const page = await newSpecPage({ components: COMPONENTS, html: '' });
    const spy = vi.fn();
    page.doc.addEventListener('emptyTortillaListboxChange', spy);
    page.body.innerHTML = `<empty-tortilla-listbox aria-label="Fruit" default-value="banana">${THREE_OPTIONS}</empty-tortilla-listbox>`;
    await page.waitForChanges();
    const el = page.body.querySelector('empty-tortilla-listbox') as ListboxEl;
    expect(el.value).toBe('banana');
    el.value = 'cherry';
    await page.waitForChanges();
    expect(spy).not.toHaveBeenCalled();
  });

  it('a prevented Change puts the previous value back (single and multiple)', async () => {
    const single = await newSpecPage({
      components: COMPONENTS,
      html: `<empty-tortilla-listbox aria-label="Fruit" value="apple">${THREE_OPTIONS}</empty-tortilla-listbox>`,
    });
    single.root!.addEventListener('emptyTortillaListboxChange', (e) => e.preventDefault());
    click(single.root!, 2);
    await single.waitForChanges();
    expect((single.root as ListboxEl).value).toBe('apple');
    const options = single.root!.querySelectorAll('[role="option"]');
    expect(options[0].getAttribute('aria-selected')).toBe('true');
    expect(options[2].getAttribute('aria-selected')).toBe('false');

    const multi = await newSpecPage({
      components: COMPONENTS,
      html: `<empty-tortilla-listbox aria-label="Fruit" multiple value="apple">${THREE_OPTIONS}</empty-tortilla-listbox>`,
    });
    const seen: unknown[] = [];
    multi.root!.addEventListener('emptyTortillaListboxChange', (e) => {
      seen.push((e as CustomEvent).detail);
      e.preventDefault();
    });
    click(multi.root!, 1);
    await multi.waitForChanges();
    expect(seen).toEqual([['apple', 'banana']]);
    expect((multi.root as ListboxEl).value).toEqual(['apple']);
  });

  it('with multiple, a comma list in HTML is the selection', async () => {
    const page = await newSpecPage({
      components: COMPONENTS,
      html: `<empty-tortilla-listbox aria-label="Fruit" multiple value="apple, cherry">${THREE_OPTIONS}</empty-tortilla-listbox>`,
    });
    const selected = Array.from(page.root!.querySelectorAll('[role="option"]')).map((o) =>
      o.getAttribute('aria-selected'),
    );
    expect(selected).toEqual(['true', 'false', 'true']);
  });

  it('a host aria-label names the list and leaves the host', async () => {
    const page = await newSpecPage({
      components: COMPONENTS,
      html: `<empty-tortilla-listbox aria-label="Fruit">${THREE_OPTIONS}</empty-tortilla-listbox>`,
    });
    expect(page.root!.hasAttribute('aria-label')).toBe(false);
    expect(page.root!.querySelector('[role="listbox"]')!.getAttribute('aria-label')).toBe('Fruit');
  });

  it('a form reset with a name returns to the loaded value and fires Change once; without one it is left alone', async () => {
    const page = await newSpecPage({
      components: COMPONENTS,
      html: `<empty-tortilla-listbox aria-label="Fruit" name="fruit" value="apple">${THREE_OPTIONS}</empty-tortilla-listbox>`,
    });
    const el = page.root as ListboxEl;
    const spy = vi.fn();
    el.addEventListener('emptyTortillaListboxChange', (e) => spy((e as CustomEvent).detail));
    click(el, 1);
    await page.waitForChanges();
    expect(spy).toHaveBeenLastCalledWith('banana');
    (page.rootInstance as { formResetCallback(): void }).formResetCallback();
    await page.waitForChanges();
    expect(el.value).toBe('apple');
    expect(spy).toHaveBeenLastCalledWith('apple');
    expect(spy).toHaveBeenCalledTimes(2);
    // Already at the reset value: no event.
    (page.rootInstance as { formResetCallback(): void }).formResetCallback();
    expect(spy).toHaveBeenCalledTimes(2);

    const widget = await newSpecPage({
      components: COMPONENTS,
      html: `<empty-tortilla-listbox aria-label="Fruit" value="apple">${THREE_OPTIONS}</empty-tortilla-listbox>`,
    });
    (widget.root as ListboxEl).value = 'cherry';
    (widget.rootInstance as { formResetCallback(): void }).formResetCallback();
    expect((widget.root as ListboxEl).value).toBe('cherry');
  });

  it('the browser restores a named listbox without an event, in option order', async () => {
    const page = await newSpecPage({
      components: COMPONENTS,
      html: `<empty-tortilla-listbox aria-label="Fruit" name="fruit" multiple>${THREE_OPTIONS}</empty-tortilla-listbox>`,
    });
    const spy = vi.fn();
    page.root!.addEventListener('emptyTortillaListboxChange', spy);
    (page.rootInstance as { formStateRestoreCallback(s: unknown): void }).formStateRestoreCallback(
      '["cherry","banana"]',
    );
    await page.waitForChanges();
    expect((page.root as ListboxEl).value).toEqual(['banana', 'cherry']);
    expect(spy).not.toHaveBeenCalled();
  });

  it('a multiple reset returns to defaultValue in option order', async () => {
    const page = await newSpecPage({
      components: COMPONENTS,
      html: `<empty-tortilla-listbox aria-label="Fruit" name="fruit" multiple default-value="cherry,apple">${THREE_OPTIONS}</empty-tortilla-listbox>`,
    });
    const el = page.root as ListboxEl;
    expect(el.value).toEqual(['apple', 'cherry']);
    const spy = vi.fn();
    el.addEventListener('emptyTortillaListboxChange', spy);
    el.value = ['banana'];
    (page.rootInstance as { formResetCallback(): void }).formResetCallback();
    expect(el.value).toEqual(['apple', 'cherry']);
    expect((spy.mock.calls[0][0] as CustomEvent).detail).toEqual(['apple', 'cherry']);
  });

  it('required marks the list aria-required', async () => {
    const page = await newSpecPage({
      components: COMPONENTS,
      html: `<empty-tortilla-listbox aria-label="Fruit" required>${THREE_OPTIONS}</empty-tortilla-listbox>`,
    });
    expect(page.root!.querySelector('[role="listbox"]')!.getAttribute('aria-required')).toBe(
      'true',
    );
  });
});
