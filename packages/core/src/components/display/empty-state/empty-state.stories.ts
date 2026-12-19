import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, svg } from 'lit';
import { expect, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Display/EmptyState',
  component: 'empty-tortilla-empty-state',
  tags: ['autodocs'],
  args: {
    live: 'off',
    status: 'empty',
  },
  argTypes: {
    heading: { control: 'text' },
    description: { control: 'text' },
    live: { control: 'select', options: ['polite', 'assertive', 'off'] },
    status: { control: 'select', options: ['empty', 'success', 'error', 'warning', 'info'] },
    outerClass: { control: 'text' },
    iconClass: { control: 'text' },
    titleClass: { control: 'text' },
    descriptionClass: { control: 'text' },
    actionsClass: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

// Every prop bound through args so any story's Controls panel works.
// No unconditional slot/child expression is interpolated here (matches kbd/fieldset):
// `heading`/`description` have real fallback content paths via
// `<slot>{prop}</slot>`. Stories demonstrating the pure `icon`/`actions` slots (no prop
// counterpart, same exception card.stories.ts documents for its own children) use their
// own bespoke templates instead of this shared helper.
const renderEmptyState = (args: Record<string, any>) => html`
  <empty-tortilla-empty-state
    .heading=${args.heading}
    .description=${args.description}
    .live=${args.live ?? 'off'}
    .status=${args.status}
    .outerClass=${args.outerClass}
    .iconClass=${args.iconClass}
    .titleClass=${args.titleClass}
    .descriptionClass=${args.descriptionClass}
    .actionsClass=${args.actionsClass}
  ></empty-tortilla-empty-state>
`;

// ── Default (title only) ──────────────────────────────────────────────────

/**
 * Bare by design: just the heading as plain text, with no icon, no actions and no styles.
 */
export const Default: Story = {
  args: { heading: 'No results' },
  render: renderEmptyState,
  play: inTestRunner(async ({ canvasElement }) => {
    const root = canvasElement.querySelector('[data-empty-tortilla-component-name="empty-state"]')!;
    expect(root.querySelector('[data-part="title"]')!.textContent).toContain('No results');
    expect(root.querySelector('[data-part="icon"]')).toBeNull();
    expect(root.querySelector('[data-part="actions"]')).toBeNull();
  }),
};

// ── With description ───────────────────────────────────────────────────────

export const WithDescription: Story = {
  args: { heading: 'No results', description: 'Try a different search term.' },
  render: renderEmptyState,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Try a different search term.')).toBeInTheDocument();
  }),
};

// ── Full (icon, description, actions) ───────────────────────────────────────

export const Full: Story = {
  args: { heading: 'No results', description: 'Try a different search term.' },
  render: (args) => html`
    <empty-tortilla-empty-state
      .heading=${args.heading ?? 'No results'}
      .description=${args.description ?? 'Try a different search term.'}
      .live=${args.live ?? 'off'}
      .status=${args.status}
      .outerClass=${args.outerClass}
      .iconClass=${args.iconClass}
      .titleClass=${args.titleClass}
      .descriptionClass=${args.descriptionClass}
      .actionsClass=${args.actionsClass}
    >
      <span slot="icon" aria-hidden="true" style="font-size: 2rem;">📭</span>
      <button slot="actions">Clear filters</button>
    </empty-tortilla-empty-state>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('📭')).toBeInTheDocument();
    expect(canvas.getByRole('button', { name: 'Clear filters' })).toBeInTheDocument();
  }),
};

// ── Live ─────────────────────────────────────────────────────────────────

/**
 * Looks the same as With description: the difference is for screen readers. `live="polite"`
 * makes it a status region, so an empty state that replaces content (a search that just
 * returned nothing) is announced when it appears.
 */
export const Live: Story = {
  args: { heading: 'No results', description: 'Try a different search term.', live: 'polite' },
  render: renderEmptyState,
  play: inTestRunner(async ({ canvasElement }) => {
    const root = canvasElement.querySelector('[data-empty-tortilla-component-name="empty-state"]')!;
    expect(root).toHaveAttribute('role', 'status');
    expect(root).toHaveAttribute('aria-live', 'polite');
  }),
};

// ── Status ───────────────────────────────────────────────────────────────

/**
 * A result or status page is this same markup. `status` sets `data-status` for your
 * stylesheet to colour (this story is unstyled, so nothing changes on screen), and `live`
 * says how urgently it is announced: `assertive` interrupts (`role="alert"`), right for an
 * error; `polite` waits for a pause (`role="status"`).
 */
export const Status: Story = {
  args: {
    heading: 'Payment failed',
    description: 'Your card was declined. No charge was made.',
    status: 'error',
    live: 'assertive',
  },
  render: (args) => html`
    <empty-tortilla-empty-state
      .heading=${args.heading ?? 'Payment failed'}
      .description=${args.description ?? 'Your card was declined. No charge was made.'}
      .live=${args.live ?? 'off'}
      .status=${args.status}
      .outerClass=${args.outerClass}
      .iconClass=${args.iconClass}
      .titleClass=${args.titleClass}
      .descriptionClass=${args.descriptionClass}
      .actionsClass=${args.actionsClass}
    >
      <span slot="icon" aria-hidden="true" style="font-size: 2rem;">⚠️</span>
      <button slot="actions">Try again</button>
    </empty-tortilla-empty-state>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const root = canvasElement.querySelector('[data-empty-tortilla-component-name="empty-state"]')!;
    expect(root).toHaveAttribute('data-status', 'error');
    expect(root).toHaveAttribute('role', 'alert');
    expect(root).toHaveAttribute('aria-live', 'assertive');
    expect(within(canvasElement).getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  }),
};

