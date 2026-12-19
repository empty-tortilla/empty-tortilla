import { test, expect, type Page } from '../../../e2e-fixtures';
import { setContent, runAxe, spyOnEvent } from '../../../e2e-utils';
import { dispatchKey, nextFrame } from '../../../e2e-keys';

/**
 * The mention popup's box (`[left, top, bottom]` of the panel it floats in) in every frame
 * painted while `act` runs and for ten frames after, the frames where the list cannot be seen
 * left out. A ResizeObserver callback runs after layout and just before paint, so a sentinel
 * resized on every animation frame samples each frame as the reader sees it.
 */
async function paintedListFrames(page: Page, act: () => Promise<void>): Promise<number[][]> {
  await page.evaluate(() => {
    const w = window as unknown as { __frames: number[][]; __stop: () => void };
    const frames: number[][] = (w.__frames = []);
    const sentinel = document.body.appendChild(document.createElement('div'));
    sentinel.style.cssText = 'position: fixed; top: 0; left: 0; width: 1px; height: 1px';
    const observer = new ResizeObserver(() => {
      const list = document.querySelector('[data-part="listbox"]');
      const r = list?.closest('[data-part="panel"]')?.getBoundingClientRect();
      const seen = list?.checkVisibility({ visibilityProperty: true, opacityProperty: true });
      if (r && r.width > 0 && seen) frames.push([r.left, r.top, r.bottom]);
    });
    observer.observe(sentinel);
    let n = 0;
    let raf = 0;
    const tick = () => {
      sentinel.style.width = `${1 + (n++ % 2)}px`;
      raf = requestAnimationFrame(tick);
    };
    tick();
    w.__stop = () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      sentinel.remove();
    };
  });
  await act();
  await expect(page.locator('[data-part="listbox"]')).toBeVisible();
  for (let i = 0; i < 10; i++) await nextFrame(page);
  return page.evaluate(() => {
    const w = window as unknown as { __frames: number[][]; __stop: () => void };
    w.__stop();
    return w.__frames;
  });
}

const PEOPLE = [
  { value: 'ada', label: 'Ada Lovelace', description: 'Mathematician' },
  { value: 'alan', label: 'Alan Turing', description: 'Logician' },
  { value: 'grace', label: 'Grace Hopper', description: 'Rear Admiral' },
];

const markup = (
  attrs = '',
  options: Array<{ value: string; label: string; description?: string }> = PEOPLE,
) => `
  <style>
    [data-part='input'] { width: 360px; box-sizing: border-box; padding: 8px; font: 14px/1.5 monospace; }
    [data-part='listbox'] { margin: 0; padding: 4px; list-style: none; background: #fff;
      border: 1px solid #ccc; min-width: 200px; }
    [role='listbox'] { margin: 0; padding: 0; }
    [data-part='option'] { padding: 4px 8px; }
  </style>
  <empty-tortilla-mention id="m" label="Comment" ${attrs}></empty-tortilla-mention>
  <script>document.getElementById('m').options = ${JSON.stringify(options)};</script>`;

const field = (page: import('@playwright/test').Page) => page.locator('[data-part="input"]');
const caret = (page: import('@playwright/test').Page) =>
  field(page).evaluate((el) => (el as HTMLTextAreaElement).selectionStart);

