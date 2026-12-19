import { test, expect } from '../../../e2e-fixtures';
import {
  setContent,
  runAxe,
  spyOnEvent,
  exposeInternals,
  submitNatively,
} from '../../../e2e-utils';
import { dispatchKey } from '../../../e2e-keys';

// Each tag is an empty-tortilla-chip, which renders a [data-empty-tortilla-component-name="chip"] of its own —
// scope to the tag input's own root or the selector matches every pill too.
const TAG_INPUT_ROOT =
  'empty-tortilla-tag-input > [data-empty-tortilla-component-name="tag-input"]';

test.describe('empty-tortilla-tag-input', () => {
  // ── Rendering ──────────────────────────────────────────────────────────────

  test('renders empty with label and input', async ({ page }) => {
    await setContent(page, `<empty-tortilla-tag-input label="Skills"></empty-tortilla-tag-input>`);
    await expect(page.locator('[data-part="input"]')).toBeVisible();
    await expect(page.locator('label')).toContainText('Skills');
  });

  test('no tags are rendered initially', async ({ page }) => {
    await setContent(page, `<empty-tortilla-tag-input label="T"></empty-tortilla-tag-input>`);
    await expect(page.locator('[data-part="tag"]')).toHaveCount(0);
  });

  // ── Adding tags ────────────────────────────────────────────────────────────

  test('Enter adds a tag', async ({ page }) => {
    await setContent(page, `<empty-tortilla-tag-input label="T"></empty-tortilla-tag-input>`);
    await page.locator('[data-part="input"]').click();
    await page.keyboard.type('React');
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-part="tag-text"]')).toContainText('React');
    await expect(page.locator('[data-part="input"]')).toHaveValue('');
  });

  test('comma character adds a tag inline', async ({ page }) => {
    await setContent(page, `<empty-tortilla-tag-input label="T"></empty-tortilla-tag-input>`);
    await page.locator('[data-part="input"]').click();
    await page.keyboard.type('Vue,');
    await expect(page.locator('[data-part="tag-text"]')).toContainText('Vue');
    await expect(page.locator('[data-part="input"]')).toHaveValue('');
  });

  test('Tab adds a tag when addOnTab is true (default)', async ({ page }) => {
    await setContent(page, `<empty-tortilla-tag-input label="T"></empty-tortilla-tag-input>`);
    await page.locator('[data-part="input"]').click();
    await page.keyboard.type('Svelte');
    await page.keyboard.press('Tab');
    await expect(page.locator('[data-part="tag-text"]')).toContainText('Svelte');
  });

  test('duplicate values are not added', async ({ page }) => {
    await setContent(page, `<empty-tortilla-tag-input label="T"></empty-tortilla-tag-input>`);
    const input = page.locator('[data-part="input"]');
    await input.click();
    await page.keyboard.type('React');
    await page.keyboard.press('Enter');
    await page.keyboard.type('React');
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-part="tag"]')).toHaveCount(1);
  });

  test('maxTags prevents adding beyond the limit', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-tag-input label="T" max-tags="2"></empty-tortilla-tag-input>`,
    );
    const input = page.locator('[data-part="input"]');
    await input.click();
    await page.keyboard.type('a');
    await page.keyboard.press('Enter');
    await page.keyboard.type('b');
    await page.keyboard.press('Enter');
    await page.keyboard.type('c');
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-part="tag"]')).toHaveCount(2);
  });

  test('input stays enabled and focused when maxTags is reached', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-tag-input label="T" max-tags="1"></empty-tortilla-tag-input>`,
    );
    const input = page.locator('[data-part="input"]');
    await input.click();
    await page.keyboard.type('x');
    await page.keyboard.press('Enter');
    await expect(input).toBeEnabled();
    await expect(input).toBeFocused();
  });

  // ── Removing tags ──────────────────────────────────────────────────────────

  test('clicking the remove button removes a tag', async ({ page }) => {
    await setContent(page, `<empty-tortilla-tag-input label="T"></empty-tortilla-tag-input>`);
    await page.locator('[data-part="input"]').click();
    await page.keyboard.type('Angular');
    await page.keyboard.press('Enter');
    await page.locator('[data-part="close-button"]').click();
    await expect(page.locator('[data-part="tag"]')).toHaveCount(0);
  });

  test('Backspace on empty input removes the last tag', async ({ page }) => {
    await setContent(page, `<empty-tortilla-tag-input label="T"></empty-tortilla-tag-input>`);
    const input = page.locator('[data-part="input"]');
    await input.click();
    await page.keyboard.type('first');
    await page.keyboard.press('Enter');
    await page.keyboard.type('second');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Backspace');
    await expect(page.locator('[data-part="tag"]')).toHaveCount(1);
    await expect(page.locator('[data-part="tag-text"]')).toContainText('first');
  });

  // ── Events ─────────────────────────────────────────────────────────────────

  test('emits emptyTortillaTagInputAdd when a tag is added', async ({ page }) => {
    await setContent(page, `<empty-tortilla-tag-input label="T"></empty-tortilla-tag-input>`);
    const getEvents = await spyOnEvent(page, 'emptyTortillaTagInputAdd');
    await page.locator('[data-part="input"]').click();
    await page.keyboard.type('go');
    await page.keyboard.press('Enter');
    const events = await getEvents();
    expect(events).toHaveLength(1);
    expect(events[0]).toBe('go');
  });

  test('emits emptyTortillaTagInputRemove when a tag is removed', async ({ page }) => {
    await setContent(page, `<empty-tortilla-tag-input label="T"></empty-tortilla-tag-input>`);
    await page.locator('[data-part="input"]').click();
    await page.keyboard.type('rust');
    await page.keyboard.press('Enter');
    const getEvents = await spyOnEvent(page, 'emptyTortillaTagInputRemove');
    await page.locator('[data-part="close-button"]').click();
    const events = await getEvents();
    expect(events).toHaveLength(1);
    expect(events[0]).toBe('rust');
  });

  test('emits emptyTortillaTagInputChange with updated array after add', async ({ page }) => {
    await setContent(page, `<empty-tortilla-tag-input label="T"></empty-tortilla-tag-input>`);
    const getEvents = await spyOnEvent(page, 'emptyTortillaTagInputChange');
    const input = page.locator('[data-part="input"]');
    await input.click();
    await page.keyboard.type('x');
    await page.keyboard.press('Enter');
    await page.keyboard.type('y');
    await page.keyboard.press('Enter');
    const events = await getEvents();
    expect(events).toHaveLength(2);
    expect(events[1]).toEqual(['x', 'y']);
  });

  // ── Disabled ───────────────────────────────────────────────────────────────

  test('disabled field cannot be typed into', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-tag-input label="T" disabled></empty-tortilla-tag-input>`,
    );
    await expect(page.locator('[data-part="input"]')).toBeDisabled();
  });

  test('disabled remove buttons cannot be clicked', async ({ page }) => {
    await setContent(page, `<empty-tortilla-tag-input label="T"></empty-tortilla-tag-input>`);
    const input = page.locator('[data-part="input"]');
    await input.click();
    await page.keyboard.type('x');
    await page.keyboard.press('Enter');
    // Now disable it
    await page.evaluate(
      () => ((document.querySelector('empty-tortilla-tag-input') as any).disabled = true),
    );
    await expect(page.locator('[data-part="close-button"]')).toBeDisabled();
  });

  // ── axe ────────────────────────────────────────────────────────────────────

  test('axe audit passes — empty', async ({ page }) => {
    await setContent(page, `<empty-tortilla-tag-input label="Skills"></empty-tortilla-tag-input>`);
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — with tags', async ({ page }) => {
    await setContent(page, `<empty-tortilla-tag-input label="Skills"></empty-tortilla-tag-input>`);
    const input = page.locator('[data-part="input"]');
    await input.click();
    await page.keyboard.type('React');
    await page.keyboard.press('Enter');
    await page.keyboard.type('Vue');
    await page.keyboard.press('Enter');
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — invalid', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-tag-input label="Skills" invalid error-text="Required"></empty-tortilla-tag-input>`,
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  // ── Visual snapshots ────────────────────────────────────────────────────────

  test('visual: empty field', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-tag-input label="Technologies" placeholder="Add a tag…"></empty-tortilla-tag-input>`,
    );
    await expect(page.locator(TAG_INPUT_ROOT)).toHaveScreenshot('tag-input-empty.png');
  });

  test('visual: with tags', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-tag-input label="Technologies" placeholder="Add a tag…"></empty-tortilla-tag-input>`,
    );
    const input = page.locator('[data-part="input"]');
    await input.click();
    await page.keyboard.type('React');
    await page.keyboard.press('Enter');
    await page.keyboard.type('TypeScript');
    await page.keyboard.press('Enter');
    await input.blur();
    await expect(page.locator(TAG_INPUT_ROOT)).toHaveScreenshot('tag-input-with-tags.png');
  });

  test('visual: invalid state', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-tag-input label="Technologies" invalid error-text="At least one tag is required"></empty-tortilla-tag-input>`,
    );
    await expect(page.locator(TAG_INPUT_ROOT)).toHaveScreenshot('tag-input-invalid.png');
  });

  // ── R13: keyboard between tags, paste, refusal, editing ──────────────────────

  test.describe('keyboard between tags, paste, duplicates, validation, editing', () => {
    const TWO_TAGS = `<empty-tortilla-tag-input label="T" editable></empty-tortilla-tag-input>
      <script>
        document.querySelector('empty-tortilla-tag-input').defaultValue = ['alpha', 'beta'];
      </script>`;
    const focusedText = (page: import('@playwright/test').Page) =>
      page.evaluate(() => (document.activeElement as HTMLElement | null)?.textContent ?? '');

    test('ArrowLeft walks from the input into the tags and back out', async ({ page }) => {
      await setContent(page, TWO_TAGS);
      const input = page.locator('[data-part="input"]');
      await input.click();
      await page.keyboard.press('ArrowLeft');
      expect(await focusedText(page)).toBe('beta');
      await page.keyboard.press('ArrowLeft');
      expect(await focusedText(page)).toBe('alpha');
      // End is the last tag (the grid's last row); ArrowRight past it is the input.
      await page.keyboard.press('End');
      expect(await focusedText(page)).toBe('beta');
      await page.keyboard.press('ArrowRight');
      await expect(input).toBeFocused();
    });

    test('the field’s box takes a reader’s focus for the input while there are tags, and is no Tab stop', async ({
      page,
    }) => {
      await setContent(
        page,
        `<button id="before">before</button>
        <empty-tortilla-tag-input label="Skills"></empty-tortilla-tag-input>
        <script>
          document.querySelector('empty-tortilla-tag-input').defaultValue = ['react'];
        </script>
        <button id="after">after</button>`,
      );
      const box = page.locator('[data-part="tags-wrapper"]');
      const input = page.getByRole('textbox', { name: 'Skills' });
      await expect(box).toHaveAttribute('tabindex', '-1');
      await page.evaluate(() => {
        (window as unknown as { __arrivals: number }).__arrivals = 0;
        document.addEventListener('emptyTortillaTagInputFocus', () => {
          (window as unknown as { __arrivals: number }).__arrivals += 1;
        });
      });
      const arrivals = () =>
        page.evaluate(() => (window as unknown as { __arrivals: number }).__arrivals);
      await page.locator('#before').focus();
      // What NVDA's Tab does in browse mode: focus, by script, on the first thing after its
      // cursor that takes it. Firefox reports the tags' grid as that thing, and the grid has
      // no box to focus: the Tab did nothing, at every press.
      await box.evaluate((el: HTMLElement) => el.focus());
      await expect(input).toBeFocused();
      expect(await arrivals()).toBe(1);
      await page.keyboard.press('Shift+Tab');
      await expect(page.locator('#before')).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(input).toBeFocused();
      // With no tag left there is no grid, and the box takes no focus.
      await page.keyboard.press('Backspace');
      await expect(page.getByRole('grid')).toHaveCount(0);
      await expect(box).not.toHaveAttribute('tabindex');
      await page.keyboard.press('Tab');
      await expect(page.locator('#after')).toBeFocused();
    });

    test('the tags are a named grid: rows of a text cell and a remove cell, keys stay in it', async ({
      page,
      browserName,
    }) => {
      await setContent(
        page,
        `<empty-tortilla-tag-input label="Skills"></empty-tortilla-tag-input>
        <script>
          document.querySelector('empty-tortilla-tag-input').defaultValue = ['react', 'vue'];
        </script>
        <button id="after">after</button>`,
      );
      const grid = page.getByRole('grid', { name: 'Skills tags' });
      await expect(grid.getByRole('row')).toHaveCount(2);
      const react = grid.getByRole('gridcell', { name: 'react', exact: true });
      const vue = grid.getByRole('gridcell', { name: 'vue', exact: true });
      await expect(vue).toHaveAccessibleDescription('Delete or Backspace removes the tag');
      // The remove buttons: in the tree (a swipe reaches them), never Tab stops.
      await expect(grid.getByRole('button', { name: 'Remove vue' })).toBeVisible();
      const input = page.getByRole('textbox', { name: 'Skills' });
      // The hint and the summary are read as descriptions only. Hidden, neither is a line of
      // its own after the field (TalkBack stopped on both, 2026-12-13).
      await expect(input).toHaveAccessibleDescription(
        '2 tags: react and vue. Arrow back from the start of the field to reach the tags',
      );
      await expect(page.locator('[data-part="tag-hint"]')).toBeHidden();
      await expect(page.locator('[data-part="tags-summary"]')).toBeHidden();
      await input.click();
      await page.keyboard.press('ArrowLeft');
      await expect(vue).toBeFocused();
      await page.keyboard.press('ArrowUp');
      await expect(react).toBeFocused();
      await page.keyboard.press('ArrowDown');
      await expect(vue).toBeFocused();
      await page.keyboard.press('Home');
      await expect(react).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(input).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(page.locator('#after')).toBeFocused();
      // Delete on the focused tag removes it, and focus goes to the neighbour, then the input.
      await input.focus();
      await page.keyboard.press('ArrowLeft');
      await page.keyboard.press('Delete');
      await expect(page.locator('[data-part="tag-text"]')).toHaveText(['react']);
      await expect(react).toBeFocused();
      await page.keyboard.press('Delete');
      await expect(page.locator('[data-part="tag"]')).toHaveCount(0);
      await expect(page.getByRole('grid')).toHaveCount(0);
      await expect(input).toBeFocused();
      await expect(page.locator('[data-part="announcer"]')).toHaveText('react removed');
      if (browserName !== 'chromium') return;
      // The browser's own tree keeps the roles through `display: contents`.
      await page.locator('empty-tortilla-tag-input').evaluate((el: any) => (el.value = ['go']));
      await expect(page.getByRole('gridcell', { name: 'go', exact: true })).toBeVisible();
      const cdp = await page.context().newCDPSession(page);
      const { nodes } = (await cdp.send('Accessibility.getFullAXTree')) as any;
      const roles = nodes.map((n: any) => n.role?.value);
      expect(roles).toContain('grid');
      expect(roles).toContain('row');
      expect(nodes.filter((n: any) => n.role?.value === 'gridcell').length).toBe(2);
      // Neither the hint nor the summary is text in the tree.
      const texts = nodes
        .filter((n: any) => !n.ignored && n.role?.value === 'StaticText')
        .map((n: any) => n.name?.value);
      expect(texts).toContain('go');
      expect(texts.filter((t: string) => /removes the tag|1 tag: go|Arrow back/.test(t))).toEqual(
        [],
      );
    });

    test('Delete removes the focused tag and keeps focus in the field', async ({ page }) => {
      await setContent(page, TWO_TAGS);
      await page.locator('[data-part="input"]').click();
      await page.keyboard.press('ArrowLeft');
      await page.keyboard.press('ArrowLeft');
      await page.keyboard.press('Delete');
      // Focus is on the neighbour at once, before the render that takes the tag away.
      expect(await focusedText(page)).toBe('beta');
      await expect(page.locator('[data-part="tag-text"]')).toHaveText(['beta']);
      expect(await focusedText(page)).toBe('beta');
      await expect(page.locator('[data-part="announcer"]')).toHaveText('alpha removed');
    });

    test('focus never rests on nothing: a removal, an editor opening, its commit, its cancel', async ({
      page,
    }) => {
      await setContent(
        page,
        `<empty-tortilla-tag-input label="T" editable></empty-tortilla-tag-input>
        <script>
          document.querySelector('empty-tortilla-tag-input').defaultValue = ['alpha', 'beta', 'gamma'];
        </script>`,
      );
      const input = page.locator('[data-part="input"]');
      const editor = page.locator('[data-part="tag-edit-input"]');
      const tags = page.locator('[data-part="tag-text"]');
      await input.click();
      // Every way focus can be seen on nothing: a `focusout` that names no successor (what a
      // form that checks on blur or a popover that closes on focus-out listens for), and the
      // page's body as the active element after a change to the page or on a frame.
      await page.evaluate(() => {
        const w = window as unknown as { __drops: string[] };
        w.__drops = [];
        const look = (when: string) => {
          const active = document.activeElement;
          if (!active || active === document.body) w.__drops.push(when);
        };
        document.addEventListener(
          'focusout',
          (e) => {
            if (!(e as FocusEvent).relatedTarget) w.__drops.push('focusout to nothing');
          },
          true,
        );
        new MutationObserver(() => look('after a change to the page')).observe(document.body, {
          childList: true,
          subtree: true,
          attributes: true,
        });
        const frame = () => {
          look('on a frame');
          requestAnimationFrame(frame);
        };
        requestAnimationFrame(frame);
      });
      const drops = () => page.evaluate(() => (window as unknown as { __drops: string[] }).__drops);

      // Delete: to the tag after. Backspace: to the tag before.
      await page.keyboard.press('ArrowLeft');
      await page.keyboard.press('ArrowLeft');
      expect(await focusedText(page)).toBe('beta');
      await page.keyboard.press('Delete');
      expect(await focusedText(page)).toBe('gamma');
      await expect(tags).toHaveText(['alpha', 'gamma']);
      await page.keyboard.press('Backspace');
      expect(await focusedText(page)).toBe('alpha');
      await expect(tags).toHaveText(['alpha']);

      // The editor opens: the tag holds focus until the editor is there, then leaves the page.
      await page.keyboard.press('Enter');
      await expect(editor).toBeFocused();
      await expect(page.locator('[data-part="tag"]')).toHaveCount(0);
      // It commits: the editor holds focus until the tag is back, then leaves the page. Its
      // name does not change while it does: a new name on what holds focus is read out.
      await page.evaluate(() => {
        const w = window as unknown as { __names: (string | null)[] };
        w.__names = [];
        const field = document.querySelector('[data-part="tag-edit-input"]')!;
        new MutationObserver(() => w.__names.push(field.getAttribute('aria-label'))).observe(
          field,
          { attributes: true, attributeFilter: ['aria-label'] },
        );
      });
      await page.keyboard.type('delta');
      await page.keyboard.press('Enter');
      await expect.poll(() => focusedText(page)).toBe('delta');
      expect(
        await page.evaluate(() => (window as unknown as { __names: unknown[] }).__names),
      ).toEqual([]);
      await expect(editor).toHaveCount(0);
      await expect(tags).toHaveText(['delta']);
      // It is cancelled.
      await page.keyboard.press('F2');
      await expect(editor).toBeFocused();
      await page.keyboard.type('zzz');
      await page.keyboard.press('Escape');
      await expect.poll(() => focusedText(page)).toBe('delta');
      await expect(editor).toHaveCount(0);
      // An empty commit removes the tag: with none left, the input.
      await page.keyboard.press('F2');
      await expect(editor).toBeFocused();
      await page.keyboard.press('Backspace');
      await page.keyboard.press('Enter');
      await expect(input).toBeFocused();
      await expect(tags).toHaveCount(0);
      await expect(editor).toHaveCount(0);

      expect(await drops()).toEqual([]);
    });

    test('a removed tag’s focus goes to the tag that takes its place when two tags share a text', async ({
      page,
    }) => {
      await setContent(
        page,
        `<empty-tortilla-tag-input label="T" allow-duplicates editable></empty-tortilla-tag-input>
        <script>
          document.querySelector('empty-tortilla-tag-input').defaultValue = ['x', 'x', 'y'];
        </script>`,
      );
      const tags = page.locator('[data-part="tag-text"]');
      await page.locator('[data-part="input"]').click();
      await page.keyboard.press('ArrowLeft');
      await page.keyboard.press('Home');
      await expect(tags.nth(0)).toBeFocused();
      // Delete on the first "x": the second takes its place, and focus.
      await page.keyboard.press('Delete');
      await expect(tags).toHaveText(['x', 'y']);
      await expect(tags.nth(0)).toBeFocused();
      // An empty edit of it: the tag after takes its place, and focus.
      await page.keyboard.press('Enter');
      await expect(page.locator('[data-part="tag-edit-input"]')).toBeFocused();
      await page.keyboard.press('Backspace');
      await page.keyboard.press('Enter');
      await expect(tags).toHaveText(['y']);
      await expect(tags.nth(0)).toBeFocused();
    });

    test('Tab passes over the tags: the field is one stop', async ({ page }) => {
      await setContent(
        page,
        `<button id="before">before</button>${TWO_TAGS}<button id="after">after</button>`,
      );
      await page.locator('#before').focus();
      await page.keyboard.press('Tab');
      await expect(page.locator('[data-part="input"]')).toBeFocused();
      await page.keyboard.press('Shift+Tab');
      await expect(page.locator('#before')).toBeFocused();
    });

    test('a pasted list becomes one tag per piece', async ({ page }) => {
      await setContent(page, `<empty-tortilla-tag-input label="T"></empty-tortilla-tag-input>`);
      const input = page.locator('[data-part="input"]');
      await input.focus();
      await input.evaluate((el) => {
        const data = new DataTransfer();
        data.setData('text/plain', 'red, green\nblue');
        // Firefox hands a synthetic ClipboardEvent an empty, read-protected copy of its
        // `clipboardData`; defining the property gives every engine the same readable data.
        const event = new ClipboardEvent('paste', { bubbles: true, cancelable: true });
        Object.defineProperty(event, 'clipboardData', { value: data });
        el.dispatchEvent(event);
      });
      await expect(page.locator('[data-part="tag-text"]')).toHaveText(['red', 'green', 'blue']);
    });

    test('a duplicate stays in the input and is announced', async ({ page }) => {
      await setContent(page, TWO_TAGS);
      const input = page.locator('[data-part="input"]');
      await input.click();
      await page.keyboard.type('alpha');
      await page.keyboard.press('Enter');
      await expect(input).toHaveValue('alpha');
      await expect(page.locator('[data-part="tag"]')).toHaveCount(2);
      await expect(page.locator('[data-part="announcer"]')).toHaveText('alpha is already added');
    });

    test('Enter edits a tag in place; Enter commits, Escape cancels', async ({ page }) => {
      await setContent(page, TWO_TAGS);
      await page.locator('[data-part="input"]').click();
      await page.keyboard.press('ArrowLeft');
      await page.keyboard.press('Enter');
      const editor = page.locator('[data-part="tag-edit-input"]');
      await expect(editor).toBeFocused();
      await page.keyboard.type('gamma');
      await page.keyboard.press('Enter');
      await expect(page.locator('[data-part="tag-text"]')).toHaveText(['alpha', 'gamma']);
      // The tag takes focus back in the render that shows it again (the editor holds it till
      // then).
      await expect.poll(() => focusedText(page)).toBe('gamma');
      await page.keyboard.press('F2');
      // The edit field arrives on the next render: keys sent before it has focus go to the tag.
      await expect(editor).toBeFocused();
      await page.keyboard.type('zzz');
      await page.keyboard.press('Escape');
      await expect(page.locator('[data-part="tag-text"]')).toHaveText(['alpha', 'gamma']);
    });

    test('an IME-composing Enter neither adds a tag nor commits an edit', async ({ page }) => {
      await setContent(page, TWO_TAGS);
      const input = page.locator('[data-part="input"]');
      await input.click();
      await input.fill('とうきょ');
      for (const composing of ['ime', 'safari'] as const) {
        expect(await dispatchKey(input, { key: 'Enter', composing })).toBe(false);
      }
      await expect(page.locator('[data-part="tag-text"]')).toHaveText(['alpha', 'beta']);
      await expect(input).toHaveValue('とうきょ');
      // A delimiter typed inside a composition is text, not a split.
      await input.evaluate((el: HTMLInputElement) => {
        el.value = 'とうきょ,';
        el.dispatchEvent(new InputEvent('input', { bubbles: true, isComposing: true, data: ',' }));
      });
      await expect(page.locator('[data-part="tag-text"]')).toHaveText(['alpha', 'beta']);
      // The composition ends: now the delimiter splits.
      await input.evaluate((el) =>
        el.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true, data: ',' })),
      );
      await expect(page.locator('[data-part="tag-text"]')).toHaveText([
        'alpha',
        'beta',
        'とうきょ',
      ]);
      await expect(input).toHaveValue('');
      // The inline editor: same rule.
      await page.locator('[data-part="tag-text"]').first().dblclick();
      const edit = page.locator('[data-part="tag-edit-input"]');
      await edit.fill('あるふぁ');
      expect(await dispatchKey(edit, { key: 'Enter', composing: 'ime' })).toBe(false);
      expect(await dispatchKey(edit, { key: 'Escape', composing: 'ime' })).toBe(false);
      await expect(edit).toBeVisible();
      await page.keyboard.press('Enter');
      await expect(page.locator('[data-part="tag-text"]')).toHaveText([
        'あるふぁ',
        'beta',
        'とうきょ',
      ]);
    });

    test('Alt/Ctrl/Meta + arrows on a tag, and Alt+ArrowLeft at the caret start, are the browser’s', async ({
      page,
    }) => {
      await setContent(page, TWO_TAGS);
      const input = page.locator('[data-part="input"]');
      await input.click();
      expect(await dispatchKey(input, { key: 'ArrowLeft', altKey: true })).toBe(false);
      await expect(input).toBeFocused();
      await page.keyboard.press('ArrowLeft');
      const tag = page.locator(':focus');
      expect(await dispatchKey(tag, { key: 'ArrowLeft', altKey: true })).toBe(false);
      expect(await dispatchKey(tag, { key: 'Home', metaKey: true })).toBe(false);
      expect(await dispatchKey(tag, { key: 'Backspace', ctrlKey: true })).toBe(false);
      expect(await focusedText(page)).toBe('beta');
      await expect(page.locator('[data-part="tag-text"]')).toHaveText(['alpha', 'beta']);
    });

    test('axe: tags focusable, editor open', async ({ page }) => {
      await setContent(page, TWO_TAGS);
      await page.locator('[data-part="tag-text"]').first().dblclick();
      await expect(page.locator('[data-part="tag-edit-input"]')).toBeVisible();
      expect((await runAxe(page)).violations).toEqual([]);
    });
  });

  test.describe('keyboard at the limit, refused Tab, required', () => {
    test('at maxTags the input keeps focus and the tags stay removable by keyboard', async ({
      page,
    }) => {
      await setContent(
        page,
        `<empty-tortilla-tag-input label="T" max-tags="2"></empty-tortilla-tag-input>`,
      );
      const input = page.locator('[data-part="input"]');
      await input.click();
      await page.keyboard.type('a');
      await page.keyboard.press('Enter');
      await page.keyboard.type('b');
      await page.keyboard.press('Enter');
      await expect(input).toBeFocused();
      await expect(input).toBeEnabled();
      const rejects = await spyOnEvent(page, 'emptyTortillaTagInputReject');
      await page.keyboard.type('c');
      await page.keyboard.press('Enter');
      expect(await rejects()).toEqual([{ tag: 'c', reason: 'max', message: 'Up to 2 tags' }]);
      await expect(page.locator('[data-part="announcer"]')).toHaveText('Up to 2 tags');
      await expect(page.locator('[data-part="tag"]')).toHaveCount(2);
      await page.keyboard.press('Control+a');
      await page.keyboard.press('Backspace');
      await page.keyboard.press('ArrowLeft');
      await page.keyboard.press('Backspace');
      await expect(page.locator('[data-part="tag-text"]')).toHaveText(['a']);
    });

    test('a refused Tab moves focus on, leaving the text in place', async ({ page }) => {
      await setContent(
        page,
        `<button id="before">before</button>
         <empty-tortilla-tag-input label="T"></empty-tortilla-tag-input>
         <button id="after">after</button>
         <script>document.querySelector('empty-tortilla-tag-input').defaultValue = ['a'];</script>`,
      );
      const input = page.locator('[data-part="input"]');
      await input.click();
      const rejects = await spyOnEvent(page, 'emptyTortillaTagInputReject');
      await page.keyboard.type('a');
      await page.keyboard.press('Tab');
      await expect(page.locator('#after')).toBeFocused();
      await expect(input).toHaveValue('a');
      // One refusal, not one for the Tab and another for the blur it causes.
      expect(await rejects()).toHaveLength(1);
      await page.keyboard.press('Shift+Tab');
      await expect(input).toBeFocused();
      await page.keyboard.press('Shift+Tab');
      await expect(page.locator('#before')).toBeFocused();
    });

    test('a refused edit is cancelled when the editor loses focus, and focus leaves', async ({
      page,
    }) => {
      await setContent(
        page,
        `<empty-tortilla-tag-input label="T" editable></empty-tortilla-tag-input>
         <button id="after">after</button>
         <script>document.querySelector('empty-tortilla-tag-input').defaultValue = ['a', 'b'];</script>`,
      );
      await page.locator('[data-part="input"]').click();
      await page.keyboard.press('ArrowLeft');
      await page.keyboard.press('F2');
      const editor = page.locator('[data-part="tag-edit-input"]');
      await expect(editor).toBeFocused();
      await page.keyboard.press('Control+a');
      await page.keyboard.type('a');
      await page.keyboard.press('Tab');
      await expect(editor).toHaveCount(0);
      await expect(page.locator('[data-part="tag-text"]')).toHaveText(['a', 'b']);
      await expect(page.locator('[data-part="announcer"]')).toHaveText('a is already added');
      // Wait a frame: nothing pulls focus back; Tab went on to the next stop, the input.
      await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r(null))));
      await expect(page.locator('[data-part="input"]')).toBeFocused();

      // A click elsewhere is the same.
      await page.locator('[data-part="tag-text"]').nth(1).dblclick();
      await expect(editor).toBeFocused();
      await page.keyboard.press('Control+a');
      await page.keyboard.type('a');
      await page.locator('#after').click();
      await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r(null))));
      await expect(page.locator('#after')).toBeFocused();
      await expect(page.locator('[data-part="tag-text"]')).toHaveText(['a', 'b']);
    });

    test('required with no tags blocks a native submit on the input with requiredMessage', async ({
      page,
    }) => {
      await exposeInternals(page);
      await setContent(
        page,
        `<form><empty-tortilla-tag-input label="T" name="t" required></empty-tortilla-tag-input>
         <button type="submit">Go</button></form>`,
      );
      const blocked = await submitNatively(page, 'empty-tortilla-tag-input', '[data-part="input"]');
      expect(blocked.submitted).toBe(false);
      expect(blocked.focusOnAnchor).toBe(true);
      expect(blocked.validationMessage).toBe('Add at least one tag');
      await page.keyboard.type('x');
      await page.keyboard.press('Enter');
      const sent = await submitNatively(page, 'empty-tortilla-tag-input', '[data-part="input"]');
      expect(sent.submitted).toBe(true);
    });
  });
});
