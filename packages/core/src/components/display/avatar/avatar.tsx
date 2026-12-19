import { Component, Element, Event, EventEmitter, Prop, State, Watch, h } from '@stencil/core';
import { hasDefaultSlotContent, hasSlotContent } from '../../../utils/slots';
import { type LiveMode } from '../../../utils/live';
import { resolveDirection } from '../../../utils/direction';

/**
 * Where the visible label sits relative to the avatar circle. `start` and `end` follow the
 * writing direction (`start` is the left in English, the right in Arabic); `left` and `right`
 * are the physical sides in every direction.
 */
export type AvatarLabelPlacement = 'top' | 'bottom' | 'start' | 'end' | 'left' | 'right';

/**
 * `empty-tortilla-avatar` — headless avatar with image, fallback, and status.
 *
 * Internally composes `empty-tortilla-image` for the actual `<img>` and its load/error
 * handling. The nested image is an implementation detail: its own
 * `[data-empty-tortilla-component-name="image"]` element is not part of avatar's public
 * contract; avatar's outer `[data-empty-tortilla-component-name="avatar"]` is. Avatar's
 * `[data-part="image"]`, `[data-part="fallback"]` and `[data-part="skeleton"]` are the nested
 * image's parts of the same names, one level deeper, so descendant selectors reach them.
 *
 * Renders an image when `src` is set and loads successfully; otherwise renders a fallback
 * (either slot content or auto-generated initials derived from `name`).
 *
 * ## Visible label
 * Set `labelPlacement` to render the person's name next to the circle — `"top"`,
 * `"bottom"`, `"start"` or `"end"` (logical: they swap sides in a right-to-left page), or
 * `"left"` or `"right"` (physical). The text defaults to `name` and is overridden
 * by the `label` prop or, for arbitrary markup, the `label` slot.
 *
 * Placement is a CSS hook, matching `empty-tortilla-button-group`'s `orientation`:
 * the label and the circle are wrapped in `[data-part="wrapper"]` carrying
 * `data-placement`, and the label comes first in the DOM for `"top"` and `"start"`, last
 * for `"bottom"` and `"end"`. `"left"` and `"right"` pick the order that puts the label on
 * that side of a row in the current direction. Lay them out yourself — no default styles:
 *
 * ```css
 * [data-part="wrapper"] { display: inline-flex; align-items: center; gap: 8px; }
 * [data-part="wrapper"][data-placement="top"],
 * [data-part="wrapper"][data-placement="bottom"] { flex-direction: column; }
 * ```
 *
 * With a visible label the circle is marked `aria-hidden` — the adjacent text is
 * the accessible name, so announcing both would double it up. Without one the
 * circle keeps `role="img"` + `aria-label` (from `alt`, then `name`). With neither `alt` nor
 * `name` the avatar has no accessible name, so it is decorative: no role, and `aria-hidden`
 * (slotted fallback content included). Give it an `alt` when it carries meaning.
 *
 * Note that the wrapper puts the circle one level deeper: a direct-child selector
 * such as `empty-tortilla-avatar > [data-empty-tortilla-component-name="avatar"]` stops matching once a label
 * is set — use `[data-part="wrapper"] > [data-empty-tortilla-component-name="avatar"]` (or a plain descendant
 * selector) for labelled avatars.
 *
 * ## Slots
 * - (default) — custom fallback content (overrides initials). Only rendered when the image is
 *   absent or fails to load.
 * - `label` — custom label content; falls back to the `label` prop, then `name`.
 *
 * ## Loading skeleton
 * Set `showSkeleton` to show a circular `empty-tortilla-skeleton` placeholder
 * while the image is loading — forwarded straight through to the nested
 * `empty-tortilla-image`'s own `showSkeleton`/`skeletonClass` props (shape is
 * always `"circle"` for avatar). See `empty-tortilla-image`'s docs for the
 * full behavior.
 *
 * ## Styling
 * - **Tailwind**: use `outerClass`, `imageClass`, `fallbackClass`, `skeletonClass`, `wrapperClass`, `labelClass` props
 * - **CSS**: target `[data-empty-tortilla-component-name="avatar"]`, `[data-part="image"]`, `[data-part="fallback"]`, `[data-part="skeleton"]`
 * - **State CSS**: `[data-empty-tortilla-component-name="avatar"][data-state="loading|loaded|error"]`
 *
 * The outer element (the avatar circle) carries no `data-part`; select it with
 * `[data-empty-tortilla-component-name="avatar"]`.
 *
 * @part wrapper  - Container around circle + label; only rendered when `labelPlacement` is set (has `data-placement`)
 * @part label    - The visible label `<span>`; only rendered when `labelPlacement` is set
 * @part image    - The `<img>` element (only rendered while the image is loading/loaded)
 * @part fallback - Fallback container (initials or slot)
 * @part skeleton - Loading-skeleton wrapper (only rendered while `showSkeleton` and loading)
 */
