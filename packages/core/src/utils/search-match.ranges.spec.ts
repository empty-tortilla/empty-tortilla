import { matchRanges } from './search-match';

const marked = (text: string, ranges: Array<[number, number]>) =>
  ranges.map(([s, e]) => text.slice(s, e));

describe('matchRanges', () => {
  it('contains: the first occurrence, case-insensitively', () => {
    expect(matchRanges('Banana', 'AN', 'contains')).toEqual([[1, 3]]);
  });

  it('startsWith / endsWith / exact', () => {
    expect(matchRanges('Cherry', 'ch', 'startsWith')).toEqual([[0, 2]]);
    expect(matchRanges('Cherry', 'rry', 'endsWith')).toEqual([[3, 6]]);
    expect(matchRanges('Kiwi', 'kiwi', 'exact')).toEqual([[0, 4]]);
  });

  it('wordStartsWith and wholeWord mark inside the matching word', () => {
    expect(marked('Blood orange', matchRanges('Blood orange', 'ora', 'wordStartsWith'))).toEqual([
      'ora',
    ]);
    expect(marked('Blood orange', matchRanges('Blood orange', 'orange', 'wholeWord'))).toEqual([
      'orange',
    ]);
  });

  it('acronym marks each initial', () => {
    expect(marked('Open Settings Now', matchRanges('Open Settings Now', 'os', 'acronym'))).toEqual([
      'O',
      'S',
    ]);
  });

  it('fuzzy marks each matched character, merging runs', () => {
    expect(marked('Pineapple', matchRanges('Pineapple', 'pnap', 'fuzzy'))).toEqual([
      'P',
      'n',
      'ap',
    ]);
  });

  it('typo marks the closest word', () => {
    expect(marked('Dragon fruit', matchRanges('Dragon fruit', 'frut', 'typo'))).toEqual(['fruit']);
  });

  it('uses the best-scoring mode of an array, as ranking does', () => {
    // startsWith outranks contains, so the prefix is marked, not a later occurrence.
    expect(matchRanges('anana', 'an', ['contains', 'startsWith'])).toEqual([[0, 2]]);
  });

  it('maps diacritic-insensitive matches back onto the original text', () => {
    expect(
      marked(
        'Crème brûlée',
        matchRanges('Crème brûlée', 'brulee', 'contains', {
          diacriticInsensitive: true,
        }),
      ),
    ).toEqual(['brûlée']);
  });

  it('caseSensitive misses a different case', () => {
    expect(matchRanges('Apple', 'apple', 'contains', { caseSensitive: true })).toEqual([]);
  });

  it('multiTerm marks every term', () => {
    expect(
      marked(
        'Red delicious apple',
        matchRanges('Red delicious apple', 'apple red', 'contains', {
          multiTerm: true,
        }),
      ),
    ).toEqual(['Red', 'apple']);
  });

  it('no match, no ranges', () => {
    expect(matchRanges('Mango', 'xyz', 'contains')).toEqual([]);
  });
});
