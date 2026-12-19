import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe, TOUCH_CONTEXT } from '../../../e2e-utils';

test.describe('empty-tortilla-fieldset', () => {
  test('renders root as a native fieldset with a legend', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-fieldset label="Address"><label>Street<input type="text" /></label></empty-tortilla-fieldset>`,
    );
    const root = page.locator(
      'empty-tortilla-fieldset > [data-empty-tortilla-component-name="fieldset"]',
    );
    await expect(root).toBeVisible();
    await expect(root).toHaveJSProperty('tagName', 'FIELDSET');
    await expect(page.locator('legend')).toHaveText('Address');
  });

  test('disabled natively cascades to descendant form controls', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-fieldset label="Address" disabled><label>Street<input type="text" data-testid="addr-input" /></label></empty-tortilla-fieldset>`,
    );
    await expect(page.locator('[data-testid="addr-input"]')).toBeDisabled();
  });

  test('disabled also sets the JS .disabled property on plain native inputs, not just the native cascade', async ({
    page,
  }) => {
    // Regression test for a real Chromium quirk: <fieldset disabled> correctly blocks
    // interaction and matches :disabled in CSS for a descendant <input> with no
    // disabled attribute of its own, but the input's own `.disabled` IDL property
    // getter stays false — any consumer JS reading `.disabled` directly would be
    // misled. This component closes that gap itself (see class doc comment).
    await setContent(
      page,
      `<empty-tortilla-fieldset label="Address" disabled><label>Street<input type="text" data-testid="addr-input" /></label></empty-tortilla-fieldset>`,
    );
    const disabled = await page
      .locator('[data-testid="addr-input"]')
      .evaluate((el: HTMLInputElement) => el.disabled);
    expect(disabled).toBe(true);
  });

  test('re-enabling the group re-enables controls it disabled, but leaves an individually-disabled control alone', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-fieldset label="Address" disabled id="fs">
        <label>Street<input type="text" data-testid="street-input" /></label>
        <label>City<input type="text" data-testid="city-input" disabled /></label>
      </empty-tortilla-fieldset>`,
    );
    await expect(page.locator('[data-testid="street-input"]')).toBeDisabled();
    await expect(page.locator('[data-testid="city-input"]')).toBeDisabled();

    await page.evaluate(() => {
      (document.getElementById('fs') as HTMLElement & { disabled: boolean }).disabled = false;
    });

    await expect(page.locator('[data-testid="street-input"]')).toBeEnabled();
    await expect(page.locator('[data-testid="city-input"]')).toBeDisabled();
  });

  test("disabled reaches this library's own form components, and lets go again", async ({
    page,
  }) => {
    // The path the stories rely on: a form-associated custom element gets
    // formDisabledCallback from the ancestor <fieldset disabled> and re-renders every
    // part with data-state="disabled" — which is what the styled stories hang the
    // disabled look off, rather than a :disabled selector. The release direction is
    // the regression to watch: these components hold the form-level disable in
    // separate state precisely so the reflected `disabled` prop stays the consumer's,
    // and re-enabling the group can actually take effect.
    await setContent(
      page,
      `<empty-tortilla-fieldset label="Address" disabled id="fs">
        <empty-tortilla-text-field label="Street" name="street"></empty-tortilla-text-field>
        <empty-tortilla-select label="Country" name="country">
          <option value="fr">France</option>
        </empty-tortilla-select>
        <empty-tortilla-checkbox label="Billing address is the same"></empty-tortilla-checkbox>
      </empty-tortilla-fieldset>`,
    );
    const fieldInput = page.locator('empty-tortilla-text-field [data-part="input"]');
    const fieldLabel = page.locator(
      'empty-tortilla-text-field empty-tortilla-label [data-empty-tortilla-component-name="label"]',
    );
    const selectEl = page.locator('empty-tortilla-select [data-part="select"]');

    await expect(fieldInput).toHaveAttribute('data-state', 'disabled');
    await expect(fieldLabel).toHaveAttribute('data-state', 'disabled');
    await expect(selectEl).toHaveAttribute('data-state', 'disabled');
    // …and the underlying controls really are disabled, not just marked up as such.
    await expect(page.locator('empty-tortilla-text-field input')).toBeDisabled();
    await expect(page.locator('empty-tortilla-select select')).toBeDisabled();
    await expect(page.locator('empty-tortilla-checkbox input')).toBeDisabled();
    // The group's disable must not masquerade as a consumer-set prop on the host —
    // but the platform still reports the host as disabled, which is how consumer code
    // should test for it.
    await expect(page.locator('empty-tortilla-text-field')).not.toHaveAttribute('disabled', '');
    expect(
      await page.locator('empty-tortilla-text-field').evaluate((el) => el.matches(':disabled')),
    ).toBe(true);

    await page.evaluate(() => {
      (document.getElementById('fs') as HTMLElement & { disabled: boolean }).disabled = false;
    });

    await expect(page.locator('empty-tortilla-text-field input')).toBeEnabled();
    await expect(page.locator('empty-tortilla-select select')).toBeEnabled();
    await expect(page.locator('empty-tortilla-checkbox input')).toBeEnabled();
    await expect(fieldInput).not.toHaveAttribute('data-state', 'disabled');
    await expect(selectEl).not.toHaveAttribute('data-state', 'disabled');
    expect(
      await page.locator('empty-tortilla-text-field').evaluate((el) => el.matches(':disabled')),
    ).toBe(false);
  });

  test('a field disabled by its own prop stays disabled when the group is re-enabled', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-fieldset label="Address" disabled id="fs">
        <empty-tortilla-text-field label="Street" name="street"></empty-tortilla-text-field>
        <empty-tortilla-text-field label="City" name="city" disabled></empty-tortilla-text-field>
      </empty-tortilla-fieldset>`,
    );
    const street = page.locator('empty-tortilla-text-field[name="street"] input');
    const city = page.locator('empty-tortilla-text-field[name="city"] input');
    await expect(street).toBeDisabled();
    await expect(city).toBeDisabled();

    await page.evaluate(() => {
      (document.getElementById('fs') as HTMLElement & { disabled: boolean }).disabled = false;
    });

    await expect(street).toBeEnabled();
    await expect(city).toBeDisabled();
  });

  test('a radio group inside a disabled fieldset releases its radios again', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-fieldset label="Delivery" disabled id="fs">
        <empty-tortilla-radio-group label="Speed">
          <empty-tortilla-radio label="Standard" value="std"></empty-tortilla-radio>
          <empty-tortilla-radio label="Express" value="exp" disabled></empty-tortilla-radio>
        </empty-tortilla-radio-group>
      </empty-tortilla-fieldset>`,
    );
    const standard = page.locator('empty-tortilla-radio[value="std"] input');
    const express = page.locator('empty-tortilla-radio[value="exp"] input');
    await expect(standard).toBeDisabled();
    await expect(express).toBeDisabled();

    await page.evaluate(() => {
      (document.getElementById('fs') as HTMLElement & { disabled: boolean }).disabled = false;
    });

    // Released, except the radio the consumer disabled individually.
    await expect(standard).toBeEnabled();
    await expect(express).toBeDisabled();
  });

  test('the non-form-associated-looking widgets follow the cascade too', async ({ page }) => {
    // rating / listbox / combobox / file-upload / input-otp / the pickers / colour
    // picker / toggle-group are form-associated for exactly one reason: without it the
    // platform never tells a custom element that an ancestor <fieldset> is disabled,
    // so their own parts would stay in the default state while their inner controls
    // were quietly disabled underneath.
    await setContent(
      page,
      `<empty-tortilla-fieldset label="Everything" disabled id="fs">
        <empty-tortilla-rating label="Score"></empty-tortilla-rating>
        <empty-tortilla-calendar id="cal" focused-date="2026-08-23"></empty-tortilla-calendar>
        <empty-tortilla-listbox aria-label="Fruit">
          <empty-tortilla-listbox-option value="a">Apple</empty-tortilla-listbox-option>
        </empty-tortilla-listbox>
        <empty-tortilla-file-upload label="Attachments"></empty-tortilla-file-upload>
        <empty-tortilla-input-otp></empty-tortilla-input-otp>
        <empty-tortilla-date-picker label="Date"></empty-tortilla-date-picker>
        <empty-tortilla-time-picker label="Time"></empty-tortilla-time-picker>
        <empty-tortilla-color-picker label="Colour"></empty-tortilla-color-picker>
        <empty-tortilla-toggle-group aria-label="Align">
          <empty-tortilla-toggle-group-item value="left" label="Left"></empty-tortilla-toggle-group-item>
        </empty-tortilla-toggle-group>
      </empty-tortilla-fieldset>`,
    );

    const widgets = [
      'empty-tortilla-rating',
      '#cal',
      'empty-tortilla-listbox',
      'empty-tortilla-file-upload',
      'empty-tortilla-input-otp',
      'empty-tortilla-date-picker',
      'empty-tortilla-time-picker',
      'empty-tortilla-color-picker',
    ];
    // `.first()`: the pickers compose listboxes of their own, so a bare tag can match more
    // than one element; the top-level widget is always the earliest in document order.
    for (const tag of widgets) {
      await expect(page.locator(`${tag} [data-state="disabled"]`).first()).toBeAttached();
      // The host reports as disabled to the platform without carrying the prop.
      expect(
        await page
          .locator(tag)
          .first()
          .evaluate((el) => el.matches(':disabled')),
      ).toBe(true);
      await expect(page.locator(tag).first()).not.toHaveAttribute('disabled', '');
    }
    await expect(
      page.locator(
        'empty-tortilla-toggle-group > [data-empty-tortilla-component-name="toggle-group"]',
      ),
    ).toHaveAttribute('data-disabled', '');
    await expect(page.locator('empty-tortilla-toggle-group-item button')).toBeDisabled();
    // The calendar turns its whole grid off, navigation included. Scoped by id: the
    // date picker above renders a calendar of its own inside its panel.
    await expect(page.locator('#cal [data-part="next-button"]')).toBeDisabled();
    await expect(page.locator('#cal [data-part="day-button"]').first()).toBeDisabled();

    await page.evaluate(() => {
      (document.getElementById('fs') as HTMLElement & { disabled: boolean }).disabled = false;
    });

    for (const tag of widgets) {
      await expect(page.locator(`${tag} [data-state="disabled"]`)).toHaveCount(0);
      expect(
        await page
          .locator(tag)
          .first()
          .evaluate((el) => el.matches(':disabled')),
      ).toBe(false);
    }
    await expect(
      page.locator(
        'empty-tortilla-toggle-group > [data-empty-tortilla-component-name="toggle-group"]',
      ),
    ).not.toHaveAttribute('data-disabled', '');
    await expect(page.locator('empty-tortilla-toggle-group-item button')).toBeEnabled();
    await expect(page.locator('#cal [data-part="next-button"]')).toBeEnabled();
    await expect(page.locator('#cal [data-part="day-button"]').first()).toBeEnabled();
  });

  // Regression: a panel that was already open when the group was disabled stayed
  // open, and its options still committed a value — by click and by keyboard — even
  // though the control's own input was disabled underneath. One case per component:
  // they cannot share a page, since opening one panel closes the others.
  const PANELLED = [
    {
      tag: 'combobox',
      // The combobox's `listbox` part is the composed popover's host; the positioned box is
      // that popover's `panel`, one level in. The others name their own panel "panel".
      panel: '[data-part="listbox"] [data-part="panel"]',
      open: '[data-part="input"]',
      option: '[data-part="option"]',
      markup: `<empty-tortilla-combobox id="c" label="Fruit">
        <empty-tortilla-combobox-option value="a">Apple</empty-tortilla-combobox-option>
        <empty-tortilla-combobox-option value="b">Banana</empty-tortilla-combobox-option>
      </empty-tortilla-combobox>`,
    },
    {
      tag: 'time-picker',
      panel: '[data-part="panel"]',
      open: '[data-part="trigger"]',
      option: '[data-part="option"]',
      markup: `<empty-tortilla-time-picker id="c" label="Time"></empty-tortilla-time-picker>`,
    },
    {
      tag: 'date-picker',
      panel: '[data-part="panel"]',
      open: '[data-part="trigger"]',
      option: '[data-part="day-button"]',
      markup: `<empty-tortilla-date-picker id="c" label="Date"></empty-tortilla-date-picker>`,
    },
    {
      tag: 'select (multiple)',
      panel: '[data-part="panel"]',
      open: '[data-part="trigger"]',
      option: '[data-part="option"]',
      markup: `<empty-tortilla-select id="c" label="Extras" multiple>
        <option value="x">X</option>
        <option value="y">Y</option>
      </empty-tortilla-select>`,
    },
  ];

  for (const c of PANELLED) {
    test(`disabling the group closes an open ${c.tag} panel and blocks selection`, async ({
      page,
    }) => {
      await setContent(
        page,
        `<empty-tortilla-fieldset label="Order" id="fs">${c.markup}</empty-tortilla-fieldset>`,
      );
      await page.locator(`#c ${c.open}`).click();
      await expect(page.locator(`#c ${c.panel}`)).toBeVisible();

      await page.evaluate(() => {
        (document.getElementById('fs') as HTMLElement & { disabled: boolean }).disabled = true;
      });
      await expect(page.locator(`#c ${c.panel}`)).toBeHidden();

      // Even reaching past the closed panel — a script-driven click on an option,
      // which needs no pointer events at all — must not commit anything.
      const value = await page.evaluate((optionSel) => {
        (document.querySelector(`#c ${optionSel}`) as HTMLElement | null)?.click();
        return (document.querySelector('#c') as HTMLElement & { value?: string }).value ?? null;
      }, c.option);
      expect(value).toBeNull();
    });
  }

  test('re-enabling the group leaves the panel closed but selectable again', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-fieldset label="Order" id="fs" disabled>
        <empty-tortilla-combobox id="cb" label="Fruit">
          <empty-tortilla-combobox-option value="a">Apple</empty-tortilla-combobox-option>
        </empty-tortilla-combobox>
      </empty-tortilla-fieldset>`,
    );
    await page.evaluate(() => {
      (document.getElementById('fs') as HTMLElement & { disabled: boolean }).disabled = false;
    });
    await page.locator('#cb [data-part="input"]').click();
    await expect(page.locator('#cb [data-part="listbox"] [data-part="panel"]')).toBeVisible();
    await page.locator('#cb [data-part="option"]').first().click();
    expect(
      await page.locator('#cb').evaluate((el: HTMLElement & { value?: string }) => el.value),
    ).toBe('a');
  });

  // ── readonly ───────────────────────────────────────────────────────────────
  // Same reach as disabled, opposite feel: values are locked, nothing is switched
  // off. Everything below is about that difference.

  test('readonly locks every value without disabling anything', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-fieldset label="Order" id="fs" readonly>
        <empty-tortilla-text-field id="tf" label="Street" value="12 Rue"></empty-tortilla-text-field>
        <empty-tortilla-checkbox id="cbx" label="Save"></empty-tortilla-checkbox>
        <empty-tortilla-toggle-group id="tg" aria-label="Speed">
          <empty-tortilla-toggle-group-item value="s" label="Std"></empty-tortilla-toggle-group-item>
          <empty-tortilla-toggle-group-item value="e" label="Exp"></empty-tortilla-toggle-group-item>
        </empty-tortilla-toggle-group>
        <empty-tortilla-combobox id="cb" label="Fruit">
          <empty-tortilla-combobox-option value="a">Apple</empty-tortilla-combobox-option>
        </empty-tortilla-combobox>
      </empty-tortilla-fieldset>`,
    );

    // Typing into a text field changes nothing.
    await page.locator('#tf input').click();
    await page.keyboard.type('XYZ');
    await expect(page.locator('#tf input')).toHaveValue('12 Rue');

    // Clicking a checkbox, a toggle item, or a combobox option changes nothing.
    await page.locator('#cbx input').click();
    await expect(page.locator('#cbx input')).not.toBeChecked();
    await page.locator('#tg button').nth(1).click();
    expect(
      await page.locator('#tg').evaluate((el: HTMLElement & { value?: string[] }) => el.value),
    ).toEqual([]);
    // Script-driven, so it lands whether or not the list is on screen: activating an
    // option must not commit a value while the group is read-only.
    await page.evaluate(() => {
      (document.querySelector('#cb [data-part="option"]') as HTMLElement | null)?.click();
    });
    expect(
      await page
        .locator('#cb')
        .evaluate((el: HTMLElement & { value?: string }) => el.value ?? null),
    ).toBeNull();

    // …and nothing anywhere in the group is disabled.
    await expect(page.locator('#fs [disabled]')).toHaveCount(0);
    await expect(page.locator('#fs [aria-disabled="true"]')).toHaveCount(0);
  });

  test('readonly leaves controls focusable, tabbable and selectable', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-fieldset label="Order" readonly>
        <empty-tortilla-text-field id="tf" label="Street" value="12 Rue"></empty-tortilla-text-field>
        <empty-tortilla-checkbox id="cbx" label="Save"></empty-tortilla-checkbox>
      </empty-tortilla-fieldset>`,
    );
    await page.locator('#tf input').focus();
    await expect(page.locator('#tf input')).toBeFocused();
    // Tab still moves through the group — this is the whole point of read-only
    // over disabled.
    await page.keyboard.press('Tab');
    await expect(page.locator('#cbx input')).toBeFocused();
    // Text is still selectable.
    await page.locator('#tf input').click();
    await page.keyboard.press('ControlOrMeta+a');
    expect(
      await page.locator('#tf input').evaluate((el: HTMLInputElement) => el.selectionEnd),
    ).toBe('12 Rue'.length);
  });

  test('readonly announces read-only, not disabled', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-fieldset label="Order" readonly>
        <label>Street <input type="text" class="plain" /></label>
        <label>Country <select class="sel"><option value="a">A</option></select></label>
        <button class="btn" type="button">Go</button>
      </empty-tortilla-fieldset>`,
    );
    await expect(page.locator('.plain')).toHaveAttribute('readonly', '');
    await expect(page.locator('.sel')).toHaveAttribute('aria-readonly', 'true');
    // role="button" does not take aria-readonly; marking it would be an axe violation.
    await expect(page.locator('.btn')).not.toHaveAttribute('aria-readonly', 'true');
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('readonly still lets a link navigate', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-fieldset label="Order" readonly>
        <label>Street <input type="text" class="plain" /></label>
        <a href="#terms" id="lnk">Terms</a>
      </empty-tortilla-fieldset>`,
    );
    await page.locator('#lnk').click();
    // Following a link changes no value, so the guard must let it through.
    expect(new URL(page.url()).hash).toBe('#terms');
  });

  test('clearing readonly hands the group back', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-fieldset label="Order" id="fs" readonly>
        <empty-tortilla-text-field id="tf" label="Street"></empty-tortilla-text-field>
        <empty-tortilla-checkbox id="cbx" label="Save"></empty-tortilla-checkbox>
      </empty-tortilla-fieldset>`,
    );
    await page.evaluate(() => {
      (document.getElementById('fs') as HTMLElement & { readonly: boolean }).readonly = false;
    });
    await page.locator('#tf input').click();
    await page.keyboard.type('Paris');
    await expect(page.locator('#tf input')).toHaveValue('Paris');
    await page.locator('#cbx input').click();
    await expect(page.locator('#cbx input')).toBeChecked();
  });

  test('legend slot overrides the label fallback', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-fieldset label="fallback"><span slot="legend">Shipping address</span></empty-tortilla-fieldset>`,
    );
    await expect(page.locator('legend')).toContainText('Shipping address');
  });

  test('axe audit passes', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-fieldset label="Address"><label>Street<input type="text" /></label></empty-tortilla-fieldset>`,
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes when disabled', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-fieldset label="Address" disabled><label>Street<input type="text" /></label></empty-tortilla-fieldset>`,
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('visual snapshot — default', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-fieldset label="Address"><label>Street<input type="text" /></label></empty-tortilla-fieldset>`,
    );
    await expect(
      page.locator('empty-tortilla-fieldset > [data-empty-tortilla-component-name="fieldset"]'),
    ).toHaveScreenshot();
  });

  test('visual snapshot — disabled', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-fieldset label="Address" disabled><label>Street<input type="text" /></label></empty-tortilla-fieldset>`,
    );
    await expect(
      page.locator('empty-tortilla-fieldset > [data-empty-tortilla-component-name="fieldset"]'),
    ).toHaveScreenshot();
  });

  test('groups a labeled control under a legend with no for attribute', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-fieldset label="Shipping address">
         <label for="street">Street</label>
         <input id="street" type="text" />
       </empty-tortilla-fieldset>`,
    );
    const root = page.locator(
      'empty-tortilla-fieldset > [data-empty-tortilla-component-name="fieldset"]',
    );
    await expect(root).toHaveJSProperty('tagName', 'FIELDSET');
    await expect(
      page.locator('empty-tortilla-label [data-empty-tortilla-component-name="label"]'),
    ).not.toHaveAttribute('for', /.+/);
  });

  test('axe audit passes — helper, error and required on a radiogroup', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-fieldset label="Plan" required invalid helper-text="Pick one" error-text="Required" group-role="radiogroup">
         <label><input type="radio" name="p" value="a" /> A</label>
         <label><input type="radio" name="p" value="b" /> B</label>
       </empty-tortilla-fieldset>`,
    );
    await expect(page.locator('[data-part="error"]')).toContainText('Required');
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('the legend names the group — label prop and slotted legend', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-fieldset id="a" label="Shipping address"><input aria-label="Street" /></empty-tortilla-fieldset>
       <empty-tortilla-fieldset id="b"><span slot="legend">Billing address</span><input aria-label="Street" /></empty-tortilla-fieldset>`,
    );
    await expect(page.locator('#a fieldset')).toHaveAccessibleName('Shipping address');
    await expect(page.locator('#b fieldset')).toHaveAccessibleName('Billing address');
    await expect(page.getByRole('group', { name: 'Shipping address' })).toHaveCount(1);
    expect((await runAxe(page)).violations).toEqual([]);
  });

  test('radio-group and checkbox-group are named by their label (the required marker is not)', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-radio-group label="Plan" name="plan" required>
         <empty-tortilla-radio value="a" label="A"></empty-tortilla-radio>
         <empty-tortilla-radio value="b" label="B"></empty-tortilla-radio>
       </empty-tortilla-radio-group>
       <empty-tortilla-checkbox-group label="Topics">
         <empty-tortilla-checkbox value="x" label="X"></empty-tortilla-checkbox>
       </empty-tortilla-checkbox-group>`,
    );
    await expect(page.getByRole('radiogroup', { name: 'Plan', exact: true })).toHaveCount(1);
    await expect(page.getByRole('group', { name: 'Topics', exact: true })).toHaveCount(1);
  });

  test('readonly locks the later components too: knob, signature-pad, rich-text', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-fieldset label="Locked" readonly>
         <empty-tortilla-knob id="knob" label="Volume" value="10"></empty-tortilla-knob>
         <empty-tortilla-signature-pad id="pad" label="Sign"></empty-tortilla-signature-pad>
         <empty-tortilla-rich-text id="rt" label="Notes"></empty-tortilla-rich-text>
       </empty-tortilla-fieldset>`,
    );
    for (const id of ['knob', 'pad', 'rt']) {
      await expect(page.locator(`#${id}`)).toHaveAttribute('readonly', '');
    }
    const dial = page.locator('#knob [role="slider"]');
    await dial.focus();
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('ArrowUp');
    await expect(dial).toHaveAttribute('aria-valuenow', '10');

    const box = (await page.locator('#pad [data-part="canvas"]').boundingBox())!;
    await page.mouse.move(box.x + 20, box.y + 20);
    await page.mouse.down();
    await page.mouse.move(box.x + 120, box.y + 40, { steps: 6 });
    await page.mouse.up();
    expect(await page.locator('#pad').evaluate((el: any) => el.value ?? '')).toBe('');

    // Unstyled, the empty editor has no box to click: focus it the keyboard way.
    await page.locator('#rt [data-part="editor"]').focus();
    await page.keyboard.type('hello');
    await expect(page.locator('#rt [data-part="editor"]')).not.toContainText('hello');

    expect((await runAxe(page)).violations).toEqual([]);
  });

  test('readonly: a native range stays put (keys, click) and gets no meaningless readonly', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-fieldset label="Locked" readonly>
         <input id="r" type="range" min="0" max="10" value="5" aria-label="Level" />
         <input id="c" type="color" value="#ff0000" aria-label="Colour" />
         <input id="n" type="number" value="3" aria-label="Count" />
       </empty-tortilla-fieldset>`,
    );
    const range = page.locator('#r');
    await expect(range).not.toHaveAttribute('readonly', /.*/);
    await expect(page.locator('#c')).not.toHaveAttribute('readonly', /.*/);
    await expect(page.locator('#n')).toHaveAttribute('readonly', '');
    await range.focus();
    for (const key of ['ArrowRight', 'ArrowUp', 'End', 'Home', 'PageUp']) {
      await page.keyboard.press(key);
    }
    await expect(range).toHaveValue('5');
    const box = (await range.boundingBox())!;
    await page.mouse.click(box.x + box.width - 2, box.y + box.height / 2);
    await expect(range).toHaveValue('5');
  });

  test('readonly leaves static text selectable and controls focusable by click', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-fieldset label="Review" readonly>
         <p id="p">Copy this reference</p>
         <empty-tortilla-checkbox id="cbx" label="Agree"></empty-tortilla-checkbox>
         <empty-tortilla-rating id="rt" label="Score" value="2"></empty-tortilla-rating>
         <select id="sel" aria-label="Pick"><option value="a">A</option><option value="b">B</option></select>
       </empty-tortilla-fieldset>`,
    );
    // On the first word (the <p> is full width; its middle is blank).
    await page.locator('#p').dblclick({ position: { x: 8, y: 8 } });
    expect(await page.evaluate(() => getSelection()?.toString().trim())).toBe('Copy');

    await page.locator('#cbx input').click();
    await expect(page.locator('#cbx input')).toBeFocused();
    await expect(page.locator('#cbx input')).not.toBeChecked();

    await page.locator('#rt [data-part="item"]').nth(3).click();
    await expect(page.locator('#rt [role="slider"]')).toBeFocused();
    expect(await page.locator('#rt').evaluate((el: any) => el.value)).toBe(2);

    await page.locator('#sel').focus();
    await page.keyboard.press('ArrowDown');
    await expect(page.locator('#sel')).toHaveValue('a');
  });

  test('readonly: a drag-to-move transfer cannot be dragged into a new value', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-fieldset label="Locked" readonly>
         <empty-tortilla-transfer id="t" drag-to-move>
           <empty-tortilla-listbox-option value="alice" label="Alice"></empty-tortilla-listbox-option>
           <empty-tortilla-listbox-option value="bob" label="Bob"></empty-tortilla-listbox-option>
         </empty-tortilla-transfer>
       </empty-tortilla-fieldset>`,
    );
    const option = '[data-empty-tortilla-component-name="listbox-option"]';
    await page
      .locator(`#t [data-part="source-pane"] ${option}`)
      .filter({ hasText: 'Bob' })
      .dragTo(page.locator('#t [data-part="target-pane"]'));
    await expect(page.locator(`#t [data-part="target-pane"] ${option}`)).toHaveCount(0);
    expect(await page.locator('#t').evaluate((el: any) => el.value)).toEqual([]);
  });

  test('readonly: an input of an unknown type (a text input to the browser) is locked', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-fieldset label="Locked" readonly>
         <input id="d" type="datetime" value="kept" aria-label="When" />
       </empty-tortilla-fieldset>`,
    );
    await expect(page.locator('#d')).toHaveAttribute('readonly', '');
    await page.locator('#d').click();
    await page.keyboard.type('xyz');
    await expect(page.locator('#d')).toHaveValue('kept');
  });

  test('the touch guard is registered only while the group is readonly', async ({
    page,
    browserName,
  }) => {
    test.skip(browserName !== 'chromium', 'reads listeners over CDP');
    await setContent(
      page,
      `<empty-tortilla-radio-group label="Plan">
         <empty-tortilla-radio value="a" label="A"></empty-tortilla-radio>
       </empty-tortilla-radio-group>`,
    );
    const client = await page.context().newCDPSession(page);
    const touchListeners = async () => {
      const { result } = await client.send('Runtime.evaluate', {
        expression: 'document.querySelector("empty-tortilla-fieldset")',
      });
      const { listeners } = await client.send('DOMDebugger.getEventListeners', {
        objectId: result.objectId!,
      });
      return listeners.filter((l) => l.type === 'touchstart').length;
    };
    expect(await touchListeners()).toBe(0);
    await page.locator('empty-tortilla-fieldset').evaluate((el: any) => (el.readonly = true));
    await expect.poll(touchListeners).toBe(1);
    await page.locator('empty-tortilla-fieldset').evaluate((el: any) => (el.readonly = false));
    await expect.poll(touchListeners).toBe(0);
  });
});

test.describe('empty-tortilla-fieldset — touch', () => {
  test.skip(({ browserName }) => browserName === 'firefox', 'isMobile is not supported in Firefox');
  test.use(TOUCH_CONTEXT);

  test('@mobile readonly: a tap on a native range track does not move it', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-fieldset label="Locked" readonly>
         <input id="r" type="range" min="0" max="10" value="5" aria-label="Level" style="width: 300px" />
       </empty-tortilla-fieldset>`,
    );
    const box = (await page.locator('#r').boundingBox())!;
    await page.touchscreen.tap(box.x + box.width - 4, box.y + box.height / 2);
    await expect(page.locator('#r')).toHaveValue('5');
  });
});

