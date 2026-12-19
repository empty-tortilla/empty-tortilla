import { rankByQuery } from './search-match';

interface Item {
  label: string;
  keywords?: string[];
}

const items: Item[] = [
  { label: 'Open Settings', keywords: ['preferences'] },
  { label: 'Open File' },
  { label: 'Close Window' },
  { label: 'Settings Sync' },
];
const texts = (i: Item) => [i.label, ...(i.keywords ?? [])];

describe('rankByQuery', () => {
  it('filters by the built-in modes and ranks a stronger tier first', () => {
    const out = rankByQuery(items, texts, 'settings', ['startsWith', 'contains']);
    expect(out.map((i) => i.label)).toEqual(['Settings Sync', 'Open Settings']);
  });

  it('searches every text an item exposes', () => {
    const out = rankByQuery(items, texts, 'pref', 'contains');
    expect(out.map((i) => i.label)).toEqual(['Open Settings']);
  });

  it('OR-composes several modes and a custom predicate, ranking the predicate first', () => {
    const out = rankByQuery(items, texts, 'win', [
      'startsWith',
      (i, term) => i.label.toLowerCase().endsWith(term + 'dow'),
    ]);
    expect(out.map((i) => i.label)).toEqual(['Close Window']);
  });

  it('requires every term to match when multiTerm is set', () => {
    expect(rankByQuery(items, texts, 'settings open', 'contains', { multiTerm: true })).toEqual([
      items[0],
    ]);
    expect(rankByQuery(items, texts, 'settings open', 'contains')).toEqual([]);
  });

  it('caps results with maxResults after ranking', () => {
    expect(rankByQuery(items, texts, 'open', 'contains', { maxResults: 1 })).toHaveLength(1);
  });

  it('keeps original order for equal scores', () => {
    const out = rankByQuery(items, texts, 'open', 'startsWith');
    expect(out.map((i) => i.label)).toEqual(['Open Settings', 'Open File']);
  });
});
