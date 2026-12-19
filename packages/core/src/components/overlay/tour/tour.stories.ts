import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing } from 'lit';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Overlay/Tour',
  component: 'empty-tortilla-tour',
  tags: ['autodocs'],
  // Every story opens its tour on load over the same small page, with the same element ids:
  // each gets its own iframe on the docs page, so no tour covers the page or anchors to another
  // story's targets.
  parameters: { docs: { story: { inline: false, height: '420px' } } },
  args: {
    live: 'polite',
    backdrop: false,
    closeOnEscape: true,
    finishLabel: 'Done',
    hideProgress: false,
    hideSkip: false,
    keyboardNavigation: true,
    label: 'Product tour',
    loop: false,
    nextLabel: 'Next',
    offset: 12,
    placement: 'bottom',
    previousLabel: 'Back',
    progressLabel: '{step} of {total}',
    stepAnnouncement: '{title}, {step} of {total}. {text}',
    skipLabel: 'Skip',
    spotlightPadding: 8,
    onEmptyTortillaTourChange: fn(),
    onEmptyTortillaTourFinish: fn(),
    onEmptyTortillaTourSkip: fn(),
  },
  argTypes: {
    live: { control: 'select', options: ['polite', 'assertive', 'off'] },
    locale: { control: 'text' },
    open: { control: 'boolean' },
    step: { control: 'number' },
    placement: {
      control: 'select',
      options: [
        'top',
        'top-start',
        'top-end',
        'bottom',
        'bottom-start',
        'bottom-end',
        'left',
        'left-start',
        'left-end',
        'right',
        'right-start',
        'right-end',
        'start',
        'start-start',
        'start-end',
        'end',
        'end-start',
        'end-end',
      ],
    },
    offset: { control: 'number' },
    backdrop: { control: 'boolean' },
    spotlightPadding: { control: 'number' },
    closeOnEscape: { control: 'boolean' },
    keyboardNavigation: { control: 'boolean' },
    loop: { control: 'boolean' },
    label: { control: 'text' },
    previousLabel: { control: 'text' },
    nextLabel: { control: 'text' },
    finishLabel: { control: 'text' },
    skipLabel: { control: 'text' },
    hideProgress: { control: 'boolean' },
    hideSkip: { control: 'boolean' },
    outerClass: { control: 'text' },
    stepPanelClass: { control: 'text' },
    backdropClass: { control: 'text' },
    spotlightClass: { control: 'text' },
    bodyClass: { control: 'text' },
    controlsClass: { control: 'text' },
    progressClass: { control: 'text' },
    nextButtonClass: { control: 'text' },
    previousButtonClass: { control: 'text' },
    skipButtonClass: { control: 'text' },
    defaultOpen: { control: 'boolean' },
    defaultStep: { control: 'number' },
    progressLabel: { control: 'text' },
    stepAnnouncement: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

/**
 * A step with nothing to anchor to sits in the middle of the viewport. The tour centres it
 * with a fixed, viewport-sized grid around the panel (the panel itself stays in flow, so it
 * keeps its own width), which is what this checks: the wrapper, then where the panel landed.
 */
const expectCentred = (panel: HTMLElement) => {
  expect(getComputedStyle(panel.parentElement!).position).toBe('fixed');
  const box = panel.getBoundingClientRect();
  const { clientWidth, clientHeight } = document.documentElement;
  expect(Math.abs(box.left + box.width / 2 - clientWidth / 2)).toBeLessThan(2);
  expect(Math.abs(box.top + box.height / 2 - clientHeight / 2)).toBeLessThan(2);
};

/**
 * A miniature app for the tour to point at. Every story renders this so the steps have real
 * targets — a tour with nothing to anchor to demonstrates nothing. The stories that lay it out
 * pass `tour-stage` (the hook STAGE_CSS styles); the Default passes nothing.
 */
const stage = (cls?: string) => html`
  <div class=${cls ?? nothing}>
    <header>
      <span id="tour-logo">Acme</span>
      <input id="tour-search" type="search" aria-label="Search" placeholder="Search…" />
      <button id="tour-new">New</button>
    </header>
    <aside id="tour-nav">
      <div>Inbox</div>
      <div>Drafts</div>
      <div>Archive</div>
    </aside>
    <main id="tour-list">
      <div>A message</div>
      <div>Another message</div>
    </main>
  </div>
`;

/**
 * The page the tour points at, not the tour — a walkthrough needs real anchors
 * in real positions or there is nothing to place a step against. The tour's own
 * panels stay unstyled everywhere except the Tailwind/CSS pair at the bottom.
 */
const STAGE_CSS = html`
  <style>
    .tour-stage {
      display: grid;
      grid-template-columns: 150px 1fr;
      grid-template-rows: auto 1fr;
      gap: 12px;
      width: 560px;
      max-width: 100%;
      height: 260px;
      box-sizing: border-box;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      font-size: 13px;
      line-height: 1.5;
      color: var(--demo-fg-muted);
    }
    .tour-stage header {
      grid-column: 1 / -1;
      display: flex;
      align-items: center;
      /* Wider than the spotlight's 8px padding, so a lit target never cuts into its neighbour. */
      gap: 16px;
      padding: 10px 12px;
      border: 1px solid var(--demo-line);
      border-radius: var(--demo-radius-lg);
      background: var(--demo-surface);
    }
    .tour-stage #tour-logo {
      font-weight: 600;
      line-height: 20px;
      color: var(--demo-fg);
    }
    /* The search field and the button share one 32px row. */
    .tour-stage #tour-search {
      flex: 1;
      min-width: 0;
      box-sizing: border-box;
      height: 32px;
      margin: 0;
      font: inherit;
      line-height: 20px;
      padding: 0 10px;
      border: 1px solid var(--demo-line-strong);
      border-radius: var(--demo-radius);
      background: var(--demo-surface);
      color: var(--demo-fg);
    }
    .tour-stage #tour-search::placeholder {
      color: var(--demo-fg-subtle);
    }
    .tour-stage #tour-new {
      display: inline-flex;
      align-items: center;
      box-sizing: border-box;
      height: 32px;
      margin: 0;
      font: inherit;
      font-weight: 500;
      line-height: 20px;
      padding: 0 12px;
      border-radius: var(--demo-radius);
      border: 1px solid transparent;
      background: var(--demo-accent);
      color: var(--demo-on-accent);
      cursor: pointer;
    }
    .tour-stage #tour-new:hover {
      background: var(--demo-accent-hover);
    }
    .tour-stage #tour-search:focus-visible,
    .tour-stage #tour-new:focus-visible {
      outline: 2px solid var(--demo-ring);
      outline-offset: 2px;
    }
    .tour-stage #tour-nav,
    .tour-stage #tour-list {
      padding: 10px;
      border: 1px solid var(--demo-line);
      border-radius: var(--demo-radius-lg);
      background: var(--demo-surface);
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
  </style>
`;

const STEPS = html`
  <empty-tortilla-tour-step
    target="#tour-search"
    heading="Search everything"
    description="Press / from anywhere to jump straight here."
    value="search"
  ></empty-tortilla-tour-step>
  <empty-tortilla-tour-step
    target="#tour-nav"
    heading="Your folders"
    description="Inbox, drafts and archive all live here."
    placement="right"
    value="nav"
  ></empty-tortilla-tour-step>
  <empty-tortilla-tour-step
    target="#tour-new"
    heading="Start something"
    description="Compose a new message from any screen."
    value="new"
  ></empty-tortilla-tour-step>
`;

/** Every top-level prop bound through args so any story's Controls panel works. */
const renderTour = (args: Record<string, any>, steps = STEPS) => html`
  <empty-tortilla-tour
    .live=${args.live ?? 'polite'}
    ?open=${Boolean(args.open)}
    .step=${args.step ?? 0}
    .placement=${args.placement ?? 'bottom'}
    .offset=${args.offset ?? 12}
    ?backdrop=${Boolean(args.backdrop)}
    .spotlightPadding=${args.spotlightPadding ?? 8}
    .closeOnEscape=${args.closeOnEscape ?? true}
    .keyboardNavigation=${args.keyboardNavigation ?? true}
    ?loop=${Boolean(args.loop)}
    .label=${args.label ?? 'Product tour'}
    .previousLabel=${args.previousLabel ?? 'Back'}
    .nextLabel=${args.nextLabel ?? 'Next'}
    .finishLabel=${args.finishLabel ?? 'Done'}
    .skipLabel=${args.skipLabel ?? 'Skip'}
    ?hide-progress=${Boolean(args.hideProgress)}
    ?hide-skip=${Boolean(args.hideSkip)}
    .outerClass=${args.outerClass}
    .locale=${args.locale}
    .stepPanelClass=${args.stepPanelClass}
    .backdropClass=${args.backdropClass}
    .spotlightClass=${args.spotlightClass}
    .bodyClass=${args.bodyClass}
    .controlsClass=${args.controlsClass}
    .progressClass=${args.progressClass}
    .nextButtonClass=${args.nextButtonClass}
    .previousButtonClass=${args.previousButtonClass}
    .skipButtonClass=${args.skipButtonClass}
    @emptyTortillaTourChange=${args.onEmptyTortillaTourChange}
    @emptyTortillaTourFinish=${args.onEmptyTortillaTourFinish}
    @emptyTortillaTourSkip=${args.onEmptyTortillaTourSkip}
    .defaultOpen=${args.defaultOpen}
    .defaultStep=${args.defaultStep}
    .progressLabel=${args.progressLabel ?? '{step} of {total}'}
    .stepAnnouncement=${args.stepAnnouncement ?? '{title}, {step} of {total}. {text}'}
  >
    ${steps}
  </empty-tortilla-tour>
`;

// ── Unstyled ───────────────────────────────────────────────────────────────
// The other plain stories lay the page out (STAGE_CSS) so the steps have room to point; the
// Default leaves it bare too.

/**
 * Bare by design: the tour open on its first step over a small page, all with no classes and no
 * stylesheet, so the page stacks down the canvas and the step panel is its text and plain
 * buttons. Anchoring, focus and the progress text ("1 of 3") all work.
 */
export const Default: Story = {
  args: { open: true },
  render: (args) => html`${stage()}${renderTour(args)}`,
  play: inTestRunner(async ({ canvasElement }) => {
    const panel = canvasElement.querySelector('[data-part="step-panel"]')!;
    expect(panel).toHaveAttribute('role', 'dialog');
    expect(canvasElement.querySelector('[data-part="progress"]')).toHaveTextContent('1 of 3');
  }),
};

// ── Walking through ────────────────────────────────────────────────────────

/**
 * The same tour as Default, here to walk through: press Next and Back, or ArrowRight and
 * ArrowLeft while the panel has focus. The panel moves to each step's target and the progress
 * text follows; Done on the last step finishes the tour.
 */
export const Walkthrough: Story = {
  name: 'Walking through the steps',
  args: { open: true },
  render: (args) => html`${STAGE_CSS}${stage('tour-stage')}${renderTour(args)}`,
  play: inTestRunner(async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const progress = () => canvasElement.querySelector('[data-part="progress"]')!;

    await userEvent.click(canvasElement.querySelector('[data-part="next-button"]')!);
    await waitFor(() => expect(progress()).toHaveTextContent('2 of 3'));
    expect(canvas.getByText('Your folders')).toBeVisible();

    await userEvent.click(canvasElement.querySelector('[data-part="previous-button"]')!);
    await waitFor(() => expect(progress()).toHaveTextContent('1 of 3'));

    // The change payload carries the step's own value, not just its index.
    expect(args.onEmptyTortillaTourChange).toHaveBeenCalled();
    const last = (args.onEmptyTortillaTourChange as ReturnType<typeof fn>).mock.calls.at(-1)!;
    expect(last[0].detail.value).toBe('search');
  }),
};

