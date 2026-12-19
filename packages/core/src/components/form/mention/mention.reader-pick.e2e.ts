import type { Page } from '@playwright/test';
import { test, expect } from '../../../e2e-fixtures';
import { setContent } from '../../../e2e-utils';

/**
 * A suggestion picked through a screen reader's activation of it (see "After the pick: the
 * field is presented again" in `utils/option-focus.ts`). TalkBack's double-tap focuses the
 * suggestion, then sends it trusted pointer and mouse events and a click; here that is
 * `focus()` followed by a real mouse click on it. The reader's cursor was on the suggestion,
 * which goes with the list, so the field is then presented again by a focus change: it loses
 * focus at the pick and takes it back 150 ms later, in silence, the caret where the pick left it.
 *
 * Every other way to pick (keys, a mouse, a finger) never leaves the field at all, which is
 * what the second half holds.
 */
const PAGE = (attrs = '') => `
  <button id="before">Before</button>
  <empty-tortilla-mention id="m" label="Comment" ${attrs}></empty-tortilla-mention>
  <button id="after">After</button>
`;

interface Entry {
  t: number;
  type: string;
  detail?: unknown;
}

async function mount(page: Page, attrs = '') {
  await setContent(page, PAGE(attrs));
  await page.evaluate(() => {
    (document.getElementById('m') as unknown as { options: unknown }).options = [
      { value: 'ada', label: 'Ada' },
      { value: 'bob', label: 'Bob' },
      { value: 'cy', label: 'Cy', disabled: true },
    ];
  });
}

const field = (page: Page) => page.locator('#m textarea, #m input').first();
const suggestions = (page: Page) => page.locator('#m [role="option"]');

/** Records the field's own focus changes, what reaches the page, and the mention's events. */
const record = (page: Page) =>
  page.evaluate(() => {
    const rec: Entry[] = [];
    (window as unknown as { rec: Entry[] }).rec = rec;
    const t0 = performance.now();
    const push = (type: string, detail?: unknown) =>
      rec.push({ t: Math.round(performance.now() - t0), type, detail });
    const el = document.querySelector('#m textarea, #m input')!;
    el.addEventListener('focusin', () => push('field:focusin'));
    el.addEventListener('focusout', () => push('field:focusout'));
    // What an ancestor (a form that checks on blur) would hear.
    for (const type of ['focusin', 'focusout'])
      document.addEventListener(type, (e) => {
        if ((e.target as Element).closest('#m')) push(`page:${type}`);
      });
    for (const kind of ['Blur', 'Focus', 'Change', 'Input']) {
      document.addEventListener(`emptyTortillaMention${kind}`, (e) => {
        const detail = (e as CustomEvent).detail;
        push(kind, typeof detail === 'string' ? detail : undefined);
      });
    }
    document.addEventListener('emptyTortillaMention', () => push('Mention'));
  });

const entries = (page: Page) =>
  page.evaluate(() => (window as unknown as { rec: Entry[] }).rec.slice());
const count = async (page: Page, type: string) =>
  (await entries(page)).filter((e) => e.type === type).length;
const activeId = (page: Page) =>
  page.evaluate(() => {
    const a = document.activeElement;
    return a === document.body ? 'body' : (a?.id ?? a?.tagName ?? null);
  });

/** Types the trigger so the list is open on every suggestion. */
async function openList(page: Page, text = 'Hi @') {
  await field(page).focus();
  await page.keyboard.type(text);
  await expect(suggestions(page).first()).toBeVisible();
}

/** What a screen reader's activation of a suggestion does: focus it, then press and click it. */
async function readerActivate(page: Page, n: number) {
  const option = suggestions(page).nth(n);
  const box = (await option.boundingBox())!;
  await option.evaluate((el: HTMLElement) => el.focus());
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
}

