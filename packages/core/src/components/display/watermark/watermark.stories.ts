import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';
import { formatNumber } from '../../../utils/number-format';

// The tile is painted into an SVG data URI, which no stylesheet — and so no theme token —
// can reach: its colour is a literal, the value the colour control edits. Each ink here is a
// translucent mid-tone, so one literal reads on the light surface and on the dark one alike.
// demo-theme-raw-start: watermark inks, the value a colour picker edits, painted into an SVG tile; translucent mid-tones that read in both themes
const INK = 'rgba(100, 116, 139, 0.3)';
const INK_DRAFT = 'rgba(239, 68, 68, 0.3)';
const INK_PREVIEW = 'rgba(99, 102, 241, 0.3)';
const INK_LOGO = 'rgba(100, 116, 139, 0.4)';
// demo-theme-raw-end

const meta: Meta = {
  title: 'Display/Watermark',
  component: 'empty-tortilla-watermark',
  tags: ['autodocs'],
  args: {
    announce: true,
    announceLabel: 'Watermark: {text}',
    color: INK,
    fontFamily: 'sans-serif',
    fontSize: 16,
    fontWeight: 'normal',
    gapX: 180,
    gapY: 120,
    imageHeight: 64,
    imageWidth: 120,
    offsetX: 0,
    offsetY: 0,
    opacity: 1,
    rotate: -22,
    zIndex: 9,
  },
  argTypes: {
    text: { control: 'text' },
    texts: { control: false, description: 'string[] — set via a story fixture' },
    image: { control: 'text' },
    imageWidth: { control: 'number' },
    imageHeight: { control: 'number' },
    rotate: { control: { type: 'range', min: -90, max: 90, step: 1 } },
    gapX: { control: 'number' },
    gapY: { control: 'number' },
    offsetX: { control: 'number' },
    offsetY: { control: 'number' },
    fontSize: { control: 'number' },
    fontFamily: { control: 'text' },
    fontWeight: { control: 'text' },
    color: { control: 'color' },
    opacity: { control: { type: 'range', min: 0, max: 1, step: 0.05 } },
    zIndex: { control: 'number' },
    announce: { control: 'boolean' },
    outerClass: { control: 'text' },
    overlayClass: { control: 'text' },
    announceLabel: { control: 'text' },
  },
};
export default meta;
type Story = StoryObj;

const DOC = html`
  <article
    style="max-width:520px;padding:28px;border:1px solid var(--demo-line);border-radius:var(--demo-radius-lg);background:var(--demo-surface);color:var(--demo-fg-muted)"
  >
    <h3 style="margin:0 0 10px;font-size:16px;font-weight:600;color:var(--demo-fg)">
      Q3 revenue forecast
    </h3>
    <p style="margin:0 0 10px;font-size:13px;line-height:1.65">
      Bookings are tracking 8% ahead of plan, driven almost entirely by expansion within existing
      accounts rather than new logos.
    </p>
    <p style="margin:0;font-size:13px;line-height:1.65">
      <a href="#top" style="color:var(--demo-accent-fg);text-decoration:underline"
        >Read the full breakdown</a
      >
      before circulating any of these figures.
    </p>
  </article>
`;

/** The same document with nothing on it, for the Default. */
const BARE_DOC = html`
  <article>
    <h3>Q3 revenue forecast</h3>
    <p>
      Bookings are tracking 8% ahead of plan, driven almost entirely by expansion within existing
      accounts rather than new logos.
    </p>
    <p>
      <a href="#top">Read the full breakdown</a>
      before circulating any of these figures.
    </p>
  </article>
`;

/** Every prop bound through args so any story's Controls panel works. */
const renderWatermark = (args: Record<string, any>, content: unknown) => html`
  <empty-tortilla-watermark
    .text=${args.text}
    .texts=${args.texts}
    .image=${args.image}
    .imageWidth=${args.imageWidth ?? 120}
    .imageHeight=${args.imageHeight ?? 64}
    .rotate=${args.rotate ?? -22}
    .gapX=${args.gapX ?? 180}
    .gapY=${args.gapY ?? 120}
    .offsetX=${args.offsetX ?? 0}
    .offsetY=${args.offsetY ?? 0}
    .fontSize=${args.fontSize ?? 16}
    .fontFamily=${args.fontFamily ?? 'sans-serif'}
    .fontWeight=${args.fontWeight ?? 'normal'}
    .color=${args.color ?? INK}
    .opacity=${args.opacity ?? 1}
    .zIndex=${args.zIndex ?? 9}
    .announce=${args.announce ?? true}
    .outerClass=${args.outerClass}
    .overlayClass=${args.overlayClass}
    .announceLabel=${args.announceLabel ?? 'Watermark: {text}'}
  >
    ${content}
  </empty-tortilla-watermark>
`;

