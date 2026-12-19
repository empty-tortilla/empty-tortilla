import { test, expect } from '../../../e2e-fixtures';
import {
  setContent,
  runAxe,
  spyOnEvent,
  moveElement,
  touchDrag,
  touchInput,
  TOUCH_CONTEXT,
  hasTouchInput,
  NO_TOUCH_INPUT,
  isWebKit,
  WEBKIT_NO_PAN,
} from '../../../e2e-utils';

const SHEET_STYLE = `
  <style>
    [data-part="overlay"]:not([hidden]) {
      position: fixed; inset: 0; display: flex;
      background: rgba(0,0,0,0.5);
    }
    [data-part="panel"][data-side="right"]  { margin-left: auto; width: 320px; height: 100%; background: #fff; }
    [data-part="panel"][data-side="left"]   { margin-right: auto; width: 320px; height: 100%; background: #fff; }
    [data-part="panel"][data-side="bottom"] { margin-top: auto; width: 100%; min-height: 200px; background: #fff; }
    [data-part="panel"][data-side="top"]    { margin-bottom: auto; width: 100%; min-height: 200px; background: #fff; }
  </style>
`;

test.describe('empty-tortilla-sheet', { tag: '@mobile' }, () => {
  // ── default state ──────────────────────────────────────────────────────

  test('sheet is hidden by default', async ({ page }) => {
    await setContent(
      page,
      `
      <empty-tortilla-sheet heading="Settings">
        <p>Sheet content</p>
      </empty-tortilla-sheet>
    `,
    );
    await expect(page.locator('[data-part="overlay"]')).toBeHidden();
  });

  test('clicking trigger opens the sheet', async ({ page }) => {
    await setContent(
      page,
      `${SHEET_STYLE}
      <empty-tortilla-sheet heading="Settings">
        <button slot="trigger">Open</button>
        <p>Sheet content</p>
      </empty-tortilla-sheet>
    `,
    );
    await page.locator('button[slot="trigger"]').click();
    await expect(page.locator('[data-part="overlay"]')).toBeVisible();
    await expect(page.locator('[data-part="panel"]')).toHaveAttribute('data-state', 'open');
  });

  test('close button closes the sheet', async ({ page }) => {
    await setContent(
      page,
      `${SHEET_STYLE}
      <empty-tortilla-sheet heading="Settings" default-open>
        <p>Sheet content</p>
      </empty-tortilla-sheet>
    `,
    );
    await expect(page.locator('[data-part="overlay"]')).toBeVisible();
    await page.locator('[data-part="close-button"]').click();
    await expect(page.locator('[data-part="overlay"]')).toBeHidden();
  });

  test('Escape key closes the sheet', async ({ page }) => {
    await setContent(
      page,
      `${SHEET_STYLE}
      <empty-tortilla-sheet heading="Settings" default-open>
        <p>Sheet content</p>
      </empty-tortilla-sheet>
    `,
    );
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-part="overlay"]')).toBeHidden();
  });

  test('Escape closes an inner popover first (its events reach the page), the sheet second', async ({
    page,
  }) => {
    await setContent(
      page,
      `${SHEET_STYLE}
      <empty-tortilla-sheet heading="Settings" default-open>
        <empty-tortilla-popover>
          <button slot="trigger" id="pop">Pick</button>
          <div>Choices</div>
        </empty-tortilla-popover>
      </empty-tortilla-sheet>`,
    );
    const getPopClose = await spyOnEvent(page, 'emptyTortillaPopoverClose');
    const getSheetClose = await spyOnEvent(page, 'emptyTortillaSheetClose');
    const overlay = page.locator('[data-part="overlay"]');
    const pop = page.locator('empty-tortilla-popover [data-part="panel"]');
    await page.locator('#pop').click();
    await expect(pop).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(pop).toBeHidden();
    await expect(overlay).toBeVisible();
    // The popover's own close event still reaches the page; the sheet has not closed.
    expect((await getPopClose()).length).toBe(1);
    expect(await getSheetClose()).toEqual([]);
    await page.keyboard.press('Escape');
    await expect(overlay).toBeHidden();
    await expect.poll(async () => (await getSheetClose()).length).toBe(1);
  });

  test('a dialog nested in the sheet: its close keeps the sheet open and reaches the page', async ({
    page,
  }) => {
    await setContent(
      page,
      `${SHEET_STYLE}
      <empty-tortilla-sheet id="sh" heading="Settings" default-open>
        <empty-tortilla-dialog id="inner" heading="Details"><p>More</p></empty-tortilla-dialog>
      </empty-tortilla-sheet>`,
    );
    await page.evaluate(() => {
      (window as any).__closes = [];
      document.addEventListener('emptyTortillaDialogClose', (e) =>
        (window as any).__closes.push((e.target as Element).id),
      );
    });
    const getSheetClose = await spyOnEvent(page, 'emptyTortillaSheetClose');
    const inner = page.locator('#inner');
    await inner.evaluate((el: any) => (el.open = true));
    await expect(inner.locator('[data-part="panel"]')).toBeVisible();
    await inner.evaluate((el: any) => (el.open = false));
    await expect(inner.locator('[data-part="panel"]')).toBeHidden();
    // negative check: the nested dialog's close did not close the sheet
    await page.waitForTimeout(100);
    // Same event names as the sheet's composed dialog: only that one's own close closes it.
    expect(await page.locator('#sh').evaluate((el: any) => el.open)).toBe(true);
    // The sheet's own overlay comes first in document order; the nested dialog's is inside it.
    await expect(page.locator('[data-part="overlay"]').first()).toBeVisible();
    expect(await page.evaluate(() => (window as any).__closes)).toEqual(['inner']);
    expect(await getSheetClose()).toEqual([]);
  });

  test('show() during the exit animation keeps the sheet open', async ({ page }) => {
    await setContent(
      page,
      `${SHEET_STYLE}
      <style>
        @keyframes out { from { opacity: 1; } to { opacity: 0; } }
        [data-part="panel"][data-state="closing"] { animation: out 300ms linear; }
      </style>
      <empty-tortilla-sheet heading="Settings" default-open><button>Inside</button></empty-tortilla-sheet>`,
    );
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-part="panel"]')).toHaveAttribute('data-state', 'closing');
    await page.locator('empty-tortilla-sheet').evaluate((el: any) => el.show());
    // waits out the 300 ms close animation and the 500 ms close cap: the reopen holds
    await page.waitForTimeout(700);
    await expect(page.locator('[data-part="overlay"]')).toBeVisible();
    expect(await page.locator('empty-tortilla-sheet').evaluate((el: any) => el.open)).toBe(true);
  });

  test('clicking overlay closes the sheet', async ({ page }) => {
    await setContent(
      page,
      `${SHEET_STYLE}
      <empty-tortilla-sheet heading="Settings" default-open>
        <p>Sheet content</p>
      </empty-tortilla-sheet>
    `,
    );
    await page.locator('[data-part="overlay"]').click({ position: { x: 5, y: 5 } });
    await expect(page.locator('[data-part="overlay"]')).toBeHidden();
  });

  test('closeOnOverlayClick=false keeps sheet open on overlay click', async ({ page }) => {
    await setContent(
      page,
      `${SHEET_STYLE}
      <empty-tortilla-sheet heading="Settings" default-open close-on-overlay-click="false">
        <p>Sheet content</p>
      </empty-tortilla-sheet>
    `,
    );
    await page.locator('[data-part="overlay"]').click({ position: { x: 5, y: 5 } });
    await expect(page.locator('[data-part="overlay"]')).toBeVisible();
  });

  // ── side prop ──────────────────────────────────────────────────────────

  test('panel has data-side="right" by default', async ({ page }) => {
    await setContent(
      page,
      `
      <empty-tortilla-sheet heading="Settings" default-open>
        <p>Content</p>
      </empty-tortilla-sheet>
    `,
    );
    await expect(page.locator('[data-part="panel"]')).toHaveAttribute('data-side', 'right');
  });

  test('panel reflects side="left"', async ({ page }) => {
    await setContent(
      page,
      `
      <empty-tortilla-sheet heading="Navigation" side="left" default-open>
        <p>Nav</p>
      </empty-tortilla-sheet>
    `,
    );
    await expect(page.locator('[data-part="panel"]')).toHaveAttribute('data-side', 'left');
  });

  // ── keyboard: focus trap ───────────────────────────────────────────────

  test('Tab cycles focus within the sheet', async ({ page }) => {
    await setContent(
      page,
      `${SHEET_STYLE}
      <empty-tortilla-sheet heading="Settings" default-open>
        <button id="btn1">First</button>
        <button id="btn2">Second</button>
      </empty-tortilla-sheet>
    `,
    );
    await expect(page.locator('[data-part="overlay"]')).toBeVisible();
    // close-button is first focusable; Tab → btn1 → btn2 → wraps to close-button
    await page.keyboard.press('Tab');
    await expect(page.locator('#btn1')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('#btn2')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('[data-part="close-button"]')).toBeFocused();
  });

  test('Shift+Tab cycles focus backwards within the sheet', async ({ page }) => {
    await setContent(
      page,
      `${SHEET_STYLE}
      <empty-tortilla-sheet heading="Settings" default-open>
        <button id="btn1">First</button>
      </empty-tortilla-sheet>
    `,
    );
    await expect(page.locator('[data-part="overlay"]')).toBeVisible();
    // close-button gets initial focus; Shift+Tab should wrap to btn1
    await expect(page.locator('[data-part="close-button"]')).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(page.locator('#btn1')).toBeFocused();
  });

  test('Escape returns focus to the trigger', async ({ page }) => {
    await setContent(
      page,
      `${SHEET_STYLE}
      <empty-tortilla-sheet heading="Settings">
        <button slot="trigger" id="trig">Open</button>
        <p>Content</p>
      </empty-tortilla-sheet>
    `,
    );
    await page.locator('#trig').click();
    await expect(page.locator('[data-part="overlay"]')).toBeVisible();
    await page.keyboard.press('Escape');
    await page.locator('[data-part="overlay"][hidden]').waitFor({ state: 'attached' });
    await expect(page.locator('#trig')).toBeFocused();
  });

  // ── events ─────────────────────────────────────────────────────────────

  test('emits emptyTortillaSheetOpen on trigger click', async ({ page }) => {
    await setContent(
      page,
      `${SHEET_STYLE}
      <empty-tortilla-sheet heading="Settings">
        <button slot="trigger">Open</button>
        <p>Content</p>
      </empty-tortilla-sheet>
    `,
    );
    const getEvents = await spyOnEvent(page, 'emptyTortillaSheetOpen');
    await page.locator('button[slot="trigger"]').click();
    await page.locator('[data-part="overlay"]:not([hidden])').waitFor({ state: 'attached' });
    expect(await getEvents()).toHaveLength(1);
  });

  test('emits emptyTortillaSheetClose on Escape', async ({ page }) => {
    await setContent(
      page,
      `${SHEET_STYLE}
      <empty-tortilla-sheet heading="Settings" default-open>
        <p>Content</p>
      </empty-tortilla-sheet>
    `,
    );
    const getEvents = await spyOnEvent(page, 'emptyTortillaSheetClose');
    await page.keyboard.press('Escape');
    await page.locator('[data-part="overlay"][hidden]').waitFor({ state: 'attached' });
    expect(await getEvents()).toHaveLength(1);
  });

  // ── axe ────────────────────────────────────────────────────────────────

  test('axe audit passes — closed', async ({ page }) => {
    await setContent(
      page,
      `
      <empty-tortilla-sheet heading="Settings">
        <p>Sheet content</p>
      </empty-tortilla-sheet>
    `,
    );
    expect((await runAxe(page)).violations).toEqual([]);
  });

  test('axe audit passes — open', async ({ page }) => {
    await setContent(
      page,
      `${SHEET_STYLE}
      <empty-tortilla-sheet heading="Settings" default-open>
        <p>Sheet content</p>
        <div slot="footer"><button>Save</button></div>
      </empty-tortilla-sheet>
    `,
    );
    await expect(page.locator('[data-part="overlay"]')).toBeVisible();
    expect((await runAxe(page)).violations).toEqual([]);
  });

  test('axe audit passes — side="left" open', async ({ page }) => {
    await setContent(
      page,
      `${SHEET_STYLE}
      <empty-tortilla-sheet heading="Navigation" side="left" default-open>
        <p>Nav content</p>
      </empty-tortilla-sheet>
    `,
    );
    await expect(page.locator('[data-part="overlay"]')).toBeVisible();
    expect((await runAxe(page)).violations).toEqual([]);
  });

  // ── visual snapshots ───────────────────────────────────────────────────

  test('visual: sheet-closed', async ({ page }) => {
    await setContent(
      page,
      `
      <empty-tortilla-sheet heading="Settings">
        <p>Content</p>
      </empty-tortilla-sheet>
    `,
    );
    await expect(page).toHaveScreenshot('sheet-closed.png');
  });

  test('visual: sheet-open-right', async ({ page }) => {
    await setContent(
      page,
      `${SHEET_STYLE}
      <empty-tortilla-sheet heading="Settings" default-open side="right">
        <p style="padding: 16px;">Sheet body content.</p>
        <div slot="footer" style="padding: 16px; display: flex; gap: 8px;">
          <button>Save</button>
          <button>Cancel</button>
        </div>
      </empty-tortilla-sheet>
    `,
    );
    await expect(page.locator('[data-part="overlay"]')).toBeVisible();
    await expect(page).toHaveScreenshot('sheet-open-right.png');
  });

  test('visual: sheet-open-left', async ({ page }) => {
    await setContent(
      page,
      `${SHEET_STYLE}
      <empty-tortilla-sheet heading="Navigation" default-open side="left">
        <p style="padding: 16px;">Navigation content.</p>
      </empty-tortilla-sheet>
    `,
    );
    await expect(page.locator('[data-part="overlay"]')).toBeVisible();
    await expect(page).toHaveScreenshot('sheet-open-left.png');
  });

  test('visual: sheet-open-bottom', async ({ page }) => {
    await setContent(
      page,
      `${SHEET_STYLE}
      <empty-tortilla-sheet heading="Options" default-open side="bottom">
        <p style="padding: 16px;">Bottom sheet content.</p>
      </empty-tortilla-sheet>
    `,
    );
    await expect(page.locator('[data-part="overlay"]')).toBeVisible();
    await expect(page).toHaveScreenshot('sheet-open-bottom.png');
  });

  // ── swipe and snap points ──────────────────────────────────────────────

  test.describe('swipe and snap points', () => {
    async function dragPanel(page: import('@playwright/test').Page, fromY: number, toY: number) {
      const box = (await page.locator('[data-part="header"]').boundingBox())!;
      const x = box.x + box.width / 2;
      await page.mouse.move(x, fromY);
      await page.mouse.down();
      for (let i = 1; i <= 8; i++) await page.mouse.move(x, fromY + ((toY - fromY) * i) / 8);
      // Rest before letting go, so the release reads as a placement rather than a flick.
      await page.waitForTimeout(150);
      await page.mouse.move(x + 1, toY);
      await page.mouse.up();
    }

    test('a downward drag on a bottom sheet dismisses it', async ({ page }) => {
      await setContent(
        page,
        `${SHEET_STYLE}
        <empty-tortilla-sheet heading="Places" side="bottom" swipe-to-dismiss default-open>
          <p>Sheet content</p>
        </empty-tortilla-sheet>`,
      );
      const box = (await page.locator('[data-part="header"]').boundingBox())!;
      // Firefox drops synthetic mouse moves past the viewport edge: end the drag inside it
      // (still most of the 200px panel, well past the 25% threshold).
      const bottom = page.viewportSize()!.height - 2;
      await dragPanel(page, box.y + 5, Math.min(box.y + 300, bottom));
      await expect(page.locator('[data-part="overlay"]')).toBeHidden();
    });

    test('a short drag springs back and clears the offset', async ({ page }) => {
      await setContent(
        page,
        `${SHEET_STYLE}
        <empty-tortilla-sheet heading="Places" side="bottom" swipe-to-dismiss default-open>
          <p>Sheet content</p>
        </empty-tortilla-sheet>`,
      );
      const box = (await page.locator('[data-part="header"]').boundingBox())!;
      const panel = page.locator('[data-part="panel"]');
      await page.mouse.move(box.x + 20, box.y + 5);
      await page.mouse.down();
      await page.mouse.move(box.x + 20, box.y + 15, { steps: 2 });
      await page.mouse.move(box.x + 20, box.y + 25, { steps: 2 });
      await expect(panel).toHaveAttribute('data-dragging', '');
      // Rest before letting go, so the release is not a flick.
      await page.waitForTimeout(150);
      await page.mouse.up();
      await expect(page.locator('[data-part="overlay"]')).toBeVisible();
      await expect(panel).not.toHaveAttribute('data-dragging');
      expect(await panel.evaluate((el) => (el as HTMLElement).style.translate)).toBe('');
    });

    // The same short, fast drag twice, with the events' own clock: what differs is only how
    // long the pointer rested before it lifted. Real input cannot fix the time between two
    // moves (WebKit sends them 1 ms apart, Chromium 15), and that time is the speed.
    for (const [rest, outcome] of [
      [8, 'is a flick and closes the sheet'],
      [150, 'springs back'],
    ] as const) {
      test(`a short fast drag let go ${rest} ms after its last move ${outcome}`, async ({
        page,
      }) => {
        await setContent(
          page,
          `${SHEET_STYLE}
          <empty-tortilla-sheet heading="Places" side="bottom" swipe-to-dismiss default-open>
            <p>Sheet content</p>
          </empty-tortilla-sheet>`,
        );
        await expect(page.locator('[data-part="overlay"]')).toBeVisible();
        await page.locator('[data-part="header"]').evaluate((header, rest) => {
          const r = header.getBoundingClientRect();
          const fire = (type: string, dy: number, at: number) => {
            const e = new PointerEvent(type, {
              bubbles: true,
              cancelable: true,
              pointerId: 9,
              pointerType: 'touch',
              isPrimary: true,
              button: type === 'pointermove' ? -1 : 0,
              buttons: type === 'pointerup' ? 0 : 1,
              clientX: r.left + 20,
              clientY: r.top + 5 + dy,
            });
            Object.defineProperty(e, 'timeStamp', { value: at });
            header.dispatchEvent(e);
          };
          fire('pointerdown', 0, 1000);
          fire('pointermove', 10, 1016);
          // 20 px in 16 ms: well over the flick speed, and 30 px in all is under the threshold.
          fire('pointermove', 30, 1032);
          fire('pointerup', 30, 1032 + rest);
        }, rest);
        if (rest < 100) await expect(page.locator('[data-part="overlay"]')).toBeHidden();
        else {
          await expect(page.locator('[data-part="panel"]')).not.toHaveAttribute('data-dragging');
          await expect(page.locator('[data-part="overlay"]')).toBeVisible();
        }
      });
    }

    test('a mouse swipe that starts on the selected title still moves the sheet', async ({
      page,
    }) => {
      await setContent(
        page,
        `${SHEET_STYLE}
        <empty-tortilla-sheet heading="Places" side="bottom" swipe-to-dismiss default-open>
          <p>Sheet content</p>
        </empty-tortilla-sheet>`,
      );
      const title = page.locator('[data-part="title"]');
      const box = (await title.boundingBox())!;
      const x = box.x + 12;
      const y = box.y + box.height / 2;
      // A double-click selects the title's word, as a person may do by accident or to copy it.
      await page.mouse.dblclick(x, y);
      await expect.poll(() => page.evaluate(() => String(getSelection()))).toBe('Places');
      // A press on the selected text, dragged down: the browser would start dragging the
      // selection itself and cancel the pointer. The sheet is grabbed by its header instead.
      const cancelled = await page.evaluate(() => {
        const seen: string[] = [];
        for (const type of ['dragstart', 'pointercancel'])
          document.addEventListener(type, (e) => seen.push(`${type}:${e.defaultPrevented}`), true);
        (window as unknown as { seen: string[] }).seen = seen;
        return seen;
      });
      expect(cancelled).toEqual([]);
      const bottom = page.viewportSize()!.height - 2;
      const toY = Math.min(y + 300, bottom);
      await page.mouse.move(x, y);
      await page.mouse.down();
      for (let i = 1; i <= 8; i++) await page.mouse.move(x, y + ((toY - y) * i) / 8);
      await page.waitForTimeout(150);
      await page.mouse.move(x + 1, toY);
      await page.mouse.up();
      await expect(page.locator('[data-part="overlay"]')).toBeHidden();
      // No pointer was taken away from the sheet on the way.
      const seen = await page.evaluate(() => (window as unknown as { seen: string[] }).seen);
      expect(seen.filter((s) => s.startsWith('pointercancel'))).toEqual([]);
    });

    test('text in the body can still be dragged as a selection', async ({ page, browserName }) => {
      // Playwright's Firefox and WebKit start no native drag from page.mouse.
      test.skip(browserName !== 'chromium', 'native text drag is driven in Chromium only');
      await setContent(
        page,
        `${SHEET_STYLE}
        <empty-tortilla-sheet heading="Places" side="bottom" swipe-to-dismiss default-open>
          <p id="body-text">Bodytext</p>
        </empty-tortilla-sheet>`,
      );
      const box = (await page.locator('#body-text').boundingBox())!;
      const x = box.x + 12;
      const y = box.y + box.height / 2;
      await page.mouse.dblclick(x, y);
      await expect.poll(() => page.evaluate(() => String(getSelection()))).toBe('Bodytext');
      await page.evaluate(() => {
        const seen: string[] = [];
        document.addEventListener('dragstart', (e) => seen.push(`dragstart:${e.defaultPrevented}`));
        (window as unknown as { seen: string[] }).seen = seen;
      });
      await page.mouse.move(x, y);
      await page.mouse.down();
      // Sideways, across the sheet's axis: not a swipe, and the body is no grab area.
      await page.mouse.move(x + 40, y, { steps: 6 });
      await page.mouse.up();
      const seen = await page.evaluate(() => (window as unknown as { seen: string[] }).seen);
      expect(seen).toEqual(['dragstart:false']);
      await expect(page.locator('[data-part="overlay"]')).toBeVisible();
    });

    test('a mouse drag that starts and ends on Close does not close the sheet', async ({
      page,
    }) => {
      await setContent(
        page,
        `${SHEET_STYLE}
        <empty-tortilla-sheet heading="Places" side="bottom" swipe-to-dismiss default-open>
          <p>Sheet content</p>
        </empty-tortilla-sheet>`,
      );
      const box = (await page.locator('[data-part="close-button"]').boundingBox())!;
      const x = box.x + box.width / 2;
      const y = box.y + box.height / 2;
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x, y + 30, { steps: 4 });
      // Rests between the moves, so neither reads as a flick.
      await page.waitForTimeout(150);
      await page.mouse.move(x, y, { steps: 4 });
      await page.waitForTimeout(150);
      await page.mouse.up();
      await expect(page.locator('[data-part="overlay"]')).toBeVisible();
      // The swallower is spent or gone: the next click on Close acts.
      await page.locator('[data-part="close-button"]').click();
      await expect(page.locator('[data-part="overlay"]')).toBeHidden();
    });

    test('dragging up settles on a larger snap point', async ({ page }) => {
      await setContent(
        page,
        `${SHEET_STYLE}
        <empty-tortilla-sheet heading="Places" side="bottom" default-open>
          <p>Sheet content</p>
        </empty-tortilla-sheet>`,
      );
      await page.locator('empty-tortilla-sheet').evaluate((el: any) => {
        el.snapPoints = [0.3, 0.6, 0.9];
      });
      const getEvents = await spyOnEvent(page, 'emptyTortillaSheetSnapChange');
      const panel = page.locator('[data-part="panel"]');
      await expect(panel).toHaveAttribute('data-snap-point', '0');
      const vh = page.viewportSize()!.height;
      const box = (await page.locator('[data-part="header"]').boundingBox())!;
      await dragPanel(page, box.y + 5, box.y + 5 - vh * 0.3);
      await expect(panel).toHaveAttribute('data-snap-point', '1');
      expect(await getEvents()).toEqual([1]);
    });

    test('the handle resizes with the keyboard (non-drag path)', async ({ page }) => {
      await setContent(
        page,
        `${SHEET_STYLE}
        <empty-tortilla-sheet heading="Places" side="bottom" default-open>
          <p>Sheet content</p>
        </empty-tortilla-sheet>`,
      );
      await page.locator('empty-tortilla-sheet').evaluate((el: any) => {
        el.snapPoints = [0.3, 0.6, 0.9];
      });
      const handle = page.getByRole('button', { name: 'Resize sheet, size 1 of 3' });
      await handle.focus();
      await page.keyboard.press('ArrowUp');
      await expect(page.locator('[data-part="panel"]')).toHaveAttribute('data-snap-point', '1');
      await page.keyboard.press('End');
      await expect(page.getByRole('button', { name: 'Resize sheet, size 3 of 3' })).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(page.locator('[data-part="panel"]')).toHaveAttribute('data-snap-point', '0');
    });

    test('passes axe with the handle', async ({ page }) => {
      await setContent(
        page,
        `${SHEET_STYLE}
        <empty-tortilla-sheet heading="Places" side="bottom" default-open>
          <p>Sheet content</p>
        </empty-tortilla-sheet>`,
      );
      await page.locator('empty-tortilla-sheet').evaluate((el: any) => {
        el.snapPoints = [0.3, 0.6];
      });
      await expect(page.locator('[data-part="handle"]')).toBeVisible();
      const results = await runAxe(page);
      expect(results.violations).toEqual([]);
    });
  });
});

