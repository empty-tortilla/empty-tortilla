import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe, spyOnEvent } from '../../../e2e-utils';

const face = (page: import('@playwright/test').Page) =>
  page.locator('[data-part="display"]').evaluate((el) =>
    Array.from(el.querySelectorAll('[data-part="unit"], [data-part="separator"]'))
      .map((n) => n.textContent)
      .join(''),
  );

// A face that ticks in real time: looked at four times a second, and given five seconds. The
// default back-off ends on one look a second, so under `{ timeout: 2500 }` the last look came
// 1.85 s in and a tick that a busy browser ran 850 ms late was never seen.
const TICKING = { timeout: 5000, intervals: [100, 250] };

test.describe('empty-tortilla-timer', () => {
  test('renders a role="timer" face with a machine-readable duration', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-timer duration="90000" label="Break"></empty-tortilla-timer>`,
    );
    const display = page.locator('[data-part="display"]');
    await expect(display).toHaveAttribute('role', 'timer');
    await expect(display).toHaveAttribute('datetime', 'PT1M30S');
    await expect(display).toHaveAccessibleName('Break');
    expect(await face(page)).toBe('01:30');
  });

  test('counts down in real time, ticks, and completes', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-timer duration="2000" complete-label="Done!" autostart></empty-tortilla-timer>`,
    );
    const getTicks = await spyOnEvent(page, 'emptyTortillaTimerTick');
    const getComplete = await spyOnEvent(page, 'emptyTortillaTimerComplete');
    const outer = page.locator('[data-empty-tortilla-component-name="timer"]');
    await expect(outer).toHaveAttribute('data-state', 'running');
    // `running` is reflected while the clock runs.
    await expect(page.locator('empty-tortilla-timer')).toHaveAttribute('running', '');
    await expect(outer).toHaveAttribute('data-state', 'complete', { timeout: 5000 });
    expect(await face(page)).toBe('00:00');
    expect((await getTicks()).length).toBeGreaterThanOrEqual(1);
    expect(await getComplete()).toHaveLength(1);
    await expect(page.locator('[data-part="status"]')).toHaveText('Done!');
    await expect(page.locator('empty-tortilla-timer')).not.toHaveAttribute('running', '');
  });

  test('announces the face through the live region every announceEvery seconds, then the completion', async ({
    page,
  }) => {
    // On the page's clock, stepped by hand. In real time a tick that lands a second late on
    // a busy machine goes from second 1 to second 3 and announces the time it finds there
    // (00:02, not 00:03), so the wait for an exact phrase times out. (Counting in real time
    // is the test above.)
    await page.clock.install();
    await setContent(
      page,
      `<empty-tortilla-timer id="t" duration="5000" announce-every="2" announce-template="{time} to go" complete-label="Done!"></empty-tortilla-timer>`,
    );
    const status = page.locator('[data-part="status"]');
    await expect(status).toHaveAttribute('aria-live', 'polite');
    await page.clock.pauseAt(Date.now() + 60_000);
    await page.locator('#t').evaluate((el: any) => el.start());
    // Each step runs a little past the tick, for the render that follows it.
    await page.clock.runFor(2100);
    await expect(status).toHaveText('00:03 to go');
    await page.clock.runFor(2000);
    await expect(status).toHaveText('00:01 to go');
    await page.clock.runFor(1000);
    await expect(status).toHaveText('Done!');
  });

  test('a tick that lands late announces the time it finds instead of skipping the announcement', async ({
    page,
  }) => {
    await page.clock.install();
    await setContent(
      page,
      `<empty-tortilla-timer id="t" duration="60000" announce-every="5" announce-template="{time} to go"></empty-tortilla-timer>`,
    );
    const status = page.locator('[data-part="status"]');
    await page.clock.pauseAt(Date.now() + 60_000);
    await page.locator('#t').evaluate((el: any) => el.start());
    await page.clock.runFor(3100);
    await expect(status).toHaveText('');
    // A laptop back from sleep: four seconds go by and the one tick that fires finds second 7,
    // past the announcement due at 5.
    await page.clock.fastForward(4000);
    await page.clock.runFor(100);
    await expect(status).toHaveText('00:53 to go');
  });

  test('axe audit passes', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-timer duration="90000" label="Break"></empty-tortilla-timer>`,
    );
    expect((await runAxe(page)).violations).toEqual([]);
  });

  test('visual: timer at rest', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-timer duration="3723000" label="Break"></empty-tortilla-timer>`,
    );
    await expect(page).toHaveScreenshot('timer-rest.png');
  });

  test('keeps running after a DOM move, in both modes', async ({ page }) => {
    const iso = new Date(Date.now() + 90_000).toISOString();
    await setContent(
      page,
      `<div id="a"><empty-tortilla-timer id="c" duration="60000" autostart></empty-tortilla-timer>
       <empty-tortilla-timer id="r" mode="relative" datetime="${iso}" autostart></empty-tortilla-timer></div>
       <div id="b"></div>`,
    );
    const text = (id: string) =>
      page.locator(`#${id} [data-part="display"]`).evaluate((el) => el.textContent);
    // Running for a tick before the move.
    const first = await text('c');
    await expect.poll(() => text('c'), TICKING).not.toBe(first);
    // A keyed re-order: the timers leave the document and come back somewhere else.
    await page.evaluate(() => {
      const b = document.getElementById('b')!;
      b.append(document.getElementById('c')!, document.getElementById('r')!);
    });
    const before = { c: await text('c'), r: await text('r') };
    await expect.poll(() => text('c'), TICKING).not.toBe(before.c);
    await expect.poll(() => text('r'), TICKING).not.toBe(before.r);
    await expect(page.locator('#c [data-empty-tortilla-component-name="timer"]')).toHaveAttribute(
      'data-state',
      'running',
    );
  });

  test('a countdown moved again and again keeps real time (no time lost per move)', async ({
    page,
  }) => {
    await setContent(
      page,
      `<div id="a"><empty-tortilla-timer duration="60000"></empty-tortilla-timer></div><div id="b"></div>`,
    );
    // A list re-sorted more often than the face ticks: every move must keep the time run so far,
    // not the last tick's (which would freeze a countdown re-sorted under once a second).
    const { shown, real } = await page.evaluate(async () => {
      const el = document.querySelector('empty-tortilla-timer') as any;
      const start = performance.now();
      el.running = true;
      for (let i = 0; i < 7; i++) {
        await new Promise((r) => setTimeout(r, 900));
        document.getElementById(i % 2 ? 'a' : 'b')!.append(el);
      }
      await new Promise((r) => setTimeout(r, 1100));
      const [m, s] = el.querySelector('[data-part="display"]')!.textContent.split(':').map(Number);
      return { shown: m * 60 + s, real: (performance.now() - start) / 1000 };
    });
    expect(Math.abs(shown - (60 - real))).toBeLessThanOrEqual(1.5);
  });

  test('tenths tick at 100 ms after showMilliseconds is turned on while running', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-timer duration="60000" autostart></empty-tortilla-timer>`,
    );
    const changes = await page.locator('empty-tortilla-timer').evaluate(async (el: any) => {
      el.showMilliseconds = true;
      const display = () => el.querySelector('[data-part="display"]')!.textContent;
      let last = display();
      let n = 0;
      const until = performance.now() + 2000;
      while (performance.now() < until) {
        await new Promise((r) => setTimeout(r, 20));
        const now = display();
        if (now !== last) n++;
        last = now;
      }
      return n;
    });
    expect(changes).toBeGreaterThan(10);
  });

  test('the face reads as a time to assistive tech: separators are not hidden', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-timer duration="725000" show-milliseconds></empty-tortilla-timer>`,
    );
    const spoken = await page.locator('[data-part="display"]').evaluate((root) => {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      let out = '';
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        if (!n.parentElement?.closest('[aria-hidden="true"]')) out += n.textContent;
      }
      return out;
    });
    expect(spoken).toBe('12:05.0');
  });

  test.describe('relative mode', () => {
    const phrase = (page: import('@playwright/test').Page) =>
      page
        .locator('[data-part="display"]')
        .evaluate((el) => el.textContent?.replace(/\s+/g, ' ').trim());

    test('counts down to datetime in words with a unit span per part and a machine duration', async ({
      page,
    }) => {
      const iso = new Date(Date.now() + 35 * 86_400_000 + 4 * 3_600_000 + 30_000).toISOString();
      await setContent(
        page,
        `<empty-tortilla-timer mode="relative" datetime="${iso}" label="Trial ends"></empty-tortilla-timer>`,
      );
      const display = page.locator('[data-part="display"]');
      await expect(display).toHaveAttribute('role', 'timer');
      await expect(display).toHaveAttribute('data-direction', 'left');
      await expect(display).toHaveAttribute('data-unit', 'day');
      await expect(display).toHaveAttribute('datetime', 'P35DT4H');
      expect(await phrase(page)).toBe('35 days, 4 hours left');
      await expect(page.locator('[data-part="unit"]')).toHaveCount(2);
      await expect(page.locator('[data-part="unit"]').nth(1)).toHaveAttribute('data-unit', 'hour');
      await expect(page.locator('[data-empty-tortilla-component-name="timer"]')).toHaveAttribute(
        'data-mode',
        'relative',
      );
    });

    test('ticks by the second, completes at the deadline and turns overdue; labels change the words', async ({
      page,
    }) => {
      // On the page's clock, stepped by hand: in real time "1 second left" stands for one
      // second, which a poll steps over on a busy machine. (Relative mode in real time is the
      // DOM-move test above.)
      await page.clock.install();
      await setContent(
        page,
        `<empty-tortilla-timer id="t" mode="relative" complete-label="Started"></empty-tortilla-timer>`,
      );
      const now = Date.now() + 60_000;
      await page.clock.pauseAt(now);
      const getTicks = await spyOnEvent(page, 'emptyTortillaTimerTick');
      const getComplete = await spyOnEvent(page, 'emptyTortillaTimerComplete');
      const display = page.locator('[data-part="display"]');
      await page.locator('#t').evaluate(
        (el: any, iso: string) => {
          el.datetime = iso;
          return el.start();
        },
        new Date(now + 3500).toISOString(),
      );
      // Each step runs a little past the wake, for the render that follows it.
      await page.clock.runFor(100);
      await expect.poll(() => phrase(page)).toBe('3 seconds left');
      await page.clock.runFor(500);
      await expect.poll(() => phrase(page)).toBe('2 seconds left');
      await page.clock.runFor(1000);
      await expect.poll(() => phrase(page)).toBe('1 second left');
      await page.clock.runFor(2000);
      await expect(display).toHaveAttribute('data-direction', 'overdue');
      expect(await getComplete()).toHaveLength(1);
      expect((await getTicks()).length).toBeGreaterThanOrEqual(2);
      await expect(page.locator('[data-part="status"]')).toHaveText('Started');
      await expect(page.locator('[data-empty-tortilla-component-name="timer"]')).toHaveAttribute(
        'data-state',
        'complete',
      );
      await expect(page.locator('empty-tortilla-timer')).toHaveAttribute('running', '');
      await page.locator('empty-tortilla-timer').evaluate((el: any) => {
        el.locale = 'fr';
        el.labels = {
          fr: { overdue: '{time} de retard', units: { second: { one: 'sec', other: 'sec' } } },
        };
      });
      await page.clock.runFor(100);
      await expect(display).toHaveText(/sec de retard$/);
    });

    test('past the deadline the announcement is the overdue face, not the "remaining" template', async ({
      page,
    }) => {
      await page.clock.install();
      await setContent(
        page,
        `<empty-tortilla-timer id="t" mode="relative" announce-every="5" announce-template="{time} to go"></empty-tortilla-timer>`,
      );
      const now = Date.now() + 60_000;
      await page.clock.pauseAt(now);
      await page.locator('#t').evaluate(
        (el: any, iso: string) => {
          el.datetime = iso;
          return el.start();
        },
        new Date(now - 62_500).toISOString(),
      );
      await page.clock.runFor(100);
      await expect.poll(() => phrase(page)).toBe('1 minute, 2 seconds overdue');
      // Wakes at 63, 64 and 65 seconds overdue; the last is the multiple of five.
      await page.clock.runFor(2600);
      await expect.poll(() => phrase(page)).toBe('1 minute, 5 seconds overdue');
      await expect(page.locator('[data-part="status"]')).toHaveText('1 minute, 5 seconds overdue');
    });

    test.describe('a clock that starts with the deadline already passed', () => {
      /**
       * Four timers due two minutes ago, one per way of starting: `autostart`, `running`
       * at load, `running` set later and `start()`. Complete is listened to from before the
       * page loads (`spyOnEvent` attaches after it, too late for the two that start at load).
       */
      async function mountLate(page: import('@playwright/test').Page, attrs = '') {
        await page.addInitScript(() => {
          (window as any).__completed = [];
          document.addEventListener('emptyTortillaTimerComplete', (e) =>
            (window as any).__completed.push((e.target as HTMLElement).id),
          );
        });
        const past = new Date(Date.now() - 125_000).toISOString();
        const timer = (id: string, start: string) =>
          `<empty-tortilla-timer id="${id}" mode="relative" datetime="${past}" ${start} ${attrs}></empty-tortilla-timer>`;
        await setContent(
          page,
          timer('auto', 'autostart') +
            timer('running', 'running') +
            timer('later', '') +
            timer('started', ''),
        );
        await page.evaluate(async () => {
          (document.getElementById('later') as any).running = true;
          await (document.getElementById('started') as any).start();
        });
        return () => page.evaluate(() => ((window as any).__completed as string[]).slice().sort());
      }
      const IDS = ['auto', 'later', 'running', 'started'];
      const pauseAndResumeAll = (page: import('@playwright/test').Page) =>
        page.evaluate(async () => {
          const timers = Array.from(document.querySelectorAll<any>('empty-tortilla-timer'));
          for (const el of timers) await el.pause();
          await new Promise((r) => setTimeout(r, 1200));
          for (const el of timers) await el.start();
          await new Promise((r) => setTimeout(r, 1200));
        });

      test('announces the overdue face once and fires Complete once, however it starts', async ({
        page,
      }) => {
        const completed = await mountLate(page);
        for (const id of IDS) {
          const timer = page.locator(`#${id}`);
          expect(await timer.evaluate((el: any) => el.announceOverdueOnStart)).toBe(true);
          await expect(timer.locator('[data-part="display"]')).toHaveAttribute(
            'data-direction',
            'overdue',
          );
          await expect(timer.locator('[data-part="status"]')).toHaveText(
            /^2 minutes, \d+ seconds overdue$/,
          );
          await expect(timer).toHaveAttribute('running', '');
        }
        expect(await completed()).toEqual(IDS);
        // Once: the face counts on and a pause and a resume say nothing more.
        const said = () =>
          page
            .locator('[data-part="status"]')
            .evaluateAll((regions) => regions.map((r) => r.textContent));
        const before = await said();
        await pauseAndResumeAll(page);
        expect(await completed()).toEqual(IDS);
        expect(await said()).toEqual(before);
        await expect(page.locator('#auto')).toHaveAttribute('running', '');
      });

      test('announceOverdueOnStart off: the overdue face, no announcement and no Complete, however it starts', async ({
        page,
      }) => {
        const completed = await mountLate(page, 'announce-overdue-on-start="false"');
        for (const id of IDS) {
          const timer = page.locator(`#${id}`);
          expect(await timer.evaluate((el: any) => el.announceOverdueOnStart)).toBe(false);
          await expect(timer.locator('[data-part="display"]')).toHaveAttribute(
            'data-direction',
            'overdue',
          );
          await expect(timer.locator('[data-part="display"]')).toHaveText(
            /^2 minutes, .* overdue$/,
          );
          await expect(timer).toHaveAttribute('running', '');
        }
        await pauseAndResumeAll(page);
        expect(await completed()).toEqual([]);
        for (const id of IDS) {
          await expect(page.locator(`#${id} [data-part="status"]`)).toHaveText('');
        }
      });

      test('with it off, a deadline passed while the clock runs still announces and fires once', async ({
        page,
      }) => {
        await page.clock.install();
        await setContent(
          page,
          `<empty-tortilla-timer id="t" mode="relative" complete-label="Started" announce-overdue-on-start="false"></empty-tortilla-timer>`,
        );
        const now = Date.now() + 60_000;
        await page.clock.pauseAt(now);
        const getComplete = await spyOnEvent(page, 'emptyTortillaTimerComplete');
        await page.locator('#t').evaluate(
          (el: any, iso: string) => {
            el.datetime = iso;
            return el.start();
          },
          new Date(now + 1500).toISOString(),
        );
        await page.clock.runFor(2100);
        await expect(page.locator('[data-part="display"]')).toHaveAttribute(
          'data-direction',
          'overdue',
        );
        await expect(page.locator('[data-part="status"]')).toHaveText('Started');
        expect(await getComplete()).toHaveLength(1);
        // Pause, let time go by, resume: the deadline has been dealt with.
        await page.locator('#t').evaluate((el: any) => el.pause());
        await page.clock.runFor(3000);
        await page.locator('#t').evaluate((el: any) => el.start());
        await page.clock.runFor(1100);
        expect(await getComplete()).toHaveLength(1);
        await expect(page.locator('[data-part="status"]')).toHaveText('Started');
      });

      test('with it off, a clock paused before the deadline and resumed after it announces and fires once', async ({
        page,
      }) => {
        await page.clock.install();
        await setContent(
          page,
          `<empty-tortilla-timer id="t" mode="relative" announce-overdue-on-start="false"></empty-tortilla-timer>`,
        );
        const now = Date.now() + 60_000;
        await page.clock.pauseAt(now);
        const getComplete = await spyOnEvent(page, 'emptyTortillaTimerComplete');
        await page.locator('#t').evaluate(
          (el: any, iso: string) => {
            el.datetime = iso;
            return el.start();
          },
          new Date(now + 1500).toISOString(),
        );
        await page.clock.runFor(500);
        await page.locator('#t').evaluate((el: any) => el.pause());
        await page.clock.runFor(4000);
        expect(await getComplete()).toHaveLength(0);
        await page.locator('#t').evaluate((el: any) => el.start());
        // The page's clock is paused: let the render that follows the start run.
        await page.clock.runFor(100);
        await expect(page.locator('[data-part="display"]')).toHaveAttribute(
          'data-direction',
          'overdue',
        );
        await expect(page.locator('[data-part="status"]')).toHaveText('3 seconds overdue');
        expect(await getComplete()).toHaveLength(1);
      });
    });

    test('axe audit passes in relative mode', async ({ page }) => {
      // A minute of slack: the face floors, so an exact 3 days would read 2 days, 23 hours a moment later.
      const iso = new Date(Date.now() + 3 * 86_400_000 + 60_000).toISOString();
      await setContent(
        page,
        `<empty-tortilla-timer mode="relative" datetime="${iso}" label="Trial ends"></empty-tortilla-timer>`,
      );
      expect(await phrase(page)).toBe('3 days left');
      expect((await runAxe(page)).violations).toEqual([]);
    });
  });
});
