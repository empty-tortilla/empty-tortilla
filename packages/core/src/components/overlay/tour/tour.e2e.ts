import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe, spyOnEvent, afterFrames } from '../../../e2e-utils';
import { countSizeWatches, sizeWatches } from '../../../e2e-size-watch';
import { paintedFrames, statesOf } from '../../../e2e-frames';
import { dispatchKey } from '../../../e2e-keys';

/** Three well-separated targets so a step's panel provably moves between them. */
const PAGE = `
  <style>
    body { margin: 0; font-family: system-ui, sans-serif; }
    #targets { display: flex; justify-content: space-between; padding: 40px; }
    #a, #b, #c { width: 120px; height: 40px; border: 1px solid #cbd5e1; border-radius: 8px;
                 display: flex; align-items: center; justify-content: center; font-size: 13px; }
    [data-part='step-panel'] { width: 240px; padding: 12px; background: #fff;
                               border: 1px solid #e2e8f0; border-radius: 10px; }
    [data-part='backdrop'] { background: rgba(15, 23, 42, 0.5); }
    [data-part='spotlight'] { box-shadow: 0 0 0 9999px rgba(15, 23, 42, 0.5); border-radius: 8px; }
  </style>
  <div id="targets"><div id="a">Alpha</div><div id="b">Beta</div><div id="c">Gamma</div></div>
`;

const STEPS = `
  <empty-tortilla-tour-step target="#a" heading="Alpha" description="The first thing." value="a"></empty-tortilla-tour-step>
  <empty-tortilla-tour-step target="#b" heading="Beta" description="The second thing." value="b"></empty-tortilla-tour-step>
  <empty-tortilla-tour-step target="#c" heading="Gamma" description="The last thing." value="c"></empty-tortilla-tour-step>
`;

const tour = (attrs = '', steps = STEPS) =>
  `${PAGE}<empty-tortilla-tour ${attrs}>${steps}</empty-tortilla-tour>`;

