import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe, spyOnEvent, moveElement } from '../../../e2e-utils';
import { paintedFrames, statesOf } from '../../../e2e-frames';

const GROUP = `
<empty-tortilla-checkbox-group label="Favourite fruits">
  <empty-tortilla-checkbox value="apple" label="Apple"></empty-tortilla-checkbox>
  <empty-tortilla-checkbox value="banana" label="Banana"></empty-tortilla-checkbox>
  <empty-tortilla-checkbox value="cherry" label="Cherry"></empty-tortilla-checkbox>
</empty-tortilla-checkbox-group>
`;

test.describe('empty-tortilla-checkbox-group', () => {
  test('renders a fieldset with legend', async ({ page }) => {
    await setContent(page, GROUP);
    await expect(page.locator('fieldset')).toBeVisible();
    await expect(page.locator('legend')).toContainText('Favourite fruits');
  });

  test('renders all child checkboxes', async ({ page }) => {
    await setContent(page, GROUP);
    await expect(page.locator('input[type="checkbox"]')).toHaveCount(3);
  });

  test('checking a box emits emptyTortillaCheckboxGroupChange with updated value array', async ({
    page,
  }) => {
    await setContent(page, GROUP);
    const getEvents = await spyOnEvent(page, 'emptyTortillaCheckboxGroupChange');
    await page.locator('input[type="checkbox"]').first().click();
    const events = await getEvents();
    expect(events).toHaveLength(1);
    expect(events[0]).toContain('apple');
  });

  test('unchecking a checked box emits updated array without the value', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-checkbox-group label="Fruits">
        <empty-tortilla-checkbox value="apple" label="Apple"></empty-tortilla-checkbox>
        <empty-tortilla-checkbox value="banana" label="Banana"></empty-tortilla-checkbox>
      </empty-tortilla-checkbox-group>`,
    );
    const getEvents = await spyOnEvent(page, 'emptyTortillaCheckboxGroupChange');
    // First click checks apple → emits ["apple"]
    await page.locator('input[type="checkbox"]').first().click();
    // Second click unchecks apple → emits []
    await page.locator('input[type="checkbox"]').first().click();
    const events = await getEvents();
    expect(events[1]).not.toContain('apple');
  });

  test('disabled group disables all checkboxes', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-checkbox-group label="Fruits" disabled>
        <empty-tortilla-checkbox value="apple" label="Apple"></empty-tortilla-checkbox>
        <empty-tortilla-checkbox value="banana" label="Banana"></empty-tortilla-checkbox>
      </empty-tortilla-checkbox-group>`,
    );
    const checkboxes = page.locator('input[type="checkbox"]');
    await expect(checkboxes.nth(0)).toBeDisabled();
    await expect(checkboxes.nth(1)).toBeDisabled();
  });

  // The cascade is the platform's (<fieldset disabled> → formDisabledCallback on each
  // form-associated checkbox), not a prop the group writes — so releasing the group releases
  // exactly the boxes it disabled and never one the consumer disabled itself.
  test('disabled group releases the checkboxes it disabled, not one the consumer disabled', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-checkbox-group label="Fruits" disabled>
        <empty-tortilla-checkbox value="apple" label="Apple"></empty-tortilla-checkbox>
        <empty-tortilla-checkbox value="banana" label="Banana" disabled></empty-tortilla-checkbox>
      </empty-tortilla-checkbox-group>`,
    );
    const checkboxes = page.locator('input[type="checkbox"]');
    await expect(checkboxes.nth(0)).toBeDisabled();
    await expect(checkboxes.nth(1)).toBeDisabled();

    await page.evaluate(() => {
      const group = document.querySelector('empty-tortilla-checkbox-group') as HTMLElement & {
        disabled?: boolean;
      };
      group.disabled = false;
    });
    await expect(checkboxes.nth(0)).toBeEnabled();
    await expect(checkboxes.nth(1)).toBeDisabled();
    // Neither box's own `disabled` prop was ever written by the group.
    await expect(page.locator('empty-tortilla-checkbox').nth(0)).not.toHaveAttribute('disabled');
  });

  test('helper text is rendered', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-checkbox-group label="Fruits" helper-text="Select all that apply">
        <empty-tortilla-checkbox value="apple" label="Apple"></empty-tortilla-checkbox>
      </empty-tortilla-checkbox-group>`,
    );
    await expect(page.locator('fieldset > [data-part="helper"]')).toContainText(
      'Select all that apply',
    );
  });

  test('invalid state renders error text with role="alert"', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-checkbox-group label="Fruits" invalid error-text="Pick at least one">
        <empty-tortilla-checkbox value="apple" label="Apple"></empty-tortilla-checkbox>
      </empty-tortilla-checkbox-group>`,
    );
    const error = page.locator('[data-part="error"]');
    await expect(error).toBeVisible();
    await expect(error).toHaveAttribute('role', 'alert');
    await expect(error).toContainText('Pick at least one');
  });

  test('axe audit passes — default', async ({ page }) => {
    await setContent(page, GROUP);
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — disabled', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-checkbox-group label="Fruits" disabled>
        <empty-tortilla-checkbox value="apple" label="Apple"></empty-tortilla-checkbox>
      </empty-tortilla-checkbox-group>`,
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });
});

