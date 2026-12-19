import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe, spyOnEvent } from '../../../e2e-utils';

const SINGLE = `
<empty-tortilla-toggle-group label="Text alignment">
  <empty-tortilla-toggle-group-item value="left" label="Left"></empty-tortilla-toggle-group-item>
  <empty-tortilla-toggle-group-item value="center" label="Center"></empty-tortilla-toggle-group-item>
  <empty-tortilla-toggle-group-item value="right" label="Right"></empty-tortilla-toggle-group-item>
</empty-tortilla-toggle-group>
`;

const MULTIPLE = `
<empty-tortilla-toggle-group type="multiple" label="Text formatting">
  <empty-tortilla-toggle-group-item value="bold" label="Bold"></empty-tortilla-toggle-group-item>
  <empty-tortilla-toggle-group-item value="italic" label="Italic"></empty-tortilla-toggle-group-item>
  <empty-tortilla-toggle-group-item value="underline" label="Underline"></empty-tortilla-toggle-group-item>
</empty-tortilla-toggle-group>
`;

test.describe('empty-tortilla-toggle-group — single', () => {
  test('renders its outer element with role="radiogroup"', async ({ page }) => {
    await setContent(page, SINGLE);
    await expect(
      page.locator(
        'empty-tortilla-toggle-group > [data-empty-tortilla-component-name="toggle-group"]',
      ),
    ).toHaveAttribute('role', 'radiogroup');
  });

  test('renders three item buttons', async ({ page }) => {
    await setContent(page, SINGLE);
    await expect(page.locator('button[data-empty-tortilla-component-name="toggle"]')).toHaveCount(
      3,
    );
  });

  test('items have role="radio" and aria-checked="false" by default', async ({ page }) => {
    await setContent(page, SINGLE);
    const buttons = page.locator('button[data-empty-tortilla-component-name="toggle"]');
    for (let i = 0; i < 3; i++) {
      await expect(buttons.nth(i)).toHaveAttribute('role', 'radio');
      await expect(buttons.nth(i)).toHaveAttribute('aria-checked', 'false');
    }
  });

  test('clicking an item selects it (aria-checked="true", data-state="on")', async ({ page }) => {
    await setContent(page, SINGLE);
    await page.locator('button[data-empty-tortilla-component-name="toggle"]').first().click();
    await expect(
      page.locator('button[data-empty-tortilla-component-name="toggle"]').first(),
    ).toHaveAttribute('aria-checked', 'true');
    await expect(
      page.locator('button[data-empty-tortilla-component-name="toggle"]').first(),
    ).toHaveAttribute('data-state', 'on');
  });

  test('selecting one item deselects the previous', async ({ page }) => {
    await setContent(page, SINGLE);
    const buttons = page.locator('button[data-empty-tortilla-component-name="toggle"]');
    await buttons.first().click();
    await buttons.nth(1).click();
    await expect(buttons.first()).toHaveAttribute('aria-checked', 'false');
    await expect(buttons.nth(1)).toHaveAttribute('aria-checked', 'true');
  });

  test('clicking the selected item keeps it selected: a radio is not unchecked', async ({
    page,
  }) => {
    await setContent(page, SINGLE);
    const getEvents = await spyOnEvent(page, 'emptyTortillaToggleGroupChange');
    const btn = page.locator('button[data-empty-tortilla-component-name="toggle"]').first();
    await btn.click();
    await btn.click();
    await btn.press('Space');
    await expect(btn).toHaveAttribute('aria-checked', 'true');
    expect(await getEvents()).toEqual([['left']]);
  });

  test('emits emptyTortillaToggleGroupChange with selected values array', async ({ page }) => {
    await setContent(page, SINGLE);
    const getEvents = await spyOnEvent(page, 'emptyTortillaToggleGroupChange');
    await page.locator('button[data-empty-tortilla-component-name="toggle"]').first().click();
    const events = await getEvents();
    expect(events).toHaveLength(1);
    expect(events[0]).toEqual(['left']);
  });

  test('keyboard: ArrowRight moves focus to next item and selects it', async ({ page }) => {
    await setContent(page, SINGLE);
    const buttons = page.locator('button[data-empty-tortilla-component-name="toggle"]');
    await buttons.first().focus();
    await page.keyboard.press('ArrowRight');
    await expect(buttons.nth(1)).toBeFocused();
    await expect(buttons.nth(1)).toHaveAttribute('aria-checked', 'true');
  });

  test('keyboard: arrows move and select, and Tab then leaves the group', async ({ page }) => {
    await setContent(
      page,
      `<button id="before">before</button>
      <empty-tortilla-toggle-group label="Text alignment" default-value="right">
        <empty-tortilla-toggle-group-item value="left" label="Left"></empty-tortilla-toggle-group-item>
        <empty-tortilla-toggle-group-item value="center" label="Center"></empty-tortilla-toggle-group-item>
        <empty-tortilla-toggle-group-item value="right" label="Right"></empty-tortilla-toggle-group-item>
      </empty-tortilla-toggle-group>
      <button id="after">after</button>`,
    );
    const getEvents = await spyOnEvent(page, 'emptyTortillaToggleGroupChange');
    await page.locator('#before').focus();
    await page.keyboard.press('Tab');
    const center = page.getByRole('radio', { name: 'Center' });
    await expect(page.getByRole('radio', { name: 'Right' })).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await expect(center).toBeFocused();
    await expect(center).toHaveAttribute('aria-checked', 'true');
    await expect(center).toHaveAttribute('tabindex', '0');
    await expect(page.getByRole('radio', { name: 'Right' })).toHaveAttribute(
      'aria-checked',
      'false',
    );
    expect(await getEvents()).toEqual([['left'], ['center']]);
    await page.keyboard.press('Tab');
    await expect(page.locator('#after')).toBeFocused();
  });

  test('keyboard: a read-only single group moves focus only, and Tab still leaves', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-toggle-group label="Text alignment" default-value="left" readonly>
        <empty-tortilla-toggle-group-item value="left" label="Left"></empty-tortilla-toggle-group-item>
        <empty-tortilla-toggle-group-item value="center" label="Center"></empty-tortilla-toggle-group-item>
        <empty-tortilla-toggle-group-item value="right" label="Right"></empty-tortilla-toggle-group-item>
      </empty-tortilla-toggle-group>
      <button id="after">after</button>`,
    );
    const getEvents = await spyOnEvent(page, 'emptyTortillaToggleGroupChange');
    await page.getByRole('radio', { name: 'Left' }).focus();
    await page.keyboard.press('ArrowRight');
    const center = page.getByRole('radio', { name: 'Center' });
    await expect(center).toBeFocused();
    await expect(center).toHaveAttribute('aria-checked', 'false');
    expect(await getEvents()).toEqual([]);
    await page.keyboard.press('Tab');
    await expect(page.locator('#after')).toBeFocused();
  });

  test('keyboard: modified arrows are left to the browser', async ({ page }) => {
    await setContent(page, SINGLE);
    const prevented = await page.evaluate(() => {
      const btn = document.querySelector<HTMLElement>(
        'button[data-empty-tortilla-component-name="toggle"]',
      )!;
      btn.focus();
      return ['altKey', 'ctrlKey', 'metaKey'].map((mod) => {
        const e = new KeyboardEvent('keydown', {
          key: 'ArrowLeft',
          bubbles: true,
          cancelable: true,
          [mod]: true,
        });
        btn.dispatchEvent(e);
        return e.defaultPrevented;
      });
    });
    expect(prevented).toEqual([false, false, false]);
  });

  test('keyboard: ArrowLeft wraps to last item from first', async ({ page }) => {
    await setContent(page, SINGLE);
    const buttons = page.locator('button[data-empty-tortilla-component-name="toggle"]');
    await buttons.first().focus();
    await page.keyboard.press('ArrowLeft');
    await expect(buttons.nth(2)).toBeFocused();
  });

  test('keyboard: ArrowRight wraps to first item from last', async ({ page }) => {
    await setContent(page, SINGLE);
    const buttons = page.locator('button[data-empty-tortilla-component-name="toggle"]');
    await buttons.nth(2).focus();
    await page.keyboard.press('ArrowRight');
    await expect(buttons.first()).toBeFocused();
  });

  test('keyboard: Home moves to first item', async ({ page }) => {
    await setContent(page, SINGLE);
    const buttons = page.locator('button[data-empty-tortilla-component-name="toggle"]');
    await buttons.nth(2).focus();
    await page.keyboard.press('Home');
    await expect(buttons.first()).toBeFocused();
  });

  test('keyboard: End moves to last item', async ({ page }) => {
    await setContent(page, SINGLE);
    const buttons = page.locator('button[data-empty-tortilla-component-name="toggle"]');
    await buttons.first().focus();
    await page.keyboard.press('End');
    await expect(buttons.nth(2)).toBeFocused();
  });

  test('disabled group disables all items', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-toggle-group label="Align" disabled>
        <empty-tortilla-toggle-group-item value="left" label="Left"></empty-tortilla-toggle-group-item>
        <empty-tortilla-toggle-group-item value="right" label="Right"></empty-tortilla-toggle-group-item>
      </empty-tortilla-toggle-group>`,
    );
    const buttons = page.locator('button[data-empty-tortilla-component-name="toggle"]');
    await expect(buttons.first()).toBeDisabled();
    await expect(buttons.nth(1)).toBeDisabled();
  });

  test('visual snapshot — default (no selection)', async ({ page }) => {
    await setContent(page, SINGLE);
    await expect(
      page.locator(
        'empty-tortilla-toggle-group > [data-empty-tortilla-component-name="toggle-group"]',
      ),
    ).toHaveScreenshot();
  });

  test('visual snapshot — with selection', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-toggle-group label="Text alignment" default-value="center">
        <empty-tortilla-toggle-group-item value="left" label="Left"></empty-tortilla-toggle-group-item>
        <empty-tortilla-toggle-group-item value="center" label="Center"></empty-tortilla-toggle-group-item>
        <empty-tortilla-toggle-group-item value="right" label="Right"></empty-tortilla-toggle-group-item>
      </empty-tortilla-toggle-group>`,
    );
    await expect(
      page.locator(
        'empty-tortilla-toggle-group > [data-empty-tortilla-component-name="toggle-group"]',
      ),
    ).toHaveScreenshot();
  });

  test('axe audit passes — single', async ({ page }) => {
    await setContent(page, SINGLE);
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });
});

test.describe('empty-tortilla-toggle-group — multiple', () => {
  test('renders its outer element with role="group"', async ({ page }) => {
    await setContent(page, MULTIPLE);
    await expect(
      page.locator(
        'empty-tortilla-toggle-group > [data-empty-tortilla-component-name="toggle-group"]',
      ),
    ).toHaveAttribute('role', 'group');
  });

  test('items have role="button" and aria-pressed="false" by default', async ({ page }) => {
    await setContent(page, MULTIPLE);
    const buttons = page.locator('button[data-empty-tortilla-component-name="toggle"]');
    for (let i = 0; i < 3; i++) {
      // A real <button>: the role is implicit, so no role attribute is written.
      await expect(buttons.nth(i)).toHaveRole('button');
      await expect(buttons.nth(i)).toHaveAttribute('aria-pressed', 'false');
    }
  });

  test('can select multiple items independently', async ({ page }) => {
    await setContent(page, MULTIPLE);
    const buttons = page.locator('button[data-empty-tortilla-component-name="toggle"]');
    await buttons.first().click();
    await buttons.nth(1).click();
    await expect(buttons.first()).toHaveAttribute('aria-pressed', 'true');
    await expect(buttons.nth(1)).toHaveAttribute('aria-pressed', 'true');
    await expect(buttons.nth(2)).toHaveAttribute('aria-pressed', 'false');
  });

  test('clicking selected item deselects it in multiple mode', async ({ page }) => {
    await setContent(page, MULTIPLE);
    const btn = page.locator('button[data-empty-tortilla-component-name="toggle"]').first();
    await btn.click();
    await btn.click();
    await expect(btn).toHaveAttribute('aria-pressed', 'false');
  });

  test('emits emptyTortillaToggleGroupChange with all selected values', async ({ page }) => {
    await setContent(page, MULTIPLE);
    const getEvents = await spyOnEvent(page, 'emptyTortillaToggleGroupChange');
    await page.locator('button[data-empty-tortilla-component-name="toggle"]').first().click();
    await page.locator('button[data-empty-tortilla-component-name="toggle"]').nth(1).click();
    const events = await getEvents();
    expect(events).toHaveLength(2);
    expect(events[1]).toEqual(['bold', 'italic']);
  });

  test('visual snapshot — multiple default', async ({ page }) => {
    await setContent(page, MULTIPLE);
    await expect(
      page.locator(
        'empty-tortilla-toggle-group > [data-empty-tortilla-component-name="toggle-group"]',
      ),
    ).toHaveScreenshot();
  });

  test('axe audit passes — multiple', async ({ page }) => {
    await setContent(page, MULTIPLE);
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('focusableWhenDisabled: arrows reach a disabled item, which cannot be selected', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-toggle-group label="Text alignment" default-value="left" focusable-when-disabled disabled-reason="Needs a fixed column width">
        <empty-tortilla-toggle-group-item value="left" label="Left"></empty-tortilla-toggle-group-item>
        <empty-tortilla-toggle-group-item value="justify" label="Justify" disabled></empty-tortilla-toggle-group-item>
      </empty-tortilla-toggle-group>`,
    );
    const justify = page.getByRole('radio', { name: 'Justify' });
    await expect(justify).toHaveAttribute('aria-disabled', 'true');
    await expect(justify).toHaveAccessibleDescription('Needs a fixed column width');
    const getEvents = await spyOnEvent(page, 'emptyTortillaToggleGroupChange');
    await page.keyboard.press('Tab');
    await page.keyboard.press('ArrowRight');
    await expect(justify).toBeFocused();
    await page.keyboard.press('Space');
    // Playwright refuses to click an `aria-disabled` element; `force` still dispatches the
    // real pointer events, which is what the component must ignore.
    await justify.click({ force: true });
    expect(await getEvents()).toHaveLength(0);
    await expect(page.getByRole('radio', { name: 'Left' })).toHaveAttribute('aria-checked', 'true');
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });
});

