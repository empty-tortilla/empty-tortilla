import { Component, Element, Prop, h } from '@stencil/core';
import { hasSlotContent } from '../../../utils/slots';
import { resolveLocale } from '../../../utils/locale';
import { formatNumber } from '../../../utils/number-format';
import { jsonProp } from '../../../utils/prop-value';
import { SR_ONLY_STYLE } from '../../../utils/visually-hidden';

/**
 * `empty-tortilla-statistic` — a labelled figure, optionally with a trend.
 *
 * The "big number" of a dashboard: a label, a value, and optionally what the value did since
 * last time. Headless, so the typography and layout are yours; what this owns is the part
 * structure and the accessible reading of the number.
 *
 * ```html
 * <empty-tortilla-statistic
 *   label="Monthly revenue"
 *   value="84,204"
 *   value-prefix="$"
 *   trend="up"
 *   trend-value="12.4%"
 * ></empty-tortilla-statistic>
 * ```
 *
 * ## Why the trend needs words
 * A trend rendered only as a colour and an arrow says nothing to a screen reader, and nothing
 * to anyone who cannot separate red from green — the exact population most likely to be
 * reading a financial dashboard with assistive tech. The direction is therefore always spoken
 * via a visually-hidden phrase (`trendLabel`), and the arrow glyph you slot in is
 * `aria-hidden`. This is not configurable, because a silent trend is not a style choice.
 *
 * ## Formatting
 * A numeric `value` is formatted with `Intl.NumberFormat` (`locale`, `numberFormat`); a string
 * value is shown as given. `valuePrefix`/`valueSuffix` stay for adornments Intl does not
 * produce (a unit, a footnote mark).
 *
 * ## Slots
 * - `label` — the label; falls back to the `label` prop
 * - `value` — the figure; falls back to the `value` prop
 * - `prefix` / `suffix` — adornments beside the value (a currency mark, a unit)
 * - `trend-icon` — your own arrow or glyph; rendered `aria-hidden`, since `trendLabel` carries
 *   the meaning
 * - `description` — supporting text under the figure
 *
 * ## Styling
 * - **Tailwind**: `outerClass`/`labelClass`/`valueClass`/`prefixClass`/`suffixClass`/
 *   `trendClass`/`descriptionClass`
 * - **CSS**: target `[data-part="..."]`
 * - **State CSS**: `[data-part="trend"][data-state="up"|"down"|"flat"]`
 *
 * The outer element (outer `<div>`) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="statistic"]` or the `empty-tortilla-statistic` tag.
 * @part label - Label `<div>`
 * @part value - Value `<div>`, wrapping prefix/figure/suffix
 * @part prefix - Prefix `<span>`, only when it has content
 * @part figure - The figure itself
 * @part suffix - Suffix `<span>`, only when it has content
 * @part trend - Trend `<div>`, only when `trend` is set
 * @part trend-icon - `<span>` wrapping the trend glyph, `aria-hidden`
 * @part trend-value - `<span>` holding `trendValue`
 * @part description - Description `<div>`, only when it has content
 */
@Component({
  tag: 'empty-tortilla-statistic',
  shadow: false,
})
export class EmptyTortillaStatistic {
  @Element() host!: HTMLElement;

  /** Label text fallback when no `label` slot content is provided. */
  @Prop() label?: string;

  /**
   * The figure. A string is shown as given (formatting is then the consumer's); a number is
   * formatted with `Intl.NumberFormat` from `locale` and `numberFormat`, so a
   * currency, a percentage or a compact "1.2M" is a prop away without a formatter of your own.
   */
  @Prop() value?: string | number;

  /**
   * BCP 47 locale for formatting a numeric `value`. Unset: the closest `lang` attribute, then
   * the page's, then the browser's.
   */
  @Prop() locale?: string;

  /**
   * `Intl.NumberFormat` options for a numeric `value` — `{ style: 'currency', currency: 'EUR' }`,
   * `{ notation: 'compact' }`, `{ maximumFractionDigits: 1 }`, … In HTML: a JSON attribute,
   * `number-format='{"style":"percent"}'`.
   */
  @Prop() numberFormat?: Intl.NumberFormatOptions | string;