@Component({
  tag: 'empty-tortilla-avatar',
  shadow: false,
})
export class EmptyTortillaAvatar {
  @Element() host!: HTMLElement;

  // --- Content ---

  /** Image source URL. */
  @Prop() src?: string;

  /** Alternative text for the image. Required when `src` is set; used as `aria-label` otherwise. */
  @Prop() alt?: string;

  /** Full name used to derive fallback initials (e.g. "Ada Lovelace" → "AL"). */
  @Prop() name?: string;

  /** Maximum number of initials to render (default 2). */
  @Prop() initialsMax: number = 2;

  /** Show a circular `empty-tortilla-skeleton` placeholder while `src` is loading. */
  @Prop() showSkeleton: boolean = false;

  /**
   * Renders a visible label next to the circle, on the given side. Leave unset for
   * no label. Layout is up to your CSS — see the class doc above.
   */
  @Prop() labelPlacement?: AvatarLabelPlacement;

  /** Visible label text. Defaults to `name`; ignored when the `label` slot is filled. */
  @Prop() label?: string;

  // --- Class props ---

  /** CSS class(es) on the outer element. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the `<img>` element. */
  @Prop() imageClass?: string;

  /** CSS class(es) on the fallback container. */
  @Prop() fallbackClass?: string;

  /** CSS class(es) on the skeleton's own root (forwarded to the nested image's `skeletonClass`). */
  @Prop() skeletonClass?: string;

  /** CSS class(es) on the circle + label wrapper (only rendered with `labelPlacement`). */
  @Prop() wrapperClass?: string;

  /** CSS class(es) on the label `<span>` (only rendered with `labelPlacement`). */
  @Prop() labelClass?: string;

  /**
   * How urgently a screen reader hears the loading placeholder (with `showSkeleton`):
   * `'polite'` (default) waits for a pause, `'assertive'` interrupts, `'off'` says nothing.
   */
  @Prop() live: LiveMode = 'polite';

  // --- Events ---

  /** Fires when the image finishes loading. */
  @Event() emptyTortillaAvatarLoad!: EventEmitter<void>;

  /** Fires when the image fails to load. */
  @Event() emptyTortillaAvatarError!: EventEmitter<void>;

  // --- Internal state ---

  /**
   * Mirrors the nested `empty-tortilla-image`'s own status. Prior to
   * composing that component, this had a 4th value, `'fallback'`, distinct
   * from `'error'` for the "no src given" case. Collapsed into `'error'`
   * (matching `empty-tortilla-image`'s own model) so avatar's root and the
   * nested image's own parts stay in sync.
   */
  @State() private status: 'loading' | 'loaded' | 'error' = 'error';

  @State() private hasSlottedFallback = false;

  @State() private hasSlottedLabel = false;

  componentWillLoad() {
    this.status = this.src ? 'loading' : 'error';
    // Named-slot children (e.g. `label`) are not fallback content — without this
    // filter a `<span slot="label">` would be treated as the circle's fallback and
    // render inside it instead of the initials.
    this.hasSlottedFallback = hasDefaultSlotContent(this.host);
    this.hasSlottedLabel = hasSlotContent(this.host, 'label');
  }

