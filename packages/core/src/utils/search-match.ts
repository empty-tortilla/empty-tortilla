/**
 * Shared, dependency-free search/filter matching utility used by any component with a
 * filterable list of candidates (currently `empty-tortilla-combobox` and
 * `empty-tortilla-command-palette`). Supports nine composable built-in matching modes plus a
 * small set of cross-cutting `SearchOptions` modifiers. Every mode produces a numeric score on
 * match (not just `fuzzy`), with fixed precedence tiers so composing multiple modes via an
 * array ranks results sensibly while keeping single-mode use byte-for-byte backward compatible
 * (relies on `Array.prototype.sort`'s ES2019+ stability guarantee: an all-equal-score array
 * sorts back to its original order).
 */

export type SearchFilterMode =
  /** Case-insensitive whole-string equality. */
  | 'exact'
  /** Case-insensitive prefix of the whole string. */
  | 'startsWith'
  /** Query appears as a complete word anywhere in the text. */
  | 'wholeWord'
  /** Any word in the text starts with the query. */
  | 'wordStartsWith'
  /** Query is a prefix of the text's word-initials, e.g. "os" -> "Open Settings". */
  | 'acronym'
  /** Case-insensitive substring anywhere (existing default). */
  | 'contains'
  /** Case-insensitive suffix. */
  | 'endsWith'
  /** Edit-distance-tolerant match against individual words (Damerau-Levenshtein). */
  | 'typo'
  /** Ordered-subsequence match (VS Code-style), graded by score. */
  | 'fuzzy';

export interface SearchOptions {
  /** Strip diacritics from both text and query before matching (e.g. "café" ~ "cafe").
   *  Applies underneath every active built-in mode — not itself a mode, since it's a
   *  modifier rather than an alternative matching strategy. Does NOT apply to custom
   *  predicate entries in a component's `filterMode` array — a consumer's own function
   *  receives the raw text and normalizes it itself if it wants to. Default false (opt-in),
   *  so this is zero behavior change for every existing consumer. */
  diacriticInsensitive?: boolean;
  /** Match with exact case instead of the default case-insensitive comparison. Like
   *  `diacriticInsensitive`, applies only to the built-in modes — a custom function always
   *  receives the raw text/query and handles case itself. Default false (today's
   *  case-insensitive behavior is unchanged unless a consumer opts into this). */
  caseSensitive?: boolean;
  /** Split `query` into whitespace-separated terms (via `splitTerms`) and require every term
   *  to independently score a match against the given `modes` (AND across terms, each term
   *  still OR-composed across `modes` as usual) — summing each term's score. Handled natively
   *  here so `scoreQuery`/`bestScore` are directly useful and testable on their own with just
   *  built-in modes. Default false (today's "whole query as one unit" behavior is unchanged).
   *  Components with custom-function `filterMode` entries (combobox, command-palette) do NOT
   *  pass this option through — they replicate the term-splitting themselves (via the same
   *  exported `splitTerms()`) so custom functions can also participate in the same per-term
   *  OR, which this option alone can't provide since it has no notion of "custom functions". */
  multiTerm?: boolean;
}

/** Fixed score for a consumer-supplied custom predicate match (see combobox/command-palette's
 *  `filterMode` array) — ranked above every built-in mode's fixed tier, since an explicit
 *  custom check is the most deliberate match a consumer can specify. */
export const CUSTOM_MATCH_SCORE = 1_000_000;

// Fixed-tier scores for boolean matchers, highest to lowest. Chosen with enough headroom
// between tiers that typo's/fuzzy's graded sub-ranges (below) never cross into a neighboring
// tier.
const SCORE_EXACT = 900_000;
const SCORE_STARTS_WITH = 800_000;
const SCORE_WHOLE_WORD = 700_000;
const SCORE_WORD_STARTS_WITH = 600_000;
const SCORE_ACRONYM = 500_000;
const SCORE_CONTAINS = 400_000;
const SCORE_ENDS_WITH = 400_000;

