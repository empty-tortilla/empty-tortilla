/**
 * A value made safe for use inside a double-quoted CSS attribute selector — `[value="…"]` —
 * with the quotes included, so the call site reads `[value=${quoteSelectorValue(v)}]`.
 *
 * Not `CSS.escape`: that escapes for an *identifier* context and does not exist in mock-doc,
 * which is why `cascader` scans and compares attributes in JS instead of querying. Inside
 * a quoted string only three characters can end or break it — the backslash, the quote itself,
 * and a newline — and those are all this escapes.
 */
export function quoteSelectorValue(value: string): string {
  return `"${value.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\a ')}"`;
}
