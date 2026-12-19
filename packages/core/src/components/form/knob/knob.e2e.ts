import { test, expect } from '../../../e2e-fixtures';
import {
  setContent,
  runAxe,
  spyOnEvent,
  touchInput,
  TOUCH_CONTEXT,
  hasTouchInput,
  NO_TOUCH_INPUT,
} from '../../../e2e-utils';

const STYLE = `<style>
  [data-part="dial"] { width: 120px; height: 120px; border-radius: 50%; background: #ddd; position: relative; }
</style>`;
// 50 unless `attrs` sets a value: of two `value` attributes the parser keeps the first.
const KNOB = (attrs = '') =>
  `${STYLE}<empty-tortilla-knob label="Volume" ${/(^|\s)value=/.test(attrs) ? '' : 'value="50" '}${attrs}></empty-tortilla-knob>`;

test.describe('empty-tortilla-knob', () => {
  test('renders a slider dial with the value model and the angle', async ({ page }) => {
    await setContent(page, KNOB());
    const dial = page.locator('[data-part="dial"]');
    await expect(dial).toHaveAttribute('role', 'slider');
    await expect(dial).toHaveAttribute('aria-valuenow', '50');
    await expect(dial).toHaveAttribute('data-percent', '50');
    const angle = await dial.evaluate((el) =>
      (el as HTMLElement).style.getPropertyValue('--empty-tortilla-knob-angle'),
    );
    expect(angle).toBe('0deg');
  });

  test('keys turn the dial and commit', async ({ page }) => {
    await setContent(page, KNOB('step="5"'));
    const getChanges = await spyOnEvent(page, 'emptyTortillaKnobChange');
    const dial = page.locator('[data-part="dial"]');
    await dial.focus();
    await page.keyboard.press('ArrowUp');
    await expect(dial).toHaveAttribute('aria-valuenow', '55');
    await page.keyboard.press('PageDown');
    await expect(dial).toHaveAttribute('aria-valuenow', '5');
    await page.keyboard.press('End');
    await expect(dial).toHaveAttribute('aria-valuenow', '100');
    expect(await getChanges()).toEqual([55, 5, 100]);
  });

  test('a pointer drag turns the dial by angle and commits on release', async ({ page }) => {
    await setContent(page, KNOB());
    const getInputs = await spyOnEvent(page, 'emptyTortillaKnobInput');
    const getChanges = await spyOnEvent(page, 'emptyTortillaKnobChange');
    const dial = page.locator('[data-part="dial"]');
    const box = (await dial.boundingBox())!;
    const cx = box.x + box.width / 2;
    const cy = box.y + box.height / 2;
    // Three o'clock is +90°: from −135° over a 270° sweep, that is 225/270 ≈ 83%.
    await page.mouse.move(cx, cy - 40);
    await page.mouse.down();
    await page.mouse.move(cx + 40, cy, { steps: 5 });
    await expect(dial).toHaveAttribute('data-dragging', 'true');
    await page.mouse.up();
    await expect(dial).not.toHaveAttribute('data-dragging', 'true');
    const now = Number(await dial.getAttribute('aria-valuenow'));
    expect(now).toBeGreaterThan(80);
    expect(now).toBeLessThan(87);
    expect((await getInputs()).length).toBeGreaterThan(0);
    expect(await getChanges()).toHaveLength(1);
  });

  test('a drag into the dead zone stays at the nearer end', async ({ page }) => {
    await setContent(page, KNOB('value="95"'));
    const dial = page.locator('[data-part="dial"]');
    const box = (await dial.boundingBox())!;
    const cx = box.x + box.width / 2;
    const cy = box.y + box.height / 2;
    // Straight down is 180°: past the +135° end, inside the gap at the bottom.
    await page.mouse.move(cx + 40, cy + 20);
    await page.mouse.down();
    await page.mouse.move(cx, cy + 45, { steps: 4 });
    await page.mouse.up();
    await expect(dial).toHaveAttribute('aria-valuenow', '100');
  });

  test('submits its value in a form and resets', async ({ page }) => {
    await setContent(
      page,
      `<form id="f">${KNOB('name="vol" default-value="30"')}<button type="submit">go</button></form>`,
    );
    const read = () =>
      page.evaluate(() => new FormData(document.querySelector<HTMLFormElement>('#f')!).get('vol'));
    expect(await read()).toBe('50');
    await page.locator('[data-part="dial"]').focus();
    await page.keyboard.press('ArrowUp');
    expect(await read()).toBe('51');
    await page.evaluate(() => document.querySelector<HTMLFormElement>('#f')!.reset());
    expect(await read()).toBe('30');
  });

  test('axe audit passes', async ({ page }) => {
    await setContent(page, KNOB('show-output'));
    expect((await runAxe(page)).violations).toEqual([]);
  });

  test('visual: knob at rest', async ({ page }) => {
    await setContent(page, KNOB('show-output'));
    await expect(page).toHaveScreenshot('knob-rest.png');
  });
});

