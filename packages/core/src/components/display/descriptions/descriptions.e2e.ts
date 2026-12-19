import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe } from '../../../e2e-utils';

/**
 * Browser-level behaviour for `empty-tortilla-descriptions` — the parts mock-doc cannot resolve:
 * a real grid, and the accessibility tree of a projected `<dl>`.
 *
 * The markup and ARIA contract is covered in depth by `descriptions.spec.ts`.
 */
test.describe('empty-tortilla-descriptions', () => {
  test('the grid lays pairs out in real columns', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-descriptions id="dl" layout="grid" columns="2" gap="16px"></empty-tortilla-descriptions>
       <script>
         document.getElementById('dl').items = [
           { term: 'A', description: '1' }, { term: 'B', description: '2' },
           { term: 'C', description: '3' }, { term: 'D', description: '4' },
         ];
       </script>`,
    );
    const boxes = await page.locator('[data-part="item"]').evaluateAll((els) =>
      els.map((el) => {
        const r = el.getBoundingClientRect();
        return { left: Math.round(r.left), top: Math.round(r.top) };
      }),
    );
    expect(boxes).toHaveLength(4);
    // Two tracks: 1st and 3rd share a column, 1st and 2nd share a row.
    expect(boxes[0]!.left).toBe(boxes[2]!.left);
    expect(boxes[0]!.top).toBe(boxes[1]!.top);
    expect(boxes[1]!.left).toBeGreaterThan(boxes[0]!.left);
    expect(boxes[2]!.top).toBeGreaterThan(boxes[0]!.top);
  });

  test('a custom element never comes between the dl and its pairs', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-descriptions id="dl">
         <span slot="s" id="rich">Online</span>
       </empty-tortilla-descriptions>
       <script>
         document.getElementById('dl').items = [{ term: 'Status', slot: 's' }];
       </script>`,
    );
    // The projection design exists because a per-item child component breaks the list. Assert
    // the resulting structure in a real browser, not just under mock-doc.
    const parentTag = await page.locator('#rich').evaluate((el) => el.parentElement!.tagName);
    expect(parentTag).toBe('DD');
    const dlChildren = await page
      .locator('dl')
      .evaluate((el) => Array.from(el.children).map((c) => c.tagName));
    expect(new Set(dlChildren)).toEqual(new Set(['DIV']));
  });

  test('passes axe with projected content', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-descriptions id="dl">
         <a slot="owner" href="#x">ada@example.com</a>
       </empty-tortilla-descriptions>
       <script>
         document.getElementById('dl').items = [
           { term: 'Plan', description: 'Pro' },
           { term: 'Owner', slot: 'owner' },
         ];
       </script>`,
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });
});
