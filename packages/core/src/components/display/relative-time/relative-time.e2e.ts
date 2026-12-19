import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe, spyOnEvent, moveElement } from '../../../e2e-utils';

const TIME = '[data-empty-tortilla-component-name="relative-time"]';
const ago = (ms: number) => new Date(Date.now() - ms).toISOString();

test.describe('empty-tortilla-relative-time', () => {
  test('renders the phrase in an empty-tortilla-text inside a <time> carrying the instant and the date', async ({
    page,
  }) => {
    const iso = ago(3 * 60_000);
    await setContent(
      page,
      `<p>Saved <empty-tortilla-relative-time datetime="${iso}"></empty-tortilla-relative-time></p>`,
    );
    const time = page.locator(TIME);
    await expect(time).toHaveText('3 minutes ago');
    await expect(time).toHaveAttribute('datetime', iso);
    await expect(time).toHaveAttribute('title', /\d{4}/);
    await expect(time).toHaveAttribute('data-unit', 'minute');
    await expect(time).toHaveAttribute('data-direction', 'past');
    await expect(
      page.locator(`${TIME} [data-empty-tortilla-component-name="text"]`),
    ).toHaveAttribute('data-variant', 'caption');
  });

  test('both directions, the locale, and the absolute date past absoluteAfter', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-relative-time id="a" datetime="${ago(-2 * 3_600_000)}"></empty-tortilla-relative-time>
       <empty-tortilla-relative-time id="b" datetime="${ago(26 * 3_600_000)}" locale="fr"></empty-tortilla-relative-time>
       <empty-tortilla-relative-time id="c" datetime="2020-01-01T00:00:00Z"></empty-tortilla-relative-time>`,
    );
    await expect(page.locator(`#a ${TIME}`)).toHaveText('in 2 hours');
    await expect(page.locator(`#a ${TIME}`)).toHaveAttribute('data-direction', 'future');
    await expect(page.locator(`#b ${TIME}`)).toHaveText('hier');
    await expect(page.locator(`#c ${TIME}`)).toHaveText(/2020/);
    await expect(page.locator(`#c ${TIME}`)).toHaveAttribute('data-unit', 'absolute');
  });

  test('tick (the default): the phrase changes on its own and emits emptyTortillaRelativeTimeChange; a datetime change recomputes', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-relative-time datetime="${ago(58_500)}"></empty-tortilla-relative-time>`,
    );
    const getChanges = await spyOnEvent(page, 'emptyTortillaRelativeTimeChange');
    const time = page.locator(TIME);
    await expect(time).toHaveText('59 seconds ago');
    await expect(time).toHaveText('1 minute ago', { timeout: 5000 });
    const changes = await getChanges();
    expect(changes.length).toBeGreaterThanOrEqual(1);
    expect(changes.at(-1)).toMatchObject({ unit: 'minute', value: -1, direction: 'past' });
    await page.locator('empty-tortilla-relative-time').evaluate((el: any) => {
      el.datetime = '2020-01-01T00:00:00Z';
    });
    await expect(time).toHaveAttribute('data-unit', 'absolute');
  });

  test('tick="false" stays frozen when the tab comes back into view', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-relative-time datetime="${ago(1_000)}" tick="false"></empty-tortilla-relative-time>`,
    );
    const time = page.locator(TIME);
    const before = await time.textContent();
    // Real time passes: a ticking face would have ticked twice by now.
    await page.waitForTimeout(2_200);
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    // negative check: becoming visible does not refresh a frozen time
    await page.waitForTimeout(100);
    expect(await time.textContent()).toBe(before);
  });

  test('labels override the words per locale; a locale without an entry keeps Intl', async ({
    page,
  }) => {
    const labels = JSON.stringify({
      en: { past: '{time} back', units: { minute: { one: 'min', other: 'mins' } } },
    });
    await setContent(
      page,
      `<empty-tortilla-relative-time id="a" datetime="${ago(3 * 60_000)}" labels='${labels}'></empty-tortilla-relative-time>
       <empty-tortilla-relative-time id="b" datetime="${ago(3 * 60_000)}" locale="fr" labels='${labels}'></empty-tortilla-relative-time>`,
    );
    await expect(page.locator(`#a ${TIME}`)).toHaveText('3 mins back');
    await expect(page.locator(`#b ${TIME}`)).toHaveText('il y a 3 minutes');
    await page.locator('#a').evaluate((el: any) => {
      el.labels = {
        en: { future: '{time} from now', units: { hour: { one: 'hr', other: 'hrs' } } },
      };
      el.datetime = new Date(Date.now() + 2 * 3_600_000).toISOString();
    });
    await expect(page.locator(`#a ${TIME}`)).toHaveText('2 hrs from now');
  });

  test('axe audit passes', async ({ page }) => {
    await setContent(
      page,
      `<p>Saved <empty-tortilla-relative-time datetime="${ago(90_000)}"></empty-tortilla-relative-time></p>`,
    );
    expect((await runAxe(page)).violations).toEqual([]);
  });

  test('visual: relative time', async ({ page }) => {
    await setContent(
      page,
      `<style>body{font-family:sans-serif}</style>
       <p>Saved <empty-tortilla-relative-time datetime="${ago(3 * 60_000)}" tick="false"></empty-tortilla-relative-time></p>`,
    );
    await expect(page.locator(TIME)).toHaveText('3 minutes ago');
    await expect(page).toHaveScreenshot('relative-time.png');
  });
});

test.describe('empty-tortilla-relative-time after a DOM move', () => {
  test('keeps ticking after its element is moved', async ({ page }) => {
    await setContent(
      page,
      `<p>Saved <empty-tortilla-relative-time datetime="${ago(4_000)}"></empty-tortilla-relative-time></p>`,
    );
    const time = page.locator(TIME);
    const before = await time.textContent();
    await moveElement(page, 'empty-tortilla-relative-time');
    await expect.poll(() => time.textContent(), { timeout: 5_000 }).not.toBe(before);
  });

  test('a prop change while detached arms no tick; reattaching resumes', async ({ page }) => {
    await setContent(
      page,
      `<div id="home"><empty-tortilla-relative-time datetime="${ago(4_000)}"></empty-tortilla-relative-time></div>`,
    );
    await page.evaluate((iso) => {
      const el = document.querySelector('empty-tortilla-relative-time') as any;
      (window as any).__ticks = 0;
      el.addEventListener('emptyTortillaRelativeTimeChange', () => (window as any).__ticks++);
      el.remove();
      // Each would arm the per-second tick on a detached element that nothing tears down.
      el.datetime = iso;
      el.locale = 'en-GB';
      el.refresh();
      (window as any).__el = el;
      (window as any).__ticks = 0;
    }, ago(2_000));
    // negative check: detached, it does not tick
    await page.waitForTimeout(2_500);
    expect(await page.evaluate(() => (window as any).__ticks)).toBe(0);
    await page.evaluate(() => document.querySelector('#home')!.appendChild((window as any).__el));
    await expect
      .poll(() => page.evaluate(() => (window as any).__ticks), { timeout: 5_000 })
      .toBeGreaterThan(1);
  });
});
