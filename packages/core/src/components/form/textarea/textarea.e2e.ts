import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe, spyOnEvent } from '../../../e2e-utils';

test.describe('empty-tortilla-textarea', () => {
  test('renders a visible label and textarea', async ({ page }) => {
    await setContent(page, '<empty-tortilla-textarea label="Bio"></empty-tortilla-textarea>');
    await expect(page.locator('label')).toBeVisible();
    await expect(page.locator('textarea')).toBeVisible();
  });

  test('label htmlFor matches textarea id', async ({ page }) => {
    await setContent(page, '<empty-tortilla-textarea label="Bio"></empty-tortilla-textarea>');
    const textareaId = await page.locator('textarea').getAttribute('id');
    const labelFor = await page.locator('label').getAttribute('for');
    expect(textareaId).toBeTruthy();
    expect(labelFor).toBe(textareaId);
  });

  test('typing in textarea emits emptyTortillaTextareaInput with the typed value', async ({
    page,
  }) => {
    await setContent(page, '<empty-tortilla-textarea label="Bio"></empty-tortilla-textarea>');
    const getEvents = await spyOnEvent(page, 'emptyTortillaTextareaInput');
    await page.locator('textarea').fill('hello there');
    const events = await getEvents();
    expect(events.length).toBeGreaterThan(0);
    expect(events[events.length - 1]).toBe('hello there');
  });

  test('invalid state shows error span with role="alert"', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-textarea label="Bio" invalid error-text="Bio is required"></empty-tortilla-textarea>',
    );
    const errorSpan = page.locator('[data-part="error"]');
    await expect(errorSpan).toBeVisible();
    await expect(errorSpan).toHaveAttribute('role', 'alert');
    await expect(errorSpan).toContainText('Bio is required');
  });

  test('disabled textarea has disabled attribute', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-textarea label="Bio" disabled></empty-tortilla-textarea>',
    );
    await expect(page.locator('textarea')).toBeDisabled();
  });

  test('disabled state sets data-state="disabled" on root', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-textarea label="Bio" disabled></empty-tortilla-textarea>',
    );
    await expect(
      page.locator('empty-tortilla-textarea > [data-empty-tortilla-component-name="textarea"]'),
    ).toHaveAttribute('data-state', 'disabled');
  });

  test('invalid state sets aria-invalid on textarea', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-textarea label="Bio" invalid error-text="Bio is required"></empty-tortilla-textarea>',
    );
    await expect(page.locator('textarea')).toHaveAttribute('aria-invalid', 'true');
  });

  test('required state sets aria-required on textarea', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-textarea label="Bio" required></empty-tortilla-textarea>',
    );
    await expect(page.locator('textarea')).toHaveAttribute('aria-required', 'true');
  });

  test('helper text is rendered', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-textarea label="Bio" helper-text="Tell us about yourself"></empty-tortilla-textarea>',
    );
    await expect(page.locator('[data-part="helper"]')).toContainText('Tell us about yourself');
  });

  test('emptyTortillaTextareaChange emits on change event', async ({ page }) => {
    await setContent(page, '<empty-tortilla-textarea label="Bio"></empty-tortilla-textarea>');
    const getEvents = await spyOnEvent(page, 'emptyTortillaTextareaChange');
    await page.locator('textarea').fill('hello there');
    await page.locator('textarea').dispatchEvent('change');
    const events = await getEvents();
    expect(events.length).toBeGreaterThan(0);
    expect(events[events.length - 1]).toBe('hello there');
  });

  test('rows defaults to 3', async ({ page }) => {
    await setContent(page, '<empty-tortilla-textarea label="Bio"></empty-tortilla-textarea>');
    await expect(page.locator('textarea')).toHaveAttribute('rows', '3');
  });

  test('rows prop is applied', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-textarea label="Bio" rows="8"></empty-tortilla-textarea>',
    );
    await expect(page.locator('textarea')).toHaveAttribute('rows', '8');
  });

  test('resize prop applies inline CSS resize', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-textarea label="Bio" resize="none"></empty-tortilla-textarea>',
    );
    await expect(page.locator('textarea')).toHaveCSS('resize', 'none');
  });

  test('external value prop updates propagate to the live DOM value', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-textarea label="Bio" value="first"></empty-tortilla-textarea>',
    );
    await expect(page.locator('textarea')).toHaveValue('first');
    await page.evaluate(() => {
      const el = document.querySelector('empty-tortilla-textarea') as HTMLElement & {
        value: string;
      };
      el.value = 'second';
    });
    await expect(page.locator('textarea')).toHaveValue('second');
  });

  test('animateInitialValue reveals the value gradually then settles to the full value', async ({
    page,
  }) => {
    // Duration is intentionally long relative to page-load/hydration overhead
    // so the test has a reliable window to observe the mid-animation state
    // before asserting completion — a short duration risks the reveal
    // finishing before the first assertion even runs.
    await setContent(
      page,
      '<empty-tortilla-textarea label="Bio" value="Hello there" animate-initial-value initial-value-animation-duration="3000"></empty-tortilla-textarea>',
    );
    const textarea = page.locator('textarea');

    await expect(textarea).not.toHaveValue('Hello there');

    await expect(textarea).toHaveValue('Hello there', { timeout: 5000 });
  });

  test('animateInitialValue sets data-state="animating" during the reveal, then reverts', async ({
    page,
  }) => {
    await setContent(
      page,
      '<empty-tortilla-textarea label="Bio" value="Hello there" animate-initial-value initial-value-animation-duration="3000"></empty-tortilla-textarea>',
    );
    const root = page.locator(
      'empty-tortilla-textarea > [data-empty-tortilla-component-name="textarea"]',
    );

    await expect(root).toHaveAttribute('data-state', 'animating');
    await expect(root).toHaveAttribute('data-state', 'default', { timeout: 5000 });
  });

  test('the reveal ends with a beat: the full text shows while still animating, then it settles', async ({
    page,
  }) => {
    await setContent(
      page,
      '<empty-tortilla-textarea label="Bio" value="Hello there" animate-initial-value initial-value-animation-duration="1000"></empty-tortilla-textarea>',
    );
    // Every frame from the reveal's start: when the text was first complete, and when the
    // state left `animating`.
    const ends = await page.evaluate(
      () =>
        new Promise<{ held: number; settledState: string | null }>((resolve) => {
          const root = document.querySelector(
            'empty-tortilla-textarea > [data-empty-tortilla-component-name="textarea"]',
          )!;
          const box = document.querySelector('textarea')!;
          let full: number | undefined;
          const frame = (now: number) => {
            const state = root.getAttribute('data-state');
            if (full === undefined && box.value === 'Hello there' && state === 'animating')
              full = now;
            if (full !== undefined && state !== 'animating') {
              resolve({ held: now - full, settledState: state });
              return;
            }
            requestAnimationFrame(frame);
          };
          requestAnimationFrame(frame);
        }),
    );
    expect(ends.held).toBeGreaterThanOrEqual(300);
    expect(ends.settledState).toBe('default');
    await expect(page.locator('textarea')).toHaveValue('Hello there');
  });

  test('with reduced motion the value appears at once, never animating', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await setContent(
      page,
      '<empty-tortilla-textarea label="Bio" value="Hello there" animate-initial-value initial-value-animation-duration="3000"></empty-tortilla-textarea>',
    );
    await expect(page.locator('textarea')).toHaveValue('Hello there');
    await expect(
      page.locator('empty-tortilla-textarea > [data-empty-tortilla-component-name="textarea"]'),
    ).toHaveAttribute('data-state', 'default');
  });

  test('focusing during the reveal ends it, and what the user types is what the form submits', async ({
    page,
  }) => {
    const full = 'The quick brown fox jumps over the lazy dog';
    await setContent(
      page,
      `<form id="f"><empty-tortilla-textarea name="bio" label="Bio" value="${full}" animate-initial-value initial-value-animation-duration="3000"></empty-tortilla-textarea></form>`,
    );
    const textarea = page.locator('textarea');
    const root = page.locator(
      'empty-tortilla-textarea > [data-empty-tortilla-component-name="textarea"]',
    );
    await expect(root).toHaveAttribute('data-state', 'animating');

    await textarea.focus();
    await expect(textarea).toHaveValue(full);
    await expect(root).not.toHaveAttribute('data-state', 'animating');

    await page.keyboard.press('End');
    await page.keyboard.type('XY');
    // negative check: the ended reveal does not overwrite what was typed
    await page.waitForTimeout(500);
    await expect(textarea).toHaveValue(`${full}XY`);
    expect(await page.locator('empty-tortilla-textarea').evaluate((el: any) => el.value)).toBe(
      `${full}XY`,
    );
    const submitted = await page.evaluate(() =>
      new FormData(document.querySelector<HTMLFormElement>('#f')!).get('bio'),
    );
    expect(submitted).toBe(`${full}XY`);
  });

  test('without animateInitialValue the value appears instantly', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-textarea label="Bio" value="Hello there"></empty-tortilla-textarea>',
    );
    await expect(page.locator('textarea')).toHaveValue('Hello there');
    await expect(
      page.locator('empty-tortilla-textarea > [data-empty-tortilla-component-name="textarea"]'),
    ).toHaveAttribute('data-state', 'default');
  });

  test('animateInitialValue does not replay on a later external value update', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-textarea label="Bio" value="first" animate-initial-value initial-value-animation-duration="200"></empty-tortilla-textarea>',
    );
    await expect(page.locator('textarea')).toHaveValue('first', { timeout: 2000 });
    await expect(
      page.locator('empty-tortilla-textarea > [data-empty-tortilla-component-name="textarea"]'),
    ).toHaveAttribute('data-state', 'default');

    await page.evaluate(() => {
      const el = document.querySelector('empty-tortilla-textarea') as HTMLElement & {
        value: string;
      };
      el.value = 'second';
    });
    // Updates after mount are applied instantly, never animated.
    await expect(page.locator('textarea')).toHaveValue('second');
    await expect(
      page.locator('empty-tortilla-textarea > [data-empty-tortilla-component-name="textarea"]'),
    ).toHaveAttribute('data-state', 'default');
  });

  test('axe audit passes — default state', async ({ page }) => {
    await setContent(page, '<empty-tortilla-textarea label="Bio"></empty-tortilla-textarea>');
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — invalid state', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-textarea label="Bio" invalid error-text="Bio is required"></empty-tortilla-textarea>',
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — disabled state', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-textarea label="Bio" disabled></empty-tortilla-textarea>',
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('character count is forwarded to the composed field', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-textarea label="Bio" show-count maxlength="8"></empty-tortilla-textarea>',
    );
    await page.locator('textarea').fill('Hello');
    await expect(page.locator('[data-part="count"]')).toHaveText('5 / 8');
    expect((await runAxe(page)).violations).toEqual([]);
  });

  test('below the threshold the hidden count is not part of the description read on focus', async ({
    page,
  }) => {
    // The Word limit story: the browser's own description computation, as a reader gets it.
    await setContent(
      page,
      `<empty-tortilla-textarea label="Describe the incident" show-count maxwords="20" threshold="75"
        count-label="{count} of {max} words" helper-text="Up to 20 words. The count appears from 15."
        value="one two three"></empty-tortilla-textarea>`,
    );
    const area = page.locator('textarea');
    await expect(area).toHaveAccessibleDescription('Up to 20 words. The count appears from 15.');
    await area.fill('a b c d e f g h i j k l m n o p');
    // The count shows, and joins the description once focus has left: while the field has
    // focus its description stands still (NVDA speaks each change of it).
    await expect(page.locator('[data-part="count"]')).toHaveText('16 of 20 words');
    await expect(area).toHaveAccessibleDescription('Up to 20 words. The count appears from 15.');
    await area.blur();
    await expect(area).toHaveAccessibleDescription(
      'Up to 20 words. The count appears from 15. 16 of 20 words',
    );
    // The copy of the count that the description points at is read, never drawn: one count
    // shows, the `count` part.
    const shown = await page.evaluate(() =>
      Array.from(document.querySelectorAll('empty-tortilla-textarea span'))
        .filter((el) => !el.querySelector('span') && /16 of 20 words/.test(el.textContent ?? ''))
        .filter((el) => el.getBoundingClientRect().height > 1)
        .map((el) => el.getAttribute('data-part') ?? el.id),
    );
    expect(shown).toEqual(['count']);
  });

  test('the count status is emptied once the text is back under the threshold', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-textarea label="Describe the incident" show-count maxwords="4" threshold="75"
        over-limit-label="{over} words too many"></empty-tortilla-textarea>`,
    );
    const area = page.locator('textarea');
    const status = page.locator('[data-part="count-status"]');
    await area.fill('a b c d e f g');
    await expect(status).toHaveText('3 words too many');
    await area.fill('a b');
    await expect(status).toHaveText('');
    await expect(page.locator('[data-part="count"]')).toBeHidden();
    // Past the threshold again: the new count, not the phrase from before.
    await area.fill('a b c');
    await expect(status).toHaveText('3 / 4');
    await expect(area).toBeFocused();
  });
});
