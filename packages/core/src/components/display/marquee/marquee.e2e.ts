import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe } from '../../../e2e-utils';

test.describe('empty-tortilla-marquee', () => {
  test('renders the slotted content and a clone for the seamless loop', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-marquee><span>Breaking news</span></empty-tortilla-marquee>',
    );
    await expect(page.locator('[data-part="content"]')).toHaveText('Breaking news');
    await expect(page.locator('[data-part="content-clone"]')).toHaveText('Breaking news');
    await expect(page.locator('[data-part="content-clone"]')).toHaveAttribute(
      'aria-hidden',
      'true',
    );
  });

  test('data-state is "animating" and the track actually translates over time', async ({
    page,
  }) => {
    await setContent(
      page,
      '<empty-tortilla-marquee speed="500"><span>Scrolling text here</span></empty-tortilla-marquee>',
    );
    await expect(page.locator('[data-empty-tortilla-component-name="marquee"]')).toHaveAttribute(
      'data-state',
      'animating',
    );
    const readTransform = () =>
      page.locator('[data-part="track"]').evaluate((el) => getComputedStyle(el).transform);
    const t1 = await readTransform();
    await expect.poll(readTransform).not.toBe(t1);
  });

  test('disableAnimations renders a single static copy with no clone', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-marquee disable-animations><span>Static text</span></empty-tortilla-marquee>',
    );
    await expect(page.locator('[data-empty-tortilla-component-name="marquee"]')).toHaveAttribute(
      'data-state',
      'static',
    );
    await expect(page.locator('[data-part="content-clone"]')).toHaveCount(0);
  });

  test('respects prefers-reduced-motion: reduce automatically', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await setContent(
      page,
      '<empty-tortilla-marquee><span>Should not animate</span></empty-tortilla-marquee>',
    );
    await expect(page.locator('[data-empty-tortilla-component-name="marquee"]')).toHaveAttribute(
      'data-state',
      'static',
    );
    await expect(page.locator('[data-part="content-clone"]')).toHaveCount(0);
  });

  test('direction="right" scrolls the opposite way from the default', async ({ page }) => {
    await setContent(
      page,
      `<div style="width: 200px;">
        <empty-tortilla-marquee id="left-marquee" speed="300"><span>Content text</span></empty-tortilla-marquee>
        <empty-tortilla-marquee id="right-marquee" direction="right" speed="300"><span>Content text</span></empty-tortilla-marquee>
      </div>`,
    );
    // Two early moments of each loop, set on the paused animation: the loops repeat every few
    // hundred ms, so a wall-clock wait would compare arbitrary phases.
    const travel = (sel: string) =>
      page.locator(`${sel} [data-part="track"]`).evaluate((el) => {
        const anim = (el as HTMLElement).getAnimations()[0];
        anim.pause();
        const x = (t: number) => {
          anim.currentTime = t;
          return new DOMMatrix(getComputedStyle(el).transform).m41;
        };
        return x(120) - x(40);
      });
    // Left moves toward negative X, right toward positive X.
    expect(await travel('#left-marquee')).toBeLessThan(0);
    expect(await travel('#right-marquee')).toBeGreaterThan(0);
  });

  test('pauseOnHover pauses the animation while hovered', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-marquee pause-on-hover speed="300"><span>Hover to pause</span></empty-tortilla-marquee>',
    );
    await page.locator('[data-empty-tortilla-component-name="marquee"]').hover();
    // A paused animation holds still once the pause has applied (it is pending until the next
    // frame, and WebKit keeps moving it until then).
    const track = page.locator('[data-part="track"]');
    await expect
      .poll(() =>
        track.evaluate((el) => {
          const a = el.getAnimations()[0];
          return a.playState === 'paused' && !a.pending;
        }),
      )
      .toBe(true);
    const readX = () =>
      track.evaluate((el) => {
        const m = new DOMMatrix(getComputedStyle(el).transform);
        return m.m41;
      });
    const x1 = await readX();
    // negative check: the paused track does not move
    await page.waitForTimeout(150);
    const x2 = await readX();
    expect(x1).toBe(x2);
  });

  test('changing speed live recomputes the running animation duration', async ({ page }) => {
    // speed/direction/gap all feed the animation's duration/keyframe math but,
    // without their own @Watch, a live change (e.g. from a Storybook Controls
    // panel) silently left the already-running animation untouched forever.
    await setContent(
      page,
      '<empty-tortilla-marquee speed="40"><span>Live speed change</span></empty-tortilla-marquee>',
    );
    const getDuration = () =>
      page.locator('[data-part="track"]').evaluate((el) => {
        const anim = (el as HTMLElement).getAnimations()[0];
        return anim ? (anim.effect as AnimationEffect).getComputedTiming().duration : null;
      });
    const before = await getDuration();
    expect(typeof before).toBe('number');

    await page.locator('empty-tortilla-marquee').evaluate((el) => {
      (el as unknown as { speed: number }).speed = 400;
    });
    const after = await getDuration();
    expect(after).toBeLessThan(before as number);
  });

  test('changing direction live reverses which way the track moves', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-marquee speed="400"><span>Direction change</span></empty-tortilla-marquee>',
    );
    // Travel between two early moments of the (paused) loop: a wall-clock wait can straddle
    // the loop's wrap, which reads as moving backwards.
    const travel = () =>
      page.locator('[data-part="track"]').evaluate((el) => {
        const anim = (el as HTMLElement).getAnimations()[0];
        anim.pause();
        const x = (t: number) => {
          anim.currentTime = t;
          return new DOMMatrix(getComputedStyle(el).transform).m41;
        };
        return x(120) - x(40);
      });
    expect(await travel()).toBeLessThan(0); // default "left": moving toward negative X

    await page.locator('empty-tortilla-marquee').evaluate((el) => {
      (el as unknown as { direction: string }).direction = 'right';
    });
    expect(await travel()).toBeGreaterThan(0); // "right": moving toward positive X
  });

  test('axe audit passes', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-marquee><span>Accessible content</span></empty-tortilla-marquee>',
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('visual: marquee-default', async ({ page }) => {
    await setContent(
      page,
      `<style>
        empty-tortilla-marquee { display: block; width: 300px; border: 1px solid #d1d5db; }
        empty-tortilla-marquee [data-part="content"] { padding: 8px 16px; font-family: sans-serif; white-space: nowrap; }
      </style>
      <empty-tortilla-marquee disable-animations><span>Static preview text</span></empty-tortilla-marquee>`,
    );
    await expect(page).toHaveScreenshot('marquee-default.png');
  });

  // ── The clone ────────────────────────────────────────────────────────────

  test('the clone is out of the tab order and carries no ids', async ({ page }) => {
    await setContent(
      page,
      `<button id="before">Before</button>
      <empty-tortilla-marquee>
        <a id="l1" href="#a">Acme</a> <label for="f1">Name</label><input id="f1" name="n" />
      </empty-tortilla-marquee>
      <button id="after">After</button>`,
    );
    await page.locator('#before').focus();
    const seen: boolean[] = [];
    // #l1, #f1, then straight to #after: the clone's copies are no tab stops.
    for (let i = 0; i < 3; i++) {
      await page.keyboard.press('Tab');
      seen.push(
        await page.evaluate(() => !!document.activeElement?.closest('[data-part="content-clone"]')),
      );
    }
    expect(seen).toEqual([false, false, false]);
    await expect(page.locator('#after')).toBeFocused();
    await expect(page.locator('[data-part="content-clone"] [id]')).toHaveCount(0);
    await expect(
      page.locator('[data-part="content-clone"] [for], [data-part="content-clone"] [name]'),
    ).toHaveCount(0);
    const results = await runAxe(page);
    expect(results.violations.map((v) => v.id)).not.toContain('aria-hidden-focus');
    expect(results.violations.map((v) => v.id)).not.toContain('duplicate-id');
  });

  test('composed library children are not rendered twice in the clone', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-marquee>
        <empty-tortilla-link href="#c">Initech</empty-tortilla-link>
        <empty-tortilla-badge>New</empty-tortilla-badge>
      </empty-tortilla-marquee>`,
    );
    await expect(page.locator('[data-part="content-clone"]')).toHaveCount(1);
    await expect(page.locator('[data-part="content-clone"] a a')).toHaveCount(0);
    const tags = await page
      .locator('[data-part="content-clone"]')
      .evaluate((c) => Array.from(c.querySelectorAll('*')).map((e) => e.tagName.toLowerCase()));
    expect(tags.filter((t) => t.startsWith('empty-tortilla-'))).toEqual([]);
    const [content, clone] = await page.evaluate(() =>
      ['content', 'content-clone'].map(
        (p) => document.querySelector(`[data-part="${p}"]`)!.getBoundingClientRect().width,
      ),
    );
    expect(Math.abs(content - clone)).toBeLessThanOrEqual(1);
  });

  // ── Static state ───────────────────────────────────────────────────────────

  test('reduced motion: an overflowing static box scrolls and is keyboard-reachable', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await setContent(
      page,
      `<empty-tortilla-marquee aria-label="Headlines" style="display:block;width:300px">
        <span style="display:inline-block;width:600px">Long headline that does not fit</span>
      </empty-tortilla-marquee>`,
    );
    const outer = page.locator('[data-empty-tortilla-component-name="marquee"]');
    await expect(outer).toHaveAttribute('data-state', 'static');
    expect(await outer.evaluate((el) => getComputedStyle(el).overflowX)).toBe('auto');
    await expect(outer).toHaveAttribute('tabindex', '0');
    await expect(outer).toHaveAttribute('role', 'region');
    await expect(outer).toHaveAttribute('aria-label', 'Headlines');
    await expect(page.locator('empty-tortilla-marquee')).not.toHaveAttribute('aria-label', /.*/);
    expect((await runAxe(page)).violations).toEqual([]);
    await outer.focus();
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => outer.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
  });

  test('static content that fits is not a tab stop', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-marquee disable-animations style="display:block;width:300px">
        <span>Short</span>
      </empty-tortilla-marquee>`,
    );
    const outer = page.locator('[data-empty-tortilla-component-name="marquee"]');
    await expect(outer).toHaveAttribute('data-state', 'static');
    await expect(outer).not.toHaveAttribute('tabindex', /.*/);
  });

  // ── RTL ──────────────────────────────────────────────────────────────────

  test('RTL keeps the box covered while it loops', async ({ page }) => {
    await setContent(
      page,
      `<div dir="rtl"><empty-tortilla-marquee speed="100" gap="20" style="display:block;width:300px">
        <span style="display:inline-block;width:500px">Right to left ticker content</span>
      </empty-tortilla-marquee></div>`,
    );
    for (const t of [500, 1400, 2300, 3200, 4100]) {
      const uncovered = await page.evaluate((time) => {
        const track = document.querySelector('[data-part="track"]') as HTMLElement;
        const anim = track.getAnimations()[0];
        anim.pause();
        anim.currentTime = time;
        const box = document
          .querySelector('[data-empty-tortilla-component-name="marquee"]')!
          .getBoundingClientRect();
        const rects = ['content', 'content-clone'].map((p) =>
          document.querySelector(`[data-part="${p}"]`)!.getBoundingClientRect(),
        );
        let covered = 0;
        for (let x = Math.floor(box.left); x < box.right; x++)
          if (rects.some((r) => x >= r.left && x < r.right)) covered++;
        return box.width - covered;
      }, t);
      expect(uncovered).toBeLessThanOrEqual(21);
    }
  });

  // ── Re-measuring ───────────────────────────────────────────────────────────

  test('a marquee hidden at load starts once it is shown', async ({ page }) => {
    await setContent(
      page,
      `<div id="panel" style="display:none"><empty-tortilla-marquee><span>Hidden at first</span></empty-tortilla-marquee></div>`,
    );
    const count = () =>
      page.locator('[data-part="track"]').evaluate((el) => el.getAnimations().length);
    expect(await count()).toBe(0);
    await page.evaluate(() => (document.getElementById('panel')!.style.display = 'block'));
    await expect.poll(count).toBe(1);
  });

  test('changed content is reflected in the clone', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-marquee><span id="headline">Old headline</span></empty-tortilla-marquee>`,
    );
    await page.evaluate(
      () => (document.getElementById('headline')!.textContent = 'New headline, longer'),
    );
    await expect(page.locator('[data-part="content-clone"]')).toHaveText('New headline, longer');
  });

  test('a CSS-length gap matches the loop distance', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-marquee gap="2rem"><span style="display:inline-block;width:200px">Ticker</span></empty-tortilla-marquee>`,
    );
    const distance = await page.locator('[data-part="track"]').evaluate((el) => {
      const kf = el.getAnimations()[0].effect as KeyframeEffect;
      const frames = kf.getKeyframes();
      const x = (f: Keyframe) => new DOMMatrix(String(f.transform)).m41;
      return Math.abs(x(frames[1]) - x(frames[0]));
    });
    expect(distance).toBeCloseTo(232, 0);
  });

  test('the animation survives a DOM move', async ({ page }) => {
    await setContent(
      page,
      `<div id="a"><empty-tortilla-marquee><span>Moving</span></empty-tortilla-marquee></div><div id="b"></div>`,
    );
    await page.evaluate(() =>
      document.getElementById('b')!.appendChild(document.querySelector('empty-tortilla-marquee')!),
    );
    await expect
      .poll(() =>
        page.locator('[data-part="track"]').evaluate((el) => el.getAnimations()[0]?.playState),
      )
      .toBe('running');
  });

  // ── Pause on focus ────────────────────────────────────────────────────────

  test('a link focused after it scrolled out of view is brought back into the box', async ({
    page,
  }) => {
    await setContent(
      page,
      `<button id="before">Before</button>
      <empty-tortilla-marquee speed="400" style="display:block;width:200px">
        <a id="l1" href="#a" style="white-space:nowrap">First link</a>
        <span style="display:inline-block;width:400px"></span>
        <a id="l2" href="#b" style="white-space:nowrap">Second link</a>
      </empty-tortilla-marquee>`,
    );
    // Put the loop where the first link has left the box on the left.
    await page.locator('[data-part="track"]').evaluate((el) => {
      const a = el.getAnimations()[0];
      a.pause();
      a.currentTime = (Number(a.effect!.getTiming().duration) || 0) * 0.4;
    });
    await page.locator('#l1').focus();
    const inside = await page.evaluate(() => {
      const box = document
        .querySelector('[data-empty-tortilla-component-name="marquee"]')!
        .getBoundingClientRect();
      const r = document.getElementById('l1')!.getBoundingClientRect();
      return r.left >= box.left - 1 && r.right <= box.right + 1;
    });
    expect(inside).toBe(true);
    expect(
      await page.locator('[data-part="track"]').evaluate((el) => el.getAnimations()[0]?.playState),
    ).toBe('paused');
  });

  test('paused stops the motion, and the pause button toggles it', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-marquee controls speed="300"><span>Stop me</span></empty-tortilla-marquee>',
    );
    const playState = () =>
      page.locator('[data-part="track"]').evaluate((el) => el.getAnimations()[0]?.playState);
    const button = page.locator('[data-part="play-pause-button"]');
    await expect(button).toHaveAccessibleName('Pause');
    // A real click at the button's spot: the moving track passes beneath it, never over it.
    await button.click();
    await expect(button).toHaveAccessibleName('Play');
    await expect.poll(playState).toBe('paused');
    // The pointer and focus stay on the button: hovering or focusing it holds nothing, so Play
    // starts the motion at once.
    await button.click();
    await expect(button).toHaveAccessibleName('Pause');
    await expect(button).toBeFocused();
    await expect.poll(playState).toBe('running');
    // Writing the prop works the same way.
    await page.locator('empty-tortilla-marquee').evaluate((el: any) => (el.paused = true));
    await expect.poll(playState).toBe('paused');
    await expect(button).toHaveAccessibleName('Play');
  });

  test('play-pause-button slot content replaces the glyph and stays out of the loop', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-marquee controls>
        <span slot="play-pause-button" class="icons">II</span>
        <span class="ticker">Ticker</span>
      </empty-tortilla-marquee>`,
    );
    const button = page.locator('[data-part="play-pause-button"]');
    await expect(button.locator('.icons')).toBeVisible();
    // The glyph is the slot's fallback, hidden once content is slotted.
    expect(await button.innerText()).not.toContain('⏸');
    await expect(button).toHaveAccessibleName('Pause');
    await expect(page.locator('[data-part="content"] .icons')).toHaveCount(0);
    await expect(page.locator('[data-part="content-clone"] .icons')).toHaveCount(0);
    await button.click();
    // Still the slotted content, now in the paused state the stylesheet can key on.
    await expect(button).toHaveAttribute('data-state', 'paused');
    await expect(button.locator('.icons')).toBeVisible();
  });

  test('the content slides beneath the pause button and never takes its clicks', async ({
    page,
  }) => {
    // A flex row, so the track starts beside the button rather than on a line of its own.
    await setContent(
      page,
      `<style>[data-empty-tortilla-component-name="marquee"] { display: flex; }</style>
      <empty-tortilla-marquee controls speed="400" style="display:block;width:300px">
        <span style="white-space:nowrap">A headline long enough to pass under the button</span>
      </empty-tortilla-marquee>`,
    );
    const button = page.locator('[data-part="play-pause-button"]');
    // Move the loop so the content sits where the button is.
    await page.locator('[data-part="track"]').evaluate((el) => {
      const a = el.getAnimations()[0];
      a.pause();
      a.currentTime = (Number(a.effect!.getTiming().duration) || 0) * 0.1;
    });
    const onTop = await button.evaluate((b) => {
      const r = b.getBoundingClientRect();
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return hit === b || b.contains(hit);
    });
    expect(onTop).toBe(true);
  });

  test('keyboard focus on the pause button does not pause; focus in the content does', async ({
    page,
  }) => {
    await setContent(
      page,
      `<button id="before">Before</button>
      <empty-tortilla-marquee controls><a id="l1" href="#a">Acme</a></empty-tortilla-marquee>`,
    );
    const playState = () =>
      page.locator('[data-part="track"]').evaluate((el) => el.getAnimations()[0]?.playState);
    await page.locator('#before').focus();
    await page.keyboard.press('Tab');
    await expect(page.locator('[data-part="play-pause-button"]')).toBeFocused();
    await expect.poll(playState).toBe('running');
    await page.keyboard.press('Tab');
    await expect(page.locator('#l1')).toBeFocused();
    await expect.poll(playState).toBe('paused');
    // Back to the button: the content lets go.
    await page.keyboard.press('Shift+Tab');
    await expect.poll(playState).toBe('running');
  });

  test('pause-on-hover="false" keeps it moving under the pointer', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-marquee pause-on-hover="false" speed="300"><span>Keep going</span></empty-tortilla-marquee>',
    );
    await page.locator('[data-empty-tortilla-component-name="marquee"]').hover();
    await expect
      .poll(() =>
        page.locator('[data-part="track"]').evaluate((el) => el.getAnimations()[0]?.playState),
      )
      .toBe('running');
  });

  test('keyboard focus inside pauses the loop, focus leaving resumes it', async ({ page }) => {
    await setContent(
      page,
      `<button id="before">Before</button>
      <empty-tortilla-marquee><a id="l1" href="#a">Acme</a></empty-tortilla-marquee>
      <button id="after">After</button>`,
    );
    const playState = () =>
      page.locator('[data-part="track"]').evaluate((el) => el.getAnimations()[0]?.playState);
    await page.locator('#before').focus();
    await page.keyboard.press('Tab');
    await expect(page.locator('#l1')).toBeFocused();
    await expect.poll(playState).toBe('paused');
    await page.keyboard.press('Tab');
    await expect.poll(playState).toBe('running');
  });
});
