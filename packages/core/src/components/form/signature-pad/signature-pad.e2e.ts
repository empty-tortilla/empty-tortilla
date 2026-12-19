import { test, expect, type Page } from '../../../e2e-fixtures';
import {
  setContent,
  runAxe,
  spyOnEvent,
  touchInput,
  TOUCH_CONTEXT,
  exposeInternals,
  submitNatively,
  hasTouchInput,
  NO_TOUCH_INPUT,
} from '../../../e2e-utils';

/**
 * Browser-level behaviour for `empty-tortilla-signature-pad` — the part mock-doc has none of:
 * a real canvas, a real pointer stroke, a real data URL, and the value reaching a form.
 *
 * Naming, states, clearing and the error contract are covered in `signature-pad.spec.ts`.
 */
const PAD = (attrs = '') => `
  <form id="frm">
    <empty-tortilla-signature-pad id="pad" name="signature" label="Sign here" ${attrs}></empty-tortilla-signature-pad>
    <button type="submit">Send</button>
  </form>`;

const stroke = async (page: Page) => {
  const box = (await page.locator('[data-part="canvas"]').boundingBox())!;
  await page.mouse.move(box.x + 20, box.y + 40);
  await page.mouse.down();
  await page.mouse.move(box.x + 120, box.y + 60, { steps: 6 });
  await page.mouse.move(box.x + 200, box.y + 30, { steps: 6 });
  await page.mouse.up();
};

test.describe('empty-tortilla-signature-pad', () => {
  test('a pointer stroke produces a PNG data URL, marks the pad signed and announces it', async ({
    page,
  }) => {
    await setContent(page, PAD());
    const events = await spyOnEvent(page, 'emptyTortillaSignaturePadChange');
    await stroke(page);
    await expect.poll(async () => (await events()).length).toBe(1);
    const value = (await events())[0] as string;
    expect(value).toMatch(/^data:image\/png;base64,/);
    await expect(
      page.locator('[data-empty-tortilla-component-name="signature-pad"]'),
    ).toHaveAttribute('data-state', 'signed');
    await expect(page.locator('[data-part="status"]')).toHaveText('Signature updated');
    await expect(page.locator('[data-part="clear-button"]')).toBeEnabled();
    // Something was actually drawn: the bitmap is not blank.
    const painted = await page.locator('[data-part="canvas"]').evaluate((c) => {
      const ctx = (c as HTMLCanvasElement).getContext('2d')!;
      const data = ctx.getImageData(
        0,
        0,
        (c as HTMLCanvasElement).width,
        (c as HTMLCanvasElement).height,
      ).data;
      for (let i = 3; i < data.length; i += 4) if (data[i] > 0) return true;
      return false;
    });
    expect(painted).toBe(true);
  });

  test('the value is submitted with the form under its name', async ({ page }) => {
    await setContent(page, PAD());
    await stroke(page);
    await expect(page.locator('[data-part="clear-button"]')).toBeEnabled();
    const submitted = await page.evaluate(() => {
      const form = document.getElementById('frm') as HTMLFormElement;
      const fd = new FormData(form);
      return String(fd.get('signature') ?? '').slice(0, 22);
    });
    expect(submitted).toBe('data:image/png;base64,');
  });

  test('required blocks submission until signed, and clearing empties it again', async ({
    page,
  }) => {
    await setContent(page, PAD('required'));
    const valid = () =>
      page.evaluate(() => (document.getElementById('frm') as HTMLFormElement).checkValidity());
    expect(await valid()).toBe(false);
    await stroke(page);
    await expect(page.locator('[data-part="clear-button"]')).toBeEnabled();
    expect(await valid()).toBe(true);
    await page.locator('[data-part="clear-button"]').click();
    await expect(page.locator('[data-part="status"]')).toHaveText('Signature cleared');
    expect(await valid()).toBe(false);
  });

  test('a readonly pad ignores strokes', async ({ page }) => {
    await setContent(page, PAD('readonly'));
    const events = await spyOnEvent(page, 'emptyTortillaSignaturePadChange');
    await stroke(page);
    // negative check: a readonly pad emits nothing
    await page.waitForTimeout(100);
    expect(await events()).toHaveLength(0);
  });

  test('passes axe', async ({ page }) => {
    await setContent(page, PAD('helper-text="Or type your name below"'));
    expect((await runAxe(page)).violations).toEqual([]);
  });
});

const inked = (page: Page) =>
  page.locator('[data-part="canvas"]').evaluate((c) => {
    const cv = c as HTMLCanvasElement;
    const data = cv.getContext('2d')!.getImageData(0, 0, cv.width, cv.height).data;
    let n = 0;
    for (let i = 3; i < data.length; i += 4) if (data[i] > 0) n++;
    return n;
  });

test.describe('empty-tortilla-signature-pad — B10', () => {
  test('Enter on Clear keeps focus on the button', async ({ page }) => {
    await setContent(page, PAD());
    await stroke(page);
    const clear = page.locator('[data-part="clear-button"]');
    await expect(clear).not.toHaveAttribute('aria-disabled', 'true');
    await clear.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-part="status"]')).toHaveText('Signature cleared');
    await expect(clear).toBeFocused();
    await expect(clear).toHaveAttribute('aria-disabled', 'true');
  });

  test('a required, empty pad blocks a native submit by focusing the pad with its message', async ({
    page,
    browserName,
  }) => {
    await exposeInternals(page);
    await setContent(page, PAD('required required-message="Please sign"'));
    const result = await submitNatively(page, '#pad', '[data-part="canvas"]', '#frm');
    expect(result.submitted).toBe(false);
    // Firefox focuses the anchor too, but still logs the host as "not focusable".
    if (browserName === 'chromium') expect(result.notFocusable).toBe(false);
    expect(result.focusOnAnchor).toBe(true);
    expect(result.validationMessage).toBe('Please sign');
  });

  test('a currentColor pen inks in the canvas colour', async ({ page }) => {
    await setContent(
      page,
      `<style>[data-part="canvas"] { color: rgb(0, 128, 255); }</style>${PAD('pen-color="currentColor" pen-width="6"')}`,
    );
    await stroke(page);
    const rgb = await page.locator('[data-part="canvas"]').evaluate((c) => {
      const cv = c as HTMLCanvasElement;
      const data = cv.getContext('2d')!.getImageData(0, 0, cv.width, cv.height).data;
      for (let i = 3; i < data.length; i += 4)
        if (data[i] === 255) return [data[i - 3], data[i - 2], data[i - 1]];
      return null;
    });
    expect(rgb).toEqual([0, 128, 255]);
  });
});

