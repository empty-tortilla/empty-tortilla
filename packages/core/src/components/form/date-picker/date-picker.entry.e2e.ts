import { test, expect } from '../../../e2e-fixtures';
import { runAxe, setContent, spyOnEvent } from '../../../e2e-utils';

/** What the user enters, where focus goes, and what the panel shows when it opens again. */
const host = 'empty-tortilla-date-picker';
const valueOf = (page: import('@playwright/test').Page, sel = host) =>
  page
    .locator(sel)
    .first()
    .evaluate((el: any) => el.value);

/** The entries of the picker's announcer: each message it said, whole, in order. */
const said = (page: import('@playwright/test').Page) =>
  page.locator('[data-part="announcer"] [data-lane] > div');

test.describe('empty-tortilla-date-picker — entry and focus', () => {
  test('pick a day in pt-BR, then Tab on: the field stays valid and silent', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-date-picker label="Data" locale="pt-BR" value="2026-11-02"></empty-tortilla-date-picker>
       <input id="next" aria-label="next">`,
    );
    const input = page.locator('[data-part="trigger"]');
    await input.click();
    await page.locator('[data-date="2026-11-10"] [data-part="day-button"]').click();
    expect(await valueOf(page)).toBe('2026-11-10');
    await input.focus();
    await page.keyboard.press('Tab');
    await expect(input).not.toHaveAttribute('aria-invalid', /.*/);
    await expect(page.locator(`${host} > [data-state]`)).not.toHaveAttribute(
      'data-state',
      'invalid',
    );
    // The pick's own announcement, and no 'Could not understand' after it.
    await expect(said(page)).toHaveText(['Selected: 10 de nov. de 2026']);
    // negative check: past the settle, nothing else was said
    await page.waitForTimeout(600);
    await expect(said(page)).toHaveCount(1);
  });

  test('tabbing through an empty picker leaves it valid', async ({ page }) => {
    await setContent(
      page,
      `<input id="before" aria-label="before">
       <empty-tortilla-date-picker label="Date"></empty-tortilla-date-picker>
       <empty-tortilla-date-picker label="When" show-time></empty-tortilla-date-picker>
       <input id="after" aria-label="after">`,
    );
    await page.locator('#before').focus();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await expect(page.locator('#after')).toBeFocused();
    for (const input of await page.locator('[data-part="trigger"]').all()) {
      await expect(input).not.toHaveAttribute('aria-invalid', /.*/);
    }
  });

  test('emptying the text clears the value', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-date-picker label="Date" value="2026-01-02"></empty-tortilla-date-picker>
       <input id="next" aria-label="next">`,
    );
    const changes = await spyOnEvent(page, 'emptyTortillaDatePickerChange');
    const input = page.locator('[data-part="trigger"]');
    await input.click();
    await page.keyboard.press('Escape');
    await input.selectText();
    await page.keyboard.press('Delete');
    await page.keyboard.press('Tab');
    await expect(page.locator('#next')).toBeFocused();
    await expect(input).toHaveValue('');
    await expect(input).not.toHaveAttribute('aria-invalid', /.*/);
    expect(await valueOf(page)).toBeNull();
    expect(await changes()).toEqual([null]);
  });

  test('a typed date below minDate is refused and announced', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-date-picker label="Date" min-date="2026-01-01" value="2026-02-02"></empty-tortilla-date-picker>
       <input id="next" aria-label="next">`,
    );
    const changes = await spyOnEvent(page, 'emptyTortillaDatePickerChange');
    const input = page.locator('[data-part="trigger"]');
    await input.fill('12/25/2019');
    await page.keyboard.press('Tab');
    await expect(page.locator('#next')).toBeFocused();
    await expect(input).toHaveValue('Feb 2, 2026');
    await expect(input).toHaveAttribute('aria-invalid', 'true');
    await expect(said(page).last()).toHaveText('Dec 25, 2019 is not available');
    expect(await changes()).toEqual([]);
  });

  test('Tab out of the panel closes it and leaves focus on the next field', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-date-picker label="Start" value="2026-03-16"></empty-tortilla-date-picker>
       <input id="name" aria-label="Name">`,
    );
    const opens = await spyOnEvent(page, 'emptyTortillaDatePickerOpen');
    const closes = await spyOnEvent(page, 'emptyTortillaDatePickerClose');
    await page.locator('[data-part="trigger"]').focus();
    await page.keyboard.press('Enter');
    const day = page.locator('[data-date="2026-03-16"] [data-part="day-button"]');
    await expect(day).toBeFocused();
    // Tab past the panel's last control (the focused day is the grid's only tab stop).
    for (let i = 0; i < 6; i++) {
      if (await page.locator('#name').evaluate((el) => el === document.activeElement)) break;
      await page.keyboard.press('Tab');
    }
    await expect(page.locator('#name')).toBeFocused();
    await expect(page.locator('[data-part="trigger"]')).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('[data-part="panel"]')).toBeHidden();
    expect([(await opens()).length, (await closes()).length]).toEqual([1, 1]);
    await expect(page.locator('#name')).toBeFocused();
  });

  test('clicking a non-focusable area of the panel keeps it open', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-date-picker label="Start" value="2026-03-16" panel-class="p"></empty-tortilla-date-picker>
       <style>.p { padding: 24px; background: white; }</style>`,
    );
    await page.locator('[data-part="trigger"]').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-date="2026-03-16"] [data-part="day-button"]')).toBeFocused();
    const box = (await page.locator('[data-part="panel"]').boundingBox())!;
    await page.mouse.click(box.x + 4, box.y + 4);
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
  });

  test('reopening returns to the selected date', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-date-picker label="Date" value="2026-01-02"></empty-tortilla-date-picker>`,
    );
    const input = page.locator('[data-part="trigger"]');
    await input.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-date="2026-01-02"] [data-part="day-button"]')).toBeFocused();
    await page.keyboard.press('PageDown');
    await expect(page.locator('[data-part="month-year"]')).toContainText('February 2026');
    await page.keyboard.press('PageDown');
    await expect(page.locator('[data-part="month-year"]')).toContainText('March 2026');
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-part="panel"]')).toBeHidden();
    await expect(input).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-part="month-year"]')).toContainText('January 2026');
    await expect(page.locator('[data-date="2026-01-02"] [data-part="day-button"]')).toBeFocused();
  });

  test('reopening after closing in the month view shows the days, focus on the selected day', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-date-picker label="Date" value="2026-01-02" view-selector></empty-tortilla-date-picker>`,
    );
    const input = page.locator('[data-part="trigger"]');
    await input.click();
    await page.locator('[data-part="month-year"]').click();
    await expect(
      page.locator('empty-tortilla-calendar [data-view="months"]').first(),
    ).toBeVisible();
    await page.mouse.click(600, 500);
    await expect(page.locator('[data-part="panel"]')).toBeHidden();
    await input.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-date="2026-01-02"] [data-part="day-button"]')).toBeFocused();
  });

  test('axe: a read-only open panel has no aria-allowed-attr problem', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-date-picker label="Date" value="2026-01-02" readonly></empty-tortilla-date-picker>`,
    );
    await page.locator('[data-part="trigger"]').click();
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
    expect(results.incomplete.filter((r) => r.id === 'aria-allowed-attr')).toEqual([]);
  });

  test.describe('segmented', () => {
    const SEG = (attrs = '') =>
      `<empty-tortilla-date-picker label="Date" input-mode="segmented" ${attrs}></empty-tortilla-date-picker>
       <input id="next" aria-label="next">`;
    const seg = (page: import('@playwright/test').Page, type: string) =>
      page.locator(`[data-part="segment"][data-type="${type}"]`);

    test('a month step clamps the day', async ({ page }) => {
      await setContent(page, SEG('value="2026-01-31"'));
      const changes = await spyOnEvent(page, 'emptyTortillaDatePickerChange');
      await seg(page, 'month').focus();
      await page.keyboard.press('ArrowUp');
      await expect(seg(page, 'day')).toHaveText('28');
      await expect(seg(page, 'day')).toHaveAttribute('aria-valuemax', '28');
      await expect(seg(page, 'day')).toHaveAttribute('aria-valuenow', '28');
      expect(await valueOf(page)).toBe('2026-02-28');
      expect(await changes()).toEqual(['2026-02-28']);
    });

    test('emptied segments clear the value when focus leaves', async ({ page }) => {
      await setContent(page, SEG('value="2026-01-31"'));
      const changes = await spyOnEvent(page, 'emptyTortillaDatePickerChange');
      for (const t of ['month', 'day', 'year']) {
        await seg(page, t).focus();
        await page.keyboard.press('Delete');
      }
      await page.locator('#next').focus();
      expect(await valueOf(page)).toBeNull();
      expect(await changes()).toEqual([null]);
      await expect(seg(page, 'month')).not.toHaveAttribute('aria-invalid', /.*/);
    });

    test('a half-filled field reverts on leaving and is flagged', async ({ page }) => {
      await setContent(page, SEG('value="2026-01-31"'));
      const changes = await spyOnEvent(page, 'emptyTortillaDatePickerChange');
      await seg(page, 'year').focus();
      await page.keyboard.press('Delete');
      await page.locator('#next').focus();
      await expect(seg(page, 'year')).toHaveText('2026');
      await expect(seg(page, 'year')).toHaveAttribute('aria-invalid', 'true');
      await expect(said(page).last()).toContainText('Could not understand');
      expect(await valueOf(page)).toBe('2026-01-31');
      expect(await changes()).toEqual([]);
    });

    test('a segment, then the open button, then the panel: the field is not resolved and the panel stays open', async ({
      page,
    }) => {
      await setContent(page, SEG('value="2026-01-31"'));
      await seg(page, 'year').focus();
      await page.keyboard.press('Delete');
      await page.keyboard.press('Tab');
      await expect(page.locator('[data-part="open-button"]')).toBeFocused();
      await expect(seg(page, 'year')).toHaveText('yyyy');
      await page.keyboard.press('Enter');
      await expect(page.locator('[data-part="panel"]')).toBeVisible();
      await expect(page.locator('[data-part="day-button"][tabindex="0"]')).toBeFocused();
      await expect(page.locator('[data-part="panel"]')).toBeVisible();
    });

    // Safari does not focus a clicked button: the press sends focus to <body> (no relatedTarget)
    // and the click comes tasks later. Replayed here so Chromium and Firefox cover that path.
    test('Safari path: a half-typed segment, a press that blurs to body, then the open button click', async ({
      page,
    }) => {
      await setContent(page, SEG());
      const changes = await spyOnEvent(page, 'emptyTortillaDatePickerChange');
      await seg(page, 'month').focus();
      await page.keyboard.type('03');
      await page.evaluate(() => {
        const btn = document.querySelector('[data-part="open-button"]')!;
        btn.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, composed: true }));
        (document.activeElement as HTMLElement).blur();
      });
      await page.waitForTimeout(100);
      await page.evaluate(() => {
        const btn = document.querySelector<HTMLElement>('[data-part="open-button"]')!;
        btn.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, composed: true }));
        btn.click();
      });
      await expect(page.locator('[data-part="panel"]')).toBeVisible();
      await expect(seg(page, 'month')).toHaveText('03');
      await expect(seg(page, 'month')).not.toHaveAttribute('aria-invalid', /.*/);
      // negative check: past the settle, nothing was said
      await page.waitForTimeout(600);
      await expect(said(page)).toHaveCount(0);
      expect(await changes()).toEqual([]);
    });

    test('a half-typed segment blurred to body with no press inside is still resolved', async ({
      page,
    }) => {
      await setContent(page, SEG());
      await seg(page, 'month').focus();
      await page.keyboard.type('03');
      await page.evaluate(() => (document.activeElement as HTMLElement).blur());
      await expect(seg(page, 'month')).toHaveText('mm');
      await expect(seg(page, 'month')).toHaveAttribute('aria-invalid', 'true');
      await expect(said(page).last()).toContainText('Could not understand');
    });

    test('a typed impossible date (31.02.2026, de-DE) is not clamped, and is flagged on leaving', async ({
      page,
    }) => {
      await setContent(page, SEG('locale="de-DE"'));
      const changes = await spyOnEvent(page, 'emptyTortillaDatePickerChange');
      await seg(page, 'day').focus();
      await page.keyboard.type('31022026');
      await expect(seg(page, 'day')).toHaveText('31');
      expect(await valueOf(page)).toBeUndefined();
      expect(await changes()).toEqual([]);
      await page.locator('#next').focus();
      await expect(seg(page, 'day')).toHaveText('dd');
      await expect(seg(page, 'day')).toHaveAttribute('aria-invalid', 'true');
      await expect(said(page).last()).toContainText('Could not understand');
      expect(await valueOf(page)).toBeUndefined();
      expect(await changes()).toEqual([]);
    });

    test('a segmented range end that is ruled out keeps its "not available" message on leaving', async ({
      page,
    }) => {
      await setContent(page, SEG('range max-date="2026-02-01"'));
      const groups = page.locator('[data-part="segments"]');
      await groups.nth(0).locator('[data-type="month"]').focus();
      await page.keyboard.type('01052026');
      await groups.nth(1).locator('[data-type="month"]').focus();
      await page.keyboard.type('03032026');
      await expect(said(page).last()).toHaveText('Mar 3, 2026 is not available');
      await page.locator('#next').focus();
      // Reverted to the (empty) value; the mark and the reason of the refusal stay.
      await expect(groups.nth(1).locator('[data-type="year"]')).toHaveText('yyyy');
      await expect(groups.nth(1).locator('[data-type="year"]')).toHaveAttribute(
        'aria-invalid',
        'true',
      );
      await expect(said(page).last()).toHaveText('Mar 3, 2026 is not available');
      expect(await valueOf(page)).toBeUndefined();
    });

    test('a segmented date below minDate is refused', async ({ page }) => {
      await setContent(page, SEG('min-date="2026-01-01"'));
      const changes = await spyOnEvent(page, 'emptyTortillaDatePickerChange');
      await seg(page, 'month').focus();
      await page.keyboard.type('12252019');
      await expect(seg(page, 'year')).toHaveAttribute('aria-invalid', 'true');
      expect(await changes()).toEqual([]);
      await page.locator('#next').focus();
      await expect(seg(page, 'year')).toHaveText('yyyy');
      expect(await valueOf(page)).toBeUndefined();
    });

    test('a slotted label names the group, and clicking it focuses the first segment', async ({
      page,
    }) => {
      await setContent(
        page,
        `<empty-tortilla-date-picker input-mode="segmented"><span slot="label">Birthday</span></empty-tortilla-date-picker>`,
      );
      await expect(page.getByRole('group', { name: 'Birthday' })).toBeVisible();
      await page.getByText('Birthday').click();
      await expect(seg(page, 'month')).toBeFocused();
      const results = await runAxe(page);
      expect(results.violations).toEqual([]);
    });
  });
});
