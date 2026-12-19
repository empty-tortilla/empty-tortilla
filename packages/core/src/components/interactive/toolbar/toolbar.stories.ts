import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing } from 'lit';
import { ref } from 'lit/directives/ref.js';
import { expect, fireEvent, fn, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Interactive/Toolbar',
  component: 'empty-tortilla-toolbar',
  tags: ['autodocs'],
  args: {
    ariaLabel: 'Formatting',
    orientation: 'horizontal',
  },
  argTypes: {
    // The invisible name; `label` is the older spelling of the same name.
    ariaLabel: { control: 'text' },
    label: { control: 'text' },
    orientation: { control: 'inline-radio', options: ['horizontal', 'vertical'] },
    outerClass: { control: 'text' },
  },
};
export default meta;
type Story = StoryObj;

const CONTROLS = (cls = '') => html`
  <button class=${cls || nothing}>Bold</button>
  <button class=${cls || nothing}>Italic</button>
  <button class=${cls || nothing} disabled>Underline</button>
  <empty-tortilla-button label="Link" outer-class=${cls}></empty-tortilla-button>
`;

/** Every prop bound through args so any story's Controls panel works. */
const render = (args: Record<string, any>, children: unknown = CONTROLS()) => html`
  <empty-tortilla-toolbar
    .ariaLabel=${args.ariaLabel ?? 'Formatting'}
    .label=${args.label}
    .ariaLabelledby=${args.ariaLabelledby}
    .orientation=${args.orientation ?? 'horizontal'}
    .outerClass=${args.outerClass}
  >
    ${children}
  </empty-tortilla-toolbar>
`;

// ── Unstyled ───────────────────────────────────────────────────────────────
// Four controls, one of them a composed button, one disabled. The role, the single Tab stop
// and the arrow keys are the whole of what the component contributes.

/**
 * Bare by design: four controls in the browser's own look, one of them a composed button and one
 * disabled. Tab reaches the toolbar once; the arrow keys move between its controls.
 */
export const Default: Story = {
  render: (args) => render(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('toolbar', { name: 'Formatting' })).toBeInTheDocument();
    const bold = canvas.getByRole('button', { name: 'Bold' });
    expect(bold).toHaveAttribute('tabindex', '0');
    expect(canvas.getByRole('button', { name: 'Italic' })).toHaveAttribute('tabindex', '-1');
    bold.focus();
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Italic' })).toHaveFocus());
    // The disabled control is skipped; the composed button's real <button> is the next stop.
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Link' })).toHaveFocus());
  }),
};

export const Vertical: Story = {
  args: { orientation: 'vertical', outerClass: 'stack' },
  render: (args) => html`
    <style>
      .stack {
        display: inline-flex;
        flex-direction: column;
        gap: 4px;
      }
    </style>
    ${render(args)}
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('toolbar')).toHaveAttribute('aria-orientation', 'vertical');
    canvas.getByRole('button', { name: 'Bold' }).focus();
    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Italic' })).toHaveFocus());
  }),
};

/** A text field inside the toolbar keeps its arrow keys; the toolbar only moves between controls from a control. */
export const WithTextField: Story = {
  name: 'With a text field',
  args: { ariaLabel: 'Search' },
  render: (args) =>
    render(
      args,
      html`
        <input type="search" aria-label="Query" value="tortilla" />
        <button>Go</button>
        <button>Clear</button>
      `,
    ),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole('searchbox', { name: 'Query' });
    input.focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(input).toHaveFocus();
    canvas.getByRole('button', { name: 'Go' }).focus();
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Clear' })).toHaveFocus());
  }),
};

// ── Styled: Tailwind / CSS pair ────────────────────────────────────────────
// The same design twice: a bordered group of quiet buttons, an outline on the focused control
// so the roving stop is visible.

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    // The Link button's host is a flex box too, so its button sits on the row's centre line
    // rather than on a text baseline inside the host.
    outerClass:
      'inline-flex items-center gap-1 rounded-lg border border-line bg-surface p-1 font-sans shadow-sm [&>empty-tortilla-button]:flex',
  },
  render: (args) =>
    render(
      args,
      CONTROLS(
        'inline-flex h-8 cursor-pointer items-center rounded-md px-2.5 text-sm font-medium text-fg enabled:hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50',
      ),
    ),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('toolbar').className).toContain('rounded-lg');
  }),
};

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  // No Tailwind at all: these rules are the whole design, ready to paste into your own
  // stylesheet.
  parameters: { tailwind: false },
  args: { outerClass: 'tb-demo' },
  render: (args) => html`
    <style>
      .tb-demo {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 4px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-sm);
        font-family: ui-sans-serif, system-ui, sans-serif;
      }
      /* The Link button's host is a flex box too, so its button sits on the row's centre line
         rather than on a text baseline inside the host. */
      .tb-demo > empty-tortilla-button {
        display: flex;
      }
      /* Compact controls: 32px high, 10px of inline padding. */
      .tb-demo button {
        display: inline-flex;
        align-items: center;
        box-sizing: border-box;
        block-size: 32px;
        margin: 0;
        padding: 0 10px;
        border: 0;
        border-radius: var(--demo-radius);
        background: transparent;
        color: var(--demo-fg);
        font: inherit;
        font-size: 14px;
        font-weight: 500;
        line-height: 20px;
        cursor: pointer;
      }
      .tb-demo button:hover:not(:disabled) {
        background: var(--demo-muted);
      }
      .tb-demo button:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .tb-demo button:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
    </style>
    ${render(args)}
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(getComputedStyle(canvas.getByRole('button', { name: 'Bold' })).cursor).toBe('pointer');
  }),
};

// ── Vertical: a tool palette beside a canvas ───────────────────────────────
// orientation="vertical" turns the axis: Up/Down walk the tools, Home/End jump to the ends.
// The tools are `empty-tortilla-toggle`s in `manual` mode, so the story keeps exactly one
// pressed (the current tool); a separator splits them from Undo and Redo.

type PaletteClasses = {
  layout: string;
  btn: string;
  sepHost: string;
  sep: string;
  canvas: string;
};

const TOOLS = [
  ['select', 'Select', 'lucide:mouse-pointer-2'],
  ['pen', 'Pen', 'lucide:pen-line'],
  ['shape', 'Rectangle', 'lucide:square'],
  ['text', 'Text', 'lucide:type'],
  ['eraser', 'Eraser', 'lucide:eraser'],
] as const;

type Pressable = HTMLElement & { pressed: boolean };

/** One tool at a time: the requested one is pressed, every other one released. */
const pickTool = (e: Event) => {
  const tool = e.currentTarget as Pressable;
  tool
    .closest('[role="toolbar"]')
    ?.querySelectorAll<Pressable>('[data-tool]')
    .forEach((t) => (t.pressed = t === tool));
};

const PALETTE = (args: Record<string, any>, cls: PaletteClasses) => html`
  <div class=${cls.layout}>
    ${render(
      args,
      html`
        ${TOOLS.map(
          ([value, name, icon], i) => html`
            <empty-tortilla-toggle
              data-tool=${value}
              manual
              title=${name}
              .pressed=${i === 0}
              .ariaLabel=${name}
              .outerClass=${cls.btn}
              @emptyTortillaToggleChange=${pickTool}
            >
              <empty-tortilla-icon icon=${icon} size="20"></empty-tortilla-icon>
            </empty-tortilla-toggle>
          `,
        )}
        <empty-tortilla-separator
          class=${cls.sepHost}
          .decorative=${false}
          .outerClass=${cls.sep}
        ></empty-tortilla-separator>
        <button type="button" class=${cls.btn} aria-label="Undo" title="Undo">
          <empty-tortilla-icon icon="lucide:undo-2" size="20"></empty-tortilla-icon>
        </button>
        <button type="button" class=${cls.btn} aria-label="Redo" title="Redo" disabled>
          <empty-tortilla-icon icon="lucide:redo-2" size="20"></empty-tortilla-icon>
        </button>
      `,
    )}
    <p class=${cls.canvas}>Pick a tool with ↑ and ↓, then draw here.</p>
  </div>
`;

const palettePlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const bar = canvas.getByRole('toolbar', { name: 'Drawing tools' });
  expect(bar).toHaveAttribute('aria-orientation', 'vertical');
  const select = within(bar).getByRole('button', { name: 'Select' });
  expect(select).toHaveAttribute('aria-pressed', 'true');
  select.focus();
  await userEvent.keyboard('{ArrowDown}');
  const pen = within(bar).getByRole('button', { name: 'Pen' });
  await waitFor(() => expect(pen).toHaveFocus());
  // One tool at a time: pressing Pen releases Select.
  await userEvent.keyboard('{Enter}');
  await waitFor(() => expect(pen).toHaveAttribute('aria-pressed', 'true'));
  expect(select).toHaveAttribute('aria-pressed', 'false');
  // End skips the disabled Redo; the separator is never a stop.
  await userEvent.keyboard('{End}');
  await waitFor(() => expect(within(bar).getByRole('button', { name: 'Undo' })).toHaveFocus());
};

const TW_PALETTE: PaletteClasses = {
  layout: 'flex w-[28rem] max-w-full items-stretch gap-3 font-sans',
  btn: 'grid h-10 w-10 shrink-0 place-items-center rounded-md border border-transparent leading-none text-fg enabled:hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50 aria-pressed:border-accent aria-pressed:bg-accent-soft aria-pressed:text-accent-fg [&_empty-tortilla-icon]:flex',
  sepHost: 'block',
  sep: 'mx-1.5 my-1 h-px bg-line',
  canvas:
    'm-0 grid min-w-0 flex-1 place-items-center rounded-lg border border-dashed border-line-strong bg-subtle p-4 text-center text-sm text-fg-subtle',
};

export const TailwindVertical: Story = {
  name: 'Tailwind — Vertical',
  parameters: { tailwind: true },
  args: {
    ariaLabel: 'Drawing tools',
    orientation: 'vertical',
    outerClass:
      'flex shrink-0 flex-col gap-1 rounded-lg border border-line bg-surface p-1 shadow-sm',
  },
  render: (args) => PALETTE(args, TW_PALETTE),
  play: inTestRunner(async (ctx) => {
    await palettePlay(ctx);
    expect(within(ctx.canvasElement).getByRole('toolbar').className).toContain('flex-col');
  }),
};

const CSS_PALETTE: PaletteClasses = {
  layout: 'tbv-layout',
  btn: 'tbv-btn',
  sepHost: 'tbv-sep-host',
  sep: 'tbv-sep',
  canvas: 'tbv-canvas',
};

export const CSSVertical: Story = {
  name: 'CSS — Vertical',
  // No Tailwind at all: these rules are the whole design, ready to paste into your own
  // stylesheet.
  parameters: { tailwind: false },
  args: { ariaLabel: 'Drawing tools', orientation: 'vertical', outerClass: 'tbv' },
  render: (args) => html`
    <style>
      .tbv-layout {
        display: flex;
        align-items: stretch;
        gap: 12px;
        box-sizing: border-box;
        width: 448px;
        max-width: 100%;
        font-family: ui-sans-serif, system-ui, sans-serif;
      }
      .tbv {
        display: flex;
        flex-direction: column;
        flex-shrink: 0;
        gap: 4px;
        padding: 4px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-sm);
      }
      .tbv-btn {
        display: grid;
        flex-shrink: 0;
        place-items: center;
        box-sizing: border-box;
        width: 40px;
        height: 40px;
        padding: 0;
        border: 1px solid transparent;
        border-radius: var(--demo-radius);
        background: transparent;
        color: var(--demo-fg);
        font: inherit;
        line-height: 1;
        cursor: pointer;
      }
      /* A flex box, so the inline svg sits on the centre line rather than a baseline. */
      .tbv-btn empty-tortilla-icon {
        display: flex;
      }
      .tbv-btn:hover:not(:disabled) {
        background: var(--demo-muted);
      }
      .tbv-btn:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .tbv-btn:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
      /* The current tool: a tint and an accent edge, so it is not colour alone. */
      .tbv-btn[aria-pressed='true'] {
        border-color: var(--demo-accent);
        background: var(--demo-accent-soft);
        color: var(--demo-accent-fg);
      }
      .tbv-sep-host {
        display: block;
      }
      .tbv-sep {
        height: 1px;
        margin: 4px 6px;
        background: var(--demo-line);
      }
      .tbv-canvas {
        display: grid;
        flex: 1;
        place-items: center;
        min-width: 0;
        margin: 0;
        padding: 16px;
        border: 1px dashed var(--demo-line-strong);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-subtle);
        color: var(--demo-fg-subtle);
        font-size: 14px;
        text-align: center;
      }
    </style>
    ${PALETTE(args, CSS_PALETTE)}
  `,
  play: inTestRunner(async (ctx) => {
    await palettePlay(ctx);
    expect(getComputedStyle(within(ctx.canvasElement).getByRole('toolbar')).flexDirection).toBe(
      'column',
    );
  }),
};

// ── Grouped: an editor toolbar with a find field ───────────────────────────
// Controls in labelled groups (role="group"), split by separators. Still one Tab stop: the
// arrows cross the groups as if they were one row. The find field is a stop like the buttons,
// but it keeps its own arrow keys (the caret moves); Tab leaves it, or the arrows from the
// button next to it come back. On a narrow screen the row wraps.

type EditorClasses = {
  group: string;
  btn: string;
  sepHost: string;
  sep: string;
  input: string;
};

const EDITOR_BAR = (cls: EditorClasses) => html`
  <div role="group" aria-label="History" class=${cls.group}>
    <button type="button" class=${cls.btn} aria-label="Undo" title="Undo">
      <empty-tortilla-icon icon="lucide:undo-2" size="18"></empty-tortilla-icon>
    </button>
    <button type="button" class=${cls.btn} aria-label="Redo" title="Redo" disabled>
      <empty-tortilla-icon icon="lucide:redo-2" size="18"></empty-tortilla-icon>
    </button>
  </div>
  <empty-tortilla-separator
    class=${cls.sepHost}
    orientation="vertical"
    .decorative=${false}
    .outerClass=${cls.sep}
  ></empty-tortilla-separator>
  <div role="group" aria-label="Text style" class=${cls.group}>
    ${(
      [
        ['Bold', 'lucide:bold', true],
        ['Italic', 'lucide:italic', false],
        ['Underline', 'lucide:underline', false],
      ] as const
    ).map(
      ([name, icon, on]) => html`
        <empty-tortilla-toggle
          title=${name}
          .defaultPressed=${on}
          .ariaLabel=${name}
          .outerClass=${cls.btn}
        >
          <empty-tortilla-icon icon=${icon} size="18"></empty-tortilla-icon>
        </empty-tortilla-toggle>
      `,
    )}
  </div>
  <empty-tortilla-separator
    class=${cls.sepHost}
    orientation="vertical"
    .decorative=${false}
    .outerClass=${cls.sep}
  ></empty-tortilla-separator>
  <div role="group" aria-label="Find" class=${cls.group}>
    <input
      type="search"
      class=${cls.input}
      aria-label="Find in document"
      placeholder="Find"
      autocomplete="off"
      enterkeyhint="search"
    />
    <button type="button" class=${cls.btn} aria-label="Next match" title="Next match">
      <empty-tortilla-icon icon="lucide:arrow-down" size="18"></empty-tortilla-icon>
    </button>
  </div>
`;

const editorPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const bar = canvas.getByRole('toolbar', { name: 'Editor' });
  expect(within(bar).getAllByRole('group')).toHaveLength(3);
  const undo = within(bar).getByRole('button', { name: 'Undo' });
  undo.focus();
  // Redo is disabled and skipped; the arrow crosses into the next group.
  await userEvent.keyboard('{ArrowRight}');
  const bold = within(bar).getByRole('button', { name: 'Bold' });
  await waitFor(() => expect(bold).toHaveFocus());
  expect(bold).toHaveAttribute('aria-pressed', 'true');
  await userEvent.keyboard('{ArrowRight}{Enter}');
  await waitFor(() =>
    expect(within(bar).getByRole('button', { name: 'Italic' })).toHaveAttribute(
      'aria-pressed',
      'true',
    ),
  );
  // The find field keeps its arrows.
  const find = within(bar).getByRole('searchbox', { name: 'Find in document' });
  find.focus();
  await userEvent.keyboard('salt{ArrowLeft}');
  expect(find).toHaveFocus();
  expect(find).toHaveValue('salt');
};

