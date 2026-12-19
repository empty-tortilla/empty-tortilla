import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe, spyOnEvent } from '../../../e2e-utils';

/**
 * Browser-level behaviour for `empty-tortilla-sidebar` — the toggle worked by keyboard, focus
 * staying put across the collapse, and the content remaining reachable while collapsed.
 *
 * The markup and state contract is covered in `sidebar.spec.ts`.
 */
const SIDEBAR = `
  <empty-tortilla-sidebar id="sb" aria-label="Main navigation">
    <span slot="header">Acme</span>
    <nav aria-label="Main"><a id="home" href="#">Home</a><a id="reports" href="#">Reports</a></nav>
    <span slot="footer">v1</span>
  </empty-tortilla-sidebar>
  <div><button id="after">After</button></div>`;

test.describe('empty-tortilla-sidebar', () => {
  test('the toggle collapses with Enter, keeps focus, and the content stays in the tab order', async ({
    page,
  }) => {
    await setContent(page, SIDEBAR);
    const events = await spyOnEvent(page, 'emptyTortillaSidebarChange');
    const toggle = page.locator('[data-part="toggle"]');
    await toggle.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('aside')).toHaveAttribute('data-state', 'collapsed');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(toggle).toBeFocused();
    expect(await events()).toEqual([true]);
    // Collapsed is a width, not a removal: the links are still there for the keyboard.
    await page.keyboard.press('Tab');
    await expect(page.locator('#home')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('#reports')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('#after')).toBeFocused();
  });

  test('a controlled collapsed prop is reflected and announced by the toggle', async ({ page }) => {
    await setContent(page, SIDEBAR);
    await page.locator('#sb').evaluate((el) => ((el as any).collapsed = true));
    await expect(page.locator('#sb')).toHaveAttribute('collapsed', '');
    // One name in both states; the state is aria-expanded's.
    await expect(page.getByRole('button', { name: 'Sidebar', exact: true })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
    await page.locator('[data-part="toggle"]').click();
    await expect(page.locator('aside')).toHaveAttribute('data-state', 'expanded');
  });

  test('Ctrl+B toggles from the page but not from a text field', async ({ page }) => {
    await setContent(page, `${SIDEBAR}<input id="field" aria-label="Note" />`);
    await page.locator('#reports').focus();
    await page.keyboard.press('Control+b');
    await expect(page.locator('aside')).toHaveAttribute('data-state', 'collapsed');
    await page.locator('#field').focus();
    await page.keyboard.press('Control+b');
    await expect(page.locator('aside')).toHaveAttribute('data-state', 'collapsed');
  });

  test('passes axe expanded and collapsed', async ({ page }) => {
    await setContent(page, SIDEBAR);
    expect((await runAxe(page)).violations).toEqual([]);
    await page.locator('[data-part="toggle"]').click();
    await expect(page.locator('aside')).toHaveAttribute('data-state', 'collapsed');
    expect((await runAxe(page)).violations).toEqual([]);
  });
});
