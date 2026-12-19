import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe } from '../../../e2e-utils';
import { paintedFrames, statesOf } from '../../../e2e-frames';

const BREADCRUMB_HTML = `
<empty-tortilla-breadcrumb>
  <empty-tortilla-breadcrumb-item href="/">Home</empty-tortilla-breadcrumb-item>
  <empty-tortilla-breadcrumb-item href="/products">Products</empty-tortilla-breadcrumb-item>
  <empty-tortilla-breadcrumb-item href="/products/widgets">Widgets</empty-tortilla-breadcrumb-item>
  <empty-tortilla-breadcrumb-item current>Super Widget</empty-tortilla-breadcrumb-item>
</empty-tortilla-breadcrumb>
`;

test.describe('empty-tortilla-breadcrumb', () => {
  test('renders nav with breadcrumb items', async ({ page }) => {
    await setContent(page, BREADCRUMB_HTML);
    await expect(
      page.locator('nav[data-empty-tortilla-component-name="breadcrumb"]'),
    ).toBeVisible();
    await expect(page.locator('[data-part="list"]')).toBeVisible();
    await expect(
      page.locator(
        'empty-tortilla-breadcrumb-item[data-empty-tortilla-component-name="breadcrumb-item"]',
      ),
    ).toHaveCount(4);
  });

  test('nav has aria-label="Breadcrumb"', async ({ page }) => {
    await setContent(page, BREADCRUMB_HTML);
    await expect(page.locator('nav')).toHaveAttribute('aria-label', 'Breadcrumb');
  });

  test('non-current items render as links', async ({ page }) => {
    await setContent(page, BREADCRUMB_HTML);
    await expect(page.locator('a[data-part="link"]')).toHaveCount(3);
  });

  test('current item has aria-current="page"', async ({ page }) => {
    await setContent(page, BREADCRUMB_HTML);
    await expect(page.locator('[aria-current="page"]')).toHaveCount(1);
    await expect(page.locator('[aria-current="page"]')).toContainText('Super Widget');
  });

  test('current item renders as span, not link', async ({ page }) => {
    await setContent(page, BREADCRUMB_HTML);
    const currentItem = page.locator('empty-tortilla-breadcrumb-item[current]');
    await expect(currentItem.locator('a')).toHaveCount(0);
    await expect(currentItem.locator('span[data-part="link"]')).toHaveCount(1);
  });

  test('first item has no separator', async ({ page }) => {
    await setContent(page, BREADCRUMB_HTML);
    const firstItem = page.locator('empty-tortilla-breadcrumb-item').first();
    await expect(firstItem.locator('[data-part="separator"]')).toHaveCount(0);
  });

  test('non-first items have separators', async ({ page }) => {
    await setContent(page, BREADCRUMB_HTML);
    await expect(page.locator('[data-part="separator"]')).toHaveCount(3);
  });

  test('separators are aria-hidden', async ({ page }) => {
    await setContent(page, BREADCRUMB_HTML);
    const separators = page.locator('[data-part="separator"]');
    const count = await separators.count();
    for (let i = 0; i < count; i++) {
      await expect(separators.nth(i)).toHaveAttribute('aria-hidden', 'true');
    }
  });

  test('links have correct href attributes', async ({ page }) => {
    await setContent(page, BREADCRUMB_HTML);
    const links = page.locator('a[data-part="link"]');
    await expect(links.nth(0)).toHaveAttribute('href', '/');
    await expect(links.nth(1)).toHaveAttribute('href', '/products');
    await expect(links.nth(2)).toHaveAttribute('href', '/products/widgets');
  });

  test('axe audit passes — default', async ({ page }) => {
    await setContent(page, BREADCRUMB_HTML);
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — custom separator', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-breadcrumb>
        <empty-tortilla-breadcrumb-item href="/">Home</empty-tortilla-breadcrumb-item>
        <empty-tortilla-breadcrumb-item current>Page</empty-tortilla-breadcrumb-item>
      </empty-tortilla-breadcrumb>`,
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('visual: breadcrumb-default', async ({ page }) => {
    await setContent(page, BREADCRUMB_HTML);
    await expect(page).toHaveScreenshot('breadcrumb-default.png');
  });

  test('visual: breadcrumb-custom-separator', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-breadcrumb>
        <empty-tortilla-breadcrumb-item href="/">Home</empty-tortilla-breadcrumb-item>
        <empty-tortilla-breadcrumb-item href="/products">Products</empty-tortilla-breadcrumb-item>
        <empty-tortilla-breadcrumb-item current>Widget</empty-tortilla-breadcrumb-item>
      </empty-tortilla-breadcrumb>`,
    );
    await expect(page).toHaveScreenshot('breadcrumb-custom-separator.png');
  });

  test('visual: breadcrumb-long-path', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-breadcrumb>
        <empty-tortilla-breadcrumb-item href="/">Home</empty-tortilla-breadcrumb-item>
        <empty-tortilla-breadcrumb-item href="/a">Level 1</empty-tortilla-breadcrumb-item>
        <empty-tortilla-breadcrumb-item href="/a/b">Level 2</empty-tortilla-breadcrumb-item>
        <empty-tortilla-breadcrumb-item href="/a/b/c">Level 3</empty-tortilla-breadcrumb-item>
        <empty-tortilla-breadcrumb-item href="/a/b/c/d">Level 4</empty-tortilla-breadcrumb-item>
        <empty-tortilla-breadcrumb-item current>Current Page</empty-tortilla-breadcrumb-item>
      </empty-tortilla-breadcrumb>`,
    );
    await expect(page).toHaveScreenshot('breadcrumb-long-path.png');
  });
});

test.describe('empty-tortilla-breadcrumb item classes', () => {
  test('the first crumb is visible and the first Tab stop (its host keeps `hydrated`)', async ({
    page,
  }) => {
    await setContent(page, `<button id="before">before</button>${BREADCRUMB_HTML}`);
    const first = page.locator('empty-tortilla-breadcrumb-item').first();
    await expect(first).toHaveClass(/\bhydrated\b/);
    await expect(first.locator('a')).toBeVisible();
    await page.locator('#before').focus();
    await page.keyboard.press('Tab');
    await expect(first.locator('a')).toBeFocused();
    // A later re-render of an item (an href change) keeps it too.
    await page
      .locator('empty-tortilla-breadcrumb-item')
      .nth(1)
      .evaluate((el: any) => (el.href = '/catalogue'));
    await expect(page.locator('empty-tortilla-breadcrumb-item').nth(1)).toHaveClass(/\bhydrated\b/);
    await expect(page.locator('a[href="/catalogue"]')).toBeVisible();
  });

  test('an SVG slotted straight into the separator is hidden on the first crumb only', async ({
    page,
  }) => {
    const chevron =
      '<svg slot="separator" class="chev" width="12" height="12" viewBox="0 0 12 12"><path d="M4 2l4 4-4 4"/></svg>';
    await setContent(
      page,
      `<style>[data-part="separator"] { display: inline-flex; }</style>
       <empty-tortilla-breadcrumb>
         <empty-tortilla-breadcrumb-item id="home" href="/">${chevron}Home</empty-tortilla-breadcrumb-item>
         <empty-tortilla-breadcrumb-item id="docs" href="/docs">${chevron}Docs</empty-tortilla-breadcrumb-item>
         <empty-tortilla-breadcrumb-item current>${chevron}Here</empty-tortilla-breadcrumb-item>
       </empty-tortilla-breadcrumb>`,
    );
    await expect(page.locator('#home svg.chev')).toBeHidden();
    await expect(page.locator('#docs svg.chev')).toBeVisible();
    // A crumb put in front makes Home a middle crumb: its chevron shows.
    await page.locator('#home').evaluate((home) => {
      const root = document.createElement('empty-tortilla-breadcrumb-item');
      root.setAttribute('href', '/root');
      root.textContent = 'Root';
      home.before(root);
    });
    await expect(page.locator('#home svg.chev')).toBeVisible();
  });

  test('a consumer class on the item survives, and outerClass tokens come and go', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-breadcrumb>
         <empty-tortilla-breadcrumb-item id="i" class="keep" outer-class="a b" href="/">Home</empty-tortilla-breadcrumb-item>
         <empty-tortilla-breadcrumb-item current>Here</empty-tortilla-breadcrumb-item>
       </empty-tortilla-breadcrumb>`,
    );
    const item = page.locator('#i');
    await expect(item).toHaveClass(/\bkeep\b/);
    await expect(item).toHaveClass(/\ba b\b|\bb a\b|(?=.*\ba\b)(?=.*\bb\b)/);
    await item.evaluate((el: any) => (el.outerClass = 'b c'));
    await expect
      .poll(() => item.evaluate((el) => [...el.classList].sort().join(' ')))
      .toBe('b c hydrated keep');
    await item.evaluate((el: any) => (el.outerClass = undefined));
    await expect
      .poll(() => item.evaluate((el) => [...el.classList].sort().join(' ')))
      .toBe('hydrated keep');
  });
});

