import { vi } from 'vitest';
import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaEditable } from './editable';
import { EmptyTortillaField } from '../field/field';
import { EmptyTortillaLabel } from '../label/label';

describe('empty-tortilla-editable', () => {
  describe('rendering', () => {
    it('renders a display button by default (not editing)', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaEditable, EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-editable value="Q3 Roadmap"></empty-tortilla-editable>`,
      });
      expect(page.root!.querySelector('[data-part="display"]')).not.toBeNull();
      expect(page.root!.querySelector('[data-part="input"]')).toBeNull();
    });

    it('shows the value as the display button text', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaEditable, EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-editable value="Q3 Roadmap"></empty-tortilla-editable>`,
      });
      expect(page.root!.querySelector('[data-part="display"]')!.textContent).toContain(
        'Q3 Roadmap',
      );
    });

    it('shows placeholder as display text when value is empty', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaEditable, EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-editable placeholder="Add a title"></empty-tortilla-editable>`,
      });
      expect(page.root!.querySelector('[data-part="display"]')!.textContent).toContain(
        'Add a title',
      );
    });

    it('display gets data-state="empty" when there is no value', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaEditable, EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-editable></empty-tortilla-editable>`,
      });
      expect(page.root!.querySelector('[data-part="display"]')!.getAttribute('data-state')).toBe(
        'empty',
      );
    });

    it('defaultValue seeds the initial value (uncontrolled)', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaEditable, EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-editable default-value="Seeded"></empty-tortilla-editable>`,
      });
      expect(page.root!.querySelector('[data-part="display"]')!.textContent).toContain('Seeded');
    });

    it('defaultEditing starts already in edit mode', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaEditable, EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-editable value="X" default-editing></empty-tortilla-editable>`,
      });
      expect(page.root!.querySelector('[data-part="input"]')).not.toBeNull();
      expect(page.root!.querySelector('input')!.value).toBe('X');
    });
  });

  describe('entering edit mode', () => {
    it('clicking the display button enters edit mode', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaEditable, EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-editable value="X"></empty-tortilla-editable>`,
      });
      page.root!.querySelector<HTMLButtonElement>('[data-part="display"]')!.click();
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="input"]')).not.toBeNull();
    });

    it('the input is pre-filled with the current value', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaEditable, EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-editable value="Q3 Roadmap"></empty-tortilla-editable>`,
      });
      page.root!.querySelector<HTMLButtonElement>('[data-part="display"]')!.click();
      await page.waitForChanges();
      expect(page.root!.querySelector('input')!.value).toBe('Q3 Roadmap');
    });

    it('emits emptyTortillaEditableEdit(true) on entering', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaEditable, EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-editable value="X"></empty-tortilla-editable>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaEditableEdit', (e: Event) =>
        spy((e as CustomEvent).detail),
      );
      page.root!.querySelector<HTMLButtonElement>('[data-part="display"]')!.click();
      await page.waitForChanges();
      expect(spy).toHaveBeenCalledWith(true);
    });

    it('does not enter edit mode when disabled', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaEditable, EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-editable value="X" disabled></empty-tortilla-editable>`,
      });
      page.root!.querySelector<HTMLButtonElement>('[data-part="display"]')!.click();
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="input"]')).toBeNull();
    });

    it('does not enter edit mode when readonly', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaEditable, EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-editable value="X" readonly></empty-tortilla-editable>`,
      });
      page.root!.querySelector<HTMLButtonElement>('[data-part="display"]')!.click();
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="input"]')).toBeNull();
    });

    it('the edit() method enters edit mode programmatically', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaEditable, EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-editable value="X"></empty-tortilla-editable>`,
      });
      const instance = page.rootInstance as { edit(): Promise<void> };
      await instance.edit();
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="input"]')).not.toBeNull();
    });
  });

  describe('committing', () => {
    it('typing then blurring commits the new value and returns to display mode', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaEditable, EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-editable value="Old"></empty-tortilla-editable>`,
      });
      page.root!.querySelector<HTMLButtonElement>('[data-part="display"]')!.click();
      await page.waitForChanges();

      const input = page.root!.querySelector('input')!;
      input.value = 'New';
      input.dispatchEvent(new InputEvent('input'));
      input.dispatchEvent(new FocusEvent('blur'));
      await page.waitForChanges();

      expect(page.root!.querySelector('[data-part="input"]')).toBeNull();
      expect(page.root!.querySelector('[data-part="display"]')!.textContent).toContain('New');
    });

    it('emits emptyTortillaEditableChange with the new value on commit', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaEditable, EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-editable value="Old"></empty-tortilla-editable>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaEditableChange', (e: Event) =>
        spy((e as CustomEvent).detail),
      );
      page.root!.querySelector<HTMLButtonElement>('[data-part="display"]')!.click();
      await page.waitForChanges();

      const input = page.root!.querySelector('input')!;
      input.value = 'New';
      input.dispatchEvent(new InputEvent('input'));
      input.dispatchEvent(new FocusEvent('blur'));
      await page.waitForChanges();

      expect(spy).toHaveBeenCalledWith('New');
    });

    it('does not emit emptyTortillaEditableChange when blurring without any edit', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaEditable, EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-editable value="Same"></empty-tortilla-editable>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaEditableChange', spy);
      page.root!.querySelector<HTMLButtonElement>('[data-part="display"]')!.click();
      await page.waitForChanges();
      page.root!.querySelector('input')!.dispatchEvent(new FocusEvent('blur'));
      await page.waitForChanges();
      expect(spy).not.toHaveBeenCalled();
    });

    it('Enter key commits and exits edit mode', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaEditable, EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-editable value="Old"></empty-tortilla-editable>`,
      });
      page.root!.querySelector<HTMLButtonElement>('[data-part="display"]')!.click();
      await page.waitForChanges();

      const input = page.root!.querySelector('input')!;
      input.value = 'New';
      input.dispatchEvent(new InputEvent('input'));
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', cancelable: true }));
      // Enter commits by itself; the blur a browser may fire as the focused input is removed
      // must then be a no-op, not a second commit.
      input.dispatchEvent(new FocusEvent('blur'));
      await page.waitForChanges();

      expect(page.root!.querySelector('[data-part="input"]')).toBeNull();
      expect(page.root!.querySelector('[data-part="display"]')!.textContent).toContain('New');
    });
  });

  describe('cancelling', () => {
    it('Escape reverts to the pre-edit value and exits edit mode', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaEditable, EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-editable value="Old"></empty-tortilla-editable>`,
      });
      page.root!.querySelector<HTMLButtonElement>('[data-part="display"]')!.click();
      await page.waitForChanges();

      const input = page.root!.querySelector('input')!;
      input.value = 'Discarded';
      input.dispatchEvent(new InputEvent('input'));
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', cancelable: true }));
      await page.waitForChanges();

      expect(page.root!.querySelector('[data-part="input"]')).toBeNull();
      expect(page.root!.querySelector('[data-part="display"]')!.textContent).toContain('Old');
    });

    it('emits emptyTortillaEditableEdit(false) but not emptyTortillaEditableChange on cancel', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaEditable, EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-editable value="Old"></empty-tortilla-editable>`,
      });
      const changeSpy = vi.fn();
      const editingSpy = vi.fn();
      page.root!.addEventListener('emptyTortillaEditableChange', changeSpy);
      page.root!.addEventListener('emptyTortillaEditableEdit', (e: Event) =>
        editingSpy((e as CustomEvent).detail),
      );
      page.root!.querySelector<HTMLButtonElement>('[data-part="display"]')!.click();
      await page.waitForChanges();

      const input = page.root!.querySelector('input')!;
      input.value = 'Discarded';
      input.dispatchEvent(new InputEvent('input'));
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', cancelable: true }));
      await page.waitForChanges();

      expect(changeSpy).not.toHaveBeenCalled();
      expect(editingSpy).toHaveBeenLastCalledWith(false);
    });
  });

  describe('form integration', () => {
    it('resets to the initial value on form reset', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaEditable, EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-editable value="Initial"></empty-tortilla-editable>`,
      });
      const instance = page.rootInstance as { formResetCallback(): void };
      page.root!.querySelector<HTMLButtonElement>('[data-part="display"]')!.click();
      await page.waitForChanges();
      instance.formResetCallback();
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="input"]')).toBeNull();
      expect(page.root!.querySelector('[data-part="display"]')!.textContent).toContain('Initial');
    });
  });

  describe('value model', () => {
    const load = (attrs = '') =>
      newSpecPage({
        components: [EmptyTortillaEditable, EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-editable aria-label="Title" ${attrs}></empty-tortilla-editable>`,
      });
    const type = async (page: Awaited<ReturnType<typeof load>>, text: string) => {
      const input = page.root!.querySelector<HTMLInputElement>('input')!;
      input.value = text;
      input.dispatchEvent(new Event('input'));
      await page.waitForChanges();
      return input;
    };

    it('typing edits a draft: value changes only on commit', async () => {
      const page = await load('value="One" default-editing');
      const change = vi.fn();
      page.root!.addEventListener('emptyTortillaEditableChange', (e: any) => change(e.detail));
      await type(page, 'Two');
      expect((page.root as any).value).toBe('One');
      page
        .root!.querySelector('input')!
        .dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', cancelable: true }));
      await page.waitForChanges();
      expect((page.root as any).value).toBe('Two');
      expect(change).toHaveBeenCalledWith('Two');
    });

    it('a prevented Change restores the text from before the edit', async () => {
      const page = await load('value="One" default-editing');
      page.root!.addEventListener('emptyTortillaEditableChange', (e) => e.preventDefault());
      await type(page, 'Two');
      page
        .root!.querySelector('input')!
        .dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', cancelable: true }));
      await page.waitForChanges();
      expect((page.root as any).value).toBe('One');
      expect(page.root!.querySelector('[data-part="display"]')!.textContent).toContain('One');
    });

    it('editing set from outside opens on the value; Escape then keeps it', async () => {
      const page = await load('value="Draft"');
      (page.root as any).editing = true;
      await page.waitForChanges();
      expect(page.root!.querySelector('input')!.value).toBe('Draft');
      page
        .root!.querySelector('input')!
        .dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', cancelable: true }));
      await page.waitForChanges();
      expect((page.root as any).value).toBe('Draft');
      expect(page.root!.querySelector('[data-part="display"]')!.textContent).toContain('Draft');
    });

    it('editing set back to false from outside commits the draft', async () => {
      const page = await load('value="One"');
      const change = vi.fn();
      page.root!.addEventListener('emptyTortillaEditableChange', (e: any) => change(e.detail));
      page.root!.querySelector<HTMLButtonElement>('[data-part="display"]')!.click();
      await page.waitForChanges();
      await type(page, 'Two');
      (page.root as any).editing = false;
      await page.waitForChanges();
      expect((page.root as any).value).toBe('Two');
      expect(change).toHaveBeenCalledWith('Two');
      expect(page.root!.querySelector('[data-part="display"]')!.textContent).toContain('Two');
    });

    it('reset returns to defaultValue, else the loaded value, and fires Change only when it changed', async () => {
      const page = await load('value="Loaded"');
      const change = vi.fn();
      page.root!.addEventListener('emptyTortillaEditableChange', (e: any) => change(e.detail));
      const instance = page.rootInstance as { formResetCallback(): void };
      instance.formResetCallback();
      expect(change).not.toHaveBeenCalled();
      (page.root as any).value = 'Other';
      instance.formResetCallback();
      expect(change).toHaveBeenCalledWith('Loaded');
      expect((page.root as any).value).toBe('Loaded');

      const withDefault = await load('value="Now" default-value="Start"');
      (withDefault.rootInstance as { formResetCallback(): void }).formResetCallback();
      expect((withDefault.root as any).value).toBe('Start');
    });

    it('a restored state puts the text back, with no event', async () => {
      const page = await load('value="One"');
      const change = vi.fn();
      page.root!.addEventListener('emptyTortillaEditableChange', change);
      (page.rootInstance as any).formStateRestoreCallback(JSON.stringify(['Restored']));
      await page.waitForChanges();
      expect((page.root as any).value).toBe('Restored');
      expect(change).not.toHaveBeenCalled();
    });

    it('fires no event at load, even when it starts editing', async () => {
      const seen: string[] = [];
      const listen = (e: Event) => seen.push(e.type);
      document.addEventListener('emptyTortillaEditableChange', listen, true);
      document.addEventListener('emptyTortillaEditableEdit', listen, true);
      await load('default-value="A" default-editing');
      document.removeEventListener('emptyTortillaEditableChange', listen, true);
      document.removeEventListener('emptyTortillaEditableEdit', listen, true);
      expect(seen).toEqual([]);
    });

    it('a host aria-label moves to the field; the read view says "Required" in its description', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaEditable, EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-editable aria-label="Title" value="X" required required-text="Obligatoire"></empty-tortilla-editable>`,
      });
      expect(page.root!.hasAttribute('aria-label')).toBe(false);
      const display = page.root!.querySelector('[data-part="display"]')!;
      const ids = display.getAttribute('aria-describedby')!.split(' ');
      const texts = ids.map((id) => page.root!.querySelector(`[id="${id}"]`)?.textContent);
      expect(texts).toContain('Obligatoire');
    });

    it('setFocus focuses the display, or the input while editing', async () => {
      const page = await load('value="X"');
      const display = page.root!.querySelector<HTMLElement>('[data-part="display"]')!;
      const focus = vi.fn();
      display.focus = focus;
      await (page.root as any).setFocus();
      expect(focus).toHaveBeenCalled();
    });
  });

  describe('class props', () => {
    it('applies outerClass, displayClass to their parts', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaEditable, EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-editable value="X" outer-class="r" display-class="d"></empty-tortilla-editable>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="editable"]')!
          .classList.contains('r'),
      ).toBe(true);
      expect(page.root!.querySelector('[data-part="display"]')!.classList.contains('d')).toBe(true);
    });

    it('applies inputClass to the input while editing', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaEditable, EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-editable value="X" input-class="i"></empty-tortilla-editable>`,
      });
      page.root!.querySelector<HTMLButtonElement>('[data-part="display"]')!.click();
      await page.waitForChanges();
      expect(page.root!.querySelector('input')!.classList.contains('i')).toBe(true);
    });

    it('applies helperClass/errorClass to their parts', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaEditable, EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-editable value="X" invalid helper-text="Hint" helper-class="h" error-class="e"></empty-tortilla-editable>`,
      });
      expect(page.root!.querySelector('[data-part="helper"]')!.classList.contains('h')).toBe(true);
      expect(page.root!.querySelector('[data-part="error"]')!.classList.contains('e')).toBe(true);
    });
  });

  describe('validation chrome (invalid/errorText/helperText/required)', () => {
    it('renders helper text', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaEditable, EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-editable value="X" helper-text="Shown to everyone"></empty-tortilla-editable>`,
      });
      expect(page.root!.querySelector('[data-part="helper"]')!.textContent).toContain(
        'Shown to everyone',
      );
    });

    it('does not render an error part when not invalid', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaEditable, EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-editable value="X" error-text="Too short"></empty-tortilla-editable>`,
      });
      expect(page.root!.querySelector('[data-part="error"]')).toBeNull();
    });

    it('renders the error message with role="alert" when invalid', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaEditable, EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-editable value="X" invalid error-text="Too short"></empty-tortilla-editable>`,
      });
      const error = page.root!.querySelector('[data-part="error"]')!;
      expect(error.textContent).toContain('Too short');
      expect(error.getAttribute('role')).toBe('alert');
    });

    it('sets aria-invalid on the display button when invalid', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaEditable, EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-editable value="X" invalid></empty-tortilla-editable>`,
      });
      expect(page.root!.querySelector('[data-part="display"]')!.getAttribute('aria-invalid')).toBe(
        'true',
      );
    });

    it('keeps aria-required off the display button (not allowed on a button)', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaEditable, EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-editable value="X" label="Name" invalid required></empty-tortilla-editable>`,
      });
      const display = page.root!.querySelector('[data-part="display"]')!;
      expect(display.hasAttribute('aria-required')).toBe(false);
      expect((await axe(page.root as HTMLElement)).violations).toEqual([]);
    });

    it('sets aria-invalid and required on the input while editing', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaEditable, EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-editable value="X" invalid required default-editing></empty-tortilla-editable>`,
      });
      const input = page.root!.querySelector('input')!;
      expect(input.getAttribute('aria-invalid')).toBe('true');
      expect(input.getAttribute('aria-required')).toBe('true');
      expect(input.hasAttribute('required')).toBe(true);
    });

    it('data-state reflects invalid on root', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaEditable, EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-editable value="X" invalid></empty-tortilla-editable>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="editable"]')!
          .getAttribute('data-state'),
      ).toBe('invalid');
    });

    it('describedby links the display button to helper and error ids', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaEditable, EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-editable value="X" invalid helper-text="Helper" error-text="Error"></empty-tortilla-editable>`,
      });
      const display = page.root!.querySelector('[data-part="display"]')!;
      const helperId = page.root!.querySelector('[data-part="helper"]')!.id;
      const errorId = page.root!.querySelector('[data-part="error"]')!.id;
      const describedby = display.getAttribute('aria-describedby')!;
      expect(describedby).toContain(helperId);
      expect(describedby).toContain(errorId);
    });
  });

  describe('naming, form value, readonly', () => {
    const COMPONENTS = [EmptyTortillaEditable, EmptyTortillaField, EmptyTortillaLabel];

    it('the editing input carries no name: the host is the one form control', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-editable name="title" value="A" default-editing></empty-tortilla-editable>`,
      });
      const input = page.root!.querySelector('[data-part="input"]')!;
      expect(input).not.toBeNull();
      expect(input.hasAttribute('name')).toBe(false);
    });

    it('the display button is labelled by the label and its own content, never aria-label', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-editable value="Q3" label="Title"></empty-tortilla-editable>`,
      });
      const display = page.root!.querySelector('[data-part="display"]')!;
      const labelId = `${display.id}-label`;
      expect(page.root!.querySelector(`[id="${labelId}"]`)).not.toBeNull();
      expect(display.getAttribute('aria-labelledby')).toBe(`${labelId} ${display.id}`);
      expect(display.hasAttribute('aria-label')).toBe(false);

      const aria = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-editable value="Q3" aria-label="Title"></empty-tortilla-editable>`,
      });
      const d2 = aria.root!.querySelector('[data-part="display"]')!;
      const name = aria.root!.querySelector(`[id="${d2.id}-name"]`)!;
      expect(name.textContent).toBe('Title');
      expect(d2.getAttribute('aria-labelledby')).toBe(`${d2.id}-name ${d2.id}`);
      expect(d2.hasAttribute('aria-label')).toBe(false);
      // No label at all: no empty <label for> shadowing the content.
      expect(aria.root!.querySelector('label')).toBeNull();
    });

    it('readonly marks the display aria-disabled; it stays enabled and focusable', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-editable value="X" label="Title" readonly></empty-tortilla-editable>`,
      });
      const display = page.root!.querySelector('[data-part="display"]')!;
      expect(display.getAttribute('aria-disabled')).toBe('true');
      expect(display.hasAttribute('disabled')).toBe(false);
      page.root!.removeAttribute('readonly');
      await page.waitForChanges();
      expect(display.hasAttribute('aria-disabled')).toBe(false);
    });
  });

  describe('accessibility', () => {
    it('passes axe audit — display mode', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaEditable, EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-editable value="Q3 Roadmap" aria-label="Document title"></empty-tortilla-editable>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe audit — editing mode', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaEditable, EmptyTortillaField, EmptyTortillaLabel],
        html: `<empty-tortilla-editable value="Q3 Roadmap" aria-label="Document title" default-editing></empty-tortilla-editable>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });
  });

  describe('actions, keep open on blur, multiline', () => {
    const COMPONENTS = [EmptyTortillaEditable, EmptyTortillaField, EmptyTortillaLabel];
    const open = async (attrs: string) => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-editable value="Old" aria-label="Title" ${attrs}></empty-tortilla-editable>`,
      });
      page.root!.querySelector<HTMLButtonElement>('[data-part="display"]')!.click();
      await page.waitForChanges();
      return page;
    };
    const type = (el: HTMLInputElement | HTMLTextAreaElement, text: string) => {
      el.value = text;
      el.dispatchEvent(new InputEvent('input'));
    };

    it('showActions renders a labelled confirm and cancel button while editing', async () => {
      const page = await open('show-actions confirm-label="Apply" cancel-label="Discard"');
      expect(page.root!.querySelector('[data-part="confirm-button"]')!.textContent).toBe('Apply');
      expect(page.root!.querySelector('[data-part="cancel-button"]')!.textContent).toBe('Discard');
    });

    it('confirm commits, cancel reverts', async () => {
      const page = await open('show-actions');
      const change = vi.fn();
      page.root!.addEventListener('emptyTortillaEditableChange', (e: any) => change(e.detail));
      type(page.root!.querySelector('input')!, 'New');
      page.root!.querySelector<HTMLButtonElement>('[data-part="confirm-button"]')!.click();
      await page.waitForChanges();
      expect(change).toHaveBeenCalledWith('New');
      expect(page.root!.querySelector('[data-part="display"]')!.textContent).toContain('New');

      page.root!.querySelector<HTMLButtonElement>('[data-part="display"]')!.click();
      await page.waitForChanges();
      type(page.root!.querySelector('input')!, 'Discarded');
      page.root!.querySelector<HTMLButtonElement>('[data-part="cancel-button"]')!.click();
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="display"]')!.textContent).toContain('New');
    });

    it('focus moving from the input to an action button does not commit', async () => {
      const page = await open('show-actions');
      const input = page.root!.querySelector('input')!;
      const confirm = page.root!.querySelector('[data-part="confirm-button"]')!;
      input.dispatchEvent(new FocusEvent('blur', { relatedTarget: confirm }));
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="input"]')).not.toBeNull();
    });

    it('Escape on an action button cancels', async () => {
      const page = await open('show-actions');
      type(page.root!.querySelector('input')!, 'Typed');
      page
        .root!.querySelector('[data-part="cancel-button"]')!
        .dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', cancelable: true }));
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="display"]')!.textContent).toContain('Old');
    });

    it('keepOpenOnBlur leaves the editor open when focus leaves; Enter still commits', async () => {
      const page = await open('keep-open-on-blur');
      const input = page.root!.querySelector('input')!;
      type(input, 'Kept');
      input.dispatchEvent(new FocusEvent('blur'));
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="input"]')).not.toBeNull();
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', cancelable: true }));
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="display"]')!.textContent).toContain('Kept');
    });

    it('multiline edits in a textarea: Enter is a new line, Ctrl+Enter commits', async () => {
      const page = await open('multiline rows="4"');
      const area = page.root!.querySelector('textarea')!;
      expect(area.getAttribute('data-part')).toBe('input');
      expect(area.getAttribute('rows')).toBe('4');
      type(area, 'line one\nline two');
      const plain = new KeyboardEvent('keydown', { key: 'Enter', cancelable: true });
      area.dispatchEvent(plain);
      expect(plain.defaultPrevented).toBe(false);
      await page.waitForChanges();
      expect(page.root!.querySelector('textarea')).not.toBeNull();
      area.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Enter', ctrlKey: true, cancelable: true }),
      );
      await page.waitForChanges();
      expect(page.root!.querySelector('textarea')).toBeNull();
      expect((page.root as any).value).toBe('line one\nline two');
    });

    it('passes axe while editing with actions', async () => {
      const page = await open('show-actions multiline');
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });
  });
});
