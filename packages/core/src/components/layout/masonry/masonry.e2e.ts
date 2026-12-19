import { test, expect, type Page } from '../../../e2e-fixtures';
import { setContent, runAxe, moveElement } from '../../../e2e-utils';
import { paintedFrames, statesOf } from '../../../e2e-frames';

const ITEMS = [40, 120, 60, 200, 80, 30]
  .map((h, i) => `<article id="i${i}" style="height:${h}px;background:#eee">${i}</article>`)
  .join('');
const WALL = (attrs = '') =>
  `<div style="width:600px"><empty-tortilla-masonry ${attrs}>${ITEMS}</empty-tortilla-masonry></div>`;

test.describe('empty-tortilla-masonry', () => {
  test('lays the items out on one grid and spans each by its height', async ({ page }) => {
    await setContent(page, WALL('min-column-width="180" gap="10" row-unit="10"'));
    const spans = await page
      .locator('article')
      .evaluateAll((els) => els.map((e) => Number(e.getAttribute('data-masonry-span'))));
    // (h + gap) / unit, rounded up: 40 → 5, 120 → 13, 60 → 7, 200 → 21, 80 → 9, 30 → 4
    expect(spans).toEqual([5, 13, 7, 21, 9, 4]);
    await expect(page.locator('[data-empty-tortilla-component-name="masonry"]')).toHaveAttribute(
      'data-columns',
      '3',
    );
    // Three columns of ≥180 px in 600 px: the first three items share the first row.
    const tops = await page
      .locator('article')
      .evaluateAll((els) => els.map((e) => e.getBoundingClientRect().top));
    expect(tops[0]).toBe(tops[1]);
    expect(tops[1]).toBe(tops[2]);
    // Dense packing: the short sixth item is pulled up under the shortest column.
    expect(tops[5]).toBeLessThan(tops[3] + 200);
  });

  test('a fixed column count and strict order', async ({ page }) => {
    await setContent(page, WALL('columns="2" dense="false" gap="0" row-unit="10"'));
    const grid = page.locator('[data-empty-tortilla-component-name="masonry"]');
    await expect(grid).toHaveCSS('grid-auto-flow', 'row');
    await expect(grid).toHaveAttribute('data-columns', '2');
    const lefts = await page
      .locator('article')
      .evaluateAll((els) => els.map((e) => e.getBoundingClientRect().left));
    expect(lefts[0]).toBeLessThan(lefts[1]);
    expect(lefts[2]).toBe(lefts[0]);
  });

  /** Top, left and width of every item, once laid out. */
  const boxesOf = (page: Page) =>
    page
      .locator('article')
      .evaluateAll((els) =>
        els.map((e) => e.getBoundingClientRect()).map((r) => [r.top, r.left, r.width]),
      );
  /** Three 200 px columns; the third item spans two of them, set inline by the consumer. */
  const WIDE = (dense: boolean) =>
    `<div style="width:600px"><empty-tortilla-masonry columns="3" gap="0" row-unit="10" dense="${dense}">${[
      40, 120, 60, 200, 80, 30,
    ]
      .map(
        (h, i) =>
          `<article id="i${i}" style="height:${h}px;${i === 2 ? 'grid-column:span 2;' : ''}">${i}</article>`,
      )
      .join('')}</empty-tortilla-masonry></div>`;

  test('dense="false": a wide item keeps its hole and nothing is placed before it', async ({
    page,
  }) => {
    await setContent(page, WIDE(false));
    await expect(page.locator('#i5')).toHaveAttribute('data-masonry-span', '3');
    const boxes = await boxesOf(page);
    // The consumer's inline span survives the layout: two 200 px columns.
    expect(boxes[2][2]).toBe(400);
    // Strict order: each item starts on the row of the one before it or lower, and to its
    // right on the same row. The wide third item needs two free columns, so it waits until
    // the 120 px second item ends, and the top of the third column stays empty.
    for (let i = 1; i < boxes.length; i++) {
      const [[top0, left0], [top, left]] = [boxes[i - 1], boxes[i]];
      expect(top > top0 || (top === top0 && left > left0)).toBe(true);
    }
    expect(boxes.map(([top]) => top - boxes[0][0])).toEqual([0, 0, 120, 120, 180, 180]);
  });

  test('dense (the default): later items fill the hole a wide item leaves', async ({ page }) => {
    await setContent(page, WIDE(true));
    await expect(page.locator('#i5')).toHaveAttribute('data-masonry-span', '3');
    const boxes = await boxesOf(page);
    expect(boxes[2][2]).toBe(400);
    // The fourth item back-fills the empty top of the third column and the fifth the space
    // under the first item: both show above the wide third one.
    expect(boxes.map(([top]) => top - boxes[0][0])).toEqual([0, 0, 120, 0, 40, 180]);
  });

  test('one-column items: dense and strict order place everything the same', async ({ page }) => {
    const place = async (dense: boolean) => {
      await setContent(page, WALL(`columns="3" gap="0" row-unit="10" dense="${dense}"`));
      await expect(page.locator('#i5')).toHaveAttribute('data-masonry-span', '3');
      return boxesOf(page);
    };
    const strict = await place(false);
    expect(await place(true)).toEqual(strict);
    // Each item drops into the column that frees up first: the fourth under the short first.
    expect(strict[3][1]).toBe(strict[0][1]);
  });

  test('round-robin: every row starts on the left, each column packed', async ({ page }) => {
    // Heights 40, 120, 60, 200, 80, 30 in two columns. Packed by "shortest", the fifth item
    // (80) would go right, under the 120, and leave the left short; dealt in turn it goes left.
    await setContent(page, WALL('columns="2" placement="round-robin" gap="0" row-unit="10"'));
    const boxes = await page
      .locator('article')
      .evaluateAll((els) => els.map((e) => e.getBoundingClientRect()).map((r) => [r.left, r.top]));
    const [left, right] = [boxes[0][0], boxes[1][0]];
    expect(boxes.map(([x]) => (x === left ? 'L' : x === right ? 'R' : '?'))).toEqual([
      'L',
      'R',
      'L',
      'R',
      'L',
      'R',
    ]);
    // Straight under the item before it in its column: 0, 40, 100 on the left; 0, 120, 320.
    expect(boxes.map(([, y]) => y - boxes[0][1])).toEqual([0, 0, 40, 120, 100, 320]);
    // A column count change re-deals: one column, everything in it.
    await page.locator('empty-tortilla-masonry').evaluate((el) => ((el as any).columns = 1));
    await expect(page.locator('#i1')).toHaveAttribute('data-masonry-column', '1');
  });

  test('re-lays out when an item changes height or is added', async ({ page }) => {
    await setContent(page, WALL('row-unit="10" gap="10"'));
    await page.locator('#i0').evaluate((el) => ((el as HTMLElement).style.height = '140px'));
    await expect(page.locator('#i0')).toHaveAttribute('data-masonry-span', '15');
    await page.locator('empty-tortilla-masonry').evaluate((el) => {
      const a = document.createElement('article');
      a.id = 'i6';
      a.style.height = '50px';
      el.appendChild(a);
    });
    await expect(page.locator('#i6')).toHaveAttribute('data-masonry-span', '6');
  });

  test('one column shrinks to a container narrower than minColumnWidth', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await setContent(
      page,
      `<div id="box" style="padding:0 16px"><empty-tortilla-masonry min-column-width="320">${ITEMS}</empty-tortilla-masonry></div>`,
    );
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      320,
    );
    const edges = await page.evaluate(() => ({
      item: document.getElementById('i0')!.getBoundingClientRect().right,
      grid: document
        .querySelector('[data-empty-tortilla-component-name="masonry"]')!
        .getBoundingClientRect().right,
    }));
    expect(edges.item).toBeLessThanOrEqual(edges.grid + 0.5);
  });

  test('axe audit passes', async ({ page }) => {
    await setContent(page, WALL());
    expect((await runAxe(page)).violations).toEqual([]);
  });

  test('visual: masonry', async ({ page }) => {
    await setContent(page, WALL('min-column-width="180" gap="10" row-unit="10"'));
    await expect(page).toHaveScreenshot('masonry.png');
  });
});

