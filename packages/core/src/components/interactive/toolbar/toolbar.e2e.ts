import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe, moveElement } from '../../../e2e-utils';

/**
 * Browser-level behaviour for `empty-tortilla-toolbar` — real focus movement: one Tab stop in,
 * arrows between the controls, Tab out, and the stop remembered.
 *
 * The roving-tabindex bookkeeping and the orientation model are covered in `toolbar.spec.ts`;
 * the RTL mirroring in `rtl-sweep.e2e.ts`.
 */
const TOOLBAR = `
  <button id="before">Before</button>
  <empty-tortilla-toolbar label="Formatting">
    <button id="b">Bold</button>
    <empty-tortilla-button id="i" label="Italic"></empty-tortilla-button>
    <button id="u" disabled>Underline</button>
    <button id="l">Link</button>
  </empty-tortilla-toolbar>
  <button id="after">After</button>`;

test.describe('empty-tortilla-toolbar', () => {
  test('an aria-disabled button stays reachable and its reason is its description', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-toolbar aria-label="Publishing">
        <button id="b">Bold</button>
        <empty-tortilla-button id="p" label="Publish" disabled focusable-when-disabled
          disabled-reason="Fix errors first"></empty-tortilla-button>
        <button id="i">Italic</button>
      </empty-tortilla-toolbar>`,
    );
    await expect(page.locator('empty-tortilla-toolbar')).not.toHaveAttribute('aria-label');
    await expect(page.getByRole('toolbar', { name: 'Publishing' })).toBeVisible();
    await page.locator('#b').focus();
    await page.keyboard.press('ArrowRight');
    const publish = page.locator('#p button');
    await expect(publish).toBeFocused();
    await expect(publish).toHaveAccessibleDescription('Fix errors first');
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('#i')).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await expect(publish).toBeFocused();
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('is one Tab stop: Tab enters on the first control, arrows move, Tab leaves', async ({
    page,
  }) => {
    await setContent(page, TOOLBAR);
    await page.locator('#before').focus();
    await page.keyboard.press('Tab');
    await expect(page.locator('#b')).toBeFocused();
    await page.keyboard.press('ArrowRight');
    // The composed button's real <button> is the stop, not its wrapper.
    await expect(page.locator('#i button')).toBeFocused();
    await page.keyboard.press('ArrowRight');
    // The disabled control is skipped.
    await expect(page.locator('#l')).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('#b')).toBeFocused();
    await page.keyboard.press('End');
    await expect(page.locator('#l')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('#after')).toBeFocused();
  });

  test('Shift+Tab returns to the control that was focused last', async ({ page }) => {
    await setContent(page, TOOLBAR);
    await page.locator('#b').focus();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('#l')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('#after')).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(page.locator('#l')).toBeFocused();
  });

  test('walks nested controls and a composed slider without trapping focus', async ({ page }) => {
    await setContent(
      page,
      `<button id="before">Before</button>
      <empty-tortilla-toolbar label="Media controls">
        <div><empty-tortilla-toggle id="p" label="Play"></empty-tortilla-toggle></div>
        <empty-tortilla-slider id="s" label="Seek" min="0" max="100" value="10"></empty-tortilla-slider>
        <div><button id="m">Mute</button></div>
      </empty-tortilla-toolbar>
      <button id="after">After</button>`,
    );
    const seek = page.locator('#s input[type="range"]');
    await page.locator('#before').focus();
    await page.keyboard.press('Tab');
    await expect(page.locator('#p button')).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(seek).toBeFocused();
    // The axis arrow leaves the slider without moving it.
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('#m')).toBeFocused();
    await expect(seek).toHaveValue('10');
    await page.keyboard.press('ArrowLeft');
    await expect(seek).toBeFocused();
    // Up changes the value and keeps focus.
    await page.keyboard.press('ArrowUp');
    await expect(seek).toHaveValue('11');
    await expect(seek).toBeFocused();
    await page.keyboard.press('Home');
    await expect(page.locator('#p button')).toBeFocused();
    await page.keyboard.press('End');
    await expect(page.locator('#m')).toBeFocused();
    // From the slider, Tab leaves the whole toolbar, and Shift+Tab comes back to it.
    await page.keyboard.press('ArrowLeft');
    await expect(seek).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('#after')).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(seek).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('#m')).toBeFocused();
  });

  test('passes axe', async ({ page }) => {
    await setContent(page, TOOLBAR);
    expect((await runAxe(page)).violations).toEqual([]);
  });
});

test.describe('empty-tortilla-toolbar: controls added after load', () => {
  // A framework's conditional child or a plain `appendChild` lands on the host, not inside the
  // rendered `role="toolbar"`: the toolbar adopts it, so it is named by the toolbar and the arrow
  // keys (delegated on that box) reach it.
  const addControl = (page: import('@playwright/test').Page) =>
    page.evaluate(() => {
      const b = document.createElement('button');
      b.id = 'new';
      b.textContent = 'Strike';
      document.querySelector('empty-tortilla-toolbar')!.appendChild(b);
    });

  for (const moved of [false, true]) {
    test(`a control appended to the host joins the toolbar${moved ? ' after a DOM move' : ''}`, async ({
      page,
    }) => {
      await setContent(page, TOOLBAR);
      if (moved) await moveElement(page, 'empty-tortilla-toolbar');
      await addControl(page);
      await expect(page.locator('empty-tortilla-toolbar [role="toolbar"] > #new')).toHaveCount(1);
      // Not an extra Tab stop.
      await expect(page.locator('#new')).toHaveAttribute('tabindex', '-1');
      await page.locator('#new').focus();
      await page.keyboard.press('ArrowLeft');
      await expect(page.locator('#l')).toBeFocused();
      await page.keyboard.press('End');
      await expect(page.locator('#new')).toBeFocused();
    });
  }
});

test.describe('empty-tortilla-toolbar: controls hidden with CSS', () => {
  const HIDDEN_FIRST = `
    <style>.hid { display: none; } @media (min-width: 900px) { .md-show { display: inline-block; } }</style>
    <button id="before">Before</button>
    <empty-tortilla-toolbar label="Formatting">
      <button id="a" class="hid md-show">A</button>
      <button id="b">B</button>
      <button id="c">C</button>
    </empty-tortilla-toolbar>
    <button id="after">After</button>`;

  test('a display:none first control does not hold the Tab stop', async ({ page }) => {
    await page.setViewportSize({ width: 600, height: 600 });
    await setContent(page, HIDDEN_FIRST);
    await expect(page.locator('#b')).toHaveAttribute('tabindex', '0');
    await page.locator('#before').focus();
    await page.keyboard.press('Tab');
    await expect(page.locator('#b')).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await expect(page.locator('#c')).toBeFocused();
  });

  test('a display:none control in the middle is skipped by the arrows', async ({ page }) => {
    await setContent(
      page,
      `<style>.hid { display: none; }</style>
      <empty-tortilla-toolbar label="Formatting">
        <button id="x">X</button>
        <button id="y" class="hid">Y</button>
        <button id="z">Z</button>
      </empty-tortilla-toolbar>`,
    );
    await page.locator('#x').focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('#z')).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('#x')).toBeFocused();
  });

  test('a breakpoint change that hides the Tab stop moves it to a shown control', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1000, height: 600 });
    await setContent(page, HIDDEN_FIRST);
    await expect(page.locator('#a')).toHaveAttribute('tabindex', '0');
    await page.setViewportSize({ width: 600, height: 600 });
    await expect(page.locator('#b')).toHaveAttribute('tabindex', '0');
    await page.locator('#before').focus();
    await page.keyboard.press('Tab');
    await expect(page.locator('#b')).toBeFocused();
  });
});
