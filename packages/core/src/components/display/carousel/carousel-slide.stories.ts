import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

// The slide on its own panel: the first of three slides is bound to args, the other two are
// fixed context. `active`, `slideIndex`, `slideTotal`, `positionLabel` and `roleDescription` are
// written by the carousel as it moves, so the panel lists them without a control.
const meta: Meta = {
  title: 'Display/CarouselSlide',
  component: 'empty-tortilla-carousel-slide',
  tags: ['autodocs'],
  argTypes: {
    locale: {
      control: false,
      description: 'Written by the parent carousel from its own `locale`.',
    },
    outerClass: { control: 'text' },
    active: { control: false, description: 'Set by the parent carousel, not by Controls.' },
    slideIndex: { control: false, description: 'Set by the parent carousel, not by Controls.' },
    slideTotal: { control: false, description: 'Set by the parent carousel, not by Controls.' },
    positionLabel: {
      control: false,
      description: 'Set by the parent carousel (its `slidePositionLabel`), not by Controls.',
    },
    roleDescription: {
      control: false,
      description: 'Set by the parent carousel (its `slideRoleDescription`), not by Controls.',
    },
  },
};

export default meta;
type Story = StoryObj;

/**
 * Bare by design: three slides in a carousel with no stylesheet, so all three stack in the
 * viewport and only the carousel's `aria-hidden` and `inert` say which one is current. The
 * pairs below show one slide at a time.
 */