// ── Backdrop ───────────────────────────────────────────────────────────────

// The spotlight is where the dimming is actually expressed: a huge spread box-shadow on the
// cut-out leaves a hole over the target. Both the backdrop and the spotlight are
// pointer-events:none, so the tour never blocks the very control it is pointing at.
export const WithBackdrop: Story = {
  name: 'With a backdrop',
  args: { open: true, backdrop: true },
  render: (args) => html`
    ${STAGE_CSS}
    <style>
      [data-part='spotlight'] {
        box-shadow: 0 0 0 9999px var(--demo-overlay);
        border-radius: var(--demo-radius-lg);
      }
    </style>
    ${stage('tour-stage')}${renderTour(args)}
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const spotlight = canvasElement.querySelector<HTMLElement>('[data-part="spotlight"]')!;
    const target = canvasElement.querySelector<HTMLElement>('#tour-search')!;
    const s = spotlight.getBoundingClientRect();
    const t = target.getBoundingClientRect();
    expect(s.left).toBeLessThanOrEqual(t.left);
    expect(s.right).toBeGreaterThanOrEqual(t.right);
    // Clicks must pass straight through, or the tour cannot demonstrate its own target.
    expect(getComputedStyle(spotlight).pointerEvents).toBe('none');
  }),
};

// ── Unanchored step ────────────────────────────────────────────────────────

export const WelcomeStep: Story = {
  name: 'Step with no target',
  args: { open: true },
  render: (args) => html`
    ${STAGE_CSS}${stage('tour-stage')}
    ${renderTour(
      args,
      html`
        <empty-tortilla-tour-step
          heading="Welcome to Acme"
          description="Two minutes and you will know your way around."
        ></empty-tortilla-tour-step>
        <empty-tortilla-tour-step
          target="#tour-search"
          heading="Search everything"
          description="Press / from anywhere."
        ></empty-tortilla-tour-step>
      `,
    )}
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Welcome to Acme')).toBeVisible();
    // Centred rather than anchored — a step may legitimately point at nothing.
    expectCentred(canvasElement.querySelector<HTMLElement>('[data-part="step-panel"]')!);
  }),
};