/** The watermark over the framed document: every story but the Default. */
const renderDoc = (args: Record<string, any>, content: unknown = DOC) =>
  renderWatermark(args, content);

/**
 * Bare by design: a plain heading, two paragraphs and a link, with no frame and no styles. The
 * tiled "CONFIDENTIAL" is the component's own overlay, painted from its props.
 */
export const Default: Story = {
  args: { text: 'CONFIDENTIAL' },
  render: (args) => renderWatermark(args, BARE_DOC),
  play: inTestRunner(async ({ canvasElement }) => {
    const overlay = canvasElement.querySelector<HTMLElement>('[data-part="overlay"]')!;
    expect(getComputedStyle(overlay).backgroundImage).toContain('data:image/svg+xml');
    expect(getComputedStyle(overlay).backgroundRepeat).toBe('repeat');
  }),
};

/**
 * The overlay sits above the content but never intercepts it — the link below is still
 * clickable, the prose still selectable, and the whole article still reachable by keyboard.
 */
export const ContentStaysUsable: Story = {
  name: 'Content stays usable',
  args: { text: 'DRAFT', color: INK_DRAFT },
  render: (args) => renderDoc(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const overlay = canvasElement.querySelector<HTMLElement>('[data-part="overlay"]')!;
    expect(getComputedStyle(overlay).pointerEvents).toBe('none');

    // The real proof: what does the browser hit-test at a point over the link?
    const link = canvasElement.querySelector('a')!;
    const box = link.getBoundingClientRect();
    const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
    expect(link.contains(hit)).toBe(true);
  }),
};

export const MultiLine: Story = {
  name: 'Multiple lines',
  args: { texts: ['Acme Corp', 'Confidential'], gapX: 200, gapY: 130, fontSize: 14 },
  render: (args) => renderDoc(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const overlay = canvasElement.querySelector<HTMLElement>('[data-part="overlay"]')!;
    const svg = decodeURIComponent(getComputedStyle(overlay).backgroundImage);
    expect(svg).toContain('Acme Corp');
    expect(svg).toContain('Confidential');
  }),
};

export const Density: Story = {
  name: 'Density and angle',
  args: { text: 'SPECIMEN', gapX: 120, gapY: 80, rotate: -45, fontSize: 12 },
  render: (args) => renderDoc(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const overlay = canvasElement.querySelector<HTMLElement>('[data-part="overlay"]')!;
    const svg = decodeURIComponent(getComputedStyle(overlay).backgroundImage);
    // Rotation lives inside the tile, so the layer itself is never transformed — no clipped
    // corners, no oversizing.
    expect(svg).toContain('rotate(-45)');
    expect(getComputedStyle(overlay).transform).toBe('none');
  }),
};

/**
 * An image tile has to be a `data:` URI by the time it reaches the SVG, because an SVG used as
 * a CSS background runs in secure static mode and cannot load external resources. A non-`data:`
 * URL is fetched and inlined first; this story passes one directly.
 */
