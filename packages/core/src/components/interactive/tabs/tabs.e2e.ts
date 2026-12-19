import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe, spyOnEvent, moveElement } from '../../../e2e-utils';

const TABS_HTML = `
<empty-tortilla-tabs default-value="tab1">
  <button slot="tabs" data-tab-id="tab1">Tab 1</button>
  <button slot="tabs" data-tab-id="tab2">Tab 2</button>
  <button slot="tabs" data-tab-id="tab3">Tab 3</button>
  <empty-tortilla-tab-panel tab-id="tab1"><p>Panel 1 content</p></empty-tortilla-tab-panel>
  <empty-tortilla-tab-panel tab-id="tab2"><p>Panel 2 content</p></empty-tortilla-tab-panel>
  <empty-tortilla-tab-panel tab-id="tab3"><p>Panel 3 content</p></empty-tortilla-tab-panel>
</empty-tortilla-tabs>
`;

test.describe('empty-tortilla-tabs', () => {
  test('renders tablist and tabs', async ({ page }) => {
    await setContent(page, TABS_HTML);
    await expect(page.locator('[role="tablist"]')).toBeVisible();
    await expect(page.locator('[role="tab"]')).toHaveCount(3);
  });

  test('first tab is selected by default', async ({ page }) => {
    await setContent(page, TABS_HTML);
    await expect(page.locator('[data-tab-id="tab1"]')).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('empty-tortilla-tab-panel[tab-id="tab1"]')).not.toHaveAttribute(
      'hidden',
      '',
    );
  });

  test('clicking a tab selects it', async ({ page }) => {
    await setContent(page, TABS_HTML);
    await page.locator('[data-tab-id="tab2"]').click();
    await expect(page.locator('[data-tab-id="tab2"]')).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('[data-tab-id="tab1"]')).toHaveAttribute('aria-selected', 'false');
    await expect(page.locator('empty-tortilla-tab-panel[tab-id="tab2"]')).not.toHaveAttribute(
      'hidden',
      '',
    );
    await expect(page.locator('empty-tortilla-tab-panel[tab-id="tab1"]')).toHaveAttribute(
      'hidden',
      '',
    );
  });

  test('emits emptyTortillaTabsChange on tab click', async ({ page }) => {
    await setContent(page, TABS_HTML);
    const getEvents = await spyOnEvent(page, 'emptyTortillaTabsChange');
    await page.locator('[data-tab-id="tab2"]').click();
    const events = await getEvents();
    expect(events).toEqual(['tab2']);
  });

  test('ArrowRight moves focus to next tab (automatic mode)', async ({ page }) => {
    await setContent(page, TABS_HTML);
    await page.locator('[data-tab-id="tab1"]').focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('[data-tab-id="tab2"]')).toBeFocused();
    await expect(page.locator('[data-tab-id="tab2"]')).toHaveAttribute('aria-selected', 'true');
  });

  test('ArrowLeft moves focus to previous tab', async ({ page }) => {
    await setContent(page, TABS_HTML);
    await page.locator('[data-tab-id="tab2"]').click();
    await page.keyboard.press('ArrowLeft');
    await expect(page.locator('[data-tab-id="tab1"]')).toBeFocused();
    await expect(page.locator('[data-tab-id="tab1"]')).toHaveAttribute('aria-selected', 'true');
  });

  test('ArrowRight wraps around to first tab', async ({ page }) => {
    await setContent(page, TABS_HTML);
    await page.locator('[data-tab-id="tab3"]').click();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('[data-tab-id="tab1"]')).toBeFocused();
  });

  test('ArrowLeft wraps around to last tab', async ({ page }) => {
    await setContent(page, TABS_HTML);
    await page.locator('[data-tab-id="tab1"]').focus();
    await page.keyboard.press('ArrowLeft');
    await expect(page.locator('[data-tab-id="tab3"]')).toBeFocused();
  });

  test('Home jumps to first tab', async ({ page }) => {
    await setContent(page, TABS_HTML);
    await page.locator('[data-tab-id="tab3"]').click();
    await page.keyboard.press('Home');
    await expect(page.locator('[data-tab-id="tab1"]')).toBeFocused();
  });

  test('End jumps to last tab', async ({ page }) => {
    await setContent(page, TABS_HTML);
    await page.locator('[data-tab-id="tab1"]').focus();
    await page.keyboard.press('End');
    await expect(page.locator('[data-tab-id="tab3"]')).toBeFocused();
  });

  test('manual mode: arrow keys move focus but do not select', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-tabs default-value="tab1" activation-mode="manual">
        <button slot="tabs" data-tab-id="tab1">Tab 1</button>
        <button slot="tabs" data-tab-id="tab2">Tab 2</button>
        <empty-tortilla-tab-panel tab-id="tab1"><p>Panel 1</p></empty-tortilla-tab-panel>
        <empty-tortilla-tab-panel tab-id="tab2"><p>Panel 2</p></empty-tortilla-tab-panel>
      </empty-tortilla-tabs>`,
    );
    await page.locator('[data-tab-id="tab1"]').focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('[data-tab-id="tab2"]')).toBeFocused();
    // Tab 1 should still be selected
    await expect(page.locator('[data-tab-id="tab1"]')).toHaveAttribute('aria-selected', 'true');
  });

  test('manual mode: Enter selects the focused tab', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-tabs default-value="tab1" activation-mode="manual">
        <button slot="tabs" data-tab-id="tab1">Tab 1</button>
        <button slot="tabs" data-tab-id="tab2">Tab 2</button>
        <empty-tortilla-tab-panel tab-id="tab1"><p>Panel 1</p></empty-tortilla-tab-panel>
        <empty-tortilla-tab-panel tab-id="tab2"><p>Panel 2</p></empty-tortilla-tab-panel>
      </empty-tortilla-tabs>`,
    );
    await page.locator('[data-tab-id="tab1"]').focus();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-tab-id="tab2"]')).toHaveAttribute('aria-selected', 'true');
  });

  test('manual mode: Space selects the focused tab', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-tabs default-value="tab1" activation-mode="manual">
        <button slot="tabs" data-tab-id="tab1">Tab 1</button>
        <button slot="tabs" data-tab-id="tab2">Tab 2</button>
        <empty-tortilla-tab-panel tab-id="tab1"><p>Panel 1</p></empty-tortilla-tab-panel>
        <empty-tortilla-tab-panel tab-id="tab2"><p>Panel 2</p></empty-tortilla-tab-panel>
      </empty-tortilla-tabs>`,
    );
    await page.locator('[data-tab-id="tab1"]').focus();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Space');
    await expect(page.locator('[data-tab-id="tab2"]')).toHaveAttribute('aria-selected', 'true');
  });

  test('disabled tab is skipped during keyboard navigation', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-tabs default-value="tab1">
        <button slot="tabs" data-tab-id="tab1">Tab 1</button>
        <button slot="tabs" data-tab-id="tab2" disabled>Tab 2</button>
        <button slot="tabs" data-tab-id="tab3">Tab 3</button>
        <empty-tortilla-tab-panel tab-id="tab1"><p>Panel 1</p></empty-tortilla-tab-panel>
        <empty-tortilla-tab-panel tab-id="tab2"><p>Panel 2</p></empty-tortilla-tab-panel>
        <empty-tortilla-tab-panel tab-id="tab3"><p>Panel 3</p></empty-tortilla-tab-panel>
      </empty-tortilla-tabs>`,
    );
    await page.locator('[data-tab-id="tab1"]').focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('[data-tab-id="tab3"]')).toBeFocused();
  });

  test('disabled tab cannot be clicked', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-tabs default-value="tab1">
        <button slot="tabs" data-tab-id="tab1">Tab 1</button>
        <button slot="tabs" data-tab-id="tab2" disabled>Tab 2</button>
        <empty-tortilla-tab-panel tab-id="tab1"><p>Panel 1</p></empty-tortilla-tab-panel>
        <empty-tortilla-tab-panel tab-id="tab2"><p>Panel 2</p></empty-tortilla-tab-panel>
      </empty-tortilla-tabs>`,
    );
    await page.locator('[data-tab-id="tab2"]').click({ force: true });
    await expect(page.locator('[data-tab-id="tab1"]')).toHaveAttribute('aria-selected', 'true');
  });

  test('vertical orientation uses ArrowUp/ArrowDown', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-tabs default-value="tab1" orientation="vertical">
        <button slot="tabs" data-tab-id="tab1">Tab 1</button>
        <button slot="tabs" data-tab-id="tab2">Tab 2</button>
        <empty-tortilla-tab-panel tab-id="tab1"><p>Panel 1</p></empty-tortilla-tab-panel>
        <empty-tortilla-tab-panel tab-id="tab2"><p>Panel 2</p></empty-tortilla-tab-panel>
      </empty-tortilla-tabs>`,
    );
    await page.locator('[data-tab-id="tab1"]').focus();
    await page.keyboard.press('ArrowDown');
    await expect(page.locator('[data-tab-id="tab2"]')).toBeFocused();
    await page.keyboard.press('ArrowUp');
    await expect(page.locator('[data-tab-id="tab1"]')).toBeFocused();
  });

  test('axe audit passes — default', async ({ page }) => {
    await setContent(page, TABS_HTML);
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — tab2 selected', async ({ page }) => {
    await setContent(page, TABS_HTML);
    await page.locator('[data-tab-id="tab2"]').click();
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('visual: tabs-default', async ({ page }) => {
    await setContent(page, TABS_HTML);
    await expect(page).toHaveScreenshot('tabs-default.png');
  });

  test('visual: tabs-vertical', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-tabs default-value="tab1" orientation="vertical">
        <button slot="tabs" data-tab-id="tab1">Tab 1</button>
        <button slot="tabs" data-tab-id="tab2">Tab 2</button>
        <empty-tortilla-tab-panel tab-id="tab1"><p>Panel 1</p></empty-tortilla-tab-panel>
        <empty-tortilla-tab-panel tab-id="tab2"><p>Panel 2</p></empty-tortilla-tab-panel>
      </empty-tortilla-tabs>`,
    );
    await expect(page).toHaveScreenshot('tabs-vertical.png');
  });

  test('visual: tabs-disabled-tab', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-tabs default-value="tab1">
        <button slot="tabs" data-tab-id="tab1">Tab 1</button>
        <button slot="tabs" data-tab-id="tab2" disabled>Tab 2</button>
        <button slot="tabs" data-tab-id="tab3">Tab 3</button>
        <empty-tortilla-tab-panel tab-id="tab1"><p>Panel 1</p></empty-tortilla-tab-panel>
        <empty-tortilla-tab-panel tab-id="tab2"><p>Panel 2</p></empty-tortilla-tab-panel>
        <empty-tortilla-tab-panel tab-id="tab3"><p>Panel 3</p></empty-tortilla-tab-panel>
      </empty-tortilla-tabs>`,
    );
    await expect(page).toHaveScreenshot('tabs-disabled-tab.png');
  });

  test('overflowing tabs: folded tabs leave the arrows, the menu selects them, axe passes', async ({
    page,
  }) => {
    const labels = ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight'];
    await setContent(
      page,
      `<div style="width:260px">
        <empty-tortilla-tabs default-value="one">
          <empty-tortilla-overflow-list slot="tabs" more-label="More">
            ${labels
              .map(
                (l) =>
                  `<button type="button" style="padding:8px 16px;white-space:nowrap" data-tab-id="${l.toLowerCase()}">${l}</button>`,
              )
              .join('')}
          </empty-tortilla-overflow-list>
          ${labels
            .map(
              (l) =>
                `<empty-tortilla-tab-panel tab-id="${l.toLowerCase()}">${l} panel</empty-tortilla-tab-panel>`,
            )
            .join('')}
        </empty-tortilla-tabs>
      </div>`,
    );
    const folded = page.locator('[data-tab-id][hidden]');
    await expect.poll(() => folded.count()).toBeGreaterThan(0);
    const firstFolded = await folded.first().getAttribute('data-tab-id');
    // The arrows only visit visible tabs, wrapping from the last visible one to the first.
    await page.locator('[data-tab-id="one"]').focus();
    const visible = await page.locator('[data-tab-id]:not([hidden])').count();
    for (let i = 0; i < visible; i += 1) await page.keyboard.press('ArrowRight');
    await expect(page.locator('[data-tab-id="one"]')).toBeFocused();
    // Choosing a folded tab from the More menu selects it.
    await page.locator('[data-part="more"] [data-part="trigger-button"]').click();
    await page.locator('empty-tortilla-menu-item').first().click();
    await expect(page.locator(`[data-tab-id="${firstFolded}"]`)).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await expect(
      page.locator(`empty-tortilla-tab-panel[tab-id="${firstFolded}"]`),
    ).not.toHaveAttribute('hidden', '');
    expect((await runAxe(page)).violations).toEqual([]);
  });

  test('overflowing tabs: the More trigger and menu show a folded selection', async ({ page }) => {
    const labels = ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight'];
    await setContent(
      page,
      `<div style="width:260px">
        <empty-tortilla-tabs default-value="one">
          <empty-tortilla-overflow-list slot="tabs" more-label="More">
            ${labels
              .map(
                (l) =>
                  `<button type="button" style="padding:8px 16px;white-space:nowrap" data-tab-id="${l.toLowerCase()}">${l}</button>`,
              )
              .join('')}
          </empty-tortilla-overflow-list>
          ${labels
            .map(
              (l) =>
                `<empty-tortilla-tab-panel tab-id="${l.toLowerCase()}">${l} panel</empty-tortilla-tab-panel>`,
            )
            .join('')}
        </empty-tortilla-tabs>
      </div>`,
    );
    const trigger = page.locator('[data-part="more"] [data-part="trigger-button"]');
    await expect(trigger).toBeVisible();
    await expect(trigger).not.toHaveAttribute('data-selected');
    // Choose Eight, always folded at this width.
    await trigger.click();
    await page.getByRole('menuitemradio', { name: 'Eight' }).click();
    await expect(page.locator('[data-tab-id="eight"]')).toHaveAttribute('aria-selected', 'true');
    await expect(trigger).toHaveAttribute('data-selected', 'true');
    // Reopened, the menu checks Eight and only Eight.
    await trigger.click();
    await expect(page.getByRole('menuitemradio', { name: 'Eight' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    await expect(page.locator('[role="menuitemradio"][aria-checked="true"]')).toHaveCount(1);
    expect((await runAxe(page)).violations).toEqual([]);
    await page.keyboard.press('Escape');
    // A tab in the row: the trigger lets go, nothing in the menu is checked.
    await page.locator('[data-tab-id="one"]').click();
    await expect(trigger).not.toHaveAttribute('data-selected');
    await expect(page.locator('[role="menuitemradio"][aria-checked="true"]')).toHaveCount(0);
  });

  test('hiddenUntilFound: a fragment link into an inactive panel selects its tab', async ({
    page,
  }) => {
    await setContent(
      page,
      TABS_HTML.replace(
        '<empty-tortilla-tabs default-value="tab1">',
        '<empty-tortilla-tabs default-value="tab1" hidden-until-found>',
      ).replace('<p>Panel 3 content</p>', '<p id="deep">Panel 3 content</p>'),
    );
    const supported = await page.evaluate(() => 'onbeforematch' in HTMLElement.prototype);
    test.skip(!supported, 'hidden="until-found" is not implemented in this browser');
    const panels = page.locator('empty-tortilla-tab-panel');
    await expect(panels.nth(2)).toHaveAttribute('hidden', 'until-found');
    await page.evaluate(() => (location.hash = '#deep'));
    await expect(page.locator('[data-tab-id="tab3"]')).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByText('Panel 3 content')).toBeVisible();
    await expect(panels.nth(0)).toHaveAttribute('hidden', 'until-found');
    // Hidden this way, an inactive panel shows nothing — the inline-box fallback held. Asked of
    // the engine (`content-visibility` counts there): Playwright's own visibility test skips
    // `checkVisibility()` in WebKit, so it reads this text as visible although none is painted.
    await expect
      .poll(() => page.getByText('Panel 1 content').evaluate((el) => el.checkVisibility()))
      .toBe(false);
  });

  test('syncHash: selecting a tab writes the fragment; hashchange selects', async ({ page }) => {
    await setContent(
      page,
      TABS_HTML.replace(
        '<empty-tortilla-tabs default-value="tab1">',
        '<empty-tortilla-tabs default-value="tab1" sync-hash>',
      ),
    );
    await page.locator('[data-tab-id="tab2"]').click();
    await expect.poll(() => page.evaluate(() => location.hash)).toBe('#tab2');
    await page.evaluate(() => (location.hash = '#tab3'));
    await expect(page.locator('[data-tab-id="tab3"]')).toHaveAttribute('aria-selected', 'true');
  });

  test('syncHash: a fragment present at load wins over defaultValue and is not overwritten', async ({
    page,
  }) => {
    await setContent(page, '<div id="mount"></div>');
    const html = TABS_HTML.replace(
      '<empty-tortilla-tabs default-value="tab1">',
      '<empty-tortilla-tabs default-value="tab1" sync-hash>',
    );
    await page.evaluate((markup) => {
      location.hash = '#tab2';
      document.getElementById('mount')!.innerHTML = markup;
    }, html);
    await expect(page.locator('[data-tab-id="tab2"]')).toHaveAttribute('aria-selected', 'true');
    expect(await page.evaluate(() => location.hash)).toBe('#tab2');
  });
});

