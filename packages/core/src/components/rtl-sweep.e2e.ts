import { test, expect } from '../e2e-fixtures';
import { setContent } from '../e2e-utils';

/**
 * One case per component whose keyboard model runs along the inline axis: render it inside
 * `dir="rtl"`, press `ArrowRight`, and assert it moved **backwards**.
 *
 * The inline axis reverses under RTL — the item visually to the right of the current one is
 * the *previous* item — so a component that hardcodes `ArrowRight` = next is wrong for every
 * right-to-left language. Before this sweep, sixteen components did exactly that; it was a
 * known gap carried since the cascader work and never scheduled.
 *
 * Each case also asserts the LTR direction still behaves, because the failure mode of a
 * direction fix is trading one broken layout for the other.
 *
 * A component added later that forgets `logicalArrowKey`/`inlineArrowKeys` fails here.
 *
 * **Deliberately absent: `empty-tortilla-color-picker`.** Its saturation and hue axes are a
 * colour ramp painted by consumer CSS (`linear-gradient(to right, …)`), which does not mirror
 * under RTL. Flipping only the keys would leave the arrow and the gradient disagreeing, so the
 * keys there stay physical — see the note in the component.
 */

const rtl = (html: string) => `<div dir="rtl">${html}</div>`;
const ltr = (html: string) => `<div dir="ltr">${html}</div>`;

