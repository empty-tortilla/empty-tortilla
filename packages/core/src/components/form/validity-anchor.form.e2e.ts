import { test, expect } from '../../e2e-fixtures';
import { exposeInternals, setContent, submitNatively } from '../../e2e-utils';

/**
 * Every form-associated control that raises custom validity, inside a plain `<form>` (no
 * `empty-tortilla-form`, which sets `novalidate` and handles failures itself).
 *
 * The host of a form-associated custom element is not focusable, so a control that sets its
 * validity without an anchor makes the browser block the submit *silently*: no bubble, focus
 * stays on the button and the console says "An invalid form control … is not focusable".
 * `utils/form-control.ts`'s `syncValidity` takes the anchor; this sweep checks each caller
 * passes the element a user would fix the value in, and that the browser focuses it and
 * reports the control's own message.
 */

const SVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="60"><rect width="80" height="60" fill="#9cf"/></svg>',
  );

const INVALID = 'invalid error-text="Fix it" name="f"';

/**
 * [name, markup, anchor selector inside the host, the host holding the validity when it is
 * not `#c` itself].
 */
const CASES: [string, string, string, string?][] = [
  [
    'text-field',
    `<empty-tortilla-text-field id="c" label="L" ${INVALID}></empty-tortilla-text-field>`,
    'input[data-part="input"]',
  ],
  [
    'text-field multiline',
    `<empty-tortilla-text-field id="c" multiline label="L" ${INVALID}></empty-tortilla-text-field>`,
    'textarea[data-part="input"]',
  ],
  [
    'textarea',
    `<empty-tortilla-textarea id="c" label="L" ${INVALID}></empty-tortilla-textarea>`,
    'textarea',
    // The preset lets its composed text-field own the value and the validity.
    '#c empty-tortilla-text-field',
  ],
  [
    'number-field',
    `<empty-tortilla-number-field id="c" label="L" ${INVALID}></empty-tortilla-number-field>`,
    'input[data-part="input"]',
  ],
  [
    'input-mask',
    `<empty-tortilla-input-mask id="c" label="L" mask="999" ${INVALID}></empty-tortilla-input-mask>`,
    'input[data-part="input"]',
  ],
  [
    'input-otp',
    `<empty-tortilla-input-otp id="c" aria-label="Code" ${INVALID}></empty-tortilla-input-otp>`,
    'input[data-part="input"]',
  ],
  [
    'checkbox',
    `<empty-tortilla-checkbox id="c" label="L" ${INVALID}></empty-tortilla-checkbox>`,
    'input[type="checkbox"]',
  ],
  [
    'radio-group',
    `<empty-tortilla-radio-group id="c" label="L" ${INVALID}>
       <empty-tortilla-radio value="a" label="A"></empty-tortilla-radio>
       <empty-tortilla-radio value="b" label="B"></empty-tortilla-radio>
     </empty-tortilla-radio-group>`,
    'input[type="radio"][value="a"]',
  ],
  [
    'rating',
    `<empty-tortilla-rating id="c" aria-label="Stars" ${INVALID}></empty-tortilla-rating>`,
    '[role="slider"]',
  ],
  [
    'select',
    `<empty-tortilla-select id="c" label="L" ${INVALID}><option value="a">A</option></empty-tortilla-select>`,
    'select',
  ],
  [
    'select custom',
    `<empty-tortilla-select id="c" label="L" native="false" ${INVALID}><option value="a">A</option></empty-tortilla-select>`,
    '[data-part="trigger-button"]',
  ],
  [
    'combobox',
    `<empty-tortilla-combobox id="c" label="L" ${INVALID}>
       <empty-tortilla-combobox-option value="a" label="A"></empty-tortilla-combobox-option>
     </empty-tortilla-combobox>`,
    'input[data-part="input"]',
  ],
  [
    'cascader',
    `<empty-tortilla-cascader id="c" label="L" ${INVALID}>
       <empty-tortilla-cascader-option value="a" label="A"></empty-tortilla-cascader-option>
     </empty-tortilla-cascader>`,
    '[data-part="trigger-button"]',
  ],
  [
    'tag-input',
    `<empty-tortilla-tag-input id="c" label="L" ${INVALID}></empty-tortilla-tag-input>`,
    'input[data-part="input"]',
  ],
  [
    'mention',
    `<empty-tortilla-mention id="c" label="L" ${INVALID}></empty-tortilla-mention>`,
    '[data-part="input"]',
  ],
  [
    'rich-text',
    `<empty-tortilla-rich-text id="c" label="L" ${INVALID}></empty-tortilla-rich-text>`,
    '[data-part="editor"]',
  ],
  [
    'chat-composer',
    `<empty-tortilla-chat-composer id="c" aria-label="Message" ${INVALID}></empty-tortilla-chat-composer>`,
    'textarea',
  ],
  [
    'editable',
    `<empty-tortilla-editable id="c" value="v" aria-label="Title" ${INVALID}></empty-tortilla-editable>`,
    '[data-part="display"]',
  ],
  [
    'color-picker',
    `<empty-tortilla-color-picker id="c" label="L" value="#ff0000" ${INVALID}></empty-tortilla-color-picker>`,
    '[data-part="gradient"]',
  ],
  [
    'signature-pad',
    `<empty-tortilla-signature-pad id="c" label="L" ${INVALID}></empty-tortilla-signature-pad>`,
    '[data-part="canvas"]',
  ],
  [
    'image-cropper',
    `<empty-tortilla-image-cropper id="c" src="${SVG}" alt="A" ${INVALID}></empty-tortilla-image-cropper>`,
    '[data-part="crop"]',
  ],
];