test.describe('empty-tortilla-mention', () => {
  test('opens on a trigger at a word boundary and inserts the choice', async ({ page }) => {
    await setContent(page, markup());
    await field(page).focus();
    await expect(field(page)).toBeFocused();
    await page.keyboard.type('thanks @ad');
    // Two, not one: descriptions are searched too, and "Rear Admiral" contains "ad".
    await expect(page.locator('[data-part="option"]')).toHaveCount(2);
    await expect(page.locator('[data-part="option"]').first()).toContainText('Ada');
    await page.keyboard.press('Enter');
    await expect(field(page)).toHaveValue('thanks @ada ');
  });

  test('an option is named by its label and described by its description, unstyled too', async ({
    page,
  }) => {
    // No stylesheet: the bare `<ul>` draws its list marker, which must stay out of the name.
    await setContent(
      page,
      `<empty-tortilla-mention id="m" label="Comment"></empty-tortilla-mention>
      <script>document.getElementById('m').options = ${JSON.stringify(PEOPLE)};</script>`,
    );
    await field(page).focus();
    await page.keyboard.type('@a');
    const ada = page.locator('[data-part="option"]').first();
    await expect(ada).toHaveAccessibleName('Ada Lovelace');
    await expect(ada).toHaveAccessibleDescription('Mathematician');
    await expect(page.getByRole('option', { name: 'Alan Turing', exact: true })).toBeVisible();
  });

  test('an unstyled option has no list marker for a reader to speak as its text', async ({
    page,
    browserName,
  }) => {
    // Orca speaks a list item by its own text line before its name: with the label in its own
    // element, a `::marker` was all the line held, and Orca read "• " for the option.
    await setContent(
      page,
      `<empty-tortilla-mention id="m" label="Comment"></empty-tortilla-mention>
      <script>document.getElementById('m').options = ${JSON.stringify(PEOPLE)};</script>`,
    );
    await field(page).focus();
    await page.keyboard.type('@a');
    const ada = page.locator('[data-part="option"]').first();
    await expect(ada).toHaveAccessibleName('Ada Lovelace');
    const styles = await ada.evaluate((li) => [
      getComputedStyle(li).listStyleType,
      getComputedStyle(li.closest('[role="listbox"]')!).listStyleType,
    ]);
    expect(styles).toEqual(['none', 'none']);
    if (browserName !== 'chromium') return;
    // The accessibility tree itself: no ListMarker object, and the row's text is the label's.
    const cdp = await page.context().newCDPSession(page);
    const { nodes } = (await cdp.send('Accessibility.getFullAXTree')) as any;
    const byId = new Map(nodes.map((n: any) => [n.nodeId, n]));
    const option = nodes.find(
      (n: any) => n.role?.value === 'option' && n.name?.value === 'Ada Lovelace',
    );
    expect(option).toBeTruthy();
    const roles: string[] = [];
    const walk = (n: any) => {
      for (const id of n.childIds ?? []) {
        const c: any = byId.get(id);
        if (!c) continue;
        roles.push(c.role?.value);
        walk(c);
      }
    };
    walk(option);
    expect(roles).not.toContain('ListMarker');
    expect(option.description?.value).toBe('Mathematician');
  });

  test('arrows and Enter while an IME composes are left to it', async ({ page }) => {
    await setContent(page, markup());
    await field(page).focus();
    await page.keyboard.type('thanks @a');
    await expect(page.locator('[data-part="listbox"]')).toBeVisible();
    await expect(field(page)).toHaveAttribute('aria-activedescendant', /option-0$/);
    const active = await field(page).getAttribute('aria-activedescendant');
    for (const composing of ['ime', 'safari'] as const) {
      expect(await dispatchKey(field(page), { key: 'ArrowDown', composing })).toBe(false);
      expect(await dispatchKey(field(page), { key: 'Enter', composing })).toBe(false);
    }
    await nextFrame(page);
    expect(await field(page).getAttribute('aria-activedescendant')).toBe(active);
    await expect(field(page)).toHaveValue('thanks @a');
    await expect(page.locator('[data-part="listbox"]')).toBeVisible();
  });

  test('Ctrl/Shift + Home and End are left to the textarea while the list is open', async ({
    page,
  }) => {
    await setContent(page, markup());
    await field(page).focus();
    await page.keyboard.type('thanks @a');
    await expect(field(page)).toHaveAttribute('aria-activedescendant', /option-0$/);
    const active = await field(page).getAttribute('aria-activedescendant');
    expect(await dispatchKey(field(page), { key: 'End', ctrlKey: true })).toBe(false);
    expect(await dispatchKey(field(page), { key: 'Home', shiftKey: true })).toBe(false);
    expect(await dispatchKey(field(page), { key: 'ArrowDown', altKey: true })).toBe(false);
    await nextFrame(page);
    expect(await field(page).getAttribute('aria-activedescendant')).toBe(active);
  });

  test('stays shut inside an email address', async ({ page }) => {
    await setContent(page, markup());
    await field(page).focus();
    await page.keyboard.type('write to ada@example.com');
    await expect(page.locator('[data-part="listbox"]')).toBeHidden();
    await page.keyboard.type(' or @gr');
    await expect(page.locator('[data-part="listbox"]')).toBeVisible();
  });

  /**
   * The whole reason for the mirror measurement. mock-doc resolves no layout, so this is the
   * only place the caret anchoring can be checked at all.
   */
  test('anchors the popup to the caret, not to the field', async ({ page }) => {
    await setContent(page, markup());
    await field(page).focus();
    await expect(field(page)).toBeFocused();
    await page.keyboard.type('a long line of preceding text @ad');
    const list = page.locator('[data-part="listbox"]');
    await expect(list).toBeVisible();
    await expect(list).toHaveAttribute('data-anchor', 'caret');

    const box = (await list.boundingBox())!;
    const wrapper = (await page.locator('[data-part="input-wrapper"]').boundingBox())!;
    // Well to the right of the field's start, because that is where the caret is.
    expect(box.x - wrapper.x).toBeGreaterThan(80);
  });

  test('the first frame that shows the list shows it at the caret, and it never moves', async ({
    page,
  }) => {
    // In a positioned card away from the page's corner: a panel measured while still in flow is
    // placed against the card instead of the viewport, and its first frame lands off by the
    // card's offset before the next reposition moves it to the caret.
    await setContent(
      page,
      `<div style="position: relative; margin: 120px 0 0 160px">${markup()}</div>`,
    );
    await field(page).focus();
    await page.keyboard.type('a long line of preceding text ');
    const frames = await paintedListFrames(page, () => page.keyboard.type('@'));
    await expect(page.locator('[data-part="listbox"]')).toHaveAttribute('data-anchor', 'caret');
    const wrapper = (await page.locator('[data-part="input-wrapper"]').boundingBox())!;
    expect(frames.length).toBeGreaterThan(0);
    // Under the caret from its first painted frame on: well to the right of the field's start,
    // below the first line and inside the field's rows.
    expect(frames[0][0] - wrapper.x).toBeGreaterThan(80);
    expect(frames[0][1]).toBeGreaterThan(wrapper.y);
    expect(frames[0][1]).toBeLessThan(wrapper.y + wrapper.height);
    for (const frame of frames) expect(frame).toEqual(frames[0]);
  });

  test('the popup follows the caret onto the next line', async ({ page }) => {
    await setContent(page, markup('rows="4"'));
    await field(page).focus();
    await expect(field(page)).toBeFocused();
    await page.keyboard.type('first line');
    await page.keyboard.press('Enter');
    await page.keyboard.type('@ad');
    // Both measurements must actually be caret-anchored, or the comparison silently degrades
    // into "the fallback equals the fallback" and can never fail.
    await expect(page.locator('[data-part="listbox"]')).toHaveAttribute('data-anchor', 'caret');
    const first = (await page.locator('[data-part="listbox"]').boundingBox())!;

    await page.keyboard.press('Escape');
    await field(page).evaluate((el) => {
      const t = el as HTMLTextAreaElement;
      t.value = '@ad';
      t.setSelectionRange(3, 3);
      t.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await expect(page.locator('[data-part="listbox"]')).toHaveAttribute('data-anchor', 'caret');
    // Anchored a line higher when the caret is on the first line. Polled: the popover is
    // positioned a frame after the anchor changes.
    await expect
      .poll(async () => (await page.locator('[data-part="listbox"]').boundingBox())!.y)
      .toBeLessThan(first.y);
  });

  test('anchors to the field when told to, on either side under RTL', async ({ page }) => {
    await setContent(page, `<div dir="rtl">${markup('popup-anchor="field"')}</div>`);
    await field(page).focus();
    await expect(field(page)).toBeFocused();
    await page.keyboard.type('@');
    // Settle before measuring: keyboard.type() resolves before Stencil's async re-render, so a
    // boundingBox read straight after it can be the popup's pre-position box.
    const listbox = page.locator('[data-part="listbox"]');
    await expect(listbox).toBeVisible();
    await expect(listbox).toHaveAttribute('data-anchor', 'field');

    const wrapper = (await page.locator('[data-part="input-wrapper"]').boundingBox())!;
    // The field's inline start is its right edge here; `left: 0` would park it at the end.
    await expect
      .poll(async () => {
        const list = (await listbox.boundingBox())!;
        return Math.round(list.x + list.width) - Math.round(wrapper.x + wrapper.width);
      })
      .toBeLessThanOrEqual(2);
  });

  test('keeps focus in the field while the list is navigated', async ({ page }) => {
    await setContent(page, markup());
    await field(page).focus();
    await expect(field(page)).toBeFocused();
    await page.keyboard.type('@a');
    await expect(page.locator('[data-part="option"]').first()).toBeVisible();
    await page.keyboard.press('ArrowDown');
    // The caret has to stay in the text; the list is pointed at, never focused.
    await expect(field(page)).toBeFocused();
    // Both assertions retry. Reading the attribute into a variable first raced the re-render
    // and captured the pre-ArrowDown value.
    await expect(field(page)).toHaveAttribute('aria-activedescendant', /-option-1$/);
    await expect(page.locator('[data-part="option"]').nth(1)).toHaveAttribute(
      'data-state',
      'active',
    );
  });

  test('leaves the caret after the mention, mid-sentence', async ({ page }) => {
    await setContent(page, markup());
    await field(page).focus();
    await expect(field(page)).toBeFocused();
    await page.keyboard.type('hi , welcome');
    await field(page).evaluate((el) => (el as HTMLTextAreaElement).setSelectionRange(3, 3));
    await page.keyboard.type('@gr');
    await expect(page.locator('[data-part="option"]')).toHaveCount(1);
    await page.keyboard.press('Enter');
    await expect(field(page)).toHaveValue('hi @grace , welcome');
    // Ready to keep typing where they were, not at the end of the field.
    expect(await caret(page)).toBe(10);
  });

  test('a click into a mention selects its name, lists everyone, and the choice replaces it whole', async ({
    page,
  }) => {
    await setContent(page, markup());
    await field(page).focus();
    await page.keyboard.type('Ping @gr');
    await page.keyboard.press('Enter');
    await page.keyboard.type('thanks');
    await expect(field(page)).toHaveValue('Ping @grace thanks');
    // The browser puts the caret where the click lands; the handler reads it from there.
    const clickAt = (offset: number) =>
      field(page).evaluate((el, at) => {
        (el as HTMLTextAreaElement).setSelectionRange(at, at);
        (el as HTMLTextAreaElement).click();
      }, offset);
    await clickAt(6);
    await expect(page.locator('[data-part="option"]')).toHaveCount(3);
    await expect
      .poll(() =>
        field(page).evaluate((el) => {
          const t = el as HTMLTextAreaElement;
          return t.value.slice(t.selectionStart, t.selectionEnd);
        }),
      )
      .toBe('grace');
    // Picked with the pointer, as a reader changing a mention would.
    await page.locator('[data-part="option"]', { hasText: 'Alan' }).click();
    // The whole of `@grace` went, the space that followed it is reused, the caret is past it.
    await expect(field(page)).toHaveValue('Ping @alan thanks');
    expect(await caret(page)).toBe(11);
    // Typing instead replaces the name and keeps the trigger, so the list narrows as usual.
    await clickAt(8);
    await page.keyboard.type('gr');
    await expect(field(page)).toHaveValue('Ping @gr thanks');
    await expect(page.locator('[data-part="option"]')).toHaveCount(1);
    await page.keyboard.press('Enter');
    await expect(field(page)).toHaveValue('Ping @grace thanks');
  });

  test('Enter inserts a newline when the list is closed', async ({ page }) => {
    await setContent(page, markup('rows="4"'));
    await field(page).focus();
    await expect(field(page)).toBeFocused();
    await page.keyboard.type('one');
    await page.keyboard.press('Enter');
    await page.keyboard.type('two');
    expect(await field(page).inputValue()).toBe('one\ntwo');
  });

  test('Tab leaves the field when the list is closed', async ({ page }) => {
    await setContent(page, `${markup()}<button id="after">after</button>`);
    await field(page).focus();
    await expect(field(page)).toBeFocused();
    await page.keyboard.type('plain prose');
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => document.activeElement?.id)).toBe('after');
  });

  test('Escape closes the list and keeps the text', async ({ page }) => {
    await setContent(page, markup());
    await field(page).focus();
    await expect(field(page)).toBeFocused();
    await page.keyboard.type('@ad');
    await expect(page.locator('[data-part="listbox"]')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-part="listbox"]')).toBeHidden();
    await expect(field(page)).toHaveValue('@ad');
  });

  test('choosing with the pointer beats the field losing focus', async ({ page }) => {
    await setContent(page, markup());
    await field(page).focus();
    await expect(field(page)).toBeFocused();
    await page.keyboard.type('@al');
    await page.locator('[data-part="option"]').first().click();
    // The press is cancelled, so the field never blurs and the list is still there for the click.
    await expect(field(page)).toHaveValue('@alan ');
    await expect(field(page)).toBeFocused();
  });

  test('emits search and mention with usable detail', async ({ page }) => {
    await setContent(page, markup());
    const searches = await spyOnEvent(page, 'emptyTortillaMentionSearch');
    const mentions = await spyOnEvent(page, 'emptyTortillaMention');
    await field(page).focus();
    await expect(field(page)).toBeFocused();
    await page.keyboard.type('@ad');
    await page.keyboard.press('Enter');
    expect(await searches()).toEqual([
      { trigger: '@', query: '' },
      { trigger: '@', query: 'a' },
      { trigger: '@', query: 'ad' },
    ]);
    const seen = (await mentions()) as Array<{ trigger: string; value: string }>;
    expect(seen).toHaveLength(1);
    expect(seen[0]!.value).toBe('@ada ');
  });

  test('announces the number of matches, having no aria-expanded to give', async ({ page }) => {
    await setContent(page, markup());
    const status = page.locator('[data-part="status"]');
    await expect(status).toHaveText('');
    await field(page).focus();
    await expect(field(page)).toBeFocused();
    await page.keyboard.type('@a');
    await expect(status).toHaveText(/results available/);
    expect(await field(page).getAttribute('aria-expanded')).toBeNull();
  });

  test('passes axe closed and open', async ({ page }) => {
    await setContent(page, markup());
    expect((await runAxe(page)).violations).toEqual([]);
    await field(page).focus();
    await expect(field(page)).toBeFocused();
    await page.keyboard.type('@a');
    await expect(page.locator('[data-part="option"]').first()).toBeVisible();
    expect((await runAxe(page)).violations).toEqual([]);
  });

  test.describe('the suggestion list', () => {
    test('is named by a slotted label', async ({ page }) => {
      await setContent(
        page,
        `<empty-tortilla-mention id="m"><span slot="label">Comment</span></empty-tortilla-mention>
         <script>document.getElementById('m').options = ${JSON.stringify(PEOPLE)};</script>`,
      );
      await field(page).focus();
      await page.keyboard.type('@');
      await expect(page.getByRole('listbox', { name: 'Comment' })).toBeVisible();
      expect((await runAxe(page)).violations).toEqual([]);
    });

    test('nothing matches: the empty text is shown and the listbox itself is hidden', async ({
      page,
    }) => {
      await setContent(page, markup('empty-text="Nobody found"'));
      await field(page).focus();
      await page.keyboard.type('@zzz');
      await expect(page.locator('[data-part="empty"]')).toHaveText('Nobody found');
      await expect(page.locator('[data-part="empty"]')).toBeVisible();
      await expect(page.locator('[role="listbox"]')).toBeHidden();
      await expect(page.locator('[data-part="status"]')).toHaveText('Nobody found');
      expect((await runAxe(page)).violations).toEqual([]);
    });

    test('the active option scrolls into view in a capped list', async ({ page }) => {
      const many = Array.from({ length: 30 }, (_, i) => ({
        value: `user${i}`,
        label: `User ${i}`,
      }));
      await setContent(
        page,
        `${markup('', many)}<style>[role="listbox"] { display: block; max-height: 100px; overflow: auto; }</style>`,
      );
      await field(page).focus();
      await page.keyboard.type('@');
      await expect(page.locator('[data-part="option"]').first()).toBeVisible();
      const view = () =>
        page.evaluate(() => {
          const list = document.querySelector('[role="listbox"]')!;
          const id = document
            .querySelector('[data-part="input"]')!
            .getAttribute('aria-activedescendant')!;
          const a = document.getElementById(id)!.getBoundingClientRect();
          const l = list.getBoundingClientRect();
          return { top: list.scrollTop, inside: a.top >= l.top - 1 && a.bottom <= l.bottom + 1 };
        });
      // One step at a time: a key that lands before the list has settled is not the subject.
      for (let i = 1; i <= 12; i++) {
        await page.keyboard.press('ArrowDown');
        await expect(field(page)).toHaveAttribute(
          'aria-activedescendant',
          new RegExp(`-option-${i}$`),
        );
      }
      await expect.poll(async () => (await view()).inside).toBe(true);
      expect((await view()).top).toBeGreaterThan(0);
      await page.keyboard.press('End');
      await expect.poll(async () => (await view()).inside).toBe(true);
      await page.keyboard.press('Home');
      await expect.poll(view).toEqual({ top: 0, inside: true });
    });

    test('a mouse press can be abandoned by sliding off; a full click picks', async ({ page }) => {
      await setContent(page, markup());
      await field(page).focus();
      await page.keyboard.type('@');
      const option = page.locator('[data-part="option"]').nth(1);
      await expect(option).toBeVisible();
      const box = (await option.boundingBox())!;
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
      await expect(field(page)).toHaveValue('@');
      await expect(option).toBeVisible();
      await page.mouse.move(box.x + box.width / 2, box.y + 400);
      await page.mouse.up();
      await expect(field(page)).toHaveValue('@');
      await expect(field(page)).toBeFocused();
      await option.click();
      await expect(field(page)).toHaveValue('@alan ');
      await expect(field(page)).toBeFocused();
    });
  });
});
