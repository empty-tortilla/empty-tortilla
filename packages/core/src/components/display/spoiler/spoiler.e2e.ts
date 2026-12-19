import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe, spyOnEvent, moveElement } from '../../../e2e-utils';

test.describe('empty-tortilla-spoiler', () => {
  const MARKUP = `
    <empty-tortilla-spoiler style="display:block;width:320px">
      <p style="margin:0">The butler did it — <a id="lnk" href="#end">chapter 12</a>.</p>
    </empty-tortilla-spoiler>
    <button id="after">after</button>`;

  test('the blur is real, and lifts on reveal', async ({ page }) => {
    await setContent(page, MARKUP);
    const content = page.locator('[data-part="content"]');
    expect(await content.evaluate((el) => getComputedStyle(el).filter)).toContain('blur');
    await page.locator('[data-part="trigger"]').click();
    // Settle on the state attribute first: click() resolves before Stencil's async re-render,
    // so reading the computed style straight after it samples the previous frame.
    await expect(content).toHaveAttribute('data-state', 'revealed');
    expect(await content.evaluate((el) => getComputedStyle(el).filter)).toBe('none');
  });

  test('inert genuinely removes the concealed content from the tab order', async ({ page }) => {
    await setContent(page, MARKUP);
    // The behaviour a blur alone cannot give: tabbing from the trigger skips the link inside
    // and lands on the button after the component.
    await page.locator('[data-part="trigger"]').focus();
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => document.activeElement?.id)).toBe('after');

    await page.locator('[data-part="trigger"]').click();
    await expect(page.locator('[data-part="content"]')).toHaveAttribute('data-state', 'revealed');
    await page.locator('[data-part="trigger"]').focus();
    await expect(page.locator('[data-part="trigger"]')).toBeFocused();
    await page.keyboard.press('Tab');
    // Revealed, the link is reachable again.
    expect(await page.evaluate(() => document.activeElement?.id)).toBe('lnk');
  });

  test('concealed content cannot be selected and copied out', async ({ page }) => {
    await setContent(page, MARKUP);
    const content = page.locator('[data-part="content"]');
    // Safari has only the prefixed property: its computed style has no `userSelect` at all.
    const userSelect = await content.evaluate((el) => {
      const style = getComputedStyle(el) as CSSStyleDeclaration & { webkitUserSelect?: string };
      return style.userSelect ?? style.webkitUserSelect;
    });
    expect(userSelect).toBe('none');
    // What that is for: select all and the copy carries none of the concealed text.
    const copied = () =>
      page.evaluate(() => {
        const sel = window.getSelection()!;
        sel.selectAllChildren(document.body);
        return sel.toString();
      });
    expect(await copied()).not.toContain('butler');
    await page.locator('[data-part="trigger"]').click();
    await expect(content).toHaveAttribute('data-state', 'revealed');
    expect(await copied()).toContain('butler');
  });

  test('the trigger covers the whole concealed area, then steps aside', async ({ page }) => {
    await setContent(page, MARKUP);
    const root = page.locator('[data-empty-tortilla-component-name="spoiler"]');
    const trigger = page.locator('[data-part="trigger"]');
    const before = (await trigger.boundingBox())!;
    const box = (await root.boundingBox())!;
    expect(Math.round(before.width)).toBe(Math.round(box.width));
    expect(Math.round(before.height)).toBe(Math.round(box.height));

    await trigger.click();
    // Settle before measuring: click() resolves before Stencil's async re-render, so the
    // boundingBox read straight after it can still be the covering overlay's.
    await expect(page.locator('[data-part="content"]')).toHaveAttribute('data-state', 'revealed');
    await expect.poll(() => trigger.evaluate((el) => getComputedStyle(el).position)).toBe('static');
    const after = (await trigger.boundingBox())!;
    const revealed = (await page.locator('[data-part="content"]').boundingBox())!;
    // Back in normal flow *above* the content rather than over it. Asserting the trigger got
    // shorter would be wrong — a button in flow is taller than the one-line box it covered.
    expect(after.y + after.height).toBeLessThanOrEqual(revealed.y + 1);
  });

  test('a click anywhere over the blur reveals it', async ({ page }) => {
    await setContent(page, MARKUP);
    const box = (await page.locator('[data-part="content"]').boundingBox())!;
    // Click over the text itself, not on any visible button.
    await page.mouse.click(box.x + box.width - 12, box.y + box.height - 8);
    await expect(page.locator('[data-part="content"]')).toHaveAttribute('data-state', 'revealed');
  });

  test('keyboard operates it, and reports state through aria-expanded', async ({ page }) => {
    await setContent(page, MARKUP);
    const trigger = page.locator('[data-part="trigger"]');
    await trigger.focus();
    await expect(trigger).toBeFocused();
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-part="trigger"]')).toHaveAttribute('aria-expanded', 'true');
    await page.locator('[data-part="trigger"]').focus();
    await page.keyboard.press('Space');
    await expect(page.locator('[data-part="trigger"]')).toHaveAttribute('aria-expanded', 'false');
  });

  test('emits reveal and hide as it is toggled', async ({ page }) => {
    await setContent(page, MARKUP);
    const reveals = await spyOnEvent(page, 'emptyTortillaSpoilerReveal');
    const hides = await spyOnEvent(page, 'emptyTortillaSpoilerHide');
    await page.locator('[data-part="trigger"]').click();
    await page.locator('[data-part="trigger"]').click();
    expect(await reveals()).toHaveLength(1);
    expect(await hides()).toHaveLength(1);
  });

  test('a slotted component can be the trigger, wired through to its inner button', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-spoiler style="display:block;width:320px">
         <empty-tortilla-button slot="trigger" id="mine" label="Reveal"></empty-tortilla-button>
         <p style="margin:0">The butler did it — <a id="lnk" href="#end">chapter 12</a>.</p>
       </empty-tortilla-spoiler>
       <button id="after">after</button>`,
    );
    // The built-in button is replaced, not rendered alongside.
    await expect(page.locator('[data-part="trigger"]')).toHaveCount(0);

    // aria lands on the real focusable element inside the composed component.
    const inner = page.locator('#mine button');
    await expect(inner).toHaveAttribute('aria-expanded', 'false');
    await expect(inner).toHaveAttribute('aria-controls', /empty-tortilla-spoiler-/);

    // Keyboard-operable through the slotted component, and the concealed link stays skipped.
    await inner.focus();
    await expect(inner).toBeFocused();
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => document.activeElement?.id)).toBe('after');

    await inner.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-part="content"]')).toHaveAttribute('data-state', 'revealed');
    await expect(page.locator('#mine button')).toHaveAttribute('aria-expanded', 'true');

    // Revealed, the link inside is reachable again.
    await page.locator('#mine button').focus();
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => document.activeElement?.id)).toBe('lnk');

    expect((await runAxe(page)).violations).toEqual([]);
  });

  test('a one-way reveal moves focus to the content, for the built-in and a slotted trigger', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-spoiler id="a" re-hideable="false"><p>One</p></empty-tortilla-spoiler>
       <empty-tortilla-spoiler id="b" re-hideable="false">
         <button slot="trigger" id="mine">Reveal</button><p>Two</p>
       </empty-tortilla-spoiler>
       <button id="other">other</button>`,
    );
    const focused = () =>
      page.evaluate(() => {
        const a = document.activeElement!;
        return `${a.closest('empty-tortilla-spoiler')?.id ?? ''}:${a.getAttribute('data-part') ?? a.tagName}`;
      });
    await page.locator('#a [data-part="trigger"]').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#a [data-part="content"]')).toHaveAttribute(
      'data-state',
      'revealed',
    );
    await expect.poll(focused).toBe('a:content');

    await page.locator('#mine').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#b [data-part="content"]')).toHaveAttribute(
      'data-state',
      'revealed',
    );
    await expect.poll(focused).toBe('b:content');
  });

  test('a reveal from script does not steal focus', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-spoiler re-hideable="false"><p>One</p></empty-tortilla-spoiler>
       <button id="other">other</button>`,
    );
    await page.locator('#other').focus();
    await page.locator('empty-tortilla-spoiler').evaluate((el: any) => el.reveal());
    await expect(page.locator('[data-part="content"]')).toHaveAttribute('data-state', 'revealed');
    await expect(page.locator('#other')).toBeFocused();
    await expect(page.locator('[data-part="content"]')).not.toHaveAttribute('tabindex', /.*/);
  });

  test('passes axe concealed and revealed', async ({ page }) => {
    await setContent(page, MARKUP);
    expect((await runAxe(page)).violations).toEqual([]);
    await page.locator('[data-part="trigger"]').click();
    expect((await runAxe(page)).violations).toEqual([]);
  });
});

test.describe('empty-tortilla-spoiler after a DOM move', () => {
  test('a slotted trigger still works after the spoiler is moved', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-spoiler style="display:block;width:320px">
         <button slot="trigger" id="mine">Reveal</button>
         <p style="margin:0">The butler did it.</p>
       </empty-tortilla-spoiler>`,
    );
    await moveElement(page, 'empty-tortilla-spoiler');
    await page.locator('#mine').click();
    await expect(page.locator('[data-empty-tortilla-component-name="spoiler"]')).toHaveAttribute(
      'data-state',
      'revealed',
    );
    await expect(page.locator('#mine')).toHaveAttribute('aria-expanded', 'true');
  });
});
