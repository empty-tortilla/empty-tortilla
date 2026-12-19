import { MockDocument } from '@stencil/core/mock-doc';
import {
  formatShortcut,
  isApplePlatform,
  isEditableTarget,
  matchesShortcut,
  parseShortcut,
  worksInFields,
} from './shortcut';

/** The fields of a keydown `matchesShortcut` reads. */
const key = (init: Partial<KeyboardEvent>): KeyboardEvent =>
  ({
    key: '',
    code: '',
    ctrlKey: false,
    metaKey: false,
    altKey: false,
    shiftKey: false,
    ...init,
  }) as KeyboardEvent;

describe('command palette shortcut', () => {
  it('reads mod as ⌘ on Apple platforms and Ctrl elsewhere', () => {
    expect(parseShortcut('mod+shift+p', true)).toEqual({
      ctrl: false,
      meta: true,
      alt: false,
      shift: true,
      key: 'p',
    });
    expect(parseShortcut('Mod+Shift+P', false)).toMatchObject({ ctrl: true, meta: false });
    expect(parseShortcut('ctrl+space', false)).toMatchObject({ ctrl: true, key: ' ' });
  });

  it('reads an empty or unknown shortcut as off', () => {
    expect(parseShortcut('', false)).toBeNull();
    expect(parseShortcut(undefined, false)).toBeNull();
    expect(parseShortcut('alt+', false)).toBeNull();
    expect(parseShortcut('hyper+k', false)).toBeNull();
  });

  it('formats Apple symbols in Apple order, and names joined by + elsewhere', () => {
    const fmt = (text: string, apple: boolean) =>
      formatShortcut(parseShortcut(text, apple)!, apple);
    expect(fmt('alt+k', true)).toBe('⌥K');
    expect(fmt('mod+shift+p', true)).toBe('⇧⌘P');
    expect(fmt('alt+k', false)).toBe('Alt+K');
    expect(fmt('mod+shift+p', false)).toBe('Ctrl+Shift+P');
    expect(fmt('ctrl+alt+space', false)).toBe('Ctrl+Alt+Space');
    expect(fmt('/', false)).toBe('/');
    expect(fmt('f1', false)).toBe('F1');
  });

  it('matches exact modifiers: Alt+K is not AltGr+K (Ctrl+Alt) or Shift+Alt+K', () => {
    const s = parseShortcut('alt+k', false)!;
    expect(matchesShortcut(key({ key: 'k', altKey: true }), s)).toBe(true);
    expect(matchesShortcut(key({ key: 'K', altKey: true }), s)).toBe(true);
    expect(matchesShortcut(key({ key: 'k', altKey: true, ctrlKey: true }), s)).toBe(false);
    expect(matchesShortcut(key({ key: 'K', altKey: true, shiftKey: true }), s)).toBe(false);
    expect(matchesShortcut(key({ key: 'k' }), s)).toBe(false);
  });

  it('matches a letter by its physical key when the typed character is not Latin', () => {
    const s = parseShortcut('alt+k', true)!;
    // ⌥K types "˚" on a Mac; a Cyrillic layout types "л"; a Dvorak "t" is another key.
    expect(matchesShortcut(key({ key: '˚', code: 'KeyK', altKey: true }), s)).toBe(true);
    expect(matchesShortcut(key({ key: 'л', code: 'KeyK', altKey: true }), s)).toBe(true);
    expect(matchesShortcut(key({ key: 't', code: 'KeyK', altKey: true }), s)).toBe(false);
  });

  it('lets a punctuation key through whatever Shift it took to type it', () => {
    const s = parseShortcut('mod+/', false)!;
    expect(matchesShortcut(key({ key: '/', ctrlKey: true }), s)).toBe(true);
    // "/" is Shift+7 on a German keyboard.
    expect(
      matchesShortcut(key({ key: '/', code: 'Digit7', ctrlKey: true, shiftKey: true }), s),
    ).toBe(true);
  });

  it('works in a field only with Ctrl or ⌘, or Alt outside Apple platforms', () => {
    expect(worksInFields(parseShortcut('mod+k', true)!, true)).toBe(true);
    expect(worksInFields(parseShortcut('alt+k', false)!, false)).toBe(true);
    expect(worksInFields(parseShortcut('alt+k', true)!, true)).toBe(false);
    expect(worksInFields(parseShortcut('/', false)!, false)).toBe(false);
    expect(worksInFields(parseShortcut('shift+k', false)!, false)).toBe(false);
  });

  it('tells a field from a control', () => {
    const document = new MockDocument() as unknown as Document;
    const el = (tag: string, attrs: Record<string, string> = {}) => {
      const e = document.createElement(tag);
      for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
      document.body.append(e);
      return e;
    };
    expect(isEditableTarget(el('input'))).toBe(true);
    expect(isEditableTarget(el('input', { type: 'search' }))).toBe(true);
    expect(isEditableTarget(el('textarea'))).toBe(true);
    expect(isEditableTarget(el('input', { type: 'checkbox' }))).toBe(false);
    expect(isEditableTarget(el('button'))).toBe(false);
    const editor = el('div', { contenteditable: 'true' });
    const inner = document.createElement('span');
    editor.append(inner);
    expect(isEditableTarget(inner)).toBe(true);
    expect(isEditableTarget(document)).toBe(false);
  });

  it('knows an Apple platform from userAgentData or the legacy platform string', () => {
    const nav = (n: object) => n as Navigator;
    expect(isApplePlatform(nav({ userAgentData: { platform: 'macOS' }, platform: '' }))).toBe(true);
    expect(isApplePlatform(nav({ platform: 'MacIntel' }))).toBe(true);
    expect(isApplePlatform(nav({ platform: 'iPhone' }))).toBe(true);
    expect(
      isApplePlatform(nav({ userAgentData: { platform: 'Windows' }, platform: 'Win32' })),
    ).toBe(false);
    expect(isApplePlatform(nav({ platform: 'Linux x86_64' }))).toBe(false);
  });
});