test.describe('empty-tortilla-tour', () => {
  test('anchors the step panel to its target, and moves it on Next', async ({ page }) => {
    await setContent(page, tour('default-open'));

    const panel = page.locator('[data-part="step-panel"]');
    await expect(panel).toBeVisible();

    const near = async (id: string) => {
      const p = (await panel.boundingBox())!;
      const t = (await page.locator(id).boundingBox())!;
      // Horizontal centres roughly agree — the panel is anchored to this target and not to
      // one of the others, which sit hundreds of pixels away.
      return Math.abs(p.x + p.width / 2 - (t.x + t.width / 2));
    };

    expect(await near('#a')).toBeLessThan(60);
    const distToBBefore = await near('#b');

    await page.locator('[data-part="next-button"]').click();
    await expect(page.locator('[data-part="progress"]')).toContainText('2 of 3');

    expect(await near('#b')).toBeLessThan(60);
    // And it genuinely moved rather than happening to satisfy both.
    expect(await near('#b')).toBeLessThan(distToBBefore);
  });

  test('walks the whole tour and finishes, emitting finish exactly once', async ({ page }) => {
    await setContent(page, tour('default-open'));
    const getFinish = await spyOnEvent(page, 'emptyTortillaTourFinish');
    const getSkip = await spyOnEvent(page, 'emptyTortillaTourSkip');

    await page.locator('[data-part="next-button"]').click();
    await page.locator('[data-part="next-button"]').click();
    await expect(page.locator('[data-part="next-button"]')).toHaveText('Done');
    await page.locator('[data-part="next-button"]').click();

    await expect(page.locator('[data-part="step-panel"]')).toBeHidden();
    expect(await getFinish()).toHaveLength(1);
    // Completing is not abandoning — a consumer measuring drop-off depends on the difference.
    expect(await getSkip()).toEqual([]);
  });

  test('a consumer sees exactly one close, not the composed popover’s as well', async ({
    page,
  }) => {
    await setContent(page, tour('default-open'));
    const getClose = await spyOnEvent(page, 'emptyTortillaTourClose');
    const getPopoverClose = await spyOnEvent(page, 'emptyTortillaPopoverClose');

    await page.locator('[data-part="skip-button"]').click();
    await expect(page.locator('[data-part="step-panel"]')).toBeHidden();

    // The composed popover emits emptyTortillaPopoverClose when `open` goes false; the tour
    // stops it at the popover, so a consumer hears only the tour's own close.
    expect(await getClose()).toHaveLength(1);
    expect(await getPopoverClose()).toEqual([]);
  });

  test('focus goes to the panel on open; Next and Back keep it and the live region says the new step', async ({
    page,
  }) => {
    await setContent(page, `<button id="page">page</button>${tour('default-open')}`);

    const panel = page.locator('[data-part="step-panel"]');
    const status = page.locator('empty-tortilla-tour [data-part="status"]');
    const next = page.locator('[data-part="next-button"]');
    await expect(panel).toBeFocused();
    // What focus reads: the dialog's name, then the step's text and its place.
    await expect(panel).toHaveAccessibleName('Product tour');
    await expect(panel).toHaveAccessibleDescription('Alpha The first thing. 1 of 3');
    await expect(status).toHaveText('');

    // Next from the keyboard: focus moving from the button to the panel around it is silent in
    // NVDA (its cursor is already inside), so the step is announced and focus stays put.
    await next.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-part="progress"]')).toContainText('2 of 3');
    await expect(next).toBeFocused();
    await expect(status).toHaveText('Beta, 2 of 3. The second thing.');
    // The description stands still while focus is in the panel: the live region is the one
    // voice for a step changed from there (Orca also speaks a description that changes).
    await expect(panel).toHaveAccessibleDescription('Alpha The first thing. 1 of 3');

    // Back to the first step disables Back: focus cannot stay on it, and goes to Next.
    await page.locator('[data-part="previous-button"]').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-part="progress"]')).toContainText('1 of 3');
    await expect(status).toHaveText('Alpha, 1 of 3. The first thing.');
    await expect(next).toBeFocused();

    // A step set from outside the panel moves focus to the panel, whose own announcement it is.
    await page.locator('#page').focus();
    await page
      .locator('empty-tortilla-tour')
      .evaluate((el: HTMLElement & { step: number }) => (el.step = 2));
    await expect(page.locator('[data-part="progress"]')).toContainText('3 of 3');
    await expect(panel).toBeFocused();
    await expect(panel).toHaveAccessibleDescription('Gamma The last thing. 3 of 3');
    await expect(status).toHaveText('');
  });

  test('the dialog’s description catches up with the step once focus has left the panel', async ({
    page,
  }) => {
    await setContent(page, `<button id="page">page</button>${tour('default-open')}`);
    const panel = page.locator('[data-part="step-panel"]');
    const next = page.locator('[data-part="next-button"]');
    await expect(panel).toBeFocused();

    await next.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-part="progress"]')).toContainText('2 of 3');
    await expect(panel).toHaveAccessibleDescription('Alpha The first thing. 1 of 3');

    // Focus leaves: whoever comes back to the dialog hears the step that is on show.
    await page.locator('#page').focus();
    await expect(panel).toHaveAccessibleDescription('Beta The second thing. 2 of 3');
    await panel.focus();
    await expect(panel).toHaveAccessibleDescription('Beta The second thing. 2 of 3');
  });

  test('hands focus back to whatever had it when the tour closes', async ({ page }) => {
    await setContent(page, tour('') + `<button id="starter">Start</button>`);
    await page.evaluate(() => {
      const btn = document.getElementById('starter')!;
      btn.addEventListener('click', () => {
        (document.querySelector('empty-tortilla-tour') as HTMLElement & { open: boolean }).open =
          true;
      });
    });

    await page.locator('#starter').click();
    await expect(page.locator('[data-part="step-panel"]')).toBeFocused();

    await page.locator('[data-part="skip-button"]').click();
    await expect(page.locator('#starter')).toBeFocused();
  });

  test('a tour that opened on load ends with focus on the target of its step, not on <body>', async ({
    page,
  }) => {
    await setContent(
      page,
      `${PAGE}<div id="tools"><span>Tools</span><button id="search">Search</button></div>
      <empty-tortilla-tour default-open>
        <empty-tortilla-tour-step target="#a" heading="Alpha"></empty-tortilla-tour-step>
        <empty-tortilla-tour-step target="#tools" heading="Tools"></empty-tortilla-tour-step>
      </empty-tortilla-tour>`,
    );
    const panel = page.locator('[data-part="step-panel"]');
    await expect(panel).toBeFocused();
    // Escape on the first step: its target (#a) takes no focus and holds nothing that does, so
    // it is made focusable for the move (`tabindex="-1"`) and takes focus: never <body>.
    await page.keyboard.press('Escape');
    await expect(panel).toBeHidden();
    await expect(page.locator('#a')).toBeFocused();
    await expect(page.locator('#a')).toHaveAttribute('tabindex', '-1');
    // The tabindex is the tour's, for that move only: gone once focus leaves.
    await page.locator('#a').evaluate((el) => (el as HTMLElement).blur());
    await expect(page.locator('#a')).not.toHaveAttribute('tabindex', /.*/);

    // Opened again from script with nothing focused, ended on a step whose target holds a
    // button: focus goes to that button.
    await page.locator('empty-tortilla-tour').evaluate((el: any) => el.start());
    await expect(panel).toBeFocused();
    await page.locator('[data-part="next-button"]').click();
    await expect(page.locator('[data-part="progress"]')).toContainText('2 of 2');
    await page.keyboard.press('Escape');
    await expect(panel).toBeHidden();
    await expect(page.locator('#search')).toBeFocused();
  });

  test('a target the page made focusable keeps its own tabindex after the tour hands it focus', async ({
    page,
  }) => {
    await setContent(
      page,
      `${PAGE}<aside id="nav" tabindex="-1" aria-label="Navigation"><p>Links</p></aside>
      <empty-tortilla-tour default-open>
        <empty-tortilla-tour-step target="#nav" heading="Navigation"></empty-tortilla-tour-step>
      </empty-tortilla-tour>`,
    );
    await expect(page.locator('[data-part="step-panel"]')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.locator('#nav')).toBeFocused();
    await page.locator('#nav').evaluate((el) => (el as HTMLElement).blur());
    await expect(page.locator('#nav')).toHaveAttribute('tabindex', '-1');
  });

  test('Finish on a tour with nothing to go back to focuses the last step target', async ({
    page,
  }) => {
    await setContent(
      page,
      `${PAGE}<input id="field" aria-label="Name" />
      <empty-tortilla-tour default-open>
        <empty-tortilla-tour-step target="#field" heading="Your name"></empty-tortilla-tour-step>
      </empty-tortilla-tour>`,
    );
    await expect(page.locator('[data-part="step-panel"]')).toBeFocused();
    await page.locator('[data-part="next-button"]').click();
    await expect(page.locator('[data-part="step-panel"]')).toBeHidden();
    await expect(page.locator('#field')).toBeFocused();
  });

  test('ArrowRight/ArrowLeft move between steps while focus is inside the tour', async ({
    page,
  }) => {
    await setContent(page, tour('default-open'));
    await expect(page.locator('[data-part="step-panel"]')).toBeFocused();

    await page.keyboard.press('ArrowRight');
    await expect(page.locator('[data-part="progress"]')).toContainText('2 of 3');

    await page.keyboard.press('ArrowLeft');
    await expect(page.locator('[data-part="progress"]')).toContainText('1 of 3');
  });

  test('arrow keys inside a field in a step move the caret, not the step', async ({ page }) => {
    await setContent(
      page,
      tour(
        'default-open',
        `<empty-tortilla-tour-step target="#a" heading="Alpha" value="a">
          <input id="name" value="hello world" aria-label="Name" />
          <input id="vol" type="range" min="0" max="10" value="5" aria-label="Volume" />
        </empty-tortilla-tour-step>
        <empty-tortilla-tour-step target="#b" heading="Beta" value="b"></empty-tortilla-tour-step>
        <empty-tortilla-tour-step target="#c" heading="Gamma" value="c"></empty-tortilla-tour-step>`,
      ),
    );
    const name = page.locator('#name');
    await name.focus();
    await name.evaluate((el: HTMLInputElement) => el.setSelectionRange(5, 5));
    await page.keyboard.press('ArrowLeft');
    expect(await name.evaluate((el: HTMLInputElement) => el.selectionStart)).toBe(4);
    await page.keyboard.press('ArrowRight');
    await expect(name).toBeFocused();
    await page.locator('#vol').focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('#vol')).toHaveValue('6');
    await expect(page.locator('[data-part="progress"]')).toContainText('1 of 3');
  });

  for (const [name, wrap] of [
    ['an empty-tortilla-card', 'empty-tortilla-card'],
    ['a consumer data-part="body"', 'div data-part="body"'],
  ] as const) {
    test(`a tour inside ${name} still takes its arrows`, async ({ page }) => {
      // The "inside the step's content" guard is scoped to this tour's own body; a body part
      // around the tour (a card's, a floating panel's, the consumer's own) is not it.
      const tag = wrap.split(' ')[0];
      await setContent(page, `<${wrap}>${tour('default-open')}</${tag}>`);
      const progress = page.locator('[data-part="progress"]');
      await page.locator('[data-part="step-panel"]').focus();
      await page.keyboard.press('ArrowRight');
      await expect(progress).toContainText('2 of 3');
      await page.locator('[data-part="next-button"]').focus();
      await page.keyboard.press('ArrowLeft');
      await expect(progress).toContainText('1 of 3');
    });
  }

  test('Alt/Ctrl/Meta/Shift + arrows are not step moves', async ({ page }) => {
    await setContent(page, tour('default-open'));
    const panel = page.locator('[data-part="step-panel"]');
    await expect(panel).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('[data-part="progress"]')).toContainText('2 of 3');
    expect(await dispatchKey(panel, { key: 'ArrowLeft', altKey: true })).toBe(false);
    expect(await dispatchKey(panel, { key: 'ArrowRight', metaKey: true })).toBe(false);
    expect(await dispatchKey(panel, { key: 'ArrowRight', ctrlKey: true })).toBe(false);
    expect(await dispatchKey(panel, { key: 'ArrowLeft', shiftKey: true })).toBe(false);
    await expect(page.locator('[data-part="progress"]')).toContainText('2 of 3');
    // A key something inside already handled (its own preventDefault) is not the tour's either.
    await panel.evaluate((el) => el.addEventListener('keydown', (e) => e.preventDefault()));
    await page.keyboard.press('ArrowLeft');
    await expect(page.locator('[data-part="progress"]')).toContainText('2 of 3');
  });

  test('leaves the arrow keys alone when keyboardNavigation is off', async ({ page }) => {
    await setContent(page, tour('default-open keyboard-navigation="false"'));
    await expect(page.locator('[data-part="step-panel"]')).toBeFocused();

    await page.keyboard.press('ArrowRight');
    await expect(page.locator('[data-part="progress"]')).toContainText('1 of 3');
  });

  test('ignores the arrow keys when focus is outside the tour', async ({ page }) => {
    // A tour does not own the page's arrow keys — a target that is itself a listbox or a text
    // field has to keep them.
    await setContent(page, tour('default-open') + `<input id="outside" />`);
    await page.locator('#outside').focus();

    await page.keyboard.press('ArrowRight');
    await expect(page.locator('[data-part="progress"]')).toContainText('1 of 3');
  });

  test('Escape closes an open dropdown on the page and leaves the tour running', async ({
    page,
  }) => {
    await setContent(
      page,
      `${PAGE}<empty-tortilla-popover id="menu"><button slot="trigger" id="menu-btn">Menu</button><div>Items</div></empty-tortilla-popover>
      <empty-tortilla-tour default-open>
        <empty-tortilla-tour-step target="#menu-btn" heading="Open this menu"></empty-tortilla-tour-step>
      </empty-tortilla-tour>`,
    );
    const getSkip = await spyOnEvent(page, 'emptyTortillaTourSkip');
    const menu = page.locator('#menu [data-part="panel"]');
    await page.locator('#menu-btn').click();
    await expect(menu).toBeVisible();
    // The menu takes the first Escape; the tour is still running.
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
    // negative check: the tour did not also take the Escape
    await page.waitForTimeout(50);
    await expect(page.locator('[data-part="step-panel"]')).toBeVisible();
    expect(await getSkip()).toEqual([]);
    // Nobody else wants the next one: the tour ends.
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-part="step-panel"]')).toBeHidden();
    expect(await getSkip()).toEqual([{ index: 0 }]);
  });

  test('a tour over an open modal dialog: one Escape ends the tour and keeps the dialog', async ({
    page,
  }) => {
    await setContent(
      page,
      `${PAGE}
      <style>
        [data-part="overlay"]:not([hidden]) { position: fixed; inset: 0; display: flex; align-items: center; justify-content: center; }
        [data-part="panel"] { min-width: 200px; min-height: 100px; background: #fff; }
      </style>
      <empty-tortilla-dialog id="settings" heading="Settings" default-open>
        <button id="save">Save</button>
      </empty-tortilla-dialog>
      <empty-tortilla-tour id="tour">
        <empty-tortilla-tour-step target="#save" heading="Save here"></empty-tortilla-tour-step>
      </empty-tortilla-tour>`,
    );
    await expect(page.locator('#settings [data-part="close-button"]')).toBeFocused();
    await page.locator('#tour').evaluate((el: any) => el.start());
    await expect(page.locator('[data-part="step-panel"]')).toBeVisible();
    // The dialog's trap and the tour both decide after the dispatch; the tour, drawn over the
    // dialog, decides first and claims the key.
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-part="step-panel"]')).toBeHidden();
    // negative check: the dialog did not also take the Escape
    await page.waitForTimeout(100);
    await expect(page.locator('#settings [data-part="overlay"]')).toBeVisible();
    // The next Escape is the dialog's.
    await page.locator('#save').focus();
    await page.keyboard.press('Escape');
    await expect(page.locator('#settings [data-part="overlay"]')).toBeHidden();
  });

  test('closing with focus in a page field leaves focus in the field', async ({ page }) => {
    await setContent(
      page,
      `${PAGE}<button id="starter">Start</button><input id="search" aria-label="Search" />
      <empty-tortilla-tour>
        <empty-tortilla-tour-step target="#search" heading="Search here"></empty-tortilla-tour-step>
      </empty-tortilla-tour>`,
    );
    await page.locator('#starter').focus();
    await page.locator('empty-tortilla-tour').evaluate((el: any) => el.start());
    await expect(page.locator('[data-part="step-panel"]')).toBeFocused();
    await page.locator('#search').click();
    await page.keyboard.type('abc');
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-part="step-panel"]')).toBeHidden();
    await expect(page.locator('#search')).toBeFocused();
  });

  test('stepping with the arrow keys announces the new step', async ({ page }) => {
    await setContent(page, tour('default-open'));
    const status = page.locator('empty-tortilla-tour [role="status"]');
    await expect(page.locator('[data-part="step-panel"]')).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('[data-part="progress"]')).toContainText('2 of 3');
    // Focus stayed on the panel, so nothing else would tell a screen reader the content changed.
    await expect(status).toHaveText('Beta, 2 of 3. The second thing.');
    await expect(page.locator('[data-part="step-panel"]')).toBeFocused();
  });

  test('a click on Next announces the step once: the live region, with focus left on the button', async ({
    page,
  }) => {
    await setContent(page, tour('default-open'));
    const status = page.locator('empty-tortilla-tour [role="status"]');
    await page.locator('[data-part="next-button"]').click();
    await expect(page.locator('[data-part="progress"]')).toContainText('2 of 3');
    await expect(status).toHaveText('Beta, 2 of 3. The second thing.');
    // No focus move to the panel on top of it (its announcement would say the step again).
    await expect(page.locator('[data-part="next-button"]')).toBeFocused();
  });

  test('Escape ends the tour as a skip, not a finish', async ({ page }) => {
    await setContent(page, tour('default-open'));
    const getSkip = await spyOnEvent(page, 'emptyTortillaTourSkip');
    const getFinish = await spyOnEvent(page, 'emptyTortillaTourFinish');

    await page.keyboard.press('Escape');

    await expect(page.locator('[data-part="step-panel"]')).toBeHidden();
    expect(await getSkip()).toEqual([{ index: 0 }]);
    expect(await getFinish()).toEqual([]);
  });

  test('the spotlight covers the current target and follows it on Next', async ({ page }) => {
    await setContent(page, tour('default-open backdrop'));

    const spotlight = page.locator('[data-part="spotlight"]');
    await expect(spotlight).toBeVisible();

    const covers = async (id: string) => {
      const s = (await spotlight.boundingBox())!;
      const t = (await page.locator(id).boundingBox())!;
      return (
        s.x <= t.x &&
        s.y <= t.y &&
        s.x + s.width >= t.x + t.width &&
        s.y + s.height >= t.y + t.height
      );
    };

    expect(await covers('#a')).toBe(true);
    await page.locator('[data-part="next-button"]').click();
    await expect(page.locator('[data-part="progress"]')).toContainText('2 of 3');
    expect(await covers('#b')).toBe(true);
  });

  test('the spotlight does not block clicks on the element it highlights', async ({ page }) => {
    // A tour that covers its own target cannot demonstrate anything.
    await setContent(page, tour('default-open backdrop'));
    await page.evaluate(() => {
      document.getElementById('a')!.addEventListener('click', () => {
        document.getElementById('a')!.setAttribute('data-clicked', 'yes');
      });
    });
    // Wait for the popover to finish positioning before clicking. Until it does, the panel
    // sits at its unpositioned origin — which really is on top of #a — and the click would
    // fail for a layout reason that has nothing to do with pointer-events.
    await expect
      .poll(async () => {
        const panel = await page.locator('[data-part="step-panel"]').boundingBox();
        const target = await page.locator('#a').boundingBox();
        return panel && target ? panel.y > target.y + target.height : false;
      })
      .toBe(true);

    await page.locator('#a').click();
    await expect(page.locator('#a')).toHaveAttribute('data-clicked', 'yes');
  });

  test('reports a target selector that matches nothing', async ({ page }) => {
    await setContent(
      page,
      tour(
        'default-open',
        `<empty-tortilla-tour-step target="#a" heading="Fine"></empty-tortilla-tour-step>
         <empty-tortilla-tour-step target="#nowhere" heading="Missing"></empty-tortilla-tour-step>`,
      ),
    );
    const getMissing = await spyOnEvent(page, 'emptyTortillaTourTargetMissing');
    // Step onto the broken one *after* attaching the listener — the first render already
    // resolved (and reported) step 0 before any consumer could be listening.
    await page.locator('[data-part="next-button"]').click();
    await expect(page.locator('[data-part="progress"]')).toContainText('2 of 2');
    const events = await getMissing();
    expect(events).toEqual([{ index: 1, target: '#nowhere', reason: 'not-found' }]);
  });

  test('a display:none target is reported once and the step is centred, no spotlight', async ({
    page,
  }) => {
    await setContent(
      page,
      `${PAGE}<div id="desktop-only" style="display:none">Nav</div>
      <empty-tortilla-tour backdrop>
        <empty-tortilla-tour-step target="#desktop-only" heading="Nav"></empty-tortilla-tour-step>
      </empty-tortilla-tour>`,
    );
    const getMissing = await spyOnEvent(page, 'emptyTortillaTourTargetMissing');
    await page.locator('empty-tortilla-tour').evaluate((el: any) => el.start());
    const panel = page.locator('[data-part="step-panel"]');
    await expect(panel).toBeVisible();
    const box = (await panel.boundingBox())!;
    const vp = page.viewportSize()!;
    expect(Math.abs(box.x + box.width / 2 - vp.width / 2)).toBeLessThan(4);
    expect(Math.abs(box.y + box.height / 2 - vp.height / 2)).toBeLessThan(4);
    await expect(page.locator('[data-part="spotlight"]')).toHaveCount(0);
    expect(await getMissing()).toEqual([{ index: 0, target: '#desktop-only', reason: 'hidden' }]);
  });

  test('a target outside the viewport is reported as offscreen', async ({ page }) => {
    await setContent(
      page,
      `${PAGE}<div style="height: 3000px"></div><div id="far">Far</div>
      <empty-tortilla-tour>
        <empty-tortilla-tour-step target="#far" heading="Far"></empty-tortilla-tour-step>
      </empty-tortilla-tour>`,
    );
    const getMissing = await spyOnEvent(page, 'emptyTortillaTourTargetMissing');
    await page.locator('empty-tortilla-tour').evaluate((el: any) => el.start());
    await expect(page.locator('[data-part="step-panel"]')).toBeVisible();
    expect(await getMissing()).toEqual([{ index: 0, target: '#far', reason: 'offscreen' }]);
  });

  test('target-missing fires once per step shown, not per render or scroll', async ({ page }) => {
    await setContent(
      page,
      `${PAGE}<div style="height: 2000px"></div>
      <empty-tortilla-tour backdrop>
        <empty-tortilla-tour-step target="#nowhere" heading="Missing"></empty-tortilla-tour-step>
      </empty-tortilla-tour>`,
    );
    const getMissing = await spyOnEvent(page, 'emptyTortillaTourTargetMissing');
    const el = page.locator('empty-tortilla-tour');
    await el.evaluate((e: any) => e.start());
    await expect(page.locator('[data-part="step-panel"]')).toBeVisible();
    expect(await getMissing()).toHaveLength(1);
    for (let i = 0; i < 5; i++) await page.mouse.wheel(0, 100);
    await el.evaluate((e: any) => (e.nextLabel = 'Onward'));
    // Two frames: the scroll measurements and the re-render have run by then.
    await page.evaluate(
      () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
    );
    await expect.poll(async () => (await getMissing()).length).toBe(1);
  });

  test('centres a step that deliberately has no target', async ({ page }) => {
    await setContent(
      page,
      tour(
        'default-open',
        `<empty-tortilla-tour-step heading="Welcome" description="No target here."></empty-tortilla-tour-step>`,
      ),
    );
    const panel = (await page.locator('[data-part="step-panel"]').boundingBox())!;
    const viewport = page.viewportSize()!;
    expect(Math.abs(panel.x + panel.width / 2 - viewport.width / 2)).toBeLessThan(4);
    expect(Math.abs(panel.y + panel.height / 2 - viewport.height / 2)).toBeLessThan(4);
  });

  test('an unanchored step is not capped to half the viewport at 320px', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await setContent(
      page,
      `<empty-tortilla-tour default-open>
        <empty-tortilla-tour-step heading="Welcome" description="This short tour walks you through the three parts of the workspace you will use every day."></empty-tortilla-tour-step>
      </empty-tortilla-tour>`,
    );
    const box = (await page.locator('[data-part="step-panel"]').boundingBox())!;
    expect(box.width).toBeGreaterThan(200);
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(320);
    expect(Math.abs(box.x + box.width / 2 - 160)).toBeLessThan(4);
    expect(Math.abs(box.y + box.height / 2 - 320)).toBeLessThan(4);
  });

  test('an unanchored step keeps the width a stepPanelClass gives it', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await setContent(
      page,
      tour(
        'default-open',
        `<empty-tortilla-tour-step heading="Welcome" description="Width from the stylesheet."></empty-tortilla-tour-step>`,
      ),
    );
    const box = (await page.locator('[data-part="step-panel"]').boundingBox())!;
    // PAGE gives the step panel 240px + 2 * 12px padding (content-box) + the 1px borders.
    expect(Math.round(box.width)).toBe(266);
    expect(Math.abs(box.x + box.width / 2 - 160)).toBeLessThan(4);
  });

  test('only the active step is visible', async ({ page }) => {
    await setContent(page, tour('default-open'));
    // In the steps themselves: the live region repeats a step's text when it is announced.
    const steps = page.locator('empty-tortilla-tour-step');
    await expect(steps.getByText('The first thing.')).toBeVisible();
    await expect(steps.getByText('The second thing.')).toBeHidden();

    await page.locator('[data-part="next-button"]').click();
    await expect(steps.getByText('The second thing.')).toBeVisible();
    await expect(steps.getByText('The first thing.')).toBeHidden();
  });

  test('axe audit passes — open', async ({ page }) => {
    await setContent(page, tour('default-open'));
    expect((await runAxe(page)).violations).toEqual([]);
  });

  test('axe audit passes — open with a backdrop', async ({ page }) => {
    await setContent(page, tour('default-open backdrop'));
    expect((await runAxe(page)).violations).toEqual([]);
  });

  // ── Visual ────────────────────────────────────────────────────────────────

  const DEMO_STYLE = `<style>
  [data-part='step-panel'] {
    width: 260px; padding: 16px; background: #fff; border-radius: 12px;
    box-shadow: 0 10px 24px rgba(15,23,42,0.18); font-size: 14px; color: #334155;
  }
  [data-empty-tortilla-component-name='tour-step'] [data-part='title'] {
    font-weight: 600; color: #0f172a; margin-bottom: 4px;
  }
  [data-empty-tortilla-component-name='tour-step'] [data-part='description'] { color: #64748b; }
  [data-part='progress'] { margin-top: 12px; font-size: 12px; color: #94a3b8; }
  [data-part='controls'] { margin-top: 10px; display: flex; gap: 8px; justify-content: flex-end; }
  [data-part='controls'] button {
    font: inherit; font-size: 13px; padding: 5px 12px; border-radius: 7px;
    border: 1px solid #e2e8f0; background: #fff; color: #334155; cursor: pointer;
  }
  /* Scoped through the same parent as the generic button rule above: a bare
     [data-part='next-button'] (0,1,0) loses to [data-part='controls'] button (0,1,1), which is why
     the primary action rendered plain white in the first baseline. */
  [data-part='controls'] button[data-part='next-button'] {
    background: #14b8a6; border-color: #14b8a6; color: #fff;
  }
  [data-part='controls'] button[data-part='skip-button'] { border-color: transparent; color: #94a3b8; }
  [data-part='spotlight'] { box-shadow: 0 0 0 9999px rgba(15,23,42,0.55); border-radius: 8px; }
</style>`;

  test('visual: tour-step-with-spotlight', async ({ page }) => {
    await setContent(page, tour('default-open backdrop') + DEMO_STYLE);
    await expect(page.locator('[data-part="spotlight"]')).toBeVisible();
    await expect(page).toHaveScreenshot('tour-step-with-spotlight.png');
  });

  test('a tour that loads open emits nothing; one moved while open keeps tracking', async ({
    page,
  }) => {
    await page.addInitScript(
      (names: string[]) => {
        (window as any).__seen = [];
        for (const name of names)
          document.addEventListener(name, () => (window as any).__seen.push(name));
      },
      ['emptyTortillaTourOpen', 'emptyTortillaTourChange'],
    );
    await setContent(
      page,
      `${PAGE}<div style="height: 2000px"></div><div id="elsewhere"></div>
       <empty-tortilla-tour backdrop default-open>${STEPS}</empty-tortilla-tour>`,
    );
    await expect(page.locator('[data-part="step-panel"]')).toBeVisible();
    expect(await page.evaluate(() => (window as any).__seen)).toEqual([]);
    await page.evaluate(() =>
      document
        .getElementById('elsewhere')!
        .appendChild(document.querySelector('empty-tortilla-tour')!),
    );
    const before = (await page.locator('[data-part="spotlight"]').boundingBox())!.y;
    // Scrolling the page moves the target up: the spotlight follows it. (The panel is placed
    // before it takes focus, so focusing it no longer scrolls the page to where it sat in flow.)
    await page.evaluate(() => window.scrollBy(0, 100));
    await expect
      .poll(async () => (await page.locator('[data-part="spotlight"]').boundingBox())!.y)
      .toBeLessThan(before - 50);
  });

  test('Escape over a modal dialog ends the tour first, the dialog next', async ({ page }) => {
    await setContent(
      page,
      `${PAGE}
       <empty-tortilla-dialog id="d" heading="Settings" default-open disable-animations>
         <button id="inside">Inside</button>
       </empty-tortilla-dialog>
       <empty-tortilla-tour>
         <empty-tortilla-tour-step target="#inside" heading="This button"></empty-tortilla-tour-step>
       </empty-tortilla-tour>`,
    );
    await page.locator('empty-tortilla-tour').evaluate((e: any) => e.start());
    await expect(page.locator('[data-part="step-panel"]')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-part="step-panel"]')).toBeHidden();
    await expect(page.locator('#d [data-part="panel"]')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('#d [data-part="panel"]')).toBeHidden();
  });
});

