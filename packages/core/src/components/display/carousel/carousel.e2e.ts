import { test, expect } from '../../../e2e-fixtures';
import {
  setContent,
  runAxe,
  spyOnEvent,
  touchDrag,
  TOUCH_CONTEXT,
  hasTouchInput,
  NO_TOUCH_INPUT,
  isWebKit,
  WEBKIT_NO_PAN,
} from '../../../e2e-utils';
import { dispatchKey } from '../../../e2e-keys';

const THREE_SLIDES = `
  <empty-tortilla-carousel aria-label="Test carousel">
    <empty-tortilla-carousel-slide>Slide 1</empty-tortilla-carousel-slide>
    <empty-tortilla-carousel-slide>Slide 2</empty-tortilla-carousel-slide>
    <empty-tortilla-carousel-slide>Slide 3</empty-tortilla-carousel-slide>
  </empty-tortilla-carousel>
`;

test.describe('empty-tortilla-carousel', { tag: '@mobile' }, () => {
  // ── Rendering ──────────────────────────────────────────────────────────────

  test('renders root, viewport, prev/next buttons, and indicators', async ({ page }) => {
    await setContent(page, THREE_SLIDES);
    await expect(
      page.locator('empty-tortilla-carousel > [data-empty-tortilla-component-name="carousel"]'),
    ).toBeVisible();
    await expect(page.locator('[data-part="viewport"]')).toBeVisible();
    await expect(page.locator('[data-part="previous-button"]')).toBeVisible();
    await expect(page.locator('[data-part="next-button"]')).toBeVisible();
    await expect(page.locator('[data-part="indicators"]')).toBeVisible();
    await expect(page.locator('[data-part="indicator"]')).toHaveCount(3);
  });

  test('first slide is active by default', async ({ page }) => {
    await setContent(page, THREE_SLIDES);
    const slides = page.locator(
      'empty-tortilla-carousel-slide [data-empty-tortilla-component-name="carousel-slide"]',
    );
    await expect(slides.nth(0)).toHaveAttribute('data-state', 'active');
    await expect(slides.nth(1)).toHaveAttribute('data-state', 'inactive');
    await expect(slides.nth(2)).toHaveAttribute('data-state', 'inactive');
  });

  // ── Navigation via buttons ──────────────────────────────────────────────────

  test('next button advances slide', async ({ page }) => {
    await setContent(page, THREE_SLIDES);
    await page.locator('[data-part="next-button"]').click();
    await expect(
      page
        .locator(
          'empty-tortilla-carousel-slide [data-empty-tortilla-component-name="carousel-slide"]',
        )
        .nth(1),
    ).toHaveAttribute('data-state', 'active');
  });

  test('prev button wraps to last slide from first (loop=true default)', async ({ page }) => {
    await setContent(page, THREE_SLIDES);
    await page.locator('[data-part="previous-button"]').click();
    await expect(
      page
        .locator(
          'empty-tortilla-carousel-slide [data-empty-tortilla-component-name="carousel-slide"]',
        )
        .nth(2),
    ).toHaveAttribute('data-state', 'active');
  });

  test('prev button is aria-disabled when loop=false and on first slide', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-carousel aria-label="Test" loop="false">
        <empty-tortilla-carousel-slide>A</empty-tortilla-carousel-slide>
        <empty-tortilla-carousel-slide>B</empty-tortilla-carousel-slide>
      </empty-tortilla-carousel>`,
    );
    await expect(page.locator('[data-part="previous-button"]')).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    await expect(page.locator('[data-part="previous-button"]')).toHaveAttribute(
      'data-state',
      'disabled',
    );
  });

  test('next button is aria-disabled when loop=false and on last slide', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-carousel aria-label="Test" loop="false">
        <empty-tortilla-carousel-slide>A</empty-tortilla-carousel-slide>
        <empty-tortilla-carousel-slide>B</empty-tortilla-carousel-slide>
      </empty-tortilla-carousel>`,
    );
    await page.locator('[data-part="next-button"]').click();
    await expect(page.locator('[data-part="next-button"]')).toHaveAttribute(
      'aria-disabled',
      'true',
    );
  });

  test('clicking indicator navigates to that slide', async ({ page }) => {
    await setContent(page, THREE_SLIDES);
    await page.locator('[data-part="indicator"]').nth(2).click();
    await expect(
      page
        .locator(
          'empty-tortilla-carousel-slide [data-empty-tortilla-component-name="carousel-slide"]',
        )
        .nth(2),
    ).toHaveAttribute('data-state', 'active');
  });

  // ── Events ─────────────────────────────────────────────────────────────────

  test('emits emptyTortillaCarouselChange with index on navigation', async ({ page }) => {
    await setContent(page, THREE_SLIDES);
    const getEvents = await spyOnEvent(page, 'emptyTortillaCarouselChange');
    await page.locator('[data-part="next-button"]').click();
    const events = await getEvents();
    expect(events).toEqual([1]);
  });

  test('a goToSlide() call emits nothing', async ({ page }) => {
    await setContent(page, THREE_SLIDES);
    const getEvents = await spyOnEvent(page, 'emptyTortillaCarouselChange');
    await page.evaluate(() =>
      (document.querySelector('empty-tortilla-carousel') as any).goToSlide(2),
    );
    await expect.poll(() => activeIndex(page)).toBe(2);
    expect(await getEvents()).toEqual([]);
  });

  // ── Keyboard ───────────────────────────────────────────────────────────────

  test('ArrowRight on viewport advances slide', async ({ page }) => {
    await setContent(page, THREE_SLIDES);
    const viewport = page.locator('[data-part="viewport"]');
    await viewport.click();
    await expect(viewport).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(
      page
        .locator(
          'empty-tortilla-carousel-slide [data-empty-tortilla-component-name="carousel-slide"]',
        )
        .nth(1),
    ).toHaveAttribute('data-state', 'active');
  });

  test('ArrowLeft on viewport goes to previous slide', async ({ page }) => {
    await setContent(page, THREE_SLIDES);
    // go to slide 2 first
    await page.locator('[data-part="next-button"]').click();
    const viewport = page.locator('[data-part="viewport"]');
    await viewport.click();
    await expect(viewport).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await expect(
      page
        .locator(
          'empty-tortilla-carousel-slide [data-empty-tortilla-component-name="carousel-slide"]',
        )
        .nth(0),
    ).toHaveAttribute('data-state', 'active');
  });

  test('ArrowDown and ArrowUp on the viewport step like ArrowRight and ArrowLeft', async ({
    page,
  }) => {
    await setContent(page, THREE_SLIDES);
    const slides = page.locator(
      'empty-tortilla-carousel-slide [data-empty-tortilla-component-name="carousel-slide"]',
    );
    const viewport = page.locator('[data-part="viewport"]');
    await viewport.click();
    await expect(viewport).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(slides.nth(1)).toHaveAttribute('data-state', 'active');
    await page.keyboard.press('ArrowDown');
    await expect(slides.nth(2)).toHaveAttribute('data-state', 'active');
    await page.keyboard.press('ArrowUp');
    await expect(slides.nth(1)).toHaveAttribute('data-state', 'active');
  });

  test('Home key on viewport goes to first slide', async ({ page }) => {
    await setContent(page, THREE_SLIDES);
    await page.locator('[data-part="next-button"]').click();
    await page.locator('[data-part="next-button"]').click();
    const viewport = page.locator('[data-part="viewport"]');
    await viewport.click();
    await expect(viewport).toBeFocused();
    await page.keyboard.press('Home');
    await expect(
      page
        .locator(
          'empty-tortilla-carousel-slide [data-empty-tortilla-component-name="carousel-slide"]',
        )
        .nth(0),
    ).toHaveAttribute('data-state', 'active');
  });

  test('End key on viewport goes to last slide', async ({ page }) => {
    await setContent(page, THREE_SLIDES);
    const viewport = page.locator('[data-part="viewport"]');
    await viewport.click();
    await expect(viewport).toBeFocused();
    await page.keyboard.press('End');
    await expect(
      page
        .locator(
          'empty-tortilla-carousel-slide [data-empty-tortilla-component-name="carousel-slide"]',
        )
        .nth(2),
    ).toHaveAttribute('data-state', 'active');
  });

  test('keys from slide content stay with the content', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-carousel aria-label="Forms">
        <empty-tortilla-carousel-slide>
          <input id="t" value="hello world" aria-label="Text" />
          <input id="r" type="range" min="0" max="10" value="5" aria-label="Range" />
          <a id="l" href="#x">Link</a>
        </empty-tortilla-carousel-slide>
        <empty-tortilla-carousel-slide>Slide 2</empty-tortilla-carousel-slide>
        <empty-tortilla-carousel-slide>Slide 3</empty-tortilla-carousel-slide>
      </empty-tortilla-carousel>`,
    );
    const slide = (i: number) =>
      page
        .locator(
          'empty-tortilla-carousel-slide [data-empty-tortilla-component-name="carousel-slide"]',
        )
        .nth(i);
    const text = page.locator('#t');
    await text.focus();
    await text.evaluate((el: HTMLInputElement) => el.setSelectionRange(5, 5));
    await page.keyboard.press('ArrowLeft');
    expect(await text.evaluate((el: HTMLInputElement) => el.selectionStart)).toBe(4);
    await page.keyboard.press('Home');
    expect(await text.evaluate((el: HTMLInputElement) => el.selectionStart)).toBe(0);
    await expect(text).toBeFocused();
    await page.locator('#r').focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('#r')).toHaveValue('6');
    await page.locator('#l').focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('#l')).toBeFocused();
    await expect(slide(0)).toHaveAttribute('data-state', 'active');
  });

  test('Alt/Ctrl/Meta + arrows on the viewport and indicators are the browser’s', async ({
    page,
  }) => {
    await setContent(page, THREE_SLIDES);
    const viewport = page.locator('[data-part="viewport"]');
    await viewport.focus();
    expect(await dispatchKey(viewport, { key: 'ArrowLeft', altKey: true })).toBe(false);
    expect(await dispatchKey(viewport, { key: 'ArrowRight', metaKey: true })).toBe(false);
    expect(await dispatchKey(viewport, { key: 'End', ctrlKey: true })).toBe(false);
    const indicator = page.locator('[data-part="indicator"]').first();
    expect(await dispatchKey(indicator, { key: 'ArrowRight', altKey: true })).toBe(false);
    await expect(
      page
        .locator(
          'empty-tortilla-carousel-slide [data-empty-tortilla-component-name="carousel-slide"]',
        )
        .nth(0),
    ).toHaveAttribute('data-state', 'active');
  });

  test('ArrowRight on indicator advances and focuses next indicator', async ({ page }) => {
    await setContent(page, THREE_SLIDES);
    const firstIndicator = page.locator('[data-part="indicator"]').nth(0);
    await firstIndicator.click();
    await expect(firstIndicator).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('[data-part="indicator"]').nth(1)).toBeFocused();
    await expect(
      page
        .locator(
          'empty-tortilla-carousel-slide [data-empty-tortilla-component-name="carousel-slide"]',
        )
        .nth(1),
    ).toHaveAttribute('data-state', 'active');
  });

  test('ArrowLeft on first indicator wraps to last indicator', async ({ page }) => {
    await setContent(page, THREE_SLIDES);
    const firstIndicator = page.locator('[data-part="indicator"]').nth(0);
    await firstIndicator.click();
    await expect(firstIndicator).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await expect(page.locator('[data-part="indicator"]').nth(2)).toBeFocused();
  });

  // ── ARIA ───────────────────────────────────────────────────────────────────

  test('root has role=region and aria-roledescription=carousel', async ({ page }) => {
    await setContent(page, THREE_SLIDES);
    const root = page.locator(
      'empty-tortilla-carousel > [data-empty-tortilla-component-name="carousel"]',
    );
    await expect(root).toHaveAttribute('role', 'region');
    await expect(root).toHaveAttribute('aria-roledescription', 'carousel');
    await expect(root).toHaveAttribute('aria-label', 'Test carousel');
    // The host's aria-label moved onto the region: a named role-less host is not allowed.
    await expect(page.locator('empty-tortilla-carousel')).not.toHaveAttribute('aria-label', /.*/);
  });

  test('the viewport is a named group described by its keys', async ({ page }) => {
    await setContent(page, THREE_SLIDES);
    const viewport = page.locator('[data-part="viewport"]');
    await expect(viewport).toHaveAttribute('role', 'group');
    await expect(viewport).toHaveAccessibleName('Slides');
    await expect(viewport).toHaveAccessibleDescription('Use the arrow keys to change slide');
    await expect(page.locator('[data-part="indicators"]')).toHaveAttribute('role', 'toolbar');
  });

  test('inactive slides have aria-hidden=true on host element', async ({ page }) => {
    await setContent(page, THREE_SLIDES);
    const slides = page.locator('empty-tortilla-carousel-slide');
    await expect(slides.nth(0)).toHaveAttribute('aria-hidden', 'false');
    await expect(slides.nth(1)).toHaveAttribute('aria-hidden', 'true');
    await expect(slides.nth(2)).toHaveAttribute('aria-hidden', 'true');
  });

  test('slide aria-hidden updates when active slide changes', async ({ page }) => {
    await setContent(page, THREE_SLIDES);
    await page.locator('[data-part="next-button"]').click();
    const slides = page.locator('empty-tortilla-carousel-slide');
    await expect(slides.nth(0)).toHaveAttribute('aria-hidden', 'true');
    await expect(slides.nth(1)).toHaveAttribute('aria-hidden', 'false');
  });

  test('inactive slides are inert, so their links are skipped by Tab', async ({ page }) => {
    await setContent(
      page,
      `<button id="before">Before</button>
      <empty-tortilla-carousel aria-label="Links">
        <empty-tortilla-carousel-slide><a id="l0" href="#a">Slide 1 link</a></empty-tortilla-carousel-slide>
        <empty-tortilla-carousel-slide><a id="l1" href="#b">Slide 2 link</a></empty-tortilla-carousel-slide>
      </empty-tortilla-carousel>`,
    );
    const slides = page.locator('empty-tortilla-carousel-slide');
    await expect(slides.nth(0)).not.toHaveAttribute('inert', '');
    await expect(slides.nth(1)).toHaveAttribute('inert', '');
    await page.locator('#before').focus();
    const seen: string[] = [];
    for (let i = 0; i < 8; i += 1) {
      await page.keyboard.press('Tab');
      seen.push(await page.evaluate(() => document.activeElement?.id ?? ''));
    }
    expect(seen).toContain('l0');
    expect(seen).not.toContain('l1');
    await page.locator('[data-part="next-button"]').click();
    await expect(slides.nth(0)).toHaveAttribute('inert', '');
    await expect(slides.nth(1)).not.toHaveAttribute('inert', '');
  });

  // ── Autoplay ───────────────────────────────────────────────────────────────

  test('play-pause button is present when autoplay prop is set', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-carousel aria-label="Test" autoplay>
        <empty-tortilla-carousel-slide>A</empty-tortilla-carousel-slide>
        <empty-tortilla-carousel-slide>B</empty-tortilla-carousel-slide>
      </empty-tortilla-carousel>`,
    );
    await expect(page.locator('[data-part="play-pause-button"]')).toBeVisible();
  });

  // ── Axe ────────────────────────────────────────────────────────────────────

  test('axe audit passes — three slides', async ({ page }) => {
    await setContent(page, THREE_SLIDES);
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — with autoplay', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-carousel aria-label="Test" autoplay>
        <empty-tortilla-carousel-slide>Slide 1</empty-tortilla-carousel-slide>
        <empty-tortilla-carousel-slide>Slide 2</empty-tortilla-carousel-slide>
      </empty-tortilla-carousel>`,
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — loop=false', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-carousel aria-label="Test" loop="false">
        <empty-tortilla-carousel-slide>Slide 1</empty-tortilla-carousel-slide>
        <empty-tortilla-carousel-slide>Slide 2</empty-tortilla-carousel-slide>
      </empty-tortilla-carousel>`,
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  // ── Visual snapshots ────────────────────────────────────────────────────────

  test('visual: carousel-default', async ({ page }) => {
    await setContent(
      page,
      `<style>
        [data-empty-tortilla-component-name="carousel"] { position: relative; width: 320px; }
        [data-part="viewport"] { overflow: hidden; }
        empty-tortilla-carousel-slide { display: block; }
        [data-empty-tortilla-component-name="carousel"] [data-state="inactive"] { display: none; }
        [data-part="indicators"] { display: flex; gap: 4px; padding: 4px 0; }
        [data-part="indicator"] { width: 8px; height: 8px; border-radius: 50%; border: none; background: #d1d5db; cursor: pointer; padding: 0; }
        [data-part="indicator"][data-state="active"] { background: #374151; }
        [data-part="previous-button"], [data-part="next-button"] { padding: 4px 8px; }
      </style>
      <empty-tortilla-carousel aria-label="Demo">
        <empty-tortilla-carousel-slide><div style="height:80px;background:#e5e7eb;display:flex;align-items:center;justify-content:center">Slide 1</div></empty-tortilla-carousel-slide>
        <empty-tortilla-carousel-slide><div style="height:80px;background:#dbeafe;display:flex;align-items:center;justify-content:center">Slide 2</div></empty-tortilla-carousel-slide>
        <empty-tortilla-carousel-slide><div style="height:80px;background:#dcfce7;display:flex;align-items:center;justify-content:center">Slide 3</div></empty-tortilla-carousel-slide>
      </empty-tortilla-carousel>`,
    );
    await expect(page).toHaveScreenshot('carousel-default.png');
  });

  test('visual: carousel-slide-2-active', async ({ page }) => {
    await setContent(
      page,
      `<style>
        [data-empty-tortilla-component-name="carousel"] { position: relative; width: 320px; }
        [data-part="viewport"] { overflow: hidden; }
        empty-tortilla-carousel-slide { display: block; }
        [data-empty-tortilla-component-name="carousel"] [data-state="inactive"] { display: none; }
        [data-part="indicators"] { display: flex; gap: 4px; padding: 4px 0; }
        [data-part="indicator"] { width: 8px; height: 8px; border-radius: 50%; border: none; background: #d1d5db; cursor: pointer; padding: 0; }
        [data-part="indicator"][data-state="active"] { background: #374151; }
        [data-part="previous-button"], [data-part="next-button"] { padding: 4px 8px; }
      </style>
      <empty-tortilla-carousel aria-label="Demo">
        <empty-tortilla-carousel-slide><div style="height:80px;background:#e5e7eb;display:flex;align-items:center;justify-content:center">Slide 1</div></empty-tortilla-carousel-slide>
        <empty-tortilla-carousel-slide><div style="height:80px;background:#dbeafe;display:flex;align-items:center;justify-content:center">Slide 2</div></empty-tortilla-carousel-slide>
        <empty-tortilla-carousel-slide><div style="height:80px;background:#dcfce7;display:flex;align-items:center;justify-content:center">Slide 3</div></empty-tortilla-carousel-slide>
      </empty-tortilla-carousel>`,
    );
    await page.locator('[data-part="next-button"]').click();
    await expect(page).toHaveScreenshot('carousel-slide-2-active.png');
  });

  test('destination labels follow the current slide', async ({ page }) => {
    await setContent(
      page,
      THREE_SLIDES.replace(
        'aria-label="Test carousel"',
        'aria-label="Test carousel" destination-labels',
      ),
    );
    const next = page.locator('[data-part="next-button"]');
    await expect(next).toHaveAttribute('aria-label', 'Next slide, 2 of 3');
    await next.click();
    await expect(next).toHaveAttribute('aria-label', 'Next slide, 3 of 3');
    await expect(page.locator('[data-part="previous-button"]')).toHaveAttribute(
      'aria-label',
      'Previous slide, 1 of 3',
    );
  });
});