const trail = (page: import('@playwright/test').Page) =>
  page.locator('[data-part="list"]').evaluate((list) =>
    Array.from(list.children)
      .map((c) => {
        if (c.getAttribute('data-part') === 'overflow-item') {
          const names = Array.from(c.querySelectorAll('empty-tortilla-menu-item')).map(
            (m) => `${m.textContent!.trim()}=${(m as any).href ?? ''}`,
          );
          const sep = c.querySelector('[data-part="separator"]') ? '/' : '';
          return `${sep}[${names.join(',')}]`;
        }
        if ((c as HTMLElement).hidden) return null;
        const sep = c.querySelector('[data-part="separator"]') ? '/' : '';
        return `${sep}${c.querySelector('[data-part="link"]')?.textContent?.trim()}`;
      })
      .filter(Boolean)
      .join(' '),
  );

test.describe('empty-tortilla-breadcrumb when its items change', () => {
  test('appended crumbs are adopted in order and collapse', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-breadcrumb max-visible="3">
         <empty-tortilla-breadcrumb-item href="/">Home</empty-tortilla-breadcrumb-item>
         <empty-tortilla-breadcrumb-item href="/docs">Docs</empty-tortilla-breadcrumb-item>
         <empty-tortilla-breadcrumb-item href="/docs/guides">Guides</empty-tortilla-breadcrumb-item>
       </empty-tortilla-breadcrumb>`,
    );
    expect(await trail(page)).toBe('Home /Docs /Guides');
    await page.locator('empty-tortilla-breadcrumb').evaluate((host) => {
      for (const [href, text] of [
        ['/docs/guides/forms', 'Forms'],
        ['/docs/guides/forms/validation', 'Validation'],
      ]) {
        const item = document.createElement('empty-tortilla-breadcrumb-item') as any;
        item.href = href;
        item.textContent = text;
        host.appendChild(item);
      }
    });
    await expect
      .poll(() => trail(page))
      .toBe('Home /[Docs=/docs,Guides=/docs/guides] /Forms /Validation');
    const inList = await page
      .locator('empty-tortilla-breadcrumb-item')
      .evaluateAll((els) =>
        els.every((e) => e.parentElement?.getAttribute('data-part') === 'list'),
      );
    expect(inList).toBe(true);
    expect((await runAxe(page)).violations).toEqual([]);
  });

  test('removing the collapsed crumbs removes the menu; a prepended crumb takes the lead', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-breadcrumb max-visible="2">
         <empty-tortilla-breadcrumb-item href="/">Home</empty-tortilla-breadcrumb-item>
         <empty-tortilla-breadcrumb-item id="alpha" href="/a">Alpha</empty-tortilla-breadcrumb-item>
         <empty-tortilla-breadcrumb-item id="beta" href="/b">Beta</empty-tortilla-breadcrumb-item>
         <empty-tortilla-breadcrumb-item current>Gamma</empty-tortilla-breadcrumb-item>
       </empty-tortilla-breadcrumb>`,
    );
    expect(await trail(page)).toBe('Home /[Alpha=/a,Beta=/b] /Gamma');
    // A collapsed crumb's href change reaches its menu item.
    await page.locator('#alpha').evaluate((el: any) => (el.href = '/alpha'));
    await expect.poll(() => trail(page)).toBe('Home /[Alpha=/alpha,Beta=/b] /Gamma');
    // So does a `label` set as a property (how the Vue/Angular proxies, lit `.label=` and
    // React 19 set it), and an in-place edit of a crumb's text.
    await page.locator('#alpha').evaluate((el: any) => (el.label = 'Alpha2'));
    await expect.poll(() => trail(page)).toBe('Home /[Alpha2=/alpha,Beta=/b] /Gamma');
    await page.locator('#beta').evaluate((el) => {
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        if (n.nodeValue?.trim() === 'Beta') (n as Text).data = 'Beta2';
      }
    });
    await expect.poll(() => trail(page)).toBe('Home /[Alpha2=/alpha,Beta2=/b] /Gamma');
    await page.evaluate(() => {
      document.getElementById('alpha')!.remove();
      document.getElementById('beta')!.remove();
    });
    await expect.poll(() => trail(page)).toBe('Home /Gamma');
    await page.locator('[data-part="list"]').evaluate((list) => {
      const item = document.createElement('empty-tortilla-breadcrumb-item') as any;
      item.href = '/root';
      item.textContent = 'Root';
      list.prepend(item);
    });
    await expect.poll(() => trail(page)).toBe('Root /[Home=/] /Gamma');
  });
});

