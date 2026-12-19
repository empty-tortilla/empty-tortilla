import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { useArgs } from 'storybook/preview-api';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner, themeColor } from '../../../story-utils';

const meta: Meta = {
  title: 'Feedback/Action Bar',
  component: 'empty-tortilla-action-bar',
  tags: ['autodocs'],
  args: {
    live: 'polite',
    count: 3,
    countLabel: '{count} selected',
    dismissLabel: 'Clear selection',
    dismissible: true,
    closeOnEscape: true,
    label: 'Selection actions',
    toolbar: false,
    onEmptyTortillaActionBarDismiss: fn(),
  },
  argTypes: {
    live: { control: 'select', options: ['polite', 'assertive', 'off'] },
    locale: { control: 'text' },
    count: { control: 'number' },
    open: { control: 'boolean' },
    countLabel: { control: 'object' },
    label: { control: 'text' },
    dismissible: { control: 'boolean' },
    dismissLabel: { control: 'text' },
    closeOnEscape: { control: 'boolean' },
    toolbar: { control: 'boolean' },
    outerClass: { control: 'text' },
    labelClass: { control: 'text' },
    actionsClass: { control: 'text' },
    dismissButtonClass: { control: 'text' },
  },
};
export default meta;
type Story = StoryObj;

const ACTIONS = html`
  <button slot="actions" data-a>Export</button>
  <button slot="actions" data-a>Archive</button>
  <button slot="actions" data-a>Delete</button>
`;

/** Every prop bound through args so any story's Controls panel works. */
const render = (
  args: Record<string, any>,
  actions: unknown = ACTIONS,
  onDismiss?: (e: Event) => void,
) => html`
  <empty-tortilla-action-bar
    .live=${args.live ?? 'polite'}
    .count=${args.count ?? 3}
    .open=${args.open}
    .locale=${args.locale}
    .countLabel=${args.countLabel ?? '{count} selected'}
    .label=${args.label ?? 'Selection actions'}
    .dismissible=${args.dismissible ?? true}
    .dismissLabel=${args.dismissLabel ?? 'Clear selection'}
    .closeOnEscape=${args.closeOnEscape ?? true}
    .toolbar=${args.toolbar ?? false}
    .outerClass=${args.outerClass}
    .labelClass=${args.labelClass}
    .actionsClass=${args.actionsClass}
    .dismissButtonClass=${args.dismissButtonClass}
    @emptyTortillaActionBarDismiss=${onDismiss ?? args.onEmptyTortillaActionBarDismiss}
  >
    ${actions}
  </empty-tortilla-action-bar>
`;

/**
 * The ✕ of the stories that have no selection of their own: it clears the selection the way a
 * host would, by writing `count: 0` back to the story's args, so the bar hides and the Controls
 * panel shows 0. Raise `count` there to bring the bar back. Called from a story's render.
 */
const useClearSelection = (args: Record<string, any>) => {
  const [, updateArgs] = useArgs();
  return (e: Event) => {
    args.onEmptyTortillaActionBarDismiss?.(e);
    updateArgs({ count: 0 });
  };
};

// ── Unstyled ───────────────────────────────────────────────────────────────
// A labelled group, its count text, the slotted actions and a dismiss button —
// no bar, no pill, no colour. The live region and the roles below are the whole
// of what the component contributes.

/**
 * Bare by design: a labelled group in the page flow with its count and plain buttons.
 * Press Escape inside the bar (Tab to Export first) to clear the selection: `count` goes to 0
 * and the bar hides. Raise `count` in the Controls panel to bring it back. The clear-selection
 * button is there too, but empty: the library draws no glyph, so bare markup leaves it with no
 * size. The styled stories give it its ✕.
 */
export const Default: Story = {
  render: (args) => render(args, ACTIONS, useClearSelection(args)),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('group', { name: 'Selection actions' })).toBeInTheDocument();
    expect(canvasElement.querySelector('[data-part="label"]')).toHaveTextContent('3 selected');
  }),
};

/**
 * The bar appears and disappears with the selection — and announces the count, because a bar
 * that arrives silently is invisible to a screen-reader user, who then has no idea an action
 * became available.
 */
