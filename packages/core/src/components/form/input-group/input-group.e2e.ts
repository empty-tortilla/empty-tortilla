import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe } from '../../../e2e-utils';

test.describe('empty-tortilla-input-group', () => {
  test('renders start and end slot content around the wrapped control', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-input-group>
        <span slot="start">$</span>
        <input type="text" aria-label="Amount" />
        <span slot="end">USD</span>
      </empty-tortilla-input-group>`,
    );
    await expect(page.locator('[data-part="start"]')).toHaveText('$');
    await expect(page.locator('[data-part="end"]')).toHaveText('USD');
    await expect(page.locator('input')).toBeVisible();
  });

  test('the wrapped control is fully interactive — typing works normally', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-input-group><input type="text" aria-label="Amount" /></empty-tortilla-input-group>`,
    );
    const input = page.locator('input');
    await input.fill('42.00');
    await expect(input).toHaveValue('42.00');
  });

  test('root has data-state="invalid" when invalid prop is set, without touching the control', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-input-group invalid>
        <input type="text" aria-label="Amount" aria-invalid="true" />
      </empty-tortilla-input-group>`,
    );
    await expect(
      page.locator(
        'empty-tortilla-input-group > [data-empty-tortilla-component-name="input-group"]',
      ),
    ).toHaveAttribute('data-state', 'invalid');
    // The visual mirror never writes to the control itself — the consumer's own
    // aria-invalid (set directly on the <input> above) is what AT actually reads.
    await expect(page.locator('input')).not.toHaveAttribute('disabled', '');
  });

  test('root has data-state="disabled" when disabled prop is set, without disabling the control', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-input-group disabled>
        <input type="text" aria-label="Amount" />
      </empty-tortilla-input-group>`,
    );
    await expect(
      page.locator(
        'empty-tortilla-input-group > [data-empty-tortilla-component-name="input-group"]',
      ),
    ).toHaveAttribute('data-state', 'disabled');
    await expect(page.locator('input')).toBeEnabled();
  });

  test('axe audit passes — default', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-input-group><input type="text" aria-label="Amount" /></empty-tortilla-input-group>`,
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — with start/end content', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-input-group>
        <span slot="start">$</span>
        <input type="text" aria-label="Amount" />
        <span slot="end">USD</span>
      </empty-tortilla-input-group>`,
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('visual: input-group-default', async ({ page }) => {
    await setContent(
      page,
      `<style>
        empty-tortilla-input-group [data-empty-tortilla-component-name="input-group"] { display: inline-flex; align-items: center; gap: 6px; border: 1px solid #d1d5db; border-radius: 6px; padding: 6px 10px; font-family: sans-serif; }
        empty-tortilla-input-group input { border: none; outline: none; font-size: 14px; }
      </style>
      <empty-tortilla-input-group>
        <span slot="start">$</span>
        <input type="text" aria-label="Amount" placeholder="0.00" />
        <span slot="end">USD</span>
      </empty-tortilla-input-group>`,
    );
    await expect(page).toHaveScreenshot('input-group-default.png');
  });
});

test('empty-tortilla-input-group reflects disabled and invalid set as properties', async ({
  page,
}) => {
  await setContent(
    page,
    `<empty-tortilla-input-group id="g"><input type="text" aria-label="Amount" /></empty-tortilla-input-group>`,
  );
  await page.evaluate(() => {
    const g = document.getElementById('g') as HTMLElement & { disabled: boolean; invalid: boolean };
    g.disabled = true;
    g.invalid = true;
  });
  await expect(page.locator('#g')).toHaveAttribute('disabled', '');
  await expect(page.locator('#g')).toHaveAttribute('invalid', '');
});

test('the prefix and suffix are read with the control as its description', async ({ page }) => {
  await setContent(
    page,
    `<empty-tortilla-input-group>
      <span slot="start">$</span>
      <input type="text" aria-label="Amount" />
      <span slot="end">USD</span>
    </empty-tortilla-input-group>`,
  );
  const input = page.getByRole('textbox', { name: 'Amount' });
  await expect(input).toHaveAccessibleDescription('$ USD');
  // The suffix changes: the description follows.
  await page.locator('[slot="end"]').evaluate((el) => (el.textContent = 'EUR'));
  await expect(input).toHaveAccessibleDescription('$ EUR');
  expect((await runAxe(page)).violations).toEqual([]);
});