  @Watch('src')
  onSrcChange(next?: string) {
    this.status = next ? 'loading' : 'error';
  }

  // Mirror the nested image's own load/error events onto avatar's own
  // differently-named events; stopPropagation so consumers listening for
  // avatar's events don't also see the inner image's raw events bubble
  // through (same pattern as alert-dialog wrapping dialog).
  private handleInnerLoad = (e: CustomEvent<void>) => {
    e.stopPropagation();
    this.status = 'loaded';
    this.emptyTortillaAvatarLoad.emit();
  };

  private handleInnerError = (e: CustomEvent<void>) => {
    e.stopPropagation();
    this.status = 'error';
    this.emptyTortillaAvatarError.emit();
  };

  private computeInitials(): string {
    if (!this.name) return '';
    const parts = this.name.trim().split(/\s+/).filter(Boolean);
    const max = Math.max(1, this.initialsMax ?? 2);
    return parts
      .slice(0, max)
      .map((p) => firstCharacter(p).toLocaleUpperCase())
      .join('');
  }

  render() {
    const accessibleLabel = this.alt || this.name;
    const placement = this.labelPlacement;
    const labelled = !!placement;
    // An unnamed role="img" is announced as a bare "image" (axe role-img-alt): with no name
    // the avatar is decorative.
    const named = !labelled && !!accessibleLabel;
    const hidden = !named;

    const circle = (
      <div
        data-empty-tortilla-component-name="avatar"
        data-state={this.status}
        class={this.outerClass}
        // With the name rendered next to the circle, the circle is decorative —
        // labelling it too would announce the same person twice.
        role={named ? 'img' : undefined}
        aria-label={named ? accessibleLabel : undefined}
        aria-hidden={hidden ? 'true' : undefined}
      >
        <empty-tortilla-image
          live={this.live}
          src={this.src}
          alt=""
          imageClass={this.imageClass}
          fallbackClass={this.fallbackClass}
          showSkeleton={this.showSkeleton}
          skeletonVariant="circle"
          skeletonClass={this.skeletonClass}
          onEmptyTortillaImageLoad={this.handleInnerLoad}
          onEmptyTortillaImageError={this.handleInnerError}
        >
          {this.hasSlottedFallback ? <slot /> : this.computeInitials()}
        </empty-tortilla-image>
      </div>
    );

    if (!labelled) return circle;

    const labelEl = (
      <span data-part="label" class={this.labelClass}>
        {this.hasSlottedLabel ? <slot name="label" /> : this.label || this.name}
      </span>
    );

    // DOM order carries the placement so the two stack sensibly even before any
    // CSS lands: label first above/before the circle, last below/after it. A row runs in the
    // writing direction, so the physical sides swap order in RTL.
    const rtl = resolveDirection(this.host) === 'rtl';
    const labelFirst =
      placement === 'top' ||
      placement === 'start' ||
      (placement === 'left' && !rtl) ||
      (placement === 'right' && rtl);

    return (
      <div data-part="wrapper" data-placement={placement} class={this.wrapperClass}>
        {labelFirst ? [labelEl, circle] : [circle, labelEl]}
      </div>
    );
  }
}

/**
 * The first user-perceived character of a word — a grapheme, so a CJK Extension B character, an
 * emoji or a ZWJ sequence is taken whole. `charAt(0)` cut a surrogate pair in half and painted
 * a replacement glyph. Code points (`Array.from`) where `Intl.Segmenter` is missing.
 */
function firstCharacter(word: string): string {
  // Typed by hand: the package's `lib` (es2017) predates Intl.Segmenter.
  const Segmenter =
    typeof Intl !== 'undefined'
      ? (
          Intl as unknown as {
            Segmenter?: new (
              locale?: string,
              options?: { granularity: 'grapheme' },
            ) => { segment(input: string): Iterable<{ segment: string }> };
          }
        ).Segmenter
      : undefined;
  if (Segmenter) {
    for (const { segment } of new Segmenter(undefined, { granularity: 'grapheme' }).segment(word))
      return segment;
  }
  return Array.from(word)[0] ?? '';
}
