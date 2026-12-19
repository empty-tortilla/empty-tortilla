import { test, expect, type Page } from '../../../e2e-fixtures';
import { setContent, runAxe, spyOnEvent, moveElement, afterFrames } from '../../../e2e-utils';

/**
 * Browser-level behaviour for `empty-tortilla-chat-scroller` — the observers and the real
 * scroll geometry mock-doc does not have: following on append, pausing on a scroll up, the
 * jump button, the anchored prepend and the top sentinel.
 */
const STYLE = `<style>
  empty-tortilla-chat-scroller { display: block; width: 320px; }
  [data-part="viewport"] { height: 200px; overflow: auto; }
  #thread { margin: 0; padding: 8px; list-style: none; }
  #thread li { height: 40px; margin: 0 0 8px; background: #eef; }
</style>`;
const THREAD = (attrs = '', rows = 12) =>
  `${STYLE}<empty-tortilla-chat-scroller id="cs" label="Team chat" ${attrs}>
    <ol id="thread">${Array.from({ length: rows }, (_, i) => `<li>Message ${i + 1}</li>`).join('')}</ol>
  </empty-tortilla-chat-scroller>`;

const viewport = (page: Page) => page.locator('[data-part="viewport"]');
const distance = (page: Page) =>
  viewport(page).evaluate((el) => el.scrollHeight - el.scrollTop - el.clientHeight);
const append = (page: Page, count = 1) =>
  page.evaluate((n) => {
    const list = document.querySelector('#thread')!;
    for (let i = 0; i < n; i++) {
      const li = document.createElement('li');
      li.textContent = `New ${list.children.length + 1}`;
      list.appendChild(li);
    }
  }, count);
const scrollTo = (page: Page, top: number) =>
  viewport(page).evaluate((el, t) => (el.scrollTop = t), top);