/** `required` and empty: the control raises `valueMissing` itself, with its own message. */
const REQUIRED: [string, string, string, string][] = [
  [
    'rich-text',
    `<empty-tortilla-rich-text id="c" label="L" name="f" required required-message="Write it"></empty-tortilla-rich-text>`,
    '[data-part="editor"]',
    'Write it',
  ],
  [
    'radio-group',
    `<empty-tortilla-radio-group id="c" label="L" name="f" required required-message="Pick it">
       <empty-tortilla-radio value="a" label="A"></empty-tortilla-radio>
       <empty-tortilla-radio value="b" label="B" disabled></empty-tortilla-radio>
     </empty-tortilla-radio-group>`,
    'input[value="a"]',
    'Pick it',
  ],
  [
    'chat-composer',
    `<empty-tortilla-chat-composer id="c" aria-label="Message" name="f" required required-message="Say it"></empty-tortilla-chat-composer>`,
    'textarea',
    'Say it',
  ],
  [
    'signature-pad',
    `<empty-tortilla-signature-pad id="c" label="L" name="f" required required-message="Sign it"></empty-tortilla-signature-pad>`,
    '[data-part="canvas"]',
    'Sign it',
  ],
  [
    // An `errorText` the consumer set is the message; `requiredMessage` is its fallback.
    'rich-text with error-text',
    `<empty-tortilla-rich-text id="c" label="L" name="f" required error-text="Fix it" required-message="Write it"></empty-tortilla-rich-text>`,
    '[data-part="editor"]',
    'Fix it',
  ],
  [
    'radio-group with error-text',
    `<empty-tortilla-radio-group id="c" label="L" name="f" required error-text="Fix it" required-message="Pick it">
       <empty-tortilla-radio value="a" label="A"></empty-tortilla-radio>
     </empty-tortilla-radio-group>`,
    'input[value="a"]',
    'Fix it',
  ],
  [
    // No image yet, so no crop box: the component's root takes focus instead.
    'image-cropper with no image',
    `<empty-tortilla-image-cropper id="c" name="f" required required-message="Crop it"></empty-tortilla-image-cropper>`,
    '[data-empty-tortilla-component-name="image-cropper"]',
    'Crop it',
  ],
];

