import {
  addMinutes,
  eventDates,
  eventsOn,
  eventSpanOn,
  formatViewTitle,
  formatDayHeader,
  formatDatetime,
  isAllDay,
  minutesBetween,
  shiftDate,
  shiftEvent,
  slotSpan,
  splitDatetime,
  type SchedulerEvent,
  viewDays,
  weekStart,
} from './scheduler-utils';

const timed: SchedulerEvent = {
  id: 't',
  title: 'Timed',
  start: '2026-04-15T09:30',
  end: '2026-04-15T10:30',
};
const allDay: SchedulerEvent = { id: 'a', title: 'All day', start: '2026-04-15' };
const span: SchedulerEvent = { id: 's', title: 'Span', start: '2026-04-14', end: '2026-04-16' };

describe('scheduler-utils', () => {
  it('tells all-day from timed', () => {
    expect(isAllDay(allDay)).toBe(true);
    expect(isAllDay(timed)).toBe(false);
    expect(isAllDay({ ...timed, allDay: true })).toBe(true);
  });

  it('splits and adds minutes across midnight', () => {
    expect(splitDatetime('2026-04-15T09:30')).toEqual({ date: '2026-04-15', minutes: 570 });
    expect(splitDatetime('2026-04-15')).toEqual({ date: '2026-04-15', minutes: 0 });
    expect(addMinutes('2026-04-15T23:30', 60)).toBe('2026-04-16T00:30');
    expect(addMinutes('2026-04-15T00:15', -30)).toBe('2026-04-14T23:45');
    expect(minutesBetween('2026-04-15T09:30', '2026-04-16T09:00')).toBe(1410);
  });

  it('shifts an event keeping its duration and shape', () => {
    expect(shiftEvent(timed, 1, 30)).toEqual({
      start: '2026-04-16T10:00',
      end: '2026-04-16T11:00',
    });
    expect(shiftEvent({ ...timed, end: undefined }, 0, -30)).toEqual({
      start: '2026-04-15T09:00',
      end: undefined,
    });
    // All-day: days only, minutes ignored.
    expect(shiftEvent(span, -1, 90)).toEqual({ start: '2026-04-13', end: '2026-04-15' });
  });

  it('computes the days a view shows', () => {
    expect(weekStart('2026-04-15', 0)).toBe('2026-04-12');
    expect(weekStart('2026-04-15', 1)).toBe('2026-04-13');
    expect(viewDays('2026-04-15', 'day')).toEqual(['2026-04-15']);
    expect(viewDays('2026-04-15', 'week', 1)[0]).toBe('2026-04-13');
    expect(viewDays('2026-04-15', 'week', 1)).toHaveLength(7);
    expect(viewDays('2026-04-15', 'month')).toHaveLength(30);
    expect(shiftDate('2026-04-15', 'day', 1)).toBe('2026-04-16');
    expect(shiftDate('2026-04-15', 'week', -1)).toBe('2026-04-08');
    expect(shiftDate('2026-01-31', 'month', 1)).toBe('2026-02-28');
  });

  it('lists a date’s events, all-day first, multi-day on every day covered', () => {
    const events = [timed, allDay, span];
    expect(eventsOn(events, '2026-04-15').map((e) => e.id)).toEqual(['a', 's', 't']);
    expect(eventsOn(events, '2026-04-16').map((e) => e.id)).toEqual(['s']);
    expect(eventsOn(events, '2026-04-13')).toEqual([]);
  });

  it('maps an event onto slot rows, clamped to the visible hours', () => {
    expect(slotSpan(timed, 0, 24, 30)).toEqual({ from: 19, to: 21 });
    expect(slotSpan(timed, 8, 18, 60)).toEqual({ from: 1, to: 3 });
    // Starts before the visible range: clamped to the first row (07:30–10:30 → 08:00–10:30).
    expect(slotSpan({ ...timed, start: '2026-04-15T07:30' }, 8, 18, 30)).toEqual({
      from: 0,
      to: 5,
    });
    // Entirely outside: not shown.
    expect(
      slotSpan({ ...timed, start: '2026-04-15T19:00', end: '2026-04-15T20:00' }, 8, 18, 30),
    ).toBe(null);
    // No end: the default hour.
    expect(slotSpan({ ...timed, end: undefined }, 0, 24, 30)).toEqual({ from: 19, to: 21 });
  });

  it('a timed event that crosses midnight covers every date it touches', () => {
    const overnight: SchedulerEvent = {
      id: 'o',
      title: 'Deploy',
      start: '2026-04-15T22:00',
      end: '2026-04-16T02:00',
    };
    expect(eventDates(overnight)).toEqual({ first: '2026-04-15', last: '2026-04-16' });
    // Ending on the stroke of midnight is one evening, not two days.
    expect(eventDates({ ...overnight, end: '2026-04-16T00:00' })).toEqual({
      first: '2026-04-15',
      last: '2026-04-15',
    });
    expect(eventDates(span)).toEqual({ first: '2026-04-14', last: '2026-04-16' });
    expect(eventSpanOn(overnight, '2026-04-15')).toEqual({ continued: false, continues: true });
    expect(eventSpanOn(overnight, '2026-04-16')).toEqual({ continued: true, continues: false });
    expect(eventSpanOn(timed, '2026-04-15')).toEqual({ continued: false, continues: false });
    // Listed on both days; on the second it comes before anything that starts that morning.
    expect(eventsOn([timed, overnight], '2026-04-15').map((e) => e.id)).toEqual(['t', 'o']);
    expect(
      eventsOn([{ ...timed, start: '2026-04-16T01:00' }, overnight], '2026-04-16').map((e) => e.id),
    ).toEqual(['o', 't']);
    // Rows on each day: to the bottom on the first, from the top on the second.
    expect(slotSpan(overnight, 0, 24, 60, '2026-04-15')).toEqual({ from: 22, to: 24 });
    expect(slotSpan(overnight, 0, 24, 60, '2026-04-16')).toEqual({ from: 0, to: 2 });
    // Outside the visible hours on the second day: not drawn there.
    expect(slotSpan(overnight, 8, 18, 60, '2026-04-16')).toBe(null);
  });

  it('titles a view in the locale', () => {
    expect(formatViewTitle('2026-04-15', 'month', 'en')).toBe('April 2026');
    expect(formatViewTitle('2026-04-15', 'day', 'en')).toBe('Wednesday, April 15, 2026');
    expect(formatViewTitle('2026-04-15', 'week', 'en', 1)).toMatch(/Apr 13\s.*\s?19, 2026/);
    expect(formatViewTitle('2026-04-15', 'month', 'fr')).toBe('avril 2026');
  });

  it('labels the Gregorian grid in the Gregorian calendar, whatever the locale', () => {
    // Persian and Thai default to their own calendars: the grid is still April 2026.
    expect(formatViewTitle('2026-04-15', 'month', 'fa')).toContain('۲۰۲۶');
    expect(formatViewTitle('2026-04-15', 'month', 'th')).toContain('2026');
    expect(formatDayHeader('2026-04-15', 'fa')).toContain('۱۵');
    expect(formatDatetime('2026-04-15T09:00', 'th')).toContain('15');
    expect(formatDatetime('2026-04-15', 'th-TH-u-ca-buddhist')).not.toContain('2569');
  });
});
