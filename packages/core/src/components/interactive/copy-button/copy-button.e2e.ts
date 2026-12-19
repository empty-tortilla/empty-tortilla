import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe, spyOnEvent } from '../../../e2e-utils';

test.describe('empty-tortilla-copy-button', () => {
  test.beforeEach(async ({ context, browserName }) => {
    if (browserName === 'chromium') {
      await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    }
  });

  test('renders a button with the label', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-copy-button value="hello" label="Copy link"></empty-tortilla-copy-button>',
    );
    // useInnerText: default AND copied content are now both permanently
    // mounted (only visibility toggles — see copy-button.tsx's own comment on
    // why), so a plain textContent-based match would see both concatenated.
    await expect(page.locator('button')).toHaveText('Copy link', { useInnerText: true });
  });

  test('clicking writes the value to the clipboard and shows the copied state', async ({
    page,
    browserName,
  }) => {
    await setContent(
      page,
      '<empty-tortilla-copy-button value="npm install foo" copied-label="Copied!"></empty-tortilla-copy-button>',
    );
    await page.locator('button').click();
    // What the eye sees; the button's name stays "Copy" (the normal text, visually hidden).
    await expect(page.locator('[data-part="copied-label"]')).toBeVisible();
    await expect(page.locator('[data-part="copied-label"]')).toHaveText('Copied!');
    await expect(page.locator('empty-tortilla-copy-button')).toHaveAttribute(
      'data-state',
      'copied',
    );
    if (browserName === 'chromium') {
      const clipboardText = await page.evaluate(() => navigator.clipboard.readText());
      expect(clipboardText).toBe('npm install foo');
    }
  });

  test('the name stays the label while "Copied" shows; the status says it once', async ({
    page,
  }) => {
    await setContent(
      page,
      '<empty-tortilla-copy-button value="npm install foo" label="Copy command"></empty-tortilla-copy-button>',
    );
    const button = page.getByRole('button', { name: 'Copy command' });
    await button.click();
    await expect(page.locator('[data-part="copied-label"]')).toBeVisible();
    await expect(page.locator('[data-part="copied-label"]')).toHaveText('Copied');
    await expect(button).toHaveAccessibleName('Copy command');
    await expect(page.locator('[data-part="status"]')).toHaveText('Copied');
  });

  test('emits emptyTortillaCopyButtonCopy with the copied value', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-copy-button value="hello"></empty-tortilla-copy-button>',
    );
    const getEvents = await spyOnEvent(page, 'emptyTortillaCopyButtonCopy');
    await page.locator('button').click();
    // clipboard.writeText() is async — clicking doesn't wait for its handler to
    // resolve, so wait for the state change it drives before reading events.
    await expect(page.locator('empty-tortilla-copy-button')).toHaveAttribute(
      'data-state',
      'copied',
    );
    const events = await getEvents();
    expect(events).toEqual(['hello']);
  });

  test('reverts to the default state after resetDelay', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-copy-button value="hello" reset-delay="200" copied-label="Copied!"></empty-tortilla-copy-button>',
    );
    await page.locator('button').click();
    await expect(page.locator('[data-part="copied-label"]')).toBeVisible();
    await expect(page.locator('[data-part="copied-label"]')).toBeHidden({ timeout: 2000 });
    await expect(page.locator('button')).toHaveText('Copy', { useInnerText: true });
    await expect(page.locator('empty-tortilla-copy-button')).toHaveAttribute(
      'data-state',
      'default',
    );
  });

  test('assigning resetDelay=undefined via property does not instantly revert the copied state', async ({
    page,
  }) => {
    // A story/consumer binding this prop via property syntax even when its own
    // value is undefined (e.g. lit's `.resetDelay=${args.resetDelay}`) clobbers
    // the class-field default of 2000 the moment it assigns — and
    // setTimeout(fn, undefined) coerces to a 0ms delay, so the "copied" state
    // reverted before it could ever be visibly observed.
    await setContent(
      page,
      '<empty-tortilla-copy-button value="hello"></empty-tortilla-copy-button>',
    );
    await page.locator('empty-tortilla-copy-button').evaluate((el) => {
      (el as unknown as { resetDelay: number | undefined }).resetDelay = undefined;
    });
    await page.locator('button').click();
    await expect(page.locator('empty-tortilla-copy-button')).toHaveAttribute(
      'data-state',
      'copied',
    );
    // negative check: still "copied" before its reset delay ends
    await page.waitForTimeout(300);
    await expect(page.locator('empty-tortilla-copy-button')).toHaveAttribute(
      'data-state',
      'copied',
    );
  });

  test('disabled button cannot be clicked to copy', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-copy-button value="hello" disabled></empty-tortilla-copy-button>',
    );
    await expect(page.locator('button')).toBeDisabled();
    await expect(page.locator('empty-tortilla-copy-button')).toHaveAttribute(
      'data-state',
      'disabled',
    );
  });

  test('start-icon/end-icon slots forward to the inner button', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-copy-button value="hello">
        <span slot="start-icon" data-testid="icon">📋</span>
        Copy
      </empty-tortilla-copy-button>`,
    );
    await expect(page.locator('[data-testid="icon"]')).toBeVisible();
  });

  test('real slotted "copied" content becomes visible once copied (not just the fallback prop)', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-copy-button value="hello">
        Copy
        <span slot="copied" data-testid="real-copied">Done!</span>
      </empty-tortilla-copy-button>`,
    );
    await expect(page.locator('[data-testid="real-copied"]')).toBeAttached();
    await expect(page.locator('[data-testid="real-copied"]')).not.toBeVisible();

    await page.locator('button').click();

    await expect(page.locator('[data-testid="real-copied"]')).toBeVisible();
    await expect(page.locator('[data-testid="real-copied"]')).toHaveText('Done!');
  });

  test('axe audit passes', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-copy-button value="hello" label="Copy link"></empty-tortilla-copy-button>',
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — copied state', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-copy-button value="hello" label="Copy link"></empty-tortilla-copy-button>',
    );
    await page.locator('button').click();
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('visual: copy-button-default', async ({ page }) => {
    await setContent(
      page,
      `<style>
        empty-tortilla-copy-button button { display: inline-flex; align-items: center; gap: 6px; padding: 6px 12px; border: 1px solid #d1d5db; border-radius: 6px; background: #fff; font-family: sans-serif; font-size: 14px; cursor: pointer; }
      </style>
      <empty-tortilla-copy-button value="hello" label="Copy"></empty-tortilla-copy-button>`,
    );
    await expect(page).toHaveScreenshot('copy-button-default.png');
  });
});
