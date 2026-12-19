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

test.describe('empty-tortilla-stopwatch', () => {
  test('renders a zeroed role="timer" face with a machine-readable duration', async ({ page }) => {
    await setContent(page, `<empty-tortilla-stopwatch label="Lap"></empty-tortilla-stopwatch>`);
    const display = page.locator('[data-part="display"]');
    await expect(display).toHaveAttribute('role', 'timer');
    await expect(display).toHaveAttribute('datetime', 'PT0S');
    await expect(display).toHaveAccessibleName('Lap');
    expect(await face(page)).toBe('00:00');
    await expect(page.locator('[data-empty-tortilla-component-name="stopwatch"]')).toHaveAttribute(
      'data-state',
      'idle',
    );
  });

  test('counts up in real time, pause() holds it, lap() records and announces, reset() zeroes', async ({
    page,
  }) => {
    await setContent(page, `<empty-tortilla-stopwatch id="s"></empty-tortilla-stopwatch>`);
    const getTicks = await spyOnEvent(page, 'emptyTortillaStopwatchTick');
    const getLaps = await spyOnEvent(page, 'emptyTortillaStopwatchLap');
    const outer = page.locator('[data-empty-tortilla-component-name="stopwatch"]');
    await page.locator('#s').evaluate((el: any) => el.start());
    await expect(outer).toHaveAttribute('data-state', 'running');
    // `running` is reflected while the clock runs.
    await expect(page.locator('#s')).toHaveAttribute('running', '');
    // A second or more on the face, not exactly one: the polls are up to a second apart, so
    // under load one can read 00:00 and the next 00:02.
    await expect.poll(async () => face(page), { timeout: 4000 }).toMatch(/^00:0[1-9]$/);
    expect((await getTicks()).length).toBeGreaterThanOrEqual(1);
    const lap = await page.locator('#s').evaluate((el: any) => el.lap());
    expect(lap.index).toBe(1);
    expect(lap.elapsed).toBeGreaterThanOrEqual(1000);
    expect(lap.split).toBe(lap.elapsed);
    expect(await getLaps()).toHaveLength(1);
    await expect(page.locator('[data-part="status"]')).toHaveText(/^Lap 1: 00:0\d$/);
    await page.locator('#s').evaluate((el: any) => el.pause());
    await expect(outer).toHaveAttribute('data-state', 'paused');
    const held = await face(page);
    // negative check: paused, the face holds over a full tick
    await page.waitForTimeout(1200);
    expect(await face(page)).toBe(held);
    await expect(page.locator('empty-tortilla-stopwatch')).not.toHaveAttribute('running', '');
    await page.locator('#s').evaluate((el: any) => el.reset());
    // The zeroed face comes with the next render, as every state change does: a read straight
    // after the call can come before it (in WebKit the frame lands after the round trip).
    await expect.poll(() => face(page)).toBe('00:00');
    await expect(outer).toHaveAttribute('data-state', 'idle');
    expect(await page.locator('#s').evaluate((el: any) => el.laps())).toEqual([]);
  });

  test('announces the elapsed time through the live region every announceEvery seconds', async ({
    page,
  }) => {
    // On the page's clock, stepped by hand: in real time each phrase stands for two seconds
    // and the wait for it races the next one on a busy machine. (Counting in real time is the
    // test above.)
    await page.clock.install();
    await setContent(
      page,
      `<empty-tortilla-stopwatch id="s" announce-every="2" announce-template="{time} so far"></empty-tortilla-stopwatch>`,
    );
    const status = page.locator('[data-part="status"]');
    await expect(status).toHaveAttribute('aria-live', 'polite');
    await page.clock.pauseAt(Date.now() + 60_000);
    await page.locator('#s').evaluate((el: any) => el.start());
    // Each step runs a little past the tick, for the render that follows it.
    await page.clock.runFor(2100);
    await expect(status).toHaveText('00:02 so far');
    await page.clock.runFor(2000);
    await expect(status).toHaveText('00:04 so far');
    // A laptop back from sleep: three seconds go by and the one tick that fires finds second
    // 7. The announcement due at 6 is made then, with the time it is now — not skipped.
    await page.clock.fastForward(3000);
    await page.clock.runFor(100);
    await expect(status).toHaveText('00:07 so far');
  });

  test('keeps running after a DOM move', async ({ page }) => {
    await setContent(
      page,
      `<div id="a"><empty-tortilla-stopwatch autostart></empty-tortilla-stopwatch></div><div id="b"></div>`,
    );
    const text = () => page.locator('[data-part="display"]').evaluate((el) => el.textContent);
    await expect.poll(text, TICKING).not.toBe('00:00');
    await page.evaluate(() =>
      document.getElementById('b')!.append(document.querySelector('empty-tortilla-stopwatch')!),
    );
    // Progress, not an exact second: the poll's back-off can step over one under load.
    const before = await text();
    await expect.poll(text, TICKING).not.toBe(before);
    await expect(page.locator('[data-empty-tortilla-component-name="stopwatch"]')).toHaveAttribute(
      'data-state',
      'running',
    );
  });

  test('the face reads as a time to assistive tech: separators are not hidden', async ({
    page,
  }) => {
    await setContent(page, `<empty-tortilla-stopwatch show-hours></empty-tortilla-stopwatch>`);
    const spoken = await page.locator('[data-part="display"]').evaluate((root) => {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      let out = '';
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        if (!n.parentElement?.closest('[aria-hidden="true"]')) out += n.textContent;
      }
      return out;
    });
    expect(spoken).toBe('00:00:00');
  });

  test('axe audit passes', async ({ page }) => {
    await setContent(page, `<empty-tortilla-stopwatch label="Lap"></empty-tortilla-stopwatch>`);
    expect((await runAxe(page)).violations).toEqual([]);
  });

  test('visual: stopwatch at rest', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-stopwatch label="Lap" show-hours show-milliseconds></empty-tortilla-stopwatch>`,
    );
    await expect(page).toHaveScreenshot('stopwatch-rest.png');
  });
});
