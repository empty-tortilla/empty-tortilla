import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe, spyOnEvent, afterFrames } from '../../../e2e-utils';

/**
 * Browser-level behaviour for `empty-tortilla-form` — real constraint validation: the browser
 * decides what is invalid (a required native input, a form-associated custom element that set
 * its own validity), the component turns that into a summary, focus, and events.
 *
 * The summary's shape, the live re-check and the busy lock are covered in `form.spec.ts`.
 */
const FORM = `
  <empty-tortilla-form id="f">
    <label for="email">Email</label>
    <input id="email" name="email" type="email" required />
    <empty-tortilla-text-field name="nick" label="Nickname" required></empty-tortilla-text-field>
    <label for="age">Age</label>
    <input id="age" name="age" type="number" min="18" value="12" />
    <button type="submit">Send</button>
  </empty-tortilla-form>`;

test.describe('empty-tortilla-form', () => {
  test('a failing submit lists native and custom controls, focuses the summary, and never navigates', async ({
    page,
  }) => {
    await setContent(page, FORM);
    const invalid = await spyOnEvent(page, 'emptyTortillaFormInvalid');
    const submit = await spyOnEvent(page, 'emptyTortillaFormSubmit');
    await page.getByRole('button', { name: 'Send' }).click();
    const summary = page.locator('[data-part="summary"]');
    await expect(summary).toBeVisible();
    await expect(summary.locator('[data-part="summary-link"]')).toHaveCount(3);
    const texts = await summary.locator('[data-part="summary-link"]').allTextContents();
    expect(texts[0]).toMatch(/^Email:/);
    // The library's own control reports through the same channel as the native ones — named
    // by its rendered label, required indicator included.
    expect(texts[1]).toMatch(/^Nickname/);
    expect(texts[2]).toMatch(/^Age:/);
    // The GOV.UK pattern: focus on the summary, one Tab from its first link.
    await expect(summary).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(summary.locator('[data-part="summary-link"]').first()).toBeFocused();
    expect((await invalid()).length).toBe(1);
    expect((await submit()).length).toBe(0);
    expect(page.url()).not.toContain('?');
  });

  test('a required radio-group with no choice is one error, named by its legend, until picked', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-form id="f">
        <empty-tortilla-radio-group name="plan" label="Plan" required>
          <empty-tortilla-radio value="a" label="Basic"></empty-tortilla-radio>
          <empty-tortilla-radio value="b" label="Pro"></empty-tortilla-radio>
        </empty-tortilla-radio-group>
        <button type="submit">Send</button>
      </empty-tortilla-form>`,
    );
    const invalid = await spyOnEvent(page, 'emptyTortillaFormInvalid');
    const submit = await spyOnEvent(page, 'emptyTortillaFormSubmit');
    await page.getByRole('button', { name: 'Send' }).click();
    const links = page.locator('[data-part="summary-link"]');
    await expect(links).toHaveCount(1);
    await expect(links.first()).toContainText(/^Plan/);
    expect((await invalid()).length).toBe(1);
    expect((await submit()).length).toBe(0);
    await page.getByLabel('Pro').check();
    await expect(page.locator('[data-part="summary"]')).toBeHidden();
    await page.getByRole('button', { name: 'Send' }).click();
    const sent = (await submit()) as { values: Record<string, unknown> }[];
    expect(sent.length).toBe(1);
    expect(sent[0].values).toEqual({ plan: 'b' });
  });

  test('a text-field named only by aria-label is listed under that name, not its field name', async ({
    page,
  }) => {
    // text-field moves the host's aria-label onto its input (the prop keeps it).
    await setContent(
      page,
      `<empty-tortilla-form id="f">
        <empty-tortilla-text-field aria-label="Search terms" name="q" invalid error-text="Too short"></empty-tortilla-text-field>
        <button type="submit">Send</button>
      </empty-tortilla-form>`,
    );
    await page.getByRole('button', { name: 'Send' }).click();
    const links = page.locator('[data-part="summary-link"]');
    await expect(links).toHaveCount(1);
    await expect(links.first()).toHaveText(/^Search terms: Too short/);
  });

  test('a summary link moves focus to its control, fixing it drops it from the summary', async ({
    page,
  }) => {
    await setContent(page, FORM);
    await page.getByRole('button', { name: 'Send' }).click();
    const links = page.locator('[data-part="summary-link"]');
    await links.nth(2).click();
    await expect(page.locator('#age')).toBeFocused();
    await page.locator('#age').fill('30');
    await expect(links).toHaveCount(2);
    await page.locator('#email').fill('ada@example.com');
    await expect(links).toHaveCount(1);
    await page.locator('empty-tortilla-text-field input').fill('ada');
    await expect(page.locator('[data-part="summary"]')).toBeHidden();
  });

  // A checkable first in the list is focused like a text field: its focus ring shows even after
  // a mouse press on Send (a text box always shows it; a checkbox focused from script did not),
  // and it is never toggled — by the submit (`focusFirstInvalid`) or by its summary link.
  for (const { kind, markup, control } of [
    {
      kind: 'checkbox',
      markup: `<empty-tortilla-checkbox id="c" name="terms" label="I agree" required></empty-tortilla-checkbox>`,
      control: '#c input[type="checkbox"]',
    },
    {
      kind: 'switch',
      markup: `<empty-tortilla-switch id="c" name="news" label="Newsletter" required></empty-tortilla-switch>`,
      control: '#c [role="switch"]',
    },
    {
      kind: 'radio',
      markup: `<empty-tortilla-radio-group id="c" name="plan" label="Plan" required>
          <empty-tortilla-radio value="a" label="Basic"></empty-tortilla-radio>
          <empty-tortilla-radio value="b" label="Pro"></empty-tortilla-radio>
        </empty-tortilla-radio-group>`,
      control: '#c input[type="radio"] >> nth=0',
    },
  ]) {
    test(`a ${kind} first in the list is focused, visibly and unchanged, by the submit and by its link`, async ({
      page,
    }) => {
      await setContent(
        page,
        `<empty-tortilla-form id="f" focus-first-invalid>
          ${markup}
          <empty-tortilla-text-field id="nick" name="nick" label="Nickname" required></empty-tortilla-text-field>
          <button type="submit">Send</button>
        </empty-tortilla-form>`,
      );
      const target = page.locator(control);
      const state = () =>
        target.evaluate((el: HTMLElement) => ({
          focusVisible: el.matches(':focus-visible'),
          checked:
            (el as HTMLInputElement).checked === true || el.getAttribute('aria-checked') === 'true',
        }));
      // A mouse press, so the browser's own heuristic would leave the ring off.
      await page.getByRole('button', { name: 'Send' }).click();
      await expect(page.locator('[data-part="summary-link"]')).toHaveCount(2);
      await expect(target).toBeFocused();
      expect(await state()).toEqual({ focusVisible: true, checked: false });

      await page.locator('#nick input').click();
      await expect(target).not.toBeFocused();
      await page.locator('[data-part="summary-link"]').first().click();
      await expect(target).toBeFocused();
      expect(await state()).toEqual({ focusVisible: true, checked: false });
      // The host too: nothing chosen (a group's value), nothing checked.
      expect(
        await page
          .locator('#c')
          .evaluate((el: any) => (el.localName.endsWith('radio-group') ? el.value : el.checked)),
      ).toBeFalsy();
    });
  }

  test('a radio-group with a choice is focused on its checked radio', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-form id="f" focus-first-invalid>
        <empty-tortilla-radio-group id="g" name="plan" label="Plan" value="b" invalid error-text="Not available">
          <empty-tortilla-radio value="a" label="Basic"></empty-tortilla-radio>
          <empty-tortilla-radio value="b" label="Pro"></empty-tortilla-radio>
        </empty-tortilla-radio-group>
        <button type="submit">Send</button>
      </empty-tortilla-form>`,
    );
    await page.getByRole('button', { name: 'Send' }).click();
    await expect(page.locator('#g input[value="b"]')).toBeFocused();
    await expect(page.locator('#g input[value="b"]')).toBeChecked();
  });

  test('the overlay slot is shown in the busy overlay, in place of the spinner', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-form id="f" overlay-class="cover">
        <label for="email">Email</label>
        <input id="email" name="email" />
        <p slot="overlay" id="msg">Sending your answers…</p>
      </empty-tortilla-form>`,
    );
    const overlay = page.locator('empty-tortilla-block-ui [data-part="overlay"]');
    await expect(overlay).toBeHidden();
    await page.locator('#f').evaluate((el: any) => (el.busy = true));
    await expect(overlay).toBeVisible();
    await expect(overlay).toHaveClass(/cover/);
    await expect(overlay.locator('#msg')).toBeVisible();
    // The fallback spinner stays in the DOM, hidden by the slot polyfill.
    await expect(overlay.locator('empty-tortilla-spinner')).toBeHidden();
    await expect(overlay.getByRole('paragraph')).toHaveText('Sending your answers…');
    // Busy set from script, focus elsewhere: the region says it, the cover has no name of its own.
    await expect(page.locator('empty-tortilla-block-ui [data-part="status"]')).toHaveText(
      'Submitting',
    );
    // Not among the controls, which are inert while busy.
    await expect(page.locator('[data-part="fields"] #msg')).toHaveCount(0);
    await page.locator('#f').evaluate((el: any) => (el.busy = false));
    await expect(overlay).toBeHidden();
  });

  test('a passing submit emits the values and keeps the page', async ({ page }) => {
    await setContent(page, FORM);
    const submit = await spyOnEvent(page, 'emptyTortillaFormSubmit');
    await page.locator('#email').fill('ada@example.com');
    await page.locator('empty-tortilla-text-field input').fill('ada');
    await page.locator('#age').fill('30');
    await page.getByRole('button', { name: 'Send' }).click();
    await expect.poll(async () => (await submit()).length).toBe(1);
    const detail = (await submit())[0] as { values: Record<string, unknown> };
    expect(detail.values).toMatchObject({ email: 'ada@example.com', nick: 'ada', age: '30' });
    expect(page.url()).not.toContain('?');
  });

  test('validateOn="blur" reports a control as it is left, before any submit', async ({ page }) => {
    await setContent(
      page,
      FORM.replace(
        '<empty-tortilla-form id="f">',
        '<empty-tortilla-form id="f" validate-on="blur">',
      ),
    );
    await expect(page.locator('[data-part="summary"]')).toBeHidden();
    await page.locator('#email').focus();
    await page.keyboard.press('Tab');
    const links = page.locator('[data-part="summary-link"]');
    await expect(links).toHaveCount(1);
    await expect(links.first()).toHaveText(/^Email:/);
    // The untouched controls stay quiet until they are left too.
    await page.keyboard.press('Tab');
    await expect(links).toHaveCount(2);
  });

  test('disabled reaches native inputs and the library control alike', async ({ page }) => {
    await setContent(
      page,
      FORM.replace('<empty-tortilla-form id="f">', '<empty-tortilla-form id="f" disabled>'),
    );
    await expect(page.locator('#email')).toBeDisabled();
    await expect(page.locator('empty-tortilla-text-field input')).toBeDisabled();
    await expect(page.locator('[data-part="fields"]')).toHaveAttribute('disabled', '');
    await page.evaluate(() => ((document.getElementById('f') as any).disabled = false));
    await expect(page.locator('#email')).toBeEnabled();
    await expect(page.locator('empty-tortilla-text-field input')).toBeEnabled();
  });

  test('setErrors() shows a server verdict on a native and a library control, spent on edit', async ({
    page,
  }) => {
    await setContent(page, FORM);
    await page.locator('#email').fill('ada@example.com');
    await page.locator('empty-tortilla-text-field input').fill('ada');
    await page.locator('#age').fill('30');
    await page.evaluate(() =>
      (document.getElementById('f') as any).setErrors({
        email: 'Already registered',
        nick: 'Taken',
      }),
    );
    const links = page.locator('[data-part="summary-link"]');
    await expect(links).toHaveCount(2);
    await expect(links.nth(0)).toHaveText('Email: Already registered');
    await expect(links.nth(1)).toHaveText('Nickname: Taken');
    // As a failed submit: focus on the summary, which reads all of it.
    await expect(page.locator('[data-part="summary"]')).toBeFocused();
    await expect(page.locator('[data-part="summary"]')).toHaveAccessibleName(
      '2 fields need attention. Email: Already registered. Nickname: Taken',
    );
    // The library control shows the message as its own error line.
    await expect(page.locator('empty-tortilla-text-field [data-part="error"]')).toHaveText('Taken');
    await page.locator('#email').fill('ada2@example.com');
    await expect(links).toHaveCount(1);
    await page.locator('empty-tortilla-text-field input').fill('ada2');
    await expect(page.locator('[data-part="summary"]')).toBeHidden();
    await expect(page.locator('empty-tortilla-text-field [data-part="error"]')).toHaveCount(0);
  });

  test('dirty follows the values; getValues and setValues round-trip', async ({ page }) => {
    await setContent(page, FORM);
    const outer = page.locator('[data-empty-tortilla-component-name="form"]');
    await expect(outer).not.toHaveAttribute('data-dirty', 'true');
    await page.locator('#email').fill('ada@example.com');
    await expect(outer).toHaveAttribute('data-dirty', 'true');
    await page.locator('#email').fill('');
    await expect(outer).not.toHaveAttribute('data-dirty', 'true');
    await page.evaluate(() =>
      (document.getElementById('f') as any).setValues({ email: 'g@example.com', nick: 'grace' }),
    );
    await expect(page.locator('empty-tortilla-text-field input')).toHaveValue('grace');
    const values = await page.evaluate(() => (document.getElementById('f') as any).getValues());
    expect(values).toMatchObject({ email: 'g@example.com', nick: 'grace', age: '12' });
    await expect(outer).toHaveAttribute('data-dirty', 'true');
  });

  test('passes axe with a summary showing', async ({ page }) => {
    await setContent(page, FORM);
    await page.getByRole('button', { name: 'Send' }).click();
    await expect(page.locator('[data-part="summary"]')).toBeVisible();
    expect((await runAxe(page)).violations).toEqual([]);
  });

  /** Every form-level emptyTortillaFormChange, with its target, from now on. */
  const spyFormChanges = (page: import('@playwright/test').Page) =>
    page.evaluate(() => {
      const w = window as unknown as { formChanges: { target: string; detail: any }[] };
      w.formChanges = [];
      document.querySelectorAll('empty-tortilla-form').forEach((f) =>
        f.addEventListener('emptyTortillaFormChange', (e) => {
          if (e.target !== f) return;
          w.formChanges.push({
            target: (e.target as Element).tagName,
            detail: (e as CustomEvent).detail,
          });
        }),
      );
    });
  const formChanges = (page: import('@playwright/test').Page) =>
    page.evaluate(
      () => (window as unknown as { formChanges: { target: string; detail: any }[] }).formChanges,
    );
  const isDirty = (page: import('@playwright/test').Page) =>
    page.evaluate(() => (document.getElementById('f') as any).isDirty());

  test('a switch or a rating (no native input/change) makes the form dirty, one event each', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-form id="f">
        <empty-tortilla-switch name="news" value="yes" label="News"></empty-tortilla-switch>
        <empty-tortilla-rating name="score" label="Score"></empty-tortilla-rating>
      </empty-tortilla-form>`,
    );
    await spyFormChanges(page);
    const outer = page.locator('[data-empty-tortilla-component-name="form"]');

    await page.locator('[role="switch"]').click();
    await expect.poll(() => isDirty(page)).toBe(true);
    await expect(outer).toHaveAttribute('data-dirty', 'true');
    await expect.poll(async () => (await formChanges(page)).length).toBe(1);
    // Then nothing more: one edit is one event (a fixed wait is the only way to see "none").
    await page.waitForTimeout(150);
    let changes = await formChanges(page);
    expect(changes).toHaveLength(1);
    // The switch submits through its host only: one string, not an array.
    expect(changes[0].detail.values.news).toBe('yes');
    expect(changes[0].detail.dirty).toBe(true);

    await page.locator('empty-tortilla-rating [data-part="item"]').nth(3).click();
    await expect.poll(async () => (await formChanges(page)).length).toBe(2);
    // Then nothing more, as above.
    await page.waitForTimeout(150);
    changes = await formChanges(page);
    expect(changes).toHaveLength(2);
    expect(changes[1].detail.values.score).toBe('4');
  });

  test('one checkbox click is one form-level event, from the form', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-form id="f">
        <empty-tortilla-checkbox name="agree" value="yes" label="Agree"></empty-tortilla-checkbox>
        <label><input type="checkbox" name="plain" value="1" /> Plain</label>
      </empty-tortilla-form>`,
    );
    await spyFormChanges(page);
    await page.locator('empty-tortilla-checkbox input').click();
    await expect.poll(async () => (await formChanges(page)).length).toBe(1);
    await page.locator('input[name="plain"]').click();
    await expect.poll(async () => (await formChanges(page)).length).toBe(2);
    // Then nothing more: one click is one event (a fixed wait is the only way to see "none").
    await page.waitForTimeout(150);
    const changes = await formChanges(page);
    expect(changes).toHaveLength(2);
    expect(changes.map((c) => c.target)).toEqual(['EMPTY-TORTILLA-FORM', 'EMPTY-TORTILLA-FORM']);
    expect(changes[0].detail.values.agree).toBe('yes');
  });

  const RESETTABLE = (attrs = '') => `
    <empty-tortilla-form id="f" ${attrs}>
      <empty-tortilla-switch name="news" value="yes" label="News" checked></empty-tortilla-switch>
      <empty-tortilla-checkbox name="agree" value="yes" label="Agree" checked></empty-tortilla-checkbox>
      <empty-tortilla-text-field name="email" label="Email"></empty-tortilla-text-field>
      <button type="reset">Reset</button>
      <button type="submit">Send</button>
    </empty-tortilla-form>`;

  const editThenTypeAndClear = async (page: import('@playwright/test').Page) => {
    await page.locator('[role="switch"]').click();
    await page.locator('empty-tortilla-checkbox input').click();
    await expect.poll(() => isDirty(page)).toBe(true);
  };

  const typeAndClear = async (page: import('@playwright/test').Page) => {
    await page.locator('empty-tortilla-text-field input').fill('x');
    await page.locator('empty-tortilla-text-field input').fill('');
    // The form reads an edit two frames later; past that, the state is final.
    await afterFrames(page);
  };

  test('after reset() the reset values are clean: an edit undone leaves the form clean', async ({
    page,
  }) => {
    await setContent(page, RESETTABLE());
    await editThenTypeAndClear(page);
    await page.evaluate(() => (document.getElementById('f') as any).reset());
    await expect.poll(() => isDirty(page)).toBe(false);
    // The reset values are read two frames after the reset: type only after that.
    await afterFrames(page);
    await typeAndClear(page);
    expect(await isDirty(page)).toBe(false);
    await expect(page.locator('[data-empty-tortilla-component-name="form"]')).not.toHaveAttribute(
      'data-dirty',
      'true',
    );
  });

  test('after a reset button the reset values are clean too', async ({ page }) => {
    await setContent(page, RESETTABLE());
    await editThenTypeAndClear(page);
    await page.getByRole('button', { name: 'Reset' }).click();
    await expect.poll(() => isDirty(page)).toBe(false);
    // The reset values are read two frames after the reset: type only after that.
    await afterFrames(page);
    await typeAndClear(page);
    expect(await isDirty(page)).toBe(false);
  });

  test('after a resetOnSubmit submit the reset values are clean too', async ({ page }) => {
    await setContent(page, RESETTABLE('reset-on-submit'));
    await editThenTypeAndClear(page);
    await page.getByRole('button', { name: 'Send' }).click();
    await expect.poll(() => isDirty(page)).toBe(false);
    // The reset values are read two frames after the reset: type only after that.
    await afterFrames(page);
    await typeAndClear(page);
    expect(await isDirty(page)).toBe(false);
  });

  test('the summary lists a control once, without the required marker', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-form id="f">
        <empty-tortilla-checkbox name="agree" value="yes" label="Agree" required invalid error-text="You must accept"></empty-tortilla-checkbox>
        <button type="submit">Send</button>
      </empty-tortilla-form>`,
    );
    await page.getByRole('button', { name: 'Send' }).click();
    const links = page.locator('[data-part="summary-link"]');
    await expect(links).toHaveCount(1);
    await expect(page.locator('[data-part="summary-heading"]')).toHaveText(
      '1 field needs attention',
    );
    await expect(links.first()).toHaveText('Agree: You must accept');
  });

  test('a required empty field is listed by its label, without "*", once even with setErrors', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-form id="f">
        <empty-tortilla-text-field name="email" label="Email" required></empty-tortilla-text-field>
        <empty-tortilla-password-input name="pw" label="Password" required></empty-tortilla-password-input>
        <button type="submit">Send</button>
      </empty-tortilla-form>`,
    );
    await page.getByRole('button', { name: 'Send' }).click();
    const links = page.locator('[data-part="summary-link"]');
    await expect(links).toHaveCount(2);
    for (const text of await links.allTextContents()) expect(text).not.toContain('*');
    await expect(links.nth(0)).toHaveText(/^Email: /);
    await expect(links.nth(1)).toHaveText(/^Password: /);

    await page.evaluate(() => (document.getElementById('f') as any).setErrors({ email: 'Taken' }));
    await expect(links).toHaveCount(2);
    await expect(links.nth(0)).toHaveText('Email: Taken');
  });

  test('ids generated for the summary are unique across forms', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-form id="a"><empty-tortilla-rating name="r" label="R" required></empty-tortilla-rating></empty-tortilla-form>
       <empty-tortilla-form id="b"><empty-tortilla-rating name="r" label="R" required></empty-tortilla-rating></empty-tortilla-form>`,
    );
    // An invalid control with no id: make one invalid per form through its own prop.
    await page.evaluate(async () => {
      for (const id of ['a', 'b']) {
        const rating = document.querySelector(`#${id} empty-tortilla-rating`) as any;
        rating.removeAttribute('id');
        rating.invalid = true;
      }
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      for (const id of ['a', 'b']) await (document.getElementById(id) as any).validate();
    });
    // The summaries render after validate() resolves; wait for both rather than read once.
    await expect(page.locator('[data-part="summary-link"]')).toHaveCount(2);
    const hrefs = await page
      .locator('[data-part="summary-link"]')
      .evaluateAll((els) => els.map((a) => a.getAttribute('href')));
    expect(hrefs[0]).not.toBe(hrefs[1]);
    for (const [i, form] of ['a', 'b'].entries()) {
      const owner = await page.evaluate(
        ([href, formId]) => !!document.getElementById(formId)!.querySelector(href!),
        [hrefs[i], form] as const,
      );
      expect(owner).toBe(true);
    }
  });

  test('after a failed submit, typing does not re-announce the summary', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-form id="f">
        <empty-tortilla-text-field name="email" label="Email" type="email" required></empty-tortilla-text-field>
        <empty-tortilla-text-field name="nick" label="Nick" required></empty-tortilla-text-field>
        <button type="submit">Send</button>
      </empty-tortilla-form>`,
    );
    await page.getByRole('button', { name: 'Send' }).click();
    const summary = page.locator('[data-part="summary"]');
    // Not a live region: a group, focused, which its focus reads; the announcer stays quiet.
    await expect(summary).toHaveAttribute('role', 'group');
    await expect(page.locator('[data-part="summary-link"]')).toHaveCount(2);
    await expect(summary).toBeFocused();
    const lane = (name: string) =>
      page.locator(`[data-part="summary-status"] [data-lane="${name}"] > div`);
    await afterFrames(page, 4);
    await expect(lane('assertive')).toHaveCount(0);
    await expect(lane('polite')).toHaveCount(0);
    // Record every change of the summary's text from here on.
    await page.evaluate(() => {
      const w = window as any;
      w.__texts = [];
      const el = document.querySelector('[data-part="summary"]')!;
      new MutationObserver(() => w.__texts.push(el.textContent)).observe(el, {
        subtree: true,
        childList: true,
        characterData: true,
      });
    });
    // Chromium's email message quotes the typed text: each key would change it.
    await page.getByRole('textbox', { name: 'Email' }).pressSequentially('abc', { delay: 30 });
    await afterFrames(page, 4); // the summary re-checks two frames after an edit
    expect(await page.evaluate(() => (window as any).__texts.length)).toBe(0);
    await expect(lane('assertive')).toHaveCount(0);
    await expect(lane('polite')).toHaveCount(0);
    // A control fixed is a change of the set: the entry goes, said politely (focus is in the
    // field, not on the summary).
    await page.getByRole('textbox', { name: 'Nick' }).fill('ok');
    await expect(page.locator('[data-part="summary-link"]')).toHaveCount(1);
    await expect(lane('polite')).toHaveCount(1);
    await expect(lane('polite')).toContainText('1 field needs attention');
    // The next submit is read by its focus on the summary again, not by the announcer.
    await page.getByRole('button', { name: 'Send' }).click();
    await expect(summary).toBeFocused();
    await expect(summary).toHaveAccessibleName(/^1 field needs attention\. Email: /);
    await afterFrames(page, 4);
    await expect(lane('assertive')).toHaveCount(0);
    await expect(lane('polite')).toHaveCount(1);
  });

  test('focusFirstInvalid: the focused control says it is invalid, then the announcer reads the summary', async ({
    page,
  }) => {
    await setContent(
      page,
      FORM.replace(
        '<empty-tortilla-form id="f">',
        '<empty-tortilla-form id="f" focus-first-invalid>',
      ),
    );
    // Record where focus is at the moment the summary is read.
    await page.evaluate(() => {
      const w = window as any;
      w.__focusAtSummary = [];
      const lane = document.querySelector('[data-part="summary-status"] [data-lane="assertive"]')!;
      new MutationObserver(() => w.__focusAtSummary.push(document.activeElement?.id)).observe(
        lane,
        { childList: true },
      );
    });
    await page.getByRole('button', { name: 'Send' }).click();
    // The native input: invalid, described by its entry's message in the summary.
    const email = page.locator('#email');
    await expect(email).toBeFocused();
    await expect(email).toHaveAttribute('aria-invalid', 'true');
    const emailMessage = await page.locator('#email-form-error').textContent();
    expect(emailMessage).toBeTruthy();
    await expect(email).toHaveAccessibleDescription(emailMessage!);
    // The library field: invalid, described by its own error line, which shows the message.
    const nick = page.getByRole('textbox', { name: 'Nickname' });
    await expect(nick).toHaveAttribute('aria-invalid', 'true');
    const nickEntry = await page.locator('[data-part="summary-link"]').nth(1).textContent();
    const nickMessage = nickEntry!.replace(/^Nickname: /, '');
    await expect(nick).toHaveAccessibleDescription(nickMessage);
    // Its error line appears without speaking: the summary said it.
    await expect(page.locator('empty-tortilla-text-field [data-part="error"]')).not.toHaveAttribute(
      'role',
      'alert',
    );
    // The summary was read once focus had moved, so the focus change cannot cut it off.
    await expect
      .poll(() => page.evaluate(() => (window as any).__focusAtSummary))
      .toEqual(['email']);
    // Fixed: the marks go.
    await email.fill('ada@example.com');
    await expect(email).not.toHaveAttribute('aria-invalid', 'true');
    await expect(email).toHaveAccessibleDescription('');
    await nick.fill('ada');
    await expect(nick).not.toHaveAttribute('aria-invalid', 'true');
  });

  test('the focused summary is read once, whole: its name while focused, the heading after', async ({
    page,
  }) => {
    await setContent(page, FORM);
    await page.getByRole('button', { name: 'Send' }).click();
    const summary = page.locator('[data-part="summary"]');
    await expect(summary).toBeFocused();
    // What every reader says for a focused element: its name — here the heading and each entry.
    const entries = (await page.locator('[data-part="summary-link"]').allTextContents()).map((t) =>
      t.replace(/\s+/g, ' ').trim(),
    );
    expect(entries).toHaveLength(3);
    // A pause between the heading and each entry: ". " unless the text before ends a sentence.
    const whole = ['3 fields need attention', ...entries].reduce((out, part) =>
      /[.!?:…]$/.test(out) ? `${out} ${part}` : `${out}. ${part}`,
    );
    await expect(summary).toHaveAccessibleName(whole);
    // Nothing else reads it: no announcer entry races or repeats the focus announcement.
    await afterFrames(page, 4);
    await expect(page.locator('[data-part="summary-status"] [data-lane] > div')).toHaveCount(0);
    expect((await runAxe(page)).violations).toEqual([]);
    // Focus gone to a link: the group is named by its heading again, met once while browsing.
    await page.keyboard.press('Tab');
    await expect(page.locator('[data-part="summary-link"]').first()).toBeFocused();
    await expect(
      page.getByRole('group', { name: '3 fields need attention', exact: true }),
    ).toBeVisible();
    // The link still takes the user to its control.
    await page.keyboard.press('Enter');
    await expect(page.locator('#email')).toBeFocused();
  });

  test('while the summary has focus its heading and list belong to the element after it, so the name is all there is to read', async ({
    page,
    browserName,
  }) => {
    // NVDA reads a focused container's content after its name: with the whole summary as the
    // name and the same text inside, it said every error twice.
    await setContent(page, FORM);
    await page.getByRole('button', { name: 'Send' }).click();
    const summary = page.locator('[data-part="summary"]');
    await expect(summary).toBeFocused();
    const owner = page.locator('[data-part="summary"] + div');
    const heading = await page.locator('[data-part="summary-heading"]').getAttribute('id');
    const list = await page.locator('[data-part="summary-list"]').getAttribute('id');
    await expect(owner).toHaveAttribute('aria-owns', `${heading} ${list}`);
    // Nothing moves on screen: the list is still drawn inside the summary's box.
    const box = (await summary.boundingBox())!;
    const inside = (await page.locator('[data-part="summary-list"]').boundingBox())!;
    expect(inside.y).toBeGreaterThanOrEqual(box.y);
    expect(inside.y + inside.height).toBeLessThanOrEqual(box.y + box.height + 1);

    /** The links under the group named `name` in the browser's own accessibility tree. */
    const linksInGroup = async (name: RegExp) => {
      const cdp = await page.context().newCDPSession(page);
      const { nodes } = await cdp.send('Accessibility.getFullAXTree');
      const byId = new Map(nodes.map((n) => [n.nodeId, n]));
      const group = nodes.find((n) => n.role?.value === 'group' && name.test(n.name?.value ?? ''));
      expect(group, `a group named ${name}`).toBeTruthy();
      const walk = (id: string): number => {
        const node = byId.get(id);
        if (!node) return 0;
        return (
          (node.role?.value === 'link' ? 1 : 0) +
          (node.childIds ?? []).reduce((sum, child) => sum + walk(child), 0)
        );
      };
      const total = nodes.filter((n) => n.role?.value === 'link').length;
      await cdp.detach();
      return { inGroup: walk(group!.nodeId), total };
    };
    if (browserName === 'chromium') {
      expect(await linksInGroup(/^3 fields need attention\. /)).toEqual({ inGroup: 0, total: 3 });
    }

    // Tab still goes to the first link, and the content is the summary's own again.
    await page.keyboard.press('Tab');
    await expect(page.locator('[data-part="summary-link"]').first()).toBeFocused();
    await expect(owner).not.toHaveAttribute('aria-owns', /.*/);
    if (browserName === 'chromium') {
      expect(await linksInGroup(/^3 fields need attention$/)).toEqual({ inGroup: 3, total: 3 });
    }
    expect((await runAxe(page)).violations).toEqual([]);
  });

  test('a summary that already has focus is read by the announcer on the next failure', async ({
    page,
  }) => {
    await setContent(page, FORM);
    await page.getByRole('button', { name: 'Send' }).click();
    const summary = page.locator('[data-part="summary"]');
    await expect(summary).toBeFocused();
    // Submitted again from script while focus is still there: focusing it again says nothing.
    await page.evaluate(() => (document.getElementById('f') as any).submit());
    const assertive = page.locator('[data-part="summary-status"] [data-lane="assertive"] > div');
    await expect(assertive).toHaveCount(1);
    await expect(assertive).toContainText('3 fields need attention');
    await expect(summary).toBeFocused();
  });

  test('without a summary, the first invalid control is focused whatever focusFirstInvalid says', async ({
    page,
  }) => {
    await setContent(
      page,
      FORM.replace('<empty-tortilla-form id="f">', '<empty-tortilla-form id="f" summary="false">'),
    );
    await page.getByRole('button', { name: 'Send' }).click();
    await expect(page.locator('#email')).toBeFocused();
    await expect(page.locator('[data-part="summary"]')).toBeHidden();
    await expect(page.locator('[data-part="summary-status"] [data-lane] > div')).toHaveCount(0);
  });

  test('setErrors announces each message once: the field error line stays silent', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-form id="f">
        <empty-tortilla-text-field name="email" label="Email" value="a@b.c"></empty-tortilla-text-field>
      </empty-tortilla-form>`,
    );
    await page.evaluate(() => (document.getElementById('f') as any).setErrors({ email: 'Taken' }));
    await expect(page.locator('[data-part="summary-link"]')).toHaveText('Email: Taken');
    const fieldError = page.locator('empty-tortilla-text-field [data-part="error"]');
    await expect(fieldError).toHaveText('Taken');
    await expect(fieldError).not.toHaveAttribute('role', 'alert');
    await expect(fieldError).toHaveAttribute('aria-live', 'off');
    // Editing spends the server error and gives the field its own live error line back.
    await page.getByRole('textbox', { name: 'Email' }).fill('c@d.e');
    await expect(fieldError).toHaveCount(0);
    expect(
      await page.locator('empty-tortilla-text-field').evaluate((el: any) => el.errorLive),
    ).toBe('polite');
  });

  test('the summary shows each control’s own message', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-form id="f" invalid-label="Champ invalide">
        <empty-tortilla-text-field name="t" label="Nom" required required-message="Indiquez votre nom"></empty-tortilla-text-field>
        <empty-tortilla-switch name="s" label="Conditions" required required-message="Acceptez les conditions"></empty-tortilla-switch>
        <empty-tortilla-text-field name="c" label="Code" show-count maxlength="2" value="abcd" over-limit-label="{over} de trop"></empty-tortilla-text-field>
        <empty-tortilla-text-field name="g" label="Generic" invalid></empty-tortilla-text-field>
      </empty-tortilla-form>`,
    );
    await page.evaluate(() => (document.getElementById('f') as any).validate());
    await expect(page.locator('[data-part="summary-link"]')).toHaveText([
      'Nom: Indiquez votre nom',
      'Conditions: Acceptez les conditions',
      'Code: 2 de trop',
      // No message of its own: the form's translatable fallback, not the English one.
      'Generic: Champ invalide',
    ]);
  });

  test('setValues on a switch checks the host, never writes an inner input', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-form id="f">
        <empty-tortilla-switch name="sw" checked label="S"></empty-tortilla-switch>
        <empty-tortilla-switch name="off" checked label="Off"></empty-tortilla-switch>
      </empty-tortilla-form>`,
    );
    const values = await page.evaluate(async () => {
      const f = document.getElementById('f') as any;
      await f.setValues({ sw: true, off: false });
      return f.getValues();
    });
    expect(values).toEqual({ sw: 'on' });
    await expect(page.getByRole('switch', { name: 'Off' })).toHaveAttribute(
      'aria-checked',
      'false',
    );
  });

  test('getValues, validate, setValues and reset work with every host-submitted control', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-form id="f">
        <empty-tortilla-text-field id="t" label="T"></empty-tortilla-text-field>
        <empty-tortilla-switch id="s" label="S"></empty-tortilla-switch>
        <empty-tortilla-slider id="v" label="V" value="40"></empty-tortilla-slider>
        <empty-tortilla-slider id="r" label="R" range value="10,90"></empty-tortilla-slider>
      </empty-tortilla-form>`,
    );
    // Names set as properties, as every framework wrapper sets them.
    await page.evaluate(() => {
      for (const [id, name] of [
        ['t', 'text'],
        ['s', 'agree'],
        ['v', 'vol'],
        ['r', 'price'],
      ])
        (document.getElementById(id) as any).name = name;
    });
    const f = page.locator('#f');
    await expect
      .poll(() => f.evaluate((el: any) => el.getValues()))
      .toEqual({ text: '', vol: '40', price: ['10', '90'] });
    const after = await f.evaluate(async (el: any) => {
      await el.setValues({ text: 'hi', agree: true, vol: 70, price: ['20', '30'] });
      return el.getValues();
    });
    expect(after).toEqual({ text: 'hi', agree: 'on', vol: '70', price: ['20', '30'] });
    expect(await f.evaluate((el: any) => el.isDirty())).toBe(true);
    // validate() sees the hosts' validity.
    await page.locator('#s').evaluate((el: any) => (el.required = true));
    await page.locator('#s').evaluate((el: any) => (el.checked = false));
    expect(await f.evaluate((el: any) => el.validate())).toBe(false);
    await expect(page.locator('[data-part="summary-link"]')).toHaveText([
      'S: Turn this on to continue',
    ]);
    await f.evaluate((el: any) => el.reset());
    await expect
      .poll(() => f.evaluate((el: any) => el.getValues()))
      .toEqual({ text: '', vol: '40', price: ['10', '90'] });
  });
});
