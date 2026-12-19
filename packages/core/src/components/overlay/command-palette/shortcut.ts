/**
 * The command palette's open shortcut: a `"mod+shift+p"` string read into keys, a keydown
 * matched against it, and the form a person reads ("⇧⌘P" on a Mac, "Ctrl+Shift+P" elsewhere).
 */

/** A parsed shortcut: which modifiers it needs (exactly) and its key, lower-cased. */
export interface PaletteShortcut {
  ctrl: boolean;
  meta: boolean;
  alt: boolean;
  shift: boolean;
  /** `KeyboardEvent.key`, lower-cased: `"k"`, `"/"`, `"enter"`, `" "`. */
  key: string;
}

type NavigatorWithData = Navigator & { userAgentData?: { platform?: string } };

/** Whether the page runs on an Apple platform, where `mod` is ⌘ and ⌥ types characters. */
export function isApplePlatform(nav?: NavigatorWithData): boolean {
  const n =
    nav ?? (typeof navigator === 'undefined' ? undefined : (navigator as NavigatorWithData));
  const platform = n?.userAgentData?.platform || n?.platform || '';
  return /mac|iphone|ipad|ipod|ios/i.test(platform);
}

const KEY_ALIASES: Record<string, string> = { space: ' ', esc: 'escape', plus: '+' };

/**
 * Reads `"alt+k"`, `"mod+shift+p"` or `"/"`: modifier names and one key, joined by `+`. `mod` is
 * ⌘ on Apple platforms and Ctrl elsewhere. `null` for an empty string or one it cannot read.
 */
export function parseShortcut(
  text: string | null | undefined,
  apple: boolean,
): PaletteShortcut | null {
  const parts = (text ?? '')
    .toLowerCase()
    .split('+')
    .map((p) => p.trim());
  const raw = parts.pop();
  if (!raw) return null;
  const s: PaletteShortcut = {
    ctrl: false,
    meta: false,
    alt: false,
    shift: false,
    key: KEY_ALIASES[raw] ?? raw,
  };
  for (const p of parts) {
    if (p === 'mod') s[apple ? 'meta' : 'ctrl'] = true;
    else if (p === 'ctrl' || p === 'control') s.ctrl = true;
    else if (p === 'meta' || p === 'cmd' || p === 'command') s.meta = true;
    else if (p === 'alt' || p === 'option') s.alt = true;
    else if (p === 'shift') s.shift = true;
    else return null;
  }
  return s;
}

const LETTER_OR_DIGIT = /^[a-z0-9]$/;

/**
 * Whether a keydown is the shortcut. The modifiers must match exactly (Alt+K is not
 * Ctrl+Alt+K, which is AltGr+K on Windows), except Shift on a punctuation key, which a layout
 * may need to type it ("/" is Shift+7 on a German keyboard). A letter or digit also matches by
 * its physical key when the typed character is not a Latin one: ⌥K types "˚" on a Mac, and a
 * Cyrillic layout types "л".
 */
export function matchesShortcut(e: KeyboardEvent, s: PaletteShortcut): boolean {
  if (e.ctrlKey !== s.ctrl || e.metaKey !== s.meta || e.altKey !== s.alt) return false;
  const named = LETTER_OR_DIGIT.test(s.key);
  const punctuation = s.key.length === 1 && !named && s.key !== ' ';
  if (!punctuation && e.shiftKey !== s.shift) return false;
  const key = (e.key ?? '').toLowerCase();
  if (key === s.key) return true;
  if (!named || LETTER_OR_DIGIT.test(key)) return false;
  return e.code === (/\d/.test(s.key) ? `Digit${s.key}` : `Key${s.key.toUpperCase()}`);
}

const NOT_TYPED = /^(button|checkbox|color|file|hidden|image|radio|range|reset|submit)$/i;

/** A field the key would type into: a text input, a textarea, a select or `contenteditable`. */
export function isEditableTarget(target: EventTarget | null | undefined): boolean {
  const el = target as HTMLElement | null | undefined;
  if (!el || typeof el.closest !== 'function') return false;
  if (el.isContentEditable || el.closest('[contenteditable=""], [contenteditable="true"]'))
    return true;
  if (el.tagName === 'TEXTAREA' || el.tagName === 'SELECT') return true;
  return el.tagName === 'INPUT' && !NOT_TYPED.test((el as HTMLInputElement).type ?? '');
}

/**
 * Whether the shortcut may fire from inside a field: it needs Ctrl or ⌘, or Alt outside Apple
 * platforms. A plain key, a Shift+key and (on a Mac) an ⌥+key all type a character there.
 */
export function worksInFields(s: PaletteShortcut, apple: boolean): boolean {
  return s.ctrl || s.meta || (s.alt && !apple);
}

const APPLE_KEYS: Record<string, string> = {
  ' ': 'Space',
  enter: '↩',
  escape: '⎋',
  tab: '⇥',
  backspace: '⌫',
  delete: '⌦',
  arrowup: '↑',
  arrowdown: '↓',
  arrowleft: '←',
  arrowright: '→',
};

const OTHER_KEYS: Record<string, string> = {
  ' ': 'Space',
  escape: 'Esc',
  '+': 'Plus',
  arrowup: '↑',
  arrowdown: '↓',
  arrowleft: '←',
  arrowright: '→',
};

/**
 * The shortcut as a person reads it: Apple's symbols in Apple's order with no separator on a Mac
 * (`⌃⌥⇧⌘`, so "⌥K", "⇧⌘P"), names joined by `+` elsewhere ("Alt+K", "Ctrl+Shift+P").
 */
export function formatShortcut(s: PaletteShortcut, apple: boolean): string {
  const name = (apple ? APPLE_KEYS : OTHER_KEYS)[s.key];
  const key =
    name ?? (s.key.length === 1 ? s.key.toUpperCase() : s.key[0].toUpperCase() + s.key.slice(1));
  if (apple) {
    return `${s.ctrl ? '⌃' : ''}${s.alt ? '⌥' : ''}${s.shift ? '⇧' : ''}${s.meta ? '⌘' : ''}${key}`;
  }
  const mods = [s.meta && 'Meta', s.ctrl && 'Ctrl', s.alt && 'Alt', s.shift && 'Shift'];
  return [...mods.filter(Boolean), key].join('+');
}
