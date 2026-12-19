import { test, expect, type Page } from '../../../e2e-fixtures';
import { setContent, runAxe, spyOnEvent } from '../../../e2e-utils';
import { paintedFrames, statesOf } from '../../../e2e-frames';

const THREE_ITEMS = `
  <empty-tortilla-timeline-item value="placed" label="Order placed"></empty-tortilla-timeline-item>
  <empty-tortilla-timeline-item value="shipped" label="Shipped"></empty-tortilla-timeline-item>
  <empty-tortilla-timeline-item value="delivered" label="Delivered"></empty-tortilla-timeline-item>
`;

test.describe('empty-tortilla-timeline', () => {
  test('renders role="list" with 3 role="listitem" items, each a real button', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-timeline aria-label="History">${THREE_ITEMS}</empty-tortilla-timeline>`,
    );
    await expect(page.locator('[data-part="list"]')).toHaveAttribute('role', 'list');
    await expect(page.locator('empty-tortilla-timeline-item')).toHaveCount(3);
    for (const item of await page.locator('empty-tortilla-timeline-item').all()) {
      await expect(item).toHaveAttribute('role', 'listitem');
    }
    expect(
      await page
        .locator('[data-part="item"]')
        .first()
        .evaluate((el) => el.tagName),
    ).toBe('BUTTON');
  });

  test('renders item label text', async ({ page }) => {
    await setContent(page, `<empty-tortilla-timeline>${THREE_ITEMS}</empty-tortilla-timeline>`);
    await expect(page.locator('[data-part="content"]').nth(0)).toContainText('Order placed');
    await expect(page.locator('[data-part="content"]').nth(2)).toContainText('Delivered');
  });

  test('an item is named by its event and described by its time, in the browser', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-timeline aria-label="History">
        <empty-tortilla-timeline-item value="a"><span slot="time">Mon 9:41 AM</span>Order placed</empty-tortilla-timeline-item>
        <empty-tortilla-timeline-item value="b" label="Shipped"><span slot="time">Tue 2:40 PM</span></empty-tortilla-timeline-item>
      </empty-tortilla-timeline>`,
    );
    const items = page.locator('[data-part="item"]');
    await expect(items.nth(0)).toHaveAccessibleName('Order placed');
    await expect(items.nth(0)).toHaveAccessibleDescription('Mon 9:41 AM');
    await expect(items.nth(1)).toHaveAccessibleName('Shipped');
    await expect(items.nth(1)).toHaveAccessibleDescription('Tue 2:40 PM');
  });

  test('renders a connector on every item except the last', async ({ page }) => {
    await setContent(page, `<empty-tortilla-timeline>${THREE_ITEMS}</empty-tortilla-timeline>`);
    await expect(page.locator('[data-part="connector"]')).toHaveCount(2);
  });

  test('a single item gets no connector', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-timeline><empty-tortilla-timeline-item value="a" label="Only event"></empty-tortilla-timeline-item></empty-tortilla-timeline>`,
    );
    await expect(page.locator('[data-part="connector"]')).toHaveCount(0);
  });

  test('renders slotted default content over the label fallback', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-timeline><empty-tortilla-timeline-item value="a" label="Fallback">Slotted text</empty-tortilla-timeline-item></empty-tortilla-timeline>`,
    );
    await expect(page.locator('[data-part="content"]')).toContainText('Slotted text');
  });

  test('renders time slot content before the main content', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-timeline>
        <empty-tortilla-timeline-item value="a" label="Order placed">
          <span slot="time" data-testid="ts">9:41 AM</span>
        </empty-tortilla-timeline-item>
      </empty-tortilla-timeline>`,
    );
    await expect(page.locator('[data-testid="ts"]')).toHaveText('9:41 AM');
  });

  test.describe('selection (consumer-controlled)', () => {
    test('reflects the selected prop directly, with no coordination from the parent', async ({
      page,
    }) => {
      await setContent(
        page,
        `<empty-tortilla-timeline>
          <empty-tortilla-timeline-item value="placed" label="Order placed"></empty-tortilla-timeline-item>
          <empty-tortilla-timeline-item value="shipped" label="Shipped" selected></empty-tortilla-timeline-item>
          <empty-tortilla-timeline-item value="delivered" label="Delivered"></empty-tortilla-timeline-item>
        </empty-tortilla-timeline>`,
      );
      await expect(page.locator('[data-part="item"]').nth(1)).toHaveAttribute(
        'aria-current',
        'true',
      );
      await expect(page.locator('[data-part="item"]').nth(0)).toHaveAttribute(
        'aria-current',
        'false',
      );
    });

    test('click emits emptyTortillaTimelineChange without the component touching aria-current itself', async ({
      page,
    }) => {
      await setContent(page, `<empty-tortilla-timeline>${THREE_ITEMS}</empty-tortilla-timeline>`);
      const getEvents = await spyOnEvent(page, 'emptyTortillaTimelineChange');
      await page.locator('[data-part="item"]').nth(1).click();
      // No one set `selected` in response to the click here — the component
      // never flips it on its own, so aria-current stays false.
      await expect(page.locator('[data-part="item"]').nth(1)).toHaveAttribute(
        'aria-current',
        'false',
      );
      const events = await getEvents();
      expect(events).toEqual([{ value: 'shipped', label: 'Shipped' }]);
    });

    test('clicking a disabled item does not emit', async ({ page }) => {
      await setContent(
        page,
        `<empty-tortilla-timeline>
          <empty-tortilla-timeline-item value="a" label="Placed"></empty-tortilla-timeline-item>
          <empty-tortilla-timeline-item value="b" label="Shipped" disabled></empty-tortilla-timeline-item>
        </empty-tortilla-timeline>`,
      );
      const getEvents = await spyOnEvent(page, 'emptyTortillaTimelineChange');
      await page.locator('[data-part="item"]').nth(1).click({ force: true });
      expect(await getEvents()).toHaveLength(0);
    });
  });

  test.describe('keyboard', () => {
    test('Tab reaches every item; ArrowDown also moves focus to the next', async ({ page }) => {
      await setContent(page, `<empty-tortilla-timeline>${THREE_ITEMS}</empty-tortilla-timeline>`);
      await page.keyboard.press('Tab');
      await expect(page.locator('[data-part="item"]').nth(0)).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(page.locator('[data-part="item"]').nth(1)).toBeFocused();
      await page.keyboard.press('Shift+Tab');
      await expect(page.locator('[data-part="item"]').nth(0)).toBeFocused();
      await page.keyboard.press('ArrowDown');
      await expect(page.locator('[data-part="item"]').nth(1)).toBeFocused();
      // Arrow keys move focus only — selection is untouched (manual
      // activation model, matching empty-tortilla-stepper).
      await expect(page.locator('[data-part="item"]').nth(1)).toHaveAttribute(
        'aria-current',
        'false',
      );
    });

    test('ArrowUp/ArrowDown wrap at the edges', async ({ page }) => {
      await setContent(page, `<empty-tortilla-timeline>${THREE_ITEMS}</empty-tortilla-timeline>`);
      await page.keyboard.press('Tab');
      await page.keyboard.press('ArrowUp');
      await expect(page.locator('[data-part="item"]').nth(2)).toBeFocused();
      await page.keyboard.press('ArrowDown');
      await expect(page.locator('[data-part="item"]').nth(0)).toBeFocused();
    });

    test('Home/End jump focus to the first/last item', async ({ page }) => {
      await setContent(page, `<empty-tortilla-timeline>${THREE_ITEMS}</empty-tortilla-timeline>`);
      await page.keyboard.press('Tab');
      await page.keyboard.press('End');
      await expect(page.locator('[data-part="item"]').nth(2)).toBeFocused();
      await page.keyboard.press('Home');
      await expect(page.locator('[data-part="item"]').nth(0)).toBeFocused();
    });

    test('horizontal orientation uses ArrowLeft/ArrowRight instead', async ({ page }) => {
      await setContent(
        page,
        `<empty-tortilla-timeline orientation="horizontal">${THREE_ITEMS}</empty-tortilla-timeline>`,
      );
      await page.keyboard.press('Tab');
      await page.keyboard.press('ArrowRight');
      await expect(page.locator('[data-part="item"]').nth(1)).toBeFocused();
      // Vertical keys are no-ops in horizontal mode.
      await page.keyboard.press('ArrowDown');
      await expect(page.locator('[data-part="item"]').nth(1)).toBeFocused();
    });

    test('Enter activates the focused item (native button activation)', async ({ page }) => {
      await setContent(page, `<empty-tortilla-timeline>${THREE_ITEMS}</empty-tortilla-timeline>`);
      const getEvents = await spyOnEvent(page, 'emptyTortillaTimelineChange');
      await page.keyboard.press('Tab');
      await page.keyboard.press('ArrowDown');
      await page.keyboard.press('Enter');
      expect(await getEvents()).toEqual([{ value: 'shipped', label: 'Shipped' }]);
      // Activation only emits — it doesn't select on its own.
      await expect(page.locator('[data-part="item"]').nth(1)).toHaveAttribute(
        'aria-current',
        'false',
      );
    });

    test('skips a disabled item when navigating', async ({ page }) => {
      await setContent(
        page,
        `<empty-tortilla-timeline>
          <empty-tortilla-timeline-item value="a" label="Placed"></empty-tortilla-timeline-item>
          <empty-tortilla-timeline-item value="b" label="Shipped" disabled></empty-tortilla-timeline-item>
          <empty-tortilla-timeline-item value="c" label="Delivered"></empty-tortilla-timeline-item>
        </empty-tortilla-timeline>`,
      );
      await page.keyboard.press('Tab');
      await page.keyboard.press('ArrowDown');
      await expect(page.locator('[data-part="item"]').nth(2)).toBeFocused();
    });
  });

  test.describe('items added and removed after load', () => {
    const item = (value: string) =>
      `<empty-tortilla-timeline-item value="${value}" label="${value}"></empty-tortilla-timeline-item>`;
    const tabStops = (page: Page) =>
      page
        .locator('[data-part="item"]')
        .evaluateAll((els) => els.map((el) => el.getAttribute('tabindex')));

    test('appended items join the list, the tab order and the connectors', async ({ page }) => {
      await setContent(page, `<empty-tortilla-timeline>${THREE_ITEMS}</empty-tortilla-timeline>`);
      await page.evaluate(
        (html) => {
          const tl = document.querySelector('empty-tortilla-timeline')!;
          tl.querySelector('[data-part="list"]')!.insertAdjacentHTML('beforeend', html[0]);
          tl.insertAdjacentHTML('beforeend', html[1]);
        },
        [item('fourth'), item('fifth')],
      );
      await expect(page.locator('[data-part="item"]')).toHaveCount(5);
      await expect.poll(() => tabStops(page)).toEqual([null, null, null, null, null]);
      // Both inside role=list, after the old ones, in order.
      expect(
        await page
          .locator('[data-part="list"] > empty-tortilla-timeline-item')
          .evaluateAll((els) => els.map((el) => el.getAttribute('value'))),
      ).toEqual(['placed', 'shipped', 'delivered', 'fourth', 'fifth']);
      await expect(page.locator('[data-last]')).toHaveCount(1);
      await expect(
        page.locator('empty-tortilla-timeline-item[value="fifth"] [data-last]'),
      ).toHaveCount(1);
      await expect(page.locator('[data-part="connector"]')).toHaveCount(4);
      expect((await runAxe(page)).violations).toEqual([]);
    });

    test('removing the tab-stop item keeps the timeline reachable; removing the last drops its connector', async ({
      page,
    }) => {
      await setContent(
        page,
        `<button id="before">before</button><empty-tortilla-timeline>${THREE_ITEMS}</empty-tortilla-timeline>`,
      );
      await expect(page.locator('[data-part="connector"]')).toHaveCount(2);
      await page.evaluate(() => document.querySelector('empty-tortilla-timeline-item')!.remove());
      await expect.poll(() => tabStops(page)).toEqual([null, null]);
      await page.locator('#before').focus();
      await page.keyboard.press('Tab');
      await expect(page.locator('[data-part="item"]').first()).toBeFocused();
      await page.evaluate(() =>
        document.querySelector('empty-tortilla-timeline-item[value="delivered"]')!.remove(),
      );
      await expect(page.locator('[data-part="connector"]')).toHaveCount(0);
      await expect(page.locator('[data-last]')).toHaveCount(1);
    });

    test('an item prepended to the host goes first', async ({ page }) => {
      await setContent(page, `<empty-tortilla-timeline>${THREE_ITEMS}</empty-tortilla-timeline>`);
      await page.evaluate((html) => {
        document.querySelector('empty-tortilla-timeline')!.insertAdjacentHTML('afterbegin', html);
      }, item('newest'));
      await expect
        .poll(() =>
          page
            .locator('[data-part="list"] > empty-tortilla-timeline-item')
            .evaluateAll((els) => els.map((el) => el.getAttribute('value'))),
        )
        .toEqual(['newest', 'placed', 'shipped', 'delivered']);
      await expect.poll(() => tabStops(page)).toEqual([null, null, null, null]);
    });

    test('an item appended to a disabled timeline is disabled', async ({ page }) => {
      await setContent(
        page,
        `<empty-tortilla-timeline disabled>${THREE_ITEMS}</empty-tortilla-timeline>`,
      );
      await page.evaluate((html) => {
        document.querySelector('empty-tortilla-timeline')!.insertAdjacentHTML('beforeend', html);
      }, item('late'));
      await expect(
        page.locator('empty-tortilla-timeline-item[value="late"] [data-part="item"]'),
      ).toBeDisabled();
    });
  });

  test.describe('disabled state (whole timeline)', () => {
    test('removes every item from the tab order', async ({ page }) => {
      await setContent(
        page,
        `<empty-tortilla-timeline disabled>${THREE_ITEMS}</empty-tortilla-timeline>`,
      );
      await page.keyboard.press('Tab');
      for (const item of await page.locator('[data-part="item"]').all()) {
        await expect(item).not.toBeFocused();
      }
    });
  });

  test('axe audit passes', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-timeline aria-label="History">
        <empty-tortilla-timeline-item value="placed" label="Order placed" selected></empty-tortilla-timeline-item>
        <empty-tortilla-timeline-item value="shipped" label="Shipped"></empty-tortilla-timeline-item>
        <empty-tortilla-timeline-item value="delivered" label="Delivered"></empty-tortilla-timeline-item>
      </empty-tortilla-timeline>`,
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes when disabled', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-timeline aria-label="History" disabled>${THREE_ITEMS}</empty-tortilla-timeline>`,
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('visual snapshot — vertical (default)', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-timeline aria-label="History" outer-class="timeline-demo">
        <empty-tortilla-timeline-item value="placed" label="Order placed"></empty-tortilla-timeline-item>
        <empty-tortilla-timeline-item value="shipped" label="Shipped" selected></empty-tortilla-timeline-item>
        <empty-tortilla-timeline-item value="delivered" label="Delivered"></empty-tortilla-timeline-item>
      </empty-tortilla-timeline><style>.timeline-demo [data-part="item"]{display:block;background:none;border:none;font:inherit;text-align:left;padding:0;cursor:pointer;}.timeline-demo [data-part="marker"]{display:block;width:8px;height:8px;border-radius:50%;background:#4f46e5;}.timeline-demo [data-part="connector"]{display:block;width:2px;height:16px;background:#d1d5db;margin:2px auto;}</style>`,
    );
    await expect(
      page.locator('empty-tortilla-timeline > [data-empty-tortilla-component-name="timeline"]'),
    ).toHaveScreenshot('timeline-vertical.png');
  });

  test('visual snapshot — horizontal', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-timeline aria-label="History" orientation="horizontal" outer-class="timeline-h-demo">${THREE_ITEMS}</empty-tortilla-timeline><style>.timeline-h-demo [data-part="list"]{display:flex;}.timeline-h-demo [data-part="item"]{display:block;background:none;border:none;font:inherit;text-align:left;padding:0;cursor:pointer;}.timeline-h-demo [data-part="marker"]{display:block;width:8px;height:8px;border-radius:50%;background:#4f46e5;}.timeline-h-demo [data-part="connector"]{display:block;width:24px;height:2px;background:#d1d5db;margin:4px 2px;}</style>`,
    );
    await expect(
      page.locator('empty-tortilla-timeline > [data-empty-tortilla-component-name="timeline"]'),
    ).toHaveScreenshot('timeline-horizontal.png');
  });
});

