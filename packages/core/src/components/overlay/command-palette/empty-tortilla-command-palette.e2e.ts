import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe, spyOnEvent, moveElement } from '../../../e2e-utils';
import { paintedFrames, statesOf } from '../../../e2e-frames';
import { dispatchKey, nextFrame } from '../../../e2e-keys';

const PALETTE_STYLE = `
  <style>
    body { padding: 16px; margin: 0; font-family: sans-serif; }
    [data-part="overlay"]:not([hidden]) {
      position: fixed; inset: 0;
      background: rgba(0,0,0,0.5);
      display: flex; align-items: flex-start; justify-content: center;
      padding-top: 10vh;
    }
    [data-part="panel"] {
      background: #fff; border-radius: 8px;
      width: 560px; max-height: 400px;
      display: flex; flex-direction: column;
      box-shadow: 0 8px 32px rgba(0,0,0,0.2);
      overflow: hidden;
    }
    [data-part="input-wrapper"] { padding: 12px 16px; border-bottom: 1px solid #e5e7eb; display: flex; gap: 8px; }
    [data-part="input"] { flex: 1; border: none; outline: none; font-size: 16px; }
    [data-part="list"] [role="listbox"] { list-style: none; margin: 0; padding: 4px 0; overflow-y: auto; }
    [data-part="option"] { padding: 10px 16px; cursor: pointer; display: flex; flex-direction: column; }
    [data-part="option"][data-state="active"] { background: #f3f4f6; }
    [data-part="option"][data-state="disabled"] { opacity: 0.4; cursor: not-allowed; }
    [data-part="group"], [data-part="group-options"] { margin: 0; padding: 0; list-style: none; }
    [data-part="group-label"] { display: block; padding: 6px 16px 2px; font-size: 11px; font-weight: 600; color: #9ca3af; text-transform: uppercase; }
    [data-part="empty"] { padding: 16px; text-align: center; color: #9ca3af; list-style: none; }
    [data-part="loading"] { padding: 16px; text-align: center; color: #9ca3af; list-style: none; }
    [data-part="clear-button"] { background: none; border: none; cursor: pointer; color: #9ca3af; }
  </style>
`;

const BASIC = `
  ${PALETTE_STYLE}
  <empty-tortilla-command-palette label="Command palette">
    <button slot="trigger" data-testid="trigger">Open palette</button>
    <empty-tortilla-command-palette-item value="new-file" label="New File" keywords="create,file"></empty-tortilla-command-palette-item>
    <empty-tortilla-command-palette-item value="open-file" label="Open File"></empty-tortilla-command-palette-item>
    <empty-tortilla-command-palette-item value="save" label="Save" disabled></empty-tortilla-command-palette-item>
    <empty-tortilla-command-palette-item value="close" label="Close Tab"></empty-tortilla-command-palette-item>
  </empty-tortilla-command-palette>
`;

const GROUPED = `
  ${PALETTE_STYLE}
  <empty-tortilla-command-palette label="Command palette">
    <button slot="trigger" data-testid="trigger">Open palette</button>
    <empty-tortilla-command-palette-item value="new-file" label="New File" group="Files"></empty-tortilla-command-palette-item>
    <empty-tortilla-command-palette-item value="open-file" label="Open File" group="Files"></empty-tortilla-command-palette-item>
    <empty-tortilla-command-palette-item value="go-line" label="Go to Line" group="Navigation"></empty-tortilla-command-palette-item>
    <empty-tortilla-command-palette-item value="go-symbol" label="Go to Symbol" group="Navigation"></empty-tortilla-command-palette-item>
  </empty-tortilla-command-palette>
`;

