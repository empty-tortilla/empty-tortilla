import { vi } from 'vitest';
import { createSelectTrigger, type SelectTriggerOwner } from './select-trigger';

// The spec runs without a DOM: elements, events and the host are plain shapes.
const el = () => ({ nodeType: 1 }) as unknown as Element;

function setup(state: { open?: boolean; disabled?: boolean; readonly?: boolean } = {}) {
  const trigger = el();
  const list = el();
  const outside = el();
  const host = { contains: (n: unknown) => n === trigger || n === list, querySelector: () => null };
  const s = { open: false, ...state };
  const owner: SelectTriggerOwner = {
    host: () => host as unknown as HTMLElement,
    isDisabled: () => !!s.disabled,
    isReadonly: () => !!s.readonly,
    isOpen: () => s.open,
    setOpen: vi.fn((open: boolean) => (s.open = open)),
    opened: vi.fn(),
    closed: vi.fn(),
    focusEntered: vi.fn(),
    focusLeft: vi.fn(),
  };
  return { trigger, list, outside, owner, s, ctrl: createSelectTrigger(owner) };
}

const evt = <T>(init: Record<string, unknown>) => {
  const e = {
    defaultPrevented: false,
    preventDefault: vi.fn(() => (e.defaultPrevented = true)),
    stopPropagation: vi.fn(),
    shiftKey: false,
    ctrlKey: false,
    altKey: false,
    metaKey: false,
    ...init,
  };
  return e as unknown as T & { defaultPrevented: boolean; stopPropagation: () => void };
};
const key = (k: string, init: Record<string, unknown> = {}) =>
  evt<KeyboardEvent>({ key: k, ...init });
const focusEvent = (relatedTarget: Element | null) => evt<FocusEvent>({ relatedTarget });

