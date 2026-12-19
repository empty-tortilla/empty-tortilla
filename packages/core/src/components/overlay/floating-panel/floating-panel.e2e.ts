import { test, expect } from '../../../e2e-fixtures';
import {
  setContent,
  runAxe,
  spyOnEvent,
  touchDrag,
  TOUCH_CONTEXT,
  hasTouchInput,
  NO_TOUCH_INPUT,
} from '../../../e2e-utils';
import { paintedFrames, statesOf } from '../../../e2e-frames';

const STYLE = `<style>
  [data-part="panel"] { background: #fff; border: 1px solid #999; box-sizing: border-box; }
  [data-part="header"] { display: flex; align-items: center; gap: 8px; height: 32px; background: #eee; }
  [data-part="title"] { flex: 1; margin: 0; }
  [data-part="resize-handle"] { position: absolute; width: 12px; height: 12px; }
  [data-part="resize-handle"][data-edge="se"] { right: 0; bottom: 0; }
  [data-part="resize-handle"][data-edge="nw"] { left: 0; top: 0; }
  [data-part="resize-handle"][data-edge="e"] { right: 0; top: 50%; }
  [data-part="resize-handle"]:not([data-edge="se"]):not([data-edge="nw"]):not([data-edge="e"]) { display: none; }
</style>`;
const PANEL = (attrs = '', inner = '<p>Body</p>') =>
  `${STYLE}<empty-tortilla-floating-panel heading="Inspector" ${attrs}><button slot="trigger">Open</button>${inner}</empty-tortilla-floating-panel>`;

