import { test, expect } from '../../../e2e-fixtures';
import {
  setContent,
  runAxe,
  spyOnEvent,
  touchDrag,
  recordPointerEvents,
  TOUCH_CONTEXT,
  hasTouchInput,
  NO_TOUCH_INPUT,
} from '../../../e2e-utils';

const MIN_CSS = `<style>
  [data-part="gradient"]     { display: block; width: 200px; height: 150px; }
  [data-part="hue-slider"] [data-part="input"]   { display: block; width: 200px; height: 20px; }
  [data-part="alpha-slider"] [data-part="input"] { display: block; width: 200px; height: 20px; }
</style>`;

const BASIC = `${MIN_CSS}<empty-tortilla-color-picker value="#ff0000"></empty-tortilla-color-picker>`;

const WITH_SWATCHES = `${MIN_CSS}
  <empty-tortilla-color-picker value="#000000" swatches="#ff0000,#00ff00,#0000ff">
  </empty-tortilla-color-picker>
`;

const WITH_ALPHA = `${MIN_CSS}<empty-tortilla-color-picker value="#ff0000" show-alpha="true"></empty-tortilla-color-picker>`;

test.describe('empty-tortilla-color-picker', () => {
  // ── Rendering ─────────────────────────────────────────────────────────

  test('renders root, gradient, hue-slider, input-row', async ({ page }) => {
    await setContent(page, BASIC);
    await expect(page.locator('[data-empty-tortilla-component-name="color-picker"]')).toBeVisible();
    await expect(page.locator('[data-part="gradient"]')).toBeVisible();
    await expect(page.locator('[data-part="hue-slider"] [data-part="input"]')).toBeVisible();
    await expect(page.locator('[data-part="input-row"]')).toBeVisible();
  });

  test('does not render alpha-slider by default', async ({ page }) => {
    await setContent(page, BASIC);
    await expect(page.locator('[data-part="alpha-slider"] [data-part="input"]')).not.toBeAttached();
  });

  test('renders alpha-slider when show-alpha is set', async ({ page }) => {
    await setContent(page, WITH_ALPHA);
    await expect(page.locator('[data-part="alpha-slider"] [data-part="input"]')).toBeVisible();
  });

  test('renders swatch buttons', async ({ page }) => {
    await setContent(page, WITH_SWATCHES);
    await expect(
      page.locator('[data-part="swatches"] [data-empty-tortilla-component-name="toggle"]'),
    ).toHaveCount(3);
  });

  test('the hex field is not spell-checked, autocorrected, capitalised or autofilled', async ({
    page,
  }) => {
    await setContent(page, '<empty-tortilla-color-picker></empty-tortilla-color-picker>');
    const input = page.locator('[data-part="hex-input"]');
    await expect(input).toHaveAttribute('spellcheck', 'false');
    await expect(input).toHaveJSProperty('spellcheck', false);
    // Firefox stores `off` as its synonym `none`.
    await expect(input).toHaveAttribute('autocapitalize', /^(off|none)$/);
    await expect(input).toHaveAttribute('autocorrect', 'off');
    await expect(input).toHaveAttribute('autocomplete', 'off');
  });

  test('input shows the current hex value', async ({ page }) => {
    await setContent(page, BASIC);
    await expect(page.locator('[data-part="hex-input"]')).toHaveValue('#ff0000');
  });

  // ── Swatch interaction ────────────────────────────────────────────────

  test('clicking a swatch updates the input value', async ({ page }) => {
    await setContent(page, WITH_SWATCHES);
    await page
      .locator('[data-part="swatches"] [data-empty-tortilla-component-name="toggle"]')
      .first()
      .click();
    await expect(page.locator('[data-part="hex-input"]')).toHaveValue('#ff0000');
  });

  test('clicking a swatch emits emptyTortillaColorPickerChange', async ({ page }) => {
    await setContent(page, WITH_SWATCHES);
    const getEvents = await spyOnEvent(page, 'emptyTortillaColorPickerChange');
    await page
      .locator('[data-part="swatches"] [data-empty-tortilla-component-name="toggle"]')
      .first()
      .click();
    const events = await getEvents();
    expect(events).toHaveLength(1);
    expect(events[0]).toBe('#ff0000');
  });

  test('active swatch has aria-checked="true"', async ({ page }) => {
    await setContent(page, WITH_SWATCHES);
    await page
      .locator('[data-part="swatches"] [data-empty-tortilla-component-name="toggle"]')
      .first()
      .click();
    await expect(
      page.locator('[data-part="swatches"] [data-empty-tortilla-component-name="toggle"]').first(),
    ).toHaveAttribute('aria-checked', 'true');
    await expect(
      page.locator('[data-part="swatches"] [data-empty-tortilla-component-name="toggle"]').nth(1),
    ).toHaveAttribute('aria-checked', 'false');
  });

  // ── Hex input ─────────────────────────────────────────────────────────

  test('typing a valid hex and blurring updates the color', async ({ page }) => {
    await setContent(page, BASIC);
    const input = page.locator('[data-part="hex-input"]');
    await input.fill('#0000ff');
    await input.blur();
    await expect(input).toHaveValue('#0000ff');
    await expect(page.locator('[data-part="hue-slider"] [data-part="input"]')).toHaveAttribute(
      'aria-valuenow',
      '240',
    );
  });

  test('typing an invalid hex and blurring resets to previous color', async ({ page }) => {
    await setContent(page, BASIC);
    const input = page.locator('[data-part="hex-input"]');
    await input.fill('notacolor');
    await input.blur();
    await expect(input).toHaveValue('#ff0000');
  });

  test('pressing Enter commits hex input', async ({ page }) => {
    await setContent(page, BASIC);
    const input = page.locator('[data-part="hex-input"]');
    await input.fill('#00ff00');
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-part="hue-slider"] [data-part="input"]')).toHaveAttribute(
      'aria-valuenow',
      '120',
    );
  });

  test('hex input change emits emptyTortillaColorPickerChange', async ({ page }) => {
    await setContent(page, BASIC);
    const getEvents = await spyOnEvent(page, 'emptyTortillaColorPickerChange');
    const input = page.locator('[data-part="hex-input"]');
    await input.fill('#00ff00');
    await input.blur();
    const events = await getEvents();
    expect(events.length).toBeGreaterThanOrEqual(1);
    expect(events[events.length - 1]).toBe('#00ff00');
  });

  // ── Gradient keyboard ─────────────────────────────────────────────────

  test('ArrowRight on gradient increases saturation', async ({ page }) => {
    await setContent(
      page,
      `${MIN_CSS}<empty-tortilla-color-picker value="#000000"></empty-tortilla-color-picker>`,
    );
    const gradient = page.locator('[data-part="gradient"]');
    await gradient.focus();
    await expect(gradient).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(gradient).toHaveAttribute('aria-valuenow', '1');
  });

  test('End on gradient sets saturation to 100', async ({ page }) => {
    await setContent(
      page,
      `${MIN_CSS}<empty-tortilla-color-picker value="#000000"></empty-tortilla-color-picker>`,
    );
    const gradient = page.locator('[data-part="gradient"]');
    await gradient.click();
    await expect(gradient).toBeFocused();
    await page.keyboard.press('End');
    await expect(gradient).toHaveAttribute('aria-valuenow', '100');
  });

  test('ArrowUp on gradient increases brightness', async ({ page }) => {
    await setContent(
      page,
      `${MIN_CSS}<empty-tortilla-color-picker value="#000000"></empty-tortilla-color-picker>`,
    );
    const gradient = page.locator('[data-part="gradient"]');
    await gradient.focus();
    await expect(gradient).toBeFocused();
    await page.keyboard.press('ArrowUp');
    await expect(gradient).toHaveAttribute('aria-valuetext', /Brightness 1%/);
  });

  test('Shift+ArrowRight on gradient steps by 10', async ({ page }) => {
    await setContent(
      page,
      `${MIN_CSS}<empty-tortilla-color-picker value="#000000"></empty-tortilla-color-picker>`,
    );
    const gradient = page.locator('[data-part="gradient"]');
    await gradient.focus();
    await expect(gradient).toBeFocused();
    await page.keyboard.press('Shift+ArrowRight');
    await expect(gradient).toHaveAttribute('aria-valuenow', '10');
  });

  // ── Hue slider keyboard ───────────────────────────────────────────────

  test('the pointer lands on the hue strip itself, even with a styled thumb', async ({ page }) => {
    // A thumb sized by a stylesheet used to push the native input below the ramp.
    await setContent(
      page,
      `${MIN_CSS}<style>
        [data-part="hue-slider"] { overflow: hidden; height: 20px; }
        [data-part="hue-slider"] [data-part="thumb"] { width: 14px; height: 14px; border-radius: 50%; background: #fff; }
      </style><empty-tortilla-color-picker value="#ff0000"></empty-tortilla-color-picker>`,
    );
    const changes = await spyOnEvent(page, 'emptyTortillaColorPickerChange');
    const strip = page.locator('[data-part="hue-slider"]');
    const box = (await strip.boundingBox())!;
    await page.mouse.click(box.x + box.width * 0.75, box.y + box.height / 2);
    // Three quarters along the ramp is about 270° — blue.
    await expect(page.locator('[data-part="hue-slider"] [data-part="input"]')).toHaveValue(
      /^2[6-8]\d$/,
    );
    expect((await changes()).length).toBeGreaterThan(0);
    expect(String((await changes()).at(-1))).toMatch(/^#[0-9a-f]{6}$/);
    await expect(page.locator('[data-part="hue-slider"] [data-part="thumb"]')).toBeVisible();
    // One indicator: with the component's thumb sized, the native thumb is faded out.
    await expect(page.locator('[data-part="hue-slider"] [data-part="input"]')).toHaveCSS(
      'opacity',
      '0',
    );
  });

  test('unstyled, the native thumb stays the indicator', async ({ page }) => {
    await setContent(page, BASIC);
    await expect(page.locator('[data-part="hue-slider"] [data-part="input"]')).toHaveCSS(
      'opacity',
      '1',
    );
  });

  test('the pointer lands on the alpha strip too', async ({ page }) => {
    await setContent(
      page,
      `${MIN_CSS}<style>
        [data-part="alpha-slider"] { overflow: hidden; height: 20px; }
        [data-part="alpha-slider"] [data-part="thumb"] { width: 14px; height: 14px; border-radius: 50%; background: #fff; }
      </style><empty-tortilla-color-picker value="#ff0000" show-alpha="true"></empty-tortilla-color-picker>`,
    );
    const strip = page.locator('[data-part="alpha-slider"]');
    const box = (await strip.boundingBox())!;
    await page.mouse.click(box.x + box.width * 0.5, box.y + box.height / 2);
    await expect(page.locator('[data-part="alpha-slider"] [data-part="input"]')).toHaveValue(
      /^(4[5-9]|5[0-5])$/,
    );
    // Half opacity shows in the field as an alpha byte.
    await expect(page.locator('[data-part="hex-input"]')).toHaveValue(/^#ff0000[0-9a-f]{2}$/);
  });

  test('ArrowRight on hue slider increases hue', async ({ page }) => {
    await setContent(page, BASIC);
    const hue = page.locator('[data-part="hue-slider"] [data-part="input"]');
    await hue.focus();
    await expect(hue).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(hue).toHaveAttribute('aria-valuenow', '1');
  });

  test('ArrowLeft on hue slider decreases hue', async ({ page }) => {
    await setContent(
      page,
      `${MIN_CSS}<empty-tortilla-color-picker value="#00ff00"></empty-tortilla-color-picker>`,
    );
    const hue = page.locator('[data-part="hue-slider"] [data-part="input"]');
    await hue.focus();
    await expect(hue).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await expect(hue).toHaveAttribute('aria-valuenow', '119');
  });

  test('Home on hue slider sets hue to 0', async ({ page }) => {
    await setContent(
      page,
      `${MIN_CSS}<empty-tortilla-color-picker value="#00ff00"></empty-tortilla-color-picker>`,
    );
    const hue = page.locator('[data-part="hue-slider"] [data-part="input"]');
    await hue.click();
    await expect(hue).toBeFocused();
    await page.keyboard.press('Home');
    await expect(hue).toHaveAttribute('aria-valuenow', '0');
  });

  // ── Alpha slider keyboard ─────────────────────────────────────────────

  test('Home on alpha slider sets opacity to 0', async ({ page }) => {
    await setContent(page, WITH_ALPHA);
    const alpha = page.locator('[data-part="alpha-slider"] [data-part="input"]');
    await alpha.click();
    await expect(alpha).toBeFocused();
    await page.keyboard.press('Home');
    await expect(alpha).toHaveAttribute('aria-valuenow', '0');
  });

  test('alpha=0 emits 8-char hex with 00 suffix', async ({ page }) => {
    await setContent(page, WITH_ALPHA);
    const getEvents = await spyOnEvent(page, 'emptyTortillaColorPickerChange');
    const alpha = page.locator('[data-part="alpha-slider"] [data-part="input"]');
    await alpha.click();
    await expect(alpha).toBeFocused();
    await page.keyboard.press('Home');
    const events = await getEvents();
    expect(events[events.length - 1]).toBe('#ff000000');
  });

  // ── Gradient pointer (click sets position) ────────────────────────────

  test('clicking gradient area emits emptyTortillaColorPickerChange', async ({ page }) => {
    await setContent(page, BASIC);
    const getEvents = await spyOnEvent(page, 'emptyTortillaColorPickerChange');
    const gradient = page.locator('[data-part="gradient"]');
    const box = await gradient.boundingBox();
    if (box) {
      await page.mouse.click(box.x + box.width * 0.5, box.y + box.height * 0.5);
    }
    const events = await getEvents();
    expect(events.length).toBeGreaterThan(0);
  });

  test('clicking hue slider area emits emptyTortillaColorPickerChange', async ({ page }) => {
    await setContent(page, BASIC);
    const getEvents = await spyOnEvent(page, 'emptyTortillaColorPickerChange');
    const hue = page.locator('[data-part="hue-slider"] [data-part="input"]');
    const box = await hue.boundingBox();
    if (box) {
      await page.mouse.click(box.x + box.width * 0.33, box.y + box.height * 0.5);
    }
    const events = await getEvents();
    expect(events.length).toBeGreaterThan(0);
  });

  // ── Disabled ──────────────────────────────────────────────────────────

  test('disabled component has data-state="disabled" on root', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-color-picker disabled value="#ff0000"></empty-tortilla-color-picker>`,
    );
    await expect(
      page.locator('[data-empty-tortilla-component-name="color-picker"]'),
    ).toHaveAttribute('data-state', 'disabled');
  });

  test('gradient is not focusable when disabled', async ({ page }) => {
    await setContent(page, `<empty-tortilla-color-picker disabled></empty-tortilla-color-picker>`);
    await expect(page.locator('[data-part="gradient"]')).toHaveAttribute('tabindex', '-1');
  });

  // ── Accessibility ─────────────────────────────────────────────────────

  test('axe audit passes — default', async ({ page }) => {
    await setContent(page, BASIC);
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — with swatches', async ({ page }) => {
    await setContent(page, WITH_SWATCHES);
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — with alpha', async ({ page }) => {
    await setContent(page, WITH_ALPHA);
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — disabled', async ({ page }) => {
    await setContent(page, `<empty-tortilla-color-picker disabled></empty-tortilla-color-picker>`);
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  // ── Visual snapshots ──────────────────────────────────────────────────

  test('visual: color-picker-default', async ({ page }) => {
    await setContent(
      page,
      `
      <style>
        empty-tortilla-color-picker { display: block; width: 240px; }
        [data-part="gradient"] { width: 100%; height: 160px; }
        [data-part="hue-slider"] [data-part="input"] { width: 100%; height: 16px; margin-top: 8px; }
        [data-part="gradient-thumb"] { width: 14px; height: 14px; border-radius: 50%; border: 2px solid white; box-shadow: 0 0 2px rgba(0,0,0,.4); }
        [data-part="hue-slider"] [data-part="thumb"] { width: 14px; height: 14px; border-radius: 50%; border: 2px solid white; box-shadow: 0 0 2px rgba(0,0,0,.4); }
        [data-part="input-row"] { display: flex; align-items: center; gap: 8px; margin-top: 8px; }
        [data-part="preview"] { width: 28px; height: 28px; border-radius: 4px; border: 1px solid #e5e7eb; flex-shrink: 0; }
        [data-part="hex-input"] { flex: 1; font-size: 13px; padding: 4px 8px; border: 1px solid #e5e7eb; border-radius: 4px; font-family: monospace; }
      </style>
      <empty-tortilla-color-picker value="#3b82f6"></empty-tortilla-color-picker>
    `,
    );
    await expect(page).toHaveScreenshot('color-picker-default.png');
  });

  test('visual: color-picker-with-swatches', async ({ page }) => {
    await setContent(
      page,
      `
      <style>
        empty-tortilla-color-picker { display: block; width: 240px; }
        [data-part="gradient"] { width: 100%; height: 160px; }
        [data-part="hue-slider"] [data-part="input"] { width: 100%; height: 16px; margin-top: 8px; }
        [data-part="gradient-thumb"] { width: 14px; height: 14px; border-radius: 50%; border: 2px solid white; box-shadow: 0 0 2px rgba(0,0,0,.4); }
        [data-part="hue-slider"] [data-part="thumb"] { width: 14px; height: 14px; border-radius: 50%; border: 2px solid white; box-shadow: 0 0 2px rgba(0,0,0,.4); }
        [data-part="input-row"] { display: flex; align-items: center; gap: 8px; margin-top: 8px; }
        [data-part="preview"] { width: 28px; height: 28px; border-radius: 4px; border: 1px solid #e5e7eb; flex-shrink: 0; }
        [data-part="hex-input"] { flex: 1; font-size: 13px; padding: 4px 8px; border: 1px solid #e5e7eb; border-radius: 4px; font-family: monospace; }
        [data-part="swatches"] { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
        [data-part="swatches"] [data-empty-tortilla-component-name="toggle"] { width: 24px; height: 24px; border-radius: 4px; border: 2px solid transparent; cursor: pointer; padding: 0; }
        [data-part="swatches"] [data-empty-tortilla-component-name="toggle"][aria-checked="true"] { border-color: #6366f1; }
      </style>
      <empty-tortilla-color-picker value="#ef4444" swatches="#ef4444,#f97316,#eab308,#22c55e,#3b82f6,#8b5cf6,#ec4899,#000000,#ffffff"></empty-tortilla-color-picker>
    `,
    );
    await expect(page).toHaveScreenshot('color-picker-with-swatches.png');
  });

  test('visual: color-picker-with-alpha', async ({ page }) => {
    await setContent(
      page,
      `
      <style>
        empty-tortilla-color-picker { display: block; width: 240px; }
        [data-part="gradient"] { width: 100%; height: 160px; }
        [data-part="hue-slider"] [data-part="input"] { width: 100%; height: 16px; margin-top: 8px; }
        [data-part="alpha-slider"] [data-part="input"] { width: 100%; height: 16px; margin-top: 8px; }
        [data-part="gradient-thumb"] { width: 14px; height: 14px; border-radius: 50%; border: 2px solid white; box-shadow: 0 0 2px rgba(0,0,0,.4); }
        [data-part="hue-slider"] [data-part="thumb"], [data-part="alpha-slider"] [data-part="thumb"] { width: 14px; height: 14px; border-radius: 50%; border: 2px solid white; box-shadow: 0 0 2px rgba(0,0,0,.4); background: white; }
        [data-part="input-row"] { display: flex; align-items: center; gap: 8px; margin-top: 8px; }
        [data-part="preview"] { width: 28px; height: 28px; border-radius: 4px; border: 1px solid #e5e7eb; flex-shrink: 0; }
        [data-part="hex-input"] { flex: 1; font-size: 13px; padding: 4px 8px; border: 1px solid #e5e7eb; border-radius: 4px; font-family: monospace; }
      </style>
      <empty-tortilla-color-picker value="#3b82f6" show-alpha="true"></empty-tortilla-color-picker>
    `,
    );
    await expect(page).toHaveScreenshot('color-picker-with-alpha.png');
  });

  test('visual: color-picker-disabled', async ({ page }) => {
    await setContent(
      page,
      `
      <style>
        empty-tortilla-color-picker { display: block; width: 240px; }
        [data-part="gradient"] { width: 100%; height: 160px; }
        [data-part="hue-slider"] [data-part="input"] { width: 100%; height: 16px; margin-top: 8px; }
        [data-part="gradient-thumb"] { width: 14px; height: 14px; border-radius: 50%; border: 2px solid white; }
        [data-part="hue-slider"] [data-part="thumb"] { width: 14px; height: 14px; border-radius: 50%; border: 2px solid white; }
        [data-part="input-row"] { display: flex; align-items: center; gap: 8px; margin-top: 8px; }
        [data-part="preview"] { width: 28px; height: 28px; border-radius: 4px; border: 1px solid #e5e7eb; flex-shrink: 0; }
        [data-part="hex-input"] { flex: 1; font-size: 13px; padding: 4px 8px; border: 1px solid #e5e7eb; border-radius: 4px; font-family: monospace; }
        [data-empty-tortilla-component-name="color-picker"][data-state="disabled"] { opacity: 0.5; pointer-events: none; }
      </style>
      <empty-tortilla-color-picker value="#3b82f6" disabled></empty-tortilla-color-picker>
    `,
    );
    await expect(page).toHaveScreenshot('color-picker-disabled.png');
  });
});

// Real touch, through the engine's protocol: the browser's own pan decision runs, which synthetic events skip.
test.describe('empty-tortilla-color-picker touch', { tag: '@mobile' }, () => {
  test.skip(({ browserName }) => !hasTouchInput(browserName), NO_TOUCH_INPUT);
  test.use(TOUCH_CONTEXT);

  test('a touch drag across the area picks the colour and the page stays put', async ({ page }) => {
    await setContent(page, `${BASIC}<div style="height: 3000px"></div>`);
    const area = page.locator('[data-part="gradient"]');
    const events = await recordPointerEvents(page, '[data-part="gradient"]');
    const box = (await area.boundingBox())!;
    // Bottom-left to top-right: a finger moving up is a page scroll unless the area keeps it.
    await touchDrag(
      page,
      { x: box.x + 10, y: box.y + box.height - 5 },
      { x: box.x + box.width - 5, y: box.y + 3 },
    );
    expect(await events()).toMatchObject({ pointerdown: 1, pointerup: 1 });
    expect((await events()).pointercancel).toBeUndefined();
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    const brightness = Number(
      /Brightness (\d+)%/.exec((await area.getAttribute('aria-valuetext')) ?? '')?.[1],
    );
    expect(brightness).toBeGreaterThan(90);
    expect(Number(await area.getAttribute('aria-valuenow'))).toBeGreaterThan(90);
    expect(await area.evaluate((el) => getComputedStyle(el).touchAction)).toBe('none');
  });
});

test.describe('empty-tortilla-color-picker — B10', () => {
  test('Enter commits a typed hex once', async ({ page }) => {
    await setContent(page, BASIC);
    const changes = await spyOnEvent(page, 'emptyTortillaColorPickerChange');
    const input = page.locator('[data-part="hex-input"]');
    await input.fill('#00ff00');
    await input.press('Enter');
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r(null))));
    expect(await changes()).toEqual(['#00ff00']);
  });

  test('readonly shows and submits its value; set from outside, the form follows', async ({
    page,
  }) => {
    await setContent(
      page,
      `${MIN_CSS}<form id="f"><empty-tortilla-color-picker name="col" value="#3b82f6" readonly></empty-tortilla-color-picker>
       <empty-tortilla-color-picker name="ext" value="#3b82f6"></empty-tortilla-color-picker></form>`,
    );
    const fd = () =>
      page.evaluate(() => {
        const d = new FormData(document.querySelector<HTMLFormElement>('#f')!);
        return { col: d.get('col'), ext: d.get('ext') };
      });
    await expect(page.locator('[data-part="hex-input"]').first()).toHaveValue('#3b82f6');
    const area = page.locator('[data-part="gradient"]').first();
    await expect(area).toHaveAttribute('aria-readonly', 'true');
    await area.focus();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowUp');
    await page.evaluate(() => {
      (document.querySelectorAll('empty-tortilla-color-picker')[1] as any).value = '#ff0000';
    });
    expect(await fd()).toEqual({ col: '#3b82f6', ext: '#ff0000' });
  });

  test('a right-click on the area changes nothing', async ({ page }) => {
    await setContent(page, BASIC);
    const changes = await spyOnEvent(page, 'emptyTortillaColorPickerChange');
    const box = (await page.locator('[data-part="gradient"]').boundingBox())!;
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2, { button: 'right' });
    expect(await changes()).toEqual([]);
  });
});