test.describe('empty-tortilla-command-palette', () => {
  // ── Visibility ──────────────────────────────────────────────────────────────

  test('palette is hidden by default', async ({ page }) => {
    await setContent(page, BASIC);
    await expect(page.locator('[data-part="overlay"]')).toBeHidden();
  });

  test('clicking trigger opens the palette', async ({ page }) => {
    await setContent(page, BASIC);
    await page.locator('[data-testid="trigger"]').click();
    await expect(page.locator('[data-part="overlay"]')).toBeVisible();
    await expect(page.locator('[data-part="panel"]')).toHaveAttribute('data-state', 'open');
  });

  test('panel has role="dialog" and aria-modal="true" when open', async ({ page }) => {
    await setContent(page, BASIC);
    await page.locator('[data-testid="trigger"]').click();
    await expect(page.locator('[data-part="panel"]')).toHaveAttribute('role', 'dialog');
    await expect(page.locator('[data-part="panel"]')).toHaveAttribute('aria-modal', 'true');
  });

  test('input has role="combobox" and aria-expanded="true" when open', async ({ page }) => {
    await setContent(page, BASIC);
    await page.locator('[data-testid="trigger"]').click();
    await expect(page.locator('[data-part="input"]')).toHaveAttribute('role', 'combobox');
    await expect(page.locator('[data-part="input"]')).toHaveAttribute('aria-expanded', 'true');
  });

  // ── Keyboard navigation ─────────────────────────────────────────────────────

  test('ArrowDown highlights first non-disabled item', async ({ page }) => {
    await setContent(page, BASIC);
    await page.locator('[data-testid="trigger"]').click();
    await expect(page.locator('[data-part="input"]')).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(page.locator('[data-part="option"][data-state="active"]')).toHaveCount(1);
    await expect(page.locator('[data-part="option"][data-state="active"]')).toHaveAttribute(
      'data-value',
      'new-file',
    );
  });

  test('arrows and Enter while an IME composes are left to it: nothing runs, the palette stays', async ({
    page,
  }) => {
    await setContent(page, BASIC);
    const getSelects = await spyOnEvent(page, 'emptyTortillaCommandPaletteSelect');
    await page.locator('[data-testid="trigger"]').click();
    const input = page.locator('[data-part="input"]');
    await input.fill('fi');
    await page.keyboard.press('ArrowDown');
    await expect(input).toHaveAttribute('aria-activedescendant', /option-0$/);
    const active = await input.getAttribute('aria-activedescendant');
    for (const composing of ['ime', 'safari'] as const) {
      expect(await dispatchKey(input, { key: 'ArrowDown', composing })).toBe(false);
      expect(await dispatchKey(input, { key: 'Enter', composing })).toBe(false);
    }
    await nextFrame(page);
    expect(await input.getAttribute('aria-activedescendant')).toBe(active);
    expect(await getSelects()).toEqual([]);
    await expect(page.locator('[data-part="overlay"]')).toBeVisible();
  });

  test('Shift+Home selects the typed text instead of moving the highlight', async ({ page }) => {
    await setContent(page, BASIC);
    await page.locator('[data-testid="trigger"]').click();
    const input = page.locator('[data-part="input"]');
    await input.fill('file');
    const active = await input.getAttribute('aria-activedescendant');
    await page.keyboard.press('Shift+Home');
    expect(
      await input.evaluate((el: HTMLInputElement) => [el.selectionStart, el.selectionEnd]),
    ).toEqual([0, 4]);
    expect(await input.getAttribute('aria-activedescendant')).toBe(active);
    expect(await dispatchKey(input, { key: 'End', ctrlKey: true })).toBe(false);
    expect(await dispatchKey(input, { key: 'ArrowDown', altKey: true })).toBe(false);
    await nextFrame(page);
    expect(await input.getAttribute('aria-activedescendant')).toBe(active);
  });

  test('ArrowDown twice highlights second item', async ({ page }) => {
    await setContent(page, BASIC);
    await page.locator('[data-testid="trigger"]').click();
    await expect(page.locator('[data-part="input"]')).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await expect(page.locator('[data-part="option"][data-state="active"]')).toHaveAttribute(
      'data-value',
      'open-file',
    );
  });

  test('ArrowUp from first item wraps to last navigable item', async ({ page }) => {
    await setContent(page, BASIC);
    await page.locator('[data-testid="trigger"]').click();
    await expect(page.locator('[data-part="input"]')).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowUp');
    // Last navigable item = close (save is disabled)
    await expect(page.locator('[data-part="option"][data-state="active"]')).toHaveAttribute(
      'data-value',
      'close',
    );
  });

  test('disabled item is skipped during arrow navigation', async ({ page }) => {
    await setContent(page, BASIC);
    await page.locator('[data-testid="trigger"]').click();
    await expect(page.locator('[data-part="input"]')).toBeFocused();
    await page.keyboard.press('ArrowDown'); // new-file
    await page.keyboard.press('ArrowDown'); // open-file (save disabled, skipped)
    await expect(page.locator('[data-part="option"][data-state="active"]')).toHaveAttribute(
      'data-value',
      'open-file',
    );
  });

  test('Home jumps to first navigable item', async ({ page }) => {
    await setContent(page, BASIC);
    await page.locator('[data-testid="trigger"]').click();
    await expect(page.locator('[data-part="input"]')).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Home');
    await expect(page.locator('[data-part="option"][data-state="active"]')).toHaveAttribute(
      'data-value',
      'new-file',
    );
  });

  test('End jumps to last navigable item', async ({ page }) => {
    await setContent(page, BASIC);
    await page.locator('[data-testid="trigger"]').click();
    await expect(page.locator('[data-part="input"]')).toBeFocused();
    await page.keyboard.press('End');
    await expect(page.locator('[data-part="option"][data-state="active"]')).toHaveAttribute(
      'data-value',
      'close',
    );
  });

  test('aria-activedescendant matches active item id', async ({ page }) => {
    await setContent(page, BASIC);
    await page.locator('[data-testid="trigger"]').click();
    await expect(page.locator('[data-part="input"]')).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(page.locator('[data-part="input"]')).toHaveAttribute('aria-activedescendant', /./);
    const activeId = await page
      .locator('[data-part="input"]')
      .getAttribute('aria-activedescendant');
    expect(activeId).toBeTruthy();
    await expect(page.locator(`[id="${activeId}"]`)).toHaveAttribute('data-state', 'active');
  });

  test('Enter selects active item and closes palette', async ({ page }) => {
    await setContent(page, BASIC);
    await page.locator('[data-testid="trigger"]').click();
    await expect(page.locator('[data-part="input"]')).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-part="overlay"]')).toBeHidden();
  });

  test('Escape closes the palette', async ({ page }) => {
    await setContent(page, BASIC);
    await page.locator('[data-testid="trigger"]').click();
    await expect(page.locator('[data-part="input"]')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-part="overlay"]')).toBeHidden();
  });

  // ── Filtering ───────────────────────────────────────────────────────────────

  test('typing filters items', async ({ page }) => {
    await setContent(page, BASIC);
    await page.locator('[data-testid="trigger"]').click();
    await expect(page.locator('[data-part="input"]')).toBeFocused();
    await page.keyboard.type('new');
    await expect(page.locator('[data-part="option"]')).toHaveCount(1);
    await expect(page.locator('[data-part="option"]').first()).toHaveAttribute(
      'data-value',
      'new-file',
    );
  });

  test('no matches shows empty state', async ({ page }) => {
    await setContent(page, BASIC);
    await page.locator('[data-testid="trigger"]').click();
    await expect(page.locator('[data-part="input"]')).toBeFocused();
    await page.keyboard.type('xyz-no-match');
    await expect(page.locator('[data-part="empty"]')).toBeVisible();
  });

  test('empty slot composes empty-tortilla-empty-state instead of plain emptyText', async ({
    page,
  }) => {
    await setContent(
      page,
      `
      ${PALETTE_STYLE}
      <empty-tortilla-command-palette label="Command palette" default-open>
        <empty-tortilla-command-palette-item value="new-file" label="New File"></empty-tortilla-command-palette-item>
        <empty-tortilla-empty-state slot="empty" heading="No matches" description="Try a different search term.">
        </empty-tortilla-empty-state>
      </empty-tortilla-command-palette>
    `,
    );
    await expect(page.locator('[data-part="input"]')).toBeFocused();
    await page.keyboard.type('xyz-no-match');
    const empty = page.locator('[data-part="empty"]');
    await expect(empty).toBeVisible();
    await expect(empty.locator('empty-tortilla-empty-state [data-part="title"]')).toHaveText(
      'No matches',
    );
  });

  test('filterMode=none shows all items regardless of query', async ({ page }) => {
    await setContent(
      page,
      `
      ${PALETTE_STYLE}
      <empty-tortilla-command-palette label="Command palette" filter-mode="none" default-open>
        <empty-tortilla-command-palette-item value="a" label="Alpha"></empty-tortilla-command-palette-item>
        <empty-tortilla-command-palette-item value="b" label="Beta"></empty-tortilla-command-palette-item>
      </empty-tortilla-command-palette>
    `,
    );
    await page.keyboard.type('xyz');
    await expect(page.locator('[data-part="option"]')).toHaveCount(2);
  });

  test('fuzzy filterMode matches a scattered-but-ordered query, ranked by score', async ({
    page,
  }) => {
    await setContent(
      page,
      `
      ${PALETTE_STYLE}
      <empty-tortilla-command-palette label="Command palette" filter-mode="fuzzy" default-open>
        <empty-tortilla-command-palette-item value="os" label="Open Settings"></empty-tortilla-command-palette-item>
        <empty-tortilla-command-palette-item value="op" label="Open Panel"></empty-tortilla-command-palette-item>
      </empty-tortilla-command-palette>
    `,
    );
    await page.keyboard.type('opst');
    const items = page.locator('[data-part="option"]');
    await expect(items).toHaveCount(1);
    await expect(items).toContainText('Open Settings');
  });

  test('setting filterMode to a custom function is honored', async ({ page }) => {
    await setContent(
      page,
      `
      ${PALETTE_STYLE}
      <empty-tortilla-command-palette id="cp" label="Command palette" default-open>
        <empty-tortilla-command-palette-item value="a" label="Alpha"></empty-tortilla-command-palette-item>
        <empty-tortilla-command-palette-item value="b" label="Beta"></empty-tortilla-command-palette-item>
      </empty-tortilla-command-palette>
    `,
    );
    await page.locator('#cp').evaluate((el: any) => {
      el.filterMode = (item: any, query: string) => item.value === 'b' && query === 'x';
    });
    await page.keyboard.type('x');
    const items = page.locator('[data-part="option"]');
    await expect(items).toHaveCount(1);
    await expect(items).toContainText('Beta');
  });

  test('setting filterMode to a mixed array (built-in mode + custom function) is honored', async ({
    page,
  }) => {
    await setContent(
      page,
      `
      ${PALETTE_STYLE}
      <empty-tortilla-command-palette id="cp" label="Command palette" default-open>
        <empty-tortilla-command-palette-item value="a" label="Alpha"></empty-tortilla-command-palette-item>
        <empty-tortilla-command-palette-item value="b" label="Beta"></empty-tortilla-command-palette-item>
      </empty-tortilla-command-palette>
    `,
    );
    await page.locator('#cp').evaluate((el: any) => {
      el.filterMode = [
        'startsWith',
        (item: any, query: string) => item.value === 'b' && query === 'zzz',
      ];
    });
    await page.keyboard.type('al'); // matches Alpha via startsWith
    let items = page.locator('[data-part="option"]');
    await expect(items).toHaveCount(1);
    await expect(items).toContainText('Alpha');

    await page.locator('[data-part="input"]').fill('zzz'); // matches Beta only via custom fn
    items = page.locator('[data-part="option"]');
    await expect(items).toHaveCount(1);
    await expect(items).toContainText('Beta');
  });

  test('multiTerm requires every space-separated term to match', async ({ page }) => {
    await setContent(
      page,
      `
      ${PALETTE_STYLE}
      <empty-tortilla-command-palette label="Command palette" multi-term default-open>
        <empty-tortilla-command-palette-item value="os" label="Open Settings"></empty-tortilla-command-palette-item>
        <empty-tortilla-command-palette-item value="op" label="Open Panel"></empty-tortilla-command-palette-item>
      </empty-tortilla-command-palette>
    `,
    );
    await page.keyboard.type('settings open');
    const items = page.locator('[data-part="option"]');
    await expect(items).toHaveCount(1);
    await expect(items).toContainText('Open Settings');
  });

  test('keyboard nav lands on the correct item after a fuzzy re-filter', async ({ page }) => {
    await setContent(
      page,
      `
      ${PALETTE_STYLE}
      <empty-tortilla-command-palette label="Command palette" filter-mode="fuzzy" default-open>
        <empty-tortilla-command-palette-item value="os" label="Open Settings"></empty-tortilla-command-palette-item>
        <empty-tortilla-command-palette-item value="op" label="Open Panel"></empty-tortilla-command-palette-item>
      </empty-tortilla-command-palette>
    `,
    );
    await page.keyboard.type('opst');
    await expect(page.locator('[data-part="option"]')).toHaveCount(1);
    await page.locator('[data-part="input"]').press('ArrowDown');
    await expect(page.locator('[data-part="input"]')).toHaveAttribute(
      'aria-activedescendant',
      /.+/,
    );
    const activeId = await page
      .locator('[data-part="input"]')
      .getAttribute('aria-activedescendant');
    await expect(page.locator(`[id="${activeId}"]`)).toContainText('Open Settings');
  });

  // ── Mouse interaction ────────────────────────────────────────────────────────

  test('hovering item sets highlight', async ({ page }) => {
    await setContent(page, BASIC);
    await page.locator('[data-testid="trigger"]').click();
    await page.locator('[data-part="option"][data-value="open-file"]').hover();
    await expect(page.locator('[data-part="option"][data-value="open-file"]')).toHaveAttribute(
      'data-state',
      'active',
    );
  });

  test('clicking item selects it and closes palette', async ({ page }) => {
    await setContent(page, BASIC);
    await page.locator('[data-testid="trigger"]').click();
    await page.locator('[data-part="option"][data-value="open-file"]').click();
    await expect(page.locator('[data-part="overlay"]')).toBeHidden();
  });

  // ── Close behaviors ──────────────────────────────────────────────────────────

  test('overlay click closes palette', async ({ page }) => {
    await setContent(page, BASIC);
    await page.locator('[data-testid="trigger"]').click();
    await expect(page.locator('[data-part="overlay"]')).toBeVisible();
    await page.locator('[data-part="overlay"]').click({ position: { x: 5, y: 5 } });
    await expect(page.locator('[data-part="overlay"]')).toBeHidden();
  });

  test('closeOnOverlayClick=false keeps palette open on overlay click', async ({ page }) => {
    await setContent(
      page,
      `
      ${PALETTE_STYLE}
      <empty-tortilla-command-palette label="Command palette" default-open close-on-overlay-click="false">
        <empty-tortilla-command-palette-item value="a" label="Alpha"></empty-tortilla-command-palette-item>
      </empty-tortilla-command-palette>
    `,
    );
    await page.locator('[data-part="overlay"]').click({ position: { x: 5, y: 5 } });
    await expect(page.locator('[data-part="overlay"]')).toBeVisible();
  });

  test('keepOpen keeps palette open after selection', async ({ page }) => {
    await setContent(
      page,
      `
      ${PALETTE_STYLE}
      <empty-tortilla-command-palette label="Command palette" default-open keep-open>
        <empty-tortilla-command-palette-item value="a" label="Alpha"></empty-tortilla-command-palette-item>
      </empty-tortilla-command-palette>
    `,
    );
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-part="overlay"]')).toBeVisible();
  });

  // ── Events ───────────────────────────────────────────────────────────────────

  test('a dialog opened from inside the palette: its close keeps the palette open and reaches the page', async ({
    page,
  }) => {
    await setContent(
      page,
      `
      ${PALETTE_STYLE}
      <empty-tortilla-command-palette id="cp" label="Command palette" default-open>
        <empty-tortilla-command-palette-item value="new-file" label="New File"></empty-tortilla-command-palette-item>
        <div slot="empty">
          <empty-tortilla-dialog id="inner" heading="Create command"><p>Form</p></empty-tortilla-dialog>
        </div>
      </empty-tortilla-command-palette>
    `,
    );
    await expect(page.locator('[data-part="input"]')).toBeFocused();
    await page.evaluate(() => {
      (window as any).__closes = [];
      document.addEventListener('emptyTortillaDialogClose', (e) =>
        (window as any).__closes.push((e.target as Element).id),
      );
    });
    const ownCloses = await spyOnEvent(page, 'emptyTortillaCommandPaletteClose');
    const inner = page.locator('#inner');
    await inner.evaluate((el: any) => (el.open = true));
    await expect(inner.locator('[data-part="panel"]')).toBeAttached();
    await expect.poll(() => inner.evaluate((el: any) => el.open)).toBe(true);
    await inner.evaluate((el: any) => (el.open = false));
    // negative check: the nested dialog's close did not close the palette
    await page.waitForTimeout(100);
    // The nested dialog shares the composed dialog's event names; only the composed one's own
    // close closes the palette, and the nested one's still reaches the page.
    expect(await page.locator('#cp').evaluate((el: any) => el.open)).toBe(true);
    expect(await page.evaluate(() => (window as any).__closes)).toEqual(['inner']);
    expect(await ownCloses()).toEqual([]);
  });

  test('emits emptyTortillaCommandPaletteOpen on trigger click', async ({ page }) => {
    await setContent(page, BASIC);
    const getEvents = await spyOnEvent(page, 'emptyTortillaCommandPaletteOpen');
    await page.locator('[data-testid="trigger"]').click();
    await page.locator('[data-part="overlay"]:not([hidden])').waitFor({ state: 'attached' });
    const events = await getEvents();
    expect(events).toHaveLength(1);
  });

  test('emits emptyTortillaCommandPaletteClose on Escape', async ({ page }) => {
    await setContent(page, BASIC);
    await page.locator('[data-testid="trigger"]').click();
    await expect(page.locator('[data-part="input"]')).toBeFocused();
    const getEvents = await spyOnEvent(page, 'emptyTortillaCommandPaletteClose');
    await page.keyboard.press('Escape');
    await page.locator('[data-part="overlay"][hidden]').waitFor({ state: 'attached' });
    const events = await getEvents();
    expect(events).toHaveLength(1);
  });

  test('emits emptyTortillaCommandPaletteSearch on keystroke', async ({ page }) => {
    await setContent(page, BASIC);
    await page.locator('[data-testid="trigger"]').click();
    await expect(page.locator('[data-part="input"]')).toBeFocused();
    const getEvents = await spyOnEvent(page, 'emptyTortillaCommandPaletteSearch');
    await page.keyboard.type('fi');
    const events = await getEvents();
    expect(events.length).toBeGreaterThanOrEqual(1);
    expect(events[events.length - 1]).toEqual({ value: 'fi' });
  });

  test('emits emptyTortillaCommandPaletteSelect with correct detail on Enter', async ({ page }) => {
    await setContent(page, BASIC);
    await page.locator('[data-testid="trigger"]').click();
    await expect(page.locator('[data-part="input"]')).toBeFocused();
    const getEvents = await spyOnEvent(page, 'emptyTortillaCommandPaletteSelect');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    const events = await getEvents();
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({ value: 'new-file', label: 'New File' });
  });

  test('emits emptyTortillaCommandPaletteHighlight on ArrowDown', async ({ page }) => {
    await setContent(page, BASIC);
    await page.locator('[data-testid="trigger"]').click();
    await expect(page.locator('[data-part="input"]')).toBeFocused();
    const getEvents = await spyOnEvent(page, 'emptyTortillaCommandPaletteHighlight');
    await page.keyboard.press('ArrowDown');
    const events = await getEvents();
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({ value: 'new-file', label: 'New File' });
  });

  // ── Focus ─────────────────────────────────────────────────────────────────────

  test('input is focused when palette opens', async ({ page }) => {
    await setContent(page, BASIC);
    await page.locator('[data-testid="trigger"]').click();
    await expect(page.locator('[data-part="input"]')).toBeFocused();
  });

  test('focus returns to trigger after closing via Escape', async ({ page }) => {
    await setContent(page, BASIC);
    await page.locator('[data-testid="trigger"]').click();
    // Open first: the click opens it with the next render, and an Escape sent before that
    // finds nothing open to close.
    await expect(page.locator('[data-part="input"]')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-testid="trigger"]')).toBeFocused();
  });

  test('Tab stays inside the palette after a query is typed', async ({ page }) => {
    await setContent(page, `${BASIC}<button id="after">After</button>`);
    await page.locator('[data-testid="trigger"]').click();
    await expect(page.locator('[data-part="input"]')).toBeFocused();
    await page.keyboard.type('fi');
    await expect(page.locator('[data-part="clear-button"]')).toBeVisible();
    await page.keyboard.press('Tab');
    await expect(page.locator('[data-part="input"]')).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(page.locator('[data-part="input"]')).toBeFocused();
  });

  test('opened with show() and no trigger: Escape returns focus to the previously focused field', async ({
    page,
  }) => {
    await setContent(
      page,
      `${PALETTE_STYLE}<input id="field" aria-label="Field" />
      <empty-tortilla-command-palette label="Command palette">
        <empty-tortilla-command-palette-item value="a" label="Alpha"></empty-tortilla-command-palette-item>
      </empty-tortilla-command-palette>`,
    );
    await page.locator('#field').focus();
    await page.locator('empty-tortilla-command-palette').evaluate((el: any) => el.show());
    await expect(page.locator('[data-part="input"]')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-part="overlay"]')).toBeHidden();
    await expect(page.locator('#field')).toBeFocused();
  });

  test('opened with show() and no trigger: selecting an item returns focus too', async ({
    page,
  }) => {
    await setContent(
      page,
      `${PALETTE_STYLE}<input id="field" aria-label="Field" />
      <empty-tortilla-command-palette label="Command palette">
        <empty-tortilla-command-palette-item value="a" label="Alpha"></empty-tortilla-command-palette-item>
      </empty-tortilla-command-palette>`,
    );
    await page.locator('#field').focus();
    await page.locator('empty-tortilla-command-palette').evaluate((el: any) => el.show());
    await expect(page.locator('[data-part="input"]')).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-part="overlay"]')).toBeHidden();
    await expect(page.locator('#field')).toBeFocused();
  });

  // ── Loading ──────────────────────────────────────────────────────────────────

  test('loading=true shows loading part', async ({ page }) => {
    await setContent(
      page,
      `
      ${PALETTE_STYLE}
      <empty-tortilla-command-palette label="Command palette" loading default-open></empty-tortilla-command-palette>
    `,
    );
    await expect(page.locator('[data-part="loading"]')).toBeVisible();
  });

  test('loading=true sets aria-busy="true" on list', async ({ page }) => {
    await setContent(
      page,
      `
      ${PALETTE_STYLE}
      <empty-tortilla-command-palette label="Command palette" loading default-open></empty-tortilla-command-palette>
    `,
    );
    await expect(page.locator('[role="listbox"]')).toHaveAttribute('aria-busy', 'true');
  });

  // ── Groups ────────────────────────────────────────────────────────────────────

  test('groups render section headings', async ({ page }) => {
    await setContent(page, GROUPED);
    await page.locator('[data-testid="trigger"]').click();
    await expect(page.locator('[data-part="group"]')).toHaveCount(2);
    await expect(page.locator('[data-part="group"]').first()).toContainText('Files');
    await expect(page.locator('[data-part="group"]').nth(1)).toContainText('Navigation');
  });

  test('items within groups render correctly', async ({ page }) => {
    await setContent(page, GROUPED);
    await page.locator('[data-testid="trigger"]').click();
    await expect(page.locator('[data-part="option"]')).toHaveCount(4);
  });

  // ── Clear button ──────────────────────────────────────────────────────────────

  test('clear button appears when input has text', async ({ page }) => {
    await setContent(page, BASIC);
    await page.locator('[data-testid="trigger"]').click();
    await expect(page.locator('[data-part="input"]')).toBeFocused();
    await expect(page.locator('[data-part="clear-button"]')).toBeHidden();
    await page.keyboard.type('fi');
    await expect(page.locator('[data-part="clear-button"]')).toBeVisible();
  });

  test('clicking clear button clears input and keeps palette open', async ({ page }) => {
    await setContent(page, BASIC);
    await page.locator('[data-testid="trigger"]').click();
    await expect(page.locator('[data-part="input"]')).toBeFocused();
    await page.keyboard.type('fi');
    await page.locator('[data-part="clear-button"]').click();
    await expect(page.locator('[data-part="input"]')).toHaveValue('');
    await expect(page.locator('[data-part="overlay"]')).toBeVisible();
  });

  // ── Accessibility ─────────────────────────────────────────────────────────────

  test('axe audit passes — closed', async ({ page }) => {
    await setContent(page, BASIC);
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — open', async ({ page }) => {
    await setContent(page, BASIC);
    await page.locator('[data-testid="trigger"]').click();
    await expect(page.locator('[data-part="overlay"]')).toBeVisible();
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — with groups', async ({ page }) => {
    await setContent(page, GROUPED);
    await page.locator('[data-testid="trigger"]').click();
    await expect(page.locator('[data-part="overlay"]')).toBeVisible();
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  // ── Visual snapshots ──────────────────────────────────────────────────────────

  test('visual: command-palette-closed', async ({ page }) => {
    await setContent(page, BASIC);
    await expect(page).toHaveScreenshot('command-palette-closed.png');
  });

  test('visual: command-palette-open', async ({ page }) => {
    await setContent(page, BASIC);
    await page.locator('[data-testid="trigger"]').click();
    await expect(page.locator('[data-part="overlay"]')).toBeVisible();
    await expect(page).toHaveScreenshot('command-palette-open.png');
  });

  test('visual: command-palette-filtered', async ({ page }) => {
    await setContent(page, BASIC);
    await page.locator('[data-testid="trigger"]').click();
    await expect(page.locator('[data-part="input"]')).toBeFocused();
    await page.keyboard.type('new');
    await expect(page.locator('[data-part="option"]')).toHaveCount(1);
    await expect(page).toHaveScreenshot('command-palette-filtered.png');
  });

  test('visual: command-palette-empty-state', async ({ page }) => {
    await setContent(page, BASIC);
    await page.locator('[data-testid="trigger"]').click();
    await expect(page.locator('[data-part="input"]')).toBeFocused();
    await page.keyboard.type('xyz-no-match');
    await expect(page.locator('[data-part="empty"]')).toBeVisible();
    await expect(page).toHaveScreenshot('command-palette-empty-state.png');
  });

  test('visual: command-palette-active', async ({ page }) => {
    await setContent(page, BASIC);
    await page.locator('[data-testid="trigger"]').click();
    await expect(page.locator('[data-part="input"]')).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(page.locator('[data-part="option"][data-state="active"]')).toHaveCount(1);
    await expect(page).toHaveScreenshot('command-palette-active.png');
  });

  test('visual: command-palette-loading', async ({ page }) => {
    await setContent(
      page,
      `
      ${PALETTE_STYLE}
      <empty-tortilla-command-palette label="Command palette" loading default-open></empty-tortilla-command-palette>
    `,
    );
    await expect(page).toHaveScreenshot('command-palette-loading.png');
  });

  test('visual: command-palette-grouped', async ({ page }) => {
    await setContent(page, GROUPED);
    await page.locator('[data-testid="trigger"]').click();
    await expect(page.locator('[data-part="overlay"]')).toBeVisible();
    await expect(page).toHaveScreenshot('command-palette-grouped.png');
  });
});

