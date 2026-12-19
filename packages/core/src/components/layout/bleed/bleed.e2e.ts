import { test, expect } from '../../../e2e-fixtures';
import { setContent } from '../../../e2e-utils';

/**
 * Browser-level behaviour for `empty-tortilla-bleed` — the parts mock-doc cannot resolve:
 * real negative margins, and that they mirror under RTL.
 *
 * The markup and ARIA contract is covered in depth by `bleed.spec.ts`.
 */
test.describe('empty-tortilla-bleed', () => {
  test('content escapes its container padding', async ({ page }) => {
    await setContent(
      page,
      `<div id="box" style="padding:24px;width:400px">
         <p id="prose">Prose</p>
         <empty-tortilla-bleed inline="24px"><div id="wide">Wide</div></empty-tortilla-bleed>
       </div>`,
    );
    const prose = (await page.locator('#prose').boundingBox())!;
    const wide = (await page.locator('#wide').boundingBox())!;
    // 24px wider on each side than the padded content.
    expect(Math.round(prose.x - wide.x)).toBe(24);
    expect(Math.round(wide.width - prose.width)).toBe(48);
  });

  test('the negative margin is logical, so it mirrors under rtl', async ({ page }) => {
    await setContent(
      page,
      `<div dir="rtl" style="padding:24px;width:400px">
         <empty-tortilla-bleed inline="24px"><div id="wide">Wide</div></empty-tortilla-bleed>
       </div>`,
    );
    const margin = await page
      .locator('[data-empty-tortilla-component-name="bleed"]')
      .evaluate((el) => getComputedStyle(el).marginRight);
    // margin-inline resolves to both sides regardless of direction; the point is that the
    // component never emits a physical margin-left that would fail to mirror.
    expect(margin).toBe('-24px');
  });

  test('a custom property, calc() or clamp() still bleeds', async ({ page }) => {
    await setContent(
      page,
      `<div style="--pad:24px;padding:24px;width:400px">
         <empty-tortilla-bleed id="v" inline="var(--pad)"><div>Var</div></empty-tortilla-bleed>
         <empty-tortilla-bleed id="c" inline="calc(1rem + 8px)"><div>Calc</div></empty-tortilla-bleed>
         <empty-tortilla-bleed id="k" block="clamp(8px, 0.1vw, 24px)"><div>Clamp</div></empty-tortilla-bleed>
       </div>`,
    );
    const margin = (id: string, side: 'marginLeft' | 'marginTop') =>
      page
        .locator(`#${id} [data-empty-tortilla-component-name="bleed"]`)
        .evaluate((el, s) => getComputedStyle(el)[s], side);
    expect(await margin('v', 'marginLeft')).toBe('-24px');
    expect(await margin('c', 'marginLeft')).toBe('-24px');
    expect(await margin('k', 'marginTop')).toBe('-8px');
  });
});
