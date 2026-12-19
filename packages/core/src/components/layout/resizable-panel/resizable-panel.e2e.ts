import { test, expect } from '../../../e2e-fixtures';
import {
  setContent,
  runAxe,
  spyOnEvent,
  moveElement,
  touchDrag,
  touchInput,
  afterFrames,
  recordPointerEvents,
  type TouchPoint,
  TOUCH_CONTEXT,
  hasTouchInput,
  NO_TOUCH_INPUT,
  isWebKit,
  WEBKIT_NO_PAN,
} from '../../../e2e-utils';

const BASE_STYLES = `
  <style>
    body { margin: 0; }
    empty-tortilla-resizable-group { width: 600px; height: 300px; border: 1px solid #e5e7eb; border-radius: 8px; overflow: hidden; }
    empty-tortilla-resizable-panel { font-family: system-ui; font-size: 14px; display: flex; align-items: center; justify-content: center; background: #f9fafb; color: #374151; }
    empty-tortilla-resizable-handle { width: 4px; background: #e5e7eb; cursor: col-resize; transition: background 0.15s; outline: none; }
    empty-tortilla-resizable-handle:focus-visible { background: #6366f1; }
    empty-tortilla-resizable-handle[data-orientation="vertical"] { width: 100%; height: 4px; cursor: row-resize; }
  </style>
`;

const BASIC = `
  ${BASE_STYLES}
  <empty-tortilla-resizable-group>
    <empty-tortilla-resizable-panel default-size="30">Sidebar</empty-tortilla-resizable-panel>
    <empty-tortilla-resizable-handle></empty-tortilla-resizable-handle>
    <empty-tortilla-resizable-panel>Main</empty-tortilla-resizable-panel>
  </empty-tortilla-resizable-group>
`;

const VERTICAL = `
  ${BASE_STYLES}
  <empty-tortilla-resizable-group orientation="vertical">
    <empty-tortilla-resizable-panel default-size="40">Top</empty-tortilla-resizable-panel>
    <empty-tortilla-resizable-handle></empty-tortilla-resizable-handle>
    <empty-tortilla-resizable-panel>Bottom</empty-tortilla-resizable-panel>
  </empty-tortilla-resizable-group>
`;

const THREE_PANELS = `
  ${BASE_STYLES}
  <empty-tortilla-resizable-group>
    <empty-tortilla-resizable-panel default-size="25">Left</empty-tortilla-resizable-panel>
    <empty-tortilla-resizable-handle></empty-tortilla-resizable-handle>
    <empty-tortilla-resizable-panel default-size="50">Center</empty-tortilla-resizable-panel>
    <empty-tortilla-resizable-handle></empty-tortilla-resizable-handle>
    <empty-tortilla-resizable-panel>Right</empty-tortilla-resizable-panel>
  </empty-tortilla-resizable-group>
`;

const WITH_CONSTRAINTS = `
  ${BASE_STYLES}
  <empty-tortilla-resizable-group>
    <empty-tortilla-resizable-panel default-size="50" min-size="20" max-size="70">Left</empty-tortilla-resizable-panel>
    <empty-tortilla-resizable-handle></empty-tortilla-resizable-handle>
    <empty-tortilla-resizable-panel default-size="50" min-size="20">Right</empty-tortilla-resizable-panel>
  </empty-tortilla-resizable-group>
`;

const DISABLED_HANDLE = `
  ${BASE_STYLES}
  <empty-tortilla-resizable-group>
    <empty-tortilla-resizable-panel default-size="50">Left</empty-tortilla-resizable-panel>
    <empty-tortilla-resizable-handle disabled></empty-tortilla-resizable-handle>
    <empty-tortilla-resizable-panel>Right</empty-tortilla-resizable-panel>
  </empty-tortilla-resizable-group>
`;

