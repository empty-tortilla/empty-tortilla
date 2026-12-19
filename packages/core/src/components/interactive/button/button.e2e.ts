import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe, spyOnEvent } from '../../../e2e-utils';

test.describe('empty-tortilla-button', () => {
  test('renders a visible <button> element', async ({ page }) => {
    await setContent(page, '<empty-tortilla-button label="Click me"></empty-tortilla-button>');
    await expect(page.locator('button')).toBeVisible();
  });

  test('label prop renders as button text', async ({ page }) => {
    await setContent(page, '<empty-tortilla-button label="Submit"></empty-tortilla-button>');
    await expect(page.locator('button')).toContainText('Submit');
  });

  test('disabled: button has disabled attribute and data-state="disabled"', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-button label="Disabled" disabled></empty-tortilla-button>',
    );
    const button = page.locator('button');
    await expect(button).toBeDisabled();
    await expect(button).toHaveAttribute('data-state', 'disabled');
  });

  test('not disabled: button has data-state="default"', async ({ page }) => {
    await setContent(page, '<empty-tortilla-button label="Enabled"></empty-tortilla-button>');
    await expect(page.locator('button')).toHaveAttribute('data-state', 'default');
  });

  test('emits emptyTortillaButtonClick on click', async ({ page }) => {
    await setContent(page, '<empty-tortilla-button label="Click me"></empty-tortilla-button>');
    const getEvents = await spyOnEvent(page, 'emptyTortillaButtonClick');
    await page.locator('button').click();
    expect(await getEvents()).toHaveLength(1);
  });

  test('pressing Enter on focused button triggers emptyTortillaButtonClick', async ({ page }) => {
    await setContent(page, '<empty-tortilla-button label="Press Enter"></empty-tortilla-button>');
    const getEvents = await spyOnEvent(page, 'emptyTortillaButtonClick');
    await page.locator('button').focus();
    await page.keyboard.press('Enter');
    expect(await getEvents()).toHaveLength(1);
  });

  test('pressing Space on focused button triggers emptyTortillaButtonClick', async ({ page }) => {
    await setContent(page, '<empty-tortilla-button label="Press Space"></empty-tortilla-button>');
    const getEvents = await spyOnEvent(page, 'emptyTortillaButtonClick');
    await page.locator('button').focus();
    await page.keyboard.press('Space');
    expect(await getEvents()).toHaveLength(1);
  });

  test('disabled button does not emit emptyTortillaButtonClick when force-clicked', async ({
    page,
  }) => {
    await setContent(
      page,
      '<empty-tortilla-button label="Disabled" disabled></empty-tortilla-button>',
    );
    const getEvents = await spyOnEvent(page, 'emptyTortillaButtonClick');
    await page.locator('button').click({ force: true });
    expect(await getEvents()).toHaveLength(0);
  });

  test('axe audit passes', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-button label="Accessible Button"></empty-tortilla-button>',
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('focusableWhenDisabled: reachable by Tab, inert to click and Enter, no submit', async ({
    page,
  }) => {
    await setContent(
      page,
      `<form onsubmit="event.preventDefault(); window.__submitted = true">
        <empty-tortilla-button label="Publish" type="submit" disabled focusable-when-disabled disabled-reason="Add a title first"></empty-tortilla-button>
      </form>`,
    );
    const button = page.getByRole('button', { name: 'Publish' });
    await expect(button).toHaveAttribute('aria-disabled', 'true');
    await expect(button).toHaveAccessibleDescription('Add a title first');
    const getEvents = await spyOnEvent(page, 'emptyTortillaButtonClick');
    await page.keyboard.press('Tab');
    await expect(button).toBeFocused();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Space');
    // Playwright refuses to click an `aria-disabled` element; `force` still dispatches the
    // real pointer events, which is what the component must ignore.
    await button.click({ force: true });
    expect(await getEvents()).toHaveLength(0);
    expect(
      await page.evaluate(() => (window as unknown as { __submitted?: boolean }).__submitted),
    ).toBeFalsy();
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });
});
