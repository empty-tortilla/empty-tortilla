import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const ACCOUNT = [
  { term: 'Plan', description: 'Pro (annual)' },
  { term: 'Seats', description: '12 of 25' },
  { term: 'Renews', description: '14 March 2027' },
  { term: 'Owner', description: 'ada@example.com' },
];

const meta: Meta = {
  title: 'Display/Descriptions',
  component: 'empty-tortilla-descriptions',
  tags: ['autodocs'],
  args: {
    columns: 1,
    gap: '0.75rem',
    items: ACCOUNT,
    layout: 'none',
    orientation: 'vertical',
  },
  argTypes: {
    items: {
      control: false,
      description: 'DescriptionItem[] — set via a story fixture, not a Controls text field',
    },
    orientation: { control: 'inline-radio', options: ['vertical', 'horizontal'] },
    layout: { control: 'inline-radio', options: ['none', 'grid'] },
    columns: { control: 'number' },
    gap: { control: 'text' },
    outerClass: { control: 'text' },
    itemClass: { control: 'text' },
    termClass: { control: 'text' },
    descriptionClass: { control: 'text' },
  },
};
export default meta;
type Story = StoryObj;

/** Every prop bound through args so any story's Controls panel works. */
const render = (args: Record<string, any>, slotted: unknown = '') => html`
  <empty-tortilla-descriptions
    .items=${args.items ?? ACCOUNT}
    .orientation=${args.orientation ?? 'vertical'}
    .layout=${args.layout ?? 'none'}
    .columns=${args.columns ?? 1}
    .gap=${args.gap ?? '0.75rem'}
    .outerClass=${args.outerClass}
    .itemClass=${args.itemClass}
    .termClass=${args.termClass}
    .descriptionClass=${args.descriptionClass}
  >
    ${slotted}
  </empty-tortilla-descriptions>
`;

/**
 * Bare by design: a real description list with no styles, each term on the line above its
 * value.
 */
export const Default: Story = {
  name: 'Semantics only',
  render: (args) => render(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const dl = canvasElement.querySelector('dl')!;
    // The component's whole reason to exist: a real description list, not a grid of divs.
    expect(dl.tagName).toBe('DL');
    expect(dl.querySelectorAll('dt')).toHaveLength(4);
    // With layout="none" it contributes no styling of its own.
    expect(dl.getAttribute('style')).toBeNull();
  }),
};

export const GridLayout: Story = {
  name: 'Opt-in grid',
  args: { layout: 'grid', columns: 2, gap: '1rem' },
  render: (args) => render(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const dl = canvasElement.querySelector('dl')!;
    expect(getComputedStyle(dl).display).toBe('grid');
    const pairs = canvasElement.querySelectorAll<HTMLElement>('[data-part="item"]');
    // Two tracks: the first and third pairs share a column, so they line up.
    expect(pairs[0]!.getBoundingClientRect().left).toBe(pairs[2]!.getBoundingClientRect().left);
    expect(pairs[1]!.getBoundingClientRect().left).toBeGreaterThan(
      pairs[0]!.getBoundingClientRect().left,
    );
  }),
};

/**
 * `orientation` is published as `data-orientation` on the `<dl>` and nothing else: the
 * side-by-side arrangement below is this story's own CSS, keyed on that attribute. Switch the
 * `orientation` control to `vertical` and the pairs stack, because the stylesheet only lays
 * out the horizontal case.
 */
