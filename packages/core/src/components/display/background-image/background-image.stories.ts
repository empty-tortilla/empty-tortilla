import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing } from 'lit';
import { expect, fn, waitFor } from 'storybook/test';
import { brokenSrc, inTestRunner, loadingSrc, themeColor } from '../../../story-utils';

/** Inline SVG rather than a remote photo, so the stories load identically offline and in CI. */
const svg = (body: string) =>
  'data:image/svg+xml;charset=utf-8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360">${body}</svg>`,
  );

// demo-theme-raw-start: the pictures stand in for photographs, the same picture in both themes
const VINEYARD = svg(
  `<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
     <stop offset="0" stop-color="#fca5a5"/><stop offset="0.55" stop-color="#f59e0b"/>
     <stop offset="1" stop-color="#166534"/></linearGradient></defs>
   <rect width="640" height="360" fill="url(#g)"/>
   <circle cx="500" cy="90" r="46" fill="#fef3c7" opacity="0.9"/>
   <path d="M0 300 L120 250 L240 290 L380 235 L520 285 L640 245 L640 360 L0 360Z" fill="#14532d"/>`,
);

const PATTERN = svg(
  `<rect width="640" height="360" fill="#312e81"/>
   <g fill="#3730a3"><circle cx="80" cy="80" r="30"/><circle cx="320" cy="180" r="48"/>
   <circle cx="540" cy="280" r="36"/></g>`,
);
// demo-theme-raw-end

// Text over a photograph is tied to the picture, not to the page: it sits on the theme's scrim
// in the on-media colour, both the same in light and dark on purpose, the way a hero banner's
// caption does. Two scrim layers stack to darken the foot of the picture under the text.
const SCRIM = 'linear-gradient(transparent, var(--demo-scrim)), var(--demo-scrim)';
const FLAT_SCRIM = 'var(--demo-scrim)';
const HERO_SCRIM =
  'linear-gradient(transparent 10%, var(--demo-scrim)), linear-gradient(transparent 25%, var(--demo-scrim))';
const ON_PHOTO = 'var(--demo-on-media)';

// A genuinely large source so the loading state lasts long enough to see. Lorem Picsum has no
// parameter to throttle delivery, so requesting a bigger file is the only lever. The
// cache-busting query is computed on every render, so each visit fetches afresh and the
// loading state shows again instead of the browser's cached copy. Under the test runner
// `loadingSrc` swaps in a request that never completes, so the plays assert a loading state
// that cannot end early on a fast line.
const LOADING_BASE_SRC = 'https://picsum.photos/seed/empty-tortilla-background-image/5000/5000';
let loadingRenders = 0;
const freshLoadingSrc = (base: string = LOADING_BASE_SRC) =>
  loadingSrc(`${base}${base.includes('?') ? '&' : '?'}random=${Date.now()}-${++loadingRenders}`);

/** A real 404 for a person; under the test runner a `data:` URI that fails at once. */
const BROKEN_SRC = brokenSrc('/definitely-not-here.jpg');

const meta: Meta = {
  title: 'Display/Background Image',
  component: 'empty-tortilla-background-image',
  tags: ['autodocs'],
  args: {
    live: 'polite',
    loading: 'eager',
    minHeight: '240px',
    position: 'center',
    repeat: 'no-repeat',
    showSkeleton: false,
    size: 'cover',
    skeletonVariant: 'rect',
    src: VINEYARD,
    onEmptyTortillaBackgroundImageLoad: fn(),
    onEmptyTortillaBackgroundImageError: fn(),
  },
  argTypes: {
    live: { control: 'select', options: ['polite', 'assertive', 'off'] },
    src: { control: 'text' },
    fallbackSrc: { control: 'text' },
    alt: { control: 'text' },
    size: { control: 'text' },
    position: { control: 'text' },
    repeat: { control: 'text' },
    minHeight: { control: 'text' },
    overlay: { control: 'text' },
    loading: { control: 'inline-radio', options: ['eager', 'lazy'] },
    outerClass: { control: 'text' },
    imageClass: { control: 'text' },
    overlayClass: { control: 'text' },
    contentClass: { control: 'text' },
    skeletonClass: { control: 'text' },
    showSkeleton: { control: 'boolean' },
    skeletonVariant: { control: 'inline-radio', options: ['text', 'circle', 'rect'] },
  },
};
export default meta;
type Story = StoryObj;

