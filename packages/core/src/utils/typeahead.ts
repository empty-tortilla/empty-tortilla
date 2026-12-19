import { hasModifier, isComposing } from './keys';

/**
 * Typeahead for a composite widget (`tree`, `listbox`, `menu`): a printable character moves
 * the cursor to the next item whose label starts with what was typed. The one implementation —
 * the three components each carried a copy, and the copies drifted (only the tree cycled on a
 * repeated character).
 *
 * ## The rules
 * - Characters typed within `resetMs` of each other build one query; a pause starts a new one.
 * - A one-character query searches from the item after the cursor, and so does the same
 *   character typed again: "s", "s", "s" cycles through the items starting with s (APG).
 * - A longer query searches from the cursor itself, so typing "c", "a" while on "Cat" stays on
 *   "Cat" rather than jumping to a later "Ca…".
 * - The search wraps, skips disabled items and compares case-insensitively; no match leaves
 *   the cursor where it is.
 *
 * The component keeps only what is its own: which labels it has, which are disabled, and how
 * it moves the cursor to the index returned.
 *
 * ```ts
 * private typeahead = createTypeahead();
 * // keydown:
 * if (isTypeaheadKey(e)) {
 *   const i = this.typeahead.next(e.key, labels, cursor, (i) => disabled[i]);
 *   if (i !== -1) moveTo(i);
 * }
 * // disconnectedCallback:
 * this.typeahead.clear();
 * ```
 */

/** How long typed characters accumulate into one query (APG). */
export const TYPEAHEAD_RESET_MS = 500;

export interface Typeahead {
  /**
   * Adds `char` to the query and returns the index in `labels` to move the cursor to, or `-1`
   * when nothing matches. `current` is the cursor's index in `labels` (`-1` for none);
   * `isDisabled` excludes items from the search.
   */
  next(
    char: string,
    labels: readonly string[],
    current: number,
    isDisabled?: (index: number) => boolean,
  ): number;
  /** Drops the query and its timer — call it from `disconnectedCallback`. */
  clear(): void;
}

export function createTypeahead(resetMs: number = TYPEAHEAD_RESET_MS): Typeahead {
  let typed = '';
  let timer: ReturnType<typeof setTimeout> | undefined;
  const clear = () => {
    if (timer) clearTimeout(timer);
    timer = undefined;
    typed = '';
  };
  return {
    clear,
    next(char, labels, current, isDisabled = () => false) {
      if (timer) clearTimeout(timer);
      typed += char.toLowerCase();
      timer = setTimeout(clear, resetMs);
      const repeated = [...typed].every((c) => c === typed[0]);
      const query = repeated ? typed[0] : typed;
      const n = labels.length;
      if (n === 0) return -1;
      const start = repeated ? current + 1 : Math.max(0, current);
      for (let k = 0; k < n; k++) {
        const i = (((start + k) % n) + n) % n;
        if (isDisabled(i)) continue;
        if (labels[i].trim().toLowerCase().startsWith(query)) return i;
      }
      return -1;
    },
  };
}

/**
 * Whether a keydown is a typeahead character: one printable character other than Space (which
 * selects or activates), with no Ctrl, Alt or Meta (Shift is fine — it types capitals), and no
 * IME composition open.
 */
export function isTypeaheadKey(e: KeyboardEvent): boolean {
  return e.key.length === 1 && e.key !== ' ' && !hasModifier(e) && !isComposing(e);
}