test.describe('empty-tortilla-signature-pad HiDPI — B10', () => {
  test.use({ deviceScaleFactor: 2 });

  test('changing width redraws the strokes at the pixel ratio', async ({ page }) => {
    await setContent(page, PAD());
    await stroke(page);
    await expect(page.locator('[data-part="clear-button"]')).not.toHaveAttribute(
      'aria-disabled',
      'true',
    );
    expect(await inked(page)).toBeGreaterThan(0);
    await page.evaluate(() => ((document.getElementById('pad') as any).width = 300));
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r(null))));
    const canvas = page.locator('[data-part="canvas"]');
    const info = await canvas.evaluate((c) => {
      const cv = c as HTMLCanvasElement;
      const ctx = cv.getContext('2d')!;
      return { width: cv.width, a: ctx.getTransform().a, cap: ctx.lineCap };
    });
    expect(info).toEqual({ width: 600, a: 2, cap: 'round' });
    expect(await inked(page)).toBeGreaterThan(0);
  });
});

// Real touch, through the engine's protocol: a second finger is a second, non-primary pointer.
test.describe('empty-tortilla-signature-pad touch', { tag: '@mobile' }, () => {
  test.skip(({ browserName }) => !hasTouchInput(browserName), NO_TOUCH_INPUT);
  test.use(TOUCH_CONTEXT);

  test('a second finger (or a palm) while signing neither draws nor breaks the stroke', async ({
    page,
  }) => {
    await setContent(page, PAD());
    const box = (await page.locator('[data-part="canvas"]').boundingBox())!;
    const a = (i: number) => ({ x: box.x + 20 + i * 20, y: box.y + 30, id: 1 });
    const b = (i: number) => ({ x: box.x + 30 + i * 20, y: box.y + 110, id: 2 });
    const touch = await touchInput(page);
    const frame = () => page.evaluate(() => new Promise((r) => requestAnimationFrame(r)));
    await touch.set([a(0)]);
    for (let i = 1; i <= 2; i++) {
      await touch.set([a(i)]);
      await frame();
    }
    // Finger B lands and both move together.
    for (let i = 3; i <= 7; i++) {
      await touch.set([a(i), b(i - 3)]);
      await frame();
    }
    // B lifts first, then A finishes the stroke.
    await touch.set([a(8)]);
    await frame();
    await touch.release();
    const svg = (await page.locator('#pad').evaluate((el: any) => el.toSVG())) as string;
    const paths = svg.match(/<path [^>]*d="([^"]+)"/g) ?? [];
    expect(paths).toHaveLength(1);
    // Every point of the one path lies on finger A's line (y = 30 css px, not B's 110), and the
    // path starts where A landed: in the drawing's own units (the SVG's viewBox), so scale the
    // css offsets by drawing size / rendered size.
    const [, vw, vh] = svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/)!.map(Number);
    const sx = vw / box.width;
    const sy = vh / box.height;
    const pts = [...paths[0]!.matchAll(/[ML]([\d.]+) ([\d.]+)/g)].map((m) => ({
      x: Number(m[1]),
      y: Number(m[2]),
    }));
    expect(pts.length).toBeGreaterThan(3);
    for (const p of pts) expect(Math.abs(p.y - 30 * sy)).toBeLessThan(1);
    expect(Math.abs(pts[0].x - 20 * sx)).toBeLessThan(1);
  });
});

// The CDP suite above is Chromium-only. This one dispatches touch pointer events, so the
// same stroke runs on WebKit (`mobile-safari`) and every other engine.
test.describe('empty-tortilla-signature-pad touch, every engine', { tag: '@mobile' }, () => {
  test('a touch stroke draws, sets the value and does not scroll the page', async ({ page }) => {
    await setContent(page, PAD());
    const result = await page.locator('[data-part="canvas"]').evaluate((canvas) => {
      const r = canvas.getBoundingClientRect();
      const fire = (type: string, x: number, y: number) => {
        const e = new PointerEvent(type, {
          bubbles: true,
          cancelable: true,
          pointerId: 7,
          pointerType: 'touch',
          isPrimary: true,
          button: type === 'pointermove' ? -1 : 0,
          buttons: type === 'pointerup' ? 0 : 1,
          clientX: r.left + x,
          clientY: r.top + y,
        });
        canvas.dispatchEvent(e);
        return e.defaultPrevented;
      };
      const prevented = fire('pointerdown', 20, 40);
      for (let i = 1; i <= 6; i++) fire('pointermove', 20 + i * 25, 40 + i * 4);
      fire('pointerup', 170, 64);
      return { prevented, touchAction: getComputedStyle(canvas).touchAction };
    });
    expect(result).toEqual({ prevented: true, touchAction: 'none' });
    await expect
      .poll(() => page.locator('#pad').evaluate((el: any) => String(el.value).slice(0, 22)))
      .toBe('data:image/png;base64,');
  });
});
