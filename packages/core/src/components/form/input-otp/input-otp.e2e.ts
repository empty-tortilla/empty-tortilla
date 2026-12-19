import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe, spyOnEvent } from '../../../e2e-utils';

test.describe('empty-tortilla-input-otp', () => {
  test('renders its outer element and group parts', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-input-otp aria-label="Code"></empty-tortilla-input-otp>`,
    );
    await expect(page.locator('[data-empty-tortilla-component-name="input-otp"]')).toBeVisible();
    await expect(page.locator('[data-part="group"]')).toBeVisible();
    await expect(page.locator('[data-part="input"]')).toHaveCount(4);
  });

  test('length prop controls input count', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-input-otp aria-label="Code" length="6"></empty-tortilla-input-otp>`,
    );
    await expect(page.locator('[data-part="input"]')).toHaveCount(6);
  });

  test('defaultValue pre-fills inputs', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-input-otp aria-label="Code" default-value="1234"></empty-tortilla-input-otp>`,
    );
    const inputs = page.locator('[data-part="input"]');
    await expect(inputs.nth(0)).toHaveValue('1');
    await expect(inputs.nth(1)).toHaveValue('2');
    await expect(inputs.nth(2)).toHaveValue('3');
    await expect(inputs.nth(3)).toHaveValue('4');
  });

  test('typing in first input advances focus to second', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-input-otp aria-label="Code"></empty-tortilla-input-otp>`,
    );
    const inputs = page.locator('[data-part="input"]');
    await inputs.nth(0).click();
    await expect(inputs.nth(0)).toBeFocused();
    await page.keyboard.type('5');
    await expect(inputs.nth(1)).toBeFocused();
  });

  test('typing fills all inputs sequentially', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-input-otp aria-label="Code"></empty-tortilla-input-otp>`,
    );
    const inputs = page.locator('[data-part="input"]');
    await inputs.nth(0).click();
    await page.keyboard.type('1234');
    await expect(inputs.nth(0)).toHaveValue('1');
    await expect(inputs.nth(1)).toHaveValue('2');
    await expect(inputs.nth(2)).toHaveValue('3');
    await expect(inputs.nth(3)).toHaveValue('4');
  });

  test('emits emptyTortillaInputOtpChange on each keystroke', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-input-otp aria-label="Code"></empty-tortilla-input-otp>`,
    );
    const getEvents = await spyOnEvent(page, 'emptyTortillaInputOtpChange');
    const inputs = page.locator('[data-part="input"]');
    await inputs.nth(0).click();
    await page.keyboard.type('1');
    const events = await getEvents();
    expect(events.length).toBeGreaterThanOrEqual(1);
    expect(events[0]).toBe('1');
  });

  test('emits emptyTortillaInputOtpComplete when all slots filled', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-input-otp aria-label="Code"></empty-tortilla-input-otp>`,
    );
    const getComplete = await spyOnEvent(page, 'emptyTortillaInputOtpComplete');
    const inputs = page.locator('[data-part="input"]');
    await inputs.nth(0).click();
    await page.keyboard.type('1234');
    const completeEvents = await getComplete();
    expect(completeEvents.length).toBe(1);
    expect(completeEvents[0]).toBe('1234');
  });

  test('Backspace clears current slot', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-input-otp aria-label="Code" default-value="12"></empty-tortilla-input-otp>`,
    );
    const inputs = page.locator('[data-part="input"]');
    await inputs.nth(1).click();
    await expect(inputs.nth(1)).toBeFocused();
    await page.keyboard.press('Backspace');
    await expect(inputs.nth(1)).toHaveValue('');
  });

  test('Delete clears the current slot in place and keeps focus there', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-input-otp aria-label="Code" default-value="1234"></empty-tortilla-input-otp>`,
    );
    const changes = await spyOnEvent(page, 'emptyTortillaInputOtpChange');
    const inputs = page.locator('[data-part="input"]');
    await inputs.nth(2).focus();
    await page.keyboard.press('Delete');
    for (const [i, v] of ['1', '2', '', '4'].entries()) await expect(inputs.nth(i)).toHaveValue(v);
    await expect(inputs.nth(2)).toBeFocused();
    expect(await changes()).toEqual(['124']);
    // An empty slot: nothing to delete, and focus does not move.
    await page.keyboard.press('Delete');
    await expect(inputs.nth(2)).toBeFocused();
    expect(await changes()).toEqual(['124']);
  });

  test('Backspace on empty slot moves focus back', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-input-otp aria-label="Code" default-value="1"></empty-tortilla-input-otp>`,
    );
    const inputs = page.locator('[data-part="input"]');
    await inputs.nth(1).click();
    await expect(inputs.nth(1)).toBeFocused();
    await page.keyboard.press('Backspace');
    await expect(inputs.nth(0)).toBeFocused();
    await expect(inputs.nth(0)).toHaveValue('');
  });

  test('ArrowLeft moves focus to previous input', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-input-otp aria-label="Code"></empty-tortilla-input-otp>`,
    );
    const inputs = page.locator('[data-part="input"]');
    await inputs.nth(2).click();
    await expect(inputs.nth(2)).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await expect(inputs.nth(1)).toBeFocused();
  });

  test('ArrowRight moves focus to next input', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-input-otp aria-label="Code"></empty-tortilla-input-otp>`,
    );
    const inputs = page.locator('[data-part="input"]');
    await inputs.nth(1).click();
    await expect(inputs.nth(1)).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(inputs.nth(2)).toBeFocused();
  });

  test('Control+Backspace clears the box through the input path, and Alt+ArrowLeft stays put', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-input-otp aria-label="Code"></empty-tortilla-input-otp>`,
    );
    const inputs = page.locator('[data-part="input"]');
    await inputs.nth(0).click();
    await page.keyboard.type('12');
    await inputs.nth(1).focus();
    const changes = await spyOnEvent(page, 'emptyTortillaInputOtpChange');
    expect(
      await inputs.nth(1).evaluate((el) => {
        const ev = new KeyboardEvent('keydown', {
          key: 'ArrowLeft',
          altKey: true,
          bubbles: true,
          cancelable: true,
        });
        el.dispatchEvent(ev);
        return ev.defaultPrevented;
      }),
    ).toBe(false);
    await expect(inputs.nth(1)).toBeFocused();
    await page.keyboard.press('Control+Backspace');
    await expect(inputs.nth(1)).toHaveValue('');
    await expect(inputs.nth(0)).toHaveValue('1');
    await expect.poll(async () => (await changes()).length).toBe(1);
  });

  test('paste distributes characters across slots', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-input-otp aria-label="Code"></empty-tortilla-input-otp>`,
    );
    const inputs = page.locator('[data-part="input"]');
    await inputs.nth(0).click();
    await expect(inputs.nth(0)).toBeFocused();
    await page.evaluate(() => {
      const el = document.querySelector('[data-part="input"]') as HTMLInputElement;
      const evt = new Event('paste', { bubbles: true, cancelable: true });
      Object.defineProperty(evt, 'clipboardData', {
        value: { getData: (type: string) => (type === 'text' ? '5678' : '') },
      });
      el.dispatchEvent(evt);
    });
    await expect(inputs.nth(0)).toHaveValue('5');
    await expect(inputs.nth(1)).toHaveValue('6');
    await expect(inputs.nth(2)).toHaveValue('7');
    await expect(inputs.nth(3)).toHaveValue('8');
  });

  // ── inputMode="numeric" enforcement ─────────────────────────────────────

  test('numeric mode (default) rejects a typed letter, leaving the slot empty', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-input-otp aria-label="Code"></empty-tortilla-input-otp>`,
    );
    const inputs = page.locator('[data-part="input"]');
    await inputs.nth(0).click();
    await page.keyboard.type('a');
    await expect(inputs.nth(0)).toHaveValue('');
    // Focus never advances past a rejected keystroke.
    await expect(inputs.nth(0)).toBeFocused();
    await page.keyboard.type('7');
    await expect(inputs.nth(0)).toHaveValue('7');
    await expect(inputs.nth(1)).toBeFocused();
  });

  test('numeric mode strips non-digit characters out of a paste', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-input-otp aria-label="Code" length="6"></empty-tortilla-input-otp>`,
    );
    const inputs = page.locator('[data-part="input"]');
    await inputs.nth(0).click();
    await page.evaluate(() => {
      const el = document.querySelector('[data-part="input"]') as HTMLInputElement;
      const evt = new Event('paste', { bubbles: true, cancelable: true });
      Object.defineProperty(evt, 'clipboardData', {
        value: { getData: (type: string) => (type === 'text' ? '12-345' : '') },
      });
      el.dispatchEvent(evt);
    });
    for (const [i, digit] of ['1', '2', '3', '4', '5'].entries()) {
      await expect(inputs.nth(i)).toHaveValue(digit);
    }
  });

  test('inputMode="text" accepts a letter', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-input-otp aria-label="Code" input-mode="text"></empty-tortilla-input-otp>`,
    );
    const inputs = page.locator('[data-part="input"]');
    await inputs.nth(0).click();
    await page.keyboard.type('a');
    await expect(inputs.nth(0)).toHaveValue('a');
    await expect(inputs.nth(1)).toBeFocused();
  });

  test('disabled inputs cannot be typed into', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-input-otp aria-label="Code" disabled></empty-tortilla-input-otp>`,
    );
    const inputs = page.locator('[data-part="input"]');
    await expect(inputs.nth(0)).toBeDisabled();
  });

  test('axe audit passes — default', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-input-otp aria-label="Code"></empty-tortilla-input-otp>`,
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — with label', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-input-otp label="Verification code"></empty-tortilla-input-otp>`,
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — disabled', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-input-otp aria-label="Code" disabled></empty-tortilla-input-otp>`,
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('visual: input-otp-default', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-input-otp aria-label="Code"></empty-tortilla-input-otp>`,
    );
    await expect(page).toHaveScreenshot('input-otp-default.png');
  });

  test('visual: input-otp-filled', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-input-otp aria-label="Code" default-value="1234"></empty-tortilla-input-otp>`,
    );
    await expect(page).toHaveScreenshot('input-otp-filled.png');
  });

  test('visual: input-otp-disabled', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-input-otp aria-label="Code" disabled></empty-tortilla-input-otp>`,
    );
    await expect(page).toHaveScreenshot('input-otp-disabled.png');
  });

  test('visual: input-otp-invalid', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-input-otp aria-label="Code" invalid default-value="1234"></empty-tortilla-input-otp>`,
    );
    await expect(page).toHaveScreenshot('input-otp-invalid.png');
  });

  test('visual: input-otp-labeled', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-input-otp label="Verification code" length="6"></empty-tortilla-input-otp>`,
    );
    await expect(page).toHaveScreenshot('input-otp-labeled.png');
  });

  test('a masked PIN submits its form when the last digit is typed', async ({ page }) => {
    await setContent(
      page,
      `<form id="f"><empty-tortilla-input-otp aria-label="PIN" name="pin" mask autosubmit></empty-tortilla-input-otp></form>`,
    );
    await page.evaluate(() => {
      const form = document.getElementById('f') as HTMLFormElement;
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        form.dataset.submitted = String(new FormData(form).get('pin'));
      });
    });
    await page.locator('[data-part="input"]').first().click();
    await page.keyboard.type('4821');
    await expect(page.locator('[data-part="input"]').first()).toHaveValue('•');
    await expect(page.locator('#f')).toHaveAttribute('data-submitted', '4821');
  });

  test('autosubmit submits once for a code typed one character too long', async ({ page }) => {
    await setContent(
      page,
      `<form id="f"><empty-tortilla-input-otp aria-label="Code" name="code" autosubmit></empty-tortilla-input-otp></form>`,
    );
    await page.evaluate(() => {
      const form = document.getElementById('f') as HTMLFormElement;
      const sent: string[] = [];
      (window as unknown as { sent: string[] }).sent = sent;
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        sent.push(String(new FormData(form).get('code')));
      });
    });
    await page.locator('[data-part="input"]').first().click();
    await page.keyboard.type('12345');
    await expect(page.locator('[data-part="input"]').last()).toHaveValue('4');
    expect(await page.evaluate(() => (window as unknown as { sent: string[] }).sent)).toEqual([
      '1234',
    ]);
  });

  test.describe('whole-code insertion, other digits, disabled, labelling, value', () => {
    const boxes = (page: import('@playwright/test').Page) =>
      page
        .locator('[data-part="input"]')
        .evaluateAll((els) => els.map((el) => (el as HTMLInputElement).value || '_').join(''));

    test('a code inserted in one go (one-time-code autofill, a suggestion) fills every box', async ({
      page,
    }) => {
      await setContent(
        page,
        `<empty-tortilla-input-otp aria-label="Code" length="6"></empty-tortilla-input-otp>`,
      );
      const complete = await spyOnEvent(page, 'emptyTortillaInputOtpComplete');
      await page.locator('[data-part="input"]').first().focus();
      await page.keyboard.insertText('123456');
      expect(await boxes(page)).toBe('123456');
      expect(await complete()).toEqual(['123456']);

      // Autofill writes the value without maxlength and fires one input event.
      await page.locator('empty-tortilla-input-otp').evaluate((el: any) => (el.value = ''));
      await page
        .locator('[data-part="input"]')
        .first()
        .evaluate((el: HTMLInputElement) => {
          el.value = '654321';
          el.dispatchEvent(
            new InputEvent('input', { bubbles: true, inputType: 'insertReplacementText' }),
          );
        });
      expect(await boxes(page)).toBe('654321');
    });

    test('typing into a filled box replaces it, with or without a selection', async ({ page }) => {
      await setContent(
        page,
        `<empty-tortilla-input-otp aria-label="Code"></empty-tortilla-input-otp>`,
      );
      const inputs = page.locator('[data-part="input"]');
      await inputs.first().click();
      await page.keyboard.type('1234');
      // Selected (focus selects the character).
      await inputs.nth(1).focus();
      await page.keyboard.type('9');
      expect(await boxes(page)).toBe('1934');
      await expect(inputs.nth(2)).toBeFocused();
      // A caret after the character, nothing selected: the box holds both, the new one stays.
      await inputs.nth(0).focus();
      await inputs.nth(0).evaluate((el: HTMLInputElement) => el.setSelectionRange(1, 1));
      await page.keyboard.type('8');
      expect(await boxes(page)).toBe('8934');
      await expect(inputs.nth(1)).toBeFocused();
    });

    test('a character typed past the full last box is dropped', async ({ page }) => {
      await setContent(
        page,
        `<empty-tortilla-input-otp aria-label="Code"></empty-tortilla-input-otp>`,
      );
      const complete = await spyOnEvent(page, 'emptyTortillaInputOtpComplete');
      const change = await spyOnEvent(page, 'emptyTortillaInputOtpChange');
      const inputs = page.locator('[data-part="input"]');
      const last = inputs.last();
      await inputs.first().click();
      // One character too long, then two more: the code is the one that was completed.
      await page.keyboard.type('12345');
      await page.keyboard.type('67');
      expect(await boxes(page)).toBe('1234');
      await expect(last).toBeFocused();
      expect(await complete()).toEqual(['1234']);
      expect(await change()).toEqual(['1', '12', '123', '1234']);
      expect(await page.locator('empty-tortilla-input-otp').evaluate((el: any) => el.value)).toBe(
        '1234',
      );
      // A caret before the character is no selection either.
      await last.evaluate((el: HTMLInputElement) => el.setSelectionRange(0, 0));
      await page.keyboard.type('9');
      expect(await boxes(page)).toBe('1234');
      // A letter there is refused as anywhere, and leaves the box as it was.
      await page.keyboard.type('x');
      expect(await boxes(page)).toBe('1234');
    });

    test('the last character is changed by typing over it selected, or after deleting it', async ({
      page,
    }) => {
      await setContent(
        page,
        `<empty-tortilla-input-otp aria-label="Code"></empty-tortilla-input-otp>`,
      );
      const complete = await spyOnEvent(page, 'emptyTortillaInputOtpComplete');
      const inputs = page.locator('[data-part="input"]');
      const last = inputs.last();
      await inputs.first().click();
      await page.keyboard.type('1234');
      // A click on the box that already has focus selects its character again.
      await last.click();
      expect(
        await last.evaluate((el: HTMLInputElement) => [el.selectionStart, el.selectionEnd]),
      ).toEqual([0, 1]);
      await page.keyboard.type('8');
      expect(await boxes(page)).toBe('1238');
      // Away and back by key: focus selects.
      await page.keyboard.press('ArrowLeft');
      await page.keyboard.press('ArrowRight');
      await page.keyboard.type('7');
      expect(await boxes(page)).toBe('1237');
      // Deleted first.
      await page.keyboard.press('Backspace');
      await page.keyboard.type('6');
      expect(await boxes(page)).toBe('1236');
      expect(await complete()).toEqual(['1234', '1238', '1237', '1236']);
    });

    test('a masked last box drops the extra character too', async ({ page }) => {
      await setContent(
        page,
        `<empty-tortilla-input-otp aria-label="PIN" mask></empty-tortilla-input-otp>`,
      );
      await page.locator('[data-part="input"]').first().click();
      await page.keyboard.type('12345');
      expect(await boxes(page)).toBe('••••');
      expect(await page.locator('empty-tortilla-input-otp').evaluate((el: any) => el.value)).toBe(
        '1234',
      );
    });

    test('Arabic-Indic and Persian digits are taken as digits', async ({ page }) => {
      await setContent(
        page,
        `<empty-tortilla-input-otp aria-label="Code"></empty-tortilla-input-otp>`,
      );
      await page.locator('[data-part="input"]').first().focus();
      await page.keyboard.insertText('١');
      await page.keyboard.insertText('۲');
      expect(await boxes(page)).toBe('12__');
      await page
        .locator('[data-part="input"]')
        .first()
        .evaluate((el) => {
          const data = new DataTransfer();
          data.setData('text/plain', '۹۸۷۶');
          const event = new ClipboardEvent('paste', { bubbles: true, cancelable: true });
          Object.defineProperty(event, 'clipboardData', { value: data });
          el.dispatchEvent(event);
        });
      expect(await boxes(page)).toBe('9876');
      expect(await page.locator('empty-tortilla-input-otp').evaluate((el: any) => el.value)).toBe(
        '9876',
      );
    });

    test('disabled set as a property keeps the code out of the form', async ({ page }) => {
      await setContent(
        page,
        `<form><empty-tortilla-input-otp aria-label="Code" name="code" default-value="1234"></empty-tortilla-input-otp></form>`,
      );
      const otp = page.locator('empty-tortilla-input-otp');
      const sent = () =>
        page.evaluate(() => new FormData(document.querySelector('form')!).has('code'));
      expect(await sent()).toBe(true);
      await otp.evaluate((el: any) => (el.disabled = true));
      await expect(otp).toHaveAttribute('disabled', '');
      expect(await otp.evaluate((el) => el.matches(':disabled'))).toBe(true);
      expect(await sent()).toBe(false);
      await otp.evaluate((el: any) => (el.disabled = false));
      await expect(page.locator('[data-part="input"]').first()).toBeEnabled();
      expect(await sent()).toBe(true);
    });

    test('the label focuses the first box; each box carries the invalid state and the first its description', async ({
      page,
    }) => {
      await setContent(
        page,
        `<empty-tortilla-input-otp label="Code" invalid helper-text="Sent by SMS" error-text="Wrong code"></empty-tortilla-input-otp>`,
      );
      await page.locator('label').click();
      await expect(page.locator('[data-part="input"]').first()).toBeFocused();
      const inputs = page.locator('[data-part="input"]');
      for (let i = 0; i < 4; i++)
        await expect(inputs.nth(i)).toHaveAttribute('aria-invalid', 'true');
      await expect(page.locator('[data-part="group"]')).not.toHaveAttribute('aria-invalid', /.*/);
      await expect(inputs.first()).toHaveAccessibleDescription(/Wrong code/);
      await expect(inputs.first()).toHaveAccessibleDescription(/Sent by SMS/);
      expect((await runAxe(page)).violations).toEqual([]);
    });

    test('value mirrors what was typed, and clearing it twice clears the boxes twice', async ({
      page,
    }) => {
      await setContent(
        page,
        `<empty-tortilla-input-otp aria-label="Code"></empty-tortilla-input-otp>`,
      );
      const otp = page.locator('empty-tortilla-input-otp');
      await page.locator('[data-part="input"]').first().click();
      await page.keyboard.type('1234');
      expect(await otp.evaluate((el: any) => el.value)).toBe('1234');
      await otp.evaluate((el: any) => (el.value = ''));
      await expect.poll(() => boxes(page)).toBe('____');
      await page.locator('[data-part="input"]').first().click();
      await page.keyboard.type('5678');
      await otp.evaluate((el: any) => (el.value = ''));
      await expect.poll(() => boxes(page)).toBe('____');
    });

    test('a value cleared inside the complete handler leaves every box empty', async ({ page }) => {
      await setContent(
        page,
        `<empty-tortilla-input-otp aria-label="Code"></empty-tortilla-input-otp>`,
      );
      await page
        .locator('empty-tortilla-input-otp')
        .evaluate((el: any) =>
          el.addEventListener('emptyTortillaInputOtpComplete', () => (el.value = '')),
        );
      await page.locator('[data-part="input"]').first().click();
      await page.keyboard.type('1234');
      await expect.poll(() => boxes(page)).toBe('____');
    });
  });
});
