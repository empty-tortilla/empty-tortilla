import type { Page } from '@playwright/test';
import { test, expect } from '../../../e2e-fixtures';
import { setContent } from '../../../e2e-utils';

/**
 * Text that exists only to be read (a "Required" a control's `aria-describedby` points at, a
 * name copy) must never be drawn, however late it joins. Each of these nodes is handed to the
 * composed field's slot; set after load, it arrives after the field's first render, where the
 * runtime's own write of `hidden` won over the component's (`NOT_DRAWN_STYLE` in
 * `utils/visually-hidden.ts`). So every case sets its prop after the component has loaded.
 */
const set = (page: Page, selector: string, props: Record<string, unknown>) =>
  page.evaluate(([sel, values]) => Object.assign(document.querySelector(sel as string)!, values), [
    selector,
    props,
  ] as const);

// An 80×60 SVG: natural size from its attributes, no network.
const SRC =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="60"><rect width="80" height="60" fill="gray"/></svg>',
  );

test.describe('text that is only read stays undrawn when it joins after load', () => {
  test('rating: "Required"', async ({ page }) => {
    await setContent(page, `<empty-tortilla-rating id="r" label="Rate"></empty-tortilla-rating>`);
    await set(page, '#r', { required: true });
    const text = page.locator('#r [data-part="required-text"]');
    await expect(text).toHaveCount(1);
    await expect(text).toHaveText('Required');
    await expect(text).toBeHidden();
    // Still what the control is described by.
    const id = await text.getAttribute('id');
    await expect(page.locator(`#r [aria-describedby~="${id}"]`).first()).toBeAttached();
  });

  test('signature pad: "Required"', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-signature-pad id="s" label="Signature"></empty-tortilla-signature-pad>`,
    );
    await set(page, '#s', { required: true });
    const text = page.locator('#s span[id$="-required"]');
    await expect(text).toHaveCount(1);
    await expect(text).toBeHidden();
  });

  test('file upload: "Required"', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-file-upload id="f" label="Attachment"></empty-tortilla-file-upload>`,
    );
    await set(page, '#f', { required: true });
    const text = page.locator('#f span', { hasText: /^Required$/ });
    await expect(text).toHaveCount(1);
    await expect(text).toBeHidden();
  });

  test('image cropper: its name copy, "Required" and "Read only"', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-image-cropper id="c" src="${SRC}" style="display:block;width:320px"></empty-tortilla-image-cropper>`,
    );
    await expect(
      page.locator('#c [data-empty-tortilla-component-name="image-cropper"]'),
    ).toHaveAttribute('data-loaded', 'true');
    await set(page, '#c', { ariaLabel: 'Crop the portrait', required: true, readonly: true });
    for (const suffix of ['name', 'required', 'readonly']) {
      const text = page.locator(`#c span[id$="-${suffix}"]`);
      await expect(text, suffix).toHaveCount(1);
      await expect(text, suffix).toBeHidden();
    }
  });

  test('rich text: a placeholder set on an editor that already has text', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-rich-text id="e" label="Notes" value="<p>Some text</p>"></empty-tortilla-rich-text>`,
    );
    await set(page, '#e', { placeholder: 'Write a note' });
    const placeholder = page.locator('#e [data-part="placeholder"]');
    await expect(placeholder).toHaveCount(1);
    await expect(placeholder).toBeHidden();
    // It shows once the editor is empty, and goes again with the first character.
    await set(page, '#e', { value: '' });
    await expect(placeholder).toBeVisible();
    await page.locator('#e [contenteditable]').click();
    await page.keyboard.type('a');
    await expect(placeholder).toBeHidden();
  });
});
