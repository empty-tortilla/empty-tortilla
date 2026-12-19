import { newSpecPage } from '@stencil/core/testing';
import { inlineArrowKeys, inlineSign, logicalArrowKey, resolveDirection } from './direction';

async function elementIn(html: string, selector = '#target') {
  const page = await newSpecPage({ components: [], html });
  return page.doc.querySelector(selector)!;
}

describe('resolveDirection', () => {
  it('defaults to ltr with nothing declared', async () => {
    expect(resolveDirection(await elementIn(`<div id="target"></div>`))).toBe('ltr');
  });

  it('returns ltr for a null element rather than throwing', () => {
    expect(resolveDirection(null)).toBe('ltr');
    expect(resolveDirection(undefined)).toBe('ltr');
  });

  it('reads dir from the element itself', async () => {
    expect(resolveDirection(await elementIn(`<div id="target" dir="rtl"></div>`))).toBe('rtl');
  });

  it('inherits dir from an ancestor', async () => {
    const el = await elementIn(`<div dir="rtl"><section><span id="target"></span></section></div>`);
    expect(resolveDirection(el)).toBe('rtl');
  });

  it('takes the nearest declaration when they nest', async () => {
    const el = await elementIn(
      `<div dir="rtl"><div dir="ltr"><span id="target"></span></div></div>`,
    );
    expect(resolveDirection(el)).toBe('ltr');
  });

  it('accepts an uppercase attribute value', async () => {
    expect(resolveDirection(await elementIn(`<div id="target" dir="RTL"></div>`))).toBe('rtl');
  });

  it('ignores a meaningless dir value instead of guessing', async () => {
    // `dir="auto"` resolves per-content in a real browser; treating it as RTL would be a guess.
    expect(resolveDirection(await elementIn(`<div id="target" dir="auto"></div>`))).toBe('ltr');
  });
});

describe('logicalArrowKey', () => {
  it('passes the inline arrows straight through in ltr', async () => {
    const el = await elementIn(`<div id="target"></div>`);
    expect(logicalArrowKey('ArrowRight', el)).toBe('ArrowRight');
    expect(logicalArrowKey('ArrowLeft', el)).toBe('ArrowLeft');
  });

  it('swaps the inline arrows in rtl', async () => {
    const el = await elementIn(`<div id="target" dir="rtl"></div>`);
    expect(logicalArrowKey('ArrowRight', el)).toBe('ArrowLeft');
    expect(logicalArrowKey('ArrowLeft', el)).toBe('ArrowRight');
  });

  it('leaves the block axis alone — it does not reverse in rtl', async () => {
    const el = await elementIn(`<div id="target" dir="rtl"></div>`);
    expect(logicalArrowKey('ArrowUp', el)).toBe('ArrowUp');
    expect(logicalArrowKey('ArrowDown', el)).toBe('ArrowDown');
  });

  it('leaves unrelated keys alone', async () => {
    const el = await elementIn(`<div id="target" dir="rtl"></div>`);
    for (const key of ['Enter', ' ', 'Home', 'End', 'Escape', 'Tab', 'a']) {
      expect(logicalArrowKey(key, el)).toBe(key);
    }
  });

  it('is its own inverse, so a double application is a no-op', async () => {
    const el = await elementIn(`<div id="target" dir="rtl"></div>`);
    expect(logicalArrowKey(logicalArrowKey('ArrowRight', el), el)).toBe('ArrowRight');
  });
});

describe('inlineArrowKeys', () => {
  it('maps ltr horizontal to left/right', async () => {
    const el = await elementIn(`<div id="target"></div>`);
    expect(inlineArrowKeys(el, 'horizontal')).toEqual({
      prevKey: 'ArrowLeft',
      nextKey: 'ArrowRight',
    });
  });

  it('maps rtl horizontal to right/left', async () => {
    const el = await elementIn(`<div id="target" dir="rtl"></div>`);
    expect(inlineArrowKeys(el, 'horizontal')).toEqual({
      prevKey: 'ArrowRight',
      nextKey: 'ArrowLeft',
    });
  });

  it('leaves a vertical widget on up/down regardless of direction', async () => {
    // The block axis does not reverse in RTL, so a vertical widget must not be touched.
    const rtl = await elementIn(`<div id="target" dir="rtl"></div>`);
    const ltr = await elementIn(`<div id="target"></div>`);
    const expected = { prevKey: 'ArrowUp', nextKey: 'ArrowDown' };
    expect(inlineArrowKeys(rtl, 'vertical')).toEqual(expected);
    expect(inlineArrowKeys(ltr, 'vertical')).toEqual(expected);
  });

  it('defaults to horizontal', async () => {
    const el = await elementIn(`<div id="target" dir="rtl"></div>`);
    expect(inlineArrowKeys(el)).toEqual({ prevKey: 'ArrowRight', nextKey: 'ArrowLeft' });
  });
});

describe('inlineSign', () => {
  it('is 1 in LTR and -1 in RTL, so a horizontal pointer delta reads as pure LTR', async () => {
    expect(inlineSign(await elementIn(`<div id="target"></div>`))).toBe(1);
    expect(inlineSign(await elementIn(`<div dir="rtl"><span id="target"></span></div>`))).toBe(-1);
    expect(inlineSign(null)).toBe(1);
  });
});
