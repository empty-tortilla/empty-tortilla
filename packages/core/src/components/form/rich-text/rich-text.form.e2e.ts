import { test, expect } from '../../../e2e-fixtures';
import { setContent } from '../../../e2e-utils';

const withinForm = (body: string) => `
  <form id="f">
    ${body}
    <button type="submit">submit</button>
  </form>
`;

const formData = (page: import('@playwright/test').Page, id: string, name: string) =>
  page.evaluate(
    ([f, n]) => new FormData(document.getElementById(f) as HTMLFormElement).getAll(n),
    [id, name],
  );

const editor = '[data-part="editor"]';

test.describe('empty-tortilla-rich-text — the host submits', () => {
  test('a name set as a property submits the HTML', async ({ page }) => {
    await setContent(
      page,
      withinForm('<empty-tortilla-rich-text id="r" label="Body"></empty-tortilla-rich-text>'),
    );
    await page.locator('#r').evaluate((el: any) => (el.name = 'body'));
    await page.locator(editor).click();
    await page.keyboard.type('Hello');
    await expect
      .poll(() => formData(page, 'f', 'body'))
      .toEqual([expect.stringContaining('Hello')]);
  });

  test('form="id" submits to that form; disabled submits nothing; read-only is never invalid', async ({
    page,
  }) => {
    await setContent(
      page,
      `<form id="other"></form>
       <form id="f">
         <empty-tortilla-rich-text form="other" name="q" label="Q" value="<p>v</p>"></empty-tortilla-rich-text>
         <empty-tortilla-rich-text name="d" label="D" value="<p>x</p>" disabled></empty-tortilla-rich-text>
         <empty-tortilla-rich-text id="ro" name="r" label="R" readonly required></empty-tortilla-rich-text>
       </form>`,
    );
    expect(await formData(page, 'other', 'q')).toEqual(['<p>v</p>']);
    expect(await formData(page, 'f', 'q')).toEqual([]);
    expect(await formData(page, 'f', 'd')).toEqual([]);
    expect(await formData(page, 'f', 'r')).toEqual(['']);
    expect(await page.locator('#ro').evaluate((el: any) => el.checkValidity())).toBe(true);
  });

  test('required and the validity API; a blocked submit focuses the editor', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-rich-text id="req" name="b" label="Body" required required-message="Écrivez"></empty-tortilla-rich-text>',
      ),
    );
    const state = await page.locator('#req').evaluate((el: any) => ({
      valid: el.checkValidity(),
      missing: el.validity.valueMissing,
      message: el.validationMessage,
    }));
    expect(state).toEqual({ valid: false, missing: true, message: 'Écrivez' });
    await page.locator('button[type="submit"]').click();
    await expect(page.locator(editor)).toBeFocused();
  });

  test('reset returns to defaultValue and fires Change once', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-rich-text name="b" label="B" default-value="<p>start</p>"></empty-tortilla-rich-text>',
      ),
    );
    await page.locator(editor).click();
    await page.keyboard.press('End');
    await page.keyboard.type(' more');
    const changes = await page.evaluate(() => {
      const el = document.querySelector('empty-tortilla-rich-text')!;
      const seen: string[] = [];
      el.addEventListener('emptyTortillaRichTextChange', (e) =>
        seen.push((e as CustomEvent<string>).detail),
      );
      document.querySelector<HTMLFormElement>('#f')!.reset();
      document.querySelector<HTMLFormElement>('#f')!.reset();
      return seen;
    });
    expect(changes).toEqual(['<p>start</p>']);
    await expect(page.locator(editor)).toHaveText('start');
  });

  test('a prevented Change puts back the HTML from focus', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-rich-text name="b" label="B" value="<p>first</p>"></empty-tortilla-rich-text>',
      ),
    );
    await page.evaluate(() =>
      document
        .querySelector('empty-tortilla-rich-text')!
        .addEventListener('emptyTortillaRichTextChange', (e) => e.preventDefault()),
    );
    await page.locator(editor).click();
    await page.keyboard.press('End');
    await page.keyboard.type(' second');
    await page.locator(editor).blur();
    await expect(page.locator(editor)).toHaveText('first');
    expect(await formData(page, 'f', 'b')).toEqual(['<p>first</p>']);
  });

  test('no event at load, none for a programmatic write; a same-value write restores the editor', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      (window as any).__events = [];
      for (const name of ['emptyTortillaRichTextInput', 'emptyTortillaRichTextChange'])
        document.addEventListener(name, () => (window as any).__events.push(name), true);
    });
    await setContent(
      page,
      '<empty-tortilla-rich-text label="B" default-value="<p>a</p>"></empty-tortilla-rich-text>',
    );
    await page.evaluate(
      () => ((document.querySelector('empty-tortilla-rich-text') as any).value = '<p>b</p>'),
    );
    await expect(page.locator(editor)).toHaveText('b');
    expect(await page.evaluate(() => (window as any).__events)).toEqual([]);
    await page.locator(editor).evaluate((el) => (el.innerHTML = '<p>stale</p>'));
    await page.evaluate(
      () => ((document.querySelector('empty-tortilla-rich-text') as any).value = '<p>b</p>'),
    );
    await expect(page.locator(editor)).toHaveText('b');
  });

  test('a <label for> pointing at the host names the editor and focuses it; so does its own label', async ({
    page,
  }) => {
    await setContent(
      page,
      `<label for="ext">Outside label</label><empty-tortilla-rich-text id="ext"></empty-tortilla-rich-text>
       <empty-tortilla-rich-text id="own" label="Own label"></empty-tortilla-rich-text>`,
    );
    await expect(page.getByRole('textbox', { name: 'Outside label' })).toBeVisible();
    await page.getByText('Outside label').click();
    await expect(page.locator(`#ext ${editor}`)).toBeFocused();
    await page.getByText('Own label').click();
    await expect(page.locator(`#own ${editor}`)).toBeFocused();
  });

  test('a restored state puts the HTML back, with no event', async ({ page }) => {
    await setContent(
      page,
      withinForm('<empty-tortilla-rich-text name="b" label="B"></empty-tortilla-rich-text>'),
    );
    const fired = await page.evaluate(() => {
      const el = document.querySelector('empty-tortilla-rich-text') as any;
      let n = 0;
      el.addEventListener('emptyTortillaRichTextChange', () => n++);
      el.formStateRestoreCallback(JSON.stringify(['<p>restored</p>']), 'restore');
      return n;
    });
    expect(fired).toBe(0);
    await expect(page.locator(editor)).toHaveText('restored');
  });
});

