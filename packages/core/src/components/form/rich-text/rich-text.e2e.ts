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

/**
 * Browser-level behaviour for `empty-tortilla-rich-text` — real editing: typing into a
 * contenteditable, a toolbar command applied to a real selection, `aria-pressed` following the
 * caret, and the value reaching a form.
 *
 * The markup contract, empty/placeholder and the locked states are covered in `rich-text.spec.ts`.
 */
const PEOPLE = [
  { value: 'ada', label: 'Ada Lovelace', description: 'Maths' },
  { value: 'alan', label: 'Alan Turing', description: 'Logic' },
  { value: 'grace', label: 'Grace Hopper', description: 'COBOL' },
];

const EDITOR = `
  <form id="frm">
    <empty-tortilla-rich-text id="rt" name="body" label="Description" placeholder="Write…">
      <button slot="toolbar" data-command="bold" id="bold">Bold</button>
      <button slot="toolbar" data-command="italic" id="italic">Italic</button>
    </empty-tortilla-rich-text>
  </form>`;

test.describe('empty-tortilla-rich-text', () => {
  test('typing updates the value, hides the placeholder, and submits with the form', async ({
    page,
  }) => {
    await setContent(page, EDITOR);
    const input = await spyOnEvent(page, 'emptyTortillaRichTextInput');
    await expect(page.locator('[data-part="placeholder"]')).toBeVisible();
    await page.locator('[data-part="editor"]').click();
    await page.keyboard.type('Hello');
    await expect.poll(async () => (await input()).length).toBeGreaterThan(0);
    await expect(page.locator('[data-part="placeholder"]')).toBeHidden();
    const submitted = await page.evaluate(() => {
      const form = document.getElementById('frm') as HTMLFormElement;
      return String(new FormData(form).get('body'));
    });
    expect(submitted).toContain('Hello');
  });

  test('a toolbar button formats the selection and reports its state', async ({ page }) => {
    await setContent(page, EDITOR);
    const editor = page.locator('[data-part="editor"]');
    await editor.click();
    await page.keyboard.type('Hello');
    await page.keyboard.press('Shift+Home');
    await page.locator('#bold').click();
    await expect
      .poll(() => editor.evaluate((el) => el.innerHTML.toLowerCase()))
      .toMatch(/<b>|<strong>|font-weight/);
    // The editor kept focus through the click, and the button reports the format is on.
    await expect(editor).toBeFocused();
    await expect(page.locator('#bold')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#italic')).toHaveAttribute('aria-pressed', 'false');
  });

  test('the toolbar is one Tab stop and the editor the next', async ({ page }) => {
    await setContent(page, `<button id="before">Before</button>${EDITOR}`);
    await page.locator('#before').focus();
    await page.keyboard.press('Tab');
    await expect(page.locator('#bold')).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('#italic')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('[data-part="editor"]')).toBeFocused();
  });

  test('change fires on blur with the HTML', async ({ page }) => {
    await setContent(page, `${EDITOR}<button id="after">After</button>`);
    const change = await spyOnEvent(page, 'emptyTortillaRichTextChange');
    await page.locator('[data-part="editor"]').click();
    await page.keyboard.type('Bye');
    await page.locator('#after').click();
    await expect.poll(async () => (await change()).length).toBe(1);
    expect(String((await change())[0])).toContain('Bye');
  });

  test('a pasted payload is sanitised before it lands, and never reaches the value', async ({
    page,
    browserName,
  }) => {
    // Firefox empties the clipboardData of a script-made ClipboardEvent; the handler is the same.
    test.skip(browserName === 'firefox', 'synthetic paste events carry no data in Firefox');
    await setContent(page, EDITOR);
    const input = await spyOnEvent(page, 'emptyTortillaRichTextInput');
    const editor = page.locator('[data-part="editor"]');
    await editor.click();
    await page.keyboard.type('Safe ');
    await editor.evaluate((el) => {
      const dt = new DataTransfer();
      dt.setData(
        'text/html',
        '<b onmouseover="window.__pwned=1">bold</b><img src=x onerror="window.__pwned=1">' +
          '<a href="javascript:window.__pwned=1">link</a><script>window.__pwned=1</script>',
      );
      dt.setData('text/plain', 'bold link');
      el.dispatchEvent(
        new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }),
      );
    });
    await expect(editor).toContainText('Safe bold');
    await expect.poll(async () => (await input()).length).toBeGreaterThan(1);
    const last = (await input()).at(-1) as string;
    expect(last).toContain('<b>bold</b>');
    expect(last).toContain('<a>link</a>');
    expect(last).not.toMatch(/onmouseover|onerror|<img|<script|javascript:/i);
    expect(await editor.evaluate((el) => el.innerHTML)).not.toMatch(
      /onmouseover|onerror|<img|<script/i,
    );
    expect(await page.evaluate(() => (window as any).__pwned)).toBeUndefined();
    // A value set from outside is cleaned the same way.
    await page.evaluate(() => {
      (document.getElementById('rt') as any).value = '<p>x</p><iframe src="javascript:1"></iframe>';
    });
    await expect.poll(() => editor.evaluate((el) => el.innerHTML)).toBe('<p>x</p>');
  });

  test('passes axe', async ({ page }) => {
    await setContent(page, EDITOR);
    expect((await runAxe(page)).violations).toEqual([]);
  });
});

