/**
 * Helpers for `*.stories.ts` — the Storybook side of `e2e-utils.ts`.
 *
 * A story is two things at once: a live demo a person opens to try the component by hand,
 * and a test the runner executes through its `play` function. Those two readers want
 * opposite things from the canvas on load. The tester wants the play to click, type and
 * assert straight away; the person wants a component at rest, with the Controls panel
 * describing exactly what is rendered, and nothing typing over their shoulder.
 *
 * Until 2026-09-15 every play ran for both, and the person lost: a play that typed a
 * mention for two seconds after load interleaved with a hands-on click on the very chip it
 * was inserting (reported as "replacing a mention appends"), a play that submitted a form
 * left it in the submitted state, where `validateOn` visibly does nothing (reported as
 * "props are not wired to the stories"). The tree stories had already met the same
 * problem and moved their key walks to e2e.
 *
 * `inTestRunner` is the rule that closes it library-wide: **a play function runs only under
 * automation.** In a browser a person opened, it returns at once and the story is the plain
 * render its `args` describe. Under the Storybook test runner (Vitest browser mode, driven
 * by Playwright) it runs in full, so the suite loses nothing.
 */

/**
 * Whether this page is driven by automation rather than a person: the Vitest browser
 * runner announces itself on `window`, and any Playwright- or WebDriver-launched browser
 * sets `navigator.webdriver`. A test-runner setup file asserts this is `true` so a runner
 * that stopped announcing itself cannot silently skip every play.
 */
export function isTestRunner(): boolean {
  if (typeof window !== 'undefined' && '__vitest_browser__' in window) return true;
  return typeof navigator !== 'undefined' && navigator.webdriver === true;
}

/**
 * Wraps a story's `play` so it runs only under the test runner; in a hands-on session it
 * does nothing and the canvas stays at rest. Every `play:` in the library goes through it
 * (`pnpm audit:stories` checks).
 */
export function inTestRunner<C>(
  play: (context: C) => Promise<void> | void,
): (context: C) => Promise<void> {
  return async (context: C) => {
    if (!isTestRunner()) return;
    await play(context);
  };
}

/**
 * A demo-theme colour as a literal, for the few props that cannot take `var(--demo-…)`
 * because the component paints with them itself (a canvas pen, a QR module, a chart series),
 * and for a play that compares a computed colour with a token.
 * `themeColor('--demo-fg')` is the token's value in the theme the canvas shows right now;
 * Storybook re-renders the story when the toolbar's theme changes, so the literal follows.
 *
 * The probe lives in a shadow root on one hidden host that is added to the page once and
 * kept. Reading a colour therefore changes nothing a `MutationObserver` on the document can
 * see, which is what makes this safe inside `waitFor`: `waitFor` re-runs its callback on every
 * DOM mutation, so a callback that appended and removed a probe of its own re-triggered
 * itself in a microtask loop and froze the tab until the assertion happened to hold (the
 * form's `CSS — Styled` play hung the whole suite that way, 2026-11-16).
 */
let colorProbe: HTMLElement | undefined;

export function themeColor(token: string): string {
  if (typeof document === 'undefined') return '';
  if (!colorProbe?.isConnected) {
    const host = document.createElement('span');
    host.setAttribute('data-story-color-probe', '');
    host.setAttribute('aria-hidden', 'true');
    host.style.display = 'none';
    colorProbe = document.createElement('span');
    host.attachShadow({ mode: 'open' }).appendChild(colorProbe);
    document.body.appendChild(host);
  }
  colorProbe.style.color = `var(${token})`;
  return getComputedStyle(colorProbe).color;
}

/**
 * Picture sources for the stories whose point is a load state.
 *
 * A person looking at "Loading" wants a real photograph that takes a visible moment to
 * arrive, and "broken" to be a real 404; the stories hotlink Lorem Picsum for the first and
 * a missing path for the second. A play can assert neither: how long a download takes is the
 * network's business (on a fast line the 5000-pixel "loading" picture is there before the
 * play looks, and a later story in the same file finds it cached), and a 404 from a busy dev
 * server can take longer than `waitFor` waits. So under the test runner the two states a play
 * asserts are exact:
 *
 * - `loadingSrc(remote)` — a request that never completes (`STALLED_IMAGE_SRC`, held open by
 *   the Storybook dev and test servers, `apps/storybook/.storybook/stalled-image-plugin.ts`),
 *   so the image stays in its loading state for as long as the story is up;
 * - `brokenSrc(remote)` — a `data:` URI that is not a picture, so the error is immediate.
 *
 * In a browser a person opened, each returns `remote` unchanged.
 */
export const STALLED_IMAGE_SRC = '/__stalled-image__';
export const BROKEN_IMAGE_SRC = 'data:image/png;base64,QUJDREVGRw==';

export function loadingSrc(remote: string): string {
  return isTestRunner() ? STALLED_IMAGE_SRC : remote;
}

export function brokenSrc(remote: string): string {
  return isTestRunner() ? BROKEN_IMAGE_SRC : remote;
}