test.describe('empty-tortilla-rich-text — sanitising in a real browser', () => {
  test('format("insertHTML") and a toolbar insertHTML never run an onerror handler', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-rich-text label="B">
         <button slot="toolbar" id="evil" data-command="insertHTML" data-value='<img src="x:" onerror="window.__pwned=1"><b>t</b>'>x</button>
       </empty-tortilla-rich-text>`,
    );
    await page.locator(editor).click();
    await page.evaluate(async () => {
      const el = document.querySelector('empty-tortilla-rich-text') as any;
      await el.format('insertHTML', '<img src="x:" onerror="window.__pwned=2">');
      await el.format('createLink', 'javascript:window.__pwned=3');
    });
    await page.locator('#evil').click();
    // negative check: no injected script ran
    await page.waitForTimeout(100);
    expect(await page.evaluate(() => (window as any).__pwned)).toBeUndefined();
    expect(await page.locator(editor).innerHTML()).not.toContain('<img');
  });

  test('an edit that adds refused markup is cleaned before it reaches the value', async ({
    page,
  }) => {
    await setContent(
      page,
      '<empty-tortilla-rich-text label="B" value="<p>a</p>"></empty-tortilla-rich-text>',
    );
    const value = await page.evaluate(() => {
      const el = document.querySelector('empty-tortilla-rich-text') as any;
      const ed = el.querySelector('[data-part="editor"]');
      const seen: string[] = [];
      el.addEventListener('emptyTortillaRichTextInput', (e: CustomEvent<string>) =>
        seen.push(e.detail),
      );
      // What a drop of HTML does: the browser inserts it, then fires input.
      ed.insertAdjacentHTML(
        'beforeend',
        '<p style="position:fixed">b<span data-x="1">c</span></p>',
      );
      ed.dispatchEvent(new InputEvent('input', { bubbles: true }));
      return { seen, value: el.value, dom: ed.innerHTML };
    });
    expect(value.seen).toEqual(['<p>a</p><p>b<span>c</span></p>']);
    expect(value.value).toBe('<p>a</p><p>b<span>c</span></p>');
    expect(value.dom).toBe(value.value);
  });

  test('a pasted table keeps its rows and cells apart', async ({ page, browserName }) => {
    test.skip(
      browserName === 'firefox',
      'Firefox drops `clipboardData` from a ClipboardEvent made by script, so this paste carries nothing',
    );
    await setContent(page, '<empty-tortilla-rich-text label="B"></empty-tortilla-rich-text>');
    await page.locator(editor).click();
    await page.evaluate(() => {
      const data = new DataTransfer();
      data.setData(
        'text/html',
        '<table><tr><td>Name</td><td>Age</td></tr><tr><td>Ada</td><td>36</td></tr></table>',
      );
      document
        .querySelector('[data-part="editor"]')!
        .dispatchEvent(
          new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }),
        );
    });
    const value = await page.evaluate(
      () => (document.querySelector('empty-tortilla-rich-text') as any).value,
    );
    expect(value).toMatch(/Name\tAge/);
    expect(value).toMatch(/Ada\t36/);
    expect(value).not.toMatch(/AgeAda/);
  });

  test('a value with nesting the parser rewrites is stable: the editor and value agree', async ({
    page,
  }) => {
    await setContent(page, '<empty-tortilla-rich-text label="B"></empty-tortilla-rich-text>');
    await page.evaluate(() => {
      const el = document.querySelector('empty-tortilla-rich-text') as any;
      el.value =
        '<p>a<table><tr><td><p>b</p></td></tr></table></p><a href="/x">c<table><tr><td><a href="/y">d</a></td></tr></table></a>';
    });
    await expect
      .poll(() =>
        page.evaluate(() => {
          const el = document.querySelector('empty-tortilla-rich-text') as any;
          return el.querySelector('[data-part="editor"]').innerHTML === el.value;
        }),
      )
      .toBe(true);
  });
});
