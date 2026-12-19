import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { expect, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

// Placeholder fills, one per slide, from the demo theme: the slide's text (the page colour)
// is readable on each of them in both themes.
const SLIDE_COLORS = [
  'var(--demo-muted)',
  'var(--demo-info-soft)',
  'var(--demo-success-soft)',
  'var(--demo-warning-soft)',
  'var(--demo-danger-soft)',
];
const SLIDE_LABELS = ['First', 'Second', 'Third', 'Fourth', 'Fifth'];

/** A placeholder fill and a centred label for slide `i`: every story's slides but the Default's. */
const paintSlide = (i: number) =>
  `min-height:120px;background:${SLIDE_COLORS[i % SLIDE_COLORS.length]};display:flex;align-items:center;justify-content:center;font-size:1.25rem;line-height:1.75rem;font-weight:600;`;

function buildCarousel(
  count: number,
  attrs: Record<string, string | boolean | number> = {},
  slideStyle?: (i: number) => string,
): HTMLElement {
  const wrapper = document.createElement('div');

  const carousel = document.createElement('empty-tortilla-carousel');
  carousel.setAttribute('aria-label', 'Example carousel');

  for (const [key, value] of Object.entries(attrs)) {
    if (value === true) {
      carousel.setAttribute(key, '');
    } else if (value !== false && value !== undefined) {
      carousel.setAttribute(key, String(value));
    }
  }

  for (let i = 0; i < count; i++) {
    const slide = document.createElement('empty-tortilla-carousel-slide');
    const inner = document.createElement('div');
    if (slideStyle) inner.style.cssText = slideStyle(i);
    inner.textContent = `${SLIDE_LABELS[i % SLIDE_LABELS.length]} slide`;
    slide.appendChild(inner);
    carousel.appendChild(slide);
  }

  wrapper.appendChild(carousel);
  return wrapper;
}

/**
 * The translatable strings (and the `destinationLabels` switch that picks between them), plus
 * the `swipe` switch, as attributes. `buildCarousel` drops `undefined` values, so an untouched
 * control leaves the component's own default in place.
 */
function labelAttrs(args: Record<string, any>): Record<string, string | boolean | undefined> {
  return {
    'previous-slide-label': args.previousSlideLabel,
    'next-slide-label': args.nextSlideLabel,
    'destination-labels': args.destinationLabels,
    'previous-destination-label': args.previousDestinationLabel,
    'next-destination-label': args.nextDestinationLabel,
    'indicators-label': args.indicatorsLabel,
    'viewport-label': args.viewportLabel,
    'viewport-hint': args.viewportHint,
    'aria-labelledby': args.ariaLabelledby || undefined,
    'go-to-slide-label': args.goToSlideLabel,
    'slide-announcement': args.slideAnnouncement,
    'slide-position-label': args.slidePositionLabel,
    'pause-autoplay-label': args.pauseAutoplayLabel,
    'play-autoplay-label': args.playAutoplayLabel,
    'role-description': args.roleDescription,
    'slide-role-description': args.slideRoleDescription,
    swipe: args.swipe === false ? 'false' : undefined,
    locale: args.locale,
    // How urgently a slide change is announced (silent anyway while autoplay rotates).
    live: args.live ?? 'polite',
  };
}

/** The wrapper class `BASE_CSS` is scoped to — on a docs page every story shares one document. */
const BASE_SCOPE = 'carousel-base-demo';

const BASE_CSS = `
  /* Every rule sits under the story's wrapper, so none of it reaches the styled stories on the
     docs page. The root is selected by component-name: each empty-tortilla-carousel-slide child
     has its own data-empty-tortilla-component-name, so a looser selector would style the slides too. */
  .${BASE_SCOPE} [data-empty-tortilla-component-name="carousel"] {
    position: relative;
    width: 100%;
    max-width: 480px;
  }
  .${BASE_SCOPE} [data-part="viewport"] {
    overflow: hidden;
  }
  .${BASE_SCOPE} empty-tortilla-carousel-slide { display: block; }
  .${BASE_SCOPE} empty-tortilla-carousel-slide[aria-hidden="true"] { display: none; }
  .${BASE_SCOPE} [data-part="indicators"] {
    display: flex;
    gap: 6px;
    justify-content: center;
    padding: 8px 0;
  }
  /* A 24 px target (WCAG 2.5.8) around a 10 px dot: the padding is clipped out of the paint. */
  .${BASE_SCOPE} [data-part="indicator"] {
    box-sizing: border-box;
    width: 24px;
    height: 24px;
    border-radius: 50%;
    border: none;
    background-color: var(--demo-line-strong);
    background-clip: content-box;
    cursor: pointer;
    padding: 7px;
  }
  @media (prefers-reduced-motion: no-preference) {
    .${BASE_SCOPE} [data-part="indicator"] { transition: background-color 0.2s, padding 0.2s; }
  }
  /* The active dot is larger as well as darker: the state is not carried by colour alone. */
  .${BASE_SCOPE} [data-part="indicator"][data-state="active"] {
    background-color: var(--demo-fg);
    padding: 5px;
  }
  .${BASE_SCOPE} [data-part="previous-button"],
  .${BASE_SCOPE} [data-part="next-button"],
  .${BASE_SCOPE} [data-part="play-pause-button"] {
    padding: 6px 12px;
    margin: 4px 2px;
    cursor: pointer;
    border: 1px solid var(--demo-line-strong);
    border-radius: var(--demo-radius-sm);
    background: var(--demo-subtle);
  }
  .${BASE_SCOPE} [data-part="previous-button"][aria-disabled="true"],
  .${BASE_SCOPE} [data-part="next-button"][aria-disabled="true"] { opacity: 0.5; cursor: default; }
`;

function injectStyle(css: string): HTMLStyleElement {
  const style = document.createElement('style');
  style.textContent = css;
  return style;
}

const meta: Meta = {
  title: 'Display/Carousel',
  component: 'empty-tortilla-carousel',
  tags: ['autodocs'],
  args: {
    live: 'polite',
    ariaLabel: 'Example carousel',
    autoplay: false,
    autoplayInterval: 4000,
    destinationLabels: false,
    goToSlideLabel: 'Go to slide {index}',
    indicatorClass: '',
    indicatorsClass: '',
    indicatorsLabel: 'Slide indicators',
    ariaLabelledby: '',
    viewportLabel: 'Slides',
    viewportHint: 'Use the arrow keys to change slide',
    loop: true,
    nextButtonClass: '',
    nextDestinationLabel: 'Next slide, {index} of {total}',
    nextSlideLabel: 'Next slide',
    outerClass: '',
    pauseAutoplayLabel: 'Pause autoplay',
    playAutoplayLabel: 'Start autoplay',
    playPauseButtonClass: '',
    previousButtonClass: '',
    previousDestinationLabel: 'Previous slide, {index} of {total}',
    previousSlideLabel: 'Previous slide',
    slideAnnouncement: 'Slide {index} of {total}',
    slidePositionLabel: '{index} of {total}',
    roleDescription: 'carousel',
    slideRoleDescription: 'slide',
    swipe: true,
    viewportClass: '',
  },
  argTypes: {
    live: { control: 'select', options: ['polite', 'assertive', 'off'] },
    locale: { control: 'text' },
    ariaLabel: { control: 'text' },
    loop: { control: 'boolean' },
    autoplay: { control: 'boolean' },
    autoplayInterval: { control: 'number' },
    outerClass: { control: 'text' },
    viewportClass: { control: 'text' },
    previousButtonClass: { control: 'text' },
    nextButtonClass: { control: 'text' },
    indicatorsClass: { control: 'text' },
    indicatorClass: { control: 'text' },
    playPauseButtonClass: { control: 'text' },
    swipe: { control: 'boolean' },
    roleDescription: { control: 'text' },
    slideRoleDescription: { control: 'text' },
    previousSlideLabel: { control: 'text' },
    nextSlideLabel: { control: 'text' },
    destinationLabels: { control: 'boolean' },
    previousDestinationLabel: { control: 'text' },
    nextDestinationLabel: { control: 'text' },
    indicatorsLabel: { control: 'text' },
    ariaLabelledby: { control: 'text' },
    viewportLabel: { control: 'text' },
    viewportHint: { control: 'text' },
    goToSlideLabel: { control: 'text' },
    slideAnnouncement: { control: 'text' },
    slidePositionLabel: { control: 'text' },
    pauseAutoplayLabel: { control: 'text' },
    playAutoplayLabel: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

// ── Default ────────────────────────────────────────────────────────────────

/**
 * Bare by design: no stylesheet and no slide fills, so the three slides stack as plain text
 * above two bare arrow buttons, and the dot buttons, which hold no content, take no space.
 * `aria-hidden` and `inert` on the slides say which one is current; the styled pairs below
 * show one at a time.
 */
export const Default: Story = {
  args: { ariaLabel: 'Example carousel', loop: true, autoplayInterval: 4000 },
  render: (args) =>
    buildCarousel(3, {
      'aria-label': args.ariaLabel ?? 'Example carousel',
      ...labelAttrs(args),
      loop: (args.loop ?? true) ? true : 'false',
      autoplay: Boolean(args.autoplay),
      'autoplay-interval': args.autoplayInterval ?? 4000,
      'outer-class': args.outerClass ?? '',
      'viewport-class': args.viewportClass ?? '',
      'previous-button-class': args.previousButtonClass ?? '',
      'next-button-class': args.nextButtonClass ?? '',
      'indicators-class': args.indicatorsClass ?? '',
      'indicator-class': args.indicatorClass ?? '',
      'play-pause-button-class': args.playPauseButtonClass ?? '',
    }),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getAllByRole('button', { name: /Previous slide/i })).toHaveLength(1);
    expect(canvas.getAllByRole('button', { name: /Next slide/i })).toHaveLength(1);
  }),
};

