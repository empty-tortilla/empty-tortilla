import { test, expect } from '@playwright/test';

const COMPONENTS = [
  'icon',
  'badge',
  'progress',
  'breadcrumb',
  'alert',
  'toast-provider',
  'toast',
  'button',
  'text-field',
  'number-field',
  'checkbox',
  'checkbox-group',
  'radio-group',
  'select',
  'slider',
  'switch',
  'calendar',
  'date-picker',
  'time-picker',
  'date-time-picker',
  'combobox',
  'accordion',
  'tabs',
  'pagination',
  'dialog',
  'alert-dialog',
  'sheet',
  'dropdown-menu',
  'context-menu',
  'popover',
  'tooltip',
  'avatar',
  'skeleton',
  'separator',
  'collapsible',
  'aspect-ratio',
  'tag-input',
  'command-palette',
  'stepper',
  'navigation-menu',
  'scroll-area',
  'rating',
  'input-otp',
  'menubar',
  'card',
  'spinner',
  'textarea',
  'text',
  'image',
  'link',
  'chip',
  'listbox',
  'timeline',
  'kbd',
  'label',
  'field',
  'fieldset',
  'empty-state',
  'avatar-group',
  'button-group',
  'input-group',
  'password-input',
  'editable',
  'autocomplete',
  'copy-button',
  'fab',
  'affix',
  'marquee',
  'transfer',
  'cascader',
  'figure',
  'tour',
  'statistic',
  'mark',
  'status',
  'meter',
  'bleed',
  'mention',
  'watermark',
  'input-mask',
  'spoiler',
  'background-image',
  'descriptions',
  'split-button',
  'popconfirm',
  'code-block',
  'action-bar',
  'table-of-contents',
  'reorder',
  'block-ui',
  'infinite-scroll',
  'form',
  'signature-pad',
  'rich-text',
  'sidebar',
  'toolbar',
  'scheduler',
  'pull-to-refresh',
  'skip-nav',
  'focus-trap',
  'timer',
  'stopwatch',
  'relative-time',
  'chat-scroller',
  'chat-composer',
  'rolling-number',
  'knob',
  'masonry',
  'overflow-list',
  'floating-panel',
  'image-cropper',
];

test('Vue smoke: page loads without errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(err.message));

  await page.goto('/');
  await expect(page.locator('[data-testid="smoke-root"]')).toBeVisible();
  expect(errors).toHaveLength(0);
});

test('Vue smoke: all 111 components render', async ({ page }) => {
  await page.goto('/');
  for (const name of COMPONENTS) {
    await expect(page.locator(`[data-testid="ct-${name}"]`)).toBeAttached();
  }
});

test('Vue smoke: Icon draws the registered star', async ({ page }) => {
  await page.goto('/');
  const icon = page.locator('[data-testid="ct-icon"] svg[data-state="ready"]');
  await expect(icon).toBeAttached();
  await expect(icon.locator('path')).not.toHaveCount(0);
});

test('Vue smoke: Button click increments counter', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('[data-testid="click-count"]')).toHaveText('0');
  await page.locator('[data-testid="ct-button"] button').click();
  await expect(page.locator('[data-testid="click-count"]')).toHaveText('1');
});

test('Vue smoke: v-model on TextField updates ref', async ({ page }) => {
  await page.goto('/');
  const input = page.locator('[data-testid="ct-text-field"] input');
  await input.fill('hello');
  await input.blur();
  await expect(page.locator('[data-testid="text-value"]')).toHaveText('hello');
});

test('Vue smoke: v-model on Checkbox updates ref', async ({ page }) => {
  await page.goto('/');
  await page.locator('[data-testid="ct-checkbox"] input').click();
  await expect(page.locator('[data-testid="checked-value"]')).toHaveText('true');
});

test('Vue smoke: v-model on Switch updates ref', async ({ page }) => {
  await page.goto('/');
  await page.locator('[data-testid="ct-switch"] button').click();
  await expect(page.locator('[data-testid="switch-value"]')).toHaveText('true');
});

test('Vue smoke: v-model on Select updates ref', async ({ page }) => {
  await page.goto('/');
  await page.locator('[data-testid="ct-select"] select').selectOption('b');
  await expect(page.locator('[data-testid="select-value"]')).toHaveText('b');
});

test('Vue smoke: v-model on CheckboxGroup updates ref', async ({ page }) => {
  await page.goto('/');
  await page
    .locator('[data-testid="ct-checkbox-group"] empty-tortilla-checkbox')
    .nth(1)
    .locator('input')
    .click();
  await expect(page.locator('[data-testid="group-value"]')).toHaveText('two');
});

test('Vue smoke: v-model on Toggle updates ref', async ({ page }) => {
  await page.goto('/');
  await page.locator('[data-testid="ct-toggle"] button').click();
  await expect(page.locator('[data-testid="pressed-value"]')).toHaveText('true');
});

test('Vue smoke: CommandPalette opens via trigger click', async ({ page }) => {
  await page.goto('/');
  await page.locator('[data-testid="palette-trigger"]').click();
  await expect(
    page.locator('[data-testid="ct-command-palette"] [data-part="overlay"][data-state="open"]'),
  ).toBeAttached();
});

