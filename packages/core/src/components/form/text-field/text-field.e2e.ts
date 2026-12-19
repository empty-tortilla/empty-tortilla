import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe, spyOnEvent } from '../../../e2e-utils';

test.describe('empty-tortilla-text-field', () => {
  test('renders a visible label and input', async ({ page }) => {
    await setContent(page, '<empty-tortilla-text-field label="Email"></empty-tortilla-text-field>');
    await expect(page.locator('label')).toBeVisible();
    await expect(page.locator('input')).toBeVisible();
  });

  test('label htmlFor matches input id', async ({ page }) => {
    await setContent(page, '<empty-tortilla-text-field label="Email"></empty-tortilla-text-field>');
    const inputId = await page.locator('input').getAttribute('id');
    const labelFor = await page.locator('label').getAttribute('for');
    expect(inputId).toBeTruthy();
    expect(labelFor).toBe(inputId);
  });

  test('typing in input emits emptyTortillaTextFieldInput with the typed value', async ({
    page,
  }) => {
    await setContent(page, '<empty-tortilla-text-field label="Name"></empty-tortilla-text-field>');
    const getEvents = await spyOnEvent(page, 'emptyTortillaTextFieldInput');
    await page.locator('input').fill('hello');
    const events = await getEvents();
    expect(events.length).toBeGreaterThan(0);
    expect(events[events.length - 1]).toBe('hello');
  });

  test('invalid state shows error span with role="alert"', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-text-field label="Email" invalid error-text="Invalid email"></empty-tortilla-text-field>',
    );
    const errorSpan = page.locator('[data-part="error"]');
    await expect(errorSpan).toBeVisible();
    await expect(errorSpan).toHaveAttribute('role', 'alert');
    await expect(errorSpan).toContainText('Invalid email');
  });

  test('disabled input has disabled attribute', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-text-field label="Email" disabled></empty-tortilla-text-field>',
    );
    await expect(page.locator('input')).toBeDisabled();
  });

  test('disabled state sets data-state="disabled" on root', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-text-field label="Email" disabled></empty-tortilla-text-field>',
    );
    await expect(
      page.locator('empty-tortilla-text-field > [data-empty-tortilla-component-name="text-field"]'),
    ).toHaveAttribute('data-state', 'disabled');
  });

  test('invalid state sets aria-invalid on input', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-text-field label="Email" invalid error-text="Invalid email"></empty-tortilla-text-field>',
    );
    await expect(page.locator('input')).toHaveAttribute('aria-invalid', 'true');
  });

  test('required state sets aria-required on input', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-text-field label="Email" required></empty-tortilla-text-field>',
    );
    await expect(page.locator('input')).toHaveAttribute('aria-required', 'true');
  });

  test('helper text is rendered', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-text-field label="Email" helper-text="We will never share your email"></empty-tortilla-text-field>',
    );
    await expect(page.locator('[data-part="helper"]')).toContainText(
      'We will never share your email',
    );
  });

  test('emptyTortillaTextFieldChange emits on change event', async ({ page }) => {
    await setContent(page, '<empty-tortilla-text-field label="Name"></empty-tortilla-text-field>');
    const getEvents = await spyOnEvent(page, 'emptyTortillaTextFieldChange');
    await page.locator('input').fill('hello');
    await page.locator('input').dispatchEvent('change');
    const events = await getEvents();
    expect(events.length).toBeGreaterThan(0);
    expect(events[events.length - 1]).toBe('hello');
  });

  test('axe audit passes — default state', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-text-field label="Email address"></empty-tortilla-text-field>',
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — invalid state', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-text-field label="Email" invalid error-text="Enter a valid email"></empty-tortilla-text-field>',
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — disabled state', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-text-field label="Email" disabled></empty-tortilla-text-field>',
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('character count: counts as you type, and a soft maxlength turns the field invalid', async ({
    page,
  }) => {
    await setContent(
      page,
      '<form id="f"><empty-tortilla-text-field label="Bio" show-count maxlength="5"></empty-tortilla-text-field></form>',
    );
    const count = page.locator('[data-part="count"]');
    await expect(count).toHaveText('0 / 5');
    await page.locator('input').fill('Hey');
    await expect(count).toHaveText('3 / 5');
    await page.locator('input').fill('Hey there');
    await expect(count).toHaveText('4 over the limit');
    await expect(count).toHaveAttribute('data-state', 'over');
    await expect(page.locator('input')).toHaveAttribute('aria-invalid', 'true');
    expect(
      await page.evaluate(() => document.querySelector<HTMLFormElement>('#f')!.checkValidity()),
    ).toBe(false);
    await expect(page.locator('[data-part="count-status"]')).toHaveText('4 over the limit', {
      timeout: 2000,
    });
    await page.locator('input').fill('Hey');
    expect(
      await page.evaluate(() => document.querySelector<HTMLFormElement>('#f')!.checkValidity()),
    ).toBe(true);
    expect((await runAxe(page)).violations).toEqual([]);
  });

  test('ariaLabel names the input; with no label no empty <label> is rendered', async ({
    page,
  }) => {
    await setContent(
      page,
      '<empty-tortilla-text-field aria-label="Search" placeholder="Find…"></empty-tortilla-text-field>',
    );
    await expect(page.locator('input')).toHaveAccessibleName('Search');
    await expect(page.locator('label')).toHaveCount(0);
    expect((await runAxe(page)).violations).toEqual([]);
  });

  test('placeholder-only field falls back to the placeholder for its name', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-text-field placeholder="Search"></empty-tortilla-text-field>',
    );
    await expect(page.locator('label')).toHaveCount(0);
    await expect(page.locator('input')).toHaveAccessibleName('Search');
  });

  test('ariaLabelledby names the input from another element', async ({ page }) => {
    await setContent(
      page,
      '<span id="col">Quantity</span><empty-tortilla-text-field aria-labelledby="col"></empty-tortilla-text-field>',
    );
    await expect(page.locator('input')).toHaveAccessibleName('Quantity');
  });

  test('a slotted label still renders the <label>', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-text-field><span slot="label">Email</span></empty-tortilla-text-field>',
    );
    await expect(page.locator('input')).toHaveAccessibleName('Email');
  });

  test('with showCount the description read on focus has the count, and stands still while typing', async ({
    page,
  }) => {
    // The browser's own description, as a reader gets it. NVDA speaks a focused field's
    // description each time it changes: "Up to 12 characters. 1 / 12" after every key.
    await setContent(
      page,
      `<empty-tortilla-text-field label="Display name" show-count maxlength="12"
        helper-text="Up to 12 characters." value="Ada"></empty-tortilla-text-field>
      <button id="after">after</button>`,
    );
    const input = page.locator('input');
    await expect(input).toHaveAccessibleDescription('Up to 12 characters. 3 / 12');
    await input.focus();
    await page.keyboard.press('End');
    await page.keyboard.type(' Lovelace');
    await expect(page.locator('[data-part="count"]')).toHaveText('12 / 12');
    await expect(page.locator('[data-part="count-status"]')).toHaveText('12 / 12');
    await expect(input).toHaveAccessibleDescription('Up to 12 characters. 3 / 12');
    await page.locator('#after').focus();
    await expect(input).toHaveAccessibleDescription('Up to 12 characters. 12 / 12');
    expect((await runAxe(page)).violations).toEqual([]);
  });

  test('slotted helper text is in the input aria-describedby', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-text-field label="Email"><span slot="helper">Work address</span></empty-tortilla-text-field>',
    );
    await expect(page.locator('input')).toHaveAccessibleDescription('Work address');
  });

  // The count and the copy of it the description points at are handed to the composed field's
  // slot. What is not meant to be seen there must stay unseen however it arrives: switched on
  // after the first render, or joined by a sibling later.
  test.describe('what the count does not show stays unseen', () => {
    /** The count texts a sighted user gets: every element showing one. */
    const drawn = (page: import('@playwright/test').Page, text: RegExp) =>
      page.evaluate((source) => {
        const re = new RegExp(source);
        return Array.from(document.querySelectorAll('empty-tortilla-text-field span'))
          .filter((el) => !el.querySelector('span') && re.test(el.textContent ?? ''))
          .filter((el) => {
            const r = el.getBoundingClientRect();
            return r.width > 1 && r.height > 1 && getComputedStyle(el).visibility !== 'hidden';
          })
          .map((el) => el.getAttribute('data-part') ?? el.id);
      }, text.source);

    test('showCount switched on after the first render draws one count', async ({ page }) => {
      await setContent(
        page,
        '<empty-tortilla-text-field label="Name" maxlength="40" value="Ada Lovelace"></empty-tortilla-text-field>',
      );
      await page.evaluate(() => {
        (
          document.querySelector('empty-tortilla-text-field') as HTMLElement & {
            showCount: boolean;
          }
        ).showCount = true;
      });
      await expect(page.locator('[data-part="count"]')).toHaveText('12 / 40');
      await expect(page.locator('input')).toHaveAccessibleDescription('12 / 40');
      expect(await drawn(page, /12 \/ 40/)).toEqual(['count']);
      // Off and on again, and after typing and leaving: still one.
      await page.evaluate(() => {
        const el = document.querySelector('empty-tortilla-text-field') as HTMLElement & {
          showCount: boolean;
        };
        el.showCount = false;
      });
      await expect(page.locator('[data-part="count"]')).toHaveCount(0);
      await page.evaluate(() => {
        const el = document.querySelector('empty-tortilla-text-field') as HTMLElement & {
          showCount: boolean;
        };
        el.showCount = true;
      });
      await expect(page.locator('[data-part="count"]')).toHaveText('12 / 40');
      expect(await drawn(page, /12 \/ 40/)).toEqual(['count']);
      await page.locator('input').fill('Ada');
      await page.locator('input').blur();
      await expect(page.locator('input')).toHaveAccessibleDescription('3 / 40');
      expect(await drawn(page, /3 \/ 40/)).toEqual(['count']);
    });

    test('the copy that joins the description on blur is not drawn', async ({ page }) => {
      await setContent(
        page,
        `<empty-tortilla-text-field label="Tags" show-count maxwords="20" threshold="75"
          count-label="{count} of {max} words" value="one two three"></empty-tortilla-text-field>`,
      );
      const input = page.locator('input');
      // Under the threshold: no count, and no copy of it.
      expect(await drawn(page, /words/)).toEqual([]);
      await input.fill('a b c d e f g h i j k l m n o p');
      await expect(page.locator('[data-part="count"]')).toBeVisible();
      await input.blur();
      await expect(input).toHaveAccessibleDescription('16 of 20 words');
      expect(await drawn(page, /16 of 20 words/)).toEqual(['count']);
      // Back in, more words, out again: the count that showed still shows, once.
      await input.fill('a b c d e f g h i j k l m n o p q r');
      await input.blur();
      await expect(input).toHaveAccessibleDescription('18 of 20 words');
      expect(await drawn(page, /18 of 20 words/)).toEqual(['count']);
    });

    test('showCount switched on under the threshold shows no count until the text reaches it', async ({
      page,
    }) => {
      await setContent(
        page,
        '<empty-tortilla-text-field label="Tags" maxwords="5" threshold="80" count-label="{count} / {max}"></empty-tortilla-text-field>',
      );
      await page.evaluate(() => {
        (
          document.querySelector('empty-tortilla-text-field') as HTMLElement & {
            showCount: boolean;
          }
        ).showCount = true;
      });
      const count = page.locator('[data-part="count"]');
      await expect(count).toHaveText('0 / 5');
      await expect(count).toBeHidden();
      const input = page.locator('input');
      await input.fill('a b c');
      await expect(count).toBeHidden();
      await input.fill('a b c d');
      await expect(count).toBeVisible();
      await expect(input).toBeFocused();
      await input.fill('a b');
      await expect(count).toBeHidden();
      // Leaving and coming back changes nothing of it.
      await input.blur();
      await expect(count).toBeHidden();
      await input.fill('a b c d e');
      await input.blur();
      await expect(count).toBeVisible();
      expect(await drawn(page, /5 \/ 5/)).toEqual(['count']);
    });
  });
});