test.describe('empty-tortilla-floating-panel', () => {
  test('opens from the trigger, positions itself, and closes on Escape returning focus', async ({
    page,
  }) => {
    await setContent(page, PANEL('x="40" y="60" width="300" height="200"'));
    const panel = page.locator('[data-part="panel"]');
    await expect(panel).toBeHidden();
    await page.getByText('Open').click();
    await expect(panel).toBeVisible();
    await expect(panel).toBeFocused();
    const box = (await panel.boundingBox())!;
    expect([box.x, box.y, box.width, box.height]).toEqual([40, 60, 300, 200]);
    await page.keyboard.press('Escape');
    await expect(panel).toBeHidden();
    await expect(page.getByText('Open')).toBeFocused();
  });

  test('dragging the header moves the panel and commits once', async ({ page }) => {
    await setContent(page, PANEL('default-open x="40" y="60" width="300" height="200"'));
    const getMoves = await spyOnEvent(page, 'emptyTortillaFloatingPanelMove');
    const getChanges = await spyOnEvent(page, 'emptyTortillaFloatingPanelChange');
    const header = page.locator('[data-part="header"]');
    const hb = (await header.boundingBox())!;
    await page.mouse.move(hb.x + 150, hb.y + 16);
    await page.mouse.down();
    await page.mouse.move(hb.x + 250, hb.y + 96, { steps: 4 });
    await expect(page.locator('[data-part="panel"]')).toHaveAttribute('data-dragging', 'true');
    await page.mouse.up();
    const box = (await page.locator('[data-part="panel"]').boundingBox())!;
    expect([box.x, box.y]).toEqual([140, 140]);
    expect((await getMoves()).length).toBeGreaterThan(0);
    expect(await getChanges()).toEqual([{ x: 140, y: 140, width: 300, height: 200 }]);
  });

  test('dragging the grip (the move handle) moves the panel too; it stays the keyboard control', async ({
    page,
  }) => {
    await setContent(page, PANEL('default-open x="40" y="60" width="300" height="200"'));
    const getChanges = await spyOnEvent(page, 'emptyTortillaFloatingPanelChange');
    const panel = page.locator('[data-part="panel"]');
    const handle = page.locator('[data-part="move-handle"]');
    const hb = (await handle.boundingBox())!;
    const [cx, cy] = [hb.x + hb.width / 2, hb.y + hb.height / 2];
    await page.mouse.move(cx, cy);
    await page.mouse.down();
    await page.mouse.move(cx + 100, cy + 80, { steps: 4 });
    await expect(panel).toHaveAttribute('data-dragging', 'true');
    await page.mouse.up();
    const box = (await panel.boundingBox())!;
    expect([box.x, box.y]).toEqual([140, 140]);
    expect(await getChanges()).toEqual([{ x: 140, y: 140, width: 300, height: 200 }]);
    // Still a Tab stop, and the arrows still move the panel from it.
    expect(await handle.evaluate((el) => el.tabIndex)).toBe(0);
    await handle.focus();
    await page.keyboard.press('ArrowLeft');
    await expect(panel).toHaveCSS('left', '130px');
  });

  test('a drag cannot leave the viewport; boundary="none" can', async ({ page }) => {
    await setContent(page, PANEL('default-open x="40" y="60" width="300" height="200"'));
    const header = page.locator('[data-part="header"]');
    const hb = (await header.boundingBox())!;
    // The pointer stays inside the window (Firefox stops reporting moves outside it); the
    // deltas are still far larger than the room the panel has.
    await page.mouse.move(hb.x + 150, hb.y + 16);
    await page.mouse.down();
    await page.mouse.move(5, 5, { steps: 3 });
    await page.mouse.up();
    let box = (await page.locator('[data-part="panel"]').boundingBox())!;
    expect([box.x, box.y]).toEqual([0, 0]);
    const vw = await page.evaluate(() => window.innerWidth);
    await page.mouse.move(150, 16);
    await page.mouse.down();
    await page.mouse.move(vw - 5, 16, { steps: 3 });
    await page.mouse.up();
    box = (await page.locator('[data-part="panel"]').boundingBox())!;
    expect(box.x).toBe(vw - 300);

    await setContent(page, PANEL('default-open x="40" y="60" boundary="none"'));
    const hb2 = (await page.locator('[data-part="header"]').boundingBox())!;
    await page.mouse.move(hb2.x + 150, hb2.y + 16);
    await page.mouse.down();
    await page.mouse.move(hb2.x + 50, hb2.y + 16, { steps: 3 });
    await page.mouse.up();
    box = (await page.locator('[data-part="panel"]').boundingBox())!;
    expect(box.x).toBe(-60);
  });

  test('dragging the handles resizes from the right edge; the opposite edge stays put', async ({
    page,
  }) => {
    await setContent(page, PANEL('default-open x="100" y="100" width="300" height="200"'));
    const getChanges = await spyOnEvent(page, 'emptyTortillaFloatingPanelChange');
    const panel = page.locator('[data-part="panel"]');
    const se = page.locator('[data-part="resize-handle"][data-edge="se"]');
    let hb = (await se.boundingBox())!;
    await page.mouse.move(hb.x + 6, hb.y + 6);
    await page.mouse.down();
    await page.mouse.move(hb.x + 66, hb.y + 46, { steps: 3 });
    await expect(panel).toHaveAttribute('data-resizing', 'true');
    await page.mouse.up();
    let box = (await panel.boundingBox())!;
    expect([box.x, box.y, box.width, box.height]).toEqual([100, 100, 360, 240]);
    // The north-west handle moves the top-left corner and shrinks from there.
    const nw = page.locator('[data-part="resize-handle"][data-edge="nw"]');
    hb = (await nw.boundingBox())!;
    await page.mouse.move(hb.x + 6, hb.y + 6);
    await page.mouse.down();
    await page.mouse.move(hb.x + 26, hb.y + 36, { steps: 3 });
    await page.mouse.up();
    box = (await panel.boundingBox())!;
    expect([box.x, box.y, box.width, box.height]).toEqual([120, 130, 340, 210]);
    expect(await getChanges()).toHaveLength(2);
  });

  test('keyboard: the move handle and the resize handle take the arrows', async ({ page }) => {
    await setContent(page, PANEL('default-open x="100" y="100" width="300" height="200"'));
    const panel = page.locator('[data-part="panel"]');
    await page.locator('[data-part="move-handle"]').focus();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Shift+ArrowDown');
    // The model moves at once; the style follows on the next frame, so these assertions retry.
    await expect(panel).toHaveCSS('left', '110px');
    await expect(panel).toHaveCSS('top', '200px');
    await expect(page.locator('[data-part="status"]')).toHaveText('Panel at 110, 200');
    await page.locator('[data-part="resize-handle"][data-edge="se"]').focus();
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowDown');
    await expect(panel).toHaveCSS('width', '290px');
    await expect(panel).toHaveCSS('height', '210px');
  });

  test('absolute strategy positions against the nearest positioned ancestor', async ({ page }) => {
    await setContent(
      page,
      `${STYLE}<div id="box" style="position:relative;margin:50px;width:500px;height:400px;background:#ddd">
        <empty-tortilla-floating-panel heading="Layers" default-open strategy="absolute" x="20" y="30" width="200" height="150"><p>Body</p></empty-tortilla-floating-panel>
      </div>`,
    );
    const outer = (await page.locator('#box').boundingBox())!;
    const box = (await page.locator('[data-part="panel"]').boundingBox())!;
    expect([box.x - outer.x, box.y - outer.y]).toEqual([20, 30]);
    // The boundary is the ancestor: a huge keyboard move stops at its right edge.
    await page.locator('[data-part="move-handle"]').focus();
    for (let i = 0; i < 6; i++) await page.keyboard.press('Shift+ArrowRight');
    await expect(page.locator('[data-part="panel"]')).toHaveCSS('left', '300px');
  });

  test('show() from an external button: Escape returns focus to it', async ({ page }) => {
    await setContent(
      page,
      `${STYLE}<button id="opener">Inspect</button>
      <empty-tortilla-floating-panel heading="Inspector"><p>Body</p></empty-tortilla-floating-panel>`,
    );
    await page.locator('#opener').focus();
    await page.locator('empty-tortilla-floating-panel').evaluate((el: any) => el.show());
    const panel = page.locator('[data-part="panel"]');
    await expect(panel).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(panel).toBeHidden();
    await expect(page.locator('#opener')).toBeFocused();
  });

  test('a wrapper trigger gets focus back on its real button', async ({ page }) => {
    await setContent(
      page,
      `${STYLE}<empty-tortilla-floating-panel heading="Inspector">
        <empty-tortilla-button slot="trigger" label="Open"></empty-tortilla-button><p>Body</p>
      </empty-tortilla-floating-panel>`,
    );
    const real = page.locator('empty-tortilla-button button');
    await real.click();
    const panel = page.locator('[data-part="panel"]');
    await expect(panel).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(panel).toBeHidden();
    await expect(real).toBeFocused();
  });

  test('hide() while focus is in the page leaves focus there', async ({ page }) => {
    await setContent(page, `<input id="field" aria-label="Field" />${PANEL()}`);
    await page.getByText('Open').click();
    await expect(page.locator('[data-part="panel"]')).toBeFocused();
    await page.locator('#field').click();
    await page.keyboard.type('abc');
    await page.locator('empty-tortilla-floating-panel').evaluate((el: any) => el.hide());
    await expect(page.locator('[data-part="panel"]')).toBeHidden();
    await page.evaluate(
      () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
    );
    await expect(page.locator('#field')).toBeFocused();
  });

  test('Escape closes an open popover inside the panel first, and the panel second', async ({
    page,
  }) => {
    await setContent(
      page,
      PANEL(
        'default-open',
        `<empty-tortilla-popover><button slot="trigger" id="pop">Pick</button><div>Choices</div></empty-tortilla-popover>`,
      ),
    );
    const panel = page.locator('[data-part="panel"]').first();
    const pop = page.locator('empty-tortilla-popover [data-part="panel"]');
    await page.locator('#pop').click();
    await expect(pop).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(pop).toBeHidden();
    await expect(panel).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(panel).toBeHidden();
  });

  test('opened from a modal dialog: one Escape closes the panel, the next the dialog', async ({
    page,
  }) => {
    await setContent(
      page,
      `${STYLE}
      <style>[data-part="overlay"]:not([hidden]):not([data-modal="false"]) { position: fixed; inset: 0; }</style>
      <empty-tortilla-dialog id="editor" heading="Editor" default-open>
        <empty-tortilla-floating-panel id="fp" heading="Tools">
          <button slot="trigger" id="open-tools">Tools</button>
          <button id="inner">Inner</button>
        </empty-tortilla-floating-panel>
      </empty-tortilla-dialog>`,
    );
    const fp = page.locator('#fp [data-part="panel"]').first();
    const editor = page.locator('#editor > div > [data-part="overlay"]');
    await page.locator('#open-tools').click();
    await expect(fp).toBeVisible();
    await page.locator('#inner').focus();
    // The panel decides first (its own listener runs before the dialog trap's) and claims it.
    await page.keyboard.press('Escape');
    await expect(fp).toBeHidden();
    // negative check: the dialog did not take the same Escape
    await page.waitForTimeout(100);
    await expect(editor).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(editor).toBeHidden();
  });

  test('a modal confirm opened inside the panel: one Escape closes only the confirm', async ({
    page,
  }) => {
    await setContent(
      page,
      `${STYLE}
      <style>[data-part="overlay"]:not([hidden]):not([data-modal="false"]) { position: fixed; inset: 0; }</style>
      <empty-tortilla-floating-panel id="fp" heading="Tools" default-open>
        <empty-tortilla-dialog id="confirm" heading="Confirm">
          <button slot="trigger" id="ask">Ask</button>
          <button id="ok">OK</button>
        </empty-tortilla-dialog>
      </empty-tortilla-floating-panel>`,
    );
    const fp = page.locator('#fp [data-part="panel"]').first();
    const confirm = page.locator('#confirm [data-part="panel"]');
    await page.locator('#ask').click();
    await expect(confirm).toBeVisible();
    await page.locator('#ok').focus();
    // The confirm is the top layer: its trap decides, the panel around it stays open.
    await page.keyboard.press('Escape');
    await expect(confirm).toBeHidden();
    // negative check: the panel did not take the Escape
    await page.waitForTimeout(100);
    await expect(fp).toBeVisible();
  });

  test('default-open emits no emptyTortillaFloatingPanelOpen on load, like the dialog', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      (window as any).__opens = 0;
      // Capture, so it is listening before anything loads; the panel's own events only (the
      // composed dialog's pass by on their way to being stopped at it).
      document.addEventListener(
        'emptyTortillaFloatingPanelOpen',
        (e) => {
          if ((e.target as Element).tagName === 'EMPTY-TORTILLA-FLOATING-PANEL')
            (window as any).__opens++;
        },
        true,
      );
    });
    await setContent(page, PANEL('default-open'));
    await expect(page.locator('[data-part="panel"]').first()).toBeVisible();
    expect(await page.evaluate(() => (window as any).__opens)).toBe(0);
    // A real open still says so.
    await page.locator('empty-tortilla-floating-panel').evaluate((el: any) => el.hide());
    await expect(page.locator('[data-part="panel"]').first()).toBeHidden();
    await page.locator('empty-tortilla-floating-panel').evaluate((el: any) => el.show());
    await expect.poll(() => page.evaluate(() => (window as any).__opens)).toBe(1);
  });

  test('composes the non-modal dialog: an exit animation is waited for', async ({ page }) => {
    await setContent(
      page,
      `<style>
        @keyframes out { from { opacity: 1; } to { opacity: 0; } }
        [data-part="panel"][data-state="closing"] { animation: out 200ms linear; }
      </style>${PANEL('default-open')}`,
    );
    expect(await page.locator('empty-tortilla-floating-panel empty-tortilla-dialog').count()).toBe(
      1,
    );
    const panel = page.locator('[data-part="panel"]');
    await expect(panel).not.toHaveAttribute('aria-modal');
    await page.locator('[data-part="close-button"]').click();
    await expect(panel).toHaveAttribute('data-state', 'closing');
    await expect(panel).toBeHidden();
    await expect(page.getByText('Open')).toBeFocused();
  });

  test('show() during the exit animation keeps the panel open', async ({ page }) => {
    await setContent(
      page,
      `<style>
        @keyframes out { from { opacity: 1; } to { opacity: 0; } }
        [data-part="panel"][data-state="closing"] { animation: out 300ms linear; }
      </style>${PANEL('default-open')}`,
    );
    await page.locator('[data-part="close-button"]').click();
    await expect(page.locator('[data-part="panel"]')).toHaveAttribute('data-state', 'closing');
    await page.locator('empty-tortilla-floating-panel').evaluate((el: any) => el.show());
    // waits out the 300 ms close animation: the reopen holds
    await page.waitForTimeout(700);
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
    const el = page.locator('empty-tortilla-floating-panel');
    expect(await el.evaluate((e: any) => e.open)).toBe(true);
  });

  test('a flex-column panel lays out header, scrolling body and footer', async ({ page }) => {
    await setContent(
      page,
      `<style>
        [data-part="panel"] { display: flex; flex-direction: column; }
        [data-part="body"] { flex: 1; min-height: 0; overflow: auto; }
      </style>${PANEL('default-open x="40" y="40" width="300" height="200"', `${'<p>Line</p>'.repeat(30)}<button slot="footer">Apply</button>`)}`,
    );
    const panel = (await page.locator('[data-part="panel"]').boundingBox())!;
    const footer = (await page.locator('[data-part="footer"]').boundingBox())!;
    // The panel's 1px border (box-sizing: border-box) sits below the footer.
    expect(Math.round(footer.y + footer.height)).toBe(Math.round(panel.y + panel.height) - 1);
    expect(
      await page.locator('[data-part="body"]').evaluate((el) => el.scrollHeight > el.clientHeight),
    ).toBe(true);
  });

  test("a [data-part='body'] rule styles only the panel's body: the step controls inherit from the panel", async ({
    page,
  }) => {
    await setContent(
      page,
      `<style>
        [data-part="panel"] { color: rgb(0, 90, 0); font-size: 20px; line-height: 30px; }
        [data-part="body"] { color: rgb(120, 20, 20); font-size: 14px; line-height: 20px; }
      </style>${PANEL('default-open step-controls x="20" y="100" width="320" height="260"')}`,
    );
    const style = (sel: string) =>
      page
        .locator(sel)
        .first()
        .evaluate((el) => {
          const cs = getComputedStyle(el);
          return `${cs.color} ${cs.fontSize} ${cs.lineHeight}`;
        });
    await expect(page.locator('[data-part="body"]')).toHaveCount(1);
    expect(await style('[data-part="body"]')).toBe('rgb(120, 20, 20) 14px 20px');
    expect(await style('[data-part="step-controls"]')).toBe('rgb(0, 90, 0) 20px 30px');
    expect(await style('[data-part="resize-handle"]')).toBe('rgb(0, 90, 0) 20px 30px');
  });

  test.describe('kept inside the viewport', () => {
    test('at a 320px viewport the default panel and its close button fit', async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      await setContent(page, PANEL('default-open'));
      const box = (await page.locator('[data-part="panel"]').boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(320);
      const close = (await page.locator('[data-part="close-button"]').boundingBox())!;
      expect(close.x + close.width).toBeLessThanOrEqual(320);
    });

    test('opened from the trigger at 320px, the panel fits', async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      await setContent(page, PANEL('x="200" y="60"'));
      await page.getByText('Open').click();
      const panel = page.locator('[data-part="panel"]');
      await expect(panel).toBeVisible();
      await expect
        .poll(async () => {
          const b = (await panel.boundingBox())!;
          return b.x + b.width;
        })
        .toBeLessThanOrEqual(320);
    });

    test('a shrinking viewport brings the panel back and commits the change', async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 800 });
      await setContent(page, PANEL('default-open x="900" y="400" width="320" height="240"'));
      const getChanges = await spyOnEvent(page, 'emptyTortillaFloatingPanelChange');
      await page.setViewportSize({ width: 320, height: 256 });
      const panel = page.locator('[data-part="panel"]');
      await expect
        .poll(async () => {
          const b = (await panel.boundingBox())!;
          return [b.x >= 0, b.x + b.width <= 320, b.y >= 0, b.y + b.height <= 256];
        })
        .toEqual([true, true, true, true]);
      expect((await getChanges()).length).toBeGreaterThan(0);
      const el = page.locator('empty-tortilla-floating-panel');
      const rect = await el.evaluate((e: any) => [e.x, e.y, e.width, e.height]);
      expect(rect).toEqual([0, 16, 320, 240]);
    });

    test('boundary="none" is left where it is', async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 800 });
      await setContent(page, PANEL('default-open boundary="none" x="900" y="400"'));
      await page.setViewportSize({ width: 320, height: 256 });
      // Two frames: the resize has been handled (and any clamp rendered) by then.
      await page.evaluate(
        () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
      );
      await expect
        .poll(async () => {
          const box = (await page.locator('[data-part="panel"]').boundingBox())!;
          return [box.x, box.y];
        })
        .toEqual([900, 400]);
    });
  });

  test.describe('step controls (non-drag move and resize, WCAG 2.5.7)', () => {
    test('off by default', async ({ page }) => {
      await setContent(page, PANEL('default-open'));
      await expect(page.locator('[data-part="step-controls"]')).toHaveCount(0);
    });

    test('clicking the buttons moves and resizes by keyboardStep and announces', async ({
      page,
    }) => {
      await setContent(
        page,
        PANEL('default-open step-controls x="100" y="100" width="300" height="200"'),
      );
      const getChanges = await spyOnEvent(page, 'emptyTortillaFloatingPanelChange');
      const panel = page.locator('[data-part="panel"]');
      await page.getByRole('button', { name: 'Move right' }).click();
      await page.getByRole('button', { name: 'Move down' }).click();
      await expect(panel).toHaveCSS('left', '110px');
      await expect(panel).toHaveCSS('top', '110px');
      await expect(page.locator('[data-part="status"]')).toHaveText('Panel at 110, 110');
      await page.getByRole('button', { name: 'Wider' }).click();
      await page.getByRole('button', { name: 'Shorter' }).click();
      await expect(panel).toHaveCSS('width', '310px');
      await expect(panel).toHaveCSS('height', '190px');
      await expect(page.locator('[data-part="status"]')).toHaveText('Panel 310 by 190');
      await page.getByRole('button', { name: 'Move left' }).click();
      await page.getByRole('button', { name: 'Move up' }).click();
      await page.getByRole('button', { name: 'Narrower' }).click();
      await page.getByRole('button', { name: 'Taller' }).click();
      // The last click's render may still be pending: wait for it before measuring.
      await expect(panel).toHaveCSS('height', '200px');
      const box = (await panel.boundingBox())!;
      expect([box.x, box.y, box.width, box.height]).toEqual([100, 100, 300, 200]);
      expect(await getChanges()).toHaveLength(8);
    });

    test('movable=false and resizable=false drop their buttons; the group is named', async ({
      page,
    }) => {
      await setContent(page, PANEL('default-open step-controls movable="false"'));
      await expect(page.getByRole('button', { name: 'Move right' })).toHaveCount(0);
      await expect(page.getByRole('button', { name: 'Wider' })).toHaveCount(1);
      await expect(page.getByRole('group', { name: 'Move and resize' })).toBeVisible();
      expect((await runAxe(page)).violations).toEqual([]);
    });
  });

  test('axe audit passes', async ({ page }) => {
    await setContent(page, PANEL('default-open'));
    expect((await runAxe(page)).violations).toEqual([]);
  });

  test('visual: floating panel', async ({ page }) => {
    await setContent(page, PANEL('default-open x="40" y="40" width="300" height="200"'));
    await expect(page).toHaveScreenshot('floating-panel.png');
  });
});

