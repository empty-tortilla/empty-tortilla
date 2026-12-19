import { hasModifier, isComposing } from './keys';

/** A keydown-shaped object (the spec runs without a DOM `KeyboardEvent`). */
const kd = (init: Partial<KeyboardEvent>): KeyboardEvent =>
  ({ key: '', keyCode: 0, isComposing: false, ...mods({}), ...init }) as KeyboardEvent;

const mods = (m: Partial<Record<'shiftKey' | 'ctrlKey' | 'altKey' | 'metaKey', boolean>>) => ({
  shiftKey: false,
  ctrlKey: false,
  altKey: false,
  metaKey: false,
  ...m,
});

describe('isComposing', () => {
  it('is true while an IME composes, and for the keyCode 229 Safari sends after it', () => {
    expect(isComposing(kd({ key: 'Enter', isComposing: true }))).toBe(true);
    expect(isComposing(kd({ key: 'Enter', keyCode: 229 }))).toBe(true);
  });

  it('is false for an ordinary key', () => {
    expect(isComposing(kd({ key: 'Enter', keyCode: 13 }))).toBe(false);
  });
});

describe('hasModifier', () => {
  it('counts Alt, Ctrl and Meta by default and lets Shift through', () => {
    expect(hasModifier(mods({}))).toBe(false);
    expect(hasModifier(mods({ shiftKey: true }))).toBe(false);
    expect(hasModifier(mods({ altKey: true }))).toBe(true);
    expect(hasModifier(mods({ ctrlKey: true }))).toBe(true);
    expect(hasModifier(mods({ metaKey: true }))).toBe(true);
  });

  it('counts Shift too with an empty allow list', () => {
    expect(hasModifier(mods({ shiftKey: true }), [])).toBe(true);
    expect(hasModifier(mods({}), [])).toBe(false);
  });

  it('lets the named modifiers through and still stops the rest', () => {
    const owned = ['shift', 'ctrl'] as const;
    expect(hasModifier(mods({ ctrlKey: true, shiftKey: true }), owned)).toBe(false);
    expect(hasModifier(mods({ ctrlKey: true, altKey: true }), owned)).toBe(true);
    expect(hasModifier(mods({ metaKey: true }), owned)).toBe(true);
  });
});
