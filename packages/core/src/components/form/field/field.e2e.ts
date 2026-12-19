import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe } from '../../../e2e-utils';

test.describe('empty-tortilla-field', () => {
  test('renders its outer element', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-field label="Email"><input type="text" /></empty-tortilla-field>`,
    );
    await expect(
      page.locator('empty-tortilla-field > [data-empty-tortilla-component-name="field"]'),
    ).toBeVisible();
  });

  test('auto-discovers a single unnamed-slot control and clicking the label focuses it', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-field label="Email"><input type="text" /></empty-tortilla-field>`,
    );
    const input = page.locator('input');
    await expect(input).toHaveAttribute('id', /.+/);
    await page.locator('empty-tortilla-label [data-empty-tortilla-component-name="label"]').click();
    await expect(input).toBeFocused();
  });

  test('auto-discovers and wires aria-describedby to the control, accumulating over time', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-field label="Email" helper-text="Hint" invalid error-text="Bad">
         <input type="text" />
       </empty-tortilla-field>`,
    );
    const input = page.locator('input');
    const describedby = await input.getAttribute('aria-describedby');
    expect(describedby).toContain('-helper');
    expect(describedby).toContain('-error');
  });

  test('explicit for skips auto-discovery entirely — no id/aria-describedby written', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-field label="Email" for="my-input" helper-text="Hint">
         <input id="my-input" type="text" />
       </empty-tortilla-field>`,
    );
    const input = page.locator('#my-input');
    await expect(input).not.toHaveAttribute('aria-describedby', /.+/);
    await expect(
      page.locator('empty-tortilla-label [data-empty-tortilla-component-name="label"]'),
    ).toHaveAttribute('for', 'my-input');
  });

  test('re-syncs when the control id is changed after the fact', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-field label="Email"><input type="text" /></empty-tortilla-field>`,
    );
    await page.evaluate(() => {
      const input = document.querySelector('empty-tortilla-field input') as HTMLInputElement;
      input.id = 'consumer-set-id';
    });
    await expect(
      page.locator('empty-tortilla-label [data-empty-tortilla-component-name="label"]'),
    ).toHaveAttribute('for', 'consumer-set-id');
  });

  test('skips wiring with zero or multiple unnamed-slot candidates', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-field label="Email">
         <input type="text" />
         <input type="text" />
       </empty-tortilla-field>`,
    );
    const inputs = page.locator('input');
    await expect(inputs.nth(0)).not.toHaveAttribute('id', /.+/);
    await expect(inputs.nth(1)).not.toHaveAttribute('id', /.+/);
    await expect(
      page.locator('empty-tortilla-label [data-empty-tortilla-component-name="label"]'),
    ).not.toHaveAttribute('for', /.+/);
  });

  test('a slotted start child is not mistaken for the control', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-field label="Email">
         <span slot="start">@</span>
         <input type="text" />
       </empty-tortilla-field>`,
    );
    await expect(page.locator('input')).toHaveAttribute('id', /.+/);
  });

  test('forwards start/end/required-indicator content into the nested label', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-field label="Email" required>
         <span slot="start" data-testid="start-el">@</span>
         <span slot="end" data-testid="end-el">*</span>
         <input type="text" />
       </empty-tortilla-field>`,
    );
    await expect(
      page.locator('empty-tortilla-label [data-part="start"] [data-testid="start-el"]'),
    ).toBeVisible();
    await expect(
      page.locator('empty-tortilla-label [data-part="end"] [data-testid="end-el"]'),
    ).toBeVisible();
    await expect(page.locator('[data-part="required-indicator"]')).toHaveText('*');
  });

  test('renders helper and error text', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-field label="Email" helper-text="Hint" invalid error-text="Bad">
         <input type="text" />
       </empty-tortilla-field>`,
    );
    await expect(page.locator('[data-part="helper"]')).toContainText('Hint');
    await expect(page.locator('[data-part="error"]')).toContainText('Bad');
  });

  test('a helperless field renders no helper part, so a helper margin adds no height', async ({
    page,
  }) => {
    await setContent(
      page,
      `<style>
         [data-part='helper'] { display: block; margin-top: 4px; }
         .row { display: block; height: 20px; }
       </style>
       <empty-tortilla-field hide-label for="c"><span id="c" class="row"></span></empty-tortilla-field>`,
    );
    await expect(page.locator('[data-part="helper"]')).toHaveCount(0);
    const height = await page
      .locator('[data-empty-tortilla-component-name="field"]')
      .evaluate((el) => el.getBoundingClientRect().height);
    expect(height).toBe(20);
  });

  test('a helper slotted after load renders the helper part and describes the control', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-field label="Email"><input type="text" /></empty-tortilla-field>`,
    );
    await expect(page.locator('[data-part="helper"]')).toHaveCount(0);
    await page.evaluate(() => {
      const hint = document.createElement('span');
      hint.slot = 'helper';
      hint.textContent = 'Late hint';
      document.querySelector('empty-tortilla-field')!.appendChild(hint);
    });
    const helper = page.locator('[data-part="helper"]');
    await expect(helper).toContainText('Late hint');
    const id = await helper.getAttribute('id');
    await expect(page.locator('input')).toHaveAttribute('aria-describedby', id!);
  });

  test('axe audit passes — auto-discovered control', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-field label="Email"><input type="text" /></empty-tortilla-field>`,
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('a library widget (role="listbox") is named by the field, and an explicit aria-labelledby still works', async ({
    page,
  }) => {
    // `for`/`id` alone names no ARIA widget; the field forwards its label to the listbox's
    // `ariaLabelledby` prop, which lands on the `role="listbox"` element.
    await setContent(
      page,
      `<empty-tortilla-field label="Fruit">
         <empty-tortilla-listbox>
           <empty-tortilla-listbox-option value="apple" label="Apple"></empty-tortilla-listbox-option>
         </empty-tortilla-listbox>
       </empty-tortilla-field>`,
    );
    await expect(page.getByRole('listbox', { name: 'Fruit', exact: true })).toBeVisible();
    const bareResults = await runAxe(page);
    expect(bareResults.violations).toEqual([]);

    // Pairing a `label` slot with its own id + the widget's own `aria-labelledby` (rather
    // than relying on field's for-based auto-discovery) resolves it correctly.
    await setContent(
      page,
      `<empty-tortilla-field>
         <span slot="label" id="fruit-label">Fruit</span>
         <empty-tortilla-listbox aria-labelledby="fruit-label">
           <empty-tortilla-listbox-option value="apple" label="Apple"></empty-tortilla-listbox-option>
         </empty-tortilla-listbox>
       </empty-tortilla-field>`,
    );
    const wiredResults = await runAxe(page);
    expect(wiredResults.violations).toEqual([]);
  });

  test('visual snapshot — default', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-field label="Email"><input type="text" /></empty-tortilla-field>`,
    );
    await expect(
      page.locator('empty-tortilla-field > [data-empty-tortilla-component-name="field"]'),
    ).toHaveScreenshot();
  });

  test('visual snapshot — invalid with helper and error', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-field label="Email" required helper-text="We'll never share it" invalid error-text="Enter a valid email">
         <input type="text" />
       </empty-tortilla-field>`,
    );
    await expect(
      page.locator('empty-tortilla-field > [data-empty-tortilla-component-name="field"]'),
    ).toHaveScreenshot();
  });
});

// A library widget's role sits on an element inside its host, so the field
// forwards its label and its helper/error through the widget's `ariaLabelledby` /
// `ariaDescribedby` props, which the widget renders on that element.
const WIDGETS: Array<{
  name: string;
  markup: string;
  role: Parameters<import('@playwright/test').Page['getByRole']>[0];
}> = [
  {
    name: 'listbox',
    role: 'listbox',
    markup: `<empty-tortilla-listbox>
      <empty-tortilla-listbox-option value="apple" label="Apple"></empty-tortilla-listbox-option>
    </empty-tortilla-listbox>`,
  },
  {
    name: 'calendar',
    role: 'group',
    markup: `<empty-tortilla-calendar></empty-tortilla-calendar>`,
  },
  { name: 'knob', role: 'slider', markup: `<empty-tortilla-knob></empty-tortilla-knob>` },
  { name: 'slider', role: 'slider', markup: `<empty-tortilla-slider></empty-tortilla-slider>` },
  { name: 'switch', role: 'switch', markup: `<empty-tortilla-switch></empty-tortilla-switch>` },
  {
    name: 'toggle-group',
    role: 'radiogroup',
    markup: `<empty-tortilla-toggle-group>
      <empty-tortilla-toggle-group-item value="b" label="Bold"></empty-tortilla-toggle-group-item>
    </empty-tortilla-toggle-group>`,
  },
  {
    name: 'transfer',
    role: 'group',
    markup: `<empty-tortilla-transfer>
      <empty-tortilla-listbox-option value="alice" label="Alice"></empty-tortilla-listbox-option>
    </empty-tortilla-transfer>`,
  },
  {
    name: 'tree',
    role: 'tree',
    markup: `<empty-tortilla-tree>
      <empty-tortilla-tree-item value="a" label="Alpha"></empty-tortilla-tree-item>
    </empty-tortilla-tree>`,
  },
  {
    name: 'radio',
    role: 'radio',
    markup: `<empty-tortilla-radio value="a"></empty-tortilla-radio>`,
  },
];

test.describe('empty-tortilla-field — library widgets are named and described', () => {
  for (const w of WIDGETS) {
    test(`${w.name}: the widget's own role element reads the field's label, helper and error`, async ({
      page,
    }) => {
      await setContent(
        page,
        `<empty-tortilla-field label="Favorite" helper-text="Pick one">${w.markup}</empty-tortilla-field>`,
      );
      const widget = page.getByRole(w.role, { name: 'Favorite', exact: true });
      await expect(widget).toHaveAccessibleDescription('Pick one');
      // The error joins the helper once the field is invalid.
      await page.locator('empty-tortilla-field').evaluate((el: any) => {
        el.errorText = 'Required';
        el.invalid = true;
      });
      await expect(widget).toHaveAccessibleDescription('Pick one Required');
      expect((await runAxe(page)).violations).toEqual([]);
    });
  }

  test('a name or description the consumer gave the widget is kept', async ({ page }) => {
    await setContent(
      page,
      `<span id="own">Own name</span><span id="extra">Extra</span>
      <empty-tortilla-field label="Favorite" helper-text="Pick one">
        <empty-tortilla-listbox aria-labelledby="own" aria-describedby="extra">
          <empty-tortilla-listbox-option value="apple" label="Apple"></empty-tortilla-listbox-option>
        </empty-tortilla-listbox>
      </empty-tortilla-field>`,
    );
    const list = page.getByRole('listbox', { name: 'Own name', exact: true });
    await expect(list).toHaveAccessibleDescription('Extra Pick one');
  });
});

test.describe('empty-tortilla-field — after a move, reflection, controlClass', () => {
  test('a moved field keeps tracking its control', async ({ page }) => {
    await setContent(
      page,
      `<div id="a"><empty-tortilla-field id="f" label="Name" helper-text="Hint">
         <input type="text" />
       </empty-tortilla-field></div><div id="b"></div>`,
    );
    await page.evaluate(() =>
      document.getElementById('b')!.appendChild(document.getElementById('f')!),
    );
    await page.evaluate(() => {
      document.querySelector('#f input')!.id = 'mine';
    });
    await expect(page.locator('#f label')).toHaveAttribute('for', 'mine');
    await expect(page.locator('#mine')).toHaveAttribute('aria-describedby', 'mine-helper');
  });

  test('reflects disabled and invalid, and styles the control part with controlClass', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-field id="f" label="Name" control-class="c-new" control-wrapper-class="c-old">
         <input type="text" />
       </empty-tortilla-field>
       <empty-tortilla-field id="g" label="Old" control-wrapper-class="c-old">
         <input type="text" />
       </empty-tortilla-field>`,
    );
    await page.evaluate(() => {
      const f = document.getElementById('f') as HTMLElement & {
        disabled: boolean;
        invalid: boolean;
      };
      f.disabled = true;
      f.invalid = true;
    });
    await expect(page.locator('#f')).toHaveAttribute('disabled', '');
    await expect(page.locator('#f')).toHaveAttribute('invalid', '');
    await expect(page.locator('#f [data-part="control"]')).toHaveClass('c-new');
    // The deprecated name still works on its own.
    await expect(page.locator('#g [data-part="control"]')).toHaveClass('c-old');
  });
});