/** Other ways a control fails with a message of its own: [name, markup, anchor, message]. */
const MESSAGES: [string, string, string, string][] = [
  [
    'text-field over a soft maxlength',
    `<empty-tortilla-text-field id="c" label="L" name="f" show-count maxlength="3" value="abcdef" over-limit-label="{over} too many"></empty-tortilla-text-field>`,
    'input[data-part="input"]',
    '3 too many',
  ],
  [
    'chat-composer over its maxlength',
    `<empty-tortilla-chat-composer id="c" aria-label="Message" name="f" maxlength="3" value="abcdef" over-limit-label="{over} too many"></empty-tortilla-chat-composer>`,
    'textarea',
    '3 too many',
  ],
  [
    // `invalid` with the message in the error slot, no `errorText`: the slotted text is it.
    'text-field with a slotted error',
    `<empty-tortilla-text-field id="c" label="L" name="f" invalid><span slot="error">Use a work address</span></empty-tortilla-text-field>`,
    'input[data-part="input"]',
    'Use a work address',
  ],
  [
    'radio-group with a slotted error',
    `<empty-tortilla-radio-group id="c" label="L" name="f" invalid>
       <span slot="error">Pick a plan</span>
       <empty-tortilla-radio value="a" label="A"></empty-tortilla-radio>
     </empty-tortilla-radio-group>`,
    'input[value="a"]',
    'Pick a plan',
  ],
];

test.describe('custom validity has a focusable anchor', () => {
  for (const [name, markup, anchor, message] of MESSAGES) {
    test(`${name}: a blocked native submit focuses it with its message`, async ({
      page,
      browserName,
    }) => {
      await exposeInternals(page);
      await setContent(page, `<form>${markup}<button type="submit">Submit</button></form>`);
      const r = await submitNatively(page, '#c', anchor);
      expect(r.submitted).toBe(false);
      if (browserName === 'chromium') expect(r.notFocusable).toBe(false);
      expect(r.focusOnAnchor).toBe(true);
      expect(r.validationMessage).toBe(message);
    });
  }

  for (const [name, markup, anchor, message] of REQUIRED) {
    test(`${name} required and empty: a blocked native submit focuses it with its message`, async ({
      page,
      browserName,
    }) => {
      await exposeInternals(page);
      await setContent(page, `<form>${markup}<button type="submit">Submit</button></form>`);
      const r = await submitNatively(page, '#c', anchor);
      expect(r.submitted).toBe(false);
      // Firefox focuses the anchor too, but still logs the host as "not focusable".
      if (browserName === 'chromium') expect(r.notFocusable).toBe(false);
      expect(r.focusOnAnchor).toBe(true);
      expect(r.validationMessage).toBe(message);
    });
  }

  test('a valid form still submits', async ({ page }) => {
    await setContent(
      page,
      `<form><empty-tortilla-text-field id="c" label="L" name="f" value="ok"></empty-tortilla-text-field><button type="submit">Submit</button></form>`,
    );
    const r = await submitNatively(page, '#c', 'input');
    expect(r.submitted).toBe(true);
  });

  for (const [name, markup, anchor, host = '#c'] of CASES) {
    test(`${name}: a blocked native submit focuses the control and reports its message`, async ({
      page,
      browserName,
    }) => {
      await exposeInternals(page);
      await setContent(page, `<form>${markup}<button type="submit">Submit</button></form>`);
      if (name === 'image-cropper')
        await expect(page.locator('#c [data-part="crop"]')).toBeVisible();
      const r = await submitNatively(page, host, anchor);
      expect(r.submitted).toBe(false);
      // Firefox focuses the anchor too, but still logs the host as "not focusable".
      if (browserName === 'chromium') expect(r.notFocusable).toBe(false);
      expect(r.focusOnAnchor).toBe(true);
      expect(r.validationMessage).toBe('Fix it');
    });
  }
});