// ── Rich step content ──────────────────────────────────────────────────────

export const RichContent: Story = {
  name: 'Rich step content',
  args: { open: true },
  render: (args) => html`
    ${STAGE_CSS}${stage('tour-stage')}
    ${renderTour(
      args,
      html`
        <empty-tortilla-tour-step target="#tour-new">
          <span slot="title" style="display:flex;align-items:center;gap:6px">
            <span
              style="width:8px;height:8px;border-radius:50%;background:var(--demo-accent);display:inline-block"
            ></span>
            Start something
          </span>
          <span slot="description">Compose from any screen.</span>
          <kbd
            style="margin-top:8px;display:inline-block;font:inherit;font-size:11px;padding:2px 6px;border:1px solid var(--demo-line-strong);border-radius:var(--demo-radius-sm)"
            >C</kbd
          >
        </empty-tortilla-tour-step>
      `,
    )}
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    // Steps are never captured and re-rendered elsewhere, so arbitrary authored markup
    // survives into the live panel — this is the reason for that design.
    expect(canvasElement.querySelector('[data-part="step-panel"] kbd')).not.toBeNull();
  }),
};

// ── Tailwind styled ────────────────────────────────────────────────────────

/**
 * The footer buttons of the styled cards: 32px (the compact height of a control inside a small
 * popup), 13px text on a 20px line, the same in every Tailwind story here and in their CSS twins.
 * Back is disabled on the first step, so its hover is limited to the enabled state.
 */
const TW_FOOTER_BUTTONS = {
  nextButtonClass:
    'inline-flex h-8 items-center justify-center rounded-md border border-transparent bg-accent px-2.5 text-[13px]/5 font-medium text-on-accent motion-safe:transition-colors hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
  previousButtonClass:
    'inline-flex h-8 items-center justify-center rounded-md border border-line-strong bg-surface px-2.5 text-[13px]/5 font-medium text-fg motion-safe:transition-colors enabled:hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50',
  skipButtonClass:
    'inline-flex h-8 items-center justify-center rounded-md border border-transparent px-2.5 text-[13px]/5 font-medium text-fg motion-safe:transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
};

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    open: true,
    backdrop: true,
    stepPanelClass:
      'w-[260px] max-w-[calc(100vw-2rem)] rounded-lg border border-line bg-surface p-4 text-sm text-fg shadow-lg outline-hidden',
    backdropClass: 'bg-transparent',
    spotlightClass: 'rounded-lg shadow-[0_0_0_9999px_var(--demo-overlay)]',
    progressClass: 'mt-3 text-xs tabular-nums uppercase tracking-wide text-fg-subtle',
    controlsClass: 'mt-2 flex flex-wrap justify-end gap-2',
    ...TW_FOOTER_BUTTONS,
  },
  render: (args) => html`
    ${STAGE_CSS}
    <style>
      .tw-tour-demo [data-empty-tortilla-component-name='tour-step'] [data-part='title'] {
        font-weight: 600;
        color: var(--demo-fg);
        margin-bottom: 4px;
      }
      .tw-tour-demo [data-empty-tortilla-component-name='tour-step'] [data-part='description'] {
        color: var(--demo-fg-muted);
        font-size: 13px;
        line-height: 20px;
      }
    </style>
    <div class="tw-tour-demo">${stage('tour-stage')}${renderTour(args)}</div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Search everything')).toBeVisible();
    expect(canvasElement.querySelector('[data-part="next-button"]')).toHaveClass('bg-accent');
  }),
};