test.describe('empty-tortilla-tour — the first painted frame (2026-11-22)', () => {
  const MARKUP = `<button id="ff-target" style="margin: 120px 0 0 240px">Target</button>
    <empty-tortilla-tour default-open backdrop>
      <empty-tortilla-tour-step target="#ff-target" heading="Step one">First body</empty-tortilla-tour-step>
      <empty-tortilla-tour-step target="#ff-target" heading="Step two">Second body</empty-tortilla-tour-step>
    </empty-tortilla-tour>`;

  test('a tour that loads open inside an animation frame paints its step, spotlight and place at once', async ({
    page,
  }) => {
    // Loads the components' code first (the lazy build fetches it on first use).
    await setContent(page, `<div id="host">${MARKUP}</div>`);
    const painted = await paintedFrames(page, MARKUP, () => {
      const panel = document.querySelector<HTMLElement>('#host [data-part="step-panel"]');
      if (!panel?.checkVisibility({ visibilityProperty: true, checkVisibilityCSS: true }))
        return null;
      const target = document.querySelector('#ff-target')!.getBoundingClientRect();
      const box = document.querySelector('#host [data-part="panel"]')!.getBoundingClientRect();
      const spot = document.querySelector('#host [data-part="spotlight"]');
      const steps = Array.from(
        document.querySelectorAll('#host [data-empty-tortilla-component-name="tour-step"]'),
      ).map((s) => s.getClientRects().length > 0);
      return {
        steps,
        spotlight: !!spot,
        // Placed below the target (the default placement), not left in flow.
        below: Math.round(box.top) >= Math.round(target.bottom),
      };
    });
    // It used to paint a frame with no step shown, no spotlight and the panel in flow.
    expect(statesOf(painted)).toEqual([{ steps: [true, false], spotlight: true, below: true }]);
  });
});

