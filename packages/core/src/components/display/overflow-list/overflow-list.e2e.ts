import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe, spyOnEvent, moveElement, afterFrames } from '../../../e2e-utils';

const TABS = ['Overview', 'Activity', 'Members', 'Billing', 'Integrations', 'Security', 'Advanced'];
// Fixed widths: seven 100 px items, an 8 px gap and a 48 px trigger, so the counts below are
// arithmetic — 400 px holds 48 + 8 + 100 + 108 + 108 = 372 (three items), 700 px holds six.
const STYLE = `<style>
  .box button { flex-shrink: 0; width: 100px; padding: 6px 0; box-sizing: border-box; }
  .box [data-part="trigger-button"] { width: 48px; padding: 6px 0; }
</style>`;
const LIST = (width: number, attrs = '') =>
  `${STYLE}<div class="box" style="width:${width}px"><empty-tortilla-overflow-list gap="8" ${attrs}>${TABS.map(
    (t) => `<button type="button" data-value="${t.toLowerCase()}">${t}</button>`,
  ).join('')}</empty-tortilla-overflow-list></div>`;

test.describe('empty-tortilla-overflow-list', () => {
  test('shows everything when it fits, with no menu', async ({ page }) => {
    await setContent(page, LIST(1000));
    const outer = page.locator('[data-empty-tortilla-component-name="overflow-list"]');
    await expect(outer).toHaveAttribute('data-state', 'fits');
    await expect(page.locator('[data-overflow="true"]')).toHaveCount(0);
    await expect(page.locator('[data-part="more"]')).toHaveCount(0);
  });

  test('folds what does not fit into a menu, from the end, and refolds on resize', async ({
    page,
  }) => {
    await setContent(page, LIST(400));
    const outer = page.locator('[data-empty-tortilla-component-name="overflow-list"]');
    await expect(outer).toHaveAttribute('data-state', 'overflowing');
    // 400 px holds three 100 px tabs plus the trigger; four fold.
    await expect(page.locator('[data-overflow="true"]')).toHaveCount(4);
    await expect(page.locator('button[data-value="overview"]')).toBeVisible();
    await expect(page.locator('button[data-value="advanced"]')).toBeHidden();
    await page.locator('.box').evaluate((el) => ((el as HTMLElement).style.width = '700px'));
    await expect(page.locator('[data-overflow="true"]')).toHaveCount(1);
    await page.locator('.box').evaluate((el) => ((el as HTMLElement).style.width = '1000px'));
    await expect(outer).toHaveAttribute('data-state', 'fits');
  });

  test('choosing a folded item from the menu clicks it and reports it', async ({ page }) => {
    await setContent(page, LIST(400));
    const getSelect = await spyOnEvent(page, 'emptyTortillaOverflowListSelect');
    await page
      .locator('button[data-value="advanced"]')
      .evaluate((el) =>
        el.addEventListener('click', () => el.setAttribute('data-clicked', 'true')),
      );
    await page.getByRole('button', { name: 'More' }).click();
    await page.getByRole('menuitem', { name: 'Advanced' }).click();
    await expect(page.locator('button[data-value="advanced"]')).toHaveAttribute(
      'data-clicked',
      'true',
    );
    const events = (await getSelect()) as Array<{ value: string; index: number; label: string }>;
    expect(events).toHaveLength(1);
    expect(events[0].value).toBe('advanced');
    expect(events[0].index).toBe(6);
    expect(events[0].label).toBe('Advanced');
  });

  test('collapseFrom="start" keeps the last items and minVisible holds the line', async ({
    page,
  }) => {
    await setContent(page, LIST(400, 'collapse-from="start" min-visible="4"'));
    await expect(page.locator('button[data-value="overview"]')).toBeHidden();
    await expect(page.locator('button[data-value="advanced"]')).toBeVisible();
    // Four stay visible even though only three fit.
    await expect(page.locator('[data-overflow="true"]')).toHaveCount(3);
  });

  test('collapseFrom="start" puts the more menu before the items, in Tab order too', async ({
    page,
  }) => {
    await setContent(page, LIST(400, 'collapse-from="start"'));
    await expect(page.locator('[data-part="more"]')).toBeVisible();
    const trigger = page.locator('[data-part="more"] [data-part="trigger-button"]');
    // 400 px keeps the last three; Integrations is the first one still in the row.
    const firstVisible = page.locator('button[data-value="integrations"]');
    await expect(firstVisible).toBeVisible();
    await expect(page.locator('button[data-value="billing"]')).toBeHidden();
    // Visual order: the trigger sits before the first visible item.
    const t = (await trigger.boundingBox())!;
    const f = (await firstVisible.boundingBox())!;
    expect(t.x).toBeLessThan(f.x);
    // Tab order follows: the trigger, then the visible items.
    await page.locator('h1').evaluate((el) => {
      el.tabIndex = -1;
      el.focus();
    });
    await page.keyboard.press('Tab');
    await expect(trigger).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(firstVisible).toBeFocused();
    // Switched back at runtime: the menu moves after the items, which all stay in the row.
    await page
      .locator('empty-tortilla-overflow-list')
      .evaluate((el: any) => (el.collapseFrom = 'end'));
    await expect(page.locator('button[data-value="overview"]')).toBeVisible();
    await expect(page.locator('[data-part="items"] > button')).toHaveCount(7);
    const order = await page
      .locator('[data-part="list"]')
      .evaluate((list) => Array.from(list.children).map((c) => c.getAttribute('data-part')));
    expect(order).toEqual(['items', 'more']);
  });

  test('an item that grows after the first measure is re-measured', async ({ page }) => {
    // Six 100 px items fit 700 px; one widening later (an icon arriving inside it) folds one.
    await setContent(
      page,
      `${STYLE}<div class="box" style="width:700px"><empty-tortilla-overflow-list gap="8">${TABS.slice(
        0,
        6,
      )
        .map((t) => `<button type="button" data-value="${t.toLowerCase()}">${t}</button>`)
        .join('')}</empty-tortilla-overflow-list></div>`,
    );
    const outer = page.locator('[data-empty-tortilla-component-name="overflow-list"]');
    await expect(outer).toHaveAttribute('data-state', 'fits');
    // A child inside the item widens it: no childList change on the row, no row resize.
    await page.locator('button[data-value="security"]').evaluate((el) => {
      const icon = document.createElement('span');
      icon.style.cssText = 'display:inline-block;width:150px;height:1px';
      el.style.width = 'auto';
      el.appendChild(icon);
    });
    await expect(outer).toHaveAttribute('data-state', 'overflowing');
    const fits = await page
      .locator('[data-part="list"]')
      .evaluate((el) => el.scrollWidth <= el.clientWidth);
    expect(fits).toBe(true);
  });

  test('a trigger wider than the stand-in is re-measured once the menu renders', async ({
    page,
  }) => {
    // A 120 px trigger: 400 px holds 120 + 8 + 100 + 108 = 336, two items. The 48 px stand-in
    // used before the menu exists keeps three (372), and the real trigger then overflows.
    // It starts wide (no menu yet) and is narrowed: the first overflow measures before the
    // menu exists. The row's height is fixed, so the menu arriving does not resize it either.
    await setContent(
      page,
      LIST(1000).replace(
        '.box [data-part="trigger-button"] { width: 48px;',
        '.box [data-part="list"] { height: 40px; }\n  .box [data-part="trigger-button"] { flex-shrink: 0; width: 120px;',
      ),
    );
    await expect(page.locator('[data-part="more"]')).toHaveCount(0);
    await page.locator('.box').evaluate((el) => ((el as HTMLElement).style.width = '400px'));
    await expect(page.locator('[data-overflow="true"]')).toHaveCount(5);
    const fits = await page
      .locator('[data-part="list"]')
      .evaluate((el) => el.scrollWidth <= el.clientWidth);
    expect(fits).toBe(true);
  });

  for (const width of [480, 517, 540, 600]) {
    test(`shrinkable items settle without fold/unfold flapping @ ${width}px`, async ({ page }) => {
      // Sized but shrinkable items (no flex-shrink: 0): their width depends on the fold and on the
      // trigger beside them, and that change is size-observed. It must not feed back into the fold.
      await setContent(
        page,
        `<style>.box button { width: 100px; padding: 6px 0; white-space: nowrap; }
          .box [data-part="list"] { gap: 8px; }</style>
        <div class="box" style="width:${width}px"><empty-tortilla-overflow-list gap="8">${TABS.map(
          (t) => `<button type="button" data-value="${t.toLowerCase()}">${t}</button>`,
        ).join('')}</empty-tortilla-overflow-list></div>`,
      );
      // Settled: the fold fits the box (the window below then shows it stays settled).
      await expect
        .poll(() =>
          page.locator('[data-part="list"]').evaluate((el) => el.scrollWidth <= el.clientWidth),
        )
        .toBe(true);
      await afterFrames(page);
      const changes = await page.evaluate(async () => {
        const host = document.querySelector('empty-tortilla-overflow-list')!;
        let n = 0;
        host.addEventListener('emptyTortillaOverflowListChange', () => n++);
        await new Promise((r) => setTimeout(r, 1000));
        return n;
      });
      expect(changes).toBe(0);
      const fits = await page
        .locator('[data-part="list"]')
        .evaluate((el) => el.scrollWidth <= el.clientWidth);
      expect(fits).toBe(true);
    });
  }

  test('axe audit passes — overflowing, menu open', async ({ page }) => {
    await setContent(page, LIST(400));
    await page.getByRole('button', { name: 'More' }).click();
    await expect(page.getByRole('menu')).toBeVisible();
    expect((await runAxe(page)).violations).toEqual([]);
  });

  test('folded icon-only items keep their accessible name in the menu', async ({ page }) => {
    const icon =
      '<svg width="16" height="16" aria-hidden="true"><rect width="16" height="16"/></svg>';
    await setContent(
      page,
      `${STYLE}<span id="ul-name" hidden>Underline</span>
       <div class="box" style="width:160px"><empty-tortilla-overflow-list gap="8">
         <button type="button" aria-label="Bold">${icon}</button>
         <button type="button" aria-label="Italic">${icon}</button>
         <button type="button" aria-labelledby="ul-name">${icon}</button>
         <button type="button" title="Strike">${icon}</button>
       </empty-tortilla-overflow-list></div>`,
    );
    await expect(page.locator('[data-overflow="true"]')).toHaveCount(3);
    await page.getByRole('button', { name: 'More' }).click();
    await expect(page.getByRole('menuitem')).toHaveText(['Italic', 'Underline', 'Strike']);
    expect((await runAxe(page)).violations).toEqual([]);
  });

  test('focus moves to the more trigger when the focused item folds', async ({ page }) => {
    await setContent(page, LIST(1000));
    await page.locator('button[data-value="advanced"]').focus();
    await page.locator('.box').evaluate((el) => ((el as HTMLElement).style.width = '400px'));
    await expect(page.locator('button[data-value="advanced"]')).toBeHidden();
    await expect(page.locator('[data-part="more"] [data-part="trigger-button"]')).toBeFocused();
  });

  test('focus returns to the row when the open menu goes away', async ({ page }) => {
    await setContent(page, LIST(400));
    await page.getByRole('button', { name: 'More' }).click();
    await expect(page.getByRole('menuitem').first()).toBeFocused();
    await page.locator('.box').evaluate((el) => ((el as HTMLElement).style.width = '1000px'));
    await expect(page.locator('[data-part="more"]')).toHaveCount(0);
    // The menu had focus on its first entry, which mirrored the first folded item.
    await expect(page.locator('button[data-value="billing"]')).toBeFocused();
  });

  test('visual: overflow-list folded', async ({ page }) => {
    await setContent(page, LIST(400));
    await expect(page.locator('[data-part="more"]')).toBeVisible();
    await expect(page).toHaveScreenshot('overflow-list-folded.png');
  });
});

