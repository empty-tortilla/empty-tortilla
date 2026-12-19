import type { SearchFilterMode } from './search-match';
import { scoreQuery } from './search-match';

/**
 * The @mention model shared by `empty-tortilla-mention` (a textarea) and
 * `empty-tortilla-rich-text` (a contenteditable): the option shape, trigger detection in a
 * run of text, filtering and the active-index walk. Neither the field nor the popup lives
 * here — each host owns its surface and composes `MentionList` for the popup.
 */

/** One mentionable entity. */
export interface MentionOption {
  /** The text inserted after the trigger character. */
  value: string;
  /** Display text in the list; falls back to `value`. */
  label?: string;
  /** Secondary text in the list — a handle, a role, an email. */
  description?: string;
  /** Excluded from selection and skipped by the arrow keys. */
  disabled?: boolean;
  /**
   * Name of a light-DOM slot to project into this option's row, in place of the label and
   * description — for an avatar, an icon, a status dot, anything. The slotted element is
   * physically moved into the `<li>`.
   *
   * The option still needs a `value` (what gets inserted) and should keep a `label`, which
   * becomes the row's accessible name — projected markup does not reliably produce one.
   */
  slot?: string;
}

/** Payload of `emptyTortillaMentionSearch` and `emptyTortillaRichTextSearch`. */
export interface MentionQuery {
  /** The trigger character that opened the list. */
  trigger: string;
  /** Text typed after the trigger, up to the caret. */
  query: string;
}

/** Payload of `emptyTortillaMention` and `emptyTortillaRichTextMention`. */
export interface MentionInsert {
  /** The trigger character the mention was inserted under. */
  trigger: string;
  /** The option that was inserted. */
  option: MentionOption;
  /** The full field value after insertion — text for a textarea, HTML for a rich editor. */
  value: string;
}

/**
 * Finds the trigger governing the caret in `text`, if any. Scans backwards from the caret and
 * stops at the first character that could not be part of a query, so a trigger further back
 * never captures a caret that has already moved past its word.
 *
 * A trigger only counts at a word boundary — the start of the text, or after whitespace.
 * Without that rule an email address opens the list halfway through `ada@example.com`, which
 * is the single most common way this pattern misbehaves. A space ends the query unless
 * `allowSpaces` is set, and a newline always does: a mention never spans lines.
 */
export function detectMentionTrigger(
  text: string,
  caret: number,
  triggers: string[],
  allowSpaces = false,
): { index: number; query: string } | null {
  for (let i = caret - 1; i >= 0; i--) {
    const ch = text.charAt(i);
    if (triggers.includes(ch)) {
      const prev = i > 0 ? text[i - 1] : undefined;
      if (prev !== undefined && !/\s/.test(prev)) return null;
      return { index: i, query: text.slice(i + 1, caret) };
    }
    if (ch === '\n') return null;
    if (/\s/.test(ch) && !allowSpaces) return null;
  }
  return null;
}

/** A mention already in the text: its trigger index, the index just past its value, the option. */
export interface MentionSpan {
  index: number;
  end: number;
  option: MentionOption;
}

/**
 * The mention the caret sits in, if it sits in one: the nearest trigger before the caret that
 * stands at a word boundary, followed by a known option's `value` and then a boundary, with
 * the caret somewhere after the trigger and no later than the value's end. This is how a
 * plain-text field tells "the reader clicked into `@grace`" from "the reader is typing `@gr`":
 * the text reads as a whole mention that was inserted before. The longest matching value wins
 * when one value prefixes another.
 */
export function findMentionAt(
  text: string,
  caret: number,
  triggers: string[],
  options: MentionOption[],
): MentionSpan | null {
  for (let i = caret - 1; i >= 0; i--) {
    const ch = text.charAt(i);
    if (ch === '\n') return null;
    if (!triggers.includes(ch)) continue;
    const prev = i > 0 ? text[i - 1] : undefined;
    if (prev !== undefined && !/\s/.test(prev)) continue;
    let best: MentionSpan | null = null;
    for (const option of options) {
      const end = i + 1 + option.value.length;
      if (!option.value || !text.startsWith(option.value, i + 1)) continue;
      if (end < text.length && !/\s/.test(text.charAt(end))) continue;
      if (caret > end) continue;
      if (!best || end > best.end) best = { index: i, end, option };
    }
    return best;
  }
  return null;
}

export interface MentionFilterOptions {
  /** One or more built-in match modes (OR-composed); see `search-match.ts`. */
  mode?: SearchFilterMode | SearchFilterMode[];
  /** Filter against `description` as well as `value` and `label`. */
  searchDescription?: boolean;
  /** Skip local filtering — the consumer fetched the matches itself. */
  manualFilter?: boolean;
  /** Cap on the number of options returned, best-scored first. */
  maxResults?: number;
}

/** The options matching `query`, best first, capped — or all of them under `manualFilter`. */
export function filterMentionOptions(
  options: MentionOption[],
  query: string,
  { mode, searchDescription = true, manualFilter = false, maxResults }: MentionFilterOptions = {},
): MentionOption[] {
  const cap = (list: MentionOption[]) => (maxResults != null ? list.slice(0, maxResults) : list);
  if (manualFilter || !query) return cap(options);
  const scored = options
    .map((option) => {
      const haystacks = [option.value, option.label ?? ''];
      if (searchDescription) haystacks.push(option.description ?? '');
      const best = haystacks
        .map((text) => (text ? scoreQuery(text, query, mode || 'contains') : null))
        .filter((s): s is number => s !== null)
        .sort((a, b) => b - a)[0];
      return best === undefined ? null : { option, score: best };
    })
    .filter((s): s is { option: MentionOption; score: number } => s !== null)
    .sort((a, b) => b.score - a.score);
  return cap(scored.map((s) => s.option));
}

/** First enabled index at or after `from` in direction `step`, wrapping; -1 when none is. */
export function nextEnabledMention(options: MentionOption[], from: number, step: number): number {
  if (options.length === 0) return -1;
  for (let i = 0; i < options.length; i++) {
    const index = (((from + step * i) % options.length) + options.length) % options.length;
    if (!options[index]?.disabled) return index;
  }
  return -1;
}
