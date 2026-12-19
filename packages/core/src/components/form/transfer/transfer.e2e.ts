import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe, spyOnEvent } from '../../../e2e-utils';

const THREE_ITEMS = `
  <empty-tortilla-listbox-option value="alice" label="Alice"></empty-tortilla-listbox-option>
  <empty-tortilla-listbox-option value="bob" label="Bob"></empty-tortilla-listbox-option>
  <empty-tortilla-listbox-option value="carol" label="Carol"></empty-tortilla-listbox-option>
`;

test.describe('empty-tortilla-transfer', () => {
  test('renders both panes with all items starting in the source pane', async ({ page }) => {
    await setContent(page, `<empty-tortilla-transfer>${THREE_ITEMS}</empty-tortilla-transfer>`);
    await expect(
      page.locator(
        '[data-part="source-pane"] [data-empty-tortilla-component-name="listbox-option"]',
      ),
    ).toHaveCount(3);
    await expect(
      page.locator(
        '[data-part="target-pane"] [data-empty-tortilla-component-name="listbox-option"]',
      ),
    ).toHaveCount(0);
  });

  test('a pane header reads as one phrase, its visible label and count hidden', async ({
    page,
  }) => {
    await setContent(page, `<empty-tortilla-transfer>${THREE_ITEMS}</empty-tortilla-transfer>`);
    const header = page.locator('[data-part="source-header"]');
    await expect(header.locator('[data-part="source-label"]')).toHaveAttribute(
      'aria-hidden',
      'true',
    );
    await expect(header.locator('[data-part="source-count"]')).toHaveText('3');
    await expect(header.locator('[data-part="source-heading"]')).toHaveText('Available. 3 items');
    await page.locator('[data-part="source-pane"] empty-tortilla-listbox-option').first().click();
    await page.locator('[data-part="move-to-target"]').click();
    await expect(page.locator('[data-part="target-heading"]')).toHaveText('Selected. 1 item');
  });

  test('checking an item enables the move button; moving it updates both panes', async ({
    page,
  }) => {
    await setContent(page, `<empty-tortilla-transfer>${THREE_ITEMS}</empty-tortilla-transfer>`);
    const moveToTarget = page.locator('[data-part="move-to-target"]');
    await expect(moveToTarget).toBeDisabled();

    await page
      .locator('[data-part="source-pane"] [data-empty-tortilla-component-name="listbox-option"]')
      .filter({ hasText: 'Bob' })
      .click();
    await expect(moveToTarget).toBeEnabled();

    await moveToTarget.click();
    await expect(
      page.locator(
        '[data-part="source-pane"] [data-empty-tortilla-component-name="listbox-option"]',
      ),
    ).toHaveCount(2);
    await expect(
      page.locator(
        '[data-part="target-pane"] [data-empty-tortilla-component-name="listbox-option"]',
      ),
    ).toHaveCount(1);
    await expect(
      page.locator(
        '[data-part="target-pane"] [data-empty-tortilla-component-name="listbox-option"]',
      ),
    ).toHaveText('Bob');
  });

  test('an item moved to the target pane can immediately be checked and moved back', async ({
    page,
  }) => {
    // Regression test: the target listbox must correctly track an item that arrives well
    // after its own initial mount (every move is exactly this scenario) — a real risk given
    // it relies on a MutationObserver to notice the new child.
    await setContent(page, `<empty-tortilla-transfer>${THREE_ITEMS}</empty-tortilla-transfer>`);
    await page
      .locator('[data-part="source-pane"] [data-empty-tortilla-component-name="listbox-option"]')
      .filter({ hasText: 'Bob' })
      .click();
    await page.locator('[data-part="move-to-target"]').click();

    const targetOption = page.locator(
      '[data-part="target-pane"] [data-empty-tortilla-component-name="listbox-option"]',
    );
    await expect(targetOption).toHaveAttribute('aria-selected', 'false');
    await targetOption.click();
    await expect(targetOption).toHaveAttribute('aria-selected', 'true');

    await page.locator('[data-part="move-to-source"]').click();
    await expect(
      page.locator(
        '[data-part="source-pane"] [data-empty-tortilla-component-name="listbox-option"]',
      ),
    ).toHaveCount(3);
    await expect(
      page.locator(
        '[data-part="target-pane"] [data-empty-tortilla-component-name="listbox-option"]',
      ),
    ).toHaveCount(0);
  });

  test('emits emptyTortillaTransferChange with the target values on move, not the internal listbox events', async ({
    page,
  }) => {
    await setContent(page, `<empty-tortilla-transfer>${THREE_ITEMS}</empty-tortilla-transfer>`);
    const getEvents = await spyOnEvent(page, 'emptyTortillaTransferChange');
    const listboxEvents = await spyOnEvent(page, 'emptyTortillaListboxChange');
    await page
      .locator('[data-part="source-pane"] [data-empty-tortilla-component-name="listbox-option"]')
      .filter({ hasText: 'Bob' })
      .click();
    await page.locator('[data-part="move-to-target"]').click();
    const events = await getEvents();
    expect(events).toEqual([['bob']]);
    expect(await listboxEvents()).toEqual([]);
  });

  test('disabled: move buttons and both listboxes are disabled', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-transfer disabled>${THREE_ITEMS}</empty-tortilla-transfer>`,
    );
    await expect(page.locator('[data-part="move-to-target"]')).toBeDisabled();
    await expect(page.locator('[data-part="move-to-source"]')).toBeDisabled();
    await expect(page.locator('empty-tortilla-listbox')).toHaveCount(2);
    for (const lb of await page.locator('empty-tortilla-listbox').all()) {
      await expect(lb).toHaveAttribute('disabled', '');
    }
  });

  test('Tab into the source pane puts the cursor on the first item; Space checks it', async ({
    page,
  }) => {
    await setContent(page, `<empty-tortilla-transfer>${THREE_ITEMS}</empty-tortilla-transfer>`);
    const sourceList = page.locator('[data-part="source-pane"] [role="listbox"]');
    await page.keyboard.press('Tab');
    await expect(sourceList).toBeFocused();
    const alice = page
      .locator('[data-part="source-pane"] [data-empty-tortilla-component-name="listbox-option"]')
      .first();
    await expect(sourceList).toHaveAttribute(
      'aria-activedescendant',
      (await alice.getAttribute('id'))!,
    );
    await page.keyboard.press(' ');
    await expect(alice).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('[data-part="move-to-target"]')).toBeEnabled();
  });

  test('a click on a lower item of a scrolled source pane checks it and keeps the scroll', async ({
    page,
  }) => {
    const many = Array.from(
      { length: 30 },
      (_, i) =>
        `<empty-tortilla-listbox-option value="p${i}" label="Person ${i}"></empty-tortilla-listbox-option>`,
    ).join('');
    await setContent(
      page,
      `<style>[data-part="source-pane"] [role=listbox]{display:block;max-height:120px;overflow:auto}</style>
      <empty-tortilla-transfer>${many}</empty-tortilla-transfer>`,
    );
    const sourceList = page.locator('[data-part="source-pane"] [role="listbox"]');
    await sourceList.evaluate((el) => (el.scrollTop = el.scrollHeight));
    const before = await sourceList.evaluate((el) => el.scrollTop);
    expect(before).toBeGreaterThan(0);
    const item = page
      .locator('[data-part="source-pane"] [data-empty-tortilla-component-name="listbox-option"]')
      .nth(27);
    await item.click();
    expect(await sourceList.evaluate((el) => el.scrollTop)).toBe(before);
    await expect(item).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('[data-part="source-pane"] [aria-selected="true"]')).toHaveCount(1);
  });

  test('axe audit passes', async ({ page }) => {
    await setContent(page, `<empty-tortilla-transfer>${THREE_ITEMS}</empty-tortilla-transfer>`);
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes with an item moved to the target pane', async ({ page }) => {
    await setContent(page, `<empty-tortilla-transfer>${THREE_ITEMS}</empty-tortilla-transfer>`);
    await page
      .locator('[data-part="source-pane"] [data-empty-tortilla-component-name="listbox-option"]')
      .filter({ hasText: 'Bob' })
      .click();
    await page.locator('[data-part="move-to-target"]').click();
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test.describe('drag to move (opt-in)', () => {
    test('items are not draggable when dragToMove is unset', async ({ page }) => {
      await setContent(page, `<empty-tortilla-transfer>${THREE_ITEMS}</empty-tortilla-transfer>`);
      // `draggable` is set on the outer empty-tortilla-listbox-option custom element, not on
      // its own rendered inner <li> — check the tag that actually carries the attribute.
      const bobOption = page.locator('empty-tortilla-listbox-option').filter({ hasText: 'Bob' });
      await expect(bobOption).toHaveJSProperty('draggable', false);
    });

    test('dragging an item from source onto the target pane moves it there', async ({ page }) => {
      await setContent(
        page,
        `<empty-tortilla-transfer drag-to-move>${THREE_ITEMS}</empty-tortilla-transfer>`,
      );
      const bobOption = page.locator('empty-tortilla-listbox-option').filter({ hasText: 'Bob' });
      await expect(bobOption).toHaveJSProperty('draggable', true);

      const bob = page
        .locator('[data-part="source-pane"] [data-empty-tortilla-component-name="listbox-option"]')
        .filter({ hasText: 'Bob' });

      await bob.dragTo(page.locator('[data-part="target-pane"]'));

      await expect(
        page.locator(
          '[data-part="target-pane"] [data-empty-tortilla-component-name="listbox-option"]',
        ),
      ).toHaveCount(1);
      await expect(
        page.locator(
          '[data-part="target-pane"] [data-empty-tortilla-component-name="listbox-option"]',
        ),
      ).toHaveText('Bob');
      await expect(
        page.locator(
          '[data-part="source-pane"] [data-empty-tortilla-component-name="listbox-option"]',
        ),
      ).toHaveCount(2);
    });

    test('dragging an item back from target to source moves it back', async ({ page }) => {
      await setContent(
        page,
        `<empty-tortilla-transfer drag-to-move>${THREE_ITEMS}</empty-tortilla-transfer>`,
      );
      const bobInSource = page
        .locator('[data-part="source-pane"] [data-empty-tortilla-component-name="listbox-option"]')
        .filter({ hasText: 'Bob' });
      await bobInSource.dragTo(page.locator('[data-part="target-pane"]'));
      await expect(
        page.locator(
          '[data-part="target-pane"] [data-empty-tortilla-component-name="listbox-option"]',
        ),
      ).toHaveCount(1);

      const bobInTarget = page.locator(
        '[data-part="target-pane"] [data-empty-tortilla-component-name="listbox-option"]',
      );
      await bobInTarget.dragTo(page.locator('[data-part="source-pane"]'));

      await expect(
        page.locator(
          '[data-part="target-pane"] [data-empty-tortilla-component-name="listbox-option"]',
        ),
      ).toHaveCount(0);
      await expect(
        page.locator(
          '[data-part="source-pane"] [data-empty-tortilla-component-name="listbox-option"]',
        ),
      ).toHaveCount(3);
    });

    test('emits emptyTortillaTransferChange with the target values when moved by drag', async ({
      page,
    }) => {
      await setContent(
        page,
        `<empty-tortilla-transfer drag-to-move>${THREE_ITEMS}</empty-tortilla-transfer>`,
      );
      const getEvents = await spyOnEvent(page, 'emptyTortillaTransferChange');
      const bob = page
        .locator('[data-part="source-pane"] [data-empty-tortilla-component-name="listbox-option"]')
        .filter({ hasText: 'Bob' });
      await bob.dragTo(page.locator('[data-part="target-pane"]'));
      const events = await getEvents();
      expect(events).toEqual([['bob']]);
    });

    test('a disabled item is not draggable', async ({ page }) => {
      await setContent(
        page,
        `<empty-tortilla-transfer drag-to-move>
          <empty-tortilla-listbox-option value="alice" label="Alice" disabled></empty-tortilla-listbox-option>
          <empty-tortilla-listbox-option value="bob" label="Bob"></empty-tortilla-listbox-option>
        </empty-tortilla-transfer>`,
      );
      const aliceOption = page
        .locator('empty-tortilla-listbox-option')
        .filter({ hasText: 'Alice' });
      await expect(aliceOption).toHaveJSProperty('draggable', false);
    });

    test('checking one item and dragging a different item preserves the checked item', async ({
      page,
    }) => {
      await setContent(
        page,
        `<empty-tortilla-transfer drag-to-move>${THREE_ITEMS}</empty-tortilla-transfer>`,
      );
      await page
        .locator('[data-part="source-pane"] [data-empty-tortilla-component-name="listbox-option"]')
        .filter({ hasText: 'Alice' })
        .click();
      await expect(page.locator('[data-part="move-to-target"]')).toBeEnabled();

      const bob = page
        .locator('[data-part="source-pane"] [data-empty-tortilla-component-name="listbox-option"]')
        .filter({ hasText: 'Bob' });
      await bob.dragTo(page.locator('[data-part="target-pane"]'));

      // Alice's own checked state must survive Bob's unrelated drag-move.
      await expect(page.locator('[data-part="move-to-target"]')).toBeEnabled();
    });

    test.describe('several checked items', () => {
      const PEOPLE = ['Alice', 'Bob', 'Carol', 'Dave', 'Erin']
        .map(
          (name) =>
            `<empty-tortilla-listbox-option value="${name.toLowerCase()}" label="${name}"></empty-tortilla-listbox-option>`,
        )
        .join('');
      const inPane = (page: import('@playwright/test').Page, pane: string, name: string) =>
        page.locator(`[data-part="${pane}-pane"] [role="option"]`, { hasText: name });
      const valueOf = (page: import('@playwright/test').Page) =>
        page.locator('#t').evaluate((el) => (el as any).value as string[]);

      /** Records the part and text of every drag image the page sets. */
      const recordDragImages = (page: import('@playwright/test').Page) =>
        page.evaluate(() => {
          const w = window as any;
          w.__dragImages = [];
          const original = DataTransfer.prototype.setDragImage;
          DataTransfer.prototype.setDragImage = function (el: Element, x: number, y: number) {
            w.__dragImages.push({ part: el.getAttribute('data-part'), text: el.textContent });
            return original.call(this, el, x, y);
          };
        });
      const dragImages = (page: import('@playwright/test').Page) =>
        page.evaluate(() => (window as any).__dragImages as Array<{ part: string; text: string }>);

      /** Presses on `from`, moves onto `to`, and checks what the drag says before letting go. */
      const dragWithPointer = async (
        page: import('@playwright/test').Page,
        from: import('@playwright/test').Locator,
        to: import('@playwright/test').Locator,
        during: () => Promise<void>,
      ) => {
        await from.hover();
        await page.mouse.down();
        // The first move starts the drag; the second lands over the target.
        await to.hover({ position: { x: 10, y: 10 } });
        await to.hover({ position: { x: 12, y: 12 } });
        await during();
        await page.mouse.up();
      };

      test('dragging one checked item takes every checked item across, in order, both ways', async ({
        page,
      }) => {
        await setContent(
          page,
          `<empty-tortilla-transfer id="t" drag-to-move orderable-target>${PEOPLE}</empty-tortilla-transfer>`,
        );
        await page.locator('#t').evaluate((el) => ((el as any).value = ['erin']));
        await recordDragImages(page);
        const getEvents = await spyOnEvent(page, 'emptyTortillaTransferChange');
        const status = page.locator('[data-part="status"]');
        const targetPane = page.locator('[data-part="target-pane"]');

        // Checked out of order, and not next to each other: the pane's order is what moves.
        for (const name of ['Dave', 'Alice', 'Carol']) await inPane(page, 'source', name).click();
        await expect(page.locator('[data-part="source-pane"] [aria-selected="true"]')).toHaveCount(
          3,
        );
        await dragWithPointer(page, inPane(page, 'source', 'Carol'), targetPane, async () => {
          await expect(status).toHaveText('3 items');
          await expect(targetPane).toHaveAttribute('data-drag-over', 'true');
        });

        await expect.poll(() => valueOf(page)).toEqual(['erin', 'alice', 'carol', 'dave']);
        await expect(status).toHaveText('3 moved to Selected');
        await expect(page.locator('[data-part="source-pane"] [role="option"]')).toHaveText(['Bob']);
        expect(await getEvents()).toEqual([['erin', 'alice', 'carol', 'dave']]);
        expect(await dragImages(page)).toEqual([{ part: 'drag-preview', text: '3 items' }]);
        // Nothing left checked behind: the move button has nothing to move.
        await expect(page.locator('[data-part="move-to-target"]')).toHaveAttribute(
          'aria-disabled',
          'true',
        );

        // And back: two checked target items, dragged by one of them.
        await inPane(page, 'target', 'Erin').click();
        await inPane(page, 'target', 'Carol').click();
        await expect(page.locator('[data-part="target-pane"] [aria-selected="true"]')).toHaveCount(
          2,
        );
        await dragWithPointer(
          page,
          inPane(page, 'target', 'Erin'),
          page.locator('[data-part="source-pane"]'),
          async () => {
            await expect(status).toHaveText('2 items');
          },
        );
        await expect.poll(() => valueOf(page)).toEqual(['alice', 'dave']);
        await expect(status).toHaveText('2 moved to Available');
        expect((await dragImages(page)).at(-1)).toEqual({ part: 'drag-preview', text: '2 items' });
      });

      test('a drag of an unchecked item moves it alone; the checked ones stay checked, in place', async ({
        page,
      }) => {
        await setContent(
          page,
          `<empty-tortilla-transfer id="t" drag-to-move>${PEOPLE}</empty-tortilla-transfer>`,
        );
        await recordDragImages(page);
        await inPane(page, 'source', 'Carol').click();
        await inPane(page, 'source', 'Erin').click();
        await dragWithPointer(
          page,
          inPane(page, 'source', 'Alice'),
          page.locator('[data-part="target-pane"]'),
          async () => {
            await expect(page.locator('[data-part="status"]')).toHaveText('1 item');
          },
        );
        await expect.poll(() => valueOf(page)).toEqual(['alice']);
        // The browser's own picture of the row: no preview for one item.
        expect(await dragImages(page)).toEqual([]);
        // The rows below Alice moved up a place; the highlight followed Carol and Erin.
        await expect(page.locator('[data-part="source-pane"] [role="option"]')).toHaveText([
          'Bob',
          'Carol',
          'Dave',
          'Erin',
        ]);
        await expect(page.locator('[data-part="source-pane"] [aria-selected="true"]')).toHaveText([
          'Carol',
          'Erin',
        ]);
      });

      test('a drag inside an orderable target moves the checked items as a block', async ({
        page,
      }) => {
        await setContent(
          page,
          `<empty-tortilla-transfer id="t" drag-to-move orderable-target>${PEOPLE}</empty-tortilla-transfer>`,
        );
        await page
          .locator('#t')
          .evaluate((el) => ((el as any).value = ['alice', 'bob', 'carol', 'dave']));
        await recordDragImages(page);
        const status = page.locator('[data-part="status"]');
        await inPane(page, 'target', 'Alice').click();
        await inPane(page, 'target', 'Carol').click();
        await expect(page.locator('[data-part="target-pane"] [aria-selected="true"]')).toHaveCount(
          2,
        );
        // Carol (with Alice) onto Dave: the block lands before Dave, Alice still ahead of Carol.
        await dragWithPointer(
          page,
          inPane(page, 'target', 'Carol'),
          inPane(page, 'target', 'Dave'),
          async () => {
            await expect(status).toHaveText('2 items');
            await expect(
              page.locator(
                '[data-part="target-pane"] empty-tortilla-listbox-option[data-drag-over]',
              ),
            ).toHaveText('Dave');
          },
        );
        await expect.poll(() => valueOf(page)).toEqual(['bob', 'alice', 'carol', 'dave']);
        await expect(status).toHaveText('2 items moved');
        expect(await dragImages(page)).toEqual([{ part: 'drag-preview', text: '2 items' }]);
        // The moved items stay the highlighted ones.
        await expect(page.locator('[data-part="target-pane"] [aria-selected="true"]')).toHaveText([
          'Alice',
          'Carol',
        ]);
      });
    });

    test('axe audit passes with dragToMove enabled', async ({ page }) => {
      await setContent(
        page,
        `<empty-tortilla-transfer drag-to-move>${THREE_ITEMS}</empty-tortilla-transfer>`,
      );
      const results = await runAxe(page);
      expect(results.violations).toEqual([]);
    });
  });
});

test.describe('empty-tortilla-transfer — orderable target', () => {
  test('the move buttons are a full keyboard path, and the move is announced', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-transfer orderable-target id="t">
         <empty-tortilla-listbox-option value="a" label="Alice"></empty-tortilla-listbox-option>
         <empty-tortilla-listbox-option value="b" label="Bob"></empty-tortilla-listbox-option>
         <empty-tortilla-listbox-option value="c" label="Carol"></empty-tortilla-listbox-option>
       </empty-tortilla-transfer>`,
    );
    await page.locator('#t').evaluate((el) => ((el as any).value = ['a', 'b', 'c']));
    // Check Carol in the target pane with the keyboard, then move it up.
    // `value` is set as a property by transfer's JSX, not an attribute — locate by name.
    const carol = page.locator('[data-part="target-pane"] [role="option"]', { hasText: 'Carol' });
    await carol.click();
    // The check reaches transfer through the listbox's change event and a re-render; the
    // button is disabled until then, and a disabled button cannot take focus.
    await expect(page.locator('[data-part="move-up"]')).toBeEnabled();
    await page.locator('[data-part="move-up"]').focus();
    await expect(page.locator('[data-part="move-up"]')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-part="status"]')).toHaveText('Carol moved to position 2 of 3');
    const order = await page.evaluate(() =>
      Array.from(
        document.querySelectorAll('[data-part="target-pane"] empty-tortilla-listbox-option'),
      ).map((el) => (el as any).value),
    );
    expect(order).toEqual(['a', 'c', 'b']);
  });

  test('a drag inside an orderable target pane reorders in place', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-transfer orderable-target drag-to-move id="t">
         <empty-tortilla-listbox-option value="a" label="Alice"></empty-tortilla-listbox-option>
         <empty-tortilla-listbox-option value="b" label="Bob"></empty-tortilla-listbox-option>
         <empty-tortilla-listbox-option value="c" label="Carol"></empty-tortilla-listbox-option>
       </empty-tortilla-transfer>`,
    );
    await page.locator('#t').evaluate((el) => ((el as any).value = ['a', 'b', 'c']));
    const inTarget = (name: string) =>
      page.locator('[data-part="target-pane"] [role="option"]', { hasText: name });
    await expect(inTarget('Carol')).toBeVisible();
    await inTarget('Carol').dragTo(inTarget('Alice'));
    await expect(page.locator('[data-part="status"]')).toHaveText('Carol moved to position 1 of 3');
    // Firefox announces before the pane's re-render lands: poll the DOM rather than read it once.
    await expect
      .poll(() =>
        page.evaluate(() =>
          Array.from(
            document.querySelectorAll('[data-part="target-pane"] empty-tortilla-listbox-option'),
          ).map((el) => (el as any).value),
        ),
      )
      .toEqual(['c', 'a', 'b']);
    await expect(page.locator('[data-drag-over="true"]')).toHaveCount(0);
    // The moved item is the highlighted one afterwards — and only it.
    await expect(inTarget('Carol')).toHaveAttribute('aria-selected', 'true');
    await expect(
      page.locator('[data-part="target-pane"] [role="option"][aria-selected="true"]'),
    ).toHaveCount(1);
  });

  test('select-all shows mixed, then moves the pane with the move button; move-all moves back', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-transfer select-all move-all>${THREE_ITEMS}</empty-tortilla-transfer>`,
    );
    const sourceAll = page.getByRole('checkbox', { name: 'Select all in Available' });
    await page.getByRole('option', { name: 'Alice' }).click();
    await expect(sourceAll).toHaveJSProperty('indeterminate', true);
    await sourceAll.click();
    await expect(sourceAll).toBeChecked();
    await page.getByRole('button', { name: 'Move to Selected' }).click();
    await expect(page.locator('[data-part="target-pane"] [role="option"]')).toHaveCount(3);
    await page.getByRole('button', { name: 'Move all to Available' }).click();
    await expect(page.locator('[data-part="source-pane"] [role="option"]')).toHaveCount(3);
  });

  test.describe('defaultValue, focus, announcements, select-all, RTL', () => {
    const options = (page: import('@playwright/test').Page, pane: string) =>
      page.locator(`[data-part="${pane}-pane"] [role="option"]`);

    test('defaultValue puts its items in the target pane', async ({ page }) => {
      await setContent(page, `<main id="host"></main>`);
      await page.evaluate((items) => {
        const el = document.createElement('empty-tortilla-transfer') as any;
        el.defaultValue = ['bob'];
        el.innerHTML = items;
        document.getElementById('host')!.appendChild(el);
      }, THREE_ITEMS);
      await expect(options(page, 'target')).toHaveText(['Bob']);
      await expect(options(page, 'source')).toHaveCount(2);
      expect(await page.locator('empty-tortilla-transfer').evaluate((el: any) => el.value)).toEqual(
        ['bob'],
      );
    });

    test('a move button keeps focus after its own move, inert and announced', async ({ page }) => {
      await setContent(
        page,
        `<empty-tortilla-transfer move-all>${THREE_ITEMS}</empty-tortilla-transfer>`,
      );
      await options(page, 'source').filter({ hasText: 'Alice' }).click();
      const move = page.locator('[data-part="move-to-target"]');
      await expect(move).not.toHaveAttribute('aria-disabled', 'true');
      await move.focus();
      await page.keyboard.press('Enter');
      await expect(options(page, 'target')).toHaveText(['Alice']);
      await expect(move).toBeFocused();
      await expect(move).toHaveAttribute('aria-disabled', 'true');
      await expect(page.locator('[data-part="status"]')).toHaveText('1 moved to Selected');
      const changes = await spyOnEvent(page, 'emptyTortillaTransferChange');
      await page.keyboard.press('Enter');
      expect(await changes()).toEqual([]);

      const all = page.locator('[data-part="move-all-to-target"]');
      await all.focus();
      await page.keyboard.press('Enter');
      await expect(options(page, 'target')).toHaveCount(3);
      await expect(all).toBeFocused();
      await expect(all).toHaveAttribute('aria-disabled', 'true');
      await expect(page.locator('[data-part="status"]')).toHaveText('2 moved to Selected');
    });

    test('Tab into a pane puts the cursor on the first option; Space checks it', async ({
      page,
    }) => {
      await setContent(
        page,
        `<button id="before">before</button><empty-tortilla-transfer>${THREE_ITEMS}</empty-tortilla-transfer>`,
      );
      await page.locator('#before').focus();
      await page.keyboard.press('Tab');
      const listbox = page.locator('[data-part="source-pane"] [role="listbox"]');
      await expect(listbox).toBeFocused();
      await expect(listbox).toHaveAttribute('aria-activedescendant', /.+/);
      const move = page.locator('[data-part="move-to-target"]');
      await expect(move).toHaveAttribute('aria-disabled', 'true');
      await page.keyboard.press('Space');
      await expect(options(page, 'source').first()).toHaveAttribute('aria-selected', 'true');
      await expect(move).not.toHaveAttribute('aria-disabled', 'true');
    });

    test('select-all is a composed checkbox; its own change never reaches the host', async ({
      page,
    }) => {
      await setContent(
        page,
        `<empty-tortilla-transfer select-all>${THREE_ITEMS}</empty-tortilla-transfer>`,
      );
      const changes = await spyOnEvent(page, 'emptyTortillaTransferChange');
      const checkboxChanges = await spyOnEvent(page, 'emptyTortillaCheckboxChange');
      const sourceAll = page.getByRole('checkbox', { name: 'Select all in Available' });
      await sourceAll.click();
      await expect(options(page, 'source').and(page.locator('[aria-selected="true"]'))).toHaveCount(
        3,
      );
      const wrapper = page.locator('[data-part="select-all"][data-pane="source"]');
      await expect(wrapper.locator('[data-empty-tortilla-component-name="checkbox"]')).toHaveCount(
        1,
      );
      await expect(wrapper).toHaveAttribute('data-state', 'checked');
      await sourceAll.click();
      await expect(wrapper).toHaveAttribute('data-state', 'unchecked');
      expect(await changes()).toEqual([]);
      expect(await checkboxChanges()).toEqual([]);
    });

    test('a form reset never checks a pane through its select-all checkbox', async ({ page }) => {
      await setContent(
        page,
        `<form><empty-tortilla-transfer select-all>${THREE_ITEMS}</empty-tortilla-transfer></form>`,
      );
      const checkedIn = (pane: string) =>
        options(page, pane).and(page.locator('[aria-selected="true"]'));
      const sourceAll = page.locator('[data-part="select-all"][data-pane="source"]');
      const reset = () => page.locator('form').evaluate((f: HTMLFormElement) => f.reset());

      // Nothing checked: the reset leaves both panes unchecked.
      await reset();
      await expect(checkedIn('source')).toHaveCount(0);
      await expect(checkedIn('target')).toHaveCount(0);
      await expect(sourceAll).toHaveAttribute('data-state', 'unchecked');

      // Some checked (indeterminate): the reset clears them, in step with the checkbox it resets.
      await options(page, 'source').filter({ hasText: 'Alice' }).click();
      await expect(sourceAll).toHaveAttribute('data-state', 'indeterminate');
      await reset();
      await expect(checkedIn('source')).toHaveCount(0);
      await expect(sourceAll).toHaveAttribute('data-state', 'unchecked');
      await expect(page.locator('[data-part="move-to-target"]')).toHaveAttribute(
        'aria-disabled',
        'true',
      );
    });

    test('under RTL the move glyphs point at their destination pane', async ({ page }) => {
      await setContent(
        page,
        `<div dir="rtl"><empty-tortilla-transfer move-all>${THREE_ITEMS}</empty-tortilla-transfer></div>`,
      );
      await expect(page.locator('[data-part="move-to-target"]')).toHaveText('←');
      await expect(page.locator('[data-part="move-to-source"]')).toHaveText('→');
      await expect(page.locator('[data-part="move-all-to-target"]')).toHaveText('⇇');
      await expect(page.locator('[data-part="move-all-to-source"]')).toHaveText('⇉');
    });
  });
});