test.describe('empty-tortilla-overflow-list after a DOM move', () => {
  test('keeps folding after it is moved to another parent', async ({ page }) => {
    await setContent(page, LIST(1000));
    const outer = page.locator('[data-empty-tortilla-component-name="overflow-list"]');
    await expect(outer).toHaveAttribute('data-state', 'fits');
    const box = await moveElement(page, 'empty-tortilla-overflow-list');
    await page.locator(box).evaluate((el) => {
      (el as HTMLElement).className = 'box';
      (el as HTMLElement).style.width = '1000px';
    });
    await page.locator(box).evaluate((el) => ((el as HTMLElement).style.width = '400px'));
    await expect(outer).toHaveAttribute('data-state', 'overflowing');
    await expect(page.locator('[data-overflow="true"]')).toHaveCount(4);
    // Polled: the "More" menu is new in this render and settles to its width once it hydrates.
    await expect
      .poll(() =>
        page
          .locator('[data-part="list"]')
          .first()
          .evaluate((el) => el.scrollWidth <= el.clientWidth),
      )
      .toBe(true);
  });
});

test.describe('empty-tortilla-overflow-list without componentOnReady (2026-11-22)', () => {
  /**
   * The lazy build gives every host `componentOnReady()`; the custom-elements build (what
   * Storybook and the framework wrappers load) has none. Takes it away from the given tags.
   */
  async function stripComponentOnReady(page: import('@playwright/test').Page, tags: string[]) {
    return page.evaluate((names) => {
      for (const tag of names.map((t) => `empty-tortilla-${t}`)) {
        for (let p = customElements.get(tag)?.prototype; p && p !== HTMLElement.prototype; ) {
          if (Object.prototype.hasOwnProperty.call(p, 'componentOnReady'))
            delete (p as { componentOnReady?: unknown }).componentOnReady;
          p = Object.getPrototypeOf(p);
        }
      }
      return names.every(
        (t) => !('componentOnReady' in document.createElement(`empty-tortilla-${t}`)),
      );
    }, tags);
  }
  const TAGS = ['overflow-list', 'dropdown-menu', 'popover', 'menu', 'menu-item'];
  // A 120 px trigger: 400 px holds 120 + 8 + 100 + 108 = 336, two items (see above).
  const WIDE_TRIGGER = (width: number) =>
    LIST(width).replace(
      '.box [data-part="trigger-button"] { width: 48px;',
      '.box [data-part="list"] { height: 40px; }\n  .box [data-part="trigger-button"] { flex-shrink: 0; width: 120px;',
    );

  test('the menu folds with its real trigger width, takes focus and clicks the chosen item', async ({
    page,
  }) => {
    await setContent(page, WIDE_TRIGGER(1000));
    expect(await stripComponentOnReady(page, TAGS)).toBe(true);
    const getSelect = await spyOnEvent(page, 'emptyTortillaOverflowListSelect');
    await page.locator('button[data-value="advanced"]').focus();
    // The first overflow creates the menu.
    await page.locator('.box').evaluate((el) => ((el as HTMLElement).style.width = '400px'));
    await expect(page.locator('[data-overflow="true"]')).toHaveCount(5);
    const fits = await page
      .locator('[data-part="list"]')
      .evaluate((el) => el.scrollWidth <= el.clientWidth);
    expect(fits).toBe(true);
    // The focused item folded: focus is on the new menu's trigger, not lost to <body>.
    const more = page.locator('[data-part="more"] [data-part="trigger-button"]');
    await expect(more).toBeFocused();
    await page.keyboard.press('Enter');
    await page.getByRole('menuitem', { name: 'Advanced' }).click();
    const events = (await getSelect()) as Array<{ value: string }>;
    expect(events.map((e) => e.value)).toEqual(['advanced']);
  });

  test('a list built after load paints its first frame folded, with the menu beside the items', async ({
    page,
  }) => {
    // The menu's code is loaded first (the lazy build fetches it on first use).
    await setContent(page, `<div id="host">${WIDE_TRIGGER(400)}</div>`);
    await expect(page.locator('[data-part="more"]')).toBeVisible();
    expect(await stripComponentOnReady(page, TAGS)).toBe(true);
    const markup = WIDE_TRIGGER(400);
    const frames = await page.evaluate(
      (html) =>
        new Promise<string[]>((resolve) => {
          const log: string[] = [];
          let n = 0;
          const tick = () => {
            const ro = new ResizeObserver(() => {
              ro.disconnect();
              const row = document.querySelector<HTMLElement>('#host [data-part="list"]');
              if (row && getComputedStyle(row).visibility === 'visible') {
                const more = row.querySelector<HTMLElement>('[data-part="trigger-button"]');
                const shown = more && more.getClientRects().length > 0;
                log.push(
                  `${row.querySelectorAll('[data-overflow="true"]').length} folded, ` +
                    `${shown ? 'menu' : 'no menu'}, ` +
                    `${row.scrollWidth <= row.clientWidth ? 'fits' : 'overflows'}`,
                );
              }
              if (++n < 20) requestAnimationFrame(tick);
              else resolve(log);
            });
            ro.observe(document.documentElement);
          };
          requestAnimationFrame(tick);
          document.querySelector('#host')!.innerHTML = html;
        }),
      markup,
    );
    // It used to paint a frame folded for the 48 px stand-in (three items) and with no menu,
    // then fold again once the menu's real trigger was measured.
    expect(frames.length).toBeGreaterThan(0);
    expect(new Set(frames)).toEqual(new Set(['5 folded, menu, fits']));
  });
});
