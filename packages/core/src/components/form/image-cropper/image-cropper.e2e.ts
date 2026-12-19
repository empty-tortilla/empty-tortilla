import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe, spyOnEvent, moveElement, TOUCH_CONTEXT } from '../../../e2e-utils';

// An 800×600 SVG: natural size from its attributes, no network.
const SRC =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600"><rect width="800" height="600" fill="#9cf"/><circle cx="400" cy="300" r="200" fill="#f96"/></svg>',
  );
// The image is shown at half size: 1 display px = 2 natural px.
const STYLE = `<style>
  [data-part="image"] { width: 400px; }
  [data-part="crop"] { outline: 2px solid #fff; }
  [data-part="handle"] { width: 12px; height: 12px; background: #fff; border: 1px solid #333; }
</style>`;
const CROPPER = (attrs = '') =>
  `${STYLE}<empty-tortilla-image-cropper src="${SRC}" alt="Sample" ${attrs}></empty-tortilla-image-cropper>`;
const getCrop = (page: import('@playwright/test').Page) =>
  page.evaluate(() => (document.querySelector('empty-tortilla-image-cropper') as any).getCrop());

test.describe('empty-tortilla-image-cropper', () => {
  test('lays the crop box over the loaded image in natural coordinates', async ({ page }) => {
    await setContent(page, CROPPER('default-value="100,100,200,100"'));
    const outer = page.locator('[data-empty-tortilla-component-name="image-cropper"]');
    await expect(outer).toHaveAttribute('data-loaded', 'true');
    const img = (await page.locator('[data-part="image"]').boundingBox())!;
    const crop = (await page.locator('[data-part="crop"]').boundingBox())!;
    // Rounded: Firefox reports 49.99999 for a 50 px inset.
    expect([crop.x - img.x, crop.y - img.y, crop.width, crop.height].map(Math.round)).toEqual([
      50, 50, 100, 50,
    ]);
    // Named by the visible label, then the rect.
    await expect(page.locator('[data-part="crop"]')).toHaveAccessibleName(
      'Crop image Crop area 200 by 100 pixels at 100, 100',
    );
  });

  test('dragging the box moves it, in natural pixels, and commits once', async ({ page }) => {
    await setContent(page, CROPPER('default-value="100,100,200,100"'));
    const getInputs = await spyOnEvent(page, 'emptyTortillaImageCropperInput');
    const getChanges = await spyOnEvent(page, 'emptyTortillaImageCropperChange');
    const crop = page.locator('[data-part="crop"]');
    const b = (await crop.boundingBox())!;
    await page.mouse.move(b.x + 50, b.y + 25);
    await page.mouse.down();
    await page.mouse.move(b.x + 80, b.y + 45, { steps: 3 });
    await expect(crop).toHaveAttribute('data-dragging', 'move');
    await page.mouse.up();
    expect(await getCrop(page)).toEqual({ x: 160, y: 140, width: 200, height: 100 });
    expect((await getInputs()).length).toBeGreaterThan(0);
    expect(await getChanges()).toEqual([{ x: 160, y: 140, width: 200, height: 100 }]);
  });

  // A drag steps on every frame, so each step does only what a
  // step needs. Nothing is exported, nothing is announced, and the form value and the box's
  // name change once, at release.
  test('a drag does no per-step work beyond Input; the name and the form value settle at release', async ({
    page,
  }) => {
    await setContent(
      page,
      `<form id="f">${CROPPER('name="crop" default-value="100,100,200,100"')}</form>`,
    );
    const crop = page.locator('[data-part="crop"]');
    await expect(crop).toBeVisible();
    const getInputs = await spyOnEvent(page, 'emptyTortillaImageCropperInput');
    const getChanges = await spyOnEvent(page, 'emptyTortillaImageCropperChange');
    await page.evaluate(() => {
      const w = window as any;
      const count = (proto: any, name: string) => {
        const orig = proto[name];
        proto[name] = function (...a: unknown[]) {
          w.__work[name] = (w.__work[name] ?? 0) + 1;
          return orig.apply(this, a);
        };
      };
      w.__work = {};
      count(HTMLCanvasElement.prototype, 'toDataURL');
      count(HTMLCanvasElement.prototype, 'toBlob');
      count(CanvasRenderingContext2D.prototype, 'drawImage');
      count(ElementInternals.prototype, 'setFormValue');
      const status = document.querySelector('[data-part="status"]')!;
      new MutationObserver(() => (w.__work.announce = (w.__work.announce ?? 0) + 1)).observe(
        status,
        { subtree: true, childList: true, characterData: true },
      );
    });
    const snapshot = () =>
      page.evaluate(() => ({
        work: { ...(window as any).__work },
        form: new FormData(document.querySelector<HTMLFormElement>('#f')!).get('crop'),
      }));
    const name = 'Crop image Crop area 200 by 100 pixels at 100, 100';
    await expect(crop).toHaveAccessibleName(name);
    const b = (await crop.boundingBox())!;
    await page.mouse.move(b.x + 50, b.y + 25);
    await page.mouse.down();
    await page.mouse.move(b.x + 80, b.y + 45, { steps: 20 });
    await expect(crop).toHaveAttribute('data-dragging', 'move');
    // Mid-drag: Input on the steps, at most one per move, and nothing else.
    const inputs = (await getInputs()).length;
    expect(inputs).toBeGreaterThan(0);
    expect(inputs).toBeLessThanOrEqual(20);
    expect(await snapshot()).toEqual({
      work: {},
      form: '{"x":100,"y":100,"width":200,"height":100}',
    });
    await expect(crop).toHaveAccessibleName(name);
    await page.mouse.up();
    expect(await getChanges()).toEqual([{ x: 160, y: 140, width: 200, height: 100 }]);
    const after = await snapshot();
    expect(after.form).toBe('{"x":160,"y":140,"width":200,"height":100}');
    // The commit writes the form value once; nothing was exported or announced.
    expect(after.work).toEqual({ setFormValue: 1 });
    await expect(crop).toHaveAccessibleName('Crop image Crop area 200 by 100 pixels at 160, 140');
  });

  test('dragging a handle resizes; a locked ratio keeps the shape; the box stays inside', async ({
    page,
  }) => {
    await setContent(page, CROPPER('default-value="100,100,200,100" aspect-ratio="2"'));
    const se = page.locator('[data-part="handle"][data-edge="se"]');
    let hb = (await se.boundingBox())!;
    await page.mouse.move(hb.x + 6, hb.y + 6);
    await page.mouse.down();
    await page.mouse.move(hb.x + 56, hb.y + 6, { steps: 3 });
    await page.mouse.up();
    // +50 display px = +100 natural px on the width; the height follows the 2:1 ratio.
    expect(await getCrop(page)).toEqual({ x: 100, y: 100, width: 300, height: 150 });
    const nw = page.locator('[data-part="handle"][data-edge="nw"]');
    hb = (await nw.boundingBox())!;
    await page.mouse.move(hb.x + 6, hb.y + 6);
    await page.mouse.down();
    await page.mouse.move(hb.x - 200, hb.y - 200, { steps: 3 });
    await page.mouse.up();
    // The bottom-right corner stays anchored at (400, 250); the box grows until the left edge
    // meets the image's edge, and the 2:1 ratio sets the height from there.
    expect(await getCrop(page)).toEqual({ x: 0, y: 50, width: 400, height: 200 });
  });

  test('keyboard moves and resizes, announcing each step', async ({ page }) => {
    await setContent(page, CROPPER('default-value="100,100,200,100"'));
    await page.locator('[data-part="crop"]').focus();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Control+ArrowDown');
    expect(await getCrop(page)).toEqual({ x: 108, y: 100, width: 200, height: 108 });
    await expect(page.locator('[data-part="status"]')).toHaveText(
      'Crop area 200 by 108 pixels at 108, 100',
    );
  });

  test('exports the crop through a canvas and submits it in a form', async ({ page }) => {
    await setContent(
      page,
      `<form id="f">${CROPPER('name="crop" default-value="0,0,400,300"')}</form>`,
    );
    await expect(page.locator('[data-part="crop"]')).toBeVisible();
    const out = await page.evaluate(async () => {
      const el = document.querySelector('empty-tortilla-image-cropper') as any;
      const canvas: HTMLCanvasElement = await el.toCanvas({ width: 40 });
      const url: string = await el.toDataURL();
      const form = new FormData(document.querySelector<HTMLFormElement>('#f')!);
      return { w: canvas.width, h: canvas.height, url: url.slice(0, 22), form: form.get('crop') };
    });
    expect([out.w, out.h]).toEqual([40, 30]);
    expect(out.url).toBe('data:image/png;base64,');
    expect(out.form).toBe('{"x":0,"y":0,"width":400,"height":300}');
  });

  test('axe audit passes', async ({ page }) => {
    await setContent(page, CROPPER('helper-text="Drag the box or use the arrow keys."'));
    expect((await runAxe(page)).violations).toEqual([]);
  });

  test('visual: image cropper', async ({ page }) => {
    await setContent(page, CROPPER('default-value="100,100,400,300"'));
    await expect(page.locator('[data-part="crop"]')).toBeVisible();
    await expect(page).toHaveScreenshot('image-cropper.png');
  });
});

