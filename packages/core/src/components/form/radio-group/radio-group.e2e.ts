import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe, spyOnEvent } from '../../../e2e-utils';
import { paintedFrames, statesOf } from '../../../e2e-frames';

const GROUP = `
<empty-tortilla-radio-group label="Pick a plan">
  <empty-tortilla-radio value="free" label="Free"></empty-tortilla-radio>
  <empty-tortilla-radio value="pro" label="Pro"></empty-tortilla-radio>
  <empty-tortilla-radio value="enterprise" label="Enterprise"></empty-tortilla-radio>
</empty-tortilla-radio-group>
`;

test.describe('empty-tortilla-radio-group', () => {
  test('renders a fieldset with legend', async ({ page }) => {
    await setContent(page, GROUP);
    await expect(page.locator('fieldset')).toBeVisible();
    await expect(page.locator('legend')).toContainText('Pick a plan');
  });

  test('renders all child radio inputs', async ({ page }) => {
    await setContent(page, GROUP);
    await expect(page.locator('input[type="radio"]')).toHaveCount(3);
  });

  test('clicking a radio emits emptyTortillaRadioGroupChange with its value', async ({ page }) => {
    await setContent(page, GROUP);
    const getEvents = await spyOnEvent(page, 'emptyTortillaRadioGroupChange');
    await page.locator('input[type="radio"]').first().click();
    const events = await getEvents();
    expect(events).toHaveLength(1);
    expect(events[0]).toBe('free');
  });

  test('selecting a radio deselects the previously selected one', async ({ page }) => {
    await setContent(page, GROUP);
    const radios = page.locator('input[type="radio"]');
    await radios.nth(0).click();
    await expect(radios.nth(0)).toBeChecked();
    await radios.nth(1).click();
    await expect(radios.nth(1)).toBeChecked();
    await expect(radios.nth(0)).not.toBeChecked();
  });

  test('disabled group disables all radios', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-radio-group label="Pick a plan" disabled>
        <empty-tortilla-radio value="free" label="Free"></empty-tortilla-radio>
        <empty-tortilla-radio value="pro" label="Pro"></empty-tortilla-radio>
      </empty-tortilla-radio-group>`,
    );
    const radios = page.locator('input[type="radio"]');
    await expect(radios.nth(0)).toBeDisabled();
    await expect(radios.nth(1)).toBeDisabled();
  });

  // The cascade is the platform's (<fieldset disabled> → formDisabledCallback on each
  // form-associated radio), not a prop the group writes — so releasing the group releases
  // exactly the radios it disabled and never one the consumer disabled itself.
  test('disabled group releases the radios it disabled, not one the consumer disabled', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-radio-group label="Pick a plan" disabled>
        <empty-tortilla-radio value="free" label="Free"></empty-tortilla-radio>
        <empty-tortilla-radio value="pro" label="Pro" disabled></empty-tortilla-radio>
      </empty-tortilla-radio-group>`,
    );
    const radios = page.locator('input[type="radio"]');
    await expect(radios.nth(0)).toBeDisabled();
    await expect(radios.nth(1)).toBeDisabled();

    await page.evaluate(() => {
      const group = document.querySelector('empty-tortilla-radio-group') as HTMLElement & {
        disabled?: boolean;
      };
      group.disabled = false;
    });
    await expect(radios.nth(0)).toBeEnabled();
    await expect(radios.nth(1)).toBeDisabled();
    await expect(page.locator('empty-tortilla-radio').nth(0)).not.toHaveAttribute('disabled');
  });

  test('helper text is rendered', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-radio-group label="Pick a plan" helper-text="You can change this later">
        <empty-tortilla-radio value="free" label="Free"></empty-tortilla-radio>
      </empty-tortilla-radio-group>`,
    );
    await expect(page.locator('fieldset > [data-part="helper"]')).toContainText(
      'You can change this later',
    );
  });

  test('invalid state renders error text with role="alert"', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-radio-group label="Pick a plan" invalid error-text="Choose a plan">
        <empty-tortilla-radio value="free" label="Free"></empty-tortilla-radio>
      </empty-tortilla-radio-group>`,
    );
    const error = page.locator('[data-part="error"]');
    await expect(error).toBeVisible();
    await expect(error).toHaveAttribute('role', 'alert');
    await expect(error).toContainText('Choose a plan');
  });

  test('fieldset has role="radiogroup"', async ({ page }) => {
    await setContent(page, GROUP);
    await expect(page.locator('fieldset')).toHaveAttribute('role', 'radiogroup');
  });

  test('axe audit passes — default', async ({ page }) => {
    await setContent(page, GROUP);
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — with pre-selected value', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-radio-group label="Pick a plan" value="pro">
        <empty-tortilla-radio value="free" label="Free"></empty-tortilla-radio>
        <empty-tortilla-radio value="pro" label="Pro"></empty-tortilla-radio>
      </empty-tortilla-radio-group>`,
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — disabled', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-radio-group label="Pick a plan" disabled>
        <empty-tortilla-radio value="free" label="Free"></empty-tortilla-radio>
      </empty-tortilla-radio-group>`,
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });
});

test.describe('empty-tortilla-radio-group — the first painted frame (2026-11-22)', () => {
  test('a group a framework builds inside an animation frame paints its pick in data-state', async ({
    page,
  }) => {
    // Loads the components' code first (the lazy build fetches it on first use).
    await setContent(
      page,
      `<div id="host"><empty-tortilla-radio-group label="Warm-up">
        <empty-tortilla-radio value="x" label="X"></empty-tortilla-radio>
      </empty-tortilla-radio-group></div>`,
    );
    const painted = await paintedFrames(
      page,
      () => {
        // A framework sets a known element's props as properties: no `value` attribute.
        type El = HTMLElement & { value?: string; label?: string };
        const group = document.createElement('empty-tortilla-radio-group') as El;
        group.label = 'Size';
        group.value = 'm';
        for (const v of ['s', 'm', 'l']) {
          const radio = document.createElement('empty-tortilla-radio') as El;
          radio.value = v;
          radio.label = v.toUpperCase();
          group.append(radio);
        }
        document.querySelector('#host')!.replaceChildren(group);
      },
      () => {
        const inputs = Array.from(
          document.querySelectorAll<HTMLInputElement>('#host input[type="radio"]'),
        );
        if (
          !inputs.length ||
          !inputs[0].checkVisibility({ visibilityProperty: true, checkVisibilityCSS: true })
        )
          return null;
        return inputs.map((i) => `${i.getAttribute('data-state')}${i.checked ? '+checked' : ''}`);
      },
    );
    // The group used to check the radios once they had painted: a frame of three unchecked
    // `data-state`s, the native input already checked.
    expect(statesOf(painted)).toEqual([['unchecked', 'checked+checked', 'unchecked']]);
  });
});
