/**
 * Generated ids — the one way a component makes the id that its ARIA wiring
 * (`aria-controls`, `aria-labelledby`, `aria-describedby`, `<label for>`) points at.
 *
 * `crypto.randomUUID()` exists only in a secure context. On a plain-http origin — a LAN dev
 * server opened on a phone (`http://192.168.x.x:5173`), an http intranet host — it is
 * `undefined`, and calling it throws: in a field initialiser that leaves the component half
 * constructed, in `componentWillLoad` it skips the rest of the hook, and an id built from it
 * either never gets set or comes out as a shared `undefined-…`. So components never call it
 * directly (`pnpm audit:composition` fails on `crypto.randomUUID` outside this file); they call
 * `uniqueId`, which uses it when it is there and otherwise builds a UUID-shaped id that cannot
 * collide within a page load.
 *
 * Never throws, so it is safe in a field initialiser, a constructor, `componentWillLoad`, SSR
 * (Node has `crypto.randomUUID`) and mock-doc.
 */

let counter = 0;

/**
 * A version-4-shaped UUID for when `crypto.randomUUID` is missing: 16 bytes from
 * `crypto.getRandomValues` (there in insecure contexts too), else `Math.random`. The last four
 * bytes are XORed with a module counter, so two calls in one page load always differ even when
 * the random source repeats itself; the other 90 random bits keep two copies of the library on
 * one page apart.
 */
function fallbackUuid(c: Crypto | undefined): string {
  const b = new Uint8Array(16);
  if (typeof c?.getRandomValues === 'function') c.getRandomValues(b);
  else for (let i = 0; i < 16; i++) b[i] = Math.random() * 256;
  b[6] = (b[6] & 0x0f) | 0x40; // version 4
  b[8] = (b[8] & 0x3f) | 0x80; // RFC 4122 variant
  const n = counter++;
  for (let i = 0; i < 4; i++) b[15 - i] ^= n >>> (8 * i);
  const hex = Array.from(b, (x) => (x + 256).toString(16).slice(1)).join('');
  return hex.replace(/^(.{8})(.{4})(.{4})(.{4})/, '$1-$2-$3-$4-');
}

/**
 * A page-unique id: `${prefix}-${uuid}`, or the bare UUID when no prefix is given.
 *
 * Uses `crypto.randomUUID()` when it is a function and a collision-safe fallback otherwise;
 * either way the result is lowercase hex and hyphens after the prefix.
 */
export function uniqueId(prefix?: string): string {
  const c = (globalThis as { crypto?: Crypto }).crypto;
  const uuid = typeof c?.randomUUID === 'function' ? c.randomUUID() : fallbackUuid(c);
  return prefix ? `${prefix}-${uuid}` : uuid;
}