export const Orientation: Story = {
  name: 'Horizontal pairs',
  args: { orientation: 'horizontal', layout: 'grid', columns: 1, gap: '0.5rem' },
  render: (args) => html`
    <style>
      /* Scoped under the wrapper: the task-list stories further down are horizontal too, and
         on a docs page every story shares one document. */
      .dl-horizontal-demo [data-orientation='horizontal'] [data-part='item'] {
        display: flex;
        gap: 12px;
        align-items: baseline;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
        font-size: 13px;
      }
      .dl-horizontal-demo [data-orientation='horizontal'] [data-part='term'] {
        flex: 0 0 96px;
        color: var(--demo-fg-muted);
      }
      .dl-horizontal-demo [data-orientation='horizontal'] [data-part='description'] {
        margin: 0;
        color: var(--demo-fg);
      }
    </style>
    <div class="dl-horizontal-demo">${render(args)}</div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const pair = canvasElement.querySelector('[data-part="item"]')!;
    const dt = pair.querySelector('dt')!.getBoundingClientRect();
    const dd = pair.querySelector('dd')!.getBoundingClientRect();
    // Side by side, not stacked.
    expect(dd.left).toBeGreaterThan(dt.left);
    expect(Math.abs(dd.top - dt.top)).toBeLessThan(4);
  }),
};

/**
 * Rich descriptions are *projected* into the `<dd>` through a named slot. There is no
 * `descriptions-item` child component, because a custom element between `<dl>` and its pair
 * breaks the list — see the component doc.
 */
export const RichContent: Story = {
  name: 'Rich content, projected',
  args: {
    items: [
      { term: 'Plan', description: 'Pro (annual)' },
      { term: 'Status', slot: 'status' },
      { term: 'Owner', slot: 'owner' },
    ],
  },
  render: (args) =>
    render(
      args,
      html`
        <empty-tortilla-status slot="status" status="online" label="Active"></empty-tortilla-status>
        <a slot="owner" href="#ada-lovelace">Ada Lovelace</a>
      `,
    ),
  play: inTestRunner(async ({ canvasElement }) => {
    const status = canvasElement.querySelector('empty-tortilla-status')!;
    const link = canvasElement.querySelector('a')!;
    // Both land inside a <dd>, where flow content is valid — not between the <dl> and its pair.
    expect(status.closest('dd')).not.toBeNull();
    expect(link.closest('dd')).not.toBeNull();
    expect(canvasElement.querySelector('dl > empty-tortilla-status')).toBeNull();
  }),
};

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    layout: 'grid',
    columns: 2,
    gap: '0',
    outerClass: 'm-0 max-w-xl overflow-hidden rounded-lg border border-line bg-surface font-sans',
    // Every pair draws the line under itself; the negative margin lets the last row's line
    // fall under the card's own border instead of doubling it.
    itemClass: '-mb-px border-b border-line px-5 py-4',
    termClass: 'mb-1 text-[11px] font-semibold uppercase tracking-wider text-fg-muted',
    descriptionClass: 'm-0 text-sm text-fg wrap-anywhere',
  },
  render: (args) => render(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const dl = canvasElement.querySelector('dl')!;
    expect(dl.className).toContain('rounded-lg');
    expect(canvasElement.querySelector('[data-part="term"]')!.className).toContain('uppercase');
  }),
};

export const CssStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  args: { layout: 'grid', columns: 2, gap: '0' },
  render: (args) => html`
    <style>
      .dl-card[data-empty-tortilla-component-name='descriptions'] {
        box-sizing: border-box;
        max-width: 36rem;
        margin: 0;
        overflow: hidden;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        font-family: ui-sans-serif, system-ui, sans-serif;
      }
      /* Every pair draws the line under itself; the negative margin lets the last row's line
         fall under the card's own border instead of doubling it. */
      .dl-card [data-part='item'] {
        margin-bottom: -1px;
        padding: 16px 20px;
        border-bottom: 1px solid var(--demo-line);
      }
      .dl-card [data-part='term'] {
        margin: 0 0 4px;
        font-size: 11px;
        font-weight: 600;
        line-height: 1.5;
        letter-spacing: 0.05em;
        text-transform: uppercase;
        color: var(--demo-fg-muted);
      }
      .dl-card [data-part='description'] {
        margin: 0;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg);
        overflow-wrap: anywhere;
      }
    </style>
    ${render({ ...args, outerClass: 'dl-card' })}
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const term = canvasElement.querySelector<HTMLElement>('[data-part="term"]')!;
    expect(getComputedStyle(term).textTransform).toBe('uppercase');
  }),
};

export const RightToLeft: Story = {
  name: 'Right to left',
  args: {
    items: [
      { term: 'الخطة', description: 'احترافية' },
      { term: 'المقاعد', description: '١٢' },
    ],
    layout: 'grid',
    columns: 1,
  },
  render: (args) => html`<div dir="rtl">${render(args)}</div>`,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('الخطة')).toBeInTheDocument();
    const dl = canvasElement.querySelector<HTMLElement>('dl')!;
    // Nothing here is physically positioned, so direction is inherited and simply works.
    expect(getComputedStyle(dl).direction).toBe('rtl');
  }),
};

// ── Task list (GOV.UK) ─────────────────────────────────────────────────────
// Host: descriptions. A task list is a list of task → status pairs, which is exactly what a
// `<dl>` says: each `<dt>` is the task (a link when it can be started, plain text when it
// cannot), each `<dd>` its status. The link's `aria-describedby` points at its status, so a
// screen reader reads "Company details, link, Completed" as one unit — the GOV.UK pattern.
// The linked term and the status badge are projected through `termSlot` / `slot`.

const TASKS = [
  { id: 'company', task: 'Company details', status: 'Completed', href: '#company' },
  { id: 'directors', task: 'Directors', status: 'Incomplete', href: '#directors' },
  { id: 'address', task: 'Registered address', status: 'Incomplete', href: '#address' },
  { id: 'payment', task: 'Pay and submit', status: 'Cannot start yet' },
];

