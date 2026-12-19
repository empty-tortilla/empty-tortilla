import { afterEach, describe, expect, it, vi } from 'vitest';
import { uniqueId } from './id';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe('uniqueId', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('prefixes the id with a hyphen, and is a bare UUID without a prefix', () => {
    expect(uniqueId('empty-tortilla-x')).toMatch(/^empty-tortilla-x-[0-9a-f-]{36}$/);
    expect(uniqueId()).toMatch(UUID);
  });

  it('uses crypto.randomUUID when it is there', () => {
    const randomUUID = vi.fn(() => '11111111-2222-4333-8444-555555555555');
    vi.stubGlobal('crypto', { randomUUID, getRandomValues: crypto.getRandomValues.bind(crypto) });
    expect(uniqueId('p')).toBe('p-11111111-2222-4333-8444-555555555555');
    expect(randomUUID).toHaveBeenCalledOnce();
  });

  it('falls back to getRandomValues on a non-secure origin (no randomUUID), without throwing', () => {
    const real = globalThis.crypto;
    vi.stubGlobal('crypto', { getRandomValues: real.getRandomValues.bind(real) });
    const ids = Array.from({ length: 1000 }, () => uniqueId('empty-tortilla-spoiler'));
    expect(new Set(ids).size).toBe(1000);
    for (const id of ids) {
      expect(id.startsWith('empty-tortilla-spoiler-')).toBe(true);
      expect(id.slice('empty-tortilla-spoiler-'.length)).toMatch(UUID);
    }
  });

  it('stays unique with no crypto at all, even if Math.random repeats itself', () => {
    vi.stubGlobal('crypto', undefined);
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
    const ids = Array.from({ length: 1000 }, () => uniqueId());
    expect(new Set(ids).size).toBe(1000);
    for (const id of ids) expect(id).toMatch(UUID);
    vi.restoreAllMocks();
  });

  it('stays unique when getRandomValues returns the same bytes every call', () => {
    vi.stubGlobal('crypto', { getRandomValues: (a: Uint8Array) => a.fill(7) });
    const ids = Array.from({ length: 1000 }, () => uniqueId('p'));
    expect(new Set(ids).size).toBe(1000);
  });
});
