import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test, expect, type Page } from '../../../e2e-fixtures';
import { setContent, runAxe } from '../../../e2e-utils';

const ORIGIN = `http://localhost:${process.env.E2E_PORT ?? 3333}`;
/** `@empty-tortilla/core/icons` as published: the build's `dist/collection/icons`. */
const ICONS_MODULE = `${ORIGIN}/__collection__/icons/index.js`;

const STAR = {
  prefix: 'test',
  width: 24,
  height: 24,
  icons: {
    star: { body: '<path fill="currentColor" d="M12 2l3 7h7l-6 4 2 7-6-4-6 4 2-7-6-4h7z"/>' },
    gradient: {
      body:
        '<defs><linearGradient id="g"><stop offset="0" stop-color="#f00"/></linearGradient></defs>' +
        '<rect width="24" height="24" fill="url(#g)"/>',
    },
  },
};

/** Serves the build's `dist/collection` (the `./icons` export) under `/__collection__/`. */
async function serveIconsModule(page: Page) {
  await page.route(`${ORIGIN}/__collection__/**`, (route) => {
    const path = new URL(route.request().url()).pathname.replace('/__collection__/', '');
    return route.fulfill({
      contentType: 'text/javascript',
      body: readFileSync(join(process.cwd(), 'dist/collection', path), 'utf8'),
    });
  });
}

async function call(page: Page, fn: string, arg?: unknown) {
  await page.evaluate(
    async ([url, name, value]) => {
      const mod = await import(url as string);
      mod[name as string](value);
    },
    [ICONS_MODULE, fn, arg],
  );
}

/** A page with `html`, after registering the test set. */
async function withIcons(page: Page, html: string) {
  await serveIconsModule(page);
  await setContent(page, '');
  await call(page, 'registerIcons', STAR);
  await page.evaluate((markup) => {
    document.querySelector('main')!.insertAdjacentHTML('beforeend', markup);
  }, html);
  await expect(page.locator('empty-tortilla-icon').first()).toHaveClass(/hydrated/);
}

const root = (page: Page) => page.locator('[data-empty-tortilla-component-name="icon"]');

