import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe, moveElement } from '../../../e2e-utils';

test.describe('empty-tortilla-button-group', () => {
  test('renders its outer element with role="group"', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-button-group aria-label="Text alignment">
        <empty-tortilla-button label="Left"></empty-tortilla-button>
        <empty-tortilla-button label="Right"></empty-tortilla-button>
      </empty-tortilla-button-group>`,
    );
    const root = page.locator('[data-empty-tortilla-component-name="button-group"]');
    await expect(root).toBeVisible();
    await expect(root).toHaveAttribute('role', 'group');
    await expect(root).toHaveAttribute('aria-label', 'Text alignment');
  });

  test('disabled disables every child button', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-button-group disabled>
        <empty-tortilla-button label="Left"></empty-tortilla-button>
        <empty-tortilla-button label="Right"></empty-tortilla-button>
      </empty-tortilla-button-group>`,
    );
    const buttons = page.locator('empty-tortilla-button button');
    await expect(buttons).toHaveCount(2);
    await expect(buttons.first()).toBeDisabled();
    await expect(buttons.last()).toBeDisabled();
  });

  test('does not un-disable a button the consumer disabled individually', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-button-group>
        <empty-tortilla-button label="Left" disabled></empty-tortilla-button>
        <empty-tortilla-button label="Right"></empty-tortilla-button>
      </empty-tortilla-button-group>`,
    );
    const buttons = page.locator('empty-tortilla-button button');
    await expect(buttons.first()).toBeDisabled();
    await expect(buttons.last()).toBeEnabled();
  });

  test('dynamically added buttons are disabled when the group is already disabled', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-button-group disabled id="group">
        <empty-tortilla-button label="Left"></empty-tortilla-button>
      </empty-tortilla-button-group>`,
    );
    await page.evaluate(() => {
      const group = document.getElementById('group')!;
      const btn = document.createElement('empty-tortilla-button');
      btn.setAttribute('label', 'Right');
      group.appendChild(btn);
    });
    await expect(page.locator('empty-tortilla-button button').last()).toBeDisabled();
  });

  test('turning disabled off re-enables the buttons it disabled, and only those', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-button-group disabled id="group">
        <empty-tortilla-button label="Left"></empty-tortilla-button>
        <empty-tortilla-button label="Own" disabled></empty-tortilla-button>
      </empty-tortilla-button-group>`,
    );
    const buttons = page.locator('empty-tortilla-button button');
    await expect(buttons.first()).toBeDisabled();
    await page.evaluate(() => {
      (document.getElementById('group') as HTMLElement & { disabled: boolean }).disabled = false;
    });
    await expect(buttons.first()).toBeEnabled();
    // The consumer disabled this one itself: the group leaves it alone.
    await expect(buttons.last()).toBeDisabled();
    await page.evaluate(() => {
      (document.getElementById('group') as HTMLElement & { disabled: boolean }).disabled = true;
    });
    await expect(buttons.first()).toBeDisabled();
  });

  test('axe audit passes', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-button-group aria-label="Text alignment">
        <empty-tortilla-button label="Left"></empty-tortilla-button>
        <empty-tortilla-button label="Center"></empty-tortilla-button>
        <empty-tortilla-button label="Right"></empty-tortilla-button>
      </empty-tortilla-button-group>`,
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — vertical, disabled', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-button-group aria-label="Actions" orientation="vertical" disabled>
        <empty-tortilla-button label="Left"></empty-tortilla-button>
        <empty-tortilla-button label="Right"></empty-tortilla-button>
      </empty-tortilla-button-group>`,
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('visual: button-group-horizontal', async ({ page }) => {
    await setContent(
      page,
      `<style>
        #bg-demo [data-empty-tortilla-component-name="button-group"] { display: inline-flex; }
        #bg-demo button {
          padding: 6px 12px; border: 1px solid #9ca3af; background: white; font: 13px sans-serif;
        }
        #bg-demo empty-tortilla-button:not(:first-child) button { margin-inline-start: -1px; }
        #bg-demo empty-tortilla-button:first-child button { border-radius: 6px 0 0 6px; }
        #bg-demo empty-tortilla-button:last-child button { border-radius: 0 6px 6px 0; }
      </style>
      <empty-tortilla-button-group id="bg-demo" aria-label="Text alignment">
        <empty-tortilla-button label="Left"></empty-tortilla-button>
        <empty-tortilla-button label="Center"></empty-tortilla-button>
        <empty-tortilla-button label="Right"></empty-tortilla-button>
      </empty-tortilla-button-group>`,
    );
    await expect(page).toHaveScreenshot('button-group-horizontal.png');
  });

  test('visual: button-group-disabled', async ({ page }) => {
    await setContent(
      page,
      `<style>
        #bg-disabled-demo [data-empty-tortilla-component-name="button-group"] { display: inline-flex; }
        #bg-disabled-demo button {
          padding: 6px 12px; border: 1px solid #9ca3af; background: white; font: 13px sans-serif;
        }
        #bg-disabled-demo button:disabled { opacity: 0.5; }
        #bg-disabled-demo empty-tortilla-button:not(:first-child) button { margin-inline-start: -1px; }
      </style>
      <empty-tortilla-button-group id="bg-disabled-demo" aria-label="Text alignment" disabled>
        <empty-tortilla-button label="Left"></empty-tortilla-button>
        <empty-tortilla-button label="Right"></empty-tortilla-button>
      </empty-tortilla-button-group>`,
    );
    await expect(page).toHaveScreenshot('button-group-disabled.png');
  });
});

test.describe('empty-tortilla-button-group after a DOM move', () => {
  test('a disabled group still disables a button added after it is moved', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-button-group disabled>
        <empty-tortilla-button label="Left"></empty-tortilla-button>
      </empty-tortilla-button-group>`,
    );
    await moveElement(page, 'empty-tortilla-button-group');
    await page.evaluate(() => {
      const b = document.createElement('empty-tortilla-button');
      b.setAttribute('label', 'Right');
      document.querySelector('empty-tortilla-button-group [role="group"]')!.appendChild(b);
    });
    await expect(page.locator('empty-tortilla-button button')).toHaveCount(2);
    await expect(page.locator('empty-tortilla-button button').last()).toBeDisabled();
  });
});
