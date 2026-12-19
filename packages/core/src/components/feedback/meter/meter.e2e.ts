import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe } from '../../../e2e-utils';

/**
 * Browser-level behaviour for `empty-tortilla-meter` — the parts mock-doc cannot resolve:
 * a fill measured against its track in a real layout.
 *
 * The markup and ARIA contract is covered in depth by `meter.spec.ts`.
 */
test.describe('empty-tortilla-meter', () => {
  test('fills proportionally in a real layout', async ({ page }) => {
    await setContent(
      page,
      `<style>[data-part='track']{display:block;width:200px;height:8px;background:#eee}
              [data-part='fill']{display:block;height:100%;background:#14b8a6}</style>
       <empty-tortilla-meter label="Disk" value="25" min="0" max="100"></empty-tortilla-meter>`,
    );
    const track = (await page.locator('[data-part="track"]').boundingBox())!;
    const fill = (await page.locator('[data-part="fill"]').boundingBox())!;
    expect(Math.round(fill.width)).toBe(Math.round(track.width * 0.25));
  });

  test('a slot-only label and value text render, and the slotted label names the meter', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-meter value="50"><span slot="label">Disk usage</span><span slot="value-text">50 GB of 100 GB</span></empty-tortilla-meter>`,
    );
    await expect(page.getByText('Disk usage')).toBeVisible();
    await expect(page.getByText('50 GB of 100 GB')).toBeVisible();
    await expect(page.getByRole('meter')).toHaveAccessibleName('Disk usage');
    expect((await runAxe(page)).violations).toEqual([]);
  });

  test('axe audit passes', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-meter label="Disk usage" value="82" low="50" high="80" optimum="0" value-text="82 GB of 100 GB"></empty-tortilla-meter>`,
    );
    expect((await runAxe(page)).violations).toEqual([]);
  });
});

test('the label and the readout are read once, through the meter', async ({ page }) => {
  await setContent(
    page,
    `<empty-tortilla-meter label="Disk usage" value="42" value-text="{value} GB of {max} GB"></empty-tortilla-meter>`,
  );
  const meter = page.getByRole('meter', { name: 'Disk usage' });
  await expect(meter).toHaveAttribute('aria-valuetext', '42 GB of 100 GB');
  await expect(page.locator('[data-part="value-text"]')).toHaveAttribute('aria-hidden', 'true');
  await expect(page.locator('[data-part="value-text"]')).toHaveText('42 GB of 100 GB');
  expect((await runAxe(page)).violations).toEqual([]);
});