const CAPTION = html`
  <div style="padding:28px;font-family:ui-sans-serif,system-ui,sans-serif;color:${ON_PHOTO}">
    <p
      style="margin:0 0 6px;font-size:11px;font-weight:600;letter-spacing:.06em;text-transform:uppercase"
    >
      Field notes
    </p>
    <h3 style="margin:0 0 6px;font-size:20px">Harvest</h3>
    <p style="margin:0;font-size:13px;max-width:38ch">
      Picked over four days, a fortnight earlier than last year.
    </p>
  </div>
`;

/** The same caption with nothing on it, for the Default. */
const BARE_CAPTION = html`
  <p>Field notes</p>
  <h3>Harvest</h3>
  <p>Picked over four days, a fortnight earlier than last year.</p>
`;

/**
 * Every prop bound through args so any story's Controls panel works.
 * `hostStyle` is the frame the non-Default stories give the card (see `framed`).
 */
const render = (
  args: Record<string, any>,
  content: unknown = BARE_CAPTION,
  hostStyle?: string,
) => html`
  <empty-tortilla-background-image
    .live=${args.live ?? 'polite'}
    .src=${args.src ?? VINEYARD}
    .fallbackSrc=${args.fallbackSrc}
    .alt=${args.alt}
    .size=${args.size ?? 'cover'}
    .position=${args.position ?? 'center'}
    .repeat=${args.repeat ?? 'no-repeat'}
    .minHeight=${args.minHeight ?? '240px'}
    .overlay=${args.overlay}
    .loading=${args.loading ?? 'eager'}
    .showSkeleton=${args.showSkeleton ?? false}
    .skeletonVariant=${args.skeletonVariant ?? 'rect'}
    .outerClass=${args.outerClass}
    .imageClass=${args.imageClass}
    .overlayClass=${args.overlayClass}
    .contentClass=${args.contentClass}
    .skeletonClass=${args.skeletonClass}
    @emptyTortillaBackgroundImageLoad=${args.onEmptyTortillaBackgroundImageLoad}
    @emptyTortillaBackgroundImageError=${args.onEmptyTortillaBackgroundImageError}
    style=${hostStyle || nothing}
  >
    ${content}
  </empty-tortilla-background-image>
`;

/** The card at a readable width, with the caption on the photo: every story but the Default. */
const framed = (args: Record<string, any>, content: unknown = CAPTION) =>
  render(args, content, 'max-width:520px');

const layer = (el: HTMLElement) => el.querySelector<HTMLElement>('[data-part="image"]')!;

/**
 * Bare by design: the photo as a background layer with the caption as plain text over it, no
 * scrim, no frame and no styles. The pairs below show the hero card it becomes.
 */
export const Default: Story = {
  render: (args) => render(args),
  play: inTestRunner(async ({ canvasElement, args }) => {
    await waitFor(() => expect(layer(canvasElement).dataset.state).toBe('loaded'));
    expect(args.onEmptyTortillaBackgroundImageLoad).toHaveBeenCalled();
    expect(getComputedStyle(layer(canvasElement)).backgroundImage).toContain('data:image/svg+xml');
  }),
};

/**
 * The state a plain CSS background cannot give you. Until the image resolves the layer paints
 * nothing, so a skeleton or colour can hold the space instead of a half-decoded picture
 * appearing behind the text.
 *
 * This one loads a real 5000×5000 photo over the network, fetched afresh on each visit, so the
 * loading state is on screen long enough to watch rather than being a frame you have to take
 * on trust.
 */
