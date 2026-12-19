import { Component, Element, Prop, State, Watch, h } from '@stencil/core';
import { formatNumber } from '../../../utils/number-format';
import { resolveLocale } from '../../../utils/locale';
import { jsonProp } from '../../../utils/prop-value';
import { prefersReducedMotion } from '../../../utils/reduced-motion';
import { SR_ONLY_STYLE } from '../../../utils/visually-hidden';

/** The strip is decoration, never a pointer target. See "Styling" in the class doc. */
const STRIP_STYLE = { pointerEvents: 'none' } as const;

/**
 * `empty-tortilla-rolling-number` — a number whose digits roll to their new value, like an
 * odometer.
 *
 * ## Model
 * `value` is formatted with `Intl.NumberFormat` (`locale` — the page's own when unset —,
 * `numberFormat`, like every number the library shows) and split into
 * characters. Each digit is a `digit` column holding a `strip` of 0–9 that the component
 * translates to the current figure; on a change every column whose figure changed animates
 * from the old figure to the new one with the Web Animations API over `duration` ms. Other
 * characters (a separator, a sign, a currency symbol) are `char` spans that swap in place.
 * Columns are added and removed as the length changes — a new leading column rolls in from 0.
 *
 * Under `prefers-reduced-motion: reduce`, or with `disableAnimations`, the strip jumps.
 *
 * ## Accessibility
 * The columns are decoration (`aria-hidden`); the formatted number is in a visually-hidden
 * `value` span that assistive tech reads, and only that. The component announces nothing on
 * its own — put it inside a live region if a change should be spoken.
 *
 * ## Styling
 * The columns need a height and `overflow: hidden` to read as an odometer, and the strip is a
 * column of digits; both come from the stylesheet (see the styled stories). The component
 * writes only two things on the strip: its `transform`, and `pointer-events: none`. The strip
 * is ten digits tall inside a one-digit column, and audit tools measure its unclipped box: axe's
 * `target-size` took it for something covering a small button below the number (2026-11-28).
 * No click ever reached it (the column clips hit-testing too); now no tool counts it either.
 * - **Tailwind**: use `outerClass`, `digitClass`, `stripClass`, `charClass`
 * - **CSS**: target `[data-empty-tortilla-component-name="rolling-number"]`,
 *   `[data-part="digit"|"strip"|"char"|"value"]`
 * - **State CSS**: `[data-empty-tortilla-component-name="rolling-number"][data-state="idle"|"rolling"]`
 *
 * The outer element (outer `<span>`) carries no `data-part`; select it with
 * `[data-empty-tortilla-component-name="rolling-number"]` or the `empty-tortilla-rolling-number` tag.
 * @part digit - One column per digit (`aria-hidden`), `data-digit` is the figure it shows
 * @part strip - The 0–9 strip inside a column; the component sets its `transform` and `pointer-events: none`
 * @part char - A non-digit character (`aria-hidden`)
 * @part value - Visually-hidden formatted value, the only thing assistive tech reads
 */
@Component({
  tag: 'empty-tortilla-rolling-number',
  shadow: false,
})
export class EmptyTortillaRollingNumber {
  @Element() host!: HTMLElement;

  private animations: Animation[] = [];
  private previous: string[] = [];
  /**
   * Set when the characters changed and cleared once the strips have moved: `componentDidRender`
   * also runs for the re-render that `rolling` itself triggers, and rolling again there would
   * cancel the animations just started.
   */
  private pendingRoll = true;

  // --- Props ---

  /** The number to show. */
  @Prop() value: number = 0;

  /**
   * BCP 47 locale for `Intl.NumberFormat`. Unset: the closest `lang` attribute, then the
   * page's, then the browser's.
   */
  @Prop() locale?: string;

  /**
   * `Intl.NumberFormat` options — `{ style: 'currency', currency: 'EUR' }`,
   * `{ maximumFractionDigits: 1 }`, … In HTML: a JSON attribute,
   * `number-format='{"style":"currency","currency":"EUR"}'`.
   */
  @Prop() numberFormat?: Intl.NumberFormatOptions | string;

  /** Roll duration in milliseconds. */
  @Prop() duration: number = 600;

  /** Jump instead of rolling (also the behaviour under `prefers-reduced-motion`). */
  @Prop({ reflect: true }) disableAnimations?: boolean;

  // --- Class props ---

  /** CSS class(es) on the outer `<span>`. */
  @Prop() outerClass?: string;

  /** CSS class(es) on each digit column. */
  @Prop() digitClass?: string;

  /** CSS class(es) on each 0–9 strip. */
  @Prop() stripClass?: string;

