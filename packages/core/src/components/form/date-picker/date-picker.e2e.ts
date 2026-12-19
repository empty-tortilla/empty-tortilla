import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe, spyOnEvent } from '../../../e2e-utils';
import { dispatchKey, virtualInput } from '../../../e2e-keys';

// Use a fixed date to keep tests deterministic.
const PICKER = `
<empty-tortilla-date-picker label="Appointment" placeholder="Pick a date" value="2026-03-16">
</empty-tortilla-date-picker>
`;

const PICKER_NO_VALUE = `
<empty-tortilla-date-picker label="Appointment" placeholder="Pick a date">
</empty-tortilla-date-picker>
`;

test.describe('empty-tortilla-date-picker', { tag: '@mobile' }, () => {
  test('renders trigger with placeholder when no value', async ({ page }) => {
    await setContent(page, PICKER_NO_VALUE);
    const trigger = page.locator('[data-part="trigger"]');
    await expect(trigger).toBeVisible();
    await expect(trigger).toHaveAttribute('placeholder', 'Pick a date');
    await expect(trigger).toHaveValue('');
  });

  test('renders formatted date in trigger when value is pre-set', async ({ page }) => {
    await setContent(page, PICKER);
    await expect(page.locator('[data-part="trigger"]')).not.toHaveValue('');
  });

  test('panel is hidden by default', async ({ page }) => {
    await setContent(page, PICKER);
    await expect(page.locator('[data-part="panel"]')).toBeHidden();
  });

  test('clicking trigger opens the panel', async ({ page }) => {
    await setContent(page, PICKER);
    await page.locator('[data-part="trigger"]').click();
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
  });

  test('panel has role="dialog" and is not aria-modal', async ({ page }) => {
    await setContent(page, PICKER);
    await page.locator('[data-part="trigger"]').click();
    const panel = page.locator('[data-part="panel"]');
    await expect(panel).toHaveAttribute('role', 'dialog');
    await expect(panel).not.toHaveAttribute('aria-modal', /.*/);
  });

  test('trigger has aria-haspopup="dialog"', async ({ page }) => {
    await setContent(page, PICKER);
    await expect(page.locator('[data-part="trigger"]')).toHaveAttribute('aria-haspopup', 'dialog');
  });

  test('trigger has aria-expanded="false" when closed', async ({ page }) => {
    await setContent(page, PICKER);
    await expect(page.locator('[data-part="trigger"]')).toHaveAttribute('aria-expanded', 'false');
  });

  test('trigger has aria-expanded="true" when open', async ({ page }) => {
    await setContent(page, PICKER);
    await page.locator('[data-part="trigger"]').click();
    await expect(page.locator('[data-part="trigger"]')).toHaveAttribute('aria-expanded', 'true');
  });

  test('calendar grid is rendered inside the panel', async ({ page }) => {
    await setContent(page, PICKER);
    await page.locator('[data-part="trigger"]').click();
    await expect(page.locator('[data-part="grid"]')).toBeVisible();
  });

  test('day buttons have aria-label and day cells have aria-selected', async ({ page }) => {
    await setContent(page, PICKER);
    await page.locator('[data-part="trigger"]').click();
    const firstBtn = page.locator('[data-part="day-button"]').first();
    await expect(firstBtn).toHaveAttribute('aria-label');
    const firstCell = page.locator('[data-part="day-cell"]').first();
    await expect(firstCell).toHaveAttribute('aria-selected');
  });

  test('clicking a day emits emptyTortillaDatePickerChange with ISO date', async ({ page }) => {
    await setContent(page, PICKER_NO_VALUE);
    const getEvents = await spyOnEvent(page, 'emptyTortillaDatePickerChange');
    await page.locator('[data-part="trigger"]').click();
    await page.locator('[data-part="panel"]').waitFor({ state: 'visible' });
    // Click a day that is not disabled
    await page.locator('[data-part="day-button"]:not([aria-disabled="true"])').first().click();
    const events = await getEvents();
    expect(events).toHaveLength(1);
    // Value should be a YYYY-MM-DD string
    expect(events[0]).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  test('clicking a day closes the panel', async ({ page }) => {
    await setContent(page, PICKER_NO_VALUE);
    await page.locator('[data-part="trigger"]').click();
    await page.locator('[data-part="panel"]').waitFor({ state: 'visible' });
    await page.locator('[data-part="day-button"]:not([aria-disabled="true"])').first().click();
    await expect(page.locator('[data-part="panel"]')).toBeHidden();
  });

  test('selected day has aria-selected="true"', async ({ page }) => {
    await setContent(page, PICKER);
    await page.locator('[data-part="trigger"]').click();
    const selected = page.locator('[data-part="day-cell"][aria-selected="true"]');
    await expect(selected).toHaveCount(1);
  });

  test('pressing Escape closes the panel', async ({ page }) => {
    await setContent(page, PICKER);
    await page.locator('[data-part="trigger"]').click();
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-part="panel"]')).toBeHidden();
  });

  test('emits emptyTortillaDatePickerOpen when opened and Close when closed', async ({ page }) => {
    await setContent(page, PICKER);
    const opened = await spyOnEvent(page, 'emptyTortillaDatePickerOpen');
    const closed = await spyOnEvent(page, 'emptyTortillaDatePickerClose');
    await page.locator('[data-part="trigger"]').click();
    await page.keyboard.press('Escape');
    await expect
      .poll(async () => [(await opened()).length, (await closed()).length])
      .toEqual([1, 1]);
  });

  test('clicking outside closes the panel', async ({ page }) => {
    await setContent(page, PICKER);
    await page.locator('[data-part="trigger"]').click();
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
    await page.mouse.click(1, 1);
    await expect(page.locator('[data-part="panel"]')).toBeHidden();
  });

  test('a date before minDate has aria-disabled="true"', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-date-picker label="Date" value="2026-03-16" min-date="2026-03-14"></empty-tortilla-date-picker>`,
    );
    await page.locator('[data-part="trigger"]').click();
    // The day cell for March 1 should be disabled (before the 14th)
    const disabledDay = page.locator('[data-part="day-button"][aria-disabled="true"]').first();
    await expect(disabledDay).toBeVisible();
  });

  test('a disabled date cannot be selected', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-date-picker label="Date" value="2026-03-16" min-date="2026-03-16"></empty-tortilla-date-picker>`,
    );
    const getEvents = await spyOnEvent(page, 'emptyTortillaDatePickerChange');
    await page.locator('[data-part="trigger"]').click();
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
    // Click a disabled day (forced, since it may be visually identical)
    await page
      .locator('[data-part="day-button"][aria-disabled="true"]')
      .first()
      .click({ force: true });
    const events = await getEvents();
    expect(events).toHaveLength(0);
  });

  test('previous-button navigates to previous month', async ({ page }) => {
    await setContent(page, PICKER);
    await page.locator('[data-part="trigger"]').click();
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
    const before = await page.locator('[data-part="month-year"]').textContent();
    await page.locator('[data-part="previous-button"]').click();
    await expect(page.locator('[data-part="month-year"]')).not.toHaveText(before!);
  });

  test('next-button navigates to next month', async ({ page }) => {
    await setContent(page, PICKER);
    await page.locator('[data-part="trigger"]').click();
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
    const before = await page.locator('[data-part="month-year"]').textContent();
    await page.locator('[data-part="next-button"]').click();
    await expect(page.locator('[data-part="month-year"]')).not.toHaveText(before!);
  });

  test('disabled picker has disabled trigger', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-date-picker label="Date" disabled></empty-tortilla-date-picker>`,
    );
    await expect(page.locator('[data-part="trigger"]')).toBeDisabled();
  });

  test('helper text is rendered', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-date-picker label="Date" helper-text="Pick your travel date"></empty-tortilla-date-picker>`,
    );
    await expect(page.locator('[data-part="helper"]')).toContainText('Pick your travel date');
  });

  test('invalid state renders error with role="alert"', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-date-picker label="Date" invalid error-text="Date is required"></empty-tortilla-date-picker>`,
    );
    const error = page.locator('[data-part="error"]');
    await expect(error).toBeVisible();
    await expect(error).toHaveAttribute('role', 'alert');
    await expect(error).toContainText('Date is required');
  });

  test('axe audit passes — closed', async ({ page }) => {
    await setContent(page, PICKER);
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — open', async ({ page }) => {
    await setContent(page, PICKER);
    await page.locator('[data-part="trigger"]').click();
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });
  test('paging inside the panel keeps the grid reachable by keyboard', async ({ page }) => {
    // The picker embeds empty-tortilla-calendar, so it inherits the grid's roving
    // tabindex: before the fix, paging to another month left no tabbable day and the
    // keyboard could not select at all from there.
    await setContent(
      page,
      `<empty-tortilla-date-picker id="dp" label="Date" value="2024-06-15"></empty-tortilla-date-picker>`,
    );
    await page.locator('[data-part="trigger"]').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
    // Opening moves focus into the grid; wait for that before paging, or the two
    // race and the panel's own focus call lands after the keystrokes below.
    await expect(page.locator('[data-date="2024-06-15"] [data-part="day-button"]')).toBeFocused();

    await page.locator('[data-part="next-button"]').click();
    await expect(page.locator('[data-part="month-year"]')).toContainText('July 2024');
    await expect(page.locator('[data-part="day-button"][tabindex="0"]')).toHaveCount(1);

    await page.locator('[data-date="2024-07-15"] [data-part="day-button"]').focus();
    await page.keyboard.press('ArrowDown');
    // Moving the focus re-renders the grid and refocuses on the next frame — wait
    // for it, otherwise Enter still lands on the day we came from.
    await expect(page.locator('[data-date="2024-07-22"] [data-part="day-button"]')).toBeFocused();
    await page.keyboard.press('Enter');

    await expect(page.locator('[data-part="trigger"]')).toHaveValue(/2024/);
    expect(
      await page.locator('#dp').evaluate((el: HTMLElement & { value?: string }) => el.value),
    ).toBe('2024-07-22');
  });

  test('a keyboard pick: focus returns to an input already showing the date; the pick is said after', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-date-picker id="dp" label="Date" locale="en-US" default-value="2024-06-15"></empty-tortilla-date-picker>`,
    );
    const trigger = page.locator('[data-part="trigger"]');
    // What the input holds at the moment focus comes back to it: what a reader presents.
    await trigger.evaluate((el) => {
      (window as any).__valueOnFocus = [];
      el.addEventListener('focus', () =>
        (window as any).__valueOnFocus.push((el as HTMLInputElement).value),
      );
    });
    await trigger.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-date="2024-06-15"] [data-part="day-button"]')).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('[data-date="2024-06-16"] [data-part="day-button"]')).toBeFocused();
    const entries = page.locator('[data-part="announcer"] [data-lane="polite"] > div');
    await page.keyboard.press('Enter');
    await expect(trigger).toBeFocused();
    const shown = await trigger.inputValue();
    expect(shown).toMatch(/16/);
    const onFocus: string[] = await page.evaluate(() => (window as any).__valueOnFocus);
    expect(onFocus.pop()).toBe(shown);
    // Not written as focus lands (the reader's focus announcement would drop it): a moment later.
    expect(await entries.count()).toBe(0);
    await expect(entries).toHaveText([`Selected: ${shown}`]);
  });

  test.describe('manual input', () => {
    test('typing a valid date and pressing Enter commits and closes the panel', async ({
      page,
    }) => {
      await setContent(page, PICKER_NO_VALUE);
      const getEvents = await spyOnEvent(page, 'emptyTortillaDatePickerChange');
      const trigger = page.locator('[data-part="trigger"]');
      await trigger.click();
      await expect(page.locator('[data-part="panel"]')).toBeVisible();
      await trigger.fill('2026-08-23');
      await trigger.press('Enter');
      const events = await getEvents();
      expect(events[events.length - 1]).toBe('2026-08-23');
      await expect(page.locator('[data-part="panel"]')).toBeHidden();
    });

    test('ArrowDown while a click left focus in the input moves it into the grid', async ({
      page,
    }) => {
      await setContent(page, PICKER);
      const trigger = page.locator('[data-part="trigger"]');
      await trigger.click();
      await expect(page.locator('[data-part="panel"]')).toBeVisible();
      await expect(trigger).toBeFocused();
      await page.keyboard.press('ArrowDown');
      await expect(page.locator('[data-date="2026-03-16"] [data-part="day-button"]')).toBeFocused();
    });

    test('typing a valid date and blurring commits', async ({ page }) => {
      await setContent(page, PICKER_NO_VALUE);
      const getEvents = await spyOnEvent(page, 'emptyTortillaDatePickerChange');
      const trigger = page.locator('[data-part="trigger"]');
      await trigger.fill('2026-08-23');
      await trigger.blur();
      const events = await getEvents();
      expect(events[events.length - 1]).toBe('2026-08-23');
      await expect(trigger).toHaveValue(/2026/);
    });

    test('typing invalid text reverts to the previous value on blur', async ({ page }) => {
      await setContent(page, PICKER); // pre-set to 2026-03-16
      const getEvents = await spyOnEvent(page, 'emptyTortillaDatePickerChange');
      const trigger = page.locator('[data-part="trigger"]');
      await trigger.fill('not a date');
      await trigger.blur();
      const events = await getEvents();
      expect(events.length).toBe(0);
      await expect(trigger).not.toHaveValue('not a date');
      await expect(trigger).toHaveAttribute('aria-invalid', 'true');
    });

    test('typing while readonly does not change the value', async ({ page }) => {
      await setContent(
        page,
        `<empty-tortilla-date-picker label="Date" value="2026-03-16" readonly></empty-tortilla-date-picker>`,
      );
      const getEvents = await spyOnEvent(page, 'emptyTortillaDatePickerChange');
      const trigger = page.locator('[data-part="trigger"]');
      await expect(trigger).toHaveAttribute('readonly', '');
      await trigger.click();
      await trigger.pressSequentially('2099-01-01');
      await trigger.press('Enter');
      const events = await getEvents();
      expect(events.length).toBe(0);
      await expect(trigger).toHaveValue(/2026/);
    });

    test('an Enter that confirms an IME composition neither opens nor commits', async ({
      page,
    }) => {
      await setContent(page, PICKER_NO_VALUE);
      const getEvents = await spyOnEvent(page, 'emptyTortillaDatePickerChange');
      const trigger = page.locator('[data-part="trigger"]');
      await trigger.focus();
      await trigger.fill('2026ねん');
      for (const composing of ['ime', 'safari'] as const) {
        expect(await dispatchKey(trigger, { key: 'Enter', composing })).toBe(false);
      }
      await expect(page.locator('[data-part="panel"]')).toBeHidden();
      await expect(trigger).toBeFocused();
      await expect(trigger).toHaveValue('2026ねん');
      await expect(trigger).not.toHaveAttribute('aria-invalid', 'true');
      expect(await getEvents()).toEqual([]);
      // A plain Enter still opens the panel.
      await trigger.press('Enter');
      await expect(page.locator('[data-part="panel"]')).toBeVisible();
    });

    test('typing while disabled is not possible', async ({ page }) => {
      await setContent(
        page,
        `<empty-tortilla-date-picker label="Date" value="2026-03-16" disabled></empty-tortilla-date-picker>`,
      );
      await expect(page.locator('[data-part="trigger"]')).toBeDisabled();
    });

    test('clicking the trigger still opens the panel', async ({ page }) => {
      await setContent(page, PICKER);
      await page.locator('[data-part="trigger"]').click();
      await expect(page.locator('[data-part="panel"]')).toBeVisible();
    });

    test('typing alone does not open the panel', async ({ page }) => {
      await setContent(page, PICKER_NO_VALUE);
      const trigger = page.locator('[data-part="trigger"]');
      await trigger.click();
      await expect(page.locator('[data-part="panel"]')).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(page.locator('[data-part="panel"]')).toBeHidden();
      await trigger.pressSequentially('2026');
      await expect(page.locator('[data-part="panel"]')).toBeHidden();
    });
  });

  test.describe('range mode', () => {
    const RANGE = `
<empty-tortilla-date-picker label="Stay" range display-format="YYYY-MM-DD" value="2026-03-10/2026-03-14">
</empty-tortilla-date-picker>
`;
    const day = (iso: string) => `[data-date="${iso}"] [data-part="day-button"]`;

    test('shows the interval and closes only after the second day', async ({ page }) => {
      await setContent(page, RANGE);
      const trigger = page.locator('[data-part="trigger"]');
      await expect(trigger).toHaveValue('2026-03-10 – 2026-03-14');
      const getEvents = await spyOnEvent(page, 'emptyTortillaDatePickerChange');
      await trigger.click();
      await expect(page.locator('[data-part="panel"]')).toBeVisible();
      await expect(page.locator('[data-part="panel"]')).toHaveAttribute(
        'aria-label',
        'Pick a date range — Stay',
      );
      await page.locator(day('2026-03-20')).click();
      await expect(page.locator('[data-part="panel"]')).toBeVisible();
      await page.locator(day('2026-03-24')).click();
      await expect(page.locator('[data-part="panel"]')).toBeHidden();
      expect(await getEvents()).toEqual([['2026-03-20', '2026-03-24']]);
      await expect(trigger).toHaveValue('2026-03-20 – 2026-03-24');
    });

    test('typing two dates commits the interval in ascending order', async ({ page }) => {
      await setContent(page, RANGE);
      const trigger = page.locator('[data-part="trigger"]');
      const getEvents = await spyOnEvent(page, 'emptyTortillaDatePickerChange');
      await trigger.click();
      await trigger.fill('2026-04-09 to 2026-04-02');
      await trigger.press('Enter');
      expect(await getEvents()).toEqual([['2026-04-02', '2026-04-09']]);
      await expect(trigger).toHaveValue('2026-04-02 – 2026-04-09');
      await expect(page.locator('[data-part="panel"]')).toBeHidden();
    });

    test('axe audit passes — range, open', async ({ page }) => {
      await setContent(page, RANGE);
      await page.locator('[data-part="trigger"]').click();
      await expect(page.locator('[data-part="panel"]')).toBeVisible();
      const results = await runAxe(page);
      expect(results.violations).toEqual([]);
    });
  });

  test('locale th: the trigger and the year segment show the Gregorian year', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-date-picker id="t" label="Appointment" locale="th" value="2026-09-02"></empty-tortilla-date-picker>
       <empty-tortilla-date-picker id="s" label="Appointment" locale="th" input-mode="segmented" value="2026-09-02"></empty-tortilla-date-picker>`,
    );
    const trigger = page.locator('#t [data-part="trigger"]');
    await expect(trigger).toHaveValue(/2026/);
    await expect(trigger).not.toHaveValue(/2569/);
    await expect(page.locator('#s [data-part="segment"][data-type="year"]')).toHaveText('2026');
  });

  test.describe('segmented input', () => {
    const SEGMENTED = `<empty-tortilla-date-picker label="Appointment date" input-mode="segmented"></empty-tortilla-date-picker>`;

    // Firefox and Safari have a boolean `autocorrect` property: "off" set through it reads "on".
    test('every segment turns autocorrect off as the attribute, in every engine', async ({
      page,
    }) => {
      await setContent(page, SEGMENTED);
      const segments = page.locator('[data-part="segment"]');
      await expect(segments).toHaveCount(3);
      for (const segment of await segments.all()) {
        await expect(segment).toHaveAttribute('autocorrect', 'off');
        await expect(segment).toHaveAttribute('autocapitalize', /^(off|none)$/); // Firefox writes its synonym
        await expect(segment).toHaveAttribute('spellcheck', 'false');
      }
    });

    test('typing fills the segments in order and commits the date', async ({ page }) => {
      await setContent(page, SEGMENTED);
      const getChanges = await spyOnEvent(page, 'emptyTortillaDatePickerChange');
      const segments = page.locator('[data-part="segment"]');
      await expect(segments).toHaveCount(3);
      await segments.first().focus();
      await page.keyboard.type('03162026');
      await expect(segments.nth(2)).toHaveAttribute('aria-valuenow', '2026');
      await expect(segments.nth(2)).toBeFocused();
      expect(await getChanges()).toEqual(['2026-03-16']);
      await expect(segments.nth(0)).toHaveText('03');
    });

    test('arrows step, Enter opens the calendar, and a pick fills the segments', async ({
      page,
    }) => {
      await setContent(page, SEGMENTED);
      const month = page.locator('[data-part="segment"][data-type="month"]');
      await month.focus();
      await page.keyboard.press('ArrowUp');
      await expect(month).toHaveAttribute('aria-valuenow', '1');
      await page.keyboard.press('ArrowLeft');
      await expect(month).toBeFocused();
      await page.keyboard.press('ArrowRight');
      await expect(page.locator('[data-part="segment"][data-type="day"]')).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(page.locator('[data-part="panel"]')).toBeVisible();
      await page.locator('[data-part="day-button"]:not([disabled])').nth(10).click();
      await expect(page.locator('[data-part="panel"]')).toBeHidden();
      await expect(page.locator('[data-part="segment"][data-type="year"]')).not.toHaveAttribute(
        'data-state',
        'empty',
      );
      const value = await page
        .locator('empty-tortilla-date-picker')
        .evaluate((el: any) => el.value);
      expect(value).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    });

    test('read-only: Enter on a segment still opens the calendar', async ({ page }) => {
      await setContent(
        page,
        `<empty-tortilla-date-picker label="Appointment date" input-mode="segmented" value="2026-03-16" readonly></empty-tortilla-date-picker>`,
      );
      const month = page.locator('[data-part="segment"][data-type="month"]');
      await month.focus();
      expect(await dispatchKey(month, { key: 'f', ctrlKey: true })).toBe(false);
      await page.keyboard.press('Enter');
      await expect(page.locator('[data-part="panel"]')).toBeVisible();
    });

    test('an IME-composing Enter on a segment does not open the calendar', async ({ page }) => {
      await setContent(page, SEGMENTED);
      const month = page.locator('[data-part="segment"][data-type="month"]');
      await month.focus();
      expect(await dispatchKey(month, { key: 'Enter', composing: 'ime' })).toBe(false);
      expect(await dispatchKey(month, { key: 'Enter', ctrlKey: true })).toBe(false);
      await expect(page.locator('[data-part="panel"]')).toBeHidden();
    });

    test('an on-screen keyboard types, clears and moves on through beforeinput', async ({
      page,
      browserName,
    }) => {
      await setContent(page, SEGMENTED);
      const getChanges = await spyOnEvent(page, 'emptyTortillaDatePickerChange');
      const seg = (type: string) => page.locator(`[data-part="segment"][data-type="${type}"]`);
      await seg('month').click();
      expect(await seg('month').evaluate((el) => (el as HTMLElement).isContentEditable)).toBe(true);
      // What an Android keyboard sends: an unusable keydown, then a cancelable beforeinput.
      expect(await dispatchKey(seg('month'), { key: 'Unidentified', composing: 'safari' })).toBe(
        false,
      );
      expect(await virtualInput(page, 'insertText', '7')).toBe(true);
      await expect(seg('month')).toHaveText('07');
      await expect(seg('day')).toBeFocused();
      // Several characters in one edit flow on into the next segment.
      expect(await virtualInput(page, 'insertText', '152')).toBe(true);
      await expect(seg('day')).toHaveText('15');
      await expect(seg('year')).toBeFocused();
      // Chromium's real text insertion (what CDP sends for a soft keyboard) takes the same path.
      if (browserName === 'chromium') await page.keyboard.insertText('026');
      else await virtualInput(page, 'insertText', '026');
      expect(await getChanges()).toEqual(['2026-07-15']);
      await seg('day').focus();
      expect(await virtualInput(page, 'deleteContentBackward')).toBe(true);
      await expect(seg('day')).toHaveText('dd');
      // Read-only and disabled segments are not editable.
      await setContent(
        page,
        `<empty-tortilla-date-picker label="A" input-mode="segmented" readonly></empty-tortilla-date-picker>
         <empty-tortilla-date-picker label="B" input-mode="segmented" disabled></empty-tortilla-date-picker>`,
      );
      const editable = await page
        .locator('[data-part="segment"]')
        .evaluateAll((els) => els.map((el) => (el as HTMLElement).isContentEditable));
      expect(editable.every((e) => !e)).toBe(true);
    });

    test('an IME left on composes the digits: the committed full-width １ is typed once', async ({
      page,
      browserName,
    }) => {
      await setContent(page, SEGMENTED);
      const seg = (type: string) => page.locator(`[data-part="segment"][data-type="${type}"]`);
      await seg('month').focus();
      if (browserName === 'chromium') {
        // A real composition: CDP drives Chromium's IME path (uncancellable
        // insertCompositionText edits, then the commit).
        const cdp = await page.context().newCDPSession(page);
        await cdp.send('Input.imeSetComposition', {
          text: '１',
          selectionStart: 1,
          selectionEnd: 1,
        });
        await cdp.send('Input.imeSetComposition', {
          text: '１',
          selectionStart: 1,
          selectionEnd: 1,
        });
        await expect(seg('month')).toHaveAttribute('data-state', 'empty');
        await cdp.send('Input.insertText', { text: '１' });
      } else {
        // Chrome's event order, by hand: the IME's keydown and uncancellable edits, then its end.
        await seg('month').evaluate((el) => {
          el.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true, data: '' }));
          for (const data of ['１', '１']) {
            const kd = new KeyboardEvent('keydown', {
              key: 'Process',
              isComposing: true,
              bubbles: true,
              cancelable: true,
            });
            el.dispatchEvent(kd);
            el.dispatchEvent(
              new InputEvent('beforeinput', {
                inputType: 'insertCompositionText',
                data,
                bubbles: true,
                cancelable: false,
              }),
            );
            (el.firstChild as Text).data = data;
            el.dispatchEvent(
              new InputEvent('input', {
                inputType: 'insertCompositionText',
                data,
                isComposing: true,
                bubbles: true,
              }),
            );
          }
          el.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true, data: '１' }));
        });
      }
      // Once: a second 1 would have made it 11 and moved on.
      await expect(seg('month')).toHaveAttribute('aria-valuenow', '1');
      await expect(seg('month')).toHaveText('01');
      await expect(seg('month')).toBeFocused();
      // The segment's own text node survived, so hardware typing goes on as before.
      await page.keyboard.type('216');
      await expect(seg('month')).toHaveText('12');
      await expect(seg('day')).toHaveText('16');
    });

    test('axe audit passes — segmented', async ({ page }) => {
      await setContent(page, SEGMENTED);
      expect((await runAxe(page)).violations).toEqual([]);
    });
  });

  test('view selector: a year and a month are two clicks away', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-date-picker label="Appointment date" value="2026-04-15" view-selector></empty-tortilla-date-picker>`,
    );
    await page.locator('[data-part="trigger"]').click();
    const label = page.locator('[data-part="month-year"]');
    await expect(label).toHaveText('April 2026');
    await label.click();
    await expect(page.locator('[data-part="view-grid"]')).toHaveAttribute('data-view', 'months');
    await label.click();
    await expect(page.locator('[data-part="view-grid"]')).toHaveAttribute('data-view', 'years');
    // 2026 sits on the 2016–2027 page; the next page holds 2029.
    await page.locator('[data-part="next-button"]').click();
    await page.getByRole('button', { name: '2029', exact: true }).click();
    await page.getByRole('button', { name: 'June', exact: true }).click();
    await expect(label).toHaveText('June 2029');
    await expect(page.locator('[data-date="2029-06-15"] [data-part="day-button"]')).toBeFocused();
    // Escape inside a view steps back rather than closing the panel.
    await label.click();
    await expect(page.locator('[data-part="view-grid"] [tabindex="0"]')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-part="view-grid"]')).toHaveCount(0);
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
  });
});

