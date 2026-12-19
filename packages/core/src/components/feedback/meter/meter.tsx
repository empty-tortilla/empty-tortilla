import { Component, Element, Prop, h } from '@stencil/core';
import { formatNumber } from '../../../utils/number-format';
import { fillTemplate } from '../../../utils/format';
import { resolveLocale } from '../../../utils/locale';
import { jsonProp } from '../../../utils/prop-value';
import { adoptHostAria } from '../../../utils/form-control';
import { uniqueId } from '../../../utils/id';
import { hasSlotContent } from '../../../utils/slots';

/**
 * One band of a meter's range. Bands are matched in ascending order of `to`, and the value
 * falls in the first band whose `to` it does not exceed.
 */
export interface MeterSegment {
  /**
   * Upper bound of this band, inclusive. Omit it on the last band to run to `max` — which is
   * also what happens if a value exceeds every declared bound.
   */
  to?: number;
  /** Name published as `data-level` when the value lands in this band. Yours to choose. */
  level: string;
}

/**
 * `empty-tortilla-meter` — a gauge for a value within a known range.
 *
 * `role="meter"`, and deliberately not `empty-tortilla-progress`. The two look alike and mean
 * opposite things: **progress** measures how far along a task is and only ever moves forwards;
 * a **meter** measures a level that already exists and can move either way — disk usage, a
 * password's strength, remaining battery, a rate against a quota. Using progress for a level
 * tells a screen reader that something is loading, and it never finishes.
 *
 * ```html
 * <empty-tortilla-meter
 *   label="Disk usage"
 *   value="82" min="0" max="100"
 *   low="50" high="80" optimum="0"
 * ></empty-tortilla-meter>
 * ```
 *
 * ## Bands
 * Whatever the value means, the useful thing to style against is *which band it is in*, not
 * the number — hard-coding "red above 80" in CSS breaks the moment the range changes. The
 * resolved band is published as `data-level`, on both the outer element and the meter.
 *
 * **`segments` is the general form**: as many bands as you like, named whatever you like.
 *
 * ```ts
 * el.segments = [
 *   { to: 25, level: 'weak' },
 *   { to: 50, level: 'fair' },
 *   { to: 75, level: 'good' },
 *   { level: 'strong' }, // no `to` — runs to max
 * ];
 * ```
 *
 * **`low`/`high`/`optimum` is a three-band shorthand** kept for parity with the native
 * `<meter>` element, and resolved through the same code path. `optimum` says which end of the
 * range is good: below `low` means a low reading is healthy (disk usage), above `high` means a
 * high reading is healthy (battery). It yields the conventional
 * `optimum`/`suboptimum`/`critical` names. Three bands is often not enough — password strength
 * wants four, an air-quality index wants six — which is what `segments` is for.
 *
 * If both are given, `segments` wins; declaring both is a mistake worth noticing rather than
 * silently merging.
 *
 * ## Slots
 * - `label` — the label; falls back to the `label` prop
 * - `value-text` — a custom readout; falls back to `valueText`, then to nothing visible
 *
 * ## Name
 * A rendered label — the prop or the slot — names the meter (`aria-labelledby` its id), so
 * what is read is what is shown. With no visible label, `ariaLabel` names it; `ariaLabelledby`
 * points at a label elsewhere on the page and wins over both.
 *
 * Name and value are read once each. The label naming the meter is `aria-hidden` as text, and
 * so is the visible readout while `valueText` fills `aria-valuetext` with the same words: the
 * meter role carries both ("Disk usage, meter, 42 GB of 100 GB"), where browse mode and the
 * touch readers read the visible text as well ("42 GB of 100 GB", twice). The name
 * computation follows `aria-labelledby` into a hidden node in every browser. A readout slotted
 * with no `valueText` is the only value text, and stays readable.
 *
 * ## Styling
 * - **Tailwind**: `outerClass`/`labelClass`/`trackClass`/`fillClass`/`valueTextClass`
 * - **CSS**: target `[data-part="..."]`
 * - **Level CSS**: `[data-empty-tortilla-component-name="meter"][data-level="critical"]`
 *
 * The outer element (outer `<div>`) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="meter"]` or the `empty-tortilla-meter` tag.
 * @part label - Label `<div>`, only when it has content
 * @part meter - The `role="meter"` element carrying the ARIA value
 * @part track - The track `<div>`
 * @part fill - The filled portion; its inline size is set inline
 * @part value-text - Readout `<div>`, only when it has content
 */
