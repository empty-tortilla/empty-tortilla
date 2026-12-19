import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe, spyOnEvent } from '../../../e2e-utils';

const PICKER = `
<empty-tortilla-date-time-picker label="Appointment" placeholder="Pick date &amp; time" value="2026-03-16T14:30">
</empty-tortilla-date-time-picker>
`;

const PICKER_NO_VALUE = `
<empty-tortilla-date-time-picker label="Appointment" placeholder="Pick date &amp; time">
</empty-tortilla-date-time-picker>
`;

test.describe('empty-tortilla-date-time-picker', () => {
  test('renders trigger with placeholder when no value', async ({ page }) => {
    await setContent(page, PICKER_NO_VALUE);
    const trigger = page.locator('[data-part="trigger"]');
    await expect(trigger).toBeVisible();
    await expect(trigger).toHaveAttribute('placeholder', 'Pick date & time');
    await expect(trigger).toHaveValue('');
  });

  test('renders formatted datetime in trigger when value is pre-set', async ({ page }) => {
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

  test('panel contains both calendar and time sections', async ({ page }) => {
    await setContent(page, PICKER);
    await page.locator('[data-part="trigger"]').click();
    await expect(page.locator('[data-part="calendar-section"]')).toBeVisible();
    await expect(page.locator('[data-part="time-section"]')).toBeVisible();
  });

  test('calendar grid is visible inside panel', async ({ page }) => {
    await setContent(page, PICKER);
    await page.locator('[data-part="trigger"]').click();
    await expect(page.locator('[data-part="grid"]')).toBeVisible();
  });

  test('time columns are visible inside panel', async ({ page }) => {
    await setContent(page, PICKER);
    await page.locator('[data-part="trigger"]').click();
    await expect(page.locator('[data-part="column"][data-column="hour"]')).toBeVisible();
    await expect(page.locator('[data-part="column"][data-column="minute"]')).toBeVisible();
  });

  test('pre-set value shows selected date in calendar', async ({ page }) => {
    await setContent(page, PICKER);
    await page.locator('[data-part="trigger"]').click();
    const selected = page.locator('[data-part="day-cell"][aria-selected="true"]');
    await expect(selected).toHaveCount(1);
  });

  test('pre-set value shows selected time in columns', async ({ page }) => {
    await setContent(page, PICKER);
    await page.locator('[data-part="trigger"]').click();
    await expect(
      page.locator(
        '[data-part="column"][data-column="hour"] [data-part="option"][aria-selected="true"]',
      ),
    ).toHaveCount(1);
    await expect(
      page.locator(
        '[data-part="column"][data-column="minute"] [data-part="option"][aria-selected="true"]',
      ),
    ).toHaveCount(1);
  });

  test('selecting a date does NOT close the panel', async ({ page }) => {
    await setContent(page, PICKER_NO_VALUE);
    await page.locator('[data-part="trigger"]').click();
    await page.locator('[data-part="panel"]').waitFor({ state: 'visible' });
    await page.locator('[data-part="day-button"]:not([aria-disabled="true"])').first().click();
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
  });

  test('selecting date + time emits emptyTortillaDateTimePickerChange with ISO datetime', async ({
    page,
  }) => {
    await setContent(page, PICKER_NO_VALUE);
    const getEvents = await spyOnEvent(page, 'emptyTortillaDateTimePickerChange');
    await page.locator('[data-part="trigger"]').click();
    await page.locator('[data-part="panel"]').waitFor({ state: 'visible' });
    await page.locator('[data-part="day-button"]:not([aria-disabled="true"])').first().click();
    await page
      .locator('[data-part="column"][data-column="hour"] [data-part="option"]')
      .first()
      .click();
    await page
      .locator('[data-part="column"][data-column="minute"] [data-part="option"]')
      .first()
      .click();
    const events = await getEvents();
    expect(events.length).toBeGreaterThanOrEqual(1);
    // Last event should be a full datetime
    const last = events[events.length - 1] as string;
    expect(last).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
  });

  test('pressing Escape closes the panel', async ({ page }) => {
    await setContent(page, PICKER);
    await page.locator('[data-part="trigger"]').click();
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-part="panel"]')).toBeHidden();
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
      `<empty-tortilla-date-time-picker label="Appointment" disabled></empty-tortilla-date-time-picker>`,
    );
    await expect(page.locator('[data-part="trigger"]')).toBeDisabled();
  });

  test('invalid state renders error with role="alert"', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-date-time-picker label="Appointment" invalid error-text="Required"></empty-tortilla-date-time-picker>`,
    );
    const error = page.locator('[data-part="error"]');
    await expect(error).toBeVisible();
    await expect(error).toHaveAttribute('role', 'alert');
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

    test('typing a full valid datetime and pressing Enter commits and closes the panel', async ({
      page,
    }) => {
      await setContent(page, PICKER_NO_VALUE);
      const getEvents = await spyOnEvent(page, 'emptyTortillaDateTimePickerChange');
      const trigger = page.locator('[data-part="trigger"]');
      await trigger.click();
      await expect(page.locator('[data-part="panel"]')).toBeVisible();
      await trigger.fill('2026-08-23T15:45');
      await trigger.press('Enter');
      const events = await getEvents();
      expect(events[events.length - 1]).toBe('2026-08-23T15:45');
      await expect(page.locator('[data-part="panel"]')).toBeHidden();
    });

    test('typing a full valid datetime and blurring commits', async ({ page }) => {
      await setContent(page, PICKER_NO_VALUE);
      const getEvents = await spyOnEvent(page, 'emptyTortillaDateTimePickerChange');
      const trigger = page.locator('[data-part="trigger"]');
      await trigger.fill('2026-08-23T15:45');
      await trigger.blur();
      const events = await getEvents();
      expect(events[events.length - 1]).toBe('2026-08-23T15:45');
      await expect(trigger).toHaveValue(/2026/);
    });

    test('typing invalid text reverts to the previous value on blur', async ({ page }) => {
      await setContent(page, PICKER); // pre-set to 2026-03-16T14:30
      const getEvents = await spyOnEvent(page, 'emptyTortillaDateTimePickerChange');
      const trigger = page.locator('[data-part="trigger"]');
      await trigger.fill('not a datetime');
      await trigger.blur();
      const events = await getEvents();
      expect(events.length).toBe(0);
      await expect(trigger).not.toHaveValue('not a datetime');
      await expect(trigger).toHaveAttribute('aria-invalid', 'true');
    });

    test('typing while readonly does not change the value', async ({ page }) => {
      await setContent(
        page,
        `<empty-tortilla-date-time-picker label="Appointment" value="2026-03-16T14:30" readonly></empty-tortilla-date-time-picker>`,
      );
      const getEvents = await spyOnEvent(page, 'emptyTortillaDateTimePickerChange');
      const trigger = page.locator('[data-part="trigger"]');
      await expect(trigger).toHaveAttribute('readonly', '');
      await trigger.click();
      await trigger.pressSequentially('2099-01-01T00:00');
      await trigger.press('Enter');
      const events = await getEvents();
      expect(events.length).toBe(0);
      await expect(trigger).toHaveValue(/2026/);
    });

    test('typing while disabled is not possible', async ({ page }) => {
      await setContent(
        page,
        `<empty-tortilla-date-time-picker label="Appointment" value="2026-03-16T14:30" disabled></empty-tortilla-date-time-picker>`,
      );
      await expect(page.locator('[data-part="trigger"]')).toBeDisabled();
    });

    test('clicking the trigger still opens the panel', async ({ page }) => {
      await setContent(page, PICKER);
      await page.locator('[data-part="trigger"]').click();
      await expect(page.locator('[data-part="panel"]')).toBeVisible();
    });
  });

  test('a slotted footer button closes the panel after a two-step pick', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-date-time-picker label="Appointment" value="2026-03-16T14:30"><button slot="footer" type="button" onclick="this.closest('empty-tortilla-date-time-picker').open = false">Done</button></empty-tortilla-date-time-picker>`,
    );
    await page.locator('[data-part="trigger"]').click();
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
    await page.getByRole('button', { name: 'Done' }).click();
    await expect(page.locator('[data-part="panel"]')).toBeHidden();
  });
});

