import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe, spyOnEvent, moveElement } from '../../../e2e-utils';

const SELECT = `
<empty-tortilla-select label="Country" placeholder="Select a country">
  <option value="us">United States</option>
  <option value="gb">United Kingdom</option>
  <option value="fr">France</option>
</empty-tortilla-select>
`;

test.describe('empty-tortilla-select', () => {
  test('renders a visible label and select element', async ({ page }) => {
    await setContent(page, SELECT);
    await expect(page.locator('label')).toBeVisible();
    await expect(page.locator('label')).toContainText('Country');
    await expect(page.locator('select')).toBeVisible();
  });

  test('label htmlFor matches select id', async ({ page }) => {
    await setContent(page, SELECT);
    const selectId = await page.locator('select').getAttribute('id');
    const labelFor = await page.locator('label').getAttribute('for');
    expect(selectId).toBeTruthy();
    expect(labelFor).toBe(selectId);
  });

  test('changing selection emits emptyTortillaSelectChange with selected value', async ({
    page,
  }) => {
    await setContent(page, SELECT);
    const getEvents = await spyOnEvent(page, 'emptyTortillaSelectChange');
    await page.locator('select').selectOption('gb');
    const events = await getEvents();
    expect(events).toHaveLength(1);
    expect(events[0]).toBe('gb');
  });

  test('disabled select cannot be interacted with', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-select label="Country" disabled>
        <option value="us">United States</option>
      </empty-tortilla-select>`,
    );
    await expect(page.locator('select')).toBeDisabled();
  });

  test('disabled state sets data-state on root', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-select label="Country" disabled>
        <option value="us">United States</option>
      </empty-tortilla-select>`,
    );
    await expect(
      page.locator('empty-tortilla-select > [data-empty-tortilla-component-name="select"]'),
    ).toHaveAttribute('data-state', 'disabled');
  });

  test('invalid state renders error text with role="alert"', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-select label="Country" invalid error-text="Please select a country">
        <option value="us">United States</option>
      </empty-tortilla-select>`,
    );
    const error = page.locator('[data-part="error"]');
    await expect(error).toBeVisible();
    await expect(error).toHaveAttribute('role', 'alert');
    await expect(error).toContainText('Please select a country');
  });

  test('invalid state sets aria-invalid on select', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-select label="Country" invalid error-text="Required">
        <option value="us">United States</option>
      </empty-tortilla-select>`,
    );
    await expect(page.locator('select')).toHaveAttribute('aria-invalid', 'true');
  });

  test('helper text is rendered', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-select label="Country" helper-text="Choose your country">
        <option value="us">United States</option>
      </empty-tortilla-select>`,
    );
    await expect(page.locator('[data-part="helper"]')).toContainText('Choose your country');
  });

  test('axe audit passes — default', async ({ page }) => {
    await setContent(page, SELECT);
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — invalid', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-select label="Country" invalid error-text="Required">
        <option value="us">United States</option>
      </empty-tortilla-select>`,
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — disabled', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-select label="Country" disabled>
        <option value="us">United States</option>
      </empty-tortilla-select>`,
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test.describe('optgroup in custom mode', () => {
    test('options keep their group and stay selectable by keyboard and pointer', async ({
      page,
    }) => {
      await setContent(
        page,
        `<empty-tortilla-select label="Region" native="false">
          <optgroup label="Europe"><option value="fr">France</option></optgroup>
          <optgroup label="Africa"><option value="tn">Tunisia</option><option value="ma">Morocco</option></optgroup>
        </empty-tortilla-select>`,
      );
      await page.getByRole('combobox', { name: 'Region' }).click();
      await expect(page.getByRole('group', { name: 'Africa' })).toBeVisible();
      await page.getByRole('option', { name: 'Morocco' }).click();
      await expect(page.locator('[data-part="trigger-label"]')).toHaveText('Morocco');
      await page.getByRole('combobox', { name: 'Region' }).click();
      const results = await runAxe(page);
      expect(results.violations).toEqual([]);
    });
  });

  test.describe('custom mode keyboard', () => {
    const REGIONS = `<empty-tortilla-select label="Region" native="false" placeholder="Pick one">
      <option value="any">Anywhere</option>
      <optgroup label="Europe"><option value="fr">France</option><option value="de">Germany</option></optgroup>
      <optgroup label="Africa"><option value="tn">Tunisia</option><option value="ma">Morocco</option></optgroup>
    </empty-tortilla-select>`;

    test('ArrowDown opens and focuses the list; arrows skip group headings; Enter commits and closes', async ({
      page,
    }) => {
      await setContent(page, REGIONS);
      const trigger = page.getByRole('combobox', { name: 'Region' });
      await trigger.focus();
      await page.keyboard.press('ArrowDown');
      await expect(trigger).toHaveAttribute('aria-expanded', 'true');
      const list = page.getByRole('listbox');
      await expect(list).toBeFocused();
      // Opening puts the cursor on Anywhere; France → Germany → Tunisia: the headings are never
      // a stop. Arrows move the active option only — Enter is what selects.
      for (let i = 0; i < 3; i += 1) await page.keyboard.press('ArrowDown');
      await expect(page.getByRole('option', { name: 'Tunisia' })).toHaveAttribute(
        'data-state',
        /\bactive\b/,
      );
      await page.keyboard.press('Enter');
      await expect(trigger).toHaveAttribute('aria-expanded', 'false');
      await expect(page.locator('[data-part="trigger-label"]')).toHaveText('Tunisia');
      await expect(trigger).toBeFocused();
    });

    test('a click opens with focus in the list; PageDown/PageUp reach the ends; Escape closes and returns focus', async ({
      page,
    }) => {
      await setContent(page, REGIONS);
      const trigger = page.getByRole('combobox', { name: 'Region' });
      await trigger.click();
      await expect(page.getByRole('listbox')).toBeFocused();
      await page.keyboard.press('PageDown');
      await expect(page.getByRole('option', { name: 'Morocco' })).toHaveAttribute(
        'data-state',
        /\bactive\b/,
      );
      await page.keyboard.press('PageUp');
      await expect(page.getByRole('option', { name: 'Anywhere' })).toHaveAttribute(
        'data-state',
        /\bactive\b/,
      );
      await page.keyboard.press('Escape');
      await expect(trigger).toHaveAttribute('aria-expanded', 'false');
      await expect(trigger).toBeFocused();
    });

    test('the panel is no wider than the field when the outer element is positioned', async ({
      page,
    }) => {
      await setContent(
        page,
        `<empty-tortilla-select label="Region" native="false" outer-class="og"
          panel-class="og-panel">
          <option value="fr">France</option>
        </empty-tortilla-select>
        <style>.og{position:relative;width:240px}.og-panel{position:absolute;width:100%}</style>`,
      );
      await page.getByRole('combobox', { name: 'Region' }).click();
      const panel = page.locator('[data-part="panel"]');
      await expect(panel).toBeVisible();
      expect((await panel.boundingBox())!.width).toBeLessThanOrEqual(240);
    });

    test('multiple: Delete on the trigger clears the selection', async ({ page }) => {
      await setContent(
        page,
        `<empty-tortilla-select label="Countries" multiple>
          <option value="fr">France</option><option value="de">Germany</option>
        </empty-tortilla-select>`,
      );
      const getEvents = await spyOnEvent(page, 'emptyTortillaSelectChange');
      const trigger = page.getByRole('combobox', { name: 'Countries' });
      await trigger.click();
      await page.getByRole('option', { name: 'France' }).click();
      await page.keyboard.press('Escape');
      await expect(trigger).toBeFocused();
      await page.keyboard.press('Delete');
      const events = await getEvents();
      expect(events[events.length - 1]).toEqual([]);
    });

    test('multiple: ArrowDown opens with the cursor on the first option; Space selects it', async ({
      page,
    }) => {
      await setContent(
        page,
        `<empty-tortilla-select label="Countries" multiple placeholder="Pick some">
          <option value="fr">France</option><option value="de">Germany</option>
        </empty-tortilla-select>`,
      );
      const getEvents = await spyOnEvent(page, 'emptyTortillaSelectChange');
      const trigger = page.getByRole('combobox', { name: 'Countries' });
      await trigger.focus();
      await page.keyboard.press('ArrowDown');
      const list = page.getByRole('listbox');
      await expect(list).toBeFocused();
      const france = page.getByRole('option', { name: 'France' });
      await expect(list).toHaveAttribute(
        'aria-activedescendant',
        (await france.getAttribute('id'))!,
      );
      await page.keyboard.press(' ');
      await expect(france).toHaveAttribute('aria-selected', 'true');
      expect(await getEvents()).toEqual([['fr']]);
    });
  });
});

test.describe('empty-tortilla-select after a DOM move', () => {
  test('a moved custom select still opens on click and picks up a new option', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-select label="Region" native="false">
        <option value="fr">France</option>
        <option value="tn">Tunisia</option>
      </empty-tortilla-select>`,
    );
    await moveElement(page, 'empty-tortilla-select');
    await page.locator('empty-tortilla-select').evaluate((el) => {
      const o = document.createElement('option');
      o.value = 'ma';
      o.textContent = 'Morocco';
      el.appendChild(o);
    });
    await page.getByRole('combobox', { name: 'Region' }).click();
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
    await expect(page.getByRole('option', { name: 'Morocco' })).toBeVisible();
    await expect(page.getByRole('option')).toHaveText(['France', 'Tunisia', 'Morocco']);
  });
});