test.describe('empty-tortilla-date-picker — the frame that opens the panel (2026-11-22)', () => {
  /**
   * The lazy build gives every host `componentOnReady()`; the custom-elements build (what
   * Storybook and the framework wrappers load) has none. Takes it away from the given tags.
   */
  async function stripComponentOnReady(page: import('@playwright/test').Page, tags: string[]) {
    return page.evaluate((names) => {
      for (const tag of names.map((t) => `empty-tortilla-${t}`)) {
        for (let p = customElements.get(tag)?.prototype; p && p !== HTMLElement.prototype; ) {
          if (Object.prototype.hasOwnProperty.call(p, 'componentOnReady'))
            delete (p as { componentOnReady?: unknown }).componentOnReady;
          p = Object.getPrototypeOf(p);
        }
      }
      return names.every(
        (t) => !('componentOnReady' in document.createElement(`empty-tortilla-${t}`)),
      );
    }, tags);
  }

  interface Frame {
    panel: boolean;
    focused: string | null;
  }

  /**
   * Records what each of the next `count` frames paints: a ResizeObserver's first notification
   * comes after every animation-frame callback (Stencil renders in one) and after layout, just
   * before paint. `focused` is the focused day's date, or the focused element's part.
   */
  async function recordFrames(page: import('@playwright/test').Page, count: number) {
    await page.evaluate((total) => {
      const log: Frame[] = [];
      (window as unknown as { __frames: Frame[] }).__frames = log;
      let n = 0;
      const tick = () => {
        const ro = new ResizeObserver(() => {
          ro.disconnect();
          const panel = document.querySelector<HTMLElement>('[data-part="panel"]');
          const active = document.activeElement as HTMLElement | null;
          log.push({
            panel:
              !!panel &&
              panel.getClientRects().length > 0 &&
              getComputedStyle(panel).visibility === 'visible',
            focused:
              active?.closest('[data-date]')?.getAttribute('data-date') ??
              active?.getAttribute('data-part') ??
              null,
          });
        });
        ro.observe(document.documentElement);
        if (++n < total) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }, count);
  }

  test('without componentOnReady(), the first painted frame of the panel has the selected day focused', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-date-picker label="Date" value="2024-06-15"></empty-tortilla-date-picker>`,
    );
    expect(await stripComponentOnReady(page, ['date-picker', 'calendar', 'popover'])).toBe(true);
    const trigger = page.locator('[data-part="trigger"]');
    const day = page.locator('[data-date="2024-06-15"] [data-part="day-button"]');
    // A first opening may load the calendar's code (the lazy build fetches it on first use);
    // the frame under test is a reopen, as when a person comes back to the field.
    await trigger.focus();
    await page.keyboard.press('Enter');
    await expect(day).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-part="panel"]')).toBeHidden();
    await trigger.focus();

    await recordFrames(page, 20);
    await page.keyboard.press('Enter');
    await page.waitForFunction(
      () => (window as unknown as { __frames: unknown[] }).__frames.length >= 20,
    );
    const frames: Frame[] = await page.evaluate(
      () => (window as unknown as { __frames: Frame[] }).__frames,
    );
    // The day used to take focus a task after the panel painted: one frame with the panel open
    // and the keyboard still in the input.
    expect(frames.find((f) => f.panel)).toEqual({ panel: true, focused: '2024-06-15' });
    await expect(day).toBeFocused();
  });

  test('without componentOnReady(), ArrowDown straight after a click still reaches the grid', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-date-picker label="Date" value="2024-06-15"></empty-tortilla-date-picker>`,
    );
    expect(await stripComponentOnReady(page, ['date-picker', 'calendar', 'popover'])).toBe(true);
    const trigger = page.locator('[data-part="trigger"]');
    await trigger.click();
    await page.keyboard.press('ArrowDown');
    await expect(page.locator('[data-date="2024-06-15"] [data-part="day-button"]')).toBeFocused();
  });
});

test.describe('empty-tortilla-date-picker — calendar icon slots (2026-11-22)', () => {
  test('previous-icon / next-icon reach the calendar’s month arrows, on every open', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-date-picker label="Date" value="2026-03-15">
        <span slot="previous-icon" data-test="prev">◀</span>
        <span slot="next-icon" data-test="next">▶</span>
      </empty-tortilla-date-picker>`,
    );
    const picker = page.locator('empty-tortilla-date-picker');
    for (let round = 0; round < 2; round++) {
      await picker.evaluate((el: any) => el.show());
      await expect(page.locator('[data-part="previous-button"] [data-test="prev"]')).toBeVisible();
      await expect(page.locator('[data-part="next-button"] [data-test="next"]')).toBeVisible();
      await picker.evaluate((el: any) => el.hide());
      await expect(page.locator('[data-part="previous-button"]')).toHaveCount(0);
    }
  });
});
