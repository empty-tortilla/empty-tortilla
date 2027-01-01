import { test, expect, type Page } from '../../../e2e-fixtures';
import { setContent, runAxe, spyOnEvent, moveElement } from '../../../e2e-utils';

/**
 * Browser-level behaviour for `empty-tortilla-reorder` — what mock-doc cannot do: keep focus on
 * a handle whose element was just moved in the DOM, and a real pointer drag with capture.
 *
 * The keyboard model, announcements and `manual` are covered in `reorder.spec.ts`.
 */
const LIST = `
  <empty-tortilla-reorder aria-label="Fruit">
    <empty-tortilla-reorder-item value="a" label="Apples"></empty-tortilla-reorder-item>
    <empty-tortilla-reorder-item value="b" label="Bananas"></empty-tortilla-reorder-item>
    <empty-tortilla-reorder-item value="c" label="Cherries"></empty-tortilla-reorder-item>
  </empty-tortilla-reorder>`;

const order = (page: Page) =>
  page.evaluate(() =>
    Array.from(document.querySelectorAll('empty-tortilla-reorder-item')).map(
      (el) => (el as HTMLElement & { value: string }).value,
    ),
  );
const handle = (page: Page, value: string) =>
  page.locator(`empty-tortilla-reorder-item[value="${value}"] [data-part="handle"]`);

