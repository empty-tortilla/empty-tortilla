import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

// The step on its own panel: an open two-step tour over a small page scaffold, with the first
// step bound to args. `active` is written by the tour as it advances, so the panel lists it
// without a control. Styled pairs live in the tour's own stories.
const meta: Meta = {
  title: 'Overlay/TourStep',
  component: 'empty-tortilla-tour-step',
  tags: ['autodocs'],
  // Every story opens its tour on load over the same small page, with the same element ids:
  // each gets its own iframe on the docs page, so no tour covers the page or anchors to another
  // story's targets.
  parameters: { docs: { story: { inline: false, height: '420px' } } },
  args: {
    value: 'search',
    target: '#tour-search',
    heading: 'Search everything',
    description: 'Press / from anywhere to jump straight here.',
    placement: 'bottom',
  },
  argTypes: {
    value: { control: 'text' },
    target: { control: 'text' },
    heading: { control: 'text' },
    description: { control: 'text' },
    placement: {
      control: 'select',
      options: ['top', 'bottom', 'left', 'right', 'top-start', 'bottom-start', 'start', 'end'],
    },
    outerClass: { control: 'text' },
    titleClass: { control: 'text' },
    descriptionClass: { control: 'text' },
    active: {
      control: false,
      description: 'Set by the parent tour as it advances, not by Controls.',
    },
  },
};

export default meta;
type Story = StoryObj;

/**
 * Bare by design: an open tour on its first step over a search field and a button, with no
 * classes and no stylesheet, so the step is its heading, its text and the tour's plain buttons.
 */
export const Default: Story = {
  render: (args) => html`
    <div>
      <input id="tour-search" placeholder="Search…" />
      <button id="tour-new">New</button>
    </div>
    <empty-tortilla-tour open label="Product tour">
      <empty-tortilla-tour-step
        .value=${args.value}
        .target=${args.target}
        .heading=${args.heading}
        .description=${args.description}
        .placement=${args.placement}
        .outerClass=${args.outerClass}
        .titleClass=${args.titleClass}
        .descriptionClass=${args.descriptionClass}
      ></empty-tortilla-tour-step>
      <empty-tortilla-tour-step
        target="#tour-new"
        heading="Start something"
        description="New drafts begin here."
        value="new"
      ></empty-tortilla-tour-step>
    </empty-tortilla-tour>
  `,
  play: inTestRunner(async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await waitFor(() => expect(canvas.getByText(args.heading)).toBeVisible());
    expect(canvas.getByText(args.description)).toBeInTheDocument();
  }),
};

// ── Styled pair ────────────────────────────────────────────────────────────
// The step's own parts (its outer `<div>`, title and description) styled inside a tour that
// wears the look of the tour's own `Tailwind — Styled` / `CSS — Styled` pair, so the two
// files read as one design. The small toolbar is the page the steps point at.

/** The page scaffold the steps anchor to: geometry and tokens only, shared by both twins. */
const STEP_STAGE_CSS = html`
  <style>
    .step-stage {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      /* Wider than the spotlight's 8px padding, so a lit target never cuts into its neighbour. */
      gap: 16px;
      box-sizing: border-box;
      width: 420px;
      max-width: 100%;
      margin-bottom: 200px;
      padding: 10px 12px;
      border: 1px solid var(--demo-line);
      border-radius: var(--demo-radius-lg);
      background: var(--demo-surface);
      font-size: 13px;
      line-height: 1.5;
    }
    .step-stage #tour-search {
      flex: 1;
      min-width: 0;
      box-sizing: border-box;
      height: 32px;
      margin: 0;
      padding: 0 10px;
      border: 1px solid var(--demo-line-strong);
      border-radius: var(--demo-radius);
      background: var(--demo-surface);
      color: var(--demo-fg);
      font: inherit;
      line-height: 20px;
    }
    .step-stage #tour-search::placeholder {
      color: var(--demo-fg-subtle);
    }
    .step-stage #tour-new {
      display: inline-flex;
      align-items: center;
      box-sizing: border-box;
      height: 32px;
      margin: 0;
      padding: 0 12px;
      border: 1px solid transparent;
      border-radius: var(--demo-radius);
      background: var(--demo-accent);
      color: var(--demo-on-accent);
      font: inherit;
      font-weight: 500;
      line-height: 20px;
      cursor: pointer;
    }
    .step-stage #tour-new:hover {
      background: var(--demo-accent-hover);
    }
    .step-stage #tour-search:focus-visible,
    .step-stage #tour-new:focus-visible {
      outline: 2px solid var(--demo-ring);
      outline-offset: 2px;
    }
  </style>
  <div class="step-stage">
    <input id="tour-search" type="search" aria-label="Search" placeholder="Search…" />
    <button id="tour-new" type="button">New</button>
  </div>
`;