export const AppearsWithSelection: Story = {
  name: 'Appears with the selection',
  args: { count: 0 },
  render: (args) => {
    // Lit event bindings rather than an inline <script>: Storybook re-inserts a story's script
    // tags through simulatePageLoad, where `document.currentScript` is null and the insert
    // throws — it surfaces as an unhandled error, not a test failure.
    const setCount = (e: Event, count: number) => {
      const root = (e.target as HTMLElement).closest('.ab-host')!;
      const bar = root.querySelector('empty-tortilla-action-bar') as HTMLElement & {
        count: number;
      };
      bar.count = count;
    };
    return html`
      <div class="ab-host">
        <p>
          <button id="ab-select" @click=${(e: Event) => setCount(e, 3)}>Select 3</button>
          <button id="ab-clear" @click=${(e: Event) => setCount(e, 0)}>Select none</button>
        </p>
        ${render(args, ACTIONS, (e: Event) => {
          args.onEmptyTortillaActionBarDismiss?.(e);
          setCount(e, 0);
        })}
      </div>
    `;
  },
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // The live region is mounted while the bar is hidden: one inserted at the same moment its
    // text appears is frequently missed, because screen readers watch regions that exist.
    const status = canvasElement.querySelector('[data-part="status"]')!;
    expect(status).toBeInTheDocument();
    expect(status).toHaveTextContent('');

    await userEvent.click(canvas.getByRole('button', { name: 'Select 3' }));
    await waitFor(() => expect(status).toHaveTextContent('3 selected'));
    expect(canvasElement.querySelector('[data-part="bar"]')).toBeVisible();

    await userEvent.click(canvas.getByRole('button', { name: 'Clear selection' }));
    await waitFor(() => expect(status).toHaveTextContent(''));
  }),
};

export const SingularPlural: Story = {
  name: 'Singular and plural',
  args: { count: 1, countLabel: { one: '{count} row selected', other: '{count} rows selected' } },
  render: (args) => render(args, ACTIONS, useClearSelection(args)),
  play: inTestRunner(async ({ canvasElement }) => {
    expect(canvasElement.querySelector('[data-part="label"]')).toHaveTextContent('1 row selected');
  }),
};

/**
 * The two bars look the same; Tab through them to tell them apart. In the first, a labelled
 * group, every action is its own tab stop. The second sets `toolbar`: one tab stop for the
 * whole bar, and the arrow keys move between its controls. `role="toolbar"` is opt-in because
 * it promises that roving focus, and a bar that claims the role without it is worse than one
 * that claims nothing.
 */
export const ToolbarRole: Story = {
  name: 'Group vs toolbar',
  render: (args) => {
    const clear = useClearSelection(args);
    return html`
      <p>Default — group</p>
      ${render(args, ACTIONS, clear)}
      <p>toolbar</p>
      ${render({ ...args, toolbar: true }, ACTIONS, clear)}
    `;
  },
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('group', { name: 'Selection actions' })).toBeInTheDocument();
    expect(canvas.getByRole('toolbar', { name: 'Selection actions' })).toBeInTheDocument();
  }),
};

// ── Styled (Tailwind / CSS pair) ───────────────────────────────────────────
// The floating pill a table shows once rows are selected. There is no `barClass`
// prop — the bar is an inner part — so Tailwind reaches it from `outerClass`
// with an arbitrary variant, which is also why the CSS twin can target
// `[data-part="bar"]` directly and read a little simpler.
//
// The pill is the demo theme's popup surface (surface, hairline border, popup shadow) and
// its actions are ghost buttons, so it reads as one family with the menus and toasts. On a
// narrow screen the actions wrap inside the pill instead of pushing it past the edge.