test.describe('empty-tortilla-tabs tabs added after load and DOM moves', () => {
  const addTab = (page: import('@playwright/test').Page) =>
    page.evaluate(() => {
      const tabs = document.querySelector('empty-tortilla-tabs')!;
      const b = document.createElement('button');
      b.setAttribute('slot', 'tabs');
      b.setAttribute('data-tab-id', 'tab4');
      b.textContent = 'Tab 4';
      const p = document.createElement('empty-tortilla-tab-panel');
      p.setAttribute('tab-id', 'tab4');
      p.innerHTML = '<p>Panel 4 content</p>';
      tabs.appendChild(b);
      tabs.appendChild(p);
    });

  test('a tab appended after load lands inside the tablist, last, and works', async ({ page }) => {
    await setContent(page, TABS_HTML);
    await addTab(page);
    const tab4 = page.locator('[data-tab-id="tab4"]');
    await expect(tab4).toHaveAttribute('role', 'tab');
    await expect(page.locator('[role="tablist"] [role="tab"]')).toHaveText([
      'Tab 1',
      'Tab 2',
      'Tab 3',
      'Tab 4',
    ]);
    expect((await runAxe(page)).violations).toEqual([]);
    await page.locator('[data-tab-id="tab1"]').focus();
    await page.keyboard.press('End');
    await expect(tab4).toBeFocused();
    await expect(tab4).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByText('Panel 4 content')).toBeVisible();
  });

  test('after the tabs element is moved, a tab added to it is still wired', async ({ page }) => {
    await setContent(page, TABS_HTML);
    await moveElement(page, 'empty-tortilla-tabs');
    await addTab(page);
    await expect(page.locator('[data-tab-id="tab4"]')).toHaveAttribute('role', 'tab');
    await expect(page.locator('[data-tab-id="tab4"]')).toHaveAttribute('tabindex', '-1');
  });
});