const TW_EDITOR: EditorClasses = {
  group: 'flex items-center gap-1',
  btn: 'grid h-9 w-9 shrink-0 place-items-center rounded-md border border-transparent leading-none text-fg enabled:hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50 aria-pressed:border-accent aria-pressed:bg-accent-soft aria-pressed:text-accent-fg [&_empty-tortilla-icon]:flex',
  sepHost: 'flex self-stretch',
  sep: 'mx-1 my-1.5 w-px bg-line',
  input:
    'h-9 w-40 min-w-0 rounded-md border border-line-strong bg-surface px-3 text-sm text-fg placeholder:text-fg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
};

export const TailwindGrouped: Story = {
  name: 'Tailwind — Grouped',
  parameters: { tailwind: true },
  args: {
    ariaLabel: 'Editor',
    outerClass:
      'inline-flex max-w-full flex-wrap items-center gap-1 rounded-lg border border-line bg-surface p-1 font-sans shadow-sm',
  },
  render: (args) => render(args, EDITOR_BAR(TW_EDITOR)),
  play: inTestRunner(async (ctx) => {
    await editorPlay(ctx);
    expect(within(ctx.canvasElement).getByRole('toolbar').className).toContain('flex-wrap');
  }),
};

const CSS_EDITOR: EditorClasses = {
  group: 'tbg-group',
  btn: 'tbg-btn',
  sepHost: 'tbg-sep-host',
  sep: 'tbg-sep',
  input: 'tbg-input',
};

export const CSSGrouped: Story = {
  name: 'CSS — Grouped',
  // No Tailwind at all: these rules are the whole design, ready to paste into your own
  // stylesheet.
  parameters: { tailwind: false },
  args: { ariaLabel: 'Editor', outerClass: 'tbg' },
  render: (args) => html`
    <style>
      .tbg {
        display: inline-flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 4px;
        box-sizing: border-box;
        max-width: 100%;
        padding: 4px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-sm);
        font-family: ui-sans-serif, system-ui, sans-serif;
      }
      .tbg-group {
        display: flex;
        align-items: center;
        gap: 4px;
      }
      .tbg-btn {
        display: grid;
        flex-shrink: 0;
        place-items: center;
        box-sizing: border-box;
        width: 36px;
        height: 36px;
        padding: 0;
        border: 1px solid transparent;
        border-radius: var(--demo-radius);
        background: transparent;
        color: var(--demo-fg);
        font: inherit;
        line-height: 1;
        cursor: pointer;
      }
      /* A flex box, so the inline svg sits on the centre line rather than a baseline. */
      .tbg-btn empty-tortilla-icon {
        display: flex;
      }
      .tbg-btn:hover:not(:disabled) {
        background: var(--demo-muted);
      }
      .tbg-btn:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .tbg-btn:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
      /* A pressed style: a tint and an accent edge, so it is not colour alone. */
      .tbg-btn[aria-pressed='true'] {
        border-color: var(--demo-accent);
        background: var(--demo-accent-soft);
        color: var(--demo-accent-fg);
      }
      .tbg-sep-host {
        display: flex;
        align-self: stretch;
      }
      .tbg-sep {
        width: 1px;
        margin: 6px 4px;
        background: var(--demo-line);
      }
      .tbg-input {
        box-sizing: border-box;
        width: 160px;
        min-width: 0;
        height: 36px;
        margin: 0;
        padding: 0 12px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
        color: var(--demo-fg);
        font: inherit;
        font-size: 14px;
      }
      .tbg-input::placeholder {
        color: var(--demo-fg-subtle);
      }
      .tbg-input:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
    </style>
    ${render(args, EDITOR_BAR(CSS_EDITOR))}
  `,
  play: inTestRunner(async (ctx) => {
    await editorPlay(ctx);
    expect(getComputedStyle(within(ctx.canvasElement).getByRole('toolbar')).flexWrap).toBe('wrap');
  }),
};

// ── App bar: toolbar in a header ───────────────────────────────────────────
// Not a component of its own: an app bar is this toolbar inside a `<header>` — a menu
// button, the page title, then the actions at the end. Every action is a composed component:
// the burger opens an `empty-tortilla-sheet` of links, search an `empty-tortilla-popover` with
// a text field, notifications and the account an `empty-tortilla-dropdown-menu` each. The
// single Tab stop and the arrow keys are the toolbar's; the header landmark and the layout
// are the page's.

type AppBarClasses = {
  btn: string;
  title: string;
  spacer: string;
  badgeSlot: string;
  badge: string;
  avatar: Record<string, string>;
  sheet: Record<string, string>;
  navLink: string;
  pop: string;
  field: Record<string, string>;
  menu: Record<string, string>;
};

const NAV_LINKS = [
  ['inbox', 'Inbox'],
  ['sent', 'Sent'],
  ['drafts', 'Drafts'],
  ['archive', 'Archive'],
] as const;

const APP_BAR = (cls: AppBarClasses, onSelect: (e: CustomEvent) => void) => html`
  <empty-tortilla-sheet
    side="left"
    heading="Mail"
    .overlayClass=${cls.sheet.overlay}
    .panelClass=${cls.sheet.panel}
    .headerClass=${cls.sheet.header}
    .titleClass=${cls.sheet.title}
    .closeButtonClass=${cls.sheet.closeBtn}
  >
    <button slot="trigger" class=${cls.btn} aria-label="Open navigation">
      <empty-tortilla-icon icon="lucide:menu" size="22"></empty-tortilla-icon>
    </button>
    <nav aria-label="Folders">
      ${NAV_LINKS.map(
        ([value, text], i) => html`
          <a href=${'#' + value} class=${cls.navLink} aria-current=${i === 0 ? 'page' : nothing}>
            ${text}
          </a>
        `,
      )}
    </nav>
  </empty-tortilla-sheet>
  <h1 class=${cls.title}>Inbox</h1>
  <span class=${cls.spacer} aria-hidden="true"></span>
  <empty-tortilla-popover class="search-pop" placement="bottom-end" .panelClass=${cls.pop}>
    <button slot="trigger" class=${cls.btn} aria-label="Search">
      <empty-tortilla-icon icon="lucide:search" size="22"></empty-tortilla-icon>
    </button>
    <empty-tortilla-text-field
      label="Search mail"
      placeholder="Search mail"
      type="search"
      .outerClass=${cls.field.outer}
      .labelClass=${cls.field.label}
      .inputWrapperClass=${cls.field.inputWrapper}
      .inputClass=${cls.field.input}
    ></empty-tortilla-text-field>
  </empty-tortilla-popover>
  <empty-tortilla-dropdown-menu
    placement="bottom-end"
    menu-label="Notifications"
    .panelClass=${cls.menu.panel}
    .menuClass=${cls.menu.menu}
    .itemClass=${cls.menu.item}
    @emptyTortillaDropdownMenuSelect=${onSelect}
  >
    <button slot="trigger" class=${cls.btn} aria-label="Notifications, 3 unread">
      <empty-tortilla-icon icon="lucide:bell" size="22"></empty-tortilla-icon>
      <span class=${cls.badgeSlot} aria-hidden="true">
        <empty-tortilla-badge label="3" .outerClass=${cls.badge}></empty-tortilla-badge>
      </span>
    </button>
    <empty-tortilla-menu-item value="n-review">Priya accepted the review</empty-tortilla-menu-item>
    <empty-tortilla-menu-item value="n-deploy"
      >Deploy bot: staging is green</empty-tortilla-menu-item
    >
    <empty-tortilla-menu-item value="n-mention">Théo mentioned you</empty-tortilla-menu-item>
  </empty-tortilla-dropdown-menu>
  <empty-tortilla-dropdown-menu
    placement="bottom-end"
    menu-label="Account"
    .panelClass=${cls.menu.panel}
    .menuClass=${cls.menu.menu}
    .itemClass=${cls.menu.item}
    @emptyTortillaDropdownMenuSelect=${onSelect}
  >
    <button slot="trigger" class=${cls.btn} aria-label="Account">
      <empty-tortilla-avatar
        name="Priya Raman"
        alt=""
        .outerClass=${cls.avatar.outer}
        .fallbackClass=${cls.avatar.fallback}
      ></empty-tortilla-avatar>
    </button>
    <empty-tortilla-menu-item value="profile">Profile</empty-tortilla-menu-item>
    <empty-tortilla-menu-item value="settings">Settings</empty-tortilla-menu-item>
    <empty-tortilla-menu-item value="sign-out">Sign out</empty-tortilla-menu-item>
  </empty-tortilla-dropdown-menu>
`;

const appBarPlay = async ({ canvasElement, args }: { canvasElement: HTMLElement; args: any }) => {
  const canvas = within(canvasElement);
  expect(canvas.getByRole('banner')).toBeInTheDocument();
  const bar = canvas.getByRole('toolbar', { name: 'App bar' });
  expect(within(bar).getByRole('heading', { level: 1 })).toHaveTextContent('Inbox');
  // The account control is the library's avatar, showing initials.
  expect(
    within(canvas.getByRole('button', { name: 'Account' })).getByText('PR'),
  ).toBeInTheDocument();
  // One Tab stop, the arrow keys walk the four controls; the title is not a stop.
  await userEvent.tab();
  expect(canvas.getByRole('button', { name: 'Open navigation' })).toHaveFocus();
  await userEvent.keyboard('{ArrowRight}');
  expect(canvas.getByRole('button', { name: 'Search' })).toHaveFocus();
  await userEvent.keyboard('{End}');
  expect(canvas.getByRole('button', { name: 'Account' })).toHaveFocus();
  // The burger opens the folder drawer; Escape closes it.
  await userEvent.click(canvas.getByRole('button', { name: 'Open navigation' }));
  await waitFor(() => expect(canvas.getByRole('link', { name: 'Drafts' })).toBeVisible());
  expect(canvas.getByRole('link', { name: 'Inbox' })).toHaveAttribute('aria-current', 'page');
  await userEvent.keyboard('{Escape}');
  await waitFor(() => expect(canvas.queryByRole('link', { name: 'Drafts' })).toBeNull());
  // Search opens a field to type into.
  await userEvent.click(canvas.getByRole('button', { name: 'Search' }));
  const search = await canvas.findByRole('searchbox', { name: 'Search mail' });
  await userEvent.click(search);
  await userEvent.keyboard('budget');
  expect(search).toHaveValue('budget');
  await userEvent.keyboard('{Escape}');
  await waitFor(() => expect(canvas.queryByRole('searchbox', { name: 'Search mail' })).toBeNull());
  // Notifications and the account are menus; a choice reports its value and closes.
  await userEvent.click(canvas.getByRole('button', { name: /^Notifications/ }));
  await waitFor(() =>
    expect(canvas.getByRole('menuitem', { name: 'Théo mentioned you' })).toBeVisible(),
  );
  await userEvent.click(canvas.getByRole('menuitem', { name: 'Théo mentioned you' }));
  expect(args.onSelect).toHaveBeenLastCalledWith(
    expect.objectContaining({ detail: expect.objectContaining({ value: 'n-mention' }) }),
  );
  await waitFor(() =>
    expect(canvas.queryByRole('menuitem', { name: 'Théo mentioned you' })).toBeNull(),
  );
  await userEvent.click(canvas.getByRole('button', { name: 'Account' }));
  await waitFor(() => expect(canvas.getByRole('menuitem', { name: 'Sign out' })).toBeVisible());
  await userEvent.click(canvas.getByRole('menuitem', { name: 'Sign out' }));
  expect(args.onSelect).toHaveBeenLastCalledWith(
    expect.objectContaining({ detail: expect.objectContaining({ value: 'sign-out' }) }),
  );
};

const TW_APP_BAR: AppBarClasses = {
  btn: 'relative grid h-10 w-10 shrink-0 place-items-center rounded-full leading-none text-fg hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&_empty-tortilla-icon]:flex',
  title: 'm-0 ms-1 truncate text-lg font-semibold leading-10',
  spacer: 'flex-1',
  badgeSlot: 'absolute end-0.5 top-0.5',
  badge:
    'grid h-4 min-w-4 place-items-center rounded-full bg-danger px-1 text-[10px] font-semibold leading-none text-on-danger ring-2 ring-surface',
  avatar: {
    outer: 'grid h-8 w-8 place-items-center overflow-hidden rounded-full bg-muted',
    fallback: 'block text-xs font-semibold leading-none text-fg',
  },
  sheet: {
    overlay: 'fixed inset-0 z-40 flex justify-start bg-overlay',
    panel:
      'flex h-full w-72 max-w-full flex-col rounded-e-xl border-e border-line bg-surface text-fg shadow-lg',
    header: 'flex items-center justify-between border-b border-line px-5 py-4',
    title: 'm-0 text-lg font-semibold text-fg',
    closeBtn:
      'grid h-8 w-8 place-items-center rounded-md text-fg-muted hover:bg-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
  },
  navLink:
    'block rounded-md px-3 py-2 text-sm text-fg hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-[current=page]:bg-accent-soft aria-[current=page]:font-medium aria-[current=page]:text-accent-fg [nav_&]:mx-2 [nav_&]:mt-1',
  pop: 'z-30 w-72 max-w-[calc(100vw-2rem)] rounded-lg border border-line bg-surface p-3 text-fg shadow-md',
  field: {
    outer: 'block',
    label: 'mb-1.5 block text-sm font-medium text-fg',
    inputWrapper:
      'flex h-9 w-full items-center gap-2 rounded-md border border-line-strong bg-surface px-3 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring [&>[data-part=prefix]:empty]:hidden [&>[data-part=suffix]:empty]:hidden',
    input:
      'w-full min-w-0 flex-1 border-none bg-transparent p-0 text-sm text-fg outline-hidden placeholder:text-fg-subtle',
  },
  menu: {
    panel: 'z-30 rounded-lg border border-line bg-surface p-1 text-fg shadow-md',
    menu: 'flex min-w-56 flex-col gap-0.5',
    item: 'cursor-pointer rounded-md px-3 py-2 text-start text-sm text-fg hover:bg-muted focus-visible:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring',
  },
};

export const TailwindAppBar: Story = {
  name: 'Tailwind — App bar',
  parameters: { tailwind: true },
  args: { ariaLabel: 'App bar', outerClass: 'flex w-full items-center gap-1', onSelect: fn() },
  render: (args) => html`
    <style>
      /* The drawer's motion: keyframes have no class hook, so they live here, scoped. The
         sheet keeps data-state="closing" while these run and hides itself after. Only when
         the reader has not asked for reduced motion. */
      @media (prefers-reduced-motion: no-preference) {
        .ab-tw [data-part='overlay'][data-state='open'] {
          animation: ab-tw-fade-in 200ms ease both;
        }
        .ab-tw [data-part='overlay'][data-state='closing'] {
          animation: ab-tw-fade-out 220ms ease both;
        }
        .ab-tw [data-part='panel'][data-side='left'][data-state='open'] {
          animation: ab-tw-slide-in 280ms cubic-bezier(0.32, 0, 0.15, 1) both;
        }
        .ab-tw [data-part='panel'][data-side='left'][data-state='closing'] {
          animation: ab-tw-slide-out 240ms cubic-bezier(0.32, 0, 0.15, 1) both;
        }
      }
      @keyframes ab-tw-fade-in {
        from {
          opacity: 0;
        }
      }
      @keyframes ab-tw-fade-out {
        to {
          opacity: 0;
        }
      }
      @keyframes ab-tw-slide-in {
        from {
          transform: translateX(-100%);
        }
      }
      @keyframes ab-tw-slide-out {
        to {
          transform: translateX(-100%);
        }
      }
    </style>
    <header
      class="ab-tw w-[40rem] max-w-full rounded-xl border border-line bg-surface px-3 py-2 font-sans text-fg shadow-sm"
    >
      ${render(args, APP_BAR(TW_APP_BAR, args.onSelect))}
    </header>
  `,
  play: inTestRunner(async (ctx) => {
    await appBarPlay(ctx);
    expect(within(ctx.canvasElement).getByRole('toolbar').className).toContain('w-full');
  }),
};

