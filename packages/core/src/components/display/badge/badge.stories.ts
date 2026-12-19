import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing } from 'lit';
import { expect, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Display/Badge',
  component: 'empty-tortilla-badge',
  tags: ['autodocs'],
  args: {
    label: 'New',
  },
  argTypes: {
    label: { control: 'text' },
    ariaLabel: { control: 'text' },
    role: { control: 'text' },
    outerClass: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

/**
 * Every prop bound through args so any story's Controls panel works.
 * `ariaLabel` only drives the component's auto role="img" side effect
 * (see badge.tsx); the actual accessible name still needs the native
 * `aria-label` attribute set alongside it, same as real consumer usage.
 */
const renderBadge = (args: Record<string, any>) => html`
  <empty-tortilla-badge
    .label=${args.label ?? 'New'}
    .ariaLabel=${args.ariaLabel}
    aria-label=${args.ariaLabel || nothing}
    .role=${args.role}
    .outerClass=${args.outerClass}
  ></empty-tortilla-badge>
`;

// ── Default ────────────────────────────────────────────────────────────────

/**
 * Bare by design: the library ships no styles, so a badge is plain text. The styled stories
 * below show what it becomes.
 */
export const Default: Story = {
  args: { label: 'New' },
  render: renderBadge,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('New')).toBeInTheDocument();
  }),
};

// ── With Count ─────────────────────────────────────────────────────────────

/** A number as the label. Bare, it looks like Default; the Count pair pins one to an icon. */
export const WithCount: Story = {
  args: { label: '42' },
  render: renderBadge,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('42')).toBeInTheDocument();
  }),
};

// ── With AriaLabel ─────────────────────────────────────────────────────────

/**
 * Looks the same as With Count: the difference is for screen readers. `ariaLabel` gives the
 * badge `role="img"` and the name "5 unread messages", so a bare "5" is announced with what
 * it counts.
 */
export const WithAriaLabel: Story = {
  args: { label: '5', ariaLabel: '5 unread messages' },
  render: renderBadge,
  play: inTestRunner(async ({ canvasElement }) => {
    const badge = canvasElement.querySelector('empty-tortilla-badge')!;
    expect(badge).toHaveAttribute('aria-label', '5 unread messages');
  }),
};

// ── With Status Role ────────────────────────────────────────────────────────

/**
 * Looks the same as Default: the difference is for screen readers. `role="status"` makes the
 * badge a polite live region, so a change to its text is announced without moving focus.
 */
export const WithStatusRole: Story = {
  name: 'Role — Status (live region)',
  args: { label: '3 notifications', role: 'status' },
  render: renderBadge,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('status')).toBeInTheDocument();
    expect(canvas.getByText('3 notifications')).toBeInTheDocument();
  }),
};

// ── Tailwind styled ────────────────────────────────────────────────────────
// Gallery story: 4 instances for comparison. The first is bound to args so
// Controls has a real effect; the other three stay fixed as visual context.

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    label: 'Primary',
    outerClass:
      'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-accent-soft text-accent-fg',
  },
  render: (args) => html`
    <div class="flex flex-wrap items-center gap-2 [&>empty-tortilla-badge]:flex">
      <empty-tortilla-badge
        .label=${args.label ?? 'Primary'}
        .ariaLabel=${args.ariaLabel}
        aria-label=${args.ariaLabel || nothing}
        .role=${args.role}
        .outerClass=${args.outerClass ??
        'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-accent-soft text-accent-fg'}
      ></empty-tortilla-badge>
      <empty-tortilla-badge
        label="Success"
        outer-class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-success-soft text-success-fg"
      ></empty-tortilla-badge>
      <empty-tortilla-badge
        label="Warning"
        outer-class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-warning-soft text-warning-fg"
      ></empty-tortilla-badge>
      <empty-tortilla-badge
        label="Error"
        outer-class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-danger-soft text-danger-fg"
      ></empty-tortilla-badge>
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Primary')).toBeInTheDocument();
    expect(canvas.getByText('Success')).toBeInTheDocument();
    expect(canvas.getByText('Warning')).toBeInTheDocument();
    expect(canvas.getByText('Error')).toBeInTheDocument();
  }),
};

// ── CSS styled ─────────────────────────────────────────────────────────────
// Gallery story: 4 instances for comparison — same first-instance-bound
// pattern as TailwindStyled above.

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  args: { label: 'Primary' },
  render: (args) => html`
    <style>
      .css-badge-demo {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
      }
      /* Flex hosts: an inline host would set each pill on a text line, whose height follows
         the page's line height rather than the pill's. */
      .css-badge-demo > empty-tortilla-badge {
        display: flex;
      }
      .css-badge-demo [data-empty-tortilla-component-name='badge'] {
        display: inline-flex;
        align-items: center;
        padding: 2px 10px;
        border-radius: 9999px;
        font-size: 12px;
        line-height: 16px;
        font-weight: 500;
        background: var(--demo-accent-soft);
        color: var(--demo-accent-fg);
      }
      .css-badge-demo .badge-success [data-empty-tortilla-component-name='badge'] {
        background: var(--demo-success-soft);
        color: var(--demo-success-fg);
      }
      .css-badge-demo .badge-warning [data-empty-tortilla-component-name='badge'] {
        background: var(--demo-warning-soft);
        color: var(--demo-warning-fg);
      }
      .css-badge-demo .badge-error [data-empty-tortilla-component-name='badge'] {
        background: var(--demo-danger-soft);
        color: var(--demo-danger-fg);
      }
    </style>
    <div class="css-badge-demo">
      <empty-tortilla-badge
        .label=${args.label ?? 'Primary'}
        .ariaLabel=${args.ariaLabel}
        aria-label=${args.ariaLabel || nothing}
        .role=${args.role}
        .outerClass=${args.outerClass}
      ></empty-tortilla-badge>
      <empty-tortilla-badge class="badge-success" label="Success"></empty-tortilla-badge>
      <empty-tortilla-badge class="badge-warning" label="Warning"></empty-tortilla-badge>
      <empty-tortilla-badge class="badge-error" label="Error"></empty-tortilla-badge>
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Primary')).toBeInTheDocument();
    expect(canvas.getByText('Success')).toBeInTheDocument();
  }),
};

