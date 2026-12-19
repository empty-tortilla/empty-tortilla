import { test, expect } from '../../../e2e-fixtures';
import {
  setContent,
  runAxe,
  spyOnEvent,
  touchDrag,
  touchInput,
  TOUCH_CONTEXT,
  hasTouchInput,
  NO_TOUCH_INPUT,
  isWebKit,
  WEBKIT_NO_PAN,
} from '../../../e2e-utils';

test.describe('empty-tortilla-number-field', () => {
  test('renders label, input[role=spinbutton], increment and decrement buttons', async ({
    page,
  }) => {
    await setContent(
      page,
      '<empty-tortilla-number-field label="Quantity"></empty-tortilla-number-field>',
    );
    await expect(page.locator('label')).toBeVisible();
    await expect(page.locator('input[role="spinbutton"]')).toBeVisible();
    await expect(page.locator('[data-part="increment-button"]')).toBeVisible();
    await expect(page.locator('[data-part="decrement-button"]')).toBeVisible();
  });

  test('clicking increment button increments value and emits emptyTortillaNumberFieldChange', async ({
    page,
  }) => {
    await setContent(
      page,
      '<empty-tortilla-number-field label="Quantity" value="5"></empty-tortilla-number-field>',
    );
    const getEvents = await spyOnEvent(page, 'emptyTortillaNumberFieldChange');
    await page.locator('[data-part="increment-button"]').click();
    await expect(page.locator('input[role="spinbutton"]')).toHaveValue('6');
    const events = await getEvents();
    expect(events).toHaveLength(1);
    expect(events[0]).toBe(6);
  });

  test('clicking decrement button decrements value', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-number-field label="Quantity" value="5"></empty-tortilla-number-field>',
    );
    await page.locator('[data-part="decrement-button"]').click();
    await expect(page.locator('input[role="spinbutton"]')).toHaveValue('4');
  });

  test('label htmlFor matches input id', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-number-field label="Quantity"></empty-tortilla-number-field>',
    );
    const inputId = await page.locator('input[role="spinbutton"]').getAttribute('id');
    const labelFor = await page.locator('label').getAttribute('for');
    expect(inputId).toBeTruthy();
    expect(labelFor).toBe(inputId);
  });

  test('disabled state: input and buttons are disabled', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-number-field label="Quantity" disabled></empty-tortilla-number-field>',
    );
    await expect(page.locator('input[role="spinbutton"]')).toBeDisabled();
    await expect(page.locator('[data-part="increment-button"]')).toBeDisabled();
    await expect(page.locator('[data-part="decrement-button"]')).toBeDisabled();
  });

  test('disabled state sets data-state="disabled" on root', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-number-field label="Quantity" disabled></empty-tortilla-number-field>',
    );
    await expect(
      page.locator(
        'empty-tortilla-number-field > [data-empty-tortilla-component-name="number-field"]',
      ),
    ).toHaveAttribute('data-state', 'disabled');
  });

  test('invalid state renders error text with role="alert"', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-number-field label="Quantity" invalid error-text="Must be positive"></empty-tortilla-number-field>',
    );
    const error = page.locator('[data-part="error"]');
    await expect(error).toBeVisible();
    await expect(error).toHaveAttribute('role', 'alert');
    await expect(error).toContainText('Must be positive');
  });

  test('invalid state sets aria-invalid on input', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-number-field label="Quantity" invalid></empty-tortilla-number-field>',
    );
    await expect(page.locator('input[role="spinbutton"]')).toHaveAttribute('aria-invalid', 'true');
  });

  test('helper text is rendered', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-number-field label="Quantity" helper-text="Enter a number between 1 and 100"></empty-tortilla-number-field>',
    );
    await expect(page.locator('[data-part="helper"]')).toContainText(
      'Enter a number between 1 and 100',
    );
  });

  test('increment button is disabled when at max', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-number-field label="Quantity" value="10" max="10"></empty-tortilla-number-field>',
    );
    await expect(page.locator('[data-part="increment-button"]')).toBeDisabled();
  });

  test('decrement button is disabled when at min', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-number-field label="Quantity" value="0" min="0"></empty-tortilla-number-field>',
    );
    await expect(page.locator('[data-part="decrement-button"]')).toBeDisabled();
  });

  test('axe audit passes — default', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-number-field label="Quantity"></empty-tortilla-number-field>',
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — invalid', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-number-field label="Quantity" invalid error-text="Must be positive"></empty-tortilla-number-field>',
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — disabled', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-number-field label="Quantity" disabled></empty-tortilla-number-field>',
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('keyboard: arrows step, Shift+Arrow and PageUp large-step, Home/End jump', async ({
    page,
  }) => {
    await setContent(
      page,
      '<empty-tortilla-number-field label="Qty" value="10" min="0" max="200"></empty-tortilla-number-field>',
    );
    const input = page.locator('input[role="spinbutton"]');
    await input.focus();
    await page.keyboard.press('ArrowUp');
    await expect(input).toHaveAttribute('aria-valuenow', '11');
    await page.keyboard.press('Shift+ArrowUp');
    await expect(input).toHaveAttribute('aria-valuenow', '21');
    await page.keyboard.press('PageDown');
    await expect(input).toHaveAttribute('aria-valuenow', '11');
    await page.keyboard.press('End');
    await expect(input).toHaveValue('200');
    await page.keyboard.press('Home');
    await expect(input).toHaveValue('0');
  });

  test('keyboard: Shift+Home selects the text instead of jumping to min', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-number-field label="Qty" value="50" min="0" max="100"></empty-tortilla-number-field>',
    );
    const input = page.locator('input[role="spinbutton"]');
    await input.focus();
    await page.keyboard.press('End');
    await expect(input).toHaveValue('100');
    await page.keyboard.press('ArrowDown');
    await expect(input).toHaveValue('99');
    // The caret at the end of the text, wherever the re-render left it.
    await input.evaluate((el: HTMLInputElement) => el.setSelectionRange(2, 2));
    await page.keyboard.press('Shift+Home');
    await expect(input).toHaveAttribute('aria-valuenow', '99');
    expect(
      await input.evaluate((el: HTMLInputElement) => [el.selectionStart, el.selectionEnd]),
    ).toEqual([0, 2]);
  });

  test('press and hold on increment repeats the step until released', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-number-field label="Qty" value="0"></empty-tortilla-number-field>',
    );
    const button = page.locator('[data-part="increment-button"]');
    await button.hover();
    await page.mouse.down();
    // Holds the button for 900 ms: long enough for the auto-repeat to run several steps.
    await page.waitForTimeout(900);
    await page.mouse.up();
    const held = Number(
      await page.locator('input[role="spinbutton"]').getAttribute('aria-valuenow'),
    );
    expect(held).toBeGreaterThan(3);
    // negative check: the repeat stops on release
    await page.waitForTimeout(200);
    await expect(page.locator('input[role="spinbutton"]')).toHaveAttribute(
      'aria-valuenow',
      String(held),
    );
    // A plain click is still exactly one step.
    await button.click();
    await expect(page.locator('input[role="spinbutton"]')).toHaveAttribute(
      'aria-valuenow',
      String(held + 1),
    );
  });

  test('shows the value in the locale (de-DE grouping and decimal comma)', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-number-field label="Qty" value="1234.5" locale="de-DE"></empty-tortilla-number-field>',
    );
    await expect(page.locator('input[role="spinbutton"]')).toHaveValue('1.234,5');
  });

  test.describe('a group separator only where it groups', () => {
    const state = (page: import('@playwright/test').Page) =>
      page.locator('empty-tortilla-number-field').evaluate((el) => {
        const field = el as unknown as { value: number | null; validity: ValidityState };
        return { value: field.value, bad: field.validity.badInput };
      });

    test("the other convention's decimal mark is refused at once, not read as a group", async ({
      page,
    }) => {
      await setContent(
        page,
        '<empty-tortilla-number-field label="Betrag" value="7" locale="de-DE"></empty-tortilla-number-field>',
      );
      const input = page.getByRole('spinbutton');
      const inputs = await spyOnEvent(page, 'emptyTortillaNumberFieldInput');
      await input.fill('');
      await input.pressSequentially('3000.5');
      // Not 30 005: no number, and the field says so as soon as the point follows four digits.
      expect(await state(page)).toEqual({ value: null, bad: true });
      await expect(input).toHaveAttribute('aria-invalid', 'true');
      await expect(page.locator('[data-part="error"]')).toHaveText('Enter a number.');
      expect(await inputs()).toEqual([null, 3, 30, 300, 3000, null]);
      await input.blur();
      await expect(input).toHaveValue('3000.5');
      // Fixed with the locale's own mark.
      await input.fill('3000,5');
      expect(await state(page)).toEqual({ value: 3000.5, bad: false });
      await input.blur();
      await expect(input).toHaveValue('3.000,5');
      await expect(input).not.toHaveAttribute('aria-invalid', 'true');
    });

    test('a grouped number is typed without an error on the way, and refused only if left short', async ({
      page,
    }) => {
      await setContent(
        page,
        `<empty-tortilla-number-field label="Amount" locale="en-US"></empty-tortilla-number-field>
         <button id="after">After</button>`,
      );
      const input = page.getByRole('spinbutton');
      await input.focus();
      for (const [key, value] of [
        ['1', 1],
        [',', null],
        ['2', null],
        ['3', null],
        ['4', 1234],
      ] as const) {
        await page.keyboard.type(key);
        expect(await state(page)).toEqual({ value, bad: false });
        await expect(input).not.toHaveAttribute('aria-invalid', 'true');
      }
      await page.keyboard.press('Tab');
      await expect(input).toHaveValue('1,234');
      expect(await state(page)).toEqual({ value: 1234, bad: false });

      // Left at "1,5": the text stays, with the error.
      await input.fill('1,5');
      expect(await state(page)).toEqual({ value: null, bad: false });
      await page.keyboard.press('Tab');
      await expect(page.locator('#after')).toBeFocused();
      await expect(input).toHaveValue('1,5');
      expect(await state(page)).toEqual({ value: null, bad: true });
      await expect(input).toHaveAttribute('aria-invalid', 'true');
    });

    test('Enter on a number left short does not submit it', async ({ page }) => {
      await setContent(
        page,
        `<form id="f"><empty-tortilla-number-field name="qty" label="Qty" value="2" locale="en-US"></empty-tortilla-number-field></form>`,
      );
      await page.evaluate(() => {
        const form = document.getElementById('f') as HTMLFormElement;
        const sent: string[] = [];
        (window as unknown as { sent: string[] }).sent = sent;
        form.addEventListener('submit', (e) => {
          e.preventDefault();
          sent.push(String(new FormData(form).get('qty')));
        });
      });
      const input = page.getByRole('spinbutton');
      const sent = () => page.evaluate(() => (window as unknown as { sent: string[] }).sent);
      await input.fill('1,5');
      await page.keyboard.press('Enter');
      await expect(input).toHaveAttribute('aria-invalid', 'true');
      expect(await state(page)).toEqual({ value: null, bad: true });
      expect(await sent()).toEqual([]);
      // Fixed, Enter submits: once, and nothing was sent for the refused text before it.
      await input.fill('1.5');
      await page.keyboard.press('Enter');
      await expect.poll(sent).toEqual(['1.5']);
    });
  });

  test('ariaLabel names the spinbutton when there is no visible label', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-number-field aria-label="Quantity" value="1"></empty-tortilla-number-field>',
    );
    await expect(page.getByRole('spinbutton')).toHaveAccessibleName('Quantity');
    expect((await runAxe(page)).violations).toEqual([]);
  });

  const now = (page: import('@playwright/test').Page) =>
    page
      .locator('input[role="spinbutton"]')
      .getAttribute('aria-valuenow')
      .then((v) => Number(v));

  test.describe('step on click, focus at a bound, announcements', () => {
    test('a press dragged off the button changes nothing; the next Space still steps', async ({
      page,
    }) => {
      await setContent(
        page,
        '<empty-tortilla-number-field label="Qty" value="5"></empty-tortilla-number-field>',
      );
      const inc = page.locator('[data-part="increment-button"]');
      const box = (await inc.boundingBox())!;
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width / 2, box.y + 200, { steps: 5 });
      await page.mouse.up();
      expect(await now(page)).toBe(5);
      await inc.focus();
      await page.keyboard.press('Space');
      await expect.poll(() => now(page)).toBe(6);
    });

    test('a hold to the maximum, then Enter on Decrement, steps down', async ({ page }) => {
      await setContent(
        page,
        '<empty-tortilla-number-field label="Qty" value="3" max="5"></empty-tortilla-number-field>',
      );
      const inc = page.locator('[data-part="increment-button"]');
      await inc.hover();
      await page.mouse.down();
      // Holds long enough for the auto-repeat to reach the max.
      await page.waitForTimeout(800);
      await page.mouse.up();
      await expect.poll(() => now(page)).toBe(5);
      await page.locator('[data-part="decrement-button"]').focus();
      await page.keyboard.press('Enter');
      await expect.poll(() => now(page)).toBe(4);
    });

    test('Enter up to the maximum keeps focus on Increment, inert, and announces', async ({
      page,
    }) => {
      await setContent(
        page,
        '<empty-tortilla-number-field label="Qty" value="3" max="5" locale="de-DE"></empty-tortilla-number-field>',
      );
      const inc = page.locator('[data-part="increment-button"]');
      await inc.focus();
      await page.keyboard.press('Enter');
      await expect(page.getByRole('status')).toHaveText('4');
      await page.keyboard.press('Enter');
      await expect.poll(() => now(page)).toBe(5);
      await expect(inc).toBeFocused();
      await expect(inc).toHaveAttribute('aria-disabled', 'true');
      await expect(page.getByRole('status')).toHaveText('5');
      const changes = await spyOnEvent(page, 'emptyTortillaNumberFieldChange');
      await page.keyboard.press('Enter');
      expect(await changes()).toEqual([]);
      expect((await runAxe(page)).violations).toEqual([]);
    });
  });

  test('the field is one Tab stop: the step buttons are out of the Tab order', async ({ page }) => {
    await setContent(
      page,
      `<button id="before">Before</button>
       <empty-tortilla-number-field label="Qty" value="5"></empty-tortilla-number-field>
       <button id="after">After</button>`,
    );
    const field = page.getByRole('spinbutton');
    await page.locator('#before').focus();
    await page.keyboard.press('Tab');
    await expect(field).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('#after')).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(field).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(page.locator('#before')).toBeFocused();
    // Still buttons: named, focusable by a reader's cursor, pressed by Enter.
    const inc = page.getByRole('button', { name: 'Increment' });
    await expect(inc).toHaveAttribute('tabindex', '-1');
    await expect(page.getByRole('button', { name: 'Decrement' })).toHaveAttribute('tabindex', '-1');
    await inc.focus();
    await expect(inc).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(field).toHaveAttribute('aria-valuenow', '6');
  });

  test.describe('touch @mobile', { tag: '@mobile' }, () => {
    test.skip(({ browserName }) => !hasTouchInput(browserName), NO_TOUCH_INPUT);
    test.use(TOUCH_CONTEXT);

    test('a page scroll that starts on Increment does not step, and swallows no later activation', async ({
      page,
    }) => {
      test.skip(isWebKit(page), WEBKIT_NO_PAN);
      await setContent(
        page,
        `<div style="height: 400px"></div><empty-tortilla-number-field label="Qty" value="5"></empty-tortilla-number-field><div style="height: 3000px"></div>`,
      );
      const inc = page.locator('[data-part="increment-button"]');
      const box = (await inc.boundingBox())!;
      const x = box.x + box.width / 2;
      const y = box.y + box.height / 2;
      // A finger lands on the button and moves up: the page scrolls.
      await touchDrag(page, { x, y }, { x, y: y - 200 }, { steps: 10 });
      expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
      expect(await now(page)).toBe(5);
      await inc.evaluate((el: HTMLElement) => el.click());
      await expect.poll(() => now(page)).toBe(6);
    });

    test('a finger held on Increment repeats, and lifting it adds no step', async ({
      page,
      browserName,
    }) => {
      await setContent(
        page,
        '<empty-tortilla-number-field label="Qty" value="0"></empty-tortilla-number-field>',
      );
      const inc = page.locator('[data-part="increment-button"]');
      // What the button hears, and the value as each arrives: the component's own value, which
      // a step writes at once (the input's `aria-valuenow` follows a render later, and a
      // release that fell between a step and its render read one short, about once in thirty).
      await inc.evaluate((el) => {
        const seen: string[] = [];
        (window as unknown as { seen: string[] }).seen = seen;
        const field = document.querySelector('empty-tortilla-number-field') as unknown as {
          value: number | null;
        };
        for (const type of ['pointerdown', 'pointerup', 'pointerleave', 'click'])
          el.addEventListener(type, () => seen.push(`${type}@${field.value}`));
      });
      const box = (await inc.boundingBox())!;
      const touch = await touchInput(page);
      await touch.set([{ x: box.x + box.width / 2, y: box.y + box.height / 2 }]);
      // Held for a second: the repeat starts at 400 ms.
      await page.waitForTimeout(1000);
      const held = await now(page);
      expect(held).toBeGreaterThan(3);
      await touch.release();
      // The finger "leaves" as it lifts, and a click may follow: neither steps once more.
      await page.waitForTimeout(400);
      const seen = await page.evaluate(() => (window as unknown as { seen: string[] }).seen);
      const up = seen.find((s) => s.startsWith('pointerup@'))!;
      const released = Number(up.split('@')[1]);
      // Chromium is where the finger is seen to leave after its pointerup, with a click behind.
      if (browserName === 'chromium')
        expect(seen.some((s) => s.startsWith('pointerleave@'))).toBe(true);
      expect(await now(page)).toBe(released);
      // Said once, with the value the hold ended on.
      await expect(page.getByRole('status')).toHaveText(String(released));
      // A tap afterwards is one step.
      await inc.tap();
      await expect.poll(() => now(page)).toBe(released + 1);
    });
  });
});
