import { afterEach, describe, expect, it, vi } from 'vitest';
import { onReducedMotionChange, prefersReducedMotion } from './reduced-motion';

type Listener = (e: { matches: boolean }) => void;

/** A `matchMedia` stand-in whose `change` event can be fired by the test. */
function fakeMatchMedia(matches: boolean) {
  const listeners = new Set<Listener>();
  const mql = {
    matches,
    addEventListener: (_: 'change', fn: Listener) => listeners.add(fn),
    removeEventListener: (_: 'change', fn: Listener) => listeners.delete(fn),
  };
  return {
    matchMedia: vi.fn(() => mql),
    fire: (next: boolean) => listeners.forEach((fn) => fn({ matches: next })),
    listeners,
  };
}

describe('reduced-motion', () => {
  const original = (globalThis as { window?: unknown }).window;

  afterEach(() => {
    (globalThis as { window?: unknown }).window = original;
  });

  it('reads as "not reduced" and subscribes to nothing where matchMedia is missing', () => {
    (globalThis as { window?: unknown }).window = {};
    expect(prefersReducedMotion()).toBe(false);
    const off = onReducedMotionChange(() => {});
    expect(typeof off).toBe('function');
    off();
  });

  it('reflects the media query', () => {
    const fake = fakeMatchMedia(true);
    (globalThis as { window?: unknown }).window = { matchMedia: fake.matchMedia };
    expect(prefersReducedMotion()).toBe(true);
    expect(fake.matchMedia).toHaveBeenCalledWith('(prefers-reduced-motion: reduce)');
  });

  it('notifies on change and stops after unsubscribing', () => {
    const fake = fakeMatchMedia(false);
    (globalThis as { window?: unknown }).window = { matchMedia: fake.matchMedia };
    const onChange = vi.fn();
    const off = onReducedMotionChange(onChange);

    fake.fire(true);
    expect(onChange).toHaveBeenCalledWith(true);

    off();
    expect(fake.listeners.size).toBe(0);
    fake.fire(false);
    expect(onChange).toHaveBeenCalledTimes(1);
  });
});
