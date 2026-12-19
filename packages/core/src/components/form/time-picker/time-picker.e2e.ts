import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe, spyOnEvent } from '../../../e2e-utils';
import { dispatchKey, virtualInput } from '../../../e2e-keys';

const PICKER = `
<empty-tortilla-time-picker label="Meeting time" placeholder="Pick a time" hour-cycle="24" value="14:30">
</empty-tortilla-time-picker>
`;

const PICKER_NO_VALUE = `
<empty-tortilla-time-picker label="Meeting time" placeholder="Pick a time">
</empty-tortilla-time-picker>
`;

test.describe('empty-tortilla-time-picker', () => {
  test('renders trigger with placeholder when no value', async ({ page }) => {
    await setContent(page, PICKER_NO_VALUE);
    const trigger = page.locator('[data-part="trigger"]');
    await expect(trigger).toBeVisible();
    await expect(trigger).toHaveAttribute('placeholder', 'Pick a time');
    await expect(trigger).toHaveValue('');
  });

  test('renders formatted time in trigger when value is pre-set', async ({ page }) => {
    await setContent(page, PICKER);
    const trigger = page.locator('[data-part="trigger"]');
    await expect(trigger).not.toHaveValue('');
    await expect(trigger).toHaveValue(/14:30/);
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

  test('the open panel is a named dialog whose only text is its named lists', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-time-picker label="Meeting time" hour-cycle="24"></empty-tortilla-time-picker>`,
    );
    await page.locator('[data-part="trigger"]').click();
    const dialog = page.getByRole('dialog', { name: 'Pick a time — Meeting time' });
    await expect(dialog).toBeVisible();
    await expect(page.getByRole('listbox', { name: 'Hour', exact: true })).toBeVisible();
    await expect(page.getByRole('listbox', { name: 'Min', exact: true })).toBeVisible();
    // What a reader finds in the panel outside the lists: nothing ("Hour Min" was read as the
    // dialog's text as it opened, then each label again as its list's name).
    const loose = await dialog.evaluate((panel) => {
      const out: string[] = [];
      const walk = (n: Node) => {
        if (n.nodeType === Node.TEXT_NODE) {
          if (n.textContent!.trim()) out.push(n.textContent!.trim());
          return;
        }
        const el = n as Element;
        if (el.getAttribute?.('aria-hidden') === 'true' || el.getAttribute?.('role') === 'listbox')
          return;
        n.childNodes.forEach(walk);
      };
      walk(panel);
      return out;
    });
    expect(loose).toEqual([]);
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

  test('renders hour and minute columns', async ({ page }) => {
    await setContent(page, PICKER);
    await page.locator('[data-part="trigger"]').click();
    await expect(page.locator('[data-part="column"][data-column="hour"]')).toBeVisible();
    await expect(page.locator('[data-part="column"][data-column="minute"]')).toBeVisible();
  });

  test('show-seconds adds a seconds column', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-time-picker label="Time" show-seconds value="14:30:00"></empty-tortilla-time-picker>`,
    );
    await page.locator('[data-part="trigger"]').click();
    await expect(page.locator('[data-part="column"][data-column="second"]')).toBeVisible();
  });

  test('hour-cycle="12" adds an AM/PM column', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-time-picker label="Time" hour-cycle="12" value="14:30"></empty-tortilla-time-picker>`,
    );
    await page.locator('[data-part="trigger"]').click();
    await expect(page.locator('[data-part="column"][data-column="period"]')).toBeVisible();
  });

  test('pre-selected hour option has aria-selected="true"', async ({ page }) => {
    await setContent(page, PICKER);
    await page.locator('[data-part="trigger"]').click();
    const selectedHour = page.locator(
      '[data-part="column"][data-column="hour"] [data-part="option"][aria-selected="true"]',
    );
    await expect(selectedHour).toHaveCount(1);
  });

  test('pre-selected minute option has aria-selected="true"', async ({ page }) => {
    await setContent(page, PICKER);
    await page.locator('[data-part="trigger"]').click();
    const selectedMinute = page.locator(
      '[data-part="column"][data-column="minute"] [data-part="option"][aria-selected="true"]',
    );
    await expect(selectedMinute).toHaveCount(1);
  });

  test('clicking an hour option emits emptyTortillaTimePickerChange', async ({ page }) => {
    await setContent(page, PICKER_NO_VALUE);
    const getEvents = await spyOnEvent(page, 'emptyTortillaTimePickerChange');
    await page.locator('[data-part="trigger"]').click();
    await page.locator('[data-part="panel"]').waitFor({ state: 'visible' });
    // Select hour 9 and minute 0
    await page
      .locator('[data-part="column"][data-column="hour"] [data-part="option"]')
      .nth(8)
      .click(); // index 8 = hour 9 (0-indexed: 0=0,1=1,...,8=8)
    await page
      .locator('[data-part="column"][data-column="minute"] [data-part="option"]')
      .first()
      .click();
    const events = await getEvents();
    expect(events.length).toBeGreaterThanOrEqual(1);
    expect(events[events.length - 1]).toMatch(/^\d{2}:\d{2}$/);
  });

  test('minute-step="15" renders only quarter-hour options', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-time-picker label="Time" minute-step="15"></empty-tortilla-time-picker>`,
    );
    await page.locator('[data-part="trigger"]').click();
    const minuteOptions = page.locator(
      '[data-part="column"][data-column="minute"] [data-part="option"]',
    );
    await expect(minuteOptions).toHaveCount(4); // 0, 15, 30, 45
  });

  test('pressing Escape closes the panel', async ({ page }) => {
    await setContent(page, PICKER);
    await page.locator('[data-part="trigger"]').click();
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-part="panel"]')).toBeHidden();
  });

  test('emits emptyTortillaTimePickerOpen and Close when opened and closed', async ({ page }) => {
    await setContent(page, PICKER);
    const opened = await spyOnEvent(page, 'emptyTortillaTimePickerOpen');
    const closed = await spyOnEvent(page, 'emptyTortillaTimePickerClose');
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

  test('disabled picker has disabled trigger', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-time-picker label="Time" disabled></empty-tortilla-time-picker>`,
    );
    await expect(page.locator('[data-part="trigger"]')).toBeDisabled();
  });

  test('helper text is rendered', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-time-picker label="Time" helper-text="Select a time slot"></empty-tortilla-time-picker>`,
    );
    await expect(page.locator('[data-part="helper"]')).toContainText('Select a time slot');
  });

  test('invalid state renders error with role="alert"', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-time-picker label="Time" invalid error-text="Time is required"></empty-tortilla-time-picker>`,
    );
    const error = page.locator('[data-part="error"]');
    await expect(error).toBeVisible();
    await expect(error).toHaveAttribute('role', 'alert');
    await expect(error).toContainText('Time is required');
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

  test.describe('manual input', () => {
    test('typing a valid time and pressing Enter commits and closes the panel', async ({
      page,
    }) => {
      await setContent(page, PICKER_NO_VALUE);
      const getEvents = await spyOnEvent(page, 'emptyTortillaTimePickerChange');
      const trigger = page.locator('[data-part="trigger"]');
      await trigger.click();
      await expect(page.locator('[data-part="panel"]')).toBeVisible();
      await trigger.fill('15:45');
      await trigger.press('Enter');
      const events = await getEvents();
      expect(events[events.length - 1]).toBe('15:45');
      await expect(page.locator('[data-part="panel"]')).toBeHidden();
    });

    test('typing a valid time and blurring commits', async ({ page }) => {
      await setContent(page, PICKER_NO_VALUE);
      const getEvents = await spyOnEvent(page, 'emptyTortillaTimePickerChange');
      const trigger = page.locator('[data-part="trigger"]');
      await trigger.fill('09:05');
      await trigger.blur();
      const events = await getEvents();
      expect(events[events.length - 1]).toBe('09:05');
      await expect(trigger).toHaveValue(/09:05/);
    });

    test('typing invalid text reverts to the previous value on blur', async ({ page }) => {
      await setContent(page, PICKER); // pre-set to 14:30
      const getEvents = await spyOnEvent(page, 'emptyTortillaTimePickerChange');
      const trigger = page.locator('[data-part="trigger"]');
      await trigger.fill('not a time');
      await trigger.blur();
      const events = await getEvents();
      expect(events.length).toBe(0);
      await expect(trigger).toHaveValue(/14:30/);
      await expect(trigger).toHaveAttribute('aria-invalid', 'true');
    });

    test('typing while readonly does not change the value', async ({ page }) => {
      await setContent(
        page,
        `<empty-tortilla-time-picker label="Time" hour-cycle="24" value="14:30" readonly></empty-tortilla-time-picker>`,
      );
      const getEvents = await spyOnEvent(page, 'emptyTortillaTimePickerChange');
      const trigger = page.locator('[data-part="trigger"]');
      await expect(trigger).toHaveAttribute('readonly', '');
      await trigger.click();
      await trigger.pressSequentially('99:99');
      await trigger.press('Enter');
      const events = await getEvents();
      expect(events.length).toBe(0);
      await expect(trigger).toHaveValue(/14:30/);
    });

    test('an Enter that confirms an IME composition neither opens nor commits', async ({
      page,
    }) => {
      await setContent(page, PICKER_NO_VALUE);
      const getEvents = await spyOnEvent(page, 'emptyTortillaTimePickerChange');
      const trigger = page.locator('[data-part="trigger"]');
      await trigger.focus();
      await trigger.fill('14じ');
      for (const composing of ['ime', 'safari'] as const) {
        expect(await dispatchKey(trigger, { key: 'Enter', composing })).toBe(false);
      }
      await expect(page.locator('[data-part="panel"]')).toBeHidden();
      await expect(trigger).toBeFocused();
      await expect(trigger).toHaveValue('14じ');
      await expect(trigger).not.toHaveAttribute('aria-invalid', 'true');
      expect(await getEvents()).toEqual([]);
      // A plain Enter still opens the panel.
      await trigger.press('Enter');
      await expect(page.locator('[data-part="panel"]')).toBeVisible();
    });

    test('typing while disabled is not possible', async ({ page }) => {
      await setContent(
        page,
        `<empty-tortilla-time-picker label="Time" value="14:30" disabled></empty-tortilla-time-picker>`,
      );
      await expect(page.locator('[data-part="trigger"]')).toBeDisabled();
    });

    test('clicking the trigger still opens the panel', async ({ page }) => {
      await setContent(page, PICKER);
      await page.locator('[data-part="trigger"]').click();
      await expect(page.locator('[data-part="panel"]')).toBeVisible();
    });

    test('typing alone does not open the panel', async ({ page }) => {
      // A prior click (to focus) is unavoidable to type at all, but the panel should already
      // be open from that click — this asserts typing itself isn't what caused it, by
      // checking the panel opened on click, closing it, then confirming further typing
      // doesn't reopen it on its own.
      await setContent(page, PICKER_NO_VALUE);
      const trigger = page.locator('[data-part="trigger"]');
      await trigger.click();
      await expect(page.locator('[data-part="panel"]')).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(page.locator('[data-part="panel"]')).toBeHidden();
      await trigger.pressSequentially('15');
      await expect(page.locator('[data-part="panel"]')).toBeHidden();
    });
  });

  test.describe('segmented input', () => {
    // Firefox and Safari have a boolean `autocorrect` property: "off" set through it reads "on".
    test('every segment turns autocorrect off as the attribute, in every engine', async ({
      page,
    }) => {
      await setContent(
        page,
        `<empty-tortilla-time-picker label="Meeting time" input-mode="segmented" hour-cycle="12"></empty-tortilla-time-picker>`,
      );
      const segments = page.locator('[data-part="segment"]');
      await expect(segments).toHaveCount(3);
      for (const segment of await segments.all()) {
        await expect(segment).toHaveAttribute('autocorrect', 'off');
        await expect(segment).toHaveAttribute('autocapitalize', /^(off|none)$/); // Firefox writes its synonym
        await expect(segment).toHaveAttribute('spellcheck', 'false');
      }
    });
    test('typing an hour, minutes and the period commits a 24-hour value', async ({ page }) => {
      await setContent(
        page,
        `<empty-tortilla-time-picker label="Meeting time" input-mode="segmented" hour-cycle="12"></empty-tortilla-time-picker>`,
      );
      const getChanges = await spyOnEvent(page, 'emptyTortillaTimePickerChange');
      const segments = page.locator('[data-part="segment"]');
      await expect(segments).toHaveCount(3);
      await segments.first().focus();
      await page.keyboard.type('930p');
      await expect(segments.nth(2)).toHaveText('PM');
      expect(await getChanges()).toEqual(['21:30']);
      await page.keyboard.press('ArrowDown');
      expect(await getChanges()).toEqual(['21:30', '09:30']);
    });

    test('modifier shortcuts are left to the browser', async ({ page }) => {
      await setContent(
        page,
        `<empty-tortilla-time-picker label="Meeting time" input-mode="segmented" hour-cycle="12" value="10:30"></empty-tortilla-time-picker>`,
      );
      const picker = page.locator('empty-tortilla-time-picker');
      const hour = page.locator('[data-part="segment"][data-type="hour"]');
      const period = page.locator('[data-part="segment"][data-type="dayPeriod"]');
      await period.focus();
      await page.keyboard.press('Control+p');
      await expect(period).toBeFocused();
      expect(await picker.evaluate((el: any) => el.value)).toBe('10:30');
      await hour.focus();
      for (const k of [
        { key: '0', ctrlKey: true },
        { key: '5', metaKey: true },
        { key: 'ArrowLeft', altKey: true },
        { key: 'ArrowRight', altKey: true },
        { key: 'ArrowUp', ctrlKey: true },
        { key: 'Enter', ctrlKey: true },
      ]) {
        expect(await dispatchKey(hour, k)).toBe(false);
      }
      await expect(hour).toBeFocused();
      await expect(hour).toHaveText('10');
      await expect(page.locator('[data-part="panel"]')).toBeHidden();
      expect(await picker.evaluate((el: any) => el.value)).toBe('10:30');
    });

    test('read-only segments cancel only the editing keys; Enter still opens', async ({ page }) => {
      await setContent(
        page,
        `<empty-tortilla-time-picker label="Meeting time" input-mode="segmented" hour-cycle="12" value="10:30" readonly></empty-tortilla-time-picker>`,
      );
      const hour = page.locator('[data-part="segment"][data-type="hour"]');
      await hour.focus();
      for (const k of [{ key: 'c', ctrlKey: true }, { key: 'f', ctrlKey: true }, { key: 'k' }]) {
        expect(await dispatchKey(hour, k)).toBe(false);
      }
      expect(await dispatchKey(hour, { key: '3' })).toBe(true);
      expect(await dispatchKey(hour, { key: 'ArrowUp' })).toBe(true);
      await expect(hour).toHaveText('10');
      await page.keyboard.press('Enter');
      await expect(page.locator('[data-part="panel"]')).toBeVisible();
    });

    test('an on-screen keyboard types into a segment through beforeinput @mobile', async ({
      page,
      browserName,
    }) => {
      await setContent(
        page,
        `<empty-tortilla-time-picker label="Meeting time" input-mode="segmented" hour-cycle="12"></empty-tortilla-time-picker>`,
      );
      const getChanges = await spyOnEvent(page, 'emptyTortillaTimePickerChange');
      const segments = page.locator('[data-part="segment"]');
      await segments.first().click();
      expect(await segments.first().evaluate((el) => (el as HTMLElement).isContentEditable)).toBe(
        true,
      );
      // Chromium's real text insertion (what CDP sends for a soft keyboard); elsewhere the
      // beforeinput it fires.
      if (browserName === 'chromium') {
        await page.keyboard.insertText('930');
        await page.keyboard.insertText('p');
      } else {
        expect(await virtualInput(page, 'insertText', '930')).toBe(true);
        expect(await virtualInput(page, 'insertText', 'p')).toBe(true);
      }
      await expect(segments.nth(0)).toHaveText('09');
      await expect(segments.nth(1)).toHaveText('30');
      await expect(segments.nth(2)).toHaveText('PM');
      expect(await getChanges()).toEqual(['21:30']);
    });

    test('axe audit passes — segmented', async ({ page }) => {
      await setContent(
        page,
        `<empty-tortilla-time-picker label="Meeting time" input-mode="segmented" value="09:30"></empty-tortilla-time-picker>`,
      );
      expect((await runAxe(page)).violations).toEqual([]);
    });
  });

  test('a slotted footer button can close the panel programmatically', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-time-picker label="Meeting time" value="14:30"><button slot="footer" type="button" onclick="this.closest('empty-tortilla-time-picker').open = false">Done</button></empty-tortilla-time-picker>`,
    );
    await page.locator('[data-part="trigger"]').click();
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
    await expect(page.locator('[data-part="footer"] button')).toBeVisible();
    await page.getByRole('button', { name: 'Done' }).click();
    await expect(page.locator('[data-part="panel"]')).toBeHidden();
  });
  test.describe('opening scrolls the columns, not the page', () => {
    // Columns styled as 200px scroll boxes, like the stories; the picker far down a tall page.
    const TALL = `
      <style>
        [data-part="column-list"] { max-height: 200px; overflow-y: auto; }
      </style>
      <div style="height: 380px"></div>
      <empty-tortilla-time-picker label="Meeting time" value="18:45"></empty-tortilla-time-picker>
      <div style="height: 2000px"></div>
    `;
    const expectColumnScrolled = async (page: import('@playwright/test').Page) => {
      await expect
        .poll(() =>
          page.evaluate(() => {
            // The columns are created when the panel opens and their listboxes render their
            // options a moment later: until then there is nothing to measure (a throw here
            // would end the poll instead of retrying it).
            const list = document.querySelector<HTMLElement>(
              '[data-part="column"][data-column="minute"] [data-part="column-list"]',
            );
            const option = list?.querySelector<HTMLElement>('[data-state~="selected"]');
            if (!list || !option) return false;
            const a = list.getBoundingClientRect();
            const b = option.getBoundingClientRect();
            return list.scrollTop > 0 && b.top >= a.top && b.bottom <= a.bottom;
          }),
        )
        .toBe(true);
    };

    test('a click opens without moving the page', async ({ page }) => {
      await page.setViewportSize({ width: 1024, height: 560 });
      await setContent(page, TALL);
      await page.locator('[data-part="trigger"]').click();
      await expect(page.locator('[data-part="panel"]')).toBeVisible();
      await expectColumnScrolled(page);
      expect(await page.evaluate(() => window.scrollY)).toBe(0);
    });

    // date-picker's showTime panel scrolls its inline time-picker's columns the same way.
    test('date-time-picker: opening scrolls its time columns, not the page', async ({ page }) => {
      await page.setViewportSize({ width: 1024, height: 560 });
      await setContent(
        page,
        TALL.replace(
          /<empty-tortilla-time-picker[^]*?<\/empty-tortilla-time-picker>/,
          '<empty-tortilla-date-time-picker label="Appointment" value="2026-03-16T18:45"></empty-tortilla-date-time-picker>',
        ),
      );
      await page.locator('[data-part="trigger"]').click();
      await expect(page.locator('[data-part="panel"]')).toBeVisible();
      await expectColumnScrolled(page);
      expect(await page.evaluate(() => window.scrollY)).toBe(0);
    });

    // Inline has no opening: the columns are visible from the start, so they start on the
    // selection — and the page stays where it is.
    test('inline: the columns start scrolled to the selection, not the page', async ({ page }) => {
      await page.setViewportSize({ width: 1024, height: 560 });
      await setContent(
        page,
        TALL.replace(
          /<empty-tortilla-time-picker[^]*?<\/empty-tortilla-time-picker>/,
          '<empty-tortilla-time-picker inline label="Start" value="18:45"></empty-tortilla-time-picker>',
        ),
      );
      await expectColumnScrolled(page);
      expect(await page.evaluate(() => window.scrollY)).toBe(0);
    });

    test('inline: a value set later scrolls the columns to it', async ({ page }) => {
      await setContent(
        page,
        `<style>[data-part="column-list"] { max-height: 200px; overflow-y: auto; }</style>
         <empty-tortilla-time-picker inline label="Start"></empty-tortilla-time-picker>`,
      );
      await page.locator('[data-part="column-list"]').first().waitFor();
      await page.evaluate(() => {
        (
          document.querySelector('empty-tortilla-time-picker') as HTMLElement & { value?: string }
        ).value = '18:45';
      });
      await expect(
        page.locator('[data-column="minute"] [data-part="option"][data-state~="selected"]'),
      ).toHaveText('45');
      await expectColumnScrolled(page);
    });

    test('a tap opens without moving the page @mobile', async ({ page, hasTouch }) => {
      await setContent(page, TALL);
      const before = await page.evaluate(() => window.scrollY);
      const top = await page
        .locator('[data-part="trigger"]')
        .evaluate((el) => el.getBoundingClientRect().top);
      // Desktop projects run it too, with a click.
      if (hasTouch) await page.locator('[data-part="trigger"]').tap();
      else await page.locator('[data-part="trigger"]').click();
      await expect(page.locator('[data-part="panel"]')).toBeVisible();
      await expectColumnScrolled(page);
      expect(await page.evaluate(() => window.scrollY)).toBe(before);
      expect(
        await page
          .locator('[data-part="trigger"]')
          .evaluate((el) => el.getBoundingClientRect().top),
      ).toBe(top);
    });
  });

  test.describe('combobox keys on the input', () => {
    test('ArrowDown opens the panel and moves focus into the first column', async ({ page }) => {
      await setContent(page, PICKER);
      await page.locator('[data-part="trigger"]').focus();
      await page.keyboard.press('ArrowDown');
      await expect(page.locator('[data-part="panel"]')).toBeVisible();
      await expect(
        page.locator('[data-part="column"][data-column="hour"] [role="listbox"]'),
      ).toBeFocused();
    });

    test('Alt+ArrowDown opens it too; Alt+ArrowUp closes and keeps focus on the input', async ({
      page,
    }) => {
      await setContent(page, PICKER);
      const trigger = page.locator('[data-part="trigger"]');
      await trigger.click(); // pointer open: focus stays in the input
      await expect(page.locator('[data-part="panel"]')).toBeVisible();
      await page.keyboard.press('Alt+ArrowUp');
      await expect(page.locator('[data-part="panel"]')).toBeHidden();
      await expect(trigger).toBeFocused();
      await page.keyboard.press('Alt+ArrowDown');
      await expect(page.locator('[data-part="panel"]')).toBeVisible();
      await expect(
        page.locator('[data-part="column"][data-column="hour"] [role="listbox"]'),
      ).toBeFocused();
    });

    // The keys live in utils/typeable-trigger, which date-picker's input shares.
    test('date-picker: ArrowDown opens the panel and focuses the selected day', async ({
      page,
    }) => {
      await setContent(
        page,
        `<empty-tortilla-date-picker label="Day" value="2026-03-16"></empty-tortilla-date-picker>`,
      );
      await page.locator('[data-part="trigger"]').focus();
      await page.keyboard.press('ArrowDown');
      await expect(page.locator('[data-part="panel"]')).toBeVisible();
      await expect(page.locator('[data-date="2026-03-16"] [data-part="day-button"]')).toBeFocused();
    });

    test('date-picker: Alt+ArrowDown opens the panel too', async ({ page }) => {
      await setContent(
        page,
        `<empty-tortilla-date-picker label="Day" value="2026-03-16"></empty-tortilla-date-picker>`,
      );
      await page.locator('[data-part="trigger"]').focus();
      await page.keyboard.press('Alt+ArrowDown');
      await expect(page.locator('[data-part="panel"]')).toBeVisible();
      await expect(page.locator('[data-date="2026-03-16"] [data-part="day-button"]')).toBeFocused();
    });

    for (const key of ['ArrowDown', 'Alt+ArrowDown']) {
      test(`date-time-picker: ${key} opens the panel and focuses the selected day`, async ({
        page,
      }) => {
        await setContent(
          page,
          `<empty-tortilla-date-time-picker label="Appointment" value="2026-03-16T14:30"></empty-tortilla-date-time-picker>`,
        );
        await page.locator('[data-part="trigger"]').focus();
        await page.keyboard.press(key);
        await expect(page.locator('[data-part="panel"]')).toBeVisible();
        await expect(
          page.locator('[data-date="2026-03-16"] [data-part="day-button"]'),
        ).toBeFocused();
      });
    }

    test('ArrowDown while a click left focus in the input moves it into the columns', async ({
      page,
    }) => {
      await setContent(page, PICKER);
      const trigger = page.locator('[data-part="trigger"]');
      await trigger.click();
      await expect(page.locator('[data-part="panel"]')).toBeVisible();
      await expect(trigger).toBeFocused();
      await page.keyboard.press('ArrowDown');
      await expect(
        page.locator('[data-part="column"][data-column="hour"] [role="listbox"]'),
      ).toBeFocused();
    });
  });

  test.describe('inline columns group', () => {
    const INLINE = `<empty-tortilla-time-picker inline label="Start time" helper-text="Opening hours" value="09:30"></empty-tortilla-time-picker>`;

    test('is a group named by the label, and axe finds no prohibited name', async ({ page }) => {
      await setContent(page, INLINE);
      await expect(page.getByRole('group', { name: 'Start time' })).toBeVisible();
      const results = await runAxe(page);
      expect(results.violations).toEqual([]);
      expect(results.incomplete.filter((r) => r.id === 'aria-prohibited-attr')).toEqual([]);
    });

    test('segmented: axe finds no prohibited name on the columns', async ({ page }) => {
      await setContent(
        page,
        `<empty-tortilla-time-picker input-mode="segmented" label="Start time" value="09:30"></empty-tortilla-time-picker>`,
      );
      await page.locator('[data-part="open-button"]').click();
      await expect(page.locator('[data-part="panel"]')).toBeVisible();
      const results = await runAxe(page);
      expect(results.violations).toEqual([]);
      expect(results.incomplete.filter((r) => r.id === 'aria-prohibited-attr')).toEqual([]);
    });

    // Validation on change sets `invalid` (or swaps the helper) while the user is still in a
    // column: the columns must keep their parent, or Stencil rebuilds them and focus falls to
    // <body>.
    for (const change of ['invalid', 'helperText'] as const) {
      test(`setting ${change} while a column has focus keeps focus and the column`, async ({
        page,
      }) => {
        await setContent(
          page,
          `<empty-tortilla-time-picker inline label="Start" value="09:30" error-text="Required"></empty-tortilla-time-picker>`,
        );
        const minute = page.locator('[data-column="minute"] [role="listbox"]');
        await minute.focus();
        await expect(minute).toBeFocused();
        await minute.evaluate((el) => ((el as HTMLElement & { __mark?: number }).__mark = 1));
        await page.evaluate((c) => {
          const tp = document.querySelector('empty-tortilla-time-picker') as HTMLElement & {
            invalid?: boolean;
            helperText?: string;
          };
          if (c === 'invalid') tp.invalid = true;
          else tp.helperText = 'Local time';
        }, change);
        await expect(
          page.locator(change === 'invalid' ? '[data-part="error"]' : '[data-part="helper"]'),
        ).toHaveText(change === 'invalid' ? 'Required' : 'Local time');
        await expect(minute).toBeFocused();
        expect(
          await minute.evaluate((el) => (el as HTMLElement & { __mark?: number }).__mark),
        ).toBe(1);
        // And the new text describes the columns.
        const described = (await page
          .locator('[data-part="columns"]')
          .getAttribute('aria-describedby'))!;
        await expect(page.locator(`[id="${described}"]`)).toHaveText(
          change === 'invalid' ? 'Required' : 'Local time',
        );
      });
    }
  });
});