const CSS_APP_BAR: AppBarClasses = {
  btn: 'ab-btn',
  title: '',
  spacer: 'spacer',
  badgeSlot: 'ab-badge-slot',
  badge: 'ab-badge',
  avatar: { outer: 'ab-avatar', fallback: 'ab-avatar-initials' },
  sheet: {},
  navLink: '',
  pop: '',
  field: {},
  menu: {},
};

export const CSSAppBar: Story = {
  name: 'CSS — App bar',
  // No Tailwind at all: these rules are the whole design, ready to paste into your own
  // stylesheet.
  parameters: { tailwind: false },
  args: { ariaLabel: 'App bar', outerClass: 'app-bar', onSelect: fn() },
  render: (args) => html`
    <style>
      .app-bar-header {
        box-sizing: border-box;
        width: 640px;
        max-width: 100%;
        padding: 8px 12px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-xl);
        background: var(--demo-surface);
        color: var(--demo-fg);
        box-shadow: var(--demo-shadow-sm);
        font-family: ui-sans-serif, system-ui, sans-serif;
      }
      .app-bar-header * {
        box-sizing: border-box;
      }
      /* No Tailwind preflight here: the hidden attribute must win over the display rules. */
      .app-bar-header [hidden] {
        display: none !important;
      }
      .app-bar {
        display: flex;
        align-items: center;
        gap: 4px;
        width: 100%;
      }
      .ab-btn {
        position: relative;
        display: grid;
        flex-shrink: 0;
        place-items: center;
        width: 40px;
        height: 40px;
        padding: 0;
        border: 0;
        border-radius: 9999px;
        background: transparent;
        color: var(--demo-fg);
        font: inherit;
        line-height: 1;
        cursor: pointer;
      }
      /* A flex box, so the inline svg sits on the centre line rather than a baseline. */
      .ab-btn empty-tortilla-icon {
        display: flex;
      }
      .ab-avatar {
        display: grid;
        place-items: center;
        width: 32px;
        height: 32px;
        overflow: hidden;
        border-radius: 9999px;
        background: var(--demo-muted);
      }
      .ab-avatar-initials {
        display: block;
        font-size: 12px;
        font-weight: 600;
        line-height: 1;
        color: var(--demo-fg);
      }
      .ab-btn:hover {
        background: var(--demo-muted);
      }
      .ab-btn:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .ab-badge-slot {
        position: absolute;
        top: 2px;
        inset-inline-end: 2px;
      }
      .ab-badge {
        display: grid;
        place-items: center;
        min-width: 16px;
        height: 16px;
        padding: 0 4px;
        border-radius: 9999px;
        background: var(--demo-danger);
        color: var(--demo-on-danger);
        box-shadow: 0 0 0 2px var(--demo-surface);
        font-size: 10px;
        font-weight: 600;
        line-height: 1;
      }
      .app-bar h1 {
        margin: 0;
        margin-inline-start: 4px;
        overflow: hidden;
        font-size: 18px;
        font-weight: 600;
        line-height: 40px;
        white-space: nowrap;
        text-overflow: ellipsis;
      }
      .app-bar .spacer {
        flex: 1;
      }
      /* The drawer: the sheet's own panel (it carries data-side), not the menus' panels. */
      .app-bar-header [data-part='overlay'] {
        position: fixed;
        inset: 0;
        z-index: 40;
        display: flex;
        justify-content: flex-start;
        background: var(--demo-overlay);
      }
      .app-bar-header [data-part='panel'][data-side] {
        display: flex;
        flex-direction: column;
        width: 288px;
        max-width: 100%;
        height: 100%;
        border-inline-end: 1px solid var(--demo-line);
        border-start-end-radius: var(--demo-radius-xl);
        border-end-end-radius: var(--demo-radius-xl);
        background: var(--demo-surface);
        color: var(--demo-fg);
        box-shadow: var(--demo-shadow-lg);
      }
      /* The drawer's motion, only when the reader has not asked for reduced motion. */
      @media (prefers-reduced-motion: no-preference) {
        .app-bar-header [data-part='overlay'][data-state='open'] {
          animation: ab-fade-in 200ms ease both;
        }
        .app-bar-header [data-part='overlay'][data-state='closing'] {
          animation: ab-fade-out 220ms ease both;
        }
        .app-bar-header [data-part='panel'][data-side='left'][data-state='open'] {
          animation: ab-slide-in 280ms cubic-bezier(0.32, 0, 0.15, 1) both;
        }
        .app-bar-header [data-part='panel'][data-side='left'][data-state='closing'] {
          animation: ab-slide-out 240ms cubic-bezier(0.32, 0, 0.15, 1) both;
        }
      }
      @keyframes ab-fade-in {
        from {
          opacity: 0;
        }
      }
      @keyframes ab-fade-out {
        to {
          opacity: 0;
        }
      }
      @keyframes ab-slide-in {
        from {
          transform: translateX(-100%);
        }
      }
      @keyframes ab-slide-out {
        to {
          transform: translateX(-100%);
        }
      }
      .app-bar-header [data-part='panel'][data-side] [data-part='header'] {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 16px 20px;
        border-bottom: 1px solid var(--demo-line);
      }
      .app-bar-header [data-part='panel'][data-side] [data-part='title'] {
        margin: 0;
        font-size: 18px;
        font-weight: 600;
      }
      .app-bar-header [data-part='panel'][data-side] [data-part='close-button'] {
        display: grid;
        place-items: center;
        width: 32px;
        height: 32px;
        padding: 0;
        border: 0;
        border-radius: var(--demo-radius);
        background: none;
        color: var(--demo-fg-muted);
        line-height: 1;
        cursor: pointer;
      }
      .app-bar-header [data-part='panel'][data-side] [data-part='close-button']:hover {
        background: var(--demo-muted);
        color: var(--demo-fg);
      }
      .app-bar-header [data-part='panel'][data-side] [data-part='close-button']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .app-bar-header nav a {
        display: block;
        margin: 4px 8px 0;
        padding: 8px 12px;
        border-radius: var(--demo-radius);
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg);
        text-decoration: none;
      }
      .app-bar-header nav a:hover {
        background: var(--demo-muted);
      }
      .app-bar-header nav a:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .app-bar-header nav a[aria-current='page'] {
        background: var(--demo-accent-soft);
        color: var(--demo-accent-fg);
        font-weight: 500;
      }
      /* Search popover and the two menus: floating panels on the surface colour. */
      .app-bar-header .search-pop [data-part='panel'],
      .app-bar-header empty-tortilla-dropdown-menu [data-part='panel'] {
        z-index: 30;
        padding: 12px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        color: var(--demo-fg);
        box-shadow: var(--demo-shadow);
      }
      .app-bar-header .search-pop [data-part='panel'] {
        width: 288px;
        max-width: calc(100vw - 32px);
      }
      .app-bar-header empty-tortilla-dropdown-menu [data-part='panel'] {
        padding: 4px;
      }
      .app-bar-header label {
        display: block;
        margin-bottom: 6px;
        font-size: 14px;
        font-weight: 500;
        line-height: 20px;
        color: var(--demo-fg);
      }
      .app-bar-header [data-part='input-wrapper'] {
        display: flex;
        align-items: center;
        gap: 8px;
        height: 36px;
        padding: 0 12px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
      }
      /* The field's prefix and suffix wrappers are always rendered: empty, they take no gap. */
      .app-bar-header
        [data-part='input-wrapper']
        > :is([data-part='prefix'], [data-part='suffix']):empty {
        display: none;
      }
      .app-bar-header [data-part='input-wrapper']:focus-within {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .app-bar-header [data-part='input-wrapper'] [data-part='input'] {
        flex: 1;
        width: 100%;
        min-width: 0;
        padding: 0;
        border: 0;
        background: transparent;
        color: var(--demo-fg);
        font: inherit;
        font-size: 14px;
        outline: 2px solid transparent;
      }
      .app-bar-header [data-part='input-wrapper'] [data-part='input']::placeholder {
        color: var(--demo-fg-subtle);
      }
      .app-bar-header [role='menu'] {
        display: flex;
        flex-direction: column;
        gap: 2px;
        min-width: 224px;
      }
      .app-bar-header [role='menuitem'] {
        padding: 8px 12px;
        border-radius: var(--demo-radius);
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg);
        text-align: start;
        cursor: pointer;
      }
      .app-bar-header [role='menuitem']:hover {
        background: var(--demo-muted);
      }
      .app-bar-header [role='menuitem']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
        background: var(--demo-muted);
      }
    </style>
    <header class="app-bar-header">${render(args, APP_BAR(CSS_APP_BAR, args.onSelect))}</header>
  `,
  play: inTestRunner(async (ctx) => {
    await appBarPlay(ctx);
    expect(getComputedStyle(within(ctx.canvasElement).getByRole('toolbar')).display).toBe('flex');
  }),
};

// ── Media controls: toolbar over a video ───────────────────────────────────
// Not a component of its own: a media player is this toolbar over a
// `<video>` — play/pause and mute are `empty-tortilla-toggle`s, seek and volume two
// `empty-tortilla-slider`s, captions and speed an `empty-tortilla-dropdown-menu` of radio items,
// the transcript an `empty-tortilla-collapsible`. The demo clip has no media source, so a small
// model owns the clock (3:00, a tint drifting over the poster). With a real `src` the same
// handlers would call `video.play()` / `video.pause()` and set `currentTime`, `volume`,
// `muted` and `playbackRate`, and the frame loop would give way to `timeupdate`.
// Keys anywhere inside the player (single-key shortcuts only while focus is in it, WCAG 2.1.4):
// K play-pause, J / L skip back and forward (10 s here; the audio player's buttons say 15 and 30,
// so its J / L say the same, set by `data-skip-back` / `data-skip-forward` on the frame), M mute.
// The frame is `tabindex="-1"`: a click on it keeps the shortcuts, but it is not a Tab stop of
// its own — Tab goes to the seek bar, then the toolbar (one stop: Left/Right and Home/End move
// between every control, sliders included; Up/Down or Page Up/Down change the focused slider).

type MediaClasses = {
  frame: string;
  screen: string;
  video: string;
  tint: string;
  timecode: string;
  caption: string;
  bar: string;
  btn: string;
  /** The two icons of each toggle: the player's `data-playing` / `data-muted` show one. */
  icons: Record<'start' | 'pause' | 'sound' | 'muted', string>;
  seek: Record<string, string>;
  /** The seek bar's own row: wrapper (focus ring), playhead line and the time bubble. */
  seekbar: string;
  playhead: string;
  bubble: string;
  volume: Record<string, string>;
  time: string;
  menu: Record<string, string>;
  transcript: Record<string, string>;
  line: string;
  /** The keyboard hint under the player. */
  hint: string;
};

const MEDIA_DURATION = 180;
const MEDIA_POSTER =
  'data:image/svg+xml;utf8,' +
  // demo-theme-raw-start: the poster is the picture itself, the same frame in either theme
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1e1b4b"/><stop offset="1" stop-color="#0f172a"/></linearGradient></defs><rect width="640" height="360" fill="url(#g)"/><circle cx="480" cy="120" r="70" fill="#4f46e5" opacity=".55"/><circle cx="180" cy="250" r="110" fill="#0ea5e9" opacity=".35"/></svg>',
  );
// demo-theme-raw-end

type MediaLine = { t: number; en: string; fr: string };
const MEDIA_LINES: MediaLine[] = [
  { t: 0, en: 'Welcome to the tortilla kitchen.', fr: 'Bienvenue dans la cuisine à tortillas.' },
  {
    t: 18,
    en: 'Start with warm water and a pinch of salt.',
    fr: 'Commencez par de l’eau tiède et une pincée de sel.',
  },
  {
    t: 41,
    en: 'Knead until the dough stops sticking.',
    fr: 'Pétrissez jusqu’à ce que la pâte ne colle plus.',
  },
  {
    t: 67,
    en: 'Rest it under a cloth for ten minutes.',
    fr: 'Laissez reposer sous un linge dix minutes.',
  },
  {
    t: 95,
    en: 'Roll each ball thin — you should see the board through it.',
    fr: 'Étalez chaque boule finement — la planche doit transparaître.',
  },
  {
    t: 124,
    en: 'A hot, dry pan: thirty seconds a side.',
    fr: 'Une poêle chaude et sèche : trente secondes par face.',
  },
  {
    t: 152,
    en: 'Stack them in a towel so they stay soft.',
    fr: 'Empilez-les dans un torchon pour qu’elles restent souples.',
  },
  { t: 171, en: 'That is all there is to it.', fr: 'C’est tout.' },
];
const MEDIA_RATES = [0.5, 1, 1.5, 2];

type MediaState = {
  time: number;
  playing: boolean;
  volume: number;
  muted: boolean;
  rate: number;
  captions: 'off' | 'en' | 'fr';
  scrubbing: boolean;
  /** The audio readout shows time left instead of time played. */
  remaining: boolean;
  raf: number;
  last: number;
  line: number;
  locale?: string;
};
const players = new WeakMap<HTMLElement, MediaState>();

const mediaFrame = (el: EventTarget | null) =>
  (el as HTMLElement).closest<HTMLElement>('[data-media]') as HTMLElement;
const mediaState = (frame: HTMLElement): MediaState => {
  let s = players.get(frame);
  if (!s) {
    s = {
      time: 0,
      playing: false,
      volume: 0.8,
      muted: false,
      rate: 1,
      captions: 'off',
      scrubbing: false,
      remaining: false,
      raf: 0,
      last: 0,
      line: -1,
      locale: frame.closest<HTMLElement>('[lang]')?.lang || undefined,
    };
    players.set(frame, s);
  }
  return s;
};