test.describe('mention: a suggestion picked through a screen reader', { tag: '@mobile' }, () => {
  test('the mention is inserted, the list closes, and the field loses focus and takes it back a moment later', async ({
    page,
  }) => {
    await mount(page);
    await openList(page);
    await record(page);
    await readerActivate(page, 1);

    await expect(field(page)).toHaveValue('Hi @bob ');
    await expect(suggestions(page).first()).toBeHidden();
    // It comes back by itself.
    await expect(field(page)).toBeFocused();
    const log = await entries(page);
    const out = log.filter((e) => e.type === 'field:focusout');
    const back = log.filter((e) => e.type === 'field:focusin');
    // Out to the suggestion and straight back (the hand-over), then out at the pick and back later.
    expect(out).toHaveLength(2);
    expect(back).toHaveLength(2);
    expect(back[0].t - out[0].t).toBeLessThan(50);
    const away = back[1].t - out[1].t;
    expect(away).toBeGreaterThanOrEqual(120);
    expect(away).toBeLessThan(1000);
    const pick = log.find((e) => e.type === 'Mention')!;
    expect(out[1].t).toBeGreaterThanOrEqual(pick.t);
  });

  test('focus is on the page itself in between, and on the field after', async ({ page }) => {
    await mount(page);
    await openList(page);
    await readerActivate(page, 0);
    expect(await activeId(page)).toBe('body');
    await expect(field(page)).toBeFocused();
  });

  test('the caret is after the inserted mention when the field is back, and typing goes on from there', async ({
    page,
  }) => {
    await mount(page);
    await field(page).focus();
    // A mention in the middle of a sentence: the caret must not jump to the end.
    await page.keyboard.type(' and the rest');
    await page.keyboard.press('ControlOrMeta+Home');
    await page.keyboard.type('Hi @');
    await expect(suggestions(page).first()).toBeVisible();
    await record(page);
    await readerActivate(page, 0);
    await expect.poll(() => count(page, 'field:focusin')).toBe(2);
    await expect(field(page)).toBeFocused();
    await expect(field(page)).toHaveValue('Hi @ada and the rest');
    const caret = () =>
      field(page).evaluate((el: HTMLTextAreaElement) => [el.selectionStart, el.selectionEnd]);
    expect(await caret()).toEqual(['Hi @ada '.length, 'Hi @ada '.length]);
    await page.keyboard.type('you');
    await expect(field(page)).toHaveValue('Hi @ada youand the rest');
  });

  test('nothing is emitted for that leave and return: no Blur, no Focus, no Change', async ({
    page,
  }) => {
    await mount(page);
    await openList(page);
    await record(page);
    await readerActivate(page, 1);
    await expect.poll(() => count(page, 'field:focusin')).toBe(2);
    await expect(field(page)).toBeFocused();
    const log = await entries(page);
    expect(log.filter((e) => e.type === 'Blur')).toHaveLength(0);
    expect(log.filter((e) => e.type === 'Focus')).toHaveLength(0);
    // Change is the commit on leaving the field: the user has not left.
    expect(log.filter((e) => e.type === 'Change')).toHaveLength(0);
    expect(log.filter((e) => e.type === 'Mention')).toHaveLength(1);
    // Leaving for good afterwards is reported once, with the commit.
    await page.locator('#after').focus();
    await expect.poll(() => count(page, 'Blur')).toBe(1);
    expect(await count(page, 'Change')).toBe(1);
  });

  test('none of its native focus events reaches the page: the hand-over, the leave or the return', async ({
    page,
  }) => {
    await mount(page);
    await openList(page);
    await record(page);
    await readerActivate(page, 1);
    await expect.poll(() => count(page, 'field:focusin')).toBe(2);
    await expect(field(page)).toBeFocused();
    const log = await entries(page);
    // A form that checks on blur answers a native `focusout` from its controls: it hears none.
    expect(log.filter((e) => e.type.startsWith('page:'))).toHaveLength(0);
  });

  test('focus the user puts elsewhere during the gap stays there, and the leave is then reported', async ({
    page,
  }) => {
    await mount(page);
    await openList(page);
    await record(page);
    await readerActivate(page, 1);
    expect(await activeId(page)).toBe('body');
    await page.locator('#after').focus();
    // Past the return's moment.
    await page.waitForTimeout(400);
    expect(await activeId(page)).toBe('after');
    const log = await entries(page);
    expect(log.filter((e) => e.type === 'Blur')).toHaveLength(1);
    expect(log.filter((e) => e.type === 'Change')).toHaveLength(1);
    expect(log.filter((e) => e.type === 'Focus')).toHaveLength(0);
    // The page hears of the leave after all, once.
    expect(log.filter((e) => e.type === 'page:focusout')).toHaveLength(1);
    await expect(field(page)).toHaveValue('Hi @bob ');
  });

  test('the user back in the field before the return: one visit, nothing reported', async ({
    page,
  }) => {
    await mount(page);
    await openList(page);
    await record(page);
    await readerActivate(page, 1);
    expect(await activeId(page)).toBe('body');
    await field(page).focus();
    await page.waitForTimeout(400);
    await expect(field(page)).toBeFocused();
    const log = await entries(page);
    expect(log.filter((e) => e.type === 'Blur')).toHaveLength(0);
    expect(log.filter((e) => e.type === 'Focus')).toHaveLength(0);
    expect(log.filter((e) => e.type === 'field:focusin')).toHaveLength(2);
  });

  test('removed from the page during the gap: no return, no error', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await mount(page);
    await openList(page);
    await readerActivate(page, 1);
    await page.evaluate(() => document.getElementById('m')!.remove());
    await page.waitForTimeout(400);
    expect(await activeId(page)).toBe('body');
    expect(errors).toEqual([]);
  });

  test('a disabled suggestion activated that way inserts nothing and the field keeps focus', async ({
    page,
  }) => {
    await mount(page);
    await openList(page);
    await record(page);
    await readerActivate(page, 2);
    await page.waitForTimeout(300);
    await expect(field(page)).toHaveValue('Hi @');
    await expect(field(page)).toBeFocused();
    expect(await count(page, 'Mention')).toBe(0);
    // Only the hand-over: no leave follows a pick that did not happen.
    expect(await count(page, 'field:focusout')).toBe(1);
  });

  test('a single-line field behaves the same', async ({ page }) => {
    await mount(page, 'multiline="false"');
    await page.evaluate(() => {
      (document.getElementById('m') as unknown as { multiline: boolean }).multiline = false;
    });
    await expect(page.locator('#m input')).toHaveCount(1);
    await openList(page);
    await record(page);
    await readerActivate(page, 0);
    await expect.poll(() => count(page, 'field:focusin')).toBe(2);
    await expect(field(page)).toBeFocused();
    await expect(field(page)).toHaveValue('Hi @ada ');
    expect(await count(page, 'Blur')).toBe(0);
  });
});

