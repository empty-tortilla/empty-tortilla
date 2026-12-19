import {
  clearIntlCache,
  collator,
  dateTimeFormatter,
  intlLocale,
  numberFormatter,
  pluralRules,
} from './intl';

describe('intl cache', () => {
  beforeEach(() => clearIntlCache());

  it('returns one instance per locale and options', () => {
    const a = numberFormatter('de-DE', { maximumFractionDigits: 1 });
    expect(numberFormatter('de-DE', { maximumFractionDigits: 1 })).toBe(a);
    expect(numberFormatter('de-DE', { maximumFractionDigits: 2 })).not.toBe(a);
    expect(numberFormatter('fr-FR', { maximumFractionDigits: 1 })).not.toBe(a);
    expect(a.format(1234.56)).toBe('1.234,6');
  });

  it('caches dates, plural rules and collators separately', () => {
    const d = dateTimeFormatter('en-GB', { day: 'numeric' });
    expect(dateTimeFormatter('en-GB', { day: 'numeric' })).toBe(d);
    expect(pluralRules('en').select(1)).toBe('one');
    expect(pluralRules('pl').select(3)).toBe('few');
    expect(pluralRules('en')).toBe(pluralRules('en'));
    expect(collator('en', { numeric: true }).compare('a2', 'a10')).toBeLessThan(0);
    expect(collator('en')).toBe(collator('en'));
  });

  it('treats an empty locale as the default and throws on a bad one, caching nothing', () => {
    expect(numberFormatter('')).toBe(numberFormatter(undefined));
    expect(() => numberFormatter('en', { style: 'currency' })).toThrow();
    expect(() => numberFormatter('en', { style: 'currency' })).toThrow();
  });
});

describe('intl cache limits and gaps', () => {
  beforeEach(() => clearIntlCache());
  afterEach(() => vi.unstubAllGlobals());

  it('starts again past 500 entries rather than growing without bound', () => {
    const first = numberFormatter('en', { minimumIntegerDigits: 1 });
    // 500 distinct option sets after the first
    for (let i = 0; i < 500; i++)
      numberFormatter('en', {
        maximumFractionDigits: i % 21,
        minimumIntegerDigits: 1 + (Math.floor(i / 21) % 21),
        useGrouping: i >= 441,
      });
    // the cache was cleared on the way: the first entry is built again
    expect(numberFormatter('en', { minimumIntegerDigits: 1 })).not.toBe(first);
  });

  it('keys options by value, so an equal options object hits the cache', () => {
    const a = dateTimeFormatter('en', { month: 'long', year: 'numeric' });
    expect(dateTimeFormatter('en', { month: 'long', year: 'numeric' })).toBe(a);
    expect(dateTimeFormatter('', { month: 'long', year: 'numeric' })).toBe(
      dateTimeFormatter(undefined, { month: 'long', year: 'numeric' }),
    );
  });

  it('intlLocale builds a locale and throws on a bad tag or a missing Intl.Locale', () => {
    expect(intlLocale('en-GB').region).toBe('GB');
    expect(() => intlLocale('not a tag!')).toThrow();
    vi.stubGlobal('Intl', { ...Intl, Locale: undefined });
    expect(() => intlLocale('en')).toThrow(TypeError);
  });

  it('pluralRules throws where the engine has no Intl.PluralRules, caching nothing', () => {
    vi.stubGlobal('Intl', { ...Intl, PluralRules: undefined });
    expect(() => pluralRules('en')).toThrow(TypeError);
    vi.unstubAllGlobals();
    expect(pluralRules('en').select(2)).toBe('other');
  });
});
