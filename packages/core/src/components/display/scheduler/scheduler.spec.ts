import { newSpecPage, SpecPage } from '@stencil/core/testing';
import { EmptyTortillaScheduler } from './scheduler';
import { EmptyTortillaCalendar } from '../../form/calendar/calendar';
import { EmptyTortillaToolbar } from '../../interactive/toolbar/toolbar';
import type { SchedulerEvent } from './scheduler-utils';
import { todayISO } from '../../form/calendar/calendar-utils';

/**
 * The scheduler is data in, DOM and events out. These specs cover the three views' markup,
 * the controls, and the keyboard move route. Pointer drag needs real hit-testing
 * (`elementFromPoint`, boxes) and is covered in `scheduler.e2e.ts`.
 */
const EVENTS: SchedulerEvent[] = [
  { id: 'design', title: 'Design review', start: '2026-04-15T09:00', end: '2026-04-15T10:30' },
  { id: 'lunch', title: 'Team lunch', start: '2026-04-15T12:00' },
  { id: 'offsite', title: 'Offsite', start: '2026-04-14', end: '2026-04-16' },
  {
    id: 'fixed',
    title: 'Payroll',
    start: '2026-04-17T14:00',
    end: '2026-04-17T15:00',
    readonly: true,
  },
];

async function mount(attrs = '', events = EVENTS): Promise<SpecPage> {
  const page = await newSpecPage({
    components: [EmptyTortillaScheduler, EmptyTortillaCalendar, EmptyTortillaToolbar],
    html: `<empty-tortilla-scheduler date="2026-04-15" ${attrs}></empty-tortilla-scheduler>`,
  });
  (page.root as any).events = events;
  await page.waitForChanges();
  return page;
}

const root = (page: SpecPage) =>
  page.root!.querySelector('[data-empty-tortilla-component-name="scheduler"]')!;
const part = (page: SpecPage, name: string) => page.root!.querySelector(`[data-part="${name}"]`);
const parts = (page: SpecPage, name: string) =>
  Array.from(page.root!.querySelectorAll(`[data-part="${name}"]`));
const eventBtn = (page: SpecPage, id: string) =>
  page.root!.querySelector<HTMLElement>(`[data-part="event"][data-event-id="${id}"]`)!;
/** Space on an event: picks it up (or drops it when it is picked up). */
const grab = (page: SpecPage, id: string) =>
  eventBtn(page, id).dispatchEvent(
    new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }),
  );