// ── Autoplay control (WCAG 2.2.2, APG Carousel) ─────────────────────────────

const AUTOPLAY = `
  <button id="outside">Outside</button>
  <empty-tortilla-carousel aria-label="Test" autoplay autoplay-interval="250">
    <empty-tortilla-carousel-slide>A</empty-tortilla-carousel-slide>
    <empty-tortilla-carousel-slide>B</empty-tortilla-carousel-slide>
    <empty-tortilla-carousel-slide>C</empty-tortilla-carousel-slide>
  </empty-tortilla-carousel>
`;

/** The index of the active slide. */
async function activeIndex(page: import('@playwright/test').Page): Promise<number> {
  return page.evaluate(() =>
    Array.from(
      document.querySelectorAll(
        'empty-tortilla-carousel-slide [data-empty-tortilla-component-name="carousel-slide"]',
      ),
    ).findIndex((s) => s.getAttribute('data-state') === 'active'),
  );
}

/** Whether the active slide stays put over `ms` (sampled, so a full loop is not missed). */
async function staysOn(page: import('@playwright/test').Page, ms = 900): Promise<boolean> {
  const seen = new Set<number>([await activeIndex(page)]);
  for (let t = 0; t < ms; t += 50) {
    await page.waitForTimeout(50);
    seen.add(await activeIndex(page));
  }
  return seen.size === 1;
}

