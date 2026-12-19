import { test, expect } from '../../../e2e-fixtures';
import { setContent } from '../../../e2e-utils';

const COMPOSER = (attrs = '') =>
  `<empty-tortilla-chat-composer aria-label="Message" ${attrs}></empty-tortilla-chat-composer>`;
const withinForm = (body: string) => `<form id="f">${body}<button type="submit">go</button></form>`;
const formData = (page: import('@playwright/test').Page, id: string, name: string) =>
  page.evaluate(
    ([f, n]) =>
      new FormData(document.getElementById(f) as HTMLFormElement)
        .getAll(n)
        .map((v) => (typeof v === 'string' ? v : `file:${(v as File).name}`)),
    [id, name],
  );
const box = 'textarea[data-part="input"]';

test.describe('empty-tortilla-chat-composer — the host submits', () => {
  test('a name set as a property submits; the composed box is in no form', async ({ page }) => {
    await setContent(page, withinForm(COMPOSER('id="c"')));
    await page.locator('#c').evaluate((el: any) => (el.name = 'message'));
    await page.locator(box).fill('Hello');
    await expect.poll(() => formData(page, 'f', 'message')).toEqual(['Hello']);
    const inner = await page.evaluate(() => ({
      elements: Array.from((document.getElementById('f') as HTMLFormElement).elements).map((e) =>
        e.tagName.toLowerCase(),
      ),
      textareaForm: (document.querySelector('empty-tortilla-textarea') as any).form,
    }));
    expect(inner.elements).toContain('empty-tortilla-chat-composer');
    for (const tag of ['empty-tortilla-textarea', 'empty-tortilla-text-field', 'textarea'])
      expect(inner.elements).not.toContain(tag);
    expect(inner.textareaForm).toBeNull();
  });

  test('form="id" submits to that form; disabled submits nothing; attachments ride along', async ({
    page,
  }) => {
    await setContent(
      page,
      `<form id="other"></form>
       <form id="f">
         ${COMPOSER('form="other" name="q" value="v"')}
         ${COMPOSER('name="d" value="x" disabled')}
         ${COMPOSER('id="att" name="m" attachments-name="files" value="with file"')}
       </form>`,
    );
    expect(await formData(page, 'other', 'q')).toEqual(['v']);
    expect(await formData(page, 'f', 'q')).toEqual([]);
    expect(await formData(page, 'f', 'd')).toEqual([]);
    await page
      .locator('#att input[type="file"]')
      .setInputFiles({ name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.alloc(8) });
    await expect.poll(() => formData(page, 'f', 'files')).toEqual(['file:notes.txt']);
    expect(await formData(page, 'f', 'm')).toEqual(['with file']);
  });

  test('reset returns to defaultValue and fires Change once', async ({ page }) => {
    await setContent(page, withinForm(COMPOSER('name="m" default-value="Hi"')));
    await page.locator(box).fill('Typed');
    await page.locator(box).blur();
    const changes = await page.evaluate(() => {
      const el = document.querySelector('empty-tortilla-chat-composer')!;
      const seen: string[] = [];
      el.addEventListener('emptyTortillaChatComposerChange', (e) =>
        seen.push((e as CustomEvent<string>).detail),
      );
      document.querySelector<HTMLFormElement>('#f')!.reset();
      document.querySelector<HTMLFormElement>('#f')!.reset();
      return seen;
    });
    expect(changes).toEqual(['Hi']);
    await expect(page.locator(box)).toHaveValue('Hi');
    expect(await formData(page, 'f', 'm')).toEqual(['Hi']);
  });

  test('Change carries the text; preventing it puts back the text from focus', async ({ page }) => {
    await setContent(page, withinForm(COMPOSER('name="m" value="first"')));
    await page.evaluate(() => {
      const el = document.querySelector('empty-tortilla-chat-composer')!;
      (window as any).__seen = [];
      el.addEventListener('emptyTortillaChatComposerChange', (e) => {
        (window as any).__seen.push((e as CustomEvent).detail);
        e.preventDefault();
      });
    });
    await page.locator(box).fill('second');
    await page.locator(box).blur();
    expect(await page.evaluate(() => (window as any).__seen)).toEqual(['second']);
    await expect(page.locator(box)).toHaveValue('first');
    expect(await formData(page, 'f', 'm')).toEqual(['first']);
  });

  test('no event at load; writing the old text back in an Input listener restores the box', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      (window as any).__events = [];
      for (const name of ['emptyTortillaChatComposerInput', 'emptyTortillaChatComposerChange'])
        document.addEventListener(name, () => (window as any).__events.push(name), true);
    });
    await setContent(page, COMPOSER('default-value="12"'));
    expect(await page.evaluate(() => (window as any).__events)).toEqual([]);
    await page.evaluate(() => {
      const el = document.querySelector('empty-tortilla-chat-composer') as any;
      el.addEventListener('emptyTortillaChatComposerInput', (e: CustomEvent<string>) => {
        el.value = e.detail.replace(/\D/g, '');
      });
    });
    await page.locator(box).press('End');
    await page.keyboard.type('3x');
    await expect(page.locator(box)).toHaveValue('123');
  });

  test('required: the host is invalid until there is text; a <label for> names the box', async ({
    page,
  }) => {
    await setContent(
      page,
      `<label for="ext">Your message</label>
       <form id="f">
         <empty-tortilla-chat-composer id="ext" name="m" required required-message="Écrivez"></empty-tortilla-chat-composer>
       </form>`,
    );
    const state = () =>
      page.locator('#ext').evaluate((el: any) => [el.checkValidity(), el.validationMessage]);
    expect(await state()).toEqual([false, 'Écrivez']);
    await expect(page.getByRole('textbox', { name: 'Your message' })).toBeVisible();
    await page.getByText('Your message').click();
    await expect(page.locator(box)).toBeFocused();
    await page.keyboard.type('ok');
    expect(await state()).toEqual([true, '']);
  });

  test('a restored state puts the text back, with no event', async ({ page }) => {
    await setContent(page, withinForm(COMPOSER('name="m"')));
    const fired = await page.evaluate(() => {
      const el = document.querySelector('empty-tortilla-chat-composer') as any;
      let n = 0;
      el.addEventListener('emptyTortillaChatComposerChange', () => n++);
      el.formStateRestoreCallback(JSON.stringify(['restored']), 'restore');
      return n;
    });
    expect(fired).toBe(0);
    await expect(page.locator(box)).toHaveValue('restored');
  });

  test('rich mode: a name set as a property submits the sanitised HTML', async ({ page }) => {
    await setContent(page, withinForm(COMPOSER('id="c" rich-text')));
    await page.locator('#c').evaluate((el: any) => (el.name = 'm'));
    await page.locator('[data-part="editor"]').click();
    await page.keyboard.type('Hi');
    await expect.poll(() => formData(page, 'f', 'm')).toEqual([expect.stringContaining('Hi')]);
    expect(
      await page.evaluate(() => (document.querySelector('empty-tortilla-rich-text') as any).form),
    ).toBeNull();
  });
});
