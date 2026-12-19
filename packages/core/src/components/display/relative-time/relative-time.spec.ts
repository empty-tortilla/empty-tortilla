import { vi } from 'vitest';
import { newSpecPage, SpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaRelativeTime } from './relative-time';
import { EmptyTortillaText } from '../text/text';

const NOW = new Date('2026-09-27T12:00:00Z');
const at = (ms: number) => new Date(NOW.getTime() - ms).toISOString();

async function mount(attrs = ''): Promise<SpecPage> {
  return newSpecPage({
    components: [EmptyTortillaRelativeTime, EmptyTortillaText],
    html: `<empty-tortilla-relative-time ${attrs}></empty-tortilla-relative-time>`,
  });
}
const time = (page: SpecPage) =>
  page.root!.querySelector<HTMLElement>('[data-empty-tortilla-component-name="relative-time"]')!;
const face = (page: SpecPage) =>
  `${time(page).getAttribute('data-direction')}/${time(page).getAttribute('data-unit')}=${time(page).textContent}`;
const norm = (t: string | null | undefined) => (t ?? '').replace(/\s/g, ' ');

describe('empty-tortilla-relative-time', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders a <time> holding the instant, the absolute date as title, and the phrase in an empty-tortilla-text', async () => {
    const page = await mount(`datetime="${at(3 * 60_000 + 20_000)}"`);
    const t = time(page);
    expect(t.tagName.toLowerCase()).toBe('time');
    expect(t.getAttribute('datetime')).toBe(at(3 * 60_000 + 20_000));
    expect(t.getAttribute('title')).toMatch(/Sep 27, 2026/);
    const text = t.querySelector('[data-part="text"]')!;
    expect(text.tagName.toLowerCase()).toBe('empty-tortilla-text');
    const span = text.querySelector('[data-empty-tortilla-component-name="text"]')!;
    expect(span.tagName.toLowerCase()).toBe('span');
    expect(span.getAttribute('data-variant')).toBe('caption');
    expect(span.textContent).toBe('3 minutes ago');
    expect(face(page)).toBe('past/minute=3 minutes ago');
  });

  it('picks the largest unit the distance reaches and rounds the count, in both directions', async () => {
    expect(face(await mount(`datetime="${at(30_000)}"`))).toBe('past/second=30 seconds ago');
    expect(face(await mount(`datetime="${at(89_000)}"`))).toBe('past/minute=1 minute ago');
    expect(face(await mount(`datetime="${at(90_000)}"`))).toBe('past/minute=2 minutes ago');
    // 1 h 50 min is nearer two hours than one.
    expect(face(await mount(`datetime="${at(110 * 60_000)}"`))).toBe('past/hour=2 hours ago');
    // A count that rounds up to a whole larger unit reads as that unit.
    expect(face(await mount(`datetime="${at(59_600)}"`))).toBe('past/minute=1 minute ago');
    expect(face(await mount(`datetime="${at(23.6 * 3_600_000)}"`))).toBe('past/day=yesterday');
    expect(face(await mount(`datetime="${at(26 * 3_600_000)}"`))).toBe('past/day=yesterday');
    expect(face(await mount(`datetime="${at(-26 * 3_600_000)}"`))).toBe('future/day=tomorrow');
    expect(face(await mount(`datetime="${at(-3 * 60_000)}"`))).toBe('future/minute=in 3 minutes');
    expect(face(await mount(`datetime="${at(-3 * 86_400_000)}"`))).toBe('future/day=in 3 days');
    expect(face(await mount(`datetime="${at(200)}"`))).toBe('now/second=now');
  });

  it('numeric="always" keeps the number; unitStyle shortens the unit', async () => {
    expect(face(await mount(`datetime="${at(26 * 3_600_000)}" numeric="always"`))).toBe(
      'past/day=1 day ago',
    );
    expect(face(await mount(`datetime="${at(3 * 60_000)}" unit-style="narrow"`))).toBe(
      'past/minute=3m ago',
    );
  });

  it('formats the phrase and the absolute date for the locale', async () => {
    expect(face(await mount(`datetime="${at(3 * 60_000)}" locale="de-DE"`))).toBe(
      'past/minute=vor 3 Minuten',
    );
    expect(face(await mount(`datetime="${at(-2 * 3_600_000)}" locale="de-DE"`))).toBe(
      'future/hour=in 2 Stunden',
    );
    const ar = await mount(`datetime="${at(3 * 60_000)}" locale="ar-EG"`);
    expect(norm(time(ar).textContent)).toBe('قبل ٣ دقائق');
    const abs = await mount(`datetime="2026-09-01T10:00:00Z" locale="de-DE"`);
    expect(face(abs)).toBe('absolute/absolute=01.09.2026');
    expect(time(abs).getAttribute('title')).toMatch(/01\.09\.2026/);
  });

  it('switches to the absolute date past absoluteAfter, with absoluteFormat', async () => {
    const week = await mount(`datetime="2026-09-01T10:00:00Z"`);
    expect(face(week)).toBe('absolute/absolute=Sep 1, 2026');
    const soon = await mount(`absolute-after="60" datetime="${at(5 * 60_000)}"`);
    expect(time(soon).getAttribute('data-unit')).toBe('absolute');
    const styled = await mount(`datetime="2026-09-01T10:00:00Z"`);
    (styled.root as any).absoluteFormat = { month: 'long', day: 'numeric' };
    await styled.waitForChanges();
    expect(time(styled).textContent).toBe('September 1');
    // Ahead of `absoluteAfter` too: a date far in the future is a date, not "in 3 months".
    expect(face(await mount(`datetime="2026-12-25T00:00:00Z"`))).toBe(
      'absolute/absolute=Dec 25, 2026',
    );
  });

  it('tick (the default): wakes exactly when the phrase changes and emits emptyTortillaRelativeTimeChange each time', async () => {
    const page = await mount(`datetime="${at(58_000)}"`);
    const change = vi.fn();
    page.root!.addEventListener('emptyTortillaRelativeTimeChange', change);
    expect(face(page)).toBe('past/second=58 seconds ago');
    vi.advanceTimersByTime(1100);
    await page.waitForChanges();
    expect(face(page)).toBe('past/second=59 seconds ago');
    expect(change).toHaveBeenCalledTimes(1);
    expect(change.mock.calls[0][0].detail).toMatchObject({
      text: '59 seconds ago',
      unit: 'second',
      value: -59,
      direction: 'past',
    });
    vi.advanceTimersByTime(1100);
    await page.waitForChanges();
    expect(face(page)).toBe('past/minute=1 minute ago');
    // "1 minute ago" holds until 90 s; the next wake is that boundary, not a fixed period.
    vi.advanceTimersByTime(28_000);
    await page.waitForChanges();
    expect(face(page)).toBe('past/minute=1 minute ago');
    expect(change).toHaveBeenCalledTimes(2);
    vi.advanceTimersByTime(2500);
    await page.waitForChanges();
    expect(face(page)).toBe('past/minute=2 minutes ago');
    expect(change).toHaveBeenCalledTimes(3);
  });

  it('a future instant counts down through "now" into the past', async () => {
    const page = await mount(`datetime="${at(-2000)}"`);
    expect(face(page)).toBe('future/second=in 2 seconds');
    vi.advanceTimersByTime(2100);
    await page.waitForChanges();
    expect(face(page)).toBe('now/second=now');
    vi.advanceTimersByTime(1600);
    await page.waitForChanges();
    expect(face(page)).toBe('past/second=2 seconds ago');
  });

  it('tick="false" freezes the face; refresh() recomputes it; a datetime change recomputes too', async () => {
    const page = await mount(`datetime="${at(30_000)}" tick="false"`);
    expect(face(page)).toBe('past/second=30 seconds ago');
    vi.advanceTimersByTime(20_000);
    await page.waitForChanges();
    expect(face(page)).toBe('past/second=30 seconds ago');
    await (page.root as any).refresh();
    await page.waitForChanges();
    expect(face(page)).toBe('past/second=50 seconds ago');
    (page.root as any).datetime = at(2 * 3_600_000);
    await page.waitForChanges();
    expect(face(page)).toBe('past/hour=2 hours ago');
    expect(time(page).getAttribute('datetime')).toBe(at(2 * 3_600_000));
  });

  it('turning tick off freezes the face; back on, it catches up and ticks again', async () => {
    const page = await mount(`datetime="${at(30_000)}"`);
    const el = page.root as HTMLElement & { tick: boolean };
    el.tick = false;
    await page.waitForChanges();
    vi.advanceTimersByTime(10_000);
    await page.waitForChanges();
    expect(face(page)).toBe('past/second=30 seconds ago');
    el.tick = true;
    await page.waitForChanges();
    expect(face(page)).toBe('past/second=40 seconds ago');
    vi.advanceTimersByTime(1_100);
    await page.waitForChanges();
    expect(face(page)).toBe('past/second=41 seconds ago');
  });

  it('labels override the words per locale, in the plural form the locale picks, both directions', async () => {
    const labels = {
      en: { past: '{time} back', units: { minute: { one: 'min', other: 'mins' } } },
      ar: {
        units: { day: { one: 'يوم', two: 'يومان', few: '{count} أيام', other: '{count} يومًا' } },
      },
    };
    const page = await mount(`datetime="${at(3 * 60_000)}"`);
    (page.root as any).labels = labels;
    await page.waitForChanges();
    expect(face(page)).toBe('past/minute=3 mins back');
    (page.root as any).datetime = at(-60_000);
    await page.waitForChanges();
    expect(face(page)).toBe('future/minute=in 1 min');
    // An entry with a template is numeric throughout: its unit words come from Intl, the idiom goes.
    (page.root as any).datetime = at(26 * 3_600_000);
    await page.waitForChanges();
    expect(face(page)).toBe('past/day=1 day back');
    // Dual form, number placed by {count}, in the locale's digits; the entry has no `future`
    // template, so the English default wraps it.
    const ar = await mount(`datetime="${at(-2 * 86_400_000)}" locale="ar-EG"`);
    (ar.root as any).labels = labels;
    await ar.waitForChanges();
    expect(norm(time(ar).textContent)).toBe('in ٢ يومان');
    // An entry that names only some units keeps Intl's phrase for the others, idiom included.
    (ar.root as any).datetime = at(3 * 60_000);
    await ar.waitForChanges();
    expect(norm(time(ar).textContent)).toBe('قبل ٣ دقائق');
    // A locale with no entry keeps Intl throughout.
    const fr = await mount(`datetime="${at(3 * 60_000)}" locale="fr"`);
    (fr.root as any).labels = labels;
    await fr.waitForChanges();
    expect(face(fr)).toBe('past/minute=il y a 3 minutes');
  });

  it('takes the words for the selected unitStyle, falling to Intl at a length the entry does not name', async () => {
    const labels = {
      en: {
        past: { long: '{time} back', short: '{time} bk' },
        units: {
          minute: {
            long: { one: 'minute', other: 'minutes' },
            short: { one: 'min', other: 'mins' },
          },
        },
      },
    };
    const page = await mount(`datetime="${at(3 * 60_000)}"`);
    (page.root as any).labels = labels;
    await page.waitForChanges();
    expect(face(page)).toBe('past/minute=3 minutes back');
    (page.root as any).unitStyle = 'short';
    await page.waitForChanges();
    expect(face(page)).toBe('past/minute=3 mins bk');
    // Narrow: neither the template nor the words are named — Intl's own narrow phrase.
    (page.root as any).unitStyle = 'narrow';
    await page.waitForChanges();
    expect(face(page)).toBe('past/minute=3m ago');
  });

  it('reads labels from a JSON host attribute', async () => {
    const page = await mount(
      `datetime="${at(3 * 60_000)}" labels='{"en":{"past":"{time} earlier"}}'`,
    );
    expect(face(page)).toBe('past/minute=3 minutes earlier');
  });

  it('reads absoluteFormat from a JSON attribute', async () => {
    const page = await mount(
      `datetime="2026-09-01T10:00:00Z" absolute-format='{"month":"long","day":"numeric"}'`,
    );
    expect(time(page).textContent).toBe('September 1');
  });

  it('reads a date-only datetime as local midnight, not UTC midnight', async () => {
    vi.setSystemTime(new Date(2026, 8, 27, 18, 0));
    const page = await mount(`datetime="2026-09-27" numeric="always"`);
    // Local midnight was 18 hours ago, wherever the test runs.
    expect(norm(time(page).textContent)).toBe('18 hours ago');
  });

  it('speaks the page language when locale is unset', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaRelativeTime, EmptyTortillaText],
      html: `<div lang="fr"><empty-tortilla-relative-time datetime="${at(3 * 60_000)}"></empty-tortilla-relative-time></div>`,
    });
    expect(norm(page.body.querySelector('time')!.textContent)).toBe('il y a 3 minutes');
  });

  it('fires no change for the first face', async () => {
    const change = vi.fn();
    const page = await newSpecPage({
      components: [EmptyTortillaRelativeTime, EmptyTortillaText],
      html: '<div></div>',
    });
    page.doc.addEventListener('emptyTortillaRelativeTimeChange', change);
    page.body.innerHTML = `<empty-tortilla-relative-time datetime="${at(3 * 60_000)}"></empty-tortilla-relative-time>`;
    await page.waitForChanges();
    expect(change).not.toHaveBeenCalled();
  });

  it('renders nothing readable for a missing or unparseable instant', async () => {
    const page = await mount(`datetime="not a date"`);
    expect(time(page).textContent).toBe('');
    expect(time(page).getAttribute('title')).toBeNull();
  });

  it('applies class props', async () => {
    const page = await mount(`datetime="${at(30_000)}" outer-class="o" text-class="t"`);
    expect(time(page).classList.contains('o')).toBe(true);
    expect(
      time(page)
        .querySelector('[data-empty-tortilla-component-name="text"]')!
        .classList.contains('t'),
    ).toBe(true);
  });

  it('passes axe', async () => {
    const page = await mount(`datetime="${at(90_000)}"`);
    vi.useRealTimers();
    expect(await axe(`<main><p>Saved ${page.root!.outerHTML}</p></main>`)).toHaveNoViolations();
  });
});