/** `m:ss`, each number through `Intl.NumberFormat` so the digits follow the locale. */
const formatTime = (seconds: number, locale?: string) => {
  const s = Math.max(0, Math.floor(seconds));
  const min = new Intl.NumberFormat(locale).format(Math.floor(s / 60));
  const sec = new Intl.NumberFormat(locale, { minimumIntegerDigits: 2 }).format(s % 60);
  return `${min}:${sec}`;
};
const mediaLineAt = (time: number) => {
  let i = 0;
  MEDIA_LINES.forEach((l, idx) => {
    if (l.t <= time) i = idx;
  });
  return i;
};
const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Writes the model into the DOM: the only place the visuals change. */
const paintMedia = (frame: HTMLElement) => {
  const s = mediaState(frame);
  const q = <T extends Element>(sel: string) => frame.querySelector<T>(sel);
  frame.style.setProperty('--media-hue', String(Math.round(200 + (s.time / MEDIA_DURATION) * 160)));
  frame.dataset.playing = String(s.playing);
  frame.dataset.muted = String(s.muted || s.volume === 0);
  // The audio mute icon follows the level: muted, low (under half) or high.
  frame.dataset.volume = s.muted || s.volume === 0 ? 'muted' : s.volume < 0.5 ? 'low' : 'high';
  const now = formatTime(s.time, s.locale);
  const total = formatTime(MEDIA_DURATION, s.locale);
  // The seek bar's playhead and time bubble sit at the same percentage as the fill.
  frame.style.setProperty('--media-pct', `${(s.time / MEDIA_DURATION) * 100}%`);
  const bubble = q('[data-media-bubble]');
  if (bubble) bubble.textContent = now;
  const timecode = q('[data-media-timecode]');
  if (timecode) timecode.textContent = now;
  const time = q('[data-media-time]');
  if (time) time.textContent = `${now} / ${total}`;
  // The audio readout: time played, or a minus and the time left (rounded up, as players do).
  // Its accessible name is this text plus a hidden "of 3:00, time left", so it starts with what
  // it shows (WCAG 2.5.3) and never changes with the toggle — aria-pressed carries the state.
  const clock = q('[data-media-clock]');
  if (clock)
    clock.textContent = s.remaining
      ? `-${formatTime(Math.ceil(MEDIA_DURATION - s.time), s.locale)}`
      : now;
  const readout = q<HTMLElement>('[data-media-readout]');
  if (readout) {
    readout.setAttribute('aria-pressed', String(s.remaining));
    readout.title = s.remaining ? 'Show time played' : 'Show time left';
  }
  const rateLabel = q('[data-media-rate-label]');
  if (rateLabel) rateLabel.textContent = `${new Intl.NumberFormat(s.locale).format(s.rate)}×`;
  // Chapters: the last one that has started is current.
  const chapters = Array.from(frame.querySelectorAll<HTMLElement>('[data-media-chapter]'));
  let current = -1;
  chapters.forEach((el, i) => {
    if (Number(el.dataset.mediaChapter) <= s.time) current = i;
  });
  chapters.forEach((el, i) => {
    if (i === current) el.setAttribute('aria-current', 'true');
    else el.removeAttribute('aria-current');
  });
  const seek = q<HTMLElement & { value?: number }>('[data-media-seek]');
  if (seek && !s.scrubbing) seek.value = Math.round(s.time);
  const play = q<HTMLElement & { pressed?: boolean; ariaLabel?: string }>('[data-media-play]');
  if (play) {
    play.pressed = s.playing;
    play.ariaLabel = s.playing ? 'Pause' : 'Play';
  }
  const mute = q<HTMLElement & { pressed?: boolean; ariaLabel?: string }>('[data-media-mute]');
  if (mute) {
    mute.pressed = s.muted;
    mute.ariaLabel = s.muted ? 'Unmute' : 'Mute';
  }
  const line = mediaLineAt(s.time);
  const caption = q<HTMLElement>('[data-media-caption]');
  if (caption) {
    caption.hidden = s.captions === 'off';
    if (s.captions !== 'off') {
      caption.lang = s.captions;
      caption.textContent = MEDIA_LINES[line][s.captions];
    }
  }
  frame.querySelectorAll<HTMLElement>('[data-media-line]').forEach((el, i) => {
    if (i === line) el.setAttribute('aria-current', 'true');
    else el.removeAttribute('aria-current');
    // Follow the transcript while playing — but only when the line changes and it is open.
    if (i === line && s.playing && line !== s.line && !el.closest('[data-part="content"][hidden]'))
      el.scrollIntoView({ block: 'nearest', behavior: reducedMotion() ? 'auto' : 'smooth' });
  });
  s.line = line;
  frame
    .querySelectorAll<HTMLElement & { checked?: boolean }>('[data-media-captions]')
    .forEach((el) => (el.checked = el.dataset.mediaCaptions === s.captions));
  frame
    .querySelectorAll<HTMLElement & { checked?: boolean }>('[data-media-rate]')
    .forEach((el) => (el.checked = Number(el.dataset.mediaRate) === s.rate));
};

const mediaTick = (frame: HTMLElement) => (now: number) => {
  const s = mediaState(frame);
  if (!s.playing || !frame.isConnected) return;
  s.time = Math.min(MEDIA_DURATION, s.time + ((now - s.last) / 1000) * s.rate);
  s.last = now;
  if (s.time >= MEDIA_DURATION) s.playing = false;
  paintMedia(frame);
  if (s.playing) s.raf = requestAnimationFrame(mediaTick(frame));
};
const mediaPlay = (frame: HTMLElement, playing: boolean) => {
  const s = mediaState(frame);
  if (playing && s.time >= MEDIA_DURATION) s.time = 0;
  s.playing = playing;
  cancelAnimationFrame(s.raf);
  if (playing) {
    s.last = performance.now();
    s.raf = requestAnimationFrame(mediaTick(frame));
  }
  paintMedia(frame);
};
const mediaSeek = (frame: HTMLElement, time: number) => {
  const s = mediaState(frame);
  s.time = Math.min(MEDIA_DURATION, Math.max(0, time));
  paintMedia(frame);
};
const mediaMenu = (e: CustomEvent<{ value: string }>) => {
  const frame = mediaFrame(e.currentTarget);
  const s = mediaState(frame);
  const [kind, value] = e.detail.value.split(':');
  if (kind === 'cc') s.captions = value as MediaState['captions'];
  if (kind === 'rate') s.rate = Number(value);
  paintMedia(frame);
};
const mediaKeys = (e: KeyboardEvent) => {
  const frame = e.currentTarget as HTMLElement;
  const target = e.target as HTMLElement;
  // Sliders, text controls and open menus keep their own keys.
  if (target.closest('input,textarea,[contenteditable="true"],[role="menu"]')) return;
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const s = mediaState(frame);
  const back = Number(frame.dataset.skipBack) || 10;
  const forward = Number(frame.dataset.skipForward) || 10;
  switch (e.key.toLowerCase()) {
    case 'k':
      e.preventDefault();
      mediaPlay(frame, !s.playing);
      break;
    case 'j':
      e.preventDefault();
      mediaSeek(frame, s.time - back);
      break;
    case 'l':
      e.preventDefault();
      mediaSeek(frame, s.time + forward);
      break;
    case 'm':
      e.preventDefault();
      s.muted = !s.muted;
      paintMedia(frame);
      break;
  }
};
/**
 * The seek slider speaks time, not a bare number: whenever the component rewrites its
 * `aria-valuetext` (each render), the observer puts the `m:ss of m:ss` reading back. Setting
 * the same text again does not fire the observer, so there is no loop.
 */
const seekValueText = (el?: Element) => {
  const host = el as (HTMLElement & { mediaObserved?: boolean }) | undefined;
  if (!host || host.mediaObserved) return;
  host.mediaObserved = true;
  const fix = () => {
    // The ref lands before the slider is inside the frame: resolve it per call.
    const frame = mediaFrame(host);
    const input = host.querySelector<HTMLInputElement>('input[type="range"]');
    if (!frame || !input) return;
    const s = mediaState(frame);
    const text = `${formatTime(Number(input.value), s.locale)} of ${formatTime(MEDIA_DURATION, s.locale)}`;
    if (input.getAttribute('aria-valuetext') !== text) input.setAttribute('aria-valuetext', text);
  };
  new MutationObserver(fix).observe(host, {
    attributes: true,
    subtree: true,
    childList: true,
    attributeFilter: ['aria-valuetext'],
  });
  fix();
};
// The frame's ref lands before the toolbar child part is committed: paint once lit is done.
const mediaInit = (el?: Element) => {
  if (el) queueMicrotask(() => paintMedia(el as HTMLElement));
};

/**
 * The seek bar is its own Tab stop, outside the toolbar, as in YouTube, Spotify and Apple
 * Podcasts: a toolbar's arrows move between controls, so a seek bar inside one cannot also
 * seek with them. Here the arrows seek, in steps a listener can hear the difference in:
 * ← → ↑ ↓ five seconds, Page Up / Page Down thirty, Home / End the ends. The keys are taken
 * in the capture phase on the wrapper, before the slider would move one second at a time.
 */
const SEEK_STEPS: Record<string, number> = {
  ArrowLeft: -5,
  ArrowDown: -5,
  ArrowRight: 5,
  ArrowUp: 5,
  PageDown: -30,
  PageUp: 30,
};
const seekKeys = {
  capture: true,
  handleEvent(e: KeyboardEvent) {
    if (!(e.target as HTMLElement).matches('input[type="range"]')) return;
    const frame = mediaFrame(e.currentTarget);
    const s = mediaState(frame);
    let time: number;
    if (e.key === 'Home') time = 0;
    else if (e.key === 'End') time = MEDIA_DURATION;
    else if (e.key in SEEK_STEPS) {
      // Left and right follow the writing direction, as the slider's own keys do.
      const rtl = getComputedStyle(frame).direction === 'rtl';
      const flip = rtl && (e.key === 'ArrowLeft' || e.key === 'ArrowRight') ? -1 : 1;
      time = s.time + SEEK_STEPS[e.key] * flip;
    } else return;
    e.preventDefault();
    e.stopPropagation();
    mediaSeek(frame, time);
  },
};

type SeekClasses = Pick<MediaClasses, 'seek' | 'seekbar' | 'playhead' | 'bubble'>;
const MEDIA_SEEK = (cls: SeekClasses) => html`
  <div class=${cls.seekbar} data-media-seekbar @keydown=${seekKeys}>
    <span class=${cls.bubble} data-media-bubble aria-hidden="true">0:00</span>
    <empty-tortilla-slider
      data-media-seek
      class=${cls.seek.host}
      ${ref(seekValueText)}
      .min=${0}
      .max=${MEDIA_DURATION}
      .step=${1}
      .defaultValue=${0}
      .ariaLabel=${'Seek'}
      .outerClass=${cls.seek.outer}
      .controlClass=${cls.seek.control}
      .trackClass=${cls.seek.track}
      .rangeClass=${cls.seek.range}
      .thumbClass=${cls.seek.thumb}
      .inputClass=${cls.seek.input}
      @emptyTortillaSliderInput=${(e: CustomEvent<number>) => {
        const frame = mediaFrame(e.currentTarget);
        mediaState(frame).scrubbing = true;
        mediaSeek(frame, e.detail);
      }}
      @emptyTortillaSliderChange=${(e: CustomEvent<number>) => {
        const frame = mediaFrame(e.currentTarget);
        mediaState(frame).scrubbing = false;
        mediaSeek(frame, e.detail);
      }}
    ></empty-tortilla-slider>
    <span class=${cls.playhead} data-media-playhead aria-hidden="true"></span>
  </div>
`;

const MEDIA_CONTROLS = (cls: MediaClasses) => html`
  <empty-tortilla-toggle
    data-media-play
    manual
    title="Play / pause (K)"
    .ariaLabel=${'Play'}
    .outerClass=${cls.btn}
    @emptyTortillaToggleChange=${(e: CustomEvent<boolean>) =>
      mediaPlay(mediaFrame(e.currentTarget), e.detail)}
  >
    <empty-tortilla-icon
      data-icon="play"
      class=${cls.icons.start}
      icon="lucide:play"
      size="20"
    ></empty-tortilla-icon>
    <empty-tortilla-icon
      data-icon="pause"
      class=${cls.icons.pause}
      icon="lucide:pause"
      size="20"
    ></empty-tortilla-icon>
  </empty-tortilla-toggle>
  <span class=${cls.time} data-media-time aria-hidden="true">0:00 / 3:00</span>
  <empty-tortilla-toggle
    data-media-mute
    manual
    title="Mute (M)"
    .ariaLabel=${'Mute'}
    .outerClass=${cls.btn}
    @emptyTortillaToggleChange=${(e: CustomEvent<boolean>) => {
      const frame = mediaFrame(e.currentTarget);
      mediaState(frame).muted = e.detail;
      paintMedia(frame);
    }}
  >
    <empty-tortilla-icon
      data-icon="sound"
      class=${cls.icons.sound}
      icon="lucide:volume-2"
      size="20"
    ></empty-tortilla-icon>
    <empty-tortilla-icon
      data-icon="muted"
      class=${cls.icons.muted}
      icon="lucide:volume-x"
      size="20"
    ></empty-tortilla-icon>
  </empty-tortilla-toggle>
  <empty-tortilla-slider
    data-media-volume
    class=${cls.volume.host}
    .min=${0}
    .max=${1}
    .step=${0.01}
    .defaultValue=${0.8}
    .ariaLabel=${'Volume'}
    .numberFormat=${{ style: 'percent' }}
    .outerClass=${cls.volume.outer}
    .controlClass=${cls.volume.control}
    .trackClass=${cls.volume.track}
    .rangeClass=${cls.volume.range}
    .thumbClass=${cls.volume.thumb}
    .inputClass=${cls.volume.input}
    @emptyTortillaSliderInput=${(e: CustomEvent<number>) => {
      const frame = mediaFrame(e.currentTarget);
      const s = mediaState(frame);
      s.volume = e.detail;
      s.muted = s.volume === 0;
      paintMedia(frame);
    }}
  ></empty-tortilla-slider>
  <empty-tortilla-dropdown-menu
    placement="top-end"
    menu-label="Captions and speed"
    .panelClass=${cls.menu.panel}
    .menuClass=${cls.menu.menu}
    .itemClass=${cls.menu.item}
    @emptyTortillaDropdownMenuSelect=${mediaMenu}
  >
    <button
      slot="trigger"
      class=${cls.btn}
      aria-haspopup="menu"
      aria-label="Captions and speed"
      title="Captions and speed"
    >
      <empty-tortilla-icon icon="lucide:captions" size="20"></empty-tortilla-icon>
    </button>
    ${(['off', 'en', 'fr'] as const).map(
      (code) => html`
        <empty-tortilla-menu-item
          value=${'cc:' + code}
          type="menuitemradio"
          data-media-captions=${code}
          lang=${code === 'off' ? nothing : code}
          ?checked=${code === 'off'}
        >
          <empty-tortilla-icon slot="icon" icon="lucide:check" size="14"></empty-tortilla-icon>
          ${code === 'off' ? 'Captions off' : code === 'en' ? 'English' : 'Français'}
        </empty-tortilla-menu-item>
      `,
    )}
    <empty-tortilla-separator
      .decorative=${false}
      .outerClass=${cls.menu.separator}
    ></empty-tortilla-separator>
    ${MEDIA_RATES.map(
      (rate) => html`
        <empty-tortilla-menu-item
          value=${'rate:' + rate}
          type="menuitemradio"
          data-media-rate=${rate}
          ?checked=${rate === 1}
        >
          <empty-tortilla-icon slot="icon" icon="lucide:check" size="14"></empty-tortilla-icon>
          ${new Intl.NumberFormat().format(rate)}× speed
        </empty-tortilla-menu-item>
      `,
    )}
  </empty-tortilla-dropdown-menu>
  <button
    type="button"
    class=${cls.btn}
    aria-label="Full screen"
    title="Full screen"
    @click=${(e: Event) =>
      mediaFrame(e.currentTarget)
        .requestFullscreen?.()
        .catch(() => {})}
  >
    <empty-tortilla-icon icon="lucide:maximize" size="20"></empty-tortilla-icon>
  </button>
`;

/** Story-only visually hidden text: read as part of a name, never drawn. */
const VISUALLY_HIDDEN =
  'position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0';

const MEDIA_HINT = (cls: string, back = 10, forward = 10) => html`
  <p class=${cls} data-media-hint>
    Tab to the progress bar, ← → to seek. Tab again to the controls, ← → between them. Up and Down
    change the volume. With focus in the player: K play or pause, J back ${back} s, L forward
    ${forward} s, M mute.
  </p>
`;

const MEDIA_PLAYER = (args: Record<string, any>, cls: MediaClasses) => html`
  <div
    class=${cls.frame}
    data-media
    ${ref(mediaInit)}
    tabindex="-1"
    role="region"
    aria-label="Video player"
    @keydown=${mediaKeys}
  >
    <div class=${cls.screen}>
      <video class=${cls.video} muted playsinline preload="none" poster=${MEDIA_POSTER}></video>
      <div class=${cls.tint} aria-hidden="true"></div>
      <span class=${cls.timecode} data-media-timecode aria-hidden="true">0:00</span>
      <p class=${cls.caption} data-media-caption hidden></p>
      <div class=${cls.bar}>${MEDIA_SEEK(cls)} ${render(args, MEDIA_CONTROLS(cls))}</div>
    </div>
    <empty-tortilla-collapsible
      .outerClass=${cls.transcript.outer}
      .triggerClass=${cls.transcript.trigger}
      .triggerIconClass=${cls.transcript.icon}
      .contentClass=${cls.transcript.content}
    >
      <span slot="trigger">Transcript</span>
      <empty-tortilla-icon
        slot="trigger-icon"
        icon="lucide:chevron-down"
        size="16"
      ></empty-tortilla-icon>
      <ol class=${cls.transcript.list}>
        ${MEDIA_LINES.map(
          (l) => html`
            <li>
              <button
                type="button"
                class=${cls.line}
                data-media-line
                @click=${(e: Event) => mediaSeek(mediaFrame(e.currentTarget), l.t)}
              >
                <time datetime=${`PT${l.t}S`}>${formatTime(l.t)}</time>
                <span>${l.en}</span>
              </button>
            </li>
          `,
        )}
      </ol>
    </empty-tortilla-collapsible>
    ${MEDIA_HINT(cls.hint)}
  </div>
`;

