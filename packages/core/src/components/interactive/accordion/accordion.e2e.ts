import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe } from '../../../e2e-utils';
import { paintedFrames, statesOf } from '../../../e2e-frames';

const TWO_ITEM_ACCORDION = `
<empty-tortilla-accordion>
  <empty-tortilla-accordion-item value="item-1" trigger-text="Section 1">
    <span slot="content">Content 1</span>
  </empty-tortilla-accordion-item>
  <empty-tortilla-accordion-item value="item-2" trigger-text="Section 2">
    <span slot="content">Content 2</span>
  </empty-tortilla-accordion-item>
</empty-tortilla-accordion>
`;

// The headers are level-3 headings by default: a page puts them under a section heading, or
// axe reports a skipped level (heading-order).
const IN_SECTION = (html: string) => `<h2>Questions</h2>${html}`;

test.describe('empty-tortilla-accordion', () => {
  test('clicking a trigger opens the content (aria-expanded becomes true)', async ({ page }) => {
    await setContent(page, TWO_ITEM_ACCORDION);
    const firstTrigger = page.locator('[data-part="trigger"]').first();
    await expect(firstTrigger).toHaveAttribute('aria-expanded', 'false');
    await firstTrigger.click();
    await expect(firstTrigger).toHaveAttribute('aria-expanded', 'true');
  });

  test('clicking an open trigger closes it (aria-expanded becomes false)', async ({ page }) => {
    await setContent(page, TWO_ITEM_ACCORDION);
    const firstTrigger = page.locator('[data-part="trigger"]').first();
    await firstTrigger.click();
    await expect(firstTrigger).toHaveAttribute('aria-expanded', 'true');
    await firstTrigger.click();
    await expect(firstTrigger).toHaveAttribute('aria-expanded', 'false');
  });

  test('in single mode (default), opening one item closes another', async ({ page }) => {
    await setContent(page, TWO_ITEM_ACCORDION);
    const triggers = page.locator('[data-part="trigger"]');
    await triggers.nth(0).click();
    await expect(triggers.nth(0)).toHaveAttribute('aria-expanded', 'true');
    await triggers.nth(1).click();
    await expect(triggers.nth(1)).toHaveAttribute('aria-expanded', 'true');
    await expect(triggers.nth(0)).toHaveAttribute('aria-expanded', 'false');
  });

  test('in multiple mode, two items can be open simultaneously', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-accordion multiple>
        <empty-tortilla-accordion-item value="item-1" trigger-text="Section 1">
          <span slot="content">Content 1</span>
        </empty-tortilla-accordion-item>
        <empty-tortilla-accordion-item value="item-2" trigger-text="Section 2">
          <span slot="content">Content 2</span>
        </empty-tortilla-accordion-item>
      </empty-tortilla-accordion>`,
    );
    const triggers = page.locator('[data-part="trigger"]');
    await triggers.nth(0).click();
    await triggers.nth(1).click();
    await expect(triggers.nth(0)).toHaveAttribute('aria-expanded', 'true');
    await expect(triggers.nth(1)).toHaveAttribute('aria-expanded', 'true');
  });

  test('maxOpen: opening beyond the cap closes the oldest-opened item first', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-accordion multiple max-open="2">
        <empty-tortilla-accordion-item value="item-1" trigger-text="Section 1">
          <span slot="content">Content 1</span>
        </empty-tortilla-accordion-item>
        <empty-tortilla-accordion-item value="item-2" trigger-text="Section 2">
          <span slot="content">Content 2</span>
        </empty-tortilla-accordion-item>
        <empty-tortilla-accordion-item value="item-3" trigger-text="Section 3">
          <span slot="content">Content 3</span>
        </empty-tortilla-accordion-item>
      </empty-tortilla-accordion>`,
    );
    const triggers = page.locator('[data-part="trigger"]');
    await triggers.nth(0).click();
    await triggers.nth(1).click();
    await expect(triggers.nth(0)).toHaveAttribute('aria-expanded', 'true');
    await expect(triggers.nth(1)).toHaveAttribute('aria-expanded', 'true');

    await triggers.nth(2).click();
    // item-1 (oldest) gets closed to make room for item-3; item-2 stays open.
    await expect(triggers.nth(0)).toHaveAttribute('aria-expanded', 'false');
    await expect(triggers.nth(1)).toHaveAttribute('aria-expanded', 'true');
    await expect(triggers.nth(2)).toHaveAttribute('aria-expanded', 'true');
  });

  test('lowering maxOpen live evicts the oldest items down to the new cap', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-accordion multiple>
        <empty-tortilla-accordion-item value="item-1" trigger-text="Section 1">
          <span slot="content">Content 1</span>
        </empty-tortilla-accordion-item>
        <empty-tortilla-accordion-item value="item-2" trigger-text="Section 2">
          <span slot="content">Content 2</span>
        </empty-tortilla-accordion-item>
        <empty-tortilla-accordion-item value="item-3" trigger-text="Section 3">
          <span slot="content">Content 3</span>
        </empty-tortilla-accordion-item>
      </empty-tortilla-accordion>`,
    );
    const triggers = page.locator('[data-part="trigger"]');
    await triggers.nth(0).click();
    await triggers.nth(1).click();
    await triggers.nth(2).click();
    await expect(triggers.nth(0)).toHaveAttribute('aria-expanded', 'true');
    await expect(triggers.nth(1)).toHaveAttribute('aria-expanded', 'true');
    await expect(triggers.nth(2)).toHaveAttribute('aria-expanded', 'true');

    await page.locator('empty-tortilla-accordion').evaluate((el) => {
      (el as unknown as { maxOpen: number }).maxOpen = 1;
    });

    // Evicted immediately, no click needed — oldest-first down to the new cap.
    await expect(triggers.nth(0)).toHaveAttribute('aria-expanded', 'false');
    await expect(triggers.nth(1)).toHaveAttribute('aria-expanded', 'false');
    await expect(triggers.nth(2)).toHaveAttribute('aria-expanded', 'true');
  });

  test('setting maxOpen to 0 live is treated as unlimited, not a literal cap of zero', async ({
    page,
  }) => {
    // Regression test for a real Storybook Controls bug: clicking "Set number"
    // on a control whose arg is undefined initializes it to 0, not to the
    // prop's actual documented default — this must not evict every open item.
    await setContent(
      page,
      `<empty-tortilla-accordion multiple>
        <empty-tortilla-accordion-item value="item-1" trigger-text="Section 1">
          <span slot="content">Content 1</span>
        </empty-tortilla-accordion-item>
        <empty-tortilla-accordion-item value="item-2" trigger-text="Section 2">
          <span slot="content">Content 2</span>
        </empty-tortilla-accordion-item>
      </empty-tortilla-accordion>`,
    );
    const triggers = page.locator('[data-part="trigger"]');
    await triggers.nth(0).click();
    await triggers.nth(1).click();
    await expect(triggers.nth(0)).toHaveAttribute('aria-expanded', 'true');
    await expect(triggers.nth(1)).toHaveAttribute('aria-expanded', 'true');

    await page.locator('empty-tortilla-accordion').evaluate((el) => {
      (el as unknown as { maxOpen: number }).maxOpen = 0;
    });

    // Nothing should be evicted — both items stay open.
    await expect(triggers.nth(0)).toHaveAttribute('aria-expanded', 'true');
    await expect(triggers.nth(1)).toHaveAttribute('aria-expanded', 'true');
  });

  test('setting maxOpen to NaN live is treated as unlimited (emptied number input)', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-accordion multiple>
        <empty-tortilla-accordion-item value="item-1" trigger-text="Section 1">
          <span slot="content">Content 1</span>
        </empty-tortilla-accordion-item>
        <empty-tortilla-accordion-item value="item-2" trigger-text="Section 2">
          <span slot="content">Content 2</span>
        </empty-tortilla-accordion-item>
      </empty-tortilla-accordion>`,
    );
    const triggers = page.locator('[data-part="trigger"]');
    await triggers.nth(0).click();
    await triggers.nth(1).click();
    await expect(triggers.nth(0)).toHaveAttribute('aria-expanded', 'true');
    await expect(triggers.nth(1)).toHaveAttribute('aria-expanded', 'true');

    await page.locator('empty-tortilla-accordion').evaluate((el) => {
      (el as unknown as { maxOpen: number }).maxOpen = NaN;
    });

    await expect(triggers.nth(0)).toHaveAttribute('aria-expanded', 'true');
    await expect(triggers.nth(1)).toHaveAttribute('aria-expanded', 'true');
  });

  test('flipping multiple to false live closes all but the most-recently-opened item', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-accordion multiple>
        <empty-tortilla-accordion-item value="item-1" trigger-text="Section 1">
          <span slot="content">Content 1</span>
        </empty-tortilla-accordion-item>
        <empty-tortilla-accordion-item value="item-2" trigger-text="Section 2">
          <span slot="content">Content 2</span>
        </empty-tortilla-accordion-item>
      </empty-tortilla-accordion>`,
    );
    const triggers = page.locator('[data-part="trigger"]');
    await triggers.nth(0).click();
    await triggers.nth(1).click();
    await expect(triggers.nth(0)).toHaveAttribute('aria-expanded', 'true');
    await expect(triggers.nth(1)).toHaveAttribute('aria-expanded', 'true');

    await page.locator('empty-tortilla-accordion').evaluate((el) => {
      (el as unknown as { multiple: boolean }).multiple = false;
    });

    await expect(triggers.nth(0)).toHaveAttribute('aria-expanded', 'false');
    await expect(triggers.nth(1)).toHaveAttribute('aria-expanded', 'true');
  });

  test('disabled item trigger does not open on click', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-accordion>
        <empty-tortilla-accordion-item value="item-1" trigger-text="Section 1" disabled>
          <span slot="content">Content 1</span>
        </empty-tortilla-accordion-item>
      </empty-tortilla-accordion>`,
    );
    const trigger = page.locator('[data-part="trigger"]');
    await expect(trigger).toBeDisabled();
    await trigger.click({ force: true });
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  test('pressing Enter on trigger opens item', async ({ page }) => {
    await setContent(page, TWO_ITEM_ACCORDION);
    const firstTrigger = page.locator('[data-part="trigger"]').first();
    await firstTrigger.focus();
    await page.keyboard.press('Enter');
    await expect(firstTrigger).toHaveAttribute('aria-expanded', 'true');
  });

  test('pressing Space on trigger opens item', async ({ page }) => {
    await setContent(page, TWO_ITEM_ACCORDION);
    const firstTrigger = page.locator('[data-part="trigger"]').first();
    await firstTrigger.focus();
    await page.keyboard.press('Space');
    await expect(firstTrigger).toHaveAttribute('aria-expanded', 'true');
  });

  test('axe audit passes — all closed', async ({ page }) => {
    await setContent(page, IN_SECTION(TWO_ITEM_ACCORDION));
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — one item open', async ({ page }) => {
    await setContent(page, IN_SECTION(TWO_ITEM_ACCORDION));
    await page.locator('[data-part="trigger"]').first().click();
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('hiddenUntilFound: a fragment link into a closed item opens that item', async ({ page }) => {
    await setContent(
      page,
      TWO_ITEM_ACCORDION.replace(
        '<empty-tortilla-accordion>',
        '<empty-tortilla-accordion hidden-until-found>',
      ).replace('Content 2', '<b id="deep">Content 2</b>'),
    );
    const supported = await page.evaluate(() => 'onbeforematch' in HTMLElement.prototype);
    test.skip(!supported, 'hidden="until-found" is not implemented in this browser');
    const contents = page.locator('[data-part="content"]');
    await expect(contents.nth(1)).toHaveAttribute('hidden', 'until-found');
    await page.evaluate(() => (location.hash = '#deep'));
    const triggers = page.locator('[data-part="trigger"]');
    await expect(triggers.nth(1)).toHaveAttribute('aria-expanded', 'true');
    await expect(triggers.nth(0)).toHaveAttribute('aria-expanded', 'false');
  });

  test('syncHash: follows the fragment and writes the opened item', async ({ page }) => {
    await setContent(
      page,
      TWO_ITEM_ACCORDION.replace(
        '<empty-tortilla-accordion>',
        '<empty-tortilla-accordion sync-hash>',
      ),
    );
    const triggers = page.locator('[data-part="trigger"]');
    await page.evaluate(() => (location.hash = '#item-2'));
    await expect(triggers.nth(1)).toHaveAttribute('aria-expanded', 'true');
    await triggers.nth(0).click();
    await expect.poll(() => page.evaluate(() => location.hash)).toBe('#item-1');
    // Writing the fragment never scrolled the page.
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
  });

  test('axe audit passes — hiddenUntilFound closed', async ({ page }) => {
    await setContent(
      page,
      IN_SECTION(
        TWO_ITEM_ACCORDION.replace(
          '<empty-tortilla-accordion>',
          '<empty-tortilla-accordion hidden-until-found>',
        ),
      ),
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('nested accordions: an inner toggle leaves the outer item open, and the outer leaves inner state alone', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-accordion id="outer">
        <empty-tortilla-accordion-item value="o1" trigger-text="Outer 1">
          <div slot="content">
            <empty-tortilla-accordion id="inner">
              <empty-tortilla-accordion-item value="i1" trigger-text="Inner 1">
                <span slot="content">I1</span>
              </empty-tortilla-accordion-item>
              <empty-tortilla-accordion-item value="i2" trigger-text="Inner 2">
                <span slot="content">I2</span>
              </empty-tortilla-accordion-item>
            </empty-tortilla-accordion>
          </div>
        </empty-tortilla-accordion-item>
        <empty-tortilla-accordion-item value="o2" trigger-text="Outer 2">
          <span slot="content">O2</span>
        </empty-tortilla-accordion-item>
      </empty-tortilla-accordion>`,
    );
    const btn = (name: string) => page.getByRole('button', { name, exact: true });
    await btn('Outer 1').click();
    await btn('Inner 1').click();
    await expect(btn('Inner 1')).toHaveAttribute('aria-expanded', 'true');
    await expect(btn('Outer 1')).toHaveAttribute('aria-expanded', 'true');
    await btn('Outer 2').click();
    await expect(btn('Outer 1')).toHaveAttribute('aria-expanded', 'false');
    await btn('Outer 1').click();
    await expect(btn('Inner 1')).toHaveAttribute('aria-expanded', 'true');
  });

  test('headingLevel: every header is a heading of that level and axe passes', async ({ page }) => {
    await setContent(
      page,
      TWO_ITEM_ACCORDION.replace(
        '<empty-tortilla-accordion>',
        '<empty-tortilla-accordion heading-level="2">',
      ),
    );
    const headings = page.getByRole('heading', { level: 2 });
    await expect(headings).toHaveCount(2);
    await expect(headings.nth(0).getByRole('button', { name: 'Section 1' })).toBeVisible();
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('emptyTortillaAccordionChange on the accordion reports what is open after an eviction', async ({
    page,
  }) => {
    await setContent(
      page,
      TWO_ITEM_ACCORDION.replace(
        '<empty-tortilla-accordion>',
        '<empty-tortilla-accordion multiple max-open="1">',
      ),
    );
    await page.evaluate(() => {
      const acc = document.querySelector('empty-tortilla-accordion')!;
      (window as any).changes = [];
      acc.addEventListener('emptyTortillaAccordionChange', (e) => {
        if (e.target === acc) (window as any).changes.push((e as CustomEvent).detail);
      });
    });
    const triggers = page.locator('[data-part="trigger"]');
    await triggers.nth(0).click();
    await triggers.nth(1).click();
    expect(await page.evaluate(() => (window as any).changes)).toEqual([['item-1'], ['item-2']]);
  });

  test('emptyTortillaAccordionChange reaches a listener above the accordion', async ({ page }) => {
    await setContent(page, `<div id="wrap">${TWO_ITEM_ACCORDION}</div>`);
    await page.evaluate(() => {
      (window as any).heard = 0;
      document
        .getElementById('wrap')!
        .addEventListener('emptyTortillaAccordionChange', () => (window as any).heard++);
    });
    await page.locator('[data-part="trigger"]').first().click();
    expect(await page.evaluate(() => (window as any).heard)).toBe(1);
  });

  const SLOTTED_TRIGGERS = `
<empty-tortilla-accordion>
  <empty-tortilla-accordion-item value="a" heading-level="2">
    <span slot="trigger">Section A</span>
    <span slot="content">Content A</span>
  </empty-tortilla-accordion-item>
  <empty-tortilla-accordion-item value="b" heading-level="2">
    <span slot="trigger">Section B</span>
    <span slot="content">Content B</span>
  </empty-tortilla-accordion-item>
</empty-tortilla-accordion>`;

  test('headingLevel changed live keeps a slotted trigger inside its button', async ({ page }) => {
    await setContent(page, SLOTTED_TRIGGERS);
    const sectionA = page.getByRole('button', { name: 'Section A' });
    await expect(page.getByRole('heading', { level: 2 })).toHaveCount(2);

    await page.evaluate(() => {
      (document.querySelector('empty-tortilla-accordion-item') as any).headingLevel = undefined;
    });
    await expect(page.getByRole('heading', { level: 2 })).toHaveCount(1);
    await expect(sectionA).toBeVisible();
    await expect(sectionA.locator('[slot="trigger"]')).toHaveText('Section A');

    await page.evaluate(() => {
      (document.querySelector('empty-tortilla-accordion') as any).headingLevel = 0;
    });
    await expect(page.locator('empty-tortilla-accordion').getByRole('heading')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Section B' })).toBeVisible();

    await page.evaluate(() => {
      (document.querySelector('empty-tortilla-accordion') as any).headingLevel = 3;
    });
    await expect(page.getByRole('heading', { level: 3 })).toHaveCount(2);
    await expect(
      page.getByRole('heading', { level: 3 }).first().getByRole('button', { name: 'Section A' }),
    ).toBeVisible();
  });

  test('headingLevel: a late item takes the level, and clearing it clears the items', async ({
    page,
  }) => {
    await setContent(
      page,
      TWO_ITEM_ACCORDION.replace(
        '<empty-tortilla-accordion>',
        '<empty-tortilla-accordion heading-level="2">',
      ),
    );
    await expect(page.getByRole('heading', { level: 2 })).toHaveCount(2);
    await page.evaluate(() => {
      const item = document.createElement('empty-tortilla-accordion-item');
      item.setAttribute('value', 'item-3');
      item.setAttribute('trigger-text', 'Section 3');
      document.querySelector('empty-tortilla-accordion')!.appendChild(item);
    });
    await expect(page.getByRole('heading', { level: 2 })).toHaveCount(3);

    await page.evaluate(() => {
      (document.querySelector('empty-tortilla-accordion') as any).headingLevel = undefined;
    });
    await expect(page.locator('empty-tortilla-accordion').getByRole('heading')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Section 3' })).toBeVisible();
  });

  test('a late item listed in defaultValue opens, and its first click closes it', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-accordion default-value="late"></empty-tortilla-accordion>`,
    );
    await page.evaluate(() => {
      const item = document.createElement('empty-tortilla-accordion-item');
      item.setAttribute('value', 'late');
      item.setAttribute('trigger-text', 'Late');
      item.innerHTML = '<span slot="content">Late content</span>';
      document.querySelector('empty-tortilla-accordion')!.appendChild(item);
    });
    const trigger = page.getByRole('button', { name: 'Late' });
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    const changes = await page.evaluate(() => {
      const acc = document.querySelector('empty-tortilla-accordion')!;
      (window as any).changes = [];
      acc.addEventListener('emptyTortillaAccordionChange', (e) =>
        (window as any).changes.push((e as CustomEvent).detail),
      );
      return true;
    });
    expect(changes).toBe(true);
    await trigger.click();
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(await page.evaluate(() => (window as any).changes)).toEqual([[]]);
  });

  test('headers are level-3 headings by default', async ({ page }) => {
    await setContent(page, TWO_ITEM_ACCORDION);
    await expect(page.getByRole('heading', { level: 3 })).toHaveCount(2);
  });

  test('a prevented Change keeps the item closed; value from script fires nothing', async ({
    page,
  }) => {
    await setContent(page, TWO_ITEM_ACCORDION);
    await page.evaluate(() => {
      const acc = document.querySelector('empty-tortilla-accordion')!;
      (window as any).changes = 0;
      acc.addEventListener('emptyTortillaAccordionChange', (e) => {
        (window as any).changes++;
        e.preventDefault();
      });
    });
    const first = page.locator('[data-part="trigger"]').first();
    await first.click();
    await expect(first).toHaveAttribute('aria-expanded', 'false');
    await page.evaluate(() => {
      (document.querySelector('empty-tortilla-accordion') as any).value = ['item-2'];
    });
    await expect(page.locator('[data-part="trigger"]').nth(1)).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    expect(await page.evaluate(() => (window as any).changes)).toBe(1);
  });
});

test.describe('empty-tortilla-accordion — the first painted frame (2026-11-22)', () => {
  test.afterEach(async ({ page }) => {
    await page.evaluate(() => history.replaceState(null, '', location.pathname));
  });

  test("with syncHash, the fragment's item paints open in the first frame", async ({ page }) => {
    const markup = `<empty-tortilla-accordion sync-hash default-value="b">
      <empty-tortilla-accordion-item value="a" trigger-text="A"><p slot="content">Body A</p></empty-tortilla-accordion-item>
      <empty-tortilla-accordion-item value="b" trigger-text="B"><p slot="content">Body B</p></empty-tortilla-accordion-item>
    </empty-tortilla-accordion>`;
    // Loads the components' code first (the lazy build fetches it on first use).
    await setContent(page, `<div id="host">${markup}</div>`);
    await page.evaluate(() => history.replaceState(null, '', '#a'));
    const painted = await paintedFrames(page, markup, () => {
      const triggers = Array.from(document.querySelectorAll('#host [data-part="trigger"]'));
      if (
        !triggers.length ||
        !triggers.every((t) =>
          t.checkVisibility({ visibilityProperty: true, checkVisibilityCSS: true }),
        )
      )
        return null;
      return triggers.map((t) => t.getAttribute('aria-expanded'));
    });
    // The fragment used to be read after load: a frame with the default item open first.
    expect(statesOf(painted)).toEqual([['true', 'false']]);
  });
});
