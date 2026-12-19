import type { Page } from '@playwright/test';
import { test, expect } from '../../../e2e-fixtures';
import { setContent } from '../../../e2e-utils';

/**
 * A closing popup keeps what holds focus until focus has gone back to the field
 * (`utils/closing-content.ts`). The popover returns focus two frames after the close, with the
 * closed panel still shown; an owner that drew its content only while open removed the focused
 * day, column or option at the close, and for those two frames focus was on the page itself
 * (a screen reader named the document) or on a list with nothing in it.
 *
 * Each test picks or dismisses with focus inside the panel and holds that: focus is never on
 * `<body>`, the field gets focus from an element that is still in the page, and the content is
 * gone a moment later.
 */
interface FocusEntry {
  /** Whether focus landed on the field (the selector given to `watch`). */
  field: boolean;
  from: string | null;
  fromConnected: boolean | null;
  options: number;
}

/**
 * Starts watching, once focus is inside the open panel: counts every moment focus is on
 * `<body>` (checked at each DOM change and each frame) and records every focus move.
 */
const watch = (page: Page, field: string) =>
  page.evaluate((fieldSelector) => {
    const w = window as unknown as { bodyHits: number; moves: FocusEntry[] };
    w.bodyHits = 0;
    w.moves = [];
    const check = () => {
      if (document.activeElement === document.body) w.bodyHits++;
    };
    new MutationObserver(check).observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
    });
    const tick = () => {
      check();
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    const name = (el: Element | null) =>
      el
        ? el.getAttribute('role') || el.getAttribute('data-part') || el.tagName.toLowerCase()
        : null;
    document.addEventListener(
      'focusin',
      (e) => {
        const from = (e as FocusEvent).relatedTarget as Element | null;
        w.moves.push({
          field: (e.target as Element).matches(fieldSelector),
          from: name(from),
          fromConnected: from ? from.isConnected : null,
          options: document.querySelectorAll('[role="option"]').length,
        });
      },
      true,
    );
  }, field);

const bodyHits = (page: Page) =>
  page.evaluate(() => (window as unknown as { bodyHits: number }).bodyHits);
const moves = (page: Page) =>
  page.evaluate(() => (window as unknown as { moves: FocusEntry[] }).moves.slice());
const focusInside = (page: Page, selector: string) =>
  expect
    .poll(() =>
      page.evaluate(
        (sel) => !!document.activeElement && !!document.activeElement.closest(sel),
        selector,
      ),
    )
    .toBe(true);

/** The move that brought focus back to the field, and the checks every case shares. */
async function expectHandedBack(page: Page) {
  // Past the popover's return and the hold's own limit.
  await page.waitForTimeout(350);
  expect(await bodyHits(page)).toBe(0);
  const back = (await moves(page)).filter((m) => m.field).pop();
  expect(back, 'focus came back to the field').toBeTruthy();
  // From an element still in the page, not from nothing.
  expect(back!.from).not.toBeNull();
  expect(back!.fromConnected).toBe(true);
  return back!;
}

