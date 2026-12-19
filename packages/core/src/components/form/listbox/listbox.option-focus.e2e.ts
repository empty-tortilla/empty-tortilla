import { test, expect } from '../../../e2e-fixtures';
import { setContent, spyOnEvent } from '../../../e2e-utils';

/**
 * Options are focusable, never Tab stops (see the listbox's class doc). A screen reader's
 * activation of an option focuses it, then clicks it (TalkBack's double-tap, a desktop reader's
 * click from its reading cursor): `focus()` here stands for the first half.
 */
const FRUIT = `
  <button id="before">Before</button>
  <empty-tortilla-listbox id="lb" aria-label="Fruit">
    <empty-tortilla-listbox-option value="apple" label="Apple"></empty-tortilla-listbox-option>
    <empty-tortilla-listbox-option value="banana" label="Banana"></empty-tortilla-listbox-option>
    <empty-tortilla-listbox-option value="cherry" label="Cherry" disabled></empty-tortilla-listbox-option>
    <empty-tortilla-listbox-option value="date" label="Date"></empty-tortilla-listbox-option>
  </empty-tortilla-listbox>
  <button id="after">After</button>
`;

const LIST = '#lb [role="listbox"]';
const option = (n: number) => `#lb [role="option"] >> nth=${n}`;
const focusOption = (page: import('@playwright/test').Page, selector: string, n: number) =>
  page.evaluate(
    ([s, i]) =>
      (document.querySelectorAll<HTMLElement>(s as string)[i as number] as HTMLElement).focus(),
    [selector, n],
  );
const activeDescendant = (page: import('@playwright/test').Page, selector = LIST) =>
  page.evaluate((s) => {
    const id = document.querySelector(s)!.getAttribute('aria-activedescendant');
    return id ? document.getElementById(id)!.textContent!.trim() : null;
  }, selector);

