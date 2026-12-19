import { newSpecPage } from '@stencil/core/testing';
import { vi } from 'vitest';
import { createFocusHandOver } from './hand-focus';

async function mount(html: string) {
  const page = await newSpecPage({ components: [], html });
  const box = page.body.querySelector<HTMLElement>('#box')!;
  const at = (selector: string) => page.body.querySelector<HTMLElement>(selector)!;
  const focusOn = (target: Element) => ({ target }) as unknown as FocusEvent;
  const pressOn = (target: Element, pointerType = 'touch') =>
    ({ target, pointerType }) as unknown as PointerEvent;
  return { page, box, at, focusOn, pressOn };
}

const GRID = `
  <button id="outside">outside</button>
  <div id="box" tabindex="-1">
    <span id="text">a header</span>
    <button id="skipped" tabindex="-1">not a Tab stop</button>
    <button id="first">first Tab stop</button>
    <div id="row" tabindex="0"><span id="cell">a cell</span></div>
    <div id="editing" contenteditable="true"><b id="bold">text</b></div>
  </div>`;

describe('createFocusHandOver', () => {
  afterEach(() => vi.useRealTimers());

  it('passes focus that lands on the box to the first Tab stop inside it', async () => {
    const { box, at, focusOn } = await mount(GRID);
    const first = vi.spyOn(at('#first'), 'focus');
    const skipped = vi.spyOn(at('#skipped'), 'focus');
    createFocusHandOver(() => box).focus(focusOn(box));
    expect(first).toHaveBeenCalledTimes(1);
    expect(skipped).not.toHaveBeenCalled();
  });

  it('leaves alone focus that lands on anything else', async () => {
    const { box, at, focusOn } = await mount(GRID);
    const first = vi.spyOn(at('#first'), 'focus');
    const hand = createFocusHandOver(() => box);
    hand.focus(focusOn(at('#row')));
    hand.focus(focusOn(at('#outside')));
    expect(first).not.toHaveBeenCalled();
  });

  it('keeps focus on a box with nothing to pass it to, and gives none up', async () => {
    const { box, focusOn } = await mount(`<div id="box" tabindex="-1"><span>text</span></div>`);
    const blur = vi.spyOn(box, 'blur');
    expect(() => createFocusHandOver(() => box).focus(focusOn(box))).not.toThrow();
    expect(blur).not.toHaveBeenCalled();
  });

  it('does nothing while there is no box', async () => {
    const { box, at, focusOn, pressOn } = await mount(GRID);
    const first = vi.spyOn(at('#first'), 'focus');
    const blur = vi.spyOn(box, 'blur');
    const hand = createFocusHandOver(() => null);
    hand.press(pressOn(at('#text')));
    hand.focus(focusOn(box));
    expect(first).not.toHaveBeenCalled();
    expect(blur).not.toHaveBeenCalled();
  });

  it('gives up the focus a press brings to the box: on the box itself, on a part that takes none', async () => {
    vi.useFakeTimers();
    const { page, box, at, focusOn, pressOn } = await mount(GRID);
    const first = vi.spyOn(at('#first'), 'focus');
    const blur = vi.spyOn(box, 'blur');
    const hand = createFocusHandOver(() => box);
    for (const target of [box, at('#text')]) {
      // A mouse's focus comes while the button is down; a finger's, a moment after it lifts.
      hand.press(pressOn(target));
      hand.focus(focusOn(box));
      page.win.dispatchEvent(new Event('pointerup'));
      vi.advanceTimersByTime(100);
      hand.focus(focusOn(box));
      vi.advanceTimersByTime(1000);
    }
    expect(blur).toHaveBeenCalledTimes(4);
    expect(first).not.toHaveBeenCalled();
    // The press is over: focus that comes to the box next is a reader's.
    hand.focus(focusOn(box));
    expect(first).toHaveBeenCalledTimes(1);
  });

  it('a mouse’s press is over when its button lifts', async () => {
    vi.useFakeTimers();
    const { page, box, at, focusOn, pressOn } = await mount(GRID);
    const first = vi.spyOn(at('#first'), 'focus');
    const blur = vi.spyOn(box, 'blur');
    const hand = createFocusHandOver(() => box);
    hand.press(pressOn(at('#text'), 'mouse'));
    hand.focus(focusOn(box));
    expect(blur).toHaveBeenCalledTimes(1);
    // At once, with no timer between: focus given by script right after a click is a reader's.
    page.win.dispatchEvent(new Event('pointerup'));
    hand.focus(focusOn(box));
    expect(blur).toHaveBeenCalledTimes(1);
    expect(first).toHaveBeenCalledTimes(1);
  });

  it('forgets a press once the pointer has lifted, was cancelled, or was never heard of again', async () => {
    vi.useFakeTimers();
    const { page, box, at, focusOn, pressOn } = await mount(GRID);
    const first = vi.spyOn(at('#first'), 'focus');
    const blur = vi.spyOn(box, 'blur');
    const hand = createFocusHandOver(() => box);
    hand.press(pressOn(at('#text')));
    page.win.dispatchEvent(new Event('pointercancel'));
    vi.advanceTimersByTime(1000);
    hand.focus(focusOn(box));
    expect(first).toHaveBeenCalledTimes(1);
    hand.press(pressOn(at('#text')));
    vi.advanceTimersByTime(60000);
    hand.focus(focusOn(box));
    expect(first).toHaveBeenCalledTimes(2);
    expect(blur).not.toHaveBeenCalled();
  });

  it('takes no note of a press whose focus is not the box’s: a control, a row, an editing host, outside', async () => {
    const { box, at, focusOn, pressOn } = await mount(GRID);
    // (mock-doc has no isContentEditable.)
    Object.defineProperty(at('#editing'), 'isContentEditable', { value: true });
    const first = vi.spyOn(at('#first'), 'focus');
    const blur = vi.spyOn(box, 'blur');
    const hand = createFocusHandOver(() => box);
    for (const id of ['#first', '#skipped', '#cell', '#bold', '#outside']) {
      hand.press(pressOn(at(id)));
      hand.focus(focusOn(box));
    }
    hand.press({ target: null } as unknown as PointerEvent);
    hand.focus(focusOn(box));
    expect(blur).not.toHaveBeenCalled();
    expect(first).toHaveBeenCalledTimes(6);
  });
});
