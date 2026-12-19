import { test, expect } from '../../../e2e-fixtures';
import {
  setContent,
  runAxe,
  moveElement,
  TOUCH_CONTEXT,
  hasTouchInput,
  NO_TOUCH_INPUT,
} from '../../../e2e-utils';

test.describe('empty-tortilla-toast-provider + empty-tortilla-toast', () => {
  test('provider renders an accessible region', async ({ page }) => {
    await setContent(page, `<empty-tortilla-toast-provider></empty-tortilla-toast-provider>`);
    const region = page.locator('[data-empty-tortilla-component-name="toast-provider"]');
    await expect(region).toHaveAttribute('role', 'region');
    await expect(region).toHaveAttribute('aria-label', 'Notifications');
    // Not a live region itself: its announcer beside it reads each toast.
    await expect(region).not.toHaveAttribute('aria-live', /.+/);
  });

  test('each toast reaches the reader once, complete, in one mutation; queued ones in order', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-toast-provider id="toasts"></empty-tortilla-toast-provider>`,
    );
    // Every text added to a live region, mutation by mutation: what a reader is handed.
    await page.evaluate(() => {
      const w = window as any;
      w.__heard = [];
      new MutationObserver((records) => {
        for (const r of records) {
          const target = r.target as Element;
          const live = target.closest?.(
            '[aria-live]:not([aria-live="off"]), [role="alert"], [role="status"]',
          );
          if (!live) continue;
          r.addedNodes.forEach((n) => n.textContent && w.__heard.push(n.textContent));
          if (r.type === 'characterData') w.__heard.push(target.textContent);
        }
      }).observe(document.body, { childList: true, subtree: true, characterData: true });
    });
    await page.waitForTimeout(200); // the announcer's lanes have been in the tree for a while
    await page.evaluate(() => {
      const t = document.getElementById('toasts') as any;
      t.add({ heading: 'Hello!', description: 'This is a default toast.' });
      t.add({
        heading: 'Message archived',
        description: 'It is in the Archive folder.',
        actionLabel: 'Undo',
      });
      t.add({ heading: 'Upload failed', variant: 'error', duration: 0 });
    });
    await expect(page.locator('empty-tortilla-toast')).toHaveCount(3);
    // negative check: past the alert's own settle delay, nothing else reached a live region
    await page.waitForTimeout(400);
    expect(await page.evaluate(() => (window as any).__heard)).toEqual([
      'Hello! This is a default toast.',
      'Message archived. It is in the Archive folder.',
      'Upload failed',
    ]);
    // Each entry is one text node: child blocks are each reported inserted, and read again.
    const shapes = await page
      .locator('[data-part="status"] [data-lane] > div')
      .evaluateAll((els) => els.map((el) => [el.childNodes.length, el.firstChild?.nodeType]));
    expect(shapes).toEqual([
      [1, 3],
      [1, 3],
      [1, 3],
    ]);
    await expect(page.locator('[data-part="status"] [data-lane="assertive"] > div')).toHaveText([
      'Upload failed',
    ]);
    // F6 still reaches the region.
    await page.keyboard.press('F6');
    await expect(
      page.locator('[data-empty-tortilla-component-name="toast-provider"]'),
    ).toBeFocused();
  });

  test('provider is empty initially', async ({ page }) => {
    await setContent(page, `<empty-tortilla-toast-provider></empty-tortilla-toast-provider>`);
    await expect(page.locator('empty-tortilla-toast')).toHaveCount(0);
  });

  test('add() via imperative API renders a toast', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-toast-provider id="toasts"></empty-tortilla-toast-provider>`,
    );
    await page.evaluate(() => {
      const provider = document.getElementById('toasts') as any;
      provider.add({ heading: 'File saved', variant: 'success', duration: 0 });
    });
    await expect(page.locator('empty-tortilla-toast')).toHaveCount(1);
    await expect(page.locator('[data-part="title"]')).toContainText('File saved');
  });

  test('dismiss() removes the toast', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-toast-provider id="toasts"></empty-tortilla-toast-provider>`,
    );
    await page.evaluate(async () => {
      const provider = document.getElementById('toasts') as any;
      const id = await provider.add({ heading: 'Test', duration: 0 });
      (window as any).__toastId = id;
    });
    await expect(page.locator('empty-tortilla-toast')).toHaveCount(1);

    await page.evaluate(async () => {
      const provider = document.getElementById('toasts') as any;
      await provider.dismiss((window as any).__toastId);
    });
    // Gone once its 300 ms exit animation has run.
    await expect(page.locator('empty-tortilla-toast')).toHaveCount(0);
  });

  test('manual dismiss button removes the toast', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-toast-provider id="toasts"></empty-tortilla-toast-provider>`,
    );
    await page.evaluate(() => {
      const provider = document.getElementById('toasts') as any;
      provider.add({ heading: 'Hello', duration: 0 });
    });
    await expect(page.locator('empty-tortilla-toast')).toHaveCount(1);
    await page.locator('[data-part="close-button"]').click();
    await expect(page.locator('empty-tortilla-toast')).toHaveCount(0);
  });

  test('multiple toasts stack in the region', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-toast-provider id="toasts"></empty-tortilla-toast-provider>`,
    );
    await page.evaluate(() => {
      const provider = document.getElementById('toasts') as any;
      provider.add({ heading: 'Toast 1', duration: 0 });
      provider.add({ heading: 'Toast 2', duration: 0 });
      provider.add({ heading: 'Toast 3', duration: 0 });
    });
    await expect(page.locator('empty-tortilla-toast')).toHaveCount(3);
  });

  test('auto-dismiss fires after duration', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-toast-provider id="toasts"></empty-tortilla-toast-provider>`,
    );
    await page.evaluate(() => {
      const provider = document.getElementById('toasts') as any;
      provider.add({ heading: 'Auto gone', duration: 200 });
    });
    await expect(page.locator('empty-tortilla-toast')).toHaveCount(1);
    await expect(page.locator('empty-tortilla-toast')).toHaveCount(0);
  });

  test('auto-dismiss still fires after the provider is moved', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-toast-provider id="toasts"></empty-tortilla-toast-provider>`,
    );
    await page.evaluate(() => {
      const provider = document.getElementById('toasts') as any;
      provider.add({ heading: 'Moved', duration: 500 });
    });
    await expect(page.locator('empty-tortilla-toast')).toHaveCount(1);
    await moveElement(page, 'empty-tortilla-toast-provider');
    await expect(page.locator('empty-tortilla-toast')).toHaveCount(0, { timeout: 3000 });
  });

  test('a maxVisible of 0 means no limit, and add() still works', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-toast-provider id="toasts" max-visible="0"></empty-tortilla-toast-provider>`,
    );
    const ids = await page.evaluate(async () => {
      const provider = document.getElementById('toasts') as any;
      return [
        await provider.add({ heading: 'A', duration: 0 }),
        await provider.add({ heading: 'B', duration: 0 }),
      ];
    });
    expect(ids).toHaveLength(2);
    await expect(page.locator('empty-tortilla-toast')).toHaveCount(2);
  });

  test('axe audit passes — empty provider', async ({ page }) => {
    await setContent(page, `<empty-tortilla-toast-provider></empty-tortilla-toast-provider>`);
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — with toast', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-toast-provider id="toasts"></empty-tortilla-toast-provider>`,
    );
    await page.evaluate(() => {
      const provider = document.getElementById('toasts') as any;
      provider.add({ heading: 'Success', variant: 'success', duration: 0 });
    });
    await expect(page.locator('empty-tortilla-toast')).toHaveCount(1);
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  // ── Visual snapshots ──────────────────────────────────────────────────────

  const BASE_STYLE = `
    <style>
      body { font-family: sans-serif; min-height: 200px; }
      [data-empty-tortilla-component-name="toast"] {
        position: fixed; bottom: 16px; right: 16px;
        display: flex; flex-direction: column; gap: 8px; width: 320px;
      }
      empty-tortilla-toast [data-empty-tortilla-component-name="toast"] {
        display: flex; align-items: flex-start; gap: 12px;
        padding: 12px 16px; border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0,0,0,.15);
        background: #fff; border: 1px solid #e5e7eb;
      }
      empty-tortilla-toast [data-part="title"] { font-weight: 600; font-size: 14px; flex: 1; }
      empty-tortilla-toast [data-part="description"] { font-size: 13px; color: #6b7280; margin-top: 2px; }
      empty-tortilla-toast [data-part="close-button"] {
        background: none; border: none; cursor: pointer;
        color: #9ca3af; font-size: 14px; padding: 0; line-height: 1;
      }
    </style>
  `;

  test('visual: toast-single', async ({ page }) => {
    await setContent(
      page,
      `${BASE_STYLE}
      <empty-tortilla-toast-provider id="toasts"></empty-tortilla-toast-provider>
      <script type="module">
        const p = document.getElementById('toasts');
        await p.componentOnReady();
        p.add({ heading: 'Changes saved', description: 'Your profile has been updated.', variant: 'success', duration: 0 });
      </script>`,
    );
    await expect(page.locator('empty-tortilla-toast')).toHaveCount(1);
    await expect(page).toHaveScreenshot('toast-single.png');
  });

  test('visual: toast-stacked', async ({ page }) => {
    await setContent(
      page,
      `${BASE_STYLE}
      <empty-tortilla-toast-provider id="toasts"></empty-tortilla-toast-provider>
      <script type="module">
        const p = document.getElementById('toasts');
        await p.componentOnReady();
        p.add({ heading: 'File uploaded', variant: 'success', duration: 0 });
        p.add({ heading: 'Low disk space', variant: 'warning', duration: 0 });
        p.add({ heading: 'Connection lost', variant: 'error', duration: 0 });
      </script>`,
    );
    await expect(page.locator('empty-tortilla-toast')).toHaveCount(3);
    await expect(page).toHaveScreenshot('toast-stacked.png');
  });

  test('visual: toast-all-variants', async ({ page }) => {
    await setContent(
      page,
      `${BASE_STYLE}
      <style>
        empty-tortilla-toast[data-state="visible"][data-variant="info"] [data-empty-tortilla-component-name="toast"] { border-color: #3b82f6; }
        empty-tortilla-toast[data-state="visible"][data-variant="success"] [data-empty-tortilla-component-name="toast"] { border-color: #22c55e; }
        empty-tortilla-toast[data-state="visible"][data-variant="warning"] [data-empty-tortilla-component-name="toast"] { border-color: #f59e0b; }
        empty-tortilla-toast[data-state="visible"][data-variant="error"] [data-empty-tortilla-component-name="toast"] { border-color: #ef4444; }
      </style>
      <empty-tortilla-toast-provider id="toasts"></empty-tortilla-toast-provider>
      <script type="module">
        const p = document.getElementById('toasts');
        await p.componentOnReady();
        p.add({ heading: 'Info toast', variant: 'info', duration: 0 });
        p.add({ heading: 'Success toast', variant: 'success', duration: 0 });
        p.add({ heading: 'Warning toast', variant: 'warning', duration: 0 });
        p.add({ heading: 'Error toast', variant: 'error', duration: 0 });
      </script>`,
    );
    await expect(page.locator('empty-tortilla-toast')).toHaveCount(4);
    await expect(page).toHaveScreenshot('toast-all-variants.png');
  });

  test('F6 moves focus into the region and back; Tab reaches the action', async ({ page }) => {
    await setContent(
      page,
      `<button id="before">Before</button><empty-tortilla-toast-provider id="toasts"></empty-tortilla-toast-provider>`,
    );
    await page.evaluate(() => {
      (document.getElementById('toasts') as any).add({ heading: 'Archived', actionLabel: 'Undo' });
    });
    await expect(page.locator('[data-part="action-button"]')).toBeVisible();
    await page.locator('#before').focus();
    await page.keyboard.press('F6');
    const region = page.locator('[data-empty-tortilla-component-name="toast-provider"]');
    await expect(region).toBeFocused();
    await expect(region).toHaveAttribute('data-paused', '');
    await page.keyboard.press('Tab');
    await expect(page.locator('[data-part="action-button"]')).toBeFocused();
    await page.keyboard.press('F6');
    await expect(page.locator('#before')).toBeFocused();
    await expect(region).not.toHaveAttribute('data-paused', '');
  });

  test('hovering the region holds the countdown', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-toast-provider id="toasts" style="display:block;width:300px"></empty-tortilla-toast-provider>`,
    );
    await page.evaluate(() => {
      (document.getElementById('toasts') as any).add({ heading: 'Saved', duration: 600 });
    });
    const toast = page.locator('[data-empty-tortilla-component-name="toast"]');
    await expect(toast).toBeVisible();
    await toast.hover();
    await expect(toast).toHaveAttribute('data-paused', '');
    // negative check: hovered, it outlives its 600 ms duration
    await page.waitForTimeout(1000);
    await expect(toast).toHaveAttribute('data-state', 'visible');
    await page.mouse.move(600, 600);
    await expect(page.locator('empty-tortilla-toast')).toHaveCount(0, { timeout: 3000 });
  });

  test('dismissing the last toast from the keyboard returns focus to where F6 left', async ({
    page,
  }) => {
    await setContent(
      page,
      `<button id="trigger">Trigger</button><empty-tortilla-toast-provider id="toasts"></empty-tortilla-toast-provider>`,
    );
    await page.evaluate(() => {
      (document.getElementById('toasts') as any).add({ heading: 'Saved', duration: 0 });
    });
    await expect(page.locator('[data-part="close-button"]')).toBeVisible();
    await page.locator('#trigger').focus();
    await page.keyboard.press('F6');
    await page.keyboard.press('Tab');
    await expect(page.locator('[data-part="close-button"]')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('empty-tortilla-toast')).toHaveCount(0);
    await expect(page.locator('#trigger')).toBeFocused();
  });

  test('dismissing one of two toasts from the keyboard keeps focus in the remaining one', async ({
    page,
  }) => {
    await setContent(
      page,
      `<button id="trigger">Trigger</button><empty-tortilla-toast-provider id="toasts"></empty-tortilla-toast-provider>`,
    );
    await page.evaluate(() => {
      const p = document.getElementById('toasts') as any;
      p.add({ heading: 'First', duration: 0 });
      p.add({ heading: 'Second', actionLabel: 'Undo' });
    });
    await expect(page.locator('empty-tortilla-toast')).toHaveCount(2);
    // Both toasts hydrated: their buttons are the region's Tab stops.
    await expect(page.locator('[data-part="close-button"]')).toHaveCount(2);
    await expect(page.locator('[data-part="action-button"]')).toBeVisible();
    await page.locator('#trigger').focus();
    await page.keyboard.press('F6');
    await page.keyboard.press('Tab');
    const first = page.locator('empty-tortilla-toast').first();
    await expect(first.locator('[data-part="close-button"]')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('empty-tortilla-toast')).toHaveCount(1);
    await expect(page.locator('[data-part="action-button"]')).toBeFocused();
    // The trip out still goes back to where F6 came from.
    await page.keyboard.press('F6');
    await expect(page.locator('#trigger')).toBeFocused();
  });

  test('clicking Dismiss on the last toast does not leave the region paused', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-toast-provider id="toasts" style="display:block;width:300px"></empty-tortilla-toast-provider>`,
    );
    await page.evaluate(() => {
      (document.getElementById('toasts') as any).add({ heading: 'Saved', duration: 0 });
    });
    await page.locator('[data-part="close-button"]').click();
    await expect(page.locator('empty-tortilla-toast')).toHaveCount(0);
    await page.mouse.move(600, 600);
    await page.evaluate(() => {
      (document.getElementById('toasts') as any).add({ heading: 'Quick', duration: 500 });
    });
    await expect(page.locator('empty-tortilla-toast')).toHaveCount(1);
    await expect(page.locator('empty-tortilla-toast')).toHaveCount(0, { timeout: 2000 });
  });

  test('actionable assertive toast passes axe', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-toast-provider id="toasts"></empty-tortilla-toast-provider>`,
    );
    await page.evaluate(() => {
      (document.getElementById('toasts') as any).add({
        heading: 'Payment declined',
        variant: 'error',
        live: 'assertive',
        actionLabel: 'Retry',
      });
    });
    await expect(page.locator('[data-part="action-button"]')).toBeVisible();
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });
});

// Real touch (a tap's compatibility mouse events included), so Chromium with a touch context.
test.describe('empty-tortilla-toast-provider touch', { tag: '@mobile' }, () => {
  test.skip(({ browserName }) => !hasTouchInput(browserName), NO_TOUCH_INPUT);
  test.use(TOUCH_CONTEXT);

  test('a tap on Dismiss does not leave later toasts paused', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-toast-provider id="toasts" style="display:block;width:300px"></empty-tortilla-toast-provider>`,
    );
    await page.evaluate(() => {
      (document.getElementById('toasts') as any).add({ heading: 'Saved', duration: 0 });
    });
    await page.locator('[data-part="close-button"]').tap();
    await expect(page.locator('empty-tortilla-toast')).toHaveCount(0);
    await page.evaluate(() => {
      (document.getElementById('toasts') as any).add({ heading: 'Quick', duration: 500 });
    });
    await expect(page.locator('empty-tortilla-toast')).toHaveCount(1);
    const region = page.locator('[data-empty-tortilla-component-name="toast-provider"]');
    await expect(region).not.toHaveAttribute('data-paused', '');
    await expect(page.locator('empty-tortilla-toast')).toHaveCount(0, { timeout: 2000 });
  });

  test('tapping a toast body pauses only while the finger is down', async ({ page }) => {
    await setContent(
      page,
      `<button id="other">Other</button><empty-tortilla-toast-provider id="toasts" style="display:block;width:300px"></empty-tortilla-toast-provider>`,
    );
    await page.evaluate(() => {
      (document.getElementById('toasts') as any).add({ heading: 'Saved', duration: 800 });
    });
    await page.locator('[data-part="title"]').tap();
    // The tap focuses the region (tabindex=-1): that pause is the focus rule. Move focus away.
    await page.locator('#other').focus();
    await expect(page.locator('empty-tortilla-toast')).toHaveCount(0, { timeout: 3000 });
  });
});