// ── Tailwind styled ────────────────────────────────────────────────────────

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    heading: 'No results',
    description: "Try adjusting your search or filters to find what you're looking for.",
    outerClass: 'flex flex-col items-center gap-2 py-12 px-6 text-center',
    iconClass: 'mb-2 grid size-12 place-items-center rounded-full bg-muted text-fg-muted',
    titleClass: 'text-base font-semibold text-fg',
    descriptionClass: 'text-sm text-fg-muted max-w-sm',
    actionsClass: 'mt-2',
  },
  render: (args) => html`
    <empty-tortilla-empty-state
      .heading=${args.heading ?? 'No results'}
      .description=${args.description ??
      "Try adjusting your search or filters to find what you're looking for."}
      .live=${args.live ?? 'off'}
      .status=${args.status}
      .outerClass=${args.outerClass ?? 'flex flex-col items-center gap-2 py-12 px-6 text-center'}
      .iconClass=${args.iconClass ??
      'mb-2 grid size-12 place-items-center rounded-full bg-muted text-fg-muted'}
      .titleClass=${args.titleClass ?? 'text-base font-semibold text-fg'}
      .descriptionClass=${args.descriptionClass ?? 'text-sm text-fg-muted max-w-sm'}
      .actionsClass=${args.actionsClass ?? 'mt-2'}
    >
      <span slot="icon">${statusGlyph('empty')}</span>
      <button
        slot="actions"
        type="button"
        class="inline-flex h-9 cursor-pointer items-center rounded-md bg-accent px-3 text-sm font-medium text-on-accent hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        Clear filters
      </button>
    </empty-tortilla-empty-state>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('button', { name: 'Clear filters' })).toBeInTheDocument();
  }),
};

// ── CSS styled ─────────────────────────────────────────────────────────────

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  args: {
    heading: 'No results',
    description: "Try adjusting your search or filters to find what you're looking for.",
  },
  render: (args) => html`
    <style>
      .css-empty-state-demo [data-empty-tortilla-component-name='empty-state'] {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 8px;
        padding: 48px 24px;
        text-align: center;
      }
      /* The glyph in a muted circle, as on the status page below. */
      .css-empty-state-demo [data-part='icon'] {
        display: grid;
        place-items: center;
        width: 48px;
        height: 48px;
        margin-bottom: 8px;
        border-radius: 9999px;
        background: var(--demo-muted);
        color: var(--demo-fg-muted);
      }
      .css-empty-state-demo [data-part='icon'] svg {
        display: block;
      }
      .css-empty-state-demo [data-part='title'] {
        font-size: 16px;
        font-weight: 600;
        line-height: 24px;
        color: var(--demo-fg);
      }
      .css-empty-state-demo [data-part='description'] {
        max-width: 24rem;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg-muted);
      }
      .css-empty-state-demo [data-part='actions'] {
        margin-top: 8px;
      }
      .css-empty-state-demo button {
        display: inline-flex;
        align-items: center;
        box-sizing: border-box;
        height: 36px;
        margin: 0;
        padding: 0 12px;
        border: none;
        border-radius: var(--demo-radius);
        background: var(--demo-accent);
        color: var(--demo-on-accent);
        font: inherit;
        font-size: 14px;
        font-weight: 500;
        line-height: 20px;
        cursor: pointer;
      }
      .css-empty-state-demo button:hover {
        background: var(--demo-accent-hover);
      }
      .css-empty-state-demo button:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
    </style>
    <div class="css-empty-state-demo">
      <empty-tortilla-empty-state
        .heading=${args.heading ?? 'No results'}
        .description=${args.description ??
        "Try adjusting your search or filters to find what you're looking for."}
        .live=${args.live ?? 'off'}
        .status=${args.status}
        .outerClass=${args.outerClass}
        .iconClass=${args.iconClass}
        .titleClass=${args.titleClass}
        .descriptionClass=${args.descriptionClass}
        .actionsClass=${args.actionsClass}
      >
        <span slot="icon">${statusGlyph('empty')}</span>
        <button slot="actions" type="button">Clear filters</button>
      </empty-tortilla-empty-state>
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('button', { name: 'Clear filters' })).toBeInTheDocument();
  }),
};