test.describe('listbox options: focusable, never Tab stops', { tag: '@mobile' }, () => {
  test('every option carries tabindex="-1", slotted or data-driven, and Tab still meets one stop', async ({
    page,
  }) => {
    await setContent(
      page,
      `${FRUIT}<empty-tortilla-listbox id="data" aria-label="Sizes"></empty-tortilla-listbox>`,
    );
    await page.evaluate(() => {
      (document.getElementById('data') as unknown as { options: unknown }).options = [
        { value: 's', label: 'Small' },
        { value: 'm', label: 'Medium', disabled: true },
      ];
    });
    await expect(page.locator('#data [role="option"]')).toHaveCount(2);
    expect(
      await page.evaluate(() =>
        Array.from(document.querySelectorAll('[role="option"]')).map((o) =>
          o.getAttribute('tabindex'),
        ),
      ),
    ).toEqual(['-1', '-1', '-1', '-1', '-1', '-1']);
    await page.locator('#before').focus();
    await page.keyboard.press('Tab');
    await expect(page.locator(LIST)).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('#after')).toBeFocused();
  });

  test('focus landing on an option goes to the list with the cursor on that option; nothing is selected', async ({
    page,
  }) => {
    await setContent(page, FRUIT);
    const change = await spyOnEvent(page, 'emptyTortillaListboxChange');
    await focusOption(page, '#lb [role="option"]', 1);
    await expect(page.locator(LIST)).toBeFocused();
    await expect.poll(() => activeDescendant(page)).toBe('Banana');
    await expect(page.locator(option(1))).toHaveAttribute('aria-selected', 'false');
    expect(await change()).toEqual([]);
    // The keys go on from there, as from any cursor.
    await page.keyboard.press('ArrowUp');
    await expect.poll(() => activeDescendant(page)).toBe('Apple');
    await expect(page.locator(option(0))).toHaveAttribute('aria-selected', 'true');
  });

  test('the click that follows selects it (a reader activates in two steps)', async ({ page }) => {
    await setContent(page, FRUIT);
    const change = await spyOnEvent(page, 'emptyTortillaListboxChange');
    await page.evaluate(() => {
      const banana = document.querySelectorAll<HTMLElement>('#lb [role="option"]')[1];
      banana.focus();
      banana.click();
    });
    await expect(page.locator(option(1))).toHaveAttribute('aria-selected', 'true');
    expect(await change()).toEqual(['banana']);
    await expect(page.locator(LIST)).toBeFocused();
  });

  test('focus without a click leaves the list as it was once focus moves on', async ({ page }) => {
    await setContent(page, FRUIT);
    await focusOption(page, '#lb [role="option"]', 1);
    await expect.poll(() => activeDescendant(page)).toBe('Banana');
    await page.keyboard.press('Tab');
    await expect(page.locator('#after')).toBeFocused();
    // The cursor was lent: no active option, no selection.
    await expect.poll(() => activeDescendant(page)).toBe(null);
    expect(
      await page.evaluate(
        () => (document.getElementById('lb') as unknown as { value: unknown }).value ?? null,
      ),
    ).toBe(null);
  });

  test('a disabled option hands focus on without taking the cursor', async ({ page }) => {
    await setContent(page, FRUIT.replace('id="lb"', 'id="lb" value="apple"'));
    await focusOption(page, '#lb [role="option"]', 2);
    await expect(page.locator(LIST)).toBeFocused();
    await expect.poll(() => activeDescendant(page)).toBe('Apple');
    await expect(page.locator(option(2))).toHaveAttribute('data-state', 'disabled');
  });

  test('a pointer press ends with focus on the list and the pressed option selected', async ({
    page,
  }) => {
    await setContent(page, FRUIT);
    await page.locator(option(3)).click();
    await expect(page.locator(LIST)).toBeFocused();
    await expect(page.locator(option(3))).toHaveAttribute('aria-selected', 'true');
    // And again with the list already focused: the press lands on the option first.
    await page.locator(option(0)).click();
    await expect(page.locator(LIST)).toBeFocused();
    await expect(page.locator(option(0))).toHaveAttribute('aria-selected', 'true');
  });

  test('multiple: focus on an option moves the cursor only; the click toggles it', async ({
    page,
  }) => {
    await setContent(page, FRUIT.replace('id="lb"', 'id="lb" multiple'));
    await focusOption(page, '#lb [role="option"]', 3);
    await expect(page.locator(LIST)).toBeFocused();
    await expect.poll(() => activeDescendant(page)).toBe('Date');
    await expect(page.locator(option(3))).toHaveAttribute('aria-selected', 'false');
    await page.keyboard.press('Space');
    await expect(page.locator(option(3))).toHaveAttribute('aria-selected', 'true');
  });

  test('combobox: an option takes focus, the input gets it back, the list stays open and the click picks', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-combobox id="cb" label="Fruit">
         <empty-tortilla-combobox-option value="apple" label="Apple"></empty-tortilla-combobox-option>
         <empty-tortilla-combobox-option value="banana" label="Banana"></empty-tortilla-combobox-option>
       </empty-tortilla-combobox>`,
    );
    const blur = await spyOnEvent(page, 'emptyTortillaComboboxBlur');
    const focus = await spyOnEvent(page, 'emptyTortillaComboboxFocus');
    const input = page.locator('#cb input');
    await input.focus();
    await page.keyboard.press('ArrowDown');
    await expect(page.locator('#cb [role="option"]')).toHaveCount(2);
    const focusEvents = (await focus()).length;
    await focusOption(page, '#cb [role="option"]', 1);
    await expect(input).toBeFocused();
    await expect(page.locator('#cb [role="option"]')).toHaveCount(2);
    // The option the reader is on is the active one, as a hover makes it.
    await expect.poll(() => activeDescendant(page, '#cb input')).toBe('Banana');
    // Not a blur the consumer hears about, nor a second focus.
    expect((await blur()).length).toBe(0);
    expect((await focus()).length).toBe(focusEvents);
    await page.locator('#cb [role="option"] >> nth=1').click();
    await expect(input).toHaveValue('Banana');
    await expect(page.locator('#cb [role="option"]')).toHaveCount(0);
  });

  test('combobox with allowCustomValue: focus on an option does not commit the typed text', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-combobox id="cb" label="Fruit" allow-custom-value>
         <empty-tortilla-combobox-option value="apple" label="Apple"></empty-tortilla-combobox-option>
         <empty-tortilla-combobox-option value="apricot" label="Apricot"></empty-tortilla-combobox-option>
       </empty-tortilla-combobox>`,
    );
    const change = await spyOnEvent(page, 'emptyTortillaComboboxChange');
    const input = page.locator('#cb input');
    await input.focus();
    await page.keyboard.type('ap');
    await expect(page.locator('#cb [role="option"]')).toHaveCount(2);
    await page.evaluate(() => {
      const apricot = document.querySelectorAll<HTMLElement>('#cb [role="option"]')[1];
      apricot.focus();
      apricot.click();
    });
    await expect(input).toHaveValue('Apricot');
    expect(await change()).toEqual(['apricot']);
  });

  test('mention: a suggestion takes focus, the field gets it back with the list open, and the click inserts it', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-mention id="m" label="Comment"></empty-tortilla-mention>`,
    );
    await page.evaluate(() => {
      (document.getElementById('m') as unknown as { options: unknown }).options = [
        { value: 'ada', label: 'Ada' },
        { value: 'bob', label: 'Bob' },
      ];
    });
    const field = page.locator('#m textarea, #m input').first();
    await field.focus();
    await page.keyboard.type('Hi @');
    await expect(page.locator('#m [role="option"]')).toHaveCount(2);
    // The hand-over is the mention's own business: no native focus event of it reaches the page.
    await page.evaluate(() => {
      const seen: string[] = [];
      (window as unknown as { outside: string[] }).outside = seen;
      for (const type of ['focusout', 'focusin'])
        document.addEventListener(type, (e) => seen.push(`${type}:${(e.target as Element).id}`));
      const bob = document.querySelectorAll<HTMLElement>('#m [role="option"]')[1];
      bob.focus();
    });
    await expect(field).toBeFocused();
    expect(await page.evaluate(() => (window as unknown as { outside: string[] }).outside)).toEqual(
      [],
    );
    await expect(page.locator('#m [role="option"]')).toHaveCount(2);
    await page.locator('#m [role="option"] >> nth=1').click();
    await expect(field).toHaveValue(/^Hi @bob/);
  });

  test('command palette: an option takes focus and the search input gets it back', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-command-palette id="p" default-open disable-animations>
         <empty-tortilla-command-palette-item value="new" label="New file"></empty-tortilla-command-palette-item>
         <empty-tortilla-command-palette-item value="open" label="Open file"></empty-tortilla-command-palette-item>
       </empty-tortilla-command-palette>`,
    );
    const input = page.locator('#p input');
    await expect(input).toBeFocused();
    await expect(page.locator('#p [role="option"]')).toHaveCount(2);
    await focusOption(page, '#p [role="option"]', 1);
    await expect(input).toBeFocused();
    await expect.poll(() => activeDescendant(page, '#p input')).toBe('Open file');
  });
});
