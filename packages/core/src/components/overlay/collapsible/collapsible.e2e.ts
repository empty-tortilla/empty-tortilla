import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe, spyOnEvent } from '../../../e2e-utils';
import { paintedFrames, statesOf } from '../../../e2e-frames';

test.describe('empty-tortilla-collapsible', () => {
  test('toggles on trigger click', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-collapsible trigger-text="Details"><p>Hello</p></empty-tortilla-collapsible>',
    );
    const trigger = page.locator('[data-part="trigger"]');
    const content = page.locator('[data-part="content"]');
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await expect(content).toBeHidden();
    await trigger.click();
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await expect(content).toBeVisible();
  });

  test('toggles with keyboard (Enter / Space)', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-collapsible trigger-text="Details"><p>Hello</p></empty-tortilla-collapsible>',
    );
    await page.locator('[data-part="trigger"]').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-part="trigger"]')).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press(' ');
    await expect(page.locator('[data-part="trigger"]')).toHaveAttribute('aria-expanded', 'false');
  });

  test('a held Space toggles once, like a native button', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-collapsible trigger-text="Details"><p>Hello</p></empty-tortilla-collapsible>',
    );
    const getChanges = await spyOnEvent(page, 'emptyTortillaCollapsibleOpen');
    await page.locator('[data-part="trigger"]').focus();
    // A key held past the repeat delay: one keydown, auto-repeats (repeat: true), one keyup.
    for (let i = 0; i < 4; i++) await page.keyboard.down(' ');
    await page.keyboard.up(' ');
    await expect(page.locator('[data-part="trigger"]')).toHaveAttribute('aria-expanded', 'true');
    expect(await getChanges()).toHaveLength(1);
  });

  test('does not toggle when disabled', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-collapsible trigger-text="Details" disabled><p>Hello</p></empty-tortilla-collapsible>',
    );
    await page.locator('[data-part="trigger"]').click({ force: true });
    await expect(page.locator('[data-part="content"]')).toBeHidden();
  });

  test('manual mode: does not toggle itself, only emits the requested value', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-collapsible trigger-text="Details" manual><p>Hello</p></empty-tortilla-collapsible>',
    );
    const trigger = page.locator('[data-part="trigger"]');
    const content = page.locator('[data-part="content"]');
    await trigger.click();
    // Stays closed — a manual-mode consumer must set `open` itself.
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await expect(content).toBeHidden();
  });

  test('axe audit passes — closed', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-collapsible trigger-text="Details"><p>Hello</p></empty-tortilla-collapsible>',
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — open', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-collapsible trigger-text="Details" default-open><p>Hello</p></empty-tortilla-collapsible>',
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('visual: collapsible-closed', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-collapsible trigger-text="Details" outer-class="dsc" trigger-class="dsc-t" content-class="dsc-c"><p style="margin:0">Hello</p></empty-tortilla-collapsible><style>.dsc{width:260px;border:1px solid #e5e7eb;border-radius:6px;font:14px sans-serif}.dsc-t{display:flex;width:100%;padding:8px 12px;background:none;border:0;text-align:left;cursor:pointer}.dsc-c{padding:8px 12px;border-top:1px solid #e5e7eb}</style>',
    );
    await expect(
      page.locator('[data-empty-tortilla-component-name="collapsible"]'),
    ).toHaveScreenshot('collapsible-closed.png');
  });

  test('visual: collapsible-open', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-collapsible trigger-text="Details" default-open outer-class="dsc" trigger-class="dsc-t" content-class="dsc-c"><p style="margin:0">Hello</p></empty-tortilla-collapsible><style>.dsc{width:260px;border:1px solid #e5e7eb;border-radius:6px;font:14px sans-serif}.dsc-t{display:flex;width:100%;padding:8px 12px;background:none;border:0;text-align:left;cursor:pointer}.dsc-c{padding:8px 12px;border-top:1px solid #e5e7eb}</style>',
    );
    await expect(
      page.locator('[data-empty-tortilla-component-name="collapsible"]'),
    ).toHaveScreenshot('collapsible-open.png');
  });

  test('hiddenUntilFound: a fragment link into closed content opens it', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-collapsible hidden-until-found trigger-text="Details"><p id="deep">Deep text</p></empty-tortilla-collapsible>',
    );
    const supported = await page.evaluate(() => 'onbeforematch' in HTMLElement.prototype);
    test.skip(!supported, 'hidden="until-found" is not implemented in this browser');
    const content = page.locator('[data-part="content"]');
    await expect(content).toHaveAttribute('hidden', 'until-found');
    // Fragment navigation runs the same reveal as find-in-page: beforematch, then hidden goes.
    await page.evaluate(() => (location.hash = '#deep'));
    await expect(page.locator('[data-part="trigger"]')).toHaveAttribute('aria-expanded', 'true');
    await expect(page.getByText('Deep text')).toBeVisible();
  });

  test('syncHash: opens on hashchange and writes its id when toggled', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-collapsible id="returns" sync-hash trigger-text="Returns"><p>Body</p></empty-tortilla-collapsible>',
    );
    const trigger = page.locator('[data-part="trigger"]');
    await page.evaluate(() => (location.hash = '#returns'));
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await trigger.click();
    await expect.poll(() => page.evaluate(() => location.hash)).toBe('');
    await trigger.click();
    await expect.poll(() => page.evaluate(() => location.hash)).toBe('#returns');
  });
});

test.describe('empty-tortilla-collapsible — the first painted frame (2026-11-22)', () => {
  test.afterEach(async ({ page }) => {
    await page.evaluate(() => history.replaceState(null, '', location.pathname));
  });

  test('with syncHash, a collapsible the fragment names paints open in the first frame', async ({
    page,
  }) => {
    const markup = `<empty-tortilla-collapsible id="more" sync-hash trigger-text="More">
      <p>Hidden body</p></empty-tortilla-collapsible>`;
    // Loads the component's code first (the lazy build fetches it on first use).
    await setContent(page, `<div id="host">${markup}</div>`);
    await page.evaluate(() => history.replaceState(null, '', '#more'));
    const painted = await paintedFrames(page, markup, () => {
      const trigger = document.querySelector('#host [data-part="trigger"]');
      if (!trigger?.checkVisibility({ visibilityProperty: true, checkVisibilityCSS: true }))
        return null;
      const body = document.querySelector('#host p')!;
      return `${trigger.getAttribute('aria-expanded')}, body ${body.checkVisibility() ? 'shown' : 'hidden'}`;
    });
    // The fragment used to be read after load: one frame closed first.
    expect(statesOf(painted)).toEqual(['true, body shown']);
  });
});
