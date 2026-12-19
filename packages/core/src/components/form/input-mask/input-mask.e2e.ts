import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe, spyOnEvent } from '../../../e2e-utils';

const PHONE = `<empty-tortilla-input-mask label="Phone" mask="(999) 999-9999" helper-text="Format: (555) 123-4567"></empty-tortilla-input-mask>`;

const caret = (page: import('@playwright/test').Page) =>
  page.locator('[data-part="input"]').evaluate((el) => (el as HTMLInputElement).selectionStart);

test.describe('empty-tortilla-input-mask', () => {
  test('formats as the user types, with real keystrokes', async ({ page }) => {
    await setContent(page, PHONE);
    const input = page.locator('[data-part="input"]');
    await input.focus();
    await expect(input).toBeFocused();
    await page.keyboard.type('5551234567');
    await expect(input).toHaveValue('(555) 123-4567');
  });

  test('drops characters that do not fit, without disturbing the rest', async ({ page }) => {
    await setContent(page, PHONE);
    await page.locator('[data-part="input"]').focus();
    await page.keyboard.type('5a5b5c1234567');
    await expect(page.locator('[data-part="input"]')).toHaveValue('(555) 123-4567');
  });

  /**
   * The behaviour that cannot be tested under mock-doc at all: a real caret, moved by a real
   * browser after a real value rewrite.
   */
  test('keeps the caret where the user is typing, not at the end', async ({ page }) => {
    await setContent(page, PHONE);
    const input = page.locator('[data-part="input"]');
    await input.focus();
    await page.keyboard.type('5551234567');
    await expect(input).toHaveValue('(555) 123-4567');

    // Put the caret before the exchange and type a digit.
    await input.evaluate((el) => (el as HTMLInputElement).setSelectionRange(6, 6));
    await page.keyboard.type('9');
    await expect(input).toHaveValue('(555) 912-3456');
    // Just after the "9" — a naive rewrite would have sent it to index 14.
    expect(await caret(page)).toBe(7);
  });

  test('steps the caret over literals as they are inserted', async ({ page }) => {
    await setContent(page, PHONE);
    const input = page.locator('[data-part="input"]');
    await input.focus();
    await page.keyboard.type('555');
    // "(555" — caret after the third digit, before the ")" that has not been emitted yet.
    expect(await caret(page)).toBe(4);
    await page.keyboard.type('1');
    // "(555) 1" — the caret jumped past ") " with the literal insertion.
    await expect(input).toHaveValue('(555) 1');
    expect(await caret(page)).toBe(7);
  });

  test('backspace deletes typed characters rather than fighting literals', async ({ page }) => {
    await setContent(page, PHONE);
    const input = page.locator('[data-part="input"]');
    await input.focus();
    await page.keyboard.type('5551');
    await expect(input).toHaveValue('(555) 1');

    await page.keyboard.press('Backspace');
    await expect(input).toHaveValue('(555');
    // Without the explicit handling this second press would delete the ")" the mask
    // immediately restores, and the key would look dead.
    await page.keyboard.press('Backspace');
    await expect(input).toHaveValue('(55');
    await page.keyboard.press('Backspace');
    await expect(input).toHaveValue('(5');
  });

  test('a range selection is deleted normally', async ({ page }) => {
    await setContent(page, PHONE);
    const input = page.locator('[data-part="input"]');
    await input.focus();
    await page.keyboard.type('5551234567');
    await input.evaluate((el) => (el as HTMLInputElement).setSelectionRange(1, 9));
    await page.keyboard.press('Backspace');
    // Indices 1-8 of "(555) 123-4567" are "555) 123", so "(-4567" is left; the "-" does not
    // fit a digit slot and is dropped, leaving 4567 to be remasked.
    await expect(input).toHaveValue('(456) 7');
  });

  test('pasting is masked like typing', async ({ page }) => {
    await setContent(page, PHONE);
    const input = page.locator('[data-part="input"]');
    await input.focus();
    await input.evaluate((el) => {
      const field = el as HTMLInputElement;
      field.value = '+1 555 123 4567';
      field.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await expect(input).toHaveValue('(155) 512-3456');
  });

  test('shows the placeholder shape before the first keystroke', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-input-mask label="Phone" mask="(999) 999-9999" mask-placeholder="_"></empty-tortilla-input-mask>`,
    );
    await expect(page.locator('[data-part="input"]')).toHaveValue('(___) ___-____');
  });

  test('typing straight through a placeholder mask fills it correctly', async ({ page }) => {
    // The component moves the caret after every keystroke; a real browser honours that, so an
    // uninterrupted run of digits lands in consecutive slots even though the value is always
    // full length. (Storybook's synthetic userEvent keeps its own caret and cannot show this.)
    await setContent(
      page,
      `<empty-tortilla-input-mask label="Phone" mask="(999) 999-9999" mask-placeholder="_"></empty-tortilla-input-mask>`,
    );
    const input = page.locator('[data-part="input"]');
    await input.focus();
    await expect(input).toBeFocused();
    await page.keyboard.type('5551234567');
    await expect(input).toHaveValue('(555) 123-4567');
  });

  test('emits complete once the mask is filled', async ({ page }) => {
    await setContent(page, PHONE);
    const completes = await spyOnEvent(page, 'emptyTortillaInputMaskComplete');
    await page.locator('[data-part="input"]').focus();
    await page.keyboard.type('555123456');
    expect(await completes()).toHaveLength(0);
    await page.keyboard.type('7');
    // The detail is the raw typed characters.
    expect(await completes()).toEqual(['5551234567']);
  });

  test('submits the formatted value, or the raw one when unmasked', async ({ page }) => {
    await setContent(
      page,
      `<form id="f">
         <empty-tortilla-input-mask label="A" name="formatted" mask="(999) 999" default-value="123456"></empty-tortilla-input-mask>
         <empty-tortilla-input-mask label="B" name="unmasked" mask="(999) 999" default-value="123456" unmask></empty-tortilla-input-mask>
       </form>`,
    );
    const data = await page.locator('#f').evaluate((form) => {
      const fd = new FormData(form as HTMLFormElement);
      return { formatted: fd.get('formatted'), unmasked: fd.get('unmasked') };
    });
    expect(data.formatted).toBe('(123) 456');
    expect(data.unmasked).toBe('123456');
  });

  test('passes axe', async ({ page }) => {
    await setContent(page, PHONE);
    expect((await runAxe(page)).violations).toEqual([]);
  });

  test.describe('forward Delete, word deletion, late value, other digits', () => {
    const filled = async (page: import('@playwright/test').Page) => {
      await setContent(page, PHONE);
      const input = page.locator('[data-part="input"]');
      await input.focus();
      await page.keyboard.type('5551234567');
      await expect(input).toHaveValue('(555) 123-4567');
      return input;
    };

    test('Home then Delete clears the field one digit at a time', async ({ page }) => {
      const input = await filled(page);
      await page.keyboard.press('Home');
      for (let i = 0; i < 3; i++) await page.keyboard.press('Delete');
      await expect(input).toHaveValue('(123) 456-7');
      expect(await caret(page)).toBe(0);
      for (let i = 0; i < 7; i++) await page.keyboard.press('Delete');
      await expect(input).toHaveValue('');
    });

    test('Delete in front of a literal removes the next digit', async ({ page }) => {
      const input = await filled(page);
      await input.evaluate((el) => (el as HTMLInputElement).setSelectionRange(4, 4));
      await page.keyboard.press('Delete');
      await expect(input).toHaveValue('(555) 234-567');
      expect(await caret(page)).toBe(4);
      await input.evaluate((el) => (el as HTMLInputElement).setSelectionRange(9, 9));
      await page.keyboard.press('Delete');
      await expect(input).toHaveValue('(555) 234-67');
    });

    test('Control+Backspace deletes the last group, as the platform does', async ({
      page,
      browserName,
    }) => {
      test.skip(browserName === 'webkit', 'word deletion is Alt+Backspace on macOS');
      const input = await filled(page);
      await page.keyboard.press('End');
      await page.keyboard.press('Control+Backspace');
      await expect(input).toHaveValue('(555) 123');
    });

    test('a value assigned after load is masked, submitted masked, and completes', async ({
      page,
    }) => {
      await setContent(
        page,
        `<form id="f"><empty-tortilla-input-mask label="Phone" name="phone" mask="(999) 999-9999"></empty-tortilla-input-mask>
         <empty-tortilla-input-mask label="Raw" name="raw" mask="(999) 999-9999" unmask></empty-tortilla-input-mask></form>`,
      );
      const masks = page.locator('empty-tortilla-input-mask');
      await masks.evaluateAll((els) => els.forEach((el: any) => (el.value = '5551234567')));
      await expect(page.locator('[data-part="input"]').first()).toHaveValue('(555) 123-4567');
      expect(await masks.first().evaluate((el: any) => el.value)).toBe('(555) 123-4567');
      const data = await page.locator('#f').evaluate((form) => {
        const fd = new FormData(form as HTMLFormElement);
        return { phone: fd.get('phone'), raw: fd.get('raw') };
      });
      expect(data).toEqual({ phone: '(555) 123-4567', raw: '5551234567' });
    });

    test('a soft keyboard deletion (beforeinput, no usable keydown) is handled too', async ({
      page,
    }) => {
      const input = await filled(page);
      const prevented = await input.evaluate((el: HTMLInputElement) => {
        el.setSelectionRange(0, 0);
        const ev = new InputEvent('beforeinput', {
          inputType: 'deleteContentForward',
          bubbles: true,
          cancelable: true,
        });
        el.dispatchEvent(ev);
        return ev.defaultPrevented;
      });
      expect(prevented).toBe(true);
      await expect(input).toHaveValue('(551) 234-567');
    });

    test('Arabic-Indic digits fill a digit mask', async ({ page }) => {
      await setContent(
        page,
        `<empty-tortilla-input-mask label="Zip" mask="99999"></empty-tortilla-input-mask>`,
      );
      await page.locator('[data-part="input"]').focus();
      await page.keyboard.insertText('١٢٣');
      await expect(page.locator('[data-part="input"]')).toHaveValue('123');
    });
  });
});