test.describe('empty-tortilla-fieldset — after a move, read-only buttons, required', () => {
  test('a moved read-only group still refuses edits and reaches controls added after the move', async ({
    page,
  }) => {
    await setContent(
      page,
      `<div id="a"><empty-tortilla-fieldset label="Locked" id="fs" readonly>
         <input type="checkbox" id="box" aria-label="Save" />
       </empty-tortilla-fieldset></div><div id="b"></div>`,
    );
    await page.evaluate(() => {
      document.getElementById('b')!.appendChild(document.getElementById('fs')!);
    });
    await page.locator('#box').click();
    await expect(page.locator('#box')).not.toBeChecked();
    await page.evaluate(() => {
      const input = document.createElement('input');
      input.id = 'late';
      input.setAttribute('aria-label', 'Late');
      document.getElementById('fs')!.appendChild(input);
    });
    await expect(page.locator('#late')).toHaveAttribute('readonly', '');
  });

  test('read-only marks the buttons it blocks aria-disabled, and lets a summary and an exempt button work', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-fieldset label="Order" id="fs" readonly>
         <button type="button" id="go">Go</button>
         <button type="button" id="own" aria-disabled="false">Own</button>
         <details id="d"><summary id="s">More</summary>Details</details>
         <span data-readonly-exempt><button type="button" id="help">Help</button></span>
         <empty-tortilla-toggle id="tg" label="Bold"></empty-tortilla-toggle>
       </empty-tortilla-fieldset>`,
    );
    await expect(page.locator('#go')).toHaveAttribute('aria-disabled', 'true');
    // A value the consumer set is theirs.
    await expect(page.locator('#own')).toHaveAttribute('aria-disabled', 'false');
    await expect(page.locator('#help')).not.toHaveAttribute('aria-disabled', 'true');
    await expect(page.locator('#s')).not.toHaveAttribute('aria-disabled', 'true');

    await page.evaluate(() => {
      document.getElementById('help')!.addEventListener('click', () => {
        document.body.dataset.help = 'yes';
      });
    });
    await page.locator('#help').click();
    expect(await page.evaluate(() => document.body.dataset.help)).toBe('yes');
    await page.locator('#s').click();
    await expect(page.locator('#d')).toHaveAttribute('open', '');

    // Clearing read-only removes only the marks the group added.
    await page.evaluate(() => {
      (document.getElementById('fs') as HTMLElement & { readonly: boolean }).readonly = false;
    });
    await expect(page.locator('#go')).not.toHaveAttribute('aria-disabled');
    await expect(page.locator('#own')).toHaveAttribute('aria-disabled', 'false');
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('a toggle in a read-only group is guarded on Enter and Space too', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-fieldset label="Format" readonly>
         <empty-tortilla-toggle id="tg" label="Bold"></empty-tortilla-toggle>
       </empty-tortilla-fieldset>`,
    );
    const button = page.locator('#tg button');
    await button.focus();
    await page.keyboard.press('Enter');
    await expect(button).toHaveAttribute('aria-pressed', 'false');
    await page.keyboard.press('Space');
    await expect(button).toHaveAttribute('aria-pressed', 'false');
    await expect(button).toHaveAttribute('aria-disabled', 'true');
    // The same keys press it once the group is editable: the guard, not the toggle, refused.
    await page.evaluate(() => {
      (
        document.querySelector('empty-tortilla-fieldset') as HTMLElement & { readonly: boolean }
      ).readonly = false;
    });
    await expect(button).not.toHaveAttribute('aria-disabled', 'true');
    await button.focus();
    await page.keyboard.press('Enter');
    await expect(button).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press('Space');
    await expect(button).toHaveAttribute('aria-pressed', 'false');
  });

  test('a required plain group says "required" with its name; a radiogroup uses aria-required', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-fieldset id="plain" label="Toppings" required>
         <label><input type="checkbox" /> Cheese</label>
       </empty-tortilla-fieldset>
       <empty-tortilla-fieldset id="rg" label="Size" required group-role="radiogroup">
         <label><input type="radio" name="s" /> S</label>
       </empty-tortilla-fieldset>`,
    );
    await expect(page.locator('#plain fieldset')).toHaveAccessibleName('Toppings required');
    await expect(page.locator('#rg fieldset')).toHaveAccessibleName('Size');
    await expect(page.locator('#rg fieldset')).toHaveAttribute('aria-required', 'true');
    // The words are for screen readers only.
    await expect(page.locator('#plain [data-part="required-text"]')).toHaveCSS(
      'position',
      'absolute',
    );
  });
});