@Component({
  tag: 'empty-tortilla-meter',
  shadow: false,
})
export class EmptyTortillaMeter {
  @Element() host!: HTMLElement;

  private readonly labelId = uniqueId('empty-tortilla-meter-label');

  componentWillLoad() {
    // A host aria-label names a role-less custom element: it moves to the meter.
    const aria = adoptHostAria(this.host, {
      ariaLabel: this.ariaLabel ?? undefined,
      ariaLabelledby: this.ariaLabelledby,
    });
    if (aria.ariaLabel) this.ariaLabel = aria.ariaLabel;
    if (aria.ariaLabelledby) this.ariaLabelledby = aria.ariaLabelledby;
  }

  /** Label text fallback when no `label` slot content is provided. */
  @Prop() label?: string;

  /**
   * Accessible name when no label is shown (neither the `label` prop nor the `label` slot).
   * An `aria-label` on the host is moved here.
   */
  @Prop({ mutable: true }) ariaLabel: string | null = null;

  /**
   * Id(s) of an element elsewhere on the page that names the meter; wins over the label. An
   * `aria-labelledby` on the host is moved here.
   */
  @Prop({ mutable: true }) ariaLabelledby?: string;

  /** Current level. */
  @Prop() value: number = 0;

  /** Lower bound of the range. */
  @Prop() min: number = 0;

  /** Upper bound of the range. */
  @Prop() max: number = 100;

  /** Upper bound of the "low" band. */
  @Prop() low?: number;

  /** Lower bound of the "high" band. */
  @Prop() high?: number;

  /** Where in the range is good. See the class doc's band model. */
  @Prop() optimum?: number;

  /**
   * Arbitrary bands, in ascending order. Takes precedence over `low`/`high`/`optimum`, which
   * is only a three-band shorthand over this same mechanism. In HTML, a JSON attribute:
   * `segments='[{"to":30,"level":"low"},{"level":"high"}]'`.
   */
  @Prop() segments?: MeterSegment[] | string;

  /**
   * Human readout of the value, e.g. `"82 GB of 100 GB"` — or a template: `{value}`, `{min}`,
   * `{max}` and `{percent}` are filled with the numbers formatted for `locale`/`numberFormat`
   * (`"{value} of {max} GB"`). Announced in place of the raw number, which is usually the
   * difference between "eighty two" and something meaningful.
   */
  @Prop() valueText?: string;

  /** BCP 47 locale for the numbers this component shows; the page's own when unset. */
  @Prop() locale?: string;

  /**
   * `Intl.NumberFormat` options for those numbers — `{ maximumFractionDigits: 1 }`,
   * `{ style: 'percent' }`, … In HTML, a JSON attribute:
   * `number-format='{"style":"percent"}'`.
   */
  @Prop() numberFormat?: Intl.NumberFormatOptions | string;

  /** CSS class(es) on the outer `<div>`. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the label `<div>`. */
  @Prop() labelClass?: string;

  /** CSS class(es) on the track `<div>`. */
  @Prop() trackClass?: string;

  /** CSS class(es) on the fill `<div>`. */
  @Prop() fillClass?: string;

  /** CSS class(es) on the readout `<div>`. */
  @Prop() valueTextClass?: string;

  private get resolvedMin(): number {
    return Number.isFinite(this.min) ? this.min : 0;
  }

  private get resolvedMax(): number {
    const max = Number.isFinite(this.max) ? this.max : 100;
    // A zero-width range would make every percentage a division by zero; nudge it so the
    // component renders an empty meter rather than NaN.
    return max > this.resolvedMin ? max : this.resolvedMin + 1;
  }

  private get clampedValue(): number {
    const v = Number.isFinite(this.value) ? this.value : this.resolvedMin;
    return Math.min(this.resolvedMax, Math.max(this.resolvedMin, v));
  }

  private get percent(): number {
    const span = this.resolvedMax - this.resolvedMin;
    return ((this.clampedValue - this.resolvedMin) / span) * 100;
  }

