import { test, expect } from '../../../e2e-fixtures';
import { setContent } from '../../../e2e-utils';

/**
 * The page behind a modal dialog is inert (utils/outside-inert): a focus trap answers Tab, and
 * a screen reader that moves by touch sends none.
 */
const PAGE = `
  <header id="site"><a href="#home">Home</a></header>
  <main id="main">
    <button id="before">Before</button>
    <empty-tortilla-dialog id="d" heading="Settings" disable-animations>
      <button slot="trigger" id="open">Open</button>
      <button id="inside">Save</button>
    </empty-tortilla-dialog>
    <button id="after">After</button>
  </main>
`;

/** A short name for every inert element, in document order. */
const inert = (page: import('@playwright/test').Page) =>
  page.evaluate(() =>
    Array.from(document.querySelectorAll('[inert]')).map(
      (el) => el.id || el.getAttribute('data-part') || el.tagName.toLowerCase(),
    ),
  );

/** Whether an element can be reached at all: not inside an inert subtree. */
const reachable = (page: import('@playwright/test').Page, selector: string) =>
  page.evaluate((s) => !document.querySelector(s)!.closest('[inert]'), selector);

test.describe('empty-tortilla-dialog: the page behind a modal', { tag: '@mobile' }, () => {
  test('everything outside the open panel is inert, and comes back as it closes', async ({
    page,
  }) => {
    await setContent(page, PAGE);
    expect(await inert(page)).toEqual([]);
    await page.locator('#open').click();
    await expect(page.locator('#inside')).toBeVisible();
    // Siblings of the panel's ancestors, level by level; the ancestors themselves stay.
    await expect
      .poll(() => inert(page))
      .toEqual(expect.arrayContaining(['site', 'before', 'trigger-wrapper', 'after']));
    expect(await inert(page)).not.toEqual(expect.arrayContaining(['main']));
    expect(await reachable(page, '#inside')).toBe(true);
    // Not by script either: an inert element takes no focus.
    expect(
      await page.evaluate(() => {
        document.getElementById('before')!.focus();
        return document.activeElement?.id;
      }),
    ).not.toBe('before');

    await page.keyboard.press('Escape');
    await expect(page.locator('#inside')).toBeHidden();
    expect(await inert(page)).toEqual([]);
    await expect(page.locator('#open')).toBeFocused();
  });

  test('focus is inside the panel before the page goes inert (the opener is never left with nothing focused)', async ({
    page,
  }) => {
    await setContent(page, PAGE);
    await page.evaluate(() => {
      const seen: string[] = [];
      (window as unknown as { seen: string[] }).seen = seen;
      new MutationObserver(() => {
        if (document.querySelector('[inert]') && !seen.length)
          seen.push(document.activeElement?.id || document.activeElement?.tagName || 'none');
      }).observe(document.body, { attributes: true, attributeFilter: ['inert'], subtree: true });
    });
    await page.locator('#open').focus();
    await page.keyboard.press('Enter');
    await expect.poll(() => inert(page)).not.toEqual([]);
    // What had focus at the moment the first element went inert: something in the panel.
    const at = await page.evaluate(() => (window as unknown as { seen: string[] }).seen[0]);
    expect(at).not.toBe('open');
    expect(at).not.toBe('BODY');
  });

  test('an element that was inert already is left as it was', async ({ page }) => {
    await setContent(page, `<aside id="off" inert>Off</aside>${PAGE}`);
    await page.locator('#open').click();
    await expect.poll(() => inert(page)).toContain('before');
    await page.keyboard.press('Escape');
    await expect.poll(() => inert(page)).toEqual(['off']);
  });

  test('data-no-inert keeps an element usable, and the toast region marks itself', async ({
    page,
  }) => {
    await setContent(
      page,
      `${PAGE}
       <empty-tortilla-toast-provider id="toasts"></empty-tortilla-toast-provider>
       <div id="shell"><p id="chrome">Chrome</p><div id="widget" data-no-inert><button id="chat">Chat</button></div></div>`,
    );
    await page.locator('#open').click();
    await expect.poll(() => inert(page)).toContain('chrome');
    expect(await reachable(page, '#chat')).toBe(true);
    expect(await reachable(page, '#toasts')).toBe(true);
    // The widget's own siblings are not kept with it.
    expect(await reachable(page, '#chrome')).toBe(false);
    await page.locator('#chat').click();
    await expect(page.locator('#chat')).toBeFocused();
  });

  test('what is added to the page while the dialog is open is inert too', async ({ page }) => {
    await setContent(page, PAGE);
    await page.locator('#open').click();
    await expect.poll(() => inert(page)).toContain('before');
    await page.evaluate(() => {
      const late = document.createElement('div');
      late.id = 'late';
      late.innerHTML = '<button>Late</button>';
      document.getElementById('main')!.appendChild(late);
    });
    await expect.poll(() => inert(page)).toContain('late');
    await page.keyboard.press('Escape');
    await expect.poll(() => inert(page)).toEqual([]);
  });

  test('a non-modal dialog leaves the page alone, and modal toggled while open follows', async ({
    page,
  }) => {
    await setContent(page, PAGE.replace('disable-animations', 'disable-animations modal="false"'));
    await page.locator('#open').click();
    await expect(page.locator('#inside')).toBeVisible();
    await page.locator('#inside').focus();
    expect(await inert(page)).toEqual([]);
    await page.evaluate(
      () => ((document.getElementById('d') as unknown as { modal: boolean }).modal = true),
    );
    await expect.poll(() => inert(page)).toContain('before');
    await page.evaluate(
      () => ((document.getElementById('d') as unknown as { modal: boolean }).modal = false),
    );
    await expect.poll(() => inert(page)).toEqual([]);
  });

  test('a second modal dialog elsewhere in the page: usable over the first, which is inert under it', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-dialog id="edit" heading="Edit" disable-animations>
         <button slot="trigger" id="open">Open</button>
         <button id="delete">Delete</button>
       </empty-tortilla-dialog>
       <empty-tortilla-alert-dialog id="confirm" heading="Delete it?" disable-animations>
         <button slot="footer" id="cancel">Cancel</button>
       </empty-tortilla-alert-dialog>`,
    );
    await page.evaluate(() => {
      document.getElementById('delete')!.addEventListener('click', () => {
        void (document.getElementById('confirm') as unknown as { show(): Promise<void> }).show();
      });
      document.getElementById('cancel')!.addEventListener('click', () => {
        void (document.getElementById('confirm') as unknown as { hide(): Promise<void> }).hide();
      });
    });
    await page.locator('#open').click();
    await page.locator('#delete').click();
    await expect(page.locator('#cancel')).toBeFocused();
    // The confirm, opened from inside the inert page, is reachable; the edit dialog is not.
    await expect.poll(() => reachable(page, '#delete')).toBe(false);
    expect(await reachable(page, '#cancel')).toBe(true);
    await page.locator('#cancel').click();
    // Back in the edit dialog, with the rest of the page inert around it again.
    await expect(page.locator('#delete')).toBeFocused();
    await expect.poll(() => reachable(page, '#cancel')).toBe(false);
    expect(await reachable(page, '#delete')).toBe(true);
    await page.keyboard.press('Escape');
    await expect.poll(() => inert(page)).toEqual([]);
    await expect(page.locator('#open')).toBeFocused();
  });

  test('a dialog nested in another: the inner one closes back onto a usable outer one', async ({
    page,
  }) => {
    await setContent(
      page,
      `<button id="page">Page</button>
       <empty-tortilla-dialog id="outer" heading="Outer" disable-animations>
         <button slot="trigger" id="open">Open</button>
         <button id="other">Other</button>
         <empty-tortilla-dialog id="inner" heading="Inner" disable-animations>
           <button slot="trigger" id="more">More</button>
           <button id="done">Done</button>
         </empty-tortilla-dialog>
       </empty-tortilla-dialog>`,
    );
    await page.locator('#open').click();
    await page.locator('#more').click();
    await expect(page.locator('#done')).toBeVisible();
    await expect.poll(() => reachable(page, '#other')).toBe(false);
    expect(await reachable(page, '#done')).toBe(true);
    await page.keyboard.press('Escape');
    await expect(page.locator('#done')).toBeHidden();
    await expect.poll(() => reachable(page, '#other')).toBe(true);
    expect(await reachable(page, '#page')).toBe(false);
    await expect(page.locator('#more')).toBeFocused();
  });

  test('removed from the page while open: the page is given back', async ({ page }) => {
    await setContent(page, PAGE);
    await page.locator('#open').click();
    await expect.poll(() => inert(page)).toContain('before');
    await page.evaluate(() => document.getElementById('d')!.remove());
    await expect.poll(() => inert(page)).toEqual([]);
  });

  test('an exit animation: the page is back as the close begins', async ({ page }) => {
    await setContent(
      page,
      `<style>
         @keyframes out { to { opacity: 0; } }
         [data-part='panel'][data-state='closing'] { animation: out 300ms linear; }
       </style>
       ${PAGE.replace(' disable-animations', '')}`,
    );
    await page.locator('#open').click();
    await expect.poll(() => inert(page)).toContain('before');
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-part="panel"]')).toHaveAttribute('data-state', 'closing');
    expect(await inert(page)).toEqual([]);
    await expect(page.locator('#open')).toBeFocused();
  });

  for (const [tag, attrs] of [
    ['empty-tortilla-sheet', 'heading="Filters"'],
    ['empty-tortilla-alert-dialog', 'heading="Delete it?"'],
  ] as const) {
    test(`${tag} inherits it`, async ({ page }) => {
      await setContent(
        page,
        `<button id="before">Before</button>
         <${tag} id="d" ${attrs} disable-animations>
           <button slot="trigger" id="open">Open</button>
           <button slot="footer" id="inside">OK</button>
         </${tag}>`,
      );
      await page.locator('#open').click();
      await expect(page.locator('#inside')).toBeVisible();
      await expect.poll(() => reachable(page, '#before')).toBe(false);
      expect(await reachable(page, '#inside')).toBe(true);
    });
  }
});