test.describe('a closing popup keeps what holds focus', () => {
  test.describe('date picker', () => {
    const PICKER = `<empty-tortilla-date-picker id="dp" label="Date" value="2026-12-09"></empty-tortilla-date-picker>`;

    test('a day picked by keyboard: focus goes from the day to the input, never to the page', async ({
      page,
    }) => {
      await setContent(page, PICKER);
      const input = page.locator('#dp input');
      await input.focus();
      await page.keyboard.press('Enter');
      await focusInside(page, '#dp empty-tortilla-calendar');
      await watch(page, '#dp input');
      await page.keyboard.press('ArrowRight');
      await expect(page.locator(':focus')).toHaveAccessibleName(/December 10, 2026/);
      await page.keyboard.press('Enter');
      await expect(input).toBeFocused();
      await expect(input).toHaveValue(/10/);
      await expectHandedBack(page);
      // The grid of days is gone once it no longer holds focus.
      await expect(page.locator('#dp empty-tortilla-calendar')).toHaveCount(0);
    });

    test('Escape from the grid', async ({ page }) => {
      await setContent(page, PICKER);
      const input = page.locator('#dp input');
      await input.focus();
      await page.keyboard.press('Enter');
      await focusInside(page, '#dp empty-tortilla-calendar');
      await watch(page, '#dp input');
      await page.keyboard.press('Escape');
      await expect(input).toBeFocused();
      await expectHandedBack(page);
      await expect(page.locator('#dp empty-tortilla-calendar')).toHaveCount(0);
    });

    test('a day picked with the mouse', async ({ page }) => {
      await setContent(page, PICKER);
      const input = page.locator('#dp input');
      await input.click();
      await expect(page.locator('#dp empty-tortilla-calendar')).toHaveCount(1);
      await watch(page, '#dp input');
      await page.locator('#dp [role="gridcell"] button', { hasText: /^11$/ }).click();
      await expect(input).toHaveValue(/11/);
      await page.waitForTimeout(350);
      expect(await bodyHits(page)).toBe(0);
      await expect(input).toBeFocused();
      await expect(page.locator('#dp empty-tortilla-calendar')).toHaveCount(0);
    });

    test('the next opening builds its grid afresh, on the picked day', async ({ page }) => {
      await setContent(page, PICKER);
      const input = page.locator('#dp input');
      await input.focus();
      await page.keyboard.press('Enter');
      await focusInside(page, '#dp empty-tortilla-calendar');
      await page.keyboard.press('ArrowRight');
      await expect(page.locator(':focus')).toHaveAccessibleName(/December 10, 2026/);
      await page.keyboard.press('Enter');
      await expect(input).toBeFocused();
      await expect(page.locator('#dp empty-tortilla-calendar')).toHaveCount(0);
      await page.keyboard.press('Enter');
      await focusInside(page, '#dp empty-tortilla-calendar');
      await expect(page.locator('#dp empty-tortilla-calendar')).toHaveCount(1);
      await expect(page.locator(':focus')).toHaveAccessibleName(/December 10, 2026/);
    });

    test('removed from the page as it closes: nothing is left waiting, no error', async ({
      page,
    }) => {
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await setContent(page, PICKER);
      await page.locator('#dp input').focus();
      await page.keyboard.press('Enter');
      await focusInside(page, '#dp empty-tortilla-calendar');
      await page.evaluate(() => {
        document.addEventListener('emptyTortillaDatePickerChange', () =>
          requestAnimationFrame(() => document.getElementById('dp')!.remove()),
        );
      });
      await page.keyboard.press('ArrowRight');
      await expect(page.locator(':focus')).toHaveAccessibleName(/December 10, 2026/);
      await page.keyboard.press('Enter');
      await expect(page.locator('#dp')).toHaveCount(0);
      await page.waitForTimeout(400);
      expect(errors).toEqual([]);
    });
  });

  test.describe('time picker', () => {
    test('Escape from the columns: focus goes from the list to the input', async ({ page }) => {
      await setContent(
        page,
        `<empty-tortilla-time-picker id="tp" label="Time" hour-cycle="24" value="14:30"></empty-tortilla-time-picker>`,
      );
      const input = page.locator('#tp input');
      await input.focus();
      await page.keyboard.press('Enter');
      await focusInside(page, '#tp [data-part="columns"]');
      await watch(page, '#tp input');
      await page.keyboard.press('Escape');
      await expect(input).toBeFocused();
      const back = await expectHandedBack(page);
      // The hour list still had its options when focus left it.
      expect(back.options).toBeGreaterThan(0);
      await expect(page.locator('#tp [role="option"]')).toHaveCount(0);
    });
  });

  test.describe('cascader', () => {
    const LOCATIONS = `
      <empty-tortilla-cascader-option value="ca" label="California">
        <empty-tortilla-cascader-option value="la" label="Los Angeles"></empty-tortilla-cascader-option>
        <empty-tortilla-cascader-option value="sf" label="San Francisco"></empty-tortilla-cascader-option>
      </empty-tortilla-cascader-option>
      <empty-tortilla-cascader-option value="tx" label="Texas"></empty-tortilla-cascader-option>`;

    test('a leaf picked by keyboard: focus goes from its column to the trigger', async ({
      page,
    }) => {
      await setContent(
        page,
        `<empty-tortilla-cascader id="c" label="Location">${LOCATIONS}</empty-tortilla-cascader>`,
      );
      const trigger = page.locator('#c [data-part="trigger-button"]');
      await trigger.focus();
      await page.keyboard.press('Enter');
      await focusInside(page, '#c [data-part="column"]');
      await page.keyboard.press('ArrowRight');
      await expect(page.locator('#c [data-part="column"]')).toHaveCount(2);
      await focusInside(page, '#c [data-part="column"]:nth-of-type(2)');
      await watch(page, '#c [data-part="trigger-button"]');
      await page.keyboard.press('Enter');
      await expect(trigger).toBeFocused();
      await expect(trigger).toHaveText(/California \/ Los Angeles/);
      const back = await expectHandedBack(page);
      // The columns were still there when focus left them, and are gone now.
      expect(back.options).toBeGreaterThan(0);
      await expect(page.locator('#c [data-part="column"]')).toHaveCount(0);
    });

    test('Escape from a column', async ({ page }) => {
      await setContent(
        page,
        `<empty-tortilla-cascader id="c" label="Location">${LOCATIONS}</empty-tortilla-cascader>`,
      );
      const trigger = page.locator('#c [data-part="trigger-button"]');
      await trigger.focus();
      await page.keyboard.press('Enter');
      await focusInside(page, '#c [data-part="column"]');
      await watch(page, '#c [data-part="trigger-button"]');
      await page.keyboard.press('Escape');
      await expect(trigger).toBeFocused();
      await expectHandedBack(page);
      await expect(page.locator('#c [data-part="column"]')).toHaveCount(0);
    });

    test('the vertical tree: a leaf picked by keyboard', async ({ page }) => {
      await setContent(
        page,
        `<empty-tortilla-cascader id="c" label="Location" orientation="vertical">${LOCATIONS}</empty-tortilla-cascader>`,
      );
      const trigger = page.locator('#c [data-part="trigger-button"]');
      await trigger.focus();
      await page.keyboard.press('Enter');
      await focusInside(page, '#c empty-tortilla-tree');
      await page.keyboard.press('ArrowDown');
      await watch(page, '#c [data-part="trigger-button"]');
      // Texas is a leaf: Enter picks it and closes.
      await page.keyboard.press('Enter');
      await expect(trigger).toBeFocused();
      await expect(trigger).toHaveText(/Texas/);
      await expectHandedBack(page);
      await expect(page.locator('#c empty-tortilla-tree')).toHaveCount(0);
    });
  });

  test.describe('custom select', () => {
    const SELECT = `
      <empty-tortilla-select id="s" label="Priority" native="false" value="medium">
        <option value="low">Low</option>
        <option value="medium">Medium</option>
        <option value="high">High</option>
      </empty-tortilla-select>
      <button id="after">After</button>`;

    test('an option picked by keyboard: the list keeps its options, and its cursor, until focus is on the trigger', async ({
      page,
    }) => {
      await setContent(page, SELECT);
      const trigger = page.locator('#s [data-part="trigger-button"]');
      await trigger.focus();
      await page.keyboard.press('Enter');
      await focusInside(page, '#s [role="listbox"]');
      await watch(page, '#s [data-part="trigger-button"]');
      // The list's cursor must name an option that exists for as long as the list has focus.
      await page.evaluate(() => {
        const w = window as unknown as { dangling: number };
        w.dangling = 0;
        const list = document.querySelector('#s [role="listbox"]')!;
        new MutationObserver(() => {
          if (document.activeElement !== list) return;
          const id = list.getAttribute('aria-activedescendant');
          if (!id || !document.getElementById(id)) w.dangling++;
        }).observe(document.getElementById('s')!, {
          childList: true,
          subtree: true,
          attributes: true,
        });
      });
      await page.keyboard.press('ArrowDown');
      await page.keyboard.press('Enter');
      await expect(trigger).toBeFocused();
      await expect(trigger).toHaveText(/High/);
      const back = await expectHandedBack(page);
      expect(back.from).toBe('listbox');
      expect(back.options).toBe(3);
      expect(await page.evaluate(() => (window as unknown as { dangling: number }).dangling)).toBe(
        0,
      );
      // A closed select keeps no option rows.
      await expect(page.locator('#s [role="option"]')).toHaveCount(0);
    });

    test('Escape from the list', async ({ page }) => {
      await setContent(page, SELECT);
      const trigger = page.locator('#s [data-part="trigger-button"]');
      await trigger.focus();
      await page.keyboard.press('Enter');
      await focusInside(page, '#s [role="listbox"]');
      await watch(page, '#s [data-part="trigger-button"]');
      await page.keyboard.press('Escape');
      await expect(trigger).toBeFocused();
      const back = await expectHandedBack(page);
      expect(back.options).toBe(3);
      await expect(page.locator('#s [role="option"]')).toHaveCount(0);
    });

    test('an option picked with the mouse', async ({ page }) => {
      await setContent(page, SELECT);
      const trigger = page.locator('#s [data-part="trigger-button"]');
      await trigger.click();
      await focusInside(page, '#s [role="listbox"]');
      await watch(page, '#s [data-part="trigger-button"]');
      await page.locator('#s [role="option"]', { hasText: 'Low' }).click();
      await expect(trigger).toHaveText(/Low/);
      await page.waitForTimeout(350);
      expect(await bodyHits(page)).toBe(0);
      await expect(trigger).toBeFocused();
      await expect(page.locator('#s [role="option"]')).toHaveCount(0);
    });

    test('closed while focus is elsewhere: the options go, and focus stays where the user put it', async ({
      page,
    }) => {
      await setContent(page, SELECT);
      const trigger = page.locator('#s [data-part="trigger-button"]');
      await trigger.focus();
      await page.keyboard.press('Enter');
      await focusInside(page, '#s [role="listbox"]');
      await page.locator('#after').focus();
      await expect(trigger).toHaveAttribute('aria-expanded', 'false');
      await expect(page.locator('#s [role="option"]')).toHaveCount(0);
      await page.waitForTimeout(350);
      await expect(page.locator('#after')).toBeFocused();
    });

    test('opened again right after a pick: the list is whole and takes focus', async ({ page }) => {
      await setContent(page, SELECT);
      const trigger = page.locator('#s [data-part="trigger-button"]');
      await trigger.focus();
      await page.keyboard.press('Enter');
      await focusInside(page, '#s [role="listbox"]');
      await page.keyboard.press('ArrowDown');
      await page.keyboard.press('Enter');
      await expect(trigger).toBeFocused();
      await page.keyboard.press('Enter');
      await focusInside(page, '#s [role="listbox"]');
      await expect(page.locator('#s [role="option"]')).toHaveCount(3);
      await expect(page.locator('#s [role="option"][aria-selected="true"]')).toHaveText(/High/);
    });
  });
});
