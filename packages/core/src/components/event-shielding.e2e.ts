import { test, expect } from '../e2e-fixtures';
import { setContent } from '../e2e-utils';

/**
 * One case per composite that handles an event of a composed child and reports it as its own:
 * attach listeners **before hydration** for both the child's event and the composite's, and
 * assert the consumer sees only the composite's.
 *
 * Every event carries its component's name, so the child's (`emptyTortillaPopoverClose`,
 * `emptyTortillaListboxChange`) can no longer be mistaken for the composite's own — but it is
 * still an internal part's event, and reaching the page would make the composite's internals
 * part of its contract. So each is stopped at the child.
 *
 * The pre-hydration part is the whole point. These components previously filtered inner events
 * in a host `@Listen` and called `stopImmediatePropagation()`, which only suppresses listeners
 * registered *after* it — and a consumer binding through a framework template attaches to the
 * element before Stencil upgrades it, so their handler runs first and receives the raw inner
 * event anyway.
 *
 * That is not hypothetical. It was found in a since-removed `toggle-tip` component, which
 * passed its Playwright e2e (whose spy attached after hydration, putting Stencil's listener
 * first) while its Storybook interaction test reported the inner open reaching the page — and
 * the same latent defect turned out to be present in the three components below. The fix was
 * to stop each event at the child element, so it never reaches the host at all — see
 * `utils/shield-events.ts`.
 *
 * The inline `<script>` below runs during parsing, which is what reproduces the bad ordering.
 * A test that calls `page.evaluate` afterwards does not.
 */
const collector = (...events: string[]) => `
  <script>
    window.__seen = window.__seen || [];
    for (const name of ${JSON.stringify(events)}) {
      document.currentScript.previousElementSibling.addEventListener(name, (e) => {
        window.__seen.push({ type: e.type, detail: e.detail === undefined ? null : e.detail });
      });
    }
  </script>`;

const seen = (page: import('@playwright/test').Page) =>
  page.evaluate(
    () => (window as unknown as { __seen?: { type: string; detail: unknown }[] }).__seen ?? [],
  );

test.describe('composed-event shielding (listener attached pre-hydration)', () => {
  test('tour: one close, not the composed popover’s as well', async ({ page }) => {
    await setContent(
      page,
      `<span id="t1">One</span>
       <empty-tortilla-tour default-open>
         <empty-tortilla-tour-step target="#t1" heading="First"></empty-tortilla-tour-step>
       </empty-tortilla-tour>${collector('emptyTortillaTourClose', 'emptyTortillaPopoverClose')}`,
    );
    await page.locator('[data-part="skip-button"]').click();
    await expect(page.locator('[data-part="step-panel"]')).toBeHidden();
    expect((await seen(page)).map((e) => e.type)).toEqual(['emptyTortillaTourClose']);
  });

  test('cascader: one change, in cascader’s own shape', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-cascader label="Location">
         <empty-tortilla-cascader-option value="ca" label="California">
           <empty-tortilla-cascader-option value="la" label="Los Angeles"></empty-tortilla-cascader-option>
         </empty-tortilla-cascader-option>
       </empty-tortilla-cascader>${collector(
         'emptyTortillaCascaderChange',
         'emptyTortillaListboxChange',
       )}`,
    );
    await page.locator('[data-part="trigger-button"]').click();
    await page.locator('[data-part="column"]').first().getByText('California').click();
    await page.locator('[data-part="column"]').nth(1).getByText('Los Angeles').click();
    await expect(page.locator('[data-part="panel"]')).toBeHidden();

    // Exactly one, and cascader's own — the composed listboxes' changes, one per column, never
    // reach a consumer.
    expect(await seen(page)).toEqual([
      { type: 'emptyTortillaCascaderChange', detail: ['ca', 'la'] },
    ]);
  });

  test('transfer: the inner listboxes’ check events never surface', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-transfer source-label="Available" target-label="Selected">
         <empty-tortilla-listbox-option value="a" label="Alice"></empty-tortilla-listbox-option>
         <empty-tortilla-listbox-option value="b" label="Bob"></empty-tortilla-listbox-option>
       </empty-tortilla-transfer>${collector(
         'emptyTortillaTransferChange',
         'emptyTortillaListboxChange',
       )}`,
    );
    // Checking an item in the source pane is an internal state change, not a transfer change.
    await page.locator('empty-tortilla-listbox').first().getByText('Alice').click();
    // negative check: no transfer change reached the page
    await page.waitForTimeout(150);
    expect(await seen(page)).toEqual([]);
  });
});
