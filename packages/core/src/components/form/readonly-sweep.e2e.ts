import { test, expect } from '../../e2e-fixtures';
import { setContent } from '../../e2e-utils';

/**
 * One case per form component: set `readonly`, attempt the change a user would
 * actually make, and assert the value did not move.
 *
 * This exists because per-component tests kept missing the same class of gap. Two
 * real ones were found by exactly this sweep: `empty-tortilla-date-time-picker`
 * renders its own time columns rather than composing `empty-tortilla-time-picker`,
 * so the guards added to that component never applied to it; and
 * `empty-tortilla-listbox` had the prop and the ARIA but no guard on the path that
 * commits. A component added later that forgets its guard fails here.
 */
const CASES: { name: string; html: string; act: string }[] = [
  {
    name: 'checkbox',
    html: `<empty-tortilla-checkbox id="c" label="A" readonly></empty-tortilla-checkbox>`,
    act: 'click:#c input',
  },
  {
    name: 'radio',
    html: `<empty-tortilla-radio id="c" label="A" value="a" readonly></empty-tortilla-radio>`,
    act: 'click:#c input',
  },
  {
    name: 'switch',
    html: `<empty-tortilla-switch id="c" label="A" readonly></empty-tortilla-switch>`,
    act: 'click:#c [role="switch"]',
  },
  {
    name: 'slider',
    html: `<empty-tortilla-slider id="c" label="A" value="30" readonly></empty-tortilla-slider>`,
    act: 'range:#c input',
  },
  {
    name: 'number-field',
    html: `<empty-tortilla-number-field id="c" label="A" value="3" readonly></empty-tortilla-number-field>`,
    act: 'type:#c input',
  },
  {
    name: 'select-single',
    html: `<empty-tortilla-select id="c" label="A" readonly><option value="x">X</option><option value="y">Y</option></empty-tortilla-select>`,
    act: 'selectopt:#c select',
  },
  {
    name: 'select-multi',
    html: `<empty-tortilla-select id="c" label="A" multiple readonly><option value="x">X</option></empty-tortilla-select>`,
    act: 'openclick:#c [data-part="trigger"]:#c [data-part="option"]',
  },
  {
    name: 'combobox',
    html: `<empty-tortilla-combobox id="c" label="A" readonly><empty-tortilla-combobox-option value="a">A</empty-tortilla-combobox-option></empty-tortilla-combobox>`,
    act: 'openclick:#c [data-part="input"]:#c [data-part="option"]',
  },
  {
    name: 'listbox',
    html: `<empty-tortilla-listbox id="c" aria-label="A" readonly><empty-tortilla-listbox-option value="a">A</empty-tortilla-listbox-option></empty-tortilla-listbox>`,
    act: 'click:#c [data-part="option"]',
  },
  {
    name: 'toggle-group',
    html: `<empty-tortilla-toggle-group id="c" aria-label="A" readonly><empty-tortilla-toggle-group-item value="a" label="A"></empty-tortilla-toggle-group-item></empty-tortilla-toggle-group>`,
    act: 'click:#c button',
  },
  {
    name: 'tag-input',
    html: `<empty-tortilla-tag-input id="c" label="A" readonly></empty-tortilla-tag-input>`,
    act: 'typeenter:#c [data-part="input"]',
  },
  {
    name: 'color-picker',
    html: `<empty-tortilla-color-picker id="c" label="A" value="#ff0000" readonly></empty-tortilla-color-picker>`,
    act: 'click:#c [data-part="swatch"]',
  },
  {
    name: 'calendar',
    html: `<empty-tortilla-calendar id="c" focused-date="2026-08-23" readonly></empty-tortilla-calendar>`,
    act: 'click:#c [data-date="2026-08-12"] [data-part="day-button"]',
  },
  {
    name: 'date-picker',
    html: `<empty-tortilla-date-picker id="c" label="A" readonly></empty-tortilla-date-picker>`,
    act: 'openclick:#c [data-part="trigger"]:#c [data-date="2026-08-12"] [data-part="day-button"]',
  },
  {
    name: 'time-picker',
    html: `<empty-tortilla-time-picker id="c" label="A" readonly></empty-tortilla-time-picker>`,
    act: 'openclick:#c [data-part="trigger"]:#c [data-part="option"]',
  },
  {
    name: 'dtp-date',
    html: `<empty-tortilla-date-time-picker id="c" label="A" readonly></empty-tortilla-date-time-picker>`,
    act: 'openclick:#c [data-part="trigger"]:#c [data-date="2026-08-12"] [data-part="day-button"]',
  },
  {
    name: 'dtp-time',
    html: `<empty-tortilla-date-time-picker id="c" label="A" readonly></empty-tortilla-date-time-picker>`,
    act: 'openclick:#c [data-part="trigger"]:#c [data-part="option"]',
  },
  // The `openclick` cases above only exercise panel-based commits (click a calendar day /
  // spin-column option) — they wouldn't by themselves catch a missing readonly guard on the
  // separate manual-typed-entry commit path (`_commitInput`) these three trigger inputs also
  // have now. `typevalid` types a value that WOULD be accepted if readonly didn't block it
  // (unlike `typeenter`'s hardcoded non-date/time text, which would be rejected as
  // unparseable regardless of the guard, proving nothing about readonly specifically).
  {
    name: 'date-picker-typed',
    html: `<empty-tortilla-date-picker id="c" label="A" value="2020-01-01" readonly></empty-tortilla-date-picker>`,
    act: 'typevalid:#c [data-part="trigger"]:2099-01-01',
  },
  {
    name: 'time-picker-typed',
    html: `<empty-tortilla-time-picker id="c" label="A" value="08:00" readonly></empty-tortilla-time-picker>`,
    act: 'typevalid:#c [data-part="trigger"]:23:59',
  },
  {
    name: 'dtp-typed',
    html: `<empty-tortilla-date-time-picker id="c" label="A" value="2020-01-01T08:00" readonly></empty-tortilla-date-time-picker>`,
    act: 'typevalid:#c [data-part="trigger"]:2099-01-01T23:59',
  },
  {
    name: 'rating',
    html: `<empty-tortilla-rating id="c" label="A" readonly></empty-tortilla-rating>`,
    act: 'click:#c [data-part="item"]',
  },
  {
    name: 'text-field',
    html: `<empty-tortilla-text-field id="c" label="A" value="keep" readonly></empty-tortilla-text-field>`,
    act: 'type:#c input',
  },
  {
    name: 'textarea',
    html: `<empty-tortilla-textarea id="c" label="A" value="keep" readonly></empty-tortilla-textarea>`,
    act: 'type:#c textarea',
  },
];

