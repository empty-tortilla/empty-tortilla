import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe, spyOnEvent } from '../../../e2e-utils';

const PAGE = (attrs = '') => `
<button id="before" type="button">Before</button>
<empty-tortilla-focus-trap id="trap" ${attrs}>
  <button id="a" type="button">A</button>
  <input id="b" aria-label="B" />
  <button id="c" type="button">C</button>
</empty-tortilla-focus-trap>
<button id="after" type="button">After</button>
`;

test.describe('empty-tortilla-focus-trap', () => {
  test('inactive: focus passes straight through', async ({ page }) => {
    await setContent(page, PAGE());
    await page.locator('#c').focus();
    await page.keyboard.press('Tab');
    await expect(page.locator('#after')).toBeFocused();
  });

  test('active: focus moves in, Tab cycles, Shift+Tab cycles back', async ({ page }) => {
    await setContent(page, PAGE());
    await page.locator('#before').focus();
    await page.locator('#trap').evaluate((el: any) => (el.active = true));
    await expect(page.locator('#a')).toBeFocused();
    await expect(page.locator('[data-empty-tortilla-component-name="focus-trap"]')).toHaveAttribute(
      'data-state',
      'active',
    );
    await page.keyboard.press('Tab');
    await expect(page.locator('#b')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('#c')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('#a')).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(page.locator('#c')).toBeFocused();
  });

  test('deactivating returns focus to where it was', async ({ page }) => {
    await setContent(page, PAGE());
    await page.locator('#before').focus();
    await page.locator('#trap').evaluate((el: any) => (el.active = true));
    await expect(page.locator('#a')).toBeFocused();
    await page.locator('#trap').evaluate((el: any) => (el.active = false));
    await expect(page.locator('#before')).toBeFocused();
  });

  test('closeOnEscape: Escape releases the trap and reports it', async ({ page }) => {
    await setContent(page, PAGE('active close-on-escape'));
    const getEvents = await spyOnEvent(page, 'emptyTortillaFocusTrapChange');
    await expect(page.locator('#a')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.locator('#trap')).not.toHaveAttribute('active', '');
    await expect(page.locator('[data-empty-tortilla-component-name="focus-trap"]')).toHaveAttribute(
      'data-state',
      'inactive',
    );
    expect(await getEvents()).toEqual([false]);
    await page.locator('#c').focus();
    await page.keyboard.press('Tab');
    await expect(page.locator('#after')).toBeFocused();
  });

  test('closeOnEscape: a prevented Change keeps the trap on', async ({ page }) => {
    await setContent(page, PAGE('active close-on-escape'));
    await page
      .locator('#trap')
      .evaluate((el) =>
        el.addEventListener('emptyTortillaFocusTrapChange', (e) => e.preventDefault()),
      );
    await expect(page.locator('#a')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.locator('#trap')).toHaveAttribute('active', '');
    await expect(page.locator('#a')).toBeFocused();
    await page.locator('#c').focus();
    await page.keyboard.press('Tab');
    await expect(page.locator('#a')).toBeFocused();
  });

  test('removed while active, it returns focus to where it was', async ({ page }) => {
    await setContent(page, PAGE());
    await page.locator('#before').focus();
    await page.locator('#trap').evaluate((el: any) => (el.active = true));
    await expect(page.locator('#a')).toBeFocused();
    await page.locator('#trap').evaluate((el) => el.remove());
    await expect(page.locator('#before')).toBeFocused();
  });

  test('a trap with no focusable child holds focus on the wrapper', async ({ page }) => {
    await setContent(
      page,
      `<button id="before" type="button">Before</button><empty-tortilla-focus-trap id="trap" active><p>Just text</p></empty-tortilla-focus-trap>`,
    );
    await expect(page.locator('[data-empty-tortilla-component-name="focus-trap"]')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('[data-empty-tortilla-component-name="focus-trap"]')).toBeFocused();
  });

  test('contents: the parent lays out the children, Tab cycles, and the parent holds focus', async ({
    page,
  }) => {
    await setContent(
      page,
      `<button id="before" type="button">Before</button>
      <div id="panel" tabindex="-1" style="display: flex; flex-direction: column; height: 300px">
        <empty-tortilla-focus-trap id="trap" contents active>
          <button id="a" type="button">A</button>
          <div id="grow" style="flex: 1"></div>
          <button id="c" type="button">C</button>
        </empty-tortilla-focus-trap>
      </div>
      <button id="after" type="button">After</button>`,
    );
    // The panel's flex column reaches the trapped children: #grow fills it, C sits at the end.
    const panel = (await page.locator('#panel').boundingBox())!;
    const c = (await page.locator('#c').boundingBox())!;
    expect(Math.round(c.y + c.height)).toBe(Math.round(panel.y + panel.height));
    await expect(page.locator('#a')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('#c')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('#a')).toBeFocused();
    // Nothing focusable left inside: focus is held on the parent.
    await page.evaluate(() => {
      document.querySelectorAll('#trap button').forEach((b) => b.remove());
    });
    await page.keyboard.press('Tab');
    await expect(page.locator('#panel')).toBeFocused();
  });

  test('Shift+Tab from the wrapper wraps to the last child, Tab to the first', async ({ page }) => {
    await setContent(page, PAGE('active'));
    await expect(page.locator('#a')).toBeFocused();
    const wrapper = page.locator('[data-empty-tortilla-component-name="focus-trap"]');
    await wrapper.focus();
    await page.keyboard.press('Shift+Tab');
    await expect(page.locator('#c')).toBeFocused();
    await wrapper.focus();
    await page.keyboard.press('Tab');
    await expect(page.locator('#a')).toBeFocused();
  });

  test('Shift+Tab from a non-tabbable element in the middle stays inside', async ({ page }) => {
    await setContent(
      page,
      `<button id="before">Before</button>
      <empty-tortilla-focus-trap active>
        <button id="a">A</button><p id="p" tabindex="-1">Text</p><button id="c">C</button>
      </empty-tortilla-focus-trap>`,
    );
    await expect(page.locator('#a')).toBeFocused();
    await page.locator('#p').focus();
    await page.keyboard.press('Shift+Tab');
    await expect(page.locator('#a')).toBeFocused();
    await page.locator('#p').focus();
    await page.keyboard.press('Tab');
    await expect(page.locator('#c')).toBeFocused();
  });

  test('Tab wraps when the last tab stop is a roving group (tabindex="-1" items after it)', async ({
    page,
  }) => {
    await setContent(
      page,
      `<button id="before">Before</button>
      <empty-tortilla-focus-trap active>
        <button id="first">First</button>
        <div role="toolbar" aria-label="Tools">
          <button id="t1" tabindex="0">One</button><button id="t2" tabindex="-1">Two</button><button id="t3" tabindex="-1">Three</button>
        </div>
      </empty-tortilla-focus-trap>
      <button id="after">After</button>`,
    );
    await expect(page.locator('#first')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('#t1')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('#first')).toBeFocused();
  });

  test('Shift+Tab wraps when the first focusable is tabindex="-1"', async ({ page }) => {
    await setContent(
      page,
      `<button id="before">Before</button>
      <empty-tortilla-focus-trap active>
        <div role="toolbar" aria-label="Tools">
          <button id="t1" tabindex="-1">One</button><button id="t2" tabindex="0">Two</button>
        </div>
        <button id="last">Last</button>
      </empty-tortilla-focus-trap>
      <button id="after">After</button>`,
    );
    // Initial focus lands on a real tab stop, not the roving item that is out of the tab order.
    await expect(page.locator('#t2')).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(page.locator('#last')).toBeFocused();
  });

  test('a native radio group is one tab stop; Tab from the checked radio wraps', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-focus-trap active>
        <button id="first">First</button>
        <input type="radio" name="r" id="r1" aria-label="One" checked />
        <input type="radio" name="r" id="r2" aria-label="Two" />
        <input type="radio" name="r" id="r3" aria-label="Three" />
      </empty-tortilla-focus-trap>
      <button id="after">After</button>`,
    );
    await expect(page.locator('#first')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('#r1')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('#first')).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(page.locator('#r1')).toBeFocused();
  });

  test('a CSS-hidden last control is not a tab stop', async ({ page }) => {
    await setContent(
      page,
      `<style>.gone { display: none; } .ghost { visibility: hidden; }</style>
      <empty-tortilla-focus-trap active>
        <button id="first">First</button>
        <button id="second">Second</button>
        <details><summary id="sum">More</summary><button id="in-details">Inside</button></details>
        <button class="ghost">Ghost</button>
        <button class="gone">Gone</button>
      </empty-tortilla-focus-trap>
      <button id="after">After</button>`,
    );
    await expect(page.locator('#first')).toBeFocused();
    await page.locator('#sum').focus();
    await page.keyboard.press('Tab');
    await expect(page.locator('#first')).toBeFocused();
  });

  test('nested traps: only the inner one handles Tab and Escape', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-focus-trap id="outer" close-on-escape>
        <button id="o1">O1</button>
        <empty-tortilla-focus-trap id="inner" close-on-escape>
          <button id="i1">I1</button><button id="i2">I2</button>
        </empty-tortilla-focus-trap>
        <button id="o2">O2</button>
      </empty-tortilla-focus-trap>`,
    );
    await page.locator('#outer').evaluate((el: any) => (el.active = true));
    await expect(page.locator('#o1')).toBeFocused();
    await page.locator('#i1').focus();
    await page.locator('#inner').evaluate((el: any) => (el.active = true));
    await page.locator('#i2').focus();
    await page.keyboard.press('Tab');
    await expect(page.locator('#i1')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.locator('#inner')).not.toHaveAttribute('active', '');
    await expect(page.locator('#outer')).toHaveAttribute('active', '');
    await page.keyboard.press('Escape');
    await expect(page.locator('#outer')).not.toHaveAttribute('active', '');
  });

  test('stacked scroll locks: releasing one keeps the page locked, the last restores the old value', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-focus-trap id="t1" lock-scroll><button>A</button></empty-tortilla-focus-trap>
      <empty-tortilla-focus-trap id="t2" lock-scroll><button>B</button></empty-tortilla-focus-trap>`,
    );
    const overflow = () => page.evaluate(() => document.body.style.overflow);
    await page.evaluate(() => (document.body.style.overflow = 'clip'));
    await page.locator('#t1').evaluate((el: any) => (el.active = true));
    await page.locator('#t2').evaluate((el: any) => (el.active = true));
    expect(await overflow()).toBe('hidden');
    await page.locator('#t2').evaluate((el: any) => (el.active = false));
    expect(await overflow()).toBe('hidden');
    await page.locator('#t1').evaluate((el: any) => (el.active = false));
    expect(await overflow()).toBe('clip');
  });

  test('an active trap keeps trapping after it is moved in the DOM', async ({ page }) => {
    await setContent(
      page,
      `<div id="dest"><button id="z">Z</button></div>
      <empty-tortilla-focus-trap id="trap" active>
        <button id="f1">F1</button><button id="f2">F2</button>
      </empty-tortilla-focus-trap>`,
    );
    await expect(page.locator('#f1')).toBeFocused();
    await page.evaluate(() => {
      document.getElementById('dest')!.appendChild(document.getElementById('trap')!);
    });
    await page.locator('#f2').focus();
    await page.keyboard.press('Tab');
    await expect(page.locator('#f1')).toBeFocused();
  });

  test('released within two frames of activating, it does not pull focus in', async ({ page }) => {
    await setContent(page, PAGE());
    await page.locator('#before').focus();
    await page.locator('#trap').evaluate((el: any) => {
      el.active = true;
      el.active = false;
    });
    await page.evaluate(
      () =>
        new Promise((r) =>
          requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r))),
        ),
    );
    await expect(page.locator('#before')).toBeFocused();
  });

  test('Tab reaches a control inside a shadow root in the trap, and wraps from it', async ({
    page,
  }) => {
    await setContent(
      page,
      `<button id="before">Before</button>
      <empty-tortilla-focus-trap active>
        <button id="first">First</button>
        <div id="host"></div>
      </empty-tortilla-focus-trap>
      <button id="after">After</button>`,
    );
    await page.evaluate(() => {
      const host = document.getElementById('host')!;
      const root = host.attachShadow({ mode: 'open' });
      root.innerHTML = '<input id="deep" aria-label="Deep" />';
    });
    await expect(page.locator('#first')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('#deep')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('#first')).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(page.locator('#deep')).toBeFocused();
  });

  test('several shadow hosts: the Tab sequence follows their document order', async ({ page }) => {
    await setContent(
      page,
      `<button id="before">Before</button>
      <empty-tortilla-focus-trap active>
        <button id="first">First</button>
        <div id="h1"></div>
        <div id="h2"></div>
        <div id="h3"></div>
      </empty-tortilla-focus-trap>
      <button id="after">After</button>`,
    );
    await page.evaluate(() => {
      for (const id of ['h1', 'h2', 'h3']) {
        const root = document.getElementById(id)!.attachShadow({ mode: 'open' });
        root.innerHTML = `<input id="in-${id}" aria-label="${id}" />`;
      }
    });
    const deep = () =>
      page.evaluate(() => {
        let a = document.activeElement as Element | null;
        while (a?.shadowRoot?.activeElement) a = a.shadowRoot.activeElement;
        return a?.id;
      });
    await expect(page.locator('#first')).toBeFocused();
    const seq: (string | undefined)[] = [];
    for (let i = 0; i < 4; i++) {
      await page.keyboard.press('Tab');
      seq.push(await deep());
    }
    expect(seq).toEqual(['in-h1', 'in-h2', 'in-h3', 'first']);
    await page.keyboard.press('Shift+Tab');
    expect(await deep()).toBe('in-h3');
  });

  test('axe audit passes — active', async ({ page }) => {
    await setContent(page, PAGE('active'));
    expect((await runAxe(page)).violations).toEqual([]);
  });
});
