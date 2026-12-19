import { test, expect, type Page } from '../e2e-fixtures';

/**
 * The library on a non-secure origin — a LAN dev server opened on a phone
 * (`http://192.168.x.x:port`), a plain-http intranet host. There `isSecureContext` is false and
 * `crypto.randomUUID` does not exist, so every generated id has to come from `utils/id.ts`'s
 * fallback. Before that util, the call threw: in a field initialiser it left the component
 * half-built (spoiler's trigger did nothing), in `componentWillLoad` it skipped the rest of the
 * hook (sidebar's `default-collapsed`), and where it did not throw it produced
 * `undefined-…` ids that every instance shared, so a second figure's `aria-describedby`
 * resolved to the first figure's description.
 *
 * `setContent` serves from localhost, which is a secure context, so this suite routes its own
 * page — and the bundle under it — from a LAN address instead.
 */
async function setInsecureContent(page: Page, baseURL: string, html: string): Promise<string[]> {
  // The bundle is fetched from the suite's own server (playwright.config baseURL, localhost);
  // the page and every request under it claim a LAN address on the same port.
  const LOCAL = new URL(baseURL).origin;
  const INSECURE = `http://192.168.1.50:${new URL(baseURL).port}`;
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`console: ${msg.text()}`);
  });

  const body = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Insecure origin</title>
  <script type="module" src="${INSECURE}/build/empty-tortilla.esm.js"></script>
</head>
<body>${html}</body>
</html>`;

  await page.route(`${INSECURE}/**`, async (route) => {
    const url = route.request().url();
    if (url === `${INSECURE}/`) return route.fulfill({ contentType: 'text/html', body });
    const response = await route.fetch({ url: url.replace(INSECURE, LOCAL) });
    return route.fulfill({ response });
  });
  await page.goto(`${INSECURE}/`, { waitUntil: 'networkidle' });

  // The same settle as `setContent`: every custom element defined, then hydrated.
  await page.evaluate(async () => {
    const tags = new Set(
      Array.from(document.body.querySelectorAll('*'))
        .filter((el) => el.tagName.includes('-') && el.tagName.toLowerCase() !== 'slot-fb')
        .map((el) => el.tagName.toLowerCase()),
    );
    await Promise.all([...tags].map((tag) => customElements.whenDefined(tag)));
    const els = Array.from(document.body.querySelectorAll('*')) as Array<
      Element & { componentOnReady?: () => Promise<unknown> }
    >;
    await Promise.all(els.filter((el) => el.componentOnReady).map((el) => el.componentOnReady!()));
    await new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));
  });
  return errors;
}

/** Every id on the page: none empty, none starting `undefined`, none shared. */
async function idProblems(page: Page) {
  return page.evaluate(() => {
    const ids = Array.from(document.querySelectorAll('[id]')).map((el) => el.id);
    const seen = new Set<string>();
    const dupes = ids.filter((id) => (seen.has(id) ? true : (seen.add(id), false)));
    return {
      empty: ids.filter((id) => id === '').length,
      undef: ids.filter((id) => id.startsWith('undefined')),
      dupes,
    };
  });
}

/**
 * For each element matching `selector`, the text of each element its `attr` references (by
 * id), or `null` for a reference that resolves to nothing.
 */
async function resolved(page: Page, selector: string, attr: string) {
  return page.locator(selector).evaluateAll(
    (els, a) =>
      els.map((el) =>
        (el.getAttribute(a) ?? '')
          .split(/\s+/)
          .filter(Boolean)
          .map((id) => document.getElementById(id)?.textContent?.trim() ?? null),
      ),
    attr,
  );
}

const MARKUP = `
<empty-tortilla-skip-nav></empty-tortilla-skip-nav>
<main>
  <h1>Insecure origin</h1>
  <empty-tortilla-figure id="fig-a" heading="Revenue" description="Revenue description">
    <svg viewBox="0 0 10 10" width="10" height="10"><rect width="5" height="5"></rect></svg>
  </empty-tortilla-figure>
  <empty-tortilla-figure id="fig-b" heading="Costs" description="Costs description">
    <svg viewBox="0 0 10 10" width="10" height="10"><rect width="5" height="5"></rect></svg>
  </empty-tortilla-figure>

  <empty-tortilla-popover id="pop">
    <button slot="trigger" id="pop-btn">Info</button>
    <p>Popover panel</p>
  </empty-tortilla-popover>

  <empty-tortilla-dialog id="dlg" heading="My Dialog">
    <p>Dialog content</p>
  </empty-tortilla-dialog>

  <empty-tortilla-toast-provider id="toasts"></empty-tortilla-toast-provider>

  <empty-tortilla-calendar id="cal" focused-date="2024-06-15"></empty-tortilla-calendar>
  <empty-tortilla-date-picker label="Start" value="2026-03-16"></empty-tortilla-date-picker>
  <empty-tortilla-date-picker label="End" value="2026-03-20"></empty-tortilla-date-picker>

  <empty-tortilla-sidebar id="sb" aria-label="Main navigation" default-collapsed>
    <nav aria-label="Main"><a href="#a">Home</a></nav>
  </empty-tortilla-sidebar>

  <empty-tortilla-spoiler id="sp"><p>The butler did it.</p></empty-tortilla-spoiler>
</main>`;

