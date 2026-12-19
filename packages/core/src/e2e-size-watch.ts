import type { Page } from '@playwright/test';

/**
 * Keeps count of what the page's `ResizeObserver`s are watching, so a test can show that a
 * panel's size watch is there while it is open and gone once it is closed or removed. Call it
 * before `setContent`: it wraps `observe`, `unobserve` and `disconnect` before any of the
 * page's own code runs.
 */
export async function countSizeWatches(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const watched = new Map<ResizeObserver, Set<Element>>();
    const { observe, unobserve, disconnect } = ResizeObserver.prototype;
    ResizeObserver.prototype.observe = function (target, options) {
      const targets = watched.get(this) ?? new Set<Element>();
      watched.set(this, targets.add(target));
      return observe.call(this, target, options);
    };
    ResizeObserver.prototype.unobserve = function (target) {
      watched.get(this)?.delete(target);
      return unobserve.call(this, target);
    };
    ResizeObserver.prototype.disconnect = function () {
      watched.delete(this);
      return disconnect.call(this);
    };
    (window as unknown as { __sizeWatches: (selector: string) => number }).__sizeWatches = (
      selector,
    ) => {
      let count = 0;
      for (const targets of watched.values())
        for (const el of targets) if (el.matches(selector)) count++;
      return count;
    };
  });
}

/**
 * How many times elements matching `selector` are being watched for size right now: 1 for an
 * element one observer watches, 2 when a second observer was left behind on it.
 */
export function sizeWatches(page: Page, selector: string): Promise<number> {
  return page.evaluate(
    (sel) => (window as unknown as { __sizeWatches: (s: string) => number }).__sizeWatches(sel),
    selector,
  );
}

/**
 * Counts how often the element matching `selector` is measured from now on. Floating UI reads
 * the reference's box once or more for every placement, so a count that stands still over a
 * few frames means the panel was not placed again. Returns the reader.
 */
export async function countMeasurements(
  page: Page,
  selector: string,
): Promise<() => Promise<number>> {
  await page.evaluate((sel) => {
    const el = document.querySelector(sel) as Element & { __measured: number };
    el.__measured = 0;
    el.getBoundingClientRect = function () {
      el.__measured++;
      return Element.prototype.getBoundingClientRect.call(this);
    };
  }, selector);
  return () =>
    page.evaluate(
      (sel) => (document.querySelector(sel) as Element & { __measured: number }).__measured,
      selector,
    );
}