// Real touch, through the engine's protocol: the browser's own pan decision runs, which synthetic events skip.
test.describe('empty-tortilla-sheet touch', { tag: '@mobile' }, () => {
  test.skip(({ browserName }) => !hasTouchInput(browserName), NO_TOUCH_INPUT);
  test.use(TOUCH_CONTEXT);

  const BOTTOM = `${SHEET_STYLE}
    <empty-tortilla-sheet heading="Places" side="bottom" swipe-to-dismiss default-open>
      <p>Sheet content</p>
    </empty-tortilla-sheet>`;

  test('a finger swiping the header down dismisses a bottom sheet', async ({ page }) => {
    await setContent(page, BOTTOM);
    const box = (await page.locator('[data-part="header"]').boundingBox())!;
    const from = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    // The finger stops at the foot of the screen, where a real one has to: still more than
    // half the panel, well past the threshold. (Chromium takes a touch point below the
    // viewport; WebKit hit-tests it, finds no header there and cancels the pointer.)
    const foot = page.viewportSize()!.height - 2;
    expect(foot - from.y).toBeGreaterThan(100);
    await touchDrag(page, from, { x: from.x, y: Math.min(from.y + 180, foot) });
    await expect(page.locator('[data-part="overlay"]')).toBeHidden();
  });

  test('after a swipe that springs back, the first tap on Close closes the sheet', async ({
    page,
  }) => {
    await setContent(page, BOTTOM);
    const box = (await page.locator('[data-part="header"]').boundingBox())!;
    const from = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    // Short and slow: under the threshold, so it springs back. A touch drag is not followed
    // by a click, so nothing may be left armed to swallow the next real tap.
    await touchDrag(page, from, { x: from.x, y: from.y + 30 }, { steps: 6 });
    await expect(page.locator('[data-part="panel"]')).not.toHaveAttribute('data-dragging', '');
    await expect(page.locator('[data-part="overlay"]')).toBeVisible();
    await page.locator('[data-part="close-button"]').tap();
    await expect(page.locator('[data-part="overlay"]')).toBeHidden();
  });

  test('after a snap drag, the first tap on the handle steps to the next size', async ({
    page,
  }) => {
    await setContent(
      page,
      `${SHEET_STYLE}
      <empty-tortilla-sheet heading="Places" side="bottom" default-open>
        <p>Sheet content</p>
      </empty-tortilla-sheet>`,
    );
    await page.locator('empty-tortilla-sheet').evaluate((el: any) => {
      el.snapPoints = [0.3, 0.6, 0.9];
    });
    const panel = page.locator('[data-part="panel"]');
    await expect(panel).toHaveAttribute('data-snap-point', '0');
    const vh = page.viewportSize()!.height;
    const box = (await page.locator('[data-part="header"]').boundingBox())!;
    const from = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    // `follows`: the panel moves with the finger. Without it WebKit hit-tests each move where the
    // header may not have been laid out yet; under load (the image run, 2026-11-28) the drag
    // then landed a snap point too far.
    await touchDrag(page, from, { x: from.x, y: from.y - vh * 0.3 }, { steps: 12, follows: true });
    await expect(panel).toHaveAttribute('data-snap-point', '1');
    await page.locator('[data-part="handle"]').tap();
    await expect(panel).toHaveAttribute('data-snap-point', '2');
  });

  test('a swipe that starts on the title text of a `heading` sheet dismisses it', async ({
    page,
  }) => {
    await setContent(page, BOTTOM);
    // The `heading` prop renders as text directly inside the title slot's fallback wrapper
    // (display: contents), which the header's touch-action does not reach in Chromium.
    const title = (await page.locator('[data-part="title"]').boundingBox())!;
    const from = { x: title.x + 8, y: title.y + title.height / 2 };
    expect(
      await page.evaluate(
        ({ x, y }) => !!document.elementFromPoint(x, y)?.closest('[data-part="title"]'),
        from,
      ),
    ).toBe(true);
    await touchDrag(page, from, { x: from.x, y: from.y + 150 });
    await expect(page.locator('[data-part="overlay"]')).toBeHidden();
  });

  test('a touch pan on the body content still scrolls the body', async ({ page }) => {
    test.skip(isWebKit(page), WEBKIT_NO_PAN);
    await setContent(
      page,
      `${SHEET_STYLE}
      <empty-tortilla-sheet heading="Places" side="bottom" swipe-to-dismiss default-open>
        <div id="list" style="height: 160px; overflow: auto">
          ${Array.from({ length: 40 }, (_, i) => `<p>Row ${i}</p>`).join('')}
        </div>
      </empty-tortilla-sheet>`,
    );
    const box = (await page.locator('#list').boundingBox())!;
    const from = { x: box.x + box.width / 2, y: box.y + box.height - 10 };
    await touchDrag(page, from, { x: from.x, y: from.y - 120 });
    await expect
      .poll(() => page.locator('#list').evaluate((el) => el.scrollTop))
      .toBeGreaterThan(0);
    await expect(page.locator('[data-part="overlay"]')).toBeVisible();
  });

  test('a second finger joining a swipe does not restart it', async ({ page }) => {
    await setContent(page, BOTTOM);
    const panel = page.locator('[data-part="panel"]');
    const box = (await page.locator('[data-part="header"]').boundingBox())!;
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    const touch = await touchInput(page);
    await touch.set([{ x, y, id: 1 }]);
    for (let i = 1; i <= 5; i++) await touch.set([{ x, y: y + i * 12, id: 1 }]);
    await expect(panel).toHaveAttribute('data-dragging', '');
    await expect.poll(() => panel.evaluate((el) => el.style.translate)).toBe('0px 60px');
    const offset = () =>
      panel.evaluate((el) => parseFloat(el.style.translate.split(' ')[1] ?? '0'));
    const before = await offset();
    // The second finger goes down on the header and moves: the drag still follows finger 1.
    await touch.set([
      { x, y: y + 60, id: 1 },
      { x: x + 40, y, id: 2 },
    ]);
    await touch.set([
      { x, y: y + 72, id: 1 },
      { x: x + 40, y: y + 100, id: 2 },
    ]);
    await expect.poll(offset).toBeCloseTo(before + 12, 0);
    // Whether the release dismisses depends on the flick speed; either way the drag ends.
    await touch.release();
    await expect(panel).not.toHaveAttribute('data-dragging', '');
  });
});

