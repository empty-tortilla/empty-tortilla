import { test, expect, type Page } from '../../../e2e-fixtures';
import {
  afterFrames,
  setContent,
  runAxe,
  spyOnEvent,
  touchDrag,
  TOUCH_CONTEXT,
  hasTouchInput,
  NO_TOUCH_INPUT,
  isWebKit,
  WEBKIT_NO_PAN,
  oneHitTarget,
} from '../../../e2e-utils';

/**
 * Browser-level behaviour for `empty-tortilla-scheduler` — the pointer drag route (real
 * hit-testing onto cells and slots), focus staying on a moved event, and the composed
 * calendar's keyboard in the month view.
 *
 * Markup, controls and the keyboard move route are covered in `scheduler.spec.ts`.
 */
const EVENTS = [
  { id: 'design', title: 'Design review', start: '2026-04-15T09:00', end: '2026-04-15T10:30' },
  { id: 'offsite', title: 'Offsite', start: '2026-04-14', end: '2026-04-16' },
  {
    id: 'fixed',
    title: 'Payroll',
    start: '2026-04-17T14:00',
    end: '2026-04-17T15:00',
    readonly: true,
  },
];

/**
 * The page owns the array: a move handler that applies what the component asked for — at once,
 * or `delay` ms later (a consumer that checks with a server first), with `suffix` appended to the
 * start (a server that echoes seconds), or not at all (`refuse`).
 */
async function mount(
  page: Page,
  attrs: string,
  {
    events = EVENTS,
    delay,
    suffix = '',
    refuse = false,
  }: { events?: unknown[]; delay?: number; suffix?: string; refuse?: boolean } = {},
) {
  await setContent(
    page,
    `<style>
      [data-part="slot"] { min-height: 20px; }
      [data-part="event"] { display: block; }
      [data-part="day-cell"] { height: 60px; vertical-align: top; }
    </style>
    <empty-tortilla-scheduler id="s" date="2026-04-15" start-hour="8" end-hour="18" ${attrs}></empty-tortilla-scheduler>`,
  );
  await page.evaluate(
    ({ events, delay, suffix, refuse }) => {
      const el = document.getElementById('s') as any;
      el.events = events;
      el.addEventListener('emptyTortillaSchedulerEventMove', (e: any) => {
        if (refuse) return;
        const { event, start, end, allDay } = e.detail;
        const apply = () => {
          el.events = el.events.map((ev: any) =>
            ev.id === event.id
              ? { ...ev, start: start + suffix, end, ...(allDay === undefined ? {} : { allDay }) }
              : ev,
          );
        };
        if (delay === undefined) apply();
        else setTimeout(apply, delay);
      });
    },
    { events, delay, suffix, refuse },
  );
  await expect(page.locator('[data-part="event"]').first()).toBeVisible();
}

/** An event's button; never the copy a move leaves for an instant (`data-leaving`). */
const eventOf = (page: Page, id: string) =>
  page.locator(`[data-part="event"][data-event-id="${id}"]:not([data-leaving])`);

async function dragTo(
  page: Page,
  id: string,
  target: ReturnType<Page['locator']>,
  source: ReturnType<Page['locator']> = eventOf(page, id),
) {
  const from = (await source.boundingBox())!;
  const to = (await target.boundingBox())!;
  await page.mouse.move(from.x + 8, from.y + 8);
  await page.mouse.down();
  await page.mouse.move(from.x + 20, from.y + 20);
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 4 });
  await expect(target).toHaveAttribute('data-drop-target', 'true');
  await expect(source).toHaveAttribute('data-state', 'dragging');
  await page.mouse.up();
}

