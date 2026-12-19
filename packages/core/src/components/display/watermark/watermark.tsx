import { Component, Event, EventEmitter, Prop, State, Watch, h } from '@stencil/core';
import { fillTemplate } from '../../../utils/format';
import { SR_ONLY_STYLE } from '../../../utils/visually-hidden';
import { toList } from '../../../utils/prop-value';

/**
 * `empty-tortilla-watermark` — headless watermark overlay.
 *
 * Tiles repeated text (or an image) across slotted content, without disturbing it: the overlay
 * is a sibling layer with `pointer-events: none`, so everything underneath stays clickable,
 * selectable and focusable.
 *
 * ```html
 * <empty-tortilla-watermark text="CONFIDENTIAL">
 *   <article>…</article>
 * </empty-tortilla-watermark>
 * ```
 *
 * ## This is a visual marking, not a protection
 * The overlay is one `<div>` and can be removed in devtools in about three seconds. It
 * deters casual screenshots and labels a document's status; it does not stop anyone from
 * copying the content, and nothing here should be relied on as though it did.
 *
 * ## How the tile is drawn
 * The tile is an inline SVG data URI used as a repeating `background-image`, not a `<canvas>`.
 * SVG is resolution-independent, so the text stays crisp on any display without redrawing at
 * `devicePixelRatio`; it is deterministic, so it renders identically under SSR and in tests;
 * and the rotation lives *inside* the tile, so the layer itself is never transformed and
 * nothing has to be oversized and clipped to hide the corners a rotated layer would expose.
 *
 * ## Why `image` is inlined
 * An SVG used as a CSS `background-image` runs in the browser's *secure static mode*, which
 * blocks it from loading any external resource — an `<image href="https://…">` inside the tile
 * silently draws nothing. So a non-`data:` `image` is fetched and inlined as a data URI before
 * the tile is built, and `emptyTortillaWatermarkError` fires if that fetch fails (cross-origin without
 * CORS, most often). Passing a `data:` URI skips the fetch entirely.
 *
 * ## Announcement
 * Unlike `empty-tortilla-mark`, `announce` defaults to **on** here. A watermark almost always
 * carries status a sighted reader can see and a screen-reader user otherwise cannot — "draft",
 * "confidential", "specimen" — and there is exactly one per region, so announcing it costs a
 * single phrase rather than repeating around every match. Set `announce={false}` for a purely
 * decorative watermark.
 *
 * ## Slots
 * - _(default)_ — the content to watermark
 *
 * ## Styling
 * - **Tailwind**: `outerClass`, `overlayClass`
 * - **CSS**: target `[data-empty-tortilla-component-name="watermark"]`, `[data-part="overlay"]`
 *
 * The root is given `position: relative` inline, because the overlay is absolutely positioned
 * against it. That makes the outer element a containing block for any positioned descendant — worth
 * knowing if you nest one that was escaping an ancestor on purpose.
 *
 * The outer element (the wrapper `<div>`) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="watermark"]` or the
 * `empty-tortilla-watermark` tag.
 * @part overlay - The tiled overlay `<div>`, `aria-hidden`, never hit-testable
 * @part announcement - Visually-hidden text naming the watermark, when `announce` is set
 */
@Component({
  tag: 'empty-tortilla-watermark',
  shadow: false,
})
export class EmptyTortillaWatermark {
  /** Watermark text. Ignored when `texts` is given. */
  @Prop() text?: string;

  /**
   * Multi-line watermark text, one array entry per line. Takes precedence over `text`. In
   * HTML, a JSON array (`texts='["Confidential","Do not share"]'`) or a comma list.
   */
  @Prop() texts?: string[] | string;

  /**
   * Image to tile instead of text — a logo, typically. A non-`data:` URL is fetched and
   * inlined first; see the class doc for why.
   */
  @Prop() image?: string;

  /** Width of the tiled image in px. */
  @Prop() imageWidth: number = 120;

  /** Height of the tiled image in px. */
  @Prop() imageHeight: number = 64;

  /** Rotation of the mark within its tile, in degrees. */
  @Prop() rotate: number = -22;

  /** Tile width in px — the horizontal distance between repeats. */
  @Prop() gapX: number = 180;

  /** Tile height in px — the vertical distance between repeats. */
  @Prop() gapY: number = 120;

  /** Horizontal offset of the tiling origin in px. */
  @Prop() offsetX: number = 0;

  /** Vertical offset of the tiling origin in px. */
  @Prop() offsetY: number = 0;

  /** Font size of the watermark text in px. */
  @Prop() fontSize: number = 16;

  /** Font family of the watermark text. */
  @Prop() fontFamily: string = 'sans-serif';

  /** Font weight of the watermark text. */
  @Prop() fontWeight: string = 'normal';

  /** Fill colour of the watermark text, any CSS colour. */
  @Prop() color: string = 'rgba(0, 0, 0, 0.13)';

  /** Opacity of the whole overlay layer, 0–1. */
  @Prop() opacity: number = 1;

  /** `z-index` of the overlay layer. */
  @Prop() zIndex: number = 9;

  /**
   * Adds visually-hidden text naming the watermark, so it is not information only sighted
   * users receive. Defaults to `true` — see the class doc.
   */
  @Prop() announce: boolean = true;