test.describe('empty-tortilla-sheet after a DOM move', () => {
  test('swipe to dismiss still works after the sheet is re-parented', async ({ page }) => {
    await setContent(
      page,
      `${SHEET_STYLE}
      <empty-tortilla-sheet heading="Places" side="bottom" swipe-to-dismiss>
        <p>Sheet content</p>
      </empty-tortilla-sheet>`,
    );
    await moveElement(page, 'empty-tortilla-sheet');
    await page.locator('empty-tortilla-sheet').evaluate((el: any) => el.show());
    await expect(page.locator('[data-part="overlay"]')).toBeVisible();
    const box = (await page.locator('[data-part="header"]').boundingBox())!;
    const x = box.x + box.width / 2;
    const fromY = box.y + 5;
    const toY = Math.min(box.y + 300, page.viewportSize()!.height - 2);
    await page.mouse.move(x, fromY);
    await page.mouse.down();
    for (let i = 1; i <= 8; i++) await page.mouse.move(x, fromY + ((toY - fromY) * i) / 8);
    // Rest before letting go, so the release reads as a placement rather than a flick.
    await page.waitForTimeout(150);
    await page.mouse.move(x + 1, toY);
    await page.mouse.up();
    await expect(page.locator('[data-part="overlay"]')).toBeHidden();
  });

  test('emits nothing at load; hide() emits Close after the exit animation', async ({ page }) => {
    await page.addInitScript(
      (names: string[]) => {
        (window as any).__seen = [];
        for (const name of names)
          document.addEventListener(name, () => (window as any).__seen.push(name));
      },
      ['emptyTortillaSheetOpen', 'emptyTortillaSheetClose'],
    );
    await setContent(
      page,
      `${SHEET_STYLE}
      <style>
        @keyframes out { from { opacity: 1; } to { opacity: 0; } }
        [data-part="panel"][data-state="closing"] { animation: out 300ms linear; }
      </style>
      <empty-tortilla-sheet heading="Settings" default-open><button>Inside</button></empty-tortilla-sheet>`,
    );
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
    expect(await page.evaluate(() => (window as any).__seen)).toEqual([]);
    await page.locator('empty-tortilla-sheet').evaluate((e: any) => e.hide());
    await expect(page.locator('[data-part="panel"]')).toHaveAttribute('data-state', 'closing');
    expect(await page.evaluate(() => (window as any).__seen)).toEqual([]);
    await expect(page.locator('[data-part="overlay"]')).toBeHidden();
    expect(await page.evaluate(() => (window as any).__seen)).toEqual(['emptyTortillaSheetClose']);
  });

  test('the default side is the end edge: right, or left in a right-to-left page', async ({
    page,
  }) => {
    await setContent(
      page,
      `${SHEET_STYLE}<empty-tortilla-sheet heading="A" default-open></empty-tortilla-sheet>`,
    );
    await expect(page.locator('[data-part="panel"]')).toHaveAttribute('data-side', 'right');
    await setContent(
      page,
      `${SHEET_STYLE}<div dir="rtl"><empty-tortilla-sheet heading="A" default-open></empty-tortilla-sheet></div>`,
    );
    await expect(page.locator('[data-part="panel"]')).toHaveAttribute('data-side', 'left');
  });
});