test.describe('empty-tortilla-date-time-picker — the frame that opens the panel (2026-11-22)', () => {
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
    /** Per time column that scrolls: its selected option is in the middle of the column. */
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
          const lists = Array.from(document.querySelectorAll('[data-part="column-list"]'));
          const centred = lists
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
            focused: active?.closest('[data-date]')?.getAttribute('data-date') ?? null,
            centred,
          });
        });
        ro.observe(document.documentElement);
        if (++n < total) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }, count);
  }

  test('without componentOnReady(), the first painted frame has the day focused and the time columns on the selection', async ({
    page,
  }) => {
    await setContent(
      page,
      `<style>[data-part="column-list"] { max-height: 160px; overflow-y: auto; }</style>
       <empty-tortilla-date-time-picker label="Appointment" value="2026-03-16T18:45"></empty-tortilla-date-time-picker>`,
    );
    const tags = ['date-time-picker', 'date-picker', 'calendar', 'time-picker', 'listbox'];
    expect(await stripComponentOnReady(page, [...tags, 'popover'])).toBe(true);
    const trigger = page.locator('[data-part="trigger"]');
    const day = page.locator('[data-date="2026-03-16"] [data-part="day-button"]');
    // A first opening may load the panel's code (the lazy build fetches it on first use);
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
    // Both used to land a task after the panel painted: a frame with the keyboard in the input
    // and the columns at their top, then the jump.
    expect(frames.find((f) => f.panel)).toEqual({
      panel: true,
      focused: '2026-03-16',
      centred: [true, true],
    });
  });
});

test.describe('empty-tortilla-date-time-picker segmented input', () => {
  // Firefox and Safari have a boolean `autocorrect` property: "off" set through it reads "on".
  test('every segment turns autocorrect off as the attribute, in every engine', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-date-time-picker label="Appointment" input-mode="segmented" hour-cycle="24"></empty-tortilla-date-time-picker>`,
    );
    const segments = page.locator('[data-part="segment"]');
    // Day, month and year, then hour and minute.
    await expect(segments).toHaveCount(5);
    for (const segment of await segments.all()) {
      await expect(segment).toHaveAttribute('autocorrect', 'off');
      await expect(segment).toHaveAttribute('autocapitalize', /^(off|none)$/); // Firefox writes its synonym
      await expect(segment).toHaveAttribute('spellcheck', 'false');
    }
  });
});
