import { toAsciiDigits } from './digits';

describe('toAsciiDigits', () => {
  it('maps the decimal digits of other numbering systems to 0-9', () => {
    // Arabic-Indic, Persian (extended Arabic-Indic), Devanagari, Bengali, Thai, fullwidth.
    expect(toAsciiDigits('١٢٣')).toBe('123');
    expect(toAsciiDigits('۴۵۰')).toBe('450');
    expect(toAsciiDigits('१२')).toBe('12');
    expect(toAsciiDigits('৯')).toBe('9');
    expect(toAsciiDigits('๑๐')).toBe('10');
    expect(toAsciiDigits('７')).toBe('7');
    // Everything else is left alone, one character for one, so caret offsets still hold.
    expect(toAsciiDigits('(٥٥) a-1٫2')).toBe('(55) a-1٫2');
    expect(toAsciiDigits('')).toBe('');
    // Not a decimal digit: superscripts, Roman numerals, the mathematical digit block.
    expect(toAsciiDigits('²Ⅰ𝟎')).toBe('²Ⅰ𝟎');
  });
});
