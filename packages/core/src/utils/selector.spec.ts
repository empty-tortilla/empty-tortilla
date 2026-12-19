import { quoteSelectorValue } from './selector';

describe('quoteSelectorValue', () => {
  it('wraps a plain value in double quotes', () => {
    expect(quoteSelectorValue('apple')).toBe('"apple"');
  });

  it('escapes the three characters that end or break a quoted string', () => {
    expect(quoteSelectorValue('a"b')).toBe('"a\\"b"');
    expect(quoteSelectorValue('a\\b')).toBe('"a\\\\b"');
    expect(quoteSelectorValue('a\nb')).toBe('"a\\a b"');
  });

  it('escapes the backslash before the quote, so an escaped quote stays escaped', () => {
    expect(quoteSelectorValue('\\"')).toBe('"\\\\\\""');
  });

  it('leaves every other character alone', () => {
    expect(quoteSelectorValue("it's [x] #1 > .y")).toBe(`"it's [x] #1 > .y"`);
    expect(quoteSelectorValue('')).toBe('""');
  });
});