test.describe('empty-tortilla-field — looks through an input-group to its control', () => {
  test('the input inside the group reads the label, the helper and the addons, and the label focuses it', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-field label="Amount" helper-text="Before tax">
         <empty-tortilla-input-group>
           <span slot="start">$</span>
           <input type="text" />
           <span slot="end">USD</span>
         </empty-tortilla-input-group>
       </empty-tortilla-field>`,
    );
    const input = page.getByRole('textbox', { name: 'Amount' });
    await expect(input).toHaveAccessibleDescription(/Before tax/);
    await expect(input).toHaveAccessibleDescription(/\$/);
    await expect(input).toHaveAccessibleDescription(/USD/);
    await expect(page.locator('empty-tortilla-input-group')).not.toHaveAttribute('id', /.*/);
    await page.locator('empty-tortilla-label [data-empty-tortilla-component-name="label"]').click();
    await expect(input).toBeFocused();
    expect((await runAxe(page)).violations).toEqual([]);
  });

  test('an input swapped inside the group after load is labelled and described in its turn', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-field label="Amount" helper-text="Before tax">
         <empty-tortilla-input-group><span slot="start">$</span><input type="text" /></empty-tortilla-input-group>
       </empty-tortilla-field>`,
    );
    await expect(page.getByRole('textbox', { name: 'Amount' })).toHaveAccessibleDescription(/\$/);
    await page.evaluate(() => {
      const next = document.createElement('input');
      next.type = 'email';
      next.setAttribute('data-next', '');
      document.querySelector('empty-tortilla-input-group input')!.replaceWith(next);
    });
    const input = page.locator('input[data-next]');
    await expect(input).toHaveAccessibleName('Amount');
    await expect(input).toHaveAccessibleDescription(/Before tax/);
    await expect(input).toHaveAccessibleDescription(/\$/);
  });
});

