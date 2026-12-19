import { test, expect, type Page } from '../../../e2e-fixtures';
import { setContent, runAxe, spyOnEvent, moveElement } from '../../../e2e-utils';

/**
 * Browser-level behaviour for `empty-tortilla-infinite-scroll` — the observer, which mock-doc
 * does not have: the sentinel entering a scroll container asks for more, a finished load asks
 * again if the sentinel is still in view, and `done` stops it.
 *
 * The button path, labels and announcements are covered in `infinite-scroll.spec.ts`.
 */
const SCROLLER = (attrs = '', rows = 30) => `
  <div id="box" style="height:200px;overflow:auto;border:1px solid #ccc">
    <empty-tortilla-infinite-scroll id="is" root="#box" root-margin="0px" ${attrs}>
      <ul style="margin:0;padding:0;list-style:none">
        ${Array.from({ length: rows }, (_, i) => `<li style="height:40px">Row ${i + 1}</li>`).join('')}
      </ul>
    </empty-tortilla-infinite-scroll>
  </div>`;

const scrollToBottom = (page: Page) =>
  page.locator('#box').evaluate((el) => (el.scrollTop = el.scrollHeight));
const setProp = (page: Page, prop: string, value: unknown) =>
  page.locator('#is').evaluate((el, [p, v]) => ((el as any)[p as string] = v), [prop, value]);