test.describe('empty-tortilla-reorder', () => {
  test('each handle is described by the arrow keys of its axis, in the browser', async ({
    page,
  }) => {
    await setContent(page, LIST);
    await expect(handle(page, 'b')).toHaveAccessibleName('Reorder Bananas');
    await expect(handle(page, 'b')).toHaveAccessibleDescription(
      'Use the up and down arrow keys to move it',
    );
    // The description is hidden text: never read as part of the list.
    await expect(page.locator('[data-part="handle-hint"]').first()).toBeHidden();
    await page
      .locator('empty-tortilla-reorder')
      .evaluate((el) => ((el as HTMLElement & { orientation: string }).orientation = 'horizontal'));
    await expect(handle(page, 'b')).toHaveAccessibleDescription(
      'Use the left and right arrow keys to move it',
    );
    // A moved item keeps a description of its own.
    await handle(page, 'b').focus();
    await page.keyboard.press('ArrowRight');
    await expect(handle(page, 'b')).toBeFocused();
    await expect(handle(page, 'b')).toHaveAccessibleDescription(
      'Use the left and right arrow keys to move it',
    );
  });

  test('the handle keeps focus across a keyboard move, so the key can be pressed again', async ({
    page,
  }) => {
    await setContent(page, LIST);
    await handle(page, 'a').focus();
    await expect(handle(page, 'a')).toBeFocused();
    await page.keyboard.press('ArrowDown');
    expect(await order(page)).toEqual(['b', 'a', 'c']);
    // Moving the element drops focus; the component restores it after the render.
    await expect(handle(page, 'a')).toBeFocused();
    await page.keyboard.press('ArrowDown');
    expect(await order(page)).toEqual(['b', 'c', 'a']);
    await expect(page.locator('[data-part="status"]')).toHaveText(
      'Apples moved to position 3 of 3',
    );
  });

  test('a pointer drag moves the item onto the one it is dropped on', async ({ page }) => {
    await setContent(page, LIST);
    const events = await spyOnEvent(page, 'emptyTortillaReorderChange');
    const from = await handle(page, 'a').boundingBox();
    const to = await page.locator('empty-tortilla-reorder-item[value="c"]').boundingBox();
    await page.mouse.move(from!.x + from!.width / 2, from!.y + from!.height / 2);
    await page.mouse.down();
    await page.mouse.move(to!.x + to!.width / 2, to!.y + to!.height / 2, { steps: 8 });
    // While over it, both ends of the drag are published for styling.
    await expect(
      page.locator('empty-tortilla-reorder-item[value="a"] [role="listitem"]'),
    ).toHaveAttribute('data-state', 'dragging');
    await expect(
      page.locator('empty-tortilla-reorder-item[value="c"] [role="listitem"]'),
    ).toHaveAttribute('data-state', 'drag-over');
    await page.mouse.up();
    expect(await order(page)).toEqual(['b', 'c', 'a']);
    const details = (await events()) as Array<{ order: string[]; from: number; to: number }>;
    expect(details).toHaveLength(1);
    expect(details[0]).toMatchObject({ from: 0, to: 2, order: ['b', 'c', 'a'] });
    // The states are cleared once the drag ends.
    await expect(page.locator('[data-state="dragging"], [data-state="drag-over"]')).toHaveCount(0);
  });

  test('a drag released where it started changes nothing', async ({ page }) => {
    await setContent(page, LIST);
    const events = await spyOnEvent(page, 'emptyTortillaReorderChange');
    const from = await handle(page, 'b').boundingBox();
    await page.mouse.move(from!.x + 2, from!.y + 2);
    await page.mouse.down();
    await page.mouse.move(from!.x + 4, from!.y + 3);
    await page.mouse.up();
    expect(await order(page)).toEqual(['a', 'b', 'c']);
    expect(await events()).toHaveLength(0);
  });

  test('dragToReorder off leaves the keyboard path alone', async ({ page }) => {
    await setContent(
      page,
      LIST.replace('<empty-tortilla-reorder ', '<empty-tortilla-reorder drag-to-reorder="false" '),
    );
    const from = await handle(page, 'a').boundingBox();
    const to = await page.locator('empty-tortilla-reorder-item[value="c"]').boundingBox();
    await page.mouse.move(from!.x + 2, from!.y + 2);
    await page.mouse.down();
    await page.mouse.move(to!.x + 2, to!.y + 2, { steps: 4 });
    await page.mouse.up();
    expect(await order(page)).toEqual(['a', 'b', 'c']);
    await handle(page, 'a').focus();
    await page.keyboard.press('End');
    expect(await order(page)).toEqual(['b', 'c', 'a']);
  });

  test('passes axe', async ({ page }) => {
    await setContent(page, LIST);
    expect((await runAxe(page)).violations).toEqual([]);
  });

  test.describe('between lists (group)', () => {
    const TWO = `
      <style>
        .lists { display: flex; gap: 40px; }
        empty-tortilla-reorder { display: block; width: 160px; }
        [data-part="list"] { min-height: 120px; padding: 8px; border: 1px solid #cbd5e1; }
        empty-tortilla-reorder-item { display: block; padding: 8px; }
      </style>
      <div class="lists">
        <empty-tortilla-reorder group="g" aria-label="Todo">
          <empty-tortilla-reorder-item value="a" label="Apples"></empty-tortilla-reorder-item>
          <empty-tortilla-reorder-item value="b" label="Bananas"></empty-tortilla-reorder-item>
        </empty-tortilla-reorder>
        <empty-tortilla-reorder group="g" aria-label="Done">
          <empty-tortilla-reorder-item value="c" label="Cherries"></empty-tortilla-reorder-item>
        </empty-tortilla-reorder>
      </div>`;
    const orderIn = (page: Page, label: string) =>
      page.evaluate(
        (l) =>
          Array.from(
            document
              .querySelector(`empty-tortilla-reorder:has([data-part="list"][aria-label="${l}"])`)!
              .querySelectorAll('empty-tortilla-reorder-item'),
          ).map((el) => (el as HTMLElement & { value: string }).value),
        label,
      );

    test('a pointer drag drops an item into the other list, on an item or at its end', async ({
      page,
    }) => {
      await setContent(page, TWO);
      const grip = page.locator('empty-tortilla-reorder-item[value="a"] [data-part="handle"]');
      const target = page.locator('empty-tortilla-reorder-item[value="c"]');
      const g = (await grip.boundingBox())!;
      const t = (await target.boundingBox())!;
      await page.mouse.move(g.x + g.width / 2, g.y + g.height / 2);
      await page.mouse.down();
      await page.mouse.move(t.x + t.width / 2, t.y + t.height / 2, { steps: 6 });
      await expect(
        page.locator('empty-tortilla-reorder:has([data-part="list"][aria-label="Done"])'),
      ).toHaveAttribute('data-drag-over', 'true');
      await page.mouse.up();
      expect(await orderIn(page, 'Todo')).toEqual(['b']);
      expect(await orderIn(page, 'Done')).toEqual(['a', 'c']);
      await expect(
        page.locator(
          'empty-tortilla-reorder:has([data-part="list"][aria-label="Done"]) [data-part="status"]',
        ),
      ).toHaveText('Apples moved to Done, position 1 of 2');
      // Onto the empty space of the list: appended.
      const grip2 = page.locator('empty-tortilla-reorder-item[value="b"] [data-part="handle"]');
      const list = page.locator(
        'empty-tortilla-reorder:has([data-part="list"][aria-label="Done"]) [data-part="list"]',
      );
      const g2 = (await grip2.boundingBox())!;
      const l = (await list.boundingBox())!;
      await page.mouse.move(g2.x + g2.width / 2, g2.y + g2.height / 2);
      await page.mouse.down();
      await page.mouse.move(l.x + l.width / 2, l.y + l.height - 10, { steps: 6 });
      await page.mouse.up();
      expect(await orderIn(page, 'Done')).toEqual(['a', 'c', 'b']);
    });

    test('a drag that wanders inside its own list still targets the other list once the pointer is over it', async ({
      page,
    }) => {
      await setContent(page, TWO);
      const grip = page.locator('empty-tortilla-reorder-item[value="a"] [data-part="handle"]');
      const bananas = page.locator(
        'empty-tortilla-reorder-item[value="b"] [data-empty-tortilla-component-name="reorder-item"]',
      );
      const done = page.locator(
        'empty-tortilla-reorder:has([data-part="list"][aria-label="Done"])',
      );
      const g = (await grip.boundingBox())!;
      const b = (await bananas.boundingBox())!;
      await page.mouse.move(g.x + g.width / 2, g.y + g.height / 2);
      await page.mouse.down();
      // Down over Bananas inside Todo first: it is the target there.
      await page.mouse.move(g.x + g.width / 2, b.y + b.height / 2, { steps: 4 });
      await expect(bananas).toHaveAttribute('data-state', 'drag-over');
      await expect(done).not.toHaveAttribute('data-drag-over', 'true');
      // Then sideways into Done at the same height: Done takes over, Todo's indicator clears.
      const d = (await done.locator('[data-part="list"]').boundingBox())!;
      await page.mouse.move(d.x + d.width / 2, b.y + b.height / 2, { steps: 6 });
      await expect(done).toHaveAttribute('data-drag-over', 'true');
      await expect(bananas).not.toHaveAttribute('data-state', 'drag-over');
      await page.mouse.up();
      await expect.poll(() => orderIn(page, 'Todo')).toEqual(['b']);
      await expect.poll(() => orderIn(page, 'Done')).toEqual(['c', 'a']);
      await expect(done).not.toHaveAttribute('data-drag-over', 'true');
    });

    test('RTL horizontal lists: a drop in the gap before an item lands before it', async ({
      page,
    }) => {
      await setContent(
        page,
        `<style>
          .rows { display: flex; flex-direction: column; gap: 40px; }
          [data-part="list"] { display: flex; gap: 24px; min-height: 40px; padding: 8px; border: 1px solid #cbd5e1; }
          empty-tortilla-reorder-item { display: block; width: 60px; padding: 8px; }
        </style>
        <div class="rows" dir="rtl">
          <empty-tortilla-reorder group="h" orientation="horizontal" aria-label="Todo">
            <empty-tortilla-reorder-item value="a" label="Apples"></empty-tortilla-reorder-item>
          </empty-tortilla-reorder>
          <empty-tortilla-reorder group="h" orientation="horizontal" aria-label="Done">
            <empty-tortilla-reorder-item value="x" label="Xigua"></empty-tortilla-reorder-item>
            <empty-tortilla-reorder-item value="y" label="Yuzu"></empty-tortilla-reorder-item>
          </empty-tortilla-reorder>
        </div>`,
      );
      const grip = page.locator('empty-tortilla-reorder-item[value="a"] [data-part="handle"]');
      const x = (await page.locator('empty-tortilla-reorder-item[value="x"]').boundingBox())!;
      const y = (await page.locator('empty-tortilla-reorder-item[value="y"]').boundingBox())!;
      // In RTL Xigua is to the right of Yuzu; the gap between them is before Yuzu.
      expect(x.x).toBeGreaterThan(y.x);
      const g = (await grip.boundingBox())!;
      await page.mouse.move(g.x + g.width / 2, g.y + g.height / 2);
      await page.mouse.down();
      await page.mouse.move((y.x + y.width + x.x) / 2, y.y + y.height / 2, { steps: 8 });
      await page.mouse.up();
      await expect.poll(() => orderIn(page, 'Done')).toEqual(['x', 'a', 'y']);
    });

    test('Ctrl + ArrowRight sends the focused item across, and focus follows it', async ({
      page,
    }) => {
      await setContent(page, TWO);
      await page.locator('empty-tortilla-reorder-item[value="b"] [data-part="handle"]').focus();
      await page.keyboard.press('Control+ArrowRight');
      expect(await orderIn(page, 'Done')).toEqual(['c', 'b']);
      await expect(
        page.locator(
          'empty-tortilla-reorder:has([data-part="list"][aria-label="Done"]) empty-tortilla-reorder-item[value="b"] [data-part="handle"]',
        ),
      ).toBeFocused();
      expect((await runAxe(page)).violations).toEqual([]);
    });
  });
});

