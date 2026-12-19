import {
  deadlineTemplate,
  durationParts,
  formatRelative,
  formatUnit,
  isoDuration,
  joinDurationParts,
  parseLabels,
  resolveLabels,
  type RelativeLabels,
} from './relative-format';

const norm = (t: string) => t.replace(/\s/g, ' ');

const LABELS: RelativeLabels = {
  '*': { left: '{time} to go' },
  en: {
    past: '{time} back',
    units: { hour: { one: 'hr', other: 'hrs' }, minute: { one: 'min', other: 'mins' } },
  },
  fr: { units: { day: { one: 'jour', other: 'jours' } } },
  ar: { units: { day: { one: 'يوم', two: 'يومان', few: '{count} أيام', other: '{count} يومًا' } } },
  pl: { units: { hour: { one: 'godzina', few: 'godziny', many: 'godzin', other: 'godziny' } } },
};

describe('relative-format', () => {
  it('resolves a locale entry by exact tag, then language, then *, merged', () => {
    expect(resolveLabels(LABELS, 'fr-CA')).toMatchObject({
      left: '{time} to go',
      units: { day: { one: 'jour', other: 'jours' } },
    });
    expect(resolveLabels(LABELS, 'en-GB')?.past).toBe('{time} back');
    expect(resolveLabels(LABELS, 'ja')).toEqual({ left: '{time} to go', units: {} });
    expect(resolveLabels({ fr: {} }, 'ja')).toBeUndefined();
    expect(resolveLabels(undefined, 'fr')).toBeUndefined();
  });

  it('resolves each length on its own: the selected length per locale, else Intl for that length', () => {
    const styled: RelativeLabels = {
      '*': { left: { long: '{time} remaining', short: '{time} left', narrow: '{time}' } },
      en: {
        past: '{time} back',
        units: {
          minute: {
            long: { one: 'minute', other: 'minutes' },
            short: { one: 'min', other: 'mins' },
          },
          hour: { one: 'hour', other: 'hours' },
        },
      },
      'en-GB': { units: { minute: { narrow: { one: 'm', other: 'm' } } } },
      fr: { units: { minute: { long: { one: 'minute', other: 'minutes' } } } },
    };
    // long: the flat hour words count as long; the styled minute words give their long form.
    expect(resolveLabels(styled, 'en')).toEqual({
      past: '{time} back',
      left: '{time} remaining',
      units: { minute: { one: 'minute', other: 'minutes' }, hour: { one: 'hour', other: 'hours' } },
    });
    // short: a plain-string template serves every length; the flat hour words do not.
    expect(resolveLabels(styled, 'en', 'short')).toEqual({
      past: '{time} back',
      left: '{time} left',
      units: { minute: { one: 'min', other: 'mins' } },
    });
    // narrow: en-GB names it, en does not; nothing substitutes another length.
    expect(resolveLabels(styled, 'en-GB', 'narrow')).toEqual({
      past: '{time} back',
      left: '{time}',
      units: { minute: { one: 'm', other: 'm' } },
    });
    expect(resolveLabels(styled, 'en', 'narrow')).toEqual({
      past: '{time} back',
      left: '{time}',
      units: {},
    });
    // The words the entry names apply at their length; the other lengths are Intl's own.
    const enShort = resolveLabels(styled, 'en', 'short');
    expect(formatUnit(3, 'minute', 'en', enShort, 'short')).toBe('3 mins');
    expect(norm(formatUnit(3, 'hour', 'en', enShort, 'short'))).toBe('3 hr');
    const frShort = resolveLabels(styled, 'fr', 'short');
    expect(norm(formatUnit(3, 'minute', 'fr', frShort, 'short'))).toBe('3 min');
    expect(formatUnit(3, 'minute', 'fr', resolveLabels(styled, 'fr'))).toBe('3 minutes');
    expect(deadlineTemplate('left', resolveLabels(styled, 'de', 'narrow'))).toEqual({
      before: '',
      after: '',
    });
    expect(deadlineTemplate('left', resolveLabels(styled, 'de', 'long'))).toEqual({
      before: '',
      after: ' remaining',
    });
    // A JSON attribute carries the styled shape too.
    expect(parseLabels(JSON.stringify(styled))).toEqual(styled);
  });

  it('parses the labels prop from an object or a JSON attribute', () => {
    expect(parseLabels(LABELS)).toBe(LABELS);
    expect(parseLabels('{"fr":{"now":"maintenant"}}')).toEqual({ fr: { now: 'maintenant' } });
    expect(parseLabels('not json')).toBeUndefined();
    expect(parseLabels('')).toBeUndefined();
  });

  it('formats a counted unit from the override in the plural form the locale picks', () => {
    const en = resolveLabels(LABELS, 'en');
    expect(formatUnit(1, 'hour', 'en', en)).toBe('1 hr');
    expect(formatUnit(3, 'hour', 'en', en)).toBe('3 hrs');
    // Dual and paucal forms, with a `{count}` placeholder where the number sits.
    const ar = resolveLabels(LABELS, 'ar-EG');
    expect(norm(formatUnit(1, 'day', 'ar-EG', ar))).toBe('١ يوم');
    expect(norm(formatUnit(2, 'day', 'ar-EG', ar))).toBe('٢ يومان');
    expect(norm(formatUnit(5, 'day', 'ar-EG', ar))).toBe('٥ أيام');
    expect(norm(formatUnit(15, 'day', 'ar-EG', ar))).toBe('١٥ يومًا');
    const pl = resolveLabels(LABELS, 'pl');
    expect(formatUnit(1, 'hour', 'pl', pl)).toBe('1 godzina');
    expect(formatUnit(3, 'hour', 'pl', pl)).toBe('3 godziny');
    expect(formatUnit(5, 'hour', 'pl', pl)).toBe('5 godzin');
  });

  it('falls back to Intl unit words for a unit the locale entry does not override', () => {
    const fr = resolveLabels(LABELS, 'fr');
    expect(norm(formatUnit(35, 'day', 'fr', fr))).toBe('35 jours');
    expect(norm(formatUnit(3, 'hour', 'fr', fr))).toBe('3 heures');
    expect(norm(formatUnit(3, 'hour', 'fr', fr, 'short'))).toBe('3 h');
    expect(norm(formatUnit(2, 'minute', 'de-DE'))).toBe('2 Minuten');
  });

  it('formats a relative phrase: Intl by default, the templates and words when overridden', () => {
    expect(formatRelative(-3, 'minute', 'en')).toBe('3 minutes ago');
    expect(formatRelative(-1, 'day', 'en')).toBe('yesterday');
    expect(formatRelative(-1, 'day', 'en', undefined, { numeric: 'always' })).toBe('1 day ago');
    expect(formatRelative(2, 'hour', 'fr')).toBe('dans 2 heures');
    expect(formatRelative(0, 'second', 'en')).toBe('now');
    const en = resolveLabels(LABELS, 'en');
    expect(formatRelative(-3, 'hour', 'en', en)).toBe('3 hrs back');
    expect(formatRelative(3, 'hour', 'en', en)).toBe('in 3 hrs');
    expect(formatRelative(0, 'second', 'en', { now: 'just now' })).toBe('just now');
    // A locale whose entry overrides nothing relative keeps Intl's phrase.
    const fr = resolveLabels(LABELS, 'fr');
    expect(formatRelative(-3, 'minute', 'fr', fr)).toBe('il y a 3 minutes');
    // A unit the entry overrides takes the templates — English defaults when the entry has none.
    expect(norm(formatRelative(-3, 'day', 'fr', fr))).toBe('3 jours ago');
  });

  it('splits a duration into its largest non-zero units, two by default', () => {
    const texts = (ms: number, o?: Parameters<typeof durationParts>[1]) =>
      durationParts(ms, o, 'en').map((p) => p.text);
    expect(texts(30_000)).toEqual(['30 seconds']);
    expect(texts(80_000)).toEqual(['1 minute', '20 seconds']);
    expect(texts(35 * 86_400_000)).toEqual(['35 days']);
    expect(texts(35 * 86_400_000 + 4 * 3_600_000 + 5000)).toEqual(['35 days', '4 hours']);
    expect(texts(35 * 86_400_000 + 5000, { maxUnits: 1 })).toEqual(['35 days']);
    expect(texts(35 * 86_400_000, { largest: 'month' })).toEqual(['1 month', '5 days']);
    expect(texts(400 * 86_400_000, { largest: 'year' })).toEqual(['1 year', '1 month']);
    // A zero unit ends the run: "3 hours", not "3 hours, 20 seconds" (weeks alone are skipped).
    expect(texts(3 * 3_600_000 + 20_000, { maxUnits: 3 })).toEqual(['3 hours']);
    expect(texts(3 * 3_600_000 + 5 * 60_000 + 20_000, { maxUnits: 3 })).toEqual([
      '3 hours',
      '5 minutes',
      '20 seconds',
    ]);
    expect(texts(0)).toEqual(['0 seconds']);
    expect(texts(45_000, { smallest: 'minute' })).toEqual(['0 minutes']);
    expect(durationParts(80_000, {}, 'en')[0]).toEqual({
      unit: 'minute',
      count: 1,
      text: '1 minute',
    });
  });

  it('joins duration parts as the locale lists units, keeping the separators as literals', () => {
    expect(joinDurationParts(['1 minute', '20 seconds'], 'en')).toEqual([
      { type: 'element', value: '1 minute' },
      { type: 'literal', value: ', ' },
      { type: 'element', value: '20 seconds' },
    ]);
    expect(joinDurationParts(['35 days'], 'en')).toEqual([{ type: 'element', value: '35 days' }]);
  });

  it('splits the deadline templates around {time}', () => {
    expect(deadlineTemplate('left')).toEqual({ before: '', after: ' left' });
    expect(deadlineTemplate('overdue')).toEqual({ before: '', after: ' overdue' });
    expect(deadlineTemplate('left', { left: 'Encore {time}' })).toEqual({
      before: 'Encore ',
      after: '',
    });
    expect(deadlineTemplate('left', { left: 'Deadline' })).toEqual({
      before: 'Deadline',
      after: '',
    });
  });

  it('writes an ISO 8601 duration', () => {
    expect(isoDuration(90_000)).toBe('PT1M30S');
    expect(isoDuration(3_723_000)).toBe('PT1H2M3S');
    expect(isoDuration(35 * 86_400_000 + 4 * 3_600_000)).toBe('P35DT4H');
    expect(isoDuration(0)).toBe('PT0S');
    expect(isoDuration(-5000)).toBe('PT0S');
  });
});