/** The tour's own classes, copied from its `Tailwind — Styled` story (fixed context here). */
const TW_TOUR = {
  panel:
    'w-[260px] max-w-[calc(100vw-2rem)] rounded-lg border border-line bg-surface p-4 text-sm text-fg shadow-lg outline-hidden',
  backdrop: 'bg-transparent',
  spotlight: 'rounded-lg shadow-[0_0_0_9999px_var(--demo-overlay)]',
  progress: 'mt-3 text-xs tabular-nums uppercase tracking-wide text-fg-subtle',
  controls: 'mt-2 flex flex-wrap justify-end gap-2',
  next: 'inline-flex h-8 items-center justify-center rounded-md border border-transparent bg-accent px-2.5 text-[13px]/5 font-medium text-on-accent motion-safe:transition-colors hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
  prev: 'inline-flex h-8 items-center justify-center rounded-md border border-line-strong bg-surface px-2.5 text-[13px]/5 font-medium text-fg motion-safe:transition-colors enabled:hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50',
  skip: 'inline-flex h-8 items-center justify-center rounded-md border border-transparent px-2.5 text-[13px]/5 font-medium text-fg motion-safe:transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
};

/** An open, backdropped two-step tour whose first step is bound to args. */
const renderStyledStep = (
  args: Record<string, any>,
  tour: Partial<typeof TW_TOUR> = {},
  hintClass?: string,
) => html`
  ${STEP_STAGE_CSS}
  <empty-tortilla-tour
    open
    backdrop
    label="Product tour"
    .stepPanelClass=${tour.panel}
    .backdropClass=${tour.backdrop}
    .spotlightClass=${tour.spotlight}
    .progressClass=${tour.progress}
    .controlsClass=${tour.controls}
    .nextButtonClass=${tour.next}
    .previousButtonClass=${tour.prev}
    .skipButtonClass=${tour.skip}
  >
    <empty-tortilla-tour-step
      .value=${args.value}
      .target=${args.target}
      .heading=${args.heading}
      .description=${args.description}
      .placement=${args.placement}
      .outerClass=${args.outerClass}
      .titleClass=${args.titleClass}
      .descriptionClass=${args.descriptionClass}
    >
      <p data-step-hint class=${hintClass ?? ''}>Tip: results update as you type.</p>
    </empty-tortilla-tour-step>
    <empty-tortilla-tour-step
      target="#tour-new"
      heading="Start something"
      description="New drafts begin here."
      value="new"
      .outerClass=${args.outerClass}
      .titleClass=${args.titleClass}
      .descriptionClass=${args.descriptionClass}
    ></empty-tortilla-tour-step>
  </empty-tortilla-tour>
`;