test.describe('empty-tortilla-rich-text mentions', () => {
  const mount = async (page: import('@playwright/test').Page, attrs = '') => {
    await setContent(
      page,
      `<empty-tortilla-rich-text id="rt" label="Comment" ${attrs}></empty-tortilla-rich-text><button id="after">After</button>`,
    );
    await page.evaluate((people) => {
      (document.getElementById('rt') as any).options = people;
    }, PEOPLE);
    await page.locator('[data-part="editor"]').click();
  };
  const editor = (page: import('@playwright/test').Page) => page.locator('[data-part="editor"]');
  const listbox = (page: import('@playwright/test').Page) => page.locator('[data-part="listbox"]');

  test('arrows, Enter and Tab while an IME composes are left to it; a plain Enter then inserts', async ({
    page,
  }) => {
    await mount(page);
    const mention = await spyOnEvent(page, 'emptyTortillaRichTextMention');
    await page.keyboard.type('Ping @a');
    await expect(listbox(page)).toBeVisible();
    await expect(editor(page)).toHaveAttribute('aria-activedescendant', /-option-0$/);
    const active = await editor(page).getAttribute('aria-activedescendant');
    for (const composing of ['ime', 'safari'] as const) {
      expect(await dispatchKey(editor(page), { key: 'ArrowDown', composing })).toBe(false);
      expect(await dispatchKey(editor(page), { key: 'Enter', composing })).toBe(false);
      expect(await dispatchKey(editor(page), { key: 'Tab', composing })).toBe(false);
    }
    await nextFrame(page);
    await expect(editor(page)).toHaveAttribute('aria-activedescendant', active!);
    await expect(page.locator('[data-part="mention"]')).toHaveCount(0);
    await expect(listbox(page)).toBeVisible();
    expect(await mention()).toEqual([]);
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-part="mention"]')).toHaveCount(1);
  });

  test('the option aria-activedescendant names is the one aria-selected; data-state stays active', async ({
    page,
  }) => {
    await mount(page);
    await page.keyboard.type('Ping @a');
    await page.keyboard.press('ArrowDown');
    await expect(editor(page)).toHaveAttribute('aria-activedescendant', /-option-1$/);
    const options = page.locator('[data-part="option"]');
    await expect(options.nth(1)).toHaveAttribute('aria-selected', 'true');
    await expect(options.nth(1)).toHaveAttribute('data-state', 'active');
    await expect(options.nth(0)).toHaveAttribute('aria-selected', 'false');
    await expect(options.nth(2)).toHaveAttribute('aria-selected', 'false');
  });

  test('opens at a word boundary, filters, and inserts a chip the caret steps past', async ({
    page,
  }) => {
    await mount(page);
    const search = await spyOnEvent(page, 'emptyTortillaRichTextSearch');
    const mention = await spyOnEvent(page, 'emptyTortillaRichTextMention');
    await page.keyboard.type('Ping @a');
    await expect(listbox(page)).toBeVisible();
    await expect(page.locator('[data-part="option"]')).toHaveCount(3);
    await expect(editor(page)).toHaveAttribute('aria-activedescendant', /-option-0$/);
    expect(await search()).toEqual([
      { trigger: '@', query: '' },
      { trigger: '@', query: 'a' },
    ]);
    await page.keyboard.press('ArrowDown');
    await expect(editor(page)).toHaveAttribute('aria-activedescendant', /-option-1$/);
    // Narrowing the query re-filters: only Alan has "al".
    await page.keyboard.type('l');
    await expect(page.locator('[data-part="option"]')).toHaveCount(1);
    await expect(editor(page)).toHaveAttribute('aria-activedescendant', /-option-0$/);
    await page.keyboard.press('Enter');
    await expect(listbox(page)).toBeHidden();
    const chip = page.locator('[data-part="mention"]');
    await expect(chip).toHaveText('@Alan Turing');
    await expect(chip).toHaveAttribute('data-value', 'alan');
    await expect(chip).toHaveAttribute('data-trigger', '@');
    await expect(chip).toHaveAttribute('contenteditable', 'false');
    const inserted = (await mention())[0] as { option: { value: string }; value: string };
    expect(inserted.option.value).toBe('alan');
    expect(inserted.value).toContain('data-part="mention"');
    // The caret is after the chip and its space: typing on is plain text.
    await page.keyboard.type('thanks');
    await expect(editor(page)).toHaveText(/^Ping @Alan Turing\u00A0thanks$/);
    await expect(chip).toHaveText('@Alan Turing');
    // The chip is one character to the caret: Backspace over the space, then over the chip.
    await page.keyboard.press('Home');
    await page.keyboard.press('End');
    for (let i = 0; i < 'thanks'.length + 1; i++) await page.keyboard.press('Backspace');
    await expect(chip).toHaveCount(1);
    await page.keyboard.press('Backspace');
    await expect(chip).toHaveCount(0);
  });

  test('stays shut inside an email address and closes on Escape, keeping the text', async ({
    page,
  }) => {
    await mount(page);
    await page.keyboard.type('mail ada@ex');
    await expect(listbox(page)).toBeHidden();
    await page.keyboard.type(' @gr');
    await expect(listbox(page)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(listbox(page)).toBeHidden();
    await expect(editor(page)).toHaveText('mail ada@ex @gr');
  });

  test('Escape keeps the list closed when the last keystroke is reported after it', async ({
    page,
  }) => {
    await mount(page);
    await page.keyboard.type('@g');
    await expect(listbox(page)).toBeVisible();
    // One more character and Escape in the same task. The browser reports the caret move of
    // the character (`selectionchange`) a task later, so it arrives after the list was closed;
    // re-reading the same caret then must not open the list again.
    await editor(page).evaluate((el) => {
      document.execCommand('insertText', false, 'r');
      el.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
      );
    });
    await page.evaluate(
      () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
    );
    await expect(listbox(page)).toBeHidden();
    await expect(editor(page)).toHaveText('@gr');
    // Typing on is a new query, and the list comes back for it.
    await page.keyboard.type('a');
    await expect(listbox(page)).toBeVisible();
  });

  test('anchors the popup at the caret, and the pointer picks an option', async ({ page }) => {
    await mount(page);
    await page.keyboard.type('Hello there, @');
    await expect(listbox(page)).toBeVisible();
    await expect(listbox(page)).toHaveAttribute('data-anchor', 'caret');
    const editorBox = (await editor(page).boundingBox())!;
    const listBox = (await listbox(page).boundingBox())!;
    // Under the caret, which is well past the editor's start.
    expect(listBox.x).toBeGreaterThan(editorBox.x + 40);
    expect(listBox.y).toBeGreaterThanOrEqual(editorBox.y);
    await page.locator('[data-part="option"]', { hasText: 'Grace' }).click();
    await expect(page.locator('[data-part="mention"]')).toHaveText('@Grace Hopper');
    await expect(editor(page)).toBeFocused();
  });

  test('the first frame that shows the list shows it at the caret, and it never moves', async ({
    page,
  }) => {
    // In a positioned card away from the page's corner: a panel measured while still in flow is
    // placed against the card instead of the viewport, and its first frame lands off by the
    // card's offset (the twitch of a first mention, at the top left, then at the caret).
    await setContent(
      page,
      `<div style="position: relative; margin: 120px 0 0 160px; width: 420px">
        <empty-tortilla-rich-text id="rt" label="Comment"></empty-tortilla-rich-text>
      </div>`,
    );
    await page.evaluate((people) => {
      (document.getElementById('rt') as HTMLElement & { options: unknown }).options = people;
    }, PEOPLE);
    await editor(page).click();
    await page.keyboard.type('Hi ');
    const frames = await paintedListFrames(page, () => page.keyboard.type('@'));
    const caret = await page.evaluate(() => {
      const r = getSelection()!.getRangeAt(0).getBoundingClientRect();
      return [r.left, r.bottom];
    });
    expect(frames.length).toBeGreaterThan(0);
    // Below the caret (`bottom-start`, offset 0) from its first painted frame on.
    expect(Math.abs(frames[0][0] - caret[0])).toBeLessThanOrEqual(1);
    expect(Math.abs(frames[0][1] - caret[1])).toBeLessThanOrEqual(1);
    for (const frame of frames) expect(frame).toEqual(frames[0]);
  });

  test('Tab inserts while open and leaves the editor when closed; Enter breaks a line when closed', async ({
    page,
  }) => {
    await mount(page);
    await page.keyboard.type('@gr');
    await page.keyboard.press('Tab');
    await expect(page.locator('[data-part="mention"]')).toHaveText('@Grace Hopper');
    await expect(editor(page)).toBeFocused();
    await page.keyboard.press('Enter');
    await expect.poll(() => editor(page).evaluate((el) => el.innerHTML)).toMatch(/<br|<div|<p/);
    await page.keyboard.press('Tab');
    await expect(page.locator('#after')).toBeFocused();
  });

  test('the list never opens while readonly, and announces its count when it does', async ({
    page,
  }) => {
    await mount(page, 'status-template="{count} people"');
    await page.keyboard.type('@');
    await expect(page.locator('[data-part="status"]')).toHaveText('3 people');
    await page.keyboard.press('Escape');
    await page.evaluate(() => ((document.getElementById('rt') as any).readonly = true));
    await expect(editor(page)).toHaveAttribute('contenteditable', 'false');
    await page.evaluate(() => ((document.getElementById('rt') as any).readonly = false));
    await editor(page).click();
    await page.keyboard.press('End');
    await page.keyboard.type(' @');
    await expect(listbox(page)).toBeVisible();
  });

  test('a click on a chip opens the list for everyone, and a choice replaces the chip whole', async ({
    page,
  }) => {
    await mount(page);
    const clicks = await spyOnEvent(page, 'emptyTortillaRichTextMentionClick');
    await page.keyboard.type('Ping @gr');
    await page.keyboard.press('Enter');
    await page.keyboard.type('thanks');
    const chip = page.locator('[data-part="mention"]');
    await chip.click();
    await expect.poll(async () => (await clicks()).length).toBe(1);
    expect((await clicks())[0]).toMatchObject({
      trigger: '@',
      value: 'grace',
      label: '@Grace Hopper',
    });
    expect(await page.evaluate(() => window.getSelection()!.toString())).toBe('@Grace Hopper');
    // The list opens with everyone; a pointer pick replaces the chip whole.
    await expect(listbox(page)).toBeVisible();
    await expect(listbox(page).getByRole('option')).toHaveCount(3);
    await listbox(page).getByRole('option', { name: /Alan/ }).click();
    await expect(listbox(page)).toBeHidden();
    await expect(chip).toHaveCount(1);
    await expect(chip).toHaveAttribute('data-value', 'alan');
    // The space that followed the old chip is kept, not doubled.
    await expect(editor(page)).toHaveText(/^Ping @Alan Turing\u00A0thanks$/);
    // Typing over the opened chip replaces its name, keeps its trigger and narrows the list.
    await chip.click();
    await expect(listbox(page)).toBeVisible();
    await page.keyboard.type('gr');
    await expect(chip).toHaveCount(0);
    await expect(editor(page)).toHaveText(/^Ping @gr\u00A0thanks$/);
    await expect(listbox(page).getByRole('option')).toHaveCount(1);
    await page.keyboard.press('Enter');
    await expect(chip).toHaveAttribute('data-value', 'grace');
    await expect(editor(page)).toHaveText(/^Ping @Grace Hopper\u00A0thanks$/);
    // Escape closes the list and leaves the chip as it was.
    await chip.click();
    await expect(listbox(page)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(listbox(page)).toBeHidden();
    await expect(chip).toHaveAttribute('data-value', 'grace');
    // Keyboard route: select the chip with Shift+Arrow; Enter fires the same event and opens
    // the same list, and the next Enter chooses.
    await page.keyboard.press('End');
    for (let i = 0; i < 'thanks'.length + 1; i++) await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('Shift+ArrowLeft');
    expect(await page.evaluate(() => window.getSelection()!.toString())).toBe('@Grace Hopper');
    await page.keyboard.press('Enter');
    await expect.poll(async () => (await clicks()).length).toBe(4);
    expect((await clicks())[3]).toMatchObject({ value: 'grace' });
    await expect(listbox(page)).toBeVisible();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(chip).toHaveCount(1);
    await expect(chip).toHaveAttribute('data-value', 'alan');
    await expect(editor(page)).toHaveText(/^Ping @Alan Turing\u00A0thanks$/);
  });

  test('readonly: a chip click still fires, and selects nothing', async ({ page }) => {
    await mount(page);
    await page.keyboard.type('@gr');
    await page.keyboard.press('Enter');
    await page.evaluate(() => ((document.getElementById('rt') as any).readonly = true));
    const clicks = await spyOnEvent(page, 'emptyTortillaRichTextMentionClick');
    await page.locator('[data-part="mention"]').click();
    await expect.poll(async () => (await clicks()).length).toBe(1);
    expect(await page.evaluate(() => window.getSelection()!.toString())).toBe('');
    await expect(listbox(page)).toBeHidden();
  });

  test('insertHtml() puts markup at the caret and updates the value', async ({ page }) => {
    await mount(page);
    const input = await spyOnEvent(page, 'emptyTortillaRichTextInput');
    await page.keyboard.type('Done ');
    await page.evaluate(() => (document.getElementById('rt') as any).insertHtml('🎉 <em>yes</em>'));
    await expect(editor(page)).toHaveText('Done 🎉 yes');
    await expect(editor(page).locator('em')).toHaveText('yes');
    const last = (await input()).at(-1) as string;
    expect(last).toContain('<em>yes</em>');
  });

  test('passes axe with the list open', async ({ page }) => {
    await mount(page);
    await page.keyboard.type('@');
    await expect(listbox(page)).toBeVisible();
    expect((await runAxe(page)).violations).toEqual([]);
  });
});

