import { newSpecPage } from '@stencil/core/testing';
import { hourCycle, parseLocalDate, resolveLocale, toLocalISODate, weekInfo } from './locale';

describe('resolveLocale', () => {
  it('takes the prop, then the closest lang, then <html lang>', async () => {
    const page = await newSpecPage({
      components: [],
      html: '<section lang="fr-CA"><div lang=""><span id="in"></span></div></section><p id="out"></p>',
    });
    const inside = page.doc.getElementById('in')!;
    const outside = page.doc.getElementById('out')!;
    expect(resolveLocale(inside, 'de')).toBe('de');
    expect(resolveLocale(inside)).toBe('fr-CA');
    page.doc.documentElement.setAttribute('lang', 'es');
    expect(resolveLocale(outside)).toBe('es');
  });

  it('skips an invalid tag and canonicalises a valid one', async () => {
    const page = await newSpecPage({
      components: [],
      html: '<div lang="en-gb"><span id="a" lang="not a tag!"></span></div>',
    });
    expect(resolveLocale(page.doc.getElementById('a'))).toBe('en-GB');
    expect(resolveLocale(null, '  ')).toBeTruthy();
  });
});

describe('weekInfo', () => {
  it('starts the week where the locale does', () => {
    expect(weekInfo('en-US').firstDay).toBe(0);
    expect(weekInfo('de-DE').firstDay).toBe(1);
    expect(weekInfo('ar-EG').firstDay).toBe(6);
  });

  it('falls back to the CLDR table where the engine has no week info', () => {
    const Locale = (Intl as any).Locale;
    const proto = Locale.prototype;
    const saved = Object.getOwnPropertyDescriptor(proto, 'getWeekInfo');
    const savedProp = Object.getOwnPropertyDescriptor(proto, 'weekInfo');
    Object.defineProperty(proto, 'getWeekInfo', { value: undefined, configurable: true });
    Object.defineProperty(proto, 'weekInfo', { value: undefined, configurable: true });
    try {
      expect(weekInfo('en-US')).toEqual({ firstDay: 0, weekend: [6, 0], minimalDays: 1 });
      expect(weekInfo('fr-FR')).toEqual({ firstDay: 1, weekend: [6, 0], minimalDays: 4 });
      expect(weekInfo('ar-SA')).toEqual({ firstDay: 0, weekend: [5, 6], minimalDays: 1 });
      expect(weekInfo('fa-IR').firstDay).toBe(6);
      expect(weekInfo('x-invalid-!!').firstDay).toBe(1);
    } finally {
      if (saved) Object.defineProperty(proto, 'getWeekInfo', saved);
      else delete proto.getWeekInfo;
      if (savedProp) Object.defineProperty(proto, 'weekInfo', savedProp);
      else delete proto.weekInfo;
    }
  });
});

describe('hourCycle', () => {
  it('is 12 where the locale uses AM/PM and 24 elsewhere', () => {
    expect(hourCycle('en-US')).toBe(12);
    expect(hourCycle('de-DE')).toBe(24);
    expect(hourCycle('not a tag!')).toBe(24);
  });
});

describe('parseLocalDate', () => {
  it('reads a date-only string as local midnight, not UTC', () => {
    const d = parseLocalDate('2026-03-15')!;
    expect([d.getFullYear(), d.getMonth(), d.getDate(), d.getHours()]).toEqual([2026, 2, 15, 0]);
    expect(toLocalISODate(d)).toBe('2026-03-15');
  });

  it('keeps two-digit years and refuses impossible dates', () => {
    expect(parseLocalDate('0026-01-02')!.getFullYear()).toBe(26);
    expect(parseLocalDate('2026-02-30')).toBeNull();
    expect(parseLocalDate('2026-13-01')).toBeNull();
  });

  it('reads a date-time as written, and nothing else', () => {
    expect(parseLocalDate('2026-03-15T10:30:00Z')!.toISOString()).toBe('2026-03-15T10:30:00.000Z');
    expect(parseLocalDate('15/03/2026')).toBeNull();
    expect(parseLocalDate('')).toBeNull();
    expect(parseLocalDate(null)).toBeNull();
    expect(parseLocalDate(Number.NaN)).toBeNull();
    expect(parseLocalDate(0)!.getTime()).toBe(0);
    expect(parseLocalDate(new Date('x'))).toBeNull();
    const d = new Date(2026, 0, 1);
    expect(parseLocalDate(d)).not.toBe(d);
  });
});

