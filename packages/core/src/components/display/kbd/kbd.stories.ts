import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Display/Kbd',
  component: 'empty-tortilla-kbd',
  tags: ['autodocs'],
  argTypes: {
    label: { control: 'text' },
    ariaLabel: { control: 'text' },
    outerClass: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

// Every prop bound through args so any story's Controls panel works.
// No child/slot expression is interpolated (matches chip/link): passing
// `.label` alone lets the component's own `<slot>{label}</slot>` fallback render.
const renderKbd = (args: Record<string, any>) => html`
  <empty-tortilla-kbd
    .label=${args.label}
    .ariaLabel=${args.ariaLabel}
    .outerClass=${args.outerClass}
  ></empty-tortilla-kbd>
`;

// ── Default ────────────────────────────────────────────────────────────────

/**
 * Bare by design: a plain `<kbd>` element with no styles.
 */
export const Default: Story = {
  args: { label: '⌘K' },
  render: renderKbd,
  play: inTestRunner(async ({ canvasElement }) => {
    const root = canvasElement.querySelector('[data-empty-tortilla-component-name="kbd"]')!;
    expect(root.tagName).toBe('KBD');
    expect(root.textContent).toContain('⌘K');
  }),
};

// ── With aria-label ────────────────────────────────────────────────────────

/**
 * Looks the same as Default: the difference is for screen readers. `ariaLabel` replaces the
 * glyphs with a spoken form, so "⌘K" is read as "Command K" instead of symbol names.
 */
export const WithAriaLabel: Story = {
  args: { label: '⌘K', ariaLabel: 'Command K' },
  render: renderKbd,
  play: inTestRunner(async ({ canvasElement }) => {
    const root = canvasElement.querySelector('[data-empty-tortilla-component-name="kbd"]')!;
    // The spoken form is visually hidden text beside the `aria-hidden` glyphs: a `<kbd>` has
    // no role, so an `aria-label` on it would be prohibited and ignored.
    expect(root).not.toHaveAttribute('aria-label');
    expect(root.querySelector('[data-part="spoken-label"]')).toHaveTextContent('Command K');
    expect(root.querySelector('[data-part="keys"]')).toHaveAttribute('aria-hidden', 'true');
  }),
};

// ── Tailwind styled ────────────────────────────────────────────────────────
// Gallery story: a row of key combos for comparison. The first is bound to
// args so Controls has a real effect; the rest stay fixed as visual context.

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    label: '⌘K',
    outerClass:
      'inline-flex items-center justify-center min-w-[1.5rem] px-1.5 py-0.5 rounded-sm border border-line-strong bg-subtle text-fg text-xs font-mono font-medium',
  },
  render: (args) => html`
    <div class="flex flex-wrap items-center gap-2 [&>empty-tortilla-kbd]:flex">
      ${renderKbd(args)}
      <empty-tortilla-kbd
        label="Ctrl"
        outer-class="inline-flex items-center justify-center min-w-[1.5rem] px-1.5 py-0.5 rounded-sm border border-line-strong bg-subtle text-fg text-xs font-mono font-medium"
      ></empty-tortilla-kbd>
      <empty-tortilla-kbd
        label="Esc"
        outer-class="inline-flex items-center justify-center min-w-[1.5rem] px-1.5 py-0.5 rounded-sm border border-line-strong bg-subtle text-fg text-xs font-mono font-medium"
      ></empty-tortilla-kbd>
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Ctrl')).toBeInTheDocument();
  }),
};

// ── CSS styled ─────────────────────────────────────────────────────────────
// Gallery story: same first-instance-bound pattern as TailwindStyled above.

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  args: { label: '⌘K' },
  render: (args) => html`
    <style>
      .css-kbd-demo {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
        line-height: 1.5;
      }
      /* The host is the flex item: as a flex box itself it holds the key with no line box
         around it, so the key is centred on the row instead of sitting on a baseline. */
      .css-kbd-demo > empty-tortilla-kbd {
        display: flex;
      }
      .css-kbd-demo [data-empty-tortilla-component-name='kbd'] {
        box-sizing: border-box;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: 24px;
        padding: 2px 6px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius-sm);
        background: var(--demo-subtle);
        color: var(--demo-fg);
        font-family:
          ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New',
          monospace;
        font-size: 12px;
        font-weight: 500;
        line-height: 16px;
      }
    </style>
    <div class="css-kbd-demo">
      ${renderKbd(args)}
      <empty-tortilla-kbd label="Ctrl"></empty-tortilla-kbd>
      <empty-tortilla-kbd label="Esc"></empty-tortilla-kbd>
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Ctrl')).toBeInTheDocument();
  }),
};

// ── Key combinations ───────────────────────────────────────────────────────
// A shortcuts sheet: each action next to the keys that run it. A combination is several keys
// pressed together, so each key is its own kbd with a plus between them; the first key is
// bound to the controls (its spoken form is the `ariaLabel` prop), the rest are fixed context.