test.describe('empty-tortilla-image-cropper — B10', () => {
  test('a read-only cropper passes axe and says read-only in its description', async ({ page }) => {
    await setContent(page, CROPPER('readonly default-value="100,100,200,100"'));
    const crop = page.locator('[data-part="crop"]');
    await expect(crop).toBeVisible();
    await expect(crop).not.toHaveAttribute('aria-readonly', /.*/);
    await expect(crop).toHaveAccessibleDescription(/Read only/);
    expect((await runAxe(page)).violations).toEqual([]);
  });

  test('the visible label names the crop box', async ({ page }) => {
    await setContent(page, CROPPER('label="Avatar" default-value="100,100,200,100"'));
    await expect(page.getByRole('group', { name: /^Avatar Crop area/ })).toBeVisible();
  });

  test('Alt+ArrowLeft is left to the browser', async ({ page }) => {
    await setContent(page, CROPPER('default-value="100,100,200,100"'));
    const crop = page.locator('[data-part="crop"]');
    await expect(crop).toBeVisible();
    const prevented = await crop.evaluate((el) => {
      const ev = new KeyboardEvent('keydown', {
        key: 'ArrowLeft',
        altKey: true,
        bubbles: true,
        cancelable: true,
      });
      el.dispatchEvent(ev);
      return ev.defaultPrevented;
    });
    expect(prevented).toBe(false);
    expect(await getCrop(page)).toEqual({ x: 100, y: 100, width: 200, height: 100 });
  });

  test('after a DOM move the crop box still follows the image size', async ({ page }) => {
    await setContent(
      page,
      `<style>
        [data-part="image"] { width: 100%; }
        .box { width: 400px; }
        [data-test-moved] { width: 400px; }
      </style>
      <div class="box">${CROPPER('default-value="0,0,400,300"')}</div>`,
    );
    const crop = page.locator('[data-part="crop"]');
    await expect(crop).toBeVisible();
    await expect.poll(async () => Math.round((await crop.boundingBox())!.width)).toBe(200);
    const moved = await moveElement(page, 'empty-tortilla-image-cropper');
    await page.evaluate((sel) => {
      (document.querySelector(sel) as HTMLElement).style.width = '200px';
    }, moved);
    await expect.poll(async () => Math.round((await crop.boundingBox())!.width)).toBe(100);
  });

  test('showControls: a click on each button moves or resizes one step (no drag)', async ({
    page,
  }) => {
    await setContent(
      page,
      CROPPER('show-controls default-value="100,100,200,100" keyboard-step="10"'),
    );
    await expect(page.locator('[data-part="crop"]')).toBeVisible();
    const changes = await spyOnEvent(page, 'emptyTortillaImageCropperChange');
    const controls = page.getByRole('group', { name: 'Crop controls' });
    await controls.getByRole('button', { name: 'Move right' }).click();
    await controls.getByRole('button', { name: 'Move down' }).click();
    await controls.getByRole('button', { name: 'Taller' }).click();
    await controls.getByRole('button', { name: 'Narrower' }).click();
    expect(await getCrop(page)).toEqual({ x: 110, y: 110, width: 190, height: 110 });
    expect(await changes()).toHaveLength(4);
    await expect(page.locator('[data-part="status"]')).toHaveText(
      'Crop area 190 by 110 pixels at 110, 110',
    );
    // Keyboard reachable: Tab lands on the buttons, Enter presses one.
    await controls.getByRole('button', { name: 'Move left' }).focus();
    await page.keyboard.press('Enter');
    expect((await getCrop(page)).x).toBe(100);
    expect((await runAxe(page)).violations).toEqual([]);
  });
});

