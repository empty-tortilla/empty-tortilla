import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe, spyOnEvent } from '../../../e2e-utils';

// Use a fixed date to make tests deterministic regardless of when they run.
// June 2024: focused on the 15th (Saturday).
const CALENDAR_HTML = `
<empty-tortilla-calendar focused-date="2024-06-15"></empty-tortilla-calendar>
`;

test.describe('empty-tortilla-calendar', () => {
  test('renders grid with role="grid"', async ({ page }) => {
    await setContent(page, CALENDAR_HTML);
    await expect(page.locator('[role="grid"]')).toBeAttached();
  });

  test('renders 42 day buttons (6 rows × 7 columns)', async ({ page }) => {
    await setContent(page, CALENDAR_HTML);
    await expect(page.locator('[data-part="day-button"]')).toHaveCount(42);
  });

  test('renders weekday column headers', async ({ page }) => {
    await setContent(page, CALENDAR_HTML);
    await expect(page.locator('[data-part="weekday"]')).toHaveCount(7);
  });

  test('a header reads the whole weekday and a day its weekday, though the eye sees a letter', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-calendar locale="en-US" focused-date="2026-04-15"></empty-tortilla-calendar>`,
    );
    const headers = page.getByRole('columnheader');
    await expect(headers).toHaveCount(7);
    // Tuesday and Thursday are both "T" to the eye, never to a reader.
    await expect(headers.nth(2)).toHaveAccessibleName('Tuesday');
    await expect(headers.nth(4)).toHaveAccessibleName('Thursday');
    await expect(headers.nth(4).locator('[aria-hidden="true"]')).toHaveText('T');
    await expect(
      page.getByRole('button', { name: 'Thursday, April 16, 2026', exact: true }),
    ).toBeVisible();
  });

  test('month-year label shows the current month', async ({ page }) => {
    await setContent(page, CALENDAR_HTML);
    await expect(page.locator('[data-part="month-year"]')).toContainText('June 2024');
  });

  test('previous-button navigates to previous month', async ({ page }) => {
    await setContent(page, CALENDAR_HTML);
    await page.locator('[data-part="previous-button"]').click();
    await expect(page.locator('[data-part="month-year"]')).toContainText('May 2024');
  });

  test('next-button navigates to next month', async ({ page }) => {
    await setContent(page, CALENDAR_HTML);
    await page.locator('[data-part="next-button"]').click();
    await expect(page.locator('[data-part="month-year"]')).toContainText('July 2024');
  });

  test('focused day button has tabIndex=0, others have tabIndex=-1', async ({ page }) => {
    await setContent(page, CALENDAR_HTML);
    const focusedBtn = page.locator('[data-part="day-button"][data-state="focused"]');
    await expect(focusedBtn).toHaveAttribute('tabindex', '0');
    const count = await page.locator('[data-part="day-button"][tabindex="0"]').count();
    expect(count).toBe(1);
  });

  test('day buttons have aria-label', async ({ page }) => {
    await setContent(page, CALENDAR_HTML);
    const firstBtn = page.locator('[data-part="day-button"]').first();
    const label = await firstBtn.getAttribute('aria-label');
    expect(label).toBeTruthy();
  });

  test('outside-month days have data-outside-month="true"', async ({ page }) => {
    await setContent(page, CALENDAR_HTML);
    // June 2024 starts on Saturday, so the first few cells are from May
    const outsideCells = page.locator('[data-outside-month="true"]');
    await expect(outsideCells.first()).toBeAttached();
  });

  test('selected date cell has aria-selected="true"', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-calendar focused-date="2024-06-15" value="2024-06-15"></empty-tortilla-calendar>`,
    );
    await expect(page.locator('[data-part="day-cell"][aria-selected="true"]')).toHaveCount(1);
  });

  test('selected day button has data-state="selected"', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-calendar focused-date="2024-06-15" value="2024-06-15"></empty-tortilla-calendar>`,
    );
    await expect(page.locator('[data-part="day-button"][data-state="selected"]')).toHaveCount(1);
  });

  test('disabled day has aria-disabled="true"', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-calendar focused-date="2024-06-15" min-date="2024-06-10"></empty-tortilla-calendar>`,
    );
    // Days before June 10 should be disabled
    const disabledBtn = page.locator('[data-part="day-button"][aria-disabled="true"]').first();
    await expect(disabledBtn).toBeAttached();
  });

  test('clicking a day emits emptyTortillaCalendarSelect with the ISO date', async ({ page }) => {
    await setContent(page, CALENDAR_HTML);
    const getEvents = await spyOnEvent(page, 'emptyTortillaCalendarSelect');
    // Click the focused day (June 15)
    await page.locator('[data-part="day-button"][data-state="focused"]').click();
    const events = await getEvents();
    expect(events).toHaveLength(1);
    expect(events[0]).toBe('2024-06-15');
  });

  test('clicking a disabled day does not emit emptyTortillaCalendarSelect', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-calendar focused-date="2024-06-15" min-date="2024-06-10"></empty-tortilla-calendar>`,
    );
    const getEvents = await spyOnEvent(page, 'emptyTortillaCalendarSelect');
    await page
      .locator('[data-part="day-button"][aria-disabled="true"]')
      .first()
      .click({ force: true });
    const events = await getEvents();
    expect(events).toHaveLength(0);
  });

  test('ArrowRight moves focus to next day', async ({ page }) => {
    await setContent(page, CALENDAR_HTML);
    const focusedBtn = page.locator('[data-part="day-button"][data-state="focused"]');
    await focusedBtn.focus();
    await page.keyboard.press('ArrowRight');
    // June 15 → June 16
    await expect(page.locator('[data-part="day-button"][data-state="focused"]')).toHaveAttribute(
      'aria-label',
      /16/,
    );
  });

  test('ArrowLeft moves focus to previous day', async ({ page }) => {
    await setContent(page, CALENDAR_HTML);
    const focusedBtn = page.locator('[data-part="day-button"][data-state="focused"]');
    await focusedBtn.focus();
    await page.keyboard.press('ArrowLeft');
    // June 15 → June 14
    await expect(page.locator('[data-part="day-button"][data-state="focused"]')).toHaveAttribute(
      'aria-label',
      /14/,
    );
  });

  test('ArrowDown moves focus one week forward', async ({ page }) => {
    await setContent(page, CALENDAR_HTML);
    const focusedBtn = page.locator('[data-part="day-button"][data-state="focused"]');
    await focusedBtn.focus();
    await page.keyboard.press('ArrowDown');
    // June 15 → June 22
    await expect(page.locator('[data-part="day-button"][data-state="focused"]')).toHaveAttribute(
      'aria-label',
      /22/,
    );
  });

  test('PageDown navigates to next month', async ({ page }) => {
    await setContent(page, CALENDAR_HTML);
    const focusedBtn = page.locator('[data-part="day-button"][data-state="focused"]');
    await focusedBtn.focus();
    await page.keyboard.press('PageDown');
    await expect(page.locator('[data-part="month-year"]')).toContainText('July 2024');
  });

  test('PageUp navigates to previous month', async ({ page }) => {
    await setContent(page, CALENDAR_HTML);
    const focusedBtn = page.locator('[data-part="day-button"][data-state="focused"]');
    await focusedBtn.focus();
    await page.keyboard.press('PageUp');
    await expect(page.locator('[data-part="month-year"]')).toContainText('May 2024');
  });

  test('Enter selects the focused day', async ({ page }) => {
    await setContent(page, CALENDAR_HTML);
    const getEvents = await spyOnEvent(page, 'emptyTortillaCalendarSelect');
    const focusedBtn = page.locator('[data-part="day-button"][data-state="focused"]');
    await focusedBtn.focus();
    await page.keyboard.press('Enter');
    const events = await getEvents();
    expect(events).toHaveLength(1);
    expect(events[0]).toBe('2024-06-15');
  });

  test('Space selects the focused day', async ({ page }) => {
    await setContent(page, CALENDAR_HTML);
    const getEvents = await spyOnEvent(page, 'emptyTortillaCalendarSelect');
    const focusedBtn = page.locator('[data-part="day-button"][data-state="focused"]');
    await focusedBtn.focus();
    await page.keyboard.press(' ');
    const events = await getEvents();
    expect(events).toHaveLength(1);
    expect(events[0]).toBe('2024-06-15');
  });

  // ── Roving tabindex across month changes ───────────────────────────────────
  // Regression: paging with the prev/next buttons moved only the view, leaving the
  // focused date (which carries the grid's single tabbable day) behind in the old
  // month. The new month then had no tabbable day at all: keyboard users could not
  // enter the grid, so they could neither navigate days nor press Enter/Space to
  // select one — focus was still sitting on the nav button.

  test('paging keeps exactly one tabbable day, inside the month on display', async ({ page }) => {
    await setContent(page, CALENDAR_HTML);
    const tabbable = page.locator('[data-part="day-button"][tabindex="0"]');
    await expect(tabbable).toHaveCount(1);

    await page.locator('[data-part="next-button"]').click();
    await expect(page.locator('[data-part="month-year"]')).toContainText('July 2024');
    await expect(tabbable).toHaveCount(1);
    await expect(
      page.locator('[data-part="day-cell"]:has([data-part="day-button"][tabindex="0"])'),
    ).toHaveAttribute('data-date', '2024-07-15');

    await page.locator('[data-part="previous-button"]').click();
    await page.locator('[data-part="previous-button"]').click();
    await expect(page.locator('[data-part="month-year"]')).toContainText('May 2024');
    await expect(tabbable).toHaveCount(1);
    await expect(
      page.locator('[data-part="day-cell"]:has([data-part="day-button"][tabindex="0"])'),
    ).toHaveAttribute('data-date', '2024-05-15');
  });

  test('paging clamps the tabbable day to the last day of a shorter month', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-calendar focused-date="2024-08-31"></empty-tortilla-calendar>`,
    );
    await page.locator('[data-part="next-button"]').click();
    await expect(page.locator('[data-part="month-year"]')).toContainText('September 2024');
    await expect(
      page.locator('[data-part="day-cell"]:has([data-part="day-button"][tabindex="0"])'),
    ).toHaveAttribute('data-date', '2024-09-30');
  });

  test('paging leaves DOM focus on the navigation button', async ({ page }) => {
    await setContent(page, CALENDAR_HTML);
    const next = page.locator('[data-part="next-button"]');
    await next.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-part="month-year"]')).toContainText('July 2024');
    // Only the tabbable day moves — the button keeps focus so paging can continue.
    await expect(next).toBeFocused();
  });

  test('after paging, a keyboard user can tab into the grid, navigate and select', async ({
    page,
  }) => {
    await setContent(page, CALENDAR_HTML);
    const getEvents = await spyOnEvent(page, 'emptyTortillaCalendarSelect');

    await page.locator('[data-part="next-button"]').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-part="month-year"]')).toContainText('July 2024');

    // Tab out of the nav button lands on the grid's tabbable day.
    await page.keyboard.press('Tab');
    await expect(page.locator('[data-date="2024-07-15"] [data-part="day-button"]')).toBeFocused();

    await page.keyboard.press('ArrowRight');
    await expect(page.locator('[data-date="2024-07-16"] [data-part="day-button"]')).toBeFocused();

    await page.keyboard.press('Enter');
    expect(await getEvents()).toEqual(['2024-07-16']);
  });

  test('Space selects too after paging into another month', async ({ page }) => {
    await setContent(page, CALENDAR_HTML);
    const getEvents = await spyOnEvent(page, 'emptyTortillaCalendarSelect');
    await page.locator('[data-part="previous-button"]').click();
    await page.locator('[data-date="2024-05-15"] [data-part="day-button"]').focus();
    await page.keyboard.press(' ');
    expect(await getEvents()).toEqual(['2024-05-15']);
  });

  test('axe audit passes — default', async ({ page }) => {
    await setContent(page, CALENDAR_HTML);
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — with selected date', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-calendar focused-date="2024-06-15" value="2024-06-15"></empty-tortilla-calendar>`,
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test.describe('range mode', () => {
    const RANGE = `<empty-tortilla-calendar focused-date="2024-06-15" range></empty-tortilla-calendar>`;
    const day = (iso: string) => `[data-date="${iso}"] [data-part="day-button"]`;

    test('two clicks pick a span and report it, ascending', async ({ page }) => {
      await setContent(page, RANGE);
      const getEvents = await spyOnEvent(page, 'emptyTortillaCalendarChange');
      await page.locator(day('2024-06-20')).click();
      await expect(page.getByRole('status')).toHaveText(/^Jun 20, 2024 selected as the start/);
      await page.locator(day('2024-06-17')).click();
      // One Change, when the span is whole; the first day is pending.
      const events = await getEvents();
      expect(events).toEqual([['2024-06-17', '2024-06-20']]);
      await expect(page.getByRole('status')).toHaveText(/^Selected: Jun 17\s*–\s*20, 2024$/);
      await expect(page.locator(day('2024-06-17'))).toHaveAttribute('data-range', 'start');
      await expect(page.locator(day('2024-06-18'))).toHaveAttribute('data-state', 'in-range');
      await expect(page.locator(day('2024-06-20'))).toHaveAttribute('data-range', 'end');
      await expect(page.locator('[data-part="day-cell"][aria-selected="true"]')).toHaveCount(4);
    });

    test('hovering previews the span before the second click', async ({ page }) => {
      await setContent(page, RANGE);
      await page.locator(day('2024-06-10')).click();
      await page.locator(day('2024-06-13')).hover();
      await expect(page.locator(day('2024-06-13'))).toHaveAttribute('data-preview', 'true');
      await expect(page.locator(day('2024-06-13'))).toHaveAttribute('data-range', 'end');
      await expect(page.locator(day('2024-06-11'))).toHaveAttribute('data-state', 'in-range');
      // Only the committed start is selected.
      await expect(page.locator('[data-part="day-cell"][aria-selected="true"]')).toHaveCount(1);
      await page.mouse.move(0, 0);
      await expect(page.locator(day('2024-06-13'))).not.toHaveAttribute('data-preview', 'true');
    });

    test('the keyboard previews to the focused day and Enter completes the span', async ({
      page,
    }) => {
      await setContent(page, RANGE);
      const getEvents = await spyOnEvent(page, 'emptyTortillaCalendarChange');
      const start = page.locator(day('2024-06-15'));
      await start.focus();
      await page.keyboard.press('Enter');
      // Focus moves on the next render frame; wait for it between presses.
      await page.keyboard.press('ArrowRight');
      await expect(page.locator(day('2024-06-16'))).toBeFocused();
      await page.keyboard.press('ArrowRight');
      await expect(page.locator(day('2024-06-17'))).toBeFocused();
      await expect(page.locator(day('2024-06-17'))).toHaveAttribute('data-preview', 'true');
      await page.keyboard.press('Enter');
      const events = await getEvents();
      expect(events.at(-1)).toEqual(['2024-06-15', '2024-06-17']);
    });

    test('axe audit passes — with a span', async ({ page }) => {
      await setContent(
        page,
        `<empty-tortilla-calendar focused-date="2024-06-15" range value="2024-06-10/2024-06-13"></empty-tortilla-calendar>`,
      );
      const results = await runAxe(page);
      expect(results.violations).toEqual([]);
    });
  });

  test('numberOfMonths: arrows carry focus from one grid into the next', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-calendar focused-date="2024-06-30" number-of-months="2"></empty-tortilla-calendar>`,
    );
    await expect(page.locator('[role="grid"]')).toHaveCount(2);
    await page.locator('[data-date="2024-06-30"] [data-part="day-button"]').focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('[data-date="2024-07-01"] [data-part="day-button"]')).toBeFocused();
    await expect(page.locator('[data-part="month-panel"]').first()).toHaveAttribute(
      'data-month',
      '2024-06',
    );
    await page.keyboard.press('Shift+PageDown');
    await expect(page.locator('[data-date="2025-07-01"] [data-part="day-button"]')).toBeFocused();
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });
  test.describe('viewSelector', () => {
    const VS = `<empty-tortilla-calendar view-selector focused-date="2026-11-15"></empty-tortilla-calendar>`;

    test('Escape back to the days after a year change keeps focus in the grid', async ({
      page,
    }) => {
      await setContent(page, VS);
      await page.locator('[data-part="month-year"]').click(); // months
      await page.locator('[data-part="month-year"]').click(); // years
      await page.locator('[data-part="view-button"][data-value="2027"]').click();
      await expect(page.locator('[data-part="view-grid"]')).toHaveAttribute('data-view', 'months');
      await page.keyboard.press('Escape');
      await expect(page.locator('[data-part="month-year"]')).toHaveText('November 2027');
      await expect(page.locator('[data-date="2027-11-15"] [data-part="day-button"]')).toBeFocused();
    });

    test("Escape after the months view's Next year keeps focus in the grid", async ({ page }) => {
      await setContent(page, VS);
      await page.locator('[data-part="month-year"]').click();
      await page.locator('[data-part="next-button"]').click();
      await page.locator('[data-part="view-button"][tabindex="0"]').focus();
      await page.keyboard.press('Escape');
      await expect(page.locator('[data-date="2027-11-15"] [data-part="day-button"]')).toBeFocused();
    });

    test('the label button is named by its visible text, and paging is announced', async ({
      page,
    }) => {
      await setContent(page, VS);
      await expect(page.getByRole('button', { name: /^November 2026/ })).toBeVisible();
      await page.locator('[data-part="next-button"]').click();
      // The paging region (the other one says the picks).
      await expect(page.getByRole('status').first()).toHaveText('December 2026');
      await page.getByRole('button', { name: /^December 2026/ }).click();
      await expect(page.getByRole('button', { name: /^2026, choose year/ })).toBeVisible();
      const results = await runAxe(page);
      expect(results.violations).toEqual([]);
    });
  });
});

// utils/render-prop renders a returned Node itself (2026-11 owner decision), so what the
// consumer wired on it survives — this file only adds the test; data-table owns the change.
test.describe('empty-tortilla-calendar renderDay', () => {
  test('a Node returned by renderDay keeps its listeners and properties', async ({ page }) => {
    await setContent(page, CALENDAR_HTML);
    await page.evaluate(() => {
      (window as any).__hits = [];
      (document.querySelector('empty-tortilla-calendar') as any).renderDay = (date: string) => {
        if (date !== '2024-06-20') return null;
        const dot = document.createElement('span');
        dot.className = 'event-dot';
        dot.textContent = 'Launch';
        (dot as any).eventId = 42;
        dot.addEventListener('click', () => (window as any).__hits.push((dot as any).eventId));
        return dot;
      };
    });
    const dot = page.locator('[data-date="2024-06-20"] .event-dot');
    await expect(dot).toHaveText('Launch');
    await dot.click();
    expect(await page.evaluate(() => (window as any).__hits)).toEqual([42]);
  });
});
