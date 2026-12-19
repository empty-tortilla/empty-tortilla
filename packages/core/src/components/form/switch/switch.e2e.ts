import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe, spyOnEvent } from '../../../e2e-utils';

test.describe('empty-tortilla-switch', () => {
  test('renders visible switch button', async ({ page }) => {
    await setContent(page, '<empty-tortilla-switch label="Dark mode"></empty-tortilla-switch>');
    await expect(page.locator('[role="switch"]')).toBeVisible();
  });

  test('clicking toggles data-state from unchecked to checked', async ({ page }) => {
    await setContent(page, '<empty-tortilla-switch label="Dark mode"></empty-tortilla-switch>');
    const track = page.locator('[data-part="track"]');
    await expect(track).toHaveAttribute('data-state', 'unchecked');
    await track.click();
    await expect(track).toHaveAttribute('data-state', 'checked');
  });

  // A real <label for> click-forwards to its associated control natively — a bare
  // <span>+aria-labelledby (the pre-retrofit markup) never did.
  test('clicking the label text toggles the switch', async ({ page }) => {
    await setContent(page, '<empty-tortilla-switch label="Dark mode"></empty-tortilla-switch>');
    const track = page.locator('[data-part="track"]');
    await expect(track).toHaveAttribute('data-state', 'unchecked');
    await page.locator('label').click();
    await expect(track).toHaveAttribute('data-state', 'checked');
  });

  test('Space key toggles switch', async ({ page }) => {
    await setContent(page, '<empty-tortilla-switch label="Dark mode"></empty-tortilla-switch>');
    const track = page.locator('[data-part="track"]');
    await page.locator('[role="switch"]').focus();
    await page.keyboard.press('Space');
    await expect(track).toHaveAttribute('data-state', 'checked');
  });

  test('disabled switch cannot be clicked', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-switch label="Dark mode" disabled></empty-tortilla-switch>',
    );
    await expect(page.locator('[role="switch"]')).toBeDisabled();
  });

  test('emits emptyTortillaSwitchChange on click', async ({ page }) => {
    await setContent(page, '<empty-tortilla-switch label="Dark mode"></empty-tortilla-switch>');
    const getEvents = await spyOnEvent(page, 'emptyTortillaSwitchChange');
    await page.locator('[data-part="track"]').click();
    const events = await getEvents();
    expect(events).toHaveLength(1);
    expect(events[0]).toBe(true);
  });

  test('axe audit passes', async ({ page }) => {
    await setContent(page, '<empty-tortilla-switch label="Dark mode"></empty-tortilla-switch>');
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('visual: switch-unchecked', async ({ page }) => {
    await setContent(page, '<empty-tortilla-switch label="Dark mode"></empty-tortilla-switch>');
    await expect(page).toHaveScreenshot('switch-unchecked.png');
  });

  test('visual: switch-checked', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-switch label="Dark mode" checked></empty-tortilla-switch>',
    );
    await expect(page).toHaveScreenshot('switch-checked.png');
  });

  test('visual: switch-disabled', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-switch label="Dark mode" disabled></empty-tortilla-switch>',
    );
    await expect(page).toHaveScreenshot('switch-disabled.png');
  });
});
