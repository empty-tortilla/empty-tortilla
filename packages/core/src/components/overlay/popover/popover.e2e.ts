import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe, spyOnEvent, moveElement, afterFrames } from '../../../e2e-utils';
import { paintedFrames, statesOf } from '../../../e2e-frames';
import { countMeasurements, countSizeWatches, sizeWatches } from '../../../e2e-size-watch';

test.describe('empty-tortilla-popover', () => {
  // ── openOn="click" (default) ────────────────────────────────────────────

  // ── focusOnOpen ────────────────────────────────────────────────────────

  test('focusOnOpen (default): a panel with nothing focusable is a dialog named by its trigger, and takes focus', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-popover>
        <button slot="trigger" id="trig">Open popover</button>
        <p>Plain text only.</p>
      </empty-tortilla-popover>`,
    );
    await page.locator('#trig').focus();
    await page.keyboard.press('Enter');
    const dialog = page.getByRole('dialog', { name: 'Open popover' });
    await expect(dialog).toBeFocused();
    await expect(dialog).not.toHaveAttribute('aria-modal', /.*/);
    expect((await runAxe(page)).violations).toEqual([]);
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(page.locator('#trig')).toBeFocused();
  });

  test('the trigger says collapsed two frames before focus returns to it, the panel still shown until then (Escape, hide(), a close from inside)', async ({
    page,
  }) => {
    // NVDA reads a control's state as it finds it when focus lands, and read "expanded" of a
    // trigger whose aria-expanded was written as focus moved: the write comes first, the focus
    // 32 ms later, from a panel that has not gone yet.
    await setContent(
      page,
      `<empty-tortilla-popover>
        <button slot="trigger" id="trig">Options</button>
        <button id="inside">Done</button>
      </empty-tortilla-popover>`,
    );
    await page.evaluate(() => {
      const trigger = document.querySelector('#trig')!;
      const w = window as unknown as { seen: (string | null)[]; written: boolean };
      w.seen = [];
      w.written = false;
      const panel = document.querySelector<HTMLElement>('[data-part="panel"]')!;
      let writtenAt = 0;
      new MutationObserver(() => {
        w.written = true;
        writtenAt = performance.now();
      }).observe(trigger, { attributes: true, attributeFilter: ['aria-expanded'] });
      trigger.addEventListener('focus', () =>
        w.seen.push(
          [
            trigger.getAttribute('aria-expanded'),
            w.written && performance.now() - writtenAt >= 30
              ? 'written two frames before'
              : 'written late',
            panel.hidden ? 'panel gone' : 'panel still shown',
          ].join(', '),
        ),
      );
    });
    const seen = () => page.evaluate(() => (window as unknown as { seen: (string | null)[] }).seen);
    const open = async () => {
      await page.locator('#inside').blur();
      await page.locator('#trig').click();
      await expect(page.locator('#inside')).toBeFocused();
      await page.evaluate(() => {
        const w = window as unknown as { seen: (string | null)[]; written: boolean };
        w.seen = [];
        w.written = false;
      });
    };

    await open();
    await page.keyboard.press('Escape');
    await expect(page.locator('#trig')).toBeFocused();
    expect(await seen()).toEqual(['false, written two frames before, panel still shown']);
    await expect(page.locator('[data-part="panel"]')).toBeHidden();

    await open();
    await page
      .locator('empty-tortilla-popover')
      .evaluate((el: HTMLElement & { hide(): void }) => el.hide());
    await expect(page.locator('#trig')).toBeFocused();
    expect(await seen()).toEqual(['false, written two frames before, panel still shown']);
    await expect(page.locator('[data-part="panel"]')).toBeHidden();

    await open();
    await page
      .locator('empty-tortilla-popover')
      .evaluate((el: HTMLElement & { open: boolean }) => (el.open = false));
    await expect(page.locator('#trig')).toBeFocused();
    expect(await seen()).toEqual(['false, written two frames before, panel still shown']);
    await expect(page.locator('[data-part="panel"]')).toBeHidden();
  });

  test('focusOnOpen (default): focus goes to the first Tab stop inside; show() moves it too, a load does not', async ({
    page,
  }) => {
    await setContent(
      page,
      `<button id="before">before</button>
      <empty-tortilla-popover label="Share">
        <button slot="trigger" id="trig">Share</button>
        <p>Link: <button id="copy">Copy link</button></p>
      </empty-tortilla-popover>
      <empty-tortilla-popover default-open id="loaded">
        <button slot="trigger">Loaded open</button>
        <button id="inside-loaded">Inside</button>
      </empty-tortilla-popover>`,
    );
    // Open at load: nothing moved.
    await expect(page.locator('#inside-loaded')).toBeVisible();
    await expect(page.locator('#inside-loaded')).not.toBeFocused();
    await page.locator('#trig').click();
    await expect(page.locator('#copy')).toBeFocused();
    await expect(page.getByRole('dialog', { name: 'Share' })).toBeVisible();
    // Closing from inside hands focus back to the trigger.
    await page.keyboard.press('Escape');
    await expect(page.locator('#trig')).toBeFocused();
    await page.locator('#before').focus();
    await page
      .locator('empty-tortilla-popover')
      .first()
      .evaluate((el: any) => el.show());
    await expect(page.locator('#copy')).toBeFocused();
  });

  test('focusOnOpen: focus the user moves elsewhere before the panel shows stays there', async ({
    page,
  }) => {
    await setContent(
      page,
      `<input id="field" aria-label="Field" />
      <empty-tortilla-popover close-on-outside-click="false">
        <button slot="trigger" id="t">Open</button>
        <p><button id="inside">Inside</button></p>
      </empty-tortilla-popover>`,
    );
    // Opened, then focus put elsewhere before the render that shows the panel.
    await page.evaluate(async () => {
      await (document.querySelector('empty-tortilla-popover') as any).show();
      document.getElementById('field')!.focus();
    });
    await expect(page.locator('#inside')).toBeVisible();
    await afterFrames(page, 10);
    await expect(page.locator('#field')).toBeFocused();
  });

  test('focusOnOpen=false: the disclosure model, focus stays on the trigger and Tab goes into the panel', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-popover focus-on-open="false">
        <button slot="trigger" id="trig">More</button>
        <p>Details <button id="inside">Action</button></p>
      </empty-tortilla-popover>
      <button id="after">after</button>`,
    );
    await page.locator('#trig').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
    await expect(page.locator('#trig')).toBeFocused();
    await expect(page.locator('#trig')).toHaveAttribute('aria-expanded', 'true');
    // No label: not a dialog, nothing to name.
    await expect(page.locator('[data-part="panel"]')).not.toHaveAttribute('role', /.*/);
    await page.keyboard.press('Tab');
    await expect(page.locator('#inside')).toBeFocused();
  });

  // ── Collision handling ─────────────────────────────────────────────────

  test('a side placement with no room on either side falls back below and stays on screen', async ({
    page,
  }) => {
    // 375 px wide: a 256 px panel fits neither right nor left of a trigger near the middle.
    // `shift` only moves a side placement vertically, so without the fallback the panel ran
    // off the right edge (WCAG 1.4.10).
    await page.setViewportSize({ width: 375, height: 700 });
    await setContent(
      page,
      `<div style="padding: 16px 0 0 120px">
        <empty-tortilla-popover placement="right">
          <button slot="trigger" style="width: 20px">i</button>
          <div style="width: 256px; height: 60px">Panel content</div>
        </empty-tortilla-popover>
      </div>`,
    );
    await page.locator('button[slot="trigger"]').click();
    const panel = page.locator('[data-part="panel"]');
    await expect(panel).toBeVisible();
    await expect
      .poll(async () => {
        const r = (await panel.boundingBox())!;
        return r.x >= 0 && r.x + r.width <= 375;
      })
      .toBe(true);
    const trigger = (await page.locator('button[slot="trigger"]').boundingBox())!;
    const r = (await panel.boundingBox())!;
    expect(r.y).toBeGreaterThanOrEqual(trigger.y + trigger.height);
  });

  test('a side placement that fits keeps its side', async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 700 });
    await setContent(
      page,
      `<div style="padding: 16px 0 0 120px">
        <empty-tortilla-popover placement="right">
          <button slot="trigger" style="width: 20px">i</button>
          <div style="width: 256px; height: 60px">Panel content</div>
        </empty-tortilla-popover>
      </div>`,
    );
    await page.locator('button[slot="trigger"]').click();
    const panel = page.locator('[data-part="panel"]');
    await expect(panel).toBeVisible();
    const trigger = (await page.locator('button[slot="trigger"]').boundingBox())!;
    await expect
      .poll(async () => (await panel.boundingBox())!.x)
      .toBeGreaterThanOrEqual(trigger.x + trigger.width);
  });

  // An inline trigger (a custom element's default display) is as tall as its line, not as the
  // inline-block button inside it; a contents trigger has no box. The panel keeps `offset` px
  // from what is drawn, not from that line box (it overlapped the button by a pixel or two).
  for (const display of ['inline', 'contents']) {
    test(`a ${display} trigger: the panel sits offset px below the button it holds`, async ({
      page,
    }) => {
      await setContent(
        page,
        `<div style="padding: 16px">
          <empty-tortilla-popover placement="bottom" offset="8">
            <span slot="trigger" style="display: ${display}"
              ><button style="display: inline-block; padding: 12px 16px; font-size: 14px">Open</button></span
            >
            <div style="width: 200px; height: 60px">Panel content</div>
          </empty-tortilla-popover>
        </div>`,
      );
      await page.getByRole('button', { name: 'Open' }).click();
      const panel = page.locator('[data-part="panel"]');
      await expect(panel).toBeVisible();
      const button = (await page.getByRole('button', { name: 'Open' }).boundingBox())!;
      await expect
        .poll(async () => Math.round((await panel.boundingBox())!.y - (button.y + button.height)))
        .toBe(8);
    });
  }

  test('panel is hidden by default', async ({ page }) => {
    await setContent(
      page,
      `
      <empty-tortilla-popover>
        <button slot="trigger">Open</button>
        <p>Panel content</p>
      </empty-tortilla-popover>
    `,
    );
    await expect(page.locator('[data-part="panel"]')).toHaveAttribute('data-state', 'closed');
    await expect(page.locator('[data-part="panel"]')).toBeHidden();
  });

  test('clicking trigger opens the panel', async ({ page }) => {
    await setContent(
      page,
      `
      <empty-tortilla-popover>
        <button slot="trigger">Open</button>
        <p>Panel content</p>
      </empty-tortilla-popover>
    `,
    );
    await page.locator('button[slot="trigger"]').click();
    await expect(page.locator('[data-part="panel"]')).toHaveAttribute('data-state', 'open');
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
  });

  test('clicking trigger again closes the panel', async ({ page }) => {
    await setContent(
      page,
      `
      <empty-tortilla-popover>
        <button slot="trigger">Open</button>
        <p>Panel content</p>
      </empty-tortilla-popover>
    `,
    );
    await page.locator('button[slot="trigger"]').click();
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
    await page.locator('button[slot="trigger"]').click();
    await expect(page.locator('[data-part="panel"]')).toBeHidden();
  });

  test('Escape key closes the panel', async ({ page }) => {
    await setContent(
      page,
      `
      <empty-tortilla-popover>
        <button slot="trigger">Open</button>
        <p>Panel content</p>
      </empty-tortilla-popover>
    `,
    );
    await page.locator('button[slot="trigger"]').click();
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-part="panel"]')).toBeHidden();
  });

  test('Escape returns focus to trigger', async ({ page }) => {
    await setContent(
      page,
      `
      <empty-tortilla-popover>
        <button slot="trigger" id="trig">Open</button>
        <p>Panel content</p>
      </empty-tortilla-popover>
    `,
    );
    await page.locator('button[slot="trigger"]').click();
    await page.keyboard.press('Escape');
    await expect(page.locator('#trig')).toBeFocused();
  });

  test('clicking outside closes the panel', async ({ page }) => {
    await setContent(
      page,
      `
      <empty-tortilla-popover>
        <button slot="trigger">Open</button>
        <p>Panel content</p>
      </empty-tortilla-popover>
      <p id="outside">Outside</p>
    `,
    );
    await page.locator('button[slot="trigger"]').click();
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
    await page.locator('#outside').click();
    await expect(page.locator('[data-part="panel"]')).toBeHidden();
  });

  test('closeOnOutsideClick=false keeps panel open on outside click', async ({ page }) => {
    await setContent(
      page,
      `
      <empty-tortilla-popover close-on-outside-click="false">
        <button slot="trigger">Open</button>
        <p>Panel content</p>
      </empty-tortilla-popover>
      <p id="outside">Outside</p>
    `,
    );
    await page.locator('button[slot="trigger"]').click();
    await page.locator('#outside').click();
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
  });

  test('emits emptyTortillaPopoverOpen on trigger click', async ({ page }) => {
    await setContent(
      page,
      `
      <empty-tortilla-popover>
        <button slot="trigger">Open</button>
        <p>Panel</p>
      </empty-tortilla-popover>
    `,
    );
    const getEvents = await spyOnEvent(page, 'emptyTortillaPopoverOpen');
    await page.locator('button[slot="trigger"]').click();
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
    const events = await getEvents();
    expect(events).toHaveLength(1);
  });

  test('emits emptyTortillaPopoverClose on Escape', async ({ page }) => {
    await setContent(
      page,
      `
      <empty-tortilla-popover>
        <button slot="trigger">Open</button>
        <p>Panel</p>
      </empty-tortilla-popover>
    `,
    );
    await page.locator('button[slot="trigger"]').click();
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
    const getEvents = await spyOnEvent(page, 'emptyTortillaPopoverClose');
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-part="panel"]')).toBeHidden();
    const events = await getEvents();
    expect(events).toHaveLength(1);
  });

  // ── openOn="dblclick" ──────────────────────────────────────────────────

  test('openOn="dblclick": single click does not open panel', async ({ page }) => {
    await setContent(
      page,
      `
      <empty-tortilla-popover open-on="dblclick">
        <button slot="trigger">Double-click me</button>
        <p>Panel</p>
      </empty-tortilla-popover>
    `,
    );
    await page.locator('button[slot="trigger"]').click();
    await expect(page.locator('[data-part="panel"]')).toBeHidden();
  });

  test('openOn="dblclick": double-click opens panel', async ({ page }) => {
    await setContent(
      page,
      `
      <empty-tortilla-popover open-on="dblclick">
        <button slot="trigger">Double-click me</button>
        <p>Panel</p>
      </empty-tortilla-popover>
    `,
    );
    await page.locator('button[slot="trigger"]').dblclick();
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
  });

  test('openOn="dblclick": Enter key opens panel', async ({ page }) => {
    await setContent(
      page,
      `
      <empty-tortilla-popover open-on="dblclick">
        <button slot="trigger">Double-click me</button>
        <p>Panel</p>
      </empty-tortilla-popover>
    `,
    );
    await page.locator('button[slot="trigger"]').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
  });

  test('openOn="dblclick": Enter key closes panel when open', async ({ page }) => {
    // The disclosure model: focus stays on the trigger, so its next Enter closes the panel.
    // (With `focusOnOpen`, focus is in the panel and Escape closes it.)
    await setContent(
      page,
      `
      <empty-tortilla-popover open-on="dblclick" focus-on-open="false">
        <button slot="trigger">Double-click me</button>
        <p>Panel</p>
      </empty-tortilla-popover>
    `,
    );
    await page.locator('button[slot="trigger"]').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-part="panel"]')).toBeHidden();
  });

  test('openOn="dblclick": Escape closes panel', async ({ page }) => {
    await setContent(
      page,
      `
      <empty-tortilla-popover open-on="dblclick">
        <button slot="trigger">Double-click me</button>
        <p>Panel</p>
      </empty-tortilla-popover>
    `,
    );
    await page.locator('button[slot="trigger"]').dblclick();
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-part="panel"]')).toBeHidden();
  });

  test('openOn="dblclick": emits emptyTortillaPopoverOpen on dblclick', async ({ page }) => {
    await setContent(
      page,
      `
      <empty-tortilla-popover open-on="dblclick">
        <button slot="trigger">Double-click me</button>
        <p>Panel</p>
      </empty-tortilla-popover>
    `,
    );
    const getEvents = await spyOnEvent(page, 'emptyTortillaPopoverOpen');
    await page.locator('button[slot="trigger"]').dblclick();
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
    const events = await getEvents();
    expect(events).toHaveLength(1);
  });

  // ── openOn="hover" ─────────────────────────────────────────────────────

  test('openOn="hover": panel opens on mouseenter after openDelay', async ({ page }) => {
    await setContent(
      page,
      `
      <empty-tortilla-popover open-on="hover" open-delay="0">
        <button slot="trigger">Hover me</button>
        <p>Hover panel</p>
      </empty-tortilla-popover>
    `,
    );
    await page.locator('button[slot="trigger"]').hover();
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
  });

  test('openOn="hover": panel closes on mouseleave after closeDelay', async ({ page }) => {
    await setContent(
      page,
      `
      <empty-tortilla-popover open-on="hover" open-delay="0" close-delay="0">
        <button slot="trigger">Hover me</button>
        <p>Hover panel</p>
      </empty-tortilla-popover>
    `,
    );
    await page.locator('button[slot="trigger"]').hover();
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
    await page.mouse.move(0, 0);
    await expect(page.locator('[data-part="panel"]')).toBeHidden();
  });

  test('openOn="hover": panel stays open when mouse moves to panel', async ({ page }) => {
    await setContent(
      page,
      `
      <div style="padding: 40px;">
        <empty-tortilla-popover open-on="hover" open-delay="0" close-delay="200">
          <button slot="trigger">Hover me</button>
          <div style="margin-top:12px;padding:16px;border:1px solid #ccc;">Hover panel</div>
        </empty-tortilla-popover>
      </div>
    `,
    );
    await page.locator('button[slot="trigger"]').hover();
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
    await page.locator('[data-part="panel"]').hover();
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
  });

  test('openOn="hover": Enter key opens panel', async ({ page }) => {
    await setContent(
      page,
      `
      <empty-tortilla-popover open-on="hover" open-delay="0">
        <button slot="trigger">Hover me</button>
        <p>Hover panel</p>
      </empty-tortilla-popover>
    `,
    );
    await page.locator('button[slot="trigger"]').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
  });

  test('openOn="hover": Enter key opens panel and moves focus into first focusable element', async ({
    page,
  }) => {
    await setContent(
      page,
      `
      <empty-tortilla-popover open-on="hover" open-delay="0">
        <button slot="trigger">Hover me</button>
        <div><button id="panel-btn">Action</button></div>
      </empty-tortilla-popover>
    `,
    );
    await page.locator('button[slot="trigger"]').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
    await expect(page.locator('#panel-btn')).toBeFocused();
  });

  test('openOn="hover": Enter key on open panel moves focus into first focusable element', async ({
    page,
  }) => {
    await setContent(
      page,
      `
      <empty-tortilla-popover open-on="hover" open-delay="0">
        <button slot="trigger">Hover me</button>
        <div><button id="panel-btn">Action</button></div>
      </empty-tortilla-popover>
    `,
    );
    await page.locator('button[slot="trigger"]').hover();
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
    await page.locator('button[slot="trigger"]').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#panel-btn')).toBeFocused();
  });

  test('openOn="hover": panel opens on keyboard focus', async ({ page }) => {
    await setContent(
      page,
      `
      <empty-tortilla-popover open-on="hover" open-delay="0">
        <button slot="trigger">Focus me</button>
        <p>Hover panel</p>
      </empty-tortilla-popover>
    `,
    );
    await page.locator('button[slot="trigger"]').focus();
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
  });

  test('openOn="hover": Escape closes panel', async ({ page }) => {
    await setContent(
      page,
      `
      <empty-tortilla-popover open-on="hover" open-delay="0">
        <button slot="trigger">Hover me</button>
        <p>Hover panel</p>
      </empty-tortilla-popover>
    `,
    );
    await page.locator('button[slot="trigger"]').hover();
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-part="panel"]')).toBeHidden();
  });

  test('openOn="hover": emits emptyTortillaPopoverOpen on hover', async ({ page }) => {
    await setContent(
      page,
      `
      <empty-tortilla-popover open-on="hover" open-delay="0">
        <button slot="trigger">Hover me</button>
        <p>Hover panel</p>
      </empty-tortilla-popover>
    `,
    );
    const getEvents = await spyOnEvent(page, 'emptyTortillaPopoverOpen');
    await page.locator('button[slot="trigger"]').hover();
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
    const events = await getEvents();
    expect(events).toHaveLength(1);
  });

  test('openOn="hover": emits emptyTortillaPopoverClose on mouseleave', async ({ page }) => {
    await setContent(
      page,
      `
      <empty-tortilla-popover open-on="hover" open-delay="0" close-delay="0">
        <button slot="trigger">Hover me</button>
        <p>Hover panel</p>
      </empty-tortilla-popover>
    `,
    );
    await page.locator('button[slot="trigger"]').hover();
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
    const getEvents = await spyOnEvent(page, 'emptyTortillaPopoverClose');
    await page.mouse.move(0, 0);
    await expect(page.locator('[data-part="panel"]')).toBeHidden();
    const events = await getEvents();
    expect(events).toHaveLength(1);
  });

  // ── Escape layering and focus ──────────────────────────────────────────

  test('Escape closes only the innermost of two nested popovers', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-popover id="outer">
        <button slot="trigger" id="ot">Filters</button>
        <empty-tortilla-popover id="inner">
          <button slot="trigger" id="it">More</button>
          <p>Inner panel</p>
        </empty-tortilla-popover>
      </empty-tortilla-popover>`,
    );
    await page.locator('#ot').click();
    await page.locator('#it').click();
    const isOpen = (id: string) =>
      page.locator(`#${id}`).evaluate((el) => (el as HTMLElement & { open: boolean }).open);
    await expect.poll(() => isOpen('inner')).toBe(true);
    await page.keyboard.press('Escape');
    await expect.poll(() => isOpen('inner')).toBe(false);
    expect(await isOpen('outer')).toBe(true);
    await expect(page.locator('#it')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect.poll(() => isOpen('outer')).toBe(false);
    await expect(page.locator('#ot')).toBeFocused();
  });

  test('Escape on a hover popover does not move focus from an unrelated input', async ({
    page,
  }) => {
    await setContent(
      page,
      `<input id="field" />
      <empty-tortilla-popover open-on="hover" open-delay="0">
        <button slot="trigger" id="t">Hover me</button>
        <p>Hover panel</p>
      </empty-tortilla-popover>`,
    );
    await page.locator('#field').focus();
    await page.locator('#t').hover();
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-part="panel"]')).toBeHidden();
    await expect(page.locator('#field')).toBeFocused();
  });

  test('Escape on a click popover left open does not move focus from an unrelated input', async ({
    page,
  }) => {
    await setContent(
      page,
      `<input id="field" />
      <empty-tortilla-popover close-on-outside-click="false">
        <button slot="trigger" id="t">Open</button>
        <p>Panel</p>
      </empty-tortilla-popover>`,
    );
    await page.locator('#t').click();
    await page.locator('#field').focus();
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-part="panel"]')).toBeHidden();
    await expect(page.locator('#field')).toBeFocused();
  });

  test('a popover does not close on an Escape an inner control already handled', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-popover>
        <button slot="trigger">Open</button>
        <input id="inner" />
      </empty-tortilla-popover>`,
    );
    await page.locator('#inner').evaluate((el) =>
      el.addEventListener('keydown', (e) => {
        if ((e as KeyboardEvent).key === 'Escape') e.preventDefault();
      }),
    );
    await page.locator('button[slot="trigger"]').click();
    // A hidden input cannot take focus: wait for the panel's render first.
    await expect(page.locator('#inner')).toBeVisible();
    await page.locator('#inner').focus();
    await expect(page.locator('#inner')).toBeFocused();
    await page.keyboard.press('Escape');
    expect(
      await page
        .locator('empty-tortilla-popover')
        .evaluate((el) => (el as HTMLElement & { open: boolean }).open),
    ).toBe(true);
  });

  test('Escape in a dialog opened from the panel closes the dialog, not the popover', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-popover>
        <button slot="trigger" id="t">Filters</button>
        <button id="open-dlg" onclick="document.getElementById('dlg').open = true">Advanced</button>
        <empty-tortilla-dialog id="dlg" label="Advanced">
          <input id="in-dlg" />
        </empty-tortilla-dialog>
      </empty-tortilla-popover>`,
    );
    const isOpen = (sel: string) =>
      page.locator(sel).evaluate((el) => (el as HTMLElement & { open: boolean }).open);
    await page.locator('#t').click();
    await page.locator('#open-dlg').click();
    await expect.poll(() => isOpen('#dlg')).toBe(true);
    await expect(page.locator('#in-dlg')).toBeVisible();
    await page.locator('#in-dlg').focus();
    await expect(page.locator('#in-dlg')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect.poll(() => isOpen('#dlg')).toBe(false);
    expect(await isOpen('empty-tortilla-popover')).toBe(true);
    await page.keyboard.press('Escape');
    await expect.poll(() => isOpen('empty-tortilla-popover')).toBe(false);
  });

  // ── Outside dismissal ───────────────────────────────────────────────────

  test('a drag that starts in the panel and ends outside does not close it', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-popover>
        <button slot="trigger">Open</button>
        <p id="text">Some panel text to drag-select</p>
      </empty-tortilla-popover>
      <p id="outside" style="margin-top: 200px">Outside paragraph</p>`,
    );
    await page.locator('button[slot="trigger"]').click();
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
    // The browser dispatches the click on the common ancestor, which is outside the popover.
    const from = (await page.locator('#text').boundingBox())!;
    const to = (await page.locator('#outside').boundingBox())!;
    await page.mouse.move(from.x + 4, from.y + from.height / 2);
    await page.mouse.down();
    await page.mouse.move(to.x + 10, to.y + to.height / 2, { steps: 5 });
    await page.mouse.up();
    const isOpen = () =>
      page
        .locator('empty-tortilla-popover')
        .evaluate((el) => (el as HTMLElement & { open: boolean }).open);
    expect(await isOpen()).toBe(true);
    // A real outside click afterwards still dismisses.
    await page.locator('#outside').click();
    await expect(page.locator('[data-part="panel"]')).toBeHidden();
  });

  test('clicking a control that removes itself does not close the panel', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-popover>
        <button slot="trigger">Open</button>
        <div id="chips"><button id="chip">Remove me</button></div>
      </empty-tortilla-popover>`,
    );
    await page.locator('#chip').evaluate((el) => el.addEventListener('click', () => el.remove()));
    await page.locator('button[slot="trigger"]').click();
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
    await page.locator('#chip').click();
    await expect(page.locator('#chip')).toHaveCount(0);
    expect(
      await page
        .locator('empty-tortilla-popover')
        .evaluate((el) => (el as HTMLElement & { open: boolean }).open),
    ).toBe(true);
  });

  // ── axe ────────────────────────────────────────────────────────────────

  test('axe audit passes — closed', async ({ page }) => {
    await setContent(
      page,
      `
      <empty-tortilla-popover>
        <button slot="trigger">Open popover</button>
        <p>Popover content</p>
      </empty-tortilla-popover>
    `,
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — open', async ({ page }) => {
    await setContent(
      page,
      `
      <empty-tortilla-popover label="Popover">
        <button slot="trigger">Open popover</button>
        <p>Popover content</p>
      </empty-tortilla-popover>
    `,
    );
    await page.locator('button[slot="trigger"]').click();
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — openOn="hover" open', async ({ page }) => {
    await setContent(
      page,
      `
      <empty-tortilla-popover open-on="hover" open-delay="0" label="Info card">
        <button slot="trigger">Hover me</button>
        <p>Hover panel content</p>
      </empty-tortilla-popover>
    `,
    );
    await page.locator('button[slot="trigger"]').hover();
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  // ── visual snapshots ───────────────────────────────────────────────────

  test('visual: popover-closed', async ({ page }) => {
    await setContent(
      page,
      `
      <div style="padding: 80px; display: inline-block;">
        <empty-tortilla-popover>
          <button slot="trigger">Open</button>
          <p>Panel content</p>
        </empty-tortilla-popover>
      </div>
    `,
    );
    await expect(page).toHaveScreenshot('popover-closed.png');
  });

  test('visual: popover-open-bottom', async ({ page }) => {
    await setContent(
      page,
      `
      <div style="padding: 80px; display: inline-block;">
        <empty-tortilla-popover placement="bottom">
          <button slot="trigger">Open</button>
          <p style="margin:0;padding:8px;">Panel content</p>
        </empty-tortilla-popover>
      </div>
    `,
    );
    await page.locator('button[slot="trigger"]').click();
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
    await expect(page).toHaveScreenshot('popover-open-bottom.png');
  });

  test('visual: popover-open-top', async ({ page }) => {
    await setContent(
      page,
      `
      <div style="padding: 120px; display: inline-block;">
        <empty-tortilla-popover placement="top">
          <button slot="trigger">Open</button>
          <p style="margin:0;padding:8px;">Panel content</p>
        </empty-tortilla-popover>
      </div>
    `,
    );
    await page.locator('button[slot="trigger"]').click();
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
    await expect(page).toHaveScreenshot('popover-open-top.png');
  });

  test('visual: popover-open-hover', async ({ page }) => {
    await setContent(
      page,
      `
      <div style="padding: 80px; display: inline-block;">
        <empty-tortilla-popover open-on="hover" open-delay="0" label="Profile">
          <button slot="trigger">Hover me</button>
          <div style="padding: 12px; border: 1px solid #e5e7eb; border-radius: 8px; background: white; min-width: 160px;">
            <strong>Jane Doe</strong>
            <p style="margin: 4px 0 0; font-size: 14px; color: #6b7280;">Frontend Engineer</p>
          </div>
        </empty-tortilla-popover>
      </div>
    `,
    );
    await page.locator('button[slot="trigger"]').hover();
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
    await expect(page).toHaveScreenshot('popover-open-hover.png');
  });

  // ── After a DOM move (a keyed re-order, a portal) ─────────────────────

  test('still opens on click after it is moved in the DOM', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-popover>
        <button slot="trigger">Open</button>
        <p>Panel content</p>
      </empty-tortilla-popover>`,
    );
    await moveElement(page, 'empty-tortilla-popover');
    await page.locator('button[slot="trigger"]').click();
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
    await expect(page.locator('button[slot="trigger"]')).toHaveAttribute('aria-expanded', 'true');
  });

  test('openOn="hover": still opens on hover and on focus after it is moved in the DOM', async ({
    page,
  }) => {
    await setContent(
      page,
      `<button id="before">Before</button>
      <empty-tortilla-popover open-on="hover" open-delay="0" close-delay="0">
        <button slot="trigger">Hover me</button>
        <p>Hover panel</p>
      </empty-tortilla-popover>`,
    );
    await moveElement(page, 'empty-tortilla-popover');
    await page.locator('button[slot="trigger"]').hover();
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
    await page.mouse.move(0, 0);
    await expect(page.locator('[data-part="panel"]')).toBeHidden();
    await page.locator('button[slot="trigger"]').focus();
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
  });

  test('hover mode: a click on the panel text after the trigger had focus keeps it open', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-popover open-on="hover" open-delay="0">
         <button slot="trigger" id="t">Profile</button>
         <p id="text" style="margin: 0; padding: 16px">Jane Doe, product designer</p>
       </empty-tortilla-popover>`,
    );
    await page.locator('#t').hover();
    await expect(page.locator('#text')).toBeVisible();
    await page.locator('#t').click();
    await page.locator('#text').hover();
    await page.locator('#text').click();
    // negative check: the click inside does not close it
    await page.evaluate(() => new Promise((r) => setTimeout(r, 100)));
    await expect(page.locator('#text')).toBeVisible();
  });

  test('a trigger swapped for a new element gets the ARIA and the focus return', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-popover>
         <button slot="trigger" id="old">Open</button>
         <button id="inside">Inside</button>
       </empty-tortilla-popover>`,
    );
    await page.evaluate(() => {
      const next = document.createElement('button');
      next.slot = 'trigger';
      next.id = 'new';
      next.textContent = 'Open';
      document.getElementById('old')!.replaceWith(next);
    });
    await expect(page.locator('#new')).toHaveAttribute('aria-expanded', 'false');
    await page.locator('#new').click();
    await expect(page.locator('#new')).toHaveAttribute('aria-expanded', 'true');
    await page.locator('#inside').focus();
    await page.keyboard.press('Escape');
    await expect(page.locator('#new')).toBeFocused();
  });

  test('a logical placement follows the writing direction', async ({ page }) => {
    await setContent(
      page,
      `<div dir="rtl" style="padding: 200px">
         <empty-tortilla-popover placement="end" default-open>
           <button slot="trigger" id="t">Open</button>
           <p style="margin: 0; width: 80px">Panel</p>
         </empty-tortilla-popover>
       </div>`,
    );
    const trigger = (await page.locator('#t').boundingBox())!;
    await expect
      .poll(async () => (await page.locator('[data-part="panel"]').boundingBox())!.x)
      .toBeLessThan(trigger.x);
  });
});

test.describe('empty-tortilla-popover — the first painted frame (2026-11-22)', () => {
  test('a popover that loads open inside an animation frame paints placed, not in flow', async ({
    page,
  }) => {
    const markup = `<div style="padding: 160px 240px"><empty-tortilla-popover default-open label="Info">
      <button slot="trigger">Open</button><p>Panel body</p></empty-tortilla-popover></div>`;
    // Loads the component's code first (the lazy build fetches it on first use).
    await setContent(page, `<div id="host">${markup}</div>`);
    const painted = await paintedFrames(page, markup, () => {
      const panel = document.querySelector<HTMLElement>('#host [data-part="panel"]');
      if (!panel?.checkVisibility({ visibilityProperty: true, checkVisibilityCSS: true }))
        return null;
      const p = panel.getBoundingClientRect();
      const t = document.querySelector('#host [slot="trigger"]')!.getBoundingClientRect();
      // The default placement: below the trigger, centred on it.
      return {
        below: Math.round(p.top) >= Math.round(t.bottom),
        centred: Math.abs(p.left + p.width / 2 - (t.left + t.width / 2)) < 1,
      };
    });
    // Placed a frame late, it used to paint one frame in flow, across the whole row.
    expect(statesOf(painted)).toEqual([{ below: true, centred: true }]);
  });
});

test.describe('empty-tortilla-popover — a side placement near an edge (2026-11-22)', () => {
  /**
   * A 200×160 panel on `placement`, its trigger (`width` px wide) at `left`/`top` in a 900×320
   * viewport.
   */
  const near = (placement: string, left: number, top: number, width = 40) =>
    `<div style="position:absolute;left:${left}px;top:${top}px">
      <empty-tortilla-popover placement="${placement}" default-open label="Info">
        <button slot="trigger" style="width:${width}px">Info</button>
        <div style="width:200px;height:160px">Body</div>
      </empty-tortilla-popover>
    </div>`;

  const boxes = (page: import('@playwright/test').Page) =>
    page.evaluate(() => {
      const box = (sel: string) => document.querySelector(sel)!.getBoundingClientRect();
      const t = box('[slot="trigger"]');
      const p = box('[data-part="panel"]');
      return { t, p: { left: p.left, right: p.right, top: p.top, bottom: p.bottom } };
    });

  for (const [placement, left, top, width, where] of [
    ['right', 11, 230, 40, 'near the bottom'],
    ['left', 700, 230, 40, 'near the bottom'],
    ['right-start', 11, 230, 40, 'near the bottom'],
    // Centred on a wide trigger near the top, the panel would stick out above the viewport,
    // while below the trigger it fits: it used to go there.
    ['right', 11, 20, 220, 'near the top'],
  ] as const) {
    test(`${placement} ${where}: short of height, the panel stays on its side and shifts`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 900, height: 320 });
      await setContent(page, near(placement, left, top, width));
      await expect(page.locator('[data-part="panel"]')).toBeVisible();
      await expect
        .poll(async () => {
          const { t, p } = await boxes(page);
          const beside = placement.startsWith('right') ? p.left >= t.right : p.right <= t.left;
          return beside && p.bottom <= 320 && p.top >= 0;
        })
        .toBe(true);
    });
  }

  test('with the width on neither side, a side placement still falls back above or below', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await setContent(page, near('right', 140, 100));
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
    await expect
      .poll(async () => {
        const { t, p } = await boxes(page);
        return p.top >= t.bottom || p.bottom <= t.top;
      })
      .toBe(true);
  });
});

// A panel is placed again when its own size changes, or its anchor's, with no scroll and no
// resize to say so: late content, text spacing, a font, a consumer swapping what is inside.
// It used to stay where the smaller panel had been put until the next scroll or resize.
test.describe(
  'empty-tortilla-popover — a panel or an anchor that changes size (2026-11-26)',
  { tag: '@mobile' },
  () => {
    type Page = import('@playwright/test').Page;

    /** A popover that loads open, its trigger at `left`/`top` of the page, `body` in its panel. */
    const at = (left: number, top: number, body: string, attrs = '') =>
      `<style>body { margin: 0 }</style>
      <div style="position:absolute;left:${left}px;top:${top}px">
        <empty-tortilla-popover default-open label="Info" ${attrs}>
          <button slot="trigger" style="width:40px;height:24px;padding:0;border:0">i</button>
          ${body}
        </empty-tortilla-popover>
      </div>`;

    const boxes = (page: Page) =>
      page.evaluate(() => {
        const box = (sel: string) => {
          // The prototype's, so a test that counts the trigger's measurements does not count these.
          const r = Element.prototype.getBoundingClientRect.call(document.querySelector(sel)!);
          return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width };
        };
        return { t: box('[slot="trigger"]'), p: box('[data-part="panel"]') };
      });

    /** How far the panel's centre is from its trigger's, in px. */
    const offCentre = async (page: Page) => {
      const { t, p } = await boxes(page);
      return Math.abs((p.left + p.right) / 2 - (t.left + t.right) / 2);
    };

    /** The panel's box once a resize event has placed it: where a fresh placement puts it. */
    const afterResize = async (page: Page) => {
      await page.evaluate(() => window.dispatchEvent(new Event('resize')));
      await afterFrames(page);
      return (await boxes(page)).p;
    };

    test('content that grows wider: the panel is centred on its trigger again', async ({
      page,
    }) => {
      await page.setViewportSize({ width: 800, height: 400 });
      await setContent(page, at(380, 40, `<div id="body" style="width:100px;height:40px"></div>`));
      await expect(page.locator('[data-part="panel"]')).toBeVisible();
      await expect.poll(() => offCentre(page)).toBeLessThan(1);

      await page.locator('#body').evaluate((el) => (el.style.width = '300px'));
      await expect.poll(() => offCentre(page)).toBeLessThan(1);
      const placed = (await boxes(page)).p;
      expect(placed.width).toBe(300);
      expect(await afterResize(page)).toEqual(placed);
    });

    test('content that grows taller above its trigger: the panel moves up, not over it', async ({
      page,
    }) => {
      await page.setViewportSize({ width: 800, height: 600 });
      await setContent(
        page,
        at(380, 400, `<div id="body" style="width:160px;height:40px"></div>`, 'placement="top"'),
      );
      const gap = async () => {
        const { t, p } = await boxes(page);
        return Math.round(t.top - p.bottom);
      };
      await expect(page.locator('[data-part="panel"]')).toBeVisible();
      await expect.poll(gap).toBe(8);

      await page.locator('#body').evaluate((el) => (el.style.height = '200px'));
      await expect.poll(gap).toBe(8);
      const placed = (await boxes(page)).p;
      expect(await afterResize(page)).toEqual(placed);
    });

    test('text that grows near the right edge of a 320 px viewport ends inside it', async ({
      page,
    }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      await setContent(
        page,
        at(
          250,
          40,
          `<p style="margin:0;white-space:nowrap;font:14px/20px monospace">Shown on the invoice</p>`,
        ),
      );
      await expect(page.locator('[data-part="panel"]')).toBeVisible();
      await expect.poll(async () => Math.round((await boxes(page)).p.right)).toBe(312);
      const narrow = (await boxes(page)).p.width;

      // The text spacing of WCAG 1.4.12, applied by the reader while the panel is open.
      await page.addStyleTag({ content: '* { letter-spacing: 0.12em; word-spacing: 0.16em }' });
      await expect
        .poll(async () => {
          const { p } = await boxes(page);
          return p.width > narrow && Math.round(p.right) === 312;
        })
        .toBe(true);
      const placed = (await boxes(page)).p;
      expect(placed.left).toBeGreaterThanOrEqual(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
      expect(await afterResize(page)).toEqual(placed);
    });

    test('an anchor that grows taller moves the panel down with its edge', async ({ page }) => {
      await page.setViewportSize({ width: 800, height: 600 });
      await setContent(page, at(380, 40, `<div style="width:160px;height:40px"></div>`));
      const gap = async () => {
        const { t, p } = await boxes(page);
        return Math.round(p.top - t.bottom);
      };
      await expect(page.locator('[data-part="panel"]')).toBeVisible();
      await expect.poll(gap).toBe(8);
      await page.locator('[slot="trigger"]').evaluate((el) => (el.style.height = '72px'));
      await expect.poll(gap).toBe(8);
    });

    test('a button that grows inside an inline trigger moves the panel too', async ({ page }) => {
      await page.setViewportSize({ width: 800, height: 600 });
      await setContent(
        page,
        `<style>body { margin: 0 }</style>
        <div style="position:absolute;left:380px;top:40px">
          <empty-tortilla-popover default-open label="Info">
            <span slot="trigger"><button id="inner" style="display:inline-block;height:24px">i</button></span>
            <div style="width:160px;height:40px"></div>
          </empty-tortilla-popover>
        </div>`,
      );
      const gap = () =>
        page.evaluate(() => {
          const bottom = document.querySelector('#inner')!.getBoundingClientRect().bottom;
          const top = document.querySelector('[data-part="panel"]')!.getBoundingClientRect().top;
          return Math.round(top - bottom);
        });
      await expect(page.locator('[data-part="panel"]')).toBeVisible();
      await expect.poll(gap).toBe(8);
      await page.locator('#inner').evaluate((el) => (el.style.height = '72px'));
      await expect.poll(gap).toBe(8);
    });

    test('content swapped for content of the same size places nothing; a bigger one does', async ({
      page,
    }) => {
      await page.setViewportSize({ width: 800, height: 400 });
      await setContent(
        page,
        at(380, 40, `<div id="body" style="width:100px;height:40px">One</div>`),
      );
      await expect(page.locator('[data-part="panel"]')).toBeVisible();
      await expect.poll(() => offCentre(page)).toBeLessThan(1);
      // The open itself places twice (now, and a frame later): let that pass before counting.
      await afterFrames(page);
      const measured = await countMeasurements(page, '[slot="trigger"]');

      await page.locator('#body').evaluate((el) => {
        const next = document.createElement('div');
        next.id = 'body';
        next.style.cssText = 'width:100px;height:40px';
        next.textContent = 'Two';
        el.replaceWith(next);
      });
      await afterFrames(page);
      expect(await measured()).toBe(0);

      await page.locator('#body').evaluate((el) => (el.style.width = '300px'));
      await expect.poll(measured).toBeGreaterThan(0);
      await expect.poll(() => offCentre(page)).toBeLessThan(1);
      // One change, one placement: the count stands still once it has been made.
      await afterFrames(page);
      const settled = await measured();
      await afterFrames(page);
      expect(await measured()).toBe(settled);
    });

    test('a panel whose width depends on where it sits settles instead of chasing itself', async ({
      page,
    }) => {
      // Shrink-to-fit: an absolute panel is as wide as the room right of its `left` allows, so
      // moving it left makes it wider, which is a size change the placement itself caused.
      // Chased, that goes on for a placement a frame until the panel reaches the left edge.
      await page.setViewportSize({ width: 320, height: 640 });
      await setContent(
        page,
        `<style>body { margin: 0 }</style>
        <div style="margin:40px 0 0 250px">
          <empty-tortilla-popover default-open label="Info">
            <button slot="trigger" style="width:40px;height:24px;padding:0;border:0">i</button>
            <p id="text" style="margin:0;font:14px/20px monospace">Shown on the invoice your customer receives</p>
          </empty-tortilla-popover>
        </div>`,
      );
      await expect(page.locator('[data-part="panel"]')).toBeVisible();
      await afterFrames(page);
      const measured = await countMeasurements(page, '[slot="trigger"]');
      const before = (await boxes(page)).p;
      await page
        .locator('#text')
        .evaluate((el) => (el.textContent += ' at the end of each month, with the tax shown'));
      await expect.poll(measured).toBeGreaterThan(0);
      await afterFrames(page);
      const settled = await measured();
      const placed = (await boxes(page)).p;
      expect(placed.left).toBeLessThan(before.left);
      await afterFrames(page, 8);
      expect(await measured()).toBe(settled);
      expect((await boxes(page)).p).toEqual(placed);
    });

    test('the size watch is there while open and gone after close', async ({ page }) => {
      await countSizeWatches(page);
      await page.setViewportSize({ width: 800, height: 400 });
      await setContent(
        page,
        at(380, 40, `<div id="body" style="width:100px;height:40px"></div>`).replace(
          'default-open',
          '',
        ),
      );
      const watched = () =>
        Promise.all([
          sizeWatches(page, '[data-part="panel"]'),
          sizeWatches(page, '[slot="trigger"]'),
        ]);
      expect(await watched()).toEqual([0, 0]);

      await page.locator('[slot="trigger"]').click();
      await expect(page.locator('[data-part="panel"]')).toBeVisible();
      await expect.poll(watched).toEqual([1, 1]);

      await page.keyboard.press('Escape');
      await expect(page.locator('[data-part="panel"]')).toBeHidden();
      expect(await watched()).toEqual([0, 0]);

      // Closed: content that grows places nothing (and throws nothing: the fixture checks).
      const measured = await countMeasurements(page, '[slot="trigger"]');
      await page.locator('#body').evaluate((el) => (el.style.width = '300px'));
      await afterFrames(page);
      expect(await measured()).toBe(0);

      // Open again: placed for the size it has now.
      await page.locator('[slot="trigger"]').click();
      await expect(page.locator('[data-part="panel"]')).toBeVisible();
      await expect.poll(() => offCentre(page)).toBeLessThan(1);
      await expect.poll(watched).toEqual([1, 1]);
    });

    test('removed while open, the watch goes; moved while open, it comes back once', async ({
      page,
    }) => {
      await countSizeWatches(page);
      await page.setViewportSize({ width: 800, height: 400 });
      await setContent(page, at(380, 40, `<div id="body" style="width:100px;height:40px"></div>`));
      const watched = () => sizeWatches(page, '[data-part="panel"]');
      await expect(page.locator('[data-part="panel"]')).toBeVisible();
      await expect.poll(watched).toBe(1);

      const moved = await moveElement(page, 'empty-tortilla-popover');
      await expect.poll(watched).toBe(1);
      // Away from the left edge, so the panel can be centred on its trigger there.
      await page
        .locator(moved)
        .evaluate((el) => (el.style.cssText = 'position:absolute;left:380px;top:140px'));
      await page.locator('#body').evaluate((el) => (el.style.width = '300px'));
      await expect.poll(() => offCentre(page)).toBeLessThan(1);
      expect((await boxes(page)).p.width).toBe(300);
      expect(await watched()).toBe(1);

      // Taken out of the page for good: nothing is watched, and its content can still change.
      await page.evaluate(() => {
        const el = document.querySelector('empty-tortilla-popover')!;
        el.remove();
        (window as any).__removed = el;
        el.querySelector<HTMLElement>('#body')!.style.width = '500px';
      });
      await afterFrames(page);
      expect(
        await page.evaluate(() => (window as any).__sizeWatches('[data-part="panel"], #body')),
      ).toBe(0);
    });
  },
);
