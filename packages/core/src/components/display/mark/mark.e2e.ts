import { test, expect } from '../../../e2e-fixtures';
import { setContent } from '../../../e2e-utils';

/**
 * Browser-level behaviour for `empty-tortilla-mark` — the parts mock-doc cannot resolve:
 * that the announcement text is clipped away yet still rendered.
 *
 * The markup and ARIA contract is covered in depth by `mark.spec.ts`.
 */
test.describe('empty-tortilla-mark', () => {
  test('the announcement text is clipped away but still present', async ({ page }) => {
    await setContent(page, `<empty-tortilla-mark announce>tortilla</empty-tortilla-mark>`);
    const spans = page.locator('mark > span');
    await expect(spans).toHaveCount(2);
    const box = await spans.first().boundingBox();
    expect(box!.width).toBeLessThanOrEqual(1);
    const styles = await spans.first().evaluate((el) => {
      const cs = getComputedStyle(el);
      return { display: cs.display, visibility: cs.visibility };
    });
    // Clipped, never removed — display:none would take it out of the accessibility tree.
    expect(styles.display).not.toBe('none');
    expect(styles.visibility).not.toBe('hidden');
  });

  test('what a reader gets has a space each side of the word, and no mark of its own', async ({
    page,
    browserName,
  }) => {
    test.skip(browserName !== 'chromium', 'reads the accessibility tree over CDP');
    // NVDA read "highlight starttortillahighlight end", after its own "highlighted".
    await setContent(
      page,
      `<p id="p">Results for <empty-tortilla-mark announce>tortilla</empty-tortilla-mark> today</p>
       <p id="plain">Results for <empty-tortilla-mark>tortilla</empty-tortilla-mark> today</p>`,
    );
    const cdp = await page.context().newCDPSession(page);
    const { nodes } = await cdp.send('Accessibility.getFullAXTree');
    const byId = new Map(nodes.map((n) => [n.nodeId, n]));
    const paragraphs = nodes.filter((n) => n.role?.value === 'paragraph');
    expect(paragraphs).toHaveLength(2);
    const walk = (id: string, out: { text: string; roles: string[] }) => {
      const node = byId.get(id)!;
      if (node.role?.value === 'StaticText') out.text += node.name?.value ?? '';
      else if (!node.ignored) out.roles.push(String(node.role?.value));
      for (const child of node.childIds ?? []) walk(child, out);
      return out;
    };
    const announced = walk(paragraphs[0]!.nodeId, { text: '', roles: [] });
    expect(announced.text.replace(/\s+/g, ' ')).toBe(
      'Results for highlight start tortilla highlight end today',
    );
    expect(announced.roles).not.toContain('mark');
    const plain = walk(paragraphs[1]!.nodeId, { text: '', roles: [] });
    expect(plain.text.replace(/\s+/g, ' ')).toBe('Results for tortilla today');
    expect(plain.roles).toContain('mark');
  });
});