test.describe('empty-tortilla-chat-scroller', () => {
  test('starts at the end and keeps following as messages are appended', async ({ page }) => {
    await setContent(page, THREAD());
    await expect(page.locator('#cs')).toHaveAttribute('follow', '');
    expect(await distance(page)).toBeLessThanOrEqual(1);
    await append(page, 3);
    await expect.poll(() => distance(page)).toBeLessThanOrEqual(1);
    await expect(page.locator('[data-part="jump"]')).toBeHidden();
    await expect(page.locator('[data-part="content"]')).toHaveAttribute('role', 'log');
  });

  test('scrolling up pauses; appended messages count in the jump button; jump resumes', async ({
    page,
  }) => {
    await setContent(page, THREAD());
    const changes = await spyOnEvent(page, 'emptyTortillaChatScrollerChange');
    await scrollTo(page, 0);
    await expect(page.locator('#cs')).not.toHaveAttribute('follow', '');
    await expect(
      page.locator('#cs [data-empty-tortilla-component-name="chat-scroller"]'),
    ).toHaveAttribute('data-state', 'paused');
    await append(page, 2);
    const jump = page.locator('[data-part="jump"]');
    await expect(jump).toBeVisible();
    await expect(jump).toHaveText('Jump to latest (2)');
    // The reader stays where they were.
    expect(await viewport(page).evaluate((el) => el.scrollTop)).toBe(0);
    await expect(page.locator('[data-part="status"]')).toHaveText('2 new messages');

    await jump.click();
    await expect(page.locator('#cs')).toHaveAttribute('follow', '');
    await expect.poll(() => distance(page)).toBeLessThanOrEqual(1);
    await expect(jump).toBeHidden();
    // Focus is handed to the log itself (named, with its role), not the anonymous scroll box.
    await expect(page.locator('[data-part="content"]')).toBeFocused();
    const events = await changes();
    expect(events[0]).toEqual({ follow: false, unread: 0 });
    expect(events.at(-1)).toEqual({ follow: true, unread: 0 });
  });

  test('scrolling back within the threshold resumes without the button', async ({ page }) => {
    await setContent(page, THREAD('threshold="60"'));
    await scrollTo(page, 0);
    await expect(page.locator('#cs')).not.toHaveAttribute('follow', '');
    await append(page, 1);
    await expect(page.locator('[data-part="jump"]')).toBeVisible();
    // 30 px from the end: inside the 60 px threshold.
    await viewport(page).evaluate((el) => (el.scrollTop = el.scrollHeight - el.clientHeight - 30));
    await expect(page.locator('#cs')).toHaveAttribute('follow', '');
    await expect(page.locator('[data-part="jump"]')).toBeHidden();
  });

  test('prepending older messages keeps the reader anchored and the sentinel asks once per approach', async ({
    page,
  }) => {
    await setContent(page, THREAD('load-older'));
    const older = await spyOnEvent(page, 'emptyTortillaChatScrollerLoadOlder');
    // At the end, the sentinel is out of view: nothing asked yet.
    await page.waitForTimeout(100);
    expect(await older()).toHaveLength(0);
    await scrollTo(page, 0);
    await expect.poll(async () => (await older()).length).toBe(1);
    // Still at the top: no second request until the sentinel leaves and comes back.
    await page.waitForTimeout(150);
    expect(await older()).toHaveLength(1);

    const firstVisible = page.getByText('Message 1', { exact: true });
    const before = (await firstVisible.boundingBox())!.y;
    await page.evaluate(() => {
      const list = document.querySelector('#thread')!;
      for (let i = 5; i >= 1; i--) {
        const li = document.createElement('li');
        li.textContent = `Older ${i}`;
        list.insertBefore(li, list.firstChild);
      }
    });
    // The message the reader was on has not moved on screen, and nothing counts as unread.
    await expect.poll(async () => (await firstVisible.boundingBox())!.y).toBe(before);
    await expect(page.locator('[data-part="jump"]')).toBeHidden();
    // Scrolling to the top again re-arms and asks again.
    await scrollTo(page, 0);
    await expect.poll(async () => (await older()).length).toBe(2);
  });

  test('loadOlder asks for nothing on mount when the log opens at its end', async ({ page }) => {
    // Recorded from before the element upgrades: a request fired while it loads counts.
    await setContent(
      page,
      `<script>window.__older = 0; document.addEventListener('emptyTortillaChatScrollerLoadOlder', () => window.__older++);</script>
      ${THREAD('load-older')}`,
    );
    // negative check: nothing asked on mount, well past the mount pin
    await page.waitForTimeout(400);
    expect(await page.evaluate(() => (window as any).__older)).toBe(0);
    await scrollTo(page, 0);
    await expect.poll(() => page.evaluate(() => (window as any).__older)).toBe(1);
  });

  test('loadOlder asks for nothing when a log that loaded hidden is shown', async ({ page }) => {
    // A chat panel in a closed tab or dialog loads with no size, so it cannot be placed at its
    // end until it is shown; the frame that shows it must not read as the reader at the top.
    await setContent(
      page,
      `<script>window.__older = 0; document.addEventListener('emptyTortillaChatScrollerLoadOlder', () => window.__older++);</script>
      <div id="wrap" hidden>${THREAD('load-older')}</div>`,
    );
    // The mount runs while the panel is hidden.
    await afterFrames(page);
    await page.evaluate(() => (document.getElementById('wrap')!.hidden = false));
    // negative check: the frame that shows it asks for nothing
    await page.waitForTimeout(400);
    expect(await page.evaluate(() => (window as any).__older)).toBe(0);
    // Shown at its end, at once (the mount pin is instant, so this one is too).
    expect(await distance(page)).toBeLessThanOrEqual(1);
    await expect(page.locator('#cs')).toHaveAttribute('follow', '');
    await scrollTo(page, 0);
    await expect.poll(() => page.evaluate(() => (window as any).__older)).toBe(1);
  });

  test('reduced motion makes the programmatic scroll instant', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await setContent(page, THREAD());
    await scrollTo(page, 0);
    await expect(page.locator('#cs')).not.toHaveAttribute('follow', '');
    await append(page, 1);
    await page.locator('[data-part="jump"]').click();
    // No smooth animation: the very next read is already at the end.
    expect(await distance(page)).toBeLessThanOrEqual(1);
  });

  test('axe audit passes following and paused', async ({ page }) => {
    await setContent(page, THREAD());
    expect((await runAxe(page)).violations).toEqual([]);
    await scrollTo(page, 0);
    await append(page, 1);
    await expect(page.locator('[data-part="jump"]')).toBeVisible();
    expect((await runAxe(page)).violations).toEqual([]);
  });

  test('a scroll up and a message in the same frame still pause', async ({ page }) => {
    await setContent(page, THREAD());
    // No await between the two: the mutation is observed before the scroll event fires.
    await page.evaluate(() => {
      const vp = document.querySelector<HTMLElement>('[data-part="viewport"]')!;
      vp.scrollTop = 0;
      const li = document.createElement('li');
      li.textContent = 'Same frame';
      document.querySelector('#thread')!.appendChild(li);
    });
    await expect(page.locator('[data-part="jump"]')).toHaveText('Jump to latest (1)');
    expect(await viewport(page).evaluate((el) => el.scrollTop)).toBe(0);
  });

  test('a stream that ends counts as one new message, and pins while following', async ({
    page,
  }) => {
    await setContent(page, THREAD());
    const root = page.locator('#cs [data-empty-tortilla-component-name="chat-scroller"]');
    const jump = page.locator('[data-part="jump"]');
    const startStream = (id: string) =>
      page.evaluate((i) => {
        const li = document.createElement('li');
        li.id = i;
        li.setAttribute('aria-busy', 'true');
        li.textContent = 'Typing';
        document.querySelector('#thread')!.appendChild(li);
      }, id);
    const grow = (id: string) =>
      page.evaluate((i) => {
        const li = document.querySelector<HTMLElement>(`#${i}`)!;
        li.style.height = '120px';
        li.textContent += ' and more words as the reply streams in';
      }, id);
    const finish = (id: string) =>
      page.evaluate((i) => document.querySelector(`#${i}`)!.removeAttribute('aria-busy'), id);

    // Following when the reply starts: not counted; the reader scrolls up before it is done.
    await startStream('s1');
    await expect(root).toHaveAttribute('data-streaming', 'true');
    await expect.poll(() => distance(page)).toBeLessThanOrEqual(1);
    await scrollTo(page, 0);
    await expect(page.locator('#cs')).not.toHaveAttribute('follow', '');
    await grow('s1');
    await expect(jump).toBeHidden();
    await finish('s1');
    await expect(jump).toHaveText('Jump to latest (1)');
    await expect(root).not.toHaveAttribute('data-streaming', 'true');
    // Toggling the marker again does not count it twice.
    await page.evaluate(() => document.querySelector('#s1')!.setAttribute('aria-busy', 'true'));
    await finish('s1');
    // negative check: the second end of the same stream is not counted again
    await page.waitForTimeout(100);
    await expect(jump).toHaveText('Jump to latest (1)');

    // Appended while paused: counted on arrival, not again at the end.
    await startStream('s2');
    await expect(jump).toHaveText('Jump to latest (2)');
    await finish('s2');
    // negative check: a stream counted on arrival is not counted again at its end
    await page.waitForTimeout(100);
    await expect(jump).toHaveText('Jump to latest (2)');

    // Following: the end of a stream pins once more.
    await jump.click();
    await expect(page.locator('#cs')).toHaveAttribute('follow', '');
    await startStream('s3');
    await expect.poll(() => distance(page)).toBeLessThanOrEqual(1);
    await grow('s3');
    await finish('s3');
    await expect.poll(() => distance(page)).toBeLessThanOrEqual(1);
    await expect(jump).toBeHidden();
  });

  test('visual: paused with unread messages', async ({ page }) => {
    await setContent(page, THREAD());
    await scrollTo(page, 0);
    await expect(page.locator('#cs')).not.toHaveAttribute('follow', '');
    await append(page, 2);
    await expect(page.locator('[data-part="jump"]')).toHaveText('Jump to latest (2)');
    await expect(page).toHaveScreenshot('chat-scroller-paused.png');
  });

  test('an own turn is anchored to the top and the reply grows beneath it', async ({ page }) => {
    await setContent(
      page,
      THREAD(`behavior="auto" anchor-turns="li[data-own='true']" jump-mode="paused"`, 3),
    );
    await page.evaluate(() => {
      const li = document.createElement('li');
      li.id = 'turn';
      li.dataset.own = 'true';
      li.textContent = 'My question';
      document.querySelector('#thread')!.appendChild(li);
    });
    const root = page.locator('[data-empty-tortilla-component-name="chat-scroller"]');
    await expect(root).toHaveAttribute('data-state', 'anchored');
    // The turn sits at the top of the viewport, with the spacer making the room.
    await expect
      .poll(() =>
        page.evaluate(
          () =>
            document.getElementById('turn')!.getBoundingClientRect().top -
            document.querySelector('[data-part="viewport"]')!.getBoundingClientRect().top,
        ),
      )
      .toBeLessThan(12);
    const before = await viewport(page).evaluate((el) => el.scrollTop);
    await append(page, 1);
    await expect(root).toHaveAttribute('data-unread', '0');
    expect(await viewport(page).evaluate((el) => el.scrollTop)).toBe(before);
    await expect(page.locator('[data-part="jump"]')).toHaveText('Jump to latest');
    await page.locator('[data-part="jump"]').click();
    await expect(root).toHaveAttribute('data-state', 'following');
  });

  test('an anchored turn stays at the top while a message above it keeps growing', async ({
    page,
  }) => {
    // Messages sent in quick succession: an earlier reply is still streaming above the turn
    // while the smooth placement scroll runs and after it. Its growth must not push the turn
    // down and leave the spacer as an empty gap at the bottom.
    await setContent(
      page,
      THREAD(`anchor-turns="li[data-own='true']" jump-mode="paused"`, 6).replace(
        '</ol>',
        '<li id="reply">Streaming</li></ol>',
      ),
    );
    await page.evaluate(() => {
      const li = document.createElement('li');
      li.id = 'turn';
      li.dataset.own = 'true';
      li.textContent = 'My question';
      document.querySelector('#thread')!.appendChild(li);
      // The reply above keeps growing: during the smooth scroll and after it.
      const reply = document.getElementById('reply')!;
      let lines = 0;
      const grow = () => {
        reply.style.height = `${40 + 20 * ++lines}px`;
        reply.textContent = `Streaming ${'…'.repeat(lines)}`;
        if (lines < 20) setTimeout(grow, 60);
      };
      setTimeout(grow, 30);
    });
    const root = page.locator('[data-empty-tortilla-component-name="chat-scroller"]');
    await expect(root).toHaveAttribute('data-state', 'anchored');
    await page.waitForTimeout(1800); // 20 lines × 60 ms, then the scroll settles
    const at = await page.evaluate(() => {
      const vp = document.querySelector<HTMLElement>('[data-part="viewport"]')!;
      const turn = document.getElementById('turn')!;
      return {
        offset: turn.getBoundingClientRect().top - vp.getBoundingClientRect().top - vp.clientTop,
        distance: vp.scrollHeight - vp.scrollTop - vp.clientHeight,
      };
    });
    expect(Math.abs(at.offset)).toBeLessThanOrEqual(1);
    // The spacer is all used: nothing empty below to scroll into.
    expect(at.distance).toBeLessThanOrEqual(1);
    await expect(root).toHaveAttribute('data-state', 'anchored');
  });
});

