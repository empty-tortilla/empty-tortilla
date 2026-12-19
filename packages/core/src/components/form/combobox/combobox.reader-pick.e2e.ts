import type { Page } from '@playwright/test';
import { test, expect } from '../../../e2e-fixtures';
import { setContent } from '../../../e2e-utils';

/**
 * A pick made through a screen reader's activation of an option (see the combobox's class doc,
 * "A pick made through a screen reader"). TalkBack's double-tap focuses the option, then sends
 * it trusted pointer and mouse events and a click; here that is `focus()` followed by a real
 * mouse click on the option. The input is then presented again by a focus change: it loses
 * focus at the pick and takes it back 150 ms later, in silence.
 *
 * Every other way to pick (keys, a mouse, a finger) never leaves the input at all, which is
 * what the second half holds.
 */
const FRUIT = (attrs = '') => `
  <button id="before">Before</button>
  <empty-tortilla-combobox id="cb" label="Fruit" ${attrs}>
    <empty-tortilla-combobox-option value="apple" label="Apple"></empty-tortilla-combobox-option>
    <empty-tortilla-combobox-option value="banana" label="Banana"></empty-tortilla-combobox-option>
    <empty-tortilla-combobox-option value="cherry" label="Cherry"></empty-tortilla-combobox-option>
  </empty-tortilla-combobox>
  <button id="after">After</button>
`;

interface Entry {
  t: number;
  type: string;
  detail?: unknown;
}

/**
 * Records, with the time each happened: the input's own focus changes, the combobox's events
 * and what its announcer says. `host` is the element whose input and events are watched.
 */
const record = (page: Page, host = '#cb', events = 'Combobox') =>
  page.evaluate(
    ([sel, name]) => {
      const rec: Entry[] = [];
      (window as unknown as { rec: Entry[] }).rec = rec;
      const t0 = performance.now();
      const push = (type: string, detail?: unknown) =>
        rec.push({ t: Math.round(performance.now() - t0), type, detail });
      const input = document.querySelector(`${sel} input`)!;
      input.addEventListener('focusin', () => push('input:focusin'));
      input.addEventListener('focusout', () => push('input:focusout'));
      for (const kind of ['Blur', 'Focus', 'Change', 'Open', 'Close']) {
        document.addEventListener(`emptyTortilla${name}${kind}`, (e) => {
          const detail = (e as CustomEvent).detail;
          push(kind, typeof detail === 'string' || Array.isArray(detail) ? detail : undefined);
        });
      }
      const announcer = document.querySelector(`${sel} [data-part="announcer"]`);
      if (announcer)
        new MutationObserver(() => {
          const text = announcer.textContent?.trim();
          if (text) push('said', text);
        }).observe(announcer, { childList: true, subtree: true, characterData: true });
    },
    [host, events],
  );

const entries = (page: Page) =>
  page.evaluate(() => (window as unknown as { rec: Entry[] }).rec.slice());
const types = async (page: Page) => (await entries(page)).map((e) => e.type);
const count = async (page: Page, type: string) =>
  (await types(page)).filter((t) => t === type).length;
const activeId = (page: Page) =>
  page.evaluate(() => {
    const a = document.activeElement;
    return a === document.body ? 'body' : (a?.id ?? a?.tagName ?? null);
  });

const options = (page: Page, host = '#cb') => page.locator(`${host} [role="option"]`);

/** Opens the list from the input with the keyboard, as a user who Tabs in would. */
async function openList(page: Page, host = '#cb') {
  await page.locator(`${host} input`).focus();
  await page.keyboard.press('ArrowDown');
  await expect(options(page, host).first()).toBeVisible();
}

/** What a screen reader's activation of an option does: focus it, then press and click it. */
async function readerActivate(page: Page, n: number, host = '#cb') {
  const option = options(page, host).nth(n);
  const box = (await option.boundingBox())!;
  await option.evaluate((el: HTMLElement) => el.focus());
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
}