/** Waits until autoplay moves the active slide: no fixed window for a slow machine to miss. */
async function advances(page: import('@playwright/test').Page): Promise<void> {
  const from = await activeIndex(page);
  await expect.poll(() => activeIndex(page)).not.toBe(from);
}

test.describe('empty-tortilla-carousel autoplay', { tag: '@mobile' }, () => {
  test('an explicit pause holds after the pointer and focus leave', async ({ page, isMobile }) => {
    test.skip(isMobile, 'mouse hover; the touch case is below');
    await setContent(page, AUTOPLAY);
    const toggle = page.locator('[data-part="play-pause-button"]');
    await expect(toggle).toHaveAttribute('aria-label', 'Pause autoplay');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-label', 'Start autoplay');
    await page.mouse.move(0, 0);
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    expect(await staysOn(page)).toBe(true);
    await expect(toggle).toHaveAttribute('aria-label', 'Start autoplay');
  });

  test('hover suspends rotation without flipping the button, leaving resumes', async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'mouse hover');
    await setContent(page, AUTOPLAY);
    const toggle = page.locator('[data-part="play-pause-button"]');
    await page.locator('[data-part="viewport"]').hover();
    await expect(toggle).toHaveAttribute('aria-label', 'Pause autoplay');
    expect(await staysOn(page)).toBe(true);
    await page.mouse.move(0, 0);
    await advances(page);
  });

  test('keyboard focus inside stops rotation for good until the control is pressed', async ({
    page,
  }) => {
    await setContent(page, AUTOPLAY);
    await page.locator('#outside').focus();
    // The play/pause button comes first in the Tab order (APG Carousel).
    await page.keyboard.press('Tab');
    await expect(page.locator('[data-part="play-pause-button"]')).toBeFocused();
    await page.locator('#outside').focus();
    expect(await staysOn(page)).toBe(true);
    const toggle = page.locator('[data-part="play-pause-button"]');
    await expect(toggle).toHaveAttribute('aria-label', 'Start autoplay');
    await toggle.focus();
    await page.keyboard.press('Enter');
    await expect(toggle).toHaveAttribute('aria-label', 'Pause autoplay');
    // Started by the user with focus inside: it rotates although focus stays on the button.
    await advances(page);
  });

  test('the play/pause button carries no aria-pressed: its name says the action', async ({
    page,
  }) => {
    await setContent(page, AUTOPLAY);
    const toggle = page.locator('[data-part="play-pause-button"]');
    await expect(toggle).not.toHaveAttribute('aria-pressed', /.*/);
    await expect(toggle).toHaveAttribute('data-state', 'playing');
  });

  test('autoplay is reactive', async ({ page, isMobile }) => {
    test.skip(isMobile, 'no pointer involved; desktop is enough');
    await setContent(page, AUTOPLAY);
    const el = page.locator('empty-tortilla-carousel');
    await el.evaluate((c: any) => (c.autoplay = false));
    await expect(page.locator('[data-part="play-pause-button"]')).toHaveCount(0);
    expect(await staysOn(page)).toBe(true);
    await el.evaluate((c: any) => (c.autoplay = true));
    await expect(page.locator('[data-part="play-pause-button"]')).toHaveAttribute(
      'aria-label',
      'Pause autoplay',
    );
    await advances(page);
    // A long interval: no advance for a while.
    await el.evaluate((c: any) => (c.autoplayInterval = 60000));
    expect(await staysOn(page)).toBe(true);
  });

  test.describe('reduced motion', () => {
    test('starts paused; an explicit press starts it', async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await setContent(page, AUTOPLAY);
      const toggle = page.locator('[data-part="play-pause-button"]');
      await expect(toggle).toHaveAttribute('aria-label', 'Start autoplay');
      expect(await staysOn(page, 700)).toBe(true);
      await toggle.focus();
      await page.keyboard.press('Enter');
      await expect(toggle).toHaveAttribute('aria-label', 'Pause autoplay');
      await advances(page);
    });
  });
});

