import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe, spyOnEvent, moveElement } from '../../../e2e-utils';

test.describe('empty-tortilla-dialog', { tag: '@mobile' }, () => {
  test('dialog is hidden by default', async ({ page }) => {
    await setContent(
      page,
      `
      <empty-tortilla-dialog heading="My Dialog">
        <p>Dialog content</p>
      </empty-tortilla-dialog>
    `,
    );
    await expect(page.locator('[data-part="overlay"]')).toBeHidden();
  });

  test('clicking trigger opens the dialog', async ({ page }) => {
    await setContent(
      page,
      `
      <empty-tortilla-dialog heading="My Dialog">
        <button slot="trigger">Open</button>
        <p>Dialog content</p>
      </empty-tortilla-dialog>
    `,
    );
    await page.locator('button[slot="trigger"]').click();
    await expect(page.locator('[data-part="overlay"]')).toBeVisible();
    await expect(page.locator('[data-part="panel"]')).toHaveAttribute('data-state', 'open');
  });

  test('close button closes the dialog', async ({ page }) => {
    await setContent(
      page,
      `
      <empty-tortilla-dialog heading="My Dialog" default-open>
        <p>Dialog content</p>
      </empty-tortilla-dialog>
    `,
    );
    await expect(page.locator('[data-part="overlay"]')).toBeVisible();
    await page.locator('[data-part="close-button"]').click();
    await expect(page.locator('[data-part="overlay"]')).toBeHidden();
  });

  test('hideCloseButton omits the close button', async ({ page }) => {
    await setContent(
      page,
      `
      <empty-tortilla-dialog heading="My Dialog" default-open hide-close-button>
        <p>Dialog content</p>
      </empty-tortilla-dialog>
    `,
    );
    await expect(page.locator('[data-part="close-button"]')).toHaveCount(0);
  });

  test('Escape key closes the dialog', async ({ page }) => {
    await setContent(
      page,
      `
      <empty-tortilla-dialog heading="My Dialog" default-open>
        <p>Dialog content</p>
      </empty-tortilla-dialog>
    `,
    );
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-part="overlay"]')).toBeHidden();
  });

  test('Escape closes an open popover inside the dialog first, and the dialog second', async ({
    page,
  }) => {
    await setContent(
      page,
      `
      <empty-tortilla-dialog heading="My Dialog" default-open>
        <empty-tortilla-popover>
          <button slot="trigger" id="pop">Pick</button>
          <div>Choices</div>
        </empty-tortilla-popover>
      </empty-tortilla-dialog>
    `,
    );
    const overlay = page.locator('empty-tortilla-dialog [data-part="overlay"]');
    const panel = page.locator('empty-tortilla-popover [data-part="panel"]');
    await page.locator('#pop').click();
    await expect(panel).toBeVisible();
    // The inner layer takes the first Escape; the dialog stays.
    await page.keyboard.press('Escape');
    await expect(panel).toBeHidden();
    await expect(overlay).toBeVisible();
    // The next one closes the dialog.
    await page.keyboard.press('Escape');
    await expect(overlay).toBeHidden();
  });

  test('clicking overlay closes the dialog', async ({ page }) => {
    await setContent(
      page,
      `
      <style>
        [data-part="overlay"]:not([hidden]) { position: fixed; inset: 0; display: flex; align-items: center; justify-content: center; }
        [data-part="panel"] { min-width: 200px; min-height: 100px; background: #fff; }
      </style>
      <empty-tortilla-dialog heading="My Dialog" default-open>
        <p>Dialog content</p>
      </empty-tortilla-dialog>
    `,
    );
    // Click on the overlay backdrop corner — outside the centered panel
    await page.locator('[data-part="overlay"]').click({ position: { x: 5, y: 5 } });
    await expect(page.locator('[data-part="overlay"]')).toBeHidden();
  });

  test('a drag that starts in the panel and ends on the backdrop keeps the dialog open', async ({
    page,
  }) => {
    await setContent(
      page,
      `
      <style>
        [data-part="overlay"]:not([hidden]) { position: fixed; inset: 0; display: flex; align-items: center; justify-content: center; }
        [data-part="panel"] { min-width: 200px; min-height: 100px; background: #fff; }
      </style>
      <empty-tortilla-dialog heading="My Dialog" default-open>
        <input id="field" aria-label="Name" value="Some text to select" />
      </empty-tortilla-dialog>
    `,
    );
    // Drag-select inside the field and overshoot onto the backdrop: the click lands on the
    // common ancestor of the down and up targets — the overlay.
    const box = (await page.locator('#field').boundingBox())!;
    await page.mouse.move(box.x + 4, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(5, 5, { steps: 4 });
    await page.mouse.up();
    await expect(page.locator('[data-part="overlay"]')).toBeVisible();
    // A press that starts and ends on the backdrop still dismisses.
    await page.locator('[data-part="overlay"]').click({ position: { x: 5, y: 5 } });
    await expect(page.locator('[data-part="overlay"]')).toBeHidden();
  });

  test('a press on the backdrop released inside the panel keeps the dialog open', async ({
    page,
  }) => {
    await setContent(
      page,
      `
      <style>
        [data-part="overlay"]:not([hidden]) { position: fixed; inset: 0; display: flex; align-items: center; justify-content: center; }
        [data-part="panel"] { min-width: 200px; min-height: 100px; background: #fff; }
      </style>
      <empty-tortilla-dialog heading="My Dialog" default-open>
        <input id="field" aria-label="Name" value="x" />
      </empty-tortilla-dialog>
    `,
    );
    // The other way round: the click again lands on the common ancestor, the overlay.
    const box = (await page.locator('#field').boundingBox())!;
    await page.mouse.move(5, 5);
    await page.mouse.down();
    await page.mouse.move(box.x + 4, box.y + box.height / 2, { steps: 4 });
    await page.mouse.up();
    // negative check: the drag that ends on the overlay does not close it
    await page.waitForTimeout(50);
    await expect(page.locator('[data-part="overlay"]')).toBeVisible();
  });

  test('a flex-column panel lays out the header, body and footer (the trap draws no box)', async ({
    page,
  }) => {
    await setContent(
      page,
      `
      <style>
        [data-part="overlay"]:not([hidden]) { position: fixed; inset: 0; display: flex; }
        [data-part="panel"] { display: flex; flex-direction: column; height: 400px; width: 300px; background: #fff; }
        #body { flex: 1; }
      </style>
      <empty-tortilla-dialog heading="My Dialog" default-open>
        <div id="body">Body</div>
        <button slot="footer">Save</button>
      </empty-tortilla-dialog>
    `,
    );
    const panel = (await page.locator('[data-part="panel"]').boundingBox())!;
    const footer = (await page.locator('[data-part="footer"]').boundingBox())!;
    // The footer is pinned to the bottom of the panel by the body's flex: 1.
    expect(Math.round(footer.y + footer.height)).toBe(Math.round(panel.y + panel.height));
    // The trap still holds Tab inside the panel.
    await expect(page.locator('[data-part="close-button"]')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'Save' })).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('[data-part="close-button"]')).toBeFocused();
  });

  test('bodyClass set and unset at runtime makes the wrapper the body part and back; content stays', async ({
    page,
  }) => {
    await setContent(
      page,
      `
      <style>.css-only [data-part="body"] { display: flex; padding: 10px; }</style>
      <div class="css-only">
        <empty-tortilla-dialog heading="My Dialog" default-open>
          <p id="a">First</p><button id="b">Second</button>
          <button slot="footer">Save</button>
        </empty-tortilla-dialog>
      </div>
    `,
    );
    const dialog = page.locator('empty-tortilla-dialog');
    const shape = () =>
      page.evaluate(() => {
        const trap = document.querySelector('empty-tortilla-focus-trap')!;
        const body = document.querySelector<HTMLElement>('[data-part="body"]');
        return {
          bodies: document.querySelectorAll('[data-part="body"]').length,
          a: document.querySelectorAll('#a').length,
          b: document.querySelectorAll('#b').length,
          aParent: document.querySelector('#a')!.parentElement!.getAttribute('data-part'),
          aVisible: !document.querySelector('#a')!.closest('[hidden]'),
          display: body ? getComputedStyle(body).display : null,
          inlineDecls: body ? body.style.length : null,
          footerLast: trap.querySelector(':scope > * > [data-part="footer"]:last-child') !== null,
        };
      });
    // No body part by default: the wrapper draws no box, the content is the panel's to lay out.
    expect(await shape()).toMatchObject({ bodies: 0, a: 1, b: 1, aParent: null, aVisible: true });
    await dialog.evaluate((el: HTMLElement & { bodyClass?: string }) => (el.bodyClass = 'body'));
    // Set: the content moves into the body, which a plain stylesheet styles (no inline style).
    await expect.poll(async () => (await shape()).bodies).toBe(1);
    expect(await shape()).toMatchObject({
      a: 1,
      b: 1,
      aParent: 'body',
      aVisible: true,
      display: 'flex',
      inlineDecls: 0,
      footerLast: true,
    });
    await dialog.evaluate((el: HTMLElement & { bodyClass?: string }) => (el.bodyClass = undefined));
    // Unset: the part goes again and the content is still there, once and shown.
    await expect.poll(async () => (await shape()).bodies).toBe(0);
    expect(await shape()).toMatchObject({ a: 1, b: 1, aParent: null, aVisible: true });
    // The trap still holds Tab over the moved content.
    await page.locator('#b').focus();
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'Save' })).toBeFocused();
  });

  test('re-opening during the exit animation keeps the dialog open', async ({ page }) => {
    await setContent(
      page,
      `
      <style>
        @keyframes out { from { opacity: 1; } to { opacity: 0; } }
        [data-part="panel"][data-state="closing"] { animation: out 300ms linear; }
      </style>
      <empty-tortilla-dialog heading="My Dialog" default-open>
        <button>Inside</button>
      </empty-tortilla-dialog>
    `,
    );
    const getClose = await spyOnEvent(page, 'emptyTortillaDialogClose');
    const dialog = page.locator('empty-tortilla-dialog');
    // Both in the page, 100 ms apart: no round trip can stretch the gap past the animation.
    const stateAtReopen = await dialog.evaluate(
      (el: any) =>
        new Promise<string | null>((resolve) => {
          el.open = false;
          setTimeout(() => {
            const state = el.querySelector('[data-part="panel"]').getAttribute('data-state');
            el.open = true;
            resolve(state);
          }, 100);
        }),
    );
    expect(stateAtReopen).toBe('closing');
    // waits out the 300 ms close animation and the 500 ms close cap: the reopen holds
    await page.waitForTimeout(700);
    await expect(page.locator('[data-part="overlay"]')).toBeVisible();
    await expect(page.locator('[data-part="panel"]')).toHaveAttribute('data-state', 'open');
    await expect(page.locator('[data-part="overlay"]')).toHaveAttribute('data-state', 'open');
    expect(await dialog.evaluate((el: any) => el.open)).toBe(true);
    expect(await getClose()).toEqual([]);
    // Still a working dialog: Escape closes it (after the animation).
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-part="overlay"]')).toBeHidden();
  });

  test('closeOnOverlayClick=false keeps dialog open on overlay click', async ({ page }) => {
    await setContent(
      page,
      `
      <empty-tortilla-dialog heading="My Dialog" default-open close-on-overlay-click="false">
        <p>Dialog content</p>
      </empty-tortilla-dialog>
    `,
    );
    await page.locator('[data-part="overlay"]').click({ position: { x: 5, y: 5 } });
    await expect(page.locator('[data-part="overlay"]')).toBeVisible();
  });

  test('focus moves to first focusable element on open', async ({ page }) => {
    await setContent(
      page,
      `
      <empty-tortilla-dialog heading="My Dialog">
        <button slot="trigger">Open</button>
        <button id="first-btn">First focusable</button>
        <button>Second</button>
      </empty-tortilla-dialog>
    `,
    );
    await page.locator('button[slot="trigger"]').click();
    await expect(page.locator('[data-part="overlay"]')).toBeVisible();
    // First focusable in the panel is the close button in the header
    await expect(page.locator('[data-part="close-button"]')).toBeFocused();
  });

  test('Tab cycles focus within dialog (focus trap)', async ({ page }) => {
    await setContent(
      page,
      `
      <empty-tortilla-dialog heading="My Dialog" default-open>
        <button id="btn-a">Button A</button>
        <button id="btn-b">Button B</button>
      </empty-tortilla-dialog>
    `,
    );
    // Focus is on close-button (first focusable)
    await expect(page.locator('[data-part="close-button"]')).toBeFocused();
    // Tab through to last (btn-b), then Tab again should wrap to close-button
    await page.keyboard.press('Tab'); // -> btn-a
    await page.keyboard.press('Tab'); // -> btn-b
    await page.keyboard.press('Tab'); // -> wrap to close-button
    await expect(page.locator('[data-part="close-button"]')).toBeFocused();
  });

  test('Shift+Tab wraps focus to last element', async ({ page }) => {
    await setContent(
      page,
      `
      <empty-tortilla-dialog heading="My Dialog" default-open>
        <button id="btn-a">Button A</button>
      </empty-tortilla-dialog>
    `,
    );
    // Focus is on close-button (first)
    await expect(page.locator('[data-part="close-button"]')).toBeFocused();
    await page.keyboard.press('Shift+Tab'); // -> wrap to btn-a (last)
    await expect(page.locator('#btn-a')).toBeFocused();
  });

  test('focus returns to trigger after closing', async ({ page }) => {
    await setContent(
      page,
      `
      <empty-tortilla-dialog heading="My Dialog">
        <button slot="trigger" id="trig">Open</button>
        <p>Content</p>
      </empty-tortilla-dialog>
    `,
    );
    await page.locator('button[slot="trigger"]').click();
    await page.keyboard.press('Escape');
    await expect(page.locator('#trig')).toBeFocused();
  });

  test('panel has role="dialog" and aria-modal="true"', async ({ page }) => {
    await setContent(
      page,
      `
      <empty-tortilla-dialog heading="My Dialog" default-open>
        <p>Content</p>
      </empty-tortilla-dialog>
    `,
    );
    await expect(page.locator('[data-part="panel"]')).toHaveAttribute('role', 'dialog');
    await expect(page.locator('[data-part="panel"]')).toHaveAttribute('aria-modal', 'true');
  });

  test('alertdialog variant sets role="alertdialog"', async ({ page }) => {
    await setContent(
      page,
      `
      <empty-tortilla-dialog heading="Confirm" variant="alertdialog" default-open>
        <p>Are you sure?</p>
      </empty-tortilla-dialog>
    `,
    );
    await expect(page.locator('[data-part="panel"]')).toHaveAttribute('role', 'alertdialog');
  });

  test('emits emptyTortillaDialogOpen on open', async ({ page }) => {
    await setContent(
      page,
      `
      <empty-tortilla-dialog heading="My Dialog">
        <button slot="trigger">Open</button>
        <p>Content</p>
      </empty-tortilla-dialog>
    `,
    );
    const getEvents = await spyOnEvent(page, 'emptyTortillaDialogOpen');
    await page.locator('button[slot="trigger"]').click();
    await page.locator('[data-part="overlay"]:not([hidden])').waitFor({ state: 'attached' });
    const events = await getEvents();
    expect(events).toHaveLength(1);
  });

  test('emits emptyTortillaDialogClose on Escape', async ({ page }) => {
    await setContent(
      page,
      `
      <empty-tortilla-dialog heading="My Dialog" default-open>
        <p>Content</p>
      </empty-tortilla-dialog>
    `,
    );
    const getEvents = await spyOnEvent(page, 'emptyTortillaDialogClose');
    await page.keyboard.press('Escape');
    await page.locator('[data-part="overlay"][hidden]').waitFor({ state: 'attached' });
    const events = await getEvents();
    expect(events).toHaveLength(1);
  });

  test('axe audit passes — closed', async ({ page }) => {
    await setContent(
      page,
      `
      <empty-tortilla-dialog heading="My Dialog">
        <button slot="trigger">Open dialog</button>
        <p>Dialog body content.</p>
      </empty-tortilla-dialog>
    `,
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — open', async ({ page }) => {
    await setContent(
      page,
      `
      <empty-tortilla-dialog heading="My Dialog" default-open>
        <p>Dialog body content.</p>
      </empty-tortilla-dialog>
    `,
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('visual: dialog-closed', async ({ page }) => {
    await setContent(
      page,
      `
      <empty-tortilla-dialog heading="My Dialog">
        <button slot="trigger">Open dialog</button>
        <p>Body content</p>
      </empty-tortilla-dialog>
    `,
    );
    await expect(page).toHaveScreenshot('dialog-closed.png');
  });

  test('visual: dialog-open', async ({ page }) => {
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
      <empty-tortilla-dialog heading="My Dialog" default-open>
        <p>Dialog body content.</p>
        <div slot="footer" style="display:flex;gap:8px;justify-content:flex-end;margin-top:16px;">
          <button>Cancel</button>
          <button>Confirm</button>
        </div>
      </empty-tortilla-dialog>
    `,
    );
    await expect(page).toHaveScreenshot('dialog-open.png');
  });

  test('visual: dialog-alert-variant', async ({ page }) => {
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
      <empty-tortilla-dialog heading="Delete item?" variant="alertdialog" default-open>
        <p>This action cannot be undone.</p>
        <div slot="footer" style="display:flex;gap:8px;justify-content:flex-end;margin-top:16px;">
          <button>Cancel</button>
          <button style="background:#dc2626;color:#fff;border:none;padding:6px 14px;border-radius:4px;">Delete</button>
        </div>
      </empty-tortilla-dialog>
    `,
    );
    await expect(page).toHaveScreenshot('dialog-alert-variant.png');
  });

  test.describe('non-modal (modal=false)', () => {
    const markup = `
      <button id="before">Before</button>
      <empty-tortilla-dialog heading="Results">
        <button slot="trigger">Open</button>
        <button id="inside">Inside</button>
      </empty-tortilla-dialog>
      <button id="after">After</button>
    `;

    test.beforeEach(async ({ page }) => {
      await setContent(page, markup);
      await page.locator('empty-tortilla-dialog').evaluate((el) => {
        (el as HTMLElement & { modal: boolean }).modal = false;
      });
    });

    test('focus moves in, Tab can leave the panel, the page stays clickable', async ({ page }) => {
      await page.locator('button[slot="trigger"]').click();
      // As in modal mode, the first focusable element is the header's close button.
      await expect(page.locator('[data-part="close-button"]')).toBeFocused();
      await expect(page.locator('[data-part="panel"]')).not.toHaveAttribute('aria-modal', /.*/);
      await page.keyboard.press('Tab');
      await page.keyboard.press('Tab');
      await expect(page.locator('#after')).toBeFocused();
      await page.locator('#before').click();
      await expect(page.locator('#before')).toBeFocused();
      await expect(page.locator('[data-part="panel"]')).toBeVisible();
      expect(await page.evaluate(() => getComputedStyle(document.body).overflow)).not.toBe(
        'hidden',
      );
    });

    test('Escape inside closes it and focus returns to the trigger', async ({ page }) => {
      await page.locator('button[slot="trigger"]').click();
      // As in modal mode, the first focusable element is the header's close button.
      await expect(page.locator('[data-part="close-button"]')).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(page.locator('[data-part="overlay"]')).toBeHidden();
      await expect(page.locator('button[slot="trigger"]')).toBeFocused();
    });

    test('axe audit passes — non-modal open', async ({ page }) => {
      await page.locator('button[slot="trigger"]').click();
      await expect(page.locator('[data-part="panel"]')).toBeVisible();
      const results = await runAxe(page);
      expect(results.violations).toEqual([]);
    });
  });
});

test.describe('empty-tortilla-dialog focus containment and return', () => {
  const OVERLAY_STYLE = `<style>
    [data-part="overlay"]:not([hidden]) { position: fixed; inset: 0; display: flex; align-items: center; justify-content: center; }
    [data-part="panel"] { min-width: 200px; min-height: 100px; background: #fff; }
  </style>`;

  test('Shift+Tab after clicking body text wraps to the last tabbable', async ({
    page,
    browserName,
  }) => {
    await setContent(
      page,
      `<button id="before">Before</button>
      <empty-tortilla-dialog heading="Edit" default-open>
        <p id="text">Some body text</p>
        <button id="a">A</button>
        <div slot="footer"><button id="save">Save</button></div>
      </empty-tortilla-dialog>`,
    );
    await expect(page.locator('[data-part="close-button"]')).toBeFocused();
    await page.locator('#text').click();
    await page.keyboard.press('Shift+Tab');
    await expect(page.locator('#save')).toBeFocused();
    // Clicking the text focuses the trap's wrapper, and Tab is the browser's while a stop lies
    // ahead. Chromium starts from the wrapper, at the first stop; WebKit and Firefox (162; older
    // ones did as Chromium) start from the clicked text (the sequential focus navigation starting
    // point), at the stop after it.
    await page.locator('#text').click();
    await page.keyboard.press('Tab');
    await expect(
      page.locator(browserName === 'chromium' ? '[data-part="close-button"]' : '#a'),
    ).toBeFocused();
  });

  test('Tab after clicking body text below the last tabbable wraps to the first', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-dialog heading="Edit" default-open>
        <button id="a">A</button>
        <p id="tail">Body text after the last control</p>
      </empty-tortilla-dialog>
      <button id="after">After</button>`,
    );
    await expect(page.locator('[data-part="close-button"]')).toBeFocused();
    // WebKit moves on from the clicked text, past which the panel has no stop: it would leave
    // the panel for the page, so the trap wraps.
    await page.locator('#tail').click();
    await page.keyboard.press('Tab');
    await expect(page.locator('[data-part="close-button"]')).toBeFocused();
    // From a stop, the next Tab is the browser's as usual.
    await page.keyboard.press('Tab');
    await expect(page.locator('#a')).toBeFocused();
  });

  test('a toggle-group as the last control: Tab from its tab stop wraps to the close button', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-dialog heading="Align" default-open>
        <div slot="footer">
          <empty-tortilla-toggle-group aria-label="Alignment" value="center">
            <empty-tortilla-toggle-group-item value="left" label="Left"></empty-tortilla-toggle-group-item>
            <empty-tortilla-toggle-group-item value="center" label="Center"></empty-tortilla-toggle-group-item>
            <empty-tortilla-toggle-group-item value="right" label="Right"></empty-tortilla-toggle-group-item>
          </empty-tortilla-toggle-group>
        </div>
      </empty-tortilla-dialog>
      <button id="after">After</button>`,
    );
    await expect(page.locator('[data-part="close-button"]')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.getByRole('radio', { name: 'Center' })).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('[data-part="close-button"]')).toBeFocused();
  });

  test('a dialog with only a native radio group keeps Tab inside', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-dialog label="Pick" default-open hide-close-button>
        <input type="radio" name="r" id="r1" aria-label="One" checked />
        <input type="radio" name="r" id="r2" aria-label="Two" />
      </empty-tortilla-dialog>
      <button id="after">After</button>`,
    );
    await expect(page.locator('#r1')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('#r1')).toBeFocused();
  });

  test('a tablist first: initial focus is the selected tab, Shift+Tab wraps to the last control', async ({
    page,
  }) => {
    await setContent(
      page,
      `<button id="trig">Trigger</button>
      <empty-tortilla-dialog label="Settings" hide-close-button>
        <empty-tortilla-tabs default-value="t2">
          <button slot="tabs" data-tab-id="t1">One</button>
          <button slot="tabs" data-tab-id="t2">Two</button>
          <empty-tortilla-tab-panel tab-id="t1"><p>Panel 1</p></empty-tortilla-tab-panel>
          <empty-tortilla-tab-panel tab-id="t2"><p>Panel 2</p></empty-tortilla-tab-panel>
        </empty-tortilla-tabs>
        <div slot="footer"><button id="done">Done</button></div>
      </empty-tortilla-dialog>`,
    );
    await page.locator('empty-tortilla-dialog').evaluate((el: any) => el.show());
    await expect(page.locator('[data-tab-id="t2"]')).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(page.locator('#done')).toBeFocused();
  });

  test('nested: an inner alert-dialog at its defaults shields the outer dialog from Escape', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-dialog id="outer" heading="Edit" default-open>
        <button id="ask">Close</button>
        <empty-tortilla-alert-dialog id="inner" heading="Discard changes?">
          <div slot="footer"><button id="keep">Keep editing</button><button id="discard">Discard</button></div>
        </empty-tortilla-alert-dialog>
      </empty-tortilla-dialog>`,
    );
    await page.locator('#ask').focus();
    await page.locator('#inner').evaluate((el: any) => el.show());
    await expect(page.locator('#keep')).toBeFocused();
    await page.keyboard.press('Escape');
    // negative check: neither dialog took the Escape
    await page.waitForTimeout(100);
    expect(await page.locator('#outer').evaluate((el: any) => el.open)).toBe(true);
    expect(await page.locator('#inner').evaluate((el: any) => el.open)).toBe(true);
    await page.keyboard.press('Tab');
    await expect(page.locator('#discard')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('#keep')).toBeFocused();
  });

  test('nested: one Escape closes only the inner dialog, focus returns inside the outer, the next closes the outer', async ({
    page,
  }) => {
    await setContent(
      page,
      `<button id="trig">Open</button>
      <empty-tortilla-dialog id="outer" heading="Edit">
        <button id="open-inner">More</button>
        <empty-tortilla-dialog id="inner" heading="More">
          <button id="inner-btn">Inner</button>
        </empty-tortilla-dialog>
      </empty-tortilla-dialog>`,
    );
    await page.locator('#trig').focus();
    await page.locator('#outer').evaluate((el: any) => el.show());
    await expect(page.locator('#outer [data-part="close-button"]').first()).toBeFocused();
    await page.locator('#open-inner').focus();
    await page.locator('#inner').evaluate((el: any) => el.show());
    await expect(page.locator('#inner [data-part="close-button"]')).toBeFocused();
    expect(await page.evaluate(() => document.body.style.overflow)).toBe('hidden');
    await page.keyboard.press('Escape');
    await expect(page.locator('#inner [data-part="overlay"]')).toBeHidden();
    expect(await page.locator('#outer').evaluate((el: any) => el.open)).toBe(true);
    await expect(page.locator('#open-inner')).toBeFocused();
    // The outer is still modal: the page behind it stays locked.
    expect(await page.evaluate(() => document.body.style.overflow)).toBe('hidden');
    await page.keyboard.press('Escape');
    await expect(page.locator('#outer > div > [data-part="overlay"]')).toBeHidden();
    await expect(page.locator('#trig')).toBeFocused();
  });

  test('the scroll lock restores the inline body overflow the page had', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-dialog heading="Edit"><p>Body</p></empty-tortilla-dialog>`,
    );
    await page.evaluate(() => (document.body.style.overflow = 'clip'));
    await page.locator('empty-tortilla-dialog').evaluate((el: any) => el.show());
    await expect.poll(() => page.evaluate(() => document.body.style.overflow)).toBe('hidden');
    await page.locator('empty-tortilla-dialog').evaluate((el: any) => el.hide());
    await expect.poll(() => page.evaluate(() => document.body.style.overflow)).toBe('clip');
  });

  test('closing the outer with the inner left open does not leave a dead Tab key', async ({
    page,
  }) => {
    await setContent(
      page,
      `<button id="trig">Open</button><button id="next">Next</button>
      <empty-tortilla-dialog id="outer" heading="Edit" default-open>
        <empty-tortilla-alert-dialog id="inner" heading="Sure?" default-open>
          <div slot="footer"><button>OK</button></div>
        </empty-tortilla-alert-dialog>
      </empty-tortilla-dialog>`,
    );
    await page.locator('#outer').evaluate((el: any) => el.hide());
    await expect(page.locator('#outer [data-part="overlay"]').first()).toBeHidden();
    await page.locator('#trig').focus();
    await page.keyboard.press('Tab');
    await expect(page.locator('#next')).toBeFocused();
    // No modal is visible any more, so the page must scroll again.
    await expect.poll(() => page.evaluate(() => document.body.style.overflow)).toBe('');
  });

  test('reopening the outer over a still-open inner: the page locks again and the inner keeps the keyboard', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-dialog id="outer" heading="Edit" default-open>
        <button id="o">Outer</button>
        <empty-tortilla-alert-dialog id="inner" heading="Sure?" default-open>
          <div slot="footer"><button id="i1">Keep</button><button id="i2">Discard</button></div>
        </empty-tortilla-alert-dialog>
      </empty-tortilla-dialog>`,
    );
    await expect(page.locator('#i1')).toBeFocused();
    await page.locator('#outer').evaluate((el: any) => el.hide());
    await expect.poll(() => page.evaluate(() => document.body.style.overflow)).toBe('');
    await page.locator('#outer').evaluate((el: any) => el.show());
    await expect.poll(() => page.evaluate(() => document.body.style.overflow)).toBe('hidden');
    await page.locator('#i2').focus();
    await page.keyboard.press('Tab');
    await expect(page.locator('#i1')).toBeFocused();
  });

  test('controls the trap does not list are still reached by Tab in the middle of the panel', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-dialog heading="Edit" default-open>
        <button id="a">A</button>
        <div id="ed" contenteditable="true">Edit me</div>
        <div id="sc" style="overflow:auto;height:40px;width:200px">${'Long text line. '.repeat(80)}</div>
        <video id="v" controls width="200" height="100"></video>
        <button id="b">B</button>
      </empty-tortilla-dialog>`,
    );
    await page.locator('#a').focus();
    await page.keyboard.press('Tab');
    await expect(page.locator('#ed')).toBeFocused();
    // A keyboard-focusable scroller is a Chromium behaviour; elsewhere Tab goes on to the video.
    await page.keyboard.press('Tab');
    const next = await page.evaluate(() => document.activeElement?.id);
    expect(['sc', 'v']).toContain(next);
    if (next === 'sc') await page.keyboard.press('Tab');
    await expect(page.locator('#v')).toBeFocused();
  });

  test('a contenteditable as the last control is an end stop: Tab from it wraps', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-dialog heading="Notes" default-open>
        <div id="ed" contenteditable="true">Edit me</div>
      </empty-tortilla-dialog>
      <button id="after">After</button>`,
    );
    await expect(page.locator('[data-part="close-button"]')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('#ed')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('[data-part="close-button"]')).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(page.locator('#ed')).toBeFocused();
  });

  test('positive tabindex: Tab follows the sequential order and stays inside', async ({ page }) => {
    await setContent(
      page,
      `<button id="before">Before</button>
      <empty-tortilla-dialog heading="Edit" default-open hide-close-button>
        <button id="a">A</button>
        <button id="b" tabindex="1">B</button>
        <button id="c">C</button>
      </empty-tortilla-dialog>
      <button id="after">After</button>`,
    );
    // The sequence is B (tabindex 1), then A and C in document order.
    await expect(page.locator('#b')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('#a')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('#c')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('#b')).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(page.locator('#c')).toBeFocused();
  });

  test('F6 to the toast region while a modal is open: Tab reaches the toast action', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-dialog heading="Edit" default-open><button id="a">A</button></empty-tortilla-dialog>
      <empty-tortilla-toast-provider id="toasts"></empty-tortilla-toast-provider>`,
    );
    await expect(page.locator('[data-part="close-button"]')).toBeFocused();
    await page.evaluate(() => {
      (document.getElementById('toasts') as any).add({
        heading: 'Archived',
        actionLabel: 'Undo',
        duration: 0,
      });
    });
    await expect(page.locator('[data-part="action-button"]')).toBeVisible();
    await page.locator('#a').focus();
    await page.keyboard.press('F6');
    await expect(
      page.locator('[data-empty-tortilla-component-name="toast-provider"]'),
    ).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('[data-part="action-button"]')).toBeFocused();
  });

  test('show() without a trigger returns focus to the element that had it on Escape', async ({
    page,
  }) => {
    await setContent(
      page,
      `<button id="opener">Open</button>
      <empty-tortilla-dialog heading="Edit"><p>Body</p></empty-tortilla-dialog>`,
    );
    await page.locator('#opener').focus();
    await page.locator('empty-tortilla-dialog').evaluate((el: any) => el.show());
    await expect(page.locator('[data-part="close-button"]')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-part="overlay"]')).toBeHidden();
    await expect(page.locator('#opener')).toBeFocused();
  });

  test('the open prop + the close button returns focus to the previously focused element', async ({
    page,
  }) => {
    await setContent(
      page,
      `<input id="field" aria-label="Field" />
      <empty-tortilla-dialog heading="Edit"><p>Body</p></empty-tortilla-dialog>`,
    );
    await page.locator('#field').focus();
    await page.locator('empty-tortilla-dialog').evaluate((el: any) => (el.open = true));
    await expect(page.locator('[data-part="close-button"]')).toBeFocused();
    await page.locator('[data-part="close-button"]').click();
    await expect(page.locator('#field')).toBeFocused();
  });

  test('focus returns to the real button inside a wrapper trigger', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-dialog heading="Edit">
        <empty-tortilla-button slot="trigger" label="Open"></empty-tortilla-button>
        <p>Body</p>
      </empty-tortilla-dialog>`,
    );
    const real = page.locator('empty-tortilla-button button');
    await real.click();
    await expect(page.locator('[data-part="close-button"]')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-part="overlay"]')).toBeHidden();
    await expect(real).toBeFocused();
  });

  test('an opener removed while open falls back to the trigger', async ({ page }) => {
    await setContent(
      page,
      `<button id="gone">Gone soon</button>
      <empty-tortilla-dialog heading="Edit">
        <button slot="trigger" id="trig">Open</button>
        <p>Body</p>
      </empty-tortilla-dialog>`,
    );
    await page.locator('#gone').focus();
    await page.locator('empty-tortilla-dialog').evaluate((el: any) => el.show());
    await expect(page.locator('[data-part="close-button"]')).toBeFocused();
    await page.evaluate(() => document.getElementById('gone')!.remove());
    await page.keyboard.press('Escape');
    await expect(page.locator('#trig')).toBeFocused();
  });

  test('alert-dialog backdrop click then Shift+Tab / Tab stays inside', async ({ page }) => {
    await setContent(
      page,
      `${OVERLAY_STYLE}<button id="before">Before</button>
      <empty-tortilla-alert-dialog heading="Delete?" default-open>
        <div slot="footer"><button id="cancel">Cancel</button><button id="ok">Delete</button></div>
      </empty-tortilla-alert-dialog>`,
    );
    await expect(page.locator('#cancel')).toBeFocused();
    await page.locator('[data-part="overlay"]').click({ position: { x: 5, y: 5 } });
    await expect(page.locator('[data-part="overlay"]')).toBeVisible();
    await page.keyboard.press('Shift+Tab');
    await expect(page.locator('#ok')).toBeFocused();
    await page.locator('[data-part="overlay"]').click({ position: { x: 5, y: 5 } });
    await page.keyboard.press('Tab');
    await expect(page.locator('#cancel')).toBeFocused();
  });

  test('non-modal: hide() while the user is typing in the page leaves focus there', async ({
    page,
  }) => {
    await setContent(
      page,
      `<input id="field" aria-label="Field" />
      <empty-tortilla-dialog heading="Results">
        <button slot="trigger" id="trig">Open</button>
        <button>Inside</button>
      </empty-tortilla-dialog>`,
    );
    await page.locator('empty-tortilla-dialog').evaluate((el: any) => (el.modal = false));
    await page.locator('#trig').click();
    await expect(page.locator('[data-part="close-button"]')).toBeFocused();
    await page.locator('#field').click();
    await page.keyboard.type('abc');
    await page.locator('empty-tortilla-dialog').evaluate((el: any) => el.hide());
    await expect(page.locator('[data-part="overlay"]')).toBeHidden();
    await page.evaluate(
      () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
    );
    await expect(page.locator('#field')).toBeFocused();
  });
});

