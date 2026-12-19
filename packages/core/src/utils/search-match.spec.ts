import {
  bestScore,
  CUSTOM_MATCH_SCORE,
  matchesAnyField,
  matchesQuery,
  scoreQuery,
  splitTerms,
} from './search-match';

describe('splitTerms', () => {
  it('splits on whitespace and drops empties', () => {
    expect(splitTerms('open   settings  panel')).toEqual(['open', 'settings', 'panel']);
    expect(splitTerms('  leading and trailing  ')).toEqual(['leading', 'and', 'trailing']);
    expect(splitTerms('')).toEqual([]);
    expect(splitTerms('   ')).toEqual([]);
  });
});

describe('scoreQuery — existing modes (contains/startsWith)', () => {
  it('contains matches a substring anywhere, case-insensitively', () => {
    expect(matchesQuery('Open Settings', 'setting', 'contains')).toBe(true);
    expect(matchesQuery('Open Settings', 'SETTING', 'contains')).toBe(true);
    expect(matchesQuery('Open Settings', 'zzz', 'contains')).toBe(false);
  });

  it('startsWith matches a prefix of the whole string only', () => {
    expect(matchesQuery('Open Settings', 'open', 'startsWith')).toBe(true);
    expect(matchesQuery('Open Settings', 'settings', 'startsWith')).toBe(false);
  });

  it('empty query matches everything', () => {
    expect(scoreQuery('Open Settings', '', 'contains')).toBe(0);
    expect(scoreQuery('Open Settings', '', 'fuzzy')).toBe(0);
  });
});

describe('new built-in modes', () => {
  it('wholeWord requires a full word match, not a substring inside a longer word', () => {
    expect(matchesQuery('Cat Food', 'cat', 'wholeWord')).toBe(true);
    expect(matchesQuery('Category', 'cat', 'wholeWord')).toBe(false);
  });

  it('wordStartsWith matches when any word starts with the query', () => {
    expect(matchesQuery('Open Settings', 'set', 'wordStartsWith')).toBe(true);
    expect(matchesQuery('Open Settings', 'pen', 'wordStartsWith')).toBe(false);
  });

  it('acronym matches a prefix of word-initials', () => {
    expect(matchesQuery('Open Settings', 'os', 'acronym')).toBe(true);
    expect(matchesQuery('Open Settings', 'o', 'acronym')).toBe(true);
    expect(matchesQuery('Open Settings', 'op', 'acronym')).toBe(false);
  });

  it('exact requires case-insensitive whole-string equality', () => {
    expect(matchesQuery('Open', 'open', 'exact')).toBe(true);
    expect(matchesQuery('Open Settings', 'open', 'exact')).toBe(false);
  });

  it('endsWith matches a case-insensitive suffix', () => {
    expect(matchesQuery('Open Settings', 'ings', 'endsWith')).toBe(true);
    expect(matchesQuery('Open Settings', 'open', 'endsWith')).toBe(false);
  });

  it('typo tolerates a single-letter mistake within threshold and rejects unrelated queries', () => {
    expect(matchesQuery('settings', 'seetings', 'typo')).toBe(true);
    expect(matchesQuery('settings', 'settings', 'typo')).toBe(true); // distance 0
    expect(matchesQuery('settings', 'xyz', 'typo')).toBe(false);
  });

  it('fuzzy matches scattered-but-ordered characters and rejects out-of-order/missing ones', () => {
    expect(matchesQuery('Open Settings', 'opst', 'fuzzy')).toBe(true);
    expect(matchesQuery('Open Settings', 'tsop', 'fuzzy')).toBe(false);
    expect(matchesQuery('Open Settings', 'zzz', 'fuzzy')).toBe(false);
  });
});

describe('diacriticInsensitive', () => {
  it('matches across diacritics only when enabled', () => {
    expect(matchesQuery('café', 'cafe', 'contains', { diacriticInsensitive: true })).toBe(true);
    expect(matchesQuery('café', 'cafe', 'contains')).toBe(false);
  });
});