test.describe('empty-tortilla-carousel autoplay touch', { tag: '@mobile' }, () => {
  test.skip(({ browserName }) => !hasTouchInput(browserName), NO_TOUCH_INPUT);
  test.use(TOUCH_CONTEXT);

  test('one tap on Pause pauses, and a tap outside does not resume', async ({ page }) => {
    await setContent(page, AUTOPLAY);
    const toggle = page.locator('[data-part="play-pause-button"]');
    await toggle.tap();
    await expect(toggle).toHaveAttribute('aria-label', 'Start autoplay');
    expect(await staysOn(page)).toBe(true);
    await page.locator('#outside').tap();
    expect(await staysOn(page)).toBe(true);
    await expect(toggle).toHaveAttribute('aria-label', 'Start autoplay');
  });
});

// ── Arrows at the ends (loop=false) ────────────────────────────────────────

test.describe('empty-tortilla-carousel ends', { tag: '@mobile' }, () => {
  test('Next keeps focus at the last slide', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-carousel aria-label="Test" loop="false">
        <empty-tortilla-carousel-slide>A</empty-tortilla-carousel-slide>
        <empty-tortilla-carousel-slide>B</empty-tortilla-carousel-slide>
      </empty-tortilla-carousel>`,
    );
    const next = page.locator('[data-part="next-button"]');
    await next.focus();
    await page.keyboard.press('Enter');
    await expect(next).toBeFocused();
    await expect(next).toHaveAttribute('aria-disabled', 'true');
    await page.keyboard.press('Enter');
    // negative check: Enter on the disabled Next moves nothing
    await page.waitForTimeout(100);
    expect(await activeIndex(page)).toBe(1);
    await expect(next).toBeFocused();
  });
});

// ── Slides added and removed ───────────────────────────────────────────────

test.describe('empty-tortilla-carousel slide changes', { tag: '@mobile' }, () => {
  const indicators = (page: import('@playwright/test').Page) =>
    page.locator('[data-part="indicator"]');

  test('removing the active last slide activates the one before it', async ({ page }) => {
    await setContent(page, THREE_SLIDES);
    await page.locator('[data-part="indicator"]').nth(2).click();
    await page.evaluate(() =>
      document.querySelectorAll('empty-tortilla-carousel-slide')[2].remove(),
    );
    await expect(indicators(page)).toHaveCount(2);
    await expect.poll(() => activeIndex(page)).toBe(1);
    await expect(page.locator('[data-part="indicator"][tabindex="0"]')).toHaveCount(1);
    await expect(page.locator('empty-tortilla-carousel-slide:not([inert])')).toHaveCount(1);
  });

  test('reordering the slides keeps the shown slide and renumbers them', async ({ page }) => {
    await setContent(page, THREE_SLIDES);
    const changes = await spyOnEvent(page, 'emptyTortillaCarouselChange');
    // Move the shown first slide to the end.
    await page.evaluate(() => {
      const first = document.querySelector('empty-tortilla-carousel-slide')!;
      first.parentElement!.appendChild(first);
    });
    await expect.poll(() => activeIndex(page)).toBe(2);
    await expect(page.locator('empty-tortilla-carousel-slide').nth(2)).toHaveAttribute(
      'active',
      '',
    );
    await expect(
      page.locator('[data-empty-tortilla-component-name="carousel-slide"]').first(),
    ).toHaveAttribute('aria-label', '1 of 3');
    // Next wraps to the new first slide, not past it.
    await page.locator('[data-part="next-button"]').click();
    await expect.poll(() => activeIndex(page)).toBe(0);
    expect(await changes()).toEqual([0]);
  });

  test('removing a slide before the shown one keeps it shown, with no event', async ({ page }) => {
    await setContent(page, THREE_SLIDES);
    await page.locator('[data-part="indicator"]').nth(2).click();
    const changes = await spyOnEvent(page, 'emptyTortillaCarouselChange');
    await page.evaluate(() =>
      document.querySelectorAll('empty-tortilla-carousel-slide')[0].remove(),
    );
    await expect(indicators(page)).toHaveCount(2);
    await expect.poll(() => activeIndex(page)).toBe(1);
    await expect(
      page.locator(
        'empty-tortilla-carousel-slide[active] [data-empty-tortilla-component-name="carousel-slide"]',
      ),
    ).toHaveText('Slide 3');
    expect(await changes()).toEqual([]);
  });

  test('removing a later slide updates the indicators and position labels', async ({ page }) => {
    await setContent(page, THREE_SLIDES);
    await page.evaluate(() =>
      document.querySelectorAll('empty-tortilla-carousel-slide')[2].remove(),
    );
    await expect(indicators(page)).toHaveCount(2);
    await expect(
      page.locator('[data-empty-tortilla-component-name="carousel-slide"]').first(),
    ).toHaveAttribute('aria-label', '1 of 2');
    await page.locator('[data-part="next-button"]').click();
    await expect.poll(() => activeIndex(page)).toBe(1);
    await page.locator('[data-part="next-button"]').click();
    await expect.poll(() => activeIndex(page)).toBe(0);
  });

  test('after a DOM move, an appended slide gets an indicator and lands in the viewport', async ({
    page,
  }) => {
    await setContent(page, `<div id="a">${THREE_SLIDES}</div><div id="b"></div>`);
    await page.evaluate(() => {
      document.getElementById('b')!.appendChild(document.querySelector('empty-tortilla-carousel')!);
    });
    await page.evaluate(() => {
      const s = document.createElement('empty-tortilla-carousel-slide');
      s.id = 'late';
      s.textContent = 'Slide 4';
      document.querySelector('empty-tortilla-carousel')!.appendChild(s);
    });
    await expect(indicators(page)).toHaveCount(4);
    await expect(page.locator('[data-part="viewport"] > #late')).toHaveCount(1);
    await page.locator('[data-part="viewport"]').focus();
    await page.keyboard.press('End');
    await expect(
      page.locator('#late [data-empty-tortilla-component-name="carousel-slide"]'),
    ).toHaveAttribute('data-state', 'active');
  });
});

// ── Swipe ──────────────────────────────────────────────────────────────────

const SWIPE = (attrs = '') => `
  <style>
    empty-tortilla-carousel-slide { display: block; }
    empty-tortilla-carousel-slide[aria-hidden="true"] { display: none; }
    [data-part="viewport"] { width: 300px; }
    .s { height: 200px; background: #eee; }
  </style>
  <empty-tortilla-carousel aria-label="Test" ${attrs}>
    <empty-tortilla-carousel-slide><div class="s"><a id="link" href="#x">Link one</a></div></empty-tortilla-carousel-slide>
    <empty-tortilla-carousel-slide><div class="s">Two</div></empty-tortilla-carousel-slide>
    <empty-tortilla-carousel-slide><div class="s">Three</div></empty-tortilla-carousel-slide>
  </empty-tortilla-carousel>
  <div style="height: 3000px"></div>
`;

test.describe('empty-tortilla-carousel swipe', { tag: '@mobile' }, () => {
  test.skip(({ browserName }) => !hasTouchInput(browserName), NO_TOUCH_INPUT);
  test.use(TOUCH_CONTEXT);

  async function swipe(page: import('@playwright/test').Page, dx: number, dy = 0) {
    const box = (await page.locator('[data-part="viewport"]').boundingBox())!;
    const from = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    await touchDrag(page, from, { x: from.x + dx, y: from.y + dy });
  }

  // 140 px from the middle of a 300 px viewport: the finger lifts inside the slide it went down
  // on. 150 px lifted it on the viewport's far edge, one pixel outside, which WebKit's protocol
  // touch ends with a pointercancel (WEBKIT_TOUCH_HIT_TESTS) and the carousel rightly ignores.
  test('a swipe left goes to the next slide, a swipe right back', async ({ page }) => {
    await setContent(page, SWIPE());
    await swipe(page, -140);
    await expect.poll(() => activeIndex(page)).toBe(1);
    await swipe(page, 140);
    await expect.poll(() => activeIndex(page)).toBe(0);
    expect(
      await page
        .locator('[data-part="viewport"]')
        .evaluate((el) => getComputedStyle(el).touchAction),
    ).toBe('pan-y pinch-zoom');
  });

  // A control in a slide that drags sideways owns that drag: the slide must stay.
  const WITH = (control: string) => SWIPE().replace('<a id="link" href="#x">Link one</a>', control);

  test('a drag on a range input inside a slide moves the input, not the slide', async ({
    page,
  }) => {
    await setContent(page, WITH('<input id="r" type="range" value="0" style="width: 280px">'));
    const box = (await page.locator('#r').boundingBox())!;
    const y = box.y + box.height / 2;
    await touchDrag(page, { x: box.x + 5, y }, { x: box.x + 200, y });
    await expect.poll(async () => Number(await page.locator('#r').inputValue())).toBeGreaterThan(0);
    // negative check: the range took the drag, and the carousel did not move.
    await page.waitForTimeout(200);
    expect(await activeIndex(page)).toBe(0);
  });

  test('a stroke on a signature pad inside a slide draws, not swipes', async ({ page }) => {
    await setContent(
      page,
      WITH(
        '<empty-tortilla-signature-pad id="sp" width="280" height="150"></empty-tortilla-signature-pad>',
      ),
    );
    const box = (await page.locator('#sp canvas').boundingBox())!;
    const y = box.y + box.height / 2;
    await touchDrag(page, { x: box.x + 220, y }, { x: box.x + 20, y });
    // negative check: a stroke on the pad is not a swipe
    await page.waitForTimeout(200);
    expect(await activeIndex(page)).toBe(0);
  });

  test('a swipe on a nested carousel moves only the inner one', async ({ page }) => {
    await setContent(
      page,
      `
      <style>
        empty-tortilla-carousel-slide { display: block; }
        empty-tortilla-carousel-slide[aria-hidden="true"] { display: none; }
        [data-part="viewport"] { width: 300px; }
        .s { height: 200px; }
      </style>
      <empty-tortilla-carousel aria-label="Outer" id="outer">
        <empty-tortilla-carousel-slide>
          <empty-tortilla-carousel aria-label="Inner" id="inner">
            <empty-tortilla-carousel-slide><div class="s">i1</div></empty-tortilla-carousel-slide>
            <empty-tortilla-carousel-slide><div class="s">i2</div></empty-tortilla-carousel-slide>
          </empty-tortilla-carousel>
        </empty-tortilla-carousel-slide>
        <empty-tortilla-carousel-slide><div class="s">o2</div></empty-tortilla-carousel-slide>
      </empty-tortilla-carousel>`,
    );
    const changes = await spyOnEvent(page, 'emptyTortillaCarouselChange');
    const box = (await page.locator('#inner [data-part="viewport"]').boundingBox())!;
    const from = { x: box.x + 250, y: box.y + 50 };
    await touchDrag(page, from, { x: from.x - 150, y: from.y });
    const active = (id: string) =>
      page.evaluate(
        (id) =>
          Array.from(document.querySelectorAll(`#${id} [data-part="indicator"]`))
            .filter((b) => b.closest('empty-tortilla-carousel')!.id === id)
            .findIndex((b) => b.getAttribute('data-state') === 'active'),
        id,
      );
    await expect.poll(() => active('inner')).toBe(1);
    expect(await active('outer')).toBe(0);
    await expect.poll(async () => (await changes()).length).toBe(1);
  });

  test('RTL mirrors the swipe', async ({ page }) => {
    await setContent(page, `<div dir="rtl">${SWIPE()}</div>`);
    await swipe(page, 140);
    await expect.poll(() => activeIndex(page)).toBe(1);
  });

  test('a vertical swipe scrolls the page and leaves the slide', async ({ page }) => {
    test.skip(isWebKit(page), WEBKIT_NO_PAN);
    await setContent(page, SWIPE());
    await swipe(page, -20, -200);
    expect(await activeIndex(page)).toBe(0);
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  });

  test('a tap on a link inside a slide still clicks it', async ({ page }) => {
    await setContent(page, SWIPE());
    await page.locator('#link').tap();
    await expect.poll(() => page.evaluate(() => location.hash)).toBe('#x');
    expect(await activeIndex(page)).toBe(0);
  });

  test('swipe="false" turns it off', async ({ page }) => {
    await setContent(page, SWIPE('swipe="false"'));
    await swipe(page, -150);
    // negative check: with swipe off, the drag moves nothing
    await page.waitForTimeout(200);
    expect(await activeIndex(page)).toBe(0);
  });
});