// ── Count badge (Tailwind / CSS pair) ──────────────────────────────────────
// The other face of a badge: a number pinned to the corner of an icon button, and a count
// pill at the end of a navigation link. The pinned one is bound to args — its `ariaLabel`
// gives it role="img" and a name that says what the number counts, which the button then
// reads after its own label.

const BELL = html`<svg
  viewBox="0 0 24 24"
  width="20"
  height="20"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
  aria-hidden="true"
  focusable="false"
>
  <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
  <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
</svg>`;

const TW_COUNT_PINNED =
  'absolute -top-1.5 -end-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-danger px-1 text-[11px] font-semibold tabular-nums text-on-danger ring-2 ring-surface';

export const TailwindCount: Story = {
  name: 'Tailwind — Count',
  parameters: { tailwind: true },
  args: {
    label: '3',
    ariaLabel: '3 unread notifications',
    outerClass: TW_COUNT_PINNED,
  },
  render: (args) => html`
    <div class="flex flex-wrap items-center gap-6">
      <button
        type="button"
        class="relative inline-flex size-10 items-center justify-center rounded-md border border-line-strong bg-surface text-fg hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        ${BELL}
        <span class="sr-only">Notifications</span>
        ${renderBadge({ ...args, outerClass: args.outerClass ?? TW_COUNT_PINNED })}
      </button>
      <a
        href="#inbox"
        class="inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-fg hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        Inbox
        <empty-tortilla-badge
          class="flex"
          label="12"
          aria-label="12 unread"
          outer-class="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-accent-soft px-1.5 text-xs font-semibold tabular-nums text-accent-fg"
        ></empty-tortilla-badge>
      </a>
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // The pinned count is an image named by what it counts, read after the button's label.
    expect(canvas.getByRole('img', { name: '3 unread notifications' })).toBeInTheDocument();
    expect(canvas.getByRole('button')).toHaveAccessibleName('Notifications 3 unread notifications');
  }),
};

export const CSSCount: Story = {
  name: 'CSS — Count',
  parameters: { tailwind: false },
  args: { label: '3', ariaLabel: '3 unread notifications' },
  render: (args) => html`
    <style>
      .css-badge-count {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 24px;
      }
      .css-badge-count .bell {
        position: relative;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        box-sizing: border-box;
        inline-size: 40px;
        block-size: 40px;
        margin: 0;
        padding: 0;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
        color: var(--demo-fg);
        font: inherit;
        cursor: pointer;
      }
      .css-badge-count .inbox {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 8px 12px;
        border-radius: var(--demo-radius);
        color: var(--demo-fg);
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        text-decoration: none;
      }
      /* A flex box, not an inline one: an inline host would set the pill on a text line
         and drop it a pixel below the link's text. */
      .css-badge-count .inbox empty-tortilla-badge {
        display: flex;
      }
      .css-badge-count .bell:hover,
      .css-badge-count .inbox:hover {
        background: var(--demo-muted);
      }
      .css-badge-count .bell:focus-visible,
      .css-badge-count .inbox:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .css-badge-count .visually-hidden {
        position: absolute;
        inline-size: 1px;
        block-size: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }
      /* Both counts share the pill; the pinned one sits on the button's corner with a
         ring in the button's own surface colour, so it reads as cut out of the edge. */
      .css-badge-count [data-empty-tortilla-component-name='badge'] {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        box-sizing: border-box;
        block-size: 20px;
        min-inline-size: 20px;
        padding: 0 6px;
        border-radius: 9999px;
        background: var(--demo-accent-soft);
        color: var(--demo-accent-fg);
        font-size: 12px;
        line-height: 16px;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
      }
      .css-badge-count .bell [data-empty-tortilla-component-name='badge'] {
        position: absolute;
        inset-block-start: -6px;
        inset-inline-end: -6px;
        padding: 0 4px;
        background: var(--demo-danger);
        color: var(--demo-on-danger);
        font-size: 11px;
        box-shadow: 0 0 0 2px var(--demo-surface);
      }
    </style>
    <div class="css-badge-count">
      <button type="button" class="bell">
        ${BELL}
        <span class="visually-hidden">Notifications</span>
        ${renderBadge(args)}
      </button>
      <a href="#inbox" class="inbox">
        Inbox
        <empty-tortilla-badge label="12" aria-label="12 unread"></empty-tortilla-badge>
      </a>
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('img', { name: '3 unread notifications' })).toBeInTheDocument();
    expect(canvas.getByRole('button')).toHaveAccessibleName('Notifications 3 unread notifications');
  }),
};
