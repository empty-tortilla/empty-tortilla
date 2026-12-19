import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, waitFor, within } from 'storybook/test';
import { brokenSrc, inTestRunner, loadingSrc } from '../../../story-utils';

const meta: Meta = {
  title: 'Display/Avatar',
  component: 'empty-tortilla-avatar',
  tags: ['autodocs'],
  args: {
    live: 'polite',
    alt: '',
    initialsMax: 2,
    name: '',
    showSkeleton: false,
  },
  argTypes: {
    live: { control: 'select', options: ['polite', 'assertive', 'off'] },
    src: { control: 'text' },
    alt: { control: 'text' },
    name: { control: 'text' },
    initialsMax: { control: 'number' },
    showSkeleton: { control: 'boolean' },
    labelPlacement: {
      control: 'select',
      options: [undefined, 'top', 'bottom', 'start', 'end', 'left', 'right'],
      description: 'Renders a visible label on that side. Unset = no label.',
    },
    label: { control: 'text' },
    wrapperClass: { control: 'text' },
    labelClass: { control: 'text' },
    outerClass: { control: 'text' },
    imageClass: { control: 'text' },
    fallbackClass: { control: 'text' },
    skeletonClass: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

/** Every prop bound through args so any story's Controls panel works. */
const renderAvatar = (args: Record<string, any>) => html`
  <empty-tortilla-avatar
    .live=${args.live ?? 'polite'}
    .name=${args.name ?? ''}
    .alt=${args.alt ?? ''}
    .src=${args.src}
    .initialsMax=${args.initialsMax}
    .showSkeleton=${args.showSkeleton}
    .labelPlacement=${args.labelPlacement}
    .label=${args.label}
    .wrapperClass=${args.wrapperClass}
    .labelClass=${args.labelClass}
    .outerClass=${args.outerClass}
    .imageClass=${args.imageClass}
    .fallbackClass=${args.fallbackClass}
    .skeletonClass=${args.skeletonClass}
  ></empty-tortilla-avatar>
`;

// ── Default (fallback initials) ────────────────────────────────────────────

/**
 * Bare by design: with no image and no styles, the avatar is Ada Lovelace's initials as
 * plain text.
 */
export const Default: Story = {
  args: { name: 'Ada Lovelace' },
  render: renderAvatar,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('AL')).toBeInTheDocument();
  }),
};

// ── With image ─────────────────────────────────────────────────────────────
// A real hotlinked photo from Lorem Picsum (picsum.photos) — CC0-licensed,
// free for any use without attribution, backed by real (large, JPEG) photos
// rather than a lightweight generated placeholder graphic — so the story
// shows a real, visibly-timed network fetch and decode instead of an
// instantaneous local decode. `/seed/<name>/` pins a specific photo so the
// story renders identically on every reload. 256 px wide: bare markup shows a photo at its own
// size, and this one still fits a 320 px screen (WCAG 1.4.10).

const PORTRAIT_SRC = 'https://picsum.photos/seed/ada-lovelace/256/256';

export const WithImage: Story = {
  args: { src: PORTRAIT_SRC, alt: 'Portrait', name: 'Ada Lovelace' },
  render: renderAvatar,
};

// ── Image error falls back to initials ─────────────────────────────────────

export const ImageError: Story = {
  name: 'Image error → initials',
  args: { src: brokenSrc('https://invalid.example.invalid/nope.png'), name: 'Ada Lovelace' },
  render: renderAvatar,
};

// ── Loading skeleton ───────────────────────────────────────────────────────
// A 5000×5000 Lorem Picsum photo (~0.5–1.7 MB) shown in a 96px circle, so the fetch takes a
// visible moment. The cache-busting query is computed on every render, so each visit to the
// story fetches afresh and the skeleton shows again instead of the browser's cached copy.
// Under the test runner `loadingSrc` swaps in a request that never completes, so the plays
// assert a loading state that cannot end early on a fast line.

const LOADING_BASE_SRC = 'https://picsum.photos/seed/ada-lovelace-loading/5000/5000';
let loadingRenders = 0;
const freshLoadingSrc = (base: string = LOADING_BASE_SRC) =>
  loadingSrc(`${base}${base.includes('?') ? '&' : '?'}random=${Date.now()}-${++loadingRenders}`);