for (const c of CASES) {
  test(`readonly sweep — ${c.name}`, async ({ page }) => {
    await setContent(page, c.html);
    const before = await page.evaluate(() => {
      const el = document.getElementById('c') as HTMLElement & { value?: unknown };
      return JSON.stringify(el.value ?? null);
    });

    const [kind, ...sels] = c.act.split(':').map((x) => x.trim());
    try {
      if (kind === 'click') await page.locator(sels[0]).first().click({ timeout: 3000 });
      else if (kind === 'range') {
        await page.locator(sels[0]).evaluate((el: HTMLInputElement) => {
          el.value = '80';
          el.dispatchEvent(new Event('input', { bubbles: true }));
          el.dispatchEvent(new Event('change', { bubbles: true }));
        });
      } else if (kind === 'selectopt') {
        await page.locator(sels[0]).evaluate((el: HTMLSelectElement) => {
          el.value = 'y';
          el.dispatchEvent(new Event('change', { bubbles: true }));
        });
      } else if (kind === 'type') {
        await page.locator(sels[0]).click({ timeout: 3000 });
        await page.keyboard.type('999');
      } else if (kind === 'typeenter') {
        await page.locator(sels[0]).click({ timeout: 3000 });
        await page.keyboard.type('newtag');
        await page.keyboard.press('Enter');
      } else if (kind === 'typevalid') {
        // Selector and typed text are both colon-free-selector-safe but the text itself
        // (a date/time string) contains its own colon(s), so this verb can't use the
        // blanket `.split(':')` above — re-derive from the raw act string by splitting on
        // the LAST colon instead (every selector used with this verb is colon-free).
        const lastColon = c.act.lastIndexOf(':');
        const selector = c.act.slice('typevalid:'.length, lastColon);
        const text = c.act.slice(lastColon + 1);
        await page.locator(selector).click({ timeout: 3000 });
        await page.keyboard.type(text);
        await page.keyboard.press('Enter');
      } else if (kind === 'openclick') {
        await page.locator(sels[0]).click({ timeout: 3000 });
        await page.locator(sels[1]).first().waitFor({ state: 'visible', timeout: 3000 });
        await page.locator(sels[1]).first().click({ timeout: 3000, force: true });
      }
    } catch {
      // A control that refuses the interaction outright (an unclickable target, say)
      // is a pass, not an error — the value assertion below is what matters.
    }
    // negative check: the value has not changed
    await page.waitForTimeout(200);
    const after = await page.evaluate(() => {
      const el = document.getElementById('c') as HTMLElement & { value?: unknown };
      return JSON.stringify(el.value ?? null);
    });
    expect(after, `${c.name}: read-only value changed`).toBe(before);

    // Read-only is not disabled: whatever the control is, nothing in it is switched off.
    await expect(page.locator('#c [disabled]')).toHaveCount(0);
  });
}