test.describe('empty-tortilla-chat-scroller: what counts as a message', () => {
  const unread = (page: Page) =>
    page
      .locator('[data-empty-tortilla-component-name="chat-scroller"]')
      .getAttribute('data-unread');
  const top = (page: Page) => viewport(page).evaluate((el) => el.scrollTop);

  test('one message holding library components counts once; markup added inside an old message counts nothing', async ({
    page,
  }) => {
    await setContent(page, THREAD());
    await scrollTo(page, 100);
    await expect(page.locator('#cs')).not.toHaveAttribute('follow', '');
    await page.evaluate(() => {
      const li = document.createElement('li');
      li.innerHTML =
        '<empty-tortilla-avatar name="Ana"></empty-tortilla-avatar><empty-tortilla-text>Hi</empty-tortilla-text><empty-tortilla-button>Reply</empty-tortilla-button>';
      document.querySelector('#thread')!.appendChild(li);
    });
    await expect(page.locator('[data-part="jump"]')).toHaveText('Jump to latest (1)');
    await expect(page.locator('[data-part="status"]')).toHaveText('1 new message');
    // Let the composed components render their own children.
    await expect(page.locator('#thread li:last-child empty-tortilla-button')).toHaveClass(
      /\bhydrated\b/,
    );
    await afterFrames(page);
    expect(await unread(page)).toBe('1');

    await page.evaluate(() => {
      const chip = document.createElement('span');
      chip.textContent = '+1';
      document.querySelector('#thread li')!.appendChild(chip);
    });
    // negative check: a chip added to a message is not a new message
    await page.waitForTimeout(200);
    expect(await unread(page)).toBe('1');
    expect(await top(page)).toBe(100);
  });

  test('markup prepended inside a message appended in the same task does not move the reader', async ({
    page,
  }) => {
    await setContent(page, THREAD());
    await scrollTo(page, 100);
    await expect(page.locator('#cs')).not.toHaveAttribute('follow', '');
    await page.evaluate(() => {
      const li = document.createElement('li');
      li.textContent = 'New';
      document.querySelector('#thread')!.appendChild(li);
      li.prepend(document.createElement('b'));
    });
    await expect(page.locator('[data-part="jump"]')).toHaveText('Jump to latest (1)');
    expect(await top(page)).toBe(100);
  });

  for (const [name, lead] of [
    ['a whitespace text node', '\n    '],
    ['a comment marker', '<!--marker-->'],
  ]) {
    test(`older messages prepended to a list that starts with ${name} are history, not new`, async ({
      page,
    }) => {
      await setContent(
        page,
        `${STYLE}<empty-tortilla-chat-scroller id="cs" load-older>
          <ol id="thread">${lead}${Array.from({ length: 12 }, (_, i) => `<li>Message ${i + 1}</li>`).join('')}</ol>
        </empty-tortilla-chat-scroller>`,
      );
      await scrollTo(page, 0);
      await expect(page.locator('#cs')).not.toHaveAttribute('follow', '');
      const first = page.getByText('Message 1', { exact: true });
      const before = (await first.boundingBox())!.y;
      await page.evaluate(() => {
        const list = document.querySelector('#thread')!;
        for (let i = 5; i >= 1; i--) {
          const li = document.createElement('li');
          li.textContent = `Older ${i}`;
          list.insertBefore(li, list.firstElementChild);
        }
      });
      await expect.poll(async () => (await first.boundingBox())!.y).toBe(before);
      // negative check: past the 400 ms announce delay, the prepended history is not counted
      await page.waitForTimeout(500);
      expect(await unread(page)).toBe('0');
      await expect(page.locator('[data-part="jump"]')).toBeHidden();
      await expect(page.locator('[data-part="status"]')).toHaveText('');
    });
  }

  test('tokens streamed into a single directly slotted message are its content, not new messages', async ({
    page,
  }) => {
    await setContent(
      page,
      `${STYLE}<empty-tortilla-chat-scroller id="cs">
        <div id="m" aria-busy="true"><p style="height: 900px; margin: 0">Thinking</p></div>
      </empty-tortilla-chat-scroller>`,
    );
    await scrollTo(page, 100);
    await expect(page.locator('#cs')).not.toHaveAttribute('follow', '');
    await page.evaluate(() => {
      const m = document.getElementById('m')!;
      for (const word of ['one', 'two', 'three']) {
        const token = document.createElement('span');
        token.textContent = ` ${word}`;
        m.appendChild(token);
      }
    });
    // negative check: past the 400 ms announce delay, streamed tokens are not messages
    await page.waitForTimeout(500);
    expect(await unread(page)).toBe('0');
    await expect(page.locator('[data-part="status"]')).toHaveText('');
    await expect(page.locator('[data-part="jump"]')).toBeHidden();
  });

  test('a message list beside a banner still counts the messages appended to it', async ({
    page,
  }) => {
    await setContent(
      page,
      `${STYLE}<empty-tortilla-chat-scroller id="cs">
        <div id="banner">Start of the conversation</div>
        <ol id="thread">${Array.from({ length: 12 }, (_, i) => `<li>Message ${i + 1}</li>`).join('')}</ol>
      </empty-tortilla-chat-scroller>`,
    );
    await scrollTo(page, 100);
    await expect(page.locator('#cs')).not.toHaveAttribute('follow', '');
    await append(page);
    await expect(page.locator('[data-part="jump"]')).toHaveText('Jump to latest (1)');
    await expect(page.locator('[data-part="status"]')).toHaveText('1 new message');
    // A chip on an old message is still not a message.
    await page.evaluate(() => {
      document.querySelector('#thread li')!.appendChild(document.createElement('span'));
    });
    // negative check: a chip added to an old message is not a new message
    await page.waitForTimeout(200);
    expect(await unread(page)).toBe('1');
  });

  test('loadingOlder treats the batch as history: never counted, never read aloud', async ({
    page,
  }) => {
    await setContent(
      page,
      `${STYLE}<empty-tortilla-chat-scroller id="cs" load-older>
        <ol id="thread"></ol>
      </empty-tortilla-chat-scroller>`,
    );
    const log = page.locator('[data-part="content"]');
    await expect(log).toHaveAttribute('aria-live', 'off');
    // The history arrives into an empty list: nothing on screen to tell a prepend by.
    await page.evaluate(() => {
      const cs = document.getElementById('cs') as any;
      cs.loadingOlder = true;
      const list = document.querySelector('#thread')!;
      for (let i = 1; i <= 8; i++) {
        const li = document.createElement('li');
        li.textContent = `Older ${i}`;
        list.appendChild(li);
      }
      cs.loadingOlder = false;
    });
    // negative check: past the 400 ms announce delay, the older batch is not counted or read
    await page.waitForTimeout(500);
    expect(await unread(page)).toBe('0');
    await expect(page.locator('[data-part="status"]')).toHaveText('');
    await expect(spoken(page)).toHaveCount(0);
    // A message after the history is news, and is read.
    await append(page);
    await expect(spoken(page)).toHaveText(['New 9']);
  });
});