export const LoadingSkeleton: Story = {
  name: 'Loading — Skeleton',
  args: {
    src: LOADING_BASE_SRC,
    showSkeleton: true,
    skeletonVariant: 'rect',
    minHeight: '260px',
    overlay: SCRIM,
  },
  render: (args) => html`
    <style>
      /* The skeleton wrapper is already inset:0; this styles the skeleton's own element,
         one level deeper: a muted fill with a slightly stronger band across it. The band
         only moves for a reader who has not asked for reduced motion. */
      empty-tortilla-background-image
        [data-part='skeleton']
        [data-empty-tortilla-component-name='skeleton'] {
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
        empty-tortilla-background-image
          [data-part='skeleton']
          [data-empty-tortilla-component-name='skeleton']:not([data-no-animation]) {
          animation: bg-skel-shimmer 1.5s ease-in-out infinite;
        }
      }
      @keyframes bg-skel-shimmer {
        0% {
          background-position: 200% 0;
        }
        100% {
          background-position: -200% 0;
        }
      }
    </style>
    ${framed({ ...args, src: freshLoadingSrc(args.src ?? LOADING_BASE_SRC) })}
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    // Asserted on the loading state, not the loaded one: this story exists to show the
    // skeleton, and waiting for a 5000×5000 download would make the test slow and
    // network-dependent for no gain. The loaded path is covered by Default and by the e2e.
    await waitFor(() =>
      expect(canvasElement.querySelector('[data-part="skeleton"]')).not.toBeNull(),
    );
    expect(layer(canvasElement).dataset.state).toBe('loading');
    // The skeleton speaks for the layer while it is in flight.
    expect(canvasElement.querySelector('[data-part="skeleton"] [role="status"]')).not.toBeNull();
  }),
};

/**
 * The same state hook without a skeleton — a flat colour while the large photo is in flight,
 * then a fade once it has arrived, driven by `data-state`. The photo is fetched afresh on each
 * visit, so the fade shows every time. The caption keeps the default scrim under it, so it
 * stays legible once the picture is in.
 */
export const LoadingFade: Story = {
  name: 'Loading — fade in',
  args: { imageClass: 'bg-fade', src: LOADING_BASE_SRC },
  render: (args) => html`
    <style>
      @media (prefers-reduced-motion: no-preference) {
        .bg-fade {
          transition: opacity 0.4s ease;
        }
      }
      .bg-fade[data-state='loading'] {
        opacity: 0;
        background-color: var(--demo-muted);
      }
      .bg-fade[data-state='loaded'] {
        opacity: 1;
      }
    </style>
    ${framed({
      ...args,
      src: freshLoadingSrc(args.src ?? LOADING_BASE_SRC),
      overlay: args.overlay ?? SCRIM,
    })}
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    // Under the test runner the photo never arrives, so this asserts the "before" half of
    // the fade: the layer is loading, transparent, on its flat colour. The loaded path is
    // covered by Default.
    await waitFor(() => expect(layer(canvasElement).dataset.state).toBe('loading'));
    await waitFor(() => expect(getComputedStyle(layer(canvasElement)).opacity).toBe('0'), {
      timeout: 3000,
    });
  }),
};

export const FallbackOnError: Story = {
  name: 'Falls back on error',
  args: { src: BROKEN_SRC, fallbackSrc: PATTERN },
  render: (args) => framed(args),
  play: inTestRunner(async ({ canvasElement, args }) => {
    await waitFor(() => expect(layer(canvasElement).dataset.state).toBe('loaded'));
    // The failure is reported even though the component recovered — a silent swap would hide a
    // broken asset from whoever needs to fix it.
    expect(args.onEmptyTortillaBackgroundImageError).toHaveBeenCalled();
    expect(getComputedStyle(layer(canvasElement)).backgroundImage).toContain('circle');
  }),
};