test.describe('empty-tortilla-checkbox-group — value after load and late checkboxes', () => {
  test('setting value after load checks those boxes and submits them', async ({ page }) => {
    await setContent(
      page,
      `<form id="f">${GROUP.replace('label="Favourite fruits"', 'label="Favourite fruits" name="topics"')}</form>`,
    );
    await page.locator('empty-tortilla-checkbox-group').evaluate((g: any) => (g.value = ['apple']));
    await expect(page.locator('input[type="checkbox"]').nth(0)).toBeChecked();
    await expect(page.locator('input[type="checkbox"]').nth(1)).not.toBeChecked();
    const fd = await page.evaluate(() =>
      new FormData(document.querySelector<HTMLFormElement>('#f')!).getAll('topics'),
    );
    expect(fd).toEqual(['apple']);
  });

  test('a checkbox appended after load whose value is in the group value comes up checked and submitted', async ({
    page,
  }) => {
    await setContent(
      page,
      `<form id="f">${GROUP.replace('label="Favourite fruits"', 'label="Favourite fruits" name="topics"')}</form>`,
    );
    await page.locator('empty-tortilla-checkbox-group').evaluate((g: any) => {
      g.value = ['date'];
      const c = document.createElement('empty-tortilla-checkbox');
      c.setAttribute('value', 'date');
      c.setAttribute('label', 'Date');
      g.appendChild(c);
    });
    await expect(page.locator('input[type="checkbox"]').nth(3)).toBeChecked();
    expect(
      await page.evaluate(() => {
        const c = document.querySelector<any>('empty-tortilla-checkbox[value="date"]')!;
        return { name: c.name ?? null, inGroup: !!c.closest('fieldset') };
      }),
    ).toEqual({ name: null, inGroup: true });
    const fd = await page.evaluate(() =>
      new FormData(document.querySelector<HTMLFormElement>('#f')!).getAll('topics'),
    );
    expect(fd).toEqual(['date']);
  });

  test('after the group is moved, a checkbox appended to it is still synced', async ({ page }) => {
    await setContent(
      page,
      GROUP.replace('label="Favourite fruits"', 'label="Favourite fruits" name="topics"'),
    );
    await moveElement(page, 'empty-tortilla-checkbox-group');
    await page.locator('empty-tortilla-checkbox-group').evaluate((g: any) => {
      g.value = ['date'];
      const c = document.createElement('empty-tortilla-checkbox');
      c.setAttribute('value', 'date');
      c.setAttribute('label', 'Date');
      g.appendChild(c);
    });
    await expect(page.locator('input[type="checkbox"]').nth(3)).toBeChecked();
  });
});