test.describe('empty-tortilla-tour — a step on the side of its target (2026-11-22)', () => {
  test('the next step with placement="right" lands beside its target, not below it', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1000, height: 560 });
    await setContent(
      page,
      `<header><input id="side-search" aria-label="Search" style="margin-left:200px" /></header>
      <aside id="side-nav" style="width:150px;height:190px;margin:8px">Inbox Drafts Archive</aside>
      <empty-tortilla-tour default-open>
        <empty-tortilla-tour-step target="#side-search" heading="Search">Find anything.</empty-tortilla-tour-step>
        <empty-tortilla-tour-step target="#side-nav" placement="right" heading="Your folders">
          Everything you file lives here.
        </empty-tortilla-tour-step>
      </empty-tortilla-tour>`,
    );
    await page.locator('[data-part="next-button"]').click();
    await expect(page.locator('[data-part="progress"]')).toHaveText('2 of 2');
    // Moving to the step changes the anchor and the placement in one render: the placement
    // for the old one (below) used to finish last and put the panel under the nav.
    await expect
      .poll(() =>
        page.evaluate(() => {
          const nav = document.querySelector('#side-nav')!.getBoundingClientRect();
          const panel = document
            .querySelector('empty-tortilla-tour [data-part="panel"]')!
            .getBoundingClientRect();
          return panel.left >= nav.right && panel.top < nav.bottom;
        }),
      )
      .toBe(true);
  });
});