test.describe('empty-tortilla-tabs nested in a panel', () => {
  test('nested tabs mount and operate independently of the outer tabs', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-tabs id="outer" default-value="a" aria-label="Settings">
        <button slot="tabs" data-tab-id="a">A</button>
        <button slot="tabs" data-tab-id="b">B</button>
        <empty-tortilla-tab-panel tab-id="a">
          <empty-tortilla-tabs id="inner" default-value="x" aria-label="Account">
            <button slot="tabs" data-tab-id="x">X</button>
            <button slot="tabs" data-tab-id="y">Y</button>
            <empty-tortilla-tab-panel tab-id="x">PX</empty-tortilla-tab-panel>
            <empty-tortilla-tab-panel tab-id="y">PY</empty-tortilla-tab-panel>
          </empty-tortilla-tabs>
        </empty-tortilla-tab-panel>
        <empty-tortilla-tab-panel tab-id="b">PB</empty-tortilla-tab-panel>
      </empty-tortilla-tabs>`,
    );
    // The main thread is free (no observer ping-pong between the two instances).
    expect(await page.evaluate(() => 1)).toBe(1);
    const tab = (name: string) => page.getByRole('tab', { name, exact: true });
    await expect(page.getByRole('tablist', { name: 'Settings' })).toBeVisible();
    await expect(page.getByRole('tablist', { name: 'Account' })).toBeVisible();
    await tab('Y').click();
    await expect(page.getByRole('tabpanel', { name: 'Y' })).toHaveText('PY');
    await expect(tab('A')).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('tabpanel', { name: 'A' })).toBeVisible();
    await page.keyboard.press('ArrowLeft');
    await expect(tab('X')).toBeFocused();
    await expect(tab('X')).toHaveAttribute('aria-selected', 'true');
    await expect(tab('A')).toHaveAttribute('aria-selected', 'true');
    await tab('B').click();
    await expect(page.getByRole('tabpanel', { name: 'B' })).toHaveText('PB');
    await tab('A').click();
    await expect(tab('X')).toHaveAttribute('aria-selected', 'true');
    expect((await runAxe(page)).violations).toEqual([]);
  });
});
