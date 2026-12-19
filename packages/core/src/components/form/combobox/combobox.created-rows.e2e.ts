import type { Page } from '@playwright/test';
import { test, expect } from '../../../e2e-fixtures';
import { setContent, spyOnEvent } from '../../../e2e-utils';

/**
 * Creatable (`multiple` with `allowCustomValue`): a created value is none of the options, so
 * while it is selected it has a row of its own in the list, and picking that row removes it.
 * The chips' remove buttons are not Tab stops, and Backspace only reaches the last value: the
 * row is how the keyboard removes a created value that is not the last.
 */
const CREATABLE = (attrs = '') => `
  <empty-tortilla-combobox id="cb" label="Fruit" multiple allow-custom-value ${attrs}
    value='["Kiwi","apple","Mango"]'>
    <empty-tortilla-combobox-option value="apple" label="Apple"></empty-tortilla-combobox-option>
    <empty-tortilla-combobox-option value="banana" label="Banana"></empty-tortilla-combobox-option>
    <empty-tortilla-combobox-option value="cherry" label="Cherry"></empty-tortilla-combobox-option>
  </empty-tortilla-combobox>
  <button id="after">After</button>
`;

const input = (page: Page) => page.locator('#cb [data-part="input"]');
const rows = (page: Page) => page.locator('#cb [role="option"]');
const labels = (page: Page) =>
  rows(page).evaluateAll((els) => els.map((el) => (el.textContent ?? '').trim()));
const selected = (page: Page) =>
  rows(page).evaluateAll((els) =>
    els
      .filter((el) => el.getAttribute('aria-selected') === 'true')
      .map((el) => (el.textContent ?? '').trim()),
  );
const value = (page: Page) =>
  page.locator('#cb').evaluate((el) => (el as unknown as { value: string[] }).value);
const said = (page: Page) =>
  page
    .locator('#cb [data-part="announcer"] [data-lane="polite"] > div')
    .evaluateAll((els) => els.map((el) => el.textContent));