  /**
   * Adornment before the figure, e.g. a currency mark.
   *
   * Named `valuePrefix`, not `prefix`: `Element.prefix` is a readonly DOM property (the
   * namespace prefix), so a Stencil prop of that name produces a React wrapper whose element
   * type no longer satisfies `HTMLElement` and the package fails to build. `valueSuffix`
   * follows for symmetry. The *parts* stay `prefix`/`suffix`, which collide with nothing.
   */
  @Prop() valuePrefix?: string;

  /** Adornment after the figure, e.g. a unit. */
  @Prop() valueSuffix?: string;

  /** Supporting text under the figure. */
  @Prop() description?: string;

  /** Which way the figure moved. Renders the trend part; omit for no trend at all. */
  @Prop({ reflect: true }) trend?: 'up' | 'down' | 'flat';

  /** The change itself, e.g. `"12.4%"`. */
  @Prop() trendValue?: string;

  /**
   * Spoken description of the trend direction, read by assistive tech. Defaults to a plain
   * English phrase per direction; override it to translate, never to silence it.
   */
  @Prop() trendLabel?: string;

  /** CSS class(es) on the outer `<div>`. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the label `<div>`. */
  @Prop() labelClass?: string;

  /** CSS class(es) on the value `<div>`. */
  @Prop() valueClass?: string;

  /** CSS class(es) on the prefix `<span>`. */
  @Prop() prefixClass?: string;

  /** CSS class(es) on the suffix `<span>`. */
  @Prop() suffixClass?: string;

  /** CSS class(es) on the trend `<div>`. */
  @Prop() trendClass?: string;

  /** CSS class(es) on the description `<div>`. */
  @Prop() descriptionClass?: string;

  /** A numeric value through Intl; anything else as given. */
  private formattedValue(): string | number | undefined {
    if (typeof this.value !== 'number') return this.value;
    return formatNumber(
      this.value,
      resolveLocale(this.host, this.locale),
      jsonProp<Intl.NumberFormatOptions>(this.numberFormat),
    );
  }

  private defaultTrendLabel(): string {
    switch (this.trend) {
      case 'up':
        return 'Increased by';
      case 'down':
        return 'Decreased by';
      default:
        return 'No change';
    }
  }

  render() {
    const hasPrefix = !!this.valuePrefix || hasSlotContent(this.host, 'prefix');
    const hasSuffix = !!this.valueSuffix || hasSlotContent(this.host, 'suffix');
    const hasDescription = !!this.description || hasSlotContent(this.host, 'description');
    const hasLabel = !!this.label || hasSlotContent(this.host, 'label');

    return (
      <div
        data-empty-tortilla-component-name="statistic"
        class={this.outerClass}
        data-state={this.trend ?? 'none'}
      >
        {hasLabel && (
          <div data-part="label" class={this.labelClass}>
            <slot name="label">{this.label}</slot>
          </div>
        )}

        <div data-part="value" class={this.valueClass}>
          {hasPrefix && (
            <span data-part="prefix" class={this.prefixClass}>
              <slot name="prefix">{this.valuePrefix}</slot>
            </span>
          )}
          <span data-part="figure">
            {hasSlotContent(this.host, 'value') ? <slot name="value" /> : this.formattedValue()}
          </span>
          {hasSuffix && (
            <span data-part="suffix" class={this.suffixClass}>
              <slot name="suffix">{this.valueSuffix}</slot>
            </span>
          )}
        </div>

        {this.trend && (
          <div data-part="trend" data-state={this.trend} class={this.trendClass}>
            {/* aria-hidden: the glyph is decoration, and the phrase below is what is read. */}
            <span data-part="trend-icon" aria-hidden="true">
              <slot name="trend-icon" />
            </span>
            <span style={SR_ONLY_STYLE}>{this.trendLabel ?? this.defaultTrendLabel()} </span>
            {this.trendValue !== undefined && this.trendValue !== null && (
              <span data-part="trend-value">{this.trendValue}</span>
            )}
          </div>
        )}

        {hasDescription && (
          <div data-part="description" class={this.descriptionClass}>
            <slot name="description">{this.description}</slot>
          </div>
        )}
      </div>
    );
  }
}
