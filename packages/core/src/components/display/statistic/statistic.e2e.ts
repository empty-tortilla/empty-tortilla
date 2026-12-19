import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe } from '../../../e2e-utils';

/**
 * Browser-level behaviour for `empty-tortilla-statistic` — the parts mock-doc cannot resolve:
 * that the trend direction is legible without relying on colour.
 *
 * The markup and ARIA contract is covered in depth by `statistic.spec.ts`.
 */
test.describe('empty-tortilla-statistic', () => {
  test('the trend direction is readable without colour', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-statistic label="Revenue" value="84,204" trend="up" trend-value="12%">
         <span slot="trend-icon">▲</span>
       </empty-tortilla-statistic>`,
    );
    await expect(page.locator('[data-part="trend"]')).toContainText('Increased by');
    await expect(page.locator('[data-part="trend-icon"]')).toHaveAttribute('aria-hidden', 'true');
    expect((await runAxe(page)).violations).toEqual([]);
  });
});
