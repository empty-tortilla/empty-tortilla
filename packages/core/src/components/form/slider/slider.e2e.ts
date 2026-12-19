import { test, expect } from '../../../e2e-fixtures';
import {
  setContent,
  runAxe,
  spyOnEvent,
  touchDrag,
  TOUCH_CONTEXT,
  hasTouchInput,
  NO_TOUCH_INPUT,
  isWebKit,
  WEBKIT_NO_VERTICAL_CONTROLS,
} from '../../../e2e-utils';

test.describe('empty-tortilla-slider', { tag: '@mobile' }, () => {
  test('renders visible range input', async ({ page }) => {
    await setContent(page, '<empty-tortilla-slider label="Volume"></empty-tortilla-slider>');
    await expect(page.locator('input[type="range"]')).toBeVisible();
  });

  test('label htmlFor matches input id', async ({ page }) => {
    await setContent(page, '<empty-tortilla-slider label="Volume"></empty-tortilla-slider>');
    const inputId = await page.locator('input[type="range"]').getAttribute('id');
    const labelFor = await page.locator('label').getAttribute('for');
    expect(inputId).toBeTruthy();
    expect(labelFor).toBe(inputId);
  });

  test('disabled state sets data-state="disabled" on root', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-slider label="Volume" disabled></empty-tortilla-slider>',
    );
    await expect(
      page.locator('empty-tortilla-slider > [data-empty-tortilla-component-name="slider"]'),
    ).toHaveAttribute('data-state', 'disabled');
  });

  test('disabled input has disabled attribute', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-slider label="Volume" disabled></empty-tortilla-slider>',
    );
    await expect(page.locator('input[type="range"]')).toBeDisabled();
  });

  test('showOutput renders <output> element with current value', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-slider label="Volume" value="42" show-output></empty-tortilla-slider>',
    );
    await expect(page.locator('[data-part="output"]')).toBeVisible();
    await expect(page.locator('[data-part="output"]')).toContainText('42');
  });

  test('axe audit passes — default', async ({ page }) => {
    await setContent(page, '<empty-tortilla-slider label="Volume"></empty-tortilla-slider>');
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — disabled', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-slider label="Volume" disabled></empty-tortilla-slider>',
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('visual: slider-default', async ({ page }) => {
    await setContent(page, '<empty-tortilla-slider label="Volume"></empty-tortilla-slider>');
    await expect(page).toHaveScreenshot('slider-default.png');
  });

  test('visual: slider-50', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-slider label="Volume" value="50"></empty-tortilla-slider>',
    );
    await expect(page).toHaveScreenshot('slider-50.png');
  });

  test('visual: slider-disabled', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-slider label="Volume" disabled></empty-tortilla-slider>',
    );
    await expect(page).toHaveScreenshot('slider-disabled.png');
  });

  test('visual: slider-vertical', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-slider label="Volume" orientation="vertical"></empty-tortilla-slider>',
    );
    await expect(page).toHaveScreenshot('slider-vertical.png');
  });

  test.describe('range mode', () => {
    const RANGE = `<empty-tortilla-slider label="Price" range value="20,80" min="0" max="100" step="1"></empty-tortilla-slider>`;

    test('renders two named thumbs whose values stay ascending', async ({ page }) => {
      await setContent(page, RANGE);
      const start = page.locator('[data-part="input"][data-thumb="start"]');
      const end = page.locator('[data-part="input"][data-thumb="end"]');
      await expect(start).toHaveAttribute('aria-label', 'Price minimum');
      await expect(end).toHaveAttribute('aria-label', 'Price maximum');
      await expect(start).toHaveValue('20');
      await expect(end).toHaveValue('80');
      await expect(page.locator('[data-part="thumb"]')).toHaveCount(2);
      await expect(page.locator('[data-part="range"]')).toHaveCSS('width', /.+/);
    });

    test('a pointer click on the end input moves the end thumb only', async ({ page }) => {
      await setContent(page, RANGE);
      const getEvents = await spyOnEvent(page, 'emptyTortillaSliderChange');
      const end = page.locator('[data-part="input"][data-thumb="end"]');
      const box = (await end.boundingBox())!;
      await page.mouse.click(box.x + box.width * 0.5, box.y + box.height / 2);
      const value = Number(await end.inputValue());
      expect(value).toBeGreaterThan(40);
      expect(value).toBeLessThan(60);
      await expect(page.locator('[data-part="input"][data-thumb="start"]')).toHaveValue('20');
      // The detail is the pair itself: the start end stayed, the end end moved.
      const events = (await getEvents()) as Array<[number, number]>;
      expect(events.at(-1)![0]).toBe(20);
      expect(events.at(-1)![1]).toBe(value);
    });

    test('the keyboard moves each end within the other', async ({ page }) => {
      await setContent(page, RANGE);
      const start = page.locator('[data-part="input"][data-thumb="start"]');
      const end = page.locator('[data-part="input"][data-thumb="end"]');
      await start.focus();
      await page.keyboard.press('ArrowRight');
      await expect(start).toHaveValue('21');
      await page.keyboard.press('End');
      // End for the start thumb is the end thumb, not max.
      await expect(start).toHaveValue('80');
      await end.focus();
      await page.keyboard.press('ArrowLeft');
      // Already against the start thumb: nothing moves.
      await expect(end).toHaveValue('80');
      await page.keyboard.press('End');
      await expect(end).toHaveValue('100');
    });

    test('the input nearest the pointer comes to the front', async ({ page }) => {
      await setContent(page, RANGE);
      const control = page.locator('[data-part="control"]');
      const box = (await control.boundingBox())!;
      await page.mouse.move(box.x + box.width * 0.1, box.y + box.height / 2);
      await expect(page.locator('[data-part="input"][data-thumb="start"]')).toHaveAttribute(
        'data-active',
        'true',
      );
      await page.mouse.move(box.x + box.width * 0.9, box.y + box.height / 2);
      await expect(page.locator('[data-part="input"][data-thumb="end"]')).toHaveAttribute(
        'data-active',
        'true',
      );
      await expect(page.locator('[data-part="thumb"][data-thumb="end"]')).toHaveAttribute(
        'data-active',
        'true',
      );
    });

    test('axe audit passes — range', async ({ page }) => {
      await setContent(page, RANGE.replace('range', 'range show-output'));
      const results = await runAxe(page);
      expect(results.violations).toEqual([]);
    });

    test('visual: slider-range', async ({ page }) => {
      await setContent(page, RANGE.replace('range', 'range show-output'));
      await expect(page).toHaveScreenshot('slider-range.png');
    });
  });

  test('PageUp/PageDown and Shift+Arrow move a large step, not the browser default', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-slider label="Volume" value="50"></empty-tortilla-slider>`,
    );
    const input = page.locator('input[type="range"]');
    await input.focus();
    await page.keyboard.press('PageUp');
    await expect(input).toHaveAttribute('aria-valuenow', '60');
    await page.keyboard.press('Shift+ArrowLeft');
    await expect(input).toHaveAttribute('aria-valuenow', '50');
    await page.keyboard.press('PageDown');
    await expect(input).toHaveAttribute('aria-valuenow', '40');
  });

  test('restrictToMarks snaps a click on the track to the nearest mark', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-slider label="Storage" min="0" max="100" value="0" restrict-to-marks style="display:block;width:400px"></empty-tortilla-slider>`,
    );
    await page.evaluate(() => {
      (document.querySelector('empty-tortilla-slider') as any).marks = [
        { value: 0 },
        { value: 25 },
        { value: 100 },
      ];
    });
    // The marks are set from script: the click must wait for the render that takes them in (a
    // click before it lands on the plain slider, which this test saw once in a few hundred runs).
    await expect(page.locator('[data-part="mark"]')).toHaveCount(3);
    const input = page.locator('input[type="range"]');
    const box = (await input.boundingBox())!;
    await page.mouse.click(box.x + box.width * 0.4, box.y + box.height / 2);
    await expect(input).toHaveAttribute('aria-valuenow', '25');
  });

  test('focusableWhenDisabled: reachable by Tab, keys change nothing', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-slider label="Volume" default-value="40" disabled focusable-when-disabled disabled-reason="Locked by the admin"></empty-tortilla-slider>',
    );
    const slider = page.getByRole('slider', { name: 'Volume' });
    await expect(slider).toHaveAttribute('aria-disabled', 'true');
    // Hidden from the reading order, and still the input's description.
    await expect(page.locator('[data-part="disabled-reason"]')).toHaveAttribute(
      'aria-hidden',
      'true',
    );
    await expect(slider).toHaveAccessibleDescription('Locked by the admin');
    const getEvents = await spyOnEvent(page, 'emptyTortillaSliderInput');
    await page.keyboard.press('Tab');
    await expect(slider).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('End');
    await expect(slider).toHaveValue('40');
    expect(await getEvents()).toHaveLength(0);
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });
  test.describe('B10: overlaid range on touch', () => {
    test.skip(({ browserName }) => !hasTouchInput(browserName), NO_TOUCH_INPUT);
    test.use(TOUCH_CONTEXT);
    // The layout the class doc and the styled Range stories use: both inputs on one track.
    const OVERLAY = `
      <style>
        .ov { display: block; width: 320px; padding: 16px; }
        .ov [data-part='control'] { position: relative; height: 32px; }
        .ov [data-part='track'] { position: absolute; inset: 0; pointer-events: none; }
        .ov [data-part='thumb'] { display: none; }
        .ov [data-part='input'] {
          position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; padding: 0;
          appearance: none; background: transparent;
        }
        .ov [data-part='input']::-webkit-slider-thumb { appearance: none; width: 20px; height: 20px; }
      </style>
      <empty-tortilla-slider class="ov" label="Price" range value="20,80"></empty-tortilla-slider>`;

    /** The page point of a value on the overlaid input (thumb-width inset, as the engine maps it). */
    const at = async (page: import('@playwright/test').Page, value: number) => {
      const box = (await page.locator('[data-part="input"][data-thumb="end"]').boundingBox())!;
      return { x: box.x + 10 + ((box.width - 20) * value) / 100, y: box.y + box.height / 2 };
    };
    const start = (page: import('@playwright/test').Page) =>
      page.locator('[data-part="input"][data-thumb="start"]');
    const end = (page: import('@playwright/test').Page) =>
      page.locator('[data-part="input"][data-thumb="end"]');

    test('a tap moves the thumb nearest it, not the input on top', async ({ page }) => {
      await setContent(page, OVERLAY);
      const input = await spyOnEvent(page, 'emptyTortillaSliderInput');
      const change = await spyOnEvent(page, 'emptyTortillaSliderChange');
      const p = await at(page, 30);
      await page.touchscreen.tap(p.x, p.y);
      await expect.poll(async () => Number(await start(page).inputValue())).toBeGreaterThan(27);
      expect(Number(await start(page).inputValue())).toBeLessThan(33);
      await expect(end(page)).toHaveValue('80');
      // Each detail is the pair: only the start end moves.
      const inputs = (await input()) as Array<[number, number]>;
      expect(inputs.length).toBeGreaterThan(0);
      for (const d of inputs) expect(d[1]).toBe(80);
      await expect
        .poll(async () => ((await change()) as Array<[number, number]>).map((d) => d[1]))
        .toEqual([80]);
      expect(((await change()) as Array<[number, number]>)[0][0]).toBe(
        Number(await start(page).inputValue()),
      );
      await expect(start(page)).toBeFocused();
      // The next tap, near the end thumb, moves the end thumb — not one interaction behind.
      const v = await start(page).inputValue();
      const q = await at(page, 70);
      await page.touchscreen.tap(q.x, q.y);
      await expect.poll(async () => Number(await end(page).inputValue())).toBeLessThan(73);
      expect(Number(await end(page).inputValue())).toBeGreaterThan(67);
      await expect(start(page)).toHaveValue(v);
    });

    test('a touch drag of the start thumb moves the start thumb', async ({ page }) => {
      await setContent(page, OVERLAY);
      const input = await spyOnEvent(page, 'emptyTortillaSliderInput');
      const change = await spyOnEvent(page, 'emptyTortillaSliderChange');
      await touchDrag(page, await at(page, 20), await at(page, 40), { steps: 8 });
      await expect.poll(async () => Number(await start(page).inputValue())).toBeGreaterThan(35);
      await expect(end(page)).toHaveValue('80');
      const seen = (await input()) as Array<[number, number]>;
      expect(seen.length).toBeGreaterThan(0);
      expect(seen.every((d) => d[1] === 80)).toBe(true);
      await expect
        .poll(async () => ((await change()) as Array<[number, number]>).map((d) => d[1]))
        .toEqual([80]);
    });
  });

  test('B10: each key press commits (emptyTortillaSliderChange), like a native range', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-slider label="Volume" value="50"></empty-tortilla-slider>`,
    );
    const change = await spyOnEvent(page, 'emptyTortillaSliderChange');
    await page.locator('input[type="range"]').focus();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Shift+ArrowRight');
    await page.keyboard.press('PageUp');
    expect(await change()).toEqual([51, 52, 62, 72]);
  });

  // Real key presses, not a synthetic keydown: a synthetic event runs no default action, and
  // the default action is the point. The component leaves a modified key to the native range
  // (no keymap of its own, no preventDefault), so each engine does what its range does.
  test('B10: Alt/Ctrl/Meta keys get the native range behaviour', async ({ page, browserName }) => {
    await setContent(
      page,
      `<empty-tortilla-slider label="Volume" value="50" step="5"></empty-tortilla-slider>`,
    );
    const input = page.locator('input[type="range"]');
    const inputs = await spyOnEvent(page, 'emptyTortillaSliderInput');
    const changes = await spyOnEvent(page, 'emptyTortillaSliderChange');
    await input.focus();
    const seen: number[] = [];
    for (const k of ['Alt+ArrowLeft', 'Control+ArrowRight', 'Meta+ArrowRight', 'Control+Home']) {
      await page.keyboard.press(k);
      seen.push(Number(await input.inputValue()));
    }
    const values = async (spy: () => Promise<unknown[]>) => (await spy()) as number[];
    if (browserName !== 'firefox') {
      // Chromium's range and WebKit's take modified arrows as plain ones (one native step,
      // Home to min). The component reports that like any native move: the value, its input
      // and its change.
      expect(seen).toEqual([45, 50, 55, 0]);
      await expect(input).toHaveAttribute('aria-valuenow', '0');
      expect(await values(inputs)).toEqual([45, 50, 55, 0]);
      expect(await values(changes)).toEqual([45, 50, 55, 0]);
    } else {
      // Firefox's range leaves them to the browser, and so does the component.
      expect(seen).toEqual([50, 50, 50, 50]);
      await expect(input).toHaveAttribute('aria-valuenow', '50');
      expect(await inputs()).toEqual([]);
      expect(await changes()).toEqual([]);
    }
  });

  test('B10: vertical exposes aria-orientation and a slotted label names both thumbs', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-slider orientation="vertical" label="Bass"></empty-tortilla-slider>
       <empty-tortilla-slider range value="20,80"><span slot="label">Price</span></empty-tortilla-slider>`,
    );
    await expect(page.getByRole('slider', { name: 'Bass' })).toHaveAttribute(
      'aria-orientation',
      'vertical',
    );
    await expect(page.getByRole('slider', { name: 'Price minimum' })).toHaveValue('20');
    await expect(page.getByRole('slider', { name: 'Price maximum' })).toHaveValue('80');
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  const VERTICAL = (dir: string) =>
    `<div dir="${dir}"><empty-tortilla-slider orientation="vertical" label="Bass" min="-12" max="12" value="0"></empty-tortilla-slider></div>`;

  test('vertical stands the input up: a press at the top is high, at the bottom low, also under RTL', async ({
    page,
  }) => {
    // Asked of a plain range of the page's own, not the component's: the skip is about the
    // engine, and a slider that stopped styling its input would still fail where one can stand.
    const flat = await page.evaluate(() => {
      const probe = document.createElement('input');
      probe.type = 'range';
      probe.style.writingMode = 'vertical-lr';
      document.documentElement.append(probe);
      const computed = getComputedStyle(probe).writingMode;
      probe.remove();
      return computed !== 'vertical-lr';
    });
    test.skip(isWebKit(page) && flat, WEBKIT_NO_VERTICAL_CONTROLS);
    for (const dir of ['ltr', 'rtl']) {
      await setContent(page, VERTICAL(dir));
      const input = page.getByRole('slider', { name: 'Bass' });
      const box = (await input.boundingBox())!;
      expect(box.height).toBeGreaterThan(box.width);
      const x = box.x + box.width / 2;
      const now = async () => Number(await input.getAttribute('aria-valuenow'));
      await page.mouse.click(x, box.y + 2);
      await expect.poll(now).toBeGreaterThan(8);
      await page.mouse.click(x, box.y + box.height - 2);
      await expect.poll(now).toBeLessThan(-8);
    }
  });

  // The keys are the component's own map, so they hold on an engine that leaves the input flat.
  test('vertical: ArrowUp and ArrowRight raise, ArrowDown and ArrowLeft lower, also under RTL', async ({
    page,
  }) => {
    for (const dir of ['ltr', 'rtl']) {
      await setContent(page, VERTICAL(dir));
      const input = page.getByRole('slider', { name: 'Bass' });
      await expect(input).toHaveAttribute('aria-orientation', 'vertical');
      const now = async () => Number(await input.getAttribute('aria-valuenow'));
      await input.focus();
      const before = await now();
      await page.keyboard.press('ArrowUp');
      await expect(input).toHaveAttribute('aria-valuenow', String(before + 1));
      // Up and Right raise a vertical slider, Down and Left lower it: no swap under RTL.
      await page.keyboard.press('ArrowRight');
      await expect(input).toHaveAttribute('aria-valuenow', String(before + 2));
      await page.keyboard.press('ArrowLeft');
      await expect(input).toHaveAttribute('aria-valuenow', String(before + 1));
      await page.keyboard.press('ArrowDown');
      await expect(input).toHaveAttribute('aria-valuenow', String(before));
    }
  });

  test('vertical range: ArrowRight raises a thumb and ArrowLeft lowers it, also under RTL', async ({
    page,
  }) => {
    for (const dir of ['ltr', 'rtl']) {
      await setContent(
        page,
        `<div dir="${dir}"><empty-tortilla-slider range orientation="vertical" label="Band" value="20,80"></empty-tortilla-slider></div>`,
      );
      const start = page.getByRole('slider', { name: 'Band minimum' });
      await start.focus();
      await page.keyboard.press('ArrowRight');
      await expect(start).toHaveValue('21');
      await page.keyboard.press('ArrowLeft');
      await page.keyboard.press('ArrowLeft');
      await expect(start).toHaveValue('19');
    }
  });
});
