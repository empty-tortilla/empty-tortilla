import type { Locator, Page } from '@playwright/test';
import { test, expect } from '../e2e-fixtures';
import { setContent, axeBuilder } from '../e2e-utils';

/**
 * Reflow sweep (WCAG 1.4.10 Reflow, 2.5.8 Target Size): representative components at a
 * 320 CSS px viewport — the width WCAG equates to 1280 px at 400% zoom. The page must not
 * scroll sideways (a wide table scrolls inside its own region instead), an open overlay must
 * stay inside the viewport, and axe's `target-size` rule (24 px, with its spacing exception)
 * must pass. Tagged `@mobile`, so the phone projects run it too.
 */

const WIDTH = 320;

async function pageOverflow(page: Page) {
  return page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
}

async function expectInViewport(page: Page, el: Locator) {
  await expect(el).toBeVisible();
  const vw = page.viewportSize()!.width;
  await expect
    .poll(async () => {
      const r = (await el.boundingBox())!;
      return r.x >= -1 && r.x + r.width <= vw + 1;
    })
    .toBe(true);
}

async function targetSizeViolations(page: Page) {
  const { violations } = await axeBuilder(page).withRules(['target-size']).analyze();
  return violations.flatMap((v) => v.nodes.map((n) => n.target.join(' ')));
}

const CASES: Array<{
  name: string;
  html: string;
  open?: (page: Page) => Promise<void>;
  overlay?: string;
}> = [
  {
    name: 'data-table (wide content scrolls in its own region)',
    html: `<empty-tortilla-data-table label="Orders"></empty-tortilla-data-table>
      <script>
        const t = document.querySelector('empty-tortilla-data-table');
        t.columns = Array.from({ length: 8 }, (_, i) => ({ key: 'c' + i, header: 'Column ' + i }));
        t.data = [Object.fromEntries(Array.from({ length: 8 }, (_, i) => ['c' + i, 'value ' + i]))];
      </script>`,
  },
  {
    name: 'tabs',
    html: `<empty-tortilla-tabs default-value="general">
      <button slot="tabs" data-tab-id="general">General</button>
      <button slot="tabs" data-tab-id="privacy">Privacy</button>
      <button slot="tabs" data-tab-id="billing">Billing</button>
      <empty-tortilla-tab-panel tab-id="general"><p>General</p></empty-tortilla-tab-panel>
      <empty-tortilla-tab-panel tab-id="privacy"><p>Privacy</p></empty-tortilla-tab-panel>
      <empty-tortilla-tab-panel tab-id="billing"><p>Billing</p></empty-tortilla-tab-panel>
    </empty-tortilla-tabs>`,
  },
  {
    name: 'dropdown-menu (open)',
    html: `<div style="display:flex;justify-content:flex-end">
      <empty-tortilla-dropdown-menu label="Options">
        <empty-tortilla-menu-item value="edit">Edit</empty-tortilla-menu-item>
        <empty-tortilla-menu-item value="duplicate">Duplicate the selected item</empty-tortilla-menu-item>
        <empty-tortilla-menu-item value="delete">Delete</empty-tortilla-menu-item>
      </empty-tortilla-dropdown-menu></div>`,
    open: (page) => page.locator('[data-part="trigger-button"]').click(),
    overlay: '[data-part="panel"]',
  },
  {
    name: 'popover with a side placement (open)',
    html: `<div style="padding: 16px 0 0 120px">
      <empty-tortilla-popover placement="right">
        <button slot="trigger" style="min-width: 24px; min-height: 24px">i</button>
        <div style="width: 256px">Panel content</div>
      </empty-tortilla-popover></div>`,
    open: (page) => page.locator('button[slot="trigger"]').click(),
    overlay: '[data-part="panel"]',
  },
  {
    name: 'date-picker (open)',
    html: `<empty-tortilla-date-picker label="Appointment" value="2026-03-16"></empty-tortilla-date-picker>`,
    open: (page) => page.locator('[data-part="trigger"]').click(),
    overlay: '[data-part="panel"]',
  },
  {
    name: 'dialog (open)',
    html: `<empty-tortilla-dialog heading="Delete file" description="This cannot be undone.">
      <button slot="trigger">Delete</button>
      <p>The file will be removed from every shared folder.</p>
    </empty-tortilla-dialog>`,
    open: (page) => page.locator('button[slot="trigger"]').click(),
    overlay: '[data-part="panel"]',
  },
];

test.describe('reflow at 320 CSS px', { tag: '@mobile' }, () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: WIDTH, height: 640 });
  });

  for (const c of CASES) {
    test(c.name, async ({ page }) => {
      await setContent(page, c.html);
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      if (c.open) {
        await c.open(page);
        await expectInViewport(page, page.locator(c.overlay!).first());
        expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      }
      expect(await targetSizeViolations(page)).toEqual([]);
    });
  }
});