test.describe('empty-tortilla-command-palette late items and DOM moves', () => {
  const OPTIONS = '[data-part="option"] [data-part="item-label"]';
  const append = (labels: string[], into = 'empty-tortilla-command-palette') =>
    `(() => {
      const host = document.querySelector(${JSON.stringify(into)});
      for (const l of ${JSON.stringify(labels)}) {
        const it = document.createElement('empty-tortilla-command-palette-item');
        it.setAttribute('value', l.toLowerCase());
        it.setAttribute('label', l);
        host.appendChild(it);
      }
    })()`;

  test('items replaced in one tick keep their order (filter-mode none)', async ({ page }) => {
    await setContent(
      page,
      BASIC.replace('label="Command palette"', 'label="Command palette" filter-mode="none"'),
    );
    await page.evaluate(() =>
      document.querySelectorAll('empty-tortilla-command-palette-item').forEach((i) => i.remove()),
    );
    await page.evaluate(append(['Alpha', 'Beta', 'Gamma', 'Delta', 'Epsilon']));
    await page.locator('[data-testid="trigger"]').click();
    await expect(page.locator(OPTIONS)).toHaveText(['Alpha', 'Beta', 'Gamma', 'Delta', 'Epsilon']);
  });

  test('items appended to a group keep their order', async ({ page }) => {
    await setContent(
      page,
      `${PALETTE_STYLE}
      <empty-tortilla-command-palette label="Command palette">
        <button slot="trigger" data-testid="trigger">Open palette</button>
        <empty-tortilla-command-palette-group label="Files">
          <empty-tortilla-command-palette-item value="alpha" label="Alpha"></empty-tortilla-command-palette-item>
          <empty-tortilla-command-palette-item value="beta" label="Beta"></empty-tortilla-command-palette-item>
        </empty-tortilla-command-palette-group>
      </empty-tortilla-command-palette>`,
    );
    await page.evaluate(append(['Gamma', 'Delta'], 'empty-tortilla-command-palette-group'));
    await page.locator('[data-testid="trigger"]').click();
    await expect(page.locator(OPTIONS)).toHaveText(['Alpha', 'Beta', 'Gamma', 'Delta']);
  });

  test('discovers items added after the palette is moved in the DOM', async ({ page }) => {
    await setContent(page, BASIC);
    await moveElement(page, 'empty-tortilla-command-palette');
    await page.evaluate(append(['Zebra']));
    await page.locator('[data-testid="trigger"]').click();
    await expect(page.locator(OPTIONS).last()).toHaveText('Zebra');
    // The composed dialog's backdrop still dismisses after the move.
    await page.locator('[data-part="overlay"]').click({ position: { x: 5, y: 5 } });
    await expect(page.locator('[data-part="overlay"]')).toBeHidden();
  });
});

