import { newSpecPage } from '@stencil/core/testing';
import { applyRovingTabindex, nextRovingIndex } from './roving-focus';

const keys = { prevKey: 'ArrowLeft', nextKey: 'ArrowRight' };

describe('nextRovingIndex', () => {
  it('moves forward and wraps to the start', () => {
    expect(nextRovingIndex(0, 'ArrowRight', 3, keys)).toBe(1);
    expect(nextRovingIndex(2, 'ArrowRight', 3, keys)).toBe(0);
  });

  it('moves backward and wraps to the end', () => {
    expect(nextRovingIndex(1, 'ArrowLeft', 3, keys)).toBe(0);
    expect(nextRovingIndex(0, 'ArrowLeft', 3, keys)).toBe(2);
  });

  it('jumps to the edges on Home and End', () => {
    expect(nextRovingIndex(1, 'Home', 3, keys)).toBe(0);
    expect(nextRovingIndex(1, 'End', 3, keys)).toBe(2);
  });

  it('lands on the first item from nothing on next, and the last on prev', () => {
    expect(nextRovingIndex(-1, 'ArrowRight', 3, keys)).toBe(0);
    expect(nextRovingIndex(-1, 'ArrowLeft', 3, keys)).toBe(2);
  });

  it('stays on the end item instead of wrapping with wrap: false', () => {
    const grid = { ...keys, wrap: false };
    expect(nextRovingIndex(2, 'ArrowRight', 3, grid)).toBe(2);
    expect(nextRovingIndex(0, 'ArrowLeft', 3, grid)).toBe(0);
    expect(nextRovingIndex(1, 'ArrowRight', 3, grid)).toBe(2);
    expect(nextRovingIndex(1, 'ArrowLeft', 3, grid)).toBe(0);
    expect(nextRovingIndex(0, 'ArrowRight', 1, grid)).toBe(0);
    // From nothing, and by Home and End, as with wrapping.
    expect(nextRovingIndex(-1, 'ArrowRight', 3, grid)).toBe(0);
    expect(nextRovingIndex(-1, 'ArrowLeft', 3, grid)).toBe(2);
    expect(nextRovingIndex(1, 'End', 3, grid)).toBe(2);
  });

  it('returns null for a non-navigation key or an empty list', () => {
    expect(nextRovingIndex(0, 'a', 3, keys)).toBeNull();
    expect(nextRovingIndex(0, 'ArrowRight', 0, keys)).toBeNull();
  });
});

describe('applyRovingTabindex', () => {
  async function buttons(n: number, disabled: number[] = []) {
    const page = await newSpecPage({
      components: [],
      html: `<div>${Array.from({ length: n }, (_, i) => `<button id="b${i}"${disabled.includes(i) ? ' disabled' : ''}></button>`).join('')}</div>`,
    });
    return Array.from(page.doc.querySelectorAll<HTMLElement>('button'));
  }

  it('makes exactly the active element tabbable', async () => {
    const els = await buttons(3);
    applyRovingTabindex(els, 1);
    expect(els.map((e) => e.getAttribute('tabindex'))).toEqual(['-1', '0', '-1']);
  });

  it('falls back to the first enabled element when the active one is not enabled', async () => {
    const els = await buttons(3, [0]);
    applyRovingTabindex(els, 0, (el) => !el.hasAttribute('disabled'));
    expect(els.map((e) => e.getAttribute('tabindex'))).toEqual(['-1', '0', '-1']);
  });

  it('falls back to the first enabled element when there is no active index', async () => {
    const els = await buttons(2);
    applyRovingTabindex(els, -1);
    expect(els.map((e) => e.getAttribute('tabindex'))).toEqual(['0', '-1']);
  });
});
