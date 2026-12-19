import { createTypeahead, isTypeaheadKey, TYPEAHEAD_RESET_MS } from './typeahead';

const labels = ['Apple', 'Salt', 'Banana', 'Sugar', 'Cat', 'Carrot', 'Cabbage'];

describe('createTypeahead', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('moves to the next label starting with the character, searching after the cursor', () => {
    const t = createTypeahead();
    expect(t.next('s', labels, 0)).toBe(1);
    t.clear();
    expect(t.next('s', labels, 1)).toBe(3);
  });

  it('cycles through the matches when the same character is typed again', () => {
    const t = createTypeahead();
    let at = t.next('s', labels, 0);
    expect(at).toBe(1);
    at = t.next('s', labels, at);
    expect(at).toBe(3);
    at = t.next('s', labels, at);
    expect(at).toBe(1);
  });

  it('starts a longer query at the cursor, so the label that already matches keeps it', () => {
    const t = createTypeahead();
    const at = t.next('c', labels, 0);
    expect(at).toBe(4); // Cat
    expect(t.next('a', labels, at)).toBe(4); // "ca" — still Cat
    expect(t.next('r', labels, 4)).toBe(5); // "car" — Carrot
  });

  it('wraps, is case-insensitive and returns -1 when nothing matches', () => {
    const t = createTypeahead();
    expect(t.next('A', labels, 6)).toBe(0);
    t.clear();
    expect(t.next('z', labels, 0)).toBe(-1);
  });

  it('skips disabled labels', () => {
    const t = createTypeahead();
    expect(t.next('s', labels, 0, (i) => i === 1)).toBe(3);
  });

  it('starts a new query after the reset delay, and on clear()', () => {
    const t = createTypeahead();
    expect(t.next('c', labels, 0)).toBe(4);
    vi.advanceTimersByTime(TYPEAHEAD_RESET_MS + 1);
    expect(t.next('b', labels, 4)).toBe(2); // "b", not "cb"
    t.clear();
    expect(t.next('a', labels, 2)).toBe(0); // "a", not "ba"
  });

  it('returns -1 for an empty list and from nothing focused searches from the first', () => {
    const t = createTypeahead();
    expect(t.next('a', [], -1)).toBe(-1);
    t.clear();
    expect(t.next('a', labels, -1)).toBe(0);
  });
});

describe('isTypeaheadKey', () => {
  // A keydown-shaped object (the spec runs without a DOM `KeyboardEvent`).
  const key = (init: Partial<KeyboardEvent>) =>
    ({
      key: '',
      keyCode: 0,
      isComposing: false,
      shiftKey: false,
      ctrlKey: false,
      altKey: false,
      metaKey: false,
      ...init,
    }) as KeyboardEvent;
  it('takes one printable character, Shift included', () => {
    expect(isTypeaheadKey(key({ key: 'a' }))).toBe(true);
    expect(isTypeaheadKey(key({ key: 'A', shiftKey: true }))).toBe(true);
  });
  it('refuses Space, named keys, command modifiers and a composing IME', () => {
    expect(isTypeaheadKey(key({ key: ' ' }))).toBe(false);
    expect(isTypeaheadKey(key({ key: 'ArrowDown' }))).toBe(false);
    expect(isTypeaheadKey(key({ key: 'a', ctrlKey: true }))).toBe(false);
    expect(isTypeaheadKey(key({ key: 'a', altKey: true }))).toBe(false);
    expect(isTypeaheadKey(key({ key: 'a', metaKey: true }))).toBe(false);
    expect(isTypeaheadKey(key({ key: 'a', isComposing: true }))).toBe(false);
  });
});