describe('createSelectTrigger', () => {
  it('ArrowDown, ArrowUp and Alt+ArrowDown open the closed trigger', () => {
    for (const e of [key('ArrowDown'), key('ArrowUp'), key('ArrowDown', { altKey: true })]) {
      const { ctrl, s } = setup();
      expect(ctrl.handleKeyDown(e)).toBe(true);
      expect(e.defaultPrevented).toBe(true);
      expect(s.open).toBe(true);
    }
  });

  it('leaves the arrows alone while open, disabled, read-only or with Ctrl held', () => {
    for (const [state, e] of [
      [{ open: true }, key('ArrowDown')],
      [{ disabled: true }, key('ArrowDown')],
      [{ readonly: true }, key('ArrowDown')],
      [{}, key('ArrowDown', { ctrlKey: true })],
    ] as const) {
      const { ctrl, owner } = setup(state);
      expect(ctrl.handleKeyDown(e)).toBe(false);
      expect(owner.setOpen).not.toHaveBeenCalled();
    }
  });

  it('a read-only click is stopped before the popover sees it', () => {
    const { ctrl } = setup({ readonly: true });
    const e = evt<MouseEvent>({});
    ctrl.handleClick(e);
    expect(e.defaultPrevented).toBe(true);
    expect(e.stopPropagation).toHaveBeenCalled();
  });

  it('the popover relay is stopped and settles open/closed in the owner', () => {
    const { ctrl, owner, s } = setup();
    const open = evt<CustomEvent<void>>({});
    ctrl.relayPopoverOpen(open);
    expect(open.stopPropagation).toHaveBeenCalled();
    expect(s.open).toBe(true);
    expect(owner.opened).toHaveBeenCalledOnce();
    ctrl.relayPopoverClose(evt<CustomEvent<void>>({}));
    expect(s.open).toBe(false);
    expect(owner.closed).toHaveBeenCalledOnce();
  });

  it("a consumer's popover nested in the panel is left alone: its events are not the panel's", () => {
    const { ctrl, owner, s } = setup();
    const popover = el();
    const nested = evt<CustomEvent<void>>({ target: el(), currentTarget: popover });
    ctrl.relayPopoverOpen(nested);
    expect(nested.stopPropagation).not.toHaveBeenCalled();
    expect(owner.opened).not.toHaveBeenCalled();
    expect(s.open).toBe(false);
    const own = evt<CustomEvent<void>>({ target: popover, currentTarget: popover });
    ctrl.relayPopoverOpen(own);
    expect(own.stopPropagation).toHaveBeenCalled();
    expect(owner.opened).toHaveBeenCalledOnce();
  });

  it('focus moving inside the control is neither an entry nor a leave', () => {
    const { ctrl, owner, trigger, list } = setup({ open: true });
    ctrl.handleFocusOut(focusEvent(list));
    ctrl.handleFocusIn(focusEvent(trigger));
    expect(owner.focusLeft).not.toHaveBeenCalled();
    expect(owner.focusEntered).not.toHaveBeenCalled();
    expect(owner.setOpen).not.toHaveBeenCalled();
  });

  it('focus leaving for another element closes; falling to nothing only reports the leave', () => {
    const away = setup({ open: true });
    away.ctrl.handleFocusOut(focusEvent(away.outside));
    expect(away.owner.focusLeft).toHaveBeenCalledOnce();
    expect(away.s.open).toBe(false);

    const lost = setup({ open: true });
    lost.ctrl.handleFocusOut(focusEvent(null));
    expect(lost.owner.focusLeft).not.toHaveBeenCalled();
    expect(lost.s.open).toBe(true);

    const closed = setup();
    closed.ctrl.handleFocusOut(focusEvent(null));
    expect(closed.owner.focusLeft).toHaveBeenCalledOnce();
  });

  it('focus falling to nothing with the popup open is a leave only if the popup closes on it', () => {
    // A click on panel padding, then back into the list: one visit.
    const back = setup({ open: true });
    back.ctrl.handleFocusOut(focusEvent(null));
    back.ctrl.handleFocusIn(focusEvent(null));
    back.ctrl.relayPopoverClose(evt<CustomEvent<void>>({}));
    expect(back.owner.focusLeft).not.toHaveBeenCalled();
    expect(back.owner.focusEntered).not.toHaveBeenCalled();

    // A click on panel padding, then an outside click closes the popup: the leave lands then.
    const away = setup({ open: true });
    away.ctrl.handleFocusOut(focusEvent(null));
    away.ctrl.relayPopoverClose(evt<CustomEvent<void>>({}));
    expect(away.owner.focusLeft).toHaveBeenCalledOnce();
  });

  it('focus that Tab takes to nothing with the popup open is a leave, and closes it', () => {
    vi.useFakeTimers();
    try {
      const { ctrl, owner, s } = setup({ open: true });
      // Tab pressed in the popup, last on the page: no element is named as taking the focus.
      ctrl.handleKeyDownWithin(key('Tab'));
      ctrl.handleFocusOut(focusEvent(null));
      expect(owner.focusLeft).toHaveBeenCalledTimes(1);
      expect(s.open).toBe(false);

      // The note lasts for that key's own focus move: a later press on the popup's padding
      // is held back again.
      vi.runAllTimers();
      const again = setup({ open: true });
      again.ctrl.handleKeyDownWithin(key('Tab'));
      vi.runAllTimers();
      again.ctrl.handleFocusOut(focusEvent(null));
      expect(again.owner.focusLeft).not.toHaveBeenCalled();
      expect(again.s.open).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });

  it('other keys leave a focus fall to nothing as it was: held back while the popup is open', () => {
    const { ctrl, owner, s } = setup({ open: true });
    ctrl.handleKeyDownWithin(key('ArrowDown'));
    ctrl.handleFocusOut(focusEvent(null));
    expect(owner.focusLeft).not.toHaveBeenCalled();
    expect(s.open).toBe(true);
  });

  it('Tab onto another part of the control is still no leave', () => {
    const { ctrl, owner, s, list } = setup({ open: true });
    ctrl.handleKeyDownWithin(key('Tab'));
    ctrl.handleFocusOut(focusEvent(list));
    expect(owner.focusLeft).not.toHaveBeenCalled();
    expect(s.open).toBe(true);
  });

  it('focus arriving from outside is an entry', () => {
    const { ctrl, owner, outside } = setup();
    ctrl.handleFocusIn(focusEvent(outside));
    expect(owner.focusEntered).toHaveBeenCalledOnce();
  });
});
