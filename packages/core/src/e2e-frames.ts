import type { Page } from '@playwright/test';

/**
 * What each of the next `frames` frames paints after a change made inside an animation frame,
 * the way a framework's render (or a composing component's) creates and updates elements.
 * `change` is markup to put in `#host`, or a function to run.
 *
 * `read` runs in the page just before each paint: in a ResizeObserver callback, which comes
 * after every animation-frame callback of the frame and after its layout. It is sent as
 * source, so it can use nothing from the test's scope. It returns `null` for a frame with
 * nothing to see yet (a component is `visibility: hidden` until it hydrates); those frames
 * are left out.
 *
 * Load the components first: the lazy build fetches a component's code on first use, so put
 * the same markup in `#host` with `setContent` before building it again here.
 */
export async function paintedFrames<T>(
  page: Page,
  change: string | (() => void),
  read: () => T | null,
  frames = 20,
): Promise<T[]> {
  const painted = await page.evaluate(
    ({ html, act, src, frames }) =>
      new Promise<unknown[]>((resolve) => {
        const snap = new Function(`return (${src})()`) as () => unknown;
        const run = act ? (new Function(`return (${act})()`) as () => void) : null;
        const log: unknown[] = [];
        const tick = () => {
          const ro = new ResizeObserver(() => {
            ro.disconnect();
            log.push(snap());
            if (log.length < frames) requestAnimationFrame(tick);
            else resolve(log);
          });
          ro.observe(document.documentElement);
        };
        requestAnimationFrame(tick);
        requestAnimationFrame(() => {
          if (run) run();
          else document.querySelector('#host')!.innerHTML = html;
        });
      }),
    {
      html: typeof change === 'string' ? change : '',
      act: typeof change === 'function' ? change.toString() : '',
      src: read.toString(),
      frames,
    },
  );
  return (painted as Array<T | null>).filter((f): f is T => f !== null);
}

/**
 * The states `painted` went through, each once in a row: one entry when every frame painted
 * the same thing, two or more when one frame showed a state the next one corrected (a twitch).
 */
export function statesOf<T>(painted: T[]): T[] {
  const out: T[] = [];
  for (const state of painted) {
    if (out.length && JSON.stringify(out[out.length - 1]) === JSON.stringify(state)) continue;
    out.push(state);
  }
  return out;
}