test.describe('empty-tortilla-command-palette item data set as properties', () => {
  const LIST = '[data-part="option"]';

  test('property updates on an item reach the list (framework wrappers set properties)', async ({
    page,
  }) => {
    await setContent(page, BASIC);
    await page.locator('[data-testid="trigger"]').click();
    await expect(page.locator(LIST).first()).toContainText('New File');
    await page.evaluate(() => {
      const item = document.querySelector(
        'empty-tortilla-command-palette-item[value="new-file"]',
      ) as HTMLElement & { label: string; disabled: boolean };
      item.label = 'Open folder';
      item.disabled = true;
    });
    const first = page.locator(LIST).first();
    await expect(first).toContainText('Open folder');
    await expect(first).toHaveAttribute('aria-disabled', 'true');
  });

  test('a recentValues change re-sorts the list and marks the row recent', async ({ page }) => {
    await setContent(page, BASIC);
    await page.locator('[data-testid="trigger"]').click();
    await expect(page.locator(LIST).first()).toContainText('New File');
    await page.evaluate(() => {
      (
        document.querySelector('empty-tortilla-command-palette') as HTMLElement & {
          recentValues: string;
        }
      ).recentValues = 'open-file';
    });
    await expect(page.locator(LIST).first()).toContainText('Open File');
    await expect(page.locator(LIST).first()).toHaveAttribute('data-state', 'recent');
  });

  test('the label fallback leaves the shortcut slot out', async ({ page }) => {
    await setContent(
      page,
      `${PALETTE_STYLE}
      <empty-tortilla-command-palette label="Command palette">
        <button slot="trigger" data-testid="trigger">Open palette</button>
        <empty-tortilla-command-palette-item value="new">New file<kbd slot="shortcut">Ctrl+N</kbd></empty-tortilla-command-palette-item>
      </empty-tortilla-command-palette>`,
    );
    await page.locator('[data-testid="trigger"]').click();
    await expect(page.locator('[data-part="item-label"]')).toHaveText('New file');
    await expect(page.locator('[data-part="item-shortcut"]')).toHaveText('Ctrl+N');
  });

  test('bodyClass makes the body a flex column: the list scrolls inside it, the search stays put', async ({
    page,
  }) => {
    const items = Array.from(
      { length: 30 },
      (_, i) =>
        `<empty-tortilla-command-palette-item value="c${i}" label="Command ${i}"></empty-tortilla-command-palette-item>`,
    ).join('');
    await setContent(
      page,
      `${PALETTE_STYLE}
      <style>
        /* The utilities a Tailwind consumer would pass, spelled out (no Tailwind here). */
        [data-part="panel"] { height: 300px; }
        .flex { display: flex; } .flex-col { flex-direction: column; }
        .flex-1 { flex: 1 1 0%; } .min-h-0 { min-height: 0; }
        /* The list is a flex item of the body, and the region that scrolls. */
        [data-part="body"] > [data-part="list"] { display: block; flex: 1 1 0%; min-height: 0; overflow-y: auto; }
        [data-part="list"] [role="listbox"] { overflow-y: visible; }
      </style>
      <empty-tortilla-command-palette label="Command palette" body-class="flex min-h-0 flex-1 flex-col">
        <button slot="trigger" data-testid="trigger">Open palette</button>
        ${items}
      </empty-tortilla-command-palette>`,
    );
    await page.locator('[data-testid="trigger"]').click();
    await expect(page.locator('[data-part="input"]')).toBeFocused();
    const box = (sel: string) => page.locator(sel).first().boundingBox();
    const panel = (await box('[data-part="panel"]'))!;
    const body = (await box('[data-part="body"]'))!;
    const list = page.locator('[data-part="list"]');
    // The body fills the fixed-height panel and the list ends inside it, overflowing by scroll.
    expect(Math.round(body.height)).toBe(Math.round(panel.height));
    const listBox = (await list.boundingBox())!;
    expect(Math.round(listBox.y + listBox.height)).toBeLessThanOrEqual(
      Math.round(panel.y + panel.height),
    );
    expect(await list.evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(true);
    const inputTop = (await box('[data-part="input-wrapper"]'))!.y;
    await list.evaluate((el) => (el.scrollTop = el.scrollHeight));
    expect(await list.evaluate((el) => el.scrollTop > 0)).toBe(true);
    // Only the list scrolled: the search is where it was.
    expect((await box('[data-part="input-wrapper"]'))!.y).toBe(inputTop);
  });

  test('a shortcut shows in its row: the copy carries no hidden attribute', async ({ page }) => {
    await setContent(
      page,
      `${PALETTE_STYLE}
      <empty-tortilla-command-palette label="Command palette">
        <button slot="trigger" data-testid="trigger">Open palette</button>
        <empty-tortilla-command-palette-item value="new">New file<kbd slot="shortcut">Ctrl+N</kbd></empty-tortilla-command-palette-item>
      </empty-tortilla-command-palette>`,
    );
    await page.locator('[data-testid="trigger"]').click();
    const kbd = page.locator('[data-part="item-shortcut"] kbd');
    await expect(kbd).toBeVisible();
    await expect(kbd).not.toHaveAttribute('hidden');
  });

  test('a row is named by its label and described by its description and shortcut; typing says the count', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-command-palette label="Command palette">
        <button slot="trigger" data-testid="trigger">Open palette</button>
        <empty-tortilla-command-palette-item value="new" description="An empty document">New file<kbd slot="shortcut">Ctrl+N</kbd></empty-tortilla-command-palette-item>
        <empty-tortilla-command-palette-item value="open">Open file</empty-tortilla-command-palette-item>
        <empty-tortilla-command-palette-item value="save">Save</empty-tortilla-command-palette-item>
      </empty-tortilla-command-palette>`,
    );
    await page.locator('[data-testid="trigger"]').click();
    const row = page.locator('[data-part="option"]').first();
    await expect(row).toHaveAccessibleName('New file');
    await expect(row).toHaveAccessibleDescription('An empty document Ctrl+N');
    await page.locator('[data-part="input"]').pressSequentially('file', { delay: 30 });
    await expect(page.locator('[data-part="option"]')).toHaveCount(2);
    await expect(page.locator('[data-part="announcer"] [data-lane="polite"] > div')).toHaveText([
      '2 results',
    ]);
  });

  test('show() during the exit animation keeps the palette open', async ({ page }) => {
    await setContent(
      page,
      `<style>
        @keyframes out { from { opacity: 1; } to { opacity: 0; } }
        [data-part="panel"][data-state="closing"] { animation: out 300ms linear; }
      </style>
      <empty-tortilla-command-palette default-open>
        <empty-tortilla-command-palette-item value="a" label="Alpha"></empty-tortilla-command-palette-item>
      </empty-tortilla-command-palette>`,
    );
    await expect(page.locator('[data-part="input"]')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-part="panel"]')).toHaveAttribute('data-state', 'closing');
    await page.locator('empty-tortilla-command-palette').evaluate((e: any) => e.show());
    // waits out the 300 ms close animation and the 500 ms close cap: the reopen holds
    await page.evaluate(() => new Promise((r) => setTimeout(r, 600)));
    await expect(page.locator('[data-part="overlay"]')).toBeVisible();
    expect(await page.locator('empty-tortilla-command-palette').evaluate((e: any) => e.open)).toBe(
      true,
    );
  });

  test('groups are named groups of options, and a closing selection is announced after it closes', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-command-palette default-open disable-animations>
         <empty-tortilla-command-palette-group label="Files">
           <empty-tortilla-command-palette-item value="open-file" label="Open"></empty-tortilla-command-palette-item>
         </empty-tortilla-command-palette-group>
         <empty-tortilla-command-palette-group label="Projects">
           <empty-tortilla-command-palette-item value="open-project" label="Open"></empty-tortilla-command-palette-item>
         </empty-tortilla-command-palette-group>
       </empty-tortilla-command-palette>`,
    );
    await expect(page.getByRole('group', { name: 'Files' }).getByRole('option')).toHaveText('Open');
    await expect(page.getByRole('group', { name: 'Projects' }).getByRole('option')).toHaveText(
      'Open',
    );
    // When the palette closed, and when its message was written.
    await page.evaluate(() => {
      const w = window as any;
      w.__closedAt = 0;
      w.__saidAt = [];
      document.addEventListener('emptyTortillaCommandPaletteClose', () => {
        w.__closedAt = performance.now();
      });
      const region = document.querySelector('[data-part="close-announcer"]')!;
      new MutationObserver(() => w.__saidAt.push(performance.now())).observe(region, {
        subtree: true,
        childList: true,
      });
    });
    await page.locator('[data-part="input"]').press('ArrowDown');
    await page.locator('[data-part="input"]').press('Enter');
    await expect(page.locator('[data-part="overlay"]')).toBeHidden();
    // One entry in the polite lane of the announcer outside the panel…
    await expect(
      page.locator('[data-part="close-announcer"] [data-lane="polite"] > div'),
    ).toHaveText(['Open selected']);
    // …written once the close's own presentation has begun, not in the moment of it.
    const { closedAt, saidAt } = await page.evaluate(() => ({
      closedAt: (window as any).__closedAt as number,
      saidAt: (window as any).__saidAt as number[],
    }));
    expect(closedAt).toBeGreaterThan(0);
    expect(saidAt[0] - closedAt).toBeGreaterThanOrEqual(350);
  });
});