test.describe('empty-tortilla-rich-text chrome, toolbar state and the mention list', () => {
  const MANY = Array.from({ length: 30 }, (_, i) => ({ value: `u${i}`, label: `User ${i}` }));
  const setOptions = (page: import('@playwright/test').Page, options: unknown) =>
    page.evaluate((o) => ((document.getElementById('rt') as any).options = o), options);

  test('slotted label, helper and error name and describe the editor; axe passes', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-rich-text id="rt" invalid required>
        <span slot="label">Notes</span><span slot="helper">Be brief</span><span slot="error">Too long</span>
      </empty-tortilla-rich-text>`,
    );
    const editor = page.getByRole('textbox', { name: 'Notes' });
    await expect(editor).toBeVisible();
    await expect(editor).toHaveAccessibleDescription(/Be brief.*Too long|Too long.*Be brief/);
    await expect(page.locator('[data-part="required-indicator"]')).toBeVisible();
    expect((await runAxe(page)).violations).toEqual([]);
  });

  test('aria-pressed only on toggle commands; formatBlock follows the block at the caret', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-rich-text id="rt" label="Body">
        <button slot="toolbar" data-command="bold" id="bold">Bold</button>
        <button slot="toolbar" data-command="undo" id="undo">Undo</button>
        <button slot="toolbar" data-command="removeFormat" id="clear">Clear</button>
        <button slot="toolbar" data-command="formatBlock" data-value="h2" id="h2">Heading</button>
      </empty-tortilla-rich-text>`,
    );
    const editor = page.locator('[data-part="editor"]');
    await editor.click();
    await page.keyboard.type('hello');
    await expect(page.locator('#bold')).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('#undo')).not.toHaveAttribute('aria-pressed', /.*/);
    await expect(page.locator('#clear')).not.toHaveAttribute('aria-pressed', /.*/);
    await expect(page.locator('#h2')).toHaveAttribute('aria-pressed', 'false');
    await page.locator('#h2').click();
    await expect(editor.locator('h2')).toHaveText('hello');
    await expect(page.locator('#h2')).toHaveAttribute('aria-pressed', 'true');
    await page.locator('#bold').click();
    await page.keyboard.type('!');
    await expect(page.locator('#bold')).toHaveAttribute('aria-pressed', 'true');
  });

  test('disabled: the toolbar is skipped by Tab and reports itself unavailable; axe passes', async ({
    page,
  }) => {
    await setContent(
      page,
      `<button id="before">Before</button>${EDITOR.replace('id="rt"', 'id="rt" disabled')}<button id="after">After</button>`,
    );
    await expect(page.locator('#bold')).toBeDisabled();
    await page.locator('#before').focus();
    await page.keyboard.press('Tab');
    await expect(page.locator('#after')).toBeFocused();
    expect((await runAxe(page)).violations).toEqual([]);
  });

  test('a pointer resting on a capped list does not take the active option from the keys', async ({
    page,
  }) => {
    await setContent(
      page,
      `<style>[role="listbox"] { display: block; max-height: 120px; overflow: auto; margin: 0; padding: 0; }
         [data-part="option"] { padding: 4px 8px; }</style>
       <empty-tortilla-rich-text id="rt" label="Comment"></empty-tortilla-rich-text>`,
    );
    await setOptions(page, MANY);
    const editor = page.locator('[data-part="editor"]');
    await editor.click();
    await page.keyboard.type('@');
    const list = page.locator('[role="listbox"]');
    await expect(page.locator('[data-part="option"]').first()).toBeVisible();
    // A real move onto the list: that option becomes the active one.
    const box = (await list.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await expect(editor).not.toHaveAttribute('aria-activedescendant', /-option-0$/);
    const start = Number(
      (await editor.getAttribute('aria-activedescendant'))!.match(/-option-(\d+)$/)![1],
    );
    // The pointer stays put while the keys scroll the list under it: the options sliding
    // beneath it are not a hover, so every key moves exactly one step.
    for (let i = 1; i <= 12; i++) {
      await page.keyboard.press('ArrowDown');
      await expect(editor).toHaveAttribute(
        'aria-activedescendant',
        new RegExp(`-option-${start + i}$`),
      );
    }
    expect(await list.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
  });

  /**
   * As the rows slide under a resting pointer, WebKit sends a `pointermove` at the point it
   * rests on (Chromium and Firefox send only `pointerover`). Dispatched here by hand, at the
   * coordinates of the last real move, so every engine checks it is not taken for a hover.
   */
  test('a pointermove where the pointer already rests is not a hover', async ({ page }) => {
    await setContent(
      page,
      `<style>[role="listbox"] { display: block; max-height: 120px; overflow: auto; margin: 0; padding: 0; }
         [data-part="option"] { padding: 4px 8px; }</style>
       <empty-tortilla-rich-text id="rt" label="Comment"></empty-tortilla-rich-text>`,
    );
    await setOptions(page, MANY);
    const editor = page.locator('[data-part="editor"]');
    await editor.click();
    await page.keyboard.type('@');
    const list = page.locator('[role="listbox"]');
    await expect(page.locator('[data-part="option"]').first()).toBeVisible();
    await page.evaluate(() =>
      document.addEventListener(
        'pointermove',
        (e) => ((window as any).__at = { clientX: e.clientX, clientY: e.clientY }),
        true,
      ),
    );
    const box = (await list.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await expect(editor).not.toHaveAttribute('aria-activedescendant', /-option-0$/);
    const index = async () =>
      Number((await editor.getAttribute('aria-activedescendant'))!.match(/-option-(\d+)$/)![1]);
    const start = await index();
    for (let i = 1; i <= 3; i++) await page.keyboard.press('ArrowDown');
    await expect(editor).toHaveAttribute(
      'aria-activedescendant',
      new RegExp(`-option-${start + 3}$`),
    );
    // On the row now under the pointer, which is not the active one.
    const under = await page.evaluate(() => {
      const at = (window as any).__at as { clientX: number; clientY: number };
      const row = document.elementFromPoint(at.clientX, at.clientY)!;
      row.dispatchEvent(
        new PointerEvent('pointermove', { ...at, bubbles: true, pointerType: 'mouse' }),
      );
      return Number(row.closest('[data-index]')!.getAttribute('data-index'));
    });
    expect(under).not.toBe(start + 3);
    await page.keyboard.press('ArrowDown');
    await expect(editor).toHaveAttribute(
      'aria-activedescendant',
      new RegExp(`-option-${start + 4}$`),
    );
    // A real move still hovers.
    await page.mouse.move(box.x + box.width / 2, box.y + 10);
    await expect(editor).not.toHaveAttribute(
      'aria-activedescendant',
      new RegExp(`-option-${start + 4}$`),
    );
  });

  test('the active option scrolls into view in a capped list', async ({ page }) => {
    await setContent(
      page,
      `<style>[role="listbox"] { display: block; max-height: 120px; overflow: auto; margin: 0; padding: 0; }</style>
       <empty-tortilla-rich-text id="rt" label="Comment"></empty-tortilla-rich-text>`,
    );
    await setOptions(page, MANY);
    await page.locator('[data-part="editor"]').click();
    await page.keyboard.type('@');
    await expect(page.locator('[data-part="option"]').first()).toBeVisible();
    const view = () =>
      page.evaluate(() => {
        const list = document.querySelector('[role="listbox"]')!;
        const id = document
          .querySelector('[data-part="editor"]')!
          .getAttribute('aria-activedescendant')!;
        const a = document.getElementById(id)!.getBoundingClientRect();
        const l = list.getBoundingClientRect();
        return { top: list.scrollTop, inside: a.top >= l.top - 1 && a.bottom <= l.bottom + 1 };
      });
    // One step at a time: a key that lands before the list has settled is not the subject.
    for (let i = 1; i <= 12; i++) {
      await page.keyboard.press('ArrowDown');
      await expect(page.locator('[data-part="editor"]')).toHaveAttribute(
        'aria-activedescendant',
        new RegExp(`-option-${i}$`),
      );
    }
    await expect.poll(view).toEqual({ top: expect.any(Number), inside: true });
    expect((await view()).top).toBeGreaterThan(0);
    await page.keyboard.press('End');
    await expect.poll(async () => (await view()).inside).toBe(true);
    await page.keyboard.press('Home');
    await expect.poll(view).toEqual({ top: 0, inside: true });
  });

  test('a mouse press on an option can be abandoned; a full click picks and keeps focus', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-rich-text id="rt" label="Comment"></empty-tortilla-rich-text>`,
    );
    await setOptions(page, PEOPLE);
    const editor = page.locator('[data-part="editor"]');
    await editor.click();
    await page.keyboard.type('@');
    const grace = page.locator('[data-part="option"]', { hasText: 'Grace' });
    await expect(grace).toBeVisible();
    const box = (await grace.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await expect(page.locator('[data-part="mention"]')).toHaveCount(0);
    await expect(grace).toBeVisible();
    await page.mouse.move(box.x + box.width / 2, box.y + 400);
    await page.mouse.up();
    await expect(page.locator('[data-part="mention"]')).toHaveCount(0);
    await expect(editor).toBeFocused();
    await grace.click();
    await expect(page.locator('[data-part="mention"]')).toHaveText('@Grace Hopper');
    await expect(editor).toBeFocused();
  });

  test('nothing matches: the empty text shows outside a hidden listbox; the list is named', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-rich-text id="rt" label="Comment" empty-text="Nobody found"></empty-tortilla-rich-text>`,
    );
    await setOptions(page, PEOPLE);
    await page.locator('[data-part="editor"]').click();
    await page.keyboard.type('@');
    await expect(page.getByRole('listbox', { name: 'Comment' })).toBeVisible();
    await page.keyboard.type('zzz');
    await expect(page.locator('[data-part="empty"]')).toHaveText('Nobody found');
    await expect(page.locator('[data-part="empty"]')).toBeVisible();
    await expect(page.locator('[role="listbox"]')).toBeHidden();
    expect((await runAxe(page)).violations).toEqual([]);
  });
});
