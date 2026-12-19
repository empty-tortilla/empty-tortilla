import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, waitFor, within } from 'storybook/test';
import { inTestRunner, loadingSrc } from '../../../story-utils';

const meta: Meta = {
  title: 'Display/Image',
  component: 'empty-tortilla-image',
  tags: ['autodocs'],
  args: {
    live: 'polite',
    alt: '',
    showSkeleton: false,
    skeletonVariant: 'rect',
  },
  argTypes: {
    live: { control: 'select', options: ['polite', 'assertive', 'off'] },
    src: { control: 'text' },
    alt: { control: 'text' },
    loading: { control: 'select', options: ['eager', 'lazy'] },
    showSkeleton: { control: 'boolean' },
    skeletonVariant: { control: 'select', options: ['text', 'circle', 'rect'] },
    outerClass: { control: 'text' },
    imageClass: { control: 'text' },
    fallbackClass: { control: 'text' },
    skeletonClass: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

/** Every prop bound through args so any story's Controls panel works. */
const renderImage = (args: Record<string, any>) => html`
  <empty-tortilla-image
    .live=${args.live ?? 'polite'}
    .src=${args.src}
    .alt=${args.alt ?? ''}
    .loading=${args.loading}
    .showSkeleton=${args.showSkeleton}
    .skeletonVariant=${args.skeletonVariant}
    .outerClass=${args.outerClass}
    .imageClass=${args.imageClass}
    .fallbackClass=${args.fallbackClass}
    .skeletonClass=${args.skeletonClass}
  ></empty-tortilla-image>
`;

// ── Default (loaded) ──────────────────────────────────────────────────────
// A real hotlinked photo from Lorem Picsum (picsum.photos) — CC0-licensed,
// free for any use without attribution, backed by real (large, JPEG) photos
// rather than a lightweight generated placeholder graphic — so the story
// shows a real, visibly-timed network fetch and decode instead of an
// instantaneous local decode. `/seed/<name>/` pins a specific photo so the
// story renders identically on every reload.

const PLACEHOLDER_SRC = 'https://picsum.photos/seed/empty-tortilla-image/1200/800';

// The same photo at 288 × 192 for the bare Default, which shows it at its own size: 288 px is a
// 320 px phone less the canvas padding, so the story fits a phone without a stylesheet (sweep
// O2, 2026-11-28; the avatar story did the same in October). The styled stories size the
// 1200 px one down themselves.
const DEFAULT_SRC = 'https://picsum.photos/seed/empty-tortilla-image/288/192';

/**
 * Bare by design: a plain `<img>` with no frame and no styles.
 */
export const Default: Story = {
  args: { src: DEFAULT_SRC, alt: 'A placeholder photo' },
  render: renderImage,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const img = canvas.getByAltText('A placeholder photo');
    expect(img.tagName).toBe('IMG');
  }),
};

// ── Fallback (no src) ─────────────────────────────────────────────────────

/**
 * With no `src` the image renders its fallback part: empty unless you slot something in,
 * sized and drawn by your stylesheet, and named by `alt` for screen readers. Bare markup would
 * show nothing, so this story outlines the part to show where it is.
 */
export const Fallback: Story = {
  args: { alt: 'A missing photo' },
  parameters: { stateMarks: true },
  render: (args) => html`
    <style>
      [data-story-state-marks] empty-tortilla-image [data-part='fallback'] {
        display: block;
        width: 160px;
        height: 120px;
        outline: 1px dashed var(--demo-line-strong);
      }
    </style>
    ${renderImage(args)}
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const fallback = canvasElement.querySelector('[data-part="fallback"]')!;
    expect(fallback).toHaveAttribute('role', 'img');
    expect(fallback).toHaveAttribute('aria-label', 'A missing photo');
  }),
};

// ── Fallback with custom slot content ────────────────────────────────────

export const FallbackWithContent: Story = {
  name: 'Fallback — Custom Content',
  args: { alt: 'A missing photo' },
  render: (args) => html`
    <empty-tortilla-image
      .live=${args.live ?? 'polite'}
      .src=${args.src}
      .alt=${args.alt ?? 'A missing photo'}
      .loading=${args.loading}
      .showSkeleton=${args.showSkeleton}
      .skeletonVariant=${args.skeletonVariant}
      .outerClass=${args.outerClass}
      .imageClass=${args.imageClass}
      .fallbackClass=${args.fallbackClass}
      .skeletonClass=${args.skeletonClass}
    >
      🖼️
    </empty-tortilla-image>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('🖼️')).toBeInTheDocument();
  }),
};

// ── Loading skeleton ───────────────────────────────────────────────────────
// A large Lorem Picsum photo, so the fetch takes a visible moment. The cache-busting query is
// computed on every render, so each visit fetches afresh and the skeleton shows again instead
// of the browser's cached copy. Under the test runner `loadingSrc` swaps in a request that
// never completes, so the play asserts a loading state that cannot end early on a fast line.

