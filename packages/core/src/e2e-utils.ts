import type { Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/**
 * Inject the Stencil bundle into a blank page and set the body HTML.
 * Includes a <title> so the document-title axe rule doesn't fire.
 *
 * Uses page.route() to serve content from a localhost URL, the same origin as the
 * bundle. localhost is a secure context; components do not depend on that (their ids
 * come from utils/id.ts, which falls back when crypto.randomUUID is missing), and
 * components/insecure-origin.e2e.ts covers a plain-http LAN origin.
 * After navigation, waits for all Stencil custom elements to be hydrated.
 *
 * The wait is that hydration and nothing else — not Playwright's `networkidle`. `networkidle`
 * is "no request for 500 ms", so every test paid half a second of standing still on top of
 * the hydration wait that already covers the lazy chunks (5,300 tests: more than half of the
 * suite's running time, 2026-11-16). A test whose page does something after hydration — an
 * image that loads, an icon fetched from the network, a timer — waits for that thing itself,
 * with a web-first assertion.
 */
/** The static server playwright.config.ts starts (`E2E_PORT`, default 3333). */
const ORIGIN = `http://localhost:${process.env.E2E_PORT ?? 3333}`;

export async function setContent(page: Page, html: string): Promise<void> {
  const testUrl = `${ORIGIN}/__e2e_test__`;
  const fullHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Component Test</title>
  <script type="module" src="${ORIGIN}/build/empty-tortilla.esm.js"></script>
</head>
<body>
  <main>
    <h1 style="position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0">Component Test</h1>
    ${html}
  </main>
</body>
</html>`;

  await page.route(testUrl, (route) => route.fulfill({ contentType: 'text/html', body: fullHtml }));
  // `load`: the document and the Stencil entry module are in. The components' own chunks are
  // lazy and still arriving; the block below waits for them.
  await page.goto(testUrl, { waitUntil: 'load' });

  // Wait for all Stencil custom elements to finish initializing.
  // Two rAF passes let any re-renders triggered inside componentDidLoad settle.
  //
  // customElements.whenDefined() first, so we block until every hyphenated element on the
  // page has a registered class — at that point componentOnReady() is guaranteed to exist on
  // the upgraded element instances, and it resolves once the element's lazy chunk has loaded
  // and it (and the components it renders) has rendered.
  await page.evaluate(async () => {
    // 1. Collect all hyphenated custom-element tag names on this page.
    //    Skip <slot-fb>: Stencil's scoped-slot polyfill renders it for slot
    //    fallback content but never registers it, so whenDefined() would hang.
    const tags = new Set(
      (Array.from(document.body.querySelectorAll('*')) as Element[])
        .filter((el) => el.tagName.includes('-') && el.tagName.toLowerCase() !== 'slot-fb')
        .map((el) => el.tagName.toLowerCase()),
    );
    // 2. Wait for each to be defined (resolves once Stencil's lazy chunk runs
    //    and calls customElements.define()).  Third-party elements without a
    //    Stencil componentOnReady() are harmlessly included — whenDefined() is
    //    still safe to call for them.
    if (tags.size > 0) {
      await Promise.all([...tags].map((tag) => customElements.whenDefined(tag)));
    }

    // 3. Now componentOnReady() exists on every Stencil element; wait for each
    //    to finish hydrating.
    const stencilEls = (Array.from(document.body.querySelectorAll('*')) as any[]).filter(
      (el: any) => typeof el.componentOnReady === 'function',
    );
    if (stencilEls.length > 0) {
      await Promise.all(stencilEls.map((el: any) => el.componentOnReady()));
      await new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));
    }
  });

  // The route stays on for the rest of the test. Taking it off turns request interception off,
  // and a chunk request caught in flight at that moment is dropped: its component never
  // hydrates. Waiting for hydration first is not enough, because a component may create
  // another after it loads (overflow-list renders a dropdown-menu once it has measured), and
  // that chunk was still arriving when the route came off (2026-11-22: overflow-list failed
  // about one run in a hundred, with the "More" menu in the DOM but never upgraded).
}

/**
 * An axe builder for `page`. `@axe-core/playwright` resolves its own `playwright-core`, a
 * different version from `@playwright/test`'s, so its `Page` type differs in members it never
 * uses; the cast lines the two up.
 */
export function axeBuilder(page: Page): AxeBuilder {
  return new AxeBuilder({
    page: page as unknown as ConstructorParameters<typeof AxeBuilder>[0]['page'],
  });
}

/**
 * Run axe on the current page.
 */
export async function runAxe(page: Page) {
  return axeBuilder(page).analyze();
}

/**
 * Spy on a custom event dispatched on `document`.
 * Returns a function that returns the collected event details array.
 */
export async function spyOnEvent<T = unknown>(
  page: Page,
  eventName: string,
): Promise<() => Promise<T[]>> {
  await page.evaluate((name) => {
    (window as any).__spies = (window as any).__spies ?? {};
    (window as any).__spies[name] = [];
    document.addEventListener(name, (e: any) => {
      (window as any).__spies[name].push(e.detail ?? null);
    });
  }, eventName);

  return () => page.evaluate((name) => (window as any).__spies[name] as T[], eventName);
}

/** One finger on the screen, in CSS px from the viewport's top-left. */
export interface TouchPoint {
  x: number;
  y: number;
  /** Which finger; fingers keep their id from touchStart to touchEnd. */
  id?: number;
}

/**
 * Whether `touchInput` can drive this engine: Chromium and WebKit can, Firefox cannot (its
 * protocol only taps). For `test.skip(({ browserName }) => !hasTouchInput(browserName), …)`.
 */
export const hasTouchInput = (browserName: string) =>
  browserName === 'chromium' || browserName === 'webkit';

/** Why a touch test skips: the reason string for the `test.skip` above. */
export const NO_TOUCH_INPUT = 'touch input needs Chromium or WebKit';

/** The page runs in WebKit (the `webkit` and `mobile-safari` projects). */
export const isWebKit = (page: Page) => page.context().browser()?.browserType().name() === 'webkit';

/**
 * Why a test about the browser's own pan skips on WebKit: WebKit's protocol touch reaches the
 * page as touch and pointer events, but the page never scrolls under it and no pan cancels a
 * pointer, so "the page scrolls" and "the pan cancels the drag" cannot be shown there. (The one
 * `pointercancel` it does send has nothing to do with panning: see `WEBKIT_TOUCH_HIT_TESTS`.)
 */
export const WEBKIT_NO_PAN = "WebKit's protocol touch does not pan the page or cancel a pointer";

/**
 * What WebKit's protocol touch does with a finger that leaves the element it went down on
 * (Playwright's WebKit 26.0 for Linux, measured 2026-11-25). Each `pointermove` goes to the
 * element under the finger, not to the one that holds the pointer capture, although
 * `hasPointerCapture()` stays true on that one; and a finger lifted over another element than
 * the one it went down on sends the first a `pointercancel`, then a `pointerup` to the element
 * under it. Pointer capture says the opposite, a mouse on the same build follows it, and so
 * does Chromium's touch: this is the test engine, not what a finger does in Safari.
 *
 * So a touch test that runs on WebKit keeps the finger on one element from down to up:
 * - a drag across a wide surface ends inside it (a carousel's viewport, a sheet's header that
 *   travels with the finger, an event moved by a slot or two inside its own box);
 * - a drag on a thing that follows the finger (a splitter handle, a column grip, a panel held
 *   by its title) passes `follows` to `touchDrag`, which then moves slowly enough for the thing
 *   to stay under the finger;
 * - where the press lands on one of several small children, the test makes their parent the
 *   hit target for WebKit (`pointer-events: none` on the children, see `oneHitTarget`).
 */
export const WEBKIT_TOUCH_HIT_TESTS =
  "WebKit's protocol touch sends moves to the element under the finger, whatever holds the capture";

/**
 * On WebKit, takes the elements matching `children` out of hit testing, so a press anywhere
 * on their parent lands on the parent itself and a finger that crosses them stays on one
 * element (`WEBKIT_TOUCH_HIT_TESTS`). Nothing on the other engines, where capture does that.
 */
export async function oneHitTarget(page: Page, children: string): Promise<void> {
  if (isWebKit(page)) await page.addStyleTag({ content: `${children} { pointer-events: none; }` });
}

/**
 * Why a test about a control stood up with `writing-mode` skips on WebKit: Playwright's WebKit
 * for Linux computes `writing-mode: horizontal-tb` on an `<input>` whatever its style says (the
 * vertical form controls Safari has had since 17.4 are not in this build), so a vertical range
 * lies flat there and takes its presses along the x axis.
 */
export const WEBKIT_NO_VERTICAL_CONTROLS =
  "Playwright's WebKit keeps an <input> horizontal: writing-mode computes to horizontal-tb on it";

type TouchType = 'touchStart' | 'touchMove' | 'touchEnd';
type RawTouch = (type: TouchType, points: Required<TouchPoint>[]) => Promise<unknown>;

/**
 * The engine's own touch command: `Input.dispatchTouchEvent`, which Chromium (CDP) and
 * Playwright's WebKit both have, with the same arguments. Playwright exposes the CDP session;
 * WebKit's is reached through the in-process server (`toImpl`), the way Playwright's own
 * touchscreen reaches it — there is no public API for it yet.
 */
async function rawTouch(page: Page): Promise<RawTouch> {
  const engine = page.context().browser()?.browserType().name();
  if (engine === 'chromium') {
    const cdp = await page.context().newCDPSession(page);
    return (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  }
  if (engine === 'webkit') {
    type Session = { send(method: string, params: unknown): Promise<unknown> };
    const internal = page as unknown as {
      _connection?: { toImpl?: (o: unknown) => { delegate?: { _pageProxySession?: Session } } };
    };
    const session = internal._connection?.toImpl?.(page)?.delegate?._pageProxySession;
    if (!session)
      throw new Error('touchInput: no WebKit protocol session (Playwright internals changed)');
    return (type, points) =>
      session.send('Input.dispatchTouchEvent', {
        type,
        // WebKit takes whole CSS pixels.
        touchPoints: points.map((p) => ({ x: Math.round(p.x), y: Math.round(p.y), id: p.id })),
      });
  }
  throw new Error(`touchInput: ${engine} has no touch input (${NO_TOUCH_INPUT})`);
}

/**
 * Real touch input, through the engine's own protocol (`Input.dispatchTouchEvent`), so the
 * browser's own gesture handling runs: `touch-action`, the pan that cancels a pointer, the
 * page scroll, multi-touch `isPrimary`. `page.touchscreen` only taps, and synthetic
 * `PointerEvent`s skip all of it — which is how every touch bug the stories sweep found had shipped green.
 *
 * Chromium and WebKit (`hasTouchInput`); the suites that use it skip Firefox and run in a
 * touch context (`TOUCH_CONTEXT`, or the `mobile-chrome` / `mobile-safari` projects).
 *
 * `set(points)` sends the full set of fingers now on the screen: a new id is a finger going
 * down, a missing one a finger lifting, a changed position a move.
 *
 * The two engines read a call differently. CDP takes every finger still down and works out
 * which one changed. WebKit gives every point in the call the call's type, so it is sent only
 * the fingers going down (`touchStart`), the ones lifting (`touchEnd`, at their last place),
 * and the ones down (`touchMove`). A WebKit tap through here fires no `click`; a test about a
 * tap's click uses `page.touchscreen.tap`.
 */
export async function touchInput(page: Page) {
  const send = await rawTouch(page);
  const webkit = page.context().browser()?.browserType().name() === 'webkit';
  let down: Required<TouchPoint>[] = [];
  const set = async (points: TouchPoint[]) => {
    const next = points.map((p, i) => ({ x: p.x, y: p.y, id: p.id ?? i }));
    if (!webkit) {
      // A finger joining is a touchStart, one lifting a touchEnd, the same fingers a touchMove.
      const type =
        next.length > down.length
          ? 'touchStart'
          : next.length < down.length
            ? 'touchEnd'
            : 'touchMove';
      await send(type, next);
    } else {
      const was = new Map(down.map((p) => [p.id, p]));
      const now = new Set(next.map((p) => p.id));
      const lifted = down.filter((p) => !now.has(p.id));
      const added = next.filter((p) => !was.has(p.id));
      const moved = next.filter((p) => {
        const before = was.get(p.id);
        return before && (before.x !== p.x || before.y !== p.y);
      });
      if (lifted.length) await send('touchEnd', lifted);
      if (moved.length)
        await send(
          'touchMove',
          next.filter((p) => was.has(p.id)),
        );
      if (added.length) await send('touchStart', added);
    }
    down = next;
  };
  return { set, release: () => set([]) };
}

/**
 * A one-finger drag from `from` to `to` in `steps` moves, optionally held `holdMs` first (a
 * long-press). Released at the end unless `release` is false.
 *
 * `follows` says the thing under the finger moves with it (a handle, a grip, a panel held by
 * its header). It changes nothing on Chromium. On WebKit, where a move goes to whatever is
 * under the finger (`WEBKIT_TOUCH_HIT_TESTS`), the finger then travels at most 2 px a move and
 * waits two frames after each, so the thing has been laid out at its new place before the next
 * move is hit-tested.
 */
export async function touchDrag(
  page: Page,
  from: { x: number; y: number },
  to: { x: number; y: number },
  {
    steps = 10,
    holdMs = 0,
    release = true,
    follows = false,
  }: { steps?: number; holdMs?: number; release?: boolean; follows?: boolean } = {},
) {
  const touch = await touchInput(page);
  const slow = follows && isWebKit(page);
  if (slow) {
    const travel = Math.max(Math.abs(to.x - from.x), Math.abs(to.y - from.y));
    steps = Math.max(steps, Math.ceil(travel / 2));
  }
  await touch.set([from]);
  // The hold is the gesture itself (a finger kept still that long), not a wait for the page.
  if (holdMs) await page.waitForTimeout(holdMs);
  for (let i = 1; i <= steps; i++) {
    await touch.set([
      { x: from.x + ((to.x - from.x) * i) / steps, y: from.y + ((to.y - from.y) * i) / steps },
    ]);
    // A frame between moves, as a finger gives: the compositor decides on the pan here.
    await afterFrames(page, slow ? 2 : 1);
  }
  if (release) await touch.release();
  return touch;
}

/** The context a touch suite runs in under the desktop `chromium` project: a phone. */
export const TOUCH_CONTEXT = {
  viewport: { width: 412, height: 839 },
  deviceScaleFactor: 2.625,
  isMobile: true,
  hasTouch: true,
} as const;

/** Records the pointer events an element sees, by type, for a touch test to assert on. */
export async function recordPointerEvents(page: Page, selector: string) {
  await page.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (!el) throw new Error(`recordPointerEvents: nothing matches ${sel}`);
    const log: string[] = ((window as any).__pointerLog = []);
    for (const t of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel'])
      el.addEventListener(t, () => log.push(t), true);
  }, selector);
  return async () => {
    const log = (await page.evaluate(() => (window as any).__pointerLog)) as string[];
    return log.reduce<Record<string, number>>((n, t) => ((n[t] = (n[t] ?? 0) + 1), n), {});
  };
}

/**
 * A form-associated custom element keeps its `validity` and `validationMessage` on its
 * `ElementInternals`, which the page cannot reach. Call before `setContent`: every host that
 * attaches internals then carries them as `host.__internals`, so a test can read what the
 * browser would report.
 */
export async function exposeInternals(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const attach = HTMLElement.prototype.attachInternals;
    HTMLElement.prototype.attachInternals = function (this: HTMLElement) {
      const internals = attach.call(this);
      (this as any).__internals = internals;
      return internals;
    };
  });
}

/** What a native submit of `form` did — see `submitNatively`. */
export interface NativeSubmitResult {
  /** The form's `submit` event fired (it is cancelled, so the page never navigates). */
  submitted: boolean;
  /** `document.activeElement` after the attempt is inside `host`. */
  focusInHost: boolean;
  /** `document.activeElement` matches the `anchor` selector (scoped to `host`). */
  focusOnAnchor: boolean;
  /** The host's `validationMessage` (needs `exposeInternals` before `setContent`). */
  validationMessage: string;
  /** The browser logged "An invalid form control … is not focusable". */
  notFocusable: boolean;
}

/**
 * Clicks the form's submit button the way a user does and reports what the browser did with
 * an invalid form-associated control `host`: a control whose custom validity has a focusable
 * anchor gets focus and its message; one without blocks the submit silently and logs "not
 * focusable". `anchor` is a selector inside `host` for the element that should be focused.
 */
export async function submitNatively(
  page: Page,
  host: string,
  anchor: string,
  form = 'form',
): Promise<NativeSubmitResult> {
  let notFocusable = false;
  const onConsole = (msg: { text(): string }) => {
    if (/not focusable/i.test(msg.text())) notFocusable = true;
  };
  page.on('console', onConsole);
  await page.evaluate((sel) => {
    (window as any).__submitted = false;
    document.querySelector<HTMLFormElement>(sel)?.addEventListener('submit', (e) => {
      e.preventDefault();
      (window as any).__submitted = true;
    });
  }, form);
  await page.locator(`${form} [type="submit"]`).first().click();
  // The browser focuses the anchor synchronously; give a console message a frame to arrive.
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r(null))));
  const result = await page.evaluate(
    ([h, a]) => {
      const hostEl = document.querySelector<HTMLElement>(h);
      const internals = (hostEl as any)?.__internals as ElementInternals | undefined;
      const active = document.activeElement;
      const inHost = !!active && !!hostEl?.contains(active);
      return {
        submitted: !!(window as any).__submitted,
        focusInHost: inHost,
        focusOnAnchor: inHost && !!active?.matches(a),
        validationMessage: internals?.validationMessage ?? '',
      };
    },
    [host, anchor] as const,
  );
  page.off('console', onConsole);
  return { ...result, notFocusable };
}

/**
 * Move an element to another parent the way a keyed list re-order, a drag-and-drop list, a
 * portal or a teleport does: `appendChild` into a fresh container at the end of `<main>`. That
 * fires `disconnectedCallback` then `connectedCallback` on the element and on every custom
 * element inside it — the path `utils/while-connected.ts` exists for. Exercise the component
 * afterwards to prove its wiring survived. Returns a selector for the new container
 * (`[data-test-moved]`), for a test that wants to size it.
 */
export async function moveElement(page: Page, selector: string): Promise<string> {
  await page.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (!el) throw new Error(`moveElement: nothing matches ${sel}`);
    const box = document.createElement('div');
    box.setAttribute('data-test-moved', '');
    (document.querySelector('main') ?? document.body).appendChild(box);
    box.appendChild(el);
  }, selector);
  await page.evaluate(
    () => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))),
  );
  return '[data-test-moved]';
}

/**
 * Resolves after `n` animation frames of the page. The library settles in frames (most
 * components re-read their state two `requestAnimationFrame`s after a change), so a test that
 * must act only once that work is done, or check that it did NOT do something, waits frames
 * rather than milliseconds: a fixed sleep can end before the frames have run on a loaded
 * machine, and the check then passes without testing anything.
 */
export async function afterFrames(page: Page, n = 3): Promise<void> {
  await page.evaluate(
    (count) =>
      new Promise<void>((resolve) => {
        const step = (left: number) =>
          left <= 0 ? resolve() : requestAnimationFrame(() => step(left - 1));
        step(count);
      }),
    n,
  );
}
