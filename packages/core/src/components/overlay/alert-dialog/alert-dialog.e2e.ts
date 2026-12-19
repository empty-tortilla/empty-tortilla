import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe, spyOnEvent } from '../../../e2e-utils';

test.describe('empty-tortilla-alert-dialog', () => {
  test('alert dialog is hidden by default', async ({ page }) => {
    await setContent(
      page,
      `
      <empty-tortilla-alert-dialog heading="Delete item?">
        <p>This action cannot be undone.</p>
      </empty-tortilla-alert-dialog>
    `,
    );
    await expect(page.locator('[data-part="overlay"]')).toBeHidden();
  });

  test('clicking trigger opens the dialog', async ({ page }) => {
    await setContent(
      page,
      `
      <empty-tortilla-alert-dialog heading="Delete item?">
        <button slot="trigger">Delete</button>
        <p>This action cannot be undone.</p>
      </empty-tortilla-alert-dialog>
    `,
    );
    await page.locator('button[slot="trigger"]').click();
    await expect(page.locator('[data-part="overlay"]')).toBeVisible();
    await expect(page.locator('[data-part="panel"]')).toHaveAttribute('data-state', 'open');
  });

  test("an inner popover's events reach the page, and closing it keeps the confirmation open", async ({
    page,
  }) => {
    await setContent(
      page,
      `
      <empty-tortilla-alert-dialog id="ad" heading="Delete item?" default-open>
        <empty-tortilla-popover id="pop"><button slot="trigger" id="more">More</button><div>Details</div></empty-tortilla-popover>
      </empty-tortilla-alert-dialog>
    `,
    );
    const closes = await spyOnEvent(page, 'emptyTortillaPopoverClose');
    const ownCloses = await spyOnEvent(page, 'emptyTortillaAlertDialogClose');
    const pop = page.locator('#pop [data-part="panel"]');
    await page.locator('#more').click();
    await expect(pop).toBeVisible();
    await page.locator('#more').click();
    await expect(pop).toBeHidden();
    // negative check: the popover's close did not close the confirmation
    await page.waitForTimeout(100);
    expect(await page.locator('#ad').evaluate((el: any) => el.open)).toBe(true);
    await expect(page.locator('[data-part="overlay"]')).toBeVisible();
    // The popover's own close reached the page (one event, from the popover); the
    // confirmation did not close.
    expect((await closes()).length).toBe(1);
    expect(await ownCloses()).toEqual([]);
  });

  test('a dialog nested in the body: its close keeps the confirmation open and reaches the page', async ({
    page,
  }) => {
    await setContent(
      page,
      `
      <empty-tortilla-alert-dialog id="ad" heading="Delete item?" default-open>
        <empty-tortilla-dialog id="inner" heading="Details"><p>More</p></empty-tortilla-dialog>
      </empty-tortilla-alert-dialog>
    `,
    );
    await page.evaluate(() => {
      (window as any).__closes = [];
      document.addEventListener('emptyTortillaDialogClose', (e) =>
        (window as any).__closes.push((e.target as Element).id),
      );
    });
    const ownCloses = await spyOnEvent(page, 'emptyTortillaAlertDialogClose');
    const inner = page.locator('#inner');
    await inner.evaluate((el: any) => (el.open = true));
    await expect(inner.locator('[data-part="panel"]')).toBeVisible();
    await inner.evaluate((el: any) => (el.open = false));
    await expect(inner.locator('[data-part="panel"]')).toBeHidden();
    // negative check: the nested dialog's close did not close the confirmation
    await page.waitForTimeout(100);
    // The nested dialog shares the composed dialog's event names; only the composed one's own
    // close may dismiss the confirmation, and the nested one's is not hidden from the page.
    expect(await page.locator('#ad').evaluate((el: any) => el.open)).toBe(true);
    expect(await page.evaluate(() => (window as any).__closes)).toEqual(['inner']);
    expect(await ownCloses()).toEqual([]);
  });

  test('panel has role="alertdialog" and aria-modal="true"', async ({ page }) => {
    await setContent(
      page,
      `
      <empty-tortilla-alert-dialog heading="Delete item?" default-open>
        <p>This action cannot be undone.</p>
      </empty-tortilla-alert-dialog>
    `,
    );
    await expect(page.locator('[data-part="panel"]')).toHaveAttribute('role', 'alertdialog');
    await expect(page.locator('[data-part="panel"]')).toHaveAttribute('aria-modal', 'true');
  });

  test('no header close button by default', async ({ page }) => {
    await setContent(
      page,
      `
      <empty-tortilla-alert-dialog heading="Delete item?" default-open>
        <p>This action cannot be undone.</p>
      </empty-tortilla-alert-dialog>
    `,
    );
    await expect(page.locator('[data-part="close-button"]')).toHaveCount(0);
  });

  test('hide-close-button="false" shows the header close button', async ({ page }) => {
    await setContent(
      page,
      `
      <empty-tortilla-alert-dialog heading="Delete item?" default-open hide-close-button="false">
        <p>This action cannot be undone.</p>
      </empty-tortilla-alert-dialog>
    `,
    );
    await expect(page.locator('[data-part="close-button"]')).toBeVisible();
  });

  test('clicking the overlay backdrop does NOT close by default', async ({ page }) => {
    await setContent(
      page,
      `
      <style>
        [data-part="overlay"]:not([hidden]) { position: fixed; inset: 0; display: flex; align-items: center; justify-content: center; }
        [data-part="panel"] { min-width: 200px; min-height: 100px; background: #fff; }
      </style>
      <empty-tortilla-alert-dialog heading="Delete item?" default-open>
        <p>This action cannot be undone.</p>
      </empty-tortilla-alert-dialog>
    `,
    );
    await page.locator('[data-part="overlay"]').click({ position: { x: 5, y: 5 } });
    await expect(page.locator('[data-part="overlay"]')).toBeVisible();
  });

  test('Escape does NOT close by default', async ({ page }) => {
    await setContent(
      page,
      `
      <empty-tortilla-alert-dialog heading="Delete item?" default-open>
        <p>This action cannot be undone.</p>
      </empty-tortilla-alert-dialog>
    `,
    );
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-part="overlay"]')).toBeVisible();
  });

  test('close-on-overlay-click="true" opts back into backdrop dismissal', async ({ page }) => {
    await setContent(
      page,
      `
      <style>
        [data-part="overlay"]:not([hidden]) { position: fixed; inset: 0; display: flex; align-items: center; justify-content: center; }
        [data-part="panel"] { min-width: 200px; min-height: 100px; background: #fff; }
      </style>
      <empty-tortilla-alert-dialog heading="Delete item?" default-open close-on-overlay-click>
        <p>This action cannot be undone.</p>
      </empty-tortilla-alert-dialog>
    `,
    );
    await page.locator('[data-part="overlay"]').click({ position: { x: 5, y: 5 } });
    await expect(page.locator('[data-part="overlay"]')).toBeHidden();
  });

  test('close-on-escape="true" opts back into Escape dismissal', async ({ page }) => {
    await setContent(
      page,
      `
      <empty-tortilla-alert-dialog heading="Delete item?" default-open close-on-escape>
        <p>This action cannot be undone.</p>
      </empty-tortilla-alert-dialog>
    `,
    );
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-part="overlay"]')).toBeHidden();
  });

  test('footer action button closes the dialog via the hide() method', async ({ page }) => {
    await setContent(
      page,
      `
      <empty-tortilla-alert-dialog heading="Delete item?" default-open>
        <p>This action cannot be undone.</p>
        <div slot="footer">
          <button id="cancel-btn">Cancel</button>
          <button id="confirm-btn">Delete</button>
        </div>
      </empty-tortilla-alert-dialog>
      <script>
        document.getElementById('cancel-btn').addEventListener('click', () => {
          document.querySelector('empty-tortilla-alert-dialog').hide();
        });
      </script>
    `,
    );
    await expect(page.locator('[data-part="overlay"]')).toBeVisible();
    await page.locator('#cancel-btn').click();
    await expect(page.locator('[data-part="overlay"]')).toBeHidden();
  });

  test('focus moves into the panel on open (first footer button, since there is no close button)', async ({
    page,
  }) => {
    await setContent(
      page,
      `
      <empty-tortilla-alert-dialog heading="Delete item?">
        <button slot="trigger">Delete</button>
        <p>This action cannot be undone.</p>
        <div slot="footer">
          <button id="cancel-btn">Cancel</button>
          <button id="confirm-btn">Delete</button>
        </div>
      </empty-tortilla-alert-dialog>
    `,
    );
    await page.locator('button[slot="trigger"]').click();
    await expect(page.locator('[data-part="overlay"]')).toBeVisible();
    await expect(page.locator('#cancel-btn')).toBeFocused();
  });

  test('Tab cycles focus within the alert dialog (focus trap works through the inner dialog)', async ({
    page,
  }) => {
    await setContent(
      page,
      `
      <empty-tortilla-alert-dialog heading="Delete item?" default-open>
        <p>This action cannot be undone.</p>
        <div slot="footer">
          <button id="cancel-btn">Cancel</button>
          <button id="confirm-btn">Delete</button>
        </div>
      </empty-tortilla-alert-dialog>
    `,
    );
    await expect(page.locator('#cancel-btn')).toBeFocused();
    await page.keyboard.press('Tab'); // -> confirm-btn
    await expect(page.locator('#confirm-btn')).toBeFocused();
    await page.keyboard.press('Tab'); // -> wrap to cancel-btn
    await expect(page.locator('#cancel-btn')).toBeFocused();
  });

  test('focus returns to trigger after closing', async ({ page }) => {
    await setContent(
      page,
      `
      <empty-tortilla-alert-dialog heading="Delete item?">
        <button slot="trigger" id="trig">Delete</button>
        <p>This action cannot be undone.</p>
        <div slot="footer">
          <button id="cancel-btn">Cancel</button>
        </div>
      </empty-tortilla-alert-dialog>
      <script>
        document.addEventListener('click', (e) => {
          if (e.target && e.target.id === 'cancel-btn') {
            document.querySelector('empty-tortilla-alert-dialog').hide();
          }
        });
      </script>
    `,
    );
    await page.locator('button[slot="trigger"]').click();
    await page.locator('#cancel-btn').click();
    await expect(page.locator('#trig')).toBeFocused();
  });

  test('opened through the open prop and closed with hide(), focus returns to the opener', async ({
    page,
  }) => {
    await setContent(
      page,
      `
      <button id="opener">Open via prop</button>
      <empty-tortilla-alert-dialog heading="Still there?">
        <div slot="footer"><button id="stay">Stay signed in</button></div>
      </empty-tortilla-alert-dialog>
      <script>
        document.addEventListener('click', (e) => {
          const dialog = document.querySelector('empty-tortilla-alert-dialog');
          if (e.target.id === 'opener') dialog.open = true;
          if (e.target.id === 'stay') dialog.hide();
        });
      </script>
    `,
    );
    await page.locator('#opener').click();
    await expect(page.locator('#stay')).toBeFocused();
    await page.locator('#stay').click();
    await expect(page.locator('[data-part="overlay"]')).toBeHidden();
    await expect(page.locator('#opener')).toBeFocused();
  });

  test('emits emptyTortillaAlertDialogOpen exactly once on open (no leaked inner-dialog duplicate)', async ({
    page,
  }) => {
    await setContent(
      page,
      `
      <empty-tortilla-alert-dialog heading="Delete item?">
        <button slot="trigger">Delete</button>
        <p>This action cannot be undone.</p>
      </empty-tortilla-alert-dialog>
    `,
    );
    const getEvents = await spyOnEvent(page, 'emptyTortillaAlertDialogOpen');
    const getInner = await spyOnEvent(page, 'emptyTortillaDialogOpen');
    await page.locator('button[slot="trigger"]').click();
    await page.locator('[data-part="overlay"]:not([hidden])').waitFor({ state: 'attached' });
    const events = await getEvents();
    expect(events).toHaveLength(1);
    expect(await getInner()).toEqual([]);
  });

  test('emits emptyTortillaAlertDialogClose exactly once on hide() (no leaked inner-dialog duplicate)', async ({
    page,
  }) => {
    await setContent(
      page,
      `
      <empty-tortilla-alert-dialog heading="Delete item?" default-open>
        <p>This action cannot be undone.</p>
      </empty-tortilla-alert-dialog>
    `,
    );
    const getEvents = await spyOnEvent(page, 'emptyTortillaAlertDialogClose');
    const getInner = await spyOnEvent(page, 'emptyTortillaDialogClose');
    await page.evaluate(() =>
      (
        document.querySelector('empty-tortilla-alert-dialog') as HTMLElement & {
          hide: () => Promise<void>;
        }
      ).hide(),
    );
    await page.locator('[data-part="overlay"][hidden]').waitFor({ state: 'attached' });
    const events = await getEvents();
    expect(events).toHaveLength(1);
    expect(await getInner()).toEqual([]);
  });

  test('axe audit passes — closed', async ({ page }) => {
    await setContent(
      page,
      `
      <empty-tortilla-alert-dialog heading="Delete item?">
        <button slot="trigger">Delete</button>
        <p>This action cannot be undone.</p>
      </empty-tortilla-alert-dialog>
    `,
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — open with footer actions', async ({ page }) => {
    await setContent(
      page,
      `
      <empty-tortilla-alert-dialog heading="Delete item?" default-open>
        <p>This action cannot be undone.</p>
        <div slot="footer">
          <button>Cancel</button>
          <button>Delete</button>
        </div>
      </empty-tortilla-alert-dialog>
    `,
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('visual: alert-dialog-closed', async ({ page }) => {
    await setContent(
      page,
      `
      <empty-tortilla-alert-dialog heading="Delete item?">
        <button slot="trigger">Delete</button>
        <p>This action cannot be undone.</p>
      </empty-tortilla-alert-dialog>
    `,
    );
    await expect(page).toHaveScreenshot('alert-dialog-closed.png');
  });

  test('visual: alert-dialog-open', async ({ page }) => {
    await setContent(
      page,
      `
      <style>
        [data-part="overlay"] {
          position: fixed; inset: 0;
          background: rgba(0,0,0,0.4);
          display: flex; align-items: center; justify-content: center;
        }
        [data-part="panel"] {
          background: #fff; border-radius: 8px;
          padding: 24px; min-width: 320px;
          box-shadow: 0 8px 32px rgba(0,0,0,0.2);
        }
      </style>
      <empty-tortilla-alert-dialog heading="Delete item?" default-open>
        <p>This action cannot be undone. All data will be permanently removed.</p>
        <div slot="footer" style="display:flex;gap:8px;justify-content:flex-end;margin-top:16px;">
          <button>Cancel</button>
          <button style="background:#dc2626;color:#fff;border:none;padding:6px 14px;border-radius:4px;">Delete</button>
        </div>
      </empty-tortilla-alert-dialog>
    `,
    );
    await expect(page).toHaveScreenshot('alert-dialog-open.png');
  });

  test('show() during the exit animation keeps the dialog open', async ({ page }) => {
    await setContent(
      page,
      `<style>
        @keyframes out { from { opacity: 1; } to { opacity: 0; } }
        [data-part="panel"][data-state="closing"] { animation: out 300ms linear; }
      </style>
      <empty-tortilla-alert-dialog heading="Delete?" default-open>
        <button slot="footer">Cancel</button>
      </empty-tortilla-alert-dialog>`,
    );
    const el = page.locator('empty-tortilla-alert-dialog');
    await el.evaluate((e: any) => e.hide());
    await expect(page.locator('[data-part="panel"]')).toHaveAttribute('data-state', 'closing');
    await el.evaluate((e: any) => e.show());
    // waits out the 300 ms close animation and the 500 ms close cap: the reopen holds
    await page.evaluate(() => new Promise((r) => setTimeout(r, 600)));
    await expect(page.locator('[data-part="overlay"]')).toBeVisible();
    expect(await el.evaluate((e: any) => e.open)).toBe(true);
  });

  test('emits nothing at load; hide() emits Close once the exit animation has finished', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      (window as any).__seen = [];
      for (const name of ['emptyTortillaAlertDialogOpen', 'emptyTortillaAlertDialogClose'])
        document.addEventListener(name, () => (window as any).__seen.push(name));
    });
    await setContent(
      page,
      `<style>
        @keyframes out { from { opacity: 1; } to { opacity: 0; } }
        [data-part="panel"][data-state="closing"] { animation: out 300ms linear; }
      </style>
      <empty-tortilla-alert-dialog heading="Delete?" default-open>
        <button slot="footer">Cancel</button>
      </empty-tortilla-alert-dialog>`,
    );
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
    expect(await page.evaluate(() => (window as any).__seen)).toEqual([]);
    await page.locator('empty-tortilla-alert-dialog').evaluate((e: any) => e.hide());
    await expect(page.locator('[data-part="panel"]')).toHaveAttribute('data-state', 'closing');
    expect(await page.evaluate(() => (window as any).__seen)).toEqual([]);
    await expect(page.locator('[data-part="overlay"]')).toBeHidden();
    expect(await page.evaluate(() => (window as any).__seen)).toEqual([
      'emptyTortillaAlertDialogClose',
    ]);
  });
});