// typo's graded sub-range: (SCORE_TYPO_MAX - distance-based falloff), always < SCORE_ENDS_WITH
// and > SCORE_FUZZY_MAX.
const SCORE_TYPO_MAX = 300_000;
const SCORE_TYPO_MIN = 200_001;

// fuzzy's graded sub-range: always < SCORE_TYPO_MIN.
const SCORE_FUZZY_MAX = 200_000;
const SCORE_FUZZY_MIN = 1;

/** Split a query into non-empty whitespace-separated terms. Exported (not just used internally
 *  by `SearchOptions.multiTerm`) so combobox/command-palette can apply the exact same splitting
 *  to their custom-function entries — see `SearchOptions.multiTerm`'s doc comment for why those
 *  two components replicate this at the component level instead of just passing
 *  `multiTerm: true` through to `scoreQuery`/`bestScore`. */
export function splitTerms(query: string): string[] {
  return query.trim().split(/\s+/).filter(Boolean);
}

function stripDiacritics(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '');
}

function normalize(text: string, options?: SearchOptions): string {
  let result = text;
  if (!options?.caseSensitive) result = result.toLowerCase();
  if (options?.diacriticInsensitive) result = stripDiacritics(result);
  return result;
}

/** Splits text into words on runs of non-letter/non-digit characters, dropping empty pieces. */
function words(text: string): string[] {
  return text.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
}

function matchExact(text: string, query: string): boolean {
  return text === query;
}

function matchStartsWith(text: string, query: string): boolean {
  return text.startsWith(query);
}

function matchContains(text: string, query: string): boolean {
  return text.includes(query);
}

function matchEndsWith(text: string, query: string): boolean {
  return text.endsWith(query);
}

function matchWholeWord(text: string, query: string): boolean {
  return words(text).some((w) => w === query);
}

function matchWordStartsWith(text: string, query: string): boolean {
  return words(text).some((w) => w.startsWith(query));
}

function matchAcronym(text: string, query: string): boolean {
  const initials = words(text)
    .map((w) => w[0])
    .join('');
  return initials.startsWith(query);
}

/** Damerau-Levenshtein edit distance (with transpositions), dependency-free DP implementation. */
function editDistance(a: string, b: string): number {
  const la = a.length;
  const lb = b.length;
  if (la === 0) return lb;
  if (lb === 0) return la;

  const d: number[][] = Array.from({ length: la + 1 }, () => new Array<number>(lb + 1).fill(0));
  for (let i = 0; i <= la; i++) d[i][0] = i;
  for (let j = 0; j <= lb; j++) d[0][j] = j;

  for (let i = 1; i <= la; i++) {
    for (let j = 1; j <= lb; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let value = Math.min(
        d[i - 1][j] + 1, // deletion
        d[i][j - 1] + 1, // insertion
        d[i - 1][j - 1] + cost, // substitution
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        value = Math.min(value, d[i - 2][j - 2] + cost); // transposition
      }
      d[i][j] = value;
    }
  }
  return d[la][lb];
}

function typoThreshold(queryLength: number): number {
  return queryLength <= 4 ? 1 : queryLength <= 8 ? 2 : 3;
}

/** Returns a score in typo's sub-range, or null if no word is within the length-scaled
 *  edit-distance threshold. */
function scoreTypo(text: string, query: string): number | null {
  if (!query) return null;
  let minDistance = Infinity;
  for (const w of words(text)) {
    const distance = editDistance(w, query);
    if (distance < minDistance) minDistance = distance;
  }
  const threshold = typoThreshold(query.length);
  if (minDistance > threshold) return null;
  if (minDistance === 0) return SCORE_TYPO_MAX;
  const ratio = 1 - minDistance / (threshold + 1);
  return Math.round(SCORE_TYPO_MIN + ratio * (SCORE_TYPO_MAX - SCORE_TYPO_MIN));
}

