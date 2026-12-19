import { test, expect } from '../../e2e-fixtures';
import { setContent } from '../../e2e-utils';

/**
 * Every field-composing control documents a `helper` slot as the primary way to give helper
 * text (the `helperText` prop is its fallback). Both render into the same `${id}-helper`
 * span, so both must reach the control's `aria-describedby` — otherwise the hint is visible
 * and never announced (WCAG 1.3.1). One implementation: `hasHelper` in utils/form-control.
 * Checked in a real browser because the slotted text is relocated by Stencil's light-DOM
 * slot polyfill, through a forwarding slot in the presets and autocomplete.
 */

const HELPER = '<span slot="helper">Hint text</span>';

/** [name, markup, selector of the element that must be described by the hint]. */
const CASES: [string, string, string][] = [
  [
    'text-field',
    `<empty-tortilla-text-field label="L">${HELPER}</empty-tortilla-text-field>`,
    'input',
  ],
  [
    'textarea',
    `<empty-tortilla-textarea label="L">${HELPER}</empty-tortilla-textarea>`,
    'textarea',
  ],
  [
    'password-input',
    `<empty-tortilla-password-input label="L">${HELPER}</empty-tortilla-password-input>`,
    'input[data-part="input"]',
  ],
  [
    'number-field',
    `<empty-tortilla-number-field label="L">${HELPER}</empty-tortilla-number-field>`,
    'input[data-part="input"]',
  ],
  [
    'input-mask',
    `<empty-tortilla-input-mask label="L" mask="999">${HELPER}</empty-tortilla-input-mask>`,
    'input[data-part="input"]',
  ],
  [
    'checkbox',
    `<empty-tortilla-checkbox label="L">${HELPER}</empty-tortilla-checkbox>`,
    'input[type="checkbox"]',
  ],
  [
    'rating',
    `<empty-tortilla-rating label="L">${HELPER}</empty-tortilla-rating>`,
    '[role="slider"]',
  ],
  [
    'select',
    `<empty-tortilla-select label="L"><option value="a">A</option>${HELPER}</empty-tortilla-select>`,
    'select',
  ],
  [
    'select custom',
    `<empty-tortilla-select label="L" native="false"><option value="a">A</option>${HELPER}</empty-tortilla-select>`,
    '[data-part="trigger-button"]',
  ],
  [
    'combobox',
    `<empty-tortilla-combobox label="L"><empty-tortilla-combobox-option value="a" label="A"></empty-tortilla-combobox-option>${HELPER}</empty-tortilla-combobox>`,
    'input[data-part="input"]',
  ],
  [
    'autocomplete',
    `<empty-tortilla-autocomplete label="L">${HELPER}</empty-tortilla-autocomplete>`,
    'input[data-part="input"]',
  ],
  [
    'cascader',
    `<empty-tortilla-cascader label="L"><empty-tortilla-cascader-option value="a" label="A"></empty-tortilla-cascader-option>${HELPER}</empty-tortilla-cascader>`,
    '[data-part="trigger-button"]',
  ],
  [
    'color-picker',
    `<empty-tortilla-color-picker label="L">${HELPER}</empty-tortilla-color-picker>`,
    '[data-empty-tortilla-component-name="color-picker"]',
  ],
  [
    'file-upload',
    `<empty-tortilla-file-upload label="L">${HELPER}</empty-tortilla-file-upload>`,
    '[data-part="dropzone"]',
  ],
  [
    'date-picker',
    `<empty-tortilla-date-picker label="L">${HELPER}</empty-tortilla-date-picker>`,
    'input[role="combobox"]',
  ],
  [
    'time-picker',
    `<empty-tortilla-time-picker label="L">${HELPER}</empty-tortilla-time-picker>`,
    'input[role="combobox"]',
  ],
  [
    'mention',
    `<empty-tortilla-mention label="L">${HELPER}</empty-tortilla-mention>`,
    '[data-part="input"]',
  ],
  [
    'input-otp',
    `<empty-tortilla-input-otp label="L">${HELPER}</empty-tortilla-input-otp>`,
    '[data-part="group"]',
  ],
  [
    'tag-input',
    `<empty-tortilla-tag-input label="L">${HELPER}</empty-tortilla-tag-input>`,
    'input[data-part="input"]',
  ],
  [
    'editable',
    `<empty-tortilla-editable value="v" aria-label="Title">${HELPER}</empty-tortilla-editable>`,
    '[data-part="display"]',
  ],
  [
    'field (standalone)',
    `<empty-tortilla-field label="L"><input id="x" />${HELPER}</empty-tortilla-field>`,
    '#x',
  ],
];

test.describe('helper slot is in aria-describedby', () => {
  for (const [name, markup, control] of CASES) {
    test(`${name}: slotted helper text describes the control`, async ({ page }) => {
      await setContent(page, markup);
      await expect(page.locator(control).first()).toHaveAccessibleDescription(/Hint text/);
    });
  }
});