test.describe('empty-tortilla-dialog after a DOM move', () => {
  test('backdrop click still closes after the dialog is re-parented', async ({ page }) => {
    await setContent(
      page,
      `<style>
        [data-part="overlay"]:not([hidden]) { position: fixed; inset: 0; display: flex; align-items: center; justify-content: center; }
        [data-part="panel"] { min-width: 200px; min-height: 100px; background: #fff; }
      </style>
      <empty-tortilla-dialog heading="My Dialog">
        <p>Dialog content</p>
      </empty-tortilla-dialog>`,
    );
    await moveElement(page, 'empty-tortilla-dialog');
    await page.locator('empty-tortilla-dialog').evaluate((el: any) => el.show());
    await expect(page.locator('[data-part="overlay"]')).toBeVisible();
    await page.locator('[data-part="overlay"]').click({ position: { x: 5, y: 5 } });
    await expect(page.locator('[data-part="overlay"]')).toBeHidden();
  });

  test.describe('Escape layers, initial focus and removal', () => {
    test('a popover left open behind a modal dialog keeps its Escape, and gets focus back', async ({
      page,
    }) => {
      await setContent(
        page,
        `<empty-tortilla-popover>
           <button slot="trigger" id="more">More</button>
           <button id="reset">Reset…</button>
         </empty-tortilla-popover>
         <empty-tortilla-dialog id="confirm" heading="Reset?" disable-animations>
           <button id="ok">OK</button>
         </empty-tortilla-dialog>`,
      );
      await page.evaluate(() =>
        document
          .getElementById('reset')!
          .addEventListener('click', () => (document.getElementById('confirm') as any).show()),
      );
      const popoverPanel = page.locator('empty-tortilla-popover [data-part="panel"]');
      const dialogPanel = page.locator('#confirm [data-part="panel"]');
      await page.locator('#more').click();
      await page.locator('#reset').click();
      await expect(dialogPanel).toBeVisible();
      await expect(page.locator('#confirm [data-part="close-button"]')).toBeFocused();
      // The first Escape is the dialog's: the popover behind it stays open...
      await page.keyboard.press('Escape');
      await expect(dialogPanel).toBeHidden();
      await expect(popoverPanel).toBeVisible();
      // ...so the opener inside it takes focus back, and the next Escape is the popover's.
      await expect(page.locator('#reset')).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(popoverPanel).toBeHidden();
      await expect(page.locator('#more')).toBeFocused();
    });

    test('removing an open dialog hands focus back to its opener; a move does not', async ({
      page,
    }) => {
      await setContent(
        page,
        `<button id="opener">Open</button>
         <div id="elsewhere"></div>
         <empty-tortilla-dialog id="d" heading="Edit" disable-animations>
           <button id="inside">Inside</button>
         </empty-tortilla-dialog>`,
      );
      await page.evaluate(() =>
        document
          .getElementById('opener')!
          .addEventListener('click', () => (document.getElementById('d') as any).show()),
      );
      await page.locator('#opener').click();
      await page.locator('#inside').focus();
      await moveElement(page, '#d');
      await expect(page.locator('#d [data-part="panel"]')).toBeVisible();
      await page.locator('#inside').focus();
      await page.evaluate(() => document.getElementById('d')!.remove());
      await expect(page.locator('#opener')).toBeFocused();
    });

    test('focus starts on the [autofocus] element, or on what initialFocus selects', async ({
      page,
    }) => {
      await setContent(
        page,
        `<empty-tortilla-dialog id="a" heading="Edit" disable-animations>
           <input id="name" aria-label="Name" />
           <input id="email" aria-label="Email" autofocus />
         </empty-tortilla-dialog>
         <empty-tortilla-dialog id="b" heading="Delete?" initial-focus="[data-action=cancel]" disable-animations>
           <button slot="footer" data-action="delete">Delete</button>
           <button slot="footer" data-action="cancel">Cancel</button>
         </empty-tortilla-dialog>`,
      );
      await page.locator('#a').evaluate((el: any) => el.show());
      await expect(page.locator('#email')).toBeFocused();
      await page.locator('#a').evaluate((el: any) => el.hide());
      await page.locator('#b').evaluate((el: any) => el.show());
      await expect(page.locator('#b [data-action="cancel"]')).toBeFocused();
    });

    test('a logical side resolves to the physical edge of the writing direction', async ({
      page,
    }) => {
      await setContent(
        page,
        `<div dir="rtl"><empty-tortilla-dialog heading="Menu" side="start" default-open></empty-tortilla-dialog></div>`,
      );
      await expect(page.locator('[data-part="panel"]')).toHaveAttribute('data-side', 'right');
    });
  });
});