test.describe('empty-tortilla-infinite-scroll', () => {
  test('does not ask while the sentinel is out of view, and asks once it scrolls in', async ({
    page,
  }) => {
    await setContent(page, SCROLLER());
    const events = await spyOnEvent(page, 'emptyTortillaInfiniteScrollLoadMore');
    // negative check: the observer has reported by now, and asked for nothing
    await page.waitForTimeout(100);
    expect(await events()).toHaveLength(0);

    await scrollToBottom(page);
    await expect.poll(async () => (await events()).length).toBe(1);
  });

  test('asks again after a load if the sentinel is still in view, and stops when done', async ({
    page,
  }) => {
    // Three short rows, so the sentinel is in view from the start. Mounted `loading`, because
    // the observer reports at once on mount — before a listener could be attached — and a
    // load in progress is exactly when a request must be swallowed.
    await setContent(page, SCROLLER('loading', 3));
    const events = await spyOnEvent(page, 'emptyTortillaInfiniteScrollLoadMore');
    // negative check: a request while loading is swallowed
    await page.waitForTimeout(100);
    expect(await events()).toHaveLength(0);

    // The load finishes without filling the box: it should ask again, rather than wait for a
    // scroll that will never come.
    await setProp(page, 'loading', false);
    await expect(page.locator('[data-part="status"]')).toHaveText('More items loaded');
    await expect.poll(async () => (await events()).length).toBe(1);

    await setProp(page, 'loading', true);
    await expect(page.locator('[data-part="status"]')).toHaveText('Loading more');
    await setProp(page, 'loading', false);
    await expect.poll(async () => (await events()).length).toBe(2);

    await setProp(page, 'done', true);
    await expect(page.locator('[data-part="status"]')).toHaveText('No more items');
    await expect(page.locator('[data-part="load-more"]')).toBeHidden();
    await expect(page.locator('[data-part="end"]')).toBeVisible();
    // negative check: done, it asks no more
    await page.waitForTimeout(100);
    expect(await events()).toHaveLength(2);
  });

  test('manual never observes; the button is the only trigger', async ({ page }) => {
    await setContent(page, SCROLLER('manual', 3));
    const events = await spyOnEvent(page, 'emptyTortillaInfiniteScrollLoadMore');
    // negative check: manual never observes
    await page.waitForTimeout(100);
    expect(await events()).toHaveLength(0);
    await page.locator('[data-part="load-more"]').click();
    expect(await events()).toHaveLength(1);
  });

  test('manual: the button keeps focus while loading, then focus moves to the first new item', async ({
    page,
  }) => {
    await setContent(page, SCROLLER('manual', 3));
    // The consumer: on request, set loading; the test then appends two rows and clears
    // loading itself, so the loading state lasts as long as the assertions need it.
    await page.locator('#is').evaluate((el) => {
      el.addEventListener('emptyTortillaInfiniteScrollLoadMore', () => {
        (el as any).loading = true;
      });
    });
    const button = page.locator('[data-part="load-more"]');
    await button.focus();
    await page.keyboard.press('Enter');
    await expect(button).toHaveAttribute('aria-disabled', 'true');
    await expect(button).toBeFocused();
    await page.locator('#is').evaluate((el) => {
      const ul = el.querySelector('ul')!;
      for (const n of [4, 5]) {
        const li = document.createElement('li');
        li.textContent = `Row ${n}`;
        ul.appendChild(li);
      }
      (el as any).loading = false;
    });
    const fourth = page.locator('li').nth(3);
    await expect(fourth).toBeFocused();
    await expect(page.locator('[data-part="status"]')).toHaveText('Items 4 to 5 loaded');
    // The temporary stop goes when focus leaves.
    await page.keyboard.press('Tab');
    await expect(fourth).not.toHaveAttribute('tabindex', '-1');
  });

  /** The consumer: a request sets `loading`; the test ends the load itself. */
  const onRequestSetLoading = (page: Page) =>
    page.locator('#is').evaluate((el) => {
      el.addEventListener(
        'emptyTortillaInfiniteScrollLoadMore',
        () => ((el as any).loading = true),
      );
    });
  const endLoad = (page: Page, rows: number[], done: boolean) =>
    page.locator('#is').evaluate(
      (el, [rows, done]) => {
        const ul = el.querySelector('ul')!;
        for (const n of rows as number[]) {
          const li = document.createElement('li');
          li.textContent = `Row ${n}`;
          ul.appendChild(li);
        }
        (el as any).loading = false;
        (el as any).done = done;
      },
      [rows, done] as const,
    );

  test('manual: an empty last page moves focus to the end message, which is the last word', async ({
    page,
  }) => {
    await setContent(page, SCROLLER('manual', 3));
    await onRequestSetLoading(page);
    await page.locator('[data-part="load-more"]').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-part="load-more"]')).toHaveAttribute('aria-disabled', 'true');
    await endLoad(page, [], true);
    const end = page.locator('[data-part="end"]');
    await expect(end).toBeFocused();
    await expect(page.locator('[data-part="status"]')).toHaveText('No more items');
    // The temporary stop goes when focus leaves.
    await end.evaluate((el) => (el as HTMLElement).blur());
    await expect(end).not.toHaveAttribute('tabindex', '-1');
  });

  test('manual: a last page with items focuses the first one and still ends on the end message', async ({
    page,
  }) => {
    await setContent(page, SCROLLER('manual', 3));
    await onRequestSetLoading(page);
    await page.locator('[data-part="load-more"]').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-part="load-more"]')).toHaveAttribute('aria-disabled', 'true');
    await endLoad(page, [4], true);
    await expect(page.locator('li').nth(3)).toBeFocused();
    await expect(page.locator('[data-part="status"]')).toHaveText('Item 4 loaded No more items');
  });

  test('done while the button has focus hands focus to the end message', async ({ page }) => {
    await setContent(page, SCROLLER('manual', 3));
    await page.locator('[data-part="load-more"]').focus();
    await setProp(page, 'done', true);
    await expect(page.locator('[data-part="end"]')).toBeFocused();
  });

  test('done cleared while the end message has focus hands focus back to the button', async ({
    page,
  }) => {
    await setContent(page, SCROLLER('manual', 3));
    await page.locator('[data-part="load-more"]').focus();
    await setProp(page, 'done', true);
    await expect(page.locator('[data-part="end"]')).toBeFocused();
    // A reset: a new filter, a reloaded list.
    await setProp(page, 'done', false);
    await expect(page.locator('[data-part="load-more"]')).toBeFocused();
    await expect(page.locator('[data-part="end"]')).toBeHidden();
    await expect(page.locator('[data-part="end"]')).not.toHaveAttribute('tabindex', '-1');
  });

  // The focus hand-over un-hides the part it focuses before the render does. When `done` flips
  // back within the same frame, that render sees no change, so the part must be put back.
  test('done set and cleared within one frame leaves the end message hidden', async ({ page }) => {
    await setContent(page, SCROLLER('manual', 3));
    await page.locator('[data-part="load-more"]').focus();
    await page.locator('#is').evaluate((el) => {
      (el as any).done = true;
      (el as any).done = false;
    });
    await expect(page.locator('[data-part="load-more"]')).toBeFocused();
    await expect(page.locator('[data-part="load-more"]')).toBeVisible();
    await expect(page.locator('[data-part="end"]')).toBeHidden();
  });

  test('done cleared and set within one frame leaves the button hidden', async ({ page }) => {
    await setContent(page, SCROLLER('manual', 3));
    await page.locator('[data-part="load-more"]').focus();
    await setProp(page, 'done', true);
    await expect(page.locator('[data-part="end"]')).toBeFocused();
    await expect(page.locator('[data-part="load-more"]')).toBeHidden();
    await page.locator('#is').evaluate((el) => {
      (el as any).done = false;
      (el as any).done = true;
    });
    await expect(page.locator('[data-part="end"]')).toBeFocused();
    await expect(page.locator('[data-part="end"]')).toBeVisible();
    await expect(page.locator('[data-part="load-more"]')).toBeHidden();
  });

  test('a load the sentinel started leaves focus on the button even when it is focused', async ({
    page,
  }) => {
    await setContent(page, SCROLLER());
    const events = await spyOnEvent(page, 'emptyTortillaInfiniteScrollLoadMore');
    await onRequestSetLoading(page);
    await page
      .locator('[data-part="load-more"]')
      .evaluate((el) => (el as HTMLElement).focus({ preventScroll: true }));
    expect(await events()).toHaveLength(0);
    await scrollToBottom(page);
    await expect.poll(async () => (await events()).length).toBe(1);
    await endLoad(page, [31, 32], false);
    await expect(page.locator('[data-part="status"]')).toHaveText('Items 31 to 32 loaded');
    await expect(page.locator('[data-part="load-more"]')).toBeFocused();
  });

  test('passes axe', async ({ page }) => {
    await setContent(page, SCROLLER());
    expect((await runAxe(page)).violations).toEqual([]);
  });
});