  /** CSS class(es) on each non-digit character. */
  @Prop() charClass?: string;

  @State() private chars: string[] = [];
  @State() private rolling = false;

  componentWillLoad() {
    this.chars = this.format(this.value ?? 0);
    this.previous = this.chars;
    this.rolling = false;
  }

  @Watch('value')
  @Watch('locale')
  @Watch('numberFormat')
  onValueChange() {
    this.previous = this.chars;
    this.chars = this.format(this.value ?? 0);
    this.pendingRoll = true;
  }

  componentDidRender() {
    if (!this.pendingRoll) return;
    this.pendingRoll = false;
    this.roll();
  }

  disconnectedCallback() {
    this.animations.forEach((a) => a.cancel());
    this.animations = [];
    // The cancelled batch no longer ends the roll (it is not the current one any more).
    this.rolling = false;
  }

  private format(v: number): string[] {
    return Array.from(
      formatNumber(
        v,
        resolveLocale(this.host, this.locale),
        jsonProp<Intl.NumberFormatOptions>(this.numberFormat),
      ),
    );
  }

  private isDigit(c: string): boolean {
    return c >= '0' && c <= '9';
  }

  /** Strip offset for a figure: figure n sits n rows down, so the strip moves up n rows. */
  private offset(figure: number): string {
    return figure === 0 ? 'translateY(0%)' : `translateY(-${figure * 10}%)`;
  }

  /**
   * After a render, move each strip to its figure — animated from the previous figure in the
   * same column when it changed and motion is allowed, else set outright. Columns are matched
   * from the right, so a number growing a digit rolls its new leading column in from 0.
   */
  private roll() {
    const strips = Array.from(this.host.querySelectorAll<HTMLElement>('[data-part="digit"]'));
    const prev = this.previous;
    const cur = this.chars;
    const shift = cur.length - prev.length;
    const animate =
      !(this.disableAnimations ?? false) &&
      !prefersReducedMotion() &&
      typeof HTMLElement !== 'undefined' &&
      typeof HTMLElement.prototype.animate === 'function';
    this.animations.forEach((a) => a.cancel());
    this.animations = [];
    let any = false;
    strips.forEach((col) => {
      const strip = col.querySelector<HTMLElement>('[data-part="strip"]');
      const index = Number(col.dataset.index);
      const figure = Number(col.dataset.digit);
      if (!strip || Number.isNaN(figure)) return;
      const prevChar = prev[index - shift];
      const from = prevChar !== undefined && this.isDigit(prevChar) ? Number(prevChar) : 0;
      strip.style.transform = this.offset(figure);
      if (!animate || from === figure) return;
      any = true;
      const anim = strip.animate(
        [{ transform: this.offset(from) }, { transform: this.offset(figure) }],
        { duration: this.duration ?? 600, easing: 'cubic-bezier(.2,.8,.2,1)' },
      );
      // mock-doc has the method but returns nothing from it.
      if (anim) this.animations.push(anim);
    });
    if (any && this.animations.length) {
      this.rolling = true;
      // A roll cancelled by the next one settles its promises too: only the latest batch may
      // end the roll, or a value change mid-roll reports idle with the new strips moving and
      // empties the list the next roll and disconnectedCallback cancel from.
      const batch = this.animations;
      Promise.all(batch.map((a) => a.finished.catch(() => undefined))).then(() => {
        if (this.animations !== batch) return;
        this.animations = [];
        this.rolling = false;
      });
    } else {
      // Nothing moves this time (the cancelled roll's batch no longer ends it): idle now.
      this.rolling = false;
    }
    this.previous = cur;
  }

  render() {
    return (
      <span
        data-empty-tortilla-component-name="rolling-number"
        data-state={this.rolling ? 'rolling' : 'idle'}
        class={this.outerClass}
      >
        {this.chars.map((c, i) =>
          this.isDigit(c) ? (
            <span
              data-part="digit"
              data-index={i}
              data-digit={c}
              class={this.digitClass}
              aria-hidden="true"
            >
              <span data-part="strip" class={this.stripClass} style={STRIP_STYLE}>
                {/* i18n-raw-number: strips roll Latin-digit columns only (`isDigit`); others are static */}
                {Array.from({ length: 10 }, (_, d) => (
                  <span>{d}</span>
                ))}
              </span>
            </span>
          ) : (
            <span data-part="char" data-index={i} class={this.charClass} aria-hidden="true">
              {c}
            </span>
          ),
        )}
        <span data-part="value" style={SR_ONLY_STYLE}>
          {this.chars.join('')}
        </span>
      </span>
    );
  }
}