// ── Status page ────────────────────────────────────────────────────────────
// The other big use of this component: a result page that replaces what the reader was
// doing — a payment that failed, an import that finished. Same markup as an empty list; the
// design keys off `data-status`, so switching the `status` control repaints the badge and
// swaps its glyph (the glyph, not the colour alone, says which state it is). An error with
// `live="assertive"` interrupts (`role="alert"`).

const STATUS_GLYPHS: Record<string, unknown> = {
  empty: svg`<path d="M3 13h5l1.5 2h5l1.5-2h5" /><path d="M5.5 5h13L21 13v6H3v-6z" />`,
  success: svg`<circle cx="12" cy="12" r="9" /><path d="m8.5 12.5 2.5 2.5 4.5-5" />`,
  error: svg`<circle cx="12" cy="12" r="9" /><path d="m15 9-6 6M9 9l6 6" />`,
  warning: svg`<path d="M12 3.5 2.5 20h19z" /><path d="M12 10v4M12 17h.01" />`,
  info: svg`<circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" />`,
};

const statusGlyph = (status: string | undefined) =>
  html`<svg
    viewBox="0 0 24 24"
    width="24"
    height="24"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    ${STATUS_GLYPHS[status ?? 'empty'] ?? STATUS_GLYPHS.empty}
  </svg>`;

const statusPagePlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const root = canvasElement.querySelector('[data-empty-tortilla-component-name="empty-state"]')!;
  expect(root).toHaveAttribute('data-status', 'error');
  expect(root).toHaveAttribute('role', 'alert');
  const canvas = within(canvasElement);
  expect(canvas.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  expect(canvas.getByRole('button', { name: 'Use another card' })).toBeInTheDocument();
};

const STATUS_PAGE_ARGS = {
  heading: 'Payment failed',
  description:
    'Your card was declined and you have not been charged. Try again or use another card.',
  status: 'error',
  live: 'assertive',
};

export const TailwindStatusPage: Story = {
  name: 'Tailwind — Status page',
  parameters: { tailwind: true },
  args: {
    ...STATUS_PAGE_ARGS,
    outerClass:
      'group mx-auto flex max-w-md flex-col items-center gap-2 px-6 py-12 text-center font-sans',
    iconClass:
      'mb-2 grid size-12 place-items-center rounded-full bg-muted text-fg-muted group-data-[status=error]:bg-danger-soft group-data-[status=error]:text-danger-fg group-data-[status=success]:bg-success-soft group-data-[status=success]:text-success-fg group-data-[status=warning]:bg-warning-soft group-data-[status=warning]:text-warning-fg group-data-[status=info]:bg-info-soft group-data-[status=info]:text-info-fg',
    titleClass: 'text-lg font-semibold text-fg',
    descriptionClass: 'max-w-sm text-sm text-fg-muted',
    actionsClass: 'mt-4 flex flex-wrap justify-center gap-2',
  },
  render: (args) => html`
    <empty-tortilla-empty-state
      .heading=${args.heading}
      .description=${args.description}
      .live=${args.live ?? 'off'}
      .status=${args.status}
      .outerClass=${args.outerClass}
      .iconClass=${args.iconClass}
      .titleClass=${args.titleClass}
      .descriptionClass=${args.descriptionClass}
      .actionsClass=${args.actionsClass}
    >
      <span slot="icon">${statusGlyph(args.status)}</span>
      <div slot="actions" class="contents">
        <button
          type="button"
          class="inline-flex h-9 cursor-pointer items-center rounded-md border border-transparent bg-accent px-3 text-sm font-medium text-on-accent hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Try again
        </button>
        <button
          type="button"
          class="inline-flex h-9 cursor-pointer items-center rounded-md border border-line-strong bg-surface px-3 text-sm font-medium text-fg hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Use another card
        </button>
      </div>
    </empty-tortilla-empty-state>
  `,
  play: inTestRunner(statusPagePlay),
};