// ── Loop disabled ──────────────────────────────────────────────────────────

export const LoopDisabled: Story = {
  args: { ariaLabel: 'Example carousel', loop: false },
  render: (args) => {
    const wrapper = document.createElement('div');
    wrapper.className = BASE_SCOPE;
    wrapper.appendChild(injectStyle(BASE_CSS));
    wrapper.appendChild(
      buildCarousel(
        3,
        {
          'aria-label': args.ariaLabel ?? 'Example carousel',
          ...labelAttrs(args),
          loop: (args.loop ?? false) ? true : 'false',
          autoplay: Boolean(args.autoplay),
          'autoplay-interval': args.autoplayInterval,
          'outer-class': args.outerClass ?? '',
          'viewport-class': args.viewportClass ?? '',
          'previous-button-class': args.previousButtonClass ?? '',
          'next-button-class': args.nextButtonClass ?? '',
          'indicators-class': args.indicatorsClass ?? '',
          'indicator-class': args.indicatorClass ?? '',
          'play-pause-button-class': args.playPauseButtonClass ?? '',
        },
        paintSlide,
      ),
    );
    return wrapper;
  },
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const prevBtn = canvas.getByRole('button', { name: /Previous slide/i });
    // aria-disabled rather than disabled, so a focused arrow keeps focus at the end.
    expect(prevBtn).toHaveAttribute('aria-disabled', 'true');
  }),
};

