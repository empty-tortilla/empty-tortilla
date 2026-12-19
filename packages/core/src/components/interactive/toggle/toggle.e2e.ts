import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe, spyOnEvent } from '../../../e2e-utils';

const TOGGLE = `<empty-tortilla-toggle label="Bold"></empty-tortilla-toggle>`;
const BTN = '[data-empty-tortilla-component-name="toggle"]';

test.describe('empty-tortilla-toggle', () => {
  test('click and Space flip aria-pressed and emit emptyTortillaToggleChange', async ({ page }) => {
    await setContent(page, TOGGLE);
    const getEvents = await spyOnEvent(page, 'emptyTortillaToggleChange');
    await expect(page.locator(BTN)).toHaveAttribute('aria-pressed', 'false');
    await page.locator(BTN).click();
    await expect(page.locator(BTN)).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator(BTN)).toHaveAttribute('data-state', 'on');
    await page.keyboard.press('Space');
    await expect(page.locator(BTN)).toHaveAttribute('aria-pressed', 'false');
    expect(await getEvents()).toEqual([true, false]);
  });

  test('disabled toggle ignores activation', async ({ page }) => {
    await setContent(page, `<empty-tortilla-toggle label="Bold" disabled></empty-tortilla-toggle>`);
    const getEvents = await spyOnEvent(page, 'emptyTortillaToggleChange');
    await page.locator(BTN).click({ force: true });
    expect(await getEvents()).toEqual([]);
    await expect(page.locator(BTN)).toBeDisabled();
  });

  test('a prevented Change keeps the state, and a default state fires nothing at load', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      (window as any).__events = [];
      document.addEventListener('emptyTortillaToggleChange', (e) =>
        (window as any).__events.push((e as CustomEvent).detail),
      );
    });
    await setContent(
      page,
      `<empty-tortilla-toggle label="Bold" default-pressed></empty-tortilla-toggle>`,
    );
    await expect(page.locator(BTN)).toHaveAttribute('aria-pressed', 'true');
    expect(await page.evaluate(() => (window as any).__events)).toEqual([]);
    await page.evaluate(() =>
      document
        .querySelector('empty-tortilla-toggle')!
        .addEventListener('emptyTortillaToggleChange', (e) => e.preventDefault()),
    );
    await page.locator(BTN).click();
    await expect(page.locator(BTN)).toHaveAttribute('aria-pressed', 'true');
    expect(await page.evaluate(() => (window as any).__events)).toEqual([false]);
  });

  test('inside a read-only fieldset, Enter and Space do not flip it', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-fieldset legend="Format" readonly>${TOGGLE}</empty-tortilla-fieldset>`,
    );
    const getEvents = await spyOnEvent(page, 'emptyTortillaToggleChange');
    await page.locator(BTN).focus();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Space');
    await expect(page.locator(BTN)).toHaveAttribute('aria-pressed', 'false');
    expect(await getEvents()).toEqual([]);
  });

  test('axe audit passes', async ({ page }) => {
    await setContent(page, TOGGLE);
    expect((await runAxe(page)).violations).toEqual([]);
  });

  for (const pressedRole of ['button', 'radio', 'switch'] as const) {
    test(`readonly, pressedRole=${pressedRole}: axe passes, still focusable, refuses activation`, async ({
      page,
    }) => {
      // A radio needs its radiogroup, which carries the read-only state for it.
      const toggle = `<empty-tortilla-toggle label="Bold" readonly pressed-role="${pressedRole}"></empty-tortilla-toggle>`;
      await setContent(
        page,
        pressedRole === 'radio'
          ? `<div role="radiogroup" aria-label="Style" aria-readonly="true">${toggle}</div>`
          : toggle,
      );
      const getEvents = await spyOnEvent(page, 'emptyTortillaToggleChange');
      await page.keyboard.press('Tab');
      await expect(page.locator(BTN)).toBeFocused();
      await page.keyboard.press('Space');
      expect(await getEvents()).toEqual([]);
      expect((await runAxe(page)).violations).toEqual([]);
    });
  }

  test('[hidden] and a display:none class hide the toggle and take it out of the Tab order', async ({
    page,
  }) => {
    await setContent(
      page,
      `<style>.gone { display: none; }</style>
      <button id="before">before</button>
      <empty-tortilla-toggle id="h" label="Hidden" hidden></empty-tortilla-toggle>
      <empty-tortilla-toggle id="c" label="Classed" class="gone"></empty-tortilla-toggle>
      <button id="after">after</button>`,
    );
    await expect(page.locator('#h button')).toBeHidden();
    await expect(page.locator('#c button')).toBeHidden();
    await page.locator('#before').focus();
    await page.keyboard.press('Tab');
    await expect(page.locator('#after')).toBeFocused();
    // Hidden after load, too.
    await page.evaluate(() => {
      document.querySelector('#h')!.removeAttribute('hidden');
    });
    await expect(page.locator('#h button')).toBeVisible();
    await page.evaluate(() => {
      (document.querySelector('#h') as HTMLElement).hidden = true;
    });
    await expect(page.locator('#h button')).toBeHidden();
  });

  test('a click anywhere on the host activates the toggle', async ({ page }) => {
    await setContent(page, TOGGLE);
    const getEvents = await spyOnEvent(page, 'emptyTortillaToggleChange');
    // Locator.click() aims at the centre of the host's own box.
    await page.locator('empty-tortilla-toggle').click();
    await expect(page.locator(BTN)).toHaveAttribute('aria-pressed', 'true');
    // A click landing on the host itself (outside the button's box) still activates once.
    await page.locator('empty-tortilla-toggle').dispatchEvent('click');
    await expect(page.locator(BTN)).toHaveAttribute('aria-pressed', 'false');
    expect(await getEvents()).toEqual([true, false]);
  });

  test('a click forwarded from the host reaches outside listeners once, as the button', async ({
    page,
  }) => {
    await setContent(page, `<div id="outer">${TOGGLE}</div>`);
    await page.evaluate(() => {
      (window as any).__clicks = [];
      document.getElementById('outer')!.addEventListener('click', (e) => {
        (window as any).__clicks.push((e.target as HTMLElement).tagName.toLowerCase());
      });
    });
    await page.locator('empty-tortilla-toggle').dispatchEvent('click');
    expect(await page.evaluate(() => (window as any).__clicks)).toEqual(['button']);
  });

  test('a width on the button resolves against the container, not a shrunken host', async ({
    page,
  }) => {
    await setContent(
      page,
      `<div style="display:grid;grid-template-columns:200px">
        <empty-tortilla-toggle-group aria-label="Align" type="multiple">
          <empty-tortilla-toggle-group-item value="a" label="A" button-class="w-full"></empty-tortilla-toggle-group-item>
        </empty-tortilla-toggle-group>
      </div>
      <style>.w-full { width: 100%; }</style>`,
    );
    const w = await page.locator(BTN).evaluate((b) => b.getBoundingClientRect().width);
    expect(w).toBe(200);
  });

  test('visual: toggle', async ({ page }) => {
    await setContent(page, TOGGLE);
    await expect(page).toHaveScreenshot('toggle.png');
  });
});
