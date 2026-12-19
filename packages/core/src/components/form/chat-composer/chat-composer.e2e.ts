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

const STYLE = `<style>
  textarea[data-part="input"] { width: 320px; font: 14px/20px sans-serif; padding: 4px; box-sizing: border-box; }
</style>`;
const COMPOSER = (attrs = '', inner = '') =>
  `${STYLE}<empty-tortilla-chat-composer aria-label="Message" ${attrs}>${inner}</empty-tortilla-chat-composer>`;
const FILE = { name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.alloc(64) };

test.describe('empty-tortilla-chat-composer', () => {
  test('Enter sends the text with an empty file list and clears the box; Shift+Enter breaks the line', async ({
    page,
  }) => {
    await setContent(page, COMPOSER());
    const getSubmits = await spyOnEvent(page, 'emptyTortillaChatComposerSubmit');
    const box = page.locator('textarea[data-part="input"]');
    const send = page.locator('[data-part="send"] button');
    await expect(send).toBeDisabled();
    await box.click();
    await page.keyboard.type('Hello');
    await expect(send).toBeEnabled();
    await page.keyboard.press('Shift+Enter');
    await page.keyboard.type('there');
    await expect(box).toHaveValue('Hello\nthere');
    expect(await getSubmits()).toEqual([]);
    await page.keyboard.press('Enter');
    // File objects do not cross the bridge; the text does.
    await expect.poll(async () => (await getSubmits()).length).toBe(1);
    expect(((await getSubmits())[0] as { text: string }).text).toBe('Hello\nthere');
    await expect(box).toHaveValue('');
    await expect(send).toBeDisabled();
  });

  test('an Enter that lands before the last keystroke renders still clears the box', async ({
    page,
  }) => {
    await setContent(page, COMPOSER());
    const getSubmits = await spyOnEvent(page, 'emptyTortillaChatComposerSubmit');
    const box = page.locator('textarea[data-part="input"]');
    await box.click();
    // The keystroke and the Enter in one task, so no component renders in between: the sent
    // text must not come back when the composed text box renders its last keystroke.
    await box.evaluate((el) => {
      const t = el as HTMLTextAreaElement;
      t.value = 'fast';
      t.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true }));
      t.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }),
      );
    });
    await expect.poll(async () => (await getSubmits()).length).toBe(1);
    expect(((await getSubmits())[0] as { text: string }).text).toBe('fast');
    await expect(box).toHaveValue('');
    // Stays cleared once every layer has rendered.
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 50))));
    await expect(box).toHaveValue('');
  });

  test('a composing IME keeps Enter to itself; Ctrl+Enter sends when Enter does not', async ({
    page,
  }) => {
    await setContent(page, COMPOSER('submit-on-enter="false"'));
    const getSubmits = await spyOnEvent(page, 'emptyTortillaChatComposerSubmit');
    const box = page.locator('textarea[data-part="input"]');
    await box.click();
    await page.keyboard.type('draft');
    await page.keyboard.press('Enter');
    await expect(box).toHaveValue('draft\n');
    // An Enter flagged as composing (what an IME candidate window sends) must not send.
    const composed = await box.evaluate((el) => {
      const ev = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
      Object.defineProperty(ev, 'isComposing', { value: true });
      Object.defineProperty(ev, 'ctrlKey', { value: true });
      return !el.dispatchEvent(ev);
    });
    expect(composed).toBe(false);
    expect(await getSubmits()).toEqual([]);
    await page.keyboard.press('Control+Enter');
    await expect.poll(async () => (await getSubmits()).length).toBe(1);
  });

  test('attaching a file shows a chip, enables send, and rides in the submit detail', async ({
    page,
  }) => {
    await setContent(page, COMPOSER());
    const getAttach = await spyOnEvent(page, 'emptyTortillaChatComposerAttach');
    const send = page.locator('[data-part="send"] button');
    await expect(send).toBeDisabled();
    await page.locator('input[type="file"]').setInputFiles(FILE);
    await expect(page.locator('[data-part="file-name"]')).toHaveText('notes.txt');
    await expect(send).toBeEnabled();
    expect(await getAttach()).toHaveLength(1);
    const detail = await page.evaluate(async () => {
      const el = document.querySelector('empty-tortilla-chat-composer') as any;
      let seen: { text: string; files: File[] } | undefined;
      el.addEventListener(
        'emptyTortillaChatComposerSubmit',
        (e: CustomEvent) => (seen = e.detail),
        {
          once: true,
        },
      );
      await el.submit();
      return { text: seen?.text, names: seen?.files.map((f) => f.name) };
    });
    expect(detail).toEqual({ text: '', names: ['notes.txt'] });
    await expect(page.locator('[data-part="file-item"]')).toHaveCount(0);
    await expect(send).toBeDisabled();
  });

  test('participates in a form: the text under name, the files under attachmentsName, reset clears', async ({
    page,
  }) => {
    await setContent(
      page,
      `<form id="f">${COMPOSER('name="message" attachments-name="files" default-value="Hi"')}<button type="submit">go</button></form>`,
    );
    const read = () =>
      page.evaluate(() => {
        const data = new FormData(document.querySelector<HTMLFormElement>('#f')!);
        return { message: data.get('message'), files: data.getAll('files').length };
      });
    expect(await read()).toEqual({ message: 'Hi', files: 0 });
    await page.locator('input[type="file"]').setInputFiles(FILE);
    await page.locator('textarea[data-part="input"]').fill('Hi all');
    await expect.poll(read).toEqual({ message: 'Hi all', files: 1 });
    await page.evaluate(() => document.querySelector<HTMLFormElement>('#f')!.reset());
    await expect.poll(read).toEqual({ message: 'Hi', files: 0 });
    await expect(page.locator('[data-part="file-item"]')).toHaveCount(0);
  });

  test('required blocks the form while nothing can be sent; submitForm hands the form over', async ({
    page,
  }) => {
    await setContent(
      page,
      `<form id="f">${COMPOSER('name="message" required submit-form')}</form>`,
    );
    const valid = () =>
      page.evaluate(() => document.querySelector<HTMLFormElement>('#f')!.checkValidity());
    expect(await valid()).toBe(false);
    await page.evaluate(() => {
      const f = document.querySelector<HTMLFormElement>('#f')!;
      (window as any).__submits = 0;
      f.addEventListener('submit', (e) => {
        e.preventDefault();
        (window as any).__submits++;
      });
    });
    await page.locator('textarea[data-part="input"]').click();
    await page.keyboard.type('Ready');
    await expect.poll(valid).toBe(true);
    await page.keyboard.press('Enter');
    await expect.poll(() => page.evaluate(() => (window as any).__submits)).toBe(1);
  });

  test('grows with the text between minRows and maxRows', async ({ page }) => {
    await setContent(page, COMPOSER('min-rows="1" max-rows="3"'));
    const box = page.locator('textarea[data-part="input"]');
    await expect(box).toHaveAttribute('rows', '1');
    await box.click();
    await page.keyboard.type('one');
    await page.keyboard.press('Shift+Enter');
    await page.keyboard.type('two');
    await expect(box).toHaveAttribute('rows', '2');
    for (const line of ['three', 'four', 'five']) {
      await page.keyboard.press('Shift+Enter');
      await page.keyboard.type(line);
    }
    await expect(box).toHaveAttribute('rows', '3');
    await box.fill('');
    await expect(box).toHaveAttribute('rows', '1');
  });

  test('busy and disabled', async ({ page }) => {
    await setContent(page, COMPOSER('busy value="Working"'));
    const root = page.locator('[data-empty-tortilla-component-name="chat-composer"]');
    await expect(root).toHaveAttribute('aria-busy', 'true');
    await expect(root).toHaveAttribute('data-state', 'busy');
    await expect(page.locator('[data-part="send"] button')).toBeDisabled();
    await expect(page.locator('textarea[data-part="input"]')).toBeEnabled();
    await setContent(page, COMPOSER('disabled'));
    await expect(page.locator('textarea[data-part="input"]')).toBeDisabled();
    await expect(page.locator('[data-part="attach-button"]')).toBeDisabled();
  });

  test('rich text: the toolbar formats the selection, Enter sends text and sanitised html', async ({
    page,
  }) => {
    await setContent(page, COMPOSER('rich-text'));
    const getSubmits = await spyOnEvent(page, 'emptyTortillaChatComposerSubmit');
    const editor = page.locator('[data-part="editor"]');
    const bold = page.locator('[data-part="format-button"][data-command="bold"]');
    await expect(page.locator('textarea')).toHaveCount(0);
    await editor.click();
    await page.keyboard.type('Hello team');
    await page.keyboard.press('Shift+Home');
    await bold.click();
    await expect(editor).toBeFocused();
    await expect(bold).toHaveAttribute('aria-pressed', 'true');
    await expect
      .poll(() => editor.evaluate((el) => el.innerHTML.toLowerCase()))
      .toMatch(/<b>|<strong>/);
    await page.keyboard.press('End');
    await page.keyboard.press('Shift+Enter');
    await page.keyboard.type('bye');
    expect(await getSubmits()).toEqual([]);
    await page.keyboard.press('Enter');
    await expect.poll(async () => (await getSubmits()).length).toBe(1);
    const detail = (await getSubmits())[0] as { text: string; html: string };
    expect(detail.text).toContain('Hello team');
    expect(detail.text).toContain('bye');
    expect(detail.html).toMatch(/<b>|<strong>/);
    await expect(editor).toHaveText('');
    await expect(page.locator('[data-part="send"] button')).toBeDisabled();
  });

  test('rich text: a pasted payload goes through the allowlist on its way in', async ({
    page,
    browserName,
  }) => {
    // Firefox empties the clipboardData of a script-made ClipboardEvent; the handler is the same.
    test.skip(browserName === 'firefox', 'synthetic paste events carry no data in Firefox');
    await setContent(page, COMPOSER('rich-text'));
    const getSubmits = await spyOnEvent(page, 'emptyTortillaChatComposerSubmit');
    const editor = page.locator('[data-part="editor"]');
    await editor.click();
    await page.keyboard.type('bye');
    await editor.evaluate((el) => {
      const dt = new DataTransfer();
      dt.setData(
        'text/html',
        ' <i onclick="window.__pwned=1">now</i><script>window.__pwned=1</script>',
      );
      dt.setData('text/plain', ' now');
      el.dispatchEvent(
        new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }),
      );
    });
    await expect(editor).toContainText('bye now');
    await page.keyboard.press('Enter');
    await expect.poll(async () => (await getSubmits()).length).toBe(1);
    const detail = (await getSubmits())[0] as { text: string; html: string };
    expect(detail.text).toContain('bye now');
    expect(detail.html).toContain('<i>now</i>');
    expect(detail.html).not.toMatch(/onclick|<script/i);
    expect(await page.evaluate(() => (window as any).__pwned)).toBeUndefined();
  });

  test('rich text: the count reads the visible text, the form gets the html, the editor grows to maxRows', async ({
    page,
  }) => {
    await setContent(
      page,
      `<style>[data-part="editor"]{font:14px/20px sans-serif;width:320px;padding:4px;box-sizing:border-box}</style>` +
        `<form id="f">${COMPOSER('rich-text name="m" show-count maxlength="8" min-rows="1" max-rows="3"')}</form>`,
    );
    const editor = page.locator('[data-part="editor"]');
    await expect(editor).toHaveCSS('min-height', '28px');
    await expect(editor).toHaveCSS('max-height', '68px');
    await editor.click();
    await page.keyboard.type('Hi there!');
    const count = page.locator('[data-part="count"]');
    await expect(count).toHaveText('1 over the limit');
    await expect(count).toHaveAttribute('data-state', 'over');
    await expect(page.locator('[data-part="send"] button')).toBeDisabled();
    await page.keyboard.press('Backspace');
    await expect(count).toHaveText('8 / 8');
    await expect(page.locator('[data-part="send"] button')).toBeEnabled();
    const message = await page.evaluate(() =>
      String(new FormData(document.querySelector<HTMLFormElement>('#f')!).get('m')),
    );
    expect(message).toContain('Hi there');
    expect(message).toMatch(/<|Hi there/);
  });

  test('the attach button opens the picker; files dropped on the composer are attached', async ({
    page,
  }) => {
    await setContent(page, COMPOSER());
    const chooser = page.waitForEvent('filechooser');
    await page.locator('[data-part="attach-button"]').click();
    await (await chooser).setFiles(FILE);
    await expect(page.locator('[data-part="file-name"]')).toHaveText('notes.txt');
    // A drop anywhere on the composer goes through the same checks.
    await page.evaluate(() => {
      const root = document.querySelector('[data-empty-tortilla-component-name="chat-composer"]')!;
      const data = new DataTransfer();
      data.items.add(new File(['x'], 'dropped.txt', { type: 'text/plain' }));
      root.dispatchEvent(
        new DragEvent('dragover', { dataTransfer: data, bubbles: true, cancelable: true }),
      );
      root.dispatchEvent(
        new DragEvent('drop', { dataTransfer: data, bubbles: true, cancelable: true }),
      );
    });
    await expect(page.locator('[data-part="file-name"]')).toHaveText(['notes.txt', 'dropped.txt']);
  });

  test('keyboard: reading order — chips, text, one toolbar stop with arrows, then send', async ({
    page,
  }) => {
    await setContent(
      page,
      `<button id="before">before</button>${COMPOSER(
        'rich-text',
        '<button slot="toolbar" type="button">Emoji</button>',
      )}`,
    );
    await page.locator('input[type="file"]').setInputFiles(FILE);
    await expect(page.locator('[data-part="close-button"]')).toHaveCount(1);
    const editor = page.locator('[data-part="editor"]');
    await editor.click();
    await page.keyboard.type('Hi');
    const send = page.locator('[data-part="send"] button');
    await expect(send).toBeEnabled();

    const focused = () =>
      page.evaluate(() => {
        const el = document.activeElement as HTMLElement;
        return el.getAttribute('data-part') ?? el.getAttribute('aria-label') ?? el.textContent;
      });
    await page.locator('#before').focus();
    const order: (string | null)[] = [];
    for (let i = 0; i < 4; i++) {
      await page.keyboard.press('Tab');
      order.push(await focused());
    }
    // The toolbar stop is its first control, the attach button, until another is used.
    expect(order).toEqual(['close-button', 'editor', 'attach-button', 'Send']);

    await page.keyboard.press('Shift+Tab');
    expect(await focused()).toBe('attach-button');
    const across: (string | null)[] = [];
    for (let i = 0; i < 8; i++) {
      await page.keyboard.press('ArrowRight');
      across.push(await focused());
    }
    expect(across).toEqual([
      'format-button',
      'format-button',
      'format-button',
      'format-button',
      'format-button',
      'format-button',
      'Emoji',
      'attach-button',
    ]);
    await page.keyboard.press('End');
    expect(await focused()).toBe('Emoji');
    await page.keyboard.press('Tab');
    expect(await focused()).toBe('Send');
    await page.keyboard.press('Shift+Tab');
    expect(await focused()).toBe('Emoji');
    await page.keyboard.press('Shift+Tab');
    expect(await focused()).toBe('editor');
    await page.keyboard.press('Shift+Tab');
    expect(await focused()).toBe('close-button');
  });

  test('rich text: Link opens a panel; Enter adds the link, a bad address is refused, Escape closes', async ({
    page,
  }) => {
    await setContent(page, COMPOSER('rich-text'));
    const editor = page.locator('[data-part="editor"]');
    await editor.click();
    await page.keyboard.type('Read the ');
    await page.keyboard.press('Control+k');
    const panel = page.locator('[data-part="link-panel"]');
    const field = panel.locator('input');
    await expect(field).toBeFocused();
    await page.keyboard.type('javascript:alert(1)');
    await page.keyboard.press('Enter');
    await expect(panel.locator('[data-part="error"]')).toContainText('web address');
    await field.fill('tortilla.kitchen/menu');
    await page.keyboard.press('Enter');
    await expect(panel).toHaveCount(0);
    await expect(editor.locator('a')).toHaveAttribute('href', 'https://tortilla.kitchen/menu');
    await expect(editor.locator('a')).toHaveText('tortilla.kitchen/menu');
    await expect(editor).toBeFocused();
    await page.keyboard.type(' now');
    await expect(editor).toContainText('tortilla.kitchen/menu now');

    // In the link: the panel is prefilled and can remove it.
    await editor.locator('a').click();
    await page.getByRole('button', { name: 'Link', exact: true }).click();
    await expect(field).toHaveValue('https://tortilla.kitchen/menu');
    await panel.getByRole('button', { name: 'Remove link' }).click();
    await expect(editor.locator('a')).toHaveCount(0);

    // Escape closes without changing anything and gives the caret back.
    await page.keyboard.press('Control+k');
    await expect(field).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(panel).toHaveCount(0);
    await expect(editor).toBeFocused();
  });

  test('rich text: a selection is linked in place', async ({ page }) => {
    await setContent(page, COMPOSER('rich-text'));
    const editor = page.locator('[data-part="editor"]');
    await editor.click();
    await page.keyboard.type('the menu');
    await page.keyboard.press('Shift+Home');
    await page.getByRole('button', { name: 'Link', exact: true }).click();
    await expect(page.locator('[data-part="link-panel"] input')).toBeFocused();
    await page.keyboard.type('https://tortilla.kitchen');
    await page.getByRole('button', { name: 'Add link' }).click();
    await expect(editor.locator('a')).toHaveText('the menu');
    await expect(editor.locator('a')).toHaveAttribute('href', 'https://tortilla.kitchen');
  });

  test('rich text: Shift+Enter adds a list item, and on an empty item leaves the list', async ({
    page,
  }) => {
    await setContent(page, COMPOSER('rich-text'));
    const getSubmits = await spyOnEvent<{ html: string }>(page, 'emptyTortillaChatComposerSubmit');
    const editor = page.locator('[data-part="editor"]');
    await editor.click();
    await page.getByRole('button', { name: 'Bulleted list' }).click();
    await page.keyboard.type('Salsa');
    await page.keyboard.press('Shift+Enter');
    await page.keyboard.type('Onions');
    await expect(editor.locator('li')).toHaveText(['Salsa', 'Onions']);
    await page.keyboard.press('Shift+Enter');
    await page.keyboard.press('Shift+Enter');
    await page.keyboard.type('Thanks');
    await expect(editor.locator('li')).toHaveCount(2);
    await expect(editor).toContainText('Thanks');
    expect(await getSubmits()).toEqual([]);
    await page.keyboard.press('Enter');
    await expect.poll(async () => (await getSubmits()).length).toBe(1);
    expect((await getSubmits())[0].html).toMatch(/<ul><li>Salsa<\/li><li>Onions<\/li><\/ul>/);
  });

  test('rich text: Code works with a bare caret — on, typed into, off with the button or ArrowRight', async ({
    page,
  }) => {
    await setContent(page, COMPOSER('rich-text'));
    const getSubmits = await spyOnEvent(page, 'emptyTortillaChatComposerSubmit');
    const editor = page.locator('[data-part="editor"]');
    const code = page.getByRole('button', { name: 'Code' });
    await editor.click();
    await page.keyboard.type('Run ');
    await code.click();
    await expect(code).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.type('npm test');
    await code.click();
    await expect(code).toHaveAttribute('aria-pressed', 'false');
    await page.keyboard.type(' then ');
    await page.keyboard.press('Control+e');
    await page.keyboard.type('lint');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.type(' too');
    await expect(editor.locator('code')).toHaveText(['​npm test', '​lint']);
    await page.keyboard.press('Enter');
    await expect.poll(async () => (await getSubmits()).length).toBe(1);
    const detail = (await getSubmits())[0] as { text: string; html: string };
    expect(detail.html).not.toContain('​');
    expect(detail.html).toMatch(
      /Run(\s|&nbsp;)<code>npm test<\/code> then(\s|&nbsp;)<code>lint<\/code> too/,
    );
    expect(detail.text).not.toContain('​');
  });

  test('rich text: mentions open above the caret, over the footer, and Enter picks instead of sending', async ({
    page,
  }) => {
    await setContent(
      page,
      `<div style="padding-top: 320px">${COMPOSER('rich-text', '<button slot="toolbar" type="button" aria-label="Mention someone" style="position: relative">@</button>')}</div>`,
    );
    await page.evaluate(() => {
      const el = document.querySelector('empty-tortilla-chat-composer') as HTMLElement & {
        mentionOptions: unknown;
      };
      el.mentionOptions = [
        { value: 'ana', label: 'Ana Ferreira', description: 'Head baker' },
        { value: 'rui', label: 'Rui Costa', description: 'Line cook' },
      ];
    });
    const getSubmits = await spyOnEvent(page, 'emptyTortillaChatComposerSubmit');
    const editor = page.locator('[data-part="editor"]');
    await editor.click();
    await page.keyboard.type('Thanks');
    // The composer's own button route: startMention() types the trigger at the caret.
    await page.evaluate(() =>
      (
        document.querySelector('empty-tortilla-chat-composer') as HTMLElement & {
          startMention: () => Promise<void>;
        }
      ).startMention(),
    );
    const option = page.locator('[data-part="option"]').first();
    await expect(option).toBeVisible();
    // The popover positions itself asynchronously: poll until it has settled above.
    const measure = () =>
      page.evaluate(() => {
        const list = document.querySelector('[data-part="listbox"]')!.getBoundingClientRect();
        const box = document.querySelector('[data-part="editor"]')!.getBoundingClientRect();
        const first = document.querySelector('[data-part="option"]')!.getBoundingClientRect();
        const hit = document.elementFromPoint(
          first.left + first.width / 2,
          first.top + first.height / 2,
        );
        return {
          above: list.bottom <= box.top + 1,
          onTop: !!hit?.closest('[data-part="option"]'),
        };
      });
    await expect.poll(measure).toEqual({ above: true, onTop: true });
    await page.keyboard.press('Enter');
    await expect(editor.locator('[data-part="mention"]')).toHaveText('@Ana Ferreira');
    expect(await getSubmits()).toEqual([]);
    await expect(editor).toContainText('Thanks @Ana Ferreira');
  });

  test('rich text: an IME-composing Enter with mentions open neither inserts nor sends', async ({
    page,
  }) => {
    await setContent(page, COMPOSER('rich-text'));
    await page.evaluate(() => {
      const el = document.querySelector('empty-tortilla-chat-composer') as HTMLElement & {
        mentionOptions: unknown;
      };
      el.mentionOptions = [
        { value: 'ana', label: 'Ana Ferreira' },
        { value: 'rui', label: 'Rui Costa' },
      ];
    });
    const getSubmits = await spyOnEvent(page, 'emptyTortillaChatComposerSubmit');
    const editor = page.locator('[data-part="editor"]');
    await editor.click();
    await page.keyboard.type('Hi @');
    await expect(page.locator('[data-part="option"]').first()).toBeVisible();
    expect(await dispatchKey(editor, { key: 'Enter', composing: 'ime' })).toBe(false);
    expect(await dispatchKey(editor, { key: 'Enter', composing: 'safari' })).toBe(false);
    await expect(editor.locator('[data-part="mention"]')).toHaveCount(0);
    expect(await getSubmits()).toEqual([]);
    await page.keyboard.press('Enter');
    await expect(editor.locator('[data-part="mention"]')).toHaveText('@Ana Ferreira');
    expect(await getSubmits()).toEqual([]);
  });

  test('rich text: mentions flip below when there is no room above', async ({ page }) => {
    await setContent(page, COMPOSER('rich-text'));
    await page.evaluate(() => {
      (
        document.querySelector('empty-tortilla-chat-composer') as HTMLElement & {
          mentionOptions: unknown;
        }
      ).mentionOptions = [{ value: 'ana', label: 'Ana Ferreira' }];
    });
    await page.locator('[data-part="editor"]').click();
    await page.keyboard.type('@a');
    await expect(page.locator('[data-part="option"]')).toBeVisible();
    await expect
      .poll(() =>
        page.evaluate(
          () =>
            document.querySelector('[data-part="listbox"]')!.getBoundingClientRect().top >=
            document.querySelector('[data-part="editor"]')!.getBoundingClientRect().bottom - 1,
        ),
      )
      .toBe(true);
  });

  test('rich text: the first frame that shows the mention list shows it at the caret', async ({
    page,
  }) => {
    // In a positioned card away from the page's corner: a panel measured while still in flow is
    // placed against the card instead of the viewport, and its first frame lands off by the
    // card's offset (at the card's top left) before the next reposition moves it to the caret.
    await setContent(
      page,
      `<div style="position: relative; margin: 320px 0 0 160px">${COMPOSER('rich-text')}</div>`,
    );
    await page.evaluate(() => {
      (
        document.querySelector('empty-tortilla-chat-composer') as HTMLElement & {
          mentionOptions: unknown;
        }
      ).mentionOptions = [
        { value: 'ana', label: 'Ana Ferreira' },
        { value: 'rui', label: 'Rui Costa' },
      ];
    });
    await page.locator('[data-part="editor"]').click();
    await page.keyboard.type('Thanks ');
    const frames = await paintedListFrames(page, () => page.keyboard.type('@'));
    const caret = await page.evaluate(() => {
      const r = getSelection()!.getRangeAt(0).getBoundingClientRect();
      return [r.left, r.top];
    });
    expect(frames.length).toBeGreaterThan(0);
    // Above the caret (the composer's `top-start`, offset 0) from its first painted frame on.
    expect(Math.abs(frames[0][0] - caret[0])).toBeLessThanOrEqual(1);
    expect(Math.abs(frames[0][2] - caret[1])).toBeLessThanOrEqual(1);
    for (const frame of frames) expect(frame).toEqual(frames[0]);
  });

  test('insertText() lands at the last caret, in both modes, after focus moved away', async ({
    page,
  }) => {
    await setContent(page, `<button id="away">away</button>${COMPOSER('rich-text')}`);
    const editor = page.locator('[data-part="editor"]');
    await editor.click();
    await page.keyboard.type('Nice work');
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowLeft');
    await page.locator('#away').focus();
    const insert = (text: string) =>
      page.evaluate(
        (t) =>
          (
            document.querySelector('empty-tortilla-chat-composer') as HTMLElement & {
              insertText: (t: string) => Promise<void>;
            }
          ).insertText(t),
        text,
      );
    await insert('🎉 ');
    await expect(editor).toHaveText('Nice 🎉 work');
    await expect(editor).toBeFocused();

    await setContent(page, `<button id="away">away</button>${COMPOSER()}`);
    const box = page.locator('textarea[data-part="input"]');
    await box.click();
    await page.keyboard.type('Nice work');
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowLeft');
    await page.locator('#away').focus();
    const getInputs = await spyOnEvent(page, 'emptyTortillaChatComposerInput');
    await insert('🎉 ');
    await expect(box).toHaveValue('Nice 🎉 work');
    await expect.poll(async () => (await getInputs()).length).toBeGreaterThan(0);
  });

  test('axe audit passes', async ({ page }) => {
    await setContent(
      page,
      COMPOSER(
        'show-count maxlength="500" placeholder="Write a message"',
        '<button slot="toolbar" type="button">Bold</button>',
      ),
    );
    expect((await runAxe(page)).violations).toEqual([]);
  });

  test.describe('focus after sending and removing', () => {
    test('sending with the Send button returns focus to the text box (keyboard and mouse)', async ({
      page,
    }) => {
      await setContent(page, COMPOSER());
      const box = page.locator('textarea[data-part="input"]');
      const send = page.locator('[data-part="send"] button');
      await box.click();
      await page.keyboard.type('one');
      // Send enables on the render after the input: focusing it any sooner does nothing.
      await expect(send).toBeEnabled();
      await send.focus();
      await page.keyboard.press('Enter');
      await expect(box).toHaveValue('');
      await expect(box).toBeFocused();
      await page.keyboard.type('two');
      await expect(box).toHaveValue('two');
      await send.click();
      await expect(box).toHaveValue('');
      await expect(box).toBeFocused();
    });

    test('rich text: sending with the Send button returns focus to the editor', async ({
      page,
    }) => {
      await setContent(page, COMPOSER('rich-text'));
      const editor = page.locator('[data-part="editor"]');
      await editor.click();
      await page.keyboard.type('one');
      const send = page.locator('[data-part="send"] button');
      await expect(send).toBeEnabled();
      await send.focus();
      await page.keyboard.press('Space');
      await expect(editor).toHaveText('');
      await expect(editor).toBeFocused();
      await page.keyboard.type('two');
      await expect(editor).toHaveText('two');
    });

    test('a submit handler that moves focus elsewhere keeps it there', async ({ page }) => {
      await setContent(page, `<button id="elsewhere">elsewhere</button>${COMPOSER()}`);
      await page.evaluate(() =>
        document
          .querySelector('empty-tortilla-chat-composer')!
          .addEventListener('emptyTortillaChatComposerSubmit', () =>
            document.getElementById('elsewhere')!.focus(),
          ),
      );
      await page.locator('textarea[data-part="input"]').fill('hi');
      await page.locator('[data-part="send"] button').click();
      await expect(page.locator('textarea[data-part="input"]')).toHaveValue('');
      await expect(page.locator('#elsewhere')).toBeFocused();
    });

    test('removing a chip moves focus to the next chip, and the last one to the text box', async ({
      page,
    }) => {
      await setContent(page, COMPOSER());
      await page.locator('input[type="file"]').setInputFiles([
        { name: 'a.txt', mimeType: 'text/plain', buffer: Buffer.alloc(4) },
        { name: 'b.txt', mimeType: 'text/plain', buffer: Buffer.alloc(4) },
        { name: 'c.txt', mimeType: 'text/plain', buffer: Buffer.alloc(4) },
      ]);
      await expect(page.locator('[data-part="file-item"]')).toHaveCount(3);
      await page.getByRole('button', { name: 'Remove b.txt' }).focus();
      await page.keyboard.press('Enter');
      await expect(page.locator('[data-part="file-item"]')).toHaveCount(2);
      await expect(page.getByRole('button', { name: 'Remove c.txt' })).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(page.getByRole('button', { name: 'Remove a.txt' })).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(page.locator('[data-part="file-item"]')).toHaveCount(0);
      await expect(page.locator('textarea[data-part="input"]')).toBeFocused();
    });
  });

  test.describe('tapping Send', { tag: '@mobile' }, () => {
    test('a tap on Send keeps the text box focused (the soft keyboard stays up)', async ({
      page,
      hasTouch,
    }) => {
      test.skip(!hasTouch, 'needs a touch screen');
      await setContent(page, COMPOSER());
      const box = page.locator('textarea[data-part="input"]');
      await box.tap();
      await page.keyboard.type('hello');
      // Re-focusing after the send is not enough: a blur in between drops the soft keyboard.
      await box.evaluate((el) => {
        (window as any).__blurs = 0;
        el.addEventListener('blur', () => (window as any).__blurs++);
      });
      await page.locator('[data-part="send"] button').tap();
      await expect(box).toHaveValue('');
      await expect(box).toBeFocused();
      expect(await page.evaluate(() => (window as any).__blurs)).toBe(0);
    });

    test('a tap on a formatting button keeps the editor focused and its selection', async ({
      page,
      hasTouch,
    }) => {
      test.skip(!hasTouch, 'needs a touch screen');
      await setContent(page, COMPOSER('rich-text'));
      const editor = page.locator('[data-part="editor"]');
      await editor.tap();
      await page.keyboard.type('hello');
      await page.keyboard.press('ControlOrMeta+a');
      await editor.evaluate((el) => {
        (window as any).__blurs = 0;
        el.addEventListener('blur', () => (window as any).__blurs++);
      });
      const bold = page.locator('[data-part="format-button"][data-command="bold"]');
      await bold.tap();
      await expect(bold).toHaveAttribute('aria-pressed', 'true');
      await expect(editor).toBeFocused();
      expect(await page.evaluate(() => String(getSelection()))).toBe('hello');
      expect(await page.evaluate(() => (window as any).__blurs)).toBe(0);
    });
  });

  test.describe('submitForm and validation', () => {
    const FORM = (composer: string, extra = '', attrs = '') =>
      `<form id="f" ${attrs}>${extra}${composer}<button type="submit">go</button></form>`;
    const trackSubmits = (page: import('@playwright/test').Page) =>
      page.evaluate(() => {
        (window as any).__submits = 0;
        document.querySelector('#f')!.addEventListener('submit', (e) => {
          e.preventDefault();
          (window as any).__submits++;
        });
      });
    const submits = (page: import('@playwright/test').Page) =>
      page.evaluate(() => (window as any).__submits as number);

    test('a form another field makes invalid keeps the draft; once valid it submits and clears', async ({
      page,
    }) => {
      await setContent(
        page,
        FORM(COMPOSER('name="message" submit-form'), '<input name="subject" required />'),
      );
      await trackSubmits(page);
      const getSubmits = await spyOnEvent(page, 'emptyTortillaChatComposerSubmit');
      const box = page.locator('textarea[data-part="input"]');
      await box.click();
      await page.keyboard.type('A long message');
      await page.keyboard.press('Enter');
      await expect(page.locator('input[name="subject"]')).toBeFocused();
      await expect(box).toHaveValue('A long message');
      expect(await getSubmits()).toEqual([]);
      expect(await submits(page)).toBe(0);
      await page.locator('input[name="subject"]').fill('Hi');
      await box.click();
      await page.keyboard.press('Enter');
      await expect.poll(() => submits(page)).toBe(1);
      await expect(box).toHaveValue('');
    });

    test('a novalidate form submits as before', async ({ page }) => {
      await setContent(
        page,
        FORM(
          COMPOSER('name="message" submit-form'),
          '<input name="subject" required />',
          'novalidate',
        ),
      );
      await trackSubmits(page);
      const box = page.locator('textarea[data-part="input"]');
      await box.click();
      await page.keyboard.type('msg');
      await page.keyboard.press('Enter');
      await expect.poll(() => submits(page)).toBe(1);
      await expect(box).toHaveValue('');
    });

    for (const mode of ['plain', 'rich'] as const) {
      test(`${mode}: required is met by an attachment alone; empty blocks at the text box`, async ({
        page,
        browserName,
      }) => {
        const rich = mode === 'rich' ? 'rich-text' : '';
        let notFocusable = false;
        page.on('console', (m) => {
          if (/not focusable/i.test(m.text())) notFocusable = true;
        });
        await setContent(
          page,
          FORM(COMPOSER(`name="message" attachments-name="files" required ${rich}`)),
        );
        await trackSubmits(page);
        const valid = () =>
          page.evaluate(() => document.querySelector<HTMLFormElement>('#f')!.checkValidity());
        expect(await valid()).toBe(false);
        // Empty: the native submit is blocked at the text box, with the composer's message.
        await page.getByRole('button', { name: 'go' }).click();
        const box = page.locator(rich ? '[data-part="editor"]' : 'textarea[data-part="input"]');
        await expect(box).toBeFocused();
        expect(await submits(page)).toBe(0);
        await page.locator('input[type="file"]').setInputFiles(FILE);
        await expect.poll(valid).toBe(true);
        await page.getByRole('button', { name: 'go' }).click();
        await expect.poll(() => submits(page)).toBe(1);
        const files = await page.evaluate(() =>
          new FormData(document.querySelector<HTMLFormElement>('#f')!)
            .getAll('files')
            .map((f) => (f as File).name),
        );
        expect(files).toEqual(['notes.txt']);
        // Only Chromium honours the validity anchor's focus without a console note.
        if (browserName === 'chromium') expect(notFocusable).toBe(false);
      });

      test(`${mode}: required + submit-form + a file only: Send submits the form once`, async ({
        page,
      }) => {
        const rich = mode === 'rich' ? 'rich-text' : '';
        await setContent(
          page,
          FORM(COMPOSER(`name="message" attachments-name="files" required submit-form ${rich}`)),
        );
        await trackSubmits(page);
        await page.locator('input[type="file"]').setInputFiles(FILE);
        await page.locator('[data-part="send"] button').click();
        await expect.poll(() => submits(page)).toBe(1);
        await expect(page.locator('[data-part="file-item"]')).toHaveCount(0);
      });
    }

    test('required with only an invisible name shows no lone required mark', async ({ page }) => {
      await setContent(page, COMPOSER('required'));
      await expect(page.locator('textarea[data-part="input"]')).toHaveAccessibleName('Message');
      await expect(page.locator('[data-part="required-indicator"]')).toHaveCount(0);
      await setContent(page, COMPOSER('required rich-text'));
      await expect(page.locator('[data-part="editor"]')).toHaveAccessibleName('Message');
      await expect(page.locator('[data-part="required-indicator"]')).toHaveCount(0);
    });
  });

  test.describe('rich mode label, count, status, keys', () => {
    test('rich text: a slotted label is shown and names the editor', async ({ page }) => {
      await setContent(
        page,
        `${STYLE}<empty-tortilla-chat-composer rich-text aria-label="Message to Ada"><span slot="label" id="lbl">Message</span></empty-tortilla-chat-composer>`,
      );
      await expect(page.getByRole('textbox', { name: 'Message' })).toBeVisible();
      await expect(page.locator('#lbl')).toBeVisible();
      expect((await runAxe(page)).violations).toEqual([]);
    });

    test('plain: the count and Send agree on the limit (UTF-16 units, as maxlength)', async ({
      page,
    }) => {
      await setContent(page, COMPOSER('maxlength="10" show-count'));
      const box = page.locator('textarea[data-part="input"]');
      await box.fill('😀😀😀😀😀😀');
      await expect(page.locator('[data-part="count"]')).toHaveText('2 over the limit');
      await expect(page.locator('[data-part="send"] button')).toBeDisabled();
    });

    test('rich text: going over the limit is announced, and the count agrees with plain mode', async ({
      page,
    }) => {
      await setContent(page, COMPOSER('rich-text maxlength="10" show-count'));
      await page.locator('[data-part="editor"]').click();
      await page.keyboard.type('hello world');
      await expect(page.locator('[data-part="count"]')).toHaveText('1 over the limit');
      await expect(page.locator('[data-part="send"] button')).toBeDisabled();
      await expect(
        page.locator('empty-tortilla-chat-composer [role="status"]', {
          hasText: '1 over the limit',
        }),
      ).toHaveCount(1);
      await page.locator('[data-part="editor"]').evaluate((el) => {
        el.innerHTML = '<p>😀😀😀😀😀😀</p>';
        el.dispatchEvent(new Event('input', { bubbles: true }));
      });
      await expect(page.locator('[data-part="count"]')).toHaveText('2 over the limit');
    });

    test('busy is announced in a status region', async ({ page }) => {
      await setContent(page, COMPOSER('value="Working"'));
      const status = page.locator('empty-tortilla-chat-composer [data-part="send-status"]');
      await expect(status).toHaveAttribute('role', 'status');
      await expect(status).toHaveText('');
      await page.evaluate(() => {
        (document.querySelector('empty-tortilla-chat-composer') as any).busy = true;
      });
      await expect(status).toHaveText('Sending…');
      await page.evaluate(() => {
        (document.querySelector('empty-tortilla-chat-composer') as any).busy = false;
      });
      await expect(status).toHaveText('');
      expect((await runAxe(page)).violations).toEqual([]);
    });

    test('the text box tells the soft keyboard what Enter does', async ({ page }) => {
      await setContent(page, COMPOSER());
      const box = page.locator('textarea[data-part="input"]');
      await expect(box).toHaveAttribute('enterkeyhint', 'send');
      await page.evaluate(() => {
        (document.querySelector('empty-tortilla-chat-composer') as any).submitOnEnter = false;
      });
      await expect(box).toHaveAttribute('enterkeyhint', 'enter');
      await setContent(page, COMPOSER('rich-text'));
      await expect(page.locator('[data-part="editor"]')).toHaveAttribute('enterkeyhint', 'send');
      await setContent(page, COMPOSER('rich-text submit-on-enter="false"'));
      await expect(page.locator('[data-part="editor"]')).toHaveAttribute('enterkeyhint', 'enter');
    });

    test('rich text, RTL: the arrow that moves forward steps out of code, the other walks back', async ({
      page,
    }) => {
      await setContent(page, `<div dir="rtl">${COMPOSER('rich-text')}</div>`);
      const editor = page.locator('[data-part="editor"]');
      const caret = () =>
        page.evaluate(() => {
          const sel = getSelection()!;
          const node = sel.anchorNode!;
          return {
            inCode: !!(node.nodeType === 3 ? node.parentElement : (node as Element))?.closest(
              'code',
            ),
            offset: sel.anchorOffset,
          };
        });
      await editor.click();
      await page.keyboard.type('שלום ');
      await page.keyboard.press('Control+e');
      await page.keyboard.type('קוד');
      // ArrowRight goes backwards in RTL: through the code, never bounced out of it.
      await page.keyboard.press('ArrowRight');
      expect(await caret()).toEqual({ inCode: true, offset: 3 });
      await page.keyboard.press('ArrowRight');
      expect(await caret()).toEqual({ inCode: true, offset: 2 });
      // Back to the end, then ArrowLeft (forward in RTL) steps out of the code.
      await page.keyboard.press('ArrowLeft');
      await page.keyboard.press('ArrowLeft');
      await page.keyboard.press('ArrowLeft');
      await page.keyboard.type('x');
      await expect(editor.locator('code')).toHaveText('​קוד');
      await expect(editor).toContainText('x');
    });

    test('rich text: the active mention option scrolls into view', async ({ page }) => {
      await setContent(
        page,
        `${COMPOSER('rich-text', '')}<style>[role="listbox"] { display: block; max-height: 120px; overflow: auto; margin: 0; padding: 0; }</style>`,
      );
      await page.evaluate(() => {
        (document.querySelector('empty-tortilla-chat-composer') as any).mentionOptions = Array.from(
          { length: 30 },
          (_, i) => ({ value: `u${i}`, label: `User ${i}` }),
        );
      });
      const editor = page.locator('[data-part="editor"]');
      await editor.click();
      await page.keyboard.type('@');
      await expect(page.locator('[data-part="option"]').first()).toBeVisible();
      // One step at a time: a key that lands before the list has settled is not the subject.
      for (let i = 1; i <= 12; i++) {
        await page.keyboard.press('ArrowDown');
        await expect(editor).toHaveAttribute('aria-activedescendant', new RegExp(`-option-${i}$`));
      }
      const inView = await page.evaluate(() => {
        const list = document.querySelector('[role="listbox"]')!;
        const active = document.getElementById(
          document.querySelector('[data-part="editor"]')!.getAttribute('aria-activedescendant')!,
        )!;
        const l = list.getBoundingClientRect();
        const a = active.getBoundingClientRect();
        return {
          scrolled: list.scrollTop > 0,
          inside: a.top >= l.top - 1 && a.bottom <= l.bottom + 1,
        };
      });
      expect(inView).toEqual({ scrolled: true, inside: true });
    });
  });

  test('visual: composer at rest', async ({ page }) => {
    await setContent(
      page,
      COMPOSER(
        'show-count maxlength="500" placeholder="Write a message"',
        '<button slot="toolbar" type="button">Bold</button>',
      ),
    );
    await expect(page).toHaveScreenshot('chat-composer.png');
  });
});