test.describe('empty-tortilla-command-palette opening shortcut', () => {
  const PALETTE = (attrs = '') => `${PALETTE_STYLE}
    <input id="field" aria-label="Field" />
    <empty-tortilla-command-palette label="Command palette" ${attrs}>
      <empty-tortilla-command-palette-item value="a" label="Alpha"></empty-tortilla-command-palette-item>
    </empty-tortilla-command-palette>`;
  const overlay = '[data-part="overlay"]';

  test('Alt+K opens it by default, from the page and from a field; Escape returns focus there', async ({
    page,
  }) => {
    await setContent(page, PALETTE());
    await expect(page.locator('empty-tortilla-command-palette')).toHaveAttribute(
      'data-shortcut',
      'Alt+K',
    );
    await page.keyboard.press('Alt+k');
    await expect(page.locator(overlay)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator(overlay)).toBeHidden();
    // From a text field: it has a modifier, so it is the palette's, and the field gets no "k".
    await page.locator('#field').focus();
    await page.keyboard.press('Alt+k');
    await expect(page.locator('[data-part="input"]')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.locator('#field')).toBeFocused();
    await expect(page.locator('#field')).toHaveValue('');
  });

  test('a custom shortcut opens it, and the default no longer does', async ({ page }) => {
    await setContent(page, PALETTE('shortcut="mod+shift+k"'));
    await expect(page.locator('empty-tortilla-command-palette')).toHaveAttribute(
      'data-shortcut',
      'Ctrl+Shift+K',
    );
    await page.keyboard.press('Alt+k');
    await expect(page.locator(overlay)).toBeHidden();
    await page.keyboard.press('Control+Shift+K');
    await expect(page.locator(overlay)).toBeVisible();
  });

  test('shortcut="" turns it off', async ({ page }) => {
    await setContent(page, PALETTE('shortcut=""'));
    await expect(page.locator('empty-tortilla-command-palette')).not.toHaveAttribute(
      'data-shortcut',
    );
    await page.keyboard.press('Alt+k');
    await expect(page.locator(overlay)).toBeHidden();
  });

  test('a key without a modifier is left to a text field', async ({ page }) => {
    await setContent(page, PALETTE('shortcut="/"'));
    await page.locator('#field').focus();
    await page.keyboard.press('/');
    await expect(page.locator('#field')).toHaveValue('/');
    await expect(page.locator(overlay)).toBeHidden();
    await page.locator('#field').blur();
    await page.keyboard.press('/');
    await expect(page.locator(overlay)).toBeVisible();
  });

  test('pressed again while open it opens nothing more; two palettes open one', async ({
    page,
  }) => {
    await setContent(page, `${PALETTE()}${PALETTE()}`);
    const getOpens = await spyOnEvent(page, 'emptyTortillaCommandPaletteOpen');
    await page.keyboard.press('Alt+k');
    await expect(page.locator(overlay).first()).toBeVisible();
    await page.keyboard.press('Alt+k');
    await expect.poll(async () => (await getOpens()).length).toBe(1);
    await expect(page.locator(`${overlay}:not([hidden])`)).toHaveCount(1);
  });

  test('removed from the page it stops listening; moved, it listens again', async ({ page }) => {
    await setContent(page, PALETTE());
    const getOpens = await spyOnEvent(page, 'emptyTortillaCommandPaletteOpen');
    await page.evaluate(() => {
      const el = document.querySelector('empty-tortilla-command-palette')!;
      (window as any).__palette = el;
      el.remove();
    });
    await page.keyboard.press('Alt+k');
    await nextFrame(page);
    expect(await getOpens()).toHaveLength(0);
    expect(await page.evaluate(() => (window as any).__palette.open)).toBeFalsy();
    await page.evaluate(() => document.body.append((window as any).__palette));
    await moveElement(page, 'empty-tortilla-command-palette');
    await page.keyboard.press('Alt+k');
    await expect(page.locator(overlay)).toBeVisible();
  });
});