test.describe('empty-tortilla-select (native) options added after load', () => {
  // A framework's late `<option>` (an async list, a conditional child) is appended to the host:
  // the native `<select>` adopts it, after the placeholder, and a `value` set before it arrived
  // selects it.
  for (const moved of [false, true]) {
    test(`a late option joins the native select${moved ? ' after a DOM move' : ''}`, async ({
      page,
    }) => {
      await setContent(page, SELECT);
      if (moved) await moveElement(page, 'empty-tortilla-select');
      await page.locator('empty-tortilla-select').evaluate((el: any) => {
        el.value = 'ma';
        const o = document.createElement('option');
        o.value = 'ma';
        o.textContent = 'Morocco';
        el.appendChild(o);
      });
      await expect(page.locator('select option')).toHaveText([
        'Select a country',
        'United States',
        'United Kingdom',
        'France',
        'Morocco',
      ]);
      await expect(page.locator('select')).toHaveValue('ma');
      const getEvents = await spyOnEvent(page, 'emptyTortillaSelectChange');
      await page.locator('select').selectOption('gb');
      expect(await getEvents()).toEqual(['gb']);
    });
  }
});

test.describe('empty-tortilla-select — custom mode focus and keys', () => {
  const FRUIT = `
    <option value="a">Apple</option>
    <option value="b">Banana</option>
    <option value="c">Cherry</option>
  `;
  /** Counts the select's own focus/blur events in order. */
  const recordFocus = (page: import('@playwright/test').Page) =>
    page.evaluate(() => {
      const log: string[] = [];
      (window as any).__focusLog = log;
      const el = document.querySelector('empty-tortilla-select')!;
      el.addEventListener('emptyTortillaSelectFocus', () => log.push('focus'));
      el.addEventListener('emptyTortillaSelectBlur', () => log.push('blur'));
    });
  const focusLog = (page: import('@playwright/test').Page) =>
    page.evaluate(() => (window as any).__focusLog as string[]);

  test('multiple: Tab out of the open list closes it; Escape in the next field stays there', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-select label="Fruit" multiple>${FRUIT}</empty-tortilla-select>
       <input id="next" aria-label="Next" />`,
    );
    const trigger = page.getByRole('combobox', { name: 'Fruit' });
    await trigger.focus();
    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('listbox')).toBeFocused();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Tab');
    await expect(page.locator('#next')).toBeFocused();
    await expect(page.locator('[data-part="panel"]')).toBeHidden();
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await page.keyboard.press('Escape');
    await expect(page.locator('#next')).toBeFocused();
  });

  test('multiple: Shift+Tab from the list reaches the select-all checkbox, panel still open', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-select label="Fruit" multiple>${FRUIT}</empty-tortilla-select>`,
    );
    await page.getByRole('combobox', { name: 'Fruit' }).click();
    await expect(page.getByRole('listbox')).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(page.getByRole('checkbox', { name: 'Select all' })).toBeFocused();
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
  });

  test('multiple: Tab out of the open list closes it when nothing after the select takes the focus', async ({
    page,
  }) => {
    // The select is the last thing on the page that can be focused: Tab leaves the document.
    await setContent(
      page,
      `<input id="before" aria-label="Before" />
       <empty-tortilla-select label="Fruit" multiple>${FRUIT}</empty-tortilla-select>
       <p>Nothing to focus down here.</p>`,
    );
    await recordFocus(page);
    const trigger = page.getByRole('combobox', { name: 'Fruit' });
    await trigger.focus();
    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('listbox')).toBeFocused();
    await page.keyboard.press('Tab');
    const stayed = await page.evaluate(
      () => document.activeElement?.getAttribute('role') === 'listbox' && document.hasFocus(),
    );
    test.skip(
      stayed,
      'this browser, driven here, has nowhere to send Tab from the last element of a page: focus never left the list (the frame test below covers it)',
    );
    await expect(page.locator('[data-part="panel"]')).toBeHidden();
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await expect
      .poll(() => page.evaluate(() => document.querySelector('empty-tortilla-select')!.open))
      .toBe(false);
    expect(await focusLog(page)).toEqual(['focus', 'blur']);
  });

  for (const mode of ['multiple', 'native="false"']) {
    test(`${mode}: Tab out of the open list, last in its frame, closes it`, async ({ page }) => {
      // In a frame, Tab goes on to the page around it, and the frame's own document is told of
      // no element taking the focus: the same leave to nothing, in every browser.
      await setContent(page, `<input id="after" aria-label="After" />`);
      await page.evaluate(
        ([fruit, attrs]) => {
          const frame = document.createElement('iframe');
          frame.id = 'frame';
          frame.title = 'Embedded form';
          frame.srcdoc = `<!DOCTYPE html><html lang="en"><head><title>Frame</title>
            <script type="module" src="${location.origin}/build/empty-tortilla.esm.js"></scr${''}ipt></head>
            <body><empty-tortilla-select label="Fruit" ${attrs}>${fruit}</empty-tortilla-select>
            <p>Nothing to focus down here.</p></body></html>`;
          document.querySelector('#after')!.before(frame);
        },
        [FRUIT, mode],
      );
      const frame = page.frameLocator('#frame');
      const select = frame.locator('empty-tortilla-select');
      const trigger = frame.getByRole('combobox', { name: 'Fruit' });
      await expect(trigger).toBeVisible();
      await select.evaluate((el) => {
        const log: string[] = [];
        (el as unknown as { __log: string[] }).__log = log;
        el.addEventListener('emptyTortillaSelectFocus', () => log.push('focus'));
        el.addEventListener('emptyTortillaSelectBlur', () => log.push('blur'));
      });

      await trigger.focus();
      await page.keyboard.press('ArrowDown');
      await expect(frame.getByRole('listbox')).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(page.locator('#after')).toBeFocused();
      await expect(frame.locator('[data-part="panel"]')).toBeHidden();
      await expect(trigger).toHaveAttribute('aria-expanded', 'false');
      expect(await select.evaluate((el) => (el as unknown as { __log: string[] }).__log)).toEqual([
        'focus',
        'blur',
      ]);
    });
  }

  test('multiple: a press on the panel padding still leaves the panel open', async ({ page }) => {
    await setContent(
      page,
      `<style>[data-part="panel"] { padding: 20px; }</style>
       <empty-tortilla-select label="Fruit" multiple>${FRUIT}</empty-tortilla-select>`,
    );
    await recordFocus(page);
    await page.getByRole('combobox', { name: 'Fruit' }).click();
    await expect(page.getByRole('listbox')).toBeFocused();
    await page.locator('[data-part="panel"]').click({ position: { x: 5, y: 5 } });
    // Past the frame the Tab close waits for.
    await page.evaluate(
      () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
    );
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
    expect(await focusLog(page)).toEqual(['focus']);
  });

  test.describe('multiple: the Select all row is one target', () => {
    const ROW = `
      <style>
        /* A row much wider than its box and label, as a styled panel draws it. */
        [data-part="select-all-row"] { padding: 8px 12px; min-width: 320px; }
      </style>
      <empty-tortilla-select id="s" label="Fruit" multiple>${FRUIT}
        <option value="d" disabled>Durian</option>
      </empty-tortilla-select>`;
    const value = (page: import('@playwright/test').Page) =>
      page.evaluate(
        () => (document.querySelector('#s') as unknown as { value: string[] | null }).value,
      );
    /** A point on the row to the right of the box and its label: the row's own blank part. */
    const pressBlank = async (page: import('@playwright/test').Page) => {
      const row = page.locator('[data-part="select-all-row"]');
      const box = (await row.boundingBox())!;
      const label = (await row.locator('label').boundingBox())!;
      const x = box.x + box.width - 20;
      expect(x).toBeGreaterThan(label.x + label.width + 60);
      await page.mouse.click(x, box.y + box.height / 2);
    };

    test('a click on its blank part selects every enabled option and leaves focus in the list', async ({
      page,
    }) => {
      await setContent(page, ROW);
      const getChanges = await spyOnEvent(page, 'emptyTortillaSelectChange');
      await page.getByRole('combobox', { name: 'Fruit' }).click();
      const list = page.getByRole('listbox');
      await expect(list).toBeFocused();

      await pressBlank(page);
      await expect.poll(() => value(page)).toEqual(['a', 'b', 'c']);
      await expect(page.getByRole('checkbox', { name: 'Deselect all' })).toBeChecked();
      await expect(page.locator('[data-part="panel"]')).toBeVisible();
      await expect(list).toBeFocused();
      expect(await getChanges()).toEqual([['a', 'b', 'c']]);

      // The keys still walk the list: nothing has to be clicked again.
      const before = await list.getAttribute('aria-activedescendant');
      await page.keyboard.press('ArrowDown');
      await expect.poll(() => list.getAttribute('aria-activedescendant')).not.toBe(before);

      // And again: everything off.
      await pressBlank(page);
      await expect.poll(() => value(page)).toEqual([]);
      await expect(page.getByRole('checkbox', { name: 'Select all' })).not.toBeChecked();
      await expect(list).toBeFocused();
      expect(await getChanges()).toEqual([['a', 'b', 'c'], []]);
    });

    test('a click on the box or on its label toggles once, not twice', async ({ page }) => {
      await setContent(page, ROW);
      const getChanges = await spyOnEvent(page, 'emptyTortillaSelectChange');
      await page.getByRole('combobox', { name: 'Fruit' }).click();
      await expect(page.getByRole('listbox')).toBeFocused();

      await page.locator('[data-part="select-all-row"] label').click();
      await expect.poll(() => value(page)).toEqual(['a', 'b', 'c']);
      await page.locator('[data-part="select-all-row"] input').click();
      await expect.poll(() => value(page)).toEqual([]);
      expect(await getChanges()).toEqual([['a', 'b', 'c'], []]);
      await expect(page.locator('[data-part="panel"]')).toBeVisible();
    });

    test('a finger on its blank part toggles too', async ({ browser }) => {
      const context = await browser.newContext({ hasTouch: true });
      const page = await context.newPage();
      await setContent(page, ROW);
      await page.getByRole('combobox', { name: 'Fruit' }).tap();
      await expect(page.getByRole('listbox')).toBeFocused();
      const row = page.locator('[data-part="select-all-row"]');
      const box = (await row.boundingBox())!;
      // Far from the box and its label: a finger's press is not snapped onto them.
      await page.touchscreen.tap(box.x + box.width - 20, box.y + box.height / 2);
      await expect.poll(() => value(page)).toEqual(['a', 'b', 'c']);
      await expect(page.locator('[data-part="panel"]')).toBeVisible();
      await context.close();
    });

    test('read-only: the row toggles nothing', async ({ page }) => {
      await setContent(page, ROW.replace('multiple>', 'multiple value="a">'));
      await page.getByRole('combobox', { name: 'Fruit' }).click();
      await expect(page.getByRole('listbox')).toBeFocused();
      await page.evaluate(() => {
        (document.querySelector('#s') as unknown as { readonly: boolean }).readonly = true;
      });
      const getChanges = await spyOnEvent(page, 'emptyTortillaSelectChange');
      await pressBlank(page);
      await page.evaluate(
        () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
      );
      // Written in HTML, the value is still the comma list it was given as.
      expect([await value(page)].flat()).toEqual(['a']);
      expect(await getChanges()).toEqual([]);
    });
  });

  test('the custom trigger draws its chevron at the size of its text, and a stylesheet still sizes it', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-select id="plain" label="Fruit" native="false">${FRUIT}</empty-tortilla-select>
       <empty-tortilla-select id="many" label="Fruits" multiple>${FRUIT}</empty-tortilla-select>
       <style>#styled [data-part="chevron"] { width: 10px; height: 12px; }</style>
       <empty-tortilla-select id="styled" label="Styled fruit" native="false">${FRUIT}</empty-tortilla-select>
       <empty-tortilla-cascader id="casc" label="Place"></empty-tortilla-cascader>`,
    );
    const size = async (host: string) => {
      const box = (await page.locator(`${host} [data-part="chevron"]`).boundingBox())!;
      return [Math.round(box.width), Math.round(box.height)];
    };
    const em = await page
      .locator('#plain [data-part="trigger-button"]')
      .evaluate((el) => Math.round(parseFloat(getComputedStyle(el).fontSize)));
    expect(await size('#plain')).toEqual([em, em]);
    expect(await size('#many')).toEqual([em, em]);
    // The cascader draws the same trigger.
    const cascaderEm = await page
      .locator('#casc [data-part="trigger-button"]')
      .evaluate((el) => Math.round(parseFloat(getComputedStyle(el).fontSize)));
    expect(await size('#casc')).toEqual([cascaderEm, cascaderEm]);
    expect(await size('#styled')).toEqual([10, 12]);
  });

  test('a placeholder-only select names its open listbox by the placeholder', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-select native="false" placeholder="Pick veg">${FRUIT}</empty-tortilla-select>`,
    );
    await page.getByRole('combobox', { name: 'Pick veg' }).click();
    await expect(page.getByRole('listbox')).toHaveAttribute('aria-label', 'Pick veg');
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('single: Tab commits the highlighted option and moves on', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-select label="Fruit" native="false">${FRUIT}</empty-tortilla-select>
       <input id="next" aria-label="Next" />`,
    );
    const getEvents = await spyOnEvent(page, 'emptyTortillaSelectChange');
    await page.getByRole('combobox', { name: 'Fruit' }).focus();
    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('listbox')).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('option', { name: 'Banana' })).toHaveAttribute(
      'data-state',
      /\bactive\b/,
    );
    await page.keyboard.press('Tab');
    await expect(page.locator('#next')).toBeFocused();
    await expect(page.locator('[data-part="panel"]')).toBeHidden();
    expect(await page.locator('empty-tortilla-select').evaluate((el: any) => el.value)).toBe('b');
    expect(await getEvents()).toEqual(['b']);
  });

  test('single: Shift+Tab commits the highlighted option and closes on the trigger', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-select label="Fruit" native="false">${FRUIT}</empty-tortilla-select>`,
    );
    const getEvents = await spyOnEvent(page, 'emptyTortillaSelectChange');
    const trigger = page.getByRole('combobox', { name: 'Fruit' });
    await trigger.click();
    await expect(page.getByRole('listbox')).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('option', { name: 'Banana' })).toHaveAttribute(
      'data-state',
      /\bactive\b/,
    );
    await page.keyboard.press('Shift+Tab');
    await expect(trigger).toBeFocused();
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('[data-part="panel"]')).toBeHidden();
    expect(await page.locator('empty-tortilla-select').evaluate((el: any) => el.value)).toBe('b');
    expect(await getEvents()).toEqual(['b']);
  });

  test('single: a letter on the closed trigger opens on the matching option and commits nothing', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-select label="Fruit" native="false">${FRUIT}</empty-tortilla-select>`,
    );
    const getEvents = await spyOnEvent(page, 'emptyTortillaSelectChange');
    await page.getByRole('combobox', { name: 'Fruit' }).focus();
    await page.keyboard.press('c');
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
    await expect(page.getByRole('listbox')).toBeFocused();
    await expect(page.getByRole('option', { name: 'Cherry' })).toHaveAttribute(
      'data-state',
      /\bactive\b/,
    );
    expect(await getEvents()).toEqual([]);
  });

  test('focus moving into the popup is not a blur: one visit is one focus and one blur', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-select label="Fruit" native="false">${FRUIT}</empty-tortilla-select>
       <input id="next" aria-label="Next" />`,
    );
    await recordFocus(page);
    const outer = page.locator('[data-empty-tortilla-component-name="select"]');
    await page.getByRole('combobox', { name: 'Fruit' }).focus();
    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('listbox')).toBeFocused();
    await expect(outer).toHaveAttribute('data-state', 'focused');
    await page.keyboard.press('Escape');
    await expect(page.getByRole('combobox', { name: 'Fruit' })).toBeFocused();
    // A Tab sent while the closing panel is still shown would land in it.
    await expect(page.locator('[data-part="panel"]')).toBeHidden();
    await page.keyboard.press('Tab');
    await expect(page.locator('#next')).toBeFocused();
    await expect(outer).toHaveAttribute('data-state', 'default');
    expect(await focusLog(page)).toEqual(['focus', 'blur']);
  });

  test('Tab out of the open list emits one blur', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-select label="Fruit" native="false">${FRUIT}</empty-tortilla-select>
       <input id="next" aria-label="Next" />`,
    );
    await recordFocus(page);
    const outer = page.locator('[data-empty-tortilla-component-name="select"]');
    await page.getByRole('combobox', { name: 'Fruit' }).click();
    await expect(page.getByRole('listbox')).toBeFocused();
    // Still the same visit while the list has focus.
    await expect(outer).toHaveAttribute('data-state', 'focused');
    expect(await focusLog(page)).toEqual(['focus']);
    await page.keyboard.press('Tab');
    await expect(page.locator('#next')).toBeFocused();
    expect(await focusLog(page)).toEqual(['focus', 'blur']);
  });

  test('a click on the panel padding is not a blur', async ({ page }) => {
    await setContent(
      page,
      `<style>[data-part="panel"] { padding: 20px; }</style>
       <empty-tortilla-select label="Fruit" native="false">${FRUIT}</empty-tortilla-select>
       <input id="next" aria-label="Next" />`,
    );
    await recordFocus(page);
    const outer = page.locator('[data-empty-tortilla-component-name="select"]');
    await page.getByRole('combobox', { name: 'Fruit' }).click();
    await expect(page.getByRole('listbox')).toBeFocused();
    await page.locator('[data-part="panel"]').click({ position: { x: 5, y: 5 } });
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
    await expect(outer).toHaveAttribute('data-state', 'focused');
    await page.getByRole('option', { name: 'Cherry' }).click();
    await expect(page.locator('[data-part="panel"]')).toBeHidden();
    await page.locator('#next').click();
    await expect(outer).toHaveAttribute('data-state', 'default');
    expect(await focusLog(page)).toEqual(['focus', 'blur']);
  });

  test('a click on the panel padding, then outside, is one blur', async ({ page }) => {
    await setContent(
      page,
      `<style>[data-part="panel"] { padding: 20px; }</style>
       <empty-tortilla-select label="Fruit" native="false">${FRUIT}</empty-tortilla-select>
       <p id="away" style="margin-top: 200px">Away</p>`,
    );
    await recordFocus(page);
    const outer = page.locator('[data-empty-tortilla-component-name="select"]');
    await page.getByRole('combobox', { name: 'Fruit' }).click();
    await expect(page.getByRole('listbox')).toBeFocused();
    await page.locator('[data-part="panel"]').click({ position: { x: 5, y: 5 } });
    await page.locator('#away').click();
    await expect(page.locator('[data-part="panel"]')).toBeHidden();
    await expect(outer).toHaveAttribute('data-state', 'default');
    expect(await focusLog(page)).toEqual(['focus', 'blur']);
  });

  test("an option's text changing in place updates the list and the trigger", async ({ page }) => {
    // A framework (React, Lit, Svelte, Angular) writes the text node's data in place.
    await setContent(
      page,
      `<empty-tortilla-select label="Fruit" native="false" value="a">${FRUIT}</empty-tortilla-select>`,
    );
    await expect(page.locator('[data-part="trigger-label"]')).toHaveText('Apple');
    await page
      .locator('empty-tortilla-select option')
      .first()
      .evaluate((o) => ((o.firstChild as Text).data = 'Apfel'));
    await expect(page.locator('[data-part="trigger-label"]')).toHaveText('Apfel');
    await page.locator('[data-part="trigger-button"]').click();
    await expect(page.locator('[data-part="option"]')).toHaveText(['Apfel', 'Banana', 'Cherry']);
  });
});

test.describe('empty-tortilla-select (custom) options added after load', () => {
  test('a late option joins the end of the list', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-select label="Region" native="false">
        <option value="fr">France</option>
        <option value="tn">Tunisia</option>
      </empty-tortilla-select>`,
    );
    await page.locator('empty-tortilla-select').evaluate((el) => {
      const o = document.createElement('option');
      o.value = 'ma';
      o.textContent = 'Morocco';
      el.appendChild(o);
    });
    await page.getByRole('combobox', { name: 'Region' }).click();
    await expect(page.getByRole('option')).toHaveText(['France', 'Tunisia', 'Morocco']);
  });
});

