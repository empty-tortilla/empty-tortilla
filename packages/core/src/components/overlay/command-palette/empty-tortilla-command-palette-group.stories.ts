import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

// The group on its own panel: the palette opens at once (`defaultOpen`) with the first of two
// groups bound to args. The styled pair dresses the group's own heading row through
// `groupClass` (Tailwind) or a class hook on it (CSS), inside the command palette's styled look.
const meta: Meta = {
  title: 'Overlay/CommandPaletteGroup',
  component: 'empty-tortilla-command-palette-group',
  tags: ['autodocs'],
  // Every story opens its palette on load: each gets its own iframe on the docs page, so the
  // overlay, focus trap and scroll lock stay inside it.
  parameters: { docs: { story: { inline: false, height: '480px' } } },
  args: {
    label: 'Files',
    value: 'files',
  },
  argTypes: {
    label: { control: 'text' },
    value: { control: 'text' },
    groupClass: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

/**
 * Bare by design: an open palette with two groups, no classes and no stylesheet, so each
 * group is its label above a plain list of options. The styled pair below dresses the
 * heading row through `groupClass`.
 */
export const Default: Story = {
  render: (args) => html`
    <empty-tortilla-command-palette label="Command palette" .defaultOpen=${true}>
      <button slot="trigger">Open palette</button>
      <empty-tortilla-command-palette-group
        .label=${args.label}
        .value=${args.value}
        .groupClass=${args.groupClass}
      >
        <empty-tortilla-command-palette-item
          value="new-file"
          label="New File"
        ></empty-tortilla-command-palette-item>
        <empty-tortilla-command-palette-item
          value="open-file"
          label="Open File"
        ></empty-tortilla-command-palette-item>
      </empty-tortilla-command-palette-group>
      <empty-tortilla-command-palette-group label="Navigation">
        <empty-tortilla-command-palette-item
          value="go-line"
          label="Go to Line"
        ></empty-tortilla-command-palette-item>
      </empty-tortilla-command-palette-group>
    </empty-tortilla-command-palette>
  `,
  play: inTestRunner(async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await waitFor(() => expect(canvas.getByRole('option', { name: /New File/ })).toBeVisible());
    const heading = canvas.getByText(args.label).closest('[data-part="group"]')!;
    expect(heading).toBeInTheDocument();
    // Bare: no `groupClass`, so the heading row carries no class of its own.
    expect(heading.getAttribute('class') ?? '').toBe('');
  }),
};

// ── Styled pair ────────────────────────────────────────────────────────────
// A workspace palette with three groups. The palette wears the look of its own styled pair;
// the group's heading row is this component's part: a small uppercase label, and a separator
// above every group after the first. Every group takes the bound groupClass, so the control
// restyles all three headings; the first group's label and value are bound too.

/** The three groups; the first one's label and value come from args. */
const groups = (args: Record<string, any>, headingClass: string) => html`
  <empty-tortilla-command-palette-group
    .label=${args.label ?? 'Suggestions'}
    .value=${args.value ?? 'suggestions'}
    .groupClass=${args.groupClass ?? headingClass}
  >
    <empty-tortilla-command-palette-item
      value="create-issue"
      label="Create issue"
      keywords="new,bug,task"
    ></empty-tortilla-command-palette-item>
    <empty-tortilla-command-palette-item
      value="search-docs"
      label="Search documentation"
      keywords="help,guide"
    ></empty-tortilla-command-palette-item>
  </empty-tortilla-command-palette-group>
  <empty-tortilla-command-palette-group
    label="Projects"
    value="projects"
    .groupClass=${args.groupClass ?? headingClass}
  >
    <empty-tortilla-command-palette-item
      value="website"
      label="Website redesign"
    ></empty-tortilla-command-palette-item>
    <empty-tortilla-command-palette-item
      value="mobile"
      label="Mobile app"
    ></empty-tortilla-command-palette-item>
  </empty-tortilla-command-palette-group>
  <empty-tortilla-command-palette-group
    label="Settings"
    value="settings"
    .groupClass=${args.groupClass ?? headingClass}
  >
    <empty-tortilla-command-palette-item
      value="appearance"
      label="Appearance"
      keywords="theme,dark"
    ></empty-tortilla-command-palette-item>
    <empty-tortilla-command-palette-item
      value="shortcuts"
      label="Keyboard shortcuts"
    ></empty-tortilla-command-palette-item>
  </empty-tortilla-command-palette-group>
`;

const groupsPlay = async ({
  args,
  canvasElement,
}: {
  args: Record<string, any>;
  canvasElement: HTMLElement;
}) => {
  const canvas = within(canvasElement);
  await waitFor(() => expect(canvas.getByRole('option', { name: 'Create issue' })).toBeVisible());
  const headings = [...canvasElement.querySelectorAll('[data-part="group"]')];
  const labelOf = (h: Element) => h.querySelector('[data-part="group-label"]')?.textContent?.trim();
  expect(headings.map(labelOf)).toEqual([args.label, 'Projects', 'Settings']);
  for (const h of headings) expect(h).toHaveClass(args.groupClass.split(' ')[0]);
  // A heading leaves with its last matching item.
  await userEvent.type(
    canvasElement.querySelector<HTMLInputElement>('[data-part="input"]')!,
    'dark',
  );
  await waitFor(() =>
    expect([...canvasElement.querySelectorAll('[data-part="group"]')].map(labelOf)).toEqual([
      'Settings',
    ]),
  );
};

const TW_HEADING =
  'list-none [&>[data-part=group-label]]:block [&>[data-part=group-label]]:px-2.5 [&>[data-part=group-label]]:pt-2 [&>[data-part=group-label]]:pb-1 [&>[data-part=group-label]]:text-xs [&>[data-part=group-label]]:font-semibold [&>[data-part=group-label]]:uppercase [&>[data-part=group-label]]:tracking-wide [&>[data-part=group-label]]:text-fg-subtle [&>[data-part=group-options]]:m-0 [&>[data-part=group-options]]:list-none [&>[data-part=group-options]]:p-0 [&:not(:first-child)]:mt-1 [&:not(:first-child)]:border-t [&:not(:first-child)]:border-line [&:not(:first-child)]:pt-1';

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    label: 'Suggestions',
    value: 'suggestions',
    groupClass: TW_HEADING,
  },
  render: (args) => html`
    <empty-tortilla-command-palette
      label="Command palette"
      placeholder="Type a command or search…"
      .defaultOpen=${true}
      overlay-class="fixed inset-0 z-50 flex items-start justify-center bg-overlay px-4 pt-[10vh]"
      panel-class="flex w-[560px] max-w-full flex-col rounded-xl border border-line bg-surface shadow-lg"
      input-wrapper-class="flex items-center gap-2 rounded-t-xl border-b border-line px-4 py-3 focus-within:outline-2 focus-within:-outline-offset-2 focus-within:outline-ring [&_[data-part=clear-button]]:inline-flex [&_[data-part=clear-button]]:size-6 [&_[data-part=clear-button]]:shrink-0 [&_[data-part=clear-button]]:cursor-pointer [&_[data-part=clear-button]]:items-center [&_[data-part=clear-button]]:justify-center [&_[data-part=clear-button]]:rounded-md [&_[data-part=clear-button]]:text-sm [&_[data-part=clear-button]]:leading-none [&_[data-part=clear-button]]:text-fg-subtle [&_[data-part=clear-button]:hover]:bg-muted [&_[data-part=clear-button]:hover]:text-fg"
      input-class="min-w-0 flex-1 bg-transparent text-base text-fg outline-hidden placeholder:text-fg-subtle"
      list-class="max-h-[min(20rem,60vh)] overflow-y-auto p-1 [&_[data-part=option]]:flex [&_[data-part=option]]:cursor-pointer [&_[data-part=option]]:items-center [&_[data-part=option]]:rounded-md [&_[data-part=option]]:px-2.5 [&_[data-part=option]]:py-1.5 [&_[data-part=option]]:text-sm [&_[data-part=option]]:text-fg [&_[data-part=option][data-state~=active]]:bg-muted"
      empty-class="px-4 py-8 text-center text-sm text-fg-subtle"
    >
      <button
        slot="trigger"
        aria-haspopup="dialog"
        class="inline-flex h-9 items-center gap-2 rounded-md border border-line-strong bg-surface px-3 text-sm font-medium text-fg-muted hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        Search commands…
        <kbd class="rounded-sm border border-line-strong bg-subtle px-1.5 font-sans text-xs text-fg"
          >⌘K</kbd
        >
      </button>
      ${groups(args, TW_HEADING)}
    </empty-tortilla-command-palette>
  `,
  play: inTestRunner(groupsPlay),
};

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  args: {
    label: 'Suggestions',
    value: 'suggestions',
    groupClass: 'cpg-heading',
  },
  render: (args) => html`
    <style>
      .cpg-demo *,
      .cpg-demo *::before,
      .cpg-demo *::after {
        box-sizing: border-box;
      }
      .cpg-demo [slot='trigger'] {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        height: 36px;
        margin: 0;
        padding: 0 12px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
        color: var(--demo-fg-muted);
        font: inherit;
        font-size: 14px;
        font-weight: 500;
        line-height: 20px;
        cursor: pointer;
      }
      .cpg-demo [slot='trigger']:hover {
        background: var(--demo-muted);
      }
      .cpg-demo [slot='trigger']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .cpg-demo kbd {
        padding: 0 6px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius-sm);
        background: var(--demo-subtle);
        color: var(--demo-fg);
        font: inherit;
        font-size: 12px;
        line-height: 16px;
      }
      .cpg-demo [data-part='overlay']:not([hidden]) {
        position: fixed;
        inset: 0;
        z-index: 50;
        display: flex;
        align-items: flex-start;
        justify-content: center;
        padding: 10vh 16px 0;
        background: var(--demo-overlay);
      }
      .cpg-demo [data-part='panel'] {
        display: flex;
        flex-direction: column;
        inline-size: 560px;
        max-inline-size: 100%;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-xl);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-lg);
      }
      .cpg-demo [data-part='input-wrapper'] {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 12px 16px;
        border-block-end: 1px solid var(--demo-line);
        border-start-start-radius: var(--demo-radius-xl);
        border-start-end-radius: var(--demo-radius-xl);
      }
      .cpg-demo [data-part='input-wrapper']:focus-within {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      .cpg-demo [data-part='input'] {
        flex: 1;
        min-inline-size: 0;
        margin: 0;
        padding: 0;
        border: none;
        outline: 2px solid transparent;
        background: transparent;
        color: var(--demo-fg);
        font: inherit;
        font-size: 16px;
        line-height: 24px;
      }
      .cpg-demo [data-part='input']::placeholder {
        color: var(--demo-fg-subtle);
        opacity: 1;
      }
      .cpg-demo [data-part='clear-button'] {
        display: inline-flex;
        flex-shrink: 0;
        align-items: center;
        justify-content: center;
        inline-size: 24px;
        block-size: 24px;
        margin: 0;
        padding: 0;
        border: none;
        border-radius: var(--demo-radius);
        background: transparent;
        color: var(--demo-fg-subtle);
        font: inherit;
        font-size: 14px;
        line-height: 1;
        cursor: pointer;
      }
      .cpg-demo [data-part='clear-button']:hover {
        background: var(--demo-muted);
        color: var(--demo-fg);
      }
      .cpg-demo [data-part='list'] [role='listbox'] {
        max-block-size: min(20rem, 60vh);
        margin: 0;
        padding: 4px;
        overflow-y: auto;
        list-style: none;
      }
      .cpg-demo [data-part='option'] {
        display: flex;
        align-items: center;
        padding: 6px 10px;
        border-radius: var(--demo-radius);
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg);
        cursor: pointer;
      }
      .cpg-demo [data-part='option'][data-state~='active'] {
        background: var(--demo-muted);
      }
      /* The group's own row (its heading and its options), through the class hook groupClass
         puts on it. */
      .cpg-demo .cpg-heading,
      .cpg-demo .cpg-heading > [data-part='group-options'] {
        margin: 0;
        padding: 0;
        list-style: none;
      }
      .cpg-demo .cpg-heading > [data-part='group-label'] {
        display: block;
        padding: 8px 10px 4px;
        font-size: 12px;
        line-height: 16px;
        font-weight: 600;
        color: var(--demo-fg-subtle);
        text-transform: uppercase;
        letter-spacing: 0.025em;
      }
      .cpg-demo .cpg-heading:not(:first-child) {
        margin-block-start: 4px;
        padding-block-start: 4px;
        border-block-start: 1px solid var(--demo-line);
      }
      .cpg-demo [data-part='empty'] {
        padding: 32px 16px;
        text-align: center;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg-subtle);
      }
    </style>
    <div class="cpg-demo">
      <empty-tortilla-command-palette
        label="Command palette"
        placeholder="Type a command or search…"
        .defaultOpen=${true}
      >
        <button slot="trigger" aria-haspopup="dialog">
          Search commands…
          <kbd>⌘K</kbd>
        </button>
        ${groups(args, 'cpg-heading')}
      </empty-tortilla-command-palette>
    </div>
  `,
  play: inTestRunner(groupsPlay),
};