// ── CSS styled ─────────────────────────────────────────────────────────────

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  args: { open: true, backdrop: true },
  render: (args) => html`
    ${STAGE_CSS}
    <style>
      /* Matched by component-name where it matters: the tour composes
         empty-tortilla-popover, whose own root and panel are [data-empty-tortilla-component-name='tour'] and
         [data-part='panel'] one level deeper. The tour's own dialog is step-panel
         precisely so the two never collide. */
      .css-tour-demo [data-part='step-panel'] {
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
      .css-tour-demo [data-empty-tortilla-component-name='tour-step'] [data-part='title'] {
        font-weight: 600;
        color: var(--demo-fg);
        margin-bottom: 4px;
      }
      .css-tour-demo [data-empty-tortilla-component-name='tour-step'] [data-part='description'] {
        color: var(--demo-fg-muted);
        font-size: 13px;
        line-height: 20px;
      }
      .css-tour-demo [data-part='progress'] {
        margin-top: 12px;
        font-size: 12px;
        line-height: 16px;
        font-variant-numeric: tabular-nums;
        text-transform: uppercase;
        letter-spacing: 0.025em;
        color: var(--demo-fg-subtle);
      }
      .css-tour-demo [data-part='controls'] {
        margin-top: 8px;
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        justify-content: flex-end;
      }
      .css-tour-demo [data-part='controls'] button {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        box-sizing: border-box;
        height: 32px;
        margin: 0;
        font: inherit;
        font-size: 13px;
        font-weight: 500;
        line-height: 20px;
        padding: 0 10px;
        border-radius: var(--demo-radius);
        border: 1px solid var(--demo-line-strong);
        background: var(--demo-surface);
        color: var(--demo-fg);
        cursor: pointer;
      }
      @media (prefers-reduced-motion: no-preference) {
        .css-tour-demo [data-part='controls'] button {
          transition:
            color 0.15s ease,
            background-color 0.15s ease,
            border-color 0.15s ease;
        }
      }
      .css-tour-demo [data-part='controls'] button:enabled:hover {
        background: var(--demo-muted);
      }
      .css-tour-demo [data-part='controls'] button:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .css-tour-demo [data-part='controls'] button[data-part='next-button'] {
        background: var(--demo-accent);
        border-color: transparent;
        color: var(--demo-on-accent);
      }
      .css-tour-demo [data-part='controls'] button[data-part='next-button']:hover {
        background: var(--demo-accent-hover);
      }
      .css-tour-demo [data-part='controls'] button[data-part='skip-button'] {
        border-color: transparent;
        background: transparent;
      }
      .css-tour-demo [data-part='controls'] button[data-part='skip-button']:hover {
        background: var(--demo-muted);
      }
      .css-tour-demo [data-part='controls'] button[disabled] {
        opacity: 0.5;
        cursor: not-allowed;
      }
      /* The dimming lives on the spotlight, not the backdrop: one huge spread shadow leaves a
         hole exactly over the target, which is what makes the highlight read. */
      .css-tour-demo [data-part='spotlight'] {
        border-radius: var(--demo-radius-lg);
        box-shadow: 0 0 0 9999px var(--demo-overlay);
      }
    </style>
    <div class="css-tour-demo">${stage('tour-stage')}${renderTour(args)}</div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Search everything')).toBeVisible();
    const panel = canvasElement.querySelector<HTMLElement>('[data-part="step-panel"]')!;
    // Proves the step-panel rule landed on the tour's dialog and not on the popover's wrapper.
    expect(getComputedStyle(panel).borderRadius).toBe('8px');
  }),
};

// ── Welcome card (a step with no target) ───────────────────────────────────
// The first step points at nothing, so the tour centres it in the viewport: a welcome card
// over the whole page, dimmed by the backdrop itself (there is no spotlight to carry the
// dimming until a step has a target). The next step anchors as usual.

/** The welcome card's mark: a four-point star drawn in a 24px box, centred by construction. */
const SPARK_ICON = html`<svg
  aria-hidden="true"
  viewBox="0 0 24 24"
  width="20"
  height="20"
  fill="currentColor"
  style="display:block"
