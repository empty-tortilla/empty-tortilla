import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe, spyOnEvent, axeBuilder } from '../../../e2e-utils';
import { dispatchKey } from '../../../e2e-keys';

test.describe('empty-tortilla-editable', () => {
  test('renders the value in a display button', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-editable value="Q3 Roadmap" aria-label="Document title"></empty-tortilla-editable>',
    );
    await expect(page.locator('[data-part="display"]')).toHaveText('Q3 Roadmap');
    await expect(page.locator('[data-part="input"]')).not.toBeAttached();
  });

  test('clicking the display enters edit mode with the value pre-filled and selected', async ({
    page,
  }) => {
    await setContent(
      page,
      '<empty-tortilla-editable value="Q3 Roadmap" aria-label="Document title"></empty-tortilla-editable>',
    );
    await page.locator('[data-part="display"]').click();
    const input = page.locator('[data-part="input"]');
    await expect(input).toBeVisible();
    await expect(input).toBeFocused();
    await expect(input).toHaveValue('Q3 Roadmap');
  });

  test('pressing Enter/Space on the focused display enters edit mode (real <button> semantics)', async ({
    page,
  }) => {
    await setContent(
      page,
      '<empty-tortilla-editable value="X" aria-label="Title"></empty-tortilla-editable>',
    );
    await page.locator('[data-part="display"]').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-part="input"]')).toBeVisible();
  });

  test('typing then Enter commits the new value, returns to display, and refocuses the display button', async ({
    page,
  }) => {
    await setContent(
      page,
      '<empty-tortilla-editable value="Old" aria-label="Title"></empty-tortilla-editable>',
    );
    await page.locator('[data-part="display"]').click();
    await page.locator('[data-part="input"]').fill('New');
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-part="input"]')).not.toBeAttached();
    await expect(page.locator('[data-part="display"]')).toHaveText('New');
    await expect(page.locator('[data-part="display"]')).toBeFocused();
  });

  for (const composing of ['ime', 'safari'] as const) {
    test(`Enter and Escape while an IME composes (${composing}) keep editing`, async ({ page }) => {
      await setContent(
        page,
        '<empty-tortilla-editable value="Old" aria-label="Title"></empty-tortilla-editable>',
      );
      const changes = await spyOnEvent(page, 'emptyTortillaEditableChange');
      await page.locator('[data-part="display"]').click();
      const input = page.locator('[data-part="input"]');
      await input.fill('にほん');
      expect(await dispatchKey(input, { key: 'Enter', composing })).toBe(false);
      expect(await dispatchKey(input, { key: 'Escape', composing })).toBe(false);
      await expect(input).toBeVisible();
      await expect(input).toHaveValue('にほん');
      expect(await changes()).toEqual([]);
      await page.keyboard.press('Enter');
      await expect(page.locator('[data-part="display"]')).toHaveText('にほん');
    });
  }

  test('typing then clicking away commits the new value', async ({ page }) => {
    await setContent(
      page,
      '<div><empty-tortilla-editable value="Old" aria-label="Title"></empty-tortilla-editable><p id="elsewhere">elsewhere</p></div>',
    );
    await page.locator('[data-part="display"]').click();
    await page.locator('[data-part="input"]').fill('New');
    await page.locator('#elsewhere').click();
    await expect(page.locator('[data-part="input"]')).not.toBeAttached();
    await expect(page.locator('[data-part="display"]')).toHaveText('New');
  });

  test('emits emptyTortillaEditableChange with the new value on commit', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-editable value="Old" aria-label="Title"></empty-tortilla-editable>',
    );
    const getEvents = await spyOnEvent(page, 'emptyTortillaEditableChange');
    await page.locator('[data-part="display"]').click();
    await page.locator('[data-part="input"]').fill('New');
    await page.keyboard.press('Enter');
    const events = await getEvents();
    expect(events).toEqual(['New']);
  });

  test('Escape reverts to the pre-edit value, exits edit mode, and refocuses the display button', async ({
    page,
  }) => {
    await setContent(
      page,
      '<empty-tortilla-editable value="Old" aria-label="Title"></empty-tortilla-editable>',
    );
    await page.locator('[data-part="display"]').click();
    await page.locator('[data-part="input"]').fill('Discarded');
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-part="input"]')).not.toBeAttached();
    await expect(page.locator('[data-part="display"]')).toHaveText('Old');
    await expect(page.locator('[data-part="display"]')).toBeFocused();
  });

  test('Escape does not emit emptyTortillaEditableChange', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-editable value="Old" aria-label="Title"></empty-tortilla-editable>',
    );
    const getEvents = await spyOnEvent(page, 'emptyTortillaEditableChange');
    await page.locator('[data-part="display"]').click();
    await page.locator('[data-part="input"]').fill('Discarded');
    await page.keyboard.press('Escape');
    const events = await getEvents();
    expect(events).toHaveLength(0);
  });

  test('disabled display cannot be clicked into edit mode', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-editable value="X" aria-label="Title" disabled></empty-tortilla-editable>',
    );
    await expect(page.locator('[data-part="display"]')).toBeDisabled();
  });

  test('readonly display stays focusable but does not enter edit mode', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-editable value="X" aria-label="Title" readonly></empty-tortilla-editable>',
    );
    const display = page.locator('[data-part="display"]');
    await display.focus();
    await expect(display).toBeFocused();
    // aria-disabled: Playwright would wait for it to be enabled; a user can still click it.
    await display.click({ force: true });
    await expect(page.locator('[data-part="input"]')).not.toBeAttached();
  });

  test('helper text is rendered', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-editable value="X" aria-label="Title" helper-text="Click to rename"></empty-tortilla-editable>',
    );
    await expect(page.locator('[data-part="helper"]')).toHaveText('Click to rename');
  });

  test('invalid state shows error text with role="alert" and aria-invalid on the display', async ({
    page,
  }) => {
    await setContent(
      page,
      '<empty-tortilla-editable value="X" aria-label="Title" invalid error-text="Too short"></empty-tortilla-editable>',
    );
    await expect(page.locator('[role="alert"]')).toHaveText('Too short');
    await expect(page.locator('[data-part="display"]')).toHaveAttribute('aria-invalid', 'true');
  });

  test('invalid/required carry onto the input while editing', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-editable value="X" aria-label="Title" invalid required></empty-tortilla-editable>',
    );
    await page.locator('[data-part="display"]').click();
    const input = page.locator('[data-part="input"]');
    await expect(input).toHaveAttribute('aria-invalid', 'true');
    await expect(input).toHaveAttribute('aria-required', 'true');
    await expect(input).toHaveAttribute('required', '');
  });

  test('axe audit passes — invalid', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-editable value="X" aria-label="Title" invalid error-text="Too short"></empty-tortilla-editable>',
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('name/value participate in real form submission', async ({ page }) => {
    await setContent(
      page,
      `<form id="f">
        <empty-tortilla-editable name="title" value="Q3 Roadmap" aria-label="Title"></empty-tortilla-editable>
      </form>`,
    );
    const data = await page.evaluate(() => {
      const form = document.getElementById('f') as HTMLFormElement;
      return Object.fromEntries(new FormData(form).entries());
    });
    expect(data.title).toBe('Q3 Roadmap');
  });

  test('axe audit passes — display mode', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-editable value="Q3 Roadmap" aria-label="Document title"></empty-tortilla-editable>',
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — editing mode', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-editable value="Q3 Roadmap" aria-label="Document title" default-editing></empty-tortilla-editable>',
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('visual: editable-display', async ({ page }) => {
    await setContent(
      page,
      `<style>
        empty-tortilla-editable [data-part="display"] { border: none; background: none; font: inherit; padding: 4px 6px; border-radius: 4px; cursor: pointer; }
        empty-tortilla-editable [data-part="display"]:hover { background: #f3f4f6; }
        empty-tortilla-editable [data-part="input"] { font: inherit; padding: 4px 6px; border: 1px solid #6366f1; border-radius: 4px; }
      </style>
      <empty-tortilla-editable value="Q3 Roadmap" aria-label="Document title"></empty-tortilla-editable>`,
    );
    await expect(page).toHaveScreenshot('editable-display.png');
  });

  test('visual: editable-editing', async ({ page }) => {
    await setContent(
      page,
      `<style>
        empty-tortilla-editable [data-part="display"] { border: none; background: none; font: inherit; padding: 4px 6px; border-radius: 4px; cursor: pointer; }
        empty-tortilla-editable [data-part="input"] { font: inherit; padding: 4px 6px; border: 1px solid #6366f1; border-radius: 4px; }
      </style>
      <empty-tortilla-editable value="Q3 Roadmap" aria-label="Document title" default-editing></empty-tortilla-editable>`,
    );
    await expect(page).toHaveScreenshot('editable-editing.png');
  });

  // ── R18: confirm/cancel, keep open on blur, multiline ──────────────────────

  test.describe('actions, keep open on blur, multiline', () => {
    test('Save and Cancel end the edit; clicking them never commits on the way', async ({
      page,
    }) => {
      await setContent(
        page,
        `<empty-tortilla-editable value="Old" aria-label="Title" show-actions></empty-tortilla-editable>`,
      );
      await page.getByRole('button', { name: 'Title' }).click();
      const input = page.locator('[data-part="input"]');
      await input.fill('Draft');
      await page.locator('[data-part="cancel-button"]').click();
      await expect(page.getByRole('button', { name: 'Title' })).toHaveText('Old');
      await page.getByRole('button', { name: 'Title' }).click();
      await input.fill('Final');
      await page.locator('[data-part="confirm-button"]').click();
      await expect(page.getByRole('button', { name: 'Title' })).toHaveText('Final');
      await expect(page.getByRole('button', { name: 'Title' })).toBeFocused();
    });

    test('Tab from the input to the buttons keeps the editor open', async ({ page }) => {
      await setContent(
        page,
        `<empty-tortilla-editable value="Old" aria-label="Title" show-actions></empty-tortilla-editable>`,
      );
      await page.getByRole('button', { name: 'Title' }).click();
      // The editor focuses its input a frame after opening; Tab before that starts elsewhere.
      await expect(page.locator('[data-part="input"]')).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(page.locator('[data-part="confirm-button"]')).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(page.locator('[data-part="cancel-button"]')).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(page.getByRole('button', { name: 'Title' })).toBeFocused();
    });

    test('keepOpenOnBlur: clicking away leaves the editor open', async ({ page }) => {
      await setContent(
        page,
        `<empty-tortilla-editable value="Old" aria-label="Title" keep-open-on-blur></empty-tortilla-editable>
         <button id="away">away</button>`,
      );
      await page.getByRole('button', { name: 'Title' }).click();
      await page.locator('[data-part="input"]').fill('Pending');
      await page.locator('#away').click();
      await expect(page.locator('[data-part="input"]')).toHaveValue('Pending');
      await page.locator('[data-part="input"]').press('Enter');
      await expect(page.getByRole('button', { name: 'Title' })).toHaveText('Pending');
    });

    test('multiline: Enter adds a line, Control+Enter commits', async ({ page }) => {
      await setContent(
        page,
        `<empty-tortilla-editable value="One" aria-label="Notes" multiline></empty-tortilla-editable>`,
      );
      await page.getByRole('button', { name: 'Notes' }).click();
      const area = page.locator('textarea[data-part="input"]');
      await area.press('End');
      await area.press('Enter');
      await area.type('Two');
      await expect(area).toHaveValue('One\nTwo');
      await area.press('Control+Enter');
      await expect(page.locator('[data-part="display"]')).toHaveText('One\nTwo');
    });

    test('axe: editing with actions, multiline', async ({ page }) => {
      await setContent(
        page,
        `<empty-tortilla-editable label="Notes" value="One" multiline show-actions default-editing></empty-tortilla-editable>`,
      );
      expect((await runAxe(page)).violations).toEqual([]);
    });
  });

  test.describe('form value and naming', () => {
    const entries = (page: import('@playwright/test').Page) =>
      page.evaluate(() =>
        new FormData(document.querySelector<HTMLFormElement>('form')!).getAll('title'),
      );

    test('the editing input is not a second form control: one entry, the committed value', async ({
      page,
    }) => {
      await setContent(
        page,
        `<form><empty-tortilla-editable name="title" value="A" label="Title"></empty-tortilla-editable>
          <button type="submit">Submit</button></form>`,
      );
      await page.locator('[data-part="display"]').click();
      expect(await entries(page)).toEqual(['A']);
      await page.locator('[data-part="input"]').fill('B');
      expect(await entries(page)).toEqual(['A']);
      // A click on the submit button commits on the way (blur), and the form sees it once.
      await page.evaluate(() => {
        const form = document.querySelector('form')!;
        form.addEventListener('submit', (e) => {
          e.preventDefault();
          (window as any).__sent = new FormData(form).getAll('title');
        });
      });
      await page.getByRole('button', { name: 'Submit' }).click();
      expect(await page.evaluate(() => (window as any).__sent)).toEqual(['B']);
    });

    test('keep-open-on-blur: a submit mid-edit carries the committed value only', async ({
      page,
    }) => {
      await setContent(
        page,
        `<form><empty-tortilla-editable name="title" value="A" label="Title" keep-open-on-blur show-actions></empty-tortilla-editable>
          <button type="submit">Submit</button></form>`,
      );
      await page.locator('[data-part="display"]').click();
      await page.locator('[data-part="input"]').fill('B');
      await page.getByRole('button', { name: 'Submit' }).focus();
      await expect(page.locator('[data-part="input"]')).toBeAttached();
      expect(await entries(page)).toEqual(['A']);
    });

    test('a value set from outside reaches the form value; Escape keeps the original', async ({
      page,
    }) => {
      await setContent(
        page,
        `<form><empty-tortilla-editable name="title" value="A" label="Title"></empty-tortilla-editable></form>`,
      );
      await page.evaluate(() => {
        (document.querySelector('empty-tortilla-editable') as any).value = 'PROGRAMMATIC';
      });
      await expect(page.locator('[data-part="display"]')).toHaveText('PROGRAMMATIC');
      expect(await entries(page)).toEqual(['PROGRAMMATIC']);
      await page.locator('[data-part="display"]').click();
      await page.locator('[data-part="input"]').fill('typed');
      expect(await entries(page)).toEqual(['PROGRAMMATIC']);
      await page.keyboard.press('Escape');
      await expect(page.locator('[data-part="display"]')).toHaveText('PROGRAMMATIC');
      expect(await entries(page)).toEqual(['PROGRAMMATIC']);
    });

    test('the read view is named by its label plus the value it shows', async ({ page }) => {
      await setContent(
        page,
        `<empty-tortilla-editable id="a" value="Q3 Roadmap" label="Document title"></empty-tortilla-editable>
         <empty-tortilla-editable id="b" value="Q3 Roadmap" aria-label="Document title"></empty-tortilla-editable>
         <empty-tortilla-editable id="c" value="Q3 Roadmap"></empty-tortilla-editable>`,
      );
      await expect(page.locator('#a [data-part="display"]')).toHaveAccessibleName(
        'Document title Q3 Roadmap',
      );
      await expect(page.locator('#b [data-part="display"]')).toHaveAccessibleName(
        'Document title Q3 Roadmap',
      );
      await expect(page.locator('#c [data-part="display"]')).toHaveAccessibleName('Q3 Roadmap');
      await expect(page.locator('#b [data-part="display"]')).not.toHaveAttribute('aria-label', /./);
      // label-content-name-mismatch is experimental in axe: run it on purpose.
      const results = await axeBuilder(page)
        .options({ rules: { 'label-content-name-mismatch': { enabled: true } } })
        .analyze();
      expect(results.violations).toEqual([]);
    });

    test('readonly: the read view stays focusable and is announced as unavailable', async ({
      page,
    }) => {
      await setContent(
        page,
        '<empty-tortilla-editable value="X" label="Title" readonly></empty-tortilla-editable>',
      );
      const display = page.locator('[data-part="display"]');
      await expect(display).toHaveAttribute('aria-disabled', 'true');
      await page.keyboard.press('Tab');
      await expect(display).toBeFocused();
      expect((await runAxe(page)).violations).toEqual([]);
    });
  });
});