/**
 * Walks the player the way a keyboard user does. Tab from the player lands on the seek bar,
 * a Tab stop of its own: the arrows seek five seconds, Page Up thirty, Home the start, and the
 * time bubble follows. Tab again lands on the toolbar's one stop; Right visits every control
 * in order and wraps, Home/End jump to the ends, Up/Down change the volume, and Tab leaves for
 * `exit`. Every stop has to show its focus ring (`:focus-visible`).
 */
const walkMediaBar = async (
  canvasElement: HTMLElement,
  barName: string,
  order: (string | RegExp)[],
  exit: string,
) => {
  const canvas = within(canvasElement);
  const bar = canvas.getByRole('toolbar', { name: barName });
  const control = (name: string | RegExp) =>
    within(bar).queryByRole('slider', { name }) ?? within(bar).getByRole('button', { name });
  const ringed = () => expect(document.activeElement!.matches(':focus-visible')).toBe(true);
  const seek = canvas.getByRole('slider', { name: 'Seek' });
  const bubble = canvasElement.querySelector<HTMLElement>('[data-media-bubble]')!;
  const seekTo = async (keys: string, text: string) => {
    await userEvent.keyboard(keys);
    await waitFor(() => expect(seek).toHaveAttribute('aria-valuetext', `${text} of 3:00`));
    expect(bubble.textContent).toBe(text);
  };
  const frame = canvasElement.querySelector<HTMLElement>('[data-media]')!;
  // The frame hosts the shortcuts but is no Tab stop of its own.
  expect(frame).toHaveAttribute('tabindex', '-1');
  frame.focus();
  // The seek bar: outside the toolbar, its own stop; the arrows seek.
  await userEvent.tab();
  await waitFor(() => expect(seek).toHaveFocus());
  await userEvent.tab({ shift: true });
  expect(document.activeElement).not.toBe(frame);
  await userEvent.tab();
  await waitFor(() => expect(seek).toHaveFocus());
  ringed();
  expect(bar.contains(seek)).toBe(false);
  await seekTo('{Home}', '0:00');
  await seekTo('{ArrowRight}{ArrowRight}', '0:10');
  await seekTo('{PageUp}', '0:40');
  await seekTo('{ArrowLeft}', '0:35');
  await seekTo('{End}', '3:00');
  await seekTo('{Home}', '0:00');
  // The toolbar: one stop, the arrows move between the controls, each one ringed.
  await userEvent.tab();
  await waitFor(() => expect(control(order[0])).toHaveFocus());
  ringed();
  for (const name of [...order.slice(1), order[0]]) {
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(() => expect(control(name)).toHaveFocus());
    ringed();
  }
  // Moving through the toolbar never seeks.
  expect(seek).toHaveAttribute('aria-valuetext', '0:00 of 3:00');
  await userEvent.keyboard('{End}');
  await waitFor(() => expect(control(order[order.length - 1])).toHaveFocus());
  await userEvent.keyboard('{Home}');
  await waitFor(() => expect(control(order[0])).toHaveFocus());
  // Up/Down belong to the volume slider: a step up and back.
  const volume = within(bar).getByRole('slider', { name: 'Volume' }) as HTMLInputElement;
  volume.focus();
  const level = volume.value;
  await userEvent.keyboard('{ArrowUp}');
  await waitFor(() => expect(volume.value).not.toBe(level));
  await userEvent.keyboard('{ArrowDown}');
  await waitFor(() => expect(volume.value).toBe(level));
  expect(volume).toHaveFocus();
  // One Tab stop: Tab leaves the whole bar.
  await userEvent.tab();
  await waitFor(() => expect(canvas.getByRole('button', { name: exit })).toHaveFocus());
};

const mediaControlsPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  await walkMediaBar(
    canvasElement,
    'Media controls',
    ['Play', 'Mute', 'Volume', 'Captions and speed', 'Full screen'],
    'Transcript',
  );
  const canvas = within(canvasElement);
  const frame = canvasElement.querySelector<HTMLElement>('[data-media]')!;
  const bar = canvas.getByRole('toolbar', { name: 'Media controls' });
  expect(within(bar).getByRole('button', { name: 'Captions and speed' })).toHaveAttribute(
    'aria-haspopup',
    'menu',
  );
  const play = within(bar).getByRole('button', { name: 'Play' });
  await userEvent.click(play);
  await waitFor(() => expect(play).toHaveAttribute('aria-pressed', 'true'));
  await waitFor(() => expect(play).toHaveAttribute('aria-label', 'Pause'));
  expect(frame.dataset.playing).toBe('true');
  await userEvent.click(play);
  await waitFor(() => expect(play).toHaveAttribute('aria-pressed', 'false'));
  // The seek slider speaks time: halfway is 1:30 of 3:00.
  const seek = canvas.getByRole('slider', { name: 'Seek' });
  await fireEvent.input(seek, { target: { value: '90' } });
  await fireEvent.change(seek, { target: { value: '90' } });
  await waitFor(() => expect(seek).toHaveAttribute('aria-valuetext', '1:30 of 3:00'));
  expect(frame.querySelector('[data-media-timecode]')!.textContent).toBe('1:30');
  // Captions: a radio menu; French draws the caption for the current line.
  await userEvent.click(within(bar).getByRole('button', { name: 'Captions and speed' }));
  await userEvent.click(await canvas.findByRole('menuitemradio', { name: 'Français' }));
  await waitFor(() => expect(canvas.queryByRole('menuitemradio')).toBeNull());
  const caption = frame.querySelector<HTMLElement>('[data-media-caption]')!;
  await waitFor(() => expect(caption).not.toHaveAttribute('hidden'));
  expect(caption.lang).toBe('fr');
  expect(caption.textContent).toBe(MEDIA_LINES[3].fr);
  await waitFor(() =>
    expect(frame.querySelector('[data-media-captions="fr"]')).toHaveAttribute('checked'),
  );
  // The transcript seeks: a line click moves the clock to its timestamp and marks it current.
  await userEvent.click(canvas.getByRole('button', { name: 'Transcript' }));
  const line = await canvas.findByRole('button', { name: /Start with warm water/ });
  await userEvent.click(line);
  await waitFor(() => expect(seek).toHaveAttribute('aria-valuetext', '0:18 of 3:00'));
  expect(line).toHaveAttribute('aria-current', 'true');
  // One Tab stop for the whole bar: Play, then the arrow keys walk the controls.
  play.focus();
  await userEvent.keyboard('{End}');
  await waitFor(() =>
    expect(within(bar).getByRole('button', { name: 'Full screen' })).toHaveFocus(),
  );
};

const TW_MEDIA_INPUT = 'absolute inset-0 m-0 h-full w-full cursor-pointer opacity-0';
// The player is a themed card; the controls laid over the screen are drawn on the picture,
// which stays dark in either theme, so they take the theme's over-media colours (on-media,
// scrim), the same in both themes on purpose.
const TW_MEDIA: MediaClasses = {
  frame:
    'group/media relative w-[40rem] max-w-full rounded-xl border border-line bg-surface font-sans text-fg shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
  video: 'absolute inset-0 h-full w-full rounded-t-[11px] object-cover',
  // demo-theme-raw-start: the picture itself (the video's black frame and the hue the scene shifts through) is media content, the same in either theme
  screen: 'relative aspect-video w-full rounded-t-[11px] bg-slate-950 text-on-media',
  tint: 'absolute inset-0 rounded-t-[11px] [background:hsl(var(--media-hue)_70%_45%/0.35)] mix-blend-screen motion-safe:transition-[background] motion-safe:duration-700',
  // demo-theme-raw-end
  // Monospace digits sit high in their line box: each mono readout is trimmed to its cap height
  // (`text-box`), so the digits are centred by the box, not by the font's ascent and descent.
  timecode: `absolute start-4 top-4 rounded-md bg-scrim px-2 py-2 font-mono text-sm tabular-nums [text-box:trim-both_cap_alphabetic]`,
  caption:
    'absolute inset-x-8 bottom-16 m-0 rounded-md bg-scrim px-3 py-1.5 text-center text-base leading-snug',
  // The bar is a size container: on a narrow player the time readout (the timecode and the
  // seek bar say the same) steps aside and the volume slider narrows, so every control fits.
  bar: '@container absolute inset-x-0 bottom-0 bg-gradient-to-t from-scrim via-scrim/50 to-transparent px-3 pb-2 pt-8',
  btn: 'grid h-9 w-9 shrink-0 place-items-center rounded-full leading-none text-on-media hover:bg-on-media/15 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-on-media [&_empty-tortilla-icon]:flex',
  // The seek bar: a thin track with a lighter buffered stretch that thickens on hover and
  // focus. Its playhead is the story's own, placed by --media-pct.
  seek: {
    host: 'block w-full',
    outer: 'flex w-full items-center',
    control: 'relative h-5 w-full',
    track:
      'absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 overflow-hidden rounded-full bg-on-media/25 motion-safe:transition-[height] group-hover/seek:h-1.5 group-has-[:focus-visible]/seek:h-1.5 after:absolute after:inset-y-0 after:start-0 after:w-[72%] after:bg-on-media/15 after:content-[""]',
    range: 'absolute inset-y-0 start-0 rounded-full bg-on-media',
    thumb: 'hidden',
    input: TW_MEDIA_INPUT,
  },
  seekbar:
    'group/seek relative mb-1 rounded-md outline-offset-4 has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-on-media',
  playhead:
    'pointer-events-none absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-on-media opacity-0 shadow-sm motion-safe:transition-opacity rtl:translate-x-1/2 [inset-inline-start:var(--media-pct)] group-hover/seek:opacity-100 group-has-[:focus-visible]/seek:opacity-100 [@media(hover:none)]:opacity-100',
  // Volume: the thumb lives inside the track, so the track must not clip it.
  volume: {
    host: 'group/vol block w-20 shrink-0 @max-[24rem]:w-14',
    outer: 'flex w-full items-center',
    control:
      'relative h-9 w-full rounded-full has-[input:focus-visible]:outline-2 has-[input:focus-visible]:-outline-offset-2 has-[input:focus-visible]:outline-on-media',
    track: 'absolute inset-x-1.5 top-1/2 h-1 -translate-y-1/2 rounded-full bg-on-media/25',
    range: 'absolute inset-y-0 start-0 rounded-full bg-on-media',
    thumb:
      'absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-on-media shadow-sm motion-safe:transition-transform rtl:translate-x-1/2 group-hover/vol:scale-125 group-has-[:focus-visible]/vol:scale-125',
    input: TW_MEDIA_INPUT,
  },
  time: 'mx-1 shrink-0 font-mono text-xs tabular-nums text-on-media/80 @max-[24rem]:hidden [text-box:trim-both_cap_alphabetic]',
  // The time bubble: a scrim chip on the always-dark picture.
  bubble:
    'pointer-events-none absolute bottom-full mb-1.5 -translate-x-1/2 rounded-md bg-scrim px-1.5 py-1.5 font-mono text-xs font-semibold tabular-nums text-on-media opacity-0 shadow-md motion-safe:transition-opacity rtl:translate-x-1/2 [inset-inline-start:clamp(1.25rem,var(--media-pct),calc(100%_-_1.25rem))] group-has-[:focus-visible]/seek:opacity-100 [text-box:trim-both_cap_alphabetic]',
  icons: {
    start: 'group-data-[playing=true]/media:hidden!',
    pause: 'group-data-[playing=false]/media:hidden!',
    sound: 'group-data-[muted=true]/media:hidden!',
    muted: 'group-data-[muted=false]/media:hidden!',
  },
  menu: {
    panel: 'z-30 rounded-lg border border-line bg-surface p-1 text-fg shadow-md',
    menu: 'flex min-w-48 flex-col gap-0.5',
    item: 'flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-start text-sm text-fg hover:bg-muted focus-visible:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring aria-checked:font-medium aria-checked:text-accent-fg [&_[data-part=icon]]:grid [&_[data-part=icon]]:w-4 [&_[data-part=icon]]:place-items-center [&[aria-checked=false]_[data-part=icon]]:invisible [&_[data-part=shortcut]:empty]:hidden',
    separator: 'my-1 h-px bg-line',
  },
  transcript: {
    outer: 'border-t border-line',
    trigger:
      'flex w-full items-center justify-between border-0 bg-transparent px-4 py-2.5 text-sm font-medium text-fg hover:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring [&_empty-tortilla-icon]:flex',
    icon: 'motion-safe:transition-transform data-[state=open]:rotate-180',
    content: 'max-h-40 overflow-y-auto px-2 pb-2',
    list: 'm-0 grid list-none gap-0.5 p-0',
  },
  line: 'flex w-full items-baseline gap-3 rounded-md border-0 bg-transparent px-2 py-1.5 text-start text-sm text-fg-muted hover:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring aria-[current=true]:bg-accent-soft aria-[current=true]:font-medium aria-[current=true]:text-accent-fg [&_time]:font-mono [&_time]:text-xs [&_time]:tabular-nums [&_time]:text-fg-subtle',
  hint: 'm-0 border-t border-line px-4 py-2.5 text-xs text-fg-subtle',
};

export const TailwindMediaControls: Story = {
  name: 'Tailwind — Media controls',
  parameters: { tailwind: true },
  args: { ariaLabel: 'Media controls', outerClass: 'flex w-full items-center gap-0.5' },
  render: (args) => MEDIA_PLAYER(args, TW_MEDIA),
  play: inTestRunner(async (ctx) => {
    await mediaControlsPlay(ctx);
    expect(within(ctx.canvasElement).getByRole('toolbar').className).toContain('w-full');
  }),
};

const CSS_MEDIA: MediaClasses = {
  frame: 'mp',
  screen: 'mp-screen',
  video: 'mp-video',
  tint: 'mp-tint',
  timecode: 'mp-timecode',
  caption: 'mp-caption',
  bar: 'mp-bar',
  btn: 'mp-btn',
  icons: { start: '', pause: '', sound: '', muted: '' },
  seek: { host: 'mp-seek', outer: 'mp-slider' },
  seekbar: 'mp-seekbar',
  playhead: 'mp-playhead',
  bubble: 'mp-bubble',
  volume: { host: 'mp-volume', outer: 'mp-slider' },
  time: 'mp-time',
  menu: {},
  transcript: { list: 'mp-lines' },
  line: 'mp-line',
  hint: 'mp-hint',
};