// ── Autoplay ───────────────────────────────────────────────────────────────

/**
 * Turns to the next slide every 2 seconds. Hovering the carousel suspends rotation and moving
 * the pointer away resumes it, so rest the pointer outside the carousel to watch it turn.
 * The Pause button, or keyboard focus inside, stops it until you press Start.
 */
export const Autoplay: Story = {
  args: { ariaLabel: 'Example carousel', autoplay: true, autoplayInterval: 2000 },
  render: (args) => {
    const wrapper = document.createElement('div');
    wrapper.className = BASE_SCOPE;
    wrapper.appendChild(injectStyle(BASE_CSS));
    wrapper.appendChild(
      buildCarousel(
        4,
        {
          'aria-label': args.ariaLabel ?? 'Example carousel',
          ...labelAttrs(args),
          loop: (args.loop ?? true) ? true : 'false',
          autoplay: args.autoplay ?? true,
          'autoplay-interval': args.autoplayInterval ?? 2000,
          'outer-class': args.outerClass ?? '',
          'viewport-class': args.viewportClass ?? '',
          'previous-button-class': args.previousButtonClass ?? '',
          'next-button-class': args.nextButtonClass ?? '',
          'indicators-class': args.indicatorsClass ?? '',
          'indicator-class': args.indicatorClass ?? '',
          'play-pause-button-class': args.playPauseButtonClass ?? '',
        },
        paintSlide,
      ),
    );
    return wrapper;
  },
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getAllByRole('button', { name: /autoplay/i }).length).toBeGreaterThan(0);
  }),
};

