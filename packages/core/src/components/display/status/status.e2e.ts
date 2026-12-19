import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe } from '../../../e2e-utils';

/**
 * Browser-level behaviour for `empty-tortilla-status` — the parts mock-doc cannot resolve:
 * that a bare dot still carries its meaning as text.
 *
 * The markup and ARIA contract is covered in depth by `status.spec.ts`.
 */
test.describe('empty-tortilla-status', () => {
  test('a bare dot still carries its meaning in text', async ({ page }) => {
    await setContent(page, `<empty-tortilla-status status="online"></empty-tortilla-status>`);
    await expect(page.locator('[data-part="dot"]')).toHaveAttribute('aria-hidden', 'true');
    const label = page.locator('[data-part="label"]');
    await expect(label).toHaveText('online');
    const box = await label.boundingBox();
    expect(box!.width).toBeLessThanOrEqual(1);
    expect((await runAxe(page)).violations).toEqual([]);
  });
});
