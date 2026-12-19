/**
 * The library's one URL policy: which `href` / `src` values may be rendered.
 *
 * A URL survives when it has no scheme (relative: `/docs`, `page`, `?start=10:30`, `#step:2`)
 * or an allowed one (`http:`, `https:`, `mailto:`, `tel:` by default). The scheme is read with
 * the URL grammar (`ALPHA *( ALPHA / DIGIT / "+" / "-" / "." ) ":"`), so a colon in a relative
 * URL's query or fragment is not mistaken for one. Browsers strip ASCII tab, LF and CR anywhere
 * and C0 controls / spaces at the ends before resolving a URL, so the same is done here before
 * the scheme is read — otherwise `java\tscript:` would pass as scheme-less text.
 *
 * `sanitizeHref` is what link-rendering components call; `sanitizeUrl` is the same check with a
 * configurable scheme list, used by the rich-text sanitiser (`utils/sanitize-html`).
 */

export const DEFAULT_ALLOWED_SCHEMES: readonly string[] = ['http:', 'https:', 'mailto:', 'tel:'];

// C0 controls, space and C1 controls at either end of a URL — built from char codes so the
// class holds no literal control characters.
const ch = (n: number) => String.fromCharCode(n);
const CONTROL_CLASS = `[${ch(0)}-${ch(32)}${ch(127)}-${ch(159)}]+`;
const EDGE_CONTROLS = new RegExp(`^${CONTROL_CLASS}|${CONTROL_CLASS}$`, 'g');

/** Accepts a URL only when it has no scheme or an allowed one; returns it cleaned, or undefined. */
export function sanitizeUrl(
  raw: string,
  allowedSchemes: readonly string[] = DEFAULT_ALLOWED_SCHEMES,
): string | undefined {
  const url = raw.replace(/[\t\n\r]/g, '').replace(EDGE_CONTROLS, '');
  if (!url) return undefined;
  const match = /^([a-z][a-z0-9+.-]*):/i.exec(url);
  if (!match) return url;
  return allowedSchemes.includes(`${match[1].toLowerCase()}:`) ? url : undefined;
}

/** The `href` a component may render, or undefined when it must render a non-link instead. */
export function sanitizeHref(href: string): string | undefined {
  return sanitizeUrl(String(href ?? ''));
}