// ── Tailwind styled ────────────────────────────────────────────────────────
// The arrows are square 36 px icon buttons holding a chevron (mirrored on a right-to-left
// page, as the default ‹ › glyphs are); the dots end the same row, so every control shares
// one centre line.

/** A chevron for an arrow's slot, drawn by `empty-tortilla-icon` from the bundled Lucide set. */
function chevron(slot: 'previous-button' | 'next-button', className: string): HTMLElement {
  const icon = document.createElement('empty-tortilla-icon');
  icon.setAttribute('slot', slot);
  icon.setAttribute(
    'icon',
    slot === 'previous-button' ? 'lucide:chevron-left' : 'lucide:chevron-right',
  );
  icon.setAttribute('size', '16px');
  if (className) icon.setAttribute('class', className);
  return icon;
}

const TW_ARROW =
  'inline-flex size-9 cursor-pointer items-center justify-center rounded-md border border-line-strong bg-surface text-fg not-aria-disabled:hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-disabled:cursor-not-allowed aria-disabled:opacity-50';

const TW_CAROUSEL = {
  outer: 'relative flex w-full flex-wrap items-center gap-2',
  viewport:
    'w-full overflow-hidden rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
  indicators: 'ms-auto flex gap-1.5',
  // A 24 px target (WCAG 2.5.8) around a 10 px dot: the padding is clipped out of the paint.
  // The active dot is larger as well as accent-coloured: the state is not colour alone.
  indicator:
    'box-border size-6 cursor-pointer rounded-full border-none bg-line-strong bg-clip-content p-[7px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-[state=active]:bg-accent data-[state=active]:p-[5px] motion-safe:transition-[background-color,padding] motion-safe:duration-200',
  playPause:
    'inline-flex h-9 cursor-pointer items-center rounded-md border border-line-strong bg-surface px-3 text-sm font-medium text-fg hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
  chevron: 'flex rtl:-scale-x-100',
};

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    ariaLabel: 'Tailwind carousel',
    outerClass: TW_CAROUSEL.outer,
    viewportClass: TW_CAROUSEL.viewport,
    previousButtonClass: TW_ARROW,
    nextButtonClass: TW_ARROW,
    indicatorsClass: TW_CAROUSEL.indicators,
    indicatorClass: TW_CAROUSEL.indicator,
    playPauseButtonClass: TW_CAROUSEL.playPause,
  },
  render: (args) => {
    const wrapper = document.createElement('div');
    wrapper.setAttribute('class', 'tw-carousel-demo w-full max-w-96');

    const carousel = document.createElement('empty-tortilla-carousel');
    carousel.setAttribute('aria-label', args.ariaLabel ?? 'Tailwind carousel');
    for (const [k, v] of Object.entries(labelAttrs(args)))
      if (v !== undefined && v !== false) carousel.setAttribute(k, v === true ? '' : v);
    if (args.loop === false) carousel.setAttribute('loop', 'false');
    if (args.autoplay) carousel.setAttribute('autoplay', '');
    if (args.autoplayInterval)
      carousel.setAttribute('autoplay-interval', String(args.autoplayInterval));
    carousel.setAttribute('outer-class', args.outerClass ?? TW_CAROUSEL.outer);
    carousel.setAttribute('viewport-class', args.viewportClass ?? TW_CAROUSEL.viewport);
    carousel.setAttribute('previous-button-class', args.previousButtonClass ?? TW_ARROW);
    carousel.setAttribute('next-button-class', args.nextButtonClass ?? TW_ARROW);
    carousel.setAttribute('indicators-class', args.indicatorsClass ?? TW_CAROUSEL.indicators);
    carousel.setAttribute('indicator-class', args.indicatorClass ?? '');
    carousel.setAttribute('play-pause-button-class', args.playPauseButtonClass ?? '');
    carousel.append(
      chevron('previous-button', TW_CAROUSEL.chevron),
      chevron('next-button', TW_CAROUSEL.chevron),
    );

    const colors = ['bg-muted', 'bg-info-soft', 'bg-success-soft'];
    const labels = ['First slide', 'Second slide', 'Third slide'];
    colors.forEach((bg, i) => {
      const slide = document.createElement('empty-tortilla-carousel-slide');
      // Only the active slide is shown: the carousel marks the others aria-hidden.
      slide.setAttribute('class', 'block aria-hidden:hidden');
      slide.setAttribute('outer-class', `${bg} flex min-h-30 items-center rounded-lg`);
      const inner = document.createElement('div');
      inner.setAttribute('class', 'flex w-full items-center justify-center text-xl font-semibold');
      inner.textContent = labels[i];
      slide.appendChild(inner);
      carousel.appendChild(slide);
    });

    wrapper.appendChild(carousel);
    return wrapper;
  },
};