test.describe('empty-tortilla-scheduler', () => {
  test('week: an event dragged onto another day’s slot moves there, duration kept', async ({
    page,
  }) => {
    await mount(page, 'view="week" movable');
    const moves = await spyOnEvent(page, 'emptyTortillaSchedulerEventMove');
    const clicks = await spyOnEvent(page, 'emptyTortillaSchedulerEventClick');
    const target = page.locator(
      '[data-part="day-column"][data-date="2026-04-16"] [data-part="slot"][data-time="10:00"]',
    );
    await dragTo(page, 'design', target);
    expect(await moves()).toEqual([
      { event: EVENTS[0], start: '2026-04-16T10:00', end: '2026-04-16T11:30' },
    ]);
    await expect(
      page.locator('[data-part="day-column"][data-date="2026-04-16"] [data-event-id="design"]'),
    ).toHaveCount(1);
    await expect(target).not.toHaveAttribute('data-drop-target', 'true');
    // The pointer-up that ends a drag is not a click on the event.
    expect(await clicks()).toEqual([]);
  });

  test('week: an all-day event moves across all-day cells', async ({ page }) => {
    await mount(page, 'view="week" movable');
    const moves = await spyOnEvent(page, 'emptyTortillaSchedulerEventMove');
    await dragTo(
      page,
      'offsite',
      page.locator('[data-part="all-day-cell"][data-date="2026-04-12"]'),
      page.locator('[data-part="all-day-cell"][data-date="2026-04-14"] [data-event-id="offsite"]'),
    );
    expect(await moves()).toEqual([{ event: EVENTS[1], start: '2026-04-12', end: '2026-04-14' }]);
  });

  test('week: a timed event dropped on the all-day row becomes all-day, and back onto a slot timed', async ({
    page,
  }) => {
    await mount(page, 'view="week" movable');
    const moves = await spyOnEvent(page, 'emptyTortillaSchedulerEventMove');
    await dragTo(
      page,
      'design',
      page.locator('[data-part="all-day-cell"][data-date="2026-04-13"]'),
    );
    expect(await moves()).toEqual([
      { event: EVENTS[0], start: '2026-04-13', end: undefined, allDay: true },
    ]);
    const chip = page.locator(
      '[data-part="all-day-cell"][data-date="2026-04-13"] [data-event-id="design"]',
    );
    await expect(chip).toHaveAttribute('data-all-day', 'true');
    // The array now holds it as all-day; a slot takes it back, one hour long.
    const slot = page.locator(
      '[data-part="day-column"][data-date="2026-04-17"] [data-part="slot"][data-time="11:00"]',
    );
    await dragTo(page, 'design', slot, chip);
    const [, second] = await moves();
    expect(second).toMatchObject({
      start: '2026-04-17T11:00',
      end: '2026-04-17T12:00',
      allDay: false,
    });
    await expect(
      page.locator('[data-part="day-column"][data-date="2026-04-17"] [data-event-id="design"]'),
    ).not.toHaveAttribute('data-all-day', 'true');
  });

  test('a readonly event and a non-movable scheduler do not drag', async ({ page }) => {
    await mount(page, 'view="week" movable');
    const moves = await spyOnEvent(page, 'emptyTortillaSchedulerEventMove');
    const from = (await eventOf(page, 'fixed').boundingBox())!;
    const to = (await page
      .locator(
        '[data-part="day-column"][data-date="2026-04-13"] [data-part="slot"][data-time="09:00"]',
      )
      .boundingBox())!;
    await page.mouse.move(from.x + 5, from.y + 5);
    await page.mouse.down();
    await page.mouse.move(to.x + 10, to.y + 10, { steps: 3 });
    await page.mouse.up();
    expect(await moves()).toEqual([]);
    await expect(eventOf(page, 'fixed')).toHaveAttribute('data-state', 'readonly');
  });

  test('readonly: no drag even with movable, and a day click selects nothing', async ({ page }) => {
    await mount(page, 'view="month" movable readonly');
    const moves = await spyOnEvent(page, 'emptyTortillaSchedulerEventMove');
    const selects = await spyOnEvent(page, 'emptyTortillaSchedulerDateSelect');
    const from = (await eventOf(page, 'design').boundingBox())!;
    const cell = page.locator('[data-part="day-cell"][data-date="2026-04-22"]');
    const to = (await cell.boundingBox())!;
    await page.mouse.move(from.x + 5, from.y + 5);
    await page.mouse.down();
    await page.mouse.move(to.x + 10, to.y + 10, { steps: 3 });
    await page.mouse.up();
    expect(await moves()).toEqual([]);
    await expect(eventOf(page, 'design')).toHaveAttribute('data-state', 'readonly');
    await page
      .locator('[data-part="day-cell"][data-date="2026-04-22"] [data-part="day-button"]')
      .click();
    expect(await selects()).toEqual([]);
  });

  test('month: drag onto another day cell, and keyboard moves keep focus on the event', async ({
    page,
  }) => {
    await mount(page, 'movable');
    const moves = await spyOnEvent(page, 'emptyTortillaSchedulerEventMove');
    await dragTo(page, 'design', page.locator('[data-part="day-cell"][data-date="2026-04-21"]'));
    expect(await moves()).toEqual([
      { event: EVENTS[0], start: '2026-04-21T09:00', end: '2026-04-21T10:30' },
    ]);
    const moved = eventOf(page, 'design');
    await expect(page.locator('[data-date="2026-04-21"] [data-part="event"]')).toHaveCount(1);
    await moved.focus();
    await page.keyboard.press('Space');
    await page.keyboard.press('ArrowLeft');
    await expect(page.locator('[data-date="2026-04-20"] [data-part="event"]')).toHaveCount(1);
    await expect(eventOf(page, 'design')).toBeFocused();
    // Focus went to the button in the new cell: the move is what its focus announcement says.
    await expect(eventOf(page, 'design')).toHaveAccessibleDescription(
      'Design review moved to Apr 20, 9:00 AM',
    );
    await page.keyboard.press('Enter');
    // Dropped: where it sits in its day again, and the hint.
    await expect(eventOf(page, 'design')).toHaveAccessibleDescription(
      '1 of 1. Press Space to move',
    );
    // Enter drops the picked-up event where it is: no further move, and no click.
    expect((await moves()).length).toBe(2);
    await expect(eventOf(page, 'design')).toHaveAttribute('data-state', 'default');
  });

  test('keyboard grab: arrows alone move nothing, Space picks up, Escape puts it back', async ({
    page,
  }) => {
    await mount(page, 'view="week" movable');
    const moves = await spyOnEvent(page, 'emptyTortillaSchedulerEventMove');
    const clicks = await spyOnEvent(page, 'emptyTortillaSchedulerEventClick');
    await eventOf(page, 'design').focus();
    // After the all-day Offsite on the same day: the second of two.
    await expect(eventOf(page, 'design')).toHaveAccessibleDescription(
      '2 of 2. Press Space to move',
    );
    await page.keyboard.press('ArrowRight');
    expect(await moves()).toEqual([]);
    await page.keyboard.press('Space');
    await expect(eventOf(page, 'design')).toHaveAttribute('data-state', 'dragging');
    await expect(page.locator('[data-part="status"]')).toContainText('Design review picked up');
    // Picked up, it no longer says "Press Space to move".
    await expect(eventOf(page, 'design')).toHaveAccessibleDescription('');
    await page.keyboard.press('ArrowRight');
    await expect(
      page.locator('[data-part="day-column"][data-date="2026-04-16"] [data-event-id="design"]'),
    ).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(
      page.locator('[data-part="day-column"][data-date="2026-04-15"] [data-event-id="design"]'),
    ).toBeFocused();
    await expect(eventOf(page, 'design')).toHaveAttribute('data-state', 'default');
    // The cancel moved it back into its old column: a new button, focused, described by it.
    await expect(eventOf(page, 'design')).toHaveAccessibleDescription(
      'Move cancelled, Design review back at Apr 15, 9:00 AM',
    );
    expect((await moves()).map((m: any) => m.start)).toEqual([
      '2026-04-16T09:00',
      '2026-04-15T09:00',
    ]);
    // Space was the grab, never a click.
    expect(await clicks()).toEqual([]);
  });

  test('a cancelled drag leaves the event where it was', async ({ page }) => {
    await mount(page, 'view="week" movable');
    const moves = await spyOnEvent(page, 'emptyTortillaSchedulerEventMove');
    const clicks = await spyOnEvent(page, 'emptyTortillaSchedulerEventClick');
    await page.evaluate(() => {
      document.addEventListener('pointerdown', (e) => ((window as any).__pid = e.pointerId), true);
    });
    const source = eventOf(page, 'design');
    const target = page.locator(
      '[data-part="day-column"][data-date="2026-04-16"] [data-part="slot"][data-time="10:00"]',
    );
    const from = (await source.boundingBox())!;
    const to = (await target.boundingBox())!;
    await page.mouse.move(from.x + 8, from.y + 8);
    await page.mouse.down();
    await page.mouse.move(from.x + 20, from.y + 20);
    await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 4 });
    await expect(target).toHaveAttribute('data-drop-target', 'true');
    // At the slot's coordinates, so a drag that committed on cancel would drop it there.
    const at = { clientX: to.x + to.width / 2, clientY: to.y + to.height / 2 };
    await source.evaluate((el, xy) => {
      const init = { ...xy, pointerId: (window as any).__pid, bubbles: true, pointerType: 'mouse' };
      el.dispatchEvent(new PointerEvent('pointercancel', init));
    }, at);
    await page.mouse.up();
    expect(await moves()).toEqual([]);
    await expect(source).toHaveAttribute('data-state', 'default');
    await expect(page.locator('[data-drop-target]')).toHaveCount(0);
    await expect(
      page.locator('[data-part="day-column"][data-date="2026-04-15"] [data-event-id="design"]'),
    ).toHaveCount(1);
    // The next click on an event is a click. Counted from here: the release above ends a press
    // whose cancel was faked with the button still down, and WebKit sends that press's click to
    // the element that held its pointer capture (Chromium and Firefox, to the common ancestor).
    // A real cancel ends the press: no release and no click follow it.
    const before = (await clicks()).length;
    await eventOf(page, 'design').click();
    expect(await clicks()).toHaveLength(before + 1);
  });

  test('keyboard moves never lose the event: the view follows, Down stops at the last slot', async ({
    page,
  }) => {
    const events = [
      { id: 'sat', title: 'Saturday', start: '2026-04-18T09:00', end: '2026-04-18T10:00' },
      { id: 'late', title: 'Late', start: '2026-04-15T17:00', end: '2026-04-15T18:00' },
    ];
    await mount(page, 'view="week" movable', { events });
    const moves = await spyOnEvent(page, 'emptyTortillaSchedulerEventMove');
    // The inline arrow from the last visible day: the week follows the event.
    await eventOf(page, 'sat').focus();
    await page.keyboard.press('Space');
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('#s')).toHaveAttribute('date', '2026-04-19');
    await expect(
      page.locator('[data-part="day-column"][data-date="2026-04-19"] [data-event-id="sat"]'),
    ).toBeFocused();
    // Down to the last visible slot, then no further: focus stays on the event.
    await page.locator('#s').evaluate((el: any) => (el.date = '2026-04-15'));
    await eventOf(page, 'late').focus();
    await page.keyboard.press('Space');
    await page.keyboard.press('ArrowDown');
    // Redrawn at 17:30 (the last slot) before the next press.
    await expect(eventOf(page, 'late')).toHaveAttribute('aria-label', /5:30\sPM/);
    await expect(eventOf(page, 'late')).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(eventOf(page, 'late')).toBeFocused();
    expect((await moves()).map((m: any) => m.start)).toEqual([
      '2026-04-19T09:00',
      '2026-04-15T17:30',
    ]);
  });

  test('month: Down past the last drawn week moves the view, focus on the event', async ({
    page,
  }) => {
    const events = [{ id: 'end', title: 'Month end', start: '2026-04-29T09:00' }];
    await mount(page, 'movable', { events });
    await eventOf(page, 'end').focus();
    await page.keyboard.press('Space');
    await page.keyboard.press('ArrowDown');
    await expect(eventOf(page, 'end')).toHaveAttribute('data-date', '2026-05-06');
    await expect(eventOf(page, 'end')).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(page.locator('#s')).toHaveAttribute('date', '2026-05-13');
    await expect(eventOf(page, 'end')).toHaveAttribute('data-date', '2026-05-13');
    await expect(eventOf(page, 'end')).toBeFocused();
  });

  test('a move the consumer applies later still ends with focus on the moved event', async ({
    page,
  }) => {
    const events = [
      { id: 'design', title: 'Design review', start: '2026-04-15T09:00' },
      { id: 'late', title: 'Late', start: '2026-04-15T11:00' },
    ];
    await mount(page, 'view="week" movable', { events, delay: 150 });
    await eventOf(page, 'design').focus();
    await page.keyboard.press('Space');
    await page.keyboard.press('ArrowRight');
    await expect(
      page.locator('[data-part="day-column"][data-date="2026-04-16"] [data-event-id="design"]'),
    ).toBeFocused();
  });

  test('a move applied after the user has left the scheduler does not take focus back', async ({
    page,
  }) => {
    const events = [
      { id: 'design', title: 'Design review', start: '2026-04-15T09:00' },
      { id: 'sat', title: 'Saturday', start: '2026-04-18T09:00' },
    ];
    await mount(page, 'view="week" movable', { events, delay: 600 });
    await page.evaluate(() => {
      const input = document.createElement('input');
      input.id = 'outside';
      document.body.prepend(input);
    });
    const moved = page.locator(
      '[data-part="day-column"][data-date="2026-04-16"] [data-event-id="design"]',
    );
    await eventOf(page, 'design').focus();
    await page.keyboard.press('Space');
    await page.keyboard.press('ArrowRight');
    await page.locator('#outside').click();
    await page.keyboard.type('hi');
    await expect(moved).toHaveCount(1);
    await expect(page.locator('#outside')).toBeFocused();
    await expect(page.locator('#outside')).toHaveValue('hi');
    // Nor does a later edge move, applied after the user went elsewhere, move the view.
    await eventOf(page, 'sat').focus();
    await page.keyboard.press('Space');
    await page.keyboard.press('ArrowRight');
    await page.locator('#outside').click();
    await expect(eventOf(page, 'sat')).toHaveCount(0);
    // negative check: the late move neither pulls focus back nor moves the view
    await page.waitForTimeout(100);
    await expect(page.locator('#outside')).toBeFocused();
    await expect(page.locator('#s')).toHaveAttribute('date', '2026-04-15');
  });

  test('a refused move leaves the view and the focus where they were', async ({ page }) => {
    const events = [{ id: 'sat', title: 'Saturday', start: '2026-04-18T09:00' }];
    await mount(page, 'view="week" movable', { events, refuse: true });
    const changes = await spyOnEvent(page, 'emptyTortillaSchedulerChange');
    const moves = await spyOnEvent(page, 'emptyTortillaSchedulerEventMove');
    await eventOf(page, 'sat').focus();
    await page.keyboard.press('Space');
    await page.keyboard.press('ArrowRight');
    expect(await moves()).toHaveLength(1);
    // negative check: no change follows the move
    await page.waitForTimeout(100);
    await expect(page.locator('#s')).toHaveAttribute('date', '2026-04-15');
    expect(await changes()).toEqual([]);
    await expect(
      page.locator('[data-part="day-column"][data-date="2026-04-18"] [data-event-id="sat"]'),
    ).toBeFocused();
  });

  test('focus follows a move the consumer echoes in another datetime spelling', async ({
    page,
  }) => {
    const events = [{ id: 'design', title: 'Design review', start: '2026-04-15T09:00' }];
    await mount(page, 'view="week" movable', { events, delay: 150, suffix: ':00' });
    await eventOf(page, 'design').focus();
    await page.keyboard.press('Space');
    await page.keyboard.press('ArrowRight');
    await expect(
      page.locator('[data-part="day-column"][data-date="2026-04-16"] [data-event-id="design"]'),
    ).toBeFocused();
  });

  test('a move applied long after the key press does not pull focus to it', async ({ page }) => {
    await page.clock.install();
    const events = [{ id: 'design', title: 'Design review', start: '2026-04-15T09:00' }];
    await mount(page, 'view="week" movable', { events, refuse: true });
    await eventOf(page, 'design').focus();
    await page.keyboard.press('Space');
    await page.keyboard.press('ArrowRight');
    await page.evaluate(() => (document.activeElement as HTMLElement)?.blur());
    await page.clock.fastForward(60_000);
    // Much later the array happens to hold the event where the press asked.
    await page.locator('#s').evaluate((el: any) => {
      el.events = [{ ...el.events[0], start: '2026-04-16T09:00' }];
    });
    await expect(
      page.locator('[data-part="day-column"][data-date="2026-04-16"] [data-event-id="design"]'),
    ).toHaveCount(1);
    // negative check: the re-render does not take focus
    await page.waitForTimeout(100);
    expect(await page.evaluate(() => document.activeElement?.tagName)).toBe('BODY');
  });

  test('an event id with a quote and a backslash moves and keeps focus', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const events = [{ id: 'a"b\\c', title: 'Quoted', start: '2026-04-15T09:00' }];
    await mount(page, 'view="week" movable', { events });
    const btn = page.locator('[data-part="event"]');
    await btn.focus();
    await page.keyboard.press('Space');
    await page.keyboard.press('ArrowRight');
    await expect(btn).toHaveAttribute('data-date', '2026-04-16');
    await expect(btn).toBeFocused();
    expect(errors).toEqual([]);
  });

  test('icon slots keep the nav buttons named (axe)', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-scheduler date="2026-04-15" previous-label="Précédent" next-label="Suivant">
        <svg slot="previous-icon" aria-hidden="true" width="10" height="10"></svg>
        <svg slot="next-icon" aria-hidden="true" width="10" height="10"></svg>
      </empty-tortilla-scheduler>`,
    );
    await expect(page.getByRole('button', { name: 'Précédent' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Suivant' })).toBeVisible();
    expect((await runAxe(page)).violations).toEqual([]);
  });

  test('month: the composed calendar keeps its keyboard, and Space or a click selects the date', async ({
    page,
  }) => {
    await mount(page, '');
    const selects = await spyOnEvent(page, 'emptyTortillaSchedulerDateSelect');
    await page.locator('[data-date="2026-04-15"] [data-part="day-button"]').focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('[data-date="2026-04-16"] [data-part="day-button"]')).toBeFocused();
    // Space picks the day, events or not; Enter on a day without events does too.
    await page.keyboard.press('Space');
    expect(await selects()).toEqual([{ date: '2026-04-16' }]);
    await expect(page.locator('#s')).toHaveAttribute('date', '2026-04-16');
    for (const date of ['2026-04-15', '2026-04-14', '2026-04-13']) {
      await page.keyboard.press('ArrowLeft');
      await expect(page.locator(`[data-date="${date}"] [data-part="day-button"]`)).toBeFocused();
    }
    await page.keyboard.press('Enter');
    expect(await selects()).toEqual([{ date: '2026-04-16' }, { date: '2026-04-13' }]);
    await page.locator('[data-date="2026-04-22"] [data-part="day-button"]').click();
    expect((await selects()).at(-1)).toEqual({ date: '2026-04-22' });
  });

  test('every keyboard move survives the refocus: month view, two moves, a row down, Escape', async ({
    page,
  }) => {
    // The screen-reader pass's run (Movable story): each move draws a new button, which takes
    // focus; a live message queued before that was dropped by the reader from the second move on.
    await mount(page, 'movable', {
      events: [{ id: 'lunch', title: 'Team lunch', start: '2026-04-15T12:00' }],
    });
    const lunch = eventOf(page, 'lunch');
    await lunch.focus();
    await page.keyboard.press('Space');
    await expect(page.locator('[data-part="status"]')).toContainText('Team lunch picked up');
    const steps: [string, string, string][] = [
      ['ArrowRight', '2026-04-16', 'Team lunch moved to Apr 16, 12:00 PM'],
      ['ArrowRight', '2026-04-17', 'Team lunch moved to Apr 17, 12:00 PM'],
      ['ArrowDown', '2026-04-24', 'Team lunch moved to Apr 24, 12:00 PM'],
      ['Escape', '2026-04-15', 'Move cancelled, Team lunch back at Apr 15, 12:00 PM'],
    ];
    for (const [key, date, said] of steps) {
      await page.keyboard.press(key);
      const button = page.locator(`[data-date="${date}"] [data-event-id="lunch"]`);
      await expect(button).toBeFocused();
      // Read with the button's name on focus, by every reader; the status stays out of it.
      await expect(button).toHaveAccessibleDescription(said);
      await expect(page.locator('[data-part="status"]')).not.toHaveText(said);
    }
    // Focus leaving the button takes the note with it.
    await page.locator('[data-part="today-button"]').focus();
    await lunch.focus();
    await expect(lunch).toHaveAccessibleDescription('1 of 1. Press Space to move');
  });

  test('a move that keeps focus on the same button is announced by the status', async ({
    page,
  }) => {
    await mount(page, 'view="week" movable');
    await eventOf(page, 'design').focus();
    const before = await eventOf(page, 'design').elementHandle();
    await page.keyboard.press('Space');
    await page.keyboard.press('ArrowDown');
    await expect(page.locator('[data-part="status"]')).toHaveText(
      'Design review moved to Apr 15, 9:30 AM',
    );
    // The same element, still focused: no focus announcement to carry it.
    expect(await before!.evaluate((el) => el === document.activeElement)).toBe(true);
    await expect(eventOf(page, 'design')).toHaveAccessibleDescription('');
  });

  test('a refused move is not announced as moved', async ({ page }) => {
    await mount(page, 'view="week" movable', { refuse: true });
    await eventOf(page, 'design').focus();
    await page.keyboard.press('Space');
    await page.keyboard.press('ArrowRight');
    // negative check: the move was asked for and refused; nothing says it moved
    await page.waitForTimeout(200);
    await expect(page.locator('[data-part="status"]')).not.toContainText('moved');
    await expect(eventOf(page, 'design')).toBeFocused();
  });

  test('a multi-day all-day event names its last date, on every date it is drawn', async ({
    page,
  }) => {
    await mount(page, 'view="week" movable');
    const copies = page.locator('[data-event-id="offsite"]');
    await expect(copies).toHaveCount(3);
    for (let i = 0; i < 3; i++)
      await expect(copies.nth(i)).toHaveAccessibleName('Offsite, all day, Apr 14 to Apr 16');
  });

  test('the controls are one Tab stop, and the days the next', async ({ page }) => {
    await mount(page, 'view="week"');
    await page.locator('[data-part="previous-button"]').focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('[data-part="today-button"]')).toBeFocused();
    await page.keyboard.press('Tab');
    // The view's date is the time grid's stop.
    await expect(page.locator('[data-part="day-header"][data-date="2026-04-15"]')).toBeFocused();
  });

  test('passes axe in every view', async ({ page }) => {
    await mount(page, 'movable');
    expect((await runAxe(page)).violations).toEqual([]);
    await page.locator('[data-part="view-button"][data-view="week"]').click();
    await expect(page.locator('[data-part="time-grid"]')).toBeVisible();
    expect((await runAxe(page)).violations).toEqual([]);
    await page.locator('[data-part="view-button"][data-view="day"]').click();
    await expect(page.locator('[data-part="day-header"]')).toHaveCount(1);
    expect((await runAxe(page)).violations).toEqual([]);
  });
});

/**
 * The APG grid model in all three views: the days are one Tab stop, Enter or F2 goes to a day's
 * events (a roving tabindex), Escape back. The keys a screen reader user presses, in a browser.
 */
test.describe('empty-tortilla-scheduler keyboard grid', () => {
  /** An input after the scheduler, to Tab out to and back from. */
  const addAfter = (page: Page) =>
    page.evaluate(() =>
      document
        .getElementById('s')!
        .insertAdjacentHTML('afterend', '<input id="after" aria-label="After" />'),
    );
  const copyOf = (page: Page, id: string, date: string) =>
    page.locator(`[data-part="event"][data-event-id="${id}"][data-date="${date}"]`);
  const header = (page: Page, date: string) =>
    page.locator(`[data-part="day-header"][data-date="${date}"]`);
  const dayButton = (page: Page, date: string) =>
    page.locator(`[data-part="day-cell"][data-date="${date}"] [data-part="day-button"]`);

  test('week: the days are one Tab stop; Enter reaches the events, Tab leaves, Escape returns', async ({
    page,
  }) => {
    await mount(page, 'view="week" movable');
    await addAfter(page);
    const selects = await spyOnEvent(page, 'emptyTortillaSchedulerDateSelect');
    await page.locator('[data-part="today-button"]').focus();
    await page.keyboard.press('Tab');
    const wed = header(page, '2026-04-15');
    await expect(wed).toBeFocused();
    // The day says it holds events, and how to reach them.
    await expect(wed).toHaveAccessibleDescription('2 events. Press Enter to go to them');
    await expect(header(page, '2026-04-13')).toHaveAccessibleDescription('');
    // One stop for the whole grid: the next Tab leaves it, past every event.
    await page.keyboard.press('Tab');
    await expect(page.locator('#after')).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(wed).toBeFocused();
    // Enter: the day's first event (all-day first), each saying where it sits.
    await page.keyboard.press('Enter');
    await expect(copyOf(page, 'offsite', '2026-04-15')).toBeFocused();
    await expect(copyOf(page, 'offsite', '2026-04-15')).toHaveAccessibleDescription(
      '1 of 2. Press Space to move',
    );
    await page.keyboard.press('ArrowDown');
    await expect(eventOf(page, 'design')).toBeFocused();
    await expect(eventOf(page, 'design')).toHaveAttribute('tabindex', '0');
    // Shift+Tab goes back to the day; Tab from an event leaves the grid.
    await page.keyboard.press('Shift+Tab');
    await expect(wed).toBeFocused();
    await page.keyboard.press('F2');
    await expect(copyOf(page, 'offsite', '2026-04-15')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('#after')).toBeFocused();
    // Left, the events are out of the Tab order again: back in, the day is the stop.
    await expect(page.locator('[data-part="event"][tabindex="0"]')).toHaveCount(0);
    await page.keyboard.press('Shift+Tab');
    await expect(wed).toBeFocused();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Escape');
    await expect(wed).toBeFocused();
    // None of it selected a date: Enter on a day with events is the way in.
    expect(await selects()).toEqual([]);
    // The arrows walk the days; Enter on a day without events is a date selection.
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowLeft');
    await expect(header(page, '2026-04-13')).toBeFocused();
    await page.keyboard.press('Enter');
    expect(await selects()).toEqual([{ date: '2026-04-13' }]);
    // Every event stays in the accessibility tree for a reader's own navigation.
    await expect(page.getByRole('button', { name: /^Design review/ })).toBeAttached();
  });

  test('week and day views are a grid named by their range: a header row, a row of days', async ({
    page,
    browserName,
  }) => {
    // Browse-mode readers keep the arrows only inside a widget they switch to focus mode for:
    // a grid (as the month view's table is), not a group of buttons.
    await mount(page, 'view="week" movable');
    await addAfter(page);
    const grid = page.getByRole('grid', { name: 'Apr 12 – 18, 2026' });
    await expect(grid.getByRole('row')).toHaveCount(2);
    await expect(grid.getByRole('columnheader')).toHaveCount(7);
    await expect(grid.getByRole('gridcell')).toHaveCount(7);
    // The day stop is a column header's button; a day's events are in that day's cell.
    const wed = grid.getByRole('columnheader').nth(3).getByRole('button');
    await expect(wed).toHaveAttribute('data-date', '2026-04-15');
    await expect(
      grid
        .getByRole('gridcell')
        .nth(3)
        .getByRole('button', { name: /^Design review/ }),
    ).toBeVisible();
    // The row labels are layout: the events say whether they are all day, and when.
    await expect(page.locator('[data-part="all-day-label"]')).toHaveAttribute(
      'aria-hidden',
      'true',
    );
    await expect(page.locator('[data-part="time-label"]').first()).toHaveAttribute(
      'aria-hidden',
      'true',
    );
    await page.locator('[data-part="today-button"]').focus();
    await page.keyboard.press('Tab');
    await expect(header(page, '2026-04-15')).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(header(page, '2026-04-16')).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('Enter');
    await expect(copyOf(page, 'offsite', '2026-04-15')).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(eventOf(page, 'design')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(header(page, '2026-04-15')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('#after')).toBeFocused();
    expect((await runAxe(page)).violations).toEqual([]);
    if (browserName === 'chromium') {
      const cdp = await page.context().newCDPSession(page);
      const { nodes } = (await cdp.send('Accessibility.getFullAXTree')) as any;
      const count = (role: string) => nodes.filter((n: any) => n.role?.value === role).length;
      expect(count('grid')).toBe(1);
      expect(count('row')).toBeGreaterThanOrEqual(2);
      expect(count('columnheader')).toBe(7);
      expect(count('gridcell')).toBe(7);
    }
    // The day view: one column.
    await page.locator('#s').evaluate((el: any) => (el.view = 'day'));
    const day = page.getByRole('grid', { name: /April 15, 2026/ });
    await expect(day.getByRole('columnheader')).toHaveCount(1);
    await expect(day.getByRole('gridcell')).toHaveCount(1);
  });

  test('week: PageUp/PageDown page by a week, and the day view by a day', async ({ page }) => {
    await mount(page, 'view="week"');
    const changes = await spyOnEvent(page, 'emptyTortillaSchedulerChange');
    await header(page, '2026-04-15').focus();
    await page.keyboard.press('PageDown');
    await expect(header(page, '2026-04-22')).toBeFocused();
    await expect(page.locator('#s')).toHaveAttribute('date', '2026-04-22');
    await expect(page.locator('[data-part="title"]')).toContainText('19');
    await page.keyboard.press('PageUp');
    await expect(header(page, '2026-04-15')).toBeFocused();
    expect(await changes()).toEqual([
      { view: 'week', date: '2026-04-22' },
      { view: 'week', date: '2026-04-15' },
    ]);
    await page.locator('#s').evaluate((el: any) => (el.view = 'day'));
    await header(page, '2026-04-15').focus();
    await page.keyboard.press('PageDown');
    await expect(header(page, '2026-04-16')).toBeFocused();
    await page.keyboard.press('PageUp');
    await expect(header(page, '2026-04-15')).toBeFocused();
    await page.keyboard.press('PageUp');
    await expect(header(page, '2026-04-14')).toBeFocused();
  });

  test('a keyboard move never drops focus to <body>, in any view', async ({ page }) => {
    // The moved event is drawn as a new button in another cell: focus must go from the old one
    // straight to it, or every reader announces the blip ("leaving table, leaving region …").
    const record = () =>
      page.evaluate(() => {
        const w = window as any;
        w.__lost = [];
        document.addEventListener('focusout', (e: FocusEvent) => {
          if (!e.relatedTarget) w.__lost.push((e.target as HTMLElement).getAttribute('data-date'));
        });
        // Firefox fires no focusout for a focused element that is removed: after every change
        // to the scheduler's DOM, focus must still be on something.
        new MutationObserver(() => {
          const active = document.activeElement;
          if (!active || active === document.body) w.__lost.push('body');
        }).observe(document.getElementById('s')!, { childList: true, subtree: true });
      });
    const lost = () => page.evaluate(() => (window as any).__lost as string[]);
    await mount(page, 'movable', {
      events: [{ id: 'lunch', title: 'Team lunch', start: '2026-04-15T12:00' }],
    });
    await record();
    await eventOf(page, 'lunch').focus();
    await page.keyboard.press('Space');
    for (const [key, date] of [
      ['ArrowRight', '2026-04-16'],
      ['ArrowRight', '2026-04-17'],
      ['ArrowDown', '2026-04-24'],
      ['Escape', '2026-04-15'],
    ]) {
      await page.keyboard.press(key);
      await expect(page.locator(`[data-date="${date}"] [data-event-id="lunch"]`)).toBeFocused();
    }
    expect(await lost()).toEqual([]);
    // Week: across days, onto the all-day row and back into the grid.
    await mount(page, 'view="week" movable', {
      events: [{ id: 'lunch', title: 'Team lunch', start: '2026-04-15T08:00' }],
    });
    await record();
    await eventOf(page, 'lunch').focus();
    await page.keyboard.press('Space');
    for (const key of ['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown', 'Escape']) {
      await page.keyboard.press(key);
      await expect(eventOf(page, 'lunch')).toBeFocused();
    }
    expect(await lost()).toEqual([]);
  });

  test('week: an arrow past the last day moves the view and lands on the new day', async ({
    page,
  }) => {
    await mount(page, 'view="week"');
    const changes = await spyOnEvent(page, 'emptyTortillaSchedulerChange');
    await header(page, '2026-04-17').focus();
    await page.keyboard.press('End');
    await expect(header(page, '2026-04-18')).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(header(page, '2026-04-19')).toBeFocused();
    await expect(page.locator('#s')).toHaveAttribute('date', '2026-04-19');
    await expect(page.locator('[data-part="title"]')).toContainText('19');
    expect(await changes()).toEqual([{ view: 'week', date: '2026-04-19' }]);
    await page.keyboard.press('Home');
    await expect(header(page, '2026-04-19')).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await expect(header(page, '2026-04-18')).toBeFocused();
    await expect(page.locator('#s')).toHaveAttribute('date', '2026-04-18');
  });

  test('month: Enter on a day with events goes to them, Escape back; the calendar keeps the rest', async ({
    page,
  }) => {
    await mount(page, 'movable');
    await addAfter(page);
    const selects = await spyOnEvent(page, 'emptyTortillaSchedulerDateSelect');
    const day15 = dayButton(page, '2026-04-15');
    await expect(day15).toHaveAccessibleDescription('2 events. Press Enter to go to them');
    await expect(dayButton(page, '2026-04-13')).toHaveAccessibleDescription('');
    await day15.focus();
    await page.keyboard.press('Enter');
    await expect(copyOf(page, 'offsite', '2026-04-15')).toBeFocused();
    expect(await selects()).toEqual([]);
    await page.keyboard.press('ArrowDown');
    await expect(eventOf(page, 'design')).toBeFocused();
    await expect(eventOf(page, 'design')).toHaveAccessibleDescription(
      '2 of 2. Press Space to move',
    );
    // Tab leaves the grid: no other day or event is a stop.
    await page.keyboard.press('Tab');
    await expect(page.locator('#after')).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(day15).toBeFocused();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Escape');
    await expect(day15).toBeFocused();
    // F2 too; and the calendar's own keys go on as before.
    await page.keyboard.press('F2');
    await expect(copyOf(page, 'offsite', '2026-04-15')).toBeFocused();
    await page.keyboard.press('F2');
    await expect(day15).toBeFocused();
    await page.keyboard.press('End');
    await expect(dayButton(page, '2026-04-18')).toBeFocused();
    expect(await selects()).toEqual([]);
  });

  test('month: a click on a day makes it the Tab stop, as the calendar always has', async ({
    page,
  }) => {
    await mount(page, '');
    await addAfter(page);
    await dayButton(page, '2026-04-22').click();
    await expect(page.locator('#s')).toHaveAttribute('date', '2026-04-22');
    await expect(dayButton(page, '2026-04-22')).toHaveAttribute('tabindex', '0');
    await page.locator('#after').focus();
    await page.keyboard.press('Shift+Tab');
    await expect(dayButton(page, '2026-04-22')).toBeFocused();
  });

  test('month: an arrow past the month takes the view, the title and the date with it', async ({
    page,
  }) => {
    await mount(page, '');
    const changes = await spyOnEvent(page, 'emptyTortillaSchedulerChange');
    await dayButton(page, '2026-04-30').focus();
    await page.keyboard.press('ArrowDown');
    await expect(dayButton(page, '2026-05-07')).toBeFocused();
    await expect(page.locator('[data-part="title"]')).toHaveText('May 2026');
    await expect(page.locator('#s')).toHaveAttribute('date', '2026-05-07');
    expect(await changes()).toEqual([{ view: 'month', date: '2026-05-07' }]);
    // Within the month, only focus moves.
    await page.keyboard.press('ArrowRight');
    await expect(dayButton(page, '2026-05-08')).toBeFocused();
    expect(await changes()).toHaveLength(1);
  });

  test('a keyboard move keeps the moved event the stop; its new day is where Escape returns', async ({
    page,
  }) => {
    await mount(page, 'view="week" movable');
    await addAfter(page);
    await header(page, '2026-04-15').focus();
    await page.keyboard.press('Enter');
    await page.keyboard.press('ArrowDown');
    await expect(eventOf(page, 'design')).toBeFocused();
    await page.keyboard.press('Space');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Enter');
    const moved = copyOf(page, 'design', '2026-04-16');
    await expect(moved).toBeFocused();
    await expect(moved).toHaveAttribute('tabindex', '0');
    await expect(page.locator('[data-part="event"][tabindex="0"]')).toHaveCount(1);
    // Its day is the grid's day now.
    await expect(header(page, '2026-04-16')).toHaveAttribute('tabindex', '0');
    await page.keyboard.press('Escape');
    await expect(header(page, '2026-04-16')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('#after')).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(header(page, '2026-04-16')).toBeFocused();
  });

  test('a multi-day event is one event of each of its days; a move keeps focus on the held copy', async ({
    page,
  }) => {
    await mount(page, 'view="week" movable');
    // Offsite runs Apr 14–16: on the 16th it is the only event, the first and last of that day.
    await header(page, '2026-04-16').focus();
    await expect(header(page, '2026-04-16')).toHaveAccessibleDescription(
      '1 event. Press Enter to go to it',
    );
    await page.keyboard.press('Enter');
    const held = copyOf(page, 'offsite', '2026-04-16');
    await expect(held).toBeFocused();
    await expect(held).toHaveAccessibleDescription('1 of 1. Press Space to move');
    await page.keyboard.press('ArrowDown');
    await expect(held).toBeFocused();
    // Picked up by its last copy and moved a day on: focus is on the copy that moved, the 17th.
    await page.keyboard.press('Space');
    await page.keyboard.press('ArrowRight');
    await expect(copyOf(page, 'offsite', '2026-04-17')).toBeFocused();
    await expect(copyOf(page, 'offsite', '2026-04-15')).toBeAttached();
    // Escape puts it back, focus on the copy it was picked up by.
    await page.keyboard.press('Escape');
    await expect(copyOf(page, 'offsite', '2026-04-16')).toBeFocused();
    await expect(copyOf(page, 'offsite', '2026-04-17')).toHaveCount(0);
  });
});

// Real touch, through the engine's protocol: the browser's own pan decision runs, which synthetic events skip.
test.describe('empty-tortilla-scheduler touch', { tag: '@mobile' }, () => {
  test.skip(({ browserName }) => !hasTouchInput(browserName), NO_TOUCH_INPUT);
  test.use(TOUCH_CONTEXT);

  /** A day view taller than the phone, so the page scrolls. */
  async function mountDay(page: Page) {
    await mount(page, 'view="day" movable');
    await page.evaluate(() => {
      const s = document.getElementById('s')!;
      s.setAttribute('start-hour', '0');
      s.setAttribute('end-hour', '24');
      s.insertAdjacentHTML('afterend', '<div style="height: 1500px"></div>');
    });
    await expect(page.locator('[data-part="slot"][data-time="23:30"]')).toBeAttached();
  }

  const centreOf = async (loc: ReturnType<Page['locator']>) => {
    const b = (await loc.boundingBox())!;
    return { x: b.x + b.width / 2, y: b.y + Math.min(b.height / 2, 12) };
  };

  test('a swipe that starts on a movable event scrolls the page and moves nothing', async ({
    page,
  }) => {
    test.skip(isWebKit(page), WEBKIT_NO_PAN);
    await mountDay(page);
    const moves = await spyOnEvent(page, 'emptyTortillaSchedulerEventMove');
    const at = await centreOf(eventOf(page, 'design'));
    await touchDrag(page, at, { x: at.x, y: at.y - 220 });
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(100);
    expect(await moves()).toEqual([]);
    await expect(eventOf(page, 'design')).not.toHaveAttribute('data-state', 'dragging');
  });

  test('a touch drag the browser cancels drops nothing', async ({ page }) => {
    test.skip(isWebKit(page), WEBKIT_NO_PAN);
    await mountDay(page);
    const moves = await spyOnEvent(page, 'emptyTortillaSchedulerEventMove');
    const from = await centreOf(eventOf(page, 'design'));
    const to = await centreOf(page.locator('[data-part="slot"][data-time="06:00"]'));
    // One CDP session for the whole gesture: the cancel must belong to the touch it ends.
    const cdp = await page.context().newCDPSession(page);
    const touch = (
      type: 'touchStart' | 'touchMove' | 'touchEnd' | 'touchCancel',
      at?: { x: number; y: number },
    ) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: at ? [{ ...at, id: 0 }] : [] });
    await touch('touchStart', from);
    // Holds past the long-press delay, so the drag that follows moves the event.
    await page.waitForTimeout(650);
    for (let i = 1; i <= 6; i++) {
      await touch('touchMove', { x: from.x, y: from.y + ((to.y - from.y) * i) / 6 });
      await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r(null))));
    }
    await expect(eventOf(page, 'design')).toHaveAttribute('data-state', 'dragging');
    await touch('touchCancel');
    await expect(eventOf(page, 'design')).toHaveAttribute('data-state', 'default');
    expect(await moves()).toEqual([]);
    await expect(page.locator('[data-drop-target]')).toHaveCount(0);
  });

  // WebKit's protocol touch keeps to the element under the finger (WEBKIT_TOUCH_HIT_TESTS), so a
  // drag there stays on the event: the event is one hit target, and the finger carries it to a
  // slot inside its own box (it is three slots tall), which moves it as any other slot does.
  const ownSlot = (page: Page, time: string) =>
    page.locator(
      `[data-part="day-column"][data-date="2026-04-15"] [data-part="slot"][data-time="${time}"]`,
    );

  // A mouse drag ends in a click, so the scheduler ignores clicks until a timer it sets at the
  // release has run. A timer set here runs after that one. On a busy machine a key or a tap sent
  // right after the release can arrive before it, which no person is quick enough to do.
  const clicksCountAgain = (page: Page) =>
    page.evaluate(() => new Promise<void>((resolve) => setTimeout(resolve, 0)));

  test('after a touch drag the next Enter and tap are clicks', async ({ page }) => {
    await mount(page, 'view="week" movable');
    await oneHitTarget(page, '[data-part="event"] *');
    const webkit = isWebKit(page);
    const clicks = await spyOnEvent(page, 'emptyTortillaSchedulerEventClick');
    const moves = await spyOnEvent(page, 'emptyTortillaSchedulerEventMove');
    const from = await centreOf(eventOf(page, 'design'));
    const to = await centreOf(ownSlot(page, webkit ? '10:00' : '12:00'));
    await touchDrag(page, from, to, { holdMs: 650 });
    await expect.poll(async () => (await moves()).length).toBe(1);
    await clicksCountAgain(page);
    // The event is redrawn in its new slot before it is measured for the second drag.
    await afterFrames(page);
    await eventOf(page, 'design').focus();
    await page.keyboard.press('Enter');
    expect(await clicks()).toEqual([{ event: expect.objectContaining({ id: 'design' }) }]);
    // A second drag (back to where it was; on WebKit an hour on again), then a tap on the
    // read-only event.
    const again = await centreOf(eventOf(page, 'design'));
    const back = webkit ? await centreOf(ownSlot(page, '11:00')) : from;
    await touchDrag(page, again, back, { holdMs: 650 });
    await expect.poll(async () => (await moves()).length).toBe(2);
    await clicksCountAgain(page);
    await eventOf(page, 'fixed').tap();
    expect((await clicks()).map((c: any) => c.event.id)).toEqual(['design', 'fixed']);
  });

  test('press and hold picks the event up; the drag moves it and the page stays put', async ({
    page,
  }) => {
    await mountDay(page);
    await oneHitTarget(page, '[data-part="event"] *');
    const webkit = isWebKit(page);
    const moves = await spyOnEvent(page, 'emptyTortillaSchedulerEventMove');
    // Upwards, from 09:00 to 06:00: the finger travels the way that scrolls a page at the top,
    // so a drag that let the browser pan would scroll it (and lose the pointer). WebKit's
    // protocol touch does not pan and keeps to the event: there it goes to 10:00, inside it.
    const target = ownSlot(page, webkit ? '10:00' : '06:00');
    const from = await centreOf(eventOf(page, 'design'));
    const to = await centreOf(target);
    if (!webkit) expect(to.y).toBeLessThan(from.y - 100);
    const touch = await touchDrag(page, from, to, { holdMs: 650, release: false });
    await expect(eventOf(page, 'design')).toHaveAttribute('data-state', 'dragging');
    await expect(target).toHaveAttribute('data-drop-target', 'true');
    await touch.release();
    expect(await moves()).toEqual([
      webkit
        ? { event: EVENTS[0], start: '2026-04-15T10:00', end: '2026-04-15T11:30' }
        : { event: EVENTS[0], start: '2026-04-15T06:00', end: '2026-04-15T07:30' },
    ]);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
  });
});

test.describe('empty-tortilla-scheduler — focus is handed over when the view moves', () => {
  const header = (page: Page, date: string) =>
    page.locator(`[data-part="day-header"][data-date="${date}"]:not([data-leaving])`);
  /** Records every moment focus is on nothing (see the test above for the two ways). */
  const record = (page: Page) =>
    page.evaluate(() => {
      const w = window as any;
      w.__lost = [];
      document.addEventListener('focusout', (e: FocusEvent) => {
        if (!e.relatedTarget) w.__lost.push((e.target as HTMLElement).getAttribute('data-date'));
      });
      new MutationObserver(() => {
        const active = document.activeElement;
        if (!active || active === document.body) w.__lost.push('body');
      }).observe(document.getElementById('s')!, { childList: true, subtree: true });
    });
  const lost = (page: Page) => page.evaluate(() => (window as any).__lost as string[]);
  const THREE = (date: string) => [
    { id: 'standup', title: 'Standup', start: `${date}T09:00` },
    { id: 'lunch', title: 'Team lunch', start: `${date}T12:00` },
    { id: 'review', title: 'Review', start: `${date}T15:00` },
  ];

  test('week: an arrow or a page past the view’s edge goes from header to header, never through <body>', async ({
    page,
  }) => {
    await mount(page, 'view="week"');
    await record(page);
    await header(page, '2026-04-15').focus();
    for (const [key, date] of [
      ['PageDown', '2026-04-22'],
      ['PageUp', '2026-04-15'],
      ['End', '2026-04-18'],
      ['ArrowRight', '2026-04-19'],
      ['ArrowLeft', '2026-04-18'],
      ['Home', '2026-04-12'],
      ['ArrowLeft', '2026-04-11'],
    ]) {
      await page.keyboard.press(key);
      await expect(header(page, date)).toBeFocused();
    }
    expect(await lost(page)).toEqual([]);
    // The header that held focus while the week changed is gone once focus has left it.
    await expect(page.locator('[data-part="day-header"]')).toHaveCount(7);
    await expect(page.locator('[data-leaving]')).toHaveCount(0);
    expect((await runAxe(page)).violations).toEqual([]);
  });

  test('day: the next and the previous day take focus straight from the day before', async ({
    page,
  }) => {
    await mount(page, 'view="day"');
    await record(page);
    await header(page, '2026-04-15').focus();
    for (const [key, date] of [
      ['ArrowRight', '2026-04-16'],
      ['PageDown', '2026-04-17'],
      ['ArrowLeft', '2026-04-16'],
      ['PageUp', '2026-04-15'],
    ]) {
      await page.keyboard.press(key);
      await expect(header(page, date)).toBeFocused();
    }
    expect(await lost(page)).toEqual([]);
    await expect(page.locator('[data-part="day-header"]')).toHaveCount(1);
  });

  test('week: the middle one of three events keeps focus when it moves to another day', async ({
    page,
  }) => {
    await mount(page, 'view="week" movable', { events: THREE('2026-04-15') });
    await record(page);
    await eventOf(page, 'lunch').focus();
    await page.keyboard.press('Space');
    for (const date of ['2026-04-16', '2026-04-17']) {
      await page.keyboard.press('ArrowRight');
      await expect(eventOf(page, 'lunch')).toBeFocused();
      await expect(eventOf(page, 'lunch')).toHaveAttribute('data-date', date);
    }
    expect(await lost(page)).toEqual([]);
  });

  test('week: an event moved past the last day takes focus with it into the next week, and back', async ({
    page,
  }) => {
    await mount(page, 'view="week" movable', { events: THREE('2026-04-18') });
    await record(page);
    await eventOf(page, 'lunch').focus();
    await page.keyboard.press('Space');
    await page.keyboard.press('ArrowRight');
    await expect(eventOf(page, 'lunch')).toBeFocused();
    await expect(eventOf(page, 'lunch')).toHaveAttribute('data-date', '2026-04-19');
    await expect(page.locator('#s')).toHaveAttribute('date', '2026-04-19');
    await page.keyboard.press('ArrowLeft');
    await expect(eventOf(page, 'lunch')).toBeFocused();
    await expect(eventOf(page, 'lunch')).toHaveAttribute('data-date', '2026-04-18');
    expect(await lost(page)).toEqual([]);
    await expect(page.locator('[data-leaving]')).toHaveCount(0);
  });

  test('month: an event moved into the next month takes focus with it', async ({ page }) => {
    await mount(page, 'movable', { events: THREE('2026-04-29') });
    await record(page);
    await eventOf(page, 'lunch').focus();
    await page.keyboard.press('Space');
    await page.keyboard.press('ArrowDown');
    await expect(eventOf(page, 'lunch')).toBeFocused();
    await expect(eventOf(page, 'lunch')).toHaveAttribute('data-date', '2026-05-06');
    await page.keyboard.press('ArrowDown');
    await expect(eventOf(page, 'lunch')).toBeFocused();
    await expect(eventOf(page, 'lunch')).toHaveAttribute('data-date', '2026-05-13');
    expect(await lost(page)).toEqual([]);
  });
});