test.describe('empty-tortilla-combobox: a created value has a row of its own', () => {
  test('the rows come after the options, selected', async ({ page }) => {
    await setContent(page, CREATABLE());
    await input(page).click();
    await expect.poll(() => labels(page)).toEqual(['Apple', 'Banana', 'Cherry', 'Kiwi', 'Mango']);
    expect(await selected(page)).toEqual(['Apple', 'Kiwi', 'Mango']);
  });

  test('by keyboard, a created value that is not the last is removed by picking its row', async ({
    page,
  }) => {
    await setContent(page, CREATABLE());
    const changes = await spyOnEvent(page, 'emptyTortillaComboboxChange');
    await input(page).focus();
    await page.keyboard.type('ki');
    // Its row, then the row that would create "ki".
    await expect.poll(() => labels(page)).toEqual(['Kiwi', '+ Create “ki”']);
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect.poll(() => value(page)).toEqual(['apple', 'Mango']);
    expect(await changes()).toEqual([['apple', 'Mango']]);
    await expect(page.getByRole('button', { name: 'Remove Kiwi' })).toHaveCount(0);
    await expect.poll(() => said(page)).toEqual(['Kiwi removed']);
    // The field is where it was: focused, the query cleared, the list open without the row.
    await expect(input(page)).toBeFocused();
    await expect(input(page)).toHaveValue('');
    await expect.poll(() => labels(page)).toEqual(['Apple', 'Banana', 'Cherry', 'Mango']);
    await expect(input(page)).not.toHaveAttribute('aria-activedescendant', /.+/);
  });

  test('walking the whole list reaches the rows, and a click removes one too', async ({ page }) => {
    await setContent(page, CREATABLE());
    await input(page).focus();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('PageDown');
    await expect(rows(page).last()).toHaveAttribute('data-state', /active/);
    await page.keyboard.press('Enter');
    await expect.poll(() => value(page)).toEqual(['Kiwi', 'apple']);
    await page.getByRole('option', { name: 'Kiwi' }).click();
    await expect.poll(() => value(page)).toEqual(['apple']);
    await expect.poll(() => labels(page)).toEqual(['Apple', 'Banana', 'Cherry']);
    await expect(input(page)).toBeFocused();
  });

  test('a value created now gets its row, and its text offers nothing to create', async ({
    page,
  }) => {
    await setContent(page, CREATABLE());
    await input(page).focus();
    await page.keyboard.type('Fig');
    await page.keyboard.press('Enter');
    await expect.poll(() => value(page)).toEqual(['Kiwi', 'apple', 'Mango', 'Fig']);
    // The field redraws empty a frame after the value changes: a word typed before that frame
    // is added to the old one ("Figfig"; seen when a full run delayed the frame, 2026-12-13).
    await expect(input(page)).toHaveValue('');
    await page.keyboard.type('fig');
    await expect.poll(() => labels(page)).toEqual(['Fig']);
    expect(await selected(page)).toEqual(['Fig']);
  });

  test('under filterMode="none" the rows are matched by contains', async ({ page }) => {
    await setContent(page, CREATABLE('filter-mode="none"'));
    await input(page).focus();
    await page.keyboard.type('ng');
    await expect
      .poll(() => labels(page))
      .toEqual(['Apple', 'Banana', 'Cherry', 'Mango', '+ Create “ng”']);
  });

  test('the rows stay out of the last group of options', async ({ page }) => {
    await setContent(page, CREATABLE());
    await page
      .locator('#cb empty-tortilla-combobox-option')
      .evaluateAll((els) =>
        els.forEach((el) => ((el as unknown as { group: string }).group = 'Fruit')),
      );
    await input(page).click();
    await expect.poll(() => labels(page)).toEqual(['Apple', 'Banana', 'Cherry', 'Kiwi', 'Mango']);
    const inGroup = await rows(page).evaluateAll((els) =>
      els.map((el) => el.closest('[role="group"]') !== null),
    );
    expect(inGroup).toEqual([true, true, true, false, false]);
  });

  test('a strict multi-select lists no row for a value that has no option', async ({ page }) => {
    await setContent(page, CREATABLE().replace('allow-custom-value', ''));
    await input(page).click();
    await expect.poll(() => labels(page)).toEqual(['Apple', 'Banana', 'Cherry']);
  });

  test('read-only: the list does not open, so no row removes a value', async ({ page }) => {
    await setContent(page, CREATABLE('readonly'));
    await input(page).click();
    await page.keyboard.press('ArrowDown');
    await expect(page.locator('#cb [data-part="listbox"] [data-part="panel"]')).toBeHidden();
    await expect(page.locator('#cb [data-part="chip"]')).toHaveCount(3);
  });
});

/**
 * When a confirmation is written. A reader answers some changes itself first: after a removal
 * one that follows the list's selection moves to a value still selected, and when the row
 * under the cursor is gone (the create row, a created value's own row) the input is presented
 * again. A message written at that instant is dropped (Orca, 2026-12-12), so those wait the
 * moment a pick that closes the list waits; an option added, and a value created by Enter
 * with nothing highlighted, change nothing a reader answers and are said at once.
 */