describe('empty-tortilla-scheduler', () => {
  describe('month view', () => {
    it('is the default: a region, a title, and the composed calendar without its navigation', async () => {
      const page = await mount();
      expect(root(page).getAttribute('role')).toBe('region');
      expect(root(page).getAttribute('aria-label')).toBe('Calendar');
      expect(root(page).getAttribute('data-view')).toBe('month');
      expect(part(page, 'title')!.textContent).toBe('April 2026');
      const calendar = page.root!.querySelector('empty-tortilla-calendar')!;
      expect(calendar).not.toBeNull();
      expect(calendar.querySelector('[data-part="header"]')!.hasAttribute('hidden')).toBe(true);
      expect(part(page, 'time-grid')).toBeNull();
    });

    it('draws each event under its day, all-day ones on every day they cover', async () => {
      const page = await mount();
      const on = (date: string) =>
        Array.from(page.root!.querySelectorAll(`[data-date="${date}"] [data-part="event"]`)).map(
          (el) => el.getAttribute('data-event-id'),
        );
      expect(on('2026-04-15')).toEqual(['offsite', 'design', 'lunch']);
      expect(on('2026-04-14')).toEqual(['offsite']);
      expect(on('2026-04-16')).toEqual(['offsite']);
      expect(on('2026-04-13')).toEqual([]);
      expect(eventBtn(page, 'design').getAttribute('aria-label')).toBe(
        'Design review, Apr 15, 9:00 AM to Apr 15, 10:30 AM',
      );
      // An all-day event over several dates names its last one too.
      expect(eventBtn(page, 'offsite').getAttribute('aria-label')).toBe(
        'Offsite, all day, Apr 14 to Apr 16',
      );
      expect(eventBtn(page, 'offsite').getAttribute('data-all-day')).toBe('true');
      // No end: the default hour.
      expect(eventBtn(page, 'lunch').getAttribute('aria-label')).toBe(
        'Team lunch, Apr 15, 12:00 PM to Apr 15, 1:00 PM',
      );
    });

    it('a day click in the calendar becomes a date selection and moves the date', async () => {
      const page = await mount();
      const select = vi.fn();
      const leaked = vi.fn();
      page.root!.addEventListener('emptyTortillaSchedulerDateSelect', select);
      page.doc.addEventListener('emptyTortillaCalendarSelect', leaked);
      page
        .root!.querySelector('empty-tortilla-calendar')!
        .dispatchEvent(
          new CustomEvent('emptyTortillaCalendarSelect', { detail: '2026-04-20', bubbles: true }),
        );
      await page.waitForChanges();
      expect(select.mock.calls[0][0].detail).toEqual({ date: '2026-04-20' });
      expect(leaked).not.toHaveBeenCalled();
      expect(page.root!.getAttribute('date')).toBe('2026-04-20');
    });
  });

  describe('controls', () => {
    it('switches view with pressed buttons and emits the change', async () => {
      const page = await mount();
      const change = vi.fn();
      page.root!.addEventListener('emptyTortillaSchedulerChange', change);
      const week = page.root!.querySelector<HTMLButtonElement>(
        '[data-part="view-button"][data-view="week"]',
      )!;
      expect(week.getAttribute('aria-pressed')).toBe('false');
      week.click();
      await page.waitForChanges();
      expect(week.getAttribute('aria-pressed')).toBe('true');
      expect(root(page).getAttribute('data-view')).toBe('week');
      expect(page.root!.getAttribute('view')).toBe('week');
      expect(change.mock.calls[0][0].detail).toEqual({ view: 'week', date: '2026-04-15' });
      expect(part(page, 'time-grid')).not.toBeNull();
      expect(page.root!.querySelector('empty-tortilla-calendar')).toBeNull();
    });

    it('steps by the view: a month, a week, a day; today jumps back', async () => {
      const page = await mount();
      const change = vi.fn();
      page.root!.addEventListener('emptyTortillaSchedulerChange', change);
      (part(page, 'next-button') as HTMLButtonElement).click();
      await page.waitForChanges();
      expect(page.root!.getAttribute('date')).toBe('2026-05-15');
      expect(part(page, 'title')!.textContent).toBe('May 2026');
      await (page.root as any).setView('week');
      (part(page, 'previous-button') as HTMLButtonElement).click();
      await page.waitForChanges();
      expect(page.root!.getAttribute('date')).toBe('2026-05-08');
      await (page.root as any).setView('day');
      (part(page, 'next-button') as HTMLButtonElement).click();
      await page.waitForChanges();
      expect(page.root!.getAttribute('date')).toBe('2026-05-09');
      (part(page, 'today-button') as HTMLButtonElement).click();
      await page.waitForChanges();
      // The local calendar date, as the component reckons it — the UTC one differs after midnight.
      expect(page.root!.getAttribute('date')).toBe(todayISO());
      // The buttons are the user's: four changes. setView() is the page's own: none.
      expect(change).toHaveBeenCalledTimes(4);
      await (page.root as any).next();
      await (page.root as any).goTo('2026-01-01');
      expect(change).toHaveBeenCalledTimes(4);
    });

    it('honours defaultView and defaultDate', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaScheduler, EmptyTortillaToolbar],
        html: `<empty-tortilla-scheduler default-view="day" default-date="2026-04-01"></empty-tortilla-scheduler>`,
      });
      expect(page.root!.getAttribute('view')).toBe('day');
      expect(page.root!.getAttribute('date')).toBe('2026-04-01');
      expect(part(page, 'title')!.textContent).toBe('Wednesday, April 1, 2026');
    });

    it('nav buttons keep their name when the icon slot is filled', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaScheduler, EmptyTortillaCalendar, EmptyTortillaToolbar],
        html: `<empty-tortilla-scheduler date="2026-04-15" previous-label="Précédent" next-label="Suivant">
          <svg slot="previous-icon" aria-hidden="true"></svg>
          <svg slot="next-icon" aria-hidden="true"></svg>
        </empty-tortilla-scheduler>`,
      });
      expect(part(page, 'previous-button')!.getAttribute('aria-label')).toBe('Précédent');
      expect(part(page, 'next-button')!.getAttribute('aria-label')).toBe('Suivant');
      const plain = await mount();
      expect(part(plain, 'previous-button')!.getAttribute('aria-label')).toBe('Previous');
      expect(part(plain, 'next-button')!.getAttribute('aria-label')).toBe('Next');
    });

    it('wraps the controls in one composed toolbar', async () => {
      const page = await mount();
      const toolbar = page.root!.querySelector('[role="toolbar"]')!;
      expect(toolbar.getAttribute('aria-label')).toBe('Calendar controls');
      expect(toolbar.querySelectorAll('button')).toHaveLength(6);
    });
  });

  describe('time grid', () => {
    it('week: seven headers, an all-day row, one label per hour, one slot per half hour', async () => {
      const page = await mount('view="week" start-hour="8" end-hour="18"');
      expect(parts(page, 'day-header').map((h) => h.getAttribute('data-date'))[0]).toBe(
        '2026-04-12',
      );
      expect(parts(page, 'day-header')).toHaveLength(7);
      expect(parts(page, 'day-header')[3].textContent).toBe('Wed 15');
      expect(parts(page, 'all-day-cell')).toHaveLength(7);
      expect(parts(page, 'time-label')).toHaveLength(10);
      expect(parts(page, 'time-label')[0].textContent).toBe('8:00 AM');
      expect(parts(page, 'slot')).toHaveLength(7 * 20);
      const first = parts(page, 'slot')[0] as HTMLElement;
      expect(first.getAttribute('data-time')).toBe('08:00');
      expect(first.getAttribute('data-hour-start')).toBe('true');
      expect(parts(page, 'slot')[1].getAttribute('data-hour-start')).toBeNull();
      expect(part(page, 'time-grid')!.getAttribute('aria-label')).toBe(
        part(page, 'title')!.textContent,
      );
      // In an application of the same name, with no box of its own: the keys are the grid's
      // in every reader (NVDA stays in browse mode on a button inside a grid cell).
      const app = part(page, 'time-grid')!.parentElement as HTMLElement;
      expect(app.getAttribute('role')).toBe('application');
      expect(app.getAttribute('aria-label')).toBe(part(page, 'title')!.textContent);
      expect(app.style.display).toBe('contents');
    });

    it('places timed events on their rows, all-day ones in the all-day cells', async () => {
      const page = await mount('view="week" start-hour="8" end-hour="18"');
      const design = eventBtn(page, 'design');
      // 9:00–10:30 from 08:00 in 30-minute slots: rows 2–5 of the grid (3 header/all-day rows first).
      expect(design.style.gridRow).toBe('5 / 8');
      expect(design.style.gridColumn).toBe('5');
      expect(design.closest('[data-part="day-column"]')!.getAttribute('data-date')).toBe(
        '2026-04-15',
      );
      expect(design.querySelector('[data-part="event-time"]')!.textContent).toBe('9:00 AM');
      const offsite = page.root!.querySelectorAll('[data-part="all-day-cell"] [data-part="event"]');
      expect(
        Array.from(offsite).map((e) =>
          e.closest('[data-part="all-day-cell"]')!.getAttribute('data-date'),
        ),
      ).toEqual(['2026-04-14', '2026-04-15', '2026-04-16']);
    });

    it('day: a single column, events outside the visible hours left out', async () => {
      const page = await mount('view="day" start-hour="13" end-hour="18"');
      expect(parts(page, 'day-header')).toHaveLength(1);
      expect(eventBtn(page, 'design')).toBeNull();
      expect(eventBtn(page, 'lunch')).toBeNull();
      expect(parts(page, 'event').map((e) => e.getAttribute('data-event-id'))).toEqual(['offsite']);
    });

    it('a timed event that crosses midnight is drawn on both days, its time on the first', async () => {
      const overnight: SchedulerEvent = {
        id: 'deploy',
        title: 'Deploy',
        start: '2026-04-15T22:00',
        end: '2026-04-16T02:00',
      };
      const page = await mount('view="week" slot-minutes="60"', [...EVENTS, overnight]);
      const copies = Array.from(
        page.root!.querySelectorAll<HTMLElement>('[data-part="event"][data-event-id="deploy"]'),
      );
      expect(copies.map((c) => c.getAttribute('data-date'))).toEqual(['2026-04-15', '2026-04-16']);
      // 22:00–24:00 on the 15th: the last two of 24 hour rows; 00:00–02:00 on the 16th: the first two.
      expect(copies[0].style.gridRow).toBe('25 / 27');
      expect(copies[1].style.gridRow).toBe('3 / 5');
      expect(copies[0].getAttribute('data-continues')).toBe('true');
      expect(copies[0].getAttribute('data-continued')).toBeNull();
      expect(copies[1].getAttribute('data-continued')).toBe('true');
      expect(copies[1].getAttribute('data-continues')).toBeNull();
      expect(copies[0].querySelector('[data-part="event-time"]')!.textContent).toBe('10:00 PM');
      expect(copies[1].querySelector('[data-part="event-time"]')).toBeNull();
      // Both copies name the whole event.
      expect(copies[1].getAttribute('aria-label')).toBe(copies[0].getAttribute('aria-label'));
      // The month grid shows it under both days too.
      await (page.root as any).setView('month');
      const dates = Array.from(
        page.root!.querySelectorAll<HTMLElement>('[data-part="event"][data-event-id="deploy"]'),
      ).map((c) => c.getAttribute('data-date'));
      expect(dates).toEqual(['2026-04-15', '2026-04-16']);
    });

    it('a subtitle renders under the title and can name the event', async () => {
      const page = await mount('view="week" event-label="{title} — {subtitle}, {start}"', [
        { ...EVENTS[0], subtitle: 'Walk through the new grid' },
        EVENTS[1],
      ]);
      const design = eventBtn(page, 'design');
      expect(design.querySelector('[data-part="event-subtitle"]')!.textContent).toBe(
        'Walk through the new grid',
      );
      expect(design.getAttribute('aria-label')).toMatch(
        /^Design review — Walk through the new grid, /,
      );
      const lunch = eventBtn(page, 'lunch');
      expect(lunch.querySelector('[data-part="event-subtitle"]')).toBeNull();
      expect(lunch.getAttribute('aria-label')).toMatch(/^Team lunch — , /);
    });

    it('an event with a colour publishes it as data-color and a custom property', async () => {
      const page = await mount('view="week"', [{ ...EVENTS[0], color: '#e11d48' }, EVENTS[1]]);
      const design = eventBtn(page, 'design');
      expect(design.getAttribute('data-color')).toBe('#e11d48');
      expect(design.style.getPropertyValue('--empty-tortilla-event-color')).toBe('#e11d48');
      const lunch = eventBtn(page, 'lunch');
      expect(lunch.hasAttribute('data-color')).toBe(false);
      expect(lunch.style.getPropertyValue('--empty-tortilla-event-color')).toBe('');
    });

    it('a column header click selects the date', async () => {
      const page = await mount('view="week"');
      const select = vi.fn();
      page.root!.addEventListener('emptyTortillaSchedulerDateSelect', select);
      (parts(page, 'day-header')[1] as HTMLButtonElement).click();
      await page.waitForChanges();
      expect(select.mock.calls[0][0].detail).toEqual({ date: '2026-04-13' });
      expect(page.root!.getAttribute('date')).toBe('2026-04-13');
    });
  });

  describe('events', () => {
    it('a click emits the event object', async () => {
      const page = await mount();
      const click = vi.fn();
      page.root!.addEventListener('emptyTortillaSchedulerEventClick', click);
      eventBtn(page, 'design').click();
      expect(click.mock.calls[0][0].detail).toEqual({ event: EVENTS[0] });
    });

    it('keyboard moves need movable, skip readonly events, and keep the duration', async () => {
      const page = await mount('view="week"');
      const move = vi.fn();
      page.root!.addEventListener('emptyTortillaSchedulerEventMove', move);
      const press = (id: string, key: string) =>
        eventBtn(page, id).dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
      press('design', 'ArrowRight');
      expect(move).not.toHaveBeenCalled();
      (page.root as any).movable = true;
      await page.waitForChanges();
      press('fixed', ' ');
      press('fixed', 'ArrowRight');
      expect(move).not.toHaveBeenCalled();
      // Not picked up: an arrow moves nothing.
      press('design', 'ArrowRight');
      expect(move).not.toHaveBeenCalled();
      press('design', ' ');
      await page.waitForChanges();
      expect(eventBtn(page, 'design').getAttribute('data-state')).toBe('dragging');
      press('design', 'ArrowRight');
      expect(move.mock.calls[0][0].detail).toEqual({
        event: EVENTS[0],
        start: '2026-04-16T09:00',
        end: '2026-04-16T10:30',
      });
      press('design', 'ArrowDown');
      expect(move.mock.calls[1][0].detail.start).toBe('2026-04-15T09:30');
      press('design', 'ArrowUp');
      expect(move.mock.calls[2][0].detail).toEqual({
        event: EVENTS[0],
        start: '2026-04-15T08:30',
        end: '2026-04-15T10:00',
      });
      // All-day: the inline arrows move it by days.
      press('offsite', ' ');
      press('offsite', 'ArrowLeft');
      expect(move.mock.calls[3][0].detail).toEqual({
        event: EVENTS[2],
        start: '2026-04-13',
        end: '2026-04-15',
      });
      await page.waitForChanges();
      // Not applied (nothing updates `events`): a refused move is not announced as moved.
      expect(part(page, 'status')!.textContent).not.toContain('moved');
      expect(part(page, 'move-note')!.textContent).toBe('');
    });

    it('a modified arrow is the browser’s: no move, default not prevented', async () => {
      const page = await mount('view="week" movable');
      const move = vi.fn();
      page.root!.addEventListener('emptyTortillaSchedulerEventMove', move);
      for (const init of [
        { key: 'ArrowLeft', altKey: true },
        { key: 'ArrowDown', ctrlKey: true },
        { key: 'ArrowRight', metaKey: true },
        { key: 'ArrowUp', shiftKey: true },
      ]) {
        const ev = new KeyboardEvent('keydown', { ...init, bubbles: true, cancelable: true });
        eventBtn(page, 'design').dispatchEvent(ev);
        expect(ev.defaultPrevented).toBe(false);
      }
      expect(move).not.toHaveBeenCalled();
    });

    it('crosses between the all-day row and the grid: Down from the row, Up from the top', async () => {
      const page = await mount('view="week" movable start-hour="8"');
      const move = vi.fn();
      page.root!.addEventListener('emptyTortillaSchedulerEventMove', move);
      const press = (id: string, key: string) =>
        eventBtn(page, id).dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
      // Up on an all-day event is nothing; Down puts it in the grid at the first visible hour.
      press('offsite', ' ');
      press('offsite', 'ArrowUp');
      expect(move).not.toHaveBeenCalled();
      press('offsite', 'ArrowDown');
      expect(move.mock.calls[0][0].detail).toEqual({
        event: EVENTS[2],
        start: '2026-04-14T08:00',
        end: '2026-04-14T09:00',
        allDay: false,
      });
      // A timed event at the top row goes onto the all-day row rather than out of view.
      const early: SchedulerEvent = { id: 'standup', title: 'Standup', start: '2026-04-15T08:00' };
      (page.root as any).events = [...EVENTS, early];
      await page.waitForChanges();
      press('standup', ' ');
      press('standup', 'ArrowUp');
      expect(move.mock.calls[1][0].detail).toEqual({
        event: early,
        start: '2026-04-15',
        end: undefined,
        allDay: true,
      });
      await page.waitForChanges();
      // Not applied: not announced.
      expect(part(page, 'status')!.textContent).not.toContain('moved');
      // One slot lower it is an ordinary move up; the month view never converts.
      const later: SchedulerEvent = { id: 'later', title: 'Later', start: '2026-04-15T08:30' };
      (page.root as any).events = [...EVENTS, later];
      await page.waitForChanges();
      press('later', ' ');
      press('later', 'ArrowUp');
      expect(move.mock.calls[2][0].detail).toEqual({
        event: later,
        start: '2026-04-15T08:00',
        end: undefined,
      });
      await (page.root as any).setView('month');
      press('offsite', ' ');
      press('offsite', 'ArrowDown');
      expect(move.mock.calls[3][0].detail).toEqual({
        event: EVENTS[2],
        start: '2026-04-21',
        end: '2026-04-23',
      });
    });

    it('in the month view Up/Down move a week, in the day view Left/Right do nothing', async () => {
      const page = await mount('movable');
      const move = vi.fn();
      page.root!.addEventListener('emptyTortillaSchedulerEventMove', move);
      grab(page, 'design');
      eventBtn(page, 'design').dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }),
      );
      expect(move.mock.calls[0][0].detail.start).toBe('2026-04-22T09:00');
      await (page.root as any).setView('day');
      eventBtn(page, 'design').dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }),
      );
      expect(move).toHaveBeenCalledTimes(1);
      eventBtn(page, 'design').dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }),
      );
      expect(move.mock.calls[1][0].detail.start).toBe('2026-04-15T08:30');
    });

    it('Down at the last visible slot stays put: no move, the key still taken', async () => {
      const late: SchedulerEvent = { id: 'late', title: 'Late', start: '2026-04-15T17:30' };
      for (const view of ['week', 'day']) {
        const page = await mount(`view="${view}" movable end-hour="18"`, [...EVENTS, late]);
        const move = vi.fn();
        page.root!.addEventListener('emptyTortillaSchedulerEventMove', move);
        const down = new KeyboardEvent('keydown', {
          key: 'ArrowDown',
          bubbles: true,
          cancelable: true,
        });
        grab(page, 'late');
        eventBtn(page, 'late').dispatchEvent(down);
        expect(move).not.toHaveBeenCalled();
        expect(down.defaultPrevented).toBe(true);
        // One slot higher it still moves down.
        grab(page, 'design');
        eventBtn(page, 'design').dispatchEvent(
          new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }),
        );
        expect(move.mock.calls[0][0].detail.start).toBe('2026-04-15T09:30');
      }
    });

    it('a move onto a day the view does not show moves the view once applied, not before', async () => {
      const sat: SchedulerEvent = { id: 'sat', title: 'Saturday', start: '2026-04-18T09:00' };
      const page = await mount('view="week" movable', [...EVENTS, sat]);
      const change = vi.fn();
      page.root!.addEventListener('emptyTortillaSchedulerChange', change);
      // Inside the view it stays where it is.
      grab(page, 'design');
      eventBtn(page, 'design').dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }),
      );
      await page.waitForChanges();
      expect(change).not.toHaveBeenCalled();
      // Out of the view, refused (events not updated): the view stays.
      grab(page, 'sat');
      eventBtn(page, 'sat').dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }),
      );
      await page.waitForChanges();
      expect(page.root!.getAttribute('date')).toBe('2026-04-15');
      expect(change).not.toHaveBeenCalled();
      // Applied: the view follows the event.
      page.root!.addEventListener('emptyTortillaSchedulerEventMove', (e: any) => {
        const { event, start } = e.detail;
        (page.root as any).events = [...EVENTS, sat].map((ev) =>
          ev.id === event.id ? { ...ev, start } : ev,
        );
      });
      eventBtn(page, 'sat').dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }),
      );
      await page.waitForChanges();
      await page.waitForChanges();
      expect(page.root!.getAttribute('date')).toBe('2026-04-19');
      expect(change.mock.calls[0][0].detail).toEqual({ view: 'week', date: '2026-04-19' });
    });

    it('a move shows once the consumer updates events', async () => {
      const page = await mount('view="week" movable');
      page.root!.addEventListener('emptyTortillaSchedulerEventMove', (e: any) => {
        const { event, start, end } = e.detail;
        (page.root as any).events = EVENTS.map((ev) =>
          ev.id === event.id ? { ...ev, start, end } : ev,
        );
      });
      grab(page, 'design');
      eventBtn(page, 'design').dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }),
      );
      await page.waitForChanges();
      expect(
        eventBtn(page, 'design').closest('[data-part="day-column"]')!.getAttribute('data-date'),
      ).toBe('2026-04-16');
      // Ignoring the event leaves it where it was: the array is the truth.
    });

    it('grab mode: Space picks up and announces, Enter drops, Escape puts it back', async () => {
      const page = await mount('view="week" movable');
      const move = vi.fn();
      const click = vi.fn();
      page.root!.addEventListener('emptyTortillaSchedulerEventMove', move);
      page.root!.addEventListener('emptyTortillaSchedulerEventClick', click);
      let events = EVENTS;
      page.root!.addEventListener('emptyTortillaSchedulerEventMove', (e: any) => {
        const { event, start, end } = e.detail;
        events = events.map((ev) => (ev.id === event.id ? { ...ev, start, end } : ev));
        (page.root as any).events = events;
      });
      const key = (k: string) => {
        const ev = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true });
        eventBtn(page, 'design').dispatchEvent(ev);
        return ev;
      };
      // Every movable event is described by where it sits in its day, then by the hint: one
      // hidden text, with a pause (two ran together, "2 of 3 Press Space…").
      expect(part(page, 'move-hint')).toBeNull();
      const position = eventBtn(page, 'design').nextElementSibling!;
      expect(position.getAttribute('data-part')).toBe('event-position');
      expect(position.textContent).toBe('2 of 3. Press Space to move');
      expect(eventBtn(page, 'design').getAttribute('aria-describedby')).toBe(position.id);
      expect(key(' ').defaultPrevented).toBe(true);
      await page.waitForChanges();
      expect(click).not.toHaveBeenCalled();
      expect(part(page, 'status')!.textContent).toContain('Design review picked up');
      // Picked up: no "Press Space to move" any more.
      expect(eventBtn(page, 'design').hasAttribute('aria-describedby')).toBe(false);
      key('ArrowRight');
      await page.waitForChanges();
      key('ArrowRight');
      await page.waitForChanges();
      expect(move).toHaveBeenCalledTimes(2);
      expect(events[0].start).toBe('2026-04-17T09:00');
      // Escape: one move back to where it was picked up, announced as a cancel.
      key('Escape');
      await page.waitForChanges();
      expect(move).toHaveBeenCalledTimes(3);
      expect(move.mock.calls[2][0].detail).toMatchObject({
        start: '2026-04-15T09:00',
        end: '2026-04-15T10:30',
      });
      await page.waitForChanges();
      // Focus goes to the button drawn back in its old column: the cancel is its description.
      const note = part(page, 'move-note')!;
      expect(note.textContent).toBe('Move cancelled, Design review back at Apr 15, 9:00 AM');
      expect(note.hasAttribute('hidden')).toBe(true);
      expect(eventBtn(page, 'design').getAttribute('aria-describedby')).toBe(note.id);
      expect(part(page, 'status')!.textContent).not.toContain('Move cancelled');
      expect(eventBtn(page, 'design').getAttribute('data-state')).toBe('default');
      // Picked up again, moved, Enter drops it there; arrows then move nothing.
      key(' ');
      key('ArrowRight');
      await page.waitForChanges();
      expect(key('Enter').defaultPrevented).toBe(true);
      await page.waitForChanges();
      key('ArrowRight');
      expect(move).toHaveBeenCalledTimes(4);
      expect(events[0].start).toBe('2026-04-16T09:00');
      // Enter on an event that is not picked up stays the button's own.
      expect(key('Enter').defaultPrevented).toBe(false);
    });

    it('no hint and no grab when the events cannot move', async () => {
      const page = await mount('view="week"');
      expect(part(page, 'move-hint')).toBeNull();
      // Where it sits in its day, and nothing about moving.
      const position = eventBtn(page, 'design').nextElementSibling!;
      expect(eventBtn(page, 'design').getAttribute('aria-describedby')).toBe(position.id);
      const space = new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true });
      eventBtn(page, 'design').dispatchEvent(space);
      expect(space.defaultPrevented).toBe(false);
    });

    it('readonly: events still click, but nothing moves and a day click selects nothing', async () => {
      const page = await mount('movable readonly');
      const move = vi.fn();
      const click = vi.fn();
      const select = vi.fn();
      page.root!.addEventListener('emptyTortillaSchedulerEventMove', move);
      page.root!.addEventListener('emptyTortillaSchedulerEventClick', click);
      page.root!.addEventListener('emptyTortillaSchedulerDateSelect', select);
      expect(page.root!.hasAttribute('readonly')).toBe(true);
      expect(page.root!.querySelector('empty-tortilla-calendar')!.hasAttribute('readonly')).toBe(
        true,
      );
      expect(eventBtn(page, 'design').getAttribute('data-state')).toBe('readonly');
      grab(page, 'design');
      eventBtn(page, 'design').dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }),
      );
      expect(move).not.toHaveBeenCalled();
      eventBtn(page, 'design').click();
      expect(click).toHaveBeenCalledTimes(1);
      page
        .root!.querySelector('empty-tortilla-calendar')!
        .dispatchEvent(
          new CustomEvent('emptyTortillaCalendarSelect', { detail: '2026-04-23', bubbles: true }),
        );
      expect(select).not.toHaveBeenCalled();
      expect((page.root as any).date).toBe('2026-04-15');
    });

    it('a movable event leaves touch panning to the browser (a touch drag is a long-press)', async () => {
      const page = await mount('view="week" movable');
      const btn = eventBtn(page, 'design') as HTMLElement;
      expect(btn.style.touchAction).toBe('');
      expect(btn.style.userSelect).toBe('none');
    });

    it('disabled: every control and event is disabled and nothing moves', async () => {
      const page = await mount('view="week" movable disabled');
      const move = vi.fn();
      page.root!.addEventListener('emptyTortillaSchedulerEventMove', move);
      expect(eventBtn(page, 'design').hasAttribute('disabled')).toBe(true);
      expect(part(page, 'next-button')!.hasAttribute('disabled')).toBe(true);
      grab(page, 'design');
      eventBtn(page, 'design').dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }),
      );
      expect(move).not.toHaveBeenCalled();
    });
  });

  describe('keyboard: the days are one Tab stop, Enter goes to their events', () => {
    const key = (el: Element, k: string, init: KeyboardEventInit = {}) => {
      const ev = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...init });
      el.dispatchEvent(ev);
      return ev;
    };
    const header = (page: SpecPage, date: string) =>
      page.root!.querySelector<HTMLElement>(`[data-part="day-header"][data-date="${date}"]`)!;
    const copy = (page: SpecPage, id: string, date: string) =>
      page.root!.querySelector<HTMLElement>(
        `[data-part="event"][data-event-id="${id}"][data-date="${date}"]`,
      )!;
    /** The texts an element is described by, in order. */
    const described = (page: SpecPage, el: Element) =>
      (el.getAttribute('aria-describedby') ?? '')
        .split(' ')
        .filter(Boolean)
        .map((id) => page.root!.querySelector(`[id="${id}"]`)?.textContent);
    /** What took focus, as `part:event-id-or-date`. */
    const watchFocus = (page: SpecPage) => {
      const seen: string[] = [];
      page.root!.addEventListener('focus', (e) => {
        const t = e.target as HTMLElement;
        seen.push(
          `${t.getAttribute('data-part')}:${t.getAttribute('data-event-id') ?? t.getAttribute('data-date')}`,
        );
      });
      return seen;
    };

    it('week and day views are a grid named by their range: column headers, then a row of days', async () => {
      const page = await mount('view="week"');
      const grid = part(page, 'time-grid')!;
      expect(grid.getAttribute('role')).toBe('grid');
      expect(grid.getAttribute('aria-label')).toBe(part(page, 'title')!.textContent);
      const rows = Array.from(grid.children).filter((c) => c.getAttribute('role') === 'row');
      expect(rows.map((r) => r.getAttribute('data-part'))).toEqual(['header-row', 'days-row']);
      // The header row: one column header per day, holding the day's button.
      const columns = Array.from(rows[0].querySelectorAll('[role="columnheader"]'));
      expect(columns).toHaveLength(7);
      columns.forEach((c) => expect(c.querySelector('[data-part="day-header"]')).not.toBeNull());
      expect(part(page, 'corner')!.getAttribute('aria-hidden')).toBe('true');
      // The days row: one cell per day, holding its all-day cell, its slots and its events.
      const cells = Array.from(rows[1].querySelectorAll('[role="gridcell"]'));
      expect(cells.map((c) => c.getAttribute('data-date'))).toEqual(
        parts(page, 'day-header').map((h) => h.getAttribute('data-date')),
      );
      const wed = cells[3];
      expect(
        wed.querySelector('[data-part="all-day-cell"] [data-event-id="offsite"]'),
      ).not.toBeNull();
      expect(wed.querySelector('[data-part="event"][data-event-id="design"]')).not.toBeNull();
      expect(wed.querySelectorAll('[data-part="slot"]').length).toBeGreaterThan(0);
      // Row labels are layout: hidden, the events say whether they are all day and when.
      expect(part(page, 'all-day-label')!.getAttribute('aria-hidden')).toBe('true');
      for (const el of parts(page, 'time-label'))
        expect(el.getAttribute('aria-hidden')).toBe('true');
      // Nothing but rows is the grid's own.
      for (const child of Array.from(grid.children))
        expect(
          child.getAttribute('role') === 'row' || child.getAttribute('aria-hidden') === 'true',
        ).toBe(true);
      const day = await mount('view="day"');
      expect(day.root!.querySelectorAll('[role="columnheader"]')).toHaveLength(1);
      expect(day.root!.querySelectorAll('[role="gridcell"]')).toHaveLength(1);
    });

    it('PageUp/PageDown on a header: a week back or on (a day in the day view), the view following', async () => {
      const page = await mount('view="week"');
      const change = vi.fn();
      page.root!.addEventListener('emptyTortillaSchedulerChange', (e: any) => change(e.detail));
      expect(key(header(page, '2026-04-15'), 'PageDown').defaultPrevented).toBe(true);
      await page.waitForChanges();
      expect(page.root!.getAttribute('date')).toBe('2026-04-22');
      expect(header(page, '2026-04-22').getAttribute('tabindex')).toBe('0');
      key(header(page, '2026-04-22'), 'PageUp');
      await page.waitForChanges();
      expect(page.root!.getAttribute('date')).toBe('2026-04-15');
      expect(change.mock.calls.map((c) => c[0])).toEqual([
        { view: 'week', date: '2026-04-22' },
        { view: 'week', date: '2026-04-15' },
      ]);
      const day = await mount('view="day"');
      key(header(day, '2026-04-15'), 'PageDown');
      await day.waitForChanges();
      expect(day.root!.getAttribute('date')).toBe('2026-04-16');
      // A modifier makes it someone else's key.
      expect(key(header(day, '2026-04-16'), 'PageDown', { ctrlKey: true }).defaultPrevented).toBe(
        false,
      );
    });

    it('week: one header is the Tab stop; a day with events says how many and how to reach them', async () => {
      const page = await mount('view="week"');
      expect(parts(page, 'day-header').map((h) => h.getAttribute('tabindex'))).toEqual([
        '-1',
        '-1',
        '-1',
        '0',
        '-1',
        '-1',
        '-1',
      ]);
      // One hidden text with a pause, not two run together.
      expect(described(page, header(page, '2026-04-15'))).toEqual([
        '3 events. Press Enter to go to them',
      ]);
      // A day with one event is not told to go to "them".
      expect(described(page, header(page, '2026-04-14'))).toEqual([
        '1 event. Press Enter to go to it',
      ]);
      expect(header(page, '2026-04-13').hasAttribute('aria-describedby')).toBe(false);
      // Read as descriptions, never met on their own while browsing.
      for (const el of parts(page, 'day-description')) expect(el.hasAttribute('hidden')).toBe(true);
      // The events: out of the Tab order, never out of the accessibility tree.
      for (const el of parts(page, 'event')) {
        expect(el.getAttribute('tabindex')).toBe('-1');
        expect(el.hasAttribute('aria-hidden')).toBe(false);
      }
      // Each says where it sits in its day; a multi-day event's copy is one of its own date's.
      expect(described(page, copy(page, 'offsite', '2026-04-15'))).toEqual(['1 of 3']);
      expect(described(page, copy(page, 'lunch', '2026-04-15'))).toEqual(['3 of 3']);
      expect(described(page, copy(page, 'offsite', '2026-04-14'))).toEqual(['1 of 1']);
    });

    it('the labels are props, in the locale; empty ones say nothing', async () => {
      const page = await mount(
        `view="week" locale="ar-EG" day-events-label='{"one":"حدث واحد","other":"{count} أحداث"}' day-events-hint="" event-position-label="{position} من {count}"`,
      );
      expect(described(page, header(page, '2026-04-15'))).toEqual(['٣ أحداث']);
      expect(described(page, header(page, '2026-04-14'))).toEqual(['حدث واحد']);
      expect(described(page, copy(page, 'design', '2026-04-15'))).toEqual(['٢ من ٣']);
      (page.root as any).eventPositionLabel = '';
      await page.waitForChanges();
      expect(copy(page, 'design', '2026-04-15').hasAttribute('aria-describedby')).toBe(false);
    });

    it('the hint follows the count: one text for every day, or one per plural form', async () => {
      // One text: said as it is, whatever the count.
      const plain = await mount('view="week" day-events-hint="Enter opens the list"');
      expect(described(plain, header(plain, '2026-04-15'))).toEqual([
        '3 events. Enter opens the list',
      ]);
      expect(described(plain, header(plain, '2026-04-14'))).toEqual([
        '1 event. Enter opens the list',
      ]);
      // Plural forms, as JSON in HTML.
      const forms = await mount(
        `view="week" day-events-hint='{"one":"Enter goes to it","other":"Enter goes to them"}'`,
      );
      expect(described(forms, header(forms, '2026-04-15'))).toEqual([
        '3 events. Enter goes to them',
      ]);
      expect(described(forms, header(forms, '2026-04-14'))).toEqual(['1 event. Enter goes to it']);
    });

    it('Enter or F2 on a header goes to its first event; the arrows walk them; Escape goes back', async () => {
      const page = await mount('view="week"');
      const focused = watchFocus(page);
      const select = vi.fn();
      page.root!.addEventListener('emptyTortillaSchedulerDateSelect', select);
      expect(key(header(page, '2026-04-15'), 'Enter').defaultPrevented).toBe(true);
      expect(focused.pop()).toBe('event:offsite');
      // Down and the inline arrows go along the day's events, in the order they are drawn.
      key(copy(page, 'offsite', '2026-04-15'), 'ArrowDown');
      expect(focused.pop()).toBe('event:design');
      key(copy(page, 'design', '2026-04-15'), 'ArrowRight');
      expect(focused.pop()).toBe('event:lunch');
      // negative check: no wrap at the last
      expect(key(copy(page, 'lunch', '2026-04-15'), 'ArrowDown').defaultPrevented).toBe(true);
      expect(focused).toEqual([]);
      key(copy(page, 'lunch', '2026-04-15'), 'Home');
      expect(focused.pop()).toBe('event:offsite');
      key(copy(page, 'offsite', '2026-04-15'), 'End');
      expect(focused.pop()).toBe('event:lunch');
      key(copy(page, 'lunch', '2026-04-15'), 'ArrowUp');
      expect(focused.pop()).toBe('event:design');
      // Escape (or F2) back to the day.
      expect(key(copy(page, 'design', '2026-04-15'), 'Escape').defaultPrevented).toBe(true);
      expect(focused.pop()).toBe('day-header:2026-04-15');
      key(header(page, '2026-04-15'), 'F2');
      expect(focused.pop()).toBe('event:offsite');
      key(copy(page, 'offsite', '2026-04-15'), 'F2');
      expect(focused.pop()).toBe('day-header:2026-04-15');
      // Enter on a day without events stays the button's own (a click: the date selection).
      expect(key(header(page, '2026-04-13'), 'Enter').defaultPrevented).toBe(false);
      expect(focused).toEqual([]);
      expect(select).not.toHaveBeenCalled();
      // A modified key is the browser's.
      expect(key(header(page, '2026-04-15'), 'Enter', { ctrlKey: true }).defaultPrevented).toBe(
        false,
      );
    });

    it('focus among the events makes the focused one the Tab stop, and leaving takes it back', async () => {
      const page = await mount('view="week"');
      const focusin = (el: Element) =>
        el.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
      focusin(copy(page, 'design', '2026-04-15'));
      await page.waitForChanges();
      expect(copy(page, 'design', '2026-04-15').getAttribute('tabindex')).toBe('0');
      expect(parts(page, 'event').filter((el) => el.getAttribute('tabindex') === '0')).toHaveLength(
        1,
      );
      // Its day is the grid's day.
      expect(header(page, '2026-04-15').getAttribute('tabindex')).toBe('0');
      // Focus on the next day's header: no event is a stop any more, that day is.
      focusin(header(page, '2026-04-16'));
      await page.waitForChanges();
      expect(parts(page, 'event').filter((el) => el.getAttribute('tabindex') === '0')).toHaveLength(
        0,
      );
      expect(header(page, '2026-04-16').getAttribute('tabindex')).toBe('0');
      expect(header(page, '2026-04-15').getAttribute('tabindex')).toBe('-1');
      // Focus anywhere else keeps that day as the stop.
      focusin(part(page, 'today-button')!);
      await page.waitForChanges();
      expect(header(page, '2026-04-16').getAttribute('tabindex')).toBe('0');
    });

    it('the inline arrows walk the headers (RTL-aware); past the edge the view follows', async () => {
      const page = await mount('view="week"');
      const focused = watchFocus(page);
      const change = vi.fn();
      page.root!.addEventListener('emptyTortillaSchedulerChange', change);
      key(header(page, '2026-04-15'), 'ArrowRight');
      expect(focused.pop()).toBe('day-header:2026-04-16');
      key(header(page, '2026-04-16'), 'Home');
      expect(focused.pop()).toBe('day-header:2026-04-12');
      key(header(page, '2026-04-12'), 'End');
      expect(focused.pop()).toBe('day-header:2026-04-18');
      expect(change).not.toHaveBeenCalled();
      // Past the last day: the next week, focus on its first day once drawn.
      expect(key(header(page, '2026-04-18'), 'ArrowRight').defaultPrevented).toBe(true);
      await page.waitForChanges();
      expect(page.root!.getAttribute('date')).toBe('2026-04-19');
      expect(change.mock.calls[0][0].detail).toEqual({ view: 'week', date: '2026-04-19' });
      expect(focused.pop()).toBe('day-header:2026-04-19');
      expect(header(page, '2026-04-19').getAttribute('tabindex')).toBe('0');
      // Right to left: the arrows swap.
      const rtl = await newSpecPage({
        components: [EmptyTortillaScheduler, EmptyTortillaToolbar],
        html: `<div dir="rtl"><empty-tortilla-scheduler view="week" date="2026-04-15"></empty-tortilla-scheduler></div>`,
      });
      const seen = watchFocus(rtl);
      key(header(rtl, '2026-04-15'), 'ArrowLeft');
      expect(seen.pop()).toBe('day-header:2026-04-16');
      // The day view: one header, the arrows move the day.
      const day = await mount('view="day"');
      key(header(day, '2026-04-15'), 'ArrowLeft');
      await day.waitForChanges();
      expect(day.root!.getAttribute('date')).toBe('2026-04-14');
    });

    it('month: the calendar’s days carry the count and the hint; events are out of the Tab order', async () => {
      const page = await mount();
      const button = (date: string) =>
        page.root!.querySelector(
          `[data-part="day-cell"][data-date="${date}"] [data-part="day-button"]`,
        )!;
      expect(described(page, button('2026-04-15'))).toEqual([
        '3 events. Press Enter to go to them',
      ]);
      expect(button('2026-04-13').hasAttribute('aria-describedby')).toBe(false);
      for (const el of parts(page, 'event')) expect(el.getAttribute('tabindex')).toBe('-1');
      expect(described(page, copy(page, 'design', '2026-04-15'))).toEqual(['2 of 3']);
      // Escape from an event goes back to its day's button.
      const focused = watchFocus(page);
      key(copy(page, 'design', '2026-04-15'), 'Escape');
      expect(focused.pop()).toBe('day-button:null');
      // Disabled: nothing is described.
      (page.root as any).disabled = true;
      await page.waitForChanges();
      expect(button('2026-04-15').hasAttribute('aria-describedby')).toBe(false);
    });
  });

  describe('styling hooks', () => {
    it('forwards class props, including the calendar’s, and the per-event class', async () => {
      const page = await mount(
        'outer-class="o" title-class="t" event-class="e" month-day-cell-class="c" calendar-class="k"',
        [{ ...EVENTS[0], class: 'mine' }],
      );
      expect(root(page).className).toBe('o');
      expect(part(page, 'title')!.className).toBe('t');
      expect(eventBtn(page, 'design').className).toBe('e mine');
      expect(page.root!.querySelector('[data-part="day-cell"]')!.className).toBe('c');
      expect(
        page.root!.querySelector('[data-empty-tortilla-component-name="calendar"]')!.className,
      ).toBe('k');
    });

    it('speaks the locale everywhere', async () => {
      const page = await mount('view="week" locale="fr" first-day-of-week="1"');
      expect(parts(page, 'day-header')[0].textContent).toBe('lun. 13');
      expect(part(page, 'title')!.textContent).toMatch(/13.*19 avr\. 2026/);
    });

    it('an unset locale is the page language, and the week starts on the locale’s first day', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaScheduler, EmptyTortillaCalendar, EmptyTortillaToolbar],
        html: `<div lang="de-DE"><empty-tortilla-scheduler date="2026-04-15" view="week"></empty-tortilla-scheduler></div>`,
      });
      const el = page.body.querySelector('empty-tortilla-scheduler')!;
      // Monday first in Germany, labelled in German.
      expect(el.querySelector('[data-part="day-header"]')!.textContent).toBe('Mo 13');
      // A set first day still wins.
      (el as any).firstDayOfWeek = 0;
      await page.waitForChanges();
      expect(el.querySelector('[data-part="day-header"]')!.textContent).toBe('So 12');
    });
  });
});
