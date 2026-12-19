import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe, spyOnEvent } from '../../../e2e-utils';

test.describe('empty-tortilla-alert', () => {
  test('each variant is read once, whole, in its lane; the box itself is not a live region', async ({
    page,
  }) => {
    for (const [variant, lane] of [
      ['info', 'polite'],
      ['success', 'polite'],
      ['warning', 'polite'],
      ['error', 'assertive'],
    ]) {
      await setContent(
        page,
        `<empty-tortilla-alert variant="${variant}" heading="Heads up"><span slot="description">Read this.</span></empty-tortilla-alert>`,
      );
      const box = page.locator('[data-empty-tortilla-component-name="alert"]');
      await expect(box).not.toHaveAttribute('role', /.+/);
      await expect(box).not.toHaveAttribute('aria-live', /.+/);
      const entries = page.locator(`[data-part="announcement"] [data-lane="${lane}"] > div`);
      await expect(entries).toHaveCount(1);
      await expect(entries).toHaveText('Heads up. Read this.');
      // One text node, never a block per part: each block would be inserted, and read, again.
      expect(
        await entries.evaluate((el) => [el.childNodes.length, el.firstChild?.nodeType]),
      ).toEqual([1, 3]);
    }
  });

  test('an alert added on an event reaches its live region in one mutation, complete', async ({
    page,
  }) => {
    await setContent(page, `<main id="m"></main>`);
    // What a reader is handed: every text added to a live region, mutation by mutation.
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
      const alert = document.createElement('empty-tortilla-alert');
      alert.setAttribute('variant', 'error');
      alert.setAttribute('heading', 'Payment failed');
      alert.innerHTML = '<span slot="description">Your card was declined.</span>';
      document.getElementById('m')!.appendChild(alert);
    });
    await expect(
      page.locator('[data-part="announcement"] [data-lane="assertive"] > div'),
    ).toHaveCount(1);
    expect(await page.evaluate(() => (window as any).__heard)).toEqual([
      'Payment failed. Your card was declined.',
    ]);
    // A new text is read again, the same one is not.
    await page.evaluate(() =>
      document.querySelector('empty-tortilla-alert')!.setAttribute('heading', 'Payment retried'),
    );
    await expect.poll(() => page.evaluate(() => (window as any).__heard.length)).toBe(2);
  });

  test('dismiss button is not shown by default', async ({ page }) => {
    await setContent(page, `<empty-tortilla-alert heading="Note"></empty-tortilla-alert>`);
    await expect(page.locator('[data-part="close-button"]')).not.toBeAttached();
  });

  test('dismiss button is shown when dismissible is set', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-alert heading="Note" dismissible></empty-tortilla-alert>`,
    );
    await expect(page.locator('[data-part="close-button"]')).toBeVisible();
  });

  test('clicking dismiss button hides the alert', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-alert heading="Note" dismissible></empty-tortilla-alert>`,
    );
    await page.locator('[data-part="close-button"]').click();
    await expect(page.locator('[data-empty-tortilla-component-name="alert"]')).toBeHidden();
  });

  test('emits emptyTortillaAlertDismiss on dismiss click', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-alert heading="Note" dismissible></empty-tortilla-alert>`,
    );
    const getEvents = await spyOnEvent(page, 'emptyTortillaAlertDismiss');
    await page.locator('[data-part="close-button"]').click();
    const events = await getEvents();
    expect(events).toHaveLength(1);
  });

  test('title prop renders in the title part', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-alert heading="Something went wrong"></empty-tortilla-alert>`,
    );
    await expect(page.locator('[data-part="title"]')).toContainText('Something went wrong');
  });

  test('axe audit passes — info variant', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-alert variant="info" heading="Information">
        <span slot="description">This is an informational message.</span>
      </empty-tortilla-alert>`,
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — error variant', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-alert variant="error" heading="Error occurred">
        <span slot="description">Please fix the errors below.</span>
      </empty-tortilla-alert>`,
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — dismissible', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-alert heading="Dismissible alert" dismissible>
        <span slot="description">You can close this.</span>
      </empty-tortilla-alert>`,
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  // ── Visual snapshots ──────────────────────────────────────────────────────

  test('visual: alert-info', async ({ page }) => {
    await setContent(
      page,
      `<style>
        body { padding: 16px; font-family: sans-serif; }
        [data-empty-tortilla-component-name="alert"] { display: flex; gap: 12px; padding: 12px 16px; border-radius: 6px;
          border: 1px solid #3b82f6; background: #eff6ff; color: #1e40af; }
        [data-part="title"] { font-weight: 600; }
        [data-part="description"] { font-size: 14px; margin-top: 2px; }
      </style>
      <empty-tortilla-alert variant="info" heading="Did you know?">
        <span slot="description">This is an informational message.</span>
      </empty-tortilla-alert>`,
    );
    await expect(page).toHaveScreenshot('alert-info.png');
  });

  test('visual: alert-success', async ({ page }) => {
    await setContent(
      page,
      `<style>
        body { padding: 16px; font-family: sans-serif; }
        [data-empty-tortilla-component-name="alert"] { display: flex; gap: 12px; padding: 12px 16px; border-radius: 6px;
          border: 1px solid #22c55e; background: #f0fdf4; color: #166534; }
        [data-part="title"] { font-weight: 600; }
      </style>
      <empty-tortilla-alert variant="success" heading="Changes saved successfully!"></empty-tortilla-alert>`,
    );
    await expect(page).toHaveScreenshot('alert-success.png');
  });

  test('visual: alert-warning', async ({ page }) => {
    await setContent(
      page,
      `<style>
        body { padding: 16px; font-family: sans-serif; }
        [data-empty-tortilla-component-name="alert"] { display: flex; gap: 12px; padding: 12px 16px; border-radius: 6px;
          border: 1px solid #f59e0b; background: #fffbeb; color: #92400e; }
        [data-part="title"] { font-weight: 600; }
      </style>
      <empty-tortilla-alert variant="warning" heading="Subscription expiring soon"></empty-tortilla-alert>`,
    );
    await expect(page).toHaveScreenshot('alert-warning.png');
  });

  test('visual: alert-error', async ({ page }) => {
    await setContent(
      page,
      `<style>
        body { padding: 16px; font-family: sans-serif; }
        [data-empty-tortilla-component-name="alert"] { display: flex; gap: 12px; padding: 12px 16px; border-radius: 6px;
          border: 1px solid #ef4444; background: #fef2f2; color: #991b1b; }
        [data-part="title"] { font-weight: 600; }
      </style>
      <empty-tortilla-alert variant="error" heading="Authentication failed">
        <span slot="description">Invalid credentials. Please try again.</span>
      </empty-tortilla-alert>`,
    );
    await expect(page).toHaveScreenshot('alert-error.png');
  });

  test('visual: alert-dismissible', async ({ page }) => {
    await setContent(
      page,
      `<style>
        body { padding: 16px; font-family: sans-serif; }
        [data-empty-tortilla-component-name="alert"] { display: flex; align-items: flex-start; gap: 12px; padding: 12px 16px;
          border-radius: 6px; border: 1px solid #3b82f6; background: #eff6ff; color: #1e40af; }
        [data-part="title"] { font-weight: 600; flex: 1; }
        [data-part="close-button"] { background: none; border: none; cursor: pointer;
          color: #1e40af; font-size: 16px; line-height: 1; padding: 0; }
      </style>
      <empty-tortilla-alert variant="info" heading="You have new messages" dismissible></empty-tortilla-alert>`,
    );
    await expect(page).toHaveScreenshot('alert-dismissible.png');
  });
});