const LOADING_BASE_SRC = 'https://picsum.photos/seed/empty-tortilla-image-loading/1200/800';
let loadingRenders = 0;
const freshLoadingSrc = (base: string = LOADING_BASE_SRC) =>
  loadingSrc(`${base}${base.includes('?') ? '&' : '?'}random=${Date.now()}-${++loadingRenders}`);

/**
 * A large photo that takes a moment to arrive, with `showSkeleton` set: a shimmering block
 * holds its place until it has loaded. Each visit fetches the photo afresh, so the skeleton
 * shows every time.
 */
export const LoadingSkeleton: Story = {
  name: 'Loading — Skeleton',
  args: {
    src: LOADING_BASE_SRC,
    alt: 'A placeholder photo',
    showSkeleton: true,
    skeletonVariant: 'rect',
  },
  render: (args) => html`
    <style>
      .image-skeleton-demo {
        position: relative;
        display: inline-block;
        width: 200px;
        height: 140px;
        border-radius: var(--demo-radius-lg);
        overflow: hidden;
      }
      .image-skeleton-demo [data-part='image'] {
        width: 100%;
        height: 100%;
        object-fit: cover;
      }
      .image-skeleton-demo [data-part='skeleton'] {
        position: absolute;
        inset: 0;
      }
      /* The nested empty-tortilla-skeleton's own root, inside the image's skeleton part. */
      .image-skeleton-demo [data-part='skeleton'] [data-empty-tortilla-component-name='skeleton'] {
        display: block;
        width: 100%;
        height: 100%;
        background: linear-gradient(
          90deg,
          var(--demo-muted) 25%,
          var(--demo-emphasis) 50%,
          var(--demo-muted) 75%
        );
        background-size: 200% 100%;
      }
      @media (prefers-reduced-motion: no-preference) {
        .image-skeleton-demo
          [data-part='skeleton']
          [data-empty-tortilla-component-name='skeleton']:not([data-no-animation]) {
          animation: image-skel-shimmer 1.5s ease-in-out infinite;
        }
      }
      @keyframes image-skel-shimmer {
        0% {
          background-position: 200% 0;
        }
        100% {
          background-position: -200% 0;
        }
      }
    </style>
    <div class="image-skeleton-demo">
      <empty-tortilla-image
        .live=${args.live ?? 'polite'}
        .src=${freshLoadingSrc(args.src ?? LOADING_BASE_SRC)}
        .alt=${args.alt ?? 'A placeholder photo'}
        .loading=${args.loading}
        .showSkeleton=${args.showSkeleton ?? true}
        .skeletonVariant=${args.skeletonVariant ?? 'rect'}
        .outerClass=${args.outerClass}
        .imageClass=${args.imageClass}
        .fallbackClass=${args.fallbackClass}
        .skeletonClass=${args.skeletonClass}
      ></empty-tortilla-image>
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    // src is already set from the initial render — no imperative assignment
    // needed. Still wait a frame: Stencil's initial hydration + first render
    // is itself async relative to when play() starts running.
    await new Promise((resolve) => requestAnimationFrame(resolve));
    expect(canvasElement.querySelector('[data-part="skeleton"]')).not.toBeNull();
  }),
};

// ── Image error → fallback ────────────────────────────────────────────────
// A syntactically-valid data: URI with non-image bytes — fails fast and
// deterministically, no network dependency.

export const ImageError: Story = {
  name: 'Image Error → Fallback',
  args: {
    src: 'data:image/png;base64,QUJDREVGRw==',
    alt: 'Broken image',
    fallbackClass: 'image-error-fallback',
  },
  render: (args) => html`
    <style>
      .image-error-fallback {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 4px;
        width: 160px;
        height: 120px;
        border: 1px dashed var(--demo-line-strong);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-subtle);
        color: var(--demo-fg-muted);
        font: 500 12px sans-serif;
      }
    </style>
    <empty-tortilla-image
      .live=${args.live ?? 'polite'}
      .src=${args.src}
      .alt=${args.alt ?? 'Broken image'}
      .loading=${args.loading}
      .showSkeleton=${args.showSkeleton}
      .skeletonVariant=${args.skeletonVariant}
      .outerClass=${args.outerClass}
      .imageClass=${args.imageClass}
      .fallbackClass=${args.fallbackClass ?? 'image-error-fallback'}
      .skeletonClass=${args.skeletonClass}
    >
      <span aria-hidden="true">🚫🖼️</span>
      Couldn't load image
    </empty-tortilla-image>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const root = canvasElement.querySelector('[data-empty-tortilla-component-name="image"]')!;
    await waitFor(() => expect(root.getAttribute('data-state')).toBe('error'));
    const canvas = within(canvasElement);
    expect(canvas.getByText("Couldn't load image")).toBeInTheDocument();
  }),
};

