import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe, moveElement } from '../../../e2e-utils';

test.describe('empty-tortilla-avatar-group', () => {
  test('renders its outer element with all items visible when max is unset', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-avatar-group>
        <empty-tortilla-avatar name="Ada Lovelace"></empty-tortilla-avatar>
        <empty-tortilla-avatar name="Grace Hopper"></empty-tortilla-avatar>
      </empty-tortilla-avatar-group>`,
    );
    await expect(
      page.locator(
        'empty-tortilla-avatar-group > [data-empty-tortilla-component-name="avatar-group"]',
      ),
    ).toBeVisible();
    await expect(page.locator('empty-tortilla-avatar')).toHaveCount(2);
    await expect(page.locator('empty-tortilla-avatar[hidden]')).toHaveCount(0);
    await expect(page.locator('[data-part="overflow"]')).toHaveCount(0);
  });

  test('hides items beyond max and shows a +N overflow indicator', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-avatar-group max="2">
        <empty-tortilla-avatar name="Ada Lovelace"></empty-tortilla-avatar>
        <empty-tortilla-avatar name="Grace Hopper"></empty-tortilla-avatar>
        <empty-tortilla-avatar name="Katherine Johnson"></empty-tortilla-avatar>
        <empty-tortilla-avatar name="Margaret Hamilton"></empty-tortilla-avatar>
      </empty-tortilla-avatar-group>`,
    );
    // 4 real items + the overflow indicator's own inner avatar = 5 in the DOM.
    await expect(page.locator('empty-tortilla-avatar')).toHaveCount(5);
    const hiddenItems = page.locator(
      'empty-tortilla-avatar-group > [data-empty-tortilla-component-name="avatar-group"] > empty-tortilla-avatar[hidden]',
    );
    await expect(hiddenItems).toHaveCount(2);
    // Actually visually hidden, not just attribute-tagged — see the inline-style
    // regression test below for why this can't be assumed from the attribute alone.
    await expect(hiddenItems.first()).toBeHidden();
    await expect(hiddenItems.last()).toBeHidden();
    const overflow = page.locator('[data-part="overflow"]');
    await expect(overflow).toBeVisible();
    await expect(overflow).toContainText('+2');
  });

  test('overflow indicator is a real button, focusable and labeled', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-avatar-group max="1">
        <empty-tortilla-avatar name="Ada Lovelace"></empty-tortilla-avatar>
        <empty-tortilla-avatar name="Grace Hopper"></empty-tortilla-avatar>
        <empty-tortilla-avatar name="Katherine Johnson"></empty-tortilla-avatar>
      </empty-tortilla-avatar-group>`,
    );
    const overflow = page.locator('[data-part="overflow"]');
    await expect(overflow).toHaveJSProperty('tagName', 'BUTTON');
    await expect(overflow).toHaveAttribute('aria-label', '+2 more');
    await overflow.focus();
    await expect(overflow).toBeFocused();
  });

  test('clicking the overflow indicator emits emptyTortillaAvatarGroupOverflowClick with the count', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-avatar-group max="1" id="group">
        <empty-tortilla-avatar name="Ada Lovelace"></empty-tortilla-avatar>
        <empty-tortilla-avatar name="Grace Hopper"></empty-tortilla-avatar>
        <empty-tortilla-avatar name="Katherine Johnson"></empty-tortilla-avatar>
      </empty-tortilla-avatar-group>`,
    );
    const events = await page.evaluate(() => {
      return new Promise<{ count: number }[]>((resolve) => {
        const group = document.getElementById('group')!;
        const seen: { count: number }[] = [];
        group.addEventListener('emptyTortillaAvatarGroupOverflowClick', (e) => {
          seen.push((e as CustomEvent<{ count: number }>).detail);
          resolve(seen);
        });
        (group.querySelector('[data-part="overflow"]') as HTMLElement).click();
      });
    });
    expect(events).toEqual([{ count: 2 }]);
  });

  test('Enter and Space activate the overflow button (native button behavior)', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-avatar-group max="1" id="group">
        <empty-tortilla-avatar name="Ada Lovelace"></empty-tortilla-avatar>
        <empty-tortilla-avatar name="Grace Hopper"></empty-tortilla-avatar>
      </empty-tortilla-avatar-group>`,
    );
    await page.evaluate(() => {
      (window as any).__clicks = 0;
      document
        .getElementById('group')!
        .addEventListener(
          'emptyTortillaAvatarGroupOverflowClick',
          () => ((window as any).__clicks += 1),
        );
    });
    await page.locator('[data-part="overflow"]').focus();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Space');
    const clicks = await page.evaluate(() => (window as any).__clicks);
    expect(clicks).toBe(2);
  });

  test('hidden items stay visually hidden even when consumer CSS sets display on the item tag', async ({
    page,
  }) => {
    // Regression test: an unconditional `display` rule on the item tag has higher
    // CSS specificity than the UA stylesheet's `[hidden] { display: none }` rule,
    // so the `hidden` attribute alone isn't enough — the component must also set
    // an inline style, which wins the cascade regardless of external rule specificity.
    await setContent(
      page,
      `<style>
        empty-tortilla-avatar { display: flex; }
      </style>
      <empty-tortilla-avatar-group max="1">
        <empty-tortilla-avatar name="Ada Lovelace"></empty-tortilla-avatar>
        <empty-tortilla-avatar name="Grace Hopper"></empty-tortilla-avatar>
      </empty-tortilla-avatar-group>`,
    );
    const hidden = page.locator('empty-tortilla-avatar[hidden]');
    await expect(hidden).toHaveCount(1);
    await expect(hidden).toBeHidden();
  });

  test('overflow slot content overrides the +N fallback', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-avatar-group max="1">
        <empty-tortilla-avatar name="Ada Lovelace"></empty-tortilla-avatar>
        <empty-tortilla-avatar name="Grace Hopper"></empty-tortilla-avatar>
        <span slot="overflow">More…</span>
      </empty-tortilla-avatar-group>`,
    );
    await expect(page.locator('[data-part="overflow"]')).toContainText('More…');
  });

  test('dynamically added children are picked up (MutationObserver)', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-avatar-group max="2" id="group">
        <empty-tortilla-avatar name="Ada Lovelace"></empty-tortilla-avatar>
        <empty-tortilla-avatar name="Grace Hopper"></empty-tortilla-avatar>
      </empty-tortilla-avatar-group>`,
    );
    await expect(page.locator('[data-part="overflow"]')).toHaveCount(0);

    await page.evaluate(() => {
      const group = document.getElementById('group')!;
      const avatar = document.createElement('empty-tortilla-avatar');
      avatar.setAttribute('name', 'Katherine Johnson');
      group.appendChild(avatar);
    });

    await expect(page.locator('[data-part="overflow"]')).toBeVisible();
    await expect(page.locator('[data-part="overflow"]')).toContainText('+1');
  });

  test('overflowAction="expand" toggles the hidden avatars in place', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-avatar-group max="2" overflow-action="expand" id="group">
        <empty-tortilla-avatar name="Ada Lovelace"></empty-tortilla-avatar>
        <empty-tortilla-avatar name="Grace Hopper"></empty-tortilla-avatar>
        <empty-tortilla-avatar name="Katherine Johnson"></empty-tortilla-avatar>
        <empty-tortilla-avatar name="Margaret Hamilton"></empty-tortilla-avatar>
      </empty-tortilla-avatar-group>`,
    );
    const items = page.locator(
      'empty-tortilla-avatar-group > [data-empty-tortilla-component-name="avatar-group"] > empty-tortilla-avatar',
    );
    const overflow = page.locator('[data-part="overflow"]');
    await expect(items.nth(3)).toBeHidden();
    await expect(overflow).toHaveAttribute('aria-expanded', 'false');

    await overflow.click();
    await expect(items.nth(2)).toBeVisible();
    await expect(items.nth(3)).toBeVisible();
    await expect(overflow).toHaveAttribute('aria-expanded', 'true');
    // Both faces of the indicator are in the DOM; only one is ever visible, so
    // assert on visibility rather than on the button's (combined) text content.
    await expect(page.locator('[data-part="overflow-collapse"]')).toBeVisible();
    await expect(page.locator('[data-part="overflow-collapse"]')).toHaveText('Show fewer');
    await expect(page.locator('[data-part="overflow-count"]')).toBeHidden();
    await expect(page.locator('#group')).toHaveAttribute('open', '');

    await overflow.click();
    await expect(items.nth(3)).toBeHidden();
    await expect(page.locator('[data-part="overflow-count"]')).toBeVisible();
    await expect(page.locator('[data-part="overflow-count"]')).toHaveText('+2');
    await expect(page.locator('[data-part="overflow-collapse"]')).toBeHidden();
    await expect(page.locator('#group')).not.toHaveAttribute('open', '');
  });

  test('Enter on the expand indicator toggles it and emits the change event', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-avatar-group max="1" overflow-action="expand" id="group">
        <empty-tortilla-avatar name="Ada Lovelace"></empty-tortilla-avatar>
        <empty-tortilla-avatar name="Grace Hopper"></empty-tortilla-avatar>
      </empty-tortilla-avatar-group>`,
    );
    await page.evaluate(() => {
      (window as any).__changes = [];
      document
        .getElementById('group')!
        .addEventListener('emptyTortillaAvatarGroupOpenChange', (e) =>
          (window as any).__changes.push((e as CustomEvent).detail),
        );
    });
    const overflow = page.locator('[data-part="overflow"]');
    await overflow.focus();
    await expect(overflow).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(
      page
        .locator(
          'empty-tortilla-avatar-group > [data-empty-tortilla-component-name="avatar-group"] > empty-tortilla-avatar',
        )
        .nth(1),
    ).toBeVisible();
    await page.keyboard.press('Enter');
    expect(await page.evaluate(() => (window as any).__changes)).toEqual([true, false]);
  });

  test('overflowAction="dialog" opens a modal listing the hidden names, Escape closes it', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-avatar-group max="1" overflow-action="dialog" id="group">
        <empty-tortilla-avatar name="Ada Lovelace"></empty-tortilla-avatar>
        <empty-tortilla-avatar name="Grace Hopper"></empty-tortilla-avatar>
        <empty-tortilla-avatar name="Katherine Johnson"></empty-tortilla-avatar>
      </empty-tortilla-avatar-group>`,
    );
    const panel = page.locator('empty-tortilla-dialog [data-part="panel"]');
    await expect(panel).toBeHidden();

    await page.locator('[data-part="overflow"]').click();
    await expect(panel).toBeVisible();
    await expect(panel).toContainText('2 more');
    await expect(page.locator('[data-part="overflow-item"]')).toHaveText([
      'Grace Hopper',
      'Katherine Johnson',
    ]);
    await expect(page.locator('#group')).toHaveAttribute('open', '');
    // The row itself stays collapsed — the dialog is the reveal.
    await expect(
      page.locator(
        'empty-tortilla-avatar-group > [data-empty-tortilla-component-name="avatar-group"] empty-tortilla-avatar[hidden]',
      ),
    ).toHaveCount(2);

    await page.keyboard.press('Escape');
    await expect(panel).toBeHidden();
    await expect(page.locator('#group')).not.toHaveAttribute('open', '');
  });

  test('overflowAction="popover" opens an anchored panel and closes on outside click', async ({
    page,
  }) => {
    await setContent(
      page,
      // The popover panel is unstyled (headless) so it spans the viewport width and
      // would swallow a click on an in-flow button — park the outside target in a
      // fixed corner the panel can't reach.
      `<style>
        empty-tortilla-popover [data-part="panel"] { width: 160px; background: #fff; }
        #outside { position: fixed; bottom: 8px; right: 8px; }
      </style>
      <empty-tortilla-avatar-group max="1" overflow-action="popover" id="group">
        <empty-tortilla-avatar name="Ada Lovelace"></empty-tortilla-avatar>
        <empty-tortilla-avatar name="Grace Hopper"></empty-tortilla-avatar>
      </empty-tortilla-avatar-group>
      <button id="outside">outside</button>`,
    );
    const panel = page.locator('empty-tortilla-popover [data-part="panel"]');
    await expect(panel).toBeHidden();

    await page.locator('[data-part="overflow"]').click();
    await expect(panel).toBeVisible();
    await expect(panel).toContainText('Grace Hopper');
    await expect(page.locator('#group')).toHaveAttribute('open', '');

    await page.locator('#outside').click();
    await expect(panel).toBeHidden();
    await expect(page.locator('#group')).not.toHaveAttribute('open', '');
  });

  test('overflow-content slot replaces the fallback list in the panel', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-avatar-group max="1" overflow-action="dialog">
        <empty-tortilla-avatar name="Ada Lovelace"></empty-tortilla-avatar>
        <empty-tortilla-avatar name="Grace Hopper"></empty-tortilla-avatar>
        <div slot="overflow-content">Everyone is in the team page</div>
      </empty-tortilla-avatar-group>`,
    );
    await page.locator('[data-part="overflow"]').click();
    const panel = page.locator('empty-tortilla-dialog [data-part="panel"]');
    await expect(panel).toContainText('Everyone is in the team page');
    await expect(page.locator('[data-part="overflow-list"]')).toHaveCount(0);
  });

  test('avatars inside overflow-content are panel content, not group items', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-avatar-group max="2" overflow-action="dialog" id="group">
        <empty-tortilla-avatar name="Ada Lovelace"></empty-tortilla-avatar>
        <empty-tortilla-avatar name="Grace Hopper"></empty-tortilla-avatar>
        <empty-tortilla-avatar name="Katherine Johnson"></empty-tortilla-avatar>
        <ul slot="overflow-content">
          <li><empty-tortilla-avatar name="Katherine Johnson"></empty-tortilla-avatar></li>
        </ul>
      </empty-tortilla-avatar-group>`,
    );
    // 3 items, 2 shown → "+1". The avatar in the panel content must not push it to "+2".
    await expect(page.locator('[data-part="overflow"]')).toContainText('+1');
    await page.locator('[data-part="overflow"]').click();
    const panelAvatar = page.locator('empty-tortilla-dialog [data-part="panel"] li');
    await expect(panelAvatar).toBeVisible();
    await expect(panelAvatar).toHaveText('KJ');
  });

  test('setting the open property drives the expand without a click', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-avatar-group max="1" overflow-action="expand" id="group">
        <empty-tortilla-avatar name="Ada Lovelace"></empty-tortilla-avatar>
        <empty-tortilla-avatar name="Grace Hopper"></empty-tortilla-avatar>
      </empty-tortilla-avatar-group>`,
    );
    const second = page
      .locator(
        'empty-tortilla-avatar-group > [data-empty-tortilla-component-name="avatar-group"] > empty-tortilla-avatar',
      )
      .nth(1);
    await expect(second).toBeHidden();
    await page.evaluate(() => ((document.getElementById('group') as any).open = true));
    await expect(second).toBeVisible();
  });

  test('axe audit passes with the expand action open', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-avatar-group max="1" overflow-action="expand" open>
        <empty-tortilla-avatar name="Ada Lovelace"></empty-tortilla-avatar>
        <empty-tortilla-avatar name="Grace Hopper"></empty-tortilla-avatar>
        <span slot="collapse">&minus;</span>
      </empty-tortilla-avatar-group>`,
    );
    // The collapse slot renders even though the group starts expanded — the two
    // faces are both in the first render, so relocation happens once.
    await expect(page.locator('[data-part="overflow-collapse"]')).toHaveText('\u2212');
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes with the dialog action open', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-avatar-group max="1" overflow-action="dialog">
        <empty-tortilla-avatar name="Ada Lovelace"></empty-tortilla-avatar>
        <empty-tortilla-avatar name="Grace Hopper"></empty-tortilla-avatar>
      </empty-tortilla-avatar-group>`,
    );
    await page.locator('[data-part="overflow"]').click();
    await expect(page.locator('empty-tortilla-dialog [data-part="panel"]')).toBeVisible();
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-avatar-group max="2">
        <empty-tortilla-avatar name="Ada Lovelace"></empty-tortilla-avatar>
        <empty-tortilla-avatar name="Grace Hopper"></empty-tortilla-avatar>
        <empty-tortilla-avatar name="Katherine Johnson"></empty-tortilla-avatar>
      </empty-tortilla-avatar-group>`,
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('visual: avatar-group-default', async ({ page }) => {
    // Styling targets [data-empty-tortilla-component-name="avatar-group"] (the div that actually receives the
    // relocated avatar children), not the empty-tortilla-avatar-group host tag
    // itself — its default display doesn't reach descendants two levels deep.
    await setContent(
      page,
      `<style>
        #default-demo { background: #e5e7eb; padding: 12px; display: inline-flex; }
        #default-demo [data-empty-tortilla-component-name="avatar-group"] { display: flex; }
        #default-demo empty-tortilla-avatar {
          display: flex; align-items: center; justify-content: center;
          width: 32px; height: 32px; border: 2px solid white; border-radius: 9999px;
          background: #c7d2fe; font: 12px sans-serif;
        }
        #default-demo empty-tortilla-avatar + empty-tortilla-avatar { margin-left: -8px; }
      </style>
      <empty-tortilla-avatar-group id="default-demo">
        <empty-tortilla-avatar name="Ada Lovelace"></empty-tortilla-avatar>
        <empty-tortilla-avatar name="Grace Hopper"></empty-tortilla-avatar>
        <empty-tortilla-avatar name="Katherine Johnson"></empty-tortilla-avatar>
      </empty-tortilla-avatar-group>`,
    );
    await expect(page).toHaveScreenshot('avatar-group-default.png');
  });

  test('visual: avatar-group-with-overflow', async ({ page }) => {
    await setContent(
      page,
      `<style>
        #overflow-demo { background: #e5e7eb; padding: 12px; display: inline-flex; }
        #overflow-demo [data-empty-tortilla-component-name="avatar-group"] { display: flex; }
        #overflow-demo empty-tortilla-avatar {
          display: flex; align-items: center; justify-content: center;
          width: 32px; height: 32px; border: 2px solid white; border-radius: 9999px;
          background: #c7d2fe; font: 12px sans-serif;
        }
        #overflow-demo empty-tortilla-avatar + empty-tortilla-avatar { margin-left: -8px; }
        #overflow-demo [data-part="overflow"] {
          all: unset; cursor: pointer; margin-left: -8px;
        }
        #overflow-demo [data-part="overflow"] empty-tortilla-avatar { background: #d1d5db; }
      </style>
      <empty-tortilla-avatar-group id="overflow-demo" max="3">
        <empty-tortilla-avatar name="Ada Lovelace"></empty-tortilla-avatar>
        <empty-tortilla-avatar name="Grace Hopper"></empty-tortilla-avatar>
        <empty-tortilla-avatar name="Katherine Johnson"></empty-tortilla-avatar>
        <empty-tortilla-avatar name="Margaret Hamilton"></empty-tortilla-avatar>
        <empty-tortilla-avatar name="Hedy Lamarr"></empty-tortilla-avatar>
      </empty-tortilla-avatar-group>`,
    );
    await expect(page).toHaveScreenshot('avatar-group-with-overflow.png');
  });
});

