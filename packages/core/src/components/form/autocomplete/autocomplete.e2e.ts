import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe, spyOnEvent } from '../../../e2e-utils';
import { dispatchKey } from '../../../e2e-keys';

const BASIC = `
  <empty-tortilla-autocomplete label="City" id="ac"></empty-tortilla-autocomplete>
  <script>
    document.getElementById('ac').suggestions = ['Paris', 'Prague', 'Perth', 'London'];
  </script>
`;

test.describe('empty-tortilla-autocomplete', () => {
  test('renders label linked to input', async ({ page }) => {
    await setContent(page, BASIC);
    const inputId = await page.locator('input').getAttribute('id');
    const labelFor = await page.locator('label').getAttribute('for');
    expect(labelFor).toBe(inputId);
  });

  test('typing filters and shows matching suggestions', async ({ page }) => {
    await setContent(page, BASIC);
    await page.locator('input').fill('pr');
    await expect(page.locator('[data-part="listbox"] [data-part="panel"]')).toBeVisible();
    const options = page.locator('[data-part="option"]');
    await expect(options).toHaveCount(1);
    await expect(options.first()).toHaveText('Prague');
  });

  test('typing text matching nothing shows no suggestions but keeps the text', async ({ page }) => {
    await setContent(page, BASIC);
    await page.locator('input').fill('Nowhereville');
    await expect(page.locator('[data-part="option"]')).toHaveCount(0);
    await expect(page.locator('input')).toHaveValue('Nowhereville');
  });

  test('clicking a suggestion fills the input and closes the list', async ({ page }) => {
    await setContent(page, BASIC);
    await page.locator('input').fill('pr');
    const options = page.locator('[data-part="option"]');
    // See the ArrowUp test's own comment: wait for the filtered result to settle
    // before the next interaction, or a strict-mode click can race an
    // unfiltered (empty-query) render still showing all 4 candidates.
    await expect(options).toHaveCount(1);
    await options.click();
    await expect(page.locator('input')).toHaveValue('Prague');
    await expect(page.locator('[data-part="listbox"] [data-part="panel"]')).toBeHidden();
  });

  test('ArrowDown then Enter selects the highlighted suggestion', async ({ page }) => {
    await setContent(page, BASIC);
    await page.locator('input').fill('p');
    await page.keyboard.press('ArrowDown');
    await expect(page.locator('[data-part="option"]').first()).toHaveAttribute(
      'data-state',
      'active',
    );
    await page.keyboard.press('Enter');
    await expect(page.locator('input')).toHaveValue('Paris');
    await expect(page.locator('[data-part="listbox"] [data-part="panel"]')).toBeHidden();
  });

  test('ArrowUp wraps to the last suggestion', async ({ page }) => {
    await setContent(page, BASIC);
    await page.locator('input').fill('p');
    const options = page.locator('[data-part="option"]');
    // fill() resolving only guarantees the raw DOM value/input event landed — not
    // that Stencil's own async re-render (which recomputes the filtered list) has
    // flushed yet. Wait for the filtered result before the next keystroke, or
    // ArrowUp can race an empty-query render (every candidate "matches", unfiltered).
    await expect(options).toHaveCount(3);
    await page.keyboard.press('ArrowUp');
    const count = await options.count();
    await expect(options.nth(count - 1)).toHaveAttribute('data-state', 'active');
  });

  test('Escape closes the list without altering the typed text', async ({ page }) => {
    await setContent(page, BASIC);
    await page.locator('input').fill('pr');
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-part="listbox"] [data-part="panel"]')).toBeHidden();
    await expect(page.locator('input')).toHaveValue('pr');
  });

  test('blurring commits arbitrary typed text as the value (no revert)', async ({ page }) => {
    await setContent(page, `<div>${BASIC}<button id="elsewhere">elsewhere</button></div>`);
    await page.locator('input').fill('Nowhereville');
    const getEvents = await spyOnEvent(page, 'emptyTortillaAutocompleteChange');
    await page.locator('#elsewhere').click();
    await expect(page.locator('input')).toHaveValue('Nowhereville');
    const events = await getEvents();
    expect(events[events.length - 1]).toBe('Nowhereville');
  });

  test('emits emptyTortillaAutocompleteInput on every keystroke', async ({ page }) => {
    await setContent(page, BASIC);
    const getEvents = await spyOnEvent(page, 'emptyTortillaAutocompleteInput');
    await page.locator('input').fill('par');
    const events = await getEvents();
    expect(events[events.length - 1]).toBe('par');
  });

  test('minQueryLength delays suggestions until the threshold is met', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-autocomplete label="City" id="ac" min-query-length="3"></empty-tortilla-autocomplete>
      <script>
        document.getElementById('ac').suggestions = ['Paris', 'Prague', 'Perth', 'London'];
      </script>`,
    );
    await page.locator('input').fill('pr');
    await expect(page.locator('[data-part="option"]')).toHaveCount(0);
    await page.locator('input').fill('pra');
    await expect(page.locator('[data-part="option"]')).toHaveCount(1);
  });

  test('maxResults caps the number of shown suggestions', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-autocomplete label="City" id="ac" max-results="2"></empty-tortilla-autocomplete>
      <script>
        document.getElementById('ac').suggestions = ['Paris', 'Prague', 'Perth', 'London'];
      </script>`,
    );
    await page.locator('input').fill('p');
    await expect(page.locator('[data-part="option"]')).toHaveCount(2);
  });

  test('disabled input cannot be typed into', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-autocomplete label="City" disabled></empty-tortilla-autocomplete>',
    );
    await expect(page.locator('input')).toBeDisabled();
  });

  test('readonly input does not open the suggestion list', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-autocomplete label="City" id="ac" readonly value="Paris"></empty-tortilla-autocomplete>
      <script>
        document.getElementById('ac').suggestions = ['Paris', 'Prague', 'Perth', 'London'];
      </script>`,
    );
    await page.locator('input').focus();
    await page.keyboard.press('ArrowDown');
    await expect(page.locator('[data-part="listbox"] [data-part="panel"]')).toBeHidden();
  });

  test('invalid state shows error text with role="alert"', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-autocomplete label="City" invalid error-text="Pick a valid city"></empty-tortilla-autocomplete>',
    );
    await expect(page.locator('[role="alert"]')).toHaveText('Pick a valid city');
  });

  test('axe audit passes — closed', async ({ page }) => {
    await setContent(page, BASIC);
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — open with suggestions', async ({ page }) => {
    await setContent(page, BASIC);
    await page.locator('input').fill('p');
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('visual: autocomplete-closed', async ({ page }) => {
    await setContent(
      page,
      `<style>
        empty-tortilla-autocomplete { display: inline-block; width: 240px; font-family: sans-serif; }
        empty-tortilla-autocomplete [data-empty-tortilla-component-name="combobox"] { display: flex; flex-direction: column; gap: 4px; position: relative; }
        empty-tortilla-autocomplete [data-part="input-wrapper"] { border: 1px solid #d1d5db; border-radius: 6px; }
        empty-tortilla-autocomplete [data-part="input"] { width: 100%; border: none; outline: none; padding: 8px 10px; box-sizing: border-box; font-size: 14px; }
        empty-tortilla-autocomplete [data-part="listbox"] [data-part="panel"] { min-width: 100%; background: #fff; border: 1px solid #d1d5db; border-radius: 6px; margin: 0; padding: 4px 0; list-style: none; }
        empty-tortilla-autocomplete [data-part="listbox"] ul { list-style: none; margin: 0; padding: 0; }
        empty-tortilla-autocomplete [data-part="option"] { padding: 6px 10px; }
        empty-tortilla-autocomplete [data-part="option"][data-state="active"] { background: #eef2ff; }
      </style>
      ${BASIC}`,
    );
    await expect(page).toHaveScreenshot('autocomplete-closed.png');
  });

  test('visual: autocomplete-open', async ({ page }) => {
    await setContent(
      page,
      `<style>
        empty-tortilla-autocomplete { display: inline-block; width: 240px; font-family: sans-serif; }
        empty-tortilla-autocomplete [data-empty-tortilla-component-name="combobox"] { display: flex; flex-direction: column; gap: 4px; position: relative; }
        empty-tortilla-autocomplete [data-part="input-wrapper"] { border: 1px solid #d1d5db; border-radius: 6px; }
        empty-tortilla-autocomplete [data-part="input"] { width: 100%; border: none; outline: none; padding: 8px 10px; box-sizing: border-box; font-size: 14px; }
        empty-tortilla-autocomplete [data-part="listbox"] [data-part="panel"] { min-width: 100%; background: #fff; border: 1px solid #d1d5db; border-radius: 6px; margin: 0; padding: 4px 0; list-style: none; }
        empty-tortilla-autocomplete [data-part="listbox"] ul { list-style: none; margin: 0; padding: 0; }
        empty-tortilla-autocomplete [data-part="option"] { padding: 6px 10px; }
        empty-tortilla-autocomplete [data-part="option"][data-state="active"] { background: #eef2ff; }
      </style>
      ${BASIC}`,
    );
    await page.locator('input').fill('p');
    await expect(page).toHaveScreenshot('autocomplete-open.png');
  });

  test('Enter that confirms an IME composition neither picks nor commits', async ({ page }) => {
    await setContent(page, BASIC);
    const getChanges = await spyOnEvent(page, 'emptyTortillaAutocompleteChange');
    const input = page.locator('input');
    await input.click();
    await input.pressSequentially('pr');
    await page.keyboard.press('ArrowDown');
    expect(await dispatchKey(input, { key: 'Enter', composing: 'ime' })).toBe(false);
    await expect(input).toHaveValue('pr');
    await expect(page.locator('[data-part="listbox"] [data-part="panel"]')).toBeVisible();
    expect(await getChanges()).toEqual([]);
  });
});
