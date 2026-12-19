import {
  dayPeriodForKey,
  expandShortYear,
  isoDateToState,
  isoTimeToState,
  localeSegmentShape,
  segmentText,
  segmentValueText,
  stateToISODate,
  stateToISOTime,
  stepSegment,
  typeDigit,
} from './date-segments';

// A separator is the locale data's own, and which white space it holds depends on the ICU
// the runtime was built with: before a day period, en-US has U+202F (narrow no-break space)
// in some versions and a plain space in others. Any white space reads as a space here, so
// the specs say the same thing on every Node.
const types = (locale: string, opts: Parameters<typeof localeSegmentShape>[1]) =>
  localeSegmentShape(locale, opts).map((s) =>
    s.type === 'literal' ? s.value.replace(/\s/g, ' ') : s.type,
  );

describe('date-segments', () => {
  it('orders the segments the way the locale writes the date', () => {
    expect(types('en-US', { date: true })).toEqual(['month', '/', 'day', '/', 'year']);
    expect(types('de-DE', { date: true })).toEqual(['day', '.', 'month', '.', 'year']);
    expect(types('ja-JP', { date: true })).toEqual(['year', '/', 'month', '/', 'day']);
  });

  it('shapes a Gregorian date whatever calendar the locale names', () => {
    // Without the Gregorian option: zh-u-ca-chinese has a relatedYear and no year segment,
    // he-u-ca-hebrew writes the month as a name.
    expect(types('zh-u-ca-chinese', { date: true })).toEqual(['year', '/', 'month', '/', 'day']);
    expect(types('he-u-ca-hebrew', { date: true })).toEqual(['day', '.', 'month', '.', 'year']);
    expect(types('ja-JP-u-ca-japanese', { date: true })).toEqual([
      'year',
      '/',
      'month',
      '/',
      'day',
    ]);
  });

  it('adds the time and, under 12 hours, the day period', () => {
    expect(types('en-GB', { time: true })).toEqual(['hour', ':', 'minute']);
    expect(types('en-US', { time: true, hourCycle: 12, seconds: true })).toEqual([
      'hour',
      ':',
      'minute',
      ':',
      'second',
      ' ',
      'dayPeriod',
    ]);
    expect(types('en-US', { date: true, time: true })).toEqual([
      'month',
      '/',
      'day',
      '/',
      'year',
      ', ',
      'hour',
      ':',
      'minute',
    ]);
  });

  it('steps with wrapping, except the year; an empty segment starts at the end it moves from', () => {
    expect(stepSegment('month', 12, 1, {})).toBe(1);
    expect(stepSegment('month', 1, -1, {})).toBe(12);
    expect(stepSegment('day', 28, 1, { year: 2026, month: 2 })).toBe(1);
    expect(stepSegment('day', 29, 1, { year: 2024, month: 2 })).toBe(1);
    expect(stepSegment('year', 9999, 1, {})).toBe(9999);
    expect(stepSegment('hour', 23, 1, {})).toBe(0);
    expect(stepSegment('hour', 12, 1, {}, 12)).toBe(1);
    expect(stepSegment('minute', undefined, 1, {})).toBe(0);
    expect(stepSegment('minute', undefined, -1, {})).toBe(59);
    expect(stepSegment('year', undefined, 1, {}, 24, 2026)).toBe(2026);
  });

  it('types digits into a segment and says when it is complete', () => {
    expect(typeDigit('month', '', '1', {})).toEqual({ buffer: '1', value: 1, complete: false });
    expect(typeDigit('month', '1', '2', {})).toEqual({ buffer: '12', value: 12, complete: true });
    // A digit that cannot extend the buffer starts a new value.
    expect(typeDigit('month', '1', '5', {})).toEqual({ buffer: '5', value: 5, complete: true });
    expect(typeDigit('month', '', '3', {})).toEqual({ buffer: '3', value: 3, complete: true });
    expect(typeDigit('day', '', '0', {})).toEqual({
      buffer: '0',
      value: undefined,
      complete: false,
    });
    expect(typeDigit('year', '202', '6', {})).toEqual({
      buffer: '2026',
      value: 2026,
      complete: true,
    });
    expect(typeDigit('hour', '2', '3', {})).toEqual({ buffer: '23', value: 23, complete: true });
    expect(typeDigit('hour', '', '9', {}, 12)).toEqual({ buffer: '9', value: 9, complete: true });
  });

  it('formats the text and the spoken value for the locale', () => {
    expect(segmentText('day', 5, 'en')).toBe('05');
    expect(segmentText('year', 2026, 'en')).toBe('2026');
    expect(segmentText('day', 5, 'ar-EG')).toBe('٠٥');
    expect(segmentText('dayPeriod', 'PM', 'en')).toBe('PM');
    expect(segmentValueText('month', 3, 'en')).toBe('March');
    expect(segmentValueText('month', 3, 'fr')).toBe('mars');
    // The Gregorian month, not the locale's default calendar's (fa: Shahrivar).
    expect(segmentValueText('month', 9, 'fa')).toBe('سپتامبر');
    expect(segmentValueText('minute', undefined, 'en')).toBeUndefined();
  });

  it('assembles and splits ISO dates and times', () => {
    expect(stateToISODate({ year: 2026, month: 2, day: 28 })).toBe('2026-02-28');
    expect(stateToISODate({ year: 2026, month: 2, day: 30 })).toBeUndefined();
    expect(stateToISODate({ year: 2026, month: 2 })).toBeUndefined();
    expect(isoDateToState('2026-11-25')).toEqual({ year: 2026, month: 11, day: 25 });
    expect(stateToISOTime({ hour: 9, minute: 5 })).toBe('09:05');
    expect(stateToISOTime({ hour: 12, minute: 0, dayPeriod: 'AM' }, 12)).toBe('00:00');
    expect(stateToISOTime({ hour: 3, minute: 45, dayPeriod: 'PM' }, 12)).toBe('15:45');
    expect(stateToISOTime({ hour: 3, minute: 45 }, 12)).toBeUndefined();
    expect(stateToISOTime({ hour: 3, minute: 45, second: 7 }, 24, true)).toBe('03:45:07');
    expect(isoTimeToState('15:45', 12)).toEqual({ hour: 3, minute: 45, dayPeriod: 'PM' });
    expect(isoTimeToState('00:10', 12)).toEqual({ hour: 12, minute: 10, dayPeriod: 'AM' });
    expect(isoTimeToState('2026-11-25T08:05:09', 24)).toEqual({ hour: 8, minute: 5, second: 9 });
  });
});