test.describe('empty-tortilla-toggle-group — items changing after load', () => {
  const tabStops = (page: import('@playwright/test').Page) =>
    page.evaluate(
      () =>
        Array.from(
          document.querySelectorAll('button[data-empty-tortilla-component-name="toggle"]'),
        ).filter((b) => b.getAttribute('tabindex') === '0').length,
    );

  for (const [mode, markup] of [
    ['multiple', MULTIPLE],
    [
      'single (selected removed)',
      SINGLE.replace('label="Text alignment"', 'label="Text alignment" default-value="left"'),
    ],
  ] as const) {
    test(`${mode}: removing the tab-stop item keeps the group reachable by Tab`, async ({
      page,
    }) => {
      await setContent(page, `<button id="before">before</button>${markup}`);
      await page.evaluate(() =>
        document.querySelector('empty-tortilla-toggle-group-item')!.remove(),
      );
      await expect.poll(() => tabStops(page)).toBe(1);
      await page.locator('#before').focus();
      await page.keyboard.press('Tab');
      expect(
        await page.evaluate(() => !!document.activeElement?.closest('empty-tortilla-toggle-group')),
      ).toBe(true);
    });
  }

  test('disabling the selected item after load moves the tab stop to an enabled one', async ({
    page,
  }) => {
    await setContent(
      page,
      SINGLE.replace('label="Text alignment"', 'label="Text alignment" default-value="center"'),
    );
    await page.evaluate(() => {
      document
        .querySelector('empty-tortilla-toggle-group-item[value="center"]')!
        .setAttribute('disabled', '');
    });
    await expect(page.getByRole('radio', { name: 'Left' })).toHaveAttribute('tabindex', '0');
    await expect.poll(() => tabStops(page)).toBe(1);
  });

  test('an item appended to a single group is adopted as a radio', async ({ page }) => {
    await setContent(page, SINGLE);
    await page.evaluate(() => {
      const item = document.createElement('empty-tortilla-toggle-group-item');
      item.setAttribute('value', 'justify');
      item.setAttribute('label', 'Justify');
      document.querySelector('empty-tortilla-toggle-group')!.appendChild(item);
    });
    const justify = page.getByRole('radio', { name: 'Justify' });
    await expect(justify).toHaveAttribute('aria-checked', 'false');
    await expect(justify).toHaveAttribute('tabindex', '-1');
    expect(
      await page.evaluate(
        () =>
          !!document
            .querySelector('empty-tortilla-toggle-group-item[value="justify"]')!
            .closest('[role="radiogroup"]'),
      ),
    ).toBe(true);
  });
});

