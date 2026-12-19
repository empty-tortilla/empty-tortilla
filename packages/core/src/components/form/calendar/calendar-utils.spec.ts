import {
  formatDayAriaLabel,
  formatDisplayDate,
  normalizeDateValue,
  normalizeRangeValue,
  normalizeTimeValue,
  parseISODate,
  toISODate,
  formatMonthYear,
  parseTypedDate,
  parseTypedDatetime,
  parseTypedTime,
} from './calendar-utils';

describe('Gregorian formatting', () => {
  // The grid, the ISO value and the segments are Gregorian by construction, so every label
  // is too — whatever calendar the locale defaults to (persian, buddhist) or asks for (-u-ca-).
  it('formats in the Gregorian calendar for fa, th and ja-JP-u-ca-japanese', () => {
    expect(formatDisplayDate('2026-09-02', 'th')).toContain('2026');
    expect(formatDisplayDate('2026-09-02', 'ja-JP-u-ca-japanese')).toContain('2026');
    expect(formatDayAriaLabel('2026-09-01', 'fa')).toContain('۱ ');
    expect(formatDayAriaLabel('2026-09-01', 'fa')).toContain('۲۰۲۶');
    expect(formatMonthYear(2026, 8, 'fa')).toContain('۲۰۲۶');
    expect(formatMonthYear(2026, 8, 'th')).toContain('2026');
  });
});

describe('Gregorian parsing', () => {
  // Typed text is read against the Gregorian shape and month names, like the value it
  // becomes: a locale's own calendar would add an era or offer another calendar's months.
  it('reads the numeric shape without the era of ja-JP-u-ca-japanese', () => {
    expect(parseTypedDate('2026/09/01', { locale: 'ja-JP-u-ca-japanese' })).toBe('2026-09-01');
  });

  it('reads Gregorian month names under a -u-ca-persian locale', () => {
    expect(parseTypedDate('1 September 2026', { locale: 'en-u-ca-persian' })).toBe('2026-09-01');
  });
});

describe('parseTypedDate', () => {
  it('parses bare ISO regardless of locale', () => {
    expect(parseTypedDate('2026-08-23')).toBe('2026-08-23');
    expect(parseTypedDate('2026-08-23', { locale: 'fr' })).toBe('2026-08-23');
  });

  it('parses via an explicit displayFormat, taking priority over locale', () => {
    expect(parseTypedDate('08/23/2026', { displayFormat: 'MM/DD/YYYY' })).toBe('2026-08-23');
    expect(parseTypedDate('23-08-2026', { displayFormat: 'DD-MM-YYYY' })).toBe('2026-08-23');
    // This exact string is Invalid Date via native `new Date()` — proves the displayFormat
    // branch is load-bearing, not redundant with a native-parser fallback.
    expect(new Date('23-08-2026').toString()).toBe('Invalid Date');
  });

  it('derives numeric field order from locale and resolves the MM/DD vs DD/MM ambiguity', () => {
    // "01/02/2026" is genuinely ambiguous — under en it's Jan 2, under fr it's Feb 1.
    // Native `new Date('01/02/2026')` always resolves to Jan 2 regardless of locale; this
    // is the concrete case this locale-derived design exists to fix.
    expect(parseTypedDate('01/02/2026', { locale: 'en' })).toBe('2026-01-02');
    expect(parseTypedDate('01/02/2026', { locale: 'fr' })).toBe('2026-02-01');
  });

  it('parses locale-formatted numeric dates using the locale default separator', () => {
    expect(parseTypedDate('11/25/2026', { locale: 'en' })).toBe('2026-11-25');
    expect(parseTypedDate('25/11/2026', { locale: 'fr' })).toBe('2026-11-25');
  });

  it('parses free-form month-name text in the given locale', () => {
    expect(parseTypedDate('23 August 2026', { locale: 'en' })).toBe('2026-08-23');
    expect(parseTypedDate('August 23, 2026', { locale: 'en' })).toBe('2026-08-23');
    expect(parseTypedDate('23 août 2026', { locale: 'fr' })).toBe('2026-08-23');
  });

  it('returns null for empty/garbage text', () => {
    expect(parseTypedDate('')).toBeNull();
    expect(parseTypedDate('   ')).toBeNull();
    expect(parseTypedDate('not a date')).toBeNull();
  });

  it('rejects invalid calendar dates instead of silently rolling them over', () => {
    // Native `new Date('2026-02-30')` silently rolls over to March 2 — must be caught.
    expect(parseTypedDate('2026-02-30')).toBeNull();
    expect(parseTypedDate('13/40/2026', { displayFormat: 'MM/DD/YYYY' })).toBeNull();
    expect(parseTypedDate('2026-13-01')).toBeNull();
  });
});