const SHORTCUTS: { action: string; keys: string[] }[] = [
  { action: 'Open the command palette', keys: ['⌘', 'K'] },
  { action: 'Search all files', keys: ['Ctrl', 'Shift', 'F'] },
  { action: 'Close the panel', keys: ['Esc'] },
];

const SHORTCUTS_ARGS = { label: '⌘', ariaLabel: 'Command' };

const shortcutsPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const keys = canvasElement.querySelectorAll('[data-empty-tortilla-component-name="kbd"]');
  expect(keys).toHaveLength(6);
  expect(keys[0].querySelector('[data-part="spoken-label"]')).toHaveTextContent('Command');
  expect(within(canvasElement).getByText('Search all files')).toBeInTheDocument();
};

/** The rows; `key` renders one key, the first row's first key comes from args. */
const shortcutRows = (
  args: Record<string, any>,
  key: (label: string, bound: boolean) => unknown,
  classes: { row?: string; keys?: string; plus?: string } = {},
) =>
  SHORTCUTS.map(
    (s, row) => html`
      <li class=${classes.row ?? ''}>
        <span>${s.action}</span>
        <span class=${classes.keys ?? ''}>
          ${s.keys.map(
            (k, i) =>
              html`${i > 0 ? html`<span class=${classes.plus ?? ''}>+</span>` : ''}${key(
                row === 0 && i === 0 ? (args.label ?? k) : k,
                row === 0 && i === 0,
              )}`,
          )}
        </span>
      </li>
    `,
  );

const TW_KEY =
  'inline-flex min-w-[1.5rem] items-center justify-center rounded-sm border border-line-strong bg-subtle px-1.5 py-0.5 font-mono text-xs font-medium text-fg';

export const TailwindShortcuts: Story = {
  name: 'Tailwind — Key combinations',
  parameters: { tailwind: true },
  args: { ...SHORTCUTS_ARGS, outerClass: TW_KEY },
  render: (args) => html`
    <section class="w-full max-w-md rounded-lg border border-line bg-surface font-sans">
      <h2 class="border-b border-line px-4 py-3 text-sm font-semibold text-fg">
        Keyboard shortcuts
      </h2>
      <ul class="m-0 list-none divide-y divide-line p-0">
        ${shortcutRows(
          args,
          (label, bound) =>
            bound
              ? renderKbd({ ...args, label })
              : html`<empty-tortilla-kbd
                  label=${label}
                  outer-class=${TW_KEY}
                ></empty-tortilla-kbd>`,
          {
            row: 'flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-2.5 text-sm text-fg-muted',
            keys: 'inline-flex items-center gap-1 [&>empty-tortilla-kbd]:flex',
            plus: 'text-xs text-fg-subtle',
          },
        )}
      </ul>
    </section>
  `,
  play: inTestRunner(shortcutsPlay),
};

export const CSSShortcuts: Story = {
  name: 'CSS — Key combinations',
  parameters: { tailwind: false },
  args: SHORTCUTS_ARGS,
  render: (args) => html`
    <style>
      .css-shortcuts {
        box-sizing: border-box;
        width: 100%;
        max-width: 28rem;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        font-family: ui-sans-serif, system-ui, sans-serif;
      }
      .css-shortcuts h2 {
        margin: 0;
        padding: 12px 16px;
        border-bottom: 1px solid var(--demo-line);
        font-size: 14px;
        font-weight: 600;
        line-height: 20px;
        color: var(--demo-fg);
      }
      .css-shortcuts ul {
        margin: 0;
        padding: 0;
        list-style: none;
      }
      .css-shortcuts li {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 4px 16px;
        padding: 10px 16px;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg-muted);
      }
      .css-shortcuts li + li {
        border-top: 1px solid var(--demo-line);
      }
      .css-shortcuts .keys {
        display: inline-flex;
        align-items: center;
        gap: 4px;
      }
      /* The host is the flex item: as a flex box itself it holds the key with no line box
         around it, so the key is centred on the row instead of sitting on a baseline. */
      .css-shortcuts .keys > empty-tortilla-kbd {
        display: flex;
      }
      .css-shortcuts .plus {
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .css-shortcuts [data-empty-tortilla-component-name='kbd'] {
        box-sizing: border-box;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: 24px;
        padding: 2px 6px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius-sm);
        background: var(--demo-subtle);
        color: var(--demo-fg);
        font-family:
          ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New',
          monospace;
        font-size: 12px;
        font-weight: 500;
        line-height: 16px;
      }
    </style>
    <section class="css-shortcuts">
      <h2>Keyboard shortcuts</h2>
      <ul>
        ${shortcutRows(
          args,
          (label, bound) =>
            bound
              ? renderKbd({ ...args, label })
              : html`<empty-tortilla-kbd label=${label}></empty-tortilla-kbd>`,
          { keys: 'keys', plus: 'plus' },
        )}
      </ul>
    </section>
  `,
  play: inTestRunner(shortcutsPlay),
};
