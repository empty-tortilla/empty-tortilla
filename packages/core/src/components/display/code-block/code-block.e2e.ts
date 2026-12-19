import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe } from '../../../e2e-utils';

// Playwright hides scrollbars in headless Chromium; the scrollbar tests below need real ones,
// and the rest are closer to a person's browser with them (a worker option: file-wide).
test.use({ launchOptions: { ignoreDefaultArgs: ['--hide-scrollbars'] } });

/**
 * Browser-level behaviour for `empty-tortilla-code-block` — the parts mock-doc cannot resolve:
 * real overflow, focus order and text selection.
 *
 * The markup and ARIA contract is covered in depth by `code-block.spec.ts`.
 */
test.describe('empty-tortilla-code-block', () => {
  test('a scrollable block is reachable by keyboard', async ({ page }) => {
    await setContent(
      page,
      `<button id="before">before</button>
       <empty-tortilla-code-block id="cb" max-height="80px" label="Example"
         code="one
two
three
four
five
six
seven"></empty-tortilla-code-block>`,
    );
    const pre = page.locator('[data-part="pre"]');
    // It genuinely overflows…
    const overflows = await pre.evaluate((el) => el.scrollHeight > el.clientHeight);
    expect(overflows).toBe(true);

    // …so it must be in the tab order, or the content below the fold is unreachable without a
    // pointer (WCAG 2.1 SC 2.1.1).
    await page.locator('#before').focus();
    await page.keyboard.press('Tab');
    await expect(pre).toBeFocused();

    // And the arrow keys actually scroll it once focused.
    await page.keyboard.press('ArrowDown');
    await expect.poll(() => pre.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
  });

  /**
   * Regression: Stencil's light-DOM slot polyfill counts *any* child node as assigned
   * content — a whitespace text node or a comment included — and hides `<slot-fb>` when it
   * finds one, so the old `<slot>{this.code}</slot>` rendered an empty block for anyone whose
   * formatter put the closing tag on its own line. mock-doc does not reproduce it, so this
   * has to live here: the component resolves the slot itself via `hasDefaultSlotContent`.
   */
  test('the code prop still renders when the tag is written across lines', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-code-block code="const a = 1;">
       </empty-tortilla-code-block>
       <empty-tortilla-code-block id="commented" code="const b = 2;"><!-- x --></empty-tortilla-code-block>
       <empty-tortilla-code-block id="slotted" code="const c = 3;"><em>slotted</em></empty-tortilla-code-block>`,
    );
    const blocks = page.locator('[data-part="code"]');
    await expect(blocks.nth(0)).toHaveText('const a = 1;');
    await expect(blocks.nth(1)).toHaveText('const b = 2;');
    // Real slotted content still wins over the prop — that is the whole point of the slot.
    await expect(blocks.nth(2)).toHaveText('slotted');
  });

  test('line numbers are not part of a copied selection', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-code-block show-line-numbers code="alpha
beta"></empty-tortilla-code-block>`,
    );
    const selected = await page.evaluate(() => {
      const pre = document.querySelector('[data-part="pre"]')!;
      const range = document.createRange();
      range.selectNodeContents(pre);
      const sel = window.getSelection()!;
      sel.removeAllRanges();
      sel.addRange(range);
      return sel.toString();
    });
    // A paste that brings "1 2" along with the code is worse than having no numbers.
    expect(selected).toContain('alpha');
    expect(selected).not.toMatch(/^\s*1\s*2/);
  });

  test('passes axe with numbers and a scroll region', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-code-block language="ts" show-line-numbers max-height="120px"
         code="const a = 1;
const b = 2;"></empty-tortilla-code-block>`,
    );
    expect((await runAxe(page)).violations).toEqual([]);
  });
});

/**
 * A copy button floated over the block's top-right corner covered the scrollbar and its arrows.
 * Only script can know a scrollbar's width, so the block publishes it.
 */