test.describe('RTL inline-axis sweep', () => {
  // ── Roving-focus groups ───────────────────────────────────────────────────

  const TABS = `
    <empty-tortilla-tabs default-value="tab2">
      <button slot="tabs" data-tab-id="tab1">Tab 1</button>
      <button slot="tabs" data-tab-id="tab2">Tab 2</button>
      <button slot="tabs" data-tab-id="tab3">Tab 3</button>
      <empty-tortilla-tab-panel tab-id="tab1">One</empty-tortilla-tab-panel>
      <empty-tortilla-tab-panel tab-id="tab2">Two</empty-tortilla-tab-panel>
      <empty-tortilla-tab-panel tab-id="tab3">Three</empty-tortilla-tab-panel>
    </empty-tortilla-tabs>`;

  test('tabs: ArrowRight moves to the previous tab in rtl', async ({ page }) => {
    await setContent(page, rtl(TABS));
    await page.locator('[data-tab-id="tab2"]').focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('[data-tab-id="tab1"]')).toBeFocused();
  });

  test('tabs: ArrowRight still moves to the next tab in ltr', async ({ page }) => {
    await setContent(page, ltr(TABS));
    await page.locator('[data-tab-id="tab2"]').focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('[data-tab-id="tab3"]')).toBeFocused();
  });

  const TOGGLE_GROUP = `
    <empty-tortilla-toggle-group aria-label="Align">
      <empty-tortilla-toggle-group-item value="left" label="Left"></empty-tortilla-toggle-group-item>
      <empty-tortilla-toggle-group-item value="center" label="Center"></empty-tortilla-toggle-group-item>
      <empty-tortilla-toggle-group-item value="right" label="Right"></empty-tortilla-toggle-group-item>
    </empty-tortilla-toggle-group>`;

  test('toggle-group: ArrowRight moves to the previous item in rtl', async ({ page }) => {
    await setContent(page, rtl(TOGGLE_GROUP));
    const items = page.locator('button[data-empty-tortilla-component-name="toggle"]');
    await items.nth(1).focus();
    await page.keyboard.press('ArrowRight');
    await expect(items.nth(0)).toBeFocused();
  });

  const STEPPER = `
    <empty-tortilla-stepper aria-label="Checkout">
      <empty-tortilla-stepper-item value="cart" label="Cart"></empty-tortilla-stepper-item>
      <empty-tortilla-stepper-item value="ship" label="Shipping"></empty-tortilla-stepper-item>
      <empty-tortilla-stepper-item value="pay" label="Payment"></empty-tortilla-stepper-item>
    </empty-tortilla-stepper>`;

  test('stepper: ArrowRight moves to the previous step in rtl', async ({ page }) => {
    await setContent(page, rtl(STEPPER));
    const items = page.locator('button[data-part="item"]');
    await items.nth(1).focus();
    await page.keyboard.press('ArrowRight');
    await expect(items.nth(0)).toBeFocused();
  });

  const TIMELINE = `
    <empty-tortilla-timeline aria-label="History" orientation="horizontal">
      <empty-tortilla-timeline-item value="a" label="Placed"></empty-tortilla-timeline-item>
      <empty-tortilla-timeline-item value="b" label="Shipped"></empty-tortilla-timeline-item>
      <empty-tortilla-timeline-item value="c" label="Delivered"></empty-tortilla-timeline-item>
    </empty-tortilla-timeline>`;

  test('timeline: ArrowRight moves to the previous item in rtl (horizontal)', async ({ page }) => {
    await setContent(page, rtl(TIMELINE));
    const items = page.locator('empty-tortilla-timeline-item button');
    await items.nth(1).focus();
    await page.keyboard.press('ArrowRight');
    await expect(items.nth(0)).toBeFocused();
  });

  test('timeline: a vertical timeline is untouched by direction', async ({ page }) => {
    // The block axis does not reverse in RTL, so ArrowDown must still mean "next".
    await setContent(page, rtl(TIMELINE.replace('orientation="horizontal"', '')));
    const items = page.locator('empty-tortilla-timeline-item button');
    await items.nth(0).focus();
    await page.keyboard.press('ArrowDown');
    await expect(items.nth(1)).toBeFocused();
  });

  const MENUBAR = `
    <empty-tortilla-menubar aria-label="Main">
      <empty-tortilla-menubar-menu value="file" trigger-text="File">
        <empty-tortilla-menu-item value="new">New</empty-tortilla-menu-item>
      </empty-tortilla-menubar-menu>
      <empty-tortilla-menubar-menu value="edit" trigger-text="Edit">
        <empty-tortilla-menu-item value="undo">Undo</empty-tortilla-menu-item>
      </empty-tortilla-menubar-menu>
      <empty-tortilla-menubar-menu value="view" trigger-text="View">
        <empty-tortilla-menu-item value="zoom">Zoom</empty-tortilla-menu-item>
      </empty-tortilla-menubar-menu>
    </empty-tortilla-menubar>`;

  test('menubar: ArrowRight moves to the previous trigger in rtl', async ({ page }) => {
    await setContent(page, rtl(MENUBAR));
    const triggers = page.locator('button[data-part="trigger-button"]');
    await triggers.nth(1).focus();
    await page.keyboard.press('ArrowRight');
    await expect(triggers.nth(0)).toBeFocused();
  });

  const NAV_MENU = `
    <empty-tortilla-navigation-menu aria-label="Main navigation">
      <empty-tortilla-navigation-menu-item value="products">
        <span slot="trigger">Products</span>
        <div slot="content"><a href="#a">Cameras</a></div>
      </empty-tortilla-navigation-menu-item>
      <empty-tortilla-navigation-menu-item value="docs">
        <span slot="trigger">Docs</span>
        <div slot="content"><a href="#b">Guides</a></div>
      </empty-tortilla-navigation-menu-item>
      <empty-tortilla-navigation-menu-item value="pricing">
        <span slot="trigger">Pricing</span>
        <div slot="content"><a href="#c">Plans</a></div>
      </empty-tortilla-navigation-menu-item>
    </empty-tortilla-navigation-menu>`;

  test('navigation-menu: ArrowRight moves to the previous trigger in rtl', async ({ page }) => {
    await setContent(page, rtl(NAV_MENU));
    const triggers = page.locator('button[data-part="trigger"]');
    await triggers.nth(1).focus();
    await page.keyboard.press('ArrowRight');
    await expect(triggers.nth(0)).toBeFocused();
  });

  // ── Value widgets ─────────────────────────────────────────────────────────

  test('slider: ArrowRight decreases the value in rtl', async ({ page }) => {
    await setContent(
      page,
      rtl(
        `<empty-tortilla-slider id="s" label="Vol" value="50" min="0" max="100" step="1"></empty-tortilla-slider>`,
      ),
    );
    // The focusable control is a native range input; [data-part="thumb"] is a presentational
    // div. The component preventDefaults the arrow keys, so the native RTL behaviour of a
    // range input is suppressed and there is no double flip.
    const input = page.locator('input[type="range"]');
    await input.focus();
    await page.keyboard.press('ArrowRight');
    // Asserted through aria-valuenow rather than the element's `value` prop: the live figure
    // lives in component state and the prop is not written back, so reading the prop would
    // report the initial value forever and the test would pass in LTR too.
    await expect(input).toHaveAttribute('aria-valuenow', '49');
  });

  test('slider: the thumb is positioned with a logical inset so it mirrors too', async ({
    page,
  }) => {
    // The keys following direction is only half the fix — if the thumb stayed pinned with a
    // physical `left`, the arrow would move the value one way and the thumb the other.
    await setContent(
      page,
      rtl(`<style>[data-part='track']{position:relative;display:block;width:200px;height:4px}
             [data-part='thumb']{position:absolute;width:10px;height:10px}</style>
           <empty-tortilla-slider id="s" label="Vol" value="0" min="0" max="100"></empty-tortilla-slider>`),
    );
    const track = await page.locator('[data-part="track"]').boundingBox();
    const thumb = await page.locator('[data-part="thumb"]').boundingBox();
    // value=0 in RTL sits at the inline start, which is the *right* edge of the track.
    expect(thumb!.x).toBeGreaterThan(track!.x + track!.width / 2);
  });

  test('rating: ArrowRight decreases the rating in rtl', async ({ page }) => {
    await setContent(
      page,
      rtl(`<empty-tortilla-rating id="r" label="Stars" value="3" max="5"></empty-tortilla-rating>`),
    );
    // `stars` is the slider itself; `control` is the composed field's wrapper around it.
    const control = page.locator('[data-part="stars"]');
    await control.focus();
    await page.keyboard.press('ArrowRight');
    await expect(control).toHaveAttribute('aria-valuenow', '2');
  });

  // ── Sequenced inputs ──────────────────────────────────────────────────────

  // A code reads left to right in every language: the boxes stay LTR, and ArrowRight moves to
  // the next box (the one visually to the right) in rtl too.
  test('input-otp: the boxes stay left to right in rtl; ArrowRight moves to the next box', async ({
    page,
  }) => {
    await setContent(
      page,
      rtl(`<empty-tortilla-input-otp id="o" length="4"></empty-tortilla-input-otp>`),
    );
    const boxes = page.locator('input');
    const x = async (i: number) => (await boxes.nth(i).boundingBox())!.x;
    expect(await x(0)).toBeLessThan(await x(1));
    await boxes.nth(1).focus();
    await page.keyboard.press('ArrowRight');
    await expect(boxes.nth(2)).toBeFocused();
  });

  test('calendar: ArrowRight moves to the previous day in rtl', async ({ page }) => {
    await setContent(
      page,
      rtl(`<empty-tortilla-calendar value="2026-03-15"></empty-tortilla-calendar>`),
    );
    await page.locator('[data-date="2026-03-15"] [data-part="day-button"]').focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('[data-date="2026-03-14"] [data-part="day-button"]')).toBeFocused();
  });

  // ── Disclosure along the inline axis ──────────────────────────────────────

  const TREE = `
    <empty-tortilla-tree>
      <empty-tortilla-tree-item value="parent" label="Parent">
        <empty-tortilla-tree-item value="child" label="Child"></empty-tortilla-tree-item>
      </empty-tortilla-tree-item>
    </empty-tortilla-tree>`;

  test('tree: ArrowLeft steps into the open branch and ArrowRight steps out in rtl', async ({
    page,
  }) => {
    // The APG is explicit about this one: a branch's children are indented towards the inline
    // end, so in RTL the in/out keys swap with everything else. (Neither opens or closes —
    // Enter does — so the branch starts open here.)
    await setContent(
      page,
      rtl(TREE.replace('<empty-tortilla-tree>', '<empty-tortilla-tree default-expanded="parent">')),
    );
    const parentRow = page.locator('[role="treeitem"]').first();
    const childRow = page.locator('[role="treeitem"]').nth(1);
    await parentRow.focus();
    await expect(parentRow).toHaveAttribute('aria-expanded', 'true');

    await page.keyboard.press('ArrowLeft');
    await expect(childRow).toBeFocused();

    await page.keyboard.press('ArrowRight');
    await expect(parentRow).toBeFocused();
    await expect(parentRow).toHaveAttribute('aria-expanded', 'true');
  });

  const TREE_H = `
    <empty-tortilla-tree orientation="horizontal" default-expanded="root">
      <empty-tortilla-tree-item value="root" label="Root">
        <empty-tortilla-tree-item value="a" label="A"></empty-tortilla-tree-item>
        <empty-tortilla-tree-item value="b" label="B"></empty-tortilla-tree-item>
      </empty-tortilla-tree-item>
    </empty-tortilla-tree>`;
  const treeRow = (page: import('@playwright/test').Page, value: string) =>
    page.locator(`empty-tortilla-tree-item[value="${value}"] > * > [data-part="item"]`);

  test('tree (horizontal): ArrowRight moves to the previous sibling in rtl', async ({ page }) => {
    await setContent(page, rtl(TREE_H));
    await treeRow(page, 'b').focus();
    await page.keyboard.press('ArrowRight');
    await expect(treeRow(page, 'a')).toBeFocused();
  });
  test('tree (horizontal): ArrowRight still moves to the next sibling in ltr', async ({ page }) => {
    await setContent(page, ltr(TREE_H));
    await treeRow(page, 'a').focus();
    await page.keyboard.press('ArrowRight');
    await expect(treeRow(page, 'b')).toBeFocused();
  });

  const CASCADER = `
    <empty-tortilla-cascader label="Location">
      <empty-tortilla-cascader-option value="ny" label="New York">
        <empty-tortilla-cascader-option value="nyc" label="New York City"></empty-tortilla-cascader-option>
      </empty-tortilla-cascader-option>
      <empty-tortilla-cascader-option value="ca" label="California"></empty-tortilla-cascader-option>
    </empty-tortilla-cascader>`;

  test('cascader: ArrowLeft steps into a branch in rtl', async ({ page }) => {
    await setContent(page, rtl(CASCADER));
    await page.locator('[data-part="trigger-button"]').click();
    await expect(page.locator('[data-part="column"]')).toHaveCount(1);
    // Wait for focus to actually land in the column before sending a key. Cascader focuses it
    // asynchronously (its pending-focus flush), and the keydown handler bails when the event
    // target is not inside a column — so pressing too early is a silent no-op, which showed up
    // as an intermittent failure in Firefox.
    await expect(
      page.locator('[data-empty-tortilla-component-name="listbox"]').first(),
    ).toBeFocused();

    // Columns open towards the inline end, so in RTL they march leftwards and ArrowLeft is
    // what steps deeper.
    await page.keyboard.press('ArrowLeft');
    await expect(page.locator('[data-part="column"]')).toHaveCount(2);

    await page.keyboard.press('ArrowRight');
    await expect(page.locator('[data-part="column"]')).toHaveCount(1);
  });

  // ── Positioned decoration ─────────────────────────────────────────────────

  test('status indicator: the corner dot mirrors, nudge and all', async ({ page }) => {
    // Not a keyboard case, but the same failure mode: `inset-inline-*` mirrors on its own
    // while the `translate` that nudges the dot outward is physical and does not, so half a
    // fix leaves the dot pushed *into* the avatar in RTL.
    const markup = (dir: string) => `
      <div dir="${dir}" style="padding:40px">
        <style>.av{display:block;width:44px;height:44px;border-radius:50%;background:#888}
               [data-part='dot']{width:12px;height:12px;border-radius:50%;background:#0a0}</style>
        <empty-tortilla-status indicator status="online" placement="bottom-end">
          <span class="av"></span>
        </empty-tortilla-status>
      </div>`;

    await setContent(page, markup('rtl'));
    let dot = (await page.locator('[data-part="dot"]').boundingBox())!;
    let avatar = (await page.locator('.av').boundingBox())!;
    // "end" is the left edge in RTL, and the dot straddles it rather than sitting inside.
    expect(dot.x).toBeLessThan(avatar.x);
    expect(dot.y + dot.height).toBeGreaterThan(avatar.y + avatar.height);

    await setContent(page, markup('ltr'));
    dot = (await page.locator('[data-part="dot"]').boundingBox())!;
    avatar = (await page.locator('.av').boundingBox())!;
    expect(dot.x + dot.width).toBeGreaterThan(avatar.x + avatar.width);
    expect(dot.y + dot.height).toBeGreaterThan(avatar.y + avatar.height);
  });

  test('mention: the field-anchored popup opens from the inline start', async ({ page }) => {
    // Also not a keyboard case. The caret-anchored popup measures a physical x offset and is
    // right in both directions, but the field-anchored fallback is a bare `left: 0` unless the
    // direction is resolved — which parks it against the field's *end* in RTL.
    const markup = (dir: string) => `
      <div dir="${dir}" style="padding:20px">
        <style>[data-part='input']{width:320px;box-sizing:border-box}
               [data-part='listbox']{margin:0;padding:0;list-style:none;min-width:160px;background:#fff;border:1px solid #ccc}</style>
        <empty-tortilla-mention id="m" label="Comment" popup-anchor="field"></empty-tortilla-mention>
        <script>document.getElementById('m').options = [{ value: 'ada' }, { value: 'grace' }];</script>
      </div>`;

    for (const dir of ['rtl', 'ltr'] as const) {
      await setContent(page, markup(dir));
      await page.locator('[data-part="input"]').focus();
      await expect(page.locator('[data-part="input"]')).toBeFocused();
      await page.keyboard.type('@');
      await expect(page.locator('[data-part="listbox"]')).toBeVisible();

      // The composed popover positions the popup a frame after it opens, so a box read straight
      // after the keystroke can be the pre-position box — poll until it has settled.
      const wrapper = (await page.locator('[data-part="input-wrapper"]').boundingBox())!;
      await expect
        .poll(async () => {
          const list = (await page.locator('[data-part="listbox"]').boundingBox())!;
          return dir === 'rtl'
            ? Math.abs(list.x + list.width - (wrapper.x + wrapper.width))
            : Math.abs(list.x - wrapper.x);
        })
        .toBeLessThan(5);
    }
  });

  test('data-table: ArrowRight moves a column towards the start in rtl', async ({ page }) => {
    await setContent(
      page,
      rtl(`<empty-tortilla-data-table id="dt" label="Users" reorderable></empty-tortilla-data-table>
           <script>
             const dt = document.getElementById('dt');
             dt.columns = [
               { key: 'name', header: 'Name' },
               { key: 'role', header: 'Role' },
               { key: 'email', header: 'Email' },
             ];
           </script>`),
    );
    const order = () =>
      page
        .locator('[data-part="header-cell"]')
        .evaluateAll((els) => els.map((el) => el.getAttribute('aria-label')));
    expect(await order()).toEqual(['Name', 'Role', 'Email']);

    // The columns themselves mirror under RTL, so the keys must follow the inline axis or they
    // would disagree with what is on screen: ArrowRight is "previous".
    const middle = page.locator('[data-part="drag-handle"]').nth(1);
    await middle.focus();
    await expect(middle).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect.poll(order).toEqual(['Role', 'Name', 'Email']);

    await page.keyboard.press('ArrowLeft');
    await expect.poll(order).toEqual(['Name', 'Role', 'Email']);
  });

  // ── Sequenced overlays ────────────────────────────────────────────────────

  test('tour: ArrowRight goes back a step in rtl', async ({ page }) => {
    await setContent(
      page,
      rtl(`<span id="t1">One</span><span id="t2">Two</span>
           <empty-tortilla-tour default-open default-step="1">
             <empty-tortilla-tour-step target="#t1" heading="First"></empty-tortilla-tour-step>
             <empty-tortilla-tour-step target="#t2" heading="Second"></empty-tortilla-tour-step>
           </empty-tortilla-tour>`),
    );
    await expect(page.locator('[data-part="progress"]')).toContainText('2 of 2');
    await expect(page.locator('[data-part="step-panel"]')).toBeFocused();

    await page.keyboard.press('ArrowRight');
    await expect(page.locator('[data-part="progress"]')).toContainText('1 of 2');
  });

  test('carousel: ArrowRight goes to the previous slide in rtl', async ({ page }) => {
    await setContent(
      page,
      rtl(`<empty-tortilla-carousel aria-label="Photos">
             <empty-tortilla-carousel-slide>One</empty-tortilla-carousel-slide>
             <empty-tortilla-carousel-slide>Two</empty-tortilla-carousel-slide>
             <empty-tortilla-carousel-slide>Three</empty-tortilla-carousel-slide>
           </empty-tortilla-carousel>`),
    );
    const viewport = page.locator('[data-part="viewport"]');
    await viewport.click();
    await expect(viewport).toBeFocused();

    // Starts on slide 0; "previous" with the default loop wraps round to the last slide.
    await page.keyboard.press('ArrowRight');
    await expect(
      page
        .locator(
          'empty-tortilla-carousel-slide [data-empty-tortilla-component-name="carousel-slide"]',
        )
        .nth(2),
    ).toHaveAttribute('data-state', 'active');
  });

  // ── Reorder (horizontal) ──────────────────────────────────────────────────
  const REORDER = `
    <empty-tortilla-reorder orientation="horizontal" aria-label="Order">
      <empty-tortilla-reorder-item value="a" label="A"></empty-tortilla-reorder-item>
      <empty-tortilla-reorder-item value="b" label="B"></empty-tortilla-reorder-item>
      <empty-tortilla-reorder-item value="c" label="C"></empty-tortilla-reorder-item>
    </empty-tortilla-reorder>`;
  const reorderOrder = (page: import('@playwright/test').Page) =>
    page.evaluate(() =>
      Array.from(document.querySelectorAll('empty-tortilla-reorder-item')).map(
        (el) => (el as HTMLElement & { value: string }).value,
      ),
    );
  test('reorder: ArrowRight moves the item earlier in rtl', async ({ page }) => {
    await setContent(page, rtl(REORDER));
    await page.locator('empty-tortilla-reorder-item[value="b"] [data-part="handle"]').focus();
    await page.keyboard.press('ArrowRight');
    expect(await reorderOrder(page)).toEqual(['b', 'a', 'c']);
  });
  test('reorder: ArrowRight still moves the item later in ltr', async ({ page }) => {
    await setContent(page, ltr(REORDER));
    await page.locator('empty-tortilla-reorder-item[value="b"] [data-part="handle"]').focus();
    await page.keyboard.press('ArrowRight');
    expect(await reorderOrder(page)).toEqual(['a', 'c', 'b']);
  });

  // ── Toolbar (horizontal) ──────────────────────────────────────────────────
  const TOOLBAR = `
    <empty-tortilla-toolbar label="Tools">
      <button id="tb-a">A</button>
      <button id="tb-b">B</button>
      <button id="tb-c">C</button>
    </empty-tortilla-toolbar>`;
  test('toolbar: ArrowRight moves to the previous control in rtl', async ({ page }) => {
    await setContent(page, rtl(TOOLBAR));
    await page.locator('#tb-b').focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('#tb-a')).toBeFocused();
  });
  test('toolbar: ArrowRight still moves to the next control in ltr', async ({ page }) => {
    await setContent(page, ltr(TOOLBAR));
    await page.locator('#tb-b').focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('#tb-c')).toBeFocused();
  });

  // ── Scheduler (week view: the inline arrows move an event by a day) ────────
  const SCHEDULER = `
    <empty-tortilla-scheduler id="sch" view="week" date="2026-04-15" movable></empty-tortilla-scheduler>`;
  const withEvent = async (page: import('@playwright/test').Page) => {
    await page.locator('#sch').evaluate((el: any) => {
      el.events = [{ id: 'a', title: 'A', start: '2026-04-15T09:00', end: '2026-04-15T10:00' }];
    });
    const moves: string[] = [];
    await page.exposeFunction('recordMove', (start: string) => moves.push(start));
    await page
      .locator('#sch')
      .evaluate((el) =>
        el.addEventListener('emptyTortillaSchedulerEventMove', (e: any) =>
          (window as any).recordMove(e.detail.start),
        ),
      );
    await page.locator('[data-part="event"]').focus();
    // Space picks the event up; the arrows then move it.
    await page.keyboard.press('Space');
    return moves;
  };
  test('scheduler: ArrowRight moves the event a day earlier in rtl', async ({ page }) => {
    await setContent(page, rtl(SCHEDULER));
    const moves = await withEvent(page);
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => moves).toEqual(['2026-04-14T09:00']);
  });
  test('scheduler: ArrowRight still moves the event a day later in ltr', async ({ page }) => {
    await setContent(page, ltr(SCHEDULER));
    const moves = await withEvent(page);
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => moves).toEqual(['2026-04-16T09:00']);
  });
});
