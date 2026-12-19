import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe, spyOnEvent } from '../../../e2e-utils';

const BASIC = `
<empty-tortilla-stepper aria-label="Checkout steps">
  <empty-tortilla-stepper-item value="cart" label="Cart"></empty-tortilla-stepper-item>
  <empty-tortilla-stepper-item value="shipping" label="Shipping"></empty-tortilla-stepper-item>
  <empty-tortilla-stepper-item value="payment" label="Payment"></empty-tortilla-stepper-item>
</empty-tortilla-stepper>
`;

const STEP1 = `
<empty-tortilla-stepper aria-label="Checkout steps" step="1">
  <empty-tortilla-stepper-item value="cart" label="Cart"></empty-tortilla-stepper-item>
  <empty-tortilla-stepper-item value="shipping" label="Shipping"></empty-tortilla-stepper-item>
  <empty-tortilla-stepper-item value="payment" label="Payment"></empty-tortilla-stepper-item>
</empty-tortilla-stepper>
`;

const VERTICAL = `
<empty-tortilla-stepper aria-label="Vertical steps" orientation="vertical">
  <empty-tortilla-stepper-item value="a" label="Step A"></empty-tortilla-stepper-item>
  <empty-tortilla-stepper-item value="b" label="Step B"></empty-tortilla-stepper-item>
  <empty-tortilla-stepper-item value="c" label="Step C"></empty-tortilla-stepper-item>
</empty-tortilla-stepper>
`;

const LINEAR = `
<empty-tortilla-stepper aria-label="Linear steps" linear step="1">
  <empty-tortilla-stepper-item value="a" label="Step A"></empty-tortilla-stepper-item>
  <empty-tortilla-stepper-item value="b" label="Step B"></empty-tortilla-stepper-item>
  <empty-tortilla-stepper-item value="c" label="Step C"></empty-tortilla-stepper-item>
</empty-tortilla-stepper>
`;

