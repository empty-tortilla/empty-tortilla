import { hasModifier } from './keys';

/**
 * The value model of a one-dimensional range control — `empty-tortilla-slider` and
 * `empty-tortilla-knob` (a dial on the same model) — and the APG slider key map they share.
 *
 * Before this file the two carried their own clamp, snap, percent and key switch, and the
 * copies drifted: only the knob rounded to the step's precision (the slider reported
 * `0.30000000000000004` after three 0.1 steps), only the slider had Shift+Arrow and a
 * `largeStep`, and both cancelled Alt/Ctrl/Meta combinations they do not own. One copy now.
 *
 * ## Keys (APG Slider)
 * Arrow Up/Right one step up, Down/Left one step down, Shift+Arrow and Page Up/Down one large
 * step, Home/End to the ends. `rangeKeyMove` says which; the component turns it into a value
 * (its own reach, marks, writing direction). Alt, Ctrl and Meta are left to the browser and the
 * OS (Alt+ArrowLeft is Back) — `hasModifier` from `utils/keys`.
 */

/** `v` inside `lo`–`hi`. */
export function clampTo(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

/** Digits after the point in `n`'s shortest form, exponent notation (`1e-7`) included. */
export function decimalPlaces(n: number): number {
  if (!Number.isFinite(n)) return 0;
  const [mantissa, exponent] = String(n).split('e');
  const fraction = mantissa.split('.')[1]?.length ?? 0;
  return Math.max(0, fraction - Number(exponent ?? 0));
}

/**
 * `v` rounded to the precision its inputs imply — the most decimals any of `of` has — so
 * stepping by 0.1 from 0.2 lands on 0.3, not 0.30000000000000004.
 */
export function roundToPrecision(v: number, ...of: number[]): number {
  const decimals = Math.min(100, Math.max(0, ...of.map(decimalPlaces)));
  return Number(v.toFixed(decimals));
}

/**
 * The highest value on the `step` grid from `min` that is not past `max` — where a native
 * range input stops when `max` is off the grid (`min=0 max=95 step=10` stops at 90).
 */
export function lastOnStep(step: number, min: number, max: number): number {
  const s = step > 0 ? step : 1;
  if (!(max > min)) return min;
  // The epsilon keeps 0.3 / 0.1 = 2.9999999999999996 at 3 steps.
  const top = min + Math.floor((max - min) / s + 1e-9) * s;
  return roundToPrecision(top, s, min);
}

/**
 * `v` on the `step` grid that starts at `min`, at the step's precision, inside `min` and the
 * last on-grid value (`lastOnStep`) — so the value is the one a native range input shows.
 */
export function snapToStep(v: number, step: number, min: number, max: number): number {
  const s = step > 0 ? step : 1;
  const snapped = min + Math.round((v - min) / s) * s;
  return clampTo(roundToPrecision(snapped, s, min), min, lastOnStep(s, min, max));
}

/** Where `v` sits between `min` and `max`, as 0–100 (0 for an empty span). */
export function percentOf(v: number, min: number, max: number): number {
  const span = max - min;
  if (span === 0) return 0;
  return clampTo(((v - min) / span) * 100, 0, 100);
}

/**
 * `current` moved `size` in direction `dir`, at the precision of the step, inside
 * `floor`–`ceil`.
 */
export function stepFrom(
  current: number,
  dir: 1 | -1,
  size: number,
  floor: number,
  ceil: number,
): number {
  return clampTo(roundToPrecision(current + dir * size, size, current), floor, ceil);
}

/** What a key does to a range control: a step (`large` for Shift/Page keys) or a jump to an end. */
export type RangeKeyMove =
  | { kind: 'step'; dir: 1 | -1; large: boolean }
  | { kind: 'edge'; dir: 1 | -1 };

/**
 * The move a keydown asks of a range control, or `undefined` when the key is not one of the
 * slider keys — or carries Alt, Ctrl or Meta, which belong to the browser. `key` defaults to
 * `e.key`; a direction-aware control passes it through `logicalArrowKey` first.
 */
export function rangeKeyMove(
  e: Pick<KeyboardEvent, 'key' | 'shiftKey' | 'ctrlKey' | 'altKey' | 'metaKey'>,
  key: string = e.key,
): RangeKeyMove | undefined {
  if (hasModifier(e)) return undefined;
  switch (key) {
    case 'ArrowRight':
    case 'ArrowUp':
      return { kind: 'step', dir: 1, large: e.shiftKey };
    case 'ArrowLeft':
    case 'ArrowDown':
      return { kind: 'step', dir: -1, large: e.shiftKey };
    case 'PageUp':
      return { kind: 'step', dir: 1, large: true };
    case 'PageDown':
      return { kind: 'step', dir: -1, large: true };
    case 'Home':
      return { kind: 'edge', dir: -1 };
    case 'End':
      return { kind: 'edge', dir: 1 };
    default:
      return undefined;
  }
}