/** Ordered-subsequence fuzzy match (VS Code-style): every query char must appear in text in
 *  order (not necessarily contiguous). Returns a graded score in fuzzy's sub-range rewarding
 *  contiguous runs, word-boundary starts, and earlier/shorter matches — or null if not every
 *  query char could be consumed. */
function scoreFuzzy(text: string, query: string): number | null {
  if (!query) return SCORE_FUZZY_MAX;

  let textIndex = 0;
  let queryIndex = 0;
  let consecutiveRun = 0;
  let bonus = 0;
  let firstMatchIndex = -1;

  while (textIndex < text.length && queryIndex < query.length) {
    if (text[textIndex] === query[queryIndex]) {
      if (firstMatchIndex === -1) firstMatchIndex = textIndex;
      const isWordStart = textIndex === 0 || !/[\p{L}\p{N}]/u.test(text[textIndex - 1]);
      if (isWordStart) bonus += 2;
      consecutiveRun += 1;
      bonus += Math.min(consecutiveRun, 5); // reward contiguous runs, capped
      queryIndex += 1;
    } else {
      consecutiveRun = 0;
    }
    textIndex += 1;
  }

  if (queryIndex < query.length) return null; // not every query char was consumed

  const latePenalty = Math.min(firstMatchIndex, 20);
  const lengthPenalty = Math.min(text.length, 50) * 0.1;
  const raw = bonus * 4 - latePenalty - lengthPenalty;

  // Normalize into fuzzy's sub-range.
  const clamped = Math.max(0, Math.min(raw, 100));
  return Math.round(SCORE_FUZZY_MIN + (clamped / 100) * (SCORE_FUZZY_MAX - SCORE_FUZZY_MIN));
}

function scoreSingleMode(text: string, query: string, mode: SearchFilterMode): number | null {
  switch (mode) {
    case 'exact':
      return matchExact(text, query) ? SCORE_EXACT : null;
    case 'startsWith':
      return matchStartsWith(text, query) ? SCORE_STARTS_WITH : null;
    case 'wholeWord':
      return matchWholeWord(text, query) ? SCORE_WHOLE_WORD : null;
    case 'wordStartsWith':
      return matchWordStartsWith(text, query) ? SCORE_WORD_STARTS_WITH : null;
    case 'acronym':
      return matchAcronym(text, query) ? SCORE_ACRONYM : null;
    case 'contains':
      return matchContains(text, query) ? SCORE_CONTAINS : null;
    case 'endsWith':
      return matchEndsWith(text, query) ? SCORE_ENDS_WITH : null;
    case 'typo':
      return scoreTypo(text, query);
    case 'fuzzy':
      return scoreFuzzy(text, query);
  }
}

function scoreOneTerm(
  text: string,
  term: string,
  modeList: SearchFilterMode[],
  options?: SearchOptions,
): number | null {
  if (!term) return 0; // empty query/term matches everything, contributes no score

  const normalizedText = normalize(text, options);
  const normalizedTerm = normalize(term, options);

  let best: number | null = null;
  for (const mode of modeList) {
    const score = scoreSingleMode(normalizedText, normalizedTerm, mode);
    if (score !== null && (best === null || score > best)) best = score;
  }
  return best;
}

/** Best score for `text` against `query` across one or more OR-composed `modes` (and, if
 *  `options.multiTerm` is set, across every whitespace-separated term of `query`, AND-combined
 *  and summed); `null` if no match. An empty `query` always matches (score `0`). */
export function scoreQuery(
  text: string,
  query: string,
  modes: SearchFilterMode | SearchFilterMode[],
  options?: SearchOptions,
): number | null {
  const modeList = Array.isArray(modes) ? modes : [modes];
  if (!query) return 0;

  if (!options?.multiTerm) {
    return scoreOneTerm(text, query, modeList, options);
  }

  const terms = splitTerms(query);
  if (terms.length === 0) return 0;

  let total = 0;
  for (const term of terms) {
    const termScore = scoreOneTerm(text, term, modeList, options);
    if (termScore === null) return null;
    total += termScore;
  }
  return total;
}