test.describe('mention: every other pick never leaves the field', { tag: '@mobile' }, () => {
  test('arrow keys and Enter', async ({ page }) => {
    await mount(page);
    await openList(page);
    await record(page);
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(field(page)).toHaveValue('Hi @bob ');
    await page.waitForTimeout(300);
    await expect(field(page)).toBeFocused();
    expect(await count(page, 'field:focusout')).toBe(0);
  });

  test('typing a query, then Tab', async ({ page }) => {
    await mount(page);
    await openList(page, 'Hi @b');
    await record(page);
    await page.keyboard.press('Tab');
    await expect(field(page)).toHaveValue('Hi @bob ');
    await page.waitForTimeout(300);
    await expect(field(page)).toBeFocused();
    expect(await count(page, 'field:focusout')).toBe(0);
  });

  test('a mouse click on a suggestion', async ({ page }) => {
    await mount(page);
    await openList(page);
    await record(page);
    await suggestions(page).nth(1).click();
    await expect(field(page)).toHaveValue('Hi @bob ');
    await page.waitForTimeout(300);
    await expect(field(page)).toBeFocused();
    expect(await count(page, 'Blur')).toBe(0);
    // A press on a suggestion keeps focus in the field: no leave to present it again.
    const log = await entries(page);
    const out = log.filter((e) => e.type === 'field:focusout');
    const back = log.filter((e) => e.type === 'field:focusin');
    expect(out.length).toBe(back.length);
    for (let i = 0; i < out.length; i++) expect(back[i].t - out[i].t).toBeLessThan(50);
  });

  test('a suggestion a reader focused, then picked by key: the keyboard’s pick', async ({
    page,
  }) => {
    await mount(page);
    await openList(page);
    await record(page);
    // A reader that moves focus with its cursor and no click: the hand-over only.
    await suggestions(page)
      .nth(1)
      .evaluate((el: HTMLElement) => el.focus());
    await expect(field(page)).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(field(page)).toHaveValue(/^Hi @(ada|bob) $/);
    await page.waitForTimeout(300);
    await expect(field(page)).toBeFocused();
    expect(await count(page, 'field:focusout')).toBe(1);
  });

  test('a hand-over long past: a later click is a pointer’s', async ({ page }) => {
    await mount(page);
    await openList(page);
    await suggestions(page)
      .nth(1)
      .evaluate((el: HTMLElement) => el.focus());
    await expect(field(page)).toBeFocused();
    await page.waitForTimeout(1100);
    await record(page);
    await suggestions(page).nth(1).click();
    await expect(field(page)).toHaveValue('Hi @bob ');
    await page.waitForTimeout(300);
    await expect(field(page)).toBeFocused();
    const log = await entries(page);
    const out = log.filter((e) => e.type === 'field:focusout');
    const back = log.filter((e) => e.type === 'field:focusin');
    expect(out.length).toBe(back.length);
    for (let i = 0; i < out.length; i++) expect(back[i].t - out[i].t).toBeLessThan(50);
  });

  test('a finger’s tap on a suggestion', async ({ page, browserName, isMobile }) => {
    test.skip(!isMobile, 'a touch project');
    test.skip(browserName === 'firefox', 'no touch project there');
    await mount(page);
    await openList(page);
    await record(page);
    await suggestions(page).nth(1).tap();
    await expect(field(page)).toHaveValue('Hi @bob ');
    await page.waitForTimeout(300);
    expect(await count(page, 'Blur')).toBe(0);
    const log = await entries(page);
    const out = log.filter((e) => e.type === 'field:focusout');
    const back = log.filter((e) => e.type === 'field:focusin');
    for (let i = 0; i < Math.min(out.length, back.length); i++)
      expect(back[i].t - out[i].t).toBeLessThan(50);
  });
});
