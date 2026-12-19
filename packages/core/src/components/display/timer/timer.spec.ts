import { vi } from 'vitest';
import { newSpecPage, SpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaTimer } from './timer';

async function mount(attrs = ''): Promise<SpecPage> {
  return newSpecPage({
    components: [EmptyTortillaTimer],
    html: `<empty-tortilla-timer ${attrs}></empty-tortilla-timer>`,
  });
}

const outer = (page: SpecPage) =>
  page.root!.querySelector<HTMLElement>('[data-empty-tortilla-component-name="timer"]')!;
const face = (page: SpecPage) => page.root!.querySelector<HTMLElement>('[data-part="display"]')!;
const units = (page: SpecPage) =>
  Array.from(page.root!.querySelectorAll('[data-part="unit"]')).map(
    (u) => `${u.getAttribute('data-unit')}=${u.textContent}`,
  );
const text = (page: SpecPage) =>
  Array.from(face(page).querySelectorAll('[data-part="unit"], [data-part="separator"]'))
    .map((n) => n.textContent)
    .join('');

describe('empty-tortilla-timer', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(performance, 'now').mockImplementation(() => Date.now());
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('renders a countdown face at rest: minutes and seconds, idle, with a machine duration', async () => {
    const page = await mount('duration="90000" label="Break"');
    expect(outer(page).getAttribute('data-state')).toBe('idle');
    expect(face(page).getAttribute('role')).toBe('timer');
    expect(face(page).getAttribute('aria-live')).toBe('off');
    expect(face(page).getAttribute('aria-label')).toBe('Break');
    expect(face(page).getAttribute('datetime')).toBe('PT1M30S');
    expect(units(page)).toEqual(['minutes=01', 'seconds=30']);
    expect(text(page)).toBe('01:30');
  });

  it('shows hours when there are any, or when asked; tenths when asked', async () => {
    const hours = await mount('duration="3723000"');
    expect(text(hours)).toBe('01:02:03');
    expect(face(hours).getAttribute('datetime')).toBe('PT1H2M3S');
    const forced = await mount('duration="5000" show-hours');
    expect(text(forced)).toBe('00:00:05');
    const tenths = await mount('duration="5500" show-milliseconds');
    expect(text(tenths)).toBe('00:05.5');
  });

  it('runs, ticks once a second with elapsed and remaining, and can be paused', async () => {
    const page = await mount('duration="10000"');
    const tick = vi.fn();
    const change = vi.fn();
    page.root!.addEventListener('emptyTortillaTimerTick', tick);
    page.root!.addEventListener('emptyTortillaTimerChange', change);
    (page.root as any).running = true;
    await page.waitForChanges();
    expect(outer(page).getAttribute('data-state')).toBe('running');
    expect(change.mock.calls[0][0].detail).toBe(true);
    vi.advanceTimersByTime(3000);
    await page.waitForChanges();
    expect(tick).toHaveBeenCalledTimes(3);
    expect(tick.mock.calls[2][0].detail).toEqual({ elapsed: 3000, remaining: 7000 });
    expect(text(page)).toBe('00:07');
    await (page.root as any).pause();
    await page.waitForChanges();
    expect(outer(page).getAttribute('data-state')).toBe('paused');
    vi.advanceTimersByTime(5000);
    await page.waitForChanges();
    expect(text(page)).toBe('00:07');
    expect(tick).toHaveBeenCalledTimes(3);
  });

  it('completes a countdown: stops, announces, sets running back to false', async () => {
    const page = await mount('duration="2000" complete-label="Done!" autostart');
    const complete = vi.fn();
    page.root!.addEventListener('emptyTortillaTimerComplete', complete);
    expect((page.root as any).running).toBe(true);
    vi.advanceTimersByTime(2000);
    await page.waitForChanges();
    expect(complete).toHaveBeenCalledTimes(1);
    expect((page.root as any).running).toBe(false);
    expect(outer(page).getAttribute('data-state')).toBe('complete');
    expect(text(page)).toBe('00:00');
    expect(page.root!.querySelector('[data-part="status"]')!.textContent).toBe('Done!');
  });

  it('announces the time every announceEvery seconds through the template', async () => {
    const page = await mount(
      'duration="60000" announce-every="2" announce-template="{time} left" autostart',
    );
    const status = () => page.root!.querySelector('[data-part="status"]')!.textContent;
    vi.advanceTimersByTime(1000);
    await page.waitForChanges();
    expect(status()).toBe('');
    vi.advanceTimersByTime(1000);
    await page.waitForChanges();
    expect(status()).toBe('00:58 left');
    vi.advanceTimersByTime(2000);
    await page.waitForChanges();
    expect(status()).toBe('00:56 left');
  });

  it('a tick that lands late announces on arrival instead of skipping the announcement it stepped over', async () => {
    const page = await mount(
      'duration="60000" announce-every="2" announce-template="{time} left" autostart',
    );
    const status = () => page.root!.querySelector('[data-part="status"]')!.textContent;
    vi.advanceTimersByTime(1000);
    await page.waitForChanges();
    expect(status()).toBe('');
    // A throttled tab: a second goes by with no tick, so the next one finds second 3, not 2.
    vi.setSystemTime(Date.now() + 1000);
    vi.advanceTimersByTime(1000);
    await page.waitForChanges();
    expect(status()).toBe('00:57 left');
    // …and the cadence carries on from the multiples, not from the late announcement.
    vi.advanceTimersByTime(1000);
    await page.waitForChanges();
    expect(status()).toBe('00:56 left');
    vi.advanceTimersByTime(1000);
    await page.waitForChanges();
    expect(status()).toBe('00:56 left');
  });

  it('re-speaks a phrase repeated verbatim: the live region text differs every time it is set', async () => {
    // A template without `{time}` says the same thing every second — padded so the DOM changes.
    const page = await mount(
      'duration="10000" autostart announce-every="1" announce-template="Still counting"',
    );
    const status = () => page.root!.querySelector('[data-part="status"]')!.textContent!;
    const seen: string[] = [];
    for (let i = 0; i < 3; i++) {
      vi.advanceTimersByTime(1000);
      await page.waitForChanges();
      seen.push(status());
    }
    expect(seen[0].replace(/\u200B/g, '')).toBe('Still counting');
    expect(seen[0].replace(/\u200B/g, '')).toBe(seen[1].replace(/\u200B/g, ''));
    expect(seen[0]).not.toBe(seen[1]);
    expect(seen[1]).not.toBe(seen[2]);
  });

  it('reset returns to the start and start() after completion restarts', async () => {
    const page = await mount('duration="3000" autostart');
    vi.advanceTimersByTime(1000);
    await page.waitForChanges();
    expect(text(page)).toBe('00:02');
    await (page.root as any).reset();
    await page.waitForChanges();
    expect(text(page)).toBe('00:03');
    expect(outer(page).getAttribute('data-state')).toBe('idle');
    expect((page.root as any).running).toBe(false);
    await (page.root as any).start();
    await page.waitForChanges();
    vi.advanceTimersByTime(3000);
    await page.waitForChanges();
    expect(outer(page).getAttribute('data-state')).toBe('complete');
    await (page.root as any).start();
    await page.waitForChanges();
    expect(outer(page).getAttribute('data-state')).toBe('running');
    expect(text(page)).toBe('00:03');
  });

  it('re-aligns its tick after a resume: the face changes when the time left reaches a second', async () => {
    const page = await mount('duration="3000" autostart');
    const complete = vi.fn();
    page.root!.addEventListener('emptyTortillaTimerComplete', complete);
    vi.advanceTimersByTime(900);
    await (page.root as any).pause();
    await page.waitForChanges();
    expect(text(page)).toBe('00:03');
    await (page.root as any).start();
    await page.waitForChanges();
    // 2.1 s left: the face reads 3 until 100 ms later, then 2 — not a second after the resume.
    vi.advanceTimersByTime(100);
    await page.waitForChanges();
    expect(text(page)).toBe('00:02');
    // And it completes when its 3 s of run time are up: 2.1 s after the resume.
    vi.advanceTimersByTime(1999);
    await page.waitForChanges();
    expect(complete).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    await page.waitForChanges();
    expect(complete).toHaveBeenCalledTimes(1);
  });

  it('a move re-aligns the tick too', async () => {
    const page = await mount('duration="5000" autostart');
    vi.advanceTimersByTime(1500);
    await page.waitForChanges();
    expect(text(page)).toBe('00:04');
    const host = page.root!;
    const parent = host.parentNode!;
    parent.removeChild(host);
    vi.advanceTimersByTime(5000);
    parent.appendChild(host);
    await page.waitForChanges();
    // Still 3.5 s left after the move: 00:04 for another 500 ms.
    vi.advanceTimersByTime(499);
    await page.waitForChanges();
    expect(text(page)).toBe('00:04');
    vi.advanceTimersByTime(1);
    await page.waitForChanges();
    expect(text(page)).toBe('00:03');
  });

  it('fires no change at load for autostart', async () => {
    const change = vi.fn();
    const page = await newSpecPage({ components: [EmptyTortillaTimer], html: '<div></div>' });
    page.doc.addEventListener('emptyTortillaTimerChange', change);
    page.body.innerHTML = '<empty-tortilla-timer duration="5000" autostart></empty-tortilla-timer>';
    await page.waitForChanges();
    const el = page.body.querySelector('empty-tortilla-timer') as any;
    expect(el.running).toBe(true);
    expect(change).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1000);
    await page.waitForChanges();
    expect(page.body.querySelector('[data-part="unit"][data-unit="seconds"]')!.textContent).toBe(
      '04',
    );
  });

  it('speaks the page language when locale is unset, tenths with its decimal separator', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaTimer],
      html: '<div lang="de"><empty-tortilla-timer duration="5500" show-milliseconds></empty-tortilla-timer></div>',
    });
    const el = page.body.querySelector('empty-tortilla-timer')!;
    const t = Array.from(el.querySelectorAll('[data-part="unit"], [data-part="separator"]'))
      .map((n) => n.textContent)
      .join('');
    expect(t).toBe('00:05,5');
  });

  it('applies class props', async () => {
    const page = await mount(
      'outer-class="o" display-class="d" unit-class="u" separator-class="s"',
    );
    expect(outer(page).classList.contains('o')).toBe(true);
    expect(face(page).classList.contains('d')).toBe(true);
    expect(page.root!.querySelector('[data-part="unit"]')!.classList.contains('u')).toBe(true);
    expect(page.root!.querySelector('[data-part="separator"]')!.classList.contains('s')).toBe(true);
  });

  it('passes axe', async () => {
    vi.useRealTimers();
    const page = await mount('duration="90000" label="Break"');
    expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
  });

  const norm = (t: string | null | undefined) => (t ?? '').replace(/\s/g, ' ');
  it('shows the face in the locale digits', async () => {
    vi.useRealTimers();
    const page = await mount('duration="90000" locale="ar-EG"');
    expect(norm(text(page))).toBe('٠١:٣٠');
  });

  describe('relative mode', () => {
    const NOW = new Date('2026-09-27T12:00:00Z');
    const inMs = (ms: number) => new Date(NOW.getTime() + ms).toISOString();
    const unitsOf = (page: SpecPage) =>
      Array.from(face(page).querySelectorAll('[data-part="unit"]')).map(
        (u) => `${u.getAttribute('data-unit')}=${u.textContent}`,
      );
    const phrase = (page: SpecPage) => norm(face(page).textContent);

    beforeEach(() => vi.setSystemTime(NOW));

    it('counts down to datetime in words: the two largest non-zero units inside the left template', async () => {
      const page = await mount(`mode="relative" datetime="${inMs(80_000)}" label="Meeting"`);
      expect(outer(page).getAttribute('data-mode')).toBe('relative');
      expect(outer(page).getAttribute('data-state')).toBe('idle');
      expect(face(page).getAttribute('role')).toBe('timer');
      expect(face(page).getAttribute('aria-live')).toBe('off');
      expect(face(page).getAttribute('aria-label')).toBe('Meeting');
      expect(face(page).getAttribute('datetime')).toBe('PT1M20S');
      expect(face(page).getAttribute('data-direction')).toBe('left');
      expect(face(page).getAttribute('data-unit')).toBe('minute');
      expect(unitsOf(page)).toEqual(['minute=1 minute', 'second=20 seconds']);
      expect(page.root!.querySelector('[data-part="separator"]')!.textContent).toBe(', ');
      expect(phrase(page)).toBe('1 minute, 20 seconds left');
      expect(phrase(await mount(`mode="relative" datetime="${inMs(30_000)}"`))).toBe(
        '30 seconds left',
      );
      // Days at most: 35 days is not "1 month, 5 days"; a whole number of days is one unit.
      const days = await mount(`mode="relative" datetime="${inMs(35 * 86_400_000)}"`);
      expect(phrase(days)).toBe('35 days left');
      expect(face(days).getAttribute('datetime')).toBe('P35D');
      expect(
        phrase(await mount(`mode="relative" datetime="${inMs(35 * 86_400_000 + 4 * 3_600_000)}"`)),
      ).toBe('35 days, 4 hours left');
      expect(
        phrase(
          await mount(
            `mode="relative" max-units="1" datetime="${inMs(35 * 86_400_000 + 4 * 3_600_000)}"`,
          ),
        ),
      ).toBe('35 days left');
      expect(
        phrase(await mount(`mode="relative" unit-display="short" datetime="${inMs(80_000)}"`)),
      ).toBe('1 min, 20 sec left');
    });

    it('formats the words and the list for the locale; labels override them per locale', async () => {
      // The locale's own unit words and list joiner; the template stays English until overridden.
      expect(phrase(await mount(`mode="relative" locale="fr" datetime="${inMs(80_000)}"`))).toBe(
        '1 minute et 20 secondes left',
      );
      const fr = await mount(`mode="relative" locale="fr" datetime="${inMs(35 * 86_400_000)}"`);
      (fr.root as any).labels = {
        fr: {
          left: 'encore {time}',
          overdue: '{time} de retard',
          units: { day: { one: 'jour', other: 'jours' } },
        },
      };
      await fr.waitForChanges();
      expect(phrase(fr)).toBe('encore 35 jours');
      // The plural forms the locale has: Arabic's dual, digits in the locale's numbering system.
      const ar = await mount(
        `mode="relative" locale="ar-EG" datetime="${inMs(2 * 86_400_000)}" labels='{"ar":{"left":"باقي {time}","units":{"day":{"one":"يوم","two":"يومان","other":"{count} يومًا"}}}}'`,
      );
      expect(phrase(ar)).toBe('باقي ٢ يومان');
      // An entry for another locale leaves this one on Intl.
      const en = await mount(`mode="relative" datetime="${inMs(80_000)}"`);
      (en.root as any).labels = { fr: { left: 'encore {time}' } };
      await en.waitForChanges();
      expect(phrase(en)).toBe('1 minute, 20 seconds left');
    });

    it('takes the words for the selected unitDisplay, falling to Intl at a length the entry does not name', async () => {
      const page = await mount(`mode="relative" locale="fr" datetime="${inMs(80_000)}"`);
      (page.root as any).labels = {
        fr: {
          left: { long: 'encore {time}', short: '{time} restantes' },
          units: {
            minute: {
              long: { one: 'minute', other: 'minutes' },
              short: { one: 'mn', other: 'mn' },
            },
            second: { one: 'seconde', other: 'secondes' },
          },
        },
      };
      await page.waitForChanges();
      expect(phrase(page)).toBe('encore 1 minute et 20 secondes');
      (page.root as any).unitDisplay = 'short';
      await page.waitForChanges();
      // The short minute word is named; the flat second words are long only, so Intl's "s".
      expect(norm(phrase(page))).toBe('1 mn et 20 s restantes');
      (page.root as any).unitDisplay = 'narrow';
      await page.waitForChanges();
      expect(norm(phrase(page))).toBe('1min 20s left');
    });

    it('while running, ticks exactly when the smallest shown unit changes, completes at the deadline and counts overdue', async () => {
      const page = await mount(
        `mode="relative" autostart announce-every="1" announce-template="{time} to go" complete-label="Meeting started" datetime="${inMs(2500)}"`,
      );
      const tick = vi.fn();
      const complete = vi.fn();
      page.root!.addEventListener('emptyTortillaTimerTick', tick);
      page.root!.addEventListener('emptyTortillaTimerComplete', complete);
      expect(outer(page).getAttribute('data-state')).toBe('running');
      expect(phrase(page)).toBe('2 seconds left');
      vi.advanceTimersByTime(600);
      await page.waitForChanges();
      expect(phrase(page)).toBe('1 second left');
      expect(tick).toHaveBeenCalledTimes(1);
      expect(tick.mock.calls[0][0].detail).toEqual({ elapsed: 0, remaining: expect.any(Number) });
      expect(tick.mock.calls[0][0].detail.remaining).toBeLessThan(2000);
      expect(page.root!.querySelector('[data-part="status"]')!.textContent).toBe('1 second to go');
      vi.advanceTimersByTime(1000);
      await page.waitForChanges();
      expect(phrase(page)).toBe('0 seconds left');
      vi.advanceTimersByTime(1000);
      await page.waitForChanges();
      // Past the deadline: complete once, then overdue counting up, still running.
      expect(complete).toHaveBeenCalledTimes(1);
      expect(outer(page).getAttribute('data-state')).toBe('complete');
      expect(face(page).getAttribute('data-direction')).toBe('overdue');
      expect(phrase(page)).toMatch(/^[01] seconds? overdue$/);
      expect((page.root as any).running).toBe(true);
      expect(page.root!.querySelector('[data-part="status"]')!.textContent).toBe('Meeting started');
      vi.advanceTimersByTime(3000);
      await page.waitForChanges();
      expect(phrase(page)).toMatch(/^[34] seconds overdue$/);
      // The periodic announcement carries on in the face's overdue words.
      expect(page.root!.querySelector('[data-part="status"]')!.textContent).toMatch(
        /^[34] seconds overdue$/,
      );
      expect(complete).toHaveBeenCalledTimes(1);
      expect(tick.mock.calls.at(-1)![0].detail.elapsed).toBeGreaterThan(0);
    });

    it('past the deadline, announces the overdue face instead of the "remaining" template', async () => {
      const page = await mount(
        `mode="relative" autostart announce-every="5" announce-template="{time} to go" datetime="${inMs(-62_500)}"`,
      );
      const status = () => page.root!.querySelector('[data-part="status"]')!.textContent;
      expect(phrase(page)).toBe('1 minute, 2 seconds overdue');
      // The next multiple of five seconds overdue is 2.5 s away.
      vi.advanceTimersByTime(2600);
      await page.waitForChanges();
      // The face's own words and its list separator, not "1 minute 5 seconds to go".
      expect(phrase(page)).toBe('1 minute, 5 seconds overdue');
      expect(status()).toBe('1 minute, 5 seconds overdue');
      // The words follow `labels` and the locale, as the face does.
      (page.root as any).locale = 'fr';
      (page.root as any).labels = { fr: { overdue: 'en retard de {time}' } };
      await page.waitForChanges();
      vi.advanceTimersByTime(5000);
      await page.waitForChanges();
      expect(phrase(page)).toBe('en retard de 1 minute et 10 secondes');
      // (French puts a no-break space between the number and its unit.)
      expect(norm(status())).toBe('en retard de 1 minute et 10 secondes');
    });

    it('a wake that lands late announces on arrival instead of skipping the announcement it stepped over', async () => {
      const page = await mount(
        `mode="relative" autostart announce-every="5" announce-template="{time} to go" datetime="${inMs(12_500)}"`,
      );
      const status = () => page.root!.querySelector('[data-part="status"]')!.textContent;
      vi.advanceTimersByTime(600);
      await page.waitForChanges();
      expect(phrase(page)).toBe('11 seconds left');
      expect(status()).toBe('');
      // The next wake is due at 10 seconds left, the multiple; it lands two seconds late.
      vi.setSystemTime(Date.now() + 2000);
      vi.advanceTimersByTime(1000);
      await page.waitForChanges();
      expect(phrase(page)).toBe('8 seconds left');
      expect(status()).toBe('8 seconds to go');
    });

    it('wakes by the minute once seconds no longer show; pause freezes; reset re-reads datetime', async () => {
      const page = await mount(
        `mode="relative" autostart datetime="${inMs(3 * 86_400_000 + 2 * 3_600_000 + 30_000)}"`,
      );
      const tick = vi.fn();
      page.root!.addEventListener('emptyTortillaTimerTick', tick);
      expect(phrase(page)).toBe('3 days, 2 hours left');
      // Hours are the smallest shown unit: the next wake is the 2-hour boundary, 30 s away…
      vi.advanceTimersByTime(29_000);
      await page.waitForChanges();
      expect(phrase(page)).toBe('3 days, 2 hours left');
      expect(tick).not.toHaveBeenCalled();
      vi.advanceTimersByTime(2000);
      await page.waitForChanges();
      expect(phrase(page)).toBe('3 days, 1 hour left');
      expect(tick).toHaveBeenCalledTimes(1);
      // …and then nothing for the better part of an hour: no per-second polling.
      vi.advanceTimersByTime(59 * 60_000);
      await page.waitForChanges();
      expect(phrase(page)).toBe('3 days, 1 hour left');
      expect(tick).toHaveBeenCalledTimes(1);
      await (page.root as any).pause();
      await page.waitForChanges();
      expect(outer(page).getAttribute('data-state')).toBe('paused');
      vi.advanceTimersByTime(2 * 3_600_000);
      await page.waitForChanges();
      expect(phrase(page)).toBe('3 days, 1 hour left');
      await (page.root as any).reset();
      await page.waitForChanges();
      expect(phrase(page)).toBe('2 days, 23 hours left');
      expect(outer(page).getAttribute('data-state')).toBe('idle');
      (page.root as any).datetime = inMs(-90_000);
      await page.waitForChanges();
      expect(phrase(page)).toMatch(/overdue$/);
      expect(outer(page).getAttribute('data-state')).toBe('complete');
    });

    describe('a clock that starts with the deadline already passed', () => {
      const OFF = 'announce-overdue-on-start="false"';

      /** A relative timer whose events are listened to from before it loads. */
      async function mountListening(attrs: string, offset = -125_000) {
        const complete = vi.fn();
        const events: string[] = [];
        const page = await newSpecPage({ components: [EmptyTortillaTimer], html: '<div></div>' });
        page.doc.addEventListener('emptyTortillaTimerComplete', (e) => {
          complete(e);
          events.push('complete');
        });
        page.doc.addEventListener('emptyTortillaTimerChange', (e) =>
          events.push(`change:${(e as CustomEvent).detail}`),
        );
        page.body.innerHTML = `<empty-tortilla-timer mode="relative" datetime="${inMs(offset)}" ${attrs}></empty-tortilla-timer>`;
        await page.waitForChanges();
        const el = page.body.querySelector('empty-tortilla-timer') as any;
        return {
          page,
          el,
          complete,
          events,
          /** The live region's text exactly as it stands, repeat padding included. */
          status: () => el.querySelector('[data-part="status"]')!.textContent as string,
          direction: () =>
            el.querySelector('[data-part="display"]')!.getAttribute('data-direction'),
          state: () =>
            el
              .querySelector('[data-empty-tortilla-component-name="timer"]')!
              .getAttribute('data-state'),
        };
      }

      /** The three ways to start a clock (`running` both at load and later). */
      const START_PATHS: Array<[string, string, (el: any) => unknown]> = [
        ['autostart', 'autostart', () => undefined],
        ['running at load', 'running', () => undefined],
        ['running set later', '', (el) => (el.running = true)],
        ['start()', '', (el) => el.start()],
      ];

      it.each(START_PATHS)(
        '%s: announces the overdue face once and fires Complete once',
        async (_name, attrs, begin) => {
          const t = await mountListening(attrs);
          await begin(t.el);
          await t.page.waitForChanges();
          expect(t.direction()).toBe('overdue');
          expect(t.state()).toBe('complete');
          expect(t.el.running).toBe(true);
          expect(t.complete).toHaveBeenCalledTimes(1);
          expect(t.status()).toBe('2 minutes, 5 seconds overdue');
          // Once: not on the wakes that follow, not after a pause and a resume.
          vi.advanceTimersByTime(3000);
          await t.page.waitForChanges();
          await t.el.pause();
          await t.page.waitForChanges();
          vi.advanceTimersByTime(3000);
          await t.el.start();
          await t.page.waitForChanges();
          vi.advanceTimersByTime(3000);
          await t.page.waitForChanges();
          expect(t.complete).toHaveBeenCalledTimes(1);
          expect(t.status()).toBe('2 minutes, 5 seconds overdue');
          expect(t.el.running).toBe(true);
        },
      );

      it.each(START_PATHS)(
        '%s, announceOverdueOnStart off: shows the overdue face, announces nothing, fires no Complete',
        async (_name, attrs, begin) => {
          const t = await mountListening(`${attrs} ${OFF}`);
          expect(t.el.announceOverdueOnStart).toBe(false);
          await begin(t.el);
          await t.page.waitForChanges();
          expect(t.direction()).toBe('overdue');
          expect(t.state()).toBe('complete');
          expect(t.el.running).toBe(true);
          expect(t.complete).not.toHaveBeenCalled();
          expect(t.status()).toBe('');
          // Still nothing as it counts on (each wake lands just after its second), nor after a
          // pause and a resume.
          vi.advanceTimersByTime(3100);
          await t.page.waitForChanges();
          expect(face(t.page).textContent).toBe('2 minutes, 8 seconds overdue');
          await t.el.pause();
          await t.page.waitForChanges();
          await t.el.start();
          await t.page.waitForChanges();
          expect(t.complete).not.toHaveBeenCalled();
          expect(t.status()).toBe('');
        },
      );

      it('is read as a property too, when the clock starts', async () => {
        const t = await mountListening('');
        t.el.announceOverdueOnStart = false;
        await t.el.start();
        await t.page.waitForChanges();
        expect(t.complete).not.toHaveBeenCalled();
        expect(t.status()).toBe('');
        // Turned back on while it runs: the deadline was dealt with at the start.
        t.el.announceOverdueOnStart = true;
        await t.page.waitForChanges();
        await t.el.pause();
        await t.el.start();
        await t.page.waitForChanges();
        expect(t.complete).not.toHaveBeenCalled();
        expect(t.status()).toBe('');
      });

      it('start(): the change event comes before Complete; at load there is no change event', async () => {
        const started = await mountListening('');
        await started.el.start();
        await started.page.waitForChanges();
        expect(started.events).toEqual(['change:true', 'complete']);
        const auto = await mountListening('autostart');
        expect(auto.events).toEqual(['complete']);
      });

      it('the announcement follows labels and the locale, as the face does', async () => {
        const t = await mountListening(
          `autostart locale="fr" labels='{"fr":{"overdue":"en retard de {time}"}}'`,
        );
        expect(norm(t.status())).toBe('en retard de 2 minutes et 5 secondes');
        // A change of words afterwards is not a new deadline.
        t.el.locale = 'en';
        t.el.unitDisplay = 'short';
        t.el.maxUnits = 1;
        t.el.labels = { en: { overdue: '{time} late' } };
        await t.page.waitForChanges();
        vi.advanceTimersByTime(2000);
        await t.page.waitForChanges();
        expect(t.complete).toHaveBeenCalledTimes(1);
        expect(norm(t.status())).toBe('en retard de 2 minutes et 5 secondes');
      });

      it.each([
        ['on', ''],
        ['off', OFF],
      ])(
        'a deadline passed while the clock runs announces completeLabel and fires once (prop %s)',
        async (_name, attrs) => {
          const t = await mountListening(`autostart ${attrs}`, 2500);
          expect(t.complete).not.toHaveBeenCalled();
          vi.advanceTimersByTime(3000);
          await t.page.waitForChanges();
          expect(t.direction()).toBe('overdue');
          expect(t.complete).toHaveBeenCalledTimes(1);
          expect(t.status()).toBe('Time is up');
          await t.el.pause();
          await t.el.start();
          await t.page.waitForChanges();
          vi.advanceTimersByTime(3000);
          await t.page.waitForChanges();
          expect(t.complete).toHaveBeenCalledTimes(1);
          expect(t.status()).toBe('Time is up');
        },
      );

      it('the announceEvery announcements carry on with the prop off', async () => {
        const t = await mountListening(`autostart announce-every="5" ${OFF}`, -62_500);
        expect(t.status()).toBe('');
        vi.advanceTimersByTime(2600);
        await t.page.waitForChanges();
        expect(t.status()).toBe('1 minute, 5 seconds overdue');
        expect(t.complete).not.toHaveBeenCalled();
      });

      it.each([
        ['on', ''],
        ['off', OFF],
      ])(
        'paused before the deadline and resumed after it: the deadline passed on its watch (prop %s)',
        async (_name, attrs) => {
          const t = await mountListening(`autostart ${attrs}`, 2500);
          await t.el.pause();
          await t.page.waitForChanges();
          vi.advanceTimersByTime(10_000);
          await t.page.waitForChanges();
          // Paused: the face is frozen and nothing is said.
          expect(t.direction()).toBe('left');
          expect(t.complete).not.toHaveBeenCalled();
          // Resumed: announced and fired whatever the prop says, in the overdue words, since
          // the deadline is already behind; once.
          await t.el.start();
          await t.page.waitForChanges();
          expect(t.direction()).toBe('overdue');
          expect(t.complete).toHaveBeenCalledTimes(1);
          expect(t.status()).toBe('7 seconds overdue');
          await t.el.pause();
          await t.el.start();
          await t.page.waitForChanges();
          expect(t.complete).toHaveBeenCalledTimes(1);
        },
      );

      it('reset() forgets that the clock ran before the deadline', async () => {
        const t = await mountListening(`autostart ${OFF}`, 2500);
        await t.el.reset();
        vi.advanceTimersByTime(10_000);
        await t.el.start();
        await t.page.waitForChanges();
        expect(t.direction()).toBe('overdue');
        expect(t.complete).not.toHaveBeenCalled();
        expect(t.status()).toBe('');
      });

      it('a clock that never ran before the deadline starts late, as the prop says', async () => {
        const t = await mountListening(OFF, 2500);
        vi.advanceTimersByTime(10_000);
        await t.el.start();
        await t.page.waitForChanges();
        expect(t.direction()).toBe('overdue');
        expect(t.complete).not.toHaveBeenCalled();
        expect(t.status()).toBe('');
      });

      it('datetime changed to a passed moment while running is a start on the new deadline', async () => {
        const on = await mountListening('autostart', 60_000);
        on.el.datetime = inMs(-90_000);
        await on.page.waitForChanges();
        expect(on.complete).toHaveBeenCalledTimes(1);
        expect(on.status()).toBe('1 minute, 30 seconds overdue');
        // The same moment written another way is the same deadline…
        on.el.datetime = inMs(-90_000).replace('.000Z', 'Z');
        await on.page.waitForChanges();
        expect(on.complete).toHaveBeenCalledTimes(1);
        // …another passed moment is another deadline…
        on.el.datetime = inMs(-30_000);
        await on.page.waitForChanges();
        expect(on.complete).toHaveBeenCalledTimes(2);
        expect(on.status()).toBe('30 seconds overdue');
        // …and one still ahead completes when it is reached, as any running timer does.
        on.el.datetime = inMs(1500);
        await on.page.waitForChanges();
        expect(on.direction()).toBe('left');
        vi.advanceTimersByTime(2000);
        await on.page.waitForChanges();
        expect(on.complete).toHaveBeenCalledTimes(3);
        expect(on.status()).toBe('Time is up');

        const off = await mountListening(`autostart ${OFF}`, 60_000);
        off.el.datetime = inMs(-90_000);
        await off.page.waitForChanges();
        expect(off.direction()).toBe('overdue');
        expect(off.complete).not.toHaveBeenCalled();
        expect(off.status()).toBe('');
      });

      it('datetime changed to a passed moment while stopped says nothing until the clock starts', async () => {
        const t = await mountListening('', 60_000);
        t.el.datetime = inMs(-90_000);
        await t.page.waitForChanges();
        expect(t.direction()).toBe('overdue');
        expect(t.complete).not.toHaveBeenCalled();
        expect(t.status()).toBe('');
        await t.el.start();
        await t.page.waitForChanges();
        expect(t.complete).toHaveBeenCalledTimes(1);
        expect(t.status()).toBe('1 minute, 30 seconds overdue');
      });

      it('reset() clears it: started again past the deadline, the timer says so again', async () => {
        const t = await mountListening('autostart');
        expect(t.complete).toHaveBeenCalledTimes(1);
        await t.el.reset();
        await t.page.waitForChanges();
        expect(t.status()).toBe('');
        expect(t.el.running).toBe(false);
        expect(t.complete).toHaveBeenCalledTimes(1);
        await t.el.start();
        await t.page.waitForChanges();
        expect(t.complete).toHaveBeenCalledTimes(2);
        expect(t.status()).toBe('2 minutes, 5 seconds overdue');
      });

      it('a DOM move is not a start: nothing is repeated, and a deadline passed on the way counts as passed while running', async () => {
        const late = await mountListening('autostart');
        const parent = late.el.parentNode!;
        parent.removeChild(late.el);
        parent.appendChild(late.el);
        await late.page.waitForChanges();
        expect(late.complete).toHaveBeenCalledTimes(1);
        expect(late.status()).toBe('2 minutes, 5 seconds overdue');

        const moved = await mountListening(`autostart ${OFF}`, 2500);
        const home = moved.el.parentNode!;
        home.removeChild(moved.el);
        vi.advanceTimersByTime(5000);
        home.appendChild(moved.el);
        await moved.page.waitForChanges();
        expect(moved.direction()).toBe('overdue');
        expect(moved.complete).toHaveBeenCalledTimes(1);
        expect(moved.status()).toBe('Time is up');
      });

      it('datetime changed to a passed moment while out of the document: the start waits for the way back in', async () => {
        const on = await mountListening('autostart', 60_000);
        const parent = on.el.parentNode!;
        parent.removeChild(on.el);
        on.el.datetime = inMs(-90_000);
        expect(on.complete).not.toHaveBeenCalled();
        parent.appendChild(on.el);
        await on.page.waitForChanges();
        expect(on.complete).toHaveBeenCalledTimes(1);
        expect(on.status()).toBe('1 minute, 30 seconds overdue');

        const off = await mountListening(`autostart ${OFF}`, 60_000);
        const home = off.el.parentNode!;
        home.removeChild(off.el);
        off.el.datetime = inMs(-90_000);
        home.appendChild(off.el);
        await off.page.waitForChanges();
        expect(off.direction()).toBe('overdue');
        expect(off.complete).not.toHaveBeenCalled();
        expect(off.status()).toBe('');
      });

      it('a change of mode starts over: back in relative mode past the deadline, the timer says so again', async () => {
        const t = await mountListening('autostart');
        expect(t.complete).toHaveBeenCalledTimes(1);
        t.el.mode = 'countdown';
        await t.page.waitForChanges();
        t.el.mode = 'relative';
        await t.page.waitForChanges();
        expect(t.direction()).toBe('overdue');
        expect(t.complete).toHaveBeenCalledTimes(2);
      });

      it('a countdown takes no notice of the prop', async () => {
        const page = await mount(`duration="2000" autostart ${OFF}`);
        const complete = vi.fn();
        page.root!.addEventListener('emptyTortillaTimerComplete', complete);
        vi.advanceTimersByTime(2000);
        await page.waitForChanges();
        expect(complete).toHaveBeenCalledTimes(1);
        expect(page.root!.querySelector('[data-part="status"]')!.textContent).toBe('Time is up');
      });
    });

    it('reads a date-only datetime as local midnight, not UTC midnight', async () => {
      // Local 2026-09-28 00:00 is 12 h + the zone offset away from NOW (12:00 UTC).
      const local = new Date(2026, 8, 28).getTime();
      const page = await mount('mode="relative" datetime="2026-09-28" max-units="3"');
      const left = local - NOW.getTime();
      const h = Math.floor(left / 3_600_000);
      expect(phrase(page)).toContain(`${h} hour`);
      expect((page.root as any).datetime).toBe('2026-09-28');
    });

    it('passes axe', async () => {
      const page = await mount(
        `mode="relative" label="Trial ends" datetime="${inMs(3 * 86_400_000)}"`,
      );
      vi.useRealTimers();
      expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
    });
  });
});