test.describe('empty-tortilla-reorder items added after load and DOM moves', () => {
  const addItem = (page: Page, value: string, label: string) =>
    page.evaluate(
      ([v, l]) => {
        const it = document.createElement('empty-tortilla-reorder-item');
        it.setAttribute('value', v);
        it.setAttribute('label', l);
        document.querySelector('empty-tortilla-reorder')!.appendChild(it);
      },
      [value, label],
    );

  test('an item appended after load is adopted into the list and moves by keyboard', async ({
    page,
  }) => {
    await setContent(page, LIST);
    await addItem(page, 'd', 'Dates');
    await expect(handle(page, 'd')).toHaveAttribute('aria-label', 'Reorder Dates');
    expect(
      await page.evaluate(
        () =>
          !!document
            .querySelector('empty-tortilla-reorder-item[value="d"]')!
            .closest('[role="list"]'),
      ),
    ).toBe(true);
    await handle(page, 'd').focus();
    await page.keyboard.press('ArrowUp');
    expect(await order(page)).toEqual(['a', 'b', 'd', 'c']);
  });

  test('renaming an item re-labels its handle', async ({ page }) => {
    await setContent(page, LIST);
    await page.evaluate(() => {
      (document.querySelector('empty-tortilla-reorder-item[value="b"]') as any).label =
        'Blueberries';
    });
    await expect(handle(page, 'b')).toHaveAttribute('aria-label', 'Reorder Blueberries');
  });

  test('after the list is moved, an item added to it still gets its handle name', async ({
    page,
  }) => {
    await setContent(page, LIST);
    await moveElement(page, 'empty-tortilla-reorder');
    await addItem(page, 'z', 'Zulu');
    await expect(handle(page, 'z')).toHaveAttribute('aria-label', 'Reorder Zulu');
    await handle(page, 'z').focus();
    await page.keyboard.press('ArrowUp');
    expect(await order(page)).toEqual(['a', 'b', 'z', 'c']);
  });
});