test.describe('empty-tortilla-breadcrumb overflow item', () => {
  test('its separator follows the items’ slotted separator and class', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-breadcrumb max-visible="2">
         <empty-tortilla-breadcrumb-item href="/" separator-class="sep">Home<span slot="separator">›</span></empty-tortilla-breadcrumb-item>
         <empty-tortilla-breadcrumb-item href="/a" separator-class="sep">Alpha<span slot="separator">›</span></empty-tortilla-breadcrumb-item>
         <empty-tortilla-breadcrumb-item href="/b" separator-class="sep">Beta<span slot="separator">›</span></empty-tortilla-breadcrumb-item>
         <empty-tortilla-breadcrumb-item current separator-class="sep">Gamma<span slot="separator">›</span></empty-tortilla-breadcrumb-item>
       </empty-tortilla-breadcrumb>`,
    );
    const sep = page.locator('[data-part="overflow-item"] > [data-part="separator"]');
    await expect(sep).toHaveClass('sep');
    expect((await sep.evaluate((el) => (el as HTMLElement).innerText)).trim()).toBe('›');
    await expect(sep).toHaveAttribute('aria-hidden', 'true');
  });

  test('collapsed crumbs stay hidden when consumer CSS sets display on the item tag', async ({
    page,
  }) => {
    await setContent(
      page,
      `<style>empty-tortilla-breadcrumb-item { display: inline-flex; align-items: center; }</style>
       <button id="before">before</button>
       <empty-tortilla-breadcrumb max-visible="2">
         <empty-tortilla-breadcrumb-item href="/">Home</empty-tortilla-breadcrumb-item>
         <empty-tortilla-breadcrumb-item id="alpha" href="/a">Alpha</empty-tortilla-breadcrumb-item>
         <empty-tortilla-breadcrumb-item id="beta" href="/b">Beta</empty-tortilla-breadcrumb-item>
         <empty-tortilla-breadcrumb-item current>Gamma</empty-tortilla-breadcrumb-item>
       </empty-tortilla-breadcrumb>`,
    );
    await expect(page.locator('#alpha')).toBeHidden();
    await expect(page.locator('#beta')).toBeHidden();
    await page.locator('#before').focus();
    const stops: string[] = [];
    for (let i = 0; i < 3; i++) {
      await page.keyboard.press('Tab');
      stops.push(
        await page.evaluate(() => (document.activeElement as HTMLElement).textContent!.trim()),
      );
    }
    expect(stops.slice(0, 2)).toEqual(['Home', '...']);
    expect(stops).not.toContain('Alpha');
    expect(stops).not.toContain('Beta');
    // Raising maxVisible shows them again, inline style included.
    await page.locator('empty-tortilla-breadcrumb').evaluate((el: any) => (el.maxVisible = 10));
    await expect(page.locator('#alpha')).toBeVisible();
    await expect(page.locator('#alpha')).not.toHaveAttribute('style', /display/);
  });
});

test.describe('empty-tortilla-breadcrumb — the first painted frame (2026-11-22)', () => {
  const crumbs = (labels: string[], attrs = '') =>
    `<empty-tortilla-breadcrumb ${attrs}>${labels
      .map((l, i) =>
        i === labels.length - 1
          ? `<empty-tortilla-breadcrumb-item current label="${l}"></empty-tortilla-breadcrumb-item>`
          : `<empty-tortilla-breadcrumb-item href="#${l}" label="${l}"></empty-tortilla-breadcrumb-item>`,
      )
      .join('')}</empty-tortilla-breadcrumb>`;

  /** Each crumb as painted: `-` hidden, else its text with a `/` before it for a separator. */
  const readTrail = () => {
    const shown = (el: Element | null) =>
      !!el && el.checkVisibility({ visibilityProperty: true, checkVisibilityCSS: true });
    const items = Array.from(document.querySelectorAll('#host empty-tortilla-breadcrumb-item'));
    if (!items.some((i) => shown(i.querySelector('[data-part="link"]')))) return null;
    return items.map((i) => {
      const link = i.querySelector('[data-part="link"]');
      if (!shown(link)) return '-';
      return (shown(i.querySelector('[data-part="separator"]')) ? '/' : '') + link!.textContent;
    });
  };

  test('a breadcrumb built inside an animation frame never paints a separator before the first crumb', async ({
    page,
  }) => {
    const markup = crumbs(['Home', 'Docs', 'Page']);
    // Loads the components' code first (the lazy build fetches it on first use).
    await setContent(page, `<div id="host">${markup}</div>`);
    // The breadcrumb used to tell the first crumb it is first once the crumbs had painted:
    // one frame of "/Home /Docs /Page".
    expect(statesOf(await paintedFrames(page, markup, readTrail))).toEqual([
      ['Home', '/Docs', '/Page'],
    ]);
  });

  test('a collapsed breadcrumb paints its first frame collapsed', async ({ page }) => {
    const markup = crumbs(['Home', 'Docs', 'Guide', 'Page'], 'max-visible="2"');
    await setContent(page, `<div id="host">${markup}</div>`);
    expect(statesOf(await paintedFrames(page, markup, readTrail))).toEqual([
      ['Home', '-', '-', '/Page'],
    ]);
  });
});