test.describe('empty-tortilla-avatar-group children changing after load', () => {
  const FIVE = `<empty-tortilla-avatar-group max="3" overflow-action="popover" id="group">
    <empty-tortilla-avatar name="Ada Lovelace"></empty-tortilla-avatar>
    <empty-tortilla-avatar name="Grace Hopper"></empty-tortilla-avatar>
    <empty-tortilla-avatar name="Alan Turing"></empty-tortilla-avatar>
    <empty-tortilla-avatar name="Edsger Dijkstra"></empty-tortilla-avatar>
    <empty-tortilla-avatar name="Barbara Liskov"></empty-tortilla-avatar>
  </empty-tortilla-avatar-group>`;
  const visibleNames = (page: import('@playwright/test').Page) =>
    page.evaluate(() =>
      Array.from(document.querySelectorAll('#group empty-tortilla-avatar[name]'))
        .filter((a) => !a.closest('[data-part="overflow"]') && !a.hasAttribute('hidden'))
        .map((a) => a.getAttribute('name')),
    );

  test('removing an avatar re-counts the overflow and the hidden list', async ({ page }) => {
    await setContent(page, FIVE);
    await expect(page.locator('[data-part="overflow"]')).toHaveAttribute('aria-label', '+2 more');
    await page.evaluate(() => document.querySelector('[name="Ada Lovelace"]')!.remove());
    await expect(page.locator('[data-part="overflow"]')).toHaveAttribute('aria-label', '+1 more');
    expect(await visibleNames(page)).toEqual(['Grace Hopper', 'Alan Turing', 'Edsger Dijkstra']);
    await page.evaluate(() => document.querySelector('[name="Barbara Liskov"]')!.remove());
    await expect(page.locator('[data-part="overflow"]')).toHaveCount(0);
    await expect(page.locator('[data-part="overflow-item"]')).toHaveCount(0);
  });

  test('after the group is moved, avatars added to it are still counted', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-avatar-group max="2" id="group">
        <empty-tortilla-avatar name="Ada Lovelace"></empty-tortilla-avatar>
        <empty-tortilla-avatar name="Grace Hopper"></empty-tortilla-avatar>
      </empty-tortilla-avatar-group>`,
    );
    await moveElement(page, '#group');
    await page.evaluate(() => {
      const group = document.getElementById('group')!;
      for (const n of ['Third', 'Fourth']) {
        const a = document.createElement('empty-tortilla-avatar');
        a.setAttribute('name', n);
        group.appendChild(a);
      }
    });
    await expect(page.locator('[data-part="overflow"]')).toContainText('+2');
    expect(await visibleNames(page)).toEqual(['Ada Lovelace', 'Grace Hopper']);
  });

  test('appended avatars keep insertion order and the newest is the hidden one', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-avatar-group max="3" id="group">
        <empty-tortilla-avatar name="Ada"></empty-tortilla-avatar>
        <empty-tortilla-avatar name="Grace"></empty-tortilla-avatar>
      </empty-tortilla-avatar-group>`,
    );
    await page.evaluate(() => {
      const group = document.getElementById('group')!;
      for (const n of ['Third', 'Fourth']) {
        const a = document.createElement('empty-tortilla-avatar');
        a.setAttribute('name', n);
        group.appendChild(a);
      }
    });
    await expect(page.locator('[data-part="overflow"]')).toContainText('+1');
    const order = await page.evaluate(() =>
      Array.from(document.querySelectorAll('#group empty-tortilla-avatar[name]')).map((a) =>
        a.getAttribute('name'),
      ),
    );
    expect(order).toEqual(['Ada', 'Grace', 'Third', 'Fourth']);
    expect(await visibleNames(page)).toEqual(['Ada', 'Grace', 'Third']);
  });
});