test.describe('empty-tortilla-infinite-scroll after a DOM move', () => {
  test('the sentinel is observed again after the list is moved', async ({ page }) => {
    await setContent(page, SCROLLER());
    const events = await spyOnEvent(page, 'emptyTortillaInfiniteScrollLoadMore');
    await moveElement(page, '#box');
    await scrollToBottom(page);
    await expect.poll(async () => (await events()).length).toBe(1);
  });

  test('an observer option changed while detached creates no observer until reattached', async ({
    page,
  }) => {
    await setContent(page, SCROLLER());
    const created = await page.evaluate(() => {
      const IO = window.IntersectionObserver;
      (window as any).__created = 0;
      window.IntersectionObserver = class extends IO {
        constructor(cb: IntersectionObserverCallback, init?: IntersectionObserverInit) {
          super(cb, init);
          (window as any).__created++;
        }
      };
      const box = document.querySelector('#box')!;
      const el = box.querySelector('empty-tortilla-infinite-scroll') as any;
      (window as any).__box = box;
      box.remove();
      // Would create an observer on a detached sentinel that the teardown never sees.
      el.rootMargin = '0px 0px 50px 0px';
      el.manual = false;
      return new Promise<number>((r) => setTimeout(() => r((window as any).__created), 50));
    });
    expect(created).toBe(0);
    const events = await spyOnEvent(page, 'emptyTortillaInfiniteScrollLoadMore');
    await page.evaluate(() => document.querySelector('main')!.appendChild((window as any).__box));
    expect(await page.evaluate(() => (window as any).__created)).toBe(1);
    await scrollToBottom(page);
    await expect.poll(async () => (await events()).length).toBe(1);
  });
});