test.describe('empty-tortilla-code-block — scrollbar sizes for the actions', () => {
  const LONG = Array.from({ length: 20 }, (_, i) => `const line${i} = ${i};`).join('\n');
  const WIDE = `const wide = '${'x'.repeat(120)}';`;

  const sizes = (page: import('@playwright/test').Page) =>
    page.evaluate(() => {
      const pre = document.querySelector<HTMLElement>('[data-part="pre"]')!;
      const outer = pre.parentElement!;
      const button = document.querySelector('#copy')!.getBoundingClientRect();
      const css = getComputedStyle(outer);
      return {
        width: css.getPropertyValue('--empty-tortilla-code-block-scrollbar-width'),
        height: css.getPropertyValue('--empty-tortilla-code-block-scrollbar-height'),
        measuredWidth: `${pre.offsetWidth - pre.clientWidth}px`,
        measuredHeight: `${pre.offsetHeight - pre.clientHeight}px`,
        buttonRight: button.right,
        scrollbarLeft: pre.getBoundingClientRect().right - (pre.offsetWidth - pre.clientWidth),
      };
    });

  test('the outer element carries both sizes, and they follow the content and the box', async ({
    page,
    browserName,
  }) => {
    await setContent(
      page,
      `<style>
         #cb [data-part='actions'] {
           position: absolute;
           top: 4px;
           right: calc(4px + var(--empty-tortilla-code-block-scrollbar-width, 0px));
         }
       </style>
       <div id="box" style="width: 360px">
         <empty-tortilla-code-block id="cb" max-height="120px" code="short"
           ><button id="copy" slot="actions">Copy</button></empty-tortilla-code-block>
       </div>`,
    );
    const code = page.locator('[data-part="code"]');
    const setCode = async (text: string, marker: string) => {
      await page.locator('#cb').evaluate((el, c) => ((el as any).code = c), text);
      await expect(code).toContainText(marker);
    };
    /** The published sizes, once they equal the measured ones. */
    const published = async () => {
      await expect
        .poll(async () => {
          const s = await sizes(page);
          return s.width === s.measuredWidth && s.height === s.measuredHeight;
        })
        .toBe(true);
      return sizes(page);
    };
    // Chromium's scrollbars take room; another engine's may overlay the code (0px).
    const takesRoom = browserName === 'chromium';

    // Nothing scrolls yet.
    expect(await published()).toMatchObject({ width: '0px', height: '0px' });

    // Tall code: a vertical scrollbar, and the button moves left of it.
    await setCode(LONG, 'line19');
    const tall = await published();
    if (takesRoom) expect(parseFloat(tall.width)).toBeGreaterThan(0);
    expect(tall.height).toBe('0px');
    expect(tall.buttonRight).toBeLessThanOrEqual(tall.scrollbarLeft);

    // A wide line too: the horizontal scrollbar is published as well.
    await setCode(`${WIDE}\n${LONG}`, 'wide');
    const both = await published();
    if (takesRoom) expect(parseFloat(both.height)).toBeGreaterThan(0);

    // The box grows until the wide line fits: no render, only a resize, and the size follows.
    await page.locator('#box').evaluate((el) => ((el as HTMLElement).style.width = '1400px'));
    await expect.poll(async () => (await sizes(page)).height).toBe('0px');
    expect((await published()).width).toBe(tall.width);

    // Short code again: no scrollbars, and the button goes back to its corner.
    await setCode('short', 'short');
    await expect.poll(() => sizes(page)).toMatchObject({ width: '0px', height: '0px' });
  });
});

test.describe('empty-tortilla-code-block — measured scroll region and line numbers', () => {
  test('short blocks that never overflow are no Tab stop and no landmark', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 700 });
    await setContent(
      page,
      `<empty-tortilla-code-block code="const a = 1;"></empty-tortilla-code-block>
       <empty-tortilla-code-block code="const b = 2;"></empty-tortilla-code-block>
       <empty-tortilla-code-block code="const c = 3;"></empty-tortilla-code-block>
       <a href="#x" id="link">link</a>`,
    );
    const pres = page.locator('[data-part="pre"]');
    for (let i = 0; i < 3; i++) {
      await expect(pres.nth(i)).not.toHaveAttribute('tabindex', /.*/);
      await expect(pres.nth(i)).not.toHaveAttribute('role', /.*/);
    }
    await page.keyboard.press('Tab');
    await expect(page.locator('#link')).toBeFocused();
    // Best-practice rules included: three identical 'Code' landmarks were `landmark-unique`.
    expect((await runAxe(page)).violations).toEqual([]);
  });

  test('an unwrapped long line in a narrow box becomes a named region, and stops being one when it fits', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 700 });
    await setContent(
      page,
      `<empty-tortilla-code-block code="const aVeryLongIdentifierName = someFunction(argumentNumberOne, argumentNumberTwo);"></empty-tortilla-code-block>`,
    );
    const pre = page.locator('[data-part="pre"]');
    await expect(pre).toHaveAttribute('tabindex', '0');
    await expect(pre).toHaveAttribute('role', 'region');
    await expect(pre).toHaveAttribute('aria-label', 'Code');
    // The region's name is the translatable `label`.
    await pre.evaluate((el) => {
      (el.closest('empty-tortilla-code-block') as any).label = 'Extrait de code';
    });
    await expect(pre).toHaveAttribute('aria-label', 'Extrait de code');
    await page.setViewportSize({ width: 1600, height: 700 });
    await expect(pre).not.toHaveAttribute('tabindex', /.*/);
    await expect(pre).not.toHaveAttribute('role', /.*/);
    await expect(pre).not.toHaveAttribute('aria-label', /.*/);
  });

  test('wrap + line numbers: each number stays level with the first row of its own line', async ({
    page,
  }) => {
    await setContent(
      page,
      `<div style="width: 260px; font: 14px/20px monospace">
        <empty-tortilla-code-block wrap show-line-numbers code="const first = 'a long first line that wraps onto several visual rows in a narrow box';
const b = 2;
const c = 3;"></empty-tortilla-code-block>
      </div>`,
    );
    const offsets = await page.evaluate(() => {
      const nums = Array.from(document.querySelectorAll('[data-part="line-number"]'));
      const lines = Array.from(document.querySelectorAll('[data-part="code"] [data-part="line"]'));
      return nums.map((n, i) => {
        const range = document.createRange();
        const text = lines[i]?.firstChild;
        if (!text) return 999;
        range.setStart(text, 0);
        range.setEnd(text, 1);
        return Math.abs(n.getBoundingClientRect().top - range.getBoundingClientRect().top);
      });
    });
    expect(offsets).toHaveLength(3);
    for (const d of offsets) expect(d).toBeLessThanOrEqual(2);
  });
});