/** Every entry the message announcer has written, oldest first (each is kept a few seconds). */
const spoken = (page: Page) => page.locator('[data-part="message-status"] [data-lane] > div');

test.describe('empty-tortilla-chat-scroller read aloud', () => {
  test('each new message is read once, whole, through the announcer; the log itself is silent', async ({
    page,
  }) => {
    await setContent(page, THREAD());
    const log = page.locator('[data-part="content"]');
    await expect(log).toHaveAttribute('role', 'log');
    await expect(log).toHaveAttribute('aria-live', 'off');
    await page.evaluate(() => {
      const li = document.createElement('li');
      li.innerHTML = '<b>Ana</b><p>Did the deploy go out?</p><span aria-hidden="true">✓✓</span>';
      document.querySelector('#thread')!.appendChild(li);
    });
    await expect(spoken(page)).toHaveText(['Ana Did the deploy go out?']);
    await expect(page.locator('[data-lane="polite"] > div')).toHaveCount(1);
    // A chip added to it later is not a new message, and is not read again.
    await page.evaluate(() => {
      document.querySelector('#thread li:last-child')!.append(' (edited)');
    });
    // negative check: past the settle delay, the edit is not read
    await page.waitForTimeout(400);
    await expect(spoken(page)).toHaveCount(1);
  });

  test('a streamed reply is read once, complete, when its marker goes — not word by word', async ({
    page,
  }) => {
    await setContent(page, THREAD());
    const words = 'Streaming a longer reply so you can watch it grow'.split(' ');
    await page.evaluate(() => {
      const li = document.createElement('li');
      li.id = 'reply';
      li.setAttribute('aria-busy', 'true');
      li.innerHTML = '<b>Bilal</b> <p></p>';
      document.querySelector('#thread')!.appendChild(li);
    });
    for (let i = 1; i <= words.length; i++) {
      await page.evaluate(
        (text) => (document.querySelector('#reply p')!.textContent = text),
        words.slice(0, i).join(' '),
      );
      // Slower than the settle delay: only the marker holds the reply back.
      await page.waitForTimeout(i === 3 ? 400 : 30);
    }
    // negative check: while the marker is on, nothing of the reply has been read
    await expect(spoken(page)).toHaveCount(0);
    await page.evaluate(() => document.querySelector('#reply')!.removeAttribute('aria-busy'));
    await expect(spoken(page)).toHaveText([`Bilal ${words.join(' ')}`]);
    // negative check: a marker toggled again never reads it twice
    await page.evaluate(() => document.querySelector('#reply')!.setAttribute('aria-busy', 'true'));
    await page.evaluate(() => document.querySelector('#reply')!.removeAttribute('aria-busy'));
    await page.waitForTimeout(400);
    await expect(spoken(page)).toHaveCount(1);
  });

  test('logLive="off" reads nothing; "assertive" uses the assertive lane', async ({ page }) => {
    await setContent(page, THREAD('log-live="off"'));
    await append(page);
    // negative check: past the settle delay, an off log has said nothing
    await page.waitForTimeout(400);
    await expect(spoken(page)).toHaveCount(0);
    await page.evaluate(() => ((document.getElementById('cs') as any).logLive = 'assertive'));
    await append(page);
    await expect(page.locator('[data-lane="assertive"] > div')).toHaveText(['New 14']);
  });

  test('the jump button hands focus to the log, named and with its role', async ({ page }) => {
    await setContent(page, THREAD());
    await scrollTo(page, 0);
    await expect(page.locator('#cs')).not.toHaveAttribute('follow', '');
    await append(page);
    const jump = page.locator('[data-part="jump"]');
    // Shown on the next render: a hidden button cannot take focus.
    await expect(jump).toBeVisible();
    await jump.focus();
    await page.keyboard.press('Enter');
    const log = page.locator('[data-part="content"]');
    await expect(log).toBeFocused();
    await expect(page.getByRole('log', { name: 'Team chat' })).toBeFocused();
    await expect.poll(() => distance(page)).toBeLessThanOrEqual(1);
    // The arrow keys still scroll the viewport around the focused log.
    await scrollTo(page, 0);
    await page.keyboard.press('PageDown');
    await expect.poll(() => viewport(page).evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
    expect((await runAxe(page)).violations).toEqual([]);
  });

  test('an overflowing conversation has one Tab stop: the named log, not an unnamed viewport region', async ({
    page,
  }) => {
    await setContent(
      page,
      `<button id="before">Before</button>${THREAD()}<button id="after">After</button>`,
    );
    const log = page.locator('[data-part="content"]');
    await expect(log).toHaveAttribute('tabindex', '0');
    // The viewport takes none of scroll-area's region attributes, and is out of the Tab order
    // (Firefox would make the scrolling box a stop of its own).
    await expect(viewport(page)).toHaveAttribute('tabindex', '-1');
    await expect(viewport(page)).not.toHaveAttribute('role', /.*/);
    await expect(viewport(page)).not.toHaveAttribute('aria-label', /.*/);
    await expect(page.getByRole('region')).toHaveCount(0);

    await page.locator('#before').focus();
    await page.keyboard.press('Tab');
    await expect(page.getByRole('log', { name: 'Team chat' })).toBeFocused();
    // The keys scroll the viewport around the focused log.
    await scrollTo(page, 0);
    await page.keyboard.press('PageDown');
    await expect.poll(() => viewport(page).evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
    await page.keyboard.press('Tab');
    await expect(page.locator('#after')).toBeFocused();
    expect((await runAxe(page)).violations).toEqual([]);
  });

  test('a conversation that fits is no Tab stop, and becomes one once it overflows', async ({
    page,
  }) => {
    await setContent(page, `<button id="before">Before</button>${THREAD('', 2)}`);
    const log = page.locator('[data-part="content"]');
    await expect(log).toHaveAttribute('tabindex', '-1');
    await page.locator('#before').focus();
    await page.keyboard.press('Tab');
    await expect(log).not.toBeFocused();
    await append(page, 6);
    await expect(log).toHaveAttribute('tabindex', '0');
  });
});

test.describe('empty-tortilla-chat-scroller after a DOM move', () => {
  test('keeps following new messages after it is moved', async ({ page }) => {
    await setContent(page, THREAD());
    await moveElement(page, '#cs');
    await append(page, 3);
    await expect.poll(() => distance(page)).toBeLessThanOrEqual(1);
  });

  test('a paused log still counts unread messages after it is moved', async ({ page }) => {
    await setContent(page, THREAD());
    await scrollTo(page, 0);
    await expect(page.locator('#cs')).not.toHaveAttribute('follow', '');
    await moveElement(page, '#cs');
    await append(page, 2);
    await expect(
      page.locator('[data-empty-tortilla-component-name="chat-scroller"]'),
    ).toHaveAttribute('data-unread', '2');
  });
});