test('Vue smoke: Stepper renders step buttons', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('[data-testid="ct-stepper"] button[data-part="item"]')).toHaveCount(3);
});

test('Vue smoke: Listbox click selects an option', async ({ page }) => {
  await page.goto('/');
  await page
    .locator('[data-testid="ct-listbox"] [data-empty-tortilla-component-name="listbox-option"]')
    .nth(1)
    .click();
  await expect(
    page
      .locator('[data-testid="ct-listbox"] [data-empty-tortilla-component-name="listbox-option"]')
      .nth(1),
  ).toHaveAttribute('aria-selected', 'true');
});

test('Vue smoke: Timeline click selects an item', async ({ page }) => {
  await page.goto('/');
  await page.locator('[data-testid="ct-timeline"] [data-part="item"]').nth(1).click();
  await expect(
    page.locator('[data-testid="ct-timeline"] [data-part="item"]').nth(1),
  ).toHaveAttribute('aria-current', 'true');
});

test('Vue smoke: NavigationMenu renders trigger buttons', async ({ page }) => {
  await page.goto('/');
  await expect(
    page.locator('[data-testid="ct-navigation-menu"] button[data-part="trigger"]'),
  ).toHaveCount(2);
});

test('Vue smoke: Menubar trigger opens panel', async ({ page }) => {
  await page.goto('/');
  await page
    .locator('[data-testid="ct-menubar"] button[data-part="trigger-button"]')
    .first()
    .click();
  await expect(
    page.locator('[data-testid="ct-menubar"] [data-part="panel"]:not([hidden])'),
  ).toBeVisible();
});

test('Vue smoke: Dialog opens via event handler', async ({ page }) => {
  await page.goto('/');
  await page.locator('[data-testid="open-dialog"] button').click();
  await expect(
    page.locator('[data-testid="ct-dialog"] [data-part="overlay"][data-state="open"]'),
  ).toBeAttached();
});

test('Vue smoke: AlertDialog opens via trigger and closes via footer button (not overlay click)', async ({
  page,
}) => {
  await page.goto('/');
  await page.locator('[data-testid="open-alert-dialog"] button').click();
  const overlay = page.locator('[data-testid="ct-alert-dialog"] [data-part="overlay"]');
  await expect(overlay).toHaveAttribute('data-state', 'open');
  // No header close (X) button and non-dismissable defaults — the footer's
  // Cancel button is the only way out.
  await page.locator('[data-testid="alert-dialog-cancel"] button').click();
  await expect(overlay).toHaveAttribute('data-state', 'closed');
});

test('Vue smoke: Editable click-to-edit round-trips through real consumer state', async ({
  page,
}) => {
  await page.goto('/');
  const display = page.locator('[data-testid="ct-editable"] [data-part="display"]');
  await display.click();
  const input = page.locator('[data-testid="ct-editable"] [data-part="input"]');
  await input.fill('Q4 Roadmap');
  await input.press('Enter');
  await expect(page.locator('[data-testid="editable-value"]')).toHaveText('Q4 Roadmap');
  await expect(display).toHaveText('Q4 Roadmap');
});

test('Vue smoke: a prop the app does not set is not passed to the element', async ({ page }) => {
  await page.goto('/');
  // The wrappers mark a prop that is not set with a symbol. Passed on, a string prop turns it
  // into the text "Symbol()": `aria-label="Symbol()"` on every button that sets no aria-label.
  const button = page.locator('[data-testid="ct-button"]');
  await expect(button.locator('button')).toBeVisible();
  const leaked = await page.evaluate(() => {
    const found: string[] = [];
    for (const el of Array.from(document.querySelectorAll('*'))) {
      for (const attr of Array.from(el.attributes)) {
        if (attr.value.includes('Symbol(')) found.push(`${el.tagName.toLowerCase()} ${attr.name}`);
      }
      if (!el.tagName.startsWith('EMPTY-TORTILLA-')) continue;
      for (const prop of ['ariaLabel', 'ariaLabelledby', 'ariaDescribedby'] as const) {
        const value = (el as unknown as Record<string, unknown>)[prop];
        if (typeof value === 'symbol' || String(value).includes('Symbol(')) {
          found.push(`${el.tagName.toLowerCase()}.${prop}`);
        }
      }
    }
    return found;
  });
  expect(leaked).toEqual([]);
  await expect(button.locator('button')).not.toHaveAttribute('aria-label');
});

test('Vue smoke: RichText toolbar buttons carry their own names', async ({ page }) => {
  await page.goto('/');
  // A slotted toolbar control is named by the app: the glyph alone ("B") is what a reader says.
  const toolbar = page.locator('[data-testid="ct-rich-text"]').getByRole('toolbar');
  await expect(toolbar.getByRole('button', { name: 'Bold' })).toBeAttached();
  await expect(toolbar.getByRole('button', { name: 'B', exact: true })).toHaveCount(0);
});
