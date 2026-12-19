import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe, spyOnEvent } from '../../../e2e-utils';

test.describe('empty-tortilla-password-input', () => {
  test('renders a masked input with label and a toggle button', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-password-input label="Password"></empty-tortilla-password-input>',
    );
    await expect(page.locator('input')).toHaveAttribute('type', 'password');
    await expect(page.locator('label')).toHaveText('Password');
    await expect(page.locator('[data-part="toggle-button"] button')).toBeVisible();
  });

  test('toggle button has an accessible name that flips with state', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-password-input label="Password"></empty-tortilla-password-input>',
    );
    const toggle = page.locator('[data-part="toggle-button"] button');
    await expect(toggle).toHaveAccessibleName('Show password');
    await toggle.click();
    await expect(toggle).toHaveAccessibleName('Hide password');
  });

  test('clicking the toggle reveals then re-masks the value', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-password-input label="Password" value="hunter2"></empty-tortilla-password-input>',
    );
    const input = page.locator('input');
    const toggle = page.locator('[data-part="toggle-button"] button');
    await expect(input).toHaveAttribute('type', 'password');
    await toggle.click();
    await expect(input).toHaveAttribute('type', 'text');
    await expect(input).toHaveValue('hunter2');
    await toggle.click();
    await expect(input).toHaveAttribute('type', 'password');
  });

  test('typing works normally and emits emptyTortillaPasswordInputInput', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-password-input label="Password"></empty-tortilla-password-input>',
    );
    const getEvents = await spyOnEvent(page, 'emptyTortillaPasswordInputInput');
    await page.locator('input').fill('secret');
    await expect(page.locator('input')).toHaveValue('secret');
    const events = await getEvents();
    expect(events[events.length - 1]).toBe('secret');
  });

  test('emits emptyTortillaPasswordInputRevealedChange on toggle click', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-password-input label="Password"></empty-tortilla-password-input>',
    );
    const getEvents = await spyOnEvent(page, 'emptyTortillaPasswordInputRevealedChange');
    await page.locator('[data-part="toggle-button"] button').click();
    const events = await getEvents();
    expect(events).toEqual([true]);
  });

  test('custom toggle: a tooltip-wrapped icon button works end to end — no nested-button HTML, real hover tooltip, real keyboard activation', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-password-input label="Password" value="hunter2">
        <empty-tortilla-tooltip slot="toggle">
          <button slot="trigger" type="button" aria-label="Show password" data-testid="toggle-trigger">
            👁
          </button>
          Show password
        </empty-tortilla-tooltip>
      </empty-tortilla-password-input>`,
    );
    // No nested <button>: the wrapper this component renders around a custom
    // toggle is a <div>, so the tooltip's own real trigger button is the only
    // <button> inside [data-part="toggle-button"].
    expect(await page.locator('[data-part="toggle-button"] button').count()).toBe(1);

    // Hover triggers the tooltip normally — its listeners are on the real trigger
    // button regardless of what wraps it.
    await page.locator('[data-testid="toggle-trigger"]').hover();
    await expect(page.locator('[role="tooltip"]')).toBeVisible();

    // Keyboard activation of the real trigger button still flips visibility —
    // the click bubbles up to this component's own delegated listener.
    await page.locator('[data-testid="toggle-trigger"]').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('input')).toHaveAttribute('type', 'text');
  });

  test('custom toggle: the full empty-tortilla-tooltip + empty-tortilla-button + empty-tortilla-icon combo works end to end — the docs-recommended "complex toggle" pattern', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-password-input label="Password" value="hunter2">
        <empty-tortilla-tooltip slot="toggle">
          <empty-tortilla-button slot="trigger" aria-label="Show password">
            <empty-tortilla-icon icon="lucide:eye"></empty-tortilla-icon>
          </empty-tortilla-button>
          Show password
        </empty-tortilla-tooltip>
      </empty-tortilla-password-input>`,
    );
    // Still only one real <button> inside the wrapper — empty-tortilla-button's
    // own inner <button>, not a second one from this component.
    expect(await page.locator('[data-part="toggle-button"] button').count()).toBe(1);

    // Hover shows the tooltip.
    await page.locator('empty-tortilla-button').hover();
    await expect(page.locator('[role="tooltip"]')).toBeVisible();

    // Keyboard focus on the real inner button also shows the tooltip (this is
    // the fix — empty-tortilla-button itself is never focusable, only its
    // inner <button> is).
    await page.locator('button').focus();
    await expect(page.locator('[role="tooltip"]')).toBeVisible();

    // Keyboard activation still flips visibility, bubbling up to this
    // component's own delegated click listener.
    await page.keyboard.press('Enter');
    await expect(page.locator('input')).toHaveAttribute('type', 'text');
  });

  test('custom toggle: wrapper is a div, not a button', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-password-input label="Password">
        <button slot="toggle" data-testid="my-toggle">Custom</button>
      </empty-tortilla-password-input>`,
    );
    await expect(page.locator('[data-part="toggle-button"]')).toHaveJSProperty('tagName', 'DIV');
  });

  test('custom toggle: data-state on the wrapper reflects revealed, for the slotted content to key off of', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-password-input label="Password">
        <button slot="toggle" data-testid="my-toggle">Custom</button>
      </empty-tortilla-password-input>`,
    );
    const wrapper = page.locator('[data-part="toggle-button"]');
    await expect(wrapper).toHaveAttribute('data-state', 'hidden');
    await page.locator('[data-testid="my-toggle"]').click();
    await expect(wrapper).toHaveAttribute('data-state', 'revealed');
  });

  test('disabled disables both the input and the toggle', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-password-input label="Password" disabled></empty-tortilla-password-input>',
    );
    await expect(page.locator('input')).toBeDisabled();
    await expect(page.locator('[data-part="toggle-button"] button')).toBeDisabled();
  });

  test('readonly blocks the toggle, and the toggle says so: it is exposed as disabled', async ({
    page,
  }) => {
    await setContent(
      page,
      '<empty-tortilla-password-input label="Password" readonly value="locked"></empty-tortilla-password-input>',
    );
    // An inoperable control must not be announced as operable (WCAG 4.1.2).
    await expect(page.locator('[data-part="toggle-button"] button')).toBeDisabled();
    await expect(page.locator('input')).toHaveAttribute('type', 'password');
  });

  test('the toggle never exposes aria-pressed: its name already says the next action', async ({
    page,
  }) => {
    // APG Button: a toggle whose label changes must not also carry aria-pressed, or a
    // screen reader reads "Hide password, pressed" while the password is shown.
    await setContent(
      page,
      '<empty-tortilla-password-input label="Password"></empty-tortilla-password-input>',
    );
    const toggle = page.locator('[data-part="toggle-button"] button');
    await expect(toggle).not.toHaveAttribute('aria-pressed', /.*/);
    await expect(toggle).toHaveAccessibleName('Show password');
    await toggle.click();
    await expect(page.locator('input')).toHaveAttribute('type', 'text');
    await expect(toggle).not.toHaveAttribute('aria-pressed', /.*/);
    await expect(toggle).toHaveAccessibleName('Hide password');
    await expect(page.locator('[data-part="announcer"]')).toHaveText('Your password is visible');
    expect((await runAxe(page)).violations).toEqual([]);
  });

  test('value tracks typing, so clearing it twice clears the input twice', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-password-input label="Password"></empty-tortilla-password-input>',
    );
    const host = page.locator('empty-tortilla-password-input');
    const input = page.locator('input');
    await input.fill('secret1');
    expect(await host.evaluate((el: any) => el.value)).toBe('secret1');
    await host.evaluate((el: any) => (el.value = ''));
    await expect(input).toHaveValue('');
    await input.fill('secret2');
    expect(await host.evaluate((el: any) => el.value)).toBe('secret2');
    await host.evaluate((el: any) => (el.value = ''));
    await expect(input).toHaveValue('');
  });

  test('form.reset() puts the initial value back on the host as well as in the input', async ({
    page,
  }) => {
    await setContent(
      page,
      `<form><empty-tortilla-password-input label="Password" name="pw" value="start"></empty-tortilla-password-input></form>`,
    );
    const host = page.locator('empty-tortilla-password-input');
    await page.locator('input').fill('changed');
    expect(await host.evaluate((el: any) => el.value)).toBe('changed');
    await page.evaluate(() => document.querySelector('form')!.reset());
    await expect(page.locator('input')).toHaveValue('start');
    expect(await host.evaluate((el: any) => el.value)).toBe('start');
  });

  test('spellcheck, autocapitalize and autocorrect stay off after the type flips', async ({
    page,
  }) => {
    await setContent(
      page,
      '<empty-tortilla-password-input label="Password"></empty-tortilla-password-input>',
    );
    const input = page.locator('input');
    await page.locator('[data-part="toggle-button"] button').click();
    await expect(input).toHaveAttribute('type', 'text');
    await expect(input).toHaveAttribute('spellcheck', 'false');
    // Firefox stores `off` as its synonym `none`.
    await expect(input).toHaveAttribute('autocapitalize', /^(off|none)$/);
    await expect(input).toHaveAttribute('autocorrect', 'off');
  });

  test('invalid state shows error text with role="alert"', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-password-input label="Password" invalid error-text="Too short"></empty-tortilla-password-input>',
    );
    await expect(page.locator('[role="alert"]')).toHaveText('Too short');
    await expect(page.locator('input')).toHaveAttribute('aria-invalid', 'true');
  });

  test('helper text is rendered', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-password-input label="Password" helper-text="At least 8 characters"></empty-tortilla-password-input>',
    );
    await expect(page.locator('[data-part="helper"]')).toHaveText('At least 8 characters');
  });

  test('renders strength slot content only when provided', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-password-input label="Password">
        <span slot="strength">Weak</span>
      </empty-tortilla-password-input>`,
    );
    await expect(page.locator('[data-part="strength"]')).toHaveText('Weak');
  });

  test('name/value participate in real form submission', async ({ page }) => {
    await setContent(
      page,
      `<form id="f">
        <empty-tortilla-password-input label="Password" name="password" value="hunter2"></empty-tortilla-password-input>
      </form>`,
    );
    const data = await page.evaluate(() => {
      const form = document.getElementById('f') as HTMLFormElement;
      return Object.fromEntries(new FormData(form).entries());
    });
    expect(data.password).toBe('hunter2');
  });

  test('axe audit passes — masked', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-password-input label="Password"></empty-tortilla-password-input>',
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — revealed', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-password-input label="Password" revealed></empty-tortilla-password-input>',
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — invalid', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-password-input label="Password" invalid error-text="Too short"></empty-tortilla-password-input>',
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('visual: password-input-default', async ({ page }) => {
    await setContent(
      page,
      `<style>
        empty-tortilla-password-input [data-empty-tortilla-component-name="password-input"] { display: flex; flex-direction: column; gap: 4px; width: 260px; font-family: sans-serif; }
        empty-tortilla-password-input [data-part="input-wrapper"] { display: flex; align-items: center; border: 1px solid #d1d5db; border-radius: 6px; padding: 0 8px; }
        empty-tortilla-password-input input { flex: 1; border: none; outline: none; padding: 8px 0; font-size: 14px; }
        empty-tortilla-password-input [data-part="toggle-button"] button { border: none; background: none; cursor: pointer; color: #6b7280; font-size: 12px; }
      </style>
      <empty-tortilla-password-input label="Password" value="hunter2"></empty-tortilla-password-input>`,
    );
    await expect(page).toHaveScreenshot('password-input-default.png');
  });
});