test.describe('combobox: a pick made through a screen reader', { tag: '@mobile' }, () => {
  test('the pick stands, the list closes, and the input loses focus and takes it back a moment later', async ({
    page,
  }) => {
    await setContent(page, FRUIT());
    const input = page.locator('#cb input');
    await openList(page);
    await record(page);
    await readerActivate(page, 1);

    await expect(input).toHaveValue('Banana');
    await expect(options(page)).toHaveCount(0);
    // It comes back by itself.
    await expect(input).toBeFocused();
    const log = await entries(page);
    const out = log.filter((e) => e.type === 'input:focusout');
    const back = log.filter((e) => e.type === 'input:focusin');
    // Out to the option and straight back (the hand-over), then out at the pick and back later.
    expect(out).toHaveLength(2);
    expect(back).toHaveLength(2);
    expect(back[0].t - out[0].t).toBeLessThan(50);
    const away = back[1].t - out[1].t;
    expect(away).toBeGreaterThanOrEqual(120);
    expect(away).toBeLessThan(1000);
    // In between, focus was nowhere: that is the change a reader follows back to the field.
    const pick = log.find((e) => e.type === 'Change')!;
    expect(out[1].t).toBeGreaterThanOrEqual(pick.t);
  });

  test('focus is on the page itself in between, and on the input after', async ({ page }) => {
    await setContent(page, FRUIT());
    await openList(page);
    await readerActivate(page, 0);
    expect(await activeId(page)).toBe('body');
    await expect(page.locator('#cb input')).toBeFocused();
  });

  test('nothing is emitted for that leave and return: no Blur, no Focus, one Change, one Close', async ({
    page,
  }) => {
    await setContent(page, FRUIT());
    await openList(page);
    await record(page);
    await readerActivate(page, 2);
    await expect.poll(() => count(page, 'input:focusin')).toBe(2);
    const log = await entries(page);
    expect(log.filter((e) => e.type === 'Blur')).toHaveLength(0);
    expect(log.filter((e) => e.type === 'Focus')).toHaveLength(0);
    expect(log.filter((e) => e.type === 'Change').map((e) => e.detail)).toEqual(['cherry']);
    expect(log.filter((e) => e.type === 'Close')).toHaveLength(1);
    expect(log.filter((e) => e.type === 'Open')).toHaveLength(0);
  });

  test('the confirmation is said after the input has focus again', async ({ page }) => {
    await setContent(page, FRUIT());
    await openList(page);
    await record(page);
    await readerActivate(page, 1);
    await expect.poll(async () => (await types(page)).includes('said')).toBe(true);
    const log = await entries(page);
    const said = log.find((e) => e.type === 'said')!;
    const back = log.filter((e) => e.type === 'input:focusin').at(-1)!;
    expect(said.detail).toBe('Banana selected');
    // Its full wait from the return, not what was left of the wait from the pick: a reader is
    // only starting on the field when focus lands.
    expect(said.t - back.t).toBeGreaterThanOrEqual(380);
  });

  test('openOnFocus: the return does not reopen the list', async ({ page }) => {
    await setContent(page, FRUIT('open-on-focus'));
    const input = page.locator('#cb input');
    await input.focus();
    await expect(options(page).first()).toBeVisible();
    await record(page);
    await readerActivate(page, 1);
    await expect.poll(() => count(page, 'input:focusin')).toBe(2);
    await expect(input).toBeFocused();
    await expect(options(page)).toHaveCount(0);
    expect(await count(page, 'Open')).toBe(0);
    await expect(input).toHaveAttribute('aria-expanded', 'false');
  });

  test('allowCustomValue: the typed text is not committed by the leave, only the option is', async ({
    page,
  }) => {
    await setContent(page, FRUIT('allow-custom-value'));
    const input = page.locator('#cb input');
    await input.focus();
    await page.keyboard.type('an');
    await expect(options(page)).toHaveCount(1);
    await record(page);
    await readerActivate(page, 0);
    await expect.poll(() => count(page, 'input:focusin')).toBe(2);
    await expect(input).toHaveValue('Banana');
    expect((await entries(page)).filter((e) => e.type === 'Change').map((e) => e.detail)).toEqual([
      'banana',
    ]);
    expect(
      await page.evaluate(
        () => (document.getElementById('cb') as unknown as { value: string }).value,
      ),
    ).toBe('banana');
  });

  test('the option that is already the value: the list closes on it and the input is presented again', async ({
    page,
  }) => {
    await setContent(page, FRUIT('value="banana"'));
    await openList(page);
    // The open list may be filtered by the text in the input: find the option by its name.
    const banana = await options(page).evaluateAll((els) =>
      els.findIndex((el) => el.textContent?.trim() === 'Banana'),
    );
    expect(banana).toBeGreaterThanOrEqual(0);
    await record(page);
    await readerActivate(page, banana);
    await expect.poll(() => count(page, 'input:focusin')).toBe(2);
    await expect(page.locator('#cb input')).toBeFocused();
    await expect(options(page)).toHaveCount(0);
    expect(await count(page, 'Change')).toBe(0);
  });

  test('focus that goes somewhere else in that moment stays there, and the Blur is reported once', async ({
    page,
  }) => {
    await setContent(page, FRUIT());
    await openList(page);
    await record(page);
    await readerActivate(page, 1);
    // The reader's user moves on at once.
    await page.locator('#after').focus();
    await expect.poll(() => count(page, 'Blur')).toBe(1);
    // Long after the input would have taken focus back.
    await page.waitForTimeout(400);
    expect(await activeId(page)).toBe('after');
    expect(await count(page, 'Blur')).toBe(1);
    expect(await count(page, 'Focus')).toBe(0);
    await expect(page.locator('#cb input')).toHaveValue('Banana');
  });

  test('the input put back early by the user (its own open button) is not left a second time', async ({
    page,
  }) => {
    await setContent(page, FRUIT());
    await openList(page);
    await record(page);
    await readerActivate(page, 1);
    await page.locator('#cb [data-part="trigger-button"]').click();
    await expect(page.locator('#cb input')).toBeFocused();
    await page.waitForTimeout(400);
    await expect(page.locator('#cb input')).toBeFocused();
    const log = await types(page);
    expect(log.filter((t) => t === 'Blur')).toHaveLength(0);
    // The button opened the list again, and nothing closed it behind the user's back.
    await expect(options(page).first()).toBeVisible();
  });

  test('typing right after works: the keys reach the input once it is back', async ({ page }) => {
    await setContent(page, FRUIT());
    const input = page.locator('#cb input');
    await openList(page);
    await readerActivate(page, 1);
    await expect(input).toBeFocused();
    await input.selectText();
    await page.keyboard.type('ch');
    await expect(options(page)).toHaveCount(1);
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(input).toHaveValue('Cherry');
  });

  test('removed from the page in that moment: no error, and focus is not taken', async ({
    page,
  }) => {
    await setContent(page, FRUIT());
    await openList(page);
    await readerActivate(page, 1);
    await page.evaluate(() => document.getElementById('cb')!.remove());
    await page.waitForTimeout(400);
    expect(await activeId(page)).toBe('body');
    // The page-error fixture fails the test on any uncaught error.
  });

  test('multiple: a reader toggles an option, the list stays open and the input is never left', async ({
    page,
  }) => {
    await setContent(page, FRUIT('multiple'));
    await openList(page);
    await record(page);
    await readerActivate(page, 1);
    await expect(options(page).nth(1)).toHaveAttribute('aria-selected', 'true');
    await page.waitForTimeout(400);
    await expect(options(page)).toHaveCount(3);
    await expect(page.locator('#cb input')).toBeFocused();
    // Only the hand-over: out to the option and back.
    expect(await count(page, 'input:focusout')).toBe(1);
    expect((await entries(page)).filter((e) => e.type === 'Change')).toHaveLength(1);
  });

  test('a disabled option: nothing is picked, the list stays open, the input is not left', async ({
    page,
  }) => {
    await setContent(
      page,
      FRUIT().replace('value="banana" label="Banana"', 'value="banana" label="Banana" disabled'),
    );
    await openList(page);
    await record(page);
    await readerActivate(page, 1);
    await page.waitForTimeout(400);
    await expect(options(page)).toHaveCount(3);
    await expect(page.locator('#cb input')).toHaveValue('');
    expect(await count(page, 'Change')).toBe(0);
    expect(await count(page, 'input:focusout')).toBe(1);
  });

  test('autocomplete inherits it', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-autocomplete id="ac" label="City"></empty-tortilla-autocomplete>`,
    );
    await page.evaluate(() => {
      (document.getElementById('ac') as unknown as { suggestions: string[] }).suggestions = [
        'Paris',
        'Parma',
        'Prague',
      ];
    });
    const input = page.locator('#ac input');
    await input.focus();
    await page.keyboard.type('Pa');
    await expect(options(page, '#ac')).toHaveCount(2);
    await record(page, '#ac', 'Combobox');
    await readerActivate(page, 1, '#ac');
    await expect(input).toHaveValue('Parma');
    await expect.poll(() => count(page, 'input:focusin')).toBe(2);
    await expect(input).toBeFocused();
  });
});

test.describe('combobox: its own focus moves stay inside it', { tag: '@mobile' }, () => {
  /** Counts the native focus events from the combobox that reach the page around it. */
  const watchOutside = (page: Page) =>
    page.evaluate(() => {
      const seen: string[] = [];
      (window as unknown as { outside: string[] }).outside = seen;
      for (const type of ['focusout', 'focusin'])
        document.addEventListener(type, (e) => {
          const target = e.target as Element;
          if (target.closest?.('#cb')) seen.push(`${type}:${target.tagName.toLowerCase()}`);
        });
    });
  const outside = (page: Page) =>
    page.evaluate(() => (window as unknown as { outside: string[] }).outside.slice());

  test('neither the option’s moment of focus nor the leave and return after the pick reaches an ancestor', async ({
    page,
  }) => {
    await setContent(page, FRUIT());
    await openList(page);
    await watchOutside(page);
    await record(page);
    await readerActivate(page, 1);
    await expect.poll(() => count(page, 'input:focusin')).toBe(2);
    // The input itself saw two leaves and two returns; the page around the combobox saw none.
    expect(await outside(page)).toEqual([]);
  });

  test('a leave that turns out real (focus went elsewhere) is heard outside, once', async ({
    page,
  }) => {
    await setContent(page, FRUIT());
    await openList(page);
    await watchOutside(page);
    await readerActivate(page, 1);
    await page.locator('#after').focus();
    await expect.poll(async () => (await outside(page)).length).toBe(1);
    await page.waitForTimeout(300);
    expect(await outside(page)).toEqual(['focusout:input']);
  });

  test('an ordinary leave is heard outside as ever', async ({ page }) => {
    await setContent(page, FRUIT());
    await page.locator('#cb input').focus();
    await watchOutside(page);
    await page.keyboard.press('Tab');
    await expect(page.locator('#after')).toBeFocused();
    expect(await outside(page)).toEqual(['focusout:input']);
  });

  const FORM = `
    <empty-tortilla-form id="f" validate-on="blur">
      <empty-tortilla-combobox id="cb" name="fruit" label="Fruit" required>
        <empty-tortilla-combobox-option value="apple" label="Apple"></empty-tortilla-combobox-option>
        <empty-tortilla-combobox-option value="banana" label="Banana"></empty-tortilla-combobox-option>
      </empty-tortilla-combobox>
      <button type="submit" id="send">Send</button>
    </empty-tortilla-form>`;

  test('in a form that checks on blur, a reader’s pick is not a leave: nothing is flagged in the middle of it', async ({
    page,
  }) => {
    await setContent(page, FORM);
    const links = page.locator('[data-part="summary-link"]');
    await openList(page);
    await page.evaluate(() => {
      const w = window as unknown as { flagged: number };
      w.flagged = 0;
      new MutationObserver(() => {
        if (document.querySelector('[data-part="summary-link"]')) w.flagged++;
      }).observe(document.getElementById('f')!, { childList: true, subtree: true });
    });
    await readerActivate(page, 1);
    await expect(page.locator('#cb input')).toHaveValue('Banana');
    await expect(page.locator('#cb input')).toBeFocused();
    await page.waitForTimeout(400);
    expect(await page.evaluate(() => (window as unknown as { flagged: number }).flagged)).toBe(0);
    await expect(links).toHaveCount(0);
    // And when the user does leave, the form checks as it always did: the value stands.
    await page.keyboard.press('Tab');
    await expect(page.locator('#send')).toBeFocused();
    await expect(links).toHaveCount(0);
  });

  test('the same form does flag a required combobox that is left empty', async ({ page }) => {
    await setContent(page, FORM);
    const links = page.locator('[data-part="summary-link"]');
    await page.locator('#cb input').focus();
    await page.keyboard.press('Escape');
    await page.keyboard.press('Tab');
    await expect(links).toHaveCount(1);
    await expect(links.first()).toHaveText(/^Fruit/);
  });
});

test.describe('combobox: every other pick never leaves the input', { tag: '@mobile' }, () => {
  test('by keyboard: ArrowDown and Enter', async ({ page }) => {
    await setContent(page, FRUIT());
    const input = page.locator('#cb input');
    await input.focus();
    await record(page);
    // The first ArrowDown opens the list on its first option; the second moves to the next.
    await page.keyboard.press('ArrowDown');
    await expect(options(page).first()).toBeVisible();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(input).toHaveValue('Banana');
    await page.waitForTimeout(400);
    await expect(input).toBeFocused();
    expect(await count(page, 'input:focusout')).toBe(0);
    expect(await count(page, 'Blur')).toBe(0);
  });

  test('by typing and Enter', async ({ page }) => {
    await setContent(page, FRUIT());
    const input = page.locator('#cb input');
    await input.focus();
    await record(page);
    await page.keyboard.type('che');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(input).toHaveValue('Cherry');
    await page.waitForTimeout(400);
    expect(await count(page, 'input:focusout')).toBe(0);
  });

  test('by mouse: a click on the input, then on an option', async ({ page }) => {
    await setContent(page, FRUIT());
    const input = page.locator('#cb input');
    await input.click();
    await expect(options(page).first()).toBeVisible();
    await record(page);
    await options(page).nth(2).click();
    await expect(input).toHaveValue('Cherry');
    await page.waitForTimeout(400);
    await expect(input).toBeFocused();
    expect(await count(page, 'input:focusout')).toBe(0);
    expect(await count(page, 'Blur')).toBe(0);
  });

  test('by mouse, from the open button', async ({ page }) => {
    await setContent(page, FRUIT());
    const input = page.locator('#cb input');
    await page.locator('#cb [data-part="trigger-button"]').click();
    await expect(options(page).first()).toBeVisible();
    await record(page);
    await options(page).nth(0).hover();
    await options(page).nth(0).click();
    await expect(input).toHaveValue('Apple');
    await page.waitForTimeout(400);
    await expect(input).toBeFocused();
    expect(await count(page, 'input:focusout')).toBe(0);
  });

  test('by a finger: a tap on the input, then on an option', async ({ page, hasTouch }) => {
    test.skip(!hasTouch, 'a tap needs a touch screen: the mobile projects');
    await setContent(page, FRUIT());
    const input = page.locator('#cb input');
    await input.tap();
    await expect(options(page).first()).toBeVisible();
    await record(page);
    await options(page).nth(1).tap();
    await expect(input).toHaveValue('Banana');
    await page.waitForTimeout(400);
    await expect(input).toBeFocused();
    expect(await count(page, 'input:focusout')).toBe(0);
    expect(await count(page, 'Blur')).toBe(0);
  });

  test('a reader put focus on an option, then the user went on by key: the pick is the keyboard’s', async ({
    page,
  }) => {
    await setContent(page, FRUIT());
    const input = page.locator('#cb input');
    await openList(page);
    await options(page)
      .nth(0)
      .evaluate((el: HTMLElement) => el.focus());
    await expect(input).toBeFocused();
    await record(page);
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(input).toHaveValue('Banana');
    await page.waitForTimeout(400);
    await expect(input).toBeFocused();
    expect(await count(page, 'input:focusout')).toBe(0);
  });

  test('a hand-over that is a second old does not make a later mouse click a reader’s', async ({
    page,
  }) => {
    await setContent(page, FRUIT());
    const input = page.locator('#cb input');
    await openList(page);
    await options(page)
      .nth(0)
      .evaluate((el: HTMLElement) => el.focus());
    await expect(input).toBeFocused();
    await page.waitForTimeout(1100);
    await record(page);
    await options(page).nth(2).click();
    await expect(input).toHaveValue('Cherry');
    await page.waitForTimeout(400);
    await expect(input).toBeFocused();
    expect(await count(page, 'input:focusout')).toBe(0);
  });

  test('Tab away after a pick is one Blur, as before', async ({ page }) => {
    await setContent(page, FRUIT());
    const input = page.locator('#cb input');
    await input.click();
    await options(page).nth(1).click();
    await expect(input).toHaveValue('Banana');
    await record(page);
    await page.keyboard.press('Tab');
    await expect(page.locator('#after')).toBeFocused();
    expect(await count(page, 'Blur')).toBe(1);
  });
});