test.describe('empty-tortilla-combobox multiple: when a confirmation is written', () => {
  /** From now on: the time from each Change to the announcer's next message, and its text. */
  const watch = (page: Page) =>
    page.evaluate(() => {
      const host = document.querySelector('#cb')!;
      const lane = host.querySelector('[data-part="announcer"]')!;
      const log: { text: string; ms: number }[] = [];
      (window as unknown as { confirmations: typeof log }).confirmations = log;
      let changed: number | undefined;
      host.addEventListener('emptyTortillaComboboxChange', () => (changed = performance.now()));
      new MutationObserver(() => {
        const entries = lane.querySelectorAll('[data-lane="polite"] > div');
        const text = entries[entries.length - 1]?.textContent?.trim();
        if (!text || changed === undefined) return;
        log.push({ text, ms: Math.round(performance.now() - changed) });
        changed = undefined;
      }).observe(lane, { childList: true, subtree: true, characterData: true });
    });
  const confirmations = (page: Page) =>
    page.evaluate(
      () => (window as unknown as { confirmations: { text: string; ms: number }[] }).confirmations,
    );
  /** The confirmation of the latest change, once it is written. */
  const last = async (page: Page, text: string) => {
    await expect.poll(async () => (await confirmations(page)).at(-1)?.text).toBe(text);
    return (await confirmations(page)).at(-1)!.ms;
  };

  test('an option added is said at once, its removal a moment later', async ({ page }) => {
    await setContent(page, CREATABLE());
    await watch(page);
    await input(page).focus();
    await page.keyboard.type('ban');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    expect(await last(page, 'Banana selected')).toBeLessThan(300);
    // The cursor is still on the option: Enter again removes it.
    await page.keyboard.press('Enter');
    expect(await last(page, 'Banana removed')).toBeGreaterThanOrEqual(350);
    await expect.poll(() => value(page)).toEqual(['Kiwi', 'apple', 'Mango']);
  });

  test('a created value’s row, gone from under the cursor: said a moment later', async ({
    page,
  }) => {
    await setContent(page, CREATABLE());
    await watch(page);
    await input(page).focus();
    await page.keyboard.type('man');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    expect(await last(page, 'Mango removed')).toBeGreaterThanOrEqual(350);
  });

  test('created by Enter alone: at once; by the create row under the cursor: a moment later', async ({
    page,
  }) => {
    await setContent(page, CREATABLE());
    await watch(page);
    await input(page).focus();
    await page.keyboard.type('Fig');
    await page.keyboard.press('Enter');
    expect(await last(page, 'Fig created')).toBeLessThan(300);
    // The confirmation is written before the field redraws empty: wait for that frame, or
    // "Plum" is added to "Fig" (seen when a full run delayed the frame, 2026-12-13).
    await expect(input(page)).toHaveValue('');
    await page.keyboard.type('Plum');
    await page.keyboard.press('ArrowDown');
    await expect(rows(page).last()).toHaveAttribute('data-state', /active/);
    await page.keyboard.press('Enter');
    expect(await last(page, 'Plum created')).toBeGreaterThanOrEqual(350);
    await expect.poll(() => value(page)).toEqual(['Kiwi', 'apple', 'Mango', 'Fig', 'Plum']);
  });

  test('typing on drops a removal still waiting to be said', async ({ page }) => {
    await setContent(page, CREATABLE());
    await watch(page);
    await input(page).focus();
    await page.keyboard.type('man');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await page.keyboard.type('a');
    await expect.poll(() => value(page)).toEqual(['Kiwi', 'apple']);
    await page.waitForTimeout(700);
    expect((await confirmations(page)).map((c) => c.text)).not.toContain('Mango removed');
  });

  test('a chip’s remove button: said a moment later, with focus back in the input', async ({
    page,
  }) => {
    await setContent(page, CREATABLE());
    await watch(page);
    // As a reader's cursor presses it: focus on the button (no Tab reaches it), then Enter.
    // Focus comes back to the input and the reader presents it: said at once, the confirmation
    // was dropped by Orca and came before the field's own reading in NVDA (2026-12-12).
    await page.getByRole('button', { name: 'Remove Kiwi' }).focus();
    await page.keyboard.press('Enter');
    await expect(input(page)).toBeFocused();
    expect(await last(page, 'Kiwi removed')).toBeGreaterThanOrEqual(350);
    await expect.poll(() => value(page)).toEqual(['apple', 'Mango']);
    // By mouse, the same.
    await page.getByRole('button', { name: 'Remove Apple' }).click();
    await expect(input(page)).toBeFocused();
    expect(await last(page, 'Apple removed')).toBeGreaterThanOrEqual(350);
    await expect.poll(() => value(page)).toEqual(['Mango']);
  });

  test('Backspace in the empty input keeps focus where it is: said at once', async ({ page }) => {
    await setContent(page, CREATABLE());
    await watch(page);
    await input(page).focus();
    await page.keyboard.press('Backspace');
    expect(await last(page, 'Mango removed')).toBeLessThan(300);
    await expect.poll(() => value(page)).toEqual(['Kiwi', 'apple']);
  });
});