  /**
   * The bands to resolve against: `segments` when given, otherwise the three derived from
   * `low`/`high`/`optimum`, otherwise none.
   *
   * Deriving the shorthand into segments rather than resolving it separately means there is
   * one matching rule in the component, not two that can drift apart.
   */
  private get resolvedSegments(): MeterSegment[] {
    const segments = jsonProp<MeterSegment[]>(this.segments);
    if (Array.isArray(segments) && segments.length) return segments;

    const { low, high, optimum } = this;
    if ((low === undefined && high === undefined) || optimum === undefined) return [];

    const lowBound = low ?? this.resolvedMin;
    const highBound = high ?? this.resolvedMax;

    // Which of the three bands `optimum` itself falls in decides the naming: the band holding
    // it is optimum, its neighbour is suboptimum, the far one is critical.
    const bandOf = (n: number) => (n < lowBound ? 0 : n > highBound ? 2 : 1);
    const optimumBand = bandOf(optimum);
    const nameFor = (band: number) => {
      const distance = Math.abs(band - optimumBand);
      return distance === 0 ? 'optimum' : distance === 1 ? 'suboptimum' : 'critical';
    };

    return [
      { to: lowBound - Number.EPSILON, level: nameFor(0) },
      { to: highBound, level: nameFor(1) },
      { level: nameFor(2) },
    ];
  }

  /**
   * The band the value lands in, or `none` when nothing was declared to judge against —
   * a meter with no bands has no verdict, and inventing one would be a guess.
   *
   * Bands are sorted by bound so a consumer need not, and an unbounded band sorts last.
   */
  private get level(): string {
    const segments = this.resolvedSegments;
    if (segments.length === 0) return 'none';

    const sorted = [...segments].sort(
      (a, b) => (a.to ?? Number.POSITIVE_INFINITY) - (b.to ?? Number.POSITIVE_INFINITY),
    );
    const v = this.clampedValue;
    const hit = sorted.find((seg) => v <= (seg.to ?? Number.POSITIVE_INFINITY));
    // Falling past every bound lands in the last band rather than reporting nothing. Indexed
    // rather than `.at(-1)`, which Stencil's compile target does not provide; `?? 'none'`
    // keeps the type honest without a non-null assertion.
    const last = sorted.length > 0 ? sorted[sorted.length - 1] : undefined;
    return hit?.level ?? last?.level ?? 'none';
  }

  render() {
    const pct = this.percent;
    const level = this.level;
    const locale = resolveLocale(this.host, this.locale);
    const options = jsonProp<Intl.NumberFormatOptions>(this.numberFormat);
    const readout = this.valueText
      ? fillTemplate(this.valueText, {
          value: formatNumber(this.value ?? 0, locale, options),
          min: formatNumber(this.resolvedMin, locale, options),
          max: formatNumber(this.resolvedMax, locale, options),
          percent: formatNumber(Math.round(pct), locale),
        })
      : undefined;

    // The parts render for the slot as well as for the prop: without the wrapper, the slot
    // polyfill has nowhere to put a slotted label and hides it.
    const hasLabel = !!this.label || hasSlotContent(this.host, 'label');
    const hasValueText = !!readout || hasSlotContent(this.host, 'value-text');

    return (
      <div data-empty-tortilla-component-name="meter" data-level={level} class={this.outerClass}>
        {hasLabel && (
          <div
            id={this.labelId}
            data-part="label"
            class={this.labelClass}
            aria-hidden={this.ariaLabelledby ? undefined : 'true'}
          >
            <slot name="label">{this.label}</slot>
          </div>
        )}

        <div
          data-part="meter"
          role="meter"
          aria-labelledby={this.ariaLabelledby || (hasLabel ? this.labelId : undefined)}
          aria-label={this.ariaLabel ?? undefined}
          aria-valuemin={this.resolvedMin}
          aria-valuemax={this.resolvedMax}
          aria-valuenow={this.clampedValue}
          aria-valuetext={readout}
          data-level={level}
        >
          <div data-part="track" class={this.trackClass}>
            {/* inline-size, not width: a vertical meter is a legitimate layout, and the
                logical property means the same declaration fills it correctly either way. */}
            <div data-part="fill" class={this.fillClass} style={{ inlineSize: `${pct}%` }} />
          </div>
        </div>

        {hasValueText && (
          <div
            data-part="value-text"
            class={this.valueTextClass}
            aria-hidden={readout ? 'true' : undefined}
          >
            <slot name="value-text">{readout}</slot>
          </div>
        )}
      </div>
    );
  }
}