export const ErrorState: Story = {
  name: 'Error state, no fallback',
  args: { src: BROKEN_SRC },
  render: (args) => html`
    <style>
      [data-part='image'][data-state='error'] {
        background-color: var(--demo-subtle);
        box-shadow: inset 0 0 0 1px var(--demo-line);
      }
    </style>
    ${framed(
      args,
      html`<div style="padding:28px;color:var(--demo-fg-muted);font-size:13px">
        Image unavailable
      </div>`,
    )}
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    await waitFor(() => expect(layer(canvasElement).dataset.state).toBe('error'));
    expect(getComputedStyle(layer(canvasElement)).backgroundImage).toBe('none');
  }),
};

/**
 * A background image is not in the accessibility tree, which is right for a decorative one and
 * wrong for a meaningful one. `alt` puts `role="img"` and a label on the *layer* — never on the
 * wrapper, which would make the heading and text inside it presentational.
 */
export const Meaningful: Story = {
  name: 'Meaningful image',
  args: { alt: 'Terraced vineyard at sunrise', overlay: FLAT_SCRIM },
  render: (args) => framed(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const el = layer(canvasElement);
    expect(el.getAttribute('role')).toBe('img');
    expect(el.getAttribute('aria-label')).toBe('Terraced vineyard at sunrise');
    // The heading stays outside the labelled layer, so it is still announced.
    expect(el.querySelector('h3')).toBeNull();
    expect(canvasElement.querySelector('[data-part="content"] h3')).not.toBeNull();
  }),
};

// ── Styled (Tailwind / CSS pair) ───────────────────────────────────────────
// A hero card. The gradient goes through the `overlay` prop rather than a
// background on the content, so it sits between the picture and the text and
// the text stays selectable over it.

// Text over a photograph, on the scrim: the on-media colour, the same in both themes.
const HERO_EYEBROW = 'text-on-media/80';
const HERO_LEDE = 'text-on-media/90';

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    overlay: HERO_SCRIM,
    minHeight: '260px',
    outerClass: 'overflow-hidden rounded-xl shadow-lg',
    contentClass: 'flex h-full min-h-[260px] flex-col justify-end p-7 font-sans text-on-media',
  },
  render: (args) =>
    framed(
      args,
      html`
        <p class="mb-1 text-[11px] font-semibold uppercase tracking-wider ${HERO_EYEBROW}">
          Field notes
        </p>
        <h3 class="mb-1 text-xl font-semibold">Harvest</h3>
        <p class="max-w-[38ch] text-[13px] ${HERO_LEDE}">
          Picked over four days, a fortnight earlier than last year.
        </p>
      `,
    ),
  play: inTestRunner(async ({ canvasElement }) => {
    await waitFor(() => expect(layer(canvasElement).dataset.state).toBe('loaded'));
    const content = canvasElement.querySelector<HTMLElement>('[data-part="content"]')!;
    const image = layer(canvasElement);
    // Content is stacked above both layers by position and DOM order alone, no z-index.
    expect(getComputedStyle(content).position).toBe('relative');
    expect(image.compareDocumentPosition(content) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  }),
};

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  // No Tailwind at all: these rules are the whole design.
  parameters: { tailwind: false },
  args: {
    overlay: HERO_SCRIM,
    minHeight: '260px',
    outerClass: 'bgi-hero',
  },
  render: (args) => html`
    <style>
      .bgi-hero {
        overflow: hidden;
        border-radius: var(--demo-radius-xl);
        box-shadow: var(--demo-shadow-lg);
      }
      .bgi-hero [data-part='content'] {
        display: flex;
        flex-direction: column;
        justify-content: flex-end;
        block-size: 100%;
        min-block-size: 260px;
        box-sizing: border-box;
        padding: 28px;
        /* Text over a photograph, on the scrim: the same in both themes. */
        color: var(--demo-on-media);
        font-family: ui-sans-serif, system-ui, sans-serif;
        line-height: 1.5;
      }
      .bgi-hero .eyebrow {
        margin: 0 0 4px;
        font-size: 11px;
        font-weight: 600;
        letter-spacing: 0.05em;
        text-transform: uppercase;
        color: color-mix(in srgb, var(--demo-on-media) 80%, transparent);
      }
      .bgi-hero h3 {
        margin: 0 0 4px;
        font-size: 20px;
        line-height: 28px;
        font-weight: 600;
      }
      .bgi-hero p.lede {
        margin: 0;
        max-inline-size: 38ch;
        font-size: 13px;
        color: color-mix(in srgb, var(--demo-on-media) 90%, transparent);
      }
    </style>
    ${framed(
      args,
      html`
        <p class="eyebrow">Field notes</p>
        <h3>Harvest</h3>
        <p class="lede">Picked over four days, a fortnight earlier than last year.</p>
      `,
    )}
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    await waitFor(() => expect(layer(canvasElement).dataset.state).toBe('loaded'));
    const content = canvasElement.querySelector<HTMLElement>('[data-part="content"]')!;
    // Content is stacked above both layers by position and DOM order alone, no z-index.
    expect(getComputedStyle(content).position).toBe('relative');
    // The caption colour the rule above sets, read back.
    expect(getComputedStyle(content).color).toBe(themeColor('--demo-on-media'));
  }),
};