export const CSSStatusPage: Story = {
  name: 'CSS — Status page',
  parameters: { tailwind: false },
  args: STATUS_PAGE_ARGS,
  render: (args) => html`
    <style>
      .css-status-page [data-empty-tortilla-component-name='empty-state'] {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 8px;
        max-width: 28rem;
        margin: 0 auto;
        padding: 48px 24px;
        font-family: ui-sans-serif, system-ui, sans-serif;
        text-align: center;
      }
      .css-status-page [data-part='icon'] {
        display: grid;
        place-items: center;
        width: 48px;
        height: 48px;
        margin-bottom: 8px;
        border-radius: 9999px;
        background: var(--demo-muted);
        color: var(--demo-fg-muted);
      }
      .css-status-page [data-part='icon'] svg {
        display: block;
      }
      .css-status-page [data-status='error'] [data-part='icon'] {
        background: var(--demo-danger-soft);
        color: var(--demo-danger-fg);
      }
      .css-status-page [data-status='success'] [data-part='icon'] {
        background: var(--demo-success-soft);
        color: var(--demo-success-fg);
      }
      .css-status-page [data-status='warning'] [data-part='icon'] {
        background: var(--demo-warning-soft);
        color: var(--demo-warning-fg);
      }
      .css-status-page [data-status='info'] [data-part='icon'] {
        background: var(--demo-info-soft);
        color: var(--demo-info-fg);
      }
      .css-status-page [data-part='title'] {
        font-size: 18px;
        font-weight: 600;
        line-height: 28px;
        color: var(--demo-fg);
      }
      .css-status-page [data-part='description'] {
        max-width: 24rem;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg-muted);
      }
      .css-status-page [data-part='actions'] {
        display: flex;
        flex-wrap: wrap;
        justify-content: center;
        gap: 8px;
        margin-top: 16px;
      }
      .css-status-page [data-part='actions'] > div {
        display: contents;
      }
      /* Both buttons share the row, so they share its 36 px height. */
      .css-status-page button {
        display: inline-flex;
        align-items: center;
        box-sizing: border-box;
        height: 36px;
        margin: 0;
        padding: 0 12px;
        border: 1px solid transparent;
        border-radius: var(--demo-radius);
        background: var(--demo-accent);
        color: var(--demo-on-accent);
        font: inherit;
        font-size: 14px;
        font-weight: 500;
        line-height: 20px;
        cursor: pointer;
      }
      .css-status-page button:hover {
        background: var(--demo-accent-hover);
      }
      .css-status-page button.secondary {
        border-color: var(--demo-line-strong);
        background: var(--demo-surface);
        color: var(--demo-fg);
      }
      .css-status-page button.secondary:hover {
        background: var(--demo-muted);
      }
      .css-status-page button:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
    </style>
    <div class="css-status-page">
      <empty-tortilla-empty-state
        .heading=${args.heading}
        .description=${args.description}
        .live=${args.live ?? 'off'}
        .status=${args.status}
        .outerClass=${args.outerClass}
        .iconClass=${args.iconClass}
        .titleClass=${args.titleClass}
        .descriptionClass=${args.descriptionClass}
        .actionsClass=${args.actionsClass}
      >
        <span slot="icon">${statusGlyph(args.status)}</span>
        <div slot="actions">
          <button type="button">Try again</button>
          <button type="button" class="secondary">Use another card</button>
        </div>
      </empty-tortilla-empty-state>
    </div>
  `,
  play: inTestRunner(statusPagePlay),
};