test.describe('empty-tortilla-image-cropper touch — B10', { tag: '@mobile' }, () => {
  test.use(TOUCH_CONTEXT);
  // `isMobile` is not supported by Firefox; WebKit and Chromium tap for real.
  test.skip(({ browserName }) => browserName === 'firefox', 'isMobile is not supported in Firefox');

  test('showControls: a tap moves the crop', async ({ page }) => {
    await setContent(
      page,
      CROPPER('show-controls default-value="100,100,200,100" keyboard-step="10"'),
    );
    await expect(page.locator('[data-part="crop"]')).toBeVisible();
    await page.getByRole('button', { name: 'Move right' }).tap();
    await page.getByRole('button', { name: 'Wider' }).tap();
    expect(await getCrop(page)).toEqual({ x: 110, y: 100, width: 210, height: 100 });
  });
});

// Touch pointer events, so the drag runs on WebKit (`mobile-safari`) and every engine.
test.describe('empty-tortilla-image-cropper touch, every engine', { tag: '@mobile' }, () => {
  test('a touch drag moves the crop and commits once', async ({ page }) => {
    await setContent(page, CROPPER('default-value="100,100,200,100"'));
    await expect(page.locator('[data-part="crop"]')).toBeVisible();
    // The image asks for 400 px and gets them on a desktop: 2 natural px to a display px. A
    // phone is narrower (396 px of image on a Pixel 7, 374 on an iPhone 14), so the scale is
    // read off the image as shown.
    const shown = (await page.locator('[data-part="image"]').boundingBox())!.width;
    const scale = 800 / shown;
    const changes = await spyOnEvent(page, 'emptyTortillaImageCropperChange');
    await page.locator('[data-part="crop"]').evaluate((crop) => {
      const r = crop.getBoundingClientRect();
      const fire = (type: string, dx: number) =>
        crop.dispatchEvent(
          new PointerEvent(type, {
            bubbles: true,
            cancelable: true,
            pointerId: 9,
            pointerType: 'touch',
            isPrimary: true,
            button: type === 'pointermove' ? -1 : 0,
            buttons: type === 'pointerup' ? 0 : 1,
            clientX: r.left + 10 + dx,
            clientY: r.top + 10,
          }),
        );
      fire('pointerdown', 0);
      for (let i = 1; i <= 5; i++) fire('pointermove', i * 10);
      fire('pointerup', 50);
    });
    // 50 display px, in natural px: 100 at half size.
    await expect.poll(async () => (await getCrop(page)).x).toBeCloseTo(100 + 50 * scale, 1);
    expect(await getCrop(page)).toMatchObject({ y: 100, width: 200, height: 100 });
    if (shown === 400) expect((await getCrop(page)).x).toBe(200);
    expect(await changes()).toHaveLength(1);
  });
});