export function matchesQuery(
  text: string,
  query: string,
  modes: SearchFilterMode | SearchFilterMode[],
  options?: SearchOptions,
): boolean {
  return scoreQuery(text, query, modes, options) !== null;
}

/** Best score for `query` across every field in `fields` (skipping `null`/`undefined`
 *  entries), every OR-composed mode in `modes`, and (if `options.multiTerm`) every term of
 *  `query`; `null` if nothing matches in any field. */
export function bestScore(
  fields: Array<string | undefined | null>,
  query: string,
  modes: SearchFilterMode | SearchFilterMode[],
  options?: SearchOptions,
): number | null {
  let best: number | null = null;
  for (const field of fields) {
    if (field == null) continue;
    const score = scoreQuery(field, query, modes, options);
    if (score !== null && (best === null || score > best)) best = score;
  }
  return best;
}

export function matchesAnyField(
  fields: Array<string | undefined | null>,
  query: string,
  modes: SearchFilterMode | SearchFilterMode[],
  options?: SearchOptions,
): boolean {
  return bestScore(fields, query, modes, options) !== null;
}

/**
 * One entry of a component's `filterMode`: a built-in mode name, or a consumer predicate that
 * receives the whole item and one query term.
 */
export type RankEntry<T> = SearchFilterMode | ((item: T, term: string) => boolean);

export interface RankOptions extends SearchOptions {
  /** Cap the number of results returned, best first. */
  maxResults?: number;
}

/**
 * Filters and ranks `items` against `query` the way `combobox` and `command-palette` both do:
 * every whitespace term must match (when `multiTerm` is set — otherwise the whole query is one
 * term), each term is OR-composed across the built-in `modes` and the custom predicates, a
 * custom match ranks above every built-in tier, and the survivors are sorted by summed score.
 * `Array.prototype.sort` is stable, so equal scores keep their original order.
 *
 * `textsOf` returns the strings a built-in mode searches for an item (a label, or a label plus
 * keywords); custom predicates get the raw item and decide for themselves.
 */
export function rankByQuery<T>(
  items: T[],
  textsOf: (item: T) => Array<string | undefined | null>,
  query: string,
  entries: RankEntry<T> | RankEntry<T>[],
  options: RankOptions = {},
): T[] {
  const list = Array.isArray(entries) ? entries : [entries];
  const modes = list.filter((e): e is SearchFilterMode => typeof e === 'string');
  const fns = list.filter((e): e is (item: T, term: string) => boolean => typeof e === 'function');
  const { maxResults, multiTerm, ...matchOptions } = options;
  const terms = multiTerm ? splitTerms(query) : [query];

  const ranked = items
    .map((item) => {
      let total = 0;
      for (const term of terms) {
        const builtIn = modes.length ? bestScore(textsOf(item), term, modes, matchOptions) : null;
        const custom = fns.some((fn) => fn(item, term));
        const score = custom ? CUSTOM_MATCH_SCORE : builtIn;
        if (score === null) return null;
        total += score;
      }
      return { item, total };
    })
    .filter((x): x is { item: T; total: number } => x !== null)
    .sort((a, b) => b.total - a.total)
    .map((x) => x.item);

  return maxResults != null ? ranked.slice(0, maxResults) : ranked;
}

/** A `[start, end)` span of the ORIGINAL (un-normalized) text that a query matched. */
export type MatchRange = [number, number];

/**
 * Normalizes `text` one code point at a time, keeping for every normalized character the index
 * of the original character it came from (plus a final sentinel) — so a span found in the
 * normalized text maps back onto the text the user sees, even where lowercasing or diacritic
 * stripping changed a character's length.
 */
function normalizeWithMap(text: string, options?: SearchOptions): { norm: string; map: number[] } {
  let norm = '';
  const map: number[] = [];
  let i = 0;
  for (const ch of text) {
    const n = normalize(ch, options);
    for (let k = 0; k < n.length; k += 1) map.push(i);
    norm += n;
    i += ch.length;
  }
  map.push(text.length);
  return { norm, map };
}

