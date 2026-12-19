/**
 * How urgently a live region speaks, and the attributes that say it.
 *
 * Every live region in the library takes its urgency from a prop: `live` when the component has
 * one region, `<region>Live` (`errorLive`, `resultsLive`) when it has several. Each prop has the
 * component's own default and can be set to any of the three:
 *
 *   - `polite`    — waits until the screen reader is idle
 *   - `assertive` — interrupts whatever it is reading
 *   - `off`       — says nothing; the region stays in place, so turning it back on works at once
 *
 * `pnpm audit:live` holds every region to this: no literal `aria-live`, no literal live role,
 * every `<SrStatus>` given a `live`, every `live`/`*Live` prop typed `LiveMode`.
 */
export type LiveMode = 'polite' | 'assertive' | 'off';

export const LIVE_MODES: readonly LiveMode[] = ['polite', 'assertive', 'off'];

/**
 * `value` when it is one of the three modes, otherwise `fallback`. A non-mutable prop's
 * declared default is not applied on `newSpecPage()`'s first pass and a framework wrapper can
 * pass an explicit `undefined`, so every read goes through here with the component's default.
 */
export function liveMode(value: unknown, fallback: LiveMode): LiveMode {
  return value === 'polite' || value === 'assertive' || value === 'off' ? value : fallback;
}

export interface LiveRegionOptions {
  /**
   * The region's role:
   *   - omitted   — the role follows the mode: `status` (polite, off) or `alert` (assertive),
   *                 the pairing screen readers announce most consistently
   *   - `'alert'` — an alert region (an error message): `alert` while it speaks, and no role
   *                 at all when off, since `role="alert"` is announced on insertion whatever
   *                 `aria-live` says
   *   - another   — a role with its own meaning (`log`, `timer`, `status` on a spinner): kept as
   *                 is; only `aria-live` changes
   *   - `false`   — never a role: the element is something else (a heading, a title) that
   *                 also announces its changes
   */
  role?: string | false;
  /**
   * When off, drop the region altogether — no role, no `aria-live` — instead of a silent
   * region. For components whose "off" has always meant "not a live region" (status,
   * empty-state, alert).
   */
  offIsNone?: boolean;
}

export interface LiveRegionAttributes {
  role?: string;
  'aria-live'?: LiveMode;
}

/** The `role` and `aria-live` of a live region whose urgency is `value` (default `fallback`). */
export function liveAttrs(
  value: unknown,
  fallback: LiveMode,
  options: LiveRegionOptions = {},
): LiveRegionAttributes {
  const mode = liveMode(value, fallback);
  const { role, offIsNone } = options;
  if (mode === 'off' && offIsNone) return {};
  if (role === false) return { 'aria-live': mode };
  if (role === undefined)
    return { role: mode === 'assertive' ? 'alert' : 'status', 'aria-live': mode };
  if (role === 'alert') return { role: mode === 'off' ? undefined : 'alert', 'aria-live': mode };
  return { role, 'aria-live': mode };
}

/**
 * The attributes of an element whose role is a live one by what it *is* — a chat's `log` — but
 * whose news an announcer speaks instead (`utils/announcer.ts`): the role stays, so a reader
 * still calls it a log, and `aria-live` is `off`, so nothing is read as its content fills in (a
 * reply streamed token by token, a message whose markup renders in steps). It never changes,
 * so no reader has to follow a region switching urgency. The urgency is the announcer's: the
 * component passes its live prop to `announce()`.
 */
export function quietLiveRole(role: string): LiveRegionAttributes {
  return { role, 'aria-live': 'off' };
}
