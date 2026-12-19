import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe, spyOnEvent } from '../../../e2e-utils';

// A tiny inline SVG data URI that always loads successfully — avoids network
// flakiness for the "loads" path.
const VALID_SRC =
  'data:image/svg+xml;utf8,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2240%22 height=%2240%22%3E%3Crect width=%2240%22 height=%2240%22 fill=%22%236366f1%22/%3E%3C/svg%3E';

// A data URI with syntactically valid base64 (so decoding itself never
// ambiguously "half-succeeds") that decodes to bytes with no valid PNG
// signature — the image always fails to decode, fast and deterministically,
// unlike a real DNS lookup against a bogus hostname (network-dependent,
// observed flaky under load) or a malformed base64 payload (some engines
// tolerate stray characters and decode leniently instead of erroring).
const INVALID_SRC = 'data:image/png;base64,QUJDREVGRw==';

test.describe('empty-tortilla-image', () => {
  test('renders its outer element', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-image src="${VALID_SRC}" alt="Swatch"></empty-tortilla-image>`,
    );
    await expect(page.locator('[data-empty-tortilla-component-name="image"]')).toBeAttached();
  });

  test('renders <img> with matching src/alt when src is set', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-image src="${VALID_SRC}" alt="Swatch"></empty-tortilla-image>`,
    );
    const img = page.locator('[data-part="image"]');
    await expect(img).toHaveAttribute('src', VALID_SRC);
    await expect(img).toHaveAttribute('alt', 'Swatch');
    await expect(page.locator('[data-part="fallback"]')).toHaveCount(0);
  });

  test('transitions to data-state="loaded" and emits emptyTortillaImageLoad', async ({ page }) => {
    // Start with no src so nothing has loaded yet, then attach the spy before
    // setting src — otherwise a data URI can resolve before the spy attaches.
    await setContent(page, `<empty-tortilla-image alt="Swatch"></empty-tortilla-image>`);
    const getEvents = await spyOnEvent(page, 'emptyTortillaImageLoad');
    await page
      .locator('empty-tortilla-image')
      .evaluate((el, src) => el.setAttribute('src', src), VALID_SRC);
    await expect(page.locator('[data-empty-tortilla-component-name="image"]')).toHaveAttribute(
      'data-state',
      'loaded',
    );
    const events = await getEvents();
    expect(events).toHaveLength(1);
  });

  test('transitions to data-state="error" and shows fallback when src fails to load', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-image src="${INVALID_SRC}" alt="Broken"></empty-tortilla-image>`,
    );
    await expect(page.locator('[data-empty-tortilla-component-name="image"]')).toHaveAttribute(
      'data-state',
      'error',
    );
    await expect(page.locator('[data-part="image"]')).toHaveCount(0);
    // Unstyled + no slot content, so it has zero area — toBeVisible() would
    // report "hidden"; presence is the correct assertion here.
    await expect(page.locator('[data-part="fallback"]')).toBeAttached();
  });

  test('emits emptyTortillaImageError when src fails to load', async ({ page }) => {
    // Note: with no src, data-state is already "error" from the start (see
    // componentWillLoad), so asserting on data-state here can pass before the
    // real load-attempt-and-fail cycle for the new src has even run — poll
    // the event spy directly instead of racing against a state value that's
    // already correct for an unrelated reason.
    await setContent(page, `<empty-tortilla-image alt="Broken"></empty-tortilla-image>`);
    const getEvents = await spyOnEvent(page, 'emptyTortillaImageError');
    await page
      .locator('empty-tortilla-image')
      .evaluate((el, src) => el.setAttribute('src', src), INVALID_SRC);
    await expect.poll(async () => (await getEvents()).length).toBe(1);
  });

  test('renders fallback (no src) with role="img" + aria-label when alt is set', async ({
    page,
  }) => {
    await setContent(page, `<empty-tortilla-image alt="A missing photo"></empty-tortilla-image>`);
    const fallback = page.locator('[data-part="fallback"]');
    await expect(fallback).toHaveAttribute('role', 'img');
    await expect(fallback).toHaveAttribute('aria-label', 'A missing photo');
  });

  test('renders fallback slot content', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-image alt="Missing"><span data-testid="placeholder">?</span></empty-tortilla-image>`,
    );
    await expect(page.locator('[data-part="fallback"] [data-testid="placeholder"]')).toBeVisible();
  });

  test('axe audit passes — image loaded', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-image src="${VALID_SRC}" alt="Swatch"></empty-tortilla-image>`,
    );
    await expect(page.locator('[data-empty-tortilla-component-name="image"]')).toHaveAttribute(
      'data-state',
      'loaded',
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — fallback with accessible label', async ({ page }) => {
    await setContent(page, `<empty-tortilla-image alt="A missing photo"></empty-tortilla-image>`);
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('visual: image-loaded', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-image src="${VALID_SRC}" alt="Swatch" outer-class="image-demo"></empty-tortilla-image><style>.image-demo{display:inline-block;width:40px;height:40px;}.image-demo [data-part="image"]{width:100%;height:100%;}</style>`,
    );
    await expect(page.locator('[data-empty-tortilla-component-name="image"]')).toHaveAttribute(
      'data-state',
      'loaded',
    );
    await expect(page.locator('[data-empty-tortilla-component-name="image"]')).toHaveScreenshot(
      'image-loaded.png',
    );
  });

  test('visual: image-fallback', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-image alt="A missing photo" outer-class="image-fallback-demo"></empty-tortilla-image><style>.image-fallback-demo{display:inline-flex;align-items:center;justify-content:center;width:40px;height:40px;border-radius:8px;background:#e5e7eb;color:#6b7280;font:600 12px sans-serif;}.image-fallback-demo [data-part="fallback"]::before{content:"?";}</style>`,
    );
    await expect(page.locator('[data-empty-tortilla-component-name="image"]')).toHaveScreenshot(
      'image-fallback.png',
    );
  });

  test.describe('skeleton', () => {
    // A deliberately-delayed real network route gives us a real, observable
    // "loading" window — a data: URI can resolve before we ever get to
    // assert against it (see the emptyTortillaImageLoad test above). Crucially,
    // the src is set via evaluate() *after* setContent() resolves, not in
    // the initial markup: setContent's navigation waits for the page's `load`
    // event, which waits for every image in the markup (including our
    // deliberately-delayed one), so a src baked into the initial markup would
    // already be loaded/errored by the time setContent() itself returns.
    const SLOW_IMAGE_URL = '**/slow-swatch.png';
    const SLOW_IMAGE_BODY =
      '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><rect width="10" height="10" fill="blue"/></svg>';

    async function delayedImageRoute(page: Parameters<typeof setContent>[0], delayMs = 300) {
      await page.route(SLOW_IMAGE_URL, async (route) => {
        await new Promise((resolve) => setTimeout(resolve, delayMs));
        await route.fulfill({ contentType: 'image/svg+xml', body: SLOW_IMAGE_BODY });
      });
    }

    async function setSlowSrc(page: Parameters<typeof setContent>[0]) {
      await page
        .locator('empty-tortilla-image')
        .evaluate((el) => el.setAttribute('src', '/slow-swatch.png'));
    }

    test('shows the skeleton while loading, hides it once loaded', async ({ page }) => {
      await delayedImageRoute(page);
      await setContent(
        page,
        `<empty-tortilla-image alt="Swatch" show-skeleton></empty-tortilla-image>`,
      );
      await setSlowSrc(page);
      await expect(page.locator('[data-part="skeleton"]')).toBeAttached();
      await expect(page.locator('empty-tortilla-skeleton')).toBeAttached();
      // Both empty-tortilla-image and the nested empty-tortilla-skeleton
      // render their own [data-empty-tortilla-component-name="image"] — scope to the direct child of
      // empty-tortilla-image to avoid a strict-mode violation.
      await expect(
        page.locator('empty-tortilla-image > [data-empty-tortilla-component-name="image"]'),
      ).toHaveAttribute('data-state', 'loaded');
      await expect(page.locator('[data-part="skeleton"]')).toHaveCount(0);
    });

    test('hides the skeleton once the image errors, even mid-load', async ({ page }) => {
      await page.route(SLOW_IMAGE_URL, async (route) => {
        await new Promise((resolve) => setTimeout(resolve, 300));
        await route.fulfill({ status: 404 });
      });
      await setContent(
        page,
        `<empty-tortilla-image alt="Swatch" show-skeleton></empty-tortilla-image>`,
      );
      await setSlowSrc(page);
      await expect(page.locator('[data-part="skeleton"]')).toBeAttached();
      await expect(
        page.locator('empty-tortilla-image > [data-empty-tortilla-component-name="image"]'),
      ).toHaveAttribute('data-state', 'error');
      await expect(page.locator('[data-part="skeleton"]')).toHaveCount(0);
    });

    test('does not render a skeleton without showSkeleton, even while loading', async ({
      page,
    }) => {
      await delayedImageRoute(page);
      await setContent(page, `<empty-tortilla-image alt="Swatch"></empty-tortilla-image>`);
      await setSlowSrc(page);
      await expect(page.locator('[data-empty-tortilla-component-name="image"]')).toHaveAttribute(
        'data-state',
        'loading',
      );
      await expect(page.locator('[data-part="skeleton"]')).toHaveCount(0);
    });

    test('hides the <img> from assistive tech while the skeleton is shown', async ({ page }) => {
      await delayedImageRoute(page);
      await setContent(
        page,
        `<empty-tortilla-image alt="Swatch" show-skeleton></empty-tortilla-image>`,
      );
      await setSlowSrc(page);
      await expect(page.locator('[data-part="image"]')).toHaveAttribute('aria-hidden', 'true');
      await expect(
        page.locator('empty-tortilla-image > [data-empty-tortilla-component-name="image"]'),
      ).toHaveAttribute('data-state', 'loaded');
      await expect(page.locator('[data-part="image"]')).not.toHaveAttribute('aria-hidden', 'true');
    });

    test('axe audit passes while the skeleton is shown', async ({ page }) => {
      await delayedImageRoute(page);
      await setContent(
        page,
        `<empty-tortilla-image alt="Swatch" show-skeleton></empty-tortilla-image>`,
      );
      await setSlowSrc(page);
      await expect(page.locator('[data-part="skeleton"]')).toBeAttached();
      const results = await runAxe(page);
      expect(results.violations).toEqual([]);
    });

    test('visual: image-skeleton', async ({ page }) => {
      await delayedImageRoute(page, 2000);
      await setContent(
        page,
        `<empty-tortilla-image alt="Swatch" show-skeleton outer-class="image-demo"></empty-tortilla-image><style>.image-demo{position:relative;display:inline-block;width:40px;height:40px;}.image-demo [data-part="skeleton"]{position:absolute;inset:0;}.image-demo [data-part="skeleton"] [data-empty-tortilla-component-name="image"]{display:block;width:100%;height:100%;background:#e5e7eb;}</style>`,
      );
      await setSlowSrc(page);
      await expect(page.locator('[data-part="skeleton"]')).toBeAttached();
      await expect(
        page.locator('[data-empty-tortilla-component-name="image"]').first(),
      ).toHaveScreenshot('image-skeleton.png');
    });
  });
});
