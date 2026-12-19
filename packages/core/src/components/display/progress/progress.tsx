import { Component, Element, Prop, h } from '@stencil/core';
import { formatNumber } from '../../../utils/number-format';
import { fillTemplate } from '../../../utils/format';
import { resolveLocale } from '../../../utils/locale';
import { jsonProp } from '../../../utils/prop-value';
import { adoptHostAria } from '../../../utils/form-control';
import { uniqueId } from '../../../utils/id';

/**
 * `empty-tortilla-progress` — headless progress bar.
 *
 * ## Progress or spinner?
 * Use this component when there is a **value** to report: a percentage, a step count, bytes
 * uploaded — it is a `role="progressbar"` with `aria-valuenow`, and its indeterminate state
 * is for the moment before that value is known. For a plain **loader** — "busy, wait" with
 * nothing to measure, inline in a button or beside a line of text — use `empty-tortilla-spinner`:
 * it is a status indicator, not a progressbar, and reads correctly wherever it is dropped.
 * The two share the same drawing recipe (a ring from `data-percent` here, a ring from CSS
 * there), which is why they look alike and why they are still two components.
 *
 * ## Name
 * The visible `label` names the bar by reference (`aria-labelledby`) and is `aria-hidden` as
 * text, so every reader says it once, as the bar's name ("Uploading, progress bar, 60%"): with
 * the label as text and an `aria-label` repeating it, browse mode and touch readers read it
 * twice. The accessible-name computation follows `aria-labelledby` into a hidden node in every
 * browser. An `ariaLabel` (a host `aria-label`) wins and leaves the label as plain text; with
 * neither, the bar is named "Loading".
 *
 * ## Styling
 * - **Tailwind**: use `outerClass`, `trackClass`, `barClass`, `labelClass` props
 * - **CSS**: target `[data-empty-tortilla-component-name="progress"]`, `[data-part="track"]`, `[data-part="bar"]`, `[data-part="label"]`
 * - **State CSS**: `[data-part="track"][data-state="indeterminate"]`, `[data-part="bar"][data-state="determinate"]`
 * - **Shape**: a determinate track also carries `data-percent` (0–100, rounded) and the custom
 *   property `--empty-tortilla-progress-percent`, so a stylesheet can draw the value as anything
 *   — a ring or a semi-circle with `conic-gradient(… calc(var(--empty-tortilla-progress-percent) * 1%))`
 *   and a centred readout from `content: attr(data-percent)` — without the bar; see the
 *   `Circular` and `Semi-circle` stories.
 *
 * The outer element (outer container `<div>`) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="progress"]` or the `empty-tortilla-progress` tag.
 * @part label - Optional label `<span>`, the bar's name by reference (`aria-hidden`)
 * @part track - The `<div role="progressbar">` element
 * @part bar - The inner fill `<div>`
 */
@Component({
  tag: 'empty-tortilla-progress',
  shadow: false,
})
export class EmptyTortillaProgress {
  @Element() host!: HTMLElement;

  private readonly labelId = uniqueId('empty-tortilla-progress-label');

  // --- Value ---

  /** Current progress value. Omit for indeterminate state. */
  @Prop() value?: number;

  /** Minimum value. */
  @Prop({ mutable: true }) min: number = 0;

  /** Maximum value. */
  @Prop({ mutable: true }) max: number = 100;

  // --- Content ---

  /** Visible label text. */
  @Prop() label?: string;

  /**
   * Accessible label for the progressbar (falls back to `label` prop, then `'Loading'`). An
   * `aria-label` on the host is moved here.
   */
  @Prop({ mutable: true }) ariaLabel: string | null = null;

  /**
   * `aria-valuetext` template for a determinate bar — `{value}`, `{min}`, `{max}`, `{percent}`,
   * formatted for `locale`/`numberFormat` (`"{percent}% uploaded"`). Unset, the raw value is read.
   */
  @Prop() valueText?: string;

  /** BCP 47 locale for the numbers this component shows; the page's own when unset. */
  @Prop() locale?: string;