test.describe('empty-tortilla-time-picker — the frame that opens the panel (2026-11-22)', () => {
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
    /** The focused column (`data-column`), else the focused element's part. */
    focused: string | null;
    /** Per column that scrolls: its selected option is in the middle of the column. */
    centred: boolean[];
  }

  /**
   * Records what each of the next `count` frames paints: a ResizeObserver's first notification
   * comes after every animation-frame callback (Stencil renders in one) and after layout, just
   * before paint.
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
          const centred = Array.from(document.querySelectorAll('[data-part="column-list"]'))
            .filter((list) => list.scrollHeight > list.clientHeight)
            .map((list) => {
              const option = list.querySelector('[data-state~="selected"]');
              if (!option) return false;
              const a = list.getBoundingClientRect();
              const b = option.getBoundingClientRect();
              const middle = (b.top + b.bottom) / 2 - (a.top + a.bottom) / 2;
              return list.scrollTop > 0 && Math.abs(middle) < b.height;
            });
          log.push({
            panel:
              !!panel &&
              panel.getClientRects().length > 0 &&
              getComputedStyle(panel).visibility === 'visible',
            focused:
              active?.closest('[data-column]')?.getAttribute('data-column') ??
              active?.getAttribute('data-part') ??
              null,
            centred,
          });
        });
        ro.observe(document.documentElement);
        if (++n < total) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }, count);
  }

  test('without componentOnReady(), the first painted frame has the hour column focused and the columns on the selection', async ({
    page,
  }) => {
    await setContent(
      page,
      `<style>[data-part="column-list"] { max-height: 160px; overflow-y: auto; }</style>
       <empty-tortilla-time-picker label="Meeting time" hour-cycle="24" value="18:45"></empty-tortilla-time-picker>`,
    );
    expect(await stripComponentOnReady(page, ['time-picker', 'listbox', 'popover'])).toBe(true);
    const trigger = page.locator('[data-part="trigger"]');
    const hours = page.locator('[data-part="column"][data-column="hour"] [role="listbox"]');
    // A first opening may load the listbox's code (the lazy build fetches it on first use);
    // the frame under test is a reopen, as when a person comes back to the field.
    await trigger.focus();
    await page.keyboard.press('ArrowDown');
    await expect(hours).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-part="panel"]')).toBeHidden();
    await trigger.focus();

    await recordFrames(page, 20);
    await page.keyboard.press('ArrowDown');
    await page.waitForFunction(
      () => (window as unknown as { __frames: unknown[] }).__frames.length >= 20,
    );
    const frames: Frame[] = await page.evaluate(
      () => (window as unknown as { __frames: Frame[] }).__frames,
    );
    // Both used to land a task after the panel painted: a frame with the keyboard in the input
    // and the columns at their top, then the jump.
    expect(frames.find((f) => f.panel)).toEqual({
      panel: true,
      focused: 'hour',
      centred: [true, true],
    });
  });

  test('without componentOnReady(), ArrowDown straight after a click reaches the hour column', async ({
    page,
  }) => {
    await setContent(page, PICKER);
    expect(await stripComponentOnReady(page, ['time-picker', 'listbox', 'popover'])).toBe(true);
    await page.locator('[data-part="trigger"]').click();
    // No wait: the columns' listboxes may not have rendered yet.
    await page.keyboard.press('ArrowDown');
    await expect(
      page.locator('[data-part="column"][data-column="hour"] [role="listbox"]'),
    ).toBeFocused();
  });
});