test.describe('empty-tortilla-icon', () => {
  test('draws a registered icon as an inline svg', async ({ page }) => {
    await withIcons(
      page,
      '<empty-tortilla-icon icon="test:star" aria-label="Star icon"></empty-tortilla-icon>',
    );
    await expect(root(page)).toHaveAttribute('data-state', 'ready');
    await expect(root(page).locator('path')).toHaveCount(1);
    await expect(page.locator('empty-tortilla-icon')).toHaveAttribute('aria-label', 'Star icon');
    await expect(page.locator('empty-tortilla-icon')).toHaveAttribute('role', 'img');
    expect((await runAxe(page)).violations).toEqual([]);
  });

  test('decorative icon (no aria-label) has role="presentation" and passes axe', async ({
    page,
  }) => {
    await withIcons(page, '<empty-tortilla-icon icon="test:star"></empty-tortilla-icon>');
    await expect(page.locator('empty-tortilla-icon')).toHaveAttribute('role', 'presentation');
    expect((await runAxe(page)).violations).toEqual([]);
  });

  test('size sets the font size, and the svg is 1em high', async ({ page }) => {
    await withIcons(
      page,
      '<empty-tortilla-icon icon="test:star" size="2rem"></empty-tortilla-icon>',
    );
    const box = await root(page).boundingBox();
    expect(box!.height).toBe(32);
    expect(box!.width).toBe(32);
  });

  test('color sets the colour the icon draws in', async ({ page }) => {
    await withIcons(
      page,
      '<empty-tortilla-icon icon="test:star" color="rgb(255, 0, 0)"></empty-tortilla-icon>',
    );
    const fill = await root(page)
      .locator('path')
      .evaluate((el) => getComputedStyle(el).fill);
    expect(fill).toBe('rgb(255, 0, 0)');
  });

  test('two copies of an icon with ids keep their own ids', async ({ page }) => {
    await withIcons(
      page,
      '<empty-tortilla-icon icon="test:gradient"></empty-tortilla-icon><empty-tortilla-icon icon="test:gradient"></empty-tortilla-icon>',
    );
    const ids = await page.locator('linearGradient').evaluateAll((els) => els.map((e) => e.id));
    expect(ids).toHaveLength(2);
    expect(new Set(ids).size).toBe(2);
    const fill = await page.locator('rect').first().getAttribute('fill');
    expect(fill).toBe(`url(#${ids[0]})`);
  });

  test('fetches nothing by default: an unregistered icon is an empty 1em box', async ({ page }) => {
    const outside: string[] = [];
    page.on('request', (r) => {
      if (!r.url().startsWith(ORIGIN)) outside.push(r.url());
    });
    const warnings: string[] = [];
    page.on('console', (m) => {
      if (m.type() === 'warning') warnings.push(m.text());
    });
    await setContent(
      page,
      '<empty-tortilla-icon icon="lucide:star" size="20"></empty-tortilla-icon>',
    );
    await expect(root(page)).toHaveAttribute('data-state', 'missing');
    expect((await root(page).boundingBox())!.height).toBe(20);
    await expect.poll(() => warnings.some((w) => w.includes('lucide:star'))).toBe(true);
    expect(outside).toEqual([]);
  });

  test('an icon registered after it rendered draws then', async ({ page }) => {
    await serveIconsModule(page);
    await setContent(page, '<empty-tortilla-icon icon="test:star"></empty-tortilla-icon>');
    await expect(root(page)).toHaveAttribute('data-state', 'missing');
    await call(page, 'registerIcons', STAR);
    await expect(root(page)).toHaveAttribute('data-state', 'ready');
  });

  test('a hostile body runs nothing and keeps no handler or outside link', async ({ page }) => {
    await serveIconsModule(page);
    await setContent(page, '');
    await call(page, 'registerIcons', {
      prefix: 'evil',
      icons: {
        icon: {
          body:
            '<script>window.__pwned = 1</script>' +
            '<path d="M0 0h24v24z" onload="window.__pwned = 2"/>' +
            '<image href="x" onerror="window.__pwned = 3"/>' +
            '<foreignObject><img src="x" onerror="window.__pwned = 4"/></foreignObject>' +
            '<a href="javascript:window.__pwned = 5"><rect width="9" height="9"/></a>' +
            '<set attributeName="onmouseover" to="window.__pwned = 6"/>' +
            '<use href="https://example.test/sprite.svg#x"/>',
        },
      },
    });
    await page.evaluate(() => {
      document
        .querySelector('main')!
        .insertAdjacentHTML(
          'beforeend',
          '<empty-tortilla-icon icon="evil:icon"></empty-tortilla-icon>',
        );
    });
    await expect(root(page)).toHaveAttribute('data-state', 'ready');
    await root(page).hover();
    expect(await page.evaluate(() => (window as { __pwned?: number }).__pwned)).toBeUndefined();
    const inner = await root(page).evaluate((svg) =>
      [...svg.querySelectorAll('*')].map((el) => [
        el.localName,
        [...el.attributes].map((a) => a.name),
      ]),
    );
    expect(inner).toEqual([
      ['path', ['d']],
      ['use', []],
    ]);
  });

  test.describe('remote mode (opt-in)', () => {
    test('fetches from the one endpoint, batched, with no referrer, and cleans the body', async ({
      page,
    }) => {
      const requests: { url: string; referer?: string }[] = [];
      await page.route('https://api.iconify.design/**', (route) => {
        requests.push({ url: route.request().url(), referer: route.request().headers().referer });
        return route.fulfill({
          contentType: 'application/json',
          headers: { 'access-control-allow-origin': '*' },
          body: JSON.stringify({
            prefix: 'lucide',
            width: 24,
            height: 24,
            icons: {
              star: { body: '<path d="M1 1h9" onload="window.__pwned = 1"/>' },
              heart: { body: '<path d="M2 2h9"/>' },
            },
          }),
        });
      });
      await serveIconsModule(page);
      await setContent(page, '');
      await call(page, 'enableRemoteIcons', {});
      await page.evaluate(() => {
        document
          .querySelector('main')!
          .insertAdjacentHTML(
            'beforeend',
            '<empty-tortilla-icon icon="lucide:star"></empty-tortilla-icon><empty-tortilla-icon icon="lucide:heart"></empty-tortilla-icon>',
          );
      });
      await expect(root(page).first()).toHaveAttribute('data-state', 'ready');
      await expect(root(page).nth(1)).toHaveAttribute('data-state', 'ready');
      expect(requests).toHaveLength(1);
      expect(requests[0].url).toBe('https://api.iconify.design/lucide.json?icons=heart,star');
      expect(requests[0].referer).toBeUndefined();
      expect(await root(page).first().locator('path').getAttribute('onload')).toBeNull();
    });

    test('refuses a set whose licence is not on the allowlist, without a request', async ({
      page,
    }) => {
      const requests: string[] = [];
      await page.route('https://api.iconify.design/**', (route) => {
        requests.push(route.request().url());
        return route.abort();
      });
      const errors: string[] = [];
      page.on('console', (m) => {
        if (m.type() === 'error') errors.push(m.text());
      });
      await serveIconsModule(page);
      await setContent(page, '');
      await call(page, 'enableRemoteIcons', {});
      await page.evaluate(() => {
        document.querySelector('main')!.insertAdjacentHTML(
          'beforeend',
          // twemoji is CC-BY-4.0 (attribution required): not on the allowlist.
          '<empty-tortilla-icon icon="twemoji:grinning-face"></empty-tortilla-icon>',
        );
      });
      await expect(root(page)).toHaveAttribute('data-state', 'unsupported');
      await expect.poll(() => errors.some((e) => e.includes('twemoji'))).toBe(true);
      expect(requests).toEqual([]);
    });
  });

  test('draws under a strict Content Security Policy with Trusted Types', async ({ page }) => {
    await serveIconsModule(page);
    await page.route(`${ORIGIN}/__e2e_register__.js`, (route) =>
      route.fulfill({
        contentType: 'text/javascript',
        body: `import { registerIcons } from '${ICONS_MODULE}'; registerIcons(${JSON.stringify(STAR)});`,
      }),
    );
    await page.route(`${ORIGIN}/__e2e_csp__`, (route) =>
      route.fulfill({
        contentType: 'text/html',
        headers: {
          'content-security-policy':
            "default-src 'self'; script-src 'self'; style-src 'self'; " +
            "require-trusted-types-for 'script'; trusted-types 'none'",
        },
        body: `<!DOCTYPE html><html lang="en"><head><title>CSP</title>
          <script type="module" src="/__e2e_register__.js"></script>
          <script type="module" src="/build/empty-tortilla.esm.js"></script></head>
          <body><main><empty-tortilla-icon icon="test:gradient" size="24" color="red"></empty-tortilla-icon></main></body></html>`,
      }),
    );
    await page.addInitScript(() => {
      (window as { __violations?: string[] }).__violations = [];
      document.addEventListener('securitypolicyviolation', (e) => {
        (window as { __violations?: string[] }).__violations!.push(
          `${e.effectiveDirective} ${e.sample}`,
        );
      });
    });
    await page.goto(`${ORIGIN}/__e2e_csp__`);
    await expect(root(page)).toHaveAttribute('data-state', 'ready');
    expect((await root(page).boundingBox())!.height).toBe(24);
    const violations = await page.evaluate(
      () => (window as { __violations?: string[] }).__violations,
    );
    // The icon's own work (its svg, its size and colour) needs no inline style or script. The
    // one `style-src-elem` report is the lazy loader's own `<style>` for its hydration flag.
    expect(violations!.filter((v) => !v.startsWith('style-src-elem'))).toEqual([]);
  });
});