test.describe('empty-tortilla-avatar-group panel content', () => {
  for (const action of ['dialog', 'popover'] as const) {
    test(`${action}: a tooltip closing inside the panel does not close the panel`, async ({
      page,
    }) => {
      await setContent(
        page,
        `<style>empty-tortilla-popover [data-part="panel"] { width: 220px; background: #fff; }</style>
        <empty-tortilla-avatar-group max="1" overflow-action="${action}" id="group">
          <empty-tortilla-avatar name="Ada Lovelace"></empty-tortilla-avatar>
          <empty-tortilla-avatar name="Grace Hopper"></empty-tortilla-avatar>
          <div slot="overflow-content">
            <empty-tortilla-tooltip content="Remove Grace">
              <button slot="trigger" id="first">Remove</button>
            </empty-tortilla-tooltip>
            <button id="second">Message</button>
          </div>
        </empty-tortilla-avatar-group>`,
      );
      const panel = action === 'dialog' ? 'emptyTortillaDialog' : 'emptyTortillaPopover';
      await page.evaluate((panel) => {
        (window as any).leaked = [];
        for (const name of [`${panel}Open`, `${panel}Close`])
          document
            .getElementById('group')!
            .addEventListener(name, (e) =>
              (window as any).leaked.push(`${name}:${(e.target as Element).tagName.toLowerCase()}`),
            );
      }, panel);
      await page.locator('[data-part="overflow"]').focus();
      await page.keyboard.press('Enter');
      await expect(page.locator('#group')).toHaveAttribute('open', '');
      await page.locator('#first').focus();
      await page.keyboard.press('Tab');
      await expect(page.locator('#second')).toBeFocused();
      await expect(page.locator('#group')).toHaveAttribute('open', '');
      // The group only ignores events that are not its panel's; none is swallowed, so a page
      // listening for the panel's own open still hears it.
      const leaked: string[] = await page.evaluate(() => (window as any).leaked);
      expect(leaked).toContain(`${panel}Open:empty-tortilla-${action}`);
    });
  }

  test('the hidden-names list reads names set as properties', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-avatar-group max="2" overflow-action="popover" id="group"></empty-tortilla-avatar-group>`,
    );
    await page.evaluate(async () => {
      const group = document.getElementById('group')!;
      for (const name of ['Ada Lovelace', 'Grace Hopper', 'Alan Turing', 'Edsger Dijkstra']) {
        const a = document.createElement('empty-tortilla-avatar') as any;
        a.name = name;
        group.appendChild(a);
      }
    });
    await expect(page.locator('[data-part="overflow"]')).toHaveAttribute('aria-label', '+2 more');
    await page.locator('[data-part="overflow"]').click();
    await expect(page.locator('[data-part="overflow-item"]')).toHaveText([
      'Alan Turing',
      'Edsger Dijkstra',
    ]);
  });

  test('a height-capped fallback list is keyboard-scrollable', async ({ page }) => {
    await setContent(
      page,
      `<style>
        empty-tortilla-popover [data-part="panel"] { width: 220px; background: #fff; }
        .capped { max-height: 40px; overflow-y: auto; margin: 0; }
      </style>
      <empty-tortilla-avatar-group max="1" overflow-action="popover" overflow-list-class="capped" id="group">
        <empty-tortilla-avatar name="Ada Lovelace"></empty-tortilla-avatar>
        <empty-tortilla-avatar name="Grace Hopper"></empty-tortilla-avatar>
        <empty-tortilla-avatar name="Alan Turing"></empty-tortilla-avatar>
        <empty-tortilla-avatar name="Edsger Dijkstra"></empty-tortilla-avatar>
        <empty-tortilla-avatar name="Barbara Liskov"></empty-tortilla-avatar>
      </empty-tortilla-avatar-group>`,
    );
    await page.locator('[data-part="overflow"]').click();
    const list = page.locator('[data-part="overflow-list"]');
    await expect(list).toBeVisible();
    await expect(list).toHaveAttribute('tabindex', '0');
    await expect(list).toHaveAttribute('aria-label', '4 more');
    // Still a list: the items keep their list semantics.
    await expect(list).not.toHaveAttribute('role', /.*/);
    const results = await runAxe(page);
    expect(results.violations.map((v) => v.id)).toEqual([]);
  });
});
