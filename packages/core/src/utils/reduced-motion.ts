/**
 * The OS-level "reduce motion" preference, for the components whose motion is script-driven
 * (`marquee`'s Web Animations loop, `carousel`'s autoplay, `textarea`'s initial-value
 * animation). CSS-driven motion does not need this — consumers handle it in their stylesheet,
 * with `disableAnimations` / `data-no-animation` as the explicit override.
 *
 * Both functions are safe under SSR and mock-doc, where `matchMedia` does not exist: the
 * preference reads as "not reduced" and the subscription is a no-op.
 */

const QUERY = '(prefers-reduced-motion: reduce)';

function mediaQuery(): MediaQueryList | undefined {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined;
  return window.matchMedia(QUERY);
}

/** Whether the user has asked for reduced motion, right now. */
export function prefersReducedMotion(): boolean {
  return mediaQuery()?.matches ?? false;
}

/**
 * Calls `onChange` whenever the preference flips while the page is open — a user toggling the
 * OS setting mid-session should see the animation stop — and returns the unsubscribe function.
 */
export function onReducedMotionChange(onChange: (reduced: boolean) => void): () => void {
  const mql = mediaQuery();
  if (!mql || typeof mql.addEventListener !== 'function') return () => {};
  const listener = (e: MediaQueryListEvent) => onChange(e.matches);
  mql.addEventListener('change', listener);
  return () => mql.removeEventListener('change', listener);
}