test.describe('empty-tortilla-toggle-group — read-only', () => {
  test('multiple + readonly: no aria-readonly on role=group, axe passes', async ({ page }) => {
    await setContent(page, MULTIPLE.replace('type="multiple"', 'type="multiple" readonly'));
    const outer = page.locator(
      'empty-tortilla-toggle-group > [data-empty-tortilla-component-name="toggle-group"]',
    );
    await expect(outer).not.toHaveAttribute('aria-readonly', /.*/);
    await expect(outer).toHaveAttribute('data-readonly', '');
    expect((await runAxe(page)).violations).toEqual([]);
  });

  test('multiple inside a read-only empty-tortilla-fieldset: axe passes', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-fieldset label="Formatting" readonly>${MULTIPLE}</empty-tortilla-fieldset>`,
    );
    await expect(page.locator('empty-tortilla-toggle-group')).toHaveJSProperty('readonly', true);
    expect((await runAxe(page)).violations).toEqual([]);
  });

  test('single + readonly keeps aria-readonly on the radiogroup', async ({ page }) => {
    await setContent(
      page,
      SINGLE.replace('label="Text alignment"', 'label="Text alignment" readonly'),
    );
    await expect(page.getByRole('radiogroup')).toHaveAttribute('aria-readonly', 'true');
  });
});

test.describe('empty-tortilla-toggle-group — deselectable (single mode)', () => {
  const DESELECTABLE = `
    <empty-tortilla-toggle-group aria-label="Filter by status" deselectable default-value="open">
      <empty-tortilla-toggle-group-item value="open" label="Open"></empty-tortilla-toggle-group-item>
      <empty-tortilla-toggle-group-item value="closed" label="Closed"></empty-tortilla-toggle-group-item>
      <empty-tortilla-toggle-group-item value="draft" label="Draft"></empty-tortilla-toggle-group-item>
    </empty-tortilla-toggle-group>`;

  test('toggle buttons in a named group: pressed states, one at most, and the pressed one clears', async ({
    page,
  }) => {
    await setContent(page, DESELECTABLE);
    const group = page.getByRole('group', { name: 'Filter by status' });
    await expect(group).toBeVisible();
    await expect(page.getByRole('radio')).toHaveCount(0);
    const open = group.getByRole('button', { name: 'Open' });
    const closed = group.getByRole('button', { name: 'Closed' });
    await expect(open).toHaveAttribute('aria-pressed', 'true');

    const getEvents = await spyOnEvent(page, 'emptyTortillaToggleGroupChange');
    await closed.click();
    await expect(closed).toHaveAttribute('aria-pressed', 'true');
    await expect(open).toHaveAttribute('aria-pressed', 'false');
    await closed.click();
    await expect(closed).toHaveAttribute('aria-pressed', 'false');
    expect(await getEvents()).toEqual([['closed'], []]);
    expect((await runAxe(page)).violations).toEqual([]);
  });

  test('one Tab stop; the arrows move focus without selecting, Space toggles', async ({ page }) => {
    await setContent(page, DESELECTABLE);
    const buttons = page.locator('button[data-empty-tortilla-component-name="toggle"]');
    await page.keyboard.press('Tab');
    await expect(buttons.first()).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(buttons.nth(1)).toBeFocused();
    await expect(buttons.first()).toHaveAttribute('aria-pressed', 'true');
    await expect(buttons.nth(1)).toHaveAttribute('aria-pressed', 'false');
    await page.keyboard.press('Space');
    await expect(buttons.nth(1)).toHaveAttribute('aria-pressed', 'true');
    await expect(buttons.first()).toHaveAttribute('aria-pressed', 'false');
    await page.keyboard.press('Space');
    await expect(buttons.nth(1)).toHaveAttribute('aria-pressed', 'false');
  });

  test('submits one value, or none once cleared', async ({ page }) => {
    await setContent(
      page,
      `<form>${DESELECTABLE.replace('deselectable', 'deselectable name="status"')}</form>`,
    );
    const values = () =>
      page.evaluate(() => new FormData(document.querySelector('form')!).getAll('status'));
    expect(await values()).toEqual(['open']);
    await page.getByRole('button', { name: 'Open' }).click();
    expect(await values()).toEqual([]);
  });
});