test.describe('empty-tortilla-resizable-panel', () => {
  // ── Rendering ──────────────────────────────────────────────────────────

  test('renders group root with data-orientation="horizontal"', async ({ page }) => {
    await setContent(page, BASIC);
    await expect(
      page.locator(
        'empty-tortilla-resizable-group > [data-empty-tortilla-component-name="resizable-group"]',
      ),
    ).toHaveAttribute('data-orientation', 'horizontal');
  });

  test('renders group root with data-orientation="vertical"', async ({ page }) => {
    await setContent(page, VERTICAL);
    await expect(
      page.locator(
        'empty-tortilla-resizable-group > [data-empty-tortilla-component-name="resizable-group"]',
      ),
    ).toHaveAttribute('data-orientation', 'vertical');
  });

  test('handle has role="separator"', async ({ page }) => {
    await setContent(page, BASIC);
    await expect(
      page.locator(
        'empty-tortilla-resizable-handle [data-empty-tortilla-component-name="resizable-handle"]',
      ),
    ).toHaveAttribute('role', 'separator');
  });

  test('handle has aria-label="Resize"', async ({ page }) => {
    await setContent(page, BASIC);
    await expect(
      page.locator(
        'empty-tortilla-resizable-handle [data-empty-tortilla-component-name="resizable-handle"]',
      ),
    ).toHaveAttribute('aria-label', 'Resize');
  });

  test('handle has aria-valuemin, aria-valuemax', async ({ page }) => {
    await setContent(page, BASIC);
    const handle = page.locator(
      'empty-tortilla-resizable-handle [data-empty-tortilla-component-name="resizable-handle"]',
    );
    await expect(handle).toHaveAttribute('aria-valuemin', '0');
    await expect(handle).toHaveAttribute('aria-valuemax', '100');
  });

  // ── Initial layout ─────────────────────────────────────────────────────

  test('panels receive flex-basis matching defaultSize', async ({ page }) => {
    await setContent(page, BASIC);
    const panels = page.locator('empty-tortilla-resizable-panel');
    await expect(panels.nth(0)).toHaveCSS('flex-basis', /^[0-9]+(\.[0-9]+)?(%|px)$/);
    const basis = await panels.nth(0).evaluate((el) => (el as HTMLElement).style.flexBasis);
    expect(basis).toBe('30%');
  });

  test('a defaultSize set as a property (a framework binding, no attribute) sizes the panel', async ({
    page,
  }) => {
    await setContent(page, `${BASE_STYLES}<div id="host"></div>`);
    await page.evaluate(() => {
      // As a lit property binding or a framework does: properties, never attributes.
      const group = document.createElement('empty-tortilla-resizable-group');
      const a = document.createElement('empty-tortilla-resizable-panel') as HTMLElement & {
        defaultSize: number;
      };
      const handle = document.createElement('empty-tortilla-resizable-handle');
      const b = document.createElement('empty-tortilla-resizable-panel');
      a.defaultSize = 30;
      a.textContent = 'Sidebar';
      b.textContent = 'Main';
      group.append(a, handle, b);
      document.getElementById('host')!.appendChild(group);
    });
    const panels = page.locator('empty-tortilla-resizable-panel');
    await expect(panels.nth(0)).not.toHaveAttribute('default-size', /.*/);
    await expect
      .poll(() => panels.nth(0).evaluate((el) => (el as HTMLElement).style.flexBasis))
      .toBe('30%');
    expect(await panels.nth(1).evaluate((el) => (el as HTMLElement).style.flexBasis)).toBe('70%');
    await expect(
      page.locator(
        'empty-tortilla-resizable-handle [data-empty-tortilla-component-name="resizable-handle"]',
      ),
    ).toHaveAttribute('aria-valuenow', '30');
  });

  test('handle aria-valuenow matches left panel size after init', async ({ page }) => {
    await setContent(page, BASIC);
    await expect(
      page.locator(
        'empty-tortilla-resizable-handle [data-empty-tortilla-component-name="resizable-handle"]',
      ),
    ).toHaveAttribute('aria-valuenow', '30');
  });

  test('three-panel layout distributes remaining size to third panel', async ({ page }) => {
    await setContent(page, THREE_PANELS);
    const panels = page.locator('empty-tortilla-resizable-panel');
    const basis2 = await panels.nth(2).evaluate((el) => (el as HTMLElement).style.flexBasis);
    expect(basis2).toBe('25%');
  });

  // ── Keyboard resize ────────────────────────────────────────────────────

  test('ArrowRight on handle increases left panel', async ({ page }) => {
    await setContent(page, BASIC);
    const handle = page.locator(
      'empty-tortilla-resizable-handle [data-empty-tortilla-component-name="resizable-handle"]',
    );
    await handle.focus();
    await expect(handle).toBeFocused();
    await page.keyboard.press('ArrowRight');
    const basis = await page
      .locator('empty-tortilla-resizable-panel')
      .nth(0)
      .evaluate((el) => (el as HTMLElement).style.flexBasis);
    expect(basis).toBe('31%');
  });

  test('ArrowLeft on handle decreases left panel', async ({ page }) => {
    await setContent(page, BASIC);
    const handle = page.locator(
      'empty-tortilla-resizable-handle [data-empty-tortilla-component-name="resizable-handle"]',
    );
    await handle.focus();
    await expect(handle).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    const basis = await page
      .locator('empty-tortilla-resizable-panel')
      .nth(0)
      .evaluate((el) => (el as HTMLElement).style.flexBasis);
    expect(basis).toBe('29%');
  });

  test('Shift+ArrowRight steps by 10%', async ({ page }) => {
    await setContent(page, BASIC);
    const handle = page.locator(
      'empty-tortilla-resizable-handle [data-empty-tortilla-component-name="resizable-handle"]',
    );
    await handle.focus();
    await expect(handle).toBeFocused();
    await page.keyboard.press('Shift+ArrowRight');
    const basis = await page
      .locator('empty-tortilla-resizable-panel')
      .nth(0)
      .evaluate((el) => (el as HTMLElement).style.flexBasis);
    expect(basis).toBe('40%');
  });

  test('Home collapses left panel to minSize', async ({ page }) => {
    await setContent(page, WITH_CONSTRAINTS);
    const handle = page.locator(
      'empty-tortilla-resizable-handle [data-empty-tortilla-component-name="resizable-handle"]',
    );
    await handle.focus();
    await expect(handle).toBeFocused();
    await page.keyboard.press('Home');
    const basis = await page
      .locator('empty-tortilla-resizable-panel')
      .nth(0)
      .evaluate((el) => (el as HTMLElement).style.flexBasis);
    expect(basis).toBe('20%');
  });

  test('End expands left panel to maxSize', async ({ page }) => {
    await setContent(page, WITH_CONSTRAINTS);
    const handle = page.locator(
      'empty-tortilla-resizable-handle [data-empty-tortilla-component-name="resizable-handle"]',
    );
    await handle.focus();
    await expect(handle).toBeFocused();
    await page.keyboard.press('End');
    const basis = await page
      .locator('empty-tortilla-resizable-panel')
      .nth(0)
      .evaluate((el) => (el as HTMLElement).style.flexBasis);
    expect(basis).toBe('70%');
  });

  test('keyboard emits emptyTortillaResizableGroupChange', async ({ page }) => {
    await setContent(page, BASIC);
    const getEvents = await spyOnEvent(page, 'emptyTortillaResizableGroupChange');
    const handle = page.locator(
      'empty-tortilla-resizable-handle [data-empty-tortilla-component-name="resizable-handle"]',
    );
    await handle.focus();
    await expect(handle).toBeFocused();
    await page.keyboard.press('ArrowRight');
    const events = await getEvents();
    expect(events).toHaveLength(1);
  });

  // ── Disabled handle ────────────────────────────────────────────────────

  test('disabled handle has aria-disabled="true"', async ({ page }) => {
    await setContent(page, DISABLED_HANDLE);
    await expect(
      page.locator(
        'empty-tortilla-resizable-handle [data-empty-tortilla-component-name="resizable-handle"]',
      ),
    ).toHaveAttribute('aria-disabled', 'true');
  });

  test('disabled handle is not focusable', async ({ page }) => {
    await setContent(page, DISABLED_HANDLE);
    await expect(
      page.locator(
        'empty-tortilla-resizable-handle [data-empty-tortilla-component-name="resizable-handle"]',
      ),
    ).toHaveAttribute('tabindex', '-1');
  });

  test('disabled handle does not resize on keyboard', async ({ page }) => {
    await setContent(page, DISABLED_HANDLE);
    await page.evaluate(() => {
      const handle = document.querySelector(
        'empty-tortilla-resizable-handle [data-empty-tortilla-component-name="resizable-handle"]',
      )!;
      handle.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    });
    const basis = await page
      .locator('empty-tortilla-resizable-panel')
      .nth(0)
      .evaluate((el) => (el as HTMLElement).style.flexBasis);
    expect(basis).toBe('50%');
  });

  // ── Drag to resize ─────────────────────────────────────────────────────

  test('dragging handle resizes panels', async ({ page }) => {
    await setContent(page, BASIC);
    const handle = page.locator('empty-tortilla-resizable-handle');
    const box = await handle.boundingBox();
    if (!box) throw new Error('No bounding box for handle');

    const startX = box.x + box.width / 2;
    const y = box.y + box.height / 2;

    await page.mouse.move(startX, y);
    await page.mouse.down();
    await page.mouse.move(startX + 60, y);
    await page.mouse.up();

    const basis = await page
      .locator('empty-tortilla-resizable-panel')
      .nth(0)
      .evaluate((el) => (el as HTMLElement).style.flexBasis);
    // Started at 30%, moved 60px / 600px = 10% → should be ~40%
    expect(parseFloat(basis)).toBeGreaterThan(35);
  });

  test('the separator has data-state="dragging" only while dragged', async ({ page }) => {
    await setContent(page, BASIC);
    const handle = page.locator('empty-tortilla-resizable-handle');
    const sep = handle.locator('[data-empty-tortilla-component-name="resizable-handle"]');
    const box = (await handle.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 30, box.y + box.height / 2, { steps: 3 });
    await expect(sep).toHaveAttribute('data-state', 'dragging');
    await page.mouse.up();
    await expect(sep).toHaveAttribute('data-state', 'default');
  });

  test('drag respects maxSize constraint', async ({ page }) => {
    await setContent(page, WITH_CONSTRAINTS);
    const handle = page.locator('empty-tortilla-resizable-handle');
    const box = await handle.boundingBox();
    if (!box) throw new Error('No bounding box for handle');

    const startX = box.x + box.width / 2;
    const y = box.y + box.height / 2;

    // Drag way past maxSize=70
    await page.mouse.move(startX, y);
    await page.mouse.down();
    await page.mouse.move(startX + 400, y);
    await page.mouse.up();

    const basis = await page
      .locator('empty-tortilla-resizable-panel')
      .nth(0)
      .evaluate((el) => (el as HTMLElement).style.flexBasis);
    expect(parseFloat(basis)).toBeLessThanOrEqual(70);
  });

  test('drag emits emptyTortillaResizableGroupChange on pointer up', async ({ page }) => {
    await setContent(page, BASIC);
    const getEvents = await spyOnEvent(page, 'emptyTortillaResizableGroupChange');
    const handle = page.locator('empty-tortilla-resizable-handle');
    const box = await handle.boundingBox();
    if (!box) throw new Error('No bounding box for handle');

    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 30, box.y + box.height / 2);
    await page.mouse.up();

    const events = await getEvents();
    expect(events).toHaveLength(1);
  });

  // ── Vertical layout ────────────────────────────────────────────────────

  test('vertical handle has data-orientation="vertical"', async ({ page }) => {
    await setContent(page, VERTICAL);
    await expect(
      page.locator(
        'empty-tortilla-resizable-handle [data-empty-tortilla-component-name="resizable-handle"]',
      ),
    ).toHaveAttribute('data-orientation', 'vertical');
  });

  test('vertical ArrowDown increases top panel', async ({ page }) => {
    await setContent(page, VERTICAL);
    const handle = page.locator(
      'empty-tortilla-resizable-handle [data-empty-tortilla-component-name="resizable-handle"]',
    );
    await handle.focus();
    await expect(handle).toBeFocused();
    await page.keyboard.press('ArrowDown');
    const basis = await page
      .locator('empty-tortilla-resizable-panel')
      .nth(0)
      .evaluate((el) => (el as HTMLElement).style.flexBasis);
    expect(basis).toBe('41%');
  });

  test('vertical ArrowUp shrinks the top panel; the inline arrows do nothing', async ({ page }) => {
    await setContent(page, VERTICAL);
    const handle = page.locator(
      'empty-tortilla-resizable-handle [data-empty-tortilla-component-name="resizable-handle"]',
    );
    const top = page.locator('empty-tortilla-resizable-panel').nth(0);
    await handle.focus();
    await expect(handle).toBeFocused();
    await page.keyboard.press('ArrowUp');
    await expect(top).toHaveCSS('flex-basis', '39%');
    await expect(handle).toHaveAttribute('aria-valuenow', '39');
    // A vertical separator moves on the block axis only.
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowRight');
    await expect(handle).toHaveAttribute('aria-valuenow', '39');
  });

  // ── Accessibility ──────────────────────────────────────────────────────

  test('axe audit passes — horizontal', async ({ page }) => {
    await setContent(page, BASIC);
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — vertical', async ({ page }) => {
    await setContent(page, VERTICAL);
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — three panels', async ({ page }) => {
    await setContent(page, THREE_PANELS);
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — disabled handle', async ({ page }) => {
    await setContent(page, DISABLED_HANDLE);
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  // ── Visual snapshots ───────────────────────────────────────────────────

  test('visual: resizable-panel-horizontal', async ({ page }) => {
    await setContent(page, BASIC);
    await expect(page).toHaveScreenshot('resizable-panel-horizontal.png');
  });

  test('visual: resizable-panel-vertical', async ({ page }) => {
    await setContent(page, VERTICAL);
    await expect(page).toHaveScreenshot('resizable-panel-vertical.png');
  });

  test('visual: resizable-panel-three', async ({ page }) => {
    await setContent(page, THREE_PANELS);
    await expect(page).toHaveScreenshot('resizable-panel-three.png');
  });

  test('visual: resizable-panel-disabled', async ({ page }) => {
    await setContent(page, DISABLED_HANDLE);
    await expect(page).toHaveScreenshot('resizable-panel-disabled.png');
  });

  // ── collapsible panels ───────────────────────────────────────────────────

  test.describe('collapsible panels', () => {
    const COLLAPSIBLE = `
      ${BASE_STYLES}
      <empty-tortilla-resizable-group>
        <empty-tortilla-resizable-panel default-size="30" min-size="20" collapsible collapsed-size="5">Sidebar</empty-tortilla-resizable-panel>
        <empty-tortilla-resizable-handle></empty-tortilla-resizable-handle>
        <empty-tortilla-resizable-panel>Main</empty-tortilla-resizable-panel>
      </empty-tortilla-resizable-group>
    `;

    test('dragging past halfway below minSize snaps the panel shut', async ({ page }) => {
      await setContent(page, COLLAPSIBLE);
      const sidebar = page.locator('empty-tortilla-resizable-panel').first();
      const getEvents = await spyOnEvent(page, 'emptyTortillaResizableGroupCollapseChange');
      const box = (await page.locator('empty-tortilla-resizable-handle').boundingBox())!;
      const y = box.y + box.height / 2;
      await page.mouse.move(box.x + box.width / 2, y);
      await page.mouse.down();
      // 600 px wide: 30 % → 10 % is below the 12.5 % halfway line.
      await page.mouse.move(box.x + box.width / 2 - 120, y, { steps: 6 });
      await page.mouse.up();
      await expect(sidebar).toHaveAttribute('data-state', 'collapsed');
      expect(await getEvents()).toEqual([{ index: 0, collapsed: true }]);
      const width = await sidebar.evaluate((el) => el.getBoundingClientRect().width);
      expect(Math.round(width)).toBe(30);
    });

    test('Enter on the handle collapses and restores the panel', async ({ page }) => {
      await setContent(page, COLLAPSIBLE);
      const sidebar = page.locator('empty-tortilla-resizable-panel').first();
      await page.locator('[role="separator"]').focus();
      await page.keyboard.press('Enter');
      await expect(sidebar).toHaveAttribute('data-state', 'collapsed');
      await page.keyboard.press('Enter');
      await expect(sidebar).toHaveAttribute('data-state', 'expanded');
      await expect(page.locator('[role="separator"]')).toHaveAttribute('aria-valuenow', '30');
    });

    test('double-clicking the handle resets the sizes', async ({ page }) => {
      await setContent(page, COLLAPSIBLE);
      const separator = page.locator('[role="separator"]');
      await separator.focus();
      await page.keyboard.press('Shift+ArrowRight');
      await expect(separator).toHaveAttribute('aria-valuenow', '40');
      await separator.dblclick();
      await expect(separator).toHaveAttribute('aria-valuenow', '30');
    });

    test('a panel collapsed to 0 % is inert, and focus inside moves to its handle', async ({
      page,
    }) => {
      await setContent(
        page,
        COLLAPSIBLE.replace(
          'collapsed-size="5">Sidebar',
          'collapsed-size="0"><a href="#x">Sidebar link</a>',
        ),
      );
      const sidebar = page.locator('empty-tortilla-resizable-panel').first();
      await page.locator('a[href="#x"]').focus();
      await page.evaluate(() =>
        (document.querySelector('empty-tortilla-resizable-group') as any).collapse(0),
      );
      await expect(sidebar).toHaveAttribute('inert', '');
      await expect(page.locator('[role="separator"]')).toBeFocused();
      // Tab from the handle skips the hidden link.
      await page.keyboard.press('Shift+Tab');
      await expect(page.locator('a[href="#x"]')).not.toBeFocused();
      await page.locator('[role="separator"]').focus();
      await page.keyboard.press('Enter');
      await expect(sidebar).not.toHaveAttribute('inert', /.*/);
    });

    test('passes axe with a collapsed panel', async ({ page }) => {
      await setContent(page, COLLAPSIBLE);
      await page.locator('[role="separator"]').focus();
      await page.keyboard.press('Enter');
      expect((await runAxe(page)).violations).toEqual([]);
    });
  });
});

test.describe('empty-tortilla-resizable-group in RTL', () => {
  const RTL = `
    ${BASE_STYLES}
    <div dir="rtl">
      <empty-tortilla-resizable-group>
        <empty-tortilla-resizable-panel default-size="30">Sidebar</empty-tortilla-resizable-panel>
        <empty-tortilla-resizable-handle></empty-tortilla-resizable-handle>
        <empty-tortilla-resizable-panel>Main</empty-tortilla-resizable-panel>
      </empty-tortilla-resizable-group>
    </div>
  `;

  test('a pointer drag moves the handle with the pointer, as the arrow keys do', async ({
    page,
  }) => {
    await setContent(page, RTL);
    const handle = page.locator('empty-tortilla-resizable-handle');
    const before = (await handle.boundingBox())!;
    const y = before.y + before.height / 2;
    await page.mouse.move(before.x + before.width / 2, y);
    await page.mouse.down();
    await page.mouse.move(before.x + before.width / 2 + 60, y, { steps: 4 });
    await page.mouse.up();
    const after = (await handle.boundingBox())!;
    // The first panel sits on the right in RTL: dragging right shrinks it.
    expect(after.x - before.x).toBeGreaterThan(55);
    expect(after.x - before.x).toBeLessThan(65);
    const basis = await page
      .locator('empty-tortilla-resizable-panel')
      .nth(0)
      .evaluate((el) => parseFloat((el as HTMLElement).style.flexBasis));
    expect(basis).toBeCloseTo(20, 0);
  });
});

// Real touch, through the engine's protocol: the browser's own pan decision runs, which synthetic events skip.
test.describe('empty-tortilla-resizable-group touch', { tag: '@mobile' }, () => {
  test.skip(({ browserName }) => !hasTouchInput(browserName), NO_TOUCH_INPUT);
  test.use(TOUCH_CONTEXT);

  // A handle a finger can hold, 16 px thick. The drags below pass `follows`: the handle travels
  // with the finger, and 4 px would leave no room for it to trail by a pixel
  // (WEBKIT_TOUCH_HIT_TESTS).
  const PHONE = `<style>
    empty-tortilla-resizable-group { width: 400px; height: 300px; }
    empty-tortilla-resizable-handle { width: 16px; }
    empty-tortilla-resizable-handle[data-orientation="vertical"] { width: 100%; height: 16px; }
  </style>`;
  const TALL = `<div style="height: 3000px"></div>`;

  const centre = async (page: import('@playwright/test').Page) => {
    const box = (await page.locator('empty-tortilla-resizable-handle').boundingBox())!;
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  };
  const firstBasis = (page: import('@playwright/test').Page) =>
    page
      .locator('empty-tortilla-resizable-panel')
      .nth(0)
      .evaluate((el) => parseFloat((el as HTMLElement).style.flexBasis));

  test('a horizontal touch drag on the handle follows the finger to the end', async ({ page }) => {
    await setContent(page, `${BASIC}${PHONE}${TALL}`);
    const events = await recordPointerEvents(page, 'empty-tortilla-resizable-handle');
    const at = await centre(page);
    await touchDrag(page, at, { x: at.x + 100, y: at.y }, { follows: true });
    expect((await events()).pointercancel).toBeUndefined();
    // 30 % + 100 px of 400 px.
    expect(await firstBasis(page)).toBeCloseTo(55, 0);
  });

  test('a vertical touch drag on a vertical group handle follows the finger', async ({ page }) => {
    await setContent(page, `${VERTICAL}${PHONE}${TALL}`);
    const events = await recordPointerEvents(page, 'empty-tortilla-resizable-handle');
    const at = await centre(page);
    await touchDrag(page, at, { x: at.x, y: at.y + 90 }, { follows: true });
    expect((await events()).pointercancel).toBeUndefined();
    // 40 % + 90 px of 300 px.
    expect(await firstBasis(page)).toBeCloseTo(70, 0);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
  });

  test('a swipe across the handle axis still scrolls the page', async ({ page }) => {
    test.skip(isWebKit(page), WEBKIT_NO_PAN);
    await setContent(page, `${BASIC}${PHONE}${TALL}`);
    const at = await centre(page);
    await touchDrag(page, at, { x: at.x, y: at.y - 200 });
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(100);
    expect(await firstBasis(page)).toBeCloseTo(30, 0);
  });
});

test.describe('empty-tortilla-resizable-group after a DOM move', () => {
  test('keyboard and pointer resizing still work after the group is moved', async ({ page }) => {
    await setContent(page, BASIC);
    await moveElement(page, 'empty-tortilla-resizable-group');
    const handle = page.locator(
      'empty-tortilla-resizable-handle [data-empty-tortilla-component-name="resizable-handle"]',
    );
    const first = page.locator('empty-tortilla-resizable-panel').nth(0);
    await handle.focus();
    await page.keyboard.press('ArrowRight');
    expect(await first.evaluate((el) => (el as HTMLElement).style.flexBasis)).toBe('31%');
    const box = (await handle.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 60, box.y + box.height / 2, { steps: 4 });
    await page.mouse.up();
    await expect
      .poll(async () =>
        parseFloat(await first.evaluate((el) => (el as HTMLElement).style.flexBasis)),
      )
      .toBeGreaterThan(35);
  });

  test('the user’s sizes and collapsed panel survive the move, with no event', async ({ page }) => {
    await setContent(
      page,
      `${BASE_STYLES}
      <empty-tortilla-resizable-group>
        <empty-tortilla-resizable-panel default-size="30" min-size="20" collapsible collapsed-size="5">A</empty-tortilla-resizable-panel>
        <empty-tortilla-resizable-handle></empty-tortilla-resizable-handle>
        <empty-tortilla-resizable-panel>B</empty-tortilla-resizable-panel>
        <empty-tortilla-resizable-handle></empty-tortilla-resizable-handle>
        <empty-tortilla-resizable-panel>C</empty-tortilla-resizable-panel>
      </empty-tortilla-resizable-group>`,
    );
    const handles = page.locator('[role="separator"]');
    await handles.nth(1).focus();
    await page.keyboard.press('Shift+ArrowRight');
    await handles.nth(0).focus();
    await page.keyboard.press('Enter');
    const bases = () =>
      page.evaluate(() =>
        Array.from(document.querySelectorAll('empty-tortilla-resizable-panel')).map(
          (p) => (p as HTMLElement).style.flexBasis,
        ),
      );
    const before = await bases();
    const changes = await spyOnEvent(page, 'emptyTortillaResizableGroupChange');
    await moveElement(page, 'empty-tortilla-resizable-group');
    expect(await bases()).toEqual(before);
    await expect(page.locator('empty-tortilla-resizable-panel').first()).toHaveAttribute(
      'data-state',
      'collapsed',
    );
    expect(await changes()).toEqual([]);
  });
});

test.describe('empty-tortilla-resizable-group later changes', () => {
  const bases = (page: import('@playwright/test').Page) =>
    page.evaluate(() =>
      Array.from(document.querySelectorAll('empty-tortilla-resizable-panel')).map((p) =>
        parseFloat((p as HTMLElement).style.flexBasis),
      ),
    );

  test('an orientation change re-orients the separator', async ({ page }) => {
    await setContent(page, BASIC);
    const sep = page.locator(
      'empty-tortilla-resizable-handle [data-empty-tortilla-component-name="resizable-handle"]',
    );
    await expect(sep).toHaveAttribute('aria-orientation', 'vertical');
    await page.evaluate(() => {
      (document.querySelector('empty-tortilla-resizable-group') as any).orientation = 'vertical';
    });
    await expect(sep).toHaveAttribute('aria-orientation', 'horizontal');
    await expect(page.locator('empty-tortilla-resizable-handle')).toHaveAttribute(
      'data-orientation',
      'vertical',
    );
  });

  test('removing the last panel and its handle re-fills the group', async ({ page }) => {
    await setContent(page, THREE_PANELS);
    await page.evaluate(() => {
      document.querySelectorAll('empty-tortilla-resizable-handle')[1].remove();
      const panels = document.querySelectorAll('empty-tortilla-resizable-panel');
      panels[panels.length - 1].remove();
    });
    await expect.poll(async () => (await bases(page)).reduce((a, b) => a + b, 0)).toBeCloseTo(100);
  });

  test('a handle and panel appended to the group land after the existing panels', async ({
    page,
  }) => {
    await setContent(page, BASIC);
    await page.evaluate(() => {
      const group = document.querySelector('empty-tortilla-resizable-group')!;
      const handle = document.createElement('empty-tortilla-resizable-handle');
      const panel = document.createElement('empty-tortilla-resizable-panel');
      panel.id = 'late';
      panel.textContent = 'Late';
      group.append(handle, panel);
    });
    await expect
      .poll(() =>
        page.evaluate(() => {
          const box = document.querySelector(
            '[data-empty-tortilla-component-name="resizable-group"]',
          )!;
          return Array.from(box.children).map((c) => (c.id === 'late' ? 'late' : c.localName));
        }),
      )
      .toEqual([
        'empty-tortilla-resizable-panel',
        'empty-tortilla-resizable-handle',
        'empty-tortilla-resizable-panel',
        'empty-tortilla-resizable-handle',
        'late',
      ]);
    await expect.poll(async () => (await bases(page)).reduce((a, b) => a + b, 0)).toBeCloseTo(100);
    // The new handle works.
    const sep = page.locator('[data-empty-tortilla-component-name="resizable-handle"]').nth(1);
    const before = (await bases(page))[1];
    await sep.focus();
    await page.keyboard.press('ArrowRight');
    await expect.poll(async () => (await bases(page))[1]).toBeCloseTo(before + 1);
  });

  test('a right-button drag does not resize', async ({ page }) => {
    await setContent(page, BASIC);
    const box = (await page.locator('empty-tortilla-resizable-handle').boundingBox())!;
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down({ button: 'right' });
    await page.mouse.move(x + 80, y, { steps: 4 });
    await page.mouse.up({ button: 'right' });
    expect((await bases(page))[0]).toBe(30);
  });
});

test.describe('empty-tortilla-resizable-group multi-touch', { tag: '@mobile' }, () => {
  test.skip(({ browserName }) => !hasTouchInput(browserName), NO_TOUCH_INPUT);
  test.use(TOUCH_CONTEXT);

  test('a second finger on another handle does not hijack the running drag', async ({ page }) => {
    await setContent(
      page,
      `${THREE_PANELS}<style>
        empty-tortilla-resizable-group { width: 400px; }
        empty-tortilla-resizable-handle { width: 16px; }
      </style>`,
    );
    const handles = page.locator('empty-tortilla-resizable-handle');
    const centre = async (i: number) => {
      const b = (await handles.nth(i).boundingBox())!;
      return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
    };
    const h0 = await centre(0);
    const h1 = await centre(1);
    const sizes = () =>
      page.evaluate(() =>
        Array.from(document.querySelectorAll('empty-tortilla-resizable-panel')).map((p) =>
          parseFloat((p as HTMLElement).style.flexBasis),
        ),
      );
    const touch = await touchInput(page);
    // The first finger goes 2 px a move, two frames apart, so its handle keeps up and stays
    // under it (WEBKIT_TOUCH_HIT_TESTS); `second` is the other finger once it is down.
    const drag = async (fromDx: number, toDx: number, second: TouchPoint[] = []) => {
      for (let dx = fromDx + 2; dx <= toDx; dx += 2) {
        await touch.set([{ x: h0.x + dx, y: h0.y, id: 1 }, ...second]);
        await afterFrames(page, 2);
      }
    };
    await touch.set([{ ...h0, id: 1 }]);
    await drag(0, 10);
    await touch.set([
      { x: h0.x + 10, y: h0.y, id: 1 },
      { ...h1, id: 2 },
    ]);
    await drag(10, 20, [{ ...h1, id: 2 }]);
    await touch.release();
    const [a, b, c] = await sizes();
    // Finger 1 moved h0 by 20px of 400px (+5 %); the second finger changed nothing.
    expect(a).toBeCloseTo(30, 0);
    expect(b).toBeCloseTo(45, 0);
    expect(c).toBeCloseTo(25, 0);
  });
});
