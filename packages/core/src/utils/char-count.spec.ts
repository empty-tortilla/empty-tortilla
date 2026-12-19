import { countText, countUnits, countWords, overBy } from './char-count';

describe('char-count', () => {
  it('counts UTF-16 code units, the unit of maxlength', () => {
    expect(countUnits('')).toBe(0);
    expect(countUnits('hello')).toBe(5);
    // Six emoji outside the BMP are twelve units, as a native <textarea maxlength> sees them.
    expect(countUnits('😀😀😀😀😀😀')).toBe(12);
  });

  it('counts words as runs of non-space', () => {
    expect(countWords('  one two\nthree ')).toBe(3);
    expect(countWords('   ')).toBe(0);
  });

  it('is over a limit only past it, and never without one', () => {
    expect(overBy(11, 10)).toBe(1);
    expect(overBy(10, 10)).toBe(0);
    expect(overBy(50, undefined)).toBe(0);
    expect(overBy(50, 0)).toBe(0);
  });

  it('words the count with the templates and the locale digits', () => {
    expect(countText({ count: 3 })).toBe('3');
    expect(countText({ count: 3, limit: 10 })).toBe('3 / 10');
    expect(countText({ count: 12, limit: 10 })).toBe('2 over the limit');
    expect(
      countText({
        count: 12,
        limit: 10,
        countLabel: '{count} de {max}',
        overLimitLabel: '{over} a mais',
      }),
    ).toBe('2 a mais');
    expect(countText({ count: 3, limit: 10, countLabel: '{count} de {max}' })).toBe('3 de 10');
    expect(countText({ count: 7, limit: 10, locale: 'ar-EG' })).toBe('٧ / ١٠');
  });
  it('takes plural forms, as an object or as JSON (the HTML attribute)', () => {
    const over = { one: '{over} character too many', other: '{over} characters too many' };
    expect(countText({ count: 11, limit: 10, overLimitLabel: over })).toBe('1 character too many');
    expect(countText({ count: 13, limit: 10, overLimitLabel: JSON.stringify(over) })).toBe(
      '3 characters too many',
    );
    expect(
      countText({
        count: 1,
        limit: 10,
        countLabel: { one: '{count} sign of {max}', other: '{count} signs of {max}' },
      }),
    ).toBe('1 sign of 10');
  });
});