// ── CSS styled ─────────────────────────────────────────────────────────────

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  decorators: [
    (story) => {
      const wrapper = document.createElement('div');
      const style = document.createElement('style');
      style.textContent = `
        .carousel-demo {
          width: 100%;
          max-width: 24rem;
        }
        .carousel-demo [data-empty-tortilla-component-name="carousel"] {
          position: relative;
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 8px;
          width: 100%;
        }
        .carousel-demo [data-part="viewport"] {
          width: 100%;
          overflow: hidden;
          border-radius: var(--demo-radius-lg);
        }
        .carousel-demo empty-tortilla-carousel-slide { display: block; }
        .carousel-demo empty-tortilla-carousel-slide[aria-hidden="true"] { display: none; }
        .carousel-demo [data-part="previous-button"],
        .carousel-demo [data-part="next-button"],
        .carousel-demo [data-part="play-pause-button"] {
          display: inline-flex;
          align-items: center;
          box-sizing: border-box;
          height: 36px;
          margin: 0;
          padding: 0 12px;
          border: 1px solid var(--demo-line-strong);
          border-radius: var(--demo-radius);
          background: var(--demo-surface);
          color: var(--demo-fg);
          font: inherit;
          font-size: 14px;
          font-weight: 500;
          line-height: 20px;
          cursor: pointer;
        }
        /* The arrows are square icon buttons, the chevron centred. */
        .carousel-demo [data-part="previous-button"],
        .carousel-demo [data-part="next-button"] {
          justify-content: center;
          width: 36px;
          padding: 0;
        }
        .carousel-demo [data-part="previous-button"]:not([aria-disabled="true"]):hover,
        .carousel-demo [data-part="next-button"]:not([aria-disabled="true"]):hover,
        .carousel-demo [data-part="play-pause-button"]:hover {
          background: var(--demo-muted);
        }
        .carousel-demo [data-part="previous-button"][aria-disabled="true"],
        .carousel-demo [data-part="next-button"][aria-disabled="true"] {
          opacity: 0.5;
          cursor: not-allowed;
        }
        .carousel-demo empty-tortilla-icon {
          display: flex;
        }
        /* Mirrored on a right-to-left page, as the default ‹ › glyphs are. */
        .carousel-demo empty-tortilla-icon:dir(rtl) {
          transform: scaleX(-1);
        }
        /* The dots end the arrows' row, so every control shares one centre line. */
        .carousel-demo [data-part="indicators"] {
          display: flex;
          gap: 6px;
          margin-inline-start: auto;
        }
        /* A 24 px target (WCAG 2.5.8) around a 10 px dot: the padding is clipped out of the paint. */
        .carousel-demo [data-part="indicator"] {
          box-sizing: border-box;
          width: 24px;
          height: 24px;
          margin: 0;
          padding: 7px;
          border: none;
          border-radius: 50%;
          background-color: var(--demo-line-strong);
          background-clip: content-box;
          cursor: pointer;
        }
        /* The active dot is larger as well as accent-coloured: the state is not colour alone. */
        .carousel-demo [data-part="indicator"][data-state="active"] {
          padding: 5px;
          background-color: var(--demo-accent);
        }
        .carousel-demo [data-part="viewport"]:focus-visible,
        .carousel-demo [data-part="previous-button"]:focus-visible,
        .carousel-demo [data-part="next-button"]:focus-visible,
        .carousel-demo [data-part="play-pause-button"]:focus-visible,
        .carousel-demo [data-part="indicator"]:focus-visible {
          outline: 2px solid var(--demo-ring);
          outline-offset: 2px;
        }
        @media (prefers-reduced-motion: no-preference) {
          .carousel-demo [data-part="indicator"] { transition: background-color 0.2s, padding 0.2s; }
        }
      `;
      wrapper.appendChild(style);
      const inner = document.createElement('div');
      inner.className = 'carousel-demo';
      inner.appendChild(story() as Node);
      wrapper.appendChild(inner);
      return wrapper;
    },
  ],
  render: (args) => {
    const wrapper = buildCarousel(
      3,
      {
        'aria-label': args.ariaLabel ?? 'Example carousel',
        ...labelAttrs(args),
        loop: (args.loop ?? true) ? true : 'false',
        autoplay: Boolean(args.autoplay),
        'autoplay-interval': args.autoplayInterval,
        'outer-class': args.outerClass ?? '',
        'viewport-class': args.viewportClass ?? '',
        'previous-button-class': args.previousButtonClass ?? '',
        'next-button-class': args.nextButtonClass ?? '',
        'indicators-class': args.indicatorsClass ?? '',
        'indicator-class': args.indicatorClass ?? '',
        'play-pause-button-class': args.playPauseButtonClass ?? '',
      },
      paintSlide,
    );
    wrapper
      .querySelector('empty-tortilla-carousel')!
      .append(chevron('previous-button', ''), chevron('next-button', ''));
    return wrapper;
  },
};

