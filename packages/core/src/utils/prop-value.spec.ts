import { jsonProp, toList } from './prop-value';

describe('toList', () => {
  it('reads arrays, JSON arrays and comma lists', () => {
    expect(toList(['a', 1, null])).toEqual(['a', '1']);
    expect(toList('["a","b,c"]')).toEqual(['a', 'b,c']);
    expect(toList(' a, b ,, c ')).toEqual(['a', 'b', 'c']);
    expect(toList('[not json')).toEqual(['[not json']);
  });

  it('is empty for nothing, and one item for a single value', () => {
    expect(toList(null)).toEqual([]);
    expect(toList(undefined)).toEqual([]);
    expect(toList('  ')).toEqual([]);
    expect(toList(5)).toEqual(['5']);
  });
});

describe('jsonProp', () => {
  it('parses a JSON attribute and passes anything else through', () => {
    expect(jsonProp<number[]>('[1,2]')).toEqual([1, 2]);
    const obj = { a: 1 };
    expect(jsonProp(obj)).toBe(obj);
    expect(jsonProp('nope')).toBeUndefined();
    expect(jsonProp('')).toBeUndefined();
    expect(jsonProp(null)).toBeUndefined();
  });
});
