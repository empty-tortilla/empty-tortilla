import { vi } from 'vitest';
import { createTypeableTrigger, type TypeableTriggerOwner } from './typeable-trigger';

const owner = (
  over: Partial<TypeableTriggerOwner> & { open?: boolean; disabled?: boolean } = {},
) => {
  const state = { open: !!over.open };
  const o = {
    isDisabled: () => !!over.disabled,
    isReadonly: () => false,
    isOpen: () => state.open,
    setOpen: vi.fn((next: boolean) => (state.open = next)),
    commit: vi.fn(),
    revert: vi.fn(),
    setText: vi.fn(),
    setEditing: vi.fn(),
    setInputInvalid: vi.fn(),
    suppressPanelFocusSteal: vi.fn(),
    focusPanel: vi.fn(),
    ...over,
  };
  return o;
};

/** A keydown as the handler reads it (the spec runs without a DOM). */
const keydown = (key: string, init: Partial<KeyboardEvent> = {}) => {
  const e = {
    key,
    shiftKey: false,
    ctrlKey: false,
    altKey: false,
    metaKey: false,
    isComposing: false,
    defaultPrevented: false,
    ...init,
    preventDefault: () => (e.defaultPrevented = true),
  };
  return e as unknown as KeyboardEvent;
};

describe('createTypeableTrigger: combobox keys', () => {
  it('ArrowDown while closed opens the panel and lets focus move in', () => {
    const o = owner();
    const e = keydown('ArrowDown');
    createTypeableTrigger(o).handleKeyDown(e);
    expect(o.setOpen).toHaveBeenCalledWith(true);
    expect(o.suppressPanelFocusSteal).not.toHaveBeenCalled();
    expect(e.defaultPrevented).toBe(true);
  });

  it('Alt+ArrowDown while closed opens the panel too', () => {
    const o = owner();
    const e = keydown('ArrowDown', { altKey: true });
    createTypeableTrigger(o).handleKeyDown(e);
    expect(o.setOpen).toHaveBeenCalledWith(true);
    expect(e.defaultPrevented).toBe(true);
  });

  it('ArrowDown while disabled does nothing', () => {
    const o = owner({ disabled: true });
    const e = keydown('ArrowDown');
    createTypeableTrigger(o).handleKeyDown(e);
    expect(o.setOpen).not.toHaveBeenCalled();
    expect(e.defaultPrevented).toBe(false);
  });

  it('ArrowDown while open moves focus into the panel', () => {
    const o = owner({ open: true });
    const e = keydown('ArrowDown');
    createTypeableTrigger(o).handleKeyDown(e);
    expect(o.focusPanel).toHaveBeenCalled();
    expect(o.setOpen).not.toHaveBeenCalled();
    expect(e.defaultPrevented).toBe(true);
  });

  it('Alt+ArrowUp while open commits and closes; while closed it is left alone', () => {
    const o = owner({ open: true });
    const e = keydown('ArrowUp', { altKey: true });
    createTypeableTrigger(o).handleKeyDown(e);
    expect(o.commit).toHaveBeenCalled();
    expect(o.setOpen).toHaveBeenCalledWith(false);
    expect(e.defaultPrevented).toBe(true);
    const closed = owner();
    const e2 = keydown('ArrowUp', { altKey: true });
    createTypeableTrigger(closed).handleKeyDown(e2);
    expect(closed.setOpen).not.toHaveBeenCalled();
    expect(e2.defaultPrevented).toBe(false);
  });

  it('leaves the arrows to an IME composition and to Ctrl/Meta chords', () => {
    const o = owner();
    createTypeableTrigger(o).handleKeyDown(keydown('ArrowDown', { isComposing: true }));
    createTypeableTrigger(o).handleKeyDown(keydown('ArrowDown', { ctrlKey: true }));
    createTypeableTrigger(o).handleKeyDown(keydown('ArrowDown', { metaKey: true }));
    expect(o.setOpen).not.toHaveBeenCalled();
  });

  it('Enter keeps its behaviour: opens while closed, commits and closes while open', () => {
    const o = owner();
    const t = createTypeableTrigger(o);
    t.handleKeyDown(keydown('Enter'));
    expect(o.setOpen).toHaveBeenLastCalledWith(true);
    t.handleKeyDown(keydown('Enter'));
    expect(o.commit).toHaveBeenCalled();
    expect(o.setOpen).toHaveBeenLastCalledWith(false);
  });
});

describe('createTypeableTrigger: Escape and the segmented field', () => {
  it('Escape while open discards the text and closes; while closed it is left alone', () => {
    const o = owner({ open: true });
    const e = keydown('Escape');
    createTypeableTrigger(o).handleEscape(e);
    expect(o.setEditing).toHaveBeenCalledWith(false);
    expect(o.revert).toHaveBeenCalled();
    expect(o.commit).not.toHaveBeenCalled();
    expect(o.setOpen).toHaveBeenCalledWith(false);
    expect(e.defaultPrevented).toBe(true);
    const closed = owner();
    const e2 = keydown('Escape');
    createTypeableTrigger(closed).handleEscape(e2);
    expect(closed.revert).not.toHaveBeenCalled();
    expect(e2.defaultPrevented).toBe(false);
  });

  it('Enter on a segment toggles the panel; never opens it while disabled', () => {
    const o = owner();
    const t = createTypeableTrigger(o);
    t.handleSegmentKeyDown(keydown('Enter'));
    expect(o.setOpen).toHaveBeenLastCalledWith(true);
    t.handleSegmentKeyDown(keydown('Enter'));
    expect(o.setOpen).toHaveBeenLastCalledWith(false);
    const off = owner({ disabled: true });
    createTypeableTrigger(off).handleSegmentKeyDown(keydown('Enter'));
    expect(off.setOpen).not.toHaveBeenCalled();
  });

  it('a segment leaves a chorded or composing Enter, and other keys, alone', () => {
    const o = owner();
    const t = createTypeableTrigger(o);
    t.handleSegmentKeyDown(keydown('Enter', { ctrlKey: true }));
    t.handleSegmentKeyDown(keydown('Enter', { isComposing: true }));
    t.handleSegmentKeyDown(keydown('a'));
    expect(o.setOpen).not.toHaveBeenCalled();
  });

  it('toggle opens the closed panel and closes the open one', () => {
    const o = owner();
    const t = createTypeableTrigger(o);
    t.toggle();
    expect(o.setOpen).toHaveBeenLastCalledWith(true);
    t.toggle();
    expect(o.setOpen).toHaveBeenLastCalledWith(false);
  });
});

describe('popover relay', () => {
  it("folds the composed popover's own Open/Close into setOpen, and stops them", () => {
    const o = owner();
    const t = createTypeableTrigger(o);
    const el = {};
    const stop = vi.fn();
    t.relayPopoverOpen({ target: el, currentTarget: el, stopPropagation: stop } as any);
    expect(o.setOpen).toHaveBeenCalledWith(true);
    t.relayPopoverClose({ target: el, currentTarget: el, stopPropagation: stop } as any);
    expect(o.setOpen).toHaveBeenLastCalledWith(false);
    expect(stop).toHaveBeenCalledTimes(2);
  });
  it("leaves a consumer's nested popover's events alone", () => {
    const o = owner();
    const t = createTypeableTrigger(o);
    const stop = vi.fn();
    t.relayPopoverOpen({ target: {}, currentTarget: {}, stopPropagation: stop } as any);
    t.relayPopoverClose({ target: {}, currentTarget: {}, stopPropagation: stop } as any);
    expect(o.setOpen).not.toHaveBeenCalled();
    expect(stop).not.toHaveBeenCalled();
  });
});