test.describe('empty-tortilla-timeline — the first painted frame (2026-11-22)', () => {
  const MARKUP = `<empty-tortilla-timeline aria-label="Order">
    <empty-tortilla-timeline-item value="a" label="Placed"></empty-tortilla-timeline-item>
    <empty-tortilla-timeline-item value="b" label="Shipped"></empty-tortilla-timeline-item>
    <empty-tortilla-timeline-item value="c" label="Delivered"></empty-tortilla-timeline-item>
  </empty-tortilla-timeline>`;

  test('a timeline built inside an animation frame never paints the last connector', async ({
    page,
  }) => {
    // Loads the components' code first (the lazy build fetches it on first use).
    await setContent(page, `<div id="host">${MARKUP}</div>`);
    const painted = await paintedFrames(page, MARKUP, () => {
      const items = Array.from(document.querySelectorAll('#host empty-tortilla-timeline-item'));
      const shown = (el: Element | null) =>
        !!el && el.checkVisibility({ visibilityProperty: true, checkVisibilityCSS: true });
      if (!items.length || !items.every((i) => shown(i.querySelector('[data-part="item"]'))))
        return null;
      return items.map((i) => !!i.querySelector('[data-part="connector"]'));
    });
    // The timeline used to tell the last item it is last once the items had painted: one
    // frame with a connector under every item.
    expect(statesOf(painted)).toEqual([[true, true, false]]);
  });
});
