/**
 * Props that hold a list or an object, read the same way whether they came in as a property
 * (an array, an object) or as an HTML attribute (always a string).
 *
 * Stencil hands an attribute to an array or object prop as the raw string, so every such prop
 * needs one reading of it. These are that reading: a JSON attribute for objects and lists, and
 * a comma list for string lists (`value="bold,italic"`), as the decisions for multiple values
 * allow.
 */

/**
 * A string-list prop as `string[]`: an array as it is (each item as a string), a JSON array
 * string (`'["a","b,c"]'`, for values that hold a comma), or a comma list (`'a, b'`, trimmed,
 * empty items dropped). `null`, `undefined` and `''` are `[]`; any other single value is a
 * one-item list.
 */
export function toList(value: unknown): string[] {
  if (value === null || value === undefined) return [];
  if (Array.isArray(value)) return value.filter((v) => v !== null && v !== undefined).map(String);
  const text = String(value).trim();
  if (!text) return [];
  if (text.startsWith('[')) {
    try {
      const parsed = JSON.parse(text) as unknown;
      if (Array.isArray(parsed)) return toList(parsed);
    } catch {
      // Not JSON: a comma list that starts with a bracket.
    }
  }
  return text
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * An object or array prop that may arrive as a JSON attribute: a string is parsed (and
 * `undefined` when it is not valid JSON), anything else is returned as it is.
 *
 * ```ts
 * const marks = jsonProp<SliderMark[]>(this.marks) ?? [];
 * ```
 */
export function jsonProp<T>(value: T | string | null | undefined): T | undefined {
  if (value === null || value === undefined) return undefined;
  if (typeof value !== 'string') return value;
  const text = value.trim();
  if (!text) return undefined;
  try {
    return JSON.parse(text) as T;
  } catch {
    return undefined;
  }
}
