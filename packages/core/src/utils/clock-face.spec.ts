import {
  announcementDue,
  clockParts,
  clockText,
  decimalSeparator,
  repeatableAnnouncement,
} from './clock-face';

describe('clock-face', () => {
  it('splits milliseconds into padded minutes and seconds, hours only when there are any', () => {
    expect(clockParts(90_000)).toEqual([
      { unit: 'minutes', text: '01' },
      { unit: 'seconds', text: '30' },
    ]);
    expect(clockParts(3_725_000).map((p) => p.unit)).toEqual(['hours', 'minutes', 'seconds']);
    expect(clockText(clockParts(3_725_000))).toBe('01:02:05');
    expect(clockText(clockParts(5_000, { showHours: true }))).toBe('00:00:05');
  });

  it('floors by default and rounds up with round: ceil (a countdown reads 5, 4, … 0)', () => {
    expect(clockText(clockParts(3_999))).toBe('00:03');
    expect(clockText(clockParts(3_999, { round: 'ceil' }))).toBe('00:04');
    // With tenths showing the digits are exact, so ceil floors.
    expect(clockText(clockParts(3_999, { round: 'ceil', showMilliseconds: true }))).toBe('00:03.9');
  });

  it('shows tenths with a dot and formats every digit for the locale', () => {
    expect(clockText(clockParts(12_345, { showMilliseconds: true }))).toBe('00:12.3');
    expect(clockText(clockParts(12_000, { locale: 'ar-EG' }))).toBe('٠٠:١٢');
  });

  it('puts the locale’s decimal separator before tenths', () => {
    expect(clockText(clockParts(12_345, { showMilliseconds: true, locale: 'de' }))).toBe('00:12,3');
    expect(clockParts(12_345, { showMilliseconds: true, locale: 'fr' })[2].separator).toBe(',');
    expect(decimalSeparator('en')).toBe('.');
    // A part without a separator reads as the defaults.
    expect(
      clockText([
        { unit: 'minutes', text: '01' },
        { unit: 'milliseconds', text: '2' },
      ]),
    ).toBe('01.2');
  });

  it('pads a repeated announcement so a live region reads it again', () => {
    expect(repeatableAnnouncement('', 'Done')).toBe('Done');
    expect(repeatableAnnouncement('Done', 'Done')).toBe('Done\u200B');
    expect(repeatableAnnouncement('Done\u200B', 'Done')).toBe('Done');
  });

  it('says an announcement is due when a multiple of the interval was reached or passed, either way', () => {
    // Counting up, one second at a time: due on the multiples only.
    expect([1, 2, 3, 4, 5, 6].map((s) => announcementDue(s - 1, s, 2))).toEqual([
      false,
      true,
      false,
      true,
      false,
      true,
    ]);
    // A late tick steps over the multiple: still due, once.
    expect(announcementDue(1, 3, 2)).toBe(true);
    expect(announcementDue(3, 4, 2)).toBe(true);
    expect(announcementDue(29, 95, 30)).toBe(true);
    // Counting down (a time left): due on reaching the multiple, not on leaving it.
    expect([9, 8, 7, 6].map((s) => announcementDue(s + 1, s, 2))).toEqual([
      false,
      true,
      false,
      true,
    ]);
    expect(announcementDue(9, 7, 2)).toBe(true);
    expect(announcementDue(1, 0, 5)).toBe(true);
    // No movement, or no interval: never.
    expect(announcementDue(4, 4, 2)).toBe(false);
    expect(announcementDue(1, 9, 0)).toBe(false);
    expect(announcementDue(1, 9, NaN)).toBe(false);
  });
});