test.describe('empty-tortilla-reorder focus and gesture edge cases', () => {
  test('a key press that moves nothing does not pull focus back on a later render', async ({
    page,
  }) => {
    await setContent(page, `${LIST}<button id="outside">Outside</button>`);
    await handle(page, 'a').focus();
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('Home');
    expect(await order(page)).toEqual(['a', 'b', 'c']);
    await page.locator('#outside').focus();
    await page.evaluate(() =>
      (document.querySelector('empty-tortilla-reorder') as any).move('c', 0),
    );
    await expect.poll(() => order(page)).toEqual(['c', 'a', 'b']);
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r(null))));
    await expect(page.locator('#outside')).toBeFocused();
  });

  /** Dispatches a synthetic pointer sequence on a handle (the drag listens on the handle). */
  const gesture = (page: Page, steps: Array<[string, string, number, number?]>) =>
    page.evaluate((list) => {
      for (const [type, value, pointerId, overValue] of list) {
        const h = document.querySelector(
          `empty-tortilla-reorder-item[value="${value}"] [data-part="handle"]`,
        )!;
        const over = overValue
          ? document.querySelector(`empty-tortilla-reorder-item[value="${overValue}"]`)!
          : h;
        const r = over.getBoundingClientRect();
        h.dispatchEvent(
          new PointerEvent(type, {
            bubbles: true,
            cancelable: true,
            composed: true,
            pointerId,
            pointerType: 'touch',
            isPrimary: pointerId === 1 || pointerId === 11,
            button: type === 'pointermove' ? -1 : 0,
            buttons: type === 'pointerup' || type === 'pointercancel' ? 0 : 1,
            clientX: r.left + r.width / 2,
            clientY: r.top + r.height / 2,
          }),
        );
      }
    }, steps as any);

  test('@mobile a cancelled touch drag is abandoned: nothing moves and no state is left', async ({
    page,
  }) => {
    await setContent(page, LIST);
    const events = await spyOnEvent(page, 'emptyTortillaReorderChange');
    await gesture(page, [
      ['pointerdown', 'a', 11],
      ['pointermove', 'a', 11, 'c' as any],
    ] as any);
    await expect(
      page.locator('empty-tortilla-reorder-item[value="c"] [role="listitem"]'),
    ).toHaveAttribute('data-state', 'drag-over');
    await gesture(page, [['pointercancel', 'a', 11, 'c' as any]] as any);
    expect(await order(page)).toEqual(['a', 'b', 'c']);
    expect(await events()).toHaveLength(0);
    await expect(page.locator('[data-state="dragging"], [data-state="drag-over"]')).toHaveCount(0);
  });

  test('@mobile a touch drag held at the edge of a scrolling box scrolls it, so a far item can be reached', async ({
    page,
  }) => {
    const items = 'abcdefghijkl'
      .split('')
      .map(
        (v) =>
          `<empty-tortilla-reorder-item value="${v}" label="Item ${v}"><span style="display:block;height:40px">Item ${v}</span></empty-tortilla-reorder-item>`,
      )
      .join('');
    await setContent(
      page,
      `<div id="box" style="height:160px;overflow:auto"><empty-tortilla-reorder aria-label="Long">${items}</empty-tortilla-reorder></div>`,
    );
    /** A touch on handle "a" (the drag's capture target), at the centre of `at` or the box's bottom edge. */
    const touch = (type: string, at: 'a' | 'l' | 'edge') =>
      page.evaluate(
        ([type, at]) => {
          const h = document.querySelector(
            'empty-tortilla-reorder-item[value="a"] [data-part="handle"]',
          )!;
          const box = document.getElementById('box')!.getBoundingClientRect();
          const r =
            at === 'edge'
              ? null
              : document
                  .querySelector(`empty-tortilla-reorder-item[value="${at}"]`)!
                  .getBoundingClientRect();
          h.dispatchEvent(
            new PointerEvent(type, {
              bubbles: true,
              cancelable: true,
              composed: true,
              pointerId: 21,
              pointerType: 'touch',
              isPrimary: true,
              button: type === 'pointermove' ? -1 : 0,
              buttons: type === 'pointerup' ? 0 : 1,
              clientX: box.left + 20,
              clientY: r ? r.top + r.height / 2 : box.bottom - 4,
            }),
          );
        },
        [type, at],
      );
    const box = () =>
      page.evaluate(() => {
        const el = document.getElementById('box')!;
        return { top: el.scrollTop, atEnd: el.scrollTop + el.clientHeight >= el.scrollHeight - 1 };
      });
    await touch('pointerdown', 'a');
    // Held still near the bottom edge: no further moves arrive, yet the box keeps scrolling.
    await touch('pointermove', 'edge');
    await expect.poll(async () => (await box()).atEnd).toBe(true);
    await touch('pointermove', 'l');
    await touch('pointerup', 'l');
    expect((await order(page)).at(-1)).toBe('a');
    // The moved item's handle takes focus once the new order is rendered, and the browser scrolls
    // it into view: wait for that, or it undoes the scroll below.
    await expect(
      page.locator('empty-tortilla-reorder-item[value="a"] [data-part="handle"]'),
    ).toBeFocused();
    // The drag is over, so nothing scrolls the box any more.
    await page.evaluate(() => document.getElementById('box')!.scrollTo(0, 0));
    // Ten frames, not a fixed delay: an edge scroll still running moves the box once a frame,
    // whatever the machine's load.
    await page.evaluate(
      () =>
        new Promise<void>((resolve) => {
          let frames = 0;
          const tick = () => (++frames >= 10 ? resolve() : requestAnimationFrame(tick));
          requestAnimationFrame(tick);
        }),
    );
    expect((await box()).top).toBe(0);
  });

  test('@mobile a second finger on another handle mid-drag does not change which item moves', async ({
    page,
  }) => {
    await setContent(
      page,
      LIST.replace(
        '</empty-tortilla-reorder>',
        '<empty-tortilla-reorder-item value="d" label="Dates"></empty-tortilla-reorder-item></empty-tortilla-reorder>',
      ),
    );
    await gesture(page, [
      ['pointerdown', 'a', 11],
      ['pointermove', 'a', 11, 'c' as any],
      ['pointerdown', 'd', 12],
      ['pointerup', 'd', 12],
      ['pointerup', 'a', 11, 'c' as any],
    ] as any);
    expect(await order(page)).toEqual(['b', 'c', 'a', 'd']);
    await expect(page.locator('[data-state="dragging"], [data-state="drag-over"]')).toHaveCount(0);
  });

  test('a group name with a double quote and a backslash still transfers between lists', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await setContent(page, '<div id="lists"></div>');
    await page.evaluate(() => {
      const group = 'sprint "A" \\ 1';
      const lists = document.getElementById('lists')!;
      for (const [label, values] of [
        ['Todo', ['a', 'b']],
        ['Done', ['c']],
      ] as const) {
        const list = document.createElement('empty-tortilla-reorder');
        list.setAttribute('group', group);
        list.setAttribute('aria-label', label);
        for (const v of values) {
          const it = document.createElement('empty-tortilla-reorder-item');
          it.setAttribute('value', v);
          it.setAttribute('label', v.toUpperCase());
          list.appendChild(it);
        }
        lists.appendChild(list);
      }
    });
    const b = page
      .locator(
        'empty-tortilla-reorder:has([data-part="list"][aria-label="Todo"]) [data-part="handle"]',
      )
      .nth(1);
    await expect(b).toHaveAttribute('aria-label', 'Reorder B');
    await b.focus();
    await page.keyboard.press('Control+ArrowRight');
    await expect
      .poll(() =>
        page.evaluate(() =>
          Array.from(
            document.querySelectorAll(
              'empty-tortilla-reorder:has([data-part="list"][aria-label="Done"]) empty-tortilla-reorder-item',
            ),
          ).map((el) => (el as any).value),
        ),
      )
      .toEqual(['c', 'b']);
    expect(errors).toEqual([]);
  });
});