test.describe('empty-tortilla-select — names and positioning (2026-11-21)', () => {
  const OPTS = `<option value="a">Apple</option><option value="b">Banana</option>`;

  test('a host aria-label names the control in every mode, and the custom list too', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-select aria-label="Native fruit">${OPTS}</empty-tortilla-select>
       <empty-tortilla-select aria-label="Custom fruit" native="false" placeholder="Pick">${OPTS}</empty-tortilla-select>
       <empty-tortilla-select aria-label="Many fruit" multiple>${OPTS}</empty-tortilla-select>`,
    );
    await expect(page.getByRole('combobox', { name: 'Native fruit' })).toBeVisible();
    await expect(page.getByRole('combobox', { name: 'Custom fruit' })).toBeVisible();
    await expect(page.getByRole('combobox', { name: 'Many fruit' })).toBeVisible();
    await page.getByRole('combobox', { name: 'Custom fruit' }).click();
    await expect(page.getByRole('listbox', { name: 'Custom fruit' })).toBeVisible();
    expect((await runAxe(page)).violations).toEqual([]);
  });

  test('strategy="fixed" keeps the panel whole inside a clipping container', async ({ page }) => {
    await setContent(
      page,
      `<div style="overflow: hidden; height: 60px; position: relative">
        <empty-tortilla-select label="Fruit" native="false" strategy="fixed">${OPTS}</empty-tortilla-select>
      </div>`,
    );
    await page.locator('[data-part="trigger-button"]').click();
    const panel = page.locator('[data-part="panel"]');
    await expect(panel).toBeVisible();
    expect(await panel.evaluate((el) => getComputedStyle(el).position)).toBe('fixed');
    await expect(page.getByRole('option', { name: 'Banana' })).toBeVisible();
  });

  test('Open and Close follow every open-state change: show(), hide() and the user', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-select label="Fruit" native="false">${OPTS}</empty-tortilla-select>`,
    );
    const opens = await spyOnEvent(page, 'emptyTortillaSelectOpen');
    const closes = await spyOnEvent(page, 'emptyTortillaSelectClose');
    await page.locator('empty-tortilla-select').evaluate((el: any) => el.show());
    await expect(page.getByRole('option', { name: 'Apple' })).toBeVisible();
    await page.locator('empty-tortilla-select').evaluate((el: any) => el.hide());
    await expect(page.locator('[data-part="panel"]')).toBeHidden();
    expect(await opens()).toHaveLength(1);
    expect(await closes()).toHaveLength(1);
    await page.locator('[data-part="trigger-button"]').click();
    await expect(page.getByRole('option', { name: 'Apple' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-part="panel"]')).toBeHidden();
    expect(await opens()).toHaveLength(2);
    expect(await closes()).toHaveLength(2);
  });
});