describe('caseSensitive', () => {
  it('requires exact case only when enabled', () => {
    expect(matchesQuery('Open', 'open', 'exact', { caseSensitive: true })).toBe(false);
    expect(matchesQuery('Open', 'open', 'exact')).toBe(true);
    expect(matchesQuery('Open', 'Open', 'exact', { caseSensitive: true })).toBe(true);
  });
});

describe('multiTerm', () => {
  it('requires every whitespace-separated term to match (AND)', () => {
    expect(
      scoreQuery('Open Settings Panel', 'settings panel', 'contains', { multiTerm: true }),
    ).not.toBeNull();
    expect(
      scoreQuery('Open Settings Panel', 'settings zzz', 'contains', { multiTerm: true }),
    ).toBeNull();
  });

  it('sums per-term scores, outscoring a lesser single-term-only match', () => {
    const multiTermScore = scoreQuery('Open Settings Panel', 'settings panel', 'contains', {
      multiTerm: true,
    });
    const singleTermScore = scoreQuery('Open Settings Panel', 'settings', 'contains');
    expect(multiTermScore).toBeGreaterThan(singleTermScore!);
  });

  it('without multiTerm, the whole query is treated as one unit', () => {
    expect(matchesQuery('Open Settings Panel', 'panel settings', 'contains')).toBe(false);
  });
});

describe('mode composition (arrays, OR semantics)', () => {
  it('a bare single mode behaves identically to a one-element array', () => {
    expect(scoreQuery('Open Settings', 'open', 'startsWith')).toBe(
      scoreQuery('Open Settings', 'open', ['startsWith']),
    );
  });

  it('matches if any composed mode matches, ranking startsWith above a fuzzy-only match', () => {
    const startsWithScore = scoreQuery('Settings Panel', 'settings', ['startsWith', 'fuzzy']);
    const fuzzyOnlyScore = scoreQuery('Settings Panel', 'stpl', ['startsWith', 'fuzzy']);
    expect(startsWithScore).not.toBeNull();
    expect(fuzzyOnlyScore).not.toBeNull();
    expect(startsWithScore!).toBeGreaterThan(fuzzyOnlyScore!);
  });

  it('excludes a genuinely non-matching candidate rather than merely ranking it last', () => {
    expect(scoreQuery('Settings Panel', 'zzz', ['startsWith', 'fuzzy'])).toBeNull();
  });

  it('ranks across several tiers as expected: exact > wholeWord > typo > loose fuzzy', () => {
    const exact = scoreQuery('settings', 'settings', ['exact', 'wholeWord', 'typo', 'fuzzy']);
    const wholeWord = scoreQuery('open settings', 'settings', ['wholeWord', 'typo', 'fuzzy']);
    const typo = scoreQuery('settings', 'seetings', ['typo', 'fuzzy']);
    const fuzzy = scoreQuery('settings', 'sts', ['fuzzy']);
    expect(exact!).toBeGreaterThan(wholeWord!);
    expect(wholeWord!).toBeGreaterThan(typo!);
    expect(typo!).toBeGreaterThan(fuzzy!);
  });
});

describe('bestScore / matchesAnyField (multi-field)', () => {
  it('finds a match in a non-first field', () => {
    expect(matchesAnyField([undefined, 'Open Settings'], 'settings', 'contains')).toBe(true);
  });

  it('skips null/undefined fields without throwing', () => {
    expect(() =>
      bestScore([null, undefined, 'Open Settings'], 'settings', 'contains'),
    ).not.toThrow();
    expect(bestScore([null, undefined, 'Open Settings'], 'settings', 'contains')).not.toBeNull();
  });

  it('returns null when no field matches', () => {
    expect(bestScore(['Open Settings', 'Panel'], 'zzz', 'contains')).toBeNull();
  });
});

describe('CUSTOM_MATCH_SCORE', () => {
  it('is ranked above every built-in fixed tier', () => {
    const exactScore = scoreQuery('settings', 'settings', 'exact');
    expect(CUSTOM_MATCH_SCORE).toBeGreaterThan(exactScore!);
  });
});