// The step panel is placed again when its own size changes, or its target's, with no scroll and
// no resize to say so, and the spotlight follows its target the same way. Under text spacing a
// step near the right edge of a phone used to stay where the narrower panel had been put, its
// edge outside the viewport, until the next resize.
test.describe(
  'empty-tortilla-tour — a panel or a target that changes size (2026-11-26)',
  { tag: '@mobile' },
  () => {
    type Page = import('@playwright/test').Page;

    const box = (page: Page, selector: string) =>
      page.evaluate((sel) => {
        const r = document.querySelector(sel)!.getBoundingClientRect();
        return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width };
      }, selector);

    test('a step whose text grows near the right edge of a 320 px viewport ends inside it', async ({
      page,
    }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      await setContent(
        page,
        `<style>
          body { margin: 0; font: 14px/20px monospace; }
          #bill { position: absolute; left: 240px; top: 40px; width: 60px; height: 24px; }
          [data-part='step-panel'] { padding: 12px; border: 1px solid #cbd5e1; white-space: nowrap; }
        </style>
        <div id="bill">Bill</div>
        <empty-tortilla-tour default-open>
          <empty-tortilla-tour-step target="#bill" heading="Billing" description="Shown on the invoice"></empty-tortilla-tour-step>
        </empty-tortilla-tour>`,
      );
      const panel = () => box(page, '[data-part="step-panel"]');
      await expect(page.locator('[data-part="step-panel"]')).toBeVisible();
      await expect.poll(async () => Math.round((await panel()).right)).toBe(312);
      const narrow = (await panel()).width;

      // The text spacing of WCAG 1.4.12, applied by the reader while the step is shown.
      await page.addStyleTag({ content: '* { letter-spacing: 0.12em; word-spacing: 0.16em }' });
      await expect
        .poll(async () => {
          const p = await panel();
          return p.width > narrow && Math.round(p.right) === 312;
        })
        .toBe(true);
      const placed = await panel();
      expect(placed.left).toBeGreaterThanOrEqual(0);

      // Where a fresh placement puts it: a resize event moves nothing.
      await page.evaluate(() => window.dispatchEvent(new Event('resize')));
      await afterFrames(page);
      expect(await panel()).toEqual(placed);
    });

    test('a target that grows takes its spotlight and its panel with it', async ({ page }) => {
      await page.setViewportSize({ width: 1000, height: 600 });
      await setContent(page, tour('default-open backdrop'));
      await expect(page.locator('[data-part="spotlight"]')).toBeVisible();

      /** The spotlight is the target's box and 8 px round it; the panel is centred under it. */
      const follows = async () => {
        const [t, s, p] = await Promise.all(
          ['#a', '[data-part="spotlight"]', '[data-part="step-panel"]'].map((sel) =>
            box(page, sel),
          ),
        );
        return {
          spotlight: [s.left - t.left, s.right - t.right, s.top - t.top, s.bottom - t.bottom],
          centred: Math.abs((p.left + p.right) / 2 - (t.left + t.right) / 2) < 1,
          below: Math.round(p.top - t.bottom),
        };
      };
      await page.locator('#a').evaluate((el) => {
        el.style.width = '400px';
        el.style.height = '90px';
      });
      await expect.poll(follows).toEqual({ spotlight: [-8, 8, -8, 8], centred: true, below: 12 });
    });

    test('the size watches follow the step and are gone once the tour closes', async ({ page }) => {
      await countSizeWatches(page);
      await setContent(page, tour('backdrop'));
      const watched = () =>
        Promise.all(
          ['empty-tortilla-tour [data-part="panel"]', '#a', '#b'].map((sel) =>
            sizeWatches(page, sel),
          ),
        );
      expect(await watched()).toEqual([0, 0, 0]);

      // Open: the panel once, the target twice (by the panel's placement and by the spotlight).
      await page.locator('empty-tortilla-tour').evaluate((el: any) => el.start());
      await expect(page.locator('[data-part="step-panel"]')).toBeVisible();
      await expect.poll(watched).toEqual([1, 2, 0]);

      await page.locator('[data-part="next-button"]').click();
      await expect.poll(watched).toEqual([1, 0, 2]);

      // Moved while open (a portal, a keyed re-order): the same watches, not a second set.
      await page.evaluate(() => {
        const box = document.createElement('div');
        document.body.appendChild(box);
        box.appendChild(document.querySelector('empty-tortilla-tour')!);
      });
      await afterFrames(page);
      await expect.poll(watched).toEqual([1, 0, 2]);

      await page.keyboard.press('Escape');
      await expect(page.locator('[data-part="step-panel"]')).toBeHidden();
      await expect.poll(watched).toEqual([0, 0, 0]);

      // Closed: a target that grows moves nothing (and throws nothing: the fixture checks).
      await page.locator('#b').evaluate((el) => (el.style.width = '300px'));
      await afterFrames(page);
      expect(await watched()).toEqual([0, 0, 0]);
      await expect(page.locator('[data-part="spotlight"]')).toHaveCount(0);
    });

    test('a tour removed while open leaves no size watch behind', async ({ page }) => {
      await countSizeWatches(page);
      await setContent(page, tour('default-open backdrop'));
      await expect(page.locator('[data-part="step-panel"]')).toBeVisible();
      await expect.poll(() => sizeWatches(page, '#a')).toBe(2);
      await page.evaluate(() => document.querySelector('empty-tortilla-tour')!.remove());
      await page.locator('#a').evaluate((el) => (el.style.width = '300px'));
      await afterFrames(page);
      expect(await sizeWatches(page, '#a, [data-part="panel"]')).toBe(0);
    });
  },
);