// Real touch, through the engine's protocol: the browser's own pan decision runs, which synthetic events skip.
test.describe('empty-tortilla-floating-panel touch', { tag: '@mobile' }, () => {
  test.skip(({ browserName }) => !hasTouchInput(browserName), NO_TOUCH_INPUT);
  test.use(TOUCH_CONTEXT);

  test('a finger dragging the title text of a `heading` panel moves it', async ({ page }) => {
    await setContent(page, PANEL('default-open x="20" y="100" width="300" height="200"'));
    const getChanges = await spyOnEvent(page, 'emptyTortillaFloatingPanelChange');
    // The `heading` prop is text directly in the title slot's display:contents fallback, which
    // the header's touch-action does not reach in Chromium.
    const title = (await page.locator('[data-part="title"]').boundingBox())!;
    const from = { x: title.x + 8, y: title.y + title.height / 2 };
    // The panel travels with the finger that holds its title.
    await touchDrag(page, from, { x: from.x, y: from.y + 200 }, { steps: 12, follows: true });
    const el = page.locator('empty-tortilla-floating-panel');
    await expect.poll(() => el.evaluate((e: any) => e.y)).toBe(300);
    expect(await getChanges()).toHaveLength(1);
  });

  test('tapping the step controls moves the panel', async ({ page }) => {
    await setContent(page, PANEL('default-open step-controls x="20" y="100"'));
    await page.getByRole('button', { name: 'Move down' }).tap();
    const el = page.locator('empty-tortilla-floating-panel');
    await expect.poll(() => el.evaluate((e: any) => e.y)).toBe(110);
  });
});

test.describe('empty-tortilla-floating-panel — the first painted frame (2026-11-22)', () => {
  test('a panel that loads open outside the viewport paints its first frame inside, focused', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 800, height: 600 });
    const markup = `<empty-tortilla-floating-panel default-open label="Tools" x="700" y="40" width="300" height="200">
      <p>Body</p></empty-tortilla-floating-panel>`;
    // Loads the components' code first (the lazy build fetches it on first use).
    await setContent(page, `<div id="host">${markup}</div>`);
    const painted = await paintedFrames(page, markup, () => {
      const panel = document.querySelector<HTMLElement>('#host [data-part="panel"]');
      if (!panel?.checkVisibility({ visibilityProperty: true, checkVisibilityCSS: true }))
        return null;
      const r = panel.getBoundingClientRect();
      return { right: Math.round(r.right), focused: document.activeElement === panel };
    });
    // Clamped and focused a frame late, it used to paint one frame cut off at the right edge.
    expect(statesOf(painted)).toEqual([{ right: 800, focused: true }]);
  });
});