  /**
   * `Intl.NumberFormat` options for those numbers — `{ maximumFractionDigits: 1 }`, … In HTML,
   * a JSON attribute: `number-format='{"maximumFractionDigits":1}'`.
   */
  @Prop() numberFormat?: Intl.NumberFormatOptions | string;

  // --- Class props ---

  /** CSS class(es) on the outer `<div>`. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the track `<div>`. */
  @Prop() trackClass?: string;

  /** CSS class(es) on the bar `<div>`. */
  @Prop() barClass?: string;

  /** CSS class(es) on the label `<span>`. */
  @Prop() labelClass?: string;

  private get isDeterminate(): boolean {
    return this.value !== undefined && this.value !== null;
  }

  private get state(): 'determinate' | 'indeterminate' {
    return this.isDeterminate ? 'determinate' : 'indeterminate';
  }

  private get percent(): number {
    if (!this.isDeterminate) return 0;
    const range = this.max - this.min;
    if (range === 0) return 0;
    return Math.min(100, Math.max(0, (((this.value ?? 0) - this.min) / range) * 100));
  }

  componentWillLoad() {
    if (this.min === undefined) this.min = 0;
    if (this.max === undefined) this.max = 100;
    // A host aria-label names a role-less custom element: it moves to the progressbar.
    const aria = adoptHostAria(this.host, { ariaLabel: this.ariaLabel ?? undefined });
    if (aria.ariaLabel) this.ariaLabel = aria.ariaLabel;
  }

  /** The value as the progressbar may report it: ARIA requires min ≤ now ≤ max. */
  private get clampedValue(): number {
    const min = this.min ?? 0;
    const max = this.max ?? 100;
    return Math.min(Math.max(this.value ?? min, Math.min(min, max)), Math.max(min, max));
  }

  /** The `valueText` template filled with formatted numbers. */
  private readout(): string {
    const min = this.min ?? 0;
    const max = this.max ?? 100;
    const value = this.value ?? min;
    const pct = max === min ? 0 : Math.round(((value - min) / (max - min)) * 100);
    const locale = resolveLocale(this.host, this.locale);
    const options = jsonProp<Intl.NumberFormatOptions>(this.numberFormat);
    return fillTemplate(this.valueText || '{value}', {
      value: formatNumber(value, locale, options),
      min: formatNumber(min, locale, options),
      max: formatNumber(max, locale, options),
      percent: formatNumber(pct, locale),
    });
  }

  render() {
    const state = this.state;
    const pct = this.percent;
    // Named by the visible label, read once (see "Name").
    const byLabel = !!this.label && !this.ariaLabel;

    return (
      <div data-empty-tortilla-component-name="progress" data-state={state} class={this.outerClass}>
        {this.label && (
          <span
            data-part="label"
            id={this.labelId}
            data-state={state}
            class={this.labelClass}
            aria-hidden={byLabel ? 'true' : undefined}
          >
            {this.label}
          </span>
        )}
        <div
          data-part="track"
          data-state={state}
          class={this.trackClass}
          role="progressbar"
          aria-labelledby={byLabel ? this.labelId : undefined}
          aria-label={byLabel ? undefined : this.ariaLabel || 'Loading'}
          aria-valuenow={this.isDeterminate ? this.clampedValue : undefined}
          // The raw value is still read when it lies outside the range (130 of 100).
          aria-valuetext={
            this.isDeterminate && (this.valueText || this.clampedValue !== this.value)
              ? this.readout()
              : undefined
          }
          aria-valuemin={this.min}
          aria-valuemax={this.max}
          data-percent={this.isDeterminate ? Math.round(pct) : undefined}
          style={
            this.isDeterminate
              ? { '--empty-tortilla-progress-percent': String(Math.round(pct)) }
              : undefined
          }
        >
          <div
            data-part="bar"
            data-state={state}
            class={this.barClass}
            style={this.isDeterminate ? { width: `${pct}%` } : undefined}
          />
        </div>
      </div>
    );
  }
}
