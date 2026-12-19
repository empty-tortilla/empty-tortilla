import { Component, Prop, h } from '@stencil/core';

/** Split a CSS value on whitespace outside parentheses: `"calc(1rem + 2px) 4px"` is two terms. */
function splitTerms(value: string): string[] {
  const terms: string[] = [];
  let depth = 0;
  let current = '';
  for (const ch of value) {
    if (ch === '(') depth++;
    else if (ch === ')') depth = Math.max(0, depth - 1);
    if (depth === 0 && /\s/.test(ch)) {
      if (current) terms.push(current);
      current = '';
    } else current += ch;
  }
  if (current) terms.push(current);
  return terms;
}

const PLAIN_LENGTH = /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?([a-z]+|%)?$/i;

function negateTerm(term: string): string {
  if (PLAIN_LENGTH.test(term)) {
    if (parseFloat(term) === 0) return term;
    if (term.startsWith('-')) return term.slice(1);
    return `-${term.startsWith('+') ? term.slice(1) : term}`;
  }
  // A negated function ('-calc(4px)') un-negates to the function; a vendor-prefixed one
  // ('-webkit-calc(4px)') is a name, not a minus, so it falls through to calc(-1 * …).
  if (/^-(?!-)[a-z][a-z0-9]*\(/i.test(term)) return term.slice(1);
  return `calc(-1 * ${term})`;
}

/**
 * `empty-tortilla-bleed` — lets content escape its container's padding.
 *
 * The "full-bleed" trick: a negative inline margin equal to the padding you want to break out
 * of, so an image, table or code block can run edge-to-edge inside an otherwise padded article
 * or card. Purely presentational — it renders one `<div>` and no semantics, because it changes
 * where content sits, not what it means.
 *
 * ```html
 * <article style="padding: 24px">
 *   <p>Normal prose.</p>
 *   <empty-tortilla-bleed inline="24px">
 *     <img src="wide.jpg" alt="" />
 *   </empty-tortilla-bleed>
 * </article>
 * ```
 *
 * `inline` uses logical margins (`margin-inline`), so it mirrors under RTL without any extra
 * work; `block` is the vertical counterpart. Either can be omitted.
 *
 * ## Slots
 * - _(default)_ — the content to bleed
 *
 * ## Styling
 * - **Tailwind**: `outerClass`
 * - **CSS**: target `[data-empty-tortilla-component-name="bleed"]`
 *
 * The outer element (the wrapper `<div>`) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="bleed"]` or the `empty-tortilla-bleed` tag.
 */
@Component({
  tag: 'empty-tortilla-bleed',
  shadow: false,
})
export class EmptyTortillaBleed {
  /**
   * How far to bleed along the inline axis, as any CSS length (`"24px"`, `"1.5rem"`, `"5%"`)
   * or a `calc()`/`clamp()`/`var()` expression (`"var(--page-padding)"`). Applied as a negative
   * `margin-inline`, which is direction-agnostic by construction.
   */
  @Prop() inline?: string;

  /** How far to bleed along the block axis, as any CSS length. Negative `margin-block`. */
  @Prop() block?: string;

  /** CSS class(es) on the wrapper `<div>`. */
  @Prop() outerClass?: string;

  /**
   * Negates a CSS length. A plain `<number><unit>` is negated textually (prefix `-`, or strip an
   * existing one), so any unit works without parsing it. A function or custom property —
   * `calc()`, `clamp()`, `var(--pad)` — cannot take a prefixed minus (`-var(--pad)` is invalid
   * CSS and the browser drops the whole declaration), so it becomes `calc(-1 * …)`; a
   * `-calc(…)` given by mistake loses its minus. A two-value `margin-inline` (`"24px 1rem"`) is
   * negated term by term. A `0` is passed through untouched — `-0` is valid CSS but reads like a
   * mistake in the inspector.
   */
  private negate(value: string | undefined): string | undefined {
    if (value === undefined || value === null) return undefined;
    const trimmed = String(value).trim();
    if (trimmed === '') return undefined;
    return splitTerms(trimmed).map(negateTerm).join(' ');
  }

  render() {
    const marginInline = this.negate(this.inline);
    const marginBlock = this.negate(this.block);

    return (
      <div
        data-empty-tortilla-component-name="bleed"
        class={this.outerClass}
        style={{
          ...(marginInline ? { marginInline } : {}),
          ...(marginBlock ? { marginBlock } : {}),
        }}
      >
        <slot />
      </div>
    );
  }
}
