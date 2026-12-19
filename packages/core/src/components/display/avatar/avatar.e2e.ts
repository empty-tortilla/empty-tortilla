import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe, spyOnEvent } from '../../../e2e-utils';

// Both empty-tortilla-avatar and its internally-nested empty-tortilla-image
// render their own [data-empty-tortilla-component-name="avatar"] (the same collision as
// date-picker+calendar) — scope to avatar's own direct child to avoid
// strict-mode violations. See avatar.tsx's JSDoc: the nested image's own
// root is a private implementation detail, not part of avatar's contract.
const AVATAR_ROOT = 'empty-tortilla-avatar > [data-empty-tortilla-component-name="avatar"]';
// With labelPlacement set, that circle moves one level down, inside the
// label wrapper — so labelled avatars need this selector instead.
const LABELLED_ROOT = '[data-part="wrapper"] > [data-empty-tortilla-component-name="avatar"]';

test.describe('empty-tortilla-avatar', () => {
  test('renders fallback initials when no src', async ({ page }) => {
    await setContent(page, '<empty-tortilla-avatar name="Ada Lovelace"></empty-tortilla-avatar>');
    await expect(page.locator('[data-part="fallback"]')).toContainText('AL');
  });

  test('exposes role="img" with aria-label on the outer element', async ({ page }) => {
    await setContent(page, '<empty-tortilla-avatar name="Ada Lovelace"></empty-tortilla-avatar>');
    const root = page.locator(AVATAR_ROOT);
    await expect(root).toHaveAttribute('role', 'img');
    await expect(root).toHaveAttribute('aria-label', 'Ada Lovelace');
  });

  test('renders <img> with empty alt when src is set (host owns the label)', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-avatar src="data:image/svg+xml;utf8,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%221%22 height=%221%22/%3E" alt="Ada avatar"></empty-tortilla-avatar>',
    );
    await expect(page.locator('[data-part="image"]')).toBeVisible();
    await expect(page.locator('[data-part="image"]')).toHaveAttribute('alt', '');
    await expect(page.locator(AVATAR_ROOT)).toHaveAttribute('aria-label', 'Ada avatar');
  });

  test('falls back to initials when image fails to load', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-avatar src="https://invalid.example.invalid/nope.png" name="Ada Lovelace"></empty-tortilla-avatar>',
    );
    await expect(page.locator('[data-part="fallback"]')).toBeVisible();
    await expect(page.locator(AVATAR_ROOT)).toHaveAttribute('data-state', 'error');
  });

  test('labelPlacement renders the name beside the circle, in DOM order', async ({ page }) => {
    await setContent(
      page,
      `<style>
        [data-part="wrapper"] { display: inline-flex; align-items: center; gap: 8px; }
        [data-part="wrapper"][data-placement="top"],
        [data-part="wrapper"][data-placement="bottom"] { flex-direction: column; }
        [data-empty-tortilla-component-name="avatar"] {
          display: inline-flex; align-items: center; justify-content: center;
          width: 40px; height: 40px; border-radius: 9999px; background: #c7d2fe;
        }
      </style>
      <empty-tortilla-avatar name="Ada Lovelace" label-placement="left" id="left"></empty-tortilla-avatar>
      <empty-tortilla-avatar name="Grace Hopper" label-placement="right" id="right"></empty-tortilla-avatar>`,
    );
    const left = page.locator('#left [data-part="wrapper"]');
    await expect(left).toHaveAttribute('data-placement', 'left');
    await expect(page.locator('#left [data-part="label"]')).toHaveText('Ada Lovelace');
    // The label sits before the circle for "left", after it for "right".
    expect(await left.evaluate((el) => el.firstElementChild!.getAttribute('data-part'))).toBe(
      'label',
    );
    expect(
      await page.locator('#right [data-part="wrapper"]').evaluate(
        (el) =>
          // The avatar's own root carries no `data-part` — it is identified by component
          // name — so read whichever identifier the element actually has.
          el.firstElementChild!.getAttribute('data-part') ??
          el.firstElementChild!.getAttribute('data-empty-tortilla-component-name'),
      ),
    ).toBe('avatar');
    // …and it is really laid out on that side.
    const labelBox = (await page.locator('#left [data-part="label"]').boundingBox())!;
    const circleBox = (await page.locator(`#left ${LABELLED_ROOT}`).boundingBox())!;
    expect(labelBox.x).toBeLessThan(circleBox.x);
  });

  test('label slot and label prop override the name', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-avatar name="Ada Lovelace" label="Ada" label-placement="bottom" id="prop"></empty-tortilla-avatar>
      <empty-tortilla-avatar name="Grace Hopper" label-placement="bottom" id="slot">
        <b slot="label">Rear Admiral Hopper</b>
      </empty-tortilla-avatar>`,
    );
    await expect(page.locator('#prop [data-part="label"]')).toHaveText('Ada');
    await expect(page.locator('#slot [data-part="label"]')).toHaveText('Rear Admiral Hopper');
    // The slotted label never lands inside the circle as fallback content.
    await expect(page.locator(`#slot ${LABELLED_ROOT}`)).toHaveText('GH');
  });

  test('axe audit passes — visible label', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-avatar name="Ada Lovelace" label-placement="right"></empty-tortilla-avatar>`,
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — fallback initials', async ({ page }) => {
    await setContent(page, '<empty-tortilla-avatar name="Ada Lovelace"></empty-tortilla-avatar>');
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('visual: avatar-fallback', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-avatar name="Ada Lovelace" outer-class="avatar-demo"></empty-tortilla-avatar><style>.avatar-demo{display:inline-flex;align-items:center;justify-content:center;width:40px;height:40px;border-radius:9999px;background:#e0e7ff;color:#3730a3;font:600 14px sans-serif;}</style>',
    );
    await expect(page.locator(AVATAR_ROOT)).toHaveScreenshot('avatar-fallback.png');
  });

  test.describe('nested empty-tortilla-image composition', () => {
    test("emits emptyTortillaAvatarLoad exactly once (the inner image's own is stopped)", async ({
      page,
    }) => {
      await setContent(page, '<empty-tortilla-avatar name="Ada"></empty-tortilla-avatar>');
      // The composed image emits `emptyTortillaImageLoad`; avatar stops it at the child and
      // re-emits its own, so a listener above the host sees only the avatar's.
      const getLoadEvents = await spyOnEvent(page, 'emptyTortillaAvatarLoad');
      const getImageEvents = await spyOnEvent(page, 'emptyTortillaImageLoad');
      const validSrc =
        'data:image/svg+xml;utf8,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%221%22 height=%221%22/%3E';
      await page
        .locator('empty-tortilla-avatar')
        .evaluate((el, src) => el.setAttribute('src', src), validSrc);
      await expect(page.locator(AVATAR_ROOT)).toHaveAttribute('data-state', 'loaded');
      expect(await getLoadEvents()).toHaveLength(1);
      expect(await getImageEvents()).toEqual([]);
    });

    test('shows a circular skeleton while loading when showSkeleton is set', async ({ page }) => {
      await page.route('**/slow-avatar.png', async (route) => {
        await new Promise((resolve) => setTimeout(resolve, 300));
        await route.fulfill({
          contentType: 'image/svg+xml',
          body: '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><circle cx="5" cy="5" r="5" fill="blue"/></svg>',
        });
      });
      await setContent(
        page,
        '<empty-tortilla-avatar name="Ada" show-skeleton></empty-tortilla-avatar>',
      );
      await page
        .locator('empty-tortilla-avatar')
        .evaluate((el) => el.setAttribute('src', '/slow-avatar.png'));
      const skeletonEl = page.locator('empty-tortilla-avatar empty-tortilla-skeleton');
      await expect(skeletonEl).toBeAttached();
      // `variant` is a JS property on empty-tortilla-skeleton, not a
      // reflected attribute — check its own rendered inner root instead,
      // which does carry `data-variant` (same finding as image.spec.ts).
      // The composed child's OWN name, not avatar's: this locator is scoped inside
      // empty-tortilla-skeleton, so asking for avatar's name here can never match.
      await expect(
        skeletonEl.locator('[data-empty-tortilla-component-name="skeleton"]'),
      ).toHaveAttribute('data-variant', 'circle');
      await expect(page.locator(AVATAR_ROOT)).toHaveAttribute('data-state', 'loaded');
      await expect(skeletonEl).toHaveCount(0);
    });
  });
});
