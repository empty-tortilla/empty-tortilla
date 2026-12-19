import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe, spyOnEvent, moveElement } from '../../../e2e-utils';

const MARKUP = `
  <style>[data-part='prompt']{background:#fff;border:1px solid #ccc;padding:12px;min-width:220px}</style>
  <empty-tortilla-popconfirm heading="Delete this row?" description="This cannot be undone."
    confirm-label="Delete">
    <empty-tortilla-button slot="trigger" label="Delete"></empty-tortilla-button>
  </empty-tortilla-popconfirm>`;

const openIt = async (page: import('@playwright/test').Page) => {
  await page.locator('[slot="trigger"] button').click();
  await expect(page.locator('[data-part="prompt"]')).toBeVisible();
};

test.describe('empty-tortilla-popconfirm', () => {
  test('opens from its trigger as an alertdialog', async ({ page }) => {
    await setContent(page, MARKUP);
    await openIt(page);
    const prompt = page.locator('[data-part="prompt"]');
    // alertdialog, not dialog: a screen reader announces its description on open, which is the
    // whole point of a confirmation.
    await expect(prompt).toHaveAttribute('role', 'alertdialog');
    await expect(prompt).toHaveAccessibleName('Delete this row?');
    await expect(prompt).toHaveAccessibleDescription('This cannot be undone.');
  });

  test('the prompt keeps offset px from the trigger button, not from its inline host', async ({
    page,
  }) => {
    await setContent(page, `<div style="padding: 120px 16px 16px">${MARKUP}</div>`);
    await openIt(page);
    const button = (await page.locator('[slot="trigger"] button').boundingBox())!;
    const prompt = page.locator('[data-part="prompt"]');
    // placement="top" (the default): the prompt's bottom edge is 8 px above the button.
    await expect
      .poll(async () =>
        Math.round(
          button.y - (await prompt.boundingBox())!.y - (await prompt.boundingBox())!.height,
        ),
      )
      .toBe(8);
  });

  test('focus lands on the safe action, not the destructive one', async ({ page }) => {
    await setContent(page, MARKUP);
    await openIt(page);
    // Popover would focus the first focusable in the panel; here a reflexive Enter must cancel
    // rather than delete.
    await expect(page.locator('[data-part="cancel-button"]')).toBeFocused();
  });

  test('can start on the confirm button when the action is not destructive', async ({ page }) => {
    await setContent(
      page,
      MARKUP.replace('confirm-label="Delete"', 'confirm-label="Send" initial-focus="confirm"'),
    );
    await openIt(page);
    await expect(page.locator('[data-part="confirm-button"]')).toBeFocused();
  });

  test('Enter on the focused cancel button cancels', async ({ page }) => {
    await setContent(page, MARKUP);
    const cancels = await spyOnEvent(page, 'emptyTortillaPopconfirmCancel');
    const confirms = await spyOnEvent(page, 'emptyTortillaPopconfirmConfirm');
    await openIt(page);
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-part="prompt"]')).toBeHidden();
    expect(await confirms()).toHaveLength(0);
    expect((await cancels()) as Array<{ reason: string }>).toEqual([{ reason: 'cancel' }]);
  });

  test('Escape reports the prompt as abandoned, not merely closed', async ({ page }) => {
    await setContent(page, MARKUP);
    const cancels = await spyOnEvent(page, 'emptyTortillaPopconfirmCancel');
    await openIt(page);
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-part="prompt"]')).toBeHidden();
    // Popover's dismissal is silent; a consumer needs to tell an abandoned prompt from an
    // unanswered one.
    expect((await cancels()) as Array<{ reason: string }>).toEqual([{ reason: 'dismiss' }]);
  });

  test('confirming closes and emits once', async ({ page }) => {
    await setContent(page, MARKUP);
    const confirms = await spyOnEvent(page, 'emptyTortillaPopconfirmConfirm');
    await openIt(page);
    await page.locator('[data-part="confirm-button"]').click();
    await expect(page.locator('[data-part="prompt"]')).toBeHidden();
    expect(await confirms()).toHaveLength(1);
  });

  test('a pending confirm stays open and cannot be fired twice', async ({ page }) => {
    await setContent(
      page,
      MARKUP.replace('confirm-label="Delete"', 'confirm-label="Delete" pending-on-confirm'),
    );
    const confirms = await spyOnEvent(page, 'emptyTortillaPopconfirmConfirm');
    await openIt(page);
    const confirm = page.locator('[data-part="confirm-button"]');
    await confirm.focus();
    await page.keyboard.press('Enter');

    // Held open on purpose while the async work runs: both buttons aria-disabled (not
    // `disabled`, which would drop the keyboard user's focus to <body>), the prompt busy.
    await expect(page.locator('[data-part="prompt"]')).toBeVisible();
    await expect(confirm).toBeFocused();
    await expect(confirm).toHaveAttribute('aria-disabled', 'true');
    await expect(page.locator('[data-part="cancel-button"]')).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    await expect(page.locator('[data-part="prompt"]')).toHaveAttribute('aria-busy', 'true');
    await page.keyboard.press('Enter');
    // Playwright will not click an aria-disabled button; a user still can.
    await confirm.click({ force: true });
    expect(await confirms()).toHaveLength(1);

    await page
      .locator('empty-tortilla-popconfirm')
      .evaluate((el) => (el as HTMLElement & { resolve: () => Promise<void> }).resolve());
    await expect(page.locator('[data-part="prompt"]')).toBeHidden();
    // Focus goes back to the trigger, not to <body>.
    await expect(page.locator('[slot="trigger"] button')).toBeFocused();
  });

  test('while pending, Escape, an outside click and the trigger leave the prompt open', async ({
    page,
  }) => {
    await setContent(
      page,
      `<button id="elsewhere">Elsewhere</button>${MARKUP.replace('confirm-label="Delete"', 'confirm-label="Delete" pending-on-confirm')}`,
    );
    const cancels = await spyOnEvent(page, 'emptyTortillaPopconfirmCancel');
    await openIt(page);
    await page.locator('[data-part="confirm-button"]').click();
    const prompt = page.locator('[data-part="prompt"]');
    await page.keyboard.press('Escape');
    await expect(prompt).toBeVisible();
    await page.locator('#elsewhere').click();
    await expect(prompt).toBeVisible();
    await page.locator('[slot="trigger"] button').click();
    await expect(prompt).toBeVisible();
    expect(await cancels()).toEqual([]);
    await page
      .locator('empty-tortilla-popconfirm')
      .evaluate((el) => (el as HTMLElement & { resolve: () => Promise<void> }).resolve());
    await expect(prompt).toBeHidden();
    expect(await cancels()).toEqual([]);
    // Settled: the trigger opens it again.
    await openIt(page);
  });

  test("while pending, a click on the trigger still reaches the consumer's own handler", async ({
    page,
  }) => {
    await setContent(
      page,
      `<div style="height: 200px"></div>
      <empty-tortilla-popconfirm heading="Delete?" pending-on-confirm>
        <button slot="trigger" id="trg" onclick="window.__clicks = (window.__clicks || 0) + 1">Delete</button>
      </empty-tortilla-popconfirm>`,
    );
    const prompt = page.locator('[data-part="prompt"]');
    await page.locator('#trg').click();
    await expect(prompt).toBeVisible();
    await page.locator('[data-part="confirm-button"]').click();
    expect(await page.evaluate(() => (window as any).__clicks)).toBe(1);
    await page.locator('#trg').click();
    // The click is the consumer's: it is not stopped on its way. The prompt stays open, and
    // focus stays on the trigger the click put it on.
    expect(await page.evaluate(() => (window as any).__clicks)).toBe(2);
    // negative check: the click on the trigger does not close the prompt
    await page.waitForTimeout(100);
    await expect(prompt).toBeVisible();
    await expect(page.locator('#trg')).toBeFocused();
  });

  test('a slotted description renders and describes the prompt without the prop', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-popconfirm heading="Delete this row?">
        <empty-tortilla-button slot="trigger" label="Delete"></empty-tortilla-button>
        <span slot="description">This <b>cannot</b> be undone.</span>
      </empty-tortilla-popconfirm>`,
    );
    await openIt(page);
    await expect(page.getByText('cannot')).toBeVisible();
    await expect(page.locator('[data-part="prompt"]')).toHaveAccessibleDescription(
      'This cannot be undone.',
    );
    expect((await runAxe(page)).violations).toEqual([]);
  });

  test('with the actions slot, focus moves to the first slotted action on open', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-popconfirm heading="Archive?">
        <button slot="trigger" id="trig">Archive</button>
        <div slot="actions"><button id="no">Keep</button><button id="yes">Archive it</button></div>
      </empty-tortilla-popconfirm>`,
    );
    await page.locator('#trig').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-part="prompt"]')).toBeVisible();
    await expect(page.locator('#no')).toBeFocused();
    expect((await runAxe(page)).violations).toEqual([]);
  });

  test('with no focusable action the prompt itself takes focus', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-popconfirm heading="Working…">
        <button slot="trigger" id="trig">Run</button>
        <div slot="actions"><span>Please wait</span></div>
      </empty-tortilla-popconfirm>`,
    );
    await page.locator('#trig').click();
    await expect(page.locator('[data-part="prompt"]')).toBeFocused();
  });

  test('returns focus to the trigger on close', async ({ page }) => {
    await setContent(page, MARKUP);
    await openIt(page);
    await page.locator('[data-part="cancel-button"]').click();
    await expect(page.locator('[slot="trigger"] button')).toBeFocused();
  });

  test('passes axe, closed and open', async ({ page }) => {
    await setContent(page, MARKUP);
    expect((await runAxe(page)).violations).toEqual([]);
    await openIt(page);
    expect((await runAxe(page)).violations).toEqual([]);
  });
});

test.describe('empty-tortilla-popconfirm after a DOM move', () => {
  test('a prompt in a re-ordered row still opens', async ({ page }) => {
    await setContent(page, `<ul><li id="row">${MARKUP}</li><li id="other">Other row</li></ul>`);
    // A keyed re-sort moves the row node: a disconnect and a connect, like this move.
    await moveElement(page, '#row');
    await openIt(page);
    await expect(page.locator('[slot="trigger"] button')).toHaveAttribute('aria-expanded', 'true');
  });
});