test.describe('empty-tortilla-checkbox-group — form reset and authored checked', () => {
  test('form.reset() restores the initial value, submits it, and emits one change', async ({
    page,
  }) => {
    // The value a framework binding sets before the element upgrades is its load-time value.
    await setContent(
      page,
      `<form id="f">
        <empty-tortilla-checkbox-group id="g" name="topics" label="Topics">
          <empty-tortilla-checkbox value="a" label="A"></empty-tortilla-checkbox>
          <empty-tortilla-checkbox value="b" label="B"></empty-tortilla-checkbox>
        </empty-tortilla-checkbox-group>
      </form>
      <script>document.querySelector('#g').value = ['a'];</script>`,
    );
    const fd = () =>
      page.evaluate(() =>
        new FormData(document.querySelector<HTMLFormElement>('#f')!).getAll('topics'),
      );
    await expect.poll(fd).toEqual(['a']);
    await page.locator('input[value="b"]').click();
    expect(await fd()).toEqual(['a', 'b']);
    const getEvents = await spyOnEvent(page, 'emptyTortillaCheckboxGroupChange');
    await page.evaluate(() => document.querySelector<HTMLFormElement>('#f')!.reset());
    await expect.poll(fd).toEqual(['a']);
    await expect(page.locator('input[value="a"]')).toBeChecked();
    await expect(page.locator('input[value="b"]')).not.toBeChecked();
    expect(await page.locator('#g').evaluate((g: any) => g.value)).toEqual(['a']);
    expect(await getEvents()).toEqual([['a']]);
  });

  test('a child authored checked seeds an empty group value, and survives a reset', async ({
    page,
  }) => {
    await setContent(
      page,
      `<form id="f">
        <empty-tortilla-checkbox-group id="g" name="topics" label="Topics">
          <empty-tortilla-checkbox value="news" label="News" checked></empty-tortilla-checkbox>
          <empty-tortilla-checkbox value="tips" label="Tips"></empty-tortilla-checkbox>
        </empty-tortilla-checkbox-group>
      </form>`,
    );
    const fd = () =>
      page.evaluate(() =>
        new FormData(document.querySelector<HTMLFormElement>('#f')!).getAll('topics'),
      );
    await expect(page.locator('input[value="news"]')).toBeChecked();
    expect(await page.locator('#g').evaluate((g: any) => g.value)).toEqual(['news']);
    expect(await fd()).toEqual(['news']);
    await page.locator('input[value="news"]').click();
    await page.locator('input[value="tips"]').click();
    await page.evaluate(() => document.querySelector<HTMLFormElement>('#f')!.reset());
    await expect.poll(fd).toEqual(['news']);
  });
});

test.describe('empty-tortilla-checkbox-group — the first painted frame (2026-11-22)', () => {
  test('a group a framework builds inside an animation frame paints its value on the first frame', async ({
    page,
  }) => {
    // Loads the components' code first (the lazy build fetches it on first use).
    await setContent(
      page,
      `<div id="host"><empty-tortilla-checkbox-group label="Warm-up">
        <empty-tortilla-checkbox value="x" label="X"></empty-tortilla-checkbox>
      </empty-tortilla-checkbox-group></div>`,
    );
    const painted = await paintedFrames(
      page,
      () => {
        // A framework sets a known element's props as properties: no `value` attribute.
        type El = HTMLElement & { value?: unknown; label?: string };
        const group = document.createElement('empty-tortilla-checkbox-group') as El;
        group.label = 'Toppings';
        group.value = ['basil'];
        for (const v of ['ham', 'basil', 'olives']) {
          const box = document.createElement('empty-tortilla-checkbox') as El;
          box.value = v;
          box.label = v;
          group.append(box);
        }
        document.querySelector('#host')!.replaceChildren(group);
      },
      () => {
        const inputs = Array.from(
          document.querySelectorAll<HTMLInputElement>('#host input[type="checkbox"]'),
        );
        if (
          !inputs.length ||
          !inputs[0].checkVisibility({ visibilityProperty: true, checkVisibilityCSS: true })
        )
          return null;
        return inputs.map((i) => (i.checked ? 'checked' : 'unchecked'));
      },
    );
    // The group used to check the boxes once they had painted: a first frame with none checked.
    expect(statesOf(painted)).toEqual([['unchecked', 'checked', 'unchecked']]);
  });
});

test.describe('empty-tortilla-checkbox-group — value order (2026-11-22)', () => {
  test('value, Change and FormData follow the boxes’ order, not the ticking order', async ({
    page,
  }) => {
    await setContent(
      page,
      `<form id="f"><empty-tortilla-checkbox-group name="t" label="Toppings">
        <empty-tortilla-checkbox value="ham" label="Ham"></empty-tortilla-checkbox>
        <empty-tortilla-checkbox value="basil" label="Basil"></empty-tortilla-checkbox>
        <empty-tortilla-checkbox value="olives" label="Olives"></empty-tortilla-checkbox>
      </empty-tortilla-checkbox-group></form>`,
    );
    const getEvents = await spyOnEvent(page, 'emptyTortillaCheckboxGroupChange');
    await page.getByRole('checkbox', { name: 'Olives' }).click();
    await page.getByRole('checkbox', { name: 'Ham' }).click();
    const events = await getEvents();
    expect(events.at(-1)).toEqual(['ham', 'olives']);
    expect(
      await page.locator('empty-tortilla-checkbox-group').evaluate((el: any) => el.value),
    ).toEqual(['ham', 'olives']);
    expect(
      await page.evaluate(() =>
        new FormData(document.querySelector<HTMLFormElement>('#f')!).getAll('t'),
      ),
    ).toEqual(['ham', 'olives']);
  });
});