const TW_ACTION =
  'inline-flex h-8 items-center rounded-full px-3 text-sm font-medium text-fg hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    count: 12,
    outerClass:
      'font-sans [&_[data-part=bar]]:inline-flex [&_[data-part=bar]]:max-w-full [&_[data-part=bar]]:items-center [&_[data-part=bar]]:gap-3 [&_[data-part=bar]]:rounded-full [&_[data-part=bar]]:border [&_[data-part=bar]]:border-line [&_[data-part=bar]]:bg-surface [&_[data-part=bar]]:py-1.5 [&_[data-part=bar]]:pe-1.5 [&_[data-part=bar]]:ps-4 [&_[data-part=bar]]:text-fg [&_[data-part=bar]]:shadow-md',
    labelClass: 'whitespace-nowrap text-sm font-medium tabular-nums',
    actionsClass: 'flex min-w-0 flex-wrap gap-1 border-s border-line ps-3',
    // `before:content-['✕']`: the component ships the dismiss control as an empty
    // <button> — it has an accessible name but no glyph — so the visible mark is the
    // stylesheet's job. Without this the Tailwind story rendered a blank grey circle.
    dismissButtonClass:
      "grid size-8 shrink-0 place-items-center rounded-full bg-muted text-xs leading-none text-fg-muted before:content-['✕'] hover:bg-emphasis hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
  },
  render: (args) =>
    render(
      args,
      html`
        <button slot="actions" class=${TW_ACTION}>Export</button>
        <button slot="actions" class=${TW_ACTION}>Archive</button>
        <button slot="actions" class=${TW_ACTION}>Delete</button>
      `,
      useClearSelection(args),
    ),
  play: inTestRunner(async ({ canvasElement }) => {
    expect(canvasElement.querySelector('[data-part="label"]')).toHaveTextContent('12 selected');
    expect(canvasElement.querySelector('[data-part="dismiss-button"]')!.className).toContain(
      'rounded-full',
    );
  }),
};

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  // No Tailwind at all: these rules are the whole design.
  parameters: { tailwind: false },
  args: { count: 12, outerClass: 'ab' },
  render: (args) => html`
    <style>
      .ab {
        font-family:
          system-ui,
          -apple-system,
          'Segoe UI',
          sans-serif;
      }
      .ab [data-part='bar'] {
        display: inline-flex;
        box-sizing: border-box;
        max-width: 100%;
        align-items: center;
        gap: 12px;
        padding-block: 6px;
        padding-inline: 16px 6px;
        border: 1px solid var(--demo-line);
        border-radius: 9999px;
        background: var(--demo-surface);
        color: var(--demo-fg);
        box-shadow: var(--demo-shadow);
      }
      /* "display: inline-flex" above would beat the browser's own [hidden] rule and keep the
         bar on screen with nothing selected. */
      .ab [data-part='bar'][hidden] {
        display: none;
      }
      .ab [data-part='label'] {
        font-size: 14px;
        font-weight: 500;
        font-variant-numeric: tabular-nums;
        line-height: 20px;
        white-space: nowrap;
      }
      /* On a narrow screen the actions wrap inside their own box; the count and the dismiss
         button stay on either side of them. */
      .ab [data-part='actions'] {
        display: flex;
        flex-wrap: wrap;
        min-width: 0;
        gap: 4px;
        padding-inline-start: 12px;
        border-inline-start: 1px solid var(--demo-line);
      }
      .ab [data-part='actions'] button {
        display: inline-flex;
        align-items: center;
        box-sizing: border-box;
        height: 32px;
        padding: 0 12px;
        border: 0;
        border-radius: 9999px;
        background: transparent;
        color: var(--demo-fg);
        font: inherit;
        font-size: 14px;
        font-weight: 500;
        line-height: 20px;
        cursor: pointer;
      }
      .ab [data-part='actions'] button:hover {
        background: var(--demo-muted);
      }
      .ab [data-part='dismiss-button'] {
        display: grid;
        flex-shrink: 0;
        place-items: center;
        width: 32px;
        height: 32px;
        padding: 0;
        border: 0;
        border-radius: 9999px;
        background: var(--demo-muted);
        color: var(--demo-fg-muted);
        font: inherit;
        font-size: 12px;
        line-height: 1;
        cursor: pointer;
      }
      .ab [data-part='dismiss-button']:hover {
        background: var(--demo-emphasis);
        color: var(--demo-fg);
      }
      .ab [data-part='dismiss-button']::before {
        content: '✕';
      }
      .ab button:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
    </style>
    ${render(args, ACTIONS, useClearSelection(args))}
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    expect(canvasElement.querySelector('[data-part="label"]')).toHaveTextContent('12 selected');
    const bar = canvasElement.querySelector<HTMLElement>('[data-part="bar"]')!;
    // The popup surface of the demo theme, in whichever theme the canvas shows.
    expect(getComputedStyle(bar).backgroundColor).toBe(themeColor('--demo-surface'));
  }),
};

// ── Docked bar with a slotted label and dismiss (Tailwind / CSS pair) ──────
// The other layout the component supports: not a floating pill but a strip docked along the
// bottom of the list it acts on, with the `label` slot carrying "2 of 5 selected · Select all"
// and the `dismiss` slot replacing the built-in ✕ with a text "Clear" button. Ticking the rows
// drives `count`, so the bar appears with the first tick and goes with the last. A slotted
// dismiss control is the host's own button: the story wires it, and the bar's
// `emptyTortillaActionBarDismiss` (Escape inside the bar) clears the same way.

const FILES = [
  { name: 'Q3 report.pdf', kind: 'PDF' },
  { name: 'Invoices.xlsx', kind: 'Spreadsheet' },
  { name: 'Roadmap.key', kind: 'Presentation' },
  { name: 'Logo.svg', kind: 'Image' },
  { name: 'Contract.docx', kind: 'Document' },
];

interface DockedClasses {
  card?: string;
  list?: string;
  row?: string;
  box?: string;
  name?: string;
  kind?: string;
  count?: string;
  link?: string;
  action?: string;
  danger?: string;
  clear?: string;
}

const renderDocked = (args: Record<string, any>, c: DockedClasses = {}) => {
  const fmt = (n: number) => new Intl.NumberFormat(args.locale).format(n);
  const selected = Math.max(0, Math.min(args.count ?? 2, FILES.length));
  const rootOf = (e: Event) =>
    (e.currentTarget as HTMLElement).closest<HTMLElement>('[data-docked]')!;
  const sync = (root: HTMLElement) => {
    const n = root.querySelectorAll<HTMLInputElement>('[data-file]:checked').length;
    (root.querySelector('empty-tortilla-action-bar') as HTMLElement & { count: number }).count = n;
    root.querySelector('[data-selected-count]')!.textContent = fmt(n);
  };
  const setAll = (checked: boolean) => (e: Event) => {
    const root = rootOf(e);
    root
      .querySelectorAll<HTMLInputElement>('[data-file]')
      .forEach((box) => (box.checked = checked));
    sync(root);
  };
  return html`
    <div data-docked class=${c.card ?? ''}>
      <ul class=${c.list ?? ''} aria-label="Files">
        ${FILES.map(
          (f, i) => html`
            <li>
              <label class=${c.row ?? ''}>
                <input
                  type="checkbox"
                  data-file
                  class=${c.box ?? ''}
                  ?checked=${i < selected}
                  @change=${(e: Event) => sync(rootOf(e))}
                />
                <span class=${c.name ?? ''}>${f.name}</span>
                <span class=${c.kind ?? ''}>${f.kind}</span>
              </label>
            </li>
          `,
        )}
      </ul>
      ${render(
        { ...args, count: selected },
        html`
          <span slot="label"
            ><strong data-selected-count class=${c.count ?? ''}>${fmt(selected)}</strong> of
            ${fmt(FILES.length)} selected
            <button type="button" class=${c.link ?? ''} @click=${setAll(true)}>
              Select all
            </button></span
          >
          <button slot="actions" type="button" class=${c.action ?? ''}>Download</button>
          <button slot="actions" type="button" data-danger class=${c.danger ?? c.action ?? ''}>
            Delete
          </button>
          <button slot="dismiss" type="button" class=${c.clear ?? ''} @click=${setAll(false)}>
            Clear
          </button>
        `,
        (e: Event) => {
          args.onEmptyTortillaActionBarDismiss?.(e);
          setAll(false)(e);
        },
      )}
    </div>
  `;
};

const playDocked = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const bar = canvasElement.querySelector<HTMLElement>('[data-part="bar"]')!;
  const status = canvasElement.querySelector('[data-part="status"]')!;
  expect(bar).toBeVisible();
  expect(status).toHaveTextContent('2 files selected');
  await userEvent.click(canvas.getByRole('button', { name: 'Select all' }));
  await waitFor(() => expect(status).toHaveTextContent('5 files selected'));
  expect(canvasElement.querySelector('[data-selected-count]')).toHaveTextContent('5');
  await userEvent.click(canvas.getByRole('button', { name: 'Clear' }));
  await waitFor(() => expect(bar).not.toBeVisible());
  expect(canvasElement.querySelectorAll('[data-file]:checked')).toHaveLength(0);
};

const TW_DOCK_BTN =
  'inline-flex h-8 items-center rounded-md px-2.5 text-sm font-medium hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

export const TailwindDocked: Story = {
  name: 'Tailwind — Docked bar',
  parameters: { tailwind: true },
  args: {
    count: 2,
    countLabel: { one: '{count} file selected', other: '{count} files selected' },
    outerClass:
      '[&_[data-part=bar]]:flex [&_[data-part=bar]]:flex-wrap [&_[data-part=bar]]:items-center [&_[data-part=bar]]:gap-x-3 [&_[data-part=bar]]:gap-y-2 [&_[data-part=bar]]:border-t [&_[data-part=bar]]:border-line [&_[data-part=bar]]:bg-subtle [&_[data-part=bar]]:px-4 [&_[data-part=bar]]:py-2',
    labelClass: 'me-auto text-sm text-fg-muted tabular-nums',
    actionsClass: 'flex flex-wrap gap-1',
  },
  render: (args) =>
    renderDocked(args, {
      card: 'w-full max-w-lg overflow-hidden rounded-lg border border-line bg-surface font-sans text-fg',
      list: 'm-0 list-none divide-y divide-line p-0',
      row: 'flex min-h-11 cursor-pointer items-center gap-3 px-4 py-2 text-sm hover:bg-muted has-[:checked]:bg-accent-soft',
      box: 'h-4 w-4 shrink-0 cursor-pointer accent-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
      name: 'min-w-0 flex-1 font-medium',
      kind: 'text-xs text-fg-muted',
      count: 'font-semibold text-fg',
      link: 'ms-1 rounded-sm px-1 py-0.5 font-medium text-accent-fg underline underline-offset-2 hover:no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
      action: `${TW_DOCK_BTN} text-fg`,
      danger: `${TW_DOCK_BTN} text-danger-fg hover:bg-danger-soft`,
      clear:
        'inline-flex h-8 items-center rounded-md border border-line-strong bg-surface px-2.5 text-sm font-medium text-fg hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
    }),
  play: inTestRunner(playDocked),
};

export const CSSDocked: Story = {
  name: 'CSS — Docked bar',
  parameters: { tailwind: false },
  args: {
    count: 2,
    countLabel: { one: '{count} file selected', other: '{count} files selected' },
    outerClass: 'ab-dock-bar',
  },
  render: (args) => html`
    <style>
      .ab-dock {
        box-sizing: border-box;
        width: 100%;
        max-width: 512px;
        overflow: hidden;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        color: var(--demo-fg);
        font-family:
          system-ui,
          -apple-system,
          'Segoe UI',
          sans-serif;
        font-size: 14px;
        line-height: 20px;
      }
      .ab-dock ul {
        margin: 0;
        padding: 0;
        list-style: none;
      }
      .ab-dock li + li {
        border-top: 1px solid var(--demo-line);
      }
      .ab-dock label {
        display: flex;
        align-items: center;
        gap: 12px;
        box-sizing: border-box;
        min-height: 44px;
        padding: 8px 16px;
        cursor: pointer;
      }
      .ab-dock label:hover {
        background: var(--demo-muted);
      }
      .ab-dock label:has(:checked) {
        background: var(--demo-accent-soft);
      }
      .ab-dock input {
        flex-shrink: 0;
        width: 16px;
        height: 16px;
        margin: 0;
        accent-color: var(--demo-accent);
        cursor: pointer;
      }
      .ab-dock label > span:first-of-type {
        flex: 1;
        min-width: 0;
        font-weight: 500;
      }
      .ab-dock label > span:last-of-type {
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-muted);
      }
      .ab-dock [data-part='bar'] {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px 12px;
        padding: 8px 16px;
        border-top: 1px solid var(--demo-line);
        background: var(--demo-subtle);
      }
      /* "display: flex" above would beat the browser's own [hidden] rule and keep the bar on
         screen with nothing selected. */
      .ab-dock [data-part='bar'][hidden] {
        display: none;
      }
      .ab-dock [data-part='label'] {
        margin-inline-end: auto;
        color: var(--demo-fg-muted);
        font-variant-numeric: tabular-nums;
      }
      .ab-dock [data-part='label'] strong {
        font-weight: 600;
        color: var(--demo-fg);
      }
      .ab-dock [data-part='label'] button {
        margin-inline-start: 4px;
        padding: 2px 4px;
        border: 0;
        border-radius: var(--demo-radius-sm);
        background: none;
        color: var(--demo-accent-fg);
        font: inherit;
        font-weight: 500;
        text-decoration: underline;
        text-underline-offset: 2px;
        cursor: pointer;
      }
      .ab-dock [data-part='label'] button:hover {
        text-decoration: none;
      }
      .ab-dock [data-part='actions'] {
        display: flex;
        flex-wrap: wrap;
        gap: 4px;
      }
      .ab-dock [data-part='actions'] button,
      .ab-dock [data-part='dismiss-slot'] button {
        display: inline-flex;
        align-items: center;
        box-sizing: border-box;
        height: 32px;
        padding: 0 10px;
        border: 0;
        border-radius: var(--demo-radius);
        background: transparent;
        color: var(--demo-fg);
        font: inherit;
        font-weight: 500;
        cursor: pointer;
      }
      .ab-dock [data-part='actions'] button:hover {
        background: var(--demo-muted);
      }
      .ab-dock [data-part='actions'] button[data-danger] {
        color: var(--demo-danger-fg);
      }
      .ab-dock [data-part='actions'] button[data-danger]:hover {
        background: var(--demo-danger-soft);
      }
      .ab-dock [data-part='dismiss-slot'] button {
        border: 1px solid var(--demo-line-strong);
        background: var(--demo-surface);
      }
      .ab-dock [data-part='dismiss-slot'] button:hover {
        background: var(--demo-muted);
      }
      .ab-dock button:focus-visible,
      .ab-dock input:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
    </style>
    <div class="ab-dock">${renderDocked(args)}</div>
  `,
  play: inTestRunner(playDocked),
};