/**
 * A touch screen reader activates a row by focusing it and clicking it (see
 * `combobox.reader-pick.e2e.ts`). A created value's row is gone with that pick, and the
 * reader's cursor with it: TalkBack then falls to the top of the page (2026-12-12). So the
 * input is presented again, by a focus change, as after a pick that closes the list; here the
 * list stays open.
 */
test.describe('empty-tortilla-combobox: a created value’s row removed through a screen reader', () => {
  const record = (page: Page) =>
    page.evaluate(() => {
      const log: string[] = [];
      (window as unknown as { focusLog: string[] }).focusLog = log;
      const field = document.querySelector('#cb input')!;
      field.addEventListener('focusin', () => log.push('in'));
      field.addEventListener('focusout', () => log.push('out'));
      for (const kind of ['Blur', 'Focus', 'Change', 'Close']) {
        document.addEventListener(`emptyTortillaCombobox${kind}`, () => log.push(kind));
      }
    });
  const log = (page: Page) =>
    page.evaluate(() => (window as unknown as { focusLog: string[] }).focusLog.slice());
  /** What a screen reader's activation of a row does: focus it, then press and click it. */
  const readerActivate = async (page: Page, name: string) => {
    const row = page.getByRole('option', { name, exact: true });
    const box = (await row.boundingBox())!;
    await row.evaluate((el: HTMLElement) => el.focus());
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  };

  test('the value goes, the input is left and taken back, and the list stays open', async ({
    page,
  }) => {
    await setContent(page, CREATABLE());
    await input(page).focus();
    await page.keyboard.press('ArrowDown');
    await expect.poll(() => labels(page)).toEqual(['Apple', 'Banana', 'Cherry', 'Kiwi', 'Mango']);
    await record(page);
    await readerActivate(page, 'Kiwi');
    await expect.poll(() => value(page)).toEqual(['apple', 'Mango']);
    await expect(input(page)).toBeFocused();
    await expect.poll(() => said(page)).toEqual(['Kiwi removed']);
    await expect.poll(() => labels(page)).toEqual(['Apple', 'Banana', 'Cherry', 'Mango']);
    // Out to the row and back (the hand-over), then out and back again: the presentation.
    expect((await log(page)).filter((e) => e === 'out')).toHaveLength(2);
    expect((await log(page)).filter((e) => e === 'in')).toHaveLength(2);
    // Neither is the combobox being left: no Blur, no Focus, no Close; one Change.
    expect((await log(page)).filter((e) => !['in', 'out'].includes(e))).toEqual(['Change']);
  });

  test('an option’s row stays under the cursor: the input is not left for it', async ({ page }) => {
    await setContent(page, CREATABLE());
    await input(page).focus();
    await page.keyboard.press('ArrowDown');
    await expect.poll(() => labels(page)).toEqual(['Apple', 'Banana', 'Cherry', 'Kiwi', 'Mango']);
    await record(page);
    await readerActivate(page, 'Apple');
    await expect.poll(() => value(page)).toEqual(['Kiwi', 'Mango']);
    await page.waitForTimeout(400);
    await expect(input(page)).toBeFocused();
    expect((await log(page)).filter((e) => e === 'out')).toHaveLength(1);
    expect((await log(page)).filter((e) => !['in', 'out'].includes(e))).toEqual(['Change']);
  });

  test('a mouse click on the row is not a reader’s: the input is never left', async ({ page }) => {
    await setContent(page, CREATABLE());
    await input(page).click();
    await expect.poll(() => labels(page)).toEqual(['Apple', 'Banana', 'Cherry', 'Kiwi', 'Mango']);
    await record(page);
    await page.getByRole('option', { name: 'Kiwi', exact: true }).click();
    await expect.poll(() => value(page)).toEqual(['apple', 'Mango']);
    await page.waitForTimeout(400);
    await expect(input(page)).toBeFocused();
    expect((await log(page)).filter((e) => e === 'out')).toHaveLength(0);
  });
});