test.describe('empty-tortilla-reorder move buttons (single-pointer alternative)', () => {
  const BUTTONS = LIST.replace('<empty-tortilla-reorder ', '<empty-tortilla-reorder move-buttons ');
  const moveBtn = (page: Page, value: string, name: string) =>
    page
      .locator(`empty-tortilla-reorder-item[value="${value}"]`)
      .getByRole('button', { name, exact: true });

  test('no move buttons unless moveButtons is set', async ({ page }) => {
    await setContent(page, LIST);
    await expect(page.locator('[data-part="move-button"]')).toHaveCount(0);
  });

  test('@mobile tapping the buttons moves the item, one place or to either end', async ({
    page,
    isMobile,
  }) => {
    await setContent(page, BUTTONS);
    const events = await spyOnEvent(page, 'emptyTortillaReorderChange');
    const press = async (value: string, name: string) => {
      const btn = moveBtn(page, value, name);
      if (isMobile) await btn.tap();
      else await btn.click();
    };
    await expect(moveBtn(page, 'a', 'Move Apples up')).toBeDisabled();
    await expect(moveBtn(page, 'a', 'Move Apples to top')).toBeDisabled();
    await press('a', 'Move Apples down');
    expect(await order(page)).toEqual(['b', 'a', 'c']);
    await press('a', 'Move Apples to bottom');
    expect(await order(page)).toEqual(['b', 'c', 'a']);
    await expect(moveBtn(page, 'a', 'Move Apples down')).toBeDisabled();
    await press('c', 'Move Cherries to top');
    expect(await order(page)).toEqual(['c', 'b', 'a']);
    await press('a', 'Move Apples up');
    expect(await order(page)).toEqual(['c', 'a', 'b']);
    expect(await events()).toHaveLength(4);
    await expect(page.locator('[data-part="status"]')).toHaveText(
      'Apples moved to position 2 of 3',
    );
  });

  test('keyboard: the clicked button keeps focus, or the handle takes it when the button disables', async ({
    page,
  }) => {
    await setContent(page, BUTTONS);
    await moveBtn(page, 'a', 'Move Apples down').focus();
    await page.keyboard.press('Enter');
    expect(await order(page)).toEqual(['b', 'a', 'c']);
    await expect(moveBtn(page, 'a', 'Move Apples down')).toBeFocused();
    await page.keyboard.press('Enter');
    expect(await order(page)).toEqual(['b', 'c', 'a']);
    await expect(handle(page, 'a')).toBeFocused();
  });

  test('the labels are templates, a disabled list disables them, and axe passes', async ({
    page,
  }) => {
    await setContent(
      page,
      BUTTONS.replace(
        '<empty-tortilla-reorder ',
        '<empty-tortilla-reorder move-previous-label="Raise {item}" ',
      ),
    );
    await expect(moveBtn(page, 'b', 'Raise Bananas')).toBeEnabled();
    expect((await runAxe(page)).violations).toEqual([]);
    await page.evaluate(
      () => ((document.querySelector('empty-tortilla-reorder') as any).disabled = true),
    );
    await expect(moveBtn(page, 'b', 'Raise Bananas')).toBeDisabled();
  });
});
