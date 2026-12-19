import type { Page } from '@playwright/test';
import { test, expect } from '../../../e2e-fixtures';
import { afterFrames, setContent, spyOnEvent, runAxe } from '../../../e2e-utils';

/**
 * `multiple`: the chips are a grid the arrow keys walk, as tag-input's tags are. ArrowLeft
 * from the start of the input goes onto the last chip; on a chip the arrows, Home and End move,
 * Backspace and Delete remove, Escape and ArrowRight past the last go back to the input. The
 * input stays the field's one Tab stop, and a move inside the field is not the field being left.
 */
const MULTI = (attrs = '', value = '["apple","banana","cherry"]') => `
  <button id="before">Before</button>
  <empty-tortilla-combobox id="cb" label="Fruit" multiple ${attrs} value='${value}'>
    <empty-tortilla-combobox-option value="apple" label="Apple"></empty-tortilla-combobox-option>
    <empty-tortilla-combobox-option value="banana" label="Banana"></empty-tortilla-combobox-option>
    <empty-tortilla-combobox-option value="cherry" label="Cherry"></empty-tortilla-combobox-option>
    <empty-tortilla-combobox-option value="date" label="Date"></empty-tortilla-combobox-option>
  </empty-tortilla-combobox>
  <button id="after">After</button>
`;

const input = (page: Page) => page.locator('#cb [data-part="input"]');
const cells = (page: Page) => page.locator('#cb [data-part="chip-text"]');
const cell = (page: Page, text: string) => cells(page).filter({ hasText: text });
const said = (page: Page) =>
  page
    .locator('#cb [data-part="announcer"] [data-lane="polite"] > div')
    .evaluateAll((els) => els.map((el) => el.textContent));