const TASK_ITEMS = TASKS.map((t) => ({
  term: t.task,
  termSlot: t.href ? `task-${t.id}` : undefined,
  slot: `status-${t.id}`,
}));

const taskSlots = (classes: { link?: string; badge?: (status: string) => string } = {}) => html`
  ${TASKS.map(
    (t) => html`
      ${t.href
        ? html`<empty-tortilla-link
            slot="task-${t.id}"
            href=${t.href}
            label=${t.task}
            .ariaDescribedby=${`task-status-${t.id}`}
            .outerClass=${classes.link}
          ></empty-tortilla-link>`
        : ''}
      <empty-tortilla-badge
        slot="status-${t.id}"
        id="task-status-${t.id}"
        label=${t.status}
        data-status=${t.status === 'Completed'
          ? 'completed'
          : t.status === 'Incomplete'
            ? 'incomplete'
            : 'blocked'}
        .outerClass=${classes.badge?.(t.status)}
      ></empty-tortilla-badge>
    `,
  )}
`;

const taskListPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const link = canvas.getByRole('link', { name: 'Company details' });
  expect(link).toHaveAttribute('aria-describedby', 'task-status-company');
  expect(link.closest('dt')).not.toBeNull();
  // A task that cannot start yet is plain text, not a link.
  expect(canvas.queryByRole('link', { name: 'Pay and submit' })).toBeNull();
  expect(canvas.getByText('Cannot start yet').closest('dd')).not.toBeNull();
};

export const TailwindTaskList: Story = {
  name: 'Tailwind — Task list',
  parameters: { tailwind: true },
  args: {
    items: TASK_ITEMS,
    orientation: 'horizontal',
    outerClass: 'm-0 max-w-xl border-t border-line font-sans',
    itemClass: 'flex items-center justify-between gap-4 border-b border-line py-3',
    termClass: 'text-sm text-fg',
    descriptionClass: 'm-0 shrink-0 text-sm',
  },
  render: (args) => html`
    <h2 class="mb-3 font-sans text-lg font-bold text-fg">Register your company</h2>
    ${render(
      args,
      taskSlots({
        link: 'rounded-sm text-accent-fg underline underline-offset-2 hover:decoration-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
        badge: (status) =>
          status === 'Completed'
            ? 'text-sm text-fg'
            : status === 'Incomplete'
              ? 'block rounded-sm bg-info-soft px-2 py-0.5 text-xs font-medium text-info-fg'
              : 'text-sm text-fg-subtle',
      }),
    )}
  `,
  play: inTestRunner(taskListPlay),
};

export const CssTaskList: Story = {
  name: 'CSS — Task list',
  parameters: { tailwind: false },
  args: { items: TASK_ITEMS, orientation: 'horizontal' },
  render: (args) => html`
    <style>
      .css-task-list {
        max-width: 36rem;
        font-family: ui-sans-serif, system-ui, sans-serif;
      }
      .css-task-list h2 {
        margin: 0 0 12px;
        font-size: 18px;
        font-weight: 700;
        line-height: 28px;
        color: var(--demo-fg);
      }
      .css-task-list [data-empty-tortilla-component-name='descriptions'] {
        margin: 0;
        border-top: 1px solid var(--demo-line);
      }
      .css-task-list [data-part='item'] {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        padding: 12px 0;
        border-bottom: 1px solid var(--demo-line);
      }
      .css-task-list [data-part='term'] {
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg);
      }
      .css-task-list [data-part='description'] {
        margin: 0;
        flex-shrink: 0;
        font-size: 14px;
        line-height: 20px;
      }
      .css-task-list [data-part='term'] a {
        border-radius: var(--demo-radius-sm);
        color: var(--demo-accent-fg);
        text-decoration: underline;
        text-underline-offset: 2px;
      }
      .css-task-list [data-part='term'] a:hover {
        text-decoration-thickness: 2px;
      }
      .css-task-list [data-part='term'] a:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      /* A block, not an inline-block: on a text line the tag would sit a pixel below the
         task's text. */
      .css-task-list empty-tortilla-badge[data-status='incomplete'] > * {
        display: block;
        padding: 2px 8px;
        border-radius: var(--demo-radius-sm);
        background: var(--demo-info-soft);
        color: var(--demo-info-fg);
        font-size: 12px;
        line-height: 16px;
        font-weight: 500;
      }
      .css-task-list empty-tortilla-badge[data-status='blocked'] {
        color: var(--demo-fg-subtle);
      }
    </style>
    <div class="css-task-list">
      <h2>Register your company</h2>
      ${render(args, taskSlots())}
    </div>
  `,
  play: inTestRunner(taskListPlay),
};
