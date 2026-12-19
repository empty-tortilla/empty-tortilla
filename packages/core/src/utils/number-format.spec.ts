import { formatBytes, formatNumber, toAsciiDigits } from './number-format';

describe('number-format', () => {
  it('formats through Intl with a locale and options, and falls back safely', () => {
    expect(formatNumber(1234.5, 'en')).toBe('1,234.5');
    expect(formatNumber(1234.5, 'de-DE')).toBe('1.234,5');
    expect(formatNumber(0.256, 'en', { style: 'percent' })).toBe('26%');
    expect(formatNumber(7, 'ar-EG')).toBe('٧');
    expect(formatNumber(1, undefined)).toBe('1');
    expect(formatNumber(1, 'en', { style: 'currency' } as Intl.NumberFormatOptions)).toBe('1');
    expect(formatNumber(NaN, 'en')).toBe('NaN');
  });

  it('formats byte counts with a unit in the locale', () => {
    expect(formatBytes(512, 'en')).toBe('512 bytes');
    expect(formatBytes(2048, 'en')).toBe('2 kB');
    expect(formatBytes(1.5 * 1024 * 1024, 'en')).toBe('1.5 MB');
    // Intl separates the unit with a no-break space in some locales.
    expect(formatBytes(3 * 1024 ** 3, 'de-DE').replace(/\s/g, ' ')).toBe('3 GB');
  });

  it("toAsciiDigits reads every script's digits back as ASCII and leaves the rest", () => {
    expect(toAsciiDigits('١٠‏/١١‏/٢٠٢٦')).toBe('10‏/11‏/2026');
    expect(toAsciiDigits('۱۰ نوامبر ۲۰۲۶')).toBe('10 نوامبر 2026');
    expect(toAsciiDigits('２０２６年')).toBe('2026年');
    expect(toAsciiDigits('१० नव॰ २०२६ 09')).toBe('10 नव॰ 2026 09');
    expect(toAsciiDigits(formatNumber(1234567, 'ar-EG', { useGrouping: false }))).toBe('1234567');
  });
});