test.describe('empty-tortilla-stepper', () => {
  // ── Rendering ──────────────────────────────────────────────────────────────

  test('renders nav landmark with aria-label', async ({ page }) => {
    await setContent(page, BASIC);
    await expect(page.locator('nav[data-empty-tortilla-component-name="stepper"]')).toHaveAttribute(
      'aria-label',
      'Checkout steps',
    );
  });

  test('renders three step buttons', async ({ page }) => {
    await setContent(page, BASIC);
    await expect(page.locator('button[data-part="item"]')).toHaveCount(3);
  });

  test('first step is active by default', async ({ page }) => {
    await setContent(page, BASIC);
    await expect(page.locator('button[data-part="item"]').first()).toHaveAttribute(
      'aria-current',
      'step',
    );
    await expect(page.locator('button[data-part="item"]').first()).toHaveAttribute(
      'data-state',
      'active',
    );
  });

  test('step=1 renders correct completed/active/upcoming states', async ({ page }) => {
    await setContent(page, STEP1);
    const buttons = page.locator('button[data-part="item"]');
    await expect(buttons.nth(0)).toHaveAttribute('data-state', 'completed');
    await expect(buttons.nth(1)).toHaveAttribute('data-state', 'active');
    await expect(buttons.nth(1)).toHaveAttribute('aria-current', 'step');
    await expect(buttons.nth(2)).toHaveAttribute('data-state', 'upcoming');
  });

  test('list uses role="list"', async ({ page }) => {
    await setContent(page, BASIC);
    await expect(page.locator('[data-part="list"]')).toHaveAttribute('role', 'list');
  });

  test('each step uses role="listitem"', async ({ page }) => {
    await setContent(page, BASIC);
    await expect(page.locator('[data-empty-tortilla-component-name="stepper-item"]')).toHaveCount(
      3,
    );
    for (let i = 0; i < 3; i++) {
      await expect(
        page.locator('[data-empty-tortilla-component-name="stepper-item"]').nth(i),
      ).toHaveAttribute('role', 'listitem');
    }
  });

  test('separator rendered for each step', async ({ page }) => {
    await setContent(page, BASIC);
    await expect(page.locator('[data-part="separator"]')).toHaveCount(3);
  });

  test('a connector turns completed when its step is passed, through a disabled step', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-stepper aria-label="Checkout steps">
        <empty-tortilla-stepper-item value="cart" label="Cart"></empty-tortilla-stepper-item>
        <empty-tortilla-stepper-item value="gift" label="Gift wrap" disabled></empty-tortilla-stepper-item>
        <empty-tortilla-stepper-item value="payment" label="Payment"></empty-tortilla-stepper-item>
      </empty-tortilla-stepper>`,
    );
    const separators = page.locator('[data-part="separator"]');
    await expect(separators.nth(0)).toHaveAttribute('data-state', 'upcoming');
    await page.locator('button[data-part="item"]').nth(2).click();
    await expect(separators.nth(0)).toHaveAttribute('data-state', 'completed');
    // The disabled second step is passed too: the line through it is on the done side.
    await expect(page.locator('button[data-part="item"]').nth(1)).toHaveAttribute(
      'data-state',
      'disabled',
    );
    await expect(separators.nth(1)).toHaveAttribute('data-state', 'completed');
    await expect(separators.nth(2)).toHaveAttribute('data-state', 'upcoming');
  });

  test('data-orientation="horizontal" by default', async ({ page }) => {
    await setContent(page, BASIC);
    await expect(page.locator('nav[data-empty-tortilla-component-name="stepper"]')).toHaveAttribute(
      'data-orientation',
      'horizontal',
    );
  });

  test('data-orientation="vertical" when set', async ({ page }) => {
    await setContent(page, VERTICAL);
    await expect(page.locator('nav[data-empty-tortilla-component-name="stepper"]')).toHaveAttribute(
      'data-orientation',
      'vertical',
    );
  });

  // ── Click navigation ───────────────────────────────────────────────────────

  test('clicking a step makes it active (uncontrolled)', async ({ page }) => {
    await setContent(page, BASIC);
    await page.locator('button[data-part="item"]').nth(2).click();
    await expect(page.locator('button[data-part="item"]').nth(2)).toHaveAttribute(
      'data-state',
      'active',
    );
    await expect(page.locator('button[data-part="item"]').nth(2)).toHaveAttribute(
      'aria-current',
      'step',
    );
  });

  test('clicking a step emits emptyTortillaStepperChange with the step index', async ({ page }) => {
    await setContent(page, BASIC);
    const getEvents = await spyOnEvent(page, 'emptyTortillaStepperChange');
    await page.locator('button[data-part="item"]').nth(1).click();
    const events = await getEvents();
    expect(events).toEqual([1]);
  });

  test('previous steps become completed after navigating forward', async ({ page }) => {
    await setContent(page, BASIC);
    await page.locator('button[data-part="item"]').nth(2).click();
    await expect(page.locator('button[data-part="item"]').nth(0)).toHaveAttribute(
      'data-state',
      'completed',
    );
    await expect(page.locator('button[data-part="item"]').nth(1)).toHaveAttribute(
      'data-state',
      'completed',
    );
  });

  // ── Keyboard navigation (horizontal) ──────────────────────────────────────

  test('ArrowRight moves focus to next step', async ({ page }) => {
    await setContent(page, BASIC);
    const first = page.locator('button[data-part="item"]').first();
    await first.focus();
    await expect(first).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('button[data-part="item"]').nth(1)).toBeFocused();
  });

  test('ArrowLeft moves focus to previous step', async ({ page }) => {
    await setContent(page, STEP1);
    const second = page.locator('button[data-part="item"]').nth(1);
    await second.focus();
    await expect(second).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await expect(page.locator('button[data-part="item"]').nth(0)).toBeFocused();
  });

  test('ArrowRight wraps from last to first', async ({ page }) => {
    await setContent(page, BASIC);
    await page.locator('button[data-part="item"]').nth(2).click();
    const last = page.locator('button[data-part="item"]').nth(2);
    await last.focus();
    await expect(last).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('button[data-part="item"]').nth(0)).toBeFocused();
  });

  test('Home moves focus to first step', async ({ page }) => {
    await setContent(page, BASIC);
    await page.locator('button[data-part="item"]').nth(2).click();
    const last = page.locator('button[data-part="item"]').nth(2);
    await last.focus();
    await expect(last).toBeFocused();
    await page.keyboard.press('Home');
    await expect(page.locator('button[data-part="item"]').nth(0)).toBeFocused();
  });

  test('End moves focus to last step', async ({ page }) => {
    await setContent(page, BASIC);
    const first = page.locator('button[data-part="item"]').first();
    await first.focus();
    await expect(first).toBeFocused();
    await page.keyboard.press('End');
    await expect(page.locator('button[data-part="item"]').nth(2)).toBeFocused();
  });

  test('Enter activates the focused step', async ({ page }) => {
    await setContent(page, BASIC);
    const second = page.locator('button[data-part="item"]').nth(1);
    await second.focus();
    await expect(second).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(second).toHaveAttribute('data-state', 'active');
  });

  // ── Keyboard navigation (vertical) ────────────────────────────────────────

  test('ArrowDown moves focus to next step in vertical mode', async ({ page }) => {
    await setContent(page, VERTICAL);
    const first = page.locator('button[data-part="item"]').first();
    await first.focus();
    await expect(first).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(page.locator('button[data-part="item"]').nth(1)).toBeFocused();
  });

  test('ArrowUp moves focus to previous step in vertical mode', async ({ page }) => {
    await setContent(page, VERTICAL);
    await page.locator('button[data-part="item"]').nth(1).click();
    const second = page.locator('button[data-part="item"]').nth(1);
    await second.focus();
    await expect(second).toBeFocused();
    await page.keyboard.press('ArrowUp');
    await expect(page.locator('button[data-part="item"]').nth(0)).toBeFocused();
  });

  // ── Linear mode ────────────────────────────────────────────────────────────

  test('upcoming step is disabled in linear mode', async ({ page }) => {
    await setContent(page, LINEAR);
    await expect(page.locator('button[data-part="item"]').nth(2)).toBeDisabled();
    await expect(page.locator('button[data-part="item"]').nth(2)).toHaveAttribute(
      'aria-disabled',
      'true',
    );
  });

  test('completed and current steps are enabled in linear mode', async ({ page }) => {
    await setContent(page, LINEAR);
    await expect(page.locator('button[data-part="item"]').nth(0)).toBeEnabled();
    await expect(page.locator('button[data-part="item"]').nth(1)).toBeEnabled();
  });

  test('clicking a disabled upcoming step emits no event in linear mode', async ({ page }) => {
    await setContent(page, LINEAR);
    const getEvents = await spyOnEvent(page, 'emptyTortillaStepperChange');
    await page.locator('button[data-part="item"]').nth(2).click({ force: true });
    const events = await getEvents();
    expect(events).toHaveLength(0);
  });

  // ── Tab stops ────────────────────────────────────────────────────────

  test('Tab visits every step, and a completed step is described as completed', async ({
    page,
  }) => {
    await setContent(page, `<button id="before">Before</button>${STEP1}`);
    await page.locator('#before').focus();
    const buttons = page.locator('button[data-part="item"]');
    await page.keyboard.press('Tab');
    await expect(buttons.nth(0)).toBeFocused();
    await expect(buttons.nth(0)).toHaveAccessibleDescription('Completed');
    await page.keyboard.press('Tab');
    await expect(buttons.nth(1)).toBeFocused();
    await expect(buttons.nth(1)).toHaveAttribute('aria-current', 'step');
    await page.keyboard.press('Tab');
    await expect(buttons.nth(2)).toBeFocused();
    await expect(buttons.nth(2)).toHaveAccessibleDescription('');
  });

  // ── Axe ────────────────────────────────────────────────────────────────────

  test('axe audit passes — default', async ({ page }) => {
    await setContent(page, BASIC);
    expect((await runAxe(page)).violations).toEqual([]);
  });

  test('axe audit passes — step=1', async ({ page }) => {
    await setContent(page, STEP1);
    expect((await runAxe(page)).violations).toEqual([]);
  });

  test('axe audit passes — linear mode', async ({ page }) => {
    await setContent(page, LINEAR);
    expect((await runAxe(page)).violations).toEqual([]);
  });

  test('axe audit passes — vertical', async ({ page }) => {
    await setContent(page, VERTICAL);
    expect((await runAxe(page)).violations).toEqual([]);
  });

  // ── Visual snapshots ───────────────────────────────────────────────────────

  test('visual: stepper-default', async ({ page }) => {
    await setContent(page, BASIC);
    await expect(page.locator('button[data-part="item"]').first()).toHaveAttribute(
      'data-state',
      'active',
    );
    await expect(page).toHaveScreenshot('stepper-default.png');
  });

  test('visual: stepper-step1', async ({ page }) => {
    await setContent(page, STEP1);
    await expect(page.locator('button[data-part="item"]').nth(1)).toHaveAttribute(
      'data-state',
      'active',
    );
    await expect(page).toHaveScreenshot('stepper-step1.png');
  });

  test('visual: stepper-vertical', async ({ page }) => {
    await setContent(page, VERTICAL);
    await expect(page.locator('button[data-part="item"]').first()).toHaveAttribute(
      'data-state',
      'active',
    );
    await expect(page).toHaveScreenshot('stepper-vertical.png');
  });

  test('visual: stepper-linear', async ({ page }) => {
    await setContent(page, LINEAR);
    await expect(page.locator('button[data-part="item"]').nth(1)).toHaveAttribute(
      'data-state',
      'active',
    );
    await expect(page).toHaveScreenshot('stepper-linear.png');
  });
});

test.describe('empty-tortilla-stepper with steps that change after load', () => {
  const LINEAR0 = `
  <empty-tortilla-stepper aria-label="Checkout" linear step="0">
    <empty-tortilla-stepper-item value="cart" label="Cart"></empty-tortilla-stepper-item>
    <empty-tortilla-stepper-item value="ship" label="Shipping" disabled></empty-tortilla-stepper-item>
  </empty-tortilla-stepper>`;

  test('an item enabled later stays linear-locked', async ({ page }) => {
    await setContent(page, LINEAR0);
    await page.evaluate(() => {
      (document.querySelectorAll('empty-tortilla-stepper-item')[1] as any).disabled = false;
    });
    const btn = page.locator('button[data-part="item"]').nth(1);
    await expect(btn).toHaveAttribute('data-state', 'upcoming');
    await expect(btn).toBeDisabled();
  });

  test('an item appended later joins the list and linear mode', async ({ page }) => {
    await setContent(page, LINEAR0);
    await page.evaluate(() => {
      const item = document.createElement('empty-tortilla-stepper-item') as any;
      item.value = 'pay';
      item.label = 'Payment';
      document.querySelector('empty-tortilla-stepper')!.appendChild(item);
    });
    const late = page.locator('empty-tortilla-stepper-item').nth(2);
    const btn = late.locator('button[data-part="item"]');
    await expect(btn).toHaveAttribute('data-state', 'upcoming');
    await expect(btn).toBeDisabled();
    expect(
      await page.evaluate(() =>
        Array.from(document.querySelectorAll('empty-tortilla-stepper-item')).map((i) => [
          (i as any).label,
          i.parentElement?.getAttribute('data-part'),
        ]),
      ),
    ).toEqual([
      ['Cart', 'list'],
      ['Shipping', 'list'],
      ['Payment', 'list'],
    ]);
    // Still last after the stepper re-renders.
    await page.evaluate(() => {
      (document.querySelector('empty-tortilla-stepper') as any).step = 1;
    });
    await expect(page.locator('button[data-part="item"]').nth(1)).toHaveAttribute(
      'aria-current',
      'step',
    );
    await expect(page.locator('button[data-part="item"]').nth(2)).toContainText('Payment');
    await expect(page.locator('button[data-part="item"]').nth(2)).toHaveAttribute(
      'data-state',
      'upcoming',
    );
  });
});