describe('resolveLocale fallbacks', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('crosses a shadow root to its host’s lang', async () => {
    const page = await newSpecPage({ components: [], html: '<div lang="it" id="host"></div>' });
    const host = page.doc.getElementById('host')!;
    const root = host.attachShadow({ mode: 'open' });
    const inner = page.doc.createElement('span');
    root.appendChild(inner);
    expect(resolveLocale(inner)).toBe('it');
  });

  it('then the browser language, then en', async () => {
    const page = await newSpecPage({ components: [], html: '<p id="p"></p>' });
    page.doc.documentElement.removeAttribute('lang');
    const p = page.doc.getElementById('p');
    vi.stubGlobal('navigator', { language: 'pt-BR' });
    expect(resolveLocale(p)).toBe('pt-BR');
    vi.stubGlobal('navigator', { language: '' });
    expect(resolveLocale(p)).toBe('en');
    vi.stubGlobal('navigator', undefined);
    vi.stubGlobal('document', undefined);
    expect(resolveLocale(null)).toBe('en');
  });
});

describe('weekInfo from the engine', () => {
  it('maps Intl’s Monday-1…Sunday-7 numbering to 0–6, with defaults for missing fields', () => {
    const Locale = (Intl as any).Locale;
    const proto = Locale.prototype;
    const saved = Object.getOwnPropertyDescriptor(proto, 'getWeekInfo');
    Object.defineProperty(proto, 'getWeekInfo', {
      value: () => ({ firstDay: 7 }),
      configurable: true,
    });
    try {
      expect(weekInfo('en-US')).toEqual({ firstDay: 0, weekend: [6, 0], minimalDays: 1 });
    } finally {
      if (saved) Object.defineProperty(proto, 'getWeekInfo', saved);
      else delete proto.getWeekInfo;
    }
  });

  it('uses the table’s other week shapes where the engine has none', () => {
    const Locale = (Intl as any).Locale;
    const proto = Locale.prototype;
    const saved = Object.getOwnPropertyDescriptor(proto, 'getWeekInfo');
    const savedProp = Object.getOwnPropertyDescriptor(proto, 'weekInfo');
    Object.defineProperty(proto, 'getWeekInfo', { value: undefined, configurable: true });
    Object.defineProperty(proto, 'weekInfo', { value: undefined, configurable: true });
    try {
      expect(weekInfo('ps-AF').weekend).toEqual([4, 5]);
      expect(weekInfo('fa-IR').weekend).toEqual([5]);
      expect(weekInfo('hi-IN').weekend).toEqual([0]);
      expect(weekInfo('dv-MV').firstDay).toBe(5);
      // a tag with no region of its own is maximised to its likely one
      expect(weekInfo('ja').firstDay).toBe(0);
    } finally {
      if (saved) Object.defineProperty(proto, 'getWeekInfo', saved);
      else delete proto.getWeekInfo;
      if (savedProp) Object.defineProperty(proto, 'weekInfo', savedProp);
      else delete proto.weekInfo;
    }
  });
});

describe('hourCycle edges', () => {
  it('reads hour12 where the engine reports no hourCycle, and is 24 for a bad tag', () => {
    const spy = vi
      .spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions')
      .mockReturnValue({ hour12: true } as Intl.ResolvedDateTimeFormatOptions);
    try {
      expect(hourCycle('en-AU')).toBe(12);
    } finally {
      spy.mockRestore();
    }
    expect(hourCycle('not a tag!')).toBe(24);
  });
});

describe('parseLocalDate edges', () => {
  it('copies a Date, takes a finite timestamp and refuses the rest', () => {
    const d = new Date(2026, 2, 15);
    const copy = parseLocalDate(d)!;
    expect(copy).not.toBe(d);
    expect(copy.getTime()).toBe(d.getTime());
    expect(parseLocalDate(new Date(NaN))).toBeNull();
    expect(parseLocalDate(0)!.getTime()).toBe(0);
    expect(parseLocalDate(Infinity)).toBeNull();
    expect(parseLocalDate(null)).toBeNull();
    expect(parseLocalDate('')).toBeNull();
    expect(parseLocalDate('2026-13-45T10:00')).toBeNull();
  });

  it('keeps a year under 100 as written', () => {
    expect(toLocalISODate(parseLocalDate('0099-01-02')!)).toBe('0099-01-02');
  });
});
