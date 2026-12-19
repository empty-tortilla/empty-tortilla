/**
 * `values` in the order of `options`, the order a native `<select multiple>` gives its
 * selection whatever order the options were picked in. A value that is none of the options
 * (one set before its option arrived) keeps its place after them.
 */
export function inOptionOrder(
  values: readonly string[],
  options: readonly { value: string }[],
): string[] {
  const at = new Map(options.map((o, i) => [o.value, i]));
  // Unknown values rank last (`Infinity - Infinity` is `NaN`, falsy) and keep their own order.
  return values
    .map((v, i) => [at.get(v) ?? Infinity, i, v] as const)
    .sort((a, b) => a[0] - b[0] || a[1] - b[1])
    .map((e) => e[2]);
}
