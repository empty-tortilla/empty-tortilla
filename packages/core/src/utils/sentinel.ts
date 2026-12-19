/**
 * The sentinel observer, once: a 1 px element at the edge of a list, an `IntersectionObserver`
 * on it, and the re-arm that makes the observer report the sentinel's current state again.
 *
 * `chat-scroller` (older messages above the log) and `infinite-scroll` (more items after the
 * list) each built this pair — observer with a resolved root, then `unobserve` + `observe` to
 * re-arm after a load — with their own copy of its teardown. Each keeps its own guard (fire once
 * until the sentinel leaves view; never while loading or done); this owns the observer.
 *
 * Where there is no `IntersectionObserver` (SSR, mock-doc) nothing is observed and the handle's
 * methods are no-ops, so callers need no guard of their own. Create it from wiring that
 * survives a DOM move (`whileConnected`) and `stop()` it in that wiring's teardown.
 */
export interface SentinelOptions {
  /** The scroll container to measure against; `null` (the default) is the viewport. */
  root?: Element | null;
  /** `IntersectionObserver` root margin: how far ahead of the sentinel to report it in view. */
  rootMargin?: string;
  /** `IntersectionObserver` threshold. Default `0`: any overlap counts. */
  threshold?: number;
}

export interface SentinelObserver {
  /** Disconnect the observer. Safe to call twice. */
  stop(): void;
  /**
   * Observe the sentinel afresh, so the observer reports whether it is in view *now* (it
   * otherwise only reports changes): after a load that left a short page with the sentinel
   * still visible, or content prepended above it.
   */
  rearm(): void;
}

/**
 * Observe `el` and call `onChange(visible)` with whether it intersects the root — on the first
 * report, on every change and after each `rearm()`.
 */
export function observeSentinel(
  el: Element,
  options: SentinelOptions,
  onChange: (visible: boolean) => void,
): SentinelObserver {
  if (typeof IntersectionObserver === 'undefined') return { stop() {}, rearm() {} };
  let observer: IntersectionObserver | null = new IntersectionObserver(
    (entries) => onChange(entries.some((entry) => entry.isIntersecting)),
    {
      root: options.root ?? null,
      rootMargin: options.rootMargin,
      threshold: options.threshold ?? 0,
    },
  );
  observer.observe(el);
  return {
    stop() {
      observer?.disconnect();
      observer = null;
    },
    rearm() {
      if (!observer) return;
      observer.unobserve(el);
      observer.observe(el);
    },
  };
}
