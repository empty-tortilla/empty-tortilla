import { newSpecPage, type SpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaInputMask } from './input-mask';
import { EmptyTortillaTextField } from '../text-field/text-field';
import { EmptyTortillaField } from '../field/field';
import { EmptyTortillaLabel } from '../label/label';

const make = (html: string) =>
  newSpecPage({
    components: [
      EmptyTortillaInputMask,
      EmptyTortillaTextField,
      EmptyTortillaLabel,
      EmptyTortillaField,
    ],
    html,
  });

const input = (page: SpecPage) =>
  page.root!.querySelector<HTMLInputElement>('[data-part="input"]')!;

/**
 * mock-doc's input implements neither selection nor caret movement, so the caret is captured
 * from setSelectionRange instead of read back off the element. Returns the recorded positions.
 */
const captureCaret = (page: SpecPage): number[] => {
  const seen: number[] = [];
  page.rootInstance.inputEl.setSelectionRange = (start: number) => seen.push(start);
  return seen;
};

/** Types `text` at the end of the field, the way an uninterrupted run of keystrokes would. */
const type = async (page: any, text: string) => {
  const el = input(page);
  el.value = text;
  page.rootInstance.handleInput({ target: el } as unknown as InputEvent);
  await page.waitForChanges();
};

/** Presses Backspace with a collapsed caret at `at` (defaults to the end of the value). */
const backspace = async (page: any, at?: number) => {
  const el = input(page);
  const pos = at ?? el.value.length;
  let prevented = false;
  page.rootInstance.handleKeyDown({
    key: 'Backspace',
    target: Object.assign(el, { selectionStart: pos, selectionEnd: pos }),
    preventDefault: () => (prevented = true),
  } as unknown as KeyboardEvent);
  await page.waitForChanges();
  return prevented;
};