// ── Tailwind styled ────────────────────────────────────────────────────────
// Gallery story: 2 instances for comparison. The first is bound to args so
// Controls has a real effect; the other stays fixed as visual context.

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    src: PLACEHOLDER_SRC,
    alt: 'A placeholder photo',
    outerClass: 'block size-16 overflow-hidden rounded-lg',
    imageClass: 'block size-full object-cover',
  },
  render: (args) => html`
    <div class="flex items-center gap-3">
      <empty-tortilla-image
        .live=${args.live ?? 'polite'}
        .src=${args.src ?? PLACEHOLDER_SRC}
        .alt=${args.alt ?? 'A placeholder photo'}
        .loading=${args.loading}
        .showSkeleton=${args.showSkeleton}
        .skeletonVariant=${args.skeletonVariant}
        .outerClass=${args.outerClass ?? 'block size-16 overflow-hidden rounded-lg'}
        .imageClass=${args.imageClass ?? 'block size-full object-cover'}
        .fallbackClass=${args.fallbackClass}
        .skeletonClass=${args.skeletonClass}
      ></empty-tortilla-image>
      <empty-tortilla-image
        .live=${args.live ?? 'polite'}
        alt="A missing photo"
        outer-class="flex size-16 items-center justify-center rounded-lg bg-muted text-fg-muted"
        fallback-class="text-center text-xs font-medium"
      >
        No image
      </empty-tortilla-image>
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('No image')).toBeInTheDocument();
  }),
};

// ── CSS styled ─────────────────────────────────────────────────────────────
// Gallery story: 2 instances for comparison — same first-instance-bound
// pattern as TailwindStyled above.

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  args: { src: PLACEHOLDER_SRC, alt: 'A placeholder photo' },
  render: (args) => html`
    <style>
      .css-image-demo {
        display: flex;
        gap: 12px;
        align-items: center;
        line-height: 1.5;
      }
      /* Matched by component name: toggling showSkeleton renders a nested
         empty-tortilla-skeleton, whose own root must not pick up this box. A block, not an
         inline-block: an inline box would sit on a text line and make the host taller than
         the tile, so the two tiles would not centre on one line. */
      .css-image-demo [data-empty-tortilla-component-name='image'] {
        display: block;
        width: 64px;
        height: 64px;
        border-radius: var(--demo-radius-lg);
        overflow: hidden;
      }
      .css-image-demo [data-part='image'] {
        display: block;
        width: 100%;
        height: 100%;
        object-fit: cover;
      }
      .css-image-demo [data-part='fallback'] {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 64px;
        height: 64px;
        background: var(--demo-muted);
        color: var(--demo-fg-muted);
        font-size: 12px;
        font-weight: 500;
        line-height: 16px;
        text-align: center;
      }
    </style>
    <div class="css-image-demo">
      <empty-tortilla-image
        .live=${args.live ?? 'polite'}
        .src=${args.src ?? PLACEHOLDER_SRC}
        .alt=${args.alt ?? 'A placeholder photo'}
        .loading=${args.loading}
        .showSkeleton=${args.showSkeleton}
        .skeletonVariant=${args.skeletonVariant}
        .outerClass=${args.outerClass}
        .imageClass=${args.imageClass}
        .fallbackClass=${args.fallbackClass}
        .skeletonClass=${args.skeletonClass}
      ></empty-tortilla-image>
      <empty-tortilla-image .live=${args.live ?? 'polite'} alt="A missing photo"
        >No image</empty-tortilla-image
      >
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('No image')).toBeInTheDocument();
  }),
};

// ── Loading skeleton ───────────────────────────────────────────────────────
// A photo grid as it fills in: each tile holds its square while the photo loads, with the
// skeleton laid over it (`showSkeleton`), then the photo fades in. The skeleton part is
// headless, so the overlay is the consumer's: the root is positioned, the skeleton's own root
// fills it. The first tile is bound to the controls; the other two are fixed context. The
// sources are large and cache-busted on every render (see LoadingSkeleton above) so the
// skeleton is actually seen.

const GRID_SRCS = ['lake', 'forest', 'dunes'].map(
  (seed) => `https://picsum.photos/seed/empty-tortilla-grid-${seed}/1200/1200`,
);

const SKELETON_GRID_ARGS = {
  src: GRID_SRCS[0],
  alt: 'A lake at dawn',
  showSkeleton: true,
  skeletonVariant: 'rect',
};

const skeletonGridPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const roots = canvasElement.querySelectorAll('[data-empty-tortilla-component-name="image"]');
  expect(roots).toHaveLength(3);
  // Each tile is either still showing its skeleton or has loaded — never collapsed.
  for (const root of Array.from(roots)) {
    expect(root.getBoundingClientRect().height).toBeGreaterThan(0);
  }
  expect(canvasElement.querySelector('img[alt="A lake at dawn"]')).not.toBeNull();
};

const TW_TILE = {
  outer: 'relative block aspect-square overflow-hidden rounded-lg',
  image:
    'block size-full object-cover opacity-0 data-[state=loaded]:opacity-100 motion-safe:transition-opacity motion-safe:duration-300',
  skeleton: 'absolute inset-0 block bg-muted motion-safe:animate-pulse',
};

export const TailwindLoadingSkeleton: Story = {
  name: 'Tailwind — Loading skeleton',
  parameters: { tailwind: true },
  args: {
    ...SKELETON_GRID_ARGS,
    outerClass: TW_TILE.outer,
    imageClass: TW_TILE.image,
    skeletonClass: TW_TILE.skeleton,
  },
  render: (args) => html`
    <section class="w-full max-w-sm font-sans">
      <h2 class="mb-3 text-sm font-semibold text-fg">Recent uploads</h2>
      <div class="grid grid-cols-3 gap-2">
        ${renderImage({ ...args, src: freshLoadingSrc(args.src ?? GRID_SRCS[0]) })}
        <empty-tortilla-image
          .live=${args.live ?? 'polite'}
          src=${freshLoadingSrc(GRID_SRCS[1])}
          alt="A pine forest in fog"
          show-skeleton
          outer-class=${TW_TILE.outer}
          image-class=${TW_TILE.image}
          skeleton-class=${TW_TILE.skeleton}
        ></empty-tortilla-image>
        <empty-tortilla-image
          .live=${args.live ?? 'polite'}
          src=${freshLoadingSrc(GRID_SRCS[2])}
          alt="Sand dunes at noon"
          show-skeleton
          outer-class=${TW_TILE.outer}
          image-class=${TW_TILE.image}
          skeleton-class=${TW_TILE.skeleton}
        ></empty-tortilla-image>
      </div>
    </section>
  `,
  play: inTestRunner(skeletonGridPlay),
};

export const CSSLoadingSkeleton: Story = {
  name: 'CSS — Loading skeleton',
  parameters: { tailwind: false },
  args: SKELETON_GRID_ARGS,
  render: (args) => html`
    <style>
      .css-image-grid {
        width: 100%;
        max-width: 24rem;
        font-family: ui-sans-serif, system-ui, sans-serif;
      }
      .css-image-grid h2 {
        margin: 0 0 12px;
        font-size: 14px;
        font-weight: 600;
        line-height: 20px;
        color: var(--demo-fg);
      }
      .css-image-grid .tiles {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 8px;
      }
      /* Matched by the image's own component name: the nested skeleton has its own root. */
      .css-image-grid [data-empty-tortilla-component-name='image'] {
        position: relative;
        display: block;
        aspect-ratio: 1;
        overflow: hidden;
        border-radius: var(--demo-radius-lg);
      }
      .css-image-grid [data-part='image'] {
        display: block;
        width: 100%;
        height: 100%;
        object-fit: cover;
        opacity: 0;
      }
      .css-image-grid [data-part='image'][data-state='loaded'] {
        opacity: 1;
      }
      .css-image-grid [data-part='skeleton'] [data-empty-tortilla-component-name='skeleton'] {
        position: absolute;
        inset: 0;
        display: block;
        background: var(--demo-muted);
      }
      @media (prefers-reduced-motion: no-preference) {
        .css-image-grid [data-part='image'] {
          transition: opacity 0.3s;
        }
        .css-image-grid [data-part='skeleton'] [data-empty-tortilla-component-name='skeleton'] {
          animation: css-image-grid-pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
        }
      }
      @keyframes css-image-grid-pulse {
        50% {
          opacity: 0.5;
        }
      }
    </style>
    <section class="css-image-grid">
      <h2>Recent uploads</h2>
      <div class="tiles">
        ${renderImage({ ...args, src: freshLoadingSrc(args.src ?? GRID_SRCS[0]) })}
        <empty-tortilla-image
          .live=${args.live ?? 'polite'}
          src=${freshLoadingSrc(GRID_SRCS[1])}
          alt="A pine forest in fog"
          show-skeleton
        ></empty-tortilla-image>
        <empty-tortilla-image
          .live=${args.live ?? 'polite'}
          src=${freshLoadingSrc(GRID_SRCS[2])}
          alt="Sand dunes at noon"
          show-skeleton
        ></empty-tortilla-image>
      </div>
    </section>
  `,
  play: inTestRunner(skeletonGridPlay),
};