test.describe('empty-tortilla-field — a control added after load', () => {
  test('a control appended to an empty field is moved into the control part and wired', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-field label="Email" helper-text="Work address"></empty-tortilla-field>`,
    );
    await page.evaluate(() => {
      const input = document.createElement('input');
      input.type = 'email';
      document.querySelector('empty-tortilla-field')!.appendChild(input);
    });
    const input = page.getByRole('textbox', { name: 'Email' });
    await expect(input).toHaveAccessibleDescription('Work address');
    await expect(page.locator('[data-part="control"] > input')).toHaveCount(1);
    await page.locator('empty-tortilla-label [data-empty-tortilla-component-name="label"]').click();
    await expect(input).toBeFocused();
    expect((await runAxe(page)).violations).toEqual([]);
  });

  test('an input-group appended after load is looked through; a replaced control is wired in its turn', async ({
    page,
  }) => {
    // The label's own `control` is asked, not the control's name: Firefox's `input.labels`
    // list (which a lookup by name reads) stays empty now and then for an input that moved
    // after the list was first read, while `label.control` and the page are right.
    const labelled = (selector: string) =>
      page.evaluate((sel) => {
        const label = document.querySelector('empty-tortilla-field label') as HTMLLabelElement;
        const control = document.querySelector(sel);
        return !!control && label.control === control;
      }, selector);
    await setContent(page, `<empty-tortilla-field label="Amount"></empty-tortilla-field>`);
    await page.evaluate(() => {
      const group = document.createElement('empty-tortilla-input-group');
      group.innerHTML = '<span slot="start">$</span><input type="text" />';
      document.querySelector('empty-tortilla-field')!.appendChild(group);
    });
    await expect.poll(() => labelled('empty-tortilla-input-group input')).toBe(true);
    await expect(page.locator('empty-tortilla-input-group input')).toHaveAccessibleDescription('$');
    await expect(page.locator('empty-tortilla-input-group')).not.toHaveAttribute('id', /.*/);
    // The control removed and another one added: the new one takes the label.
    await page.evaluate(() => {
      const field = document.querySelector('empty-tortilla-field')!;
      field.querySelector('empty-tortilla-input-group')!.remove();
      const select = document.createElement('select');
      select.innerHTML = '<option>EUR</option><option>USD</option>';
      field.appendChild(select);
    });
    await expect.poll(() => labelled('[data-part="control"] > select')).toBe(true);
    await expect(page.locator('[data-part="control"] > select')).toHaveCount(1);
  });

  test('content for a named slot added after load is not taken for the control', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-field label="Email"><input type="text" /></empty-tortilla-field>`,
    );
    await page.evaluate(() => {
      const hint = document.createElement('span');
      hint.slot = 'helper';
      hint.textContent = 'Work address';
      document.querySelector('empty-tortilla-field')!.appendChild(hint);
    });
    await expect(page.getByRole('textbox', { name: 'Email' })).toHaveAccessibleDescription(
      'Work address',
    );
    await expect(page.locator('[data-part="control"] > *')).toHaveCount(1);
  });
});