describe('empty-tortilla-input-mask', () => {
  describe('formatting', () => {
    it('inserts literals as the user reaches them', async () => {
      const page = await make(
        `<empty-tortilla-input-mask mask="(999) 999-9999"></empty-tortilla-input-mask>`,
      );
      await type(page, '5551234567');
      expect(page.rootInstance.value).toBe('(555) 123-4567');
    });

    it('formats progressively without trailing literals', async () => {
      const page = await make(
        `<empty-tortilla-input-mask mask="(999) 999-9999"></empty-tortilla-input-mask>`,
      );
      await type(page, '5');
      // Not "(5) " — a half-typed field trailing its next separator looks like an error.
      expect(page.rootInstance.value).toBe('(5');
      await type(page, '(555');
      expect(page.rootInstance.value).toBe('(555');
      await type(page, '(5551');
      expect(page.rootInstance.value).toBe('(555) 1');
    });

    it('drops characters that do not fit their slot', async () => {
      const page = await make(`<empty-tortilla-input-mask mask="999"></empty-tortilla-input-mask>`);
      await type(page, '1a2b3c');
      expect(page.rootInstance.value).toBe('123');
    });

    it('accepts letters for a, alphanumerics for *', async () => {
      const letters = await make(
        `<empty-tortilla-input-mask mask="aaa"></empty-tortilla-input-mask>`,
      );
      await type(letters, 'ab1c');
      expect(letters.rootInstance.value).toBe('abc');

      const any = await make(`<empty-tortilla-input-mask mask="***"></empty-tortilla-input-mask>`);
      await type(any, 'a1!b');
      expect(any.rootInstance.value).toBe('a1b');
    });

    it('treats an escaped token as a literal', async () => {
      const page = await make(
        `<empty-tortilla-input-mask mask="\\9-99"></empty-tortilla-input-mask>`,
      );
      await type(page, '12');
      // The leading \9 is the character "9", not a digit slot.
      expect(page.rootInstance.value).toBe('9-12');
    });

    it('stops at the mask length rather than growing', async () => {
      const page = await make(`<empty-tortilla-input-mask mask="99"></empty-tortilla-input-mask>`);
      await type(page, '123456');
      expect(page.rootInstance.value).toBe('12');
    });

    it('renders unfilled slots when a maskPlaceholder is given', async () => {
      const page = await make(
        `<empty-tortilla-input-mask mask="(999) 999" mask-placeholder="_"></empty-tortilla-input-mask>`,
      );
      await type(page, '55');
      expect(page.rootInstance.value).toBe('(55_) ___');
    });

    it('does not read its own placeholder characters back as input', async () => {
      const page = await make(
        `<empty-tortilla-input-mask mask="999-999" mask-placeholder="_"></empty-tortilla-input-mask>`,
      );
      await type(page, '12');
      // Round-tripping the displayed value must not turn the underscores into content.
      await type(page, page.rootInstance.value);
      expect(page.rootInstance.value).toBe('12_-___');
    });

    it('does not drift when a placeholder value grows past the mask length', async () => {
      // A text input inserts rather than overwrites, so typing into "(55_) ___-___" produces
      // "(555_) ___-____" — one character longer than the mask. Walking the slot pointer
      // through the leftover placeholders drifted and silently dropped the third digit a few
      // keystrokes later; stripping them first is what makes this correct.
      const page = await make(
        `<empty-tortilla-input-mask mask="(999) 999-9999" mask-placeholder="_"></empty-tortilla-input-mask>`,
      );
      await type(page, '(555_) ___-____');
      expect(page.rootInstance.value).toBe('(555) ___-____');
      await type(page, '(5551_) ___-____');
      expect(page.rootInstance.value).toBe('(555) 1__-____');
    });

    it('masks defaultValue, whether it is given raw or formatted', async () => {
      const raw = await make(
        `<empty-tortilla-input-mask mask="(999) 999-9999" default-value="5551234567"></empty-tortilla-input-mask>`,
      );
      expect(raw.rootInstance.value).toBe('(555) 123-4567');

      const formatted = await make(
        `<empty-tortilla-input-mask mask="(999) 999-9999" default-value="(555) 123-4567"></empty-tortilla-input-mask>`,
      );
      expect(formatted.rootInstance.value).toBe('(555) 123-4567');
    });

    it('keeps the typed characters when the mask itself changes', async () => {
      const page = await make(
        `<empty-tortilla-input-mask mask="999-999"></empty-tortilla-input-mask>`,
      );
      await type(page, '123456');
      expect(page.rootInstance.value).toBe('123-456');
      page.rootInstance.mask = '(999) 999';
      page.rootInstance.onMaskChange();
      await page.waitForChanges();
      // A country switch on a phone field must not throw away what was typed.
      expect(page.rootInstance.value).toBe('(123) 456');
    });

    it('passes text through untouched with no mask', async () => {
      const page = await make(`<empty-tortilla-input-mask></empty-tortilla-input-mask>`);
      await type(page, 'anything at all');
      expect(page.rootInstance.value).toBe('anything at all');
    });
  });

  describe('caret', () => {
    it('places the caret after the character just typed, not at the end', async () => {
      const page = await make(
        `<empty-tortilla-input-mask mask="(999) 999-9999" mask-placeholder="_"></empty-tortilla-input-mask>`,
      );
      const caret = captureCaret(page);
      const el = input(page);
      // Type "9" into the middle of "(555) ___-____", caret just after it.
      el.value = '(5559) ___-____';
      Object.assign(el, { selectionStart: 5 });
      page.rootInstance.handleInput({ target: el } as unknown as InputEvent);
      await page.waitForChanges();
      // Four significant characters precede the caret. The fourth token slot is index 6, so
      // the caret belongs at 7 — just after the digit that was typed, in "(555) 9__-____" —
      // and not at the end of the value, which is where a naive rewrite would drop it.
      expect(caret[caret.length - 1]).toBe(7);
    });

    it('steps the caret over a literal as it is inserted', async () => {
      const page = await make(
        `<empty-tortilla-input-mask mask="999-999"></empty-tortilla-input-mask>`,
      );
      const caret = captureCaret(page);
      await type(page, '123');
      // Three digits fill slots 0..2; the caret lands after the third, before the "-".
      expect(caret[caret.length - 1]).toBe(3);
      await type(page, '123-4');
      // The fourth digit sits at index 4, past the literal.
      expect(caret[caret.length - 1]).toBe(5);
    });
  });

  describe('backspace', () => {
    it('deletes the typed character behind a literal instead of doing nothing', async () => {
      const page = await make(
        `<empty-tortilla-input-mask mask="(999) 999"></empty-tortilla-input-mask>`,
      );
      await type(page, '1234');
      expect(page.rootInstance.value).toBe('(123) 4');
      await backspace(page);
      expect(page.rootInstance.value).toBe('(123');
      // The literals would otherwise be reinserted immediately, leaving the value unchanged
      // and the key apparently dead.
      const prevented = await backspace(page);
      expect(prevented).toBe(true);
      expect(page.rootInstance.value).toBe('(12');
    });

    it('deletes the character before the caret, not the last one', async () => {
      const page = await make(
        `<empty-tortilla-input-mask mask="999-999"></empty-tortilla-input-mask>`,
      );
      await type(page, '123456');
      // Caret between "2" and "3".
      await backspace(page, 2);
      expect(page.rootInstance.value).toBe('134-56');
    });

    it('leaves a range selection to the browser', async () => {
      const page = await make(
        `<empty-tortilla-input-mask mask="999-999"></empty-tortilla-input-mask>`,
      );
      await type(page, '123456');
      const el = input(page);
      let prevented = false;
      page.rootInstance.handleKeyDown({
        key: 'Backspace',
        target: Object.assign(el, { selectionStart: 1, selectionEnd: 4 }),
        preventDefault: () => (prevented = true),
      } as unknown as KeyboardEvent);
      await page.waitForChanges();
      expect(prevented).toBe(false);
    });

    it('moves the caret left when there is nothing but literals behind it', async () => {
      const page = await make(
        `<empty-tortilla-input-mask mask="(999)" mask-placeholder="_"></empty-tortilla-input-mask>`,
      );
      const caret = captureCaret(page);
      const prevented = await backspace(page, 1);
      expect(prevented).toBe(true);
      expect(caret[caret.length - 1]).toBe(0);
      expect(page.rootInstance.value).toBe('(___)');
    });

    it('does nothing at the very start of the field', async () => {
      const page = await make(`<empty-tortilla-input-mask mask="999"></empty-tortilla-input-mask>`);
      await type(page, '12');
      const prevented = await backspace(page, 0);
      expect(prevented).toBe(false);
      expect(page.rootInstance.value).toBe('12');
    });
  });

  describe('events', () => {
    it('emits the formatted text on input; the raw characters on complete and from getRawValue()', async () => {
      const page = await make(
        `<empty-tortilla-input-mask mask="(999) 999"></empty-tortilla-input-mask>`,
      );
      const seen: any[] = [];
      page.root!.addEventListener('emptyTortillaInputMaskInput', (e: Event) =>
        seen.push((e as CustomEvent).detail),
      );
      const completes: string[] = [];
      page.root!.addEventListener('emptyTortillaInputMaskComplete', (e: Event) =>
        completes.push((e as CustomEvent).detail),
      );
      await type(page, '123');
      expect(seen[0]).toBe('(123');
      expect(await page.root!.getRawValue()).toBe('123');
      await type(page, '123456');
      expect(seen[1]).toBe('(123) 456');
      expect(completes).toEqual(['123456']);
    });

    it('emits complete only on the transition into completeness', async () => {
      const page = await make(`<empty-tortilla-input-mask mask="999"></empty-tortilla-input-mask>`);
      let completes = 0;
      page.root!.addEventListener('emptyTortillaInputMaskComplete', () => completes++);
      await type(page, '12');
      expect(completes).toBe(0);
      await type(page, '123');
      expect(completes).toBe(1);
      // Still complete, but not newly so — a repeat here would fire on every later keystroke.
      await type(page, '1234');
      expect(completes).toBe(1);
      await backspace(page);
      await type(page, '123');
      expect(completes).toBe(2);
    });

    it('commits on Enter and on blur, once per change of the text', async () => {
      const page = await make(`<empty-tortilla-input-mask mask="999"></empty-tortilla-input-mask>`);
      const seen: any[] = [];
      page.root!.addEventListener('emptyTortillaInputMaskChange', (e: Event) =>
        seen.push((e as CustomEvent).detail),
      );
      await type(page, '12');
      page.rootInstance.handleKeyDown({
        key: 'Enter',
        target: input(page),
      } as unknown as KeyboardEvent);
      await page.waitForChanges();
      expect(seen).toEqual(['12']);
      // Nothing new since the Enter: the blur commits nothing.
      page.rootInstance.handleBlur(new Event('blur') as FocusEvent);
      await page.waitForChanges();
      expect(seen).toEqual(['12']);
      await type(page, '123');
      page.rootInstance.handleBlur(new Event('blur') as FocusEvent);
      await page.waitForChanges();
      expect(seen).toEqual(['12', '123']);
    });

    it('a prevented Change restores the committed text', async () => {
      const page = await make(
        `<empty-tortilla-input-mask mask="999" value="111"></empty-tortilla-input-mask>`,
      );
      page.root!.addEventListener('emptyTortillaInputMaskChange', (e) => e.preventDefault());
      await type(page, '222');
      page.rootInstance.handleBlur(new Event('blur') as FocusEvent);
      await page.waitForChanges();
      expect(page.root!.value).toBe('111');
      expect(input(page).value).toBe('111');
    });
  });

  it('an Enter that confirms an IME composition does not commit', async () => {
    const page = await make(`<empty-tortilla-input-mask mask="999"></empty-tortilla-input-mask>`);
    const seen: any[] = [];
    page.root!.addEventListener('emptyTortillaInputMaskChange', (e: Event) =>
      seen.push((e as CustomEvent).detail),
    );
    await type(page, '12');
    page.rootInstance.handleKeyDown({
      key: 'Enter',
      isComposing: true,
      target: input(page),
    } as unknown as KeyboardEvent);
    page.rootInstance.handleKeyDown({
      key: 'Enter',
      keyCode: 229,
      target: input(page),
    } as unknown as KeyboardEvent);
    await page.waitForChanges();
    expect(seen).toHaveLength(0);
  });

  describe('form integration', () => {
    // The host submits (FormData is covered in input-mask.form.e2e.ts): no inner input is
    // named, with or without `unmask`, and the composed text-field is in no form.
    it('names no inner input; the composed field is detached from every form', async () => {
      for (const unmask of ['', ' unmask']) {
        const page = await make(
          `<empty-tortilla-input-mask mask="(999) 999" name="phone"${unmask}></empty-tortilla-input-mask>`,
        );
        await type(page, '123456');
        expect(input(page).hasAttribute('name')).toBe(false);
        expect(page.root!.querySelector('input[type="hidden"]')).toBeNull();
        expect(page.root!.querySelector('empty-tortilla-text-field')!.getAttribute('form')).toBe(
          '',
        );
      }
    });

    it('no event at load or for a programmatic write; reset emits only when changed', async () => {
      const page = await make(
        `<empty-tortilla-input-mask mask="999-999" default-value="111222"></empty-tortilla-input-mask>`,
      );
      const seen: string[] = [];
      for (const n of ['Input', 'Change', 'Complete'])
        page.root!.addEventListener(`emptyTortillaInputMask${n}`, () => seen.push(n));
      page.root!.value = '333444';
      await page.waitForChanges();
      page.root!.value = '111222';
      await page.waitForChanges();
      page.rootInstance.formResetCallback();
      expect(seen).toEqual([]);
      await type(page, '999888');
      seen.length = 0;
      page.rootInstance.formResetCallback();
      expect(seen).toEqual(['Change']);
    });

    it('a restored state puts the text back, masked, with no event', async () => {
      const page = await make(
        `<empty-tortilla-input-mask mask="999-999"></empty-tortilla-input-mask>`,
      );
      let n = 0;
      page.root!.addEventListener('emptyTortillaInputMaskChange', () => n++);
      page.rootInstance.formStateRestoreCallback('["123456"]');
      await page.waitForChanges();
      expect(page.root!.value).toBe('123-456');
      expect(n).toBe(0);
    });

    it('restores the initial value on form reset', async () => {
      const page = await make(
        `<empty-tortilla-input-mask mask="999-999" default-value="111222"></empty-tortilla-input-mask>`,
      );
      await type(page, '999888');
      expect(page.rootInstance.value).toBe('999-888');
      page.rootInstance.formResetCallback();
      await page.waitForChanges();
      expect(page.rootInstance.value).toBe('111-222');
    });

    it('reports disabled from an ancestor fieldset', async () => {
      const page = await make(`<empty-tortilla-input-mask mask="999"></empty-tortilla-input-mask>`);
      page.rootInstance.formDisabledCallback(true);
      await page.waitForChanges();
      expect(input(page).disabled).toBe(true);
      expect(input(page).getAttribute('data-state')).toBe('disabled');
    });
  });

  describe('accessibility', () => {
    it('derives a numeric inputmode from a digits-only mask', async () => {
      const page = await make(
        `<empty-tortilla-input-mask mask="(999) 999-9999"></empty-tortilla-input-mask>`,
      );
      expect(input(page).getAttribute('inputmode')).toBe('numeric');
    });

    it('leaves inputmode alone for a mixed mask', async () => {
      const page = await make(
        `<empty-tortilla-input-mask mask="aa-999"></empty-tortilla-input-mask>`,
      );
      expect(input(page).hasAttribute('inputmode')).toBe(false);
    });

    it('lets the inputmode be overridden', async () => {
      const page = await make(
        `<empty-tortilla-input-mask mask="999" field-input-mode="tel"></empty-tortilla-input-mask>`,
      );
      expect(input(page).getAttribute('inputmode')).toBe('tel');
    });

    it('links label, helper and error to the input', async () => {
      const page = await make(
        `<empty-tortilla-input-mask mask="999" label="PIN" helper-text="Three digits" error-text="Too short" invalid></empty-tortilla-input-mask>`,
      );
      const el = input(page);
      const described = el.getAttribute('aria-describedby')!;
      expect(described).toContain(`${el.id}-helper`);
      expect(described).toContain(`${el.id}-error`);
      expect(el.getAttribute('aria-invalid')).toBe('true');
      expect(page.root!.querySelector('label')!.getAttribute('for')).toBe(el.id);
    });

    it('passes axe', async () => {
      const page = await make(
        `<empty-tortilla-input-mask mask="(999) 999-9999" label="Phone" helper-text="Format: (555) 123-4567"></empty-tortilla-input-mask>`,
      );
      expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
    });
  });

  describe('Delete, modifiers, late value, other digits', () => {
    const press = async (page: any, key: string, at: number, mods: Partial<KeyboardEvent> = {}) => {
      const el = input(page);
      let prevented = false;
      page.rootInstance.handleKeyDown({
        key,
        ctrlKey: false,
        altKey: false,
        metaKey: false,
        shiftKey: false,
        ...mods,
        target: Object.assign(el, { selectionStart: at, selectionEnd: at }),
        preventDefault: () => (prevented = true),
      } as unknown as KeyboardEvent);
      await page.waitForChanges();
      return prevented;
    };

    it('Delete before a literal removes the next typed character and emits', async () => {
      const page = await make(
        `<empty-tortilla-input-mask mask="(999) 999"></empty-tortilla-input-mask>`,
      );
      await type(page, '123456');
      const seen = captureCaret(page);
      const emitted: any[] = [];
      page.root!.addEventListener('emptyTortillaInputMaskInput', (e: any) =>
        emitted.push(e.detail),
      );
      // Caret 4 is before ")".
      expect(await press(page, 'Delete', 4)).toBe(true);
      expect(page.rootInstance.value).toBe('(123) 56');
      expect(seen.at(-1)).toBe(4);
      expect(emitted.at(-1)).toBe('(123) 56');
      // At the end there is nothing to delete: left to the browser.
      expect(await press(page, 'Delete', 8)).toBe(false);
    });

    it('Ctrl, Alt and Meta deletions are left to the platform', async () => {
      const page = await make(
        `<empty-tortilla-input-mask mask="(999) 999"></empty-tortilla-input-mask>`,
      );
      await type(page, '123456');
      expect(await press(page, 'Backspace', 9, { ctrlKey: true })).toBe(false);
      expect(await press(page, 'Delete', 0, { altKey: true })).toBe(false);
      expect(await press(page, 'Backspace', 9, { metaKey: true })).toBe(false);
      expect(page.rootInstance.value).toBe('(123) 456');
    });

    it('a deleteContentForward beforeinput (a soft keyboard) is handled like Delete', async () => {
      const page = await make(
        `<empty-tortilla-input-mask mask="(999) 999"></empty-tortilla-input-mask>`,
      );
      await type(page, '123456');
      const el = input(page);
      let prevented = false;
      page.rootInstance.handleBeforeInput({
        inputType: 'deleteContentForward',
        target: Object.assign(el, { selectionStart: 0, selectionEnd: 0 }),
        preventDefault: () => (prevented = true),
      } as unknown as InputEvent);
      await page.waitForChanges();
      expect(prevented).toBe(true);
      expect(page.rootInstance.value).toBe('(234) 56');
    });

    it('a value set after load is re-masked once; a formatted one is left alone', async () => {
      const page = await make(
        `<empty-tortilla-input-mask mask="(999) 999"></empty-tortilla-input-mask>`,
      );
      const complete: any[] = [];
      page.root!.addEventListener('emptyTortillaInputMaskComplete', (e: any) =>
        complete.push(e.detail),
      );
      (page.root as any).value = '123456';
      await page.waitForChanges();
      expect((page.root as any).value).toBe('(123) 456');
      // A programmatic value is not the user completing the mask.
      expect(complete).toEqual([]);
      (page.root as any).value = '(654) 321';
      await page.waitForChanges();
      expect((page.root as any).value).toBe('(654) 321');
    });

    it('typing still announces completion after a late value', async () => {
      const page = await make(`<empty-tortilla-input-mask mask="999"></empty-tortilla-input-mask>`);
      const complete: any[] = [];
      page.root!.addEventListener('emptyTortillaInputMaskComplete', (e: any) =>
        complete.push(e.detail),
      );
      (page.root as any).value = '12';
      await page.waitForChanges();
      await type(page, '123');
      expect(complete).toHaveLength(1);
    });

    it('Arabic-Indic digits are taken by a 9 token', async () => {
      const page = await make(
        `<empty-tortilla-input-mask mask="99999"></empty-tortilla-input-mask>`,
      );
      await type(page, '١٢٣');
      expect(page.rootInstance.value).toBe('123');
    });
  });
});