>
  <path d="M12 2 14.2 9.8 22 12 14.2 14.2 12 22 9.8 14.2 2 12 9.8 9.8Z" />
</svg>`;

const welcomePlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  expect(canvas.getByText('Welcome to Acme')).toBeVisible();
  expectCentred(canvasElement.querySelector<HTMLElement>('[data-part="step-panel"]')!);
  // No spotlight yet, so the backdrop paints the dimming.
  expect(canvasElement.querySelector('[data-part="spotlight"]')).toBeNull();
  const backdrop = canvasElement.querySelector<HTMLElement>('[data-part="backdrop"]')!;
  // A fully transparent computed colour ends in an alpha of 0.
  expect(getComputedStyle(backdrop).backgroundColor).not.toMatch(/, 0\)$/);
  await userEvent.click(canvasElement.querySelector('[data-part="next-button"]')!);
  await waitFor(() => expect(canvas.getByText('Search everything')).toBeVisible());
  await waitFor(() =>
    expect(canvasElement.querySelector('[data-part="spotlight"]')).not.toBeNull(),
  );
};

export const TailwindWelcome: Story = {
  name: 'Tailwind — Welcome card',
  parameters: { tailwind: true },
  args: {
    open: true,
    backdrop: true,
    stepPanelClass:
      'w-[300px] max-w-[calc(100vw-2rem)] rounded-xl border border-line bg-surface p-5 text-sm text-fg shadow-lg outline-hidden',
    backdropClass: '[&:not(:has(~[data-part=spotlight]))]:bg-overlay',
    spotlightClass: 'rounded-lg shadow-[0_0_0_9999px_var(--demo-overlay)]',
    progressClass: 'mt-4 text-xs tabular-nums uppercase tracking-wide text-fg-subtle',
    controlsClass: 'mt-2 flex flex-wrap justify-end gap-2',
    ...TW_FOOTER_BUTTONS,
  },
  render: (args) => html`
    ${STAGE_CSS}${stage('tour-stage')}
    ${renderTour(
      args,
      html`
        <empty-tortilla-tour-step
          value="welcome"
          outer-class="text-center"
          description="Two minutes and you will know your way around."
          description-class="mt-1 text-sm text-fg-muted"
        >
          <span slot="title" class="flex flex-col items-center gap-3 text-lg font-semibold text-fg">
            <span class="grid size-12 place-items-center rounded-full bg-accent-soft text-accent-fg"
              >${SPARK_ICON}</span
            >
            Welcome to Acme
          </span>
        </empty-tortilla-tour-step>
        <empty-tortilla-tour-step
          target="#tour-search"
          value="search"
          heading="Search everything"
          description="Press / from anywhere to jump straight here."
          title-class="mb-1 font-semibold text-fg"
          description-class="text-[13px]/5 text-fg-muted"
        ></empty-tortilla-tour-step>
      `,
    )}
  `,
  play: inTestRunner(welcomePlay),
};

export const CSSWelcome: Story = {
  name: 'CSS — Welcome card',
  parameters: { tailwind: false },
  args: { open: true, backdrop: true },
  render: (args) => html`
    ${STAGE_CSS}
    <style>
      .css-tour-welcome [data-part='step-panel'] {
        box-sizing: border-box;
        width: 300px;
        max-width: calc(100vw - 32px);
        padding: 20px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-xl);
        background: var(--demo-surface);
        color: var(--demo-fg);
        box-shadow: var(--demo-shadow-lg);
        font-size: 14px;
        line-height: 20px;
        outline: 2px solid transparent;
      }
      /* Dimming: the spotlight carries it around a target; with no target (no spotlight),
         the backdrop paints it over the whole page. */
      .css-tour-welcome [data-part='backdrop']:not(:has(~ [data-part='spotlight'])) {
        background: var(--demo-overlay);
      }
      .css-tour-welcome [data-part='spotlight'] {
        border-radius: var(--demo-radius-lg);
        box-shadow: 0 0 0 9999px var(--demo-overlay);
      }
      .css-tour-welcome [data-step='welcome'] {
        text-align: center;
      }
      .css-tour-welcome [data-step='welcome'] [data-part='title'] {
        font-size: 18px;
        line-height: 28px;
        font-weight: 600;
        color: var(--demo-fg);
      }
      .css-tour-welcome .welcome-title {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 12px;
      }
      .css-tour-welcome .welcome-mark {
        display: grid;
        place-items: center;
        width: 48px;
        height: 48px;
        border-radius: 9999px;
        background: var(--demo-accent-soft);
        color: var(--demo-accent-fg);
      }
      .css-tour-welcome [data-step='welcome'] [data-part='description'] {
        margin-top: 4px;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg-muted);
      }
      .css-tour-welcome [data-step='search'] [data-part='title'] {
        margin-bottom: 4px;
        font-weight: 600;
        color: var(--demo-fg);
      }
      .css-tour-welcome [data-step='search'] [data-part='description'] {
        font-size: 13px;
        line-height: 20px;
        color: var(--demo-fg-muted);
      }
      .css-tour-welcome [data-part='progress'] {
        margin-top: 16px;
        font-size: 12px;
        line-height: 16px;
        font-variant-numeric: tabular-nums;
        text-transform: uppercase;
        letter-spacing: 0.025em;
        color: var(--demo-fg-subtle);
      }
      .css-tour-welcome [data-part='controls'] {
        margin-top: 8px;
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        justify-content: flex-end;
      }
      .css-tour-welcome [data-part='controls'] button {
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
        .css-tour-welcome [data-part='controls'] button {
          transition:
            color 0.15s ease,
            background-color 0.15s ease,
            border-color 0.15s ease;
        }
      }
      .css-tour-welcome [data-part='controls'] button:enabled:hover {
        background: var(--demo-muted);
      }
      .css-tour-welcome [data-part='controls'] button:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .css-tour-welcome [data-part='controls'] button[data-part='next-button'] {
        border-color: transparent;
        background: var(--demo-accent);
        color: var(--demo-on-accent);
      }
      .css-tour-welcome [data-part='controls'] button[data-part='next-button']:hover {
        background: var(--demo-accent-hover);
      }
      .css-tour-welcome [data-part='controls'] button[data-part='skip-button'] {
        border-color: transparent;
        background: transparent;
      }
      .css-tour-welcome [data-part='controls'] button[data-part='skip-button']:hover {
        background: var(--demo-muted);
      }
      .css-tour-welcome [data-part='controls'] button[disabled] {
        opacity: 0.5;
        cursor: not-allowed;
      }
    </style>
    <div class="css-tour-welcome">
      ${stage('tour-stage')}
      ${renderTour(
        args,
        html`
          <empty-tortilla-tour-step
            data-step="welcome"
            value="welcome"
            description="Two minutes and you will know your way around."
          >
            <span slot="title" class="welcome-title">
              <span class="welcome-mark">${SPARK_ICON}</span>
              Welcome to Acme
            </span>
          </empty-tortilla-tour-step>
          <empty-tortilla-tour-step
            data-step="search"
            target="#tour-search"
            value="search"
            heading="Search everything"
            description="Press / from anywhere to jump straight here."
          ></empty-tortilla-tour-step>
        `,
      )}
    </div>
  `,
  play: inTestRunner(welcomePlay),
};

// ── Compact coachmark (no backdrop) ────────────────────────────────────────
// Without a backdrop the page keeps its look and the tour is a small card beside each target:
// the progress and the buttons share one row under the step text.

const compactPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  expect(canvas.getByText('Search everything')).toBeVisible();
  expect(canvasElement.querySelector('[data-part="backdrop"]')).toBeNull();
  expect(canvasElement.querySelector('[data-part="progress"]')).toHaveTextContent('1 of 3');
  await userEvent.click(canvasElement.querySelector('[data-part="next-button"]')!);
  await waitFor(() =>
    expect(canvasElement.querySelector('[data-part="progress"]')).toHaveTextContent('2 of 3'),
  );
};

export const TailwindCompact: Story = {
  name: 'Tailwind — Compact coachmark',
  parameters: { tailwind: true },
  args: {
    open: true,
    backdrop: false,
    stepPanelClass:
      'flex w-[240px] max-w-[calc(100vw-2rem)] flex-wrap items-center gap-2 rounded-lg border border-line bg-surface p-3 text-sm text-fg shadow-md outline-hidden',
    bodyClass: 'basis-full',
    progressClass: 'me-auto text-xs tabular-nums text-fg-subtle',
    controlsClass: 'flex flex-wrap gap-1',
    nextButtonClass:
      'inline-flex h-8 items-center justify-center rounded-md bg-accent px-2.5 text-[13px]/5 font-medium text-on-accent hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
    previousButtonClass:
      'inline-flex h-8 items-center justify-center rounded-md px-2.5 text-[13px]/5 font-medium text-fg enabled:hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50',
    skipButtonClass:
      'inline-flex h-8 items-center justify-center rounded-md px-2.5 text-[13px]/5 font-medium text-fg-muted hover:bg-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
  },
  render: (args) => html`
    ${STAGE_CSS}
    <style>
      .tw-tour-compact [data-empty-tortilla-component-name='tour-step'] [data-part='title'] {
        font-weight: 600;
        color: var(--demo-fg);
      }
      .tw-tour-compact [data-empty-tortilla-component-name='tour-step'] [data-part='description'] {
        font-size: 13px;
        line-height: 20px;
        color: var(--demo-fg-muted);
      }
    </style>
    <div class="tw-tour-compact">${stage('tour-stage')}${renderTour(args)}</div>
  `,
  play: inTestRunner(compactPlay),
};

export const CSSCompact: Story = {
  name: 'CSS — Compact coachmark',
  parameters: { tailwind: false },
  args: { open: true, backdrop: false },
  render: (args) => html`
    ${STAGE_CSS}
    <style>
      .css-tour-compact [data-part='step-panel'] {
        box-sizing: border-box;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
        width: 240px;
        max-width: calc(100vw - 32px);
        padding: 12px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        color: var(--demo-fg);
        box-shadow: var(--demo-shadow);
        font-size: 14px;
        line-height: 20px;
        outline: 2px solid transparent;
      }
      .css-tour-compact [data-part='step-panel'][hidden] {
        display: none;
      }
      .css-tour-compact [data-part='body'] {
        flex-basis: 100%;
      }
      .css-tour-compact [data-empty-tortilla-component-name='tour-step'] [data-part='title'] {
        font-weight: 600;
        color: var(--demo-fg);
      }
      .css-tour-compact [data-empty-tortilla-component-name='tour-step'] [data-part='description'] {
        font-size: 13px;
        line-height: 20px;
        color: var(--demo-fg-muted);
      }
      .css-tour-compact [data-part='progress'] {
        margin-inline-end: auto;
        font-size: 12px;
        line-height: 16px;
        font-variant-numeric: tabular-nums;
        color: var(--demo-fg-subtle);
      }
      .css-tour-compact [data-part='controls'] {
        display: flex;
        flex-wrap: wrap;
        gap: 4px;
      }
      .css-tour-compact [data-part='controls'] button {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        box-sizing: border-box;
        height: 32px;
        margin: 0;
        padding: 0 10px;
        border: 0;
        border-radius: var(--demo-radius);
        background: transparent;
        color: var(--demo-fg);
        font: inherit;
        font-size: 13px;
        font-weight: 500;
        line-height: 20px;
        cursor: pointer;
      }
      .css-tour-compact [data-part='controls'] button:enabled:hover {
        background: var(--demo-muted);
      }
      .css-tour-compact [data-part='controls'] button:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .css-tour-compact [data-part='controls'] button[data-part='skip-button'] {
        color: var(--demo-fg-muted);
      }
      .css-tour-compact [data-part='controls'] button[data-part='skip-button']:hover {
        color: var(--demo-fg);
      }
      .css-tour-compact [data-part='controls'] button[data-part='next-button'] {
        background: var(--demo-accent);
        color: var(--demo-on-accent);
      }
      .css-tour-compact [data-part='controls'] button[data-part='next-button']:hover {
        background: var(--demo-accent-hover);
      }
      .css-tour-compact [data-part='controls'] button[disabled] {
        opacity: 0.5;
        cursor: not-allowed;
      }
    </style>
    <div class="css-tour-compact">${stage('tour-stage')}${renderTour(args)}</div>
  `,
  play: inTestRunner(compactPlay),
};