export const ImageWatermark: Story = {
  name: 'Image tile',
  args: {
    image:
      'data:image/svg+xml;charset=utf-8,' +
      encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="40"><text x="0" y="28" font-family="sans-serif" font-size="24" fill="${INK_LOGO}">◆ acme</text></svg>`,
      ),
    imageWidth: 120,
    imageHeight: 40,
    gapX: 200,
    gapY: 120,
  },
  render: (args) => renderDoc(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const overlay = canvasElement.querySelector<HTMLElement>('[data-part="overlay"]')!;
    const svg = decodeURIComponent(getComputedStyle(overlay).backgroundImage);
    expect(svg).toContain('<image');
    expect(svg).not.toContain('<text x="0" y="0"');
  }),
};

/**
 * Looks the same as Default; the difference is for screen readers. The overlay is an image they
 * skip, so the component adds a visually hidden note — "Watermark: CONFIDENTIAL" — that they
 * read instead.
 */
export const Announcement: Story = {
  name: 'Announced to screen readers',
  args: { text: 'CONFIDENTIAL' },
  render: (args) => renderDoc(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const note = canvasElement.querySelector<HTMLElement>('[data-part="announcement"]')!;
    expect(note.textContent).toBe('Watermark: CONFIDENTIAL');
    // Clipped to a pixel, but still in the accessibility tree — unlike the overlay, which is
    // aria-hidden precisely because it carries no text at all.
    expect(note.getBoundingClientRect().width).toBeLessThanOrEqual(1);
    expect(getComputedStyle(note).display).not.toBe('none');
  }),
};

// ── Styled (Tailwind / CSS pair) ───────────────────────────────────────────
// Only the frame is styled. The tile itself comes from the component's props —
// text, colour, weight, gap — because it is painted into an SVG data URI, which
// no stylesheet can reach into.

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: { text: 'PREVIEW', color: INK_PREVIEW, fontWeight: '600', gapX: 160 },
  render: (args) =>
    renderDoc(
      {
        ...args,
        outerClass: 'max-w-md overflow-hidden rounded-lg border border-line shadow-sm',
      },
      html`
        <div class="bg-surface p-7">
          <p class="mb-2 text-xs font-semibold uppercase tracking-wider text-fg-subtle">
            Unpublished
          </p>
          <h3 class="mb-2 text-base font-semibold text-fg">Autumn collection</h3>
          <p class="text-[13px] leading-relaxed text-fg-muted">
            Pricing is not final and should not be shared outside the merchandising team.
          </p>
        </div>
      `,
    ),
  play: inTestRunner(async ({ canvasElement }) => {
    const root = canvasElement.querySelector<HTMLElement>(
      '[data-empty-tortilla-component-name="watermark"]',
    )!;
    expect(root.className).toContain('rounded-lg');
    // The root is positioned so the overlay has something to anchor to.
    expect(getComputedStyle(root).position).toBe('relative');
  }),
};

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  // No Tailwind at all: these rules are the whole design.
  parameters: { tailwind: false },
  args: {
    text: 'PREVIEW',
    color: INK_PREVIEW,
    fontWeight: '600',
    gapX: 160,
    outerClass: 'wm-frame',
  },
  render: (args) => html`
    <style>
      .wm-frame {
        box-sizing: border-box;
        max-inline-size: 28rem;
        overflow: hidden;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        box-shadow: var(--demo-shadow-sm);
      }
      .wm-frame .wm-card {
        padding: 28px;
        background: var(--demo-surface);
        line-height: 1.5;
      }
      .wm-frame .wm-card .eyebrow {
        margin: 0 0 8px;
        font-size: 12px;
        font-weight: 600;
        line-height: 16px;
        letter-spacing: 0.05em;
        text-transform: uppercase;
        color: var(--demo-fg-subtle);
      }
      .wm-frame .wm-card h3 {
        margin: 0 0 8px;
        font-size: 16px;
        font-weight: 600;
        color: var(--demo-fg);
      }
      .wm-frame .wm-card p {
        margin: 0;
        font-size: 13px;
        line-height: 1.625;
        color: var(--demo-fg-muted);
      }
    </style>
    ${renderDoc(
      args,
      html`
        <div class="wm-card">
          <p class="eyebrow">Unpublished</p>
          <h3>Autumn collection</h3>
          <p>Pricing is not final and should not be shared outside the merchandising team.</p>
        </div>
      `,
    )}
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const root = canvasElement.querySelector<HTMLElement>(
      '[data-empty-tortilla-component-name="watermark"]',
    )!;
    // The root is positioned so the overlay has something to anchor to.
    expect(getComputedStyle(root).position).toBe('relative');
    expect(canvasElement.querySelector('[data-part="overlay"]')).not.toBeNull();
  }),
};

// ── Image tile (Tailwind / CSS pair) ───────────────────────────────────────
// A logo tiled across a shared document instead of a status word. The tile is the `image`
// prop (a `data:` URI, so nothing is fetched); without `text` nothing is announced, which is
// right for a mark that is branding rather than status. As above, only the frame and the
// content are styled; the logo's own ink is a literal for the same reason as the text inks.

const LOGO_TILE =
  'data:image/svg+xml;charset=utf-8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="40" viewBox="0 0 160 40"><text x="80" y="27" text-anchor="middle" font-family="sans-serif" font-size="20" font-weight="600" fill="${INK_LOGO}">northwind</text></svg>`,
  );

const IMAGE_TILE_ARGS = {
  image: LOGO_TILE,
  imageWidth: 160,
  imageHeight: 40,
  gapX: 230,
  gapY: 110,
  rotate: -18,
};

