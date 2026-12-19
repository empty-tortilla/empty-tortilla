import { test, expect } from '../../../e2e-fixtures';
import {
  setContent,
  runAxe,
  spyOnEvent,
  moveElement,
  touchInput,
  hasTouchInput,
  NO_TOUCH_INPUT,
} from '../../../e2e-utils';

test.describe('empty-tortilla-tooltip', { tag: '@mobile' }, () => {
  test('tooltip is hidden by default', async ({ page }) => {
    await setContent(
      page,
      `
      <empty-tortilla-tooltip>
        <button slot="trigger">Hover me</button>
        Tooltip content
      </empty-tortilla-tooltip>
    `,
    );
    await expect(page.locator('[data-empty-tortilla-component-name="tooltip"]')).toHaveAttribute(
      'data-state',
      'closed',
    );
    await expect(page.locator('[data-empty-tortilla-component-name="tooltip"]')).toBeHidden();
  });

  test('tooltip opens on hover after openDelay', async ({ page }) => {
    await setContent(
      page,
      `
      <empty-tortilla-tooltip open-delay="0">
        <button slot="trigger">Hover me</button>
        Tooltip content
      </empty-tortilla-tooltip>
    `,
    );
    await page.locator('button[slot="trigger"]').hover();
    await expect(page.locator('[data-empty-tortilla-component-name="tooltip"]')).toHaveAttribute(
      'data-state',
      'open',
    );
    await expect(page.locator('[data-empty-tortilla-component-name="tooltip"]')).toBeVisible();
  });

  test('tooltip closes on mouseleave', async ({ page }) => {
    await setContent(
      page,
      `
      <empty-tortilla-tooltip open-delay="0" close-delay="0">
        <button slot="trigger">Hover me</button>
        Tooltip content
      </empty-tortilla-tooltip>
    `,
    );
    await page.locator('button[slot="trigger"]').hover();
    await expect(page.locator('[data-empty-tortilla-component-name="tooltip"]')).toBeVisible();
    await page.mouse.move(0, 0);
    await expect(page.locator('[data-empty-tortilla-component-name="tooltip"]')).toBeHidden();
  });

  test('tooltip opens on keyboard focus', async ({ page }) => {
    await setContent(
      page,
      `
      <empty-tortilla-tooltip open-delay="0">
        <button slot="trigger">Focus me</button>
        Tooltip content
      </empty-tortilla-tooltip>
    `,
    );
    await page.locator('button[slot="trigger"]').focus();
    await expect(page.locator('[data-empty-tortilla-component-name="tooltip"]')).toBeVisible();
  });

  test('tooltip closes on blur', async ({ page }) => {
    await setContent(
      page,
      `
      <empty-tortilla-tooltip open-delay="0" close-delay="0">
        <button slot="trigger">Focus me</button>
        Tooltip content
      </empty-tortilla-tooltip>
      <button id="other">Other</button>
    `,
    );
    await page.locator('button[slot="trigger"]').focus();
    await expect(page.locator('[data-empty-tortilla-component-name="tooltip"]')).toBeVisible();
    await page.locator('#other').focus();
    await expect(page.locator('[data-empty-tortilla-component-name="tooltip"]')).toBeHidden();
  });

  test('Escape key closes tooltip', async ({ page }) => {
    await setContent(
      page,
      `
      <empty-tortilla-tooltip open-delay="0">
        <button slot="trigger">Focus me</button>
        Tooltip content
      </empty-tortilla-tooltip>
    `,
    );
    await page.locator('button[slot="trigger"]').focus();
    await expect(page.locator('[data-empty-tortilla-component-name="tooltip"]')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-empty-tortilla-component-name="tooltip"]')).toBeHidden();
  });

  test('after Escape on a focus-opened tooltip, hovering the trigger shows it again', async ({
    page,
  }) => {
    await setContent(
      page,
      `
      <div style="padding: 120px">
        <empty-tortilla-tooltip open-delay="0">
          <button slot="trigger">Focus me</button>
          Tooltip content
        </empty-tortilla-tooltip>
      </div>
    `,
    );
    const bubble = page.locator('[data-empty-tortilla-component-name="tooltip"]');
    await page.mouse.move(5, 5);
    await page.locator('button[slot="trigger"]').focus();
    await expect(bubble).toHaveAttribute('data-state', 'open');
    await page.keyboard.press('Escape');
    await expect(bubble).toHaveAttribute('data-state', 'closed');
    await page.locator('button[slot="trigger"]').hover();
    await expect(bubble).toHaveAttribute('data-state', 'open');
  });

  test('tooltip opens on keyboard focus when the trigger is a custom-element wrapper around a real button (not natively focusable itself)', async ({
    page,
  }) => {
    await setContent(
      page,
      `
      <empty-tortilla-tooltip open-delay="0" placement="top">
        <empty-tortilla-button slot="trigger" aria-label="Show">
          <empty-tortilla-icon icon="lucide:eye"></empty-tortilla-icon>
        </empty-tortilla-button>
        Show password
      </empty-tortilla-tooltip>
    `,
    );
    await page.locator('button').focus();
    // role="tooltip" is unique to the bubble — empty-tortilla-button/icon also
    // render their own [data-empty-tortilla-component-name="tooltip"], so that alone won't scope.
    await expect(page.locator('[role="tooltip"]')).toBeVisible();
  });

  test('aria-describedby is wired to the real inner button, not the non-focusable wrapper, when the trigger is a custom-element wrapper', async ({
    page,
  }) => {
    await setContent(
      page,
      `
      <empty-tortilla-tooltip open-delay="0">
        <empty-tortilla-button slot="trigger" aria-label="Show">
          <empty-tortilla-icon icon="lucide:eye"></empty-tortilla-icon>
        </empty-tortilla-button>
        Show password
      </empty-tortilla-tooltip>
    `,
    );
    const tooltipId = await page.locator('[role="tooltip"]').getAttribute('id');
    await expect(page.locator('button')).toHaveAttribute('aria-describedby', tooltipId!);
    await expect(page.locator('empty-tortilla-button')).not.toHaveAttribute('aria-describedby');
  });

  test('hover still opens the tooltip when the trigger is a custom-element wrapper', async ({
    page,
  }) => {
    await setContent(
      page,
      `
      <empty-tortilla-tooltip open-delay="0">
        <empty-tortilla-button slot="trigger" aria-label="Show">
          <empty-tortilla-icon icon="lucide:eye"></empty-tortilla-icon>
        </empty-tortilla-button>
        Show password
      </empty-tortilla-tooltip>
    `,
    );
    await page.locator('empty-tortilla-button').hover();
    await expect(page.locator('[role="tooltip"]')).toBeVisible();
  });

  test('aria-describedby links trigger to tooltip', async ({ page }) => {
    await setContent(
      page,
      `
      <empty-tortilla-tooltip open-delay="0">
        <button slot="trigger">Trigger</button>
        Tooltip content
      </empty-tortilla-tooltip>
    `,
    );
    const trigger = page.locator('button[slot="trigger"]');
    const tooltipId = await page
      .locator('[data-empty-tortilla-component-name="tooltip"]')
      .getAttribute('id');
    await expect(trigger).toHaveAttribute('aria-describedby', tooltipId!);
  });

  test('emits emptyTortillaTooltipOpen on hover', async ({ page }) => {
    await setContent(
      page,
      `
      <empty-tortilla-tooltip open-delay="0">
        <button slot="trigger">Hover me</button>
        Tooltip content
      </empty-tortilla-tooltip>
    `,
    );
    const getEvents = await spyOnEvent(page, 'emptyTortillaTooltipOpen');
    await page.locator('button[slot="trigger"]').hover();
    await page
      .locator('[data-empty-tortilla-component-name="tooltip"]:not([hidden])')
      .waitFor({ state: 'attached' });
    const events = await getEvents();
    expect(events).toHaveLength(1);
  });

  test('emits emptyTortillaTooltipClose on mouseleave', async ({ page }) => {
    await setContent(
      page,
      `
      <empty-tortilla-tooltip open-delay="0" close-delay="0">
        <button slot="trigger">Hover me</button>
        Tooltip content
      </empty-tortilla-tooltip>
    `,
    );
    await page.locator('button[slot="trigger"]').hover();
    await page
      .locator('[data-empty-tortilla-component-name="tooltip"]:not([hidden])')
      .waitFor({ state: 'attached' });
    const getEvents = await spyOnEvent(page, 'emptyTortillaTooltipClose');
    await page.mouse.move(0, 0);
    await page
      .locator('[data-empty-tortilla-component-name="tooltip"][hidden]')
      .waitFor({ state: 'attached' });
    const events = await getEvents();
    expect(events).toHaveLength(1);
  });

  test('axe audit passes — closed', async ({ page }) => {
    await setContent(
      page,
      `
      <empty-tortilla-tooltip>
        <button slot="trigger">Settings</button>
        Open settings panel
      </empty-tortilla-tooltip>
    `,
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — open', async ({ page }) => {
    await setContent(
      page,
      `
      <empty-tortilla-tooltip open-delay="0">
        <button slot="trigger">Settings</button>
        Open settings panel
      </empty-tortilla-tooltip>
    `,
    );
    await page.locator('button[slot="trigger"]').hover();
    await expect(page.locator('[data-empty-tortilla-component-name="tooltip"]')).toBeVisible();
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('visual: tooltip-closed', async ({ page }) => {
    await setContent(
      page,
      `
      <div style="padding: 80px; display: inline-block;">
        <empty-tortilla-tooltip>
          <button slot="trigger">Hover me</button>
          Tooltip content
        </empty-tortilla-tooltip>
      </div>
    `,
    );
    await expect(page).toHaveScreenshot('tooltip-closed.png');
  });

  test('visual: tooltip-open-top', async ({ page }) => {
    await setContent(
      page,
      `
      <div style="padding: 80px; display: inline-block;">
        <empty-tortilla-tooltip placement="top" open-delay="0">
          <button slot="trigger">Hover me</button>
          Tooltip on top
        </empty-tortilla-tooltip>
      </div>
    `,
    );
    await page.locator('button[slot="trigger"]').hover();
    await expect(page.locator('[data-empty-tortilla-component-name="tooltip"]')).toBeVisible();
    await expect(page).toHaveScreenshot('tooltip-open-top.png');
  });

  test('visual: tooltip-open-bottom', async ({ page }) => {
    await setContent(
      page,
      `
      <div style="padding: 80px; display: inline-block;">
        <empty-tortilla-tooltip placement="bottom" open-delay="0">
          <button slot="trigger">Hover me</button>
          Tooltip on bottom
        </empty-tortilla-tooltip>
      </div>
    `,
    );
    await page.locator('button[slot="trigger"]').hover();
    await expect(page.locator('[data-empty-tortilla-component-name="tooltip"]')).toBeVisible();
    await expect(page).toHaveScreenshot('tooltip-open-bottom.png');
  });

  test('visual: tooltip-open-left', async ({ page }) => {
    await setContent(
      page,
      `
      <div style="padding: 80px; display: inline-block;">
        <empty-tortilla-tooltip placement="left" open-delay="0">
          <button slot="trigger">Hover me</button>
          Tooltip on left
        </empty-tortilla-tooltip>
      </div>
    `,
    );
    await page.locator('button[slot="trigger"]').hover();
    await expect(page.locator('[data-empty-tortilla-component-name="tooltip"]')).toBeVisible();
    await expect(page).toHaveScreenshot('tooltip-open-left.png');
  });

  test('visual: tooltip-open-right', async ({ page }) => {
    await setContent(
      page,
      `
      <div style="padding: 80px; display: inline-block;">
        <empty-tortilla-tooltip placement="right" open-delay="0">
          <button slot="trigger">Hover me</button>
          Tooltip on right
        </empty-tortilla-tooltip>
      </div>
    `,
    );
    await page.locator('button[slot="trigger"]').hover();
    await expect(page.locator('[data-empty-tortilla-component-name="tooltip"]')).toBeVisible();
    await expect(page).toHaveScreenshot('tooltip-open-right.png');
  });

  test('stays open while the pointer crosses from the trigger onto the bubble (WCAG 1.4.13)', async ({
    page,
  }) => {
    await setContent(
      page,
      `
      <div style="padding: 120px">
        <empty-tortilla-tooltip open-delay="0" close-delay="150" placement="bottom">
          <button slot="trigger">Hover me</button>
          A longer tooltip the reader can move onto
        </empty-tortilla-tooltip>
      </div>
    `,
    );
    const bubble = page.locator('[data-empty-tortilla-component-name="tooltip"]');
    await page.locator('button[slot="trigger"]').hover();
    await expect(bubble).toHaveAttribute('data-state', 'open');
    const box = (await bubble.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 4 });
    // negative check: resting on the bubble keeps it open past the close delay
    await page.waitForTimeout(400);
    await expect(bubble).toHaveAttribute('data-state', 'open');
    await page.mouse.move(5, 5);
    await expect(bubble).toHaveAttribute('data-state', 'closed');
  });

  test('stays open however slowly the pointer crosses the gap to the bubble (WCAG 1.4.13)', async ({
    page,
    hasTouch,
  }) => {
    test.skip(hasTouch, 'a hover test: no hover on a touch screen');
    await setContent(
      page,
      `
      <div style="padding: 120px">
        <empty-tortilla-tooltip open-delay="0" close-delay="100" placement="bottom" offset="14">
          <button slot="trigger" style="width: 120px; height: 32px">Hover me</button>
          A longer tooltip the reader can move onto
        </empty-tortilla-tooltip>
      </div>
    `,
    );
    const bubble = page.locator('[data-empty-tortilla-component-name="tooltip"]');
    const trigger = page.locator('button[slot="trigger"]');
    await trigger.hover();
    await expect(bubble).toHaveAttribute('data-state', 'open');
    const t = (await trigger.boundingBox())!;
    const b = (await page.locator('[data-part="panel"]').boundingBox())!;
    const gapY = (t.y + t.height + b.y) / 2;
    expect(b.y - (t.y + t.height)).toBeGreaterThan(6);
    const x = t.x + t.width / 2;
    // Into the gap, and resting there far longer than the close delay.
    await page.mouse.move(x, t.y + t.height - 2);
    await page.mouse.move(x, gapY, { steps: 3 });
    await page.waitForTimeout(600);
    await expect(bubble).toHaveAttribute('data-state', 'open');
    // On to the bubble, then back through the gap to the trigger, as slowly.
    await page.mouse.move(x, b.y + b.height / 2, { steps: 3 });
    await page.waitForTimeout(300);
    await expect(bubble).toHaveAttribute('data-state', 'open');
    await page.mouse.move(x, gapY, { steps: 3 });
    await page.waitForTimeout(600);
    await expect(bubble).toHaveAttribute('data-state', 'open');
    await page.mouse.move(x, t.y + t.height / 2, { steps: 3 });
    await page.waitForTimeout(300);
    await expect(bubble).toHaveAttribute('data-state', 'open');
    // Out of the gap sideways, to neither: the close delay runs and it closes.
    await page.mouse.move(x, gapY, { steps: 3 });
    await page.mouse.move(x + 300, gapY, { steps: 6 });
    await expect(bubble).toHaveAttribute('data-state', 'closed');
  });

  test('shown to keyboard focus, it stays when a pointer passes over the trigger and leaves', async ({
    page,
    hasTouch,
  }) => {
    test.skip(hasTouch, 'a hover test: no hover on a touch screen');
    await setContent(
      page,
      `
      <button id="before">Before</button>
      <div style="padding: 120px">
        <empty-tortilla-tooltip open-delay="0" close-delay="50">
          <button slot="trigger">Save</button>
          Saves the draft
        </empty-tortilla-tooltip>
      </div>
      <button id="after">After</button>
    `,
    );
    const bubble = page.locator('[data-empty-tortilla-component-name="tooltip"]');
    const trigger = page.locator('button[slot="trigger"]');
    await page.locator('#before').focus();
    await page.keyboard.press('Tab');
    await expect(trigger).toBeFocused();
    await expect(bubble).toHaveAttribute('data-state', 'open');
    // A pointer passes over the trigger and goes away: focus is still there, so is the bubble.
    await trigger.hover();
    await page.mouse.move(5, 5, { steps: 4 });
    await page.waitForTimeout(400);
    await expect(bubble).toHaveAttribute('data-state', 'open');
    // Over the bubble and away, the same.
    const box = (await bubble.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 4 });
    await page.mouse.move(5, 5, { steps: 4 });
    await page.waitForTimeout(400);
    await expect(bubble).toHaveAttribute('data-state', 'open');
    // Escape dismisses it, focus where it was.
    await page.keyboard.press('Escape');
    await expect(bubble).toHaveAttribute('data-state', 'closed');
    await expect(trigger).toBeFocused();
    // Dismissed: a hover shows it again, and now leaving hides it.
    await trigger.hover();
    await expect(bubble).toHaveAttribute('data-state', 'open');
    await page.mouse.move(5, 5, { steps: 4 });
    await expect(bubble).toHaveAttribute('data-state', 'closed');
    // Focus leaving closes one that focus holds.
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    await expect(bubble).toHaveAttribute('data-state', 'open');
    await page.keyboard.press('Tab');
    await expect(page.locator('#after')).toBeFocused();
    await expect(bubble).toHaveAttribute('data-state', 'closed');
  });

  test('the focus a mouse click gives the trigger does not hold the bubble', async ({
    page,
    hasTouch,
  }) => {
    test.skip(hasTouch, 'a hover test: no hover on a touch screen');
    await setContent(
      page,
      `
      <div style="padding: 120px">
        <empty-tortilla-tooltip open-delay="0" close-delay="50">
          <button slot="trigger">Save</button>
          Saves the draft
        </empty-tortilla-tooltip>
      </div>
    `,
    );
    const bubble = page.locator('[data-empty-tortilla-component-name="tooltip"]');
    const trigger = page.locator('button[slot="trigger"]');
    await trigger.click();
    await expect(bubble).toHaveAttribute('data-state', 'open');
    await page.mouse.move(5, 5, { steps: 4 });
    await expect(bubble).toHaveAttribute('data-state', 'closed');
  });

  test('Escape dismisses a hover-opened tooltip', async ({ page }) => {
    await setContent(
      page,
      `
      <div style="padding: 120px">
        <empty-tortilla-tooltip open-delay="0">
          <button slot="trigger">Hover me</button>
          Content
        </empty-tortilla-tooltip>
      </div>
    `,
    );
    const bubble = page.locator('[data-empty-tortilla-component-name="tooltip"]');
    await page.locator('button[slot="trigger"]').hover();
    await expect(bubble).toHaveAttribute('data-state', 'open');
    await page.keyboard.press('Escape');
    await expect(bubble).toHaveAttribute('data-state', 'closed');
  });

  test('Escape on a hover-opened tooltip leaves focus in the field being typed in (WCAG 1.4.13)', async ({
    page,
  }) => {
    await setContent(
      page,
      `
      <div style="padding: 120px">
        <input id="field" />
        <empty-tortilla-tooltip open-delay="0">
          <button slot="trigger" id="help">?</button>
          Help text
        </empty-tortilla-tooltip>
      </div>
    `,
    );
    const bubble = page.locator('[data-empty-tortilla-component-name="tooltip"]');
    await page.locator('#field').focus();
    await page.keyboard.type('abc');
    await page.locator('#help').hover();
    await expect(bubble).toHaveAttribute('data-state', 'open');
    await page.keyboard.press('Escape');
    await expect(bubble).toHaveAttribute('data-state', 'closed');
    await expect(page.locator('#field')).toBeFocused();
    // negative check: focus stays on the field and the bubble stays closed past the open delay
    await page.waitForTimeout(400);
    await expect(page.locator('#field')).toBeFocused();
    await expect(bubble).toHaveAttribute('data-state', 'closed');
  });

  test('Escape on a hover-opened tooltip with nothing focused leaves focus on the body (WCAG 1.4.13)', async ({
    page,
  }) => {
    await setContent(
      page,
      `
      <div style="padding: 120px">
        <p id="text">Plain text</p>
        <empty-tortilla-tooltip open-delay="0">
          <button slot="trigger" id="help">?</button>
          Help text
        </empty-tortilla-tooltip>
      </div>
    `,
    );
    const bubble = page.locator('[data-empty-tortilla-component-name="tooltip"]');
    await page.locator('#text').click();
    expect(await page.evaluate(() => document.activeElement?.tagName)).toBe('BODY');
    await page.locator('#help').hover();
    await expect(bubble).toHaveAttribute('data-state', 'open');
    await page.keyboard.press('Escape');
    await expect(bubble).toHaveAttribute('data-state', 'closed');
    expect(await page.evaluate(() => document.activeElement?.tagName)).toBe('BODY');
  });

  test('a tooltip dismissed with Escape stays closed when the pointer is re-reported over its trigger', async ({
    page,
  }) => {
    // Firefox sends a fresh mouseenter to a still pointer when the element under it changes
    // (the bubble that covered it hides); only a real leave and return re-shows the tooltip.
    await setContent(
      page,
      `
      <div style="padding: 120px">
        <empty-tortilla-tooltip open-delay="0">
          <button slot="trigger" id="help">?</button>
          Help text
        </empty-tortilla-tooltip>
      </div>
    `,
    );
    const bubble = page.locator('[data-empty-tortilla-component-name="tooltip"]');
    const help = page.locator('#help');
    await help.hover();
    await expect(bubble).toHaveAttribute('data-state', 'open');
    await page.keyboard.press('Escape');
    await expect(bubble).toHaveAttribute('data-state', 'closed');
    await help.dispatchEvent('mouseenter');
    // negative check: a mouseenter right after Escape does not reopen it
    await page.waitForTimeout(150);
    await expect(bubble).toHaveAttribute('data-state', 'closed');
    await page.mouse.move(5, 5);
    await help.hover();
    await expect(bubble).toHaveAttribute('data-state', 'open');
  });

  test('Escape on a tooltip inside a dialog closes only the tooltip', async ({ page }) => {
    await setContent(
      page,
      `
      <empty-tortilla-dialog open label="Edit">
        <empty-tortilla-tooltip open-delay="0">
          <button slot="trigger" id="help">?</button>
          Help text
        </empty-tortilla-tooltip>
      </empty-tortilla-dialog>
    `,
    );
    const bubble = page.locator('[data-empty-tortilla-component-name="tooltip"]');
    await page.locator('#help').focus();
    await expect(bubble).toHaveAttribute('data-state', 'open');
    await page.keyboard.press('Escape');
    await expect(bubble).toHaveAttribute('data-state', 'closed');
    // negative check: the dialog did not take the Escape
    await page.waitForTimeout(100);
    expect(
      await page
        .locator('empty-tortilla-dialog')
        .evaluate((el) => (el as HTMLElement & { open: boolean }).open),
    ).toBe(true);
  });

  test('Escape on a tooltip inside an open popover closes only the tooltip', async ({ page }) => {
    await setContent(
      page,
      `
      <div style="padding: 120px">
        <empty-tortilla-popover>
          <button slot="trigger" id="t">Open</button>
          <empty-tortilla-tooltip open-delay="0">
            <button slot="trigger" id="help">?</button>
            Help text
          </empty-tortilla-tooltip>
        </empty-tortilla-popover>
      </div>
    `,
    );
    await page.locator('#t').click();
    const bubble = page.locator('[data-empty-tortilla-component-name="tooltip"]');
    await page.locator('#help').hover();
    await expect(bubble).toHaveAttribute('data-state', 'open');
    await page.keyboard.press('Escape');
    await expect(bubble).toHaveAttribute('data-state', 'closed');
    expect(
      await page
        .locator('empty-tortilla-popover')
        .first()
        .evaluate((el) => (el as HTMLElement & { open: boolean }).open),
    ).toBe(true);
  });

  test('aria-describedby keeps the existing description of the trigger and adds the tooltip', async ({
    page,
  }) => {
    await setContent(
      page,
      `
      <p id="hint">Must be 8 characters</p>
      <empty-tortilla-tooltip open-delay="0">
        <button slot="trigger" aria-describedby="hint">Password rules</button>
        Tooltip content
      </empty-tortilla-tooltip>
    `,
    );
    const tooltipId = await page
      .locator('[data-empty-tortilla-component-name="tooltip"]')
      .getAttribute('id');
    const trigger = page.locator('button[slot="trigger"]');
    await expect(trigger).toHaveAttribute('aria-describedby', `hint ${tooltipId}`);
    await expect(trigger).toHaveAccessibleDescription(/Must be 8 characters/);
  });

  // ── Touch ───────────────────────────────────────────────────────────────

  test('a tap activates the trigger and does not open the tooltip', async ({ page, hasTouch }) => {
    test.skip(!hasTouch, 'touch only');
    await setContent(
      page,
      `
      <div style="padding: 120px">
        <empty-tortilla-tooltip>
          <button slot="trigger" id="help" onclick="this.dataset.clicked='yes'">?</button>
          Help text
        </empty-tortilla-tooltip>
      </div>
    `,
    );
    await page.locator('#help').tap();
    // negative check: a tap is a click, and the tip does not open on it
    await page.waitForTimeout(300);
    await expect(page.locator('#help')).toHaveAttribute('data-clicked', 'yes');
    await expect(page.locator('[data-empty-tortilla-component-name="tooltip"]')).toHaveAttribute(
      'data-state',
      'closed',
    );
  });

  test('a long press opens it and it closes touchCloseDelay after the finger lifts', async ({
    page,
    hasTouch,
    browserName,
  }) => {
    test.skip(!hasTouch || !hasTouchInput(browserName), NO_TOUCH_INPUT);
    await setContent(
      page,
      `
      <div style="padding: 120px">
        <empty-tortilla-tooltip touch-delay="300" touch-close-delay="300">
          <button slot="trigger" id="help">?</button>
          Help text
        </empty-tortilla-tooltip>
      </div>
    `,
    );
    const bubble = page.locator('[data-empty-tortilla-component-name="tooltip"]');
    const box = (await page.locator('#help').boundingBox())!;
    const touch = await touchInput(page);
    await touch.set([{ x: box.x + box.width / 2, y: box.y + box.height / 2 }]);
    await expect(bubble).toHaveAttribute('data-state', 'open');
    await touch.release();
    await expect(bubble).toHaveAttribute('data-state', 'closed');
  });
});

test.describe('empty-tortilla-tooltip after a DOM move', () => {
  test('still opens on hover and on focus after its row is moved in the DOM', async ({ page }) => {
    await setContent(
      page,
      `<ul>
        <li id="row"><empty-tortilla-tooltip open-delay="0" close-delay="0">
          <button slot="trigger">Hover me</button>
          Tooltip content
        </empty-tortilla-tooltip></li>
        <li>Other row</li>
      </ul>`,
    );
    await moveElement(page, '#row');
    const bubble = page.locator('[data-empty-tortilla-component-name="tooltip"]');
    await page.locator('button[slot="trigger"]').hover();
    await expect(bubble).toBeVisible();
    await page.mouse.move(0, 0);
    await expect(bubble).toBeHidden();
    await page.locator('button[slot="trigger"]').focus();
    await expect(bubble).toBeVisible();
    // The describedby token is written once, not duplicated on reconnect.
    const describedBy = await page
      .locator('button[slot="trigger"]')
      .getAttribute('aria-describedby');
    expect(describedBy!.split(/\s+/).length).toBe(1);
  });

  test('a trigger swapped for a new element is described and wired again', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-tooltip open-delay="0">
         <button slot="trigger" id="old">Save</button>
         Save your work
       </empty-tortilla-tooltip>`,
    );
    const tipId = await page.locator('[role="tooltip"]').getAttribute('id');
    await page.evaluate(() => {
      const next = document.createElement('button');
      next.slot = 'trigger';
      next.id = 'new';
      next.textContent = 'Save';
      document.getElementById('old')!.replaceWith(next);
    });
    await expect(page.locator('#new')).toHaveAttribute('aria-describedby', tipId!);
    await page.locator('#new').focus();
    await expect(page.locator('[role="tooltip"]')).toBeVisible();
  });

  test('a popover in the trigger keeps its own events, and does not open the tooltip', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-tooltip open-delay="5000">
         <empty-tortilla-popover slot="trigger">
           <button slot="trigger" id="t">Filters</button>
           <p>Panel</p>
         </empty-tortilla-popover>
         Filter the list
       </empty-tortilla-tooltip>`,
    );
    const getOpen = await spyOnEvent(page, 'emptyTortillaPopoverOpen');
    const getTip = await spyOnEvent(page, 'emptyTortillaTooltipOpen');
    await page.locator('#t').dispatchEvent('click');
    await expect(page.getByText('Panel')).toBeVisible();
    expect(await getOpen()).toHaveLength(1);
    expect(await getTip()).toEqual([]);
    await expect(page.locator('[role="tooltip"]')).toBeHidden();
  });

  test('open and defaultOpen show it; nothing is emitted at load', async ({ page }) => {
    await page.addInitScript(
      (names: string[]) => {
        (window as any).__seen = [];
        for (const name of names)
          document.addEventListener(name, () => (window as any).__seen.push(name));
      },
      ['emptyTortillaTooltipOpen', 'emptyTortillaTooltipClose'],
    );
    await setContent(
      page,
      `<empty-tortilla-tooltip default-open><button slot="trigger">Save</button>Saved</empty-tortilla-tooltip>`,
    );
    await expect(page.locator('[role="tooltip"]')).toBeVisible();
    expect(await page.evaluate(() => (window as any).__seen)).toEqual([]);
    await page.locator('empty-tortilla-tooltip').evaluate((e: any) => (e.open = false));
    await expect(page.locator('[role="tooltip"]')).toBeHidden();
    expect(await page.evaluate(() => (window as any).__seen)).toEqual([
      'emptyTortillaTooltipClose',
    ]);
  });
});