/** Word spans of a (normalized) text, on the same boundaries `words()` splits on. */
function wordSpans(text: string): MatchRange[] {
  const out: MatchRange[] = [];
  const re = /[\p{L}\p{N}]+/gu;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) out.push([m.index, m.index + m[0].length]);
  return out;
}

/** The spans `mode` matched in normalized `text` for normalized `query`; empty when it did not. */
function rangesForMode(text: string, query: string, mode: SearchFilterMode): MatchRange[] {
  switch (mode) {
    case 'exact':
      return text === query ? [[0, text.length]] : [];
    case 'startsWith':
      return text.startsWith(query) ? [[0, query.length]] : [];
    case 'contains': {
      const at = text.indexOf(query);
      return at === -1 ? [] : [[at, at + query.length]];
    }
    case 'endsWith':
      return text.endsWith(query) ? [[text.length - query.length, text.length]] : [];
    case 'wholeWord': {
      const span = wordSpans(text).find(([s, e]) => text.slice(s, e) === query);
      return span ? [span] : [];
    }
    case 'wordStartsWith': {
      const span = wordSpans(text).find(([s, e]) => text.slice(s, e).startsWith(query));
      return span ? [[span[0], span[0] + query.length]] : [];
    }
    case 'acronym': {
      const spans = wordSpans(text).slice(0, query.length);
      return spans.map(([s]) => [s, s + 1]);
    }
    case 'typo': {
      let best: MatchRange | null = null;
      let min = Infinity;
      for (const [s, e] of wordSpans(text)) {
        const d = editDistance(text.slice(s, e), query);
        if (d < min) {
          min = d;
          best = [s, e];
        }
      }
      return best && min <= typoThreshold(query.length) ? [best] : [];
    }
    case 'fuzzy': {
      const out: MatchRange[] = [];
      let q = 0;
      for (let t = 0; t < text.length && q < query.length; t += 1) {
        if (text[t] === query[q]) {
          out.push([t, t + 1]);
          q += 1;
        }
      }
      return q === query.length ? out : [];
    }
  }
}

/**
 * Where `query` matched `text`, for highlighting: the spans of the best-scoring built-in mode
 * (the same tiers `rankByQuery` sorts by), per whitespace term when `multiTerm` is set, merged
 * and sorted, as indices into the original `text`. A text matched only by a custom predicate —
 * or not at all — has no spans.
 */
export function matchRanges(
  text: string,
  query: string,
  modes: SearchFilterMode | SearchFilterMode[],
  options: SearchOptions = {},
): MatchRange[] {
  const modeList = Array.isArray(modes) ? modes : [modes];
  const terms = options.multiTerm ? splitTerms(query) : [query];
  const { norm, map } = normalizeWithMap(text, options);
  const spans: MatchRange[] = [];
  for (const term of terms) {
    if (!term) continue;
    const nText = normalize(text, options);
    const nTerm = normalize(term, options);
    let bestMode: SearchFilterMode | null = null;
    let best: number | null = null;
    for (const mode of modeList) {
      const score = scoreSingleMode(nText, nTerm, mode);
      if (score !== null && (best === null || score > best)) {
        best = score;
        bestMode = mode;
      }
    }
    if (!bestMode) continue;
    for (const [s, e] of rangesForMode(norm, nTerm, bestMode)) {
      if (e <= s) continue;
      // The end maps to the first original character after the last matched one.
      let k = e;
      while (k < map.length - 1 && map[k] === map[e - 1]) k += 1;
      spans.push([map[s], map[k]]);
    }
  }
  spans.sort((a, b) => a[0] - b[0]);
  const merged: MatchRange[] = [];
  for (const span of spans) {
    const last = merged[merged.length - 1];
    if (last && span[0] <= last[1]) last[1] = Math.max(last[1], span[1]);
    else merged.push([span[0], span[1]]);
  }
  return merged;
}