export const Default: Story = {
  render: (args) => html`
    <empty-tortilla-carousel aria-label="Example carousel">
      <empty-tortilla-carousel-slide .outerClass=${args.outerClass}>
        <p>First slide</p>
      </empty-tortilla-carousel-slide>
      <empty-tortilla-carousel-slide>
        <p>Second slide</p>
      </empty-tortilla-carousel-slide>
      <empty-tortilla-carousel-slide>
        <p>Third slide</p>
      </empty-tortilla-carousel-slide>
    </empty-tortilla-carousel>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const slide = canvasElement.querySelector(
      '[data-empty-tortilla-component-name="carousel-slide"]',
    )!;
    expect(slide).toHaveAttribute('role', 'group');
    expect(slide).toHaveAttribute('data-state', 'active');
  }),
};

// ── Styled (Tailwind / CSS pair) ────────────────────────────────────────────
// The slide inside a carousel dressed like the carousel's own styled pair. The slide is the
// panel: a tinted, rounded box holding a short feature blurb with a link. Only the active slide
// is shown (the carousel marks the others aria-hidden and inert, so their links leave the Tab
// order too). The first slide is bound to args; the other two are fixed context.

const FEATURES = [
  {
    title: 'Presets',
    text: 'Start from a preset and change only what you need.',
    href: '#presets',
  },
  {
    title: 'Themes',
    text: 'One set of tokens gives every page a light and a dark look.',
    href: '#themes',
  },
  {
    title: 'Shortcuts',
    text: 'Every action has a key, listed on each menu item.',
    href: '#shortcuts',
  },
];

const playStyledSlide = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const slides = canvasElement.querySelectorAll(
    '[data-empty-tortilla-component-name="carousel-slide"]',
  );
  expect(slides).toHaveLength(3);
  expect(slides[0]).toHaveAttribute('data-state', 'active');
  expect(slides[1]).toHaveAttribute('data-state', 'inactive');
  // Only the active slide's link is reachable.
  expect(within(canvasElement).getAllByRole('link')).toHaveLength(1);
};

// Square 36 px icon buttons holding a chevron, as in the carousel's own styled pair. The arrows
// mark an end with aria-disabled (they keep focus), so that is the state the styles read.
const TW_BUTTON =
  'inline-flex size-9 cursor-pointer items-center justify-center rounded-md border border-line-strong bg-surface text-fg not-aria-disabled:hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-disabled:cursor-not-allowed aria-disabled:opacity-50';

/** The arrows' chevrons, mirrored on a right-to-left page as the default glyphs are. */
const chevrons = (className = '') => html`
  <empty-tortilla-icon
    slot="previous-button"
    class=${className}
    icon="lucide:chevron-left"
    size="16px"
  ></empty-tortilla-icon>
  <empty-tortilla-icon
    slot="next-button"
    class=${className}
    icon="lucide:chevron-right"
    size="16px"
  ></empty-tortilla-icon>
`;

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    outerClass:
      'flex min-h-40 flex-col items-start justify-center gap-1 rounded-lg bg-accent-soft p-6',
  },
  render: (args) => html`
    <style>
      /* The indicator dots have no class prop, so even the Tailwind version reaches them with
         data-part selectors, the same rules as the carousel's own styled pair. */
      .tw-slide-demo [data-part='indicator'] {
        box-sizing: border-box;
        width: 24px;
        height: 24px;
        padding: 7px;
        border: none;
        border-radius: 50%;
        background-color: var(--demo-line-strong);
        background-clip: content-box;
        cursor: pointer;
      }
      .tw-slide-demo [data-part='indicator'][data-state='active'] {
        padding: 5px;
        background-color: var(--demo-accent);
      }
      .tw-slide-demo [data-part='indicator']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      @media (prefers-reduced-motion: no-preference) {
        .tw-slide-demo [data-part='indicator'] {
          transition:
            background-color 0.2s,
            padding 0.2s;
        }
      }
    </style>
    <div class="tw-slide-demo w-full max-w-96">
      <empty-tortilla-carousel
        aria-label="Features"
        outer-class="relative flex w-full flex-wrap items-center gap-2"
        viewport-class="w-full overflow-hidden rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        previous-button-class=${TW_BUTTON}
        next-button-class=${TW_BUTTON}
        indicators-class="ms-auto flex gap-1.5"
      >
        ${chevrons('flex rtl:-scale-x-100')}
        ${FEATURES.map(
          (f, i) => html`
            <empty-tortilla-carousel-slide
              class="block aria-hidden:hidden"
              .outerClass=${i === 0
                ? (args.outerClass ??
                  'flex min-h-40 flex-col items-start justify-center gap-1 rounded-lg bg-accent-soft p-6')
                : 'flex min-h-40 flex-col items-start justify-center gap-1 rounded-lg bg-accent-soft p-6'}
            >
              <h3 class="m-0 text-lg font-semibold text-fg">${f.title}</h3>
              <p class="m-0 text-sm text-fg-muted">${f.text}</p>
              <a
                href=${f.href}
                class="mt-2 inline-flex min-h-6 items-center rounded-sm text-sm font-medium text-accent-fg underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >Learn more about ${f.title.toLowerCase()}</a
              >
            </empty-tortilla-carousel-slide>
          `,
        )}
      </empty-tortilla-carousel>
    </div>
  `,
  play: inTestRunner(playStyledSlide),
};

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  render: (args) => html`
    <style>
      .css-slide-demo {
        width: 100%;
        max-width: 24rem;
      }
      .css-slide-demo [data-empty-tortilla-component-name='carousel'] {
        position: relative;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
        width: 100%;
      }
      .css-slide-demo [data-part='viewport'] {
        width: 100%;
        overflow: hidden;
        border-radius: var(--demo-radius-lg);
      }
      .css-slide-demo empty-tortilla-carousel-slide {
        display: block;
      }
      .css-slide-demo empty-tortilla-carousel-slide[aria-hidden='true'] {
        display: none;
      }
      /* The slide itself: the panel. */
      .css-slide-demo [data-empty-tortilla-component-name='carousel-slide'] {
        box-sizing: border-box;
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        justify-content: center;
        gap: 4px;
        min-height: 160px;
        padding: 24px;
        border-radius: var(--demo-radius-lg);
        background: var(--demo-accent-soft);
      }
      .css-slide-demo h3 {
        margin: 0;
        color: var(--demo-fg);
        font-size: 18px;
        font-weight: 600;
        line-height: 28px;
      }
      .css-slide-demo p {
        margin: 0;
        color: var(--demo-fg-muted);
        font-size: 14px;
        line-height: 20px;
      }
      .css-slide-demo a {
        display: inline-flex;
        align-items: center;
        min-height: 24px;
        margin-top: 8px;
        border-radius: var(--demo-radius-sm);
        color: var(--demo-accent-fg);
        font-size: 14px;
        font-weight: 500;
        line-height: 20px;
        text-decoration: underline;
      }
      /* Square 36 px icon buttons, the chevron centred. */
      .css-slide-demo [data-part='previous-button'],
      .css-slide-demo [data-part='next-button'] {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        box-sizing: border-box;
        width: 36px;
        height: 36px;
        margin: 0;
        padding: 0;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
        color: var(--demo-fg);
        cursor: pointer;
      }
      .css-slide-demo [data-part='previous-button']:not([aria-disabled='true']):hover,
      .css-slide-demo [data-part='next-button']:not([aria-disabled='true']):hover {
        background: var(--demo-muted);
      }
      .css-slide-demo [data-part='previous-button'][aria-disabled='true'],
      .css-slide-demo [data-part='next-button'][aria-disabled='true'] {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .css-slide-demo empty-tortilla-icon {
        display: flex;
      }
      .css-slide-demo empty-tortilla-icon:dir(rtl) {
        transform: scaleX(-1);
      }
      /* The dots end the arrows' row, so every control shares one centre line. */
      .css-slide-demo [data-part='indicators'] {
        display: flex;
        gap: 6px;
        margin-inline-start: auto;
      }
      /* A 24 px target (WCAG 2.5.8) around a 10 px dot: the padding is clipped out of the paint. */
      .css-slide-demo [data-part='indicator'] {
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
      .css-slide-demo [data-part='indicator'][data-state='active'] {
        padding: 5px;
        background-color: var(--demo-accent);
      }
      .css-slide-demo [data-part='viewport']:focus-visible,
      .css-slide-demo [data-part='previous-button']:focus-visible,
      .css-slide-demo [data-part='next-button']:focus-visible,
      .css-slide-demo [data-part='indicator']:focus-visible,
      .css-slide-demo a:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      @media (prefers-reduced-motion: no-preference) {
        .css-slide-demo [data-part='indicator'] {
          transition:
            background-color 0.2s,
            padding 0.2s;
        }
      }
    </style>
    <div class="css-slide-demo">
      <empty-tortilla-carousel aria-label="Features">
        ${chevrons()}
        ${FEATURES.map(
          (f, i) => html`
            <empty-tortilla-carousel-slide .outerClass=${i === 0 ? args.outerClass : undefined}>
              <h3>${f.title}</h3>
              <p>${f.text}</p>
              <a href=${f.href}>Learn more about ${f.title.toLowerCase()}</a>
            </empty-tortilla-carousel-slide>
          `,
        )}
      </empty-tortilla-carousel>
    </div>
  `,
  play: inTestRunner(playStyledSlide),
};