/**
 * A large photo that takes a moment to arrive, with `showSkeleton` set: a shimmering circle
 * stands in until it has loaded. Each visit fetches the photo afresh, so the skeleton shows
 * every time.
 */
export const LoadingSkeleton: Story = {
  name: 'Loading — Skeleton',
  args: { showSkeleton: true, name: 'Ada Lovelace', src: LOADING_BASE_SRC },
  render: (args) => html`
    <style>
      .avatar-skeleton-demo {
        display: inline-block;
        width: 96px;
        height: 96px;
      }
      /* position: relative here + position: absolute on [data-part='skeleton']
         below is required — image and skeleton render as DOM siblings inside
         the same root (fully headless, no built-in stacking CSS), so without
         this the still-loading <img> (aria-hidden, but NOT display:none —
         it's still visually present, just hidden from the accessibility
         tree, since it's the only thing that can fire the load/error event)
         and the skeleton stack in normal flow instead of the skeleton
         cleanly covering the image. */
      .avatar-skeleton-demo empty-tortilla-avatar > [data-empty-tortilla-component-name='avatar'] {
        display: block;
        position: relative;
        width: 100%;
        height: 100%;
        border-radius: 9999px;
        overflow: hidden;
      }
      .avatar-skeleton-demo [data-part='image'] {
        width: 100%;
        height: 100%;
        object-fit: cover;
      }
      .avatar-skeleton-demo [data-part='skeleton'] {
        position: absolute;
        inset: 0;
      }
      /* The skeleton's own element, one level inside the part: a muted fill with a
         slightly stronger band across it. The band only moves for a reader who has
         not asked for reduced motion; without the sweep it is a still placeholder. */
      .avatar-skeleton-demo [data-part='skeleton'] [data-empty-tortilla-component-name='skeleton'] {
        display: block;
        width: 100%;
        height: 100%;
        border-radius: 9999px;
        background: linear-gradient(
          90deg,
          var(--demo-muted) 25%,
          var(--demo-emphasis) 50%,
          var(--demo-muted) 75%
        );
        background-size: 200% 100%;
      }
      @media (prefers-reduced-motion: no-preference) {
        .avatar-skeleton-demo
          [data-part='skeleton']
          [data-empty-tortilla-component-name='skeleton']:not([data-no-animation]) {
          animation: avatar-skel-shimmer 1.5s ease-in-out infinite;
        }
      }
      @keyframes avatar-skel-shimmer {
        0% {
          background-position: 200% 0;
        }
        100% {
          background-position: -200% 0;
        }
      }
    </style>
    <div class="avatar-skeleton-demo">
      <empty-tortilla-avatar
        .live=${args.live ?? 'polite'}
        .name=${args.name ?? 'Ada Lovelace'}
        .alt=${args.alt}
        .src=${freshLoadingSrc(args.src ?? LOADING_BASE_SRC)}
        .initialsMax=${args.initialsMax}
        .showSkeleton=${args.showSkeleton ?? true}
        .labelPlacement=${args.labelPlacement}
        .label=${args.label}
        .wrapperClass=${args.wrapperClass}
        .labelClass=${args.labelClass}
        .outerClass=${args.outerClass}
        .imageClass=${args.imageClass}
        .fallbackClass=${args.fallbackClass}
        .skeletonClass=${args.skeletonClass}
      ></empty-tortilla-avatar>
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

// ── Visible label ──────────────────────────────────────────────────────────
// `labelPlacement` renders the name next to the circle; `label` (or a
// `slot="label"` child) overrides the text. Placement is a CSS hook — the
// component only sets `data-placement` and the DOM order, the flex direction
// below is yours.

const LABEL_PLACEMENTS = ['top', 'bottom', 'left', 'right'] as const;

// Both stories show the same three rows: the first avatar (bound to args), the four
// placements, and the two ways to replace the name as the label (the `label` prop and a
// `slot="label"` child).
// The wrapper is a flex box, not an inline one: inline, it would sit on a text line whose
// height follows the page's line height, and the circles would not line up.
const TW_LABEL = {
  row: 'flex items-center gap-2',
  column: 'flex flex-col items-center gap-1',
  label: 'text-sm font-medium text-fg',
  circle:
    'inline-flex items-center justify-center size-10 rounded-full bg-muted text-fg text-xs font-semibold',
};

const checkLabels = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const labels = canvasElement.querySelectorAll('[data-part="label"]');
  expect(labels).toHaveLength(7);
  expect(labels[0].textContent).toBe('Ada Lovelace');
  // The circle is decorative once its name is rendered beside it.
  const circle = canvasElement.querySelector(
    '[data-part="wrapper"] > [data-empty-tortilla-component-name="avatar"]',
  )!;
  expect(circle).toHaveAttribute('aria-hidden', 'true');
  // Placement drives DOM order: label first above/before, last below/after.
  const wrappers = canvasElement.querySelectorAll('[data-part="wrapper"]');
  expect(wrappers[1].children[0].getAttribute('data-part')).toBe('label'); // top
  // The avatar's own root carries no `data-part`; it is identified by component name.
  expect(wrappers[2].children[0].getAttribute('data-empty-tortilla-component-name')).toBe('avatar'); // bottom
  expect(wrappers[3].children[0].getAttribute('data-part')).toBe('label'); // left
  expect(wrappers[4].children[0].getAttribute('data-empty-tortilla-component-name')).toBe('avatar'); // right
  // The prop and the slot replace the name as the label.
  expect(canvas.getByText('Amazing Grace')).toBeInTheDocument();
  expect(canvas.getByText('Mother of the Internet')).toBeInTheDocument();
  // The slotted label did not end up as the circle's fallback content.
  expect(canvas.getByText('RP')).toBeInTheDocument();
};

export const WithLabel: Story = {
  name: 'Tailwind — With label',
  parameters: { tailwind: true },
  args: {
    name: 'Ada Lovelace',
    labelPlacement: 'right',
    wrapperClass: TW_LABEL.row,
    labelClass: TW_LABEL.label,
    outerClass: TW_LABEL.circle,
  },
  render: (args) => html`
    <div class="flex flex-col gap-6">
      <div class="flex flex-wrap items-center gap-8">${renderAvatar(args)}</div>
      <div class="flex flex-wrap items-center gap-8">
        ${LABEL_PLACEMENTS.map(
          (placement) => html`
            <empty-tortilla-avatar
              .live=${args.live ?? 'polite'}
              name="Grace Hopper"
              label-placement=${placement}
              wrapper-class=${placement === 'top' || placement === 'bottom'
                ? TW_LABEL.column
                : TW_LABEL.row}
              label-class=${TW_LABEL.label}
              outer-class=${TW_LABEL.circle}
            ></empty-tortilla-avatar>
          `,
        )}
      </div>
      <div class="flex flex-wrap items-center gap-8">
        <empty-tortilla-avatar
          .live=${args.live ?? 'polite'}
          name="Grace Hopper"
          label="Amazing Grace"
          label-placement="right"
          wrapper-class=${TW_LABEL.row}
          label-class=${TW_LABEL.label}
          outer-class=${TW_LABEL.circle}
        ></empty-tortilla-avatar>
        <empty-tortilla-avatar
          .live=${args.live ?? 'polite'}
          name="Radia Perlman"
          label-placement="left"
          wrapper-class=${TW_LABEL.row}
          label-class=${TW_LABEL.label}
          outer-class=${TW_LABEL.circle}
        >
          <span slot="label">Mother of the Internet</span>
        </empty-tortilla-avatar>
      </div>
    </div>
  `,
  play: inTestRunner(checkLabels),
};

export const CSSWithLabel: Story = {
  name: 'CSS — With label',
  parameters: { tailwind: false },
  args: { name: 'Ada Lovelace', labelPlacement: 'right' },
  render: (args) => html`
    <style>
      .css-label-demo {
        display: flex;
        flex-direction: column;
        gap: 24px;
      }
      .css-label-demo .row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 32px;
      }
      /* A flex box, not an inline one: inline, the wrapper would sit on a text line whose
         height follows the page's line height, and the circles would not line up. */
      .css-label-demo [data-part='wrapper'] {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .css-label-demo [data-part='wrapper'][data-placement='top'],
      .css-label-demo [data-part='wrapper'][data-placement='bottom'] {
        flex-direction: column;
        gap: 4px;
      }
      /* The circle is one level deeper than usual here — it sits inside the
         label wrapper, so this is a direct child of that rather than of the host. */
      .css-label-demo [data-part='wrapper'] > [data-empty-tortilla-component-name='avatar'] {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        box-sizing: border-box;
        width: 40px;
        height: 40px;
        border-radius: 9999px;
        background: var(--demo-muted);
        color: var(--demo-fg);
        font-size: 12px;
        line-height: 16px;
        font-weight: 600;
      }
      .css-label-demo [data-part='label'] {
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        color: var(--demo-fg);
      }
    </style>
    <div class="css-label-demo">
      <div class="row">${renderAvatar(args)}</div>
      <div class="row">
        ${LABEL_PLACEMENTS.map(
          (placement) => html`
            <empty-tortilla-avatar
              .live=${args.live ?? 'polite'}
              name="Grace Hopper"
              label-placement=${placement}
            ></empty-tortilla-avatar>
          `,
        )}
      </div>
      <div class="row">
        <empty-tortilla-avatar
          .live=${args.live ?? 'polite'}
          name="Grace Hopper"
          label="Amazing Grace"
          label-placement="right"
        ></empty-tortilla-avatar>
        <empty-tortilla-avatar
          .live=${args.live ?? 'polite'}
          name="Radia Perlman"
          label-placement="left"
        >
          <span slot="label">Mother of the Internet</span>
        </empty-tortilla-avatar>
      </div>
    </div>
  `,
  play: inTestRunner(checkLabels),
};

// ── Tailwind styled ────────────────────────────────────────────────────────
// Gallery story: 3 instances for comparison. The first is bound to args so
// Controls has a real effect; the other two stay fixed as visual context.

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    name: 'Ada Lovelace',
    outerClass:
      'inline-flex items-center justify-center w-10 h-10 overflow-hidden rounded-full bg-muted text-fg font-semibold text-sm [&_[data-part=image]]:size-full [&_[data-part=image]]:object-cover',
    fallbackClass: 'leading-none',
  },
  render: (args) => html`
    <div class="flex items-center gap-3">
      <empty-tortilla-avatar
        .live=${args.live ?? 'polite'}
        .name=${args.name ?? 'Ada Lovelace'}
        .alt=${args.alt}
        .src=${args.src}
        .initialsMax=${args.initialsMax}
        .showSkeleton=${args.showSkeleton}
        .labelPlacement=${args.labelPlacement}
        .label=${args.label}
        .wrapperClass=${args.wrapperClass}
        .labelClass=${args.labelClass}
        .outerClass=${args.outerClass ??
        'inline-flex items-center justify-center w-10 h-10 overflow-hidden rounded-full bg-muted text-fg font-semibold text-sm [&_[data-part=image]]:size-full [&_[data-part=image]]:object-cover'}
        .imageClass=${args.imageClass}
        .fallbackClass=${args.fallbackClass ?? 'leading-none'}
        .skeletonClass=${args.skeletonClass}
      ></empty-tortilla-avatar>
      <empty-tortilla-avatar
        .live=${args.live ?? 'polite'}
        name="Grace Hopper"
        outer-class="inline-flex items-center justify-center w-10 h-10 overflow-hidden rounded-full bg-accent-soft text-accent-fg font-semibold text-sm [&_[data-part=image]]:size-full [&_[data-part=image]]:object-cover"
        fallback-class="leading-none"
      ></empty-tortilla-avatar>
      <empty-tortilla-avatar
        .live=${args.live ?? 'polite'}
        name="Linus Torvalds"
        outer-class="inline-flex items-center justify-center w-10 h-10 overflow-hidden rounded-full bg-success-soft text-success-fg font-semibold text-sm [&_[data-part=image]]:size-full [&_[data-part=image]]:object-cover"
        fallback-class="leading-none"
      ></empty-tortilla-avatar>
    </div>
  `,
};

// ── CSS styled ─────────────────────────────────────────────────────────────
// Gallery story: 3 instances for comparison — same first-instance-bound
// pattern as TailwindStyled above.

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  args: { name: 'Ada Lovelace' },
  render: (args) => html`
    <style>
      .css-avatar-demo {
        display: flex;
        gap: 12px;
        align-items: center;
      }
      /* Direct-child, not descendant — the box belongs on the avatar's own outer
         element, never on the empty-tortilla-image nested one level deeper inside
         it. The neutral fill is the default face. */
      .css-avatar-demo > empty-tortilla-avatar > [data-empty-tortilla-component-name='avatar'] {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        box-sizing: border-box;
        width: 40px;
        height: 40px;
        border-radius: 9999px;
        overflow: hidden;
        background: var(--demo-muted);
        color: var(--demo-fg);
        font-size: 14px;
        font-weight: 600;
        line-height: 1;
      }
      /* Tints, passed in as the avatar's outerClass: the same circle on the accent
         and on the success tint. The component-name qualifier lifts these over the
         rule above, which would otherwise win on specificity. */
      .css-avatar-demo [data-empty-tortilla-component-name='avatar'].css-avatar--accent {
        background: var(--demo-accent-soft);
        color: var(--demo-accent-fg);
      }
      .css-avatar-demo [data-empty-tortilla-component-name='avatar'].css-avatar--success {
        background: var(--demo-success-soft);
        color: var(--demo-success-fg);
      }
      .css-avatar-demo [data-part='image'] {
        width: 100%;
        height: 100%;
        object-fit: cover;
      }
    </style>
    <div class="css-avatar-demo">
      <empty-tortilla-avatar
        .live=${args.live ?? 'polite'}
        .name=${args.name ?? 'Ada Lovelace'}
        .alt=${args.alt}
        .src=${args.src}
        .initialsMax=${args.initialsMax}
        .showSkeleton=${args.showSkeleton}
        .labelPlacement=${args.labelPlacement}
        .label=${args.label}
        .wrapperClass=${args.wrapperClass}
        .labelClass=${args.labelClass}
        .outerClass=${args.outerClass}
        .imageClass=${args.imageClass}
        .fallbackClass=${args.fallbackClass}
        .skeletonClass=${args.skeletonClass}
      ></empty-tortilla-avatar>
      <empty-tortilla-avatar
        .live=${args.live ?? 'polite'}
        name="Grace Hopper"
        outer-class="css-avatar--accent"
      ></empty-tortilla-avatar>
      <empty-tortilla-avatar
        .live=${args.live ?? 'polite'}
        name="Linus Torvalds"
        outer-class="css-avatar--success"
      ></empty-tortilla-avatar>
    </div>
  `,
};

// ── Image, fallback and loading (Tailwind / CSS pair) ──────────────────────
// The three faces an avatar with a `src` moves through, side by side: the photo once it
// has loaded (bound to args), the initials when it fails, and the skeleton while it is
// still in flight. The photo is an inline SVG so it renders the same offline and in CI;
// the loading face reuses the 5000×5000 source above so it stays in flight long enough
// to see. Image and skeleton are laid over the circle absolutely, so neither the nested
// image's own wrapper nor the skeleton's wrapper has to be sized.

// demo-theme-raw-start: the picture stands in for a photograph, the same in both themes
const PORTRAIT_SVG =
  'data:image/svg+xml;charset=utf-8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96">' +
      '<rect width="96" height="96" fill="#fcd34d"/>' +
      '<circle cx="48" cy="38" r="17" fill="#92400e"/>' +
      '<path d="M14 96c3-20 17-30 34-30s31 10 34 30z" fill="#92400e"/></svg>',
  );
// demo-theme-raw-end

// A real 404 for a person; under the test runner a `data:` URI that fails at once.
const BROKEN_SRC = brokenSrc('/definitely-not-here.png');

const TW_IMG = {
  outer:
    'relative inline-flex items-center justify-center size-10 overflow-hidden rounded-full bg-muted text-fg font-semibold text-sm',
  image: 'absolute inset-0 size-full object-cover',
  fallback: 'leading-none',
  skeleton: 'absolute inset-0 rounded-full bg-emphasis motion-safe:animate-pulse',
};

const checkImageFaces = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const circles = () =>
    canvasElement.querySelectorAll<HTMLElement>(
      'empty-tortilla-avatar > [data-empty-tortilla-component-name="avatar"]',
    );
  await waitFor(() => expect(circles()[0].dataset.state).toBe('loaded'));
  await waitFor(() => expect(circles()[1].dataset.state).toBe('error'));
  expect(within(circles()[1]).getByText('GH')).toBeInTheDocument();
  expect(circles()[2].querySelector('[data-part="skeleton"]')).not.toBeNull();
};

export const TailwindImage: Story = {
  name: 'Tailwind — Image',
  parameters: { tailwind: true },
  args: {
    src: PORTRAIT_SVG,
    alt: 'Ada Lovelace',
    name: 'Ada Lovelace',
    outerClass: TW_IMG.outer,
    imageClass: TW_IMG.image,
    fallbackClass: TW_IMG.fallback,
    skeletonClass: TW_IMG.skeleton,
  },
  render: (args) => html`
    <div class="flex items-center gap-3">
      ${renderAvatar({
        ...args,
        outerClass: args.outerClass ?? TW_IMG.outer,
        imageClass: args.imageClass ?? TW_IMG.image,
        fallbackClass: args.fallbackClass ?? TW_IMG.fallback,
        skeletonClass: args.skeletonClass ?? TW_IMG.skeleton,
      })}
      <empty-tortilla-avatar
        .live=${args.live ?? 'polite'}
        name="Grace Hopper"
        src=${BROKEN_SRC}
        outer-class=${TW_IMG.outer}
        image-class=${TW_IMG.image}
        fallback-class=${TW_IMG.fallback}
      ></empty-tortilla-avatar>
      <empty-tortilla-avatar
        .live=${args.live ?? 'polite'}
        name="Linus Torvalds"
        src=${freshLoadingSrc()}
        show-skeleton
        outer-class=${TW_IMG.outer}
        image-class=${TW_IMG.image}
        fallback-class=${TW_IMG.fallback}
        skeleton-class=${TW_IMG.skeleton}
      ></empty-tortilla-avatar>
    </div>
  `,
  play: inTestRunner(checkImageFaces),
};

export const CSSImage: Story = {
  name: 'CSS — Image',
  parameters: { tailwind: false },
  args: { src: PORTRAIT_SVG, alt: 'Ada Lovelace', name: 'Ada Lovelace' },
  render: (args) => html`
    <style>
      .css-avatar-img {
        display: flex;
        gap: 12px;
        align-items: center;
      }
      .css-avatar-img > empty-tortilla-avatar > [data-empty-tortilla-component-name='avatar'] {
        position: relative;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        box-sizing: border-box;
        width: 40px;
        height: 40px;
        border-radius: 9999px;
        overflow: hidden;
        background: var(--demo-muted);
        color: var(--demo-fg);
        font-size: 14px;
        font-weight: 600;
        line-height: 1;
      }
      /* Laid over the circle, so the nested image's own wrapper needs no size. */
      .css-avatar-img [data-part='image'] {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        object-fit: cover;
      }
      /* The skeleton's own element, one level inside its part: a stronger fill than the
         circle under it, pulsing only for a reader who has not asked for reduced motion. */
      .css-avatar-img [data-part='skeleton'] [data-empty-tortilla-component-name='skeleton'] {
        position: absolute;
        inset: 0;
        border-radius: 9999px;
        background: var(--demo-emphasis);
      }
      @media (prefers-reduced-motion: no-preference) {
        .css-avatar-img
          [data-part='skeleton']
          [data-empty-tortilla-component-name='skeleton']:not([data-no-animation]) {
          animation: css-avatar-img-pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
        }
      }
      @keyframes css-avatar-img-pulse {
        50% {
          opacity: 0.5;
        }
      }
    </style>
    <div class="css-avatar-img">
      ${renderAvatar(args)}
      <empty-tortilla-avatar
        .live=${args.live ?? 'polite'}
        name="Grace Hopper"
        src=${BROKEN_SRC}
      ></empty-tortilla-avatar>
      <empty-tortilla-avatar
        .live=${args.live ?? 'polite'}
        name="Linus Torvalds"
        src=${freshLoadingSrc()}
        show-skeleton
      ></empty-tortilla-avatar>
    </div>
  `,
  play: inTestRunner(checkImageFaces),
};