test.describe('empty-tortilla-command-palette — the first painted frame (2026-11-22)', () => {
  const ITEMS = `
    <empty-tortilla-command-palette-item value="new" label="New file"></empty-tortilla-command-palette-item>
    <empty-tortilla-command-palette-item value="open" label="Open file"></empty-tortilla-command-palette-item>`;

  /** The results and whether the search input has focus, once the panel shows. */
  const readPanel = () => {
    const panel = document.querySelector<HTMLElement>('#host [data-part="panel"]');
    if (!panel?.checkVisibility({ visibilityProperty: true, checkVisibilityCSS: true }))
      return null;
    const shown = (el: Element) =>
      el.checkVisibility({ visibilityProperty: true, checkVisibilityCSS: true });
    return {
      results: Array.from(panel.querySelectorAll('[role="option"]'))
        .filter(shown)
        .map((o) => o.textContent?.trim()),
      focused: document.activeElement === panel.querySelector('[data-part="input"]'),
    };
  };

  test('a palette that loads open inside an animation frame paints its results and focus at once', async ({
    page,
  }) => {
    const markup = `<empty-tortilla-command-palette default-open label="Commands">${ITEMS}</empty-tortilla-command-palette>`;
    // Loads the components' code first (the lazy build fetches it on first use).
    await setContent(page, `<div id="host">${markup}</div>`);
    // It used to paint "No results found" first, then the results, and focus two frames on.
    expect(statesOf(await paintedFrames(page, markup, readPanel))).toEqual([
      { results: ['New file', 'Open file'], focused: true },
    ]);
  });

  test('opened, the palette paints its first frame with focus in the search input', async ({
    page,
  }) => {
    await setContent(
      page,
      `<div id="host"><empty-tortilla-command-palette label="Commands">${ITEMS}</empty-tortilla-command-palette></div>`,
    );
    const painted = await paintedFrames(
      page,
      () => {
        (
          document.querySelector('empty-tortilla-command-palette') as HTMLElement & {
            open: boolean;
          }
        ).open = true;
      },
      readPanel,
    );
    // The dialog's trap moves focus in two frames after the panel shows.
    expect(statesOf(painted)).toEqual([{ results: ['New file', 'Open file'], focused: true }]);
  });
});