const eur = (n: number) => formatNumber(n, undefined, { style: 'currency', currency: 'EUR' });

const INVOICE_LINES: [string, number][] = [
  ['Design retainer', 2400],
  ['Usability study', 1150],
];
const INVOICE_TOTAL = INVOICE_LINES.reduce((sum, [, n]) => sum + n, 0);

const imageTilePlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const overlay = canvasElement.querySelector<HTMLElement>('[data-part="overlay"]')!;
  const svg = decodeURIComponent(getComputedStyle(overlay).backgroundImage);
  expect(svg).toContain('<image');
  // An image tile has no text, so nothing is announced.
  expect(canvasElement.querySelector('[data-part="announcement"]')).toBeNull();
};

export const TailwindImageTile: Story = {
  name: 'Tailwind — Image tile',
  parameters: { tailwind: true },
  args: {
    ...IMAGE_TILE_ARGS,
    outerClass: 'max-w-md overflow-hidden rounded-lg border border-line shadow-sm',
  },
  render: (args) =>
    renderDoc(
      args,
      html`
        <div class="bg-surface p-7">
          <p class="mb-2 text-xs font-semibold uppercase tracking-wider text-fg-subtle">
            Invoice INV-2041
          </p>
          <h3 class="mb-4 text-base font-semibold text-fg">Northwind Studio — October</h3>
          <dl class="m-0 text-[13px] text-fg-muted">
            ${INVOICE_LINES.map(
              ([item, amount]) => html`
                <div class="flex flex-wrap justify-between gap-x-4 border-b border-line py-2">
                  <dt>${item}</dt>
                  <dd class="m-0 tabular-nums text-fg">${eur(amount)}</dd>
                </div>
              `,
            )}
            <div class="flex flex-wrap justify-between gap-x-4 pt-3 font-semibold text-fg">
              <dt>Total due</dt>
              <dd class="m-0 tabular-nums">${eur(INVOICE_TOTAL)}</dd>
            </div>
          </dl>
        </div>
      `,
    ),
  play: inTestRunner(imageTilePlay),
};

export const CSSImageTile: Story = {
  name: 'CSS — Image tile',
  parameters: { tailwind: false },
  args: { ...IMAGE_TILE_ARGS, outerClass: 'wm-invoice' },
  render: (args) => html`
    <style>
      .wm-invoice {
        box-sizing: border-box;
        max-inline-size: 28rem;
        overflow: hidden;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        box-shadow: var(--demo-shadow-sm);
      }
      .wm-invoice .wm-card {
        padding: 28px;
        background: var(--demo-surface);
        line-height: 1.5;
      }
      .wm-invoice .eyebrow {
        margin: 0 0 8px;
        font-size: 12px;
        font-weight: 600;
        line-height: 16px;
        letter-spacing: 0.05em;
        text-transform: uppercase;
        color: var(--demo-fg-subtle);
      }
      .wm-invoice h3 {
        margin: 0 0 16px;
        font-size: 16px;
        font-weight: 600;
        color: var(--demo-fg);
      }
      .wm-invoice dl {
        margin: 0;
        font-size: 13px;
        color: var(--demo-fg-muted);
      }
      .wm-invoice .line {
        display: flex;
        flex-wrap: wrap;
        justify-content: space-between;
        gap: 0 16px;
        padding: 8px 0;
        border-bottom: 1px solid var(--demo-line);
      }
      .wm-invoice .line.total {
        padding: 12px 0 0;
        border-bottom: 0;
        font-weight: 600;
        color: var(--demo-fg);
      }
      .wm-invoice dd {
        margin: 0;
        font-variant-numeric: tabular-nums;
        color: var(--demo-fg);
      }
    </style>
    ${renderDoc(
      args,
      html`
        <div class="wm-card">
          <p class="eyebrow">Invoice INV-2041</p>
          <h3>Northwind Studio — October</h3>
          <dl>
            ${INVOICE_LINES.map(
              ([item, amount]) => html`
                <div class="line">
                  <dt>${item}</dt>
                  <dd>${eur(amount)}</dd>
                </div>
              `,
            )}
            <div class="line total">
              <dt>Total due</dt>
              <dd>${eur(INVOICE_TOTAL)}</dd>
            </div>
          </dl>
        </div>
      `,
    )}
  `,
  play: inTestRunner(imageTilePlay),
};