export const CSSMediaControls: Story = {
  name: 'CSS — Media controls',
  // No Tailwind at all: these rules are the whole design, ready to paste into your own
  // stylesheet.
  parameters: { tailwind: false },
  args: { ariaLabel: 'Media controls', outerClass: 'mp-toolbar' },
  render: (args) => html`
    <style>
      .mp {
        position: relative;
        box-sizing: border-box;
        width: 640px;
        max-width: 100%;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-xl);
        background: var(--demo-surface);
        color: var(--demo-fg);
        box-shadow: var(--demo-shadow-lg);
        font-family: ui-sans-serif, system-ui, sans-serif;
      }
      .mp * {
        box-sizing: border-box;
      }
      /* No Tailwind preflight here: the hidden attribute must win over the display rules. */
      .mp [hidden] {
        display: none !important;
      }
      .mp:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      /*
        The player is a themed card. The controls laid over the screen are drawn on the
        picture, which stays dark in either theme, so they take the theme's over-media
        colours (on-media, scrim), the same in both themes on purpose.
      */
      .mp-screen {
        position: relative;
        width: 100%;
        aspect-ratio: 16 / 9;
        border-start-start-radius: 11px;
        border-start-end-radius: 11px;
        /* demo-theme-raw: the picture itself, the video's black frame, is media content */
        background: #020617;
        color: var(--demo-on-media);
      }
      .mp-video,
      .mp-tint {
        position: absolute;
        inset: 0;
        border-start-start-radius: 11px;
        border-start-end-radius: 11px;
      }
      .mp-video {
        width: 100%;
        height: 100%;
        object-fit: cover;
      }
      .mp-tint {
        /* demo-theme-raw: the hue the scene shifts through is the picture's, media content */
        background: hsl(var(--media-hue) 70% 45% / 0.35);
        mix-blend-mode: screen;
      }
      /* Monospace digits sit high in their line box: each mono readout is trimmed to its cap
         height, so the digits are centred by the box, not by the font's ascent and descent. */
      .mp-timecode {
        position: absolute;
        top: 16px;
        inset-inline-start: 16px;
        padding: 8px;
        text-box: trim-both cap alphabetic;
        border-radius: var(--demo-radius);
        background: var(--demo-scrim);
        font-family:
          ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New',
          monospace;
        font-size: 14px;
        line-height: 20px;
        font-variant-numeric: tabular-nums;
      }
      .mp-caption {
        position: absolute;
        right: 32px;
        bottom: 64px;
        left: 32px;
        margin: 0;
        padding: 6px 12px;
        border-radius: var(--demo-radius);
        background: var(--demo-scrim);
        font-size: 16px;
        line-height: 1.375;
        text-align: center;
      }
      .mp-bar {
        position: absolute;
        right: 0;
        bottom: 0;
        left: 0;
        padding: 32px 12px 8px;
        background: linear-gradient(
          to top,
          var(--demo-scrim),
          color-mix(in srgb, var(--demo-scrim) 50%, transparent) 50%,
          transparent
        );
      }
      .mp-btn {
        display: grid;
        flex-shrink: 0;
        place-items: center;
        width: 36px;
        height: 36px;
        padding: 0;
        border: 0;
        border-radius: 9999px;
        background: transparent;
        color: var(--demo-on-media);
        font: inherit;
        line-height: 1;
        cursor: pointer;
      }
      .mp-btn:hover {
        background: color-mix(in srgb, var(--demo-on-media) 15%, transparent);
      }
      .mp-btn:focus-visible {
        outline: 2px solid var(--demo-on-media);
        outline-offset: -2px;
      }
      .mp-seekbar:has(input:focus-visible) {
        outline: 2px solid var(--demo-on-media);
      }
      .mp-playhead {
        background: var(--demo-on-media);
        box-shadow: var(--demo-shadow-sm);
      }
      /* A thin track with a lighter buffered stretch, the fill solid. */
      .mp [data-part='track'] {
        background: color-mix(in srgb, var(--demo-on-media) 25%, transparent);
      }
      .mp-seek [data-part='track']::after {
        background: color-mix(in srgb, var(--demo-on-media) 15%, transparent);
      }
      .mp [data-part='range'] {
        background: var(--demo-on-media);
      }
      .mp-volume [data-part='thumb'] {
        background: var(--demo-on-media);
        box-shadow: var(--demo-shadow-sm);
      }
      .mp-volume [data-part='control']:has(input:focus-visible) {
        outline: 2px solid var(--demo-on-media);
        outline-offset: -2px;
      }
      .mp-time {
        color: color-mix(in srgb, var(--demo-on-media) 80%, transparent);
      }
      /* The time bubble: a scrim chip on the always-dark picture. */
      .mp-bubble {
        background: var(--demo-scrim);
        color: var(--demo-on-media);
      }
      .mp-toolbar {
        display: flex;
        align-items: center;
        gap: 2px;
        width: 100%;
      }
      /* A flex box, so the inline svg sits on the centre line rather than a baseline. */
      .mp-btn empty-tortilla-icon {
        display: flex;
      }
      /* The play and mute toggles show one of two icons from the player's state. */
      .mp[data-playing='true'] [data-icon='play'],
      .mp[data-playing='false'] [data-icon='pause'],
      .mp[data-muted='true'] [data-icon='sound'],
      .mp[data-muted='false'] [data-icon='muted'] {
        display: none;
      }
      /*
        The seek bar is its own Tab stop above the toolbar. Focused, it draws a ring round the
        bar, a playhead and a time bubble; the story places both at --media-pct.
      */
      .mp-seekbar {
        position: relative;
        margin-bottom: 4px;
        border-radius: var(--demo-radius);
        outline-offset: 4px;
      }
      .mp-seek {
        display: block;
        width: 100%;
      }
      /* Thinner than the volume control below, so it outranks the shared control rule. */
      .mp .mp-seek [data-part='control'] {
        height: 20px;
      }
      .mp-seek [data-part='thumb'] {
        display: none;
      }
      .mp-playhead {
        position: absolute;
        top: 50%;
        inset-inline-start: var(--media-pct);
        width: 14px;
        height: 14px;
        border-radius: 9999px;
        opacity: 0;
        transform: translate(-50%, -50%);
        pointer-events: none;
      }
      .mp-bubble {
        position: absolute;
        bottom: 100%;
        inset-inline-start: clamp(20px, var(--media-pct), calc(100% - 20px));
        margin-bottom: 6px;
        padding: 6px;
        text-box: trim-both cap alphabetic;
        border-radius: var(--demo-radius);
        box-shadow: var(--demo-shadow);
        font-family:
          ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New',
          monospace;
        font-size: 12px;
        font-weight: 600;
        line-height: 16px;
        font-variant-numeric: tabular-nums;
        opacity: 0;
        transform: translateX(-50%);
        pointer-events: none;
      }
      .mp-playhead:dir(rtl) {
        transform: translate(50%, -50%);
      }
      .mp-bubble:dir(rtl) {
        transform: translateX(50%);
      }
      .mp-seekbar:hover .mp-playhead,
      .mp-seekbar:has(input:focus-visible) .mp-playhead,
      .mp-seekbar:has(input:focus-visible) .mp-bubble {
        opacity: 1;
      }
      @media (hover: none) {
        .mp-playhead {
          opacity: 1;
        }
      }
      .mp-seekbar:hover [data-part='track'],
      .mp-seekbar:has(input:focus-visible) [data-part='track'] {
        height: 6px;
      }
      .mp-volume {
        display: block;
        flex-shrink: 0;
        width: 80px;
      }
      /*
        The bar is a size container: on a narrow player the time readout (the timecode and the
        seek bar say the same) steps aside and the volume slider narrows, so every control fits.
      */
      .mp-bar {
        container-type: inline-size;
      }
      @container (max-width: 24rem) {
        .mp-time {
          display: none;
        }
        .mp-volume {
          width: 56px;
        }
      }
      .mp-slider {
        display: flex;
        align-items: center;
        width: 100%;
      }
      .mp [data-part='control'] {
        position: relative;
        width: 100%;
        height: 36px;
        border-radius: 9999px;
      }
      .mp [data-part='track'] {
        position: absolute;
        top: 50%;
        right: 0;
        left: 0;
        height: 4px;
        border-radius: 9999px;
        transform: translateY(-50%);
      }
      .mp-seek [data-part='track'] {
        overflow: hidden;
      }
      .mp-volume [data-part='track'] {
        right: 6px;
        left: 6px;
      }
      .mp-seek [data-part='track']::after {
        content: '';
        position: absolute;
        top: 0;
        bottom: 0;
        inset-inline-start: 0;
        width: 72%;
      }
      .mp [data-part='range'] {
        position: absolute;
        top: 0;
        bottom: 0;
        inset-inline-start: 0;
        border-radius: 9999px;
      }
      .mp-volume [data-part='thumb'] {
        position: absolute;
        top: 50%;
        width: 12px;
        height: 12px;
        border-radius: 9999px;
        transform: translate(-50%, -50%);
      }
      .mp-volume [data-part='thumb']:dir(rtl) {
        transform: translate(50%, -50%);
      }
      .mp-volume:hover [data-part='thumb'],
      .mp-volume:has(:focus-visible) [data-part='thumb'] {
        transform: translate(-50%, -50%) scale(1.25);
      }
      .mp-volume:hover [data-part='thumb']:dir(rtl),
      .mp-volume:has(:focus-visible) [data-part='thumb']:dir(rtl) {
        transform: translate(50%, -50%) scale(1.25);
      }
      .mp [data-part='input'] {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        margin: 0;
        opacity: 0;
        cursor: pointer;
      }
      .mp-time {
        flex-shrink: 0;
        margin: 0 4px;
        font-family:
          ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New',
          monospace;
        font-size: 12px;
        line-height: 16px;
        font-variant-numeric: tabular-nums;
        text-box: trim-both cap alphabetic;
      }
      /* The captions and speed menu: the library's popup, a radio item per choice. */
      .mp empty-tortilla-dropdown-menu [data-part='panel'] {
        z-index: 30;
        padding: 4px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        color: var(--demo-fg);
        box-shadow: var(--demo-shadow);
      }
      .mp [role='menu'] {
        display: flex;
        flex-direction: column;
        gap: 2px;
        min-width: 192px;
      }
      .mp [role='menuitemradio'] {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 6px 10px;
        border-radius: var(--demo-radius);
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg);
        text-align: start;
        cursor: pointer;
      }
      .mp [role='menuitemradio']:hover {
        background: var(--demo-muted);
      }
      .mp [role='menuitemradio']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
        background: var(--demo-muted);
      }
      .mp [role='menuitemradio'][aria-checked='true'] {
        font-weight: 500;
        color: var(--demo-accent-fg);
      }
      .mp [role='menuitemradio'] [data-part='shortcut']:empty {
        display: none;
      }
      .mp [role='menuitemradio'] [data-part='icon'] {
        display: grid;
        width: 16px;
        place-items: center;
      }
      .mp [role='menuitemradio'][aria-checked='false'] [data-part='icon'] {
        visibility: hidden;
      }
      .mp [role='menu'] [role='separator'] {
        height: 1px;
        margin: 4px 0;
        background: var(--demo-line);
      }
      /* The transcript: a collapsible under the screen, the current line highlighted. */
      .mp empty-tortilla-collapsible {
        display: block;
        border-top: 1px solid var(--demo-line);
      }
      .mp empty-tortilla-collapsible [data-part='trigger'] {
        display: flex;
        align-items: center;
        justify-content: space-between;
        width: 100%;
        padding: 10px 16px;
        border: 0;
        background: transparent;
        color: var(--demo-fg);
        font: inherit;
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        cursor: pointer;
      }
      .mp empty-tortilla-collapsible [data-part='trigger']:hover {
        background: var(--demo-muted);
      }
      .mp empty-tortilla-collapsible [data-part='trigger']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      /* Flex boxes, so the chevron's inline svg sits on the centre line, not a baseline. */
      .mp [data-part='trigger-icon'],
      .mp [data-part='trigger-icon'] > * {
        display: flex;
      }
      .mp [data-part='trigger-icon'][data-state='open'] {
        transform: rotate(180deg);
      }
      .mp [data-part='content'] {
        max-height: 160px;
        padding: 0 8px 8px;
        overflow-y: auto;
      }
      .mp-hint {
        margin: 0;
        padding: 10px 16px;
        border-top: 1px solid var(--demo-line);
        color: var(--demo-fg-subtle);
        font-size: 12px;
        line-height: 16px;
      }
      .mp-lines {
        display: grid;
        gap: 2px;
        margin: 0;
        padding: 0;
        list-style: none;
      }
      .mp-line {
        display: flex;
        align-items: baseline;
        gap: 12px;
        width: 100%;
        padding: 6px 8px;
        border: 0;
        border-radius: var(--demo-radius);
        background: transparent;
        color: var(--demo-fg-muted);
        font: inherit;
        font-size: 14px;
        line-height: 20px;
        text-align: start;
        cursor: pointer;
      }
      .mp-line time {
        font-family:
          ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New',
          monospace;
        font-size: 12px;
        font-variant-numeric: tabular-nums;
        color: var(--demo-fg-subtle);
      }
      .mp-line:hover {
        background: var(--demo-muted);
      }
      .mp-line:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      .mp-line[aria-current='true'] {
        background: var(--demo-accent-soft);
        color: var(--demo-accent-fg);
        font-weight: 500;
      }
      @media (prefers-reduced-motion: no-preference) {
        .mp-tint {
          transition: background 700ms ease;
        }
        .mp-playhead,
        .mp-bubble {
          transition: opacity 150ms ease;
        }
        .mp-seek [data-part='track'] {
          transition: height 150ms ease;
        }
        .mp-volume [data-part='thumb'] {
          transition: transform 150ms ease;
        }
        .mp [data-part='trigger-icon'] {
          transition: transform 200ms ease;
        }
      }
    </style>
    ${MEDIA_PLAYER(args, CSS_MEDIA)}
  `,
  play: inTestRunner(async (ctx) => {
    await mediaControlsPlay(ctx);
    expect(getComputedStyle(within(ctx.canvasElement).getByRole('toolbar')).display).toBe('flex');
  }),
};

// ── Audio controls ─────────────────────────────────────────────────────────
// The same 3:00 story clock as the video player drives a sourceless <audio>: with a real `src`
// the handlers map onto `audio.play()/pause()`, `currentTime`, `volume`, `muted`,
// `playbackRate`, and the clock is replaced by the `timeupdate` event. The toolbar is the
// component under test; the seek slider sits on its own row as a waveform, the buttons below.

type AudioClasses = {
  card: string;
  head: string;
  art: string;
  title: string;
  artist: string;
  btn: string;
  icons: Record<'start' | 'pause' | 'sound' | 'soundLow' | 'muted', string>;
  seek: Record<string, string>;
  /** The seek bar's own row: wrapper (focus ring), playhead line and the time bubble. */
  seekbar: string;
  playhead: string;
  bubble: string;
  volume: Record<string, string>;
  readout: string;
  total: string;
  spacer: string;
  rate: string;
  menu: Record<string, string>;
  chapters: Record<string, string>;
  chapter: string;
  /** The keyboard hint under the player. */
  hint: string;
};