describe('expandShortYear', () => {
  const now = new Date(2026, 10, 21);
  it('reads a one- or two-digit year within fifty years of today', () => {
    expect(expandShortYear(26, 2, now)).toBe(2026);
    expect(expandShortYear(85, 2, now)).toBe(1985);
    expect(expandShortYear(76, 2, now)).toBe(2076);
    expect(expandShortYear(77, 2, now)).toBe(1977);
    expect(expandShortYear(5, 1, now)).toBe(2005);
  });
  it('keeps a year typed with more digits', () => {
    expect(expandShortYear(202, 3, now)).toBe(202);
    expect(expandShortYear(1985, 4, now)).toBe(1985);
  });
});

describe('dayPeriodForKey', () => {
  it('takes a and p in any locale', () => {
    expect(dayPeriodForKey('a', 'en')).toBe('AM');
    expect(dayPeriodForKey('P', 'en')).toBe('PM');
    expect(dayPeriodForKey('m', 'en')).toBeUndefined();
  });
  it("takes a letter of the locale's own AM or PM text that the other lacks", () => {
    expect(dayPeriodForKey('전', 'ko')).toBe('AM');
    expect(dayPeriodForKey('후', 'ko')).toBe('PM');
    expect(dayPeriodForKey('上', 'zh')).toBe('AM');
    expect(dayPeriodForKey('下', 'zh')).toBe('PM');
    // A letter both share picks nothing.
    expect(dayPeriodForKey('午', 'zh')).toBeUndefined();
  });
});
