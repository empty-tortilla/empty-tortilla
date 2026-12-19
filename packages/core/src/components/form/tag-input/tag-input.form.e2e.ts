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

const addTag = async (page: import('@playwright/test').Page, text: string) => {
  await page.locator('[data-part="input"]').fill(text);
  await page.locator('[data-part="input"]').press('Enter');
};

test.describe('empty-tortilla-tag-input — the host submits', () => {
  test('a name set as a property submits one entry per tag; the input has no name', async ({
    page,
  }) => {
    await setContent(
      page,
      withinForm('<empty-tortilla-tag-input id="t" label="Skills"></empty-tortilla-tag-input>'),
    );
    await page.locator('#t').evaluate((el: any) => (el.name = 'skills'));
    expect(await formData(page, 'f', 'skills')).toEqual([]);
    await addTag(page, 'rust');
    await addTag(page, 'go');
    await expect.poll(() => formData(page, 'f', 'skills')).toEqual(['rust', 'go']);
    const inner = await page.locator('#t [data-part="input"]').evaluate((i: HTMLInputElement) => ({
      name: i.getAttribute('name'),
      form: i.form,
    }));
    expect(inner).toEqual({ name: null, form: null });
  });

  test('value as a comma-list attribute; disabled submits nothing; read-only submits', async ({
    page,
  }) => {
    await setContent(
      page,
      withinForm(`
        <empty-tortilla-tag-input name="a" label="A" value="red,blue"></empty-tortilla-tag-input>
        <empty-tortilla-tag-input name="d" label="D" value="x" disabled></empty-tortilla-tag-input>
        <empty-tortilla-tag-input id="r" name="r" label="R" value="kept" readonly required></empty-tortilla-tag-input>`),
    );
    expect(await formData(page, 'f', 'a')).toEqual(['red', 'blue']);
    expect(await formData(page, 'f', 'd')).toEqual([]);
    expect(await formData(page, 'f', 'r')).toEqual(['kept']);
    expect(await page.locator('#r').evaluate((el: any) => el.checkValidity())).toBe(true);
  });

  test('form="id" submits to that form, not the enclosing one', async ({ page }) => {
    await setContent(
      page,
      `<form id="other"></form>
       <form id="f"><empty-tortilla-tag-input form="other" name="q" label="Q" value="v"></empty-tortilla-tag-input></form>`,
    );
    expect(await formData(page, 'other', 'q')).toEqual(['v']);
    expect(await formData(page, 'f', 'q')).toEqual([]);
  });

  test('required: valueMissing with its message; a blocked submit focuses the input', async ({
    page,
  }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-tag-input id="t" name="t" label="T" required required-message="Au moins une"></empty-tortilla-tag-input>',
      ),
    );
    const state = await page.locator('#t').evaluate((el: any) => ({
      valid: el.checkValidity(),
      missing: el.validity.valueMissing,
      message: el.validationMessage,
    }));
    expect(state).toEqual({ valid: false, missing: true, message: 'Au moins une' });
    await page.locator('button[type="submit"]').click();
    await expect(page.locator('#t [data-part="input"]')).toBeFocused();
  });

  test('reset returns to defaultValue and fires Change once', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-tag-input name="t" label="T" default-value="a"></empty-tortilla-tag-input>',
      ),
    );
    await addTag(page, 'b');
    expect(await formData(page, 'f', 't')).toEqual(['a', 'b']);
    const changes = await page.evaluate(() => {
      const el = document.querySelector('empty-tortilla-tag-input')!;
      const seen: string[][] = [];
      el.addEventListener('emptyTortillaTagInputChange', (e) =>
        seen.push((e as CustomEvent<string[]>).detail),
      );
      document.querySelector<HTMLFormElement>('#f')!.reset();
      document.querySelector<HTMLFormElement>('#f')!.reset();
      return seen;
    });
    expect(changes).toEqual([['a']]);
    expect(await formData(page, 'f', 't')).toEqual(['a']);
  });

  test('a <label for> pointing at the host names the input and focuses it', async ({ page }) => {
    await setContent(
      page,
      `<label for="ext">Outside label</label><empty-tortilla-tag-input id="ext"></empty-tortilla-tag-input>`,
    );
    await expect(page.getByRole('textbox', { name: 'Outside label' })).toBeVisible();
    await page.getByText('Outside label').click();
    await expect(page.locator('#ext [data-part="input"]')).toBeFocused();
  });

  test('a host aria-label names the input', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-tag-input aria-label="Skills"></empty-tortilla-tag-input>`,
    );
    await expect(page.getByRole('textbox', { name: 'Skills' })).toBeVisible();
  });
});

test.describe('empty-tortilla-tag-input — values and events', () => {
  test('a prevented Change keeps the previous tags and the typed text', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-tag-input name="t" label="T" value="a"></empty-tortilla-tag-input>',
      ),
    );
    await page.evaluate(() =>
      document
        .querySelector('empty-tortilla-tag-input')!
        .addEventListener('emptyTortillaTagInputChange', (e) => e.preventDefault()),
    );
    await addTag(page, 'b');
    await expect(page.locator('[data-part="tag-text"]')).toHaveText(['a']);
    await expect(page.locator('[data-part="input"]')).toHaveValue('b');
    expect(await formData(page, 'f', 't')).toEqual(['a']);
  });

  test('the same list written back from outside restores the tags', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-tag-input label="T" value="a"></empty-tortilla-tag-input>',
    );
    await page.evaluate(() => {
      const el = document.querySelector('empty-tortilla-tag-input') as any;
      const kept = ['a'];
      el.value = kept;
      el.addEventListener('emptyTortillaTagInputChange', () =>
        queueMicrotask(() => (el.value = kept)),
      );
    });
    await addTag(page, 'b');
    await expect(page.locator('[data-part="tag-text"]')).toHaveText(['a']);
  });

  test('no event at load, and none for a programmatic write', async ({ page }) => {
    await page.addInitScript(() => {
      (window as any).__events = [];
      document.addEventListener(
        'emptyTortillaTagInputChange',
        () => (window as any).__events.push('change'),
        true,
      );
    });
    await setContent(
      page,
      '<empty-tortilla-tag-input label="T" default-value="a"></empty-tortilla-tag-input>',
    );
    await page.evaluate(async () => {
      const el = document.querySelector('empty-tortilla-tag-input') as any;
      el.value = ['b', 'c'];
      await el.addTag('d');
    });
    await expect(page.locator('[data-part="tag-text"]')).toHaveText(['b', 'c', 'd']);
    expect(await page.evaluate(() => (window as any).__events)).toEqual([]);
  });

  test('Enter in an empty input fires Submit, then submits; preventing it stops the submit', async ({
    page,
  }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-tag-input name="t" label="T" value="a"></empty-tortilla-tag-input>',
      ),
    );
    await page.evaluate(() => {
      const w = window as any;
      w.__log = [];
      const el = document.querySelector('empty-tortilla-tag-input')!;
      el.addEventListener('emptyTortillaTagInputSubmit', (e) => {
        w.__log.push(`submit:${(e as CustomEvent<string[]>).detail.join('|')}`);
        if (w.__block) e.preventDefault();
      });
      document.querySelector('#f')!.addEventListener('submit', (e) => {
        e.preventDefault();
        w.__log.push('form');
      });
    });
    // Enter with text adds a tag and submits nothing.
    await addTag(page, 'b');
    await page.locator('[data-part="input"]').press('Enter');
    await expect
      .poll(() => page.evaluate(() => (window as any).__log))
      .toEqual(['submit:a|b', 'form']);
    await page.evaluate(() => ((window as any).__block = true));
    await page.locator('[data-part="input"]').press('Enter');
    await expect.poll(() => page.evaluate(() => (window as any).__log.length)).toBe(3);
    await page.waitForTimeout(50); // negative check: nothing more arrives
    expect(await page.evaluate(() => (window as any).__log.at(-1))).toBe('submit:a|b');
  });
});