const styledStepPlay = async ({
  args,
  canvasElement,
}: {
  args: Record<string, any>;
  canvasElement: HTMLElement;
}) => {
  const canvas = within(canvasElement);
  await waitFor(() => expect(canvas.getByText(args.heading)).toBeVisible());
  const step = canvasElement.querySelector<HTMLElement>(
    '[data-empty-tortilla-component-name="tour-step"][data-state="active"]',
  )!;
  expect(step.querySelector('[data-part="title"]')).toHaveTextContent(args.heading);
  expect(step.querySelector('[data-step-hint]')).toBeVisible();
};

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    outerClass: 'flex flex-col gap-1',
    titleClass: 'font-semibold text-fg',
    descriptionClass: 'text-[13px]/5 text-fg-muted',
  },
  render: (args) =>
    renderStyledStep(args, TW_TOUR, 'mt-2 rounded-md bg-subtle px-2 py-1.5 text-xs text-fg-muted'),
  play: inTestRunner(styledStepPlay),
};

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  render: (args) => html`
    <style>
      /* The tour, as in its own CSS pair. */
      .css-step-demo [data-part='step-panel'] {
        box-sizing: border-box;
        width: 260px;
        max-width: calc(100vw - 32px);
        padding: 16px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        color: var(--demo-fg);
        box-shadow: var(--demo-shadow-lg);
        font-size: 14px;
        line-height: 20px;
        outline: 2px solid transparent;
      }
      .css-step-demo [data-part='spotlight'] {
        border-radius: var(--demo-radius-lg);
        box-shadow: 0 0 0 9999px var(--demo-overlay);
      }
      .css-step-demo [data-part='progress'] {
        margin-top: 12px;
        font-size: 12px;
        line-height: 16px;
        font-variant-numeric: tabular-nums;
        text-transform: uppercase;
        letter-spacing: 0.025em;
        color: var(--demo-fg-subtle);
      }
      .css-step-demo [data-part='controls'] {
        margin-top: 8px;
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        justify-content: flex-end;
      }
      .css-step-demo [data-part='controls'] button {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        box-sizing: border-box;
        height: 32px;
        margin: 0;
        padding: 0 10px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
        color: var(--demo-fg);
        font: inherit;
        font-size: 13px;
        font-weight: 500;
        line-height: 20px;
        cursor: pointer;
      }
      @media (prefers-reduced-motion: no-preference) {
        .css-step-demo [data-part='controls'] button {
          transition:
            color 0.15s ease,
            background-color 0.15s ease,
            border-color 0.15s ease;
        }
      }
      .css-step-demo [data-part='controls'] button:enabled:hover {
        background: var(--demo-muted);
      }
      .css-step-demo [data-part='controls'] button:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .css-step-demo [data-part='controls'] button[data-part='next-button'] {
        border-color: transparent;
        background: var(--demo-accent);
        color: var(--demo-on-accent);
      }
      .css-step-demo [data-part='controls'] button[data-part='next-button']:hover {
        background: var(--demo-accent-hover);
      }
      .css-step-demo [data-part='controls'] button[data-part='skip-button'] {
        border-color: transparent;
        background: transparent;
      }
      .css-step-demo [data-part='controls'] button[data-part='skip-button']:hover {
        background: var(--demo-muted);
      }
      .css-step-demo [data-part='controls'] button[disabled] {
        opacity: 0.5;
        cursor: not-allowed;
      }
      /* The step's own parts. */
      .css-step-demo [data-empty-tortilla-component-name='tour-step'] {
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .css-step-demo [data-empty-tortilla-component-name='tour-step'][hidden] {
        display: none;
      }
      .css-step-demo [data-empty-tortilla-component-name='tour-step'] [data-part='title'] {
        font-weight: 600;
        color: var(--demo-fg);
      }
      .css-step-demo [data-empty-tortilla-component-name='tour-step'] [data-part='description'] {
        font-size: 13px;
        line-height: 20px;
        color: var(--demo-fg-muted);
      }
      .css-step-demo [data-step-hint] {
        margin: 8px 0 0;
        padding: 6px 8px;
        border-radius: var(--demo-radius);
        background: var(--demo-subtle);
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-muted);
      }
    </style>
    <div class="css-step-demo">${renderStyledStep(args)}</div>
  `,
  play: inTestRunner(styledStepPlay),
};
