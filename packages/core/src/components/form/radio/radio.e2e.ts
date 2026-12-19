import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe, spyOnEvent } from '../../../e2e-utils';

test.describe('empty-tortilla-radio', () => {
  test('renders a visible radio input and label', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-radio label="Option A" value="a"></empty-tortilla-radio>',
    );
    await expect(page.locator('input[type="radio"]')).toBeVisible();
    await expect(page.locator('label')).toContainText('Option A');
  });

  test('label htmlFor matches input id', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-radio label="Option A" value="a"></empty-tortilla-radio>',
    );
    const inputId = await page.locator('input[type="radio"]').getAttribute('id');
    const labelFor = await page.locator('label').getAttribute('for');
    expect(inputId).toBeTruthy();
    expect(labelFor).toBe(inputId);
  });

  test('clicking the radio emits emptyTortillaRadioChange with its value', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-radio label="Option A" value="a"></empty-tortilla-radio>',
    );
    const getEvents = await spyOnEvent(page, 'emptyTortillaRadioChange');
    await page.locator('input[type="radio"]').click();
    const events = await getEvents();
    expect(events).toHaveLength(1);
    expect(events[0]).toBe('a');
  });

  test('checked prop makes the radio checked', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-radio label="Option A" value="a" checked></empty-tortilla-radio>',
    );
    await expect(page.locator('input[type="radio"]')).toBeChecked();
  });

  test('disabled radio cannot be clicked', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-radio label="Option A" value="a" disabled></empty-tortilla-radio>',
    );
    await expect(page.locator('input[type="radio"]')).toBeDisabled();
  });

  test('disabled state sets data-state="disabled" on root', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-radio label="Option A" value="a" disabled></empty-tortilla-radio>',
    );
    await expect(
      page.locator('empty-tortilla-radio > [data-empty-tortilla-component-name="radio"]'),
    ).toHaveAttribute('data-state', 'disabled');
  });

  test('axe audit passes — default', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-radio label="Option A" value="a"></empty-tortilla-radio>',
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — checked', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-radio label="Option A" value="a" checked></empty-tortilla-radio>',
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — disabled', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-radio label="Option A" value="a" disabled></empty-tortilla-radio>',
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });
});

test.describe('empty-tortilla-radio — the Tailwind story markup', () => {
  // The "Tailwind — Styled" story as rendered: no form, no group, a plain wrapper, the first
  // radio checked and named as a property (lit's `.name`), the second named as an attribute.
  const INPUT =
    'relative grid size-4 shrink-0 cursor-pointer appearance-none place-content-center rounded-full border border-line-strong bg-surface text-on-accent';
  const markup = (name: string) => `
    <div style="display: flex; flex-direction: column; gap: 8px;">
      <empty-tortilla-radio id="a" label="Option A" value="a" checked
        outer-class="flex" field-class="flex items-center gap-2" input-class="${INPUT}"
        label-class="text-sm text-fg"></empty-tortilla-radio>
      <empty-tortilla-radio id="b" label="Option B" value="b" ${name ? `name="${name}"` : ''}
        outer-class="flex" field-class="flex items-center gap-2" input-class="${INPUT}"
        label-class="text-sm text-fg"></empty-tortilla-radio>
    </div>
  `;

  test('sharing a name, clicking one radio unchecks the other, both ways', async ({ page }) => {
    await setContent(page, markup('tw-demo'));
    await page.evaluate(() => {
      (document.querySelector('#a') as HTMLElement & { name?: string }).name = 'tw-demo';
    });
    const a = page.locator('#a input');
    const b = page.locator('#b input');
    await expect(a).toBeChecked();
    await b.click();
    await expect(b).toBeChecked();
    await expect(a).not.toBeChecked();
    await expect(page.locator('#a')).toHaveJSProperty('checked', false);
    await expect(page.locator('#b')).toHaveJSProperty('checked', true);
    await a.click();
    await expect(a).toBeChecked();
    await expect(b).not.toBeChecked();
    await expect(page.locator('#b')).toHaveJSProperty('checked', false);
    // One set for the browser too: the arrow keys move the pick through it.
    await page.keyboard.press('ArrowDown');
    await expect(b).toBeChecked();
    await expect(a).not.toBeChecked();
  });

  test('unnamed, each radio is a set of its own, as native radios are', async ({ page }) => {
    await setContent(page, markup(''));
    await page.locator('#b input').click();
    await expect(page.locator('#a input')).toBeChecked();
    await expect(page.locator('#b input')).toBeChecked();
  });
});

test.describe('empty-tortilla-radio — standalone, sharing a name', () => {
  const PAIR = `
    <form id="f">
      <empty-tortilla-radio id="a" name="x" value="a" label="A"></empty-tortilla-radio>
      <empty-tortilla-radio id="b" name="x" value="b" label="B"></empty-tortilla-radio>
    </form>
    <form id="g">
      <empty-tortilla-radio id="c" name="x" value="c" label="C" checked></empty-tortilla-radio>
    </form>
  `;
  const state = (id: string) => `#${id} > [data-empty-tortilla-component-name="radio"]` as const;

  test('picking a sibling unchecks the previous radio (prop and data-state)', async ({ page }) => {
    await setContent(page, PAIR);
    await page.locator('#a input').click();
    await page.locator('#b input').click();
    await expect(page.locator('#a')).toHaveJSProperty('checked', false);
    await expect(page.locator(state('a'))).toHaveAttribute('data-state', /unchecked/);
    await expect(page.locator('#b')).toHaveJSProperty('checked', true);
    // Same name in another form is another group: left alone.
    await expect(page.locator('#c')).toHaveJSProperty('checked', true);
    await expect(page.locator('#c input')).toBeChecked();
  });

  test('an authored-checked radio survives form.reset()', async ({ page }) => {
    await setContent(
      page,
      `<form id="f">
        <empty-tortilla-radio id="a" name="x" value="a" label="A" checked></empty-tortilla-radio>
        <empty-tortilla-radio id="b" name="x" value="b" label="B"></empty-tortilla-radio>
      </form>`,
    );
    await page.locator('#b input').click();
    await page.locator('#b input').blur();
    await page.evaluate(() => document.querySelector<HTMLFormElement>('#f')!.reset());
    await expect(page.locator('#a input')).toBeChecked();
    await expect(page.locator('#a')).toHaveJSProperty('checked', true);
    await expect(page.locator('#b')).toHaveJSProperty('checked', false);
    await expect(page.locator(state('b'))).toHaveAttribute('data-state', /unchecked/);
    const all = await page.evaluate(() =>
      new FormData(document.querySelector<HTMLFormElement>('#f')!).getAll('x'),
    );
    expect(all).toEqual(['a']);
  });
});
