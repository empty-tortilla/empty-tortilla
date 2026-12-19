import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe, spyOnEvent } from '../../../e2e-utils';
import { paintedFrames, statesOf } from '../../../e2e-frames';

const MARKUP = `
  <style>[data-part='panel']{background:#fff;border:1px solid #ccc;min-width:160px}</style>
  <button id="before">before</button>
  <empty-tortilla-split-button label="Save" menu-label="More save options">
    <empty-tortilla-menu-item value="as">Save as…</empty-tortilla-menu-item>
    <empty-tortilla-menu-item value="close">Save and close</empty-tortilla-menu-item>
  </empty-tortilla-split-button>
  <button id="after">after</button>`;

test.describe('empty-tortilla-split-button', () => {
  test('the primary and the menu trigger are two separate tab stops', async ({ page }) => {
    await setContent(page, MARKUP);
    await page.locator('#before').focus();
    await page.keyboard.press('Tab');
    // The primary action first…
    expect(await page.evaluate(() => document.activeElement?.textContent?.trim())).toBe('Save');
    await page.keyboard.press('Tab');
    // …then the menu trigger, each reachable on its own. A single stop with an arrow to the
    // caret would read as a roving-focus widget, which this is not.
    expect(await page.evaluate(() => document.activeElement?.getAttribute('aria-label'))).toBe(
      'More save options',
    );
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => document.activeElement?.id)).toBe('after');
  });

  test('the two buttons have different accessible names', async ({ page }) => {
    await setContent(page, MARKUP);
    // Named the same, the caret announces as a second "Save"; named by its glyph alone it
    // announces as just "button".
    const names = await page
      .locator('empty-tortilla-split-button button')
      .evaluateAll((els) =>
        els.map((el) => el.getAttribute('aria-label') ?? el.textContent?.trim()),
      );
    expect(new Set(names).size).toBe(names.length);
  });

  test('the primary click fires once, not twice', async ({ page }) => {
    await setContent(page, MARKUP);
    const clicks = await spyOnEvent(page, 'emptyTortillaSplitButtonClick');
    const buttonClicks = await spyOnEvent(page, 'emptyTortillaButtonClick');
    await page.locator('[data-part="action"] button').click();
    // The composed button's own event is stopped at the child, so a listener above receives
    // only the split button's.
    expect(await clicks()).toHaveLength(1);
    expect(await buttonClicks()).toEqual([]);
  });

  test('the menu opens and a selection is re-emitted with its value', async ({ page }) => {
    await setContent(page, MARKUP);
    const selects = await spyOnEvent(page, 'emptyTortillaSplitButtonSelect');
    await page.locator('[data-part="menu"] button').click();
    await expect(page.locator('[role="menuitem"]').first()).toBeVisible();
    await page.locator('[role="menuitem"]').first().click();
    const seen = (await selects()) as Array<{ value: string }>;
    expect(seen).toHaveLength(1);
    expect(seen[0]!.value).toBe('as');
  });

  test('ArrowDown on the trigger opens the menu with focus on the first item', async ({ page }) => {
    await setContent(page, MARKUP);
    await page.locator('[data-part="menu"] button').focus();
    await page.keyboard.press('ArrowDown');
    // The focusable element is the item's own rendered role="menuitem", not the host wrapper —
    // the host is a custom element and never takes focus itself.
    await expect(page.locator('[role="menuitem"]').first()).toBeFocused();
  });

  test('disabled stops both halves', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-split-button label="Save" disabled>
         <empty-tortilla-menu-item value="as">Save as…</empty-tortilla-menu-item>
       </empty-tortilla-split-button>`,
    );
    const disabled = await page
      .locator('empty-tortilla-split-button button')
      .evaluateAll((els) => els.every((el) => (el as HTMLButtonElement).disabled));
    expect(disabled).toBe(true);
  });

  test('passes axe, closed and open', async ({ page }) => {
    await setContent(page, MARKUP);
    expect((await runAxe(page)).violations).toEqual([]);
    await page.locator('[data-part="menu"] button').click();
    await expect(page.locator('[role="menuitem"]').first()).toBeVisible();
    expect((await runAxe(page)).violations).toEqual([]);
  });

  test.describe('a slotted trigger', () => {
    const SLOTTED = (trigger: string, extra = '') => `
      <style>[data-part='panel']{background:#fff;border:1px solid #ccc;min-width:160px}</style>
      <empty-tortilla-split-button label="Save" ${extra}>
        ${trigger}
        <empty-tortilla-menu-item value="as">Save as…</empty-tortilla-menu-item>
      </empty-tortilla-split-button>`;
    const setDisabled = (page: import('@playwright/test').Page, value: boolean) =>
      page.evaluate((v) => {
        (document.querySelector('empty-tortilla-split-button') as any).disabled = v;
      }, value);

    for (const [name, trigger] of [
      [
        'empty-tortilla-button',
        '<empty-tortilla-button slot="trigger" aria-label="More save options">v</empty-tortilla-button>',
      ],
      ['native button', '<button slot="trigger" aria-label="More save options">v</button>'],
    ] as const) {
      test(`${name}: disabled on and off again restores it, and it opens the menu`, async ({
        page,
      }) => {
        await setContent(page, SLOTTED(trigger));
        const btn = page.getByRole('button', { name: 'More save options' });
        await setDisabled(page, true);
        await expect(btn).toBeDisabled();
        await expect(page.getByRole('button', { name: 'Save', exact: true })).toBeDisabled();
        await setDisabled(page, false);
        await expect(btn).toBeEnabled();
        await expect(page.getByRole('button', { name: 'Save', exact: true })).toBeEnabled();
        await btn.click();
        await expect(page.locator('[role="menuitem"]').first()).toBeVisible();
      });
    }

    test('a wrapped trigger is disabled through its inner button and the menu stays shut', async ({
      page,
    }) => {
      await setContent(
        page,
        SLOTTED('<span slot="trigger"><button aria-label="More save options">v</button></span>'),
      );
      const btn = page.getByRole('button', { name: 'More save options' });
      await setDisabled(page, true);
      await expect(btn).toBeDisabled();
      await btn.click({ force: true });
      await expect(page.locator('[role="menuitem"]').first()).toBeHidden();
      await setDisabled(page, false);
      await expect(btn).toBeEnabled();
      await btn.click();
      await expect(page.locator('[role="menuitem"]').first()).toBeVisible();
    });

    test('a non-button trigger is aria-disabled and opens nothing while disabled', async ({
      page,
    }) => {
      await setContent(
        page,
        SLOTTED(
          '<span slot="trigger" role="button" tabindex="0" aria-label="More save options">v</span>',
        ),
      );
      const trigger = page.getByRole('button', { name: 'More save options' });
      await setDisabled(page, true);
      await expect(trigger).toHaveAttribute('aria-disabled', 'true');
      await trigger.click({ force: true });
      await trigger.focus();
      await page.keyboard.press('Enter');
      await page.keyboard.press('ArrowDown');
      await expect(page.locator('[role="menuitem"]').first()).toBeHidden();
      await setDisabled(page, false);
      await expect(trigger).not.toHaveAttribute('aria-disabled', 'true');
      await trigger.click();
      await expect(page.locator('[role="menuitem"]').first()).toBeVisible();
    });

    test('a trigger the consumer disabled stays disabled when the split button re-enables', async ({
      page,
    }) => {
      await setContent(
        page,
        SLOTTED('<button slot="trigger" aria-label="More save options" disabled>v</button>'),
      );
      const btn = page.getByRole('button', { name: 'More save options' });
      await setDisabled(page, true);
      await setDisabled(page, false);
      await expect(btn).toBeDisabled();
    });
  });

  test.describe('label slot', () => {
    const LABELLED = `
      <style>.lbl { display: inline-flex; gap: 4px; }</style>
      <empty-tortilla-split-button label="Fallback" menu-label="More merge options">
        <span slot="label" class="lbl"><svg width="8" height="8" aria-hidden="true"></svg>Merge</span>
        <empty-tortilla-menu-item value="squash">Squash and merge</empty-tortilla-menu-item>
      </empty-tortilla-split-button>`;

    test('slotted label content renders inside the primary button, in place of the prop', async ({
      page,
    }) => {
      await setContent(page, LABELLED);
      const primary = page.locator('[data-part="action"] button');
      const slotted = page.locator('.lbl');
      // Inside the real <button>, in its label part — not a hidden sibling beside it.
      await expect(primary.locator('[data-part="label"] .lbl')).toHaveCount(1);
      await expect(slotted).toBeVisible();
      await expect(slotted).not.toHaveAttribute('hidden', /.*/);
      await expect(primary).toHaveAccessibleName('Merge');
      await expect(primary).not.toContainText('Fallback');
      // The group is not named at all: the button says "Merge" once.
      await expect(page.getByRole('group')).toHaveAccessibleName('');
    });

    test('a consumer display rule cannot show the slotted label outside the button', async ({
      page,
    }) => {
      await setContent(page, LABELLED);
      const inside = await page
        .locator('.lbl')
        .evaluate((el) => !!el.closest('[data-empty-tortilla-component-name="button"]'));
      expect(inside).toBe(true);
    });

    test('clicking the slotted label fires the primary action', async ({ page }) => {
      await setContent(page, LABELLED);
      const clicks = await spyOnEvent(page, 'emptyTortillaSplitButtonClick');
      await page.locator('.lbl').click();
      // The inner button's own click is shielded; the split button re-emits one.
      await expect.poll(async () => (await clicks()).length).toBe(1);
    });

    test('the slotted label names the primary, and the group stays unnamed', async ({ page }) => {
      await setContent(
        page,
        `<empty-tortilla-split-button menu-label="More merge options">
          <span slot="label">Merge</span>
          <empty-tortilla-menu-item value="squash">Squash and merge</empty-tortilla-menu-item>
        </empty-tortilla-split-button>`,
      );
      await expect(page.getByRole('group')).toHaveAccessibleName('');
      await expect(page.locator('[data-part="action"] button')).toHaveAccessibleName('Merge');
    });
  });
});

test.describe('empty-tortilla-split-button — the first painted frame (2026-11-22)', () => {
  test('disabled, a component trigger paints disabled in its first frame', async ({ page }) => {
    const markup = `<empty-tortilla-split-button label="Save" disabled>
      <empty-tortilla-button slot="trigger" aria-label="More save options">More</empty-tortilla-button>
      <empty-tortilla-menu-item value="as">Save as…</empty-tortilla-menu-item>
    </empty-tortilla-split-button>`;
    // Loads the components' code first (the lazy build fetches it on first use).
    await setContent(page, `<div id="host">${markup}</div>`);
    const painted = await paintedFrames(page, markup, () => {
      const button = document.querySelector<HTMLButtonElement>('#host [slot="trigger"] button');
      if (!button?.checkVisibility({ visibilityProperty: true, checkVisibilityCSS: true }))
        return null;
      return button.disabled;
    });
    // `disabled` used to reach the trigger after load: one frame enabled.
    expect(statesOf(painted)).toEqual([true]);
  });
});