test.describe('empty-tortilla-knob — B10', () => {
  const geometry = async (page: import('@playwright/test').Page) => {
    const box = (await page.locator('[data-part="dial"]').boundingBox())!;
    const cx = box.x + box.width / 2;
    const cy = box.y + box.height / 2;
    // A point at `deg` clockwise from twelve o'clock, `r` px out.
    const at = (deg: number, r = 45) => {
      const rad = (deg * Math.PI) / 180;
      return { x: cx + r * Math.sin(rad), y: cy - r * Math.cos(rad) };
    };
    return { at };
  };

  test('a slotted label names the dial, and a click on it focuses the dial', async ({ page }) => {
    await setContent(
      page,
      `${STYLE}<empty-tortilla-knob value="20"><span slot="label">Volume</span></empty-tortilla-knob>`,
    );
    const dial = page.getByRole('slider', { name: 'Volume' });
    await expect(dial).toBeVisible();
    await page.getByText('Volume').click();
    await expect(dial).toBeFocused();
    expect((await runAxe(page)).violations).toEqual([]);
  });

  test('a right-click changes nothing', async ({ page }) => {
    await setContent(
      page,
      `${STYLE}<empty-tortilla-knob label="Volume" value="100"></empty-tortilla-knob>`,
    );
    const changes = await spyOnEvent(page, 'emptyTortillaKnobChange');
    const { at } = await geometry(page);
    const p = at(-90);
    await page.mouse.click(p.x, p.y, { button: 'right' });
    await expect(page.locator('[data-part="dial"]')).toHaveAttribute('aria-valuenow', '100');
    expect(await changes()).toEqual([]);
  });

  test('a drag past the start, on through the dead zone, stays at the start', async ({ page }) => {
    await setContent(page, KNOB('value="0"'));
    const dial = page.locator('[data-part="dial"]');
    // Every value the drag turns it to, as it happens: `aria-valuenow` shows each one a render
    // later, so a read just after a move can still show the one before it.
    const inputs = await spyOnEvent<number>(page, 'emptyTortillaKnobInput');
    const { at } = await geometry(page);
    const start = at(-135);
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    // Anticlockwise from −135° to −240° (= +120°, back on the arc near the far end).
    for (let deg = -140; deg >= -240; deg -= 5) {
      const p = at(deg);
      await page.mouse.move(p.x, p.y);
    }
    await page.mouse.up();
    // It never left the start.
    expect(await inputs()).toEqual([]);
    await expect(dial).toHaveAttribute('aria-valuenow', '0');
    // Coming back onto the arc from the start side turns it again.
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    const p = at(-90);
    await page.mouse.move(p.x, p.y, { steps: 5 });
    await page.mouse.up();
    // Past 10 (−90° is a sixth of the sweep on: about 17), waited for as above.
    await expect(dial).toHaveAttribute('aria-valuenow', /^(1[1-9]|[2-9]\d|100)$/);
  });

  test('wound more than a full turn past the end, it turns again as soon as it comes back across that end', async ({
    page,
  }) => {
    await setContent(page, KNOB('value="100"'));
    const dial = page.locator('[data-part="dial"]');
    const { at } = await geometry(page);
    // Press at the end (+135°), wind clockwise one and a half turns past it…
    const end = at(135);
    await page.mouse.move(end.x, end.y);
    await page.mouse.down();
    for (let deg = 140; deg <= 135 + 540; deg += 10) {
      const p = at(deg);
      await page.mouse.move(p.x, p.y);
    }
    await expect(dial).toHaveAttribute('aria-valuenow', '100');
    // …then back anticlockwise into the dead zone, across the end to +90° on the arc.
    for (let deg = 135 + 540; deg >= 360 + 90; deg -= 10) {
      const p = at(deg);
      await page.mouse.move(p.x, p.y);
    }
    const back = at(90);
    await page.mouse.move(back.x, back.y);
    await page.mouse.up();
    // +90° is a sixth of the sweep short of the end: about 83, not still pinned at 100. Waited
    // for: `aria-valuenow` shows the last move a render later.
    await expect(dial).toHaveAttribute('aria-valuenow', /^(79|8[0-7])$/);
  });
});

// Real touch, through the engine's protocol: each finger is its own pointer, the second one non-primary.
test.describe('empty-tortilla-knob touch', { tag: '@mobile' }, () => {
  test.skip(({ browserName }) => !hasTouchInput(browserName), NO_TOUCH_INPUT);
  test.use(TOUCH_CONTEXT);

  test('two knobs turn at once, one finger each', async ({ page }) => {
    await setContent(
      page,
      `${STYLE}<empty-tortilla-knob id="a" label="A" value="50"></empty-tortilla-knob>
      <empty-tortilla-knob id="b" label="B" value="50"></empty-tortilla-knob>`,
    );
    const centre = async (sel: string) => {
      const r = (await page.locator(`${sel} [data-part="dial"]`).boundingBox())!;
      return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    };
    const ca = await centre('#a');
    const cb = await centre('#b');
    // Finger 1 on A's upper right, finger 2 on B's upper left; both sweep downwards, so A
    // turns clockwise (up) and B anticlockwise (down).
    const a = (i: number) => ({ x: ca.x + 40 + i * 2, y: ca.y - 40 + i * 8, id: 1 });
    const b = (i: number) => ({ x: cb.x - 40 - i * 2, y: cb.y - 40 + i * 8, id: 2 });
    const touch = await touchInput(page);
    const frame = () => page.evaluate(() => new Promise((r) => requestAnimationFrame(r)));
    await touch.set([a(0)]);
    await frame();
    await touch.set([a(0), b(0)]);
    await frame();
    for (let i = 1; i <= 5; i++) {
      await touch.set([a(i), b(i)]);
      await frame();
    }
    await touch.release();
    const value = (sel: string) =>
      page.locator(`${sel} [data-part="dial"]`).getAttribute('aria-valuenow');
    expect(Number(await value('#a'))).toBeGreaterThan(50);
    // The second finger is not refused because the first is still down on another control.
    expect(Number(await value('#b'))).toBeLessThan(50);
  });
});