// ── Destination labels (Tailwind / CSS pair) ───────────────────────────────
// `destinationLabels`: the arrows are named by where they go — "Previous slide, 3 of 3" on the
// first slide (it loops), "Next slide, 2 of 3" — instead of a bare "Previous/Next slide".

const playDestinationLabels = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  expect(await canvas.findByRole('button', { name: 'Next slide, 2 of 3' })).toBeInTheDocument();
  expect(canvas.getByRole('button', { name: 'Previous slide, 3 of 3' })).toBeInTheDocument();
};

/**
 * Looks the same as Styled: the difference is for screen readers. The arrows are named by
 * where they go ("Next slide, 2 of 3", "Previous slide, 3 of 3") instead of a bare "Next
 * slide".
 */
export const TailwindDestinationLabels: Story = {
  ...TailwindStyled,
  name: 'Tailwind — Destination labels',
  args: { ...TailwindStyled.args, ariaLabel: 'Tailwind carousel', destinationLabels: true },
  render: (args, context) => TailwindStyled.render!(args, context),
  play: inTestRunner(playDestinationLabels),
};

/**
 * Looks the same as Styled: the difference is for screen readers. The arrows are named by
 * where they go ("Next slide, 2 of 3", "Previous slide, 3 of 3") instead of a bare "Next
 * slide".
 */
export const CSSDestinationLabels: Story = {
  ...CSSStyled,
  name: 'CSS — Destination labels',
  parameters: { tailwind: false },
  args: { destinationLabels: true },
  render: (args, context) => CSSStyled.render!(args, context),
  play: inTestRunner(playDestinationLabels),
};

// ── Autoplay (Tailwind / CSS pair) ─────────────────────────────────────────
// `autoplay` adds a play/pause button (WCAG 2.2.2: moving content can be paused) and the carousel
// stops on hover and keyboard focus. The button's slot holds a play and a pause icon with a short
// word; the button's own data-state ("playing" / "paused") picks which one shows, so the slot
// content never changes. Under prefers-reduced-motion the carousel starts paused and the button
// offers "Play".