const AUDIO_RATES = [0.8, 1, 1.25, 1.5, 2];
const AUDIO_CHAPTERS = [
  { t: 0, title: 'Intro' },
  { t: 35, title: 'The dough' },
  { t: 92, title: 'Rolling and cooking' },
  { t: 150, title: 'Wrapping up' },
];
/** A waveform envelope used as a mask over the seek track, so the bars vary in height. */
const AUDIO_WAVE_MASK = (() => {
  const n = 64;
  const w = 256;
  const h = 24;
  const top: string[] = [];
  const bottom: string[] = [];
  for (let i = 0; i <= n; i++) {
    const x = ((i / n) * w).toFixed(1);
    const a = 0.2 + 0.8 * Math.abs(Math.sin(i * 0.9) * 0.6 + Math.sin(i * 0.37) * 0.4);
    const half = (a * h) / 2;
    top.push(`${x},${(h / 2 - half).toFixed(1)}`);
    bottom.unshift(`${x},${(h / 2 + half).toFixed(1)}`);
  }
  return (
    'data:image/svg+xml;utf8,' +
    encodeURIComponent(
      // A mask: only its alpha counts, so the polygon keeps SVG's default (opaque) fill.
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><polygon points="${[...top, ...bottom].join(' ')}"/></svg>`,
    )
  );
})();

// demo-theme-raw-start: the episode's cover art, the same picture in either theme
const AUDIO_ART = html`
  <svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true">
    <defs>
      <linearGradient id="ap-g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#f59e0b" />
        <stop offset="1" stop-color="#dc2626" />
      </linearGradient>
    </defs>
    <rect width="64" height="64" rx="12" fill="url(#ap-g)" />
    <circle cx="32" cy="32" r="18" fill="none" stroke="#fff7ed" stroke-width="3" opacity=".9" />
    <circle cx="32" cy="32" r="9" fill="#fff7ed" opacity=".95" />
    <circle cx="32" cy="32" r="3" fill="#dc2626" />
  </svg>
`;
// demo-theme-raw-end

const AUDIO_CONTROLS = (cls: AudioClasses) => html`
  <empty-tortilla-toggle
    data-media-play
    manual
    title="Play / pause (K)"
    .ariaLabel=${'Play'}
    .outerClass=${cls.btn}
    @emptyTortillaToggleChange=${(e: CustomEvent<boolean>) =>
      mediaPlay(mediaFrame(e.currentTarget), e.detail)}
  >
    <empty-tortilla-icon
      data-icon="play"
      class=${cls.icons.start}
      icon="lucide:play"
      size="20"
    ></empty-tortilla-icon>
    <empty-tortilla-icon
      data-icon="pause"
      class=${cls.icons.pause}
      icon="lucide:pause"
      size="20"
    ></empty-tortilla-icon>
  </empty-tortilla-toggle>
  <button
    type="button"
    class=${cls.btn}
    aria-label="Back 15 seconds"
    title="Back 15 seconds (J)"
    aria-keyshortcuts="J"
    @click=${(e: Event) => {
      const frame = mediaFrame(e.currentTarget);
      mediaSeek(frame, mediaState(frame).time - 15);
    }}
  >
    <empty-tortilla-icon icon="lucide:rotate-ccw" size="20"></empty-tortilla-icon>
  </button>
  <button
    type="button"
    class=${cls.btn}
    aria-label="Forward 30 seconds"
    title="Forward 30 seconds (L)"
    aria-keyshortcuts="L"
    @click=${(e: Event) => {
      const frame = mediaFrame(e.currentTarget);
      mediaSeek(frame, mediaState(frame).time + 30);
    }}
  >
    <empty-tortilla-icon icon="lucide:rotate-cw" size="20"></empty-tortilla-icon>
  </button>
  <button
    type="button"
    class=${cls.readout}
    data-media-readout
    aria-pressed="false"
    title="Show time left"
    @click=${(e: Event) => {
      const frame = mediaFrame(e.currentTarget);
      const s = mediaState(frame);
      s.remaining = !s.remaining;
      paintMedia(frame);
    }}
  >
    <span data-media-clock>0:00</span>
    <span class=${cls.total} aria-hidden="true">/ ${formatTime(MEDIA_DURATION)}</span>
    <span style=${VISUALLY_HIDDEN}>of ${formatTime(MEDIA_DURATION)}, time left</span>
  </button>
  <span class=${cls.spacer} aria-hidden="true"></span>
  <empty-tortilla-toggle
    data-media-mute
    manual
    title="Mute (M)"
    .ariaLabel=${'Mute'}
    .outerClass=${cls.btn}
    @emptyTortillaToggleChange=${(e: CustomEvent<boolean>) => {
      const frame = mediaFrame(e.currentTarget);
      mediaState(frame).muted = e.detail;
      paintMedia(frame);
    }}
  >
    <empty-tortilla-icon
      data-icon="sound"
      class=${cls.icons.sound}
      icon="lucide:volume-2"
      size="20"
    ></empty-tortilla-icon>
    <empty-tortilla-icon
      data-icon="sound-low"
      class=${cls.icons.soundLow}
      icon="lucide:volume-1"
      size="20"
    ></empty-tortilla-icon>
    <empty-tortilla-icon
      data-icon="muted"
      class=${cls.icons.muted}
      icon="lucide:volume-x"
      size="20"
    ></empty-tortilla-icon>
  </empty-tortilla-toggle>
  <empty-tortilla-slider
    data-media-volume
    class=${cls.volume.host}
    .min=${0}
    .max=${1}
    .step=${0.01}
    .defaultValue=${0.8}
    .ariaLabel=${'Volume'}
    .numberFormat=${{ style: 'percent' }}
    .outerClass=${cls.volume.outer}
    .controlClass=${cls.volume.control}
    .trackClass=${cls.volume.track}
    .rangeClass=${cls.volume.range}
    .thumbClass=${cls.volume.thumb}
    .inputClass=${cls.volume.input}
    @emptyTortillaSliderInput=${(e: CustomEvent<number>) => {
      const frame = mediaFrame(e.currentTarget);
      const s = mediaState(frame);
      s.volume = e.detail;
      s.muted = s.volume === 0;
      paintMedia(frame);
    }}
  ></empty-tortilla-slider>
  <empty-tortilla-dropdown-menu
    placement="top-end"
    menu-label="Speed"
    .panelClass=${cls.menu.panel}
    .menuClass=${cls.menu.menu}
    .itemClass=${cls.menu.item}
    @emptyTortillaDropdownMenuSelect=${mediaMenu}
  >
    <button slot="trigger" class=${cls.rate} aria-haspopup="menu" title="Playback speed">
      <span data-media-rate-label>1×</span><span style=${VISUALLY_HIDDEN}> speed</span>
    </button>
    ${AUDIO_RATES.map(
      (rate) => html`
        <empty-tortilla-menu-item
          value=${'rate:' + rate}
          type="menuitemradio"
          data-media-rate=${rate}
          ?checked=${rate === 1}
        >
          <empty-tortilla-icon slot="icon" icon="lucide:check" size="14"></empty-tortilla-icon>
          ${new Intl.NumberFormat().format(rate)}× speed
        </empty-tortilla-menu-item>
      `,
    )}
  </empty-tortilla-dropdown-menu>
`;

const AUDIO_PLAYER = (args: Record<string, any>, cls: AudioClasses) => html`
  <div
    class=${cls.card}
    data-media
    ${ref(mediaInit)}
    tabindex="-1"
    role="region"
    aria-label="Audio player"
    data-skip-back="15"
    data-skip-forward="30"
    style=${`--wave-mask: url("${AUDIO_WAVE_MASK}")`}
    @keydown=${mediaKeys}
  >
    <audio preload="none"></audio>
    <div class=${cls.head}>
      <div class=${cls.art}>${AUDIO_ART}</div>
      <div>
        <p class=${cls.title}>Flour, water, salt</p>
        <p class=${cls.artist}>The Tortilla Kitchen · Episode 12 · ${formatTime(MEDIA_DURATION)}</p>
      </div>
    </div>
    ${MEDIA_SEEK(cls)} ${render(args, AUDIO_CONTROLS(cls))}
    <empty-tortilla-collapsible
      .outerClass=${cls.chapters.outer}
      .triggerClass=${cls.chapters.trigger}
      .triggerIconClass=${cls.chapters.icon}
      .contentClass=${cls.chapters.content}
    >
      <span slot="trigger">Chapters</span>
      <empty-tortilla-icon
        slot="trigger-icon"
        icon="lucide:chevron-down"
        size="16"
      ></empty-tortilla-icon>
      <ol class=${cls.chapters.list}>
        ${AUDIO_CHAPTERS.map(
          (c) => html`
            <li>
              <button
                type="button"
                class=${cls.chapter}
                data-media-chapter=${c.t}
                @click=${(e: Event) => mediaSeek(mediaFrame(e.currentTarget), c.t)}
              >
                <time datetime=${`PT${c.t}S`}>${formatTime(c.t)}</time>
                <span>${c.title}</span>
              </button>
            </li>
          `,
        )}
      </ol>
    </empty-tortilla-collapsible>
    ${MEDIA_HINT(cls.hint, 15, 30)}
  </div>
`;

const audioControlsPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  await walkMediaBar(
    canvasElement,
    'Audio controls',
    ['Play', 'Back 15 seconds', 'Forward 30 seconds', /time left$/, 'Mute', 'Volume', /× speed$/],
    'Chapters',
  );
  const canvas = within(canvasElement);
  const frame = canvasElement.querySelector<HTMLElement>('[data-media]')!;
  const bar = canvas.getByRole('toolbar', { name: 'Audio controls' });
  const play = within(bar).getByRole('button', { name: 'Play' });
  await userEvent.click(play);
  await waitFor(() => expect(play).toHaveAttribute('aria-pressed', 'true'));
  expect(frame.dataset.playing).toBe('true');
  await userEvent.click(play);
  await waitFor(() => expect(play).toHaveAttribute('aria-pressed', 'false'));
  // Skip forward: the seek slider speaks time.
  const seek = canvas.getByRole('slider', { name: 'Seek' });
  await userEvent.click(within(bar).getByRole('button', { name: 'Forward 30 seconds' }));
  await waitFor(() => expect(seek).toHaveAttribute('aria-valuetext', '0:30 of 3:00'));
  // The readout toggles between time played and time left. Its name starts with what it shows
  // (WCAG 2.5.3) and stays the same across the toggle; aria-pressed carries the state.
  const readout = within(bar).getByRole('button', { name: /time left$/ });
  const clock = frame.querySelector<HTMLElement>('[data-media-clock]')!;
  // The clock repaints on its own tick after the seek slider has its new value.
  await waitFor(() => expect(clock.textContent).toBe('0:30'));
  expect(readout).toHaveAccessibleName('0:30 of 3:00, time left');
  await userEvent.click(readout);
  await waitFor(() => expect(clock.textContent).toBe('-2:30'));
  expect(readout).toHaveAttribute('aria-pressed', 'true');
  expect(readout).toHaveAccessibleName('-2:30 of 3:00, time left');
  // Speed: a radio menu; the trigger is named by the rate it shows.
  const speed = within(bar).getByRole('button', { name: '1× speed' });
  expect(speed).toHaveAttribute('aria-haspopup', 'menu');
  await userEvent.click(speed);
  await userEvent.click(await canvas.findByRole('menuitemradio', { name: '1.5× speed' }));
  await waitFor(() => expect(canvas.queryByRole('menuitemradio')).toBeNull());
  await waitFor(() =>
    expect(frame.querySelector('[data-media-rate="1.5"]')).toHaveAttribute('checked'),
  );
  expect(frame.querySelector('[data-media-rate-label]')!.textContent).toBe('1.5×');
  expect(speed).toHaveAccessibleName('1.5× speed');
  // Chapters seek and the current one is marked.
  await userEvent.click(canvas.getByRole('button', { name: 'Chapters' }));
  const chapter = await canvas.findByRole('button', { name: /The dough/ });
  await userEvent.click(chapter);
  await waitFor(() => expect(seek).toHaveAttribute('aria-valuetext', '0:35 of 3:00'));
  expect(chapter).toHaveAttribute('aria-current', 'true');
  await userEvent.click(within(bar).getByRole('button', { name: 'Back 15 seconds' }));
  await waitFor(() => expect(seek).toHaveAttribute('aria-valuetext', '0:20 of 3:00'));
  expect(canvas.getByRole('button', { name: /Intro/ })).toHaveAttribute('aria-current', 'true');
  // Volume: the mute icon follows the level, and muting greys the fill.
  expect(frame.dataset.volume).toBe('high');
  const volume = within(bar).getByRole('slider', { name: 'Volume' });
  await fireEvent.input(volume, { target: { value: '0.3' } });
  await waitFor(() => expect(frame.dataset.volume).toBe('low'));
  await userEvent.click(within(bar).getByRole('button', { name: 'Mute' }));
  await waitFor(() => expect(frame.dataset.volume).toBe('muted'));
  expect(frame.dataset.muted).toBe('true');
  await userEvent.click(await within(bar).findByRole('button', { name: 'Unmute' }));
  await waitFor(() => expect(frame.dataset.volume).toBe('low'));
  // J and L skip as far as the buttons say, from anywhere in the player.
  play.focus();
  await userEvent.keyboard('l');
  await waitFor(() => expect(seek).toHaveAttribute('aria-valuetext', '0:50 of 3:00'));
  await userEvent.keyboard('j');
  await waitFor(() => expect(seek).toHaveAttribute('aria-valuetext', '0:35 of 3:00'));
  // One Tab stop for the whole bar: from Play, End walks to the speed trigger.
  await userEvent.keyboard('{End}');
  await waitFor(() => expect(speed).toHaveFocus());
};

const TW_AUDIO_SLIDER = {
  control: 'relative h-8 w-full',
  range: 'absolute inset-y-0 start-0 bg-accent',
  thumb: 'hidden',
  input: 'absolute inset-0 m-0 h-full w-full cursor-pointer opacity-0',
};
const TW_AUDIO: AudioClasses = {
  card: 'group/audio w-[34rem] max-w-full rounded-xl border border-line bg-surface p-4 font-sans text-fg shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
  head: 'mb-3 flex items-center gap-4',
  art: 'shrink-0 overflow-hidden rounded-xl shadow-md motion-safe:transition-shadow group-data-[playing=true]/audio:shadow-lg [&_svg]:block',
  title: 'm-0 text-base font-semibold leading-tight',
  artist: 'm-0 mt-0.5 text-sm text-fg-muted',
  btn: 'grid h-9 w-9 shrink-0 place-items-center rounded-full leading-none text-fg hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&_empty-tortilla-icon]:flex',
  icons: {
    start: 'group-data-[playing=true]/audio:hidden!',
    pause: 'group-data-[playing=false]/audio:hidden!',
    sound: 'group-data-[volume=low]/audio:hidden! group-data-[muted=true]/audio:hidden!',
    soundLow: 'group-data-[volume=high]/audio:hidden! group-data-[muted=true]/audio:hidden!',
    muted: 'group-data-[muted=false]/audio:hidden!',
  },
  // The waveform: a bar pattern on the track and the fill, both clipped by the wave mask.
  seek: {
    host: 'block w-full',
    outer: 'flex w-full items-center',
    ...TW_AUDIO_SLIDER,
    track:
      'absolute inset-x-0 top-1/2 h-6 -translate-y-1/2 overflow-hidden [background:repeating-linear-gradient(to_right,var(--demo-line-strong)_0_3px,transparent_3px_6px)] [mask-image:var(--wave-mask)] [mask-size:100%_100%]',
    range:
      'absolute inset-y-0 start-0 [background:repeating-linear-gradient(to_right,var(--demo-accent)_0_3px,transparent_3px_6px)]',
  },
  seekbar:
    'group/seek relative mb-2 mt-7 rounded-md outline-offset-4 has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-ring',
  playhead:
    'pointer-events-none absolute top-1/2 h-8 w-0.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-fg opacity-0 motion-safe:transition-opacity rtl:translate-x-1/2 [inset-inline-start:var(--media-pct)] group-hover/seek:opacity-100 group-has-[:focus-visible]/seek:opacity-100 [@media(hover:none)]:opacity-100',
  // The time bubble over the waveform is the library's tooltip look.
  bubble:
    'pointer-events-none absolute bottom-full mb-1.5 -translate-x-1/2 rounded-md bg-fg px-1.5 py-1.5 font-mono text-xs font-semibold tabular-nums text-canvas opacity-0 shadow-md motion-safe:transition-opacity rtl:translate-x-1/2 [inset-inline-start:clamp(1.25rem,var(--media-pct),calc(100%_-_1.25rem))] group-has-[:focus-visible]/seek:opacity-100 [text-box:trim-both_cap_alphabetic]',
  // Volume: a short thin track beside the mute button. The thumb lives inside the track, so the
  // track must not clip; the fill greys out while muted and the thumb grows on hover and focus.
  volume: {
    host: 'group/vol me-2 block w-24 shrink-0',
    outer: 'flex w-full items-center',
    control:
      'relative h-9 w-full rounded-full has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-ring',
    track: 'absolute inset-x-1.5 top-1/2 h-1 -translate-y-1/2 rounded-full bg-line-strong',
    range:
      'absolute inset-y-0 start-0 rounded-full bg-accent motion-safe:transition-colors group-data-[muted=true]/audio:bg-fg-subtle',
    thumb:
      'absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border border-accent bg-surface shadow-sm motion-safe:transition-transform rtl:translate-x-1/2 group-hover/vol:scale-125 group-has-[:focus-visible]/vol:scale-125',
    input: 'absolute inset-0 m-0 h-full w-full cursor-pointer opacity-0',
  },
  readout:
    'mx-1 inline-flex h-9 shrink-0 items-center gap-1 self-center rounded-md border-0 bg-transparent px-2 font-mono text-xs leading-none tabular-nums text-fg hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-pressed:bg-accent-soft aria-pressed:text-accent-fg [&>span]:[text-box:trim-both_cap_alphabetic]',
  total: 'text-fg-subtle',
  spacer: 'flex-1',
  rate: 'grid h-9 min-w-9 shrink-0 place-items-center rounded-full border-0 bg-transparent px-2 font-mono text-xs font-semibold tabular-nums text-fg hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&>span]:[text-box:trim-both_cap_alphabetic]',
  menu: {
    panel: 'z-30 rounded-lg border border-line bg-surface p-1 text-fg shadow-md',
    menu: 'flex min-w-40 flex-col gap-0.5',
    item: 'flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-start text-sm text-fg hover:bg-muted focus-visible:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring aria-checked:font-medium aria-checked:text-accent-fg [&_[data-part=icon]]:grid [&_[data-part=icon]]:w-4 [&_[data-part=icon]]:place-items-center [&[aria-checked=false]_[data-part=icon]]:invisible [&_[data-part=shortcut]:empty]:hidden',
  },
  chapters: {
    outer: 'mt-3 border-t border-line pt-1',
    trigger:
      'flex w-full items-center justify-between rounded-md border-0 bg-transparent px-2 py-2 text-sm font-medium text-fg hover:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring [&_empty-tortilla-icon]:flex',
    icon: 'motion-safe:transition-transform data-[state=open]:rotate-180',
    content: 'pb-1',
    list: 'm-0 grid list-none gap-0.5 p-0',
  },
  chapter:
    'flex w-full items-baseline gap-3 rounded-md border-0 bg-transparent px-2 py-1.5 text-start text-sm text-fg-muted hover:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring aria-[current=true]:bg-accent-soft aria-[current=true]:font-medium aria-[current=true]:text-accent-fg [&_time]:font-mono [&_time]:text-xs [&_time]:tabular-nums [&_time]:text-fg-subtle',
  hint: 'm-0 mt-2 border-t border-line px-2 pt-2.5 text-xs text-fg-subtle',
};

export const TailwindAudioControls: Story = {
  name: 'Tailwind — Audio controls',
  parameters: { tailwind: true },
  args: { ariaLabel: 'Audio controls', outerClass: 'flex w-full flex-wrap items-center gap-0.5' },
  render: (args) => AUDIO_PLAYER(args, TW_AUDIO),
  play: inTestRunner(async (ctx) => {
    await audioControlsPlay(ctx);
    expect(within(ctx.canvasElement).getByRole('toolbar').className).toContain('flex-wrap');
  }),
};

const CSS_AUDIO: AudioClasses = {
  card: 'ap',
  head: 'ap-head',
  art: 'ap-art',
  title: 'ap-title',
  artist: 'ap-artist',
  btn: 'ap-btn',
  icons: { start: '', pause: '', sound: '', soundLow: '', muted: '' },
  seek: { host: 'ap-seek', outer: 'ap-slider' },
  seekbar: 'ap-seekbar',
  playhead: 'ap-playhead',
  bubble: 'ap-bubble',
  volume: { host: 'ap-volume', outer: 'ap-slider' },
  readout: 'ap-readout',
  total: 'ap-total',
  spacer: 'ap-spacer',
  rate: 'ap-rate',
  menu: {},
  chapters: { list: 'ap-chapters' },
  chapter: 'ap-chapter',
  hint: 'ap-hint',
};

export const CSSAudioControls: Story = {
  name: 'CSS — Audio controls',
  // No Tailwind at all: these rules are the whole design, ready to paste into your own
  // stylesheet.
  parameters: { tailwind: false },
  args: { ariaLabel: 'Audio controls', outerClass: 'ap-toolbar' },
  render: (args) => html`
    <style>
      .ap {
        box-sizing: border-box;
        width: 544px;
        max-width: 100%;
        padding: 16px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-xl);
        background: var(--demo-surface);
        color: var(--demo-fg);
        box-shadow: var(--demo-shadow-lg);
        font-family: ui-sans-serif, system-ui, sans-serif;
      }
      .ap * {
        box-sizing: border-box;
      }
      /* No Tailwind preflight here: the hidden attribute must win over the display rules. */
      .ap [hidden] {
        display: none !important;
      }
      .ap:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .ap-head {
        display: flex;
        align-items: center;
        gap: 16px;
        margin-bottom: 12px;
      }
      .ap-art {
        flex-shrink: 0;
        overflow: hidden;
        border-radius: var(--demo-radius-xl);
        box-shadow: var(--demo-shadow);
      }
      .ap-art svg {
        display: block;
      }
      .ap[data-playing='true'] .ap-art {
        box-shadow: var(--demo-shadow-lg);
      }
      .ap-title {
        margin: 0;
        font-size: 16px;
        font-weight: 600;
        line-height: 1.25;
      }
      .ap-artist {
        margin: 2px 0 0;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg-muted);
      }
      .ap-toolbar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 2px;
        width: 100%;
      }
      .ap-btn,
      .ap-rate,
      .ap-readout {
        display: grid;
        flex-shrink: 0;
        place-items: center;
        height: 36px;
        padding: 0;
        border: 0;
        border-radius: 9999px;
        background: transparent;
        color: var(--demo-fg);
        font: inherit;
        line-height: 1;
        cursor: pointer;
      }
      .ap-btn {
        width: 36px;
      }
      /* A flex box, so the inline svg sits on the centre line rather than a baseline. */
      .ap-btn empty-tortilla-icon {
        display: flex;
      }
      .ap-btn:hover,
      .ap-rate:hover,
      .ap-readout:hover {
        background: var(--demo-muted);
      }
      .ap-btn:focus-visible,
      .ap-rate:focus-visible,
      .ap-readout:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      /* The play and mute toggles show one of two icons from the player's state. */
      .ap[data-playing='true'] [data-icon='play'],
      .ap[data-playing='false'] [data-icon='pause'],
      .ap[data-muted='true'] [data-icon='sound'],
      .ap[data-muted='true'] [data-icon='sound-low'],
      .ap[data-volume='low'] [data-icon='sound'],
      .ap[data-volume='high'] [data-icon='sound-low'],
      .ap[data-muted='false'] [data-icon='muted'] {
        display: none;
      }
      /* The readout is a button in the row: the same 36px height as the round ones. */
      .ap-readout {
        display: inline-flex;
        align-items: center;
        align-self: center;
        gap: 4px;
        height: 36px;
        margin: 0 4px;
        padding: 0 8px;
        border-radius: var(--demo-radius);
        font-family:
          ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New',
          monospace;
        font-size: 12px;
        font-variant-numeric: tabular-nums;
      }
      .ap-readout > span,
      .ap-rate > span {
        text-box: trim-both cap alphabetic;
      }
      .ap-readout[aria-pressed='true'] {
        background: var(--demo-accent-soft);
        color: var(--demo-accent-fg);
      }
      .ap-total {
        color: var(--demo-fg-subtle);
      }
      .ap-spacer {
        flex: 1;
      }
      .ap-rate {
        min-width: 36px;
        padding: 0 8px;
        font-family:
          ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New',
          monospace;
        font-size: 12px;
        font-weight: 600;
        line-height: 16px;
        font-variant-numeric: tabular-nums;
      }
      /*
        The seek bar is its own Tab stop above the toolbar. Focused, it draws a ring round the
        waveform, a playhead line and a time bubble; the story places both at --media-pct.
      */
      .ap-seekbar {
        position: relative;
        margin: 28px 0 8px;
        border-radius: var(--demo-radius);
        outline-offset: 4px;
      }
      .ap-seekbar:has(input:focus-visible) {
        outline: 2px solid var(--demo-ring);
      }
      .ap-seek {
        display: block;
        width: 100%;
      }
      .ap-playhead {
        position: absolute;
        top: 50%;
        inset-inline-start: var(--media-pct);
        width: 2px;
        height: 32px;
        border-radius: 9999px;
        background: var(--demo-fg);
        opacity: 0;
        transform: translate(-50%, -50%);
        pointer-events: none;
      }
      .ap-playhead:dir(rtl) {
        transform: translate(50%, -50%);
      }
      /* The time bubble is the library's tooltip look. */
      .ap-bubble {
        position: absolute;
        bottom: 100%;
        inset-inline-start: clamp(20px, var(--media-pct), calc(100% - 20px));
        margin-bottom: 6px;
        padding: 6px;
        text-box: trim-both cap alphabetic;
        border-radius: var(--demo-radius);
        background: var(--demo-fg);
        color: var(--demo-bg);
        box-shadow: var(--demo-shadow);
        font-family:
          ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New',
          monospace;
        font-size: 12px;
        font-weight: 600;
        line-height: 16px;
        font-variant-numeric: tabular-nums;
        opacity: 0;
        transform: translateX(-50%);
        pointer-events: none;
      }
      .ap-bubble:dir(rtl) {
        transform: translateX(50%);
      }
      .ap-seekbar:hover .ap-playhead,
      .ap-seekbar:has(input:focus-visible) .ap-playhead,
      .ap-seekbar:has(input:focus-visible) .ap-bubble {
        opacity: 1;
      }
      @media (hover: none) {
        .ap-playhead {
          opacity: 1;
        }
      }
      .ap-volume {
        display: block;
        flex-shrink: 0;
        width: 96px;
        margin-inline-end: 8px;
      }
      .ap-slider {
        display: flex;
        align-items: center;
        width: 100%;
      }
      .ap [data-part='control'] {
        position: relative;
        width: 100%;
        height: 36px;
        border-radius: 9999px;
      }
      .ap-volume [data-part='control']:has(input:focus-visible) {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .ap-seek [data-part='control'] {
        height: 32px;
      }
      /* The waveform: a bar pattern on the track and the fill, both clipped by the wave mask. */
      .ap-seek [data-part='track'] {
        position: absolute;
        top: 50%;
        right: 0;
        left: 0;
        height: 24px;
        overflow: hidden;
        background: repeating-linear-gradient(
          to right,
          var(--demo-line-strong) 0 3px,
          transparent 3px 6px
        );
        transform: translateY(-50%);
        mask-image: var(--wave-mask);
        mask-size: 100% 100%;
      }
      .ap-seek [data-part='range'] {
        position: absolute;
        top: 0;
        bottom: 0;
        inset-inline-start: 0;
        background: repeating-linear-gradient(
          to right,
          var(--demo-accent) 0 3px,
          transparent 3px 6px
        );
      }
      .ap-seek [data-part='thumb'] {
        display: none;
      }
      /* The thumb lives inside the track, so the track must not clip it. */
      .ap-volume [data-part='track'] {
        position: absolute;
        top: 50%;
        right: 6px;
        left: 6px;
        height: 4px;
        border-radius: 9999px;
        background: var(--demo-line-strong);
        transform: translateY(-50%);
      }
      .ap-volume [data-part='range'] {
        position: absolute;
        top: 0;
        bottom: 0;
        inset-inline-start: 0;
        border-radius: 9999px;
        background: var(--demo-accent);
      }
      .ap[data-muted='true'] .ap-volume [data-part='range'] {
        background: var(--demo-fg-subtle);
      }
      .ap-volume [data-part='thumb'] {
        position: absolute;
        top: 50%;
        width: 12px;
        height: 12px;
        border: 1px solid var(--demo-accent);
        border-radius: 9999px;
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-sm);
        transform: translate(-50%, -50%);
      }
      .ap-volume [data-part='thumb']:dir(rtl) {
        transform: translate(50%, -50%);
      }
      .ap-volume:hover [data-part='thumb'],
      .ap-volume:has(:focus-visible) [data-part='thumb'] {
        transform: translate(-50%, -50%) scale(1.25);
      }
      .ap-volume:hover [data-part='thumb']:dir(rtl),
      .ap-volume:has(:focus-visible) [data-part='thumb']:dir(rtl) {
        transform: translate(50%, -50%) scale(1.25);
      }
      .ap [data-part='input'] {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        margin: 0;
        opacity: 0;
        cursor: pointer;
      }
      /* The speed menu: the library's popup, a radio item per rate. */
      .ap empty-tortilla-dropdown-menu [data-part='panel'] {
        z-index: 30;
        padding: 4px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        color: var(--demo-fg);
        box-shadow: var(--demo-shadow);
      }
      .ap [role='menu'] {
        display: flex;
        flex-direction: column;
        gap: 2px;
        min-width: 160px;
      }
      .ap [role='menuitemradio'] {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 6px 10px;
        border-radius: var(--demo-radius);
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg);
        text-align: start;
        cursor: pointer;
      }
      .ap [role='menuitemradio']:hover {
        background: var(--demo-muted);
      }
      .ap [role='menuitemradio']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
        background: var(--demo-muted);
      }
      .ap [role='menuitemradio'][aria-checked='true'] {
        font-weight: 500;
        color: var(--demo-accent-fg);
      }
      .ap [role='menuitemradio'] [data-part='shortcut']:empty {
        display: none;
      }
      .ap [role='menuitemradio'] [data-part='icon'] {
        display: grid;
        width: 16px;
        place-items: center;
      }
      .ap [role='menuitemradio'][aria-checked='false'] [data-part='icon'] {
        visibility: hidden;
      }
      /* Chapters: a collapsible under the bar, the current one highlighted. */
      .ap empty-tortilla-collapsible {
        display: block;
        margin-top: 12px;
        padding-top: 4px;
        border-top: 1px solid var(--demo-line);
      }
      .ap empty-tortilla-collapsible [data-part='trigger'] {
        display: flex;
        align-items: center;
        justify-content: space-between;
        width: 100%;
        padding: 8px;
        border: 0;
        border-radius: var(--demo-radius);
        background: transparent;
        color: var(--demo-fg);
        font: inherit;
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        cursor: pointer;
      }
      .ap empty-tortilla-collapsible [data-part='trigger']:hover {
        background: var(--demo-muted);
      }
      .ap empty-tortilla-collapsible [data-part='trigger']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      /* Flex boxes, so the chevron's inline svg sits on the centre line, not a baseline. */
      .ap [data-part='trigger-icon'],
      .ap [data-part='trigger-icon'] > * {
        display: flex;
      }
      .ap [data-part='trigger-icon'][data-state='open'] {
        transform: rotate(180deg);
      }
      .ap-hint {
        margin: 8px 0 0;
        padding: 10px 8px 0;
        border-top: 1px solid var(--demo-line);
        color: var(--demo-fg-subtle);
        font-size: 12px;
        line-height: 16px;
      }
      .ap-chapters {
        display: grid;
        gap: 2px;
        margin: 0;
        padding: 0 0 4px;
        list-style: none;
      }
      .ap-chapter {
        display: flex;
        align-items: baseline;
        gap: 12px;
        width: 100%;
        padding: 6px 8px;
        border: 0;
        border-radius: var(--demo-radius);
        background: transparent;
        color: var(--demo-fg-muted);
        font: inherit;
        font-size: 14px;
        line-height: 20px;
        text-align: start;
        cursor: pointer;
      }
      .ap-chapter time {
        font-family:
          ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New',
          monospace;
        font-size: 12px;
        font-variant-numeric: tabular-nums;
        color: var(--demo-fg-subtle);
      }
      .ap-chapter:hover {
        background: var(--demo-muted);
      }
      .ap-chapter:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      .ap-chapter[aria-current='true'] {
        background: var(--demo-accent-soft);
        color: var(--demo-accent-fg);
        font-weight: 500;
      }
      @media (prefers-reduced-motion: no-preference) {
        .ap-art {
          transition: box-shadow 400ms ease;
        }
        .ap-playhead,
        .ap-bubble {
          transition: opacity 150ms ease;
        }
        .ap-volume [data-part='range'] {
          transition: background-color 150ms ease;
        }
        .ap-volume [data-part='thumb'] {
          transition: transform 150ms ease;
        }
        .ap [data-part='trigger-icon'] {
          transition: transform 200ms ease;
        }
      }
    </style>
    ${AUDIO_PLAYER(args, CSS_AUDIO)}
  `,
  play: inTestRunner(async (ctx) => {
    await audioControlsPlay(ctx);
    expect(getComputedStyle(within(ctx.canvasElement).getByRole('toolbar')).display).toBe('flex');
  }),
};
