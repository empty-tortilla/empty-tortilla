import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe, axeBuilder, afterFrames } from '../../../e2e-utils';

const STYLE = `
<style>
  [data-part="digit"] { display: inline-block; height: 1em; overflow: hidden; vertical-align: top; }
  [data-part="strip"] { display: flex; flex-direction: column; line-height: 1; }
</style>`;

test.describe('empty-tortilla-rolling-number', () => {
  test('renders digit columns, static characters and a spoken value', async ({ page }) => {
    await setContent(
      page,
      `${STYLE}<empty-tortilla-rolling-number value="1234"></empty-tortilla-rolling-number>`,
    );
    await expect(page.locator('[data-part="digit"]')).toHaveCount(4);
    await expect(page.locator('[data-part="char"]')).toHaveText([',']);
    await expect(page.locator('[data-part="value"]')).toHaveText('1,234');
    // Only the spoken value reaches the accessibility tree.
    const spoken = await page.locator('empty-tortilla-rolling-number').evaluate((el) => {
      const hidden = Array.from(el.querySelectorAll('[aria-hidden="true"]')).length;
      return { hidden, text: el.textContent!.replace(/\s+/g, '') };
    });
    expect(spoken.hidden).toBe(5);
    expect(spoken.text.endsWith('1,234')).toBe(true);
  });

  test('a change rolls the strips to the new figures', async ({ page }) => {
    await setContent(
      page,
      `${STYLE}<empty-tortilla-rolling-number id="n" value="19" duration="1500"></empty-tortilla-rolling-number>`,
    );
    await page.locator('#n').evaluate((el: any) => (el.value = 20));
    const outer = page.locator('[data-empty-tortilla-component-name="rolling-number"]');
    // A long roll so the rolling state is observable, then the settled state.
    await expect(outer).toHaveAttribute('data-state', 'rolling');
    await expect(outer).toHaveAttribute('data-state', 'idle', { timeout: 5000 });
    const transforms = await page
      .locator('[data-part="strip"]')
      .evaluateAll((els) => els.map((e) => (e as HTMLElement).style.transform));
    expect(transforms).toEqual(['translateY(-20%)', 'translateY(0%)']);
    await expect(page.locator('[data-part="value"]')).toHaveText('20');
  });

  test('reduced motion jumps instead of rolling', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await setContent(
      page,
      `${STYLE}<empty-tortilla-rolling-number id="n" value="1"></empty-tortilla-rolling-number>`,
    );
    await page.locator('#n').evaluate((el: any) => (el.value = 9));
    await expect(page.locator('[data-part="strip"]')).toHaveCSS('transform', /matrix/);
    const animations = await page.evaluate(() => document.getAnimations().length);
    expect(animations).toBe(0);
    await expect(
      page.locator('[data-empty-tortilla-component-name="rolling-number"]'),
    ).toHaveAttribute('data-state', 'idle');
  });

  test('rapid updates stay rolling and leave no orphaned animations', async ({ page }) => {
    await setContent(
      page,
      `${STYLE}<empty-tortilla-rolling-number id="n" value="10" duration="2000"></empty-tortilla-rolling-number>`,
    );
    const n = page.locator('#n');
    const outer = page.locator('[data-empty-tortilla-component-name="rolling-number"]');
    await n.evaluate((el: any) => (el.value = 25));
    await expect(outer).toHaveAttribute('data-state', 'rolling');
    // Retargets twice mid-roll, 300 ms apart, while the 2,000 ms roll runs.
    await page.waitForTimeout(300);
    await n.evaluate((el: any) => (el.value = 47));
    await page.waitForTimeout(300);
    await n.evaluate((el: any) => (el.value = 83));
    await afterFrames(page); // the third roll starts on the next render
    await expect(outer).toHaveAttribute('data-state', 'rolling');
    const running = await page.evaluate(
      () => document.getAnimations().filter((a) => a.playState === 'running').length,
    );
    expect(running).toBeLessThanOrEqual(2);
    await expect(outer).toHaveAttribute('data-state', 'idle', { timeout: 5000 });
  });

  test('axe audit passes', async ({ page }) => {
    await setContent(
      page,
      `${STYLE}<empty-tortilla-rolling-number value="1234"></empty-tortilla-rolling-number>`,
    );
    expect((await runAxe(page)).violations).toEqual([]);
  });

  // 2026-11-28, sweep of the bare Story: each strip is ten digits tall inside a one-digit
  // column. axe measured the unclipped strips as covering most of a small button just below
  // the number and failed it on target-size, though every click reached the button. The
  // strip takes no pointer events, so no tool counts it as an obstruction.
  test('a small button just below the number passes axe target-size', async ({ page }) => {
    // The story's geometry: a 48 × 23 px button the four strips cover but for a sliver.
    const BUTTON = 'inline-size: 48px; block-size: 23px; padding: 0';
    await setContent(
      page,
      `${STYLE}<div><empty-tortilla-rolling-number value="1234"></empty-tortilla-rolling-number></div>
       <div><button type="button" style="${BUTTON}" aria-label="Subtract 37">-37</button>
       <button type="button" style="${BUTTON}" aria-label="Add 250">+250</button></div>`,
    );
    const { violations } = await axeBuilder(page).withRules(['target-size']).analyze();
    expect(violations).toEqual([]);
    // and the button is what a pointer hits, under the strips as beside them
    const box = (await page.getByRole('button', { name: 'Subtract 37' }).boundingBox())!;
    const hit = await page.evaluate(
      ([x, y]) => document.elementFromPoint(x, y)?.closest('button')?.ariaLabel,
      [box.x + 4, box.y + box.height / 2],
    );
    expect(hit).toBe('Subtract 37');
  });

  test('visual: rolling-number at rest', async ({ page }) => {
    await setContent(
      page,
      `${STYLE}<empty-tortilla-rolling-number value="1234"></empty-tortilla-rolling-number>`,
    );
    await expect(page).toHaveScreenshot('rolling-number-rest.png');
  });
});

test.describe('empty-tortilla-rolling-number in an English browser', () => {
  test.use({ locale: 'en-US' });

  test('formats in the page language when locale is unset; an explicit locale still wins', async ({
    page,
  }) => {
    // The closest `lang` decides, not the browser's language.
    await setContent(
      page,
      `${STYLE}<div lang="de-DE"><empty-tortilla-rolling-number id="a" value="1234.5"></empty-tortilla-rolling-number>
       <empty-tortilla-rolling-number id="b" value="1234.5" locale="en"></empty-tortilla-rolling-number></div>`,
    );
    await expect(page.locator('#a [data-part="value"]')).toHaveText('1.234,5');
    await expect(page.locator('#b [data-part="value"]')).toHaveText('1,234.5');
  });
});
