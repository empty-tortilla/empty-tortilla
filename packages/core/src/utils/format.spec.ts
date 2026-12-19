import { fillTemplate, formatCount, pickPlural } from './format';

describe('fillTemplate', () => {
  it('fills known tokens and leaves unknown ones', () => {
    expect(fillTemplate('{a} of {b} {c}', { a: 1, b: 'two' })).toBe('1 of two {c}');
  });
});

describe('pickPlural', () => {
  const forms = {
    '=0': 'No results',
    one: '{count} result',
    few: '{count} wyniki',
    other: '{count} results',
  };

  it('takes the exact count first, then the locale’s category, then other', () => {
    expect(pickPlural(forms, 0, 'en')).toBe('No results');
    expect(pickPlural(forms, 1, 'en')).toBe('{count} result');
    expect(pickPlural(forms, 2, 'en')).toBe('{count} results');
    expect(pickPlural(forms, 3, 'pl')).toBe('{count} wyniki');
    expect(pickPlural({ other: 'x' }, 1, 'en')).toBe('x');
  });

  it('uses a string template for every count, and reads JSON forms from an attribute', () => {
    expect(pickPlural('{count} items', 1)).toBe('{count} items');
    expect(pickPlural('{"one":"un","other":"des"}', 1, 'fr')).toBe('un');
    expect(pickPlural('{"broken', 1)).toBe('{"broken');
    expect(pickPlural('{"one":"no other"}', 1)).toBe('{"one":"no other"}');
  });

  it('is empty for nothing usable', () => {
    expect(pickPlural(undefined, 1)).toBe('');
    expect(pickPlural({ one: 'x' } as never, 1)).toBe('');
  });
});

describe('formatCount', () => {
  it('fills {count} through Intl and other values as given', () => {
    expect(
      formatCount({ one: '{count} file in {dir}', other: '{count} files in {dir}' }, 1, 'en', {
        dir: 'docs',
      }),
    ).toBe('1 file in docs');
    expect(formatCount('{count} rows', 1234, 'de-DE')).toBe('1.234 rows');
  });
});