test.describe('empty-tortilla-masonry after a DOM move', () => {
  test('keeps laying out after it is moved: resize re-columns, a new item is spanned', async ({
    page,
  }) => {
    await setContent(page, WALL('min-column-width="180" gap="10" row-unit="10"'));
    const outer = page.locator('[data-empty-tortilla-component-name="masonry"]');
    await expect(outer).toHaveAttribute('data-columns', '3');
    const box = await moveElement(page, 'empty-tortilla-masonry');
    await page.locator(box).evaluate((el) => ((el as HTMLElement).style.width = '600px'));
    await page.locator(box).evaluate((el) => ((el as HTMLElement).style.width = '380px'));
    await expect(outer).toHaveAttribute('data-columns', '2');
    await page.evaluate(() => {
      const a = document.createElement('article');
      a.id = 'late';
      a.style.height = '90px';
      document.querySelector('empty-tortilla-masonry')!.appendChild(a);
    });
    // (90 + 10) / 10 = 10
    await expect(page.locator('#late')).toHaveAttribute('data-masonry-span', '10');
  });
});

test.describe('empty-tortilla-masonry — spacing and the first painted frame (2026-11-22)', () => {
  /** Three 200 px columns; heights that do not fall on the 8 px row unit. */
  const CARDS = `<div style="width:632px"><empty-tortilla-masonry columns="3" gap="16" row-unit="8">${[
    83, 130, 61, 110, 97, 70, 141, 52, 120,
  ]
    .map((h, i) => `<article id="c${i}" style="height:${h}px;background:#eee">${i}</article>`)
    .join('')}</empty-tortilla-masonry></div>`;

  /** The space between each card and the next one down its column. */
  const spaceUnder = () => {
    const cards = Array.from(document.querySelectorAll<HTMLElement>('#host article'));
    if (
      !cards.length ||
      !cards[0].checkVisibility({ visibilityProperty: true, checkVisibilityCSS: true })
    )
      return null;
    const boxes = cards.map((c) => c.getBoundingClientRect());
    let overlaps = 0;
    for (const a of boxes)
      for (const b of boxes)
        if (a !== b && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom)
          overlaps++;
    const under = boxes.flatMap((a) => {
      const next = boxes
        .filter((b) => Math.abs(b.left - a.left) < 1 && b.top >= a.bottom)
        .sort((x, y) => x.top - y.top)[0];
      return next ? [Math.round((next.top - a.bottom) * 100) / 100] : [];
    });
    return { overlaps, under };
  };

  test('every card has the gap under it, rounded up to less than one row unit', async ({
    page,
  }) => {
    await setContent(page, `<div id="host">${CARDS}</div>`);
    const grid = page.locator('[data-empty-tortilla-component-name="masonry"]');
    await expect(grid).toHaveCSS('row-gap', '0px');
    await expect(grid).toHaveCSS('column-gap', '16px');
    const { overlaps, under } = (await page.evaluate(spaceUnder))!;
    expect(overlaps).toBe(0);
    expect(under.length).toBeGreaterThan(0);
    // 16 to 23 px: the gap, then the rounding up to a whole 8 px row. A row gap on top of
    // that (once per row unit spanned) made it 16 to 39 px.
    for (const space of under) {
      expect(space).toBeGreaterThanOrEqual(16);
      expect(space).toBeLessThan(16 + 8);
    }
  });

  test('a row unit of 1 makes the space under every card the gap exactly', async ({ page }) => {
    await setContent(page, `<div id="host">${CARDS.replace('row-unit="8"', 'row-unit="1"')}</div>`);
    const { under } = (await page.evaluate(spaceUnder))!;
    expect(new Set(under)).toEqual(new Set([16]));
  });

  test('a masonry built inside an animation frame paints its first frame laid out', async ({
    page,
  }) => {
    // Loads the component's code first (the lazy build fetches it on first use).
    await setContent(page, `<div id="host">${CARDS}</div>`);
    const painted = await paintedFrames(page, CARDS, spaceUnder);
    // The first layout used to wait for the next frame: one frame of one-row items, piled up.
    expect(painted.length).toBeGreaterThan(0);
    expect(statesOf(painted)).toHaveLength(1);
    expect(painted[0].overlaps).toBe(0);
  });
});
