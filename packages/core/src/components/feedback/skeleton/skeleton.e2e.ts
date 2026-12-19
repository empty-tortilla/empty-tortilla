import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe } from '../../../e2e-utils';

test.describe('empty-tortilla-skeleton', () => {
  test('renders its outer element with correct ARIA', async ({ page }) => {
    await setContent(page, '<empty-tortilla-skeleton></empty-tortilla-skeleton>');
    const root = page.locator('[data-empty-tortilla-component-name="skeleton"]');
    await expect(root).toHaveAttribute('role', 'status');
    // Never busy: a busy region holds back its own announcement.
    await expect(root).not.toHaveAttribute('aria-busy', /.*/);
    // Said once, by its text: an aria-label as well was read twice in browse mode.
    await expect(root).not.toHaveAttribute('aria-label', /.*/);
    // The text arrives a moment after the region, so the region announces it.
    await expect(root).toHaveText('Loading');
  });

  test('reflects variant on data-variant', async ({ page }) => {
    await setContent(page, '<empty-tortilla-skeleton variant="circle"></empty-tortilla-skeleton>');
    await expect(page.locator('[data-empty-tortilla-component-name="skeleton"]')).toHaveAttribute(
      'data-variant',
      'circle',
    );
  });

  test('disableAnimations adds data-no-animation', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-skeleton disable-animations></empty-tortilla-skeleton>',
    );
    await expect(page.locator('[data-empty-tortilla-component-name="skeleton"]')).toHaveAttribute(
      'data-no-animation',
      '',
    );
  });

  test('width and height size it with the display the consumer chose (class or CSS wins)', async ({
    page,
  }) => {
    await setContent(
      page,
      `<style>
        .css [data-empty-tortilla-component-name='skeleton'] { display: block; }
        .block { display: block; }
        .hidden { display: none; }
      </style>
      <div class="css"><empty-tortilla-skeleton id="css" width="120px" height="12px"></empty-tortilla-skeleton></div>
      <empty-tortilla-skeleton id="cls" outer-class="block" width="120px" height="12px"></empty-tortilla-skeleton>
      <empty-tortilla-skeleton id="off" outer-class="hidden" width="120px" height="12px"></empty-tortilla-skeleton>`,
    );
    const root = (id: string) =>
      page.locator(`#${id} [data-empty-tortilla-component-name="skeleton"]`);
    for (const id of ['css', 'cls']) {
      // A block box is exactly the height asked for (an inline-block one would sit in a line box).
      await expect(root(id)).toHaveCSS('display', 'block');
      const box = (await root(id).boundingBox())!;
      expect(Math.round(box.width)).toBe(120);
      expect(Math.round(box.height)).toBe(12);
    }
    await expect(root('off')).toBeHidden();
  });

  test('axe audit passes', async ({ page }) => {
    await setContent(page, '<empty-tortilla-skeleton></empty-tortilla-skeleton>');
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('visual: skeleton-default', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-skeleton outer-class="skel"></empty-tortilla-skeleton><style>.skel{display:inline-block;width:200px;height:12px;border-radius:4px;background:#e5e7eb;}</style>',
    );
    await expect(page.locator('[data-empty-tortilla-component-name="skeleton"]')).toHaveScreenshot(
      'skeleton-default.png',
    );
  });
});