// The two halves of the slot: an icon (stroked and filled in currentColor) and the visible word,
// which is also the start of the button's accessible name ("Pause autoplay"), as WCAG 2.5.3 asks.
const PLAY_PAUSE_HALVES = {
  playIcon: {
    icon: 'play',
    word: 'Play',
    svg: '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="currentColor" stroke="currentColor" stroke-linejoin="round"><path d="M5 3.5v9l7-4.5z"/></svg>',
  },
  pauseIcon: {
    icon: 'pause',
    word: 'Pause',
    svg: '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 3.5v9M11 3.5v9"/></svg>',
  },
} as const;

/** The play-pause slot: both states, each an icon and a word; CSS shows the one that applies. */
function playPauseSlot(classes: {
  root: string;
  playIcon: string;
  pauseIcon: string;
}): HTMLElement {
  const root = document.createElement('span');
  root.setAttribute('slot', 'play-pause-button');
  if (classes.root) root.setAttribute('class', classes.root);
  for (const half of ['playIcon', 'pauseIcon'] as const) {
    const { icon, word, svg } = PLAY_PAUSE_HALVES[half];
    const part = document.createElement('span');
    if (classes[half]) part.setAttribute('class', classes[half]);
    part.dataset.icon = icon;
    part.innerHTML = `${svg}<span>${word}</span>`;
    root.appendChild(part);
  }
  return root;
}

const playAutoplay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const toggle = await canvas.findByRole('button', { name: /autoplay/i });
  expect(toggle).toHaveAttribute('data-state');
  expect(toggle.querySelector('[slot="play-pause-button"]')).not.toBeNull();
};

/**
 * Turns every 5 seconds, with a Play/Pause button showing an icon and a word. Hovering the
 * carousel suspends rotation and moving the pointer away resumes it, so rest the pointer
 * outside to watch it turn. Under reduced motion it starts paused.
 */
export const TailwindAutoplay: Story = {
  ...TailwindStyled,
  name: 'Tailwind — Autoplay',
  args: {
    ...TailwindStyled.args,
    ariaLabel: 'Tailwind carousel',
    autoplay: true,
    autoplayInterval: 5000,
  },
  render: (args, context) => {
    const wrapper = TailwindStyled.render!(args, context) as HTMLElement;
    wrapper.querySelector('empty-tortilla-carousel')!.appendChild(
      playPauseSlot({
        root: 'inline-flex items-center',
        // The button's data-state is "playing" while it plays: then the pause half shows.
        playIcon: 'inline-flex items-center gap-1.5 [[data-state=playing]_&]:hidden',
        pauseIcon: 'hidden items-center gap-1.5 [[data-state=playing]_&]:inline-flex',
      }),
    );
    return wrapper;
  },
  play: inTestRunner(playAutoplay),
};

/**
 * Turns every 5 seconds, with a Play/Pause button showing an icon and a word. Hovering the
 * carousel suspends rotation and moving the pointer away resumes it, so rest the pointer
 * outside to watch it turn. Under reduced motion it starts paused.
 */
export const CSSAutoplay: Story = {
  ...CSSStyled,
  name: 'CSS — Autoplay',
  parameters: { tailwind: false },
  args: { autoplay: true, autoplayInterval: 5000 },
  render: (args, context) => {
    const wrapper = CSSStyled.render!(args, context) as HTMLElement;
    const style = document.createElement('style');
    style.textContent = `
      .carousel-demo [slot="play-pause-button"],
      .carousel-demo [data-icon] {
        display: inline-flex;
        align-items: center;
        gap: 6px;
      }
      /* The button's data-state is "playing" while it plays: then the pause half shows. */
      .carousel-demo [data-part="play-pause-button"][data-state="playing"] [data-icon="play"],
      .carousel-demo [data-part="play-pause-button"][data-state="paused"] [data-icon="pause"] {
        display: none;
      }
    `;
    wrapper.prepend(style);
    wrapper
      .querySelector('empty-tortilla-carousel')!
      .appendChild(playPauseSlot({ root: '', playIcon: '', pauseIcon: '' }));
    return wrapper;
  },
  play: inTestRunner(playAutoplay),
};