/** Every element that held focus since the call, by a short name; `body` is focus dropped. */
const watchFocus = async (page: Page) => {
  await page.evaluate(() => {
    const seen: string[] = [];
    (window as unknown as { __focus: string[] }).__focus = seen;
    const name = (el: Element | null) =>
      !el || el === document.body
        ? 'body'
        : el.getAttribute('data-part') === 'chip-text'
          ? `chip:${el.textContent}`
          : (el.getAttribute('data-part') ?? el.id);
    document.addEventListener('focusin', (e) => seen.push(name(e.target as Element)), true);
    // A focused element that is removed fires no focusin on the body: sample each frame too.
    const tick = () => {
      if (document.activeElement === document.body && seen.at(-1) !== 'body') seen.push('body');
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  return () => page.evaluate(() => (window as unknown as { __focus: string[] }).__focus);
};

test.describe('empty-tortilla-combobox: the arrow keys walk the chips', () => {
  test('ArrowLeft from the start of the input goes onto the last chip; the arrows, Home and End move; ArrowRight past the last and Escape go back', async ({
    page,
  }) => {
    await setContent(page, MULTI());
    await input(page).focus();
    await page.keyboard.press('ArrowLeft');
    await expect(cell(page, 'Cherry')).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await expect(cell(page, 'Banana')).toBeFocused();
    // Up and Down are a reader's row keys: each chip is a row.
    await page.keyboard.press('ArrowUp');
    await expect(cell(page, 'Apple')).toBeFocused();
    // The first chip is the end of the way back.
    await page.keyboard.press('ArrowLeft');
    await expect(cell(page, 'Apple')).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(cell(page, 'Banana')).toBeFocused();
    await page.keyboard.press('End');
    await expect(cell(page, 'Cherry')).toBeFocused();
    await page.keyboard.press('Home');
    await expect(cell(page, 'Apple')).toBeFocused();
    await page.keyboard.press('End');
    await page.keyboard.press('ArrowRight');
    await expect(input(page)).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await expect(cell(page, 'Cherry')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(input(page)).toBeFocused();
    // Nothing was removed on the way, and Escape on a chip cleared nothing.
    await expect(cells(page)).toHaveText(['Apple', 'Banana', 'Cherry']);
  });

  test('only from the very start of the text, and never with Shift', async ({ page }) => {
    await setContent(page, MULTI());
    await input(page).focus();
    await page.keyboard.type('da');
    await page.keyboard.press('ArrowLeft');
    await expect(input(page)).toBeFocused();
    // Shift+ArrowLeft selects text: with the caret at the start it selects nothing, and stays.
    await page.keyboard.press('Home');
    await page.keyboard.press('Shift+ArrowLeft');
    await expect(input(page)).toBeFocused();
    // A selection that starts at 0 is not a caret at the start.
    await page.keyboard.press('Shift+End');
    await page.keyboard.press('ArrowLeft');
    await expect(input(page)).toBeFocused();
    // Caret at 0 now (the selection collapsed to its start): the next one walks.
    await page.keyboard.press('ArrowLeft');
    await expect(cell(page, 'Cherry')).toBeFocused();
    // The text typed is kept for the way back in a field that takes free text; a plain
    // multi-select's query goes with its list.
    await expect(input(page)).toHaveValue('');
  });

  test('the list closes on the way, and coming back does not reopen it', async ({ page }) => {
    await setContent(page, MULTI('open-on-focus'));
    const opens = await spyOnEvent(page, 'emptyTortillaComboboxOpen');
    const closes = await spyOnEvent(page, 'emptyTortillaComboboxClose');
    await input(page).focus();
    await expect(input(page)).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('ArrowLeft');
    await expect(cell(page, 'Cherry')).toBeFocused();
    await expect(input(page)).toHaveAttribute('aria-expanded', 'false');
    await page.keyboard.press('ArrowRight');
    await expect(input(page)).toBeFocused();
    await expect(input(page)).toHaveAttribute('aria-expanded', 'false');
    expect((await opens()).length).toBe(1);
    expect((await closes()).length).toBe(1);
    // The input's own keys still open it.
    await page.keyboard.press('ArrowDown');
    await expect(input(page)).toHaveAttribute('aria-expanded', 'true');
  });

  test('Backspace removes the chip and goes to the one before, Delete to the one after; focus is never dropped on the page', async ({
    page,
  }) => {
    await setContent(page, MULTI('', '["apple","banana","cherry","date"]'));
    const changes = await spyOnEvent(page, 'emptyTortillaComboboxChange');
    await input(page).focus();
    const focus = await watchFocus(page);
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowLeft');
    await expect(cell(page, 'Cherry')).toBeFocused();
    await page.keyboard.press('Backspace');
    await expect(cell(page, 'Banana')).toBeFocused();
    await expect(cells(page)).toHaveText(['Apple', 'Banana', 'Date']);
    await page.keyboard.press('Delete');
    await expect(cell(page, 'Date')).toBeFocused();
    await expect(cells(page)).toHaveText(['Apple', 'Date']);
    // Delete on the last: nothing after it, so the one before.
    await page.keyboard.press('Delete');
    await expect(cell(page, 'Apple')).toBeFocused();
    // Backspace on the first and only: the input.
    await page.keyboard.press('Backspace');
    await expect(input(page)).toBeFocused();
    await expect(cells(page)).toHaveCount(0);
    expect(await changes()).toEqual([
      ['apple', 'banana', 'date'],
      ['apple', 'date'],
      ['apple'],
      [],
    ]);
    // Two frames on, so a drop would have been sampled.
    await page.evaluate(
      () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
    );
    expect(await focus()).toEqual([
      'chip:Date',
      'chip:Cherry',
      'chip:Banana',
      'chip:Date',
      'chip:Apple',
      'input',
    ]);
    // With no value left there is no grid, and nothing more to say about reaching one.
    await expect(page.locator('#cb [data-part="chips"]')).not.toHaveAttribute('role', /.*/);
    await expect(input(page)).not.toHaveAttribute('aria-describedby', /.*/);
  });

  test('a held Delete: each press goes by the values, not by chips still on the page', async ({
    page,
  }) => {
    // Two keydowns in one task: the second comes before the render the first asked for, and
    // the page still shows the removed chip. Focus sent there would be dropped with it.
    await setContent(page, MULTI('', '["apple","banana","cherry","date"]'));
    await input(page).focus();
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('Home');
    await expect(cell(page, 'Apple')).toBeFocused();
    const focus = await watchFocus(page);
    await page.evaluate(() => {
      const press = () =>
        document.activeElement!.dispatchEvent(
          new KeyboardEvent('keydown', { key: 'Delete', bubbles: true, cancelable: true }),
        );
      press();
      press();
      press();
    });
    await expect(cells(page)).toHaveText(['Date']);
    await expect(cell(page, 'Date')).toBeFocused();
    // Backspace twice the same way: the second finds no value left, and nothing breaks.
    await page.evaluate(() => {
      for (let i = 0; i < 2; i++)
        document.activeElement!.dispatchEvent(
          new KeyboardEvent('keydown', { key: 'Backspace', bubbles: true, cancelable: true }),
        );
    });
    await expect(input(page)).toBeFocused();
    await expect(cells(page)).toHaveCount(0);
    await page.evaluate(
      () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
    );
    expect(await focus()).toEqual(['chip:Banana', 'chip:Cherry', 'chip:Date', 'input']);
  });

  test('a removal from a chip is said once focus has moved, not at the press', async ({ page }) => {
    await setContent(page, MULTI());
    await input(page).focus();
    await page.keyboard.press('ArrowLeft');
    await expect(cell(page, 'Cherry')).toBeFocused();
    const at = Date.now();
    await page.keyboard.press('Delete');
    await expect(cell(page, 'Banana')).toBeFocused();
    expect(await said(page)).toEqual([]);
    await expect.poll(() => said(page)).toEqual(['Cherry removed']);
    expect(Date.now() - at).toBeGreaterThanOrEqual(350);
  });

  test('a prevented removal keeps the chip and focus where they are, and says nothing', async ({
    page,
  }) => {
    await setContent(page, MULTI());
    await page.evaluate(() =>
      document.addEventListener('emptyTortillaComboboxChange', (e) => e.preventDefault()),
    );
    await input(page).focus();
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('Delete');
    await expect(cell(page, 'Banana')).toBeFocused();
    await expect(cells(page)).toHaveText(['Apple', 'Banana', 'Cherry']);
    await page.waitForTimeout(600);
    expect(await said(page)).toEqual([]);
  });

  test('the input is the one Tab stop: Tab passes the chips, and Tab from a chip goes to the input', async ({
    page,
  }) => {
    await setContent(page, MULTI('clearable'));
    await page.locator('#before').focus();
    await page.keyboard.press('Tab');
    await expect(input(page)).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('#after')).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(input(page)).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await expect(cell(page, 'Cherry')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(input(page)).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('Shift+Tab');
    await expect(page.locator('#before')).toBeFocused();
  });

  test('the field’s box takes a reader’s focus for the input while there are chips: one arrival, one Tab stop still', async ({
    page,
  }) => {
    await setContent(page, MULTI());
    const box = page.locator('#cb [data-part="input-wrapper"]');
    await expect(box).toHaveAttribute('tabindex', '-1');
    await page.evaluate(() => {
      const log: string[] = [];
      (window as unknown as { __log: string[] }).__log = log;
      const host = document.getElementById('cb')!;
      host.addEventListener('emptyTortillaComboboxFocus', () => log.push('Focus'));
      host.addEventListener('emptyTortillaComboboxBlur', () => log.push('Blur'));
      document.body.addEventListener('focusout', (e) => {
        if (host.contains(e.target as Node)) log.push('focusout');
      });
      document.body.addEventListener('focusin', (e) => {
        if (host.contains(e.target as Node)) log.push('focusin');
      });
    });
    const log = () => page.evaluate(() => (window as unknown as { __log: string[] }).__log);
    await page.locator('#before').focus();
    // What NVDA's Tab does in browse mode: focus, by script, on the first thing after its
    // cursor that takes it. Before the box took it that was the first chip (Chrome), or the
    // grid, which Firefox reports as focusable and which cannot take it: the Tab did nothing.
    await box.evaluate((el: HTMLElement) => el.focus());
    await expect(input(page)).toBeFocused();
    // One arrival, as by Tab: the step through the box is inside the field.
    expect(await log()).toEqual(['Focus', 'focusin']);
    // The same while the field already holds focus, on the input or on a chip: nothing is heard.
    await box.evaluate((el: HTMLElement) => el.focus());
    await expect(input(page)).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await expect(cell(page, 'Cherry')).toBeFocused();
    await box.evaluate((el: HTMLElement) => el.focus());
    await expect(input(page)).toBeFocused();
    expect(await log()).toEqual(['Focus', 'focusin']);
    // The box is not a Tab stop.
    await page.keyboard.press('Shift+Tab');
    await expect(page.locator('#before')).toBeFocused();
    expect(await log()).toEqual(['Focus', 'focusin', 'Blur', 'focusout']);
    await page.keyboard.press('Tab');
    await expect(input(page)).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('#after')).toBeFocused();
  });

  test('the box takes no focus without chips, when disabled, or once the last chip is gone', async ({
    page,
  }) => {
    const box = page.locator('#cb [data-part="input-wrapper"]');
    await setContent(page, MULTI('', '[]'));
    expect(await box.getAttribute('tabindex')).toBeNull();
    await setContent(page, MULTI('disabled'));
    expect(await box.getAttribute('tabindex')).toBeNull();
    await setContent(page, MULTI('readonly'));
    await expect(box).toHaveAttribute('tabindex', '-1');
    await setContent(page, MULTI('', '["apple"]'));
    await expect(box).toHaveAttribute('tabindex', '-1');
    await input(page).focus();
    await page.keyboard.press('Backspace');
    await expect(cells(page)).toHaveCount(0);
    await expect(box).not.toHaveAttribute('tabindex');
    await expect(input(page)).toBeFocused();
  });

  test('a press on the box itself does what it does without chips: the input loses focus and nothing takes it', async ({
    page,
  }) => {
    const PADDED = '<style>#cb [data-part="input-wrapper"] { padding: 16px; }</style>';
    const pressBox = async () => {
      await input(page).focus();
      await page.keyboard.type('a');
      await expect(input(page)).toHaveAttribute('aria-expanded', 'true');
      // The padding: the box itself, none of its children.
      await page.locator('#cb [data-part="input-wrapper"]').click({ position: { x: 4, y: 4 } });
      // The list closes in the render after the press: read once that has painted, or the two
      // reads below can land on either side of it and differ.
      await afterFrames(page);
      return page.evaluate(() => ({
        active: document.activeElement?.tagName,
        expanded: document.querySelector('#cb [data-part="input"]')?.getAttribute('aria-expanded'),
      }));
    };
    await setContent(page, PADDED + MULTI('', '[]'));
    const without = await pressBox();
    await setContent(page, PADDED + MULTI());
    const withChips = await pressBox();
    expect(withChips).toEqual(without);
    expect(withChips.active).toBe('BODY');
  });

  test('a move between the input and a chip is not the field being left: no Blur, no Focus, no focusout above the host', async ({
    page,
  }) => {
    await setContent(page, MULTI());
    await page.evaluate(() => {
      const log: string[] = [];
      (window as unknown as { __log: string[] }).__log = log;
      const host = document.getElementById('cb')!;
      host.addEventListener('emptyTortillaComboboxFocus', () => log.push('Focus'));
      host.addEventListener('emptyTortillaComboboxBlur', () => log.push('Blur'));
      // What an ancestor that checks on blur hears.
      document.body.addEventListener('focusout', (e) => {
        if (host.contains(e.target as Node)) log.push('focusout');
      });
      document.body.addEventListener('focusin', (e) => {
        if (host.contains(e.target as Node)) log.push('focusin');
      });
    });
    const log = () => page.evaluate(() => (window as unknown as { __log: string[] }).__log);
    await page.locator('#before').focus();
    await page.keyboard.press('Tab');
    expect(await log()).toEqual(['Focus', 'focusin']);
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('End');
    await page.keyboard.press('ArrowRight');
    await expect(input(page)).toBeFocused();
    expect(await log()).toEqual(['Focus', 'focusin']);
    await expect(
      page.locator('#cb [data-empty-tortilla-component-name="combobox"]'),
    ).toHaveAttribute('data-state', 'focused');
    // Left for real from a chip: reported once, as the input's own blur would have been.
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('Shift+Tab');
    await expect(page.locator('#before')).toBeFocused();
    expect(await log()).toEqual(['Focus', 'focusin', 'Blur', 'focusout']);
    await expect(
      page.locator('#cb [data-empty-tortilla-component-name="combobox"]'),
    ).not.toHaveAttribute('data-state', 'focused');
  });

  test('under RTL the arrow back is ArrowRight', async ({ page }) => {
    await setContent(page, `<div dir="rtl">${MULTI()}</div>`);
    await input(page).focus();
    await page.keyboard.press('ArrowLeft');
    await expect(input(page)).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(cell(page, 'Cherry')).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(cell(page, 'Banana')).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowLeft');
    await expect(input(page)).toBeFocused();
  });

  test('read-only: the chips are reached and read, and no key removes one', async ({ page }) => {
    await setContent(page, MULTI('readonly'));
    await input(page).focus();
    await page.keyboard.press('ArrowLeft');
    await expect(cell(page, 'Cherry')).toBeFocused();
    await page.keyboard.press('Delete');
    await page.keyboard.press('Backspace');
    await expect(cell(page, 'Cherry')).toBeFocused();
    await expect(cells(page)).toHaveText(['Apple', 'Banana', 'Cherry']);
    await page.keyboard.press('Escape');
    await expect(input(page)).toBeFocused();
  });

  test('keys with Alt, Ctrl or Meta are not the chip’s', async ({ page }) => {
    await setContent(page, MULTI());
    await input(page).focus();
    await page.keyboard.press('ArrowLeft');
    const chip = cell(page, 'Cherry');
    await expect(chip).toBeFocused();
    for (const init of [
      { key: 'ArrowLeft', altKey: true },
      { key: 'Backspace', ctrlKey: true },
      { key: 'Home', metaKey: true },
    ]) {
      const prevented = await chip.evaluate(
        (el, i) =>
          !el.dispatchEvent(
            new KeyboardEvent('keydown', { ...i, bubbles: true, cancelable: true }),
          ),
        init,
      );
      expect(prevented).toBe(false);
    }
    await expect(chip).toBeFocused();
    await expect(cells(page)).toHaveText(['Apple', 'Banana', 'Cherry']);
  });

  test('a press on a chip’s text moves focus nowhere, and its button still removes', async ({
    page,
  }) => {
    await setContent(page, MULTI());
    await input(page).focus();
    await cell(page, 'Banana').click();
    await expect(input(page)).toBeFocused();
    await page.getByRole('button', { name: 'Remove Banana' }).click();
    await expect(input(page)).toBeFocused();
    await expect(cells(page)).toHaveText(['Apple', 'Cherry']);
  });

  test('the grid in the accessibility tree: named, a row per value, two cells each; axe passes with a chip focused', async ({
    page,
    browserName,
  }) => {
    await setContent(page, MULTI());
    const grid = page.getByRole('grid', { name: 'Fruit selected values' });
    await expect(grid.getByRole('row')).toHaveCount(3);
    await expect(grid.getByRole('gridcell')).toHaveCount(6);
    await expect(grid.getByRole('button', { name: 'Remove Apple' })).toHaveCount(1);
    await expect(input(page)).toHaveAccessibleDescription(
      'Arrow back from the start of the field to reach the selected values',
    );
    await input(page).focus();
    await page.keyboard.press('ArrowLeft');
    await expect(cell(page, 'Cherry')).toHaveAccessibleDescription(
      'Delete or Backspace removes the value',
    );
    expect((await runAxe(page)).violations).toEqual([]);
    test.skip(browserName !== 'chromium', 'the full tree is read through CDP');
    const cdp = await page.context().newCDPSession(page);
    const { nodes } = (await cdp.send('Accessibility.getFullAXTree')) as {
      nodes: Array<{ role?: { value?: string }; ignored?: boolean }>;
    };
    const roles = nodes.filter((n) => !n.ignored).map((n) => n.role?.value);
    expect(roles.filter((r) => r === 'grid')).toHaveLength(1);
    expect(roles.filter((r) => r === 'row')).toHaveLength(3);
    expect(roles.filter((r) => r === 'gridcell')).toHaveLength(6);
  });
});