describe('parseTypedTime', () => {
  it('parses 24-hour text', () => {
    expect(parseTypedTime('15:45')).toBe('15:45');
    expect(parseTypedTime('9:05')).toBe('09:05');
  });

  it('parses 12-hour text with AM/PM regardless of configured hourCycle', () => {
    expect(parseTypedTime('3:45 PM', { hourCycle: 12 })).toBe('15:45');
    expect(parseTypedTime('3:45pm', { hourCycle: 12 })).toBe('15:45');
    expect(parseTypedTime('3:45 P.M.', { hourCycle: 12 })).toBe('15:45');
    expect(parseTypedTime('12:00 AM', { hourCycle: 12 })).toBe('00:00');
    expect(parseTypedTime('12:00 PM', { hourCycle: 12 })).toBe('12:00');
    // Permissive: a 24-hour string still works even when hourCycle is configured as 12.
    expect(parseTypedTime('15:45', { hourCycle: 12 })).toBe('15:45');
  });

  it('parses seconds when present', () => {
    expect(parseTypedTime('9:05:30 AM', { hourCycle: 12 })).toBe('09:05:30');
    expect(parseTypedTime('15:45:30')).toBe('15:45:30');
  });

  it('returns null for empty/garbage/out-of-range text', () => {
    expect(parseTypedTime('')).toBeNull();
    expect(parseTypedTime('not a time')).toBeNull();
    expect(parseTypedTime('25:00')).toBeNull();
    expect(parseTypedTime('13 PM', { hourCycle: 12 })).toBeNull();
  });
});

describe('parseTypedDatetime', () => {
  it('parses a literal ISO "date T time" string', () => {
    expect(parseTypedDatetime('2026-08-23T15:45')).toBe('2026-08-23T15:45');
  });

  it('parses a free-form date followed by a time suffix, via the browser-independent split strategy', () => {
    expect(parseTypedDatetime('08/23/2026 3:45 PM', { locale: 'en', hourCycle: 12 })).toBe(
      '2026-08-23T15:45',
    );
  });

  it('respects an explicit displayFormat for the date half', () => {
    expect(parseTypedDatetime('23-08-2026 15:45', { displayFormat: 'DD-MM-YYYY' })).toBe(
      '2026-08-23T15:45',
    );
  });

  it('returns null when either half is unparseable', () => {
    expect(parseTypedDatetime('not a datetime')).toBeNull();
    expect(parseTypedDatetime('2026-08-23')).toBeNull(); // no time part
  });
});

describe('values the pickers hold', () => {
  it('a date is kept; an impossible one or garbage is no value', () => {
    expect(normalizeDateValue('2026-03-15')).toBe('2026-03-15');
    expect(normalizeDateValue('2026-02-30')).toBeNull();
    expect(normalizeDateValue('soon')).toBeNull();
    expect(normalizeDateValue('')).toBeNull();
    expect(normalizeDateValue(undefined)).toBeNull();
  });

  it('a timestamp with a zone is the local date (and time) it falls on', () => {
    const at = new Date(2026, 2, 4, 10, 5);
    const iso = at.toISOString();
    expect(normalizeDateValue(iso)).toBe('2026-03-04');
    expect(normalizeDateValue(iso, true)).toBe('2026-03-04T10:05');
  });

  it('a local datetime keeps its time with `time`, and drops it without', () => {
    expect(normalizeDateValue('2026-03-04T10:30', true)).toBe('2026-03-04T10:30');
    expect(normalizeDateValue('2026-03-04T10:30:15.250', true)).toBe('2026-03-04T10:30:15');
    expect(normalizeDateValue('2026-03-04T10:30')).toBe('2026-03-04');
    expect(normalizeDateValue('2026-03-04T25:30', true)).toBeNull();
  });

  it('a range reads an array, an ISO interval, a JSON array or a comma list, ascending', () => {
    expect(normalizeRangeValue(['2026-03-05', '2026-03-01'])).toEqual(['2026-03-01', '2026-03-05']);
    expect(normalizeRangeValue('2026-03-01/2026-03-05')).toEqual(['2026-03-01', '2026-03-05']);
    expect(normalizeRangeValue('["2026-03-01","2026-03-05"]')).toEqual([
      '2026-03-01',
      '2026-03-05',
    ]);
    expect(normalizeRangeValue('2026-03-01, 2026-03-05')).toEqual(['2026-03-01', '2026-03-05']);
    expect(normalizeRangeValue('2026-03-01')).toBeNull();
    expect(normalizeRangeValue(['2026-03-01', 'x'])).toBeNull();
  });

  it('a time is HH:mm or HH:mm:ss; anything else is no value', () => {
    expect(normalizeTimeValue('09:30')).toBe('09:30');
    expect(normalizeTimeValue('09:30:05.5')).toBe('09:30:05');
    expect(normalizeTimeValue('25:00')).toBeNull();
    expect(normalizeTimeValue('9:30')).toBeNull();
  });

  it('formatters give an empty string for a date that is not one', () => {
    expect(formatDisplayDate('nope')).toBe('');
    expect(formatDayAriaLabel('nope')).toBe('');
  });
});

describe('years below 100', () => {
  it('stay the year they are, and are written with four digits', () => {
    expect(parseISODate('0026-03-15').getFullYear()).toBe(26);
    expect(toISODate(parseISODate('0026-03-15'))).toBe('0026-03-15');
    expect(toISODate(parseISODate('0999-12-15'))).toBe('0999-12-15');
  });

  it('a two-digit year typed with a custom format is the year within fifty years of today', () => {
    const year = new Date().getFullYear();
    const near = (yy: number) => {
      let full = Math.floor(year / 100) * 100 + yy;
      if (full > year + 50) full -= 100;
      else if (full <= year - 50) full += 100;
      return full;
    };
    expect(parseTypedDate('15/03/85', { displayFormat: 'DD/MM/YY' })).toBe(`${near(85)}-03-15`);
    expect(parseTypedDate('15/03/26', { displayFormat: 'DD/MM/YY' })).toBe(`${near(26)}-03-15`);
  });
});