// ── Loading and error (Tailwind / CSS pair) ────────────────────────────────
// The same hero card through the two states a plain CSS background cannot show. The first
// card is bound to args and is still in flight: a skeleton holds the space under the
// caption. The second has lost its picture: the root's data-state="error" drops the scrim
// and turns the caption to the page's own colours on a plain well, so the card still reads
// rather than leaving light text on nothing. The well's edge is an inset ring, not a border,
// so nothing moves when a picture fails.

const STATE_CAPTION = (cls: { eyebrow: string; title: string; lede: string }) => html`
  <p class=${cls.eyebrow}>Field notes</p>
  <h3 class=${cls.title}>Harvest</h3>
  <p class=${cls.lede}>Picked over four days, a fortnight earlier than last year.</p>
`;

// Text over a photograph, on the scrim: the on-media colour, the same in both themes.
const TW_STATES = {
  outer:
    'group overflow-hidden rounded-xl shadow-lg data-[state=error]:bg-subtle data-[state=error]:shadow-none data-[state=error]:inset-ring data-[state=error]:inset-ring-line',
  overlay: 'group-data-[state=error]:hidden',
  content:
    'flex h-full min-h-[220px] flex-col justify-end p-7 font-sans text-on-media group-data-[state=error]:text-fg',
  skeleton: 'block size-full bg-muted motion-safe:animate-pulse',
  eyebrow:
    'mb-1 text-[11px] font-semibold uppercase tracking-wider text-on-media/80 group-data-[state=error]:text-fg-muted',
  title: 'mb-1 text-xl font-semibold',
  lede: 'max-w-[38ch] text-[13px] text-on-media/90 group-data-[state=error]:text-fg-muted',
};

const checkStates = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const [loading, failed] = Array.from(
    canvasElement.querySelectorAll<HTMLElement>('[data-part="image"]'),
  );
  expect(loading.dataset.state).toBe('loading');
  expect(canvasElement.querySelector('[data-part="skeleton"]')).not.toBeNull();
  await waitFor(() => expect(failed.dataset.state).toBe('error'));
  // Without its picture the scrim goes, so the caption is not left on a dark band of nothing.
  const scrim = failed.parentElement!.querySelector<HTMLElement>('[data-part="overlay"]')!;
  expect(getComputedStyle(scrim).display).toBe('none');
};

