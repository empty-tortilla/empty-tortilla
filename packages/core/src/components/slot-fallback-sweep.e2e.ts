import { test, expect } from '../e2e-fixtures';
import { setContent } from '../e2e-utils';

/**
 * Every component that renders a prop as the default slot's fallback, exercised the way a
 * consumer's formatter actually writes it — with the closing tag on its own line.
 *
 * Stencil's light-DOM slot polyfill counts *any* child node as assigned content, a whitespace
 * text node and an HTML comment included, and hides `<slot-fb>` when it finds one. So the
 * natural `<slot>{this.label}</slot>` renders nothing at all for markup that is merely
 * pretty-printed. mock-doc does not reproduce it, so a spec cannot catch it — this sweep is
 * the guard. Each component resolves the slot itself via `hasDefaultSlotContent`.
 *
 * Text is read with `[hidden]` elements stripped rather than via `innerText`: Stencil marks a
 * superseded fallback `<slot-fb hidden>` (so it is in `textContent` but not on screen), while
 * breadcrumb hides its items during overflow measurement (so `innerText` reports nothing for
 * content that is present and correct). Neither built-in reads both cases right.
 */

/** textContent minus anything the component has marked `hidden`. */
const visibleText = (page: import('@playwright/test').Page) =>
  page.evaluate(() => {
    const clone = document.body.cloneNode(true) as HTMLElement;
    clone.querySelectorAll('[hidden]').forEach((el) => el.remove());
    return clone.textContent ?? '';
  });
const CASES: [string, string, string?][] = [
  ['badge', '<empty-tortilla-badge label="X">\n</empty-tortilla-badge>'],
  ['button', '<empty-tortilla-button label="X">\n</empty-tortilla-button>'],
  ['toggle', '<empty-tortilla-toggle label="X">\n</empty-tortilla-toggle>'],
  ['kbd', '<empty-tortilla-kbd label="X">\n</empty-tortilla-kbd>'],
  ['chip', '<empty-tortilla-chip label="X">\n</empty-tortilla-chip>'],
  ['text', '<empty-tortilla-text label="X">\n</empty-tortilla-text>'],
  ['link', '<empty-tortilla-link href="#" label="X">\n</empty-tortilla-link>'],
  ['mark', '<empty-tortilla-mark text="X" query="X">\n</empty-tortilla-mark>'],
  ['fab', '<empty-tortilla-fab label="X">\n</empty-tortilla-fab>'],
  [
    'copy-button',
    '<empty-tortilla-copy-button value="v" label="X">\n</empty-tortilla-copy-button>',
  ],
  // label's content slot is *named* (`contentSlotName`, default "label"), so overriding it
  // means `<span slot="label">`. Named-slot fallbacks are not affected by the whitespace bug —
  // a blank text node is never assigned to a named slot — but it belongs in the sweep as the
  // control case.
  [
    'label',
    '<empty-tortilla-label label="X">\n</empty-tortilla-label>',
    '<empty-tortilla-label label="X"><em slot="label">slotted</em></empty-tortilla-label>',
  ],
  ['editable', '<empty-tortilla-editable value="X">\n</empty-tortilla-editable>'],
  [
    'breadcrumb-item',
    '<empty-tortilla-breadcrumb><empty-tortilla-breadcrumb-item href="#" label="X">\n</empty-tortilla-breadcrumb-item></empty-tortilla-breadcrumb>',
  ],
  [
    'reorder-item',
    '<empty-tortilla-reorder><empty-tortilla-reorder-item value="a" label="X">\n</empty-tortilla-reorder-item></empty-tortilla-reorder>',
  ],
  [
    'listbox-option',
    '<empty-tortilla-listbox><empty-tortilla-listbox-option value="a" label="X">\n</empty-tortilla-listbox-option></empty-tortilla-listbox>',
  ],
];

for (const [name, markup, slottedMarkup] of CASES) {
  test(`${name} renders its fallback despite a whitespace child`, async ({ page }) => {
    await setContent(page, markup);
    expect(await visibleText(page)).toContain('X');
  });

  test(`${name} still prefers real slotted content`, async ({ page }) => {
    await setContent(page, slottedMarkup ?? markup.replace('>\n<', '><em>slotted</em><'));
    const text = await visibleText(page);
    expect(text).toContain('slotted');
    // The fallback steps aside rather than rendering alongside the slotted content.
    expect(text).not.toContain('X');
  });
}