test.describe('components on a non-secure origin @mobile', () => {
  test('ids are generated without crypto.randomUUID, unique, and every reference resolves', async ({
    page,
    baseURL,
  }) => {
    const errors = await setInsecureContent(page, baseURL!, MARKUP);

    // The premise: this really is the context where randomUUID is missing.
    expect
      .soft(
        await page.evaluate(() => ({
          secure: window.isSecureContext,
          randomUUID: typeof (crypto as { randomUUID?: unknown }).randomUUID,
        })),
      )
      .toEqual({ secure: false, randomUUID: 'undefined' });

    // figure ×2 — each graphic's description is its own, not the first figure's.
    expect
      .soft(
        await resolved(
          page,
          '[data-empty-tortilla-component-name="figure"] > [data-part="content"]',
          'aria-describedby',
        ),
      )
      .toEqual([['Revenue description'], ['Costs description']]);

    // popover — the trigger controls this popover's panel.
    expect
      .soft(
        await page.locator('#pop-btn').evaluate((el) => {
          const panel = document.getElementById(el.getAttribute('aria-controls') ?? '');
          return !!panel && panel.closest('empty-tortilla-popover')?.id === 'pop';
        }),
      )
      .toBe(true);
    await page.locator('#pop-btn').click();
    await expect.soft(page.locator('#pop [data-part="panel"]')).toBeVisible();

    // dialog — opened, named by its own title.
    await page
      .locator('#dlg')
      .evaluate((el) => (el as HTMLElement & { show(): Promise<void> }).show());
    await expect.soft(page.locator('#dlg [role="dialog"], #dlg dialog').first()).toBeVisible();
    expect
      .soft(await resolved(page, '#dlg [aria-labelledby]', 'aria-labelledby'))
      .toEqual([['My Dialog']]);
    await page
      .locator('#dlg')
      .evaluate((el) => (el as HTMLElement & { hide(): Promise<void> }).hide());

    // toast — add() resolves with an id and the toast shows.
    const toastId = await page
      .locator('#toasts')
      .evaluate((el) =>
        (el as HTMLElement & { add(o: object): Promise<string> })
          .add({ heading: 'Saved', duration: 0 })
          .catch((e: Error) => `threw: ${e.message}`),
      );
    expect.soft(toastId).toMatch(/^[0-9a-f-]{36}$/);
    await expect.soft(page.locator('empty-tortilla-toast')).toHaveCount(1);

    // calendar — the grid renders.
    await expect.soft(page.locator('#cal [role="grid"]')).toHaveCount(1);
    await expect.soft(page.locator('#cal [data-part="day-button"]')).toHaveCount(42);

    // date-picker ×2 — each trigger has its own id and is labelled by its own label.
    expect
      .soft(
        await page
          .locator('empty-tortilla-date-picker input[data-part="trigger"]')
          .evaluateAll((els) =>
            els.map((el) =>
              Array.from((el as HTMLInputElement).labels ?? []).map((l) => l.textContent?.trim()),
            ),
          ),
      )
      .toEqual([['Start'], ['End']]);

    // sidebar — default-collapsed applied; the toggle controls the content wrapper.
    await expect
      .soft(page.locator('#sb aside, #sb [data-empty-tortilla-component-name="sidebar"]').first())
      .toHaveAttribute('data-state', 'collapsed');
    expect
      .soft(
        await page.locator('#sb [data-part="toggle"]').evaluate((el) => {
          const target = document.getElementById(el.getAttribute('aria-controls') ?? '');
          return target?.getAttribute('data-part') ?? null;
        }),
      )
      .toBe('content');

    // spoiler — the trigger works and controls the content.
    expect
      .soft(await resolved(page, '#sp [data-part="trigger"]', 'aria-controls'))
      .toEqual([['The butler did it.']]);
    await page.locator('#sp [data-part="trigger"]').click();
    await expect
      .soft(page.locator('#sp [data-part="content"]'))
      .toHaveAttribute('data-state', 'revealed');

    // skip-nav — default target `main` (no id of its own) gets one, and the link lands there.
    await page.locator('empty-tortilla-skip-nav a').focus();
    await page.keyboard.press('Enter');
    await expect.soft(page.locator('main')).toBeFocused();
    expect
      .soft(await page.locator('main').getAttribute('id'))
      .toMatch(/^empty-tortilla-skip-target-[0-9a-f]{8}$/);

    expect.soft(await idProblems(page)).toEqual({ empty: 0, undef: [], dupes: [] });
    expect.soft(errors).toEqual([]);
  });

  test('composed overlays, menus and form labels wire up on the same origin', async ({
    page,
    baseURL,
  }) => {
    // avatar-group composes a dialog and a popover, breadcrumb composes a popover; before the
    // util both popover triggers pointed at one shared `undefined-panel`.
    const errors = await setInsecureContent(
      page,
      baseURL!,
      `<style>
        #outside { position: fixed; bottom: 8px; right: 8px; }
      </style>
      <empty-tortilla-dropdown-menu id="menu" label="Options">
        <empty-tortilla-menu-item value="edit">Edit</empty-tortilla-menu-item>
        <empty-tortilla-menu-item value="delete">Delete</empty-tortilla-menu-item>
      </empty-tortilla-dropdown-menu>

      <empty-tortilla-avatar-group id="ag-dialog" max="1" overflow-action="dialog">
        <empty-tortilla-avatar name="Ada Lovelace"></empty-tortilla-avatar>
        <empty-tortilla-avatar name="Grace Hopper"></empty-tortilla-avatar>
        <empty-tortilla-avatar name="Katherine Johnson"></empty-tortilla-avatar>
      </empty-tortilla-avatar-group>
      <empty-tortilla-avatar-group id="ag-popover" max="1" overflow-action="popover">
        <empty-tortilla-avatar name="Ada Lovelace"></empty-tortilla-avatar>
        <empty-tortilla-avatar name="Grace Hopper"></empty-tortilla-avatar>
      </empty-tortilla-avatar-group>
      <empty-tortilla-breadcrumb id="bc" max-visible="2">
        <empty-tortilla-breadcrumb-item href="/">Home</empty-tortilla-breadcrumb-item>
        <empty-tortilla-breadcrumb-item href="/products">Products</empty-tortilla-breadcrumb-item>
        <empty-tortilla-breadcrumb-item href="/products/widgets">Widgets</empty-tortilla-breadcrumb-item>
        <empty-tortilla-breadcrumb-item current>Super Widget</empty-tortilla-breadcrumb-item>
      </empty-tortilla-breadcrumb>

      <empty-tortilla-text-field label="First name"></empty-tortilla-text-field>
      <empty-tortilla-text-field label="Last name"></empty-tortilla-text-field>
      <empty-tortilla-checkbox label="Accept terms"></empty-tortilla-checkbox>
      <empty-tortilla-checkbox label="Subscribe"></empty-tortilla-checkbox>
      <button id="outside">outside</button>`,
    );

    // Before anything opens: no empty, `undefined-…` or shared ids among the composed parts.
    expect.soft(await idProblems(page)).toEqual({ empty: 0, undef: [], dupes: [] });

    // dropdown-menu — opens, and the trigger controls the panel holding this menu.
    const menuTrigger = page.locator('#menu [data-part="trigger-button"]');
    await menuTrigger.click();
    await expect.soft(page.locator('#menu [role="menu"]')).toBeVisible();
    expect
      .soft(
        await menuTrigger.evaluate((el) => {
          const panel = document.getElementById(el.getAttribute('aria-controls') ?? '');
          return !!panel?.querySelector('[role="menu"]') && panel.closest('#menu') !== null;
        }),
      )
      .toBe(true);
    await page.keyboard.press('Escape');

    // Each composed popover trigger controls the panel inside its own host.
    const controlsOwnPanel = (host: string) =>
      page.locator(`${host} [aria-controls]`).evaluateAll(
        (els, h) =>
          els.map((el) => {
            const target = document.getElementById(el.getAttribute('aria-controls') ?? '');
            return !!target && !!target.closest(h);
          }),
        host,
      );
    expect.soft(await controlsOwnPanel('#ag-popover')).toEqual([true]);
    expect.soft(await controlsOwnPanel('#bc')).toEqual([true]);

    // avatar-group dialog — opened from the overflow button, named by its own heading.
    await page.locator('#ag-dialog [data-part="overflow"]').click();
    const dialogPanel = page.locator('#ag-dialog empty-tortilla-dialog [data-part="panel"]');
    await expect.soft(dialogPanel).toBeVisible();
    expect
      .soft(await resolved(page, '#ag-dialog [aria-labelledby]', 'aria-labelledby'))
      .toEqual([['2 more']]);
    await page.keyboard.press('Escape');
    await expect.soft(dialogPanel).toBeHidden();

    // text-field and checkbox — every input is labelled by its own label.
    const labels = (selector: string) =>
      page
        .locator(selector)
        .evaluateAll((els) =>
          els.map((el) =>
            Array.from((el as HTMLInputElement).labels ?? []).map((l) => l.textContent?.trim()),
          ),
        );
    expect
      .soft(await labels('empty-tortilla-text-field input'))
      .toEqual([['First name'], ['Last name']]);
    expect
      .soft(await labels('empty-tortilla-checkbox input[type="checkbox"]'))
      .toEqual([['Accept terms'], ['Subscribe']]);

    expect.soft(errors).toEqual([]);
  });
});