  /** The visually-hidden announcement; `{text}` is the watermark's text, lines joined by a space. */
  @Prop() announceLabel: string = 'Watermark: {text}';

  /** CSS class(es) on the wrapper `<div>`. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the overlay `<div>`. */
  @Prop() overlayClass?: string;

  /** Fires when `image` could not be fetched and inlined. */
  @Event() emptyTortillaWatermarkError!: EventEmitter<string>;

  /** The `data:` form of `image`, once resolved. */
  @State() private inlinedImage?: string;

  componentWillLoad() {
    this.resolveImage();
  }

  @Watch('image')
  resolveImage() {
    const src = this.image;
    if (!src) {
      this.inlinedImage = undefined;
      return;
    }
    if (src.startsWith('data:')) {
      this.inlinedImage = src;
      return;
    }
    // Not available under SSR or mock-doc; the tile simply renders without the image there.
    if (typeof fetch !== 'function' || typeof FileReader !== 'function') return;

    fetch(src)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.blob();
      })
      .then(
        (blob) =>
          new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result));
            reader.onerror = () => reject(new Error('read failed'));
            reader.readAsDataURL(blob);
          }),
      )
      .then((dataUri) => {
        // A later `image` change may have landed while this was in flight.
        if (this.image === src) this.inlinedImage = dataUri;
      })
      .catch((err: Error) => {
        // Loud, not silent: an unloadable watermark is otherwise indistinguishable from a
        // correctly-configured one, since the overlay is invisible either way.
        this.emptyTortillaWatermarkError.emit(
          `empty-tortilla-watermark: could not load "${src}" (${err.message})`,
        );
      });
  }

  private get lines(): string[] {
    const texts = toList(this.texts);
    if (texts.length) return texts;
    return this.text ? [this.text] : [];
  }

  /**
   * XML-escapes a string for inclusion in the SVG tile. `&` must be replaced first, or it would
   * re-escape the ampersands the later replacements introduce.
   */
  private xml(value: string): string {
    return value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /** The SVG tile as a `data:` URI, or `undefined` when there is nothing to draw. */
  private tileUri(): string | undefined {
    // Inline fallbacks throughout: newSpecPage() does not apply a non-mutable @Prop's declared
    // default on its first pass.
    const w = Math.max(1, this.gapX ?? 180);
    const h = Math.max(1, this.gapY ?? 120);
    const rotate = this.rotate ?? -22;
    const lines = this.lines;
    const img = this.inlinedImage;

    if (!img && lines.length === 0) return undefined;

    const size = this.fontSize ?? 16;
    const lineHeight = size * 1.25;
    let body: string;

    if (img) {
      const iw = this.imageWidth ?? 120;
      const ih = this.imageHeight ?? 64;
      body =
        `<image href="${this.xml(img)}" x="${-iw / 2}" y="${-ih / 2}" ` +
        `width="${iw}" height="${ih}" preserveAspectRatio="xMidYMid meet"/>`;
    } else {
      // Centre the block of lines on the tile's midpoint, then step down by line height.
      const startY = -((lines.length - 1) * lineHeight) / 2;
      const tspans = lines
        .map(
          (line, i) =>
            `<tspan x="0" dy="${i === 0 ? startY : lineHeight}">${this.xml(line)}</tspan>`,
        )
        .join('');
      body =
        `<text x="0" y="0" fill="${this.xml(this.color ?? 'rgba(0, 0, 0, 0.13)')}" ` +
        `font-family="${this.xml(this.fontFamily ?? 'sans-serif')}" font-size="${size}" ` +
        `font-weight="${this.xml(this.fontWeight ?? 'normal')}" ` +
        `text-anchor="middle" dominant-baseline="central">${tspans}</text>`;
    }

    const svg =
      `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" ` +
      `width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">` +
      `<g transform="translate(${w / 2} ${h / 2}) rotate(${rotate})">${body}</g>` +
      `</svg>`;

    // encodeURIComponent, not base64: it keeps the tile readable in devtools and escapes the
    // `#` in hex colours, which would otherwise truncate the URL at the fragment.
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }

  private announcementText(): string | undefined {
    if (!(this.announce ?? true)) return undefined;
    const lines = this.lines;
    if (lines.length === 0) return undefined;
    return fillTemplate(this.announceLabel ?? 'Watermark: {text}', { text: lines.join(' ') });
  }

  render() {
    const uri = this.tileUri();
    const announcement = this.announcementText();

    return (
      <div
        data-empty-tortilla-component-name="watermark"
        class={this.outerClass}
        style={{ position: 'relative' }}
      >
        {announcement && (
          <span data-part="announcement" style={SR_ONLY_STYLE}>
            {announcement}
          </span>
        )}
        <slot />
        <div
          data-part="overlay"
          class={this.overlayClass}
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: '0',
            // The whole reason the overlay can sit on top of interactive content.
            pointerEvents: 'none',
            zIndex: String(this.zIndex ?? 9),
            opacity: String(this.opacity ?? 1),
            backgroundImage: uri ? `url("${uri}")` : undefined,
            backgroundRepeat: 'repeat',
            backgroundPosition: `${this.offsetX ?? 0}px ${this.offsetY ?? 0}px`,
          }}
        />
      </div>
    );
  }
}