export const TailwindStates: Story = {
  name: 'Tailwind — Loading and error',
  parameters: { tailwind: true },
  args: {
    src: LOADING_BASE_SRC,
    showSkeleton: true,
    overlay: HERO_SCRIM,
    minHeight: '220px',
    outerClass: TW_STATES.outer,
    overlayClass: TW_STATES.overlay,
    contentClass: TW_STATES.content,
    skeletonClass: TW_STATES.skeleton,
  },
  render: (args) => html`
    <div class="flex flex-col gap-4">
      ${framed(
        { ...args, src: freshLoadingSrc(args.src ?? LOADING_BASE_SRC) },
        STATE_CAPTION(TW_STATES),
      )}
      ${framed({ ...args, src: BROKEN_SRC }, STATE_CAPTION(TW_STATES))}
    </div>
  `,
  play: inTestRunner(checkStates),
};

export const CSSStates: Story = {
  name: 'CSS — Loading and error',
  parameters: { tailwind: false },
  args: {
    src: LOADING_BASE_SRC,
    showSkeleton: true,
    overlay: HERO_SCRIM,
    minHeight: '220px',
    outerClass: 'bgi-state',
  },
  render: (args) => html`
    <style>
      .bgi-states {
        display: flex;
        flex-direction: column;
        gap: 16px;
      }
      .bgi-state {
        overflow: hidden;
        box-sizing: border-box;
        border-radius: var(--demo-radius-xl);
        box-shadow: var(--demo-shadow-lg);
      }
      .bgi-state [data-part='content'] {
        display: flex;
        flex-direction: column;
        justify-content: flex-end;
        block-size: 100%;
        min-block-size: 220px;
        box-sizing: border-box;
        padding: 28px;
        /* Text over a photograph, on the scrim: the same in both themes. */
        color: var(--demo-on-media);
        font-family: ui-sans-serif, system-ui, sans-serif;
        line-height: 1.5;
      }
      .bgi-state .eyebrow {
        margin: 0 0 4px;
        font-size: 11px;
        font-weight: 600;
        letter-spacing: 0.05em;
        text-transform: uppercase;
        color: color-mix(in srgb, var(--demo-on-media) 80%, transparent);
      }
      .bgi-state h3 {
        margin: 0 0 4px;
        font-size: 20px;
        line-height: 28px;
        font-weight: 600;
      }
      .bgi-state p.lede {
        margin: 0;
        max-inline-size: 38ch;
        font-size: 13px;
        color: color-mix(in srgb, var(--demo-on-media) 90%, transparent);
      }
      /* In flight: the skeleton's own element, one level inside its part, fills the card. */
      .bgi-state [data-part='skeleton'] [data-empty-tortilla-component-name='skeleton'] {
        display: block;
        inline-size: 100%;
        block-size: 100%;
        background: var(--demo-muted);
      }
      @media (prefers-reduced-motion: no-preference) {
        .bgi-state
          [data-part='skeleton']
          [data-empty-tortilla-component-name='skeleton']:not([data-no-animation]) {
          animation: bgi-state-pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
        }
      }
      @keyframes bgi-state-pulse {
        50% {
          opacity: 0.5;
        }
      }
      /* Lost: no scrim, a plain well with an edge, and the page's own text colours. The edge
         is an inset ring, not a border, so the caption does not move when the picture fails. */
      .bgi-state[data-state='error'] {
        background: var(--demo-subtle);
        box-shadow: inset 0 0 0 1px var(--demo-line);
      }
      .bgi-state[data-state='error'] [data-part='overlay'] {
        display: none;
      }
      .bgi-state[data-state='error'] [data-part='content'] {
        color: var(--demo-fg);
      }
      .bgi-state[data-state='error'] .eyebrow,
      .bgi-state[data-state='error'] p.lede {
        color: var(--demo-fg-muted);
      }
    </style>
    <div class="bgi-states">
      ${framed(
        { ...args, src: freshLoadingSrc(args.src ?? LOADING_BASE_SRC) },
        STATE_CAPTION({ eyebrow: 'eyebrow', title: '', lede: 'lede' }),
      )}
      ${framed(
        { ...args, src: BROKEN_SRC },
        STATE_CAPTION({ eyebrow: 'eyebrow', title: '', lede: 'lede' }),
      )}
    </div>
  `,
  play: inTestRunner(checkStates),
};
