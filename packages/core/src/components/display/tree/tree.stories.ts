import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';
import { formatNumber } from '../../../utils/number-format';

const meta: Meta = {
  title: 'Display/Tree',
  component: 'empty-tortilla-tree',
  tags: ['autodocs'],
  args: {
    disabled: false,
    expandOnSelect: false,
    multiple: false,
    orientation: 'vertical',
    onEmptyTortillaTreeChange: fn(),
    onEmptyTortillaTreeItemClick: fn(),
    onEmptyTortillaTreeCheck: fn(),
    checkable: false,
  },
  argTypes: {
    checkable: { control: 'boolean' },
    defaultChecked: { control: 'object' },
    multiple: { control: 'boolean' },
    disabled: { control: 'boolean' },
    defaultSelected: { control: 'text' },
    defaultExpanded: { control: 'text' },
    ariaLabel: { control: 'text' },
    outerClass: { control: 'text' },
    expandOnSelect: { control: 'boolean' },
    orientation: { control: 'inline-radio', options: ['vertical', 'horizontal'] },
  },
};

export default meta;
type Story = StoryObj;

// Reusable chevron icon
const CHEVRON = html`<svg
  slot="indicator"
  width="10"
  height="10"
  viewBox="0 0 10 10"
  fill="none"
  stroke="currentColor"
  stroke-width="1.5"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M3 2l4 3-4 3" />
</svg>`;

/**
 * Every top-level prop bound through args; the tree-item structure is each
 * story's demo content, kept as fixed markup (children aren't a single
 * controllable "value").
 */
const renderTreeRoot = (args: Record<string, any>, slot: ReturnType<typeof html>) => html`
  <empty-tortilla-tree
    .multiple=${args.multiple}
    ?disabled=${Boolean(args.disabled)}
    .defaultSelected=${args.defaultSelected}
    .defaultExpanded=${args.defaultExpanded}
    .ariaLabel=${args.ariaLabel}
    .outerClass=${args.outerClass}
    .expandOnSelect=${Boolean(args.expandOnSelect)}
    .orientation=${args.orientation ?? 'vertical'}
    .checkable=${Boolean(args.checkable)}
    .defaultChecked=${args.defaultChecked}
    @emptyTortillaTreeChange=${args.onEmptyTortillaTreeChange}
    @emptyTortillaTreeItemClick=${
      // events-bubbled: a row click is the item's event; the consumer listens once, on the tree.
      args.onEmptyTortillaTreeItemClick
    }
    @emptyTortillaTreeCheck=${args.onEmptyTortillaTreeCheck}
    >${slot}</empty-tortilla-tree
  >
`;

// ── Default ────────────────────────────────────────────────────────────────

/**
 * Bare by design: every chevron and label on a line of its own, with no indent and no styles;
 * an open folder lists its children below it.
 */
export const Default: Story = {
  args: { defaultExpanded: 'src,components' },
  render: (args) => html`
    ${renderTreeRoot(
      args,
      html`
        <empty-tortilla-tree-item value="src" label="src">
          ${CHEVRON}
          <empty-tortilla-tree-item value="components" label="components">
            ${CHEVRON}
            <empty-tortilla-tree-item value="button" label="Button.tsx"></empty-tortilla-tree-item>
            <empty-tortilla-tree-item value="input" label="Input.tsx"></empty-tortilla-tree-item>
          </empty-tortilla-tree-item>
          <empty-tortilla-tree-item value="utils" label="utils">
            ${CHEVRON}
            <empty-tortilla-tree-item value="format" label="format.ts"></empty-tortilla-tree-item>
          </empty-tortilla-tree-item>
          <empty-tortilla-tree-item value="index" label="index.ts"></empty-tortilla-tree-item>
        </empty-tortilla-tree-item>
        <empty-tortilla-tree-item value="tests" label="tests">
          ${CHEVRON}
          <empty-tortilla-tree-item
            value="button-test"
            label="Button.spec.ts"
          ></empty-tortilla-tree-item>
        </empty-tortilla-tree-item>
        <empty-tortilla-tree-item value="readme" label="README.md"></empty-tortilla-tree-item>
      `,
    )}
  `,
  play: inTestRunner(async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    expect(canvas.getAllByRole('treeitem').length).toBeGreaterThan(0);
    // A row click (or Enter on it) reaches the consumer as `emptyTortillaTreeItemClick`,
    // bubbling from the item to the tree; selection follows as `emptyTortillaTreeChange`.
    await userEvent.click(canvas.getByRole('treeitem', { name: 'Button.tsx' }));
    expect(args.onEmptyTortillaTreeItemClick).toHaveBeenCalledTimes(1);
    expect(args.onEmptyTortillaTreeItemClick.mock.calls[0][0].detail).toEqual({
      value: 'button',
      label: 'Button.tsx',
      branch: false,
    });
    expect(args.onEmptyTortillaTreeChange).toHaveBeenCalledTimes(1);
  }),
};

// ── Multi-select ───────────────────────────────────────────────────────────

/**
 * `multiple` lets several rows be selected at once: click a row, or press Space on it, to add
 * it to the set or take it out. Colors and Spacing start selected; selected rows are outlined.
 */
export const MultiSelect: Story = {
  name: 'Multi-select',
  parameters: { stateMarks: true },
  args: { multiple: true, defaultExpanded: 'design', defaultSelected: 'colors,spacing' },
  render: (args) => html`
    ${renderTreeRoot(
      args,
      html`
        <empty-tortilla-tree-item value="design" label="Design system">
          ${CHEVRON}
          <empty-tortilla-tree-item value="colors" label="Colors"></empty-tortilla-tree-item>
          <empty-tortilla-tree-item
            value="typography"
            label="Typography"
          ></empty-tortilla-tree-item>
          <empty-tortilla-tree-item value="spacing" label="Spacing"></empty-tortilla-tree-item>
        </empty-tortilla-tree-item>
        <empty-tortilla-tree-item value="tokens" label="Tokens">
          ${CHEVRON}
          <empty-tortilla-tree-item value="light" label="light.json"></empty-tortilla-tree-item>
          <empty-tortilla-tree-item value="dark" label="dark.json"></empty-tortilla-tree-item>
        </empty-tortilla-tree-item>
      `,
    )}
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    expect(canvasElement.querySelector('[role="tree"]')!.getAttribute('aria-multiselectable')).toBe(
      'true',
    );
  }),
};

/**
 * `multiple` brings the APG's multi-select keys with it. Focus a row (Tab into the tree), then:
 * Shift+Down/Up extend the selection while moving, Shift+Space selects everything from the last
 * selected row to the focused one, Ctrl+Shift+Home/End select to the ends, Ctrl+A selects all.
 * Right/Left, with or without Shift, only move (into an open branch, out to the parent).
 * Selected rows are outlined.
 */
export const MultiSelectKeys: Story = {
  name: 'Multi-select keys (ranges, select all)',
  parameters: { stateMarks: true },
  args: { multiple: true, defaultExpanded: 'design,brand' },
  render: (args) => html`
    ${renderTreeRoot(
      args,
      html`
        <empty-tortilla-tree-item value="design" label="Design">
          ${CHEVRON}
          <empty-tortilla-tree-item value="brand" label="Brand">
            ${CHEVRON}
            <empty-tortilla-tree-item value="logo" label="logo.svg"></empty-tortilla-tree-item>
            <empty-tortilla-tree-item
              value="palette"
              label="palette.json"
            ></empty-tortilla-tree-item>
          </empty-tortilla-tree-item>
          <empty-tortilla-tree-item value="tokens" label="tokens.css"></empty-tortilla-tree-item>
          <empty-tortilla-tree-item value="icons" label="icons.sketch"></empty-tortilla-tree-item>
        </empty-tortilla-tree-item>
        <empty-tortilla-tree-item value="readme" label="README.md"></empty-tortilla-tree-item>
      `,
    )}
  `,
  play: inTestRunner(async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const item = (name: string) => canvas.getByRole('treeitem', { name });
    item('logo.svg').focus();
    await userEvent.keyboard(' ');
    await userEvent.keyboard('{Shift>}{ArrowDown}{ArrowDown}{/Shift}');
    await waitFor(() => expect(item('tokens.css')).toHaveFocus());
    const selected = () =>
      canvas
        .getAllByRole('treeitem')
        .filter((el) => el.getAttribute('aria-selected') === 'true')
        .map((el) => el.textContent?.trim());
    await waitFor(() => expect(selected()).toEqual(['logo.svg', 'palette.json', 'tokens.css']));
    await userEvent.keyboard('{ArrowDown}{ArrowDown}');
    await userEvent.keyboard('{Shift>} {/Shift}');
    await waitFor(() =>
      expect(selected()).toEqual([
        'logo.svg',
        'palette.json',
        'tokens.css',
        'icons.sketch',
        'README.md',
      ]),
    );
    const last = args.onEmptyTortillaTreeChange.mock.calls.at(-1)[0].detail;
    expect(last).toEqual(['logo', 'palette', 'tokens', 'icons', 'readme']);
  }),
};

// ── Disabled ───────────────────────────────────────────────────────────────

export const Disabled: Story = {
  args: { disabled: true, defaultExpanded: 'pages' },
  render: (args) => html`
    ${renderTreeRoot(
      args,
      html`
        <empty-tortilla-tree-item value="pages" label="pages">
          ${CHEVRON}
          <empty-tortilla-tree-item value="home" label="index.tsx"></empty-tortilla-tree-item>
          <empty-tortilla-tree-item value="about" label="about.tsx"></empty-tortilla-tree-item>
        </empty-tortilla-tree-item>
      `,
    )}
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    expect(canvasElement.querySelector('[role="tree"]')!.getAttribute('aria-disabled')).toBe(
      'true',
    );
  }),
};

// ── Styled (Tailwind / CSS pair) ───────────────────────────────────────────
// One design in two flavours: a card, rows that fill on hover and tint when selected, a
// twisty with a 24 px hit area (it is the only pointer way to open a branch), a guide line per
// level. A leaf has no twisty, so it is padded by the twisty's width and the labels of one
// level line up.

/**
 * Tailwind: the focus outline of a row. The row is the tree's one Tab stop. Rows sit flush
 * against each other, so the outline is drawn inside the row, where it touches no neighbour.
 */
const TW_ROW_FOCUS =
  '[&_[data-part=item]:focus-visible]:outline-2 [&_[data-part=item]:focus-visible]:-outline-offset-2 [&_[data-part=item]:focus-visible]:outline-ring';
/** Tailwind: the focus outline of a card (the org chart), which has room around it. */
const TW_CARD_FOCUS =
  '[&_[data-part=item]:focus-visible]:outline-2 [&_[data-part=item]:focus-visible]:outline-offset-2 [&_[data-part=item]:focus-visible]:outline-ring';

/** Tailwind: the twisty — a 24 px box around the chevron, which turns when the branch opens. */
const TW_TWISTY =
  '[&_[data-part=indicator]]:inline-flex [&_[data-part=indicator]]:size-6 [&_[data-part=indicator]]:shrink-0 [&_[data-part=indicator]]:items-center [&_[data-part=indicator]]:justify-center [&_[data-part=indicator]]:text-fg-subtle [&_[data-part=indicator]]:motion-safe:transition-transform [&_[data-part=indicator][data-state=open]]:rotate-90';

/** Tailwind: a disabled tree is dimmed and its rows stop inviting a click. */
const TW_DISABLED =
  'data-[state=disabled]:opacity-50 data-[state=disabled]:[&_[data-part=item]]:cursor-not-allowed';

/** Tailwind: a selected card or pill — accent edge, doubled by an inset ring, on the tint. */
const TW_NODE_SELECTED =
  '[&_[data-part=item][data-state=selected]]:border-accent [&_[data-part=item][data-state=selected]]:bg-accent-soft [&_[data-part=item][data-state=selected]]:inset-ring [&_[data-part=item][data-state=selected]]:inset-ring-accent';

/** The styled pair's tree: a docs sidebar, the same in both designs. */
const STYLED_TREE = html`
  <empty-tortilla-tree-item value="docs" label="Documentation">
    ${CHEVRON}
    <empty-tortilla-tree-item
      value="getting-started"
      label="Getting started"
    ></empty-tortilla-tree-item>
    <empty-tortilla-tree-item value="installation" label="Installation"></empty-tortilla-tree-item>
    <empty-tortilla-tree-item value="api" label="API reference">
      ${CHEVRON}
      <empty-tortilla-tree-item
        value="components-api"
        label="Components"
      ></empty-tortilla-tree-item>
      <empty-tortilla-tree-item value="hooks-api" label="Hooks"></empty-tortilla-tree-item>
    </empty-tortilla-tree-item>
  </empty-tortilla-tree-item>
  <empty-tortilla-tree-item value="examples" label="Examples">
    ${CHEVRON}
    <empty-tortilla-tree-item value="forms" label="Forms"></empty-tortilla-tree-item>
    <empty-tortilla-tree-item value="tables" label="Tables"></empty-tortilla-tree-item>
  </empty-tortilla-tree-item>
  <empty-tortilla-tree-item value="changelog" label="Changelog"></empty-tortilla-tree-item>
`;

// ── Tailwind — Styled ──────────────────────────────────────────────────────
// The rows, the twisty, the leaf padding and the guide line hang off the root class as
// arbitrary variants: one string styles every item. The chart pairs below style each item
// through its own class props instead (`outerClass`, `itemClass`, `indicatorClass`,
// `labelClass`, `childrenClass`).

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    outerClass: [
      'block w-64 max-w-full select-none rounded-lg border border-line bg-surface p-2 text-sm',
      TW_DISABLED,
      '[&_[data-part=item]]:flex [&_[data-part=item]]:min-h-7 [&_[data-part=item]]:cursor-pointer [&_[data-part=item]]:items-center [&_[data-part=item]]:gap-1 [&_[data-part=item]]:rounded-md [&_[data-part=item]]:px-2 [&_[data-part=item]]:py-0.5',
      '[&_[data-part=item]:not([aria-expanded])]:ps-9',
      '[&_[data-part=item]:not([data-state=selected]):hover]:bg-muted [&_[data-part=item][data-state=selected]]:bg-accent-soft [&_[data-part=item][data-state=selected]]:font-medium [&_[data-part=item][data-state=selected]]:text-accent-fg',
      TW_ROW_FOCUS,
      TW_TWISTY,
      '[&_[data-part=label]]:flex [&_[data-part=label]]:min-w-0 [&_[data-part=label]]:flex-1 [&_[data-part=label]]:items-center [&_[data-part=label]]:gap-1.5',
      '[&_[data-part=children]]:ms-[19px] [&_[data-part=children]]:border-s [&_[data-part=children]]:border-line [&_[data-part=children]]:ps-1',
    ].join(' '),
    defaultExpanded: 'docs,api',
  },
  render: (args) => html` ${renderTreeRoot(args, STYLED_TREE)} `,
  play: inTestRunner(async ({ canvasElement }) => {
    expect(canvasElement.querySelector('[role="tree"]')).toBeInTheDocument();
  }),
};

// ── CSS — Styled ────────────────────────────────────────────────────────────
// The same design as plain CSS rules on the parts.

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  args: { defaultExpanded: 'docs,api' },
  render: (args) => html`
    <style>
      .tree-wrap {
        box-sizing: border-box;
        width: 256px;
        max-inline-size: 100%;
        padding: 8px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        font-size: 14px;
        line-height: 20px;
        user-select: none;
      }
      .tree-wrap [role='tree'][data-state='disabled'] {
        opacity: 0.5;
      }
      .tree-wrap [data-part='item'] {
        box-sizing: border-box;
        display: flex;
        align-items: center;
        gap: 4px;
        min-height: 28px;
        padding: 2px 8px;
        border-radius: var(--demo-radius);
        cursor: pointer;
      }
      /* A leaf has no twisty: pad it by the twisty's width so labels line up. */
      .tree-wrap [data-part='item']:not([aria-expanded]) {
        padding-inline-start: 36px;
      }
      .tree-wrap [role='tree'][data-state='disabled'] [data-part='item'] {
        cursor: not-allowed;
      }
      .tree-wrap [data-part='item']:hover {
        background: var(--demo-muted);
      }
      /* Rows sit flush against each other: the outline goes inside the row. */
      .tree-wrap [data-part='item']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      .tree-wrap [data-part='item'][data-state='selected'] {
        background: var(--demo-accent-soft);
        color: var(--demo-accent-fg);
        font-weight: 500;
      }
      .tree-wrap [data-part='indicator'] {
        display: inline-flex;
        flex: none;
        align-items: center;
        justify-content: center;
        width: 24px;
        height: 24px;
        color: var(--demo-fg-subtle);
      }
      .tree-wrap [data-part='indicator'][data-state='open'] {
        transform: rotate(90deg);
      }
      @media (prefers-reduced-motion: no-preference) {
        .tree-wrap [data-part='indicator'] {
          transition: transform 0.15s;
        }
      }
      .tree-wrap [data-part='label'] {
        display: flex;
        align-items: center;
        gap: 6px;
        flex: 1;
        min-width: 0;
      }
      /* The guide line sits under the middle of the twisty. */
      .tree-wrap [data-part='children'] {
        margin-inline-start: 19px;
        padding-inline-start: 4px;
        border-inline-start: 1px solid var(--demo-line);
      }
    </style>
    <div class="tree-wrap">${renderTreeRoot(args, STYLED_TREE)}</div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    expect(canvasElement.querySelector('[role="tree"]')).toBeInTheDocument();
    expect(canvasElement.querySelectorAll('[role="treeitem"]').length).toBeGreaterThan(4);
  }),
};

// ── Org chart ──────────────────────────────────────────────────────────────
// An org chart is a tree — a hierarchy with expand and
// collapse, one Tab stop and arrow keys — so it is a stylesheet on this component, not a new
// tag. Each person is a tree item whose label slot holds the name and role; the connectors
// are borders on the children group.

const PERSON = (name: string, role: string, cls = '', roleCls = '') => html`
  <span slot="label" class=${cls}
    ><strong>${name}</strong><span class=${roleCls}>${role}</span></span
  >
`;

/**
 * A person as a composed avatar (initials, name underneath) with the role below it. The
 * avatar takes its classes from the story: utilities in the Tailwind one, hooks in the CSS one.
 */
const personAvatar =
  (avatar: { outer: string; wrapper: string; label: string }) =>
  (name: string, role: string, cls = '', roleCls = '') => html`
    <span slot="label" class=${cls}
      ><empty-tortilla-avatar
        name=${name}
        label=${name}
        label-placement="bottom"
        outer-class=${avatar.outer}
        wrapper-class=${avatar.wrapper}
        label-class=${avatar.label}
      ></empty-tortilla-avatar
      ><span class=${roleCls}>${role}</span></span
    >
  `;

/** The tree-item class props, for the stories that style each item through its own hooks. */
type ItemClasses = {
  outer?: string;
  item?: string;
  indicator?: string;
  label?: string;
  children?: string;
};

/** One tree item with its class props bound; `content` is its slots and nested items. */
const treeNode = (value: string, c: ItemClasses, content: unknown, label?: string) => html`
  <empty-tortilla-tree-item
    value=${value}
    .label=${label}
    .outerClass=${c.outer}
    .itemClass=${c.item}
    .indicatorClass=${c.indicator}
    .labelClass=${c.label}
    .childrenClass=${c.children}
    >${content}</empty-tortilla-tree-item
  >
`;

const ORG = (cls = '', roleCls = '', person = PERSON, c: ItemClasses = {}) =>
  treeNode(
    'ceo',
    c,
    html`${CHEVRON} ${person('Ada Lovelace', 'Chief Executive', cls, roleCls)}
    ${treeNode(
      'cto',
      c,
      html`${CHEVRON} ${person('Grace Hopper', 'Chief Technology', cls, roleCls)}
      ${treeNode(
        'eng-web',
        c,
        html`${CHEVRON} ${person('Linus Torvalds', 'Head of Platform', cls, roleCls)}
        ${treeNode('eng-1', c, person('Margaret Hamilton', 'Staff Engineer', cls, roleCls))}
        ${treeNode('eng-2', c, person('Ken Thompson', 'Senior Engineer', cls, roleCls))}`,
      )}
      ${treeNode('eng-mobile', c, person('Dennis Ritchie', 'Head of Mobile', cls, roleCls))}`,
    )}
    ${treeNode(
      'cfo',
      c,
      html`${CHEVRON} ${person('Katherine Johnson', 'Chief Finance', cls, roleCls)}
      ${treeNode('fin-1', c, person('Annie Easley', 'Controller', cls, roleCls))}`,
    )}`,
  );

export const TailwindOrgChart: Story = {
  name: 'Tailwind — Org chart',
  parameters: { tailwind: true },
  // Each row is a card; the connectors are one border per level of children.
  args: {
    ariaLabel: 'Organisation',
    defaultExpanded: 'ceo,cto,eng-web,cfo',
    outerClass: [
      'block w-full max-w-80 select-none text-sm',
      TW_DISABLED,
      '[&_[data-part=item]]:my-1 [&_[data-part=item]]:flex [&_[data-part=item]]:cursor-pointer [&_[data-part=item]]:items-center [&_[data-part=item]]:gap-2 [&_[data-part=item]]:rounded-lg [&_[data-part=item]]:border [&_[data-part=item]]:border-line [&_[data-part=item]]:bg-surface [&_[data-part=item]]:px-2.5 [&_[data-part=item]]:py-1.5 [&_[data-part=item]]:shadow-sm',
      TW_CARD_FOCUS,
      TW_NODE_SELECTED,
      TW_TWISTY,
      '[&_[data-part=children]]:ms-3.5 [&_[data-part=children]]:border-s-2 [&_[data-part=children]]:border-line [&_[data-part=children]]:ps-3.5',
    ].join(' '),
  },
  render: (args) =>
    renderTreeRoot(args, ORG('flex flex-col leading-tight', 'text-xs text-fg-subtle')),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('tree', { name: 'Organisation' })).toBeInTheDocument();
    expect(canvas.getByRole('treeitem', { name: /Grace Hopper/ })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
  }),
};

export const CSSOrgChart: Story = {
  name: 'CSS — Org chart',
  parameters: { tailwind: false },
  args: {
    ariaLabel: 'Organisation',
    defaultExpanded: 'ceo,cto,eng-web,cfo',
    outerClass: 'org-css',
  },
  render: (args) => html`
    <style>
      .org-css {
        display: block;
        box-sizing: border-box;
        width: min(320px, 100%);
        font-size: 14px;
        line-height: 20px;
        user-select: none;
      }
      .org-css[data-state='disabled'] {
        opacity: 0.5;
      }
      .org-css [data-part='item'] {
        box-sizing: border-box;
        display: flex;
        align-items: center;
        gap: 8px;
        margin: 4px 0;
        padding: 6px 10px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-sm);
        cursor: pointer;
      }
      .org-css[data-state='disabled'] [data-part='item'] {
        cursor: not-allowed;
      }
      .org-css [data-part='item']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      /* Selected: the accent edge, doubled by an inset ring, on the tint. */
      .org-css [data-part='item'][data-state='selected'] {
        border-color: var(--demo-accent);
        background: var(--demo-accent-soft);
        box-shadow:
          inset 0 0 0 1px var(--demo-accent),
          var(--demo-shadow-sm);
      }
      .org-css [data-part='indicator'] {
        display: inline-flex;
        flex: none;
        align-items: center;
        justify-content: center;
        width: 24px;
        height: 24px;
        color: var(--demo-fg-subtle);
      }
      .org-css [data-part='indicator'][data-state='open'] {
        transform: rotate(90deg);
      }
      @media (prefers-reduced-motion: no-preference) {
        .org-css [data-part='indicator'] {
          transition: transform 0.15s;
        }
      }
      .org-css .person {
        display: flex;
        flex-direction: column;
        line-height: 1.25;
      }
      .org-css .role {
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      /* Connectors: one border per level of children. */
      .org-css [data-part='children'] {
        margin-inline-start: 14px;
        padding-inline-start: 14px;
        border-inline-start: 2px solid var(--demo-line);
      }
    </style>
    ${renderTreeRoot(args, ORG('person', 'role'))}
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('tree', { name: 'Organisation' })).toBeInTheDocument();
    const group = canvasElement.querySelector<HTMLElement>('[data-part="children"]')!;
    expect(getComputedStyle(group).borderLeftWidth).toBe('2px');
  }),
};

// ── Org chart, top-down ────────────────────────────────────────────────────
// The same tree laid out the way org charts usually are: each person above a row of their
// reports, connectors drawn with borders and pseudo-elements. `orientation="horizontal"`
// turns the arrows to match: Left/Right between siblings, Down into the open reports, Up back
// to the manager. The arrows only move; Enter is the one key that opens and closes.
//
// The CSS story draws the connectors with pseudo-elements on the item hosts; the Tailwind one
// draws the same ones on each item's outer element, through its class props, keyed to the
// host's place among its siblings (`[empty-tortilla-tree-item:first-child>&]:`) — the outer
// element fills its host, so the lines land in the same place. Offsets are logical, so the
// chart mirrors under RTL; the chart scrolls inside the tree when it is wider than the page.

const ORG_LAYOUT = (scope: string, line = 'var(--demo-line-strong)') => `
  ${scope} [role='tree'] {
    display: flex;
    overflow-x: auto;
    padding: 8px;
  }
  ${scope} empty-tortilla-tree-item {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 20px 8px 0;
  }
  /* Centred while it fits; auto margins give way once it scrolls, so its start stays reachable. */
  ${scope} [role='tree'] > empty-tortilla-tree-item {
    margin-inline: auto;
    padding-top: 0;
  }
  /* Stem into each card from the bar above it. */
  ${scope} empty-tortilla-tree-item::before {
    content: '';
    position: absolute;
    top: 0;
    inset-inline-start: 50%;
    width: 2px;
    height: 20px;
    background: ${line};
  }
  /* The bar: full width for a middle child, half for the first and last, none alone. */
  ${scope} empty-tortilla-tree-item::after {
    content: '';
    position: absolute;
    top: 0;
    inset-inline: 0;
    height: 2px;
    background: ${line};
  }
  ${scope} empty-tortilla-tree-item:first-child::after {
    inset-inline-start: 50%;
  }
  ${scope} empty-tortilla-tree-item:last-child::after {
    inset-inline-end: 50%;
  }
  ${scope} empty-tortilla-tree-item:only-child::after,
  ${scope} [role='tree'] > empty-tortilla-tree-item::before,
  ${scope} [role='tree'] > empty-tortilla-tree-item::after {
    display: none;
  }
  ${scope} [data-empty-tortilla-component-name='tree-item'] {
    display: flex;
    flex-direction: column;
    align-items: center;
  }
  /* Stem from a card down to its children's bar. */
  ${scope} [data-part='children'] {
    position: relative;
    display: flex;
    align-items: flex-start;
    padding-top: 20px;
  }
  ${scope} [data-part='children']::before {
    content: '';
    position: absolute;
    top: 0;
    inset-inline-start: 50%;
    width: 2px;
    height: 20px;
    background: ${line};
  }
  ${scope} [data-part='children'][hidden] {
    display: none;
  }
  ${scope} [data-part='item'] {
    position: relative;
    z-index: 1;
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    width: 148px;
    text-align: center;
  }
  ${scope} [data-part='label'] {
    display: flex;
    flex-direction: column;
    line-height: 1.25;
  }
  /* The twisty: a 24 px hit area under the name, pulled in so the card stays compact. */
  ${scope} [data-part='indicator'] {
    order: 1;
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: 24px;
    height: 24px;
    margin-block: -4px;
  }
  ${scope} [data-part='indicator'][data-state='open'] {
    transform: rotate(90deg);
  }
  @media (prefers-reduced-motion: no-preference) {
    ${scope} [data-part='indicator'] {
      transition: transform 0.15s;
    }
  }
`;

/** Tailwind, per item: the org chart's card, connectors and twisty (the CSS twin's rules). */
const TW_ORG_ITEM: ItemClasses = {
  // The item's outer element: a column under the bar, with the stem into the card (before)
  // and the bar across the siblings (after) — half for the first and last, none alone or on
  // the root, which sits flush at the top.
  outer: [
    'relative flex flex-col items-center px-2 pt-5',
    "before:absolute before:start-1/2 before:top-0 before:h-5 before:w-0.5 before:bg-line-strong before:content-['']",
    "after:absolute after:inset-x-0 after:top-0 after:h-0.5 after:bg-line-strong after:content-['']",
    '[empty-tortilla-tree-item:first-child>&]:after:start-1/2 [empty-tortilla-tree-item:last-child>&]:after:end-1/2 [empty-tortilla-tree-item:only-child>&]:after:hidden',
    '[[role=tree]>empty-tortilla-tree-item>&]:pt-0 [[role=tree]>empty-tortilla-tree-item>&]:before:hidden [[role=tree]>empty-tortilla-tree-item>&]:after:hidden',
  ].join(' '),
  item: [
    'relative z-1 flex w-[148px] cursor-pointer flex-col items-center gap-1 rounded-lg border border-line bg-surface px-2.5 py-2 text-center shadow-sm',
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
    'data-[state=selected]:border-accent data-[state=selected]:bg-accent-soft data-[state=selected]:inset-ring data-[state=selected]:inset-ring-accent',
    // On the tint of a selected card the avatar takes the plain surface, so it still reads.
    'data-[state=selected]:[&_[data-empty-tortilla-component-name=avatar]]:bg-surface',
  ].join(' '),
  label: 'flex flex-col leading-tight',
  // The twisty: a 24 px hit area under the name, pulled in so the card stays compact.
  indicator:
    'order-1 -my-1 inline-flex size-6 flex-none items-center justify-center text-fg-subtle motion-safe:transition-transform data-[state=open]:rotate-90',
  // The reports in a row, with the stem down from the card to their bar.
  children:
    "relative flex items-start pt-5 before:absolute before:start-1/2 before:top-0 before:h-5 before:w-0.5 before:bg-line-strong before:content-['']",
};

export const TailwindOrgChartTopDown: Story = {
  name: 'Tailwind — Org chart (top-down)',
  parameters: { tailwind: true },
  args: {
    ariaLabel: 'Organisation',
    defaultExpanded: 'ceo,cto,eng-web,cfo',
    orientation: 'horizontal',
    // The tree: a scrolling row with the root centred while it fits (auto margins give way
    // once it scrolls, so its start stays reachable). Each item styles itself (TW_ORG_ITEM).
    outerClass: [
      'flex overflow-x-auto p-2 select-none text-sm [&>empty-tortilla-tree-item]:mx-auto',
      TW_DISABLED,
    ].join(' '),
  },
  render: (args) => html`
    ${renderTreeRoot(
      args,
      ORG(
        'flex flex-col items-center gap-0.5',
        'text-xs text-fg-subtle',
        personAvatar({
          outer:
            'inline-flex size-10 items-center justify-center rounded-full bg-muted text-[13px] font-semibold',
          wrapper: 'flex flex-col items-center gap-1.5',
          label: 'font-semibold',
        }),
        TW_ORG_ITEM,
      ),
    )}
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('tree', { name: 'Organisation' })).toBeInTheDocument();
    const cto = canvas.getByRole('treeitem', { name: /Grace Hopper/ });
    expect(cto.querySelector('empty-tortilla-avatar')).toHaveTextContent('GH');
    const group = cto.parentElement!.querySelector<HTMLElement>('[data-part="children"]')!;
    expect(getComputedStyle(group).display).toBe('flex');
    expect(canvas.getByRole('tree')).toHaveAttribute('aria-orientation', 'horizontal');
    // The keyboard walk (Left/Right siblings, Down into the reports, Up back, Enter to open
    // and close) is in tree.e2e.ts — a play that presses keys on load fights anyone trying
    // the story by hand.
  }),
};

export const CSSOrgChartTopDown: Story = {
  name: 'CSS — Org chart (top-down)',
  parameters: { tailwind: false },
  // `outerClass` lands on the `role="tree"` element itself, and the layout rules select that
  // element, so the scope is a wrapper here.
  args: {
    ariaLabel: 'Organisation',
    defaultExpanded: 'ceo,cto,eng-web,cfo',
    orientation: 'horizontal',
  },
  decorators: [(story) => html`<div class="orgh-css">${story()}</div>`],
  render: (args) => html`
    <style>
      .orgh-css {
        font-size: 14px;
        line-height: 20px;
        user-select: none;
      }
      .orgh-css [role='tree'][data-state='disabled'] {
        opacity: 0.5;
      }
      .orgh-css [data-part='item'] {
        padding: 8px 10px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-sm);
        cursor: pointer;
      }
      .orgh-css [role='tree'][data-state='disabled'] [data-part='item'] {
        cursor: not-allowed;
      }
      .orgh-css [data-part='item']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      /* Selected: the accent edge, doubled by an inset ring, on the tint. */
      .orgh-css [data-part='item'][data-state='selected'] {
        border-color: var(--demo-accent);
        background: var(--demo-accent-soft);
        box-shadow:
          inset 0 0 0 1px var(--demo-accent),
          var(--demo-shadow-sm);
      }
      .orgh-css [data-part='indicator'] {
        color: var(--demo-fg-subtle);
      }
      .orgh-css .person {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 2px;
      }
      .orgh-css .role {
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .orgh-css .org-avatar-wrap {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 6px;
      }
      .orgh-css .org-avatar {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 40px;
        height: 40px;
        border-radius: 9999px;
        background: var(--demo-muted);
        font-size: 13px;
        font-weight: 600;
      }
      /* On the tint of a selected card the avatar takes the plain surface, so it still reads. */
      .orgh-css [data-part='item'][data-state='selected'] .org-avatar {
        background: var(--demo-surface);
      }
      .orgh-css .org-avatar-name {
        font-weight: 600;
      }
      /* The layout and connectors (the Tailwind twin draws the same with item class props). */
      ${ORG_LAYOUT('.orgh-css')}
    </style>
    ${renderTreeRoot(
      args,
      ORG(
        'person',
        'role',
        personAvatar({ outer: 'org-avatar', wrapper: 'org-avatar-wrap', label: 'org-avatar-name' }),
      ),
    )}
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('tree', { name: 'Organisation' })).toBeInTheDocument();
    const root = canvasElement.querySelector<HTMLElement>(
      '[role="tree"] > empty-tortilla-tree-item',
    )!;
    expect(getComputedStyle(root, '::before').display).toBe('none');
    const child = root.querySelector<HTMLElement>(
      '[data-part="children"] > empty-tortilla-tree-item',
    )!;
    expect(getComputedStyle(child, '::before').height).toBe('20px');
  }),
};

// ── Tree chart ─────────────────────────────────────────────────────────────
// A node-link diagram read left to right: the root at the left, each level a column to the
// right of its parent, connectors from a vertical rail. The same tree markup and keyboard.
// As above, the CSS story draws the connectors on the item hosts and the Tailwind one on each
// item's outer element through its class props; both are logical (they mirror under RTL).

const taxonomy = (c: ItemClasses = {}) => {
  const leaf = (value: string, label: string) => treeNode(value, c, '', label);
  const branch = (value: string, label: string, kids: unknown) =>
    treeNode(value, c, html`${CHEVRON}${kids}`, label);
  return branch(
    'web',
    'Web platform',
    html`${branch('html', 'HTML', html`${leaf('elements', 'Elements')}${leaf('forms', 'Forms')}`)}
    ${branch(
      'css',
      'CSS',
      html`${branch(
        'layout',
        'Layout',
        html`${leaf('grid', 'Grid')}${leaf('flexbox', 'Flexbox')}`,
      )}${leaf('typography', 'Typography')}`,
    )}
    ${branch('js', 'JavaScript', html`${leaf('dom', 'DOM')}${leaf('fetch', 'Fetch')}`)}`,
  );
};

const TREE_CHART_LAYOUT = (scope: string, line = 'var(--demo-line-strong)') => `
  ${scope} [role='tree'] {
    display: flex;
    overflow-x: auto;
    padding: 8px;
  }
  ${scope} empty-tortilla-tree-item {
    position: relative;
    display: flex;
    align-items: center;
    padding-block: 4px;
    padding-inline: 24px 0;
  }
  ${scope} [role='tree'] > empty-tortilla-tree-item {
    padding-inline-start: 0;
  }
  /* Stub from the rail into the node. */
  ${scope} empty-tortilla-tree-item::before {
    content: '';
    position: absolute;
    top: 50%;
    inset-inline-start: 0;
    width: 24px;
    height: 2px;
    background: ${line};
  }
  /* The rail: full height for a middle sibling, half for the first and last, none alone. */
  ${scope} empty-tortilla-tree-item::after {
    content: '';
    position: absolute;
    top: 0;
    bottom: 0;
    inset-inline-start: 0;
    width: 2px;
    background: ${line};
  }
  ${scope} empty-tortilla-tree-item:first-child::after {
    top: 50%;
  }
  ${scope} empty-tortilla-tree-item:last-child::after {
    bottom: 50%;
  }
  ${scope} empty-tortilla-tree-item:only-child::after,
  ${scope} [role='tree'] > empty-tortilla-tree-item::before,
  ${scope} [role='tree'] > empty-tortilla-tree-item::after {
    display: none;
  }
  ${scope} [data-empty-tortilla-component-name='tree-item'] {
    display: flex;
    align-items: center;
  }
  /* Stub from a node out to its children's rail. */
  ${scope} [data-part='children'] {
    position: relative;
    display: flex;
    flex-direction: column;
    padding-inline-start: 24px;
  }
  ${scope} [data-part='children']::before {
    content: '';
    position: absolute;
    top: 50%;
    inset-inline-start: 0;
    width: 24px;
    height: 2px;
    background: ${line};
  }
  ${scope} [data-part='children'][hidden] {
    display: none;
  }
  ${scope} [data-part='item'] {
    position: relative;
    z-index: 1;
    box-sizing: border-box;
    display: flex;
    align-items: center;
    gap: 4px;
    white-space: nowrap;
  }
  /* The twisty: a 24 px hit area after the label, pulled in so the pill keeps its height. */
  ${scope} [data-part='indicator'] {
    order: 1;
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: 24px;
    height: 24px;
    margin-block: -2px;
    margin-inline-end: -6px;
  }
  ${scope} [data-part='indicator'][data-state='open'] {
    transform: rotate(90deg);
  }
  @media (prefers-reduced-motion: no-preference) {
    ${scope} [data-part='indicator'] {
      transition: transform 0.15s;
    }
  }
`;

/** Tailwind, per item: the tree chart's pill, connectors and twisty (the CSS twin's rules). */
const TW_CHART_ITEM: ItemClasses = {
  // The item's outer element: a row off the rail, with the stub from the rail into the node
  // (before) and the rail along the siblings (after) — half for the first and last, none
  // alone or on the root, which sits flush at the start.
  outer: [
    'relative flex items-center py-1 ps-6',
    "before:absolute before:start-0 before:top-1/2 before:h-0.5 before:w-6 before:bg-line-strong before:content-['']",
    "after:absolute after:inset-y-0 after:start-0 after:w-0.5 after:bg-line-strong after:content-['']",
    '[empty-tortilla-tree-item:first-child>&]:after:top-1/2 [empty-tortilla-tree-item:last-child>&]:after:bottom-1/2 [empty-tortilla-tree-item:only-child>&]:after:hidden',
    '[[role=tree]>empty-tortilla-tree-item>&]:ps-0 [[role=tree]>empty-tortilla-tree-item>&]:before:hidden [[role=tree]>empty-tortilla-tree-item>&]:after:hidden',
  ].join(' '),
  // Each node is a pill; the root is the accent fill until it is selected.
  item: [
    'relative z-1 flex cursor-pointer items-center gap-1 rounded-full border border-line bg-surface px-3 py-1.5 whitespace-nowrap shadow-sm',
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
    'data-[state=selected]:border-accent data-[state=selected]:bg-accent-soft data-[state=selected]:inset-ring data-[state=selected]:inset-ring-accent',
    "[&[aria-level='1']]:font-semibold [&[aria-level='1']:not([data-state=selected])]:border-accent [&[aria-level='1']:not([data-state=selected])]:bg-accent [&[aria-level='1']:not([data-state=selected])]:text-on-accent",
  ].join(' '),
  // The twisty: a 24 px hit area after the label, pulled in so the pill keeps its height.
  indicator:
    "order-1 -my-0.5 -me-1.5 inline-flex size-6 flex-none items-center justify-center text-fg-subtle motion-safe:transition-transform data-[state=open]:rotate-90 [[aria-level='1']:not([data-state=selected])>&]:text-on-accent",
  // The children in a column, with the stub from the node out to their rail.
  children:
    "relative flex flex-col ps-6 before:absolute before:start-0 before:top-1/2 before:h-0.5 before:w-6 before:bg-line-strong before:content-['']",
};

export const TailwindTreeChart: Story = {
  name: 'Tailwind — Tree chart',
  parameters: { tailwind: true },
  args: {
    ariaLabel: 'Web platform',
    defaultExpanded: 'web,html,css,layout,js',
    // The tree: a scrolling row. Each item styles itself (TW_CHART_ITEM).
    outerClass: ['flex overflow-x-auto p-2 select-none text-sm', TW_DISABLED].join(' '),
  },
  render: (args) => html`${renderTreeRoot(args, taxonomy(TW_CHART_ITEM))}`,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('tree', { name: 'Web platform' })).toBeInTheDocument();
    const css = canvas.getByRole('treeitem', { name: 'CSS' });
    const group = css.parentElement!.querySelector<HTMLElement>('[data-part="children"]')!;
    expect(getComputedStyle(group).flexDirection).toBe('column');
    // Read left to right, this is still the vertical map: Up/Down walk the rows, Right steps
    // into an open branch, Left steps out; Enter opens and closes. Covered in tree.e2e.ts.
  }),
};

export const CSSTreeChart: Story = {
  name: 'CSS — Tree chart',
  parameters: { tailwind: false },
  args: { ariaLabel: 'Web platform', defaultExpanded: 'web,html,css,layout,js' },
  decorators: [(story) => html`<div class="tc-css">${story()}</div>`],
  render: (args) => html`
    <style>
      .tc-css {
        font-size: 14px;
        line-height: 20px;
        user-select: none;
      }
      .tc-css [role='tree'][data-state='disabled'] {
        opacity: 0.5;
      }
      .tc-css [data-part='item'] {
        padding: 6px 12px;
        border: 1px solid var(--demo-line);
        border-radius: 9999px;
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-sm);
        cursor: pointer;
      }
      .tc-css [role='tree'][data-state='disabled'] [data-part='item'] {
        cursor: not-allowed;
      }
      .tc-css [data-part='item']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      /* Selected: the accent edge, doubled by an inset ring, on the tint. */
      .tc-css [data-part='item'][data-state='selected'] {
        border-color: var(--demo-accent);
        background: var(--demo-accent-soft);
        box-shadow:
          inset 0 0 0 1px var(--demo-accent),
          var(--demo-shadow-sm);
      }
      .tc-css [data-part='indicator'] {
        color: var(--demo-fg-subtle);
      }
      /* The root is the accent fill until it is selected. */
      .tc-css [data-part='item'][aria-level='1'] {
        font-weight: 600;
      }
      .tc-css [data-part='item'][aria-level='1']:not([data-state='selected']) {
        border-color: var(--demo-accent);
        background: var(--demo-accent);
        color: var(--demo-on-accent);
      }
      .tc-css
        [data-part='item'][aria-level='1']:not([data-state='selected'])
        [data-part='indicator'] {
        color: var(--demo-on-accent);
      }
      /* The layout and connectors (the Tailwind twin draws the same with item class props). */
      ${TREE_CHART_LAYOUT('.tc-css')}
    </style>
    ${renderTreeRoot(args, taxonomy())}
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('tree', { name: 'Web platform' })).toBeInTheDocument();
    const child = canvasElement.querySelector<HTMLElement>(
      '[data-part="children"] > empty-tortilla-tree-item',
    )!;
    expect(getComputedStyle(child, '::before').width).toBe('24px');
    expect(getComputedStyle(child, '::after').display).toBe('block');
  }),
};

// ── Checkable: tri-state checkboxes over the tree ──────────────────────────
// Space or the box toggles; a branch fills its subtree, children roll up to `mixed`. The rows
// indent from `aria-level` (the component derives it from the nesting), so a row's hover and
// selection span the whole width; a leaf shifts its box by the width of the chevron it lacks so
// boxes at one level line up. The check and dash glyphs are slotted into the box and shown by
// its `data-state`.

const CHECK_GLYPH = (cls = '') =>
  html`<svg
    slot="checkbox"
    class=${`tree-glyph-check ${cls}`.trim()}
    viewBox="0 0 12 12"
    fill="none"
    stroke="currentColor"
    stroke-width="1.8"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path d="M2.5 6.5l2.5 2.5 4.5-5" />
  </svg>`;

const MIXED_GLYPH = (cls = '') =>
  html`<svg
    slot="checkbox"
    class=${`tree-glyph-mixed ${cls}`.trim()}
    viewBox="0 0 12 12"
    fill="none"
    stroke="currentColor"
    stroke-width="1.8"
    stroke-linecap="round"
    aria-hidden="true"
  >
    <path d="M3 6h6" />
  </svg>`;

type TreeCheckClasses = { box?: string; check?: string; mixed?: string };

const permissionItem = (
  value: string,
  label: string,
  c: TreeCheckClasses,
  children?: ReturnType<typeof html>,
) => html`
  <empty-tortilla-tree-item value=${value} label=${label} checkbox-class=${c.box ?? ''}>
    ${children ? CHEVRON : ''}${CHECK_GLYPH(c.check)}${MIXED_GLYPH(c.mixed)}${children ?? ''}
  </empty-tortilla-tree-item>
`;

const PERMISSIONS = (c: TreeCheckClasses = {}) => html`
  ${permissionItem(
    'project',
    'Project',
    c,
    html`
      ${permissionItem('read', 'Read', c)} ${permissionItem('write', 'Write', c)}
      ${permissionItem(
        'admin',
        'Admin',
        c,
        html`${permissionItem('billing', 'Billing', c)} ${permissionItem('members', 'Members', c)}`,
      )}
    `,
  )}
  ${permissionItem('notifications', 'Notifications', c)}
`;

const checkablePlay = async ({
  args,
  canvasElement,
}: {
  args: any;
  canvasElement: HTMLElement;
}) => {
  const row = (v: string) =>
    canvasElement.querySelector<HTMLElement>(
      `empty-tortilla-tree-item[value="${v}"] [data-part="item"]`,
    )!;
  expect(row('project')).toHaveAttribute('aria-checked', 'mixed');
  expect(row('billing')).toHaveAttribute('aria-level', '3');
  row('write').focus();
  await userEvent.keyboard(' ');
  await waitFor(() => expect(row('write')).toHaveAttribute('aria-checked', 'true'));
  expect(args.onEmptyTortillaTreeCheck).toHaveBeenCalled();
  await userEvent.click(
    canvasElement.querySelector<HTMLElement>(
      'empty-tortilla-tree-item[value="project"] > * > [data-part="item"] [data-part="checkbox"]',
    )!,
  );
  await waitFor(() => expect(row('project')).toHaveAttribute('aria-checked', 'true'));
  await waitFor(() => expect(row('billing')).toHaveAttribute('aria-checked', 'true'));
};

const CHECK_CSS = html`<style>
  .tree-check {
    box-sizing: border-box;
    width: 288px;
    max-inline-size: 100%;
    padding: 8px;
    border: 1px solid var(--demo-line);
    border-radius: var(--demo-radius-lg);
    background: var(--demo-surface);
    font-size: 14px;
    line-height: 20px;
    user-select: none;
  }
  .tree-check [role='tree'][data-state='disabled'] {
    opacity: 0.5;
  }
  .tree-check [data-part='item'] {
    box-sizing: border-box;
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 32px;
    padding: 0 8px;
    border-radius: var(--demo-radius);
    cursor: pointer;
  }
  /* Indent from the level the component derives, so hover and selection span the row. */
  .tree-check [data-part='item'][aria-level='2'] {
    padding-inline-start: 28px;
  }
  .tree-check [data-part='item'][aria-level='3'] {
    padding-inline-start: 48px;
  }
  .tree-check [role='tree'][data-state='disabled'] [data-part='item'] {
    cursor: not-allowed;
  }
  .tree-check [data-part='item']:hover {
    background: var(--demo-muted);
  }
  .tree-check [data-part='item'][data-state='selected'] {
    background: var(--demo-accent-soft);
  }
  /* Rows sit flush against each other: the outline goes inside the row. */
  .tree-check [data-part='item']:focus-visible {
    outline: 2px solid var(--demo-ring);
    outline-offset: -2px;
  }
  .tree-check [data-part='indicator'] {
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: 24px;
    height: 24px;
    border-radius: var(--demo-radius-sm);
    color: var(--demo-fg-subtle);
  }
  .tree-check [data-part='indicator']:hover {
    background: var(--demo-emphasis);
    color: var(--demo-fg);
  }
  .tree-check [data-part='indicator'][data-state='open'] {
    transform: rotate(90deg);
  }
  /* A leaf has no chevron: shift its box by the chevron's width so boxes line up. */
  .tree-check [data-part='item']:not([aria-expanded]) > [data-part='checkbox'] {
    margin-inline-start: 32px;
  }
  .tree-check [data-part='checkbox'] {
    position: relative;
    box-sizing: border-box;
    display: inline-grid;
    flex: none;
    place-items: center;
    width: 18px;
    height: 18px;
    border: 1.5px solid var(--demo-line-strong);
    border-radius: var(--demo-radius-sm);
    background: var(--demo-surface);
    color: var(--demo-on-accent);
  }
  /* The box stays 18 px; its hit area fills the height of the row. */
  .tree-check [data-part='checkbox']::after {
    content: '';
    position: absolute;
    inset: -7px;
  }
  .tree-check [data-part='checkbox'][data-state='checked'],
  .tree-check [data-part='checkbox'][data-state='indeterminate'] {
    border-color: var(--demo-accent);
    background: var(--demo-accent);
  }
  .tree-check [data-part='checkbox'] svg {
    display: none;
    width: 12px;
    height: 12px;
  }
  .tree-check [data-part='checkbox'][data-state='checked'] .tree-glyph-check,
  .tree-check [data-part='checkbox'][data-state='indeterminate'] .tree-glyph-mixed {
    display: block;
  }
  @media (prefers-reduced-motion: no-preference) {
    .tree-check [data-part='indicator'] {
      transition: transform 0.15s;
    }
    .tree-check [data-part='checkbox'] {
      transition:
        background-color 0.12s,
        border-color 0.12s;
    }
  }
  .tree-check [data-part='label'] {
    flex: 1;
  }
  /* A branch reads heavier than its leaves; the selected row heavier still, so selection is
     not the tint alone. */
  .tree-check [data-part='item'][aria-expanded] [data-part='label'] {
    font-weight: 500;
  }
  .tree-check [data-part='item'][data-state='selected'] [data-part='label'] {
    font-weight: 600;
  }
</style>`;

export const TailwindCheckable: Story = {
  name: 'Tailwind — Checkable',
  parameters: { tailwind: true },
  // Rows, indentation from the level, the leaf shift, the chevron and the hover and selection
  // states all hang off the root class as arbitrary variants.
  args: {
    checkable: true,
    defaultExpanded: 'project,admin',
    defaultChecked: ['read'],
    ariaLabel: 'Permissions',
    outerClass: [
      'block w-72 max-w-full select-none rounded-lg border border-line bg-surface p-2 text-sm',
      TW_DISABLED,
      '[&_[data-part=item]]:flex [&_[data-part=item]]:min-h-8 [&_[data-part=item]]:cursor-pointer [&_[data-part=item]]:items-center [&_[data-part=item]]:gap-2 [&_[data-part=item]]:rounded-md [&_[data-part=item]]:px-2',
      '[&_[data-part=item]:not([data-state=selected]):hover]:bg-muted [&_[data-part=item][data-state=selected]]:bg-accent-soft',
      TW_ROW_FOCUS,
      "[&_[data-part=item][aria-level='2']]:ps-7 [&_[data-part=item][aria-level='3']]:ps-12",
      '[&_[data-part=item]:not([aria-expanded])>[data-part=checkbox]]:ms-8',
      '[&_[data-part=label]]:flex-1 [&_[data-part=item][aria-expanded]:not([data-state=selected])_[data-part=label]]:font-medium [&_[data-part=item][data-state=selected]_[data-part=label]]:font-semibold',
      TW_TWISTY,
      '[&_[data-part=indicator]]:rounded-sm [&_[data-part=indicator]:hover]:bg-emphasis [&_[data-part=indicator]:hover]:text-fg',
    ].join(' '),
  },
  render: (args) =>
    renderTreeRoot(
      args,
      PERMISSIONS({
        box: 'group/cb relative grid h-[18px] w-[18px] shrink-0 place-items-center rounded-sm border-[1.5px] border-line-strong bg-surface text-on-accent motion-safe:transition-colors after:absolute after:-inset-[7px] data-[state=checked]:border-accent data-[state=checked]:bg-accent data-[state=indeterminate]:border-accent data-[state=indeterminate]:bg-accent',
        check: 'hidden h-3 w-3 group-data-[state=checked]/cb:block',
        mixed: 'hidden h-3 w-3 group-data-[state=indeterminate]/cb:block',
      }),
    ),
  play: inTestRunner(checkablePlay),
};

export const CSSCheckable: Story = {
  name: 'CSS — Checkable',
  parameters: { tailwind: false },
  args: {
    checkable: true,
    defaultExpanded: 'project,admin',
    defaultChecked: ['read'],
    ariaLabel: 'Permissions',
  },
  render: (args) =>
    html`${CHECK_CSS}
      <div class="tree-check">${renderTreeRoot(args, PERMISSIONS())}</div>`,
  play: inTestRunner(checkablePlay),
};

// ── JSON tree ──────────────────────────────────────────────────────────────
// Ark's JSON Tree View is a tree whose rows are an object's keys: a branch per object or
// array (summarised with its size), a leaf per primitive, each value marked with its type.
// No new tag — a recursive render into tree items. Typeahead jumps by key ("a" → author),
// and the toolbar drives the tree's `expandAll()` / `collapseAll()` methods.
//
// The types take the theme's text colours — key accent, string success, number warning,
// boolean info, the rest subtle — so the highlighting has a light and a dark answer.

const PACKAGE_JSON = {
  name: 'empty-tortilla',
  version: '0.1.0',
  private: false,
  downloads: 128400,
  keywords: ['headless', 'web-components', 'a11y'],
  author: { name: 'Ada Lovelace', email: 'ada@example.com' },
  repository: null,
  scripts: { build: 'stencil build', test: 'stencil-test', lint: 'eslint .' },
};

interface JsonClasses {
  row?: string;
  key?: string;
  punct?: string;
  string?: string;
  number?: string;
  boolean?: string;
  null?: string;
  summary?: string;
}

const jsonValue = (v: unknown, c: JsonClasses) => {
  if (typeof v === 'string')
    return html`<span class=${c.string ?? ''} data-json="string">"${v}"</span>`;
  if (typeof v === 'number')
    return html`<span class=${c.number ?? ''} data-json="number">${formatNumber(v)}</span>`;
  if (typeof v === 'boolean')
    return html`<span class=${c.boolean ?? ''} data-json="boolean">${String(v)}</span>`;
  return html`<span class=${c.null ?? ''} data-json="null">null</span>`;
};

/** An object or array summarised by its size: `[3 items]`, `{2 keys}` — digits via Intl. */
const jsonSummary = (v: object) => {
  const n = Array.isArray(v) ? v.length : Object.keys(v).length;
  const noun = Array.isArray(v) ? (n === 1 ? 'item' : 'items') : n === 1 ? 'key' : 'keys';
  const [open, close] = Array.isArray(v) ? ['[', ']'] : ['{', '}'];
  return `${open}${formatNumber(n)} ${noun}${close}`;
};

const jsonNode = (key: string, v: unknown, path: string, c: JsonClasses): unknown => {
  const branch = v !== null && typeof v === 'object';
  const label = html`<span slot="label" class=${c.row ?? ''}
    ><span class=${c.key ?? ''} data-json="key">${key}</span
    ><span class=${c.punct ?? ''} data-json="punct" aria-hidden="true">: </span>${branch
      ? html`<span class=${c.summary ?? ''} data-json="summary">${jsonSummary(v as object)}</span>`
      : jsonValue(v, c)}</span
  >`;
  if (!branch)
    return html`<empty-tortilla-tree-item value=${path}>${label}</empty-tortilla-tree-item>`;
  const entries = Array.isArray(v)
    ? v.map((x, i) => [String(i), x] as const)
    : Object.entries(v as Record<string, unknown>);
  return html`<empty-tortilla-tree-item value=${path}
    >${CHEVRON}${label}${entries.map(([k, x]) =>
      jsonNode(k, x, `${path}.${k}`, c),
    )}</empty-tortilla-tree-item
  >`;
};

const jsonTree = (c: JsonClasses = {}) =>
  html`${Object.entries(PACKAGE_JSON).map(([k, v]) => jsonNode(k, v, `$.${k}`, c))}`;

const jsonToolbar = (cls = '') => {
  const tree = (e: Event) =>
    (e.currentTarget as HTMLElement)
      .closest('[data-json-demo]')!
      .querySelector('empty-tortilla-tree') as HTMLElement & {
      expandAll: () => Promise<void>;
      collapseAll: () => Promise<void>;
    };
  return html`<div class=${cls} data-json-toolbar>
    <button type="button" @click=${(e: Event) => tree(e).expandAll()}>Expand all</button>
    <button type="button" @click=${(e: Event) => tree(e).collapseAll()}>Collapse all</button>
  </div>`;
};

const jsonPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const author = canvas.getByRole('treeitem', { name: /^author/ });
  expect(author).toHaveAttribute('aria-expanded', 'true');
  expect(canvas.getByText('[3 items]')).toBeInTheDocument();
  await userEvent.click(canvas.getByRole('button', { name: 'Expand all' }));
  await waitFor(() =>
    expect(canvas.getByRole('treeitem', { name: /^scripts/ })).toHaveAttribute(
      'aria-expanded',
      'true',
    ),
  );
  await userEvent.click(canvas.getByRole('button', { name: 'Collapse all' }));
  await waitFor(() => expect(author).toHaveAttribute('aria-expanded', 'false'));
};

const JSON_CSS = html`<style>
  .json-demo {
    box-sizing: border-box;
    width: min(340px, 100%);
  }
  .json-demo [data-json-toolbar] {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-bottom: 8px;
  }
  .json-demo [data-json-toolbar] button {
    box-sizing: border-box;
    display: inline-flex;
    align-items: center;
    height: 32px;
    margin: 0;
    padding: 0 10px;
    border: 1px solid var(--demo-line-strong);
    border-radius: var(--demo-radius);
    background: var(--demo-surface);
    color: var(--demo-fg);
    font: inherit;
    font-size: 12px;
    font-weight: 500;
    line-height: 16px;
    cursor: pointer;
  }
  .json-demo [data-json-toolbar] button:hover {
    background: var(--demo-muted);
  }
  .json-demo [data-json-toolbar] button:focus-visible {
    outline: 2px solid var(--demo-ring);
    outline-offset: 2px;
  }
  .json-demo [role='tree'] {
    box-sizing: border-box;
    display: block;
    padding: 6px;
    border: 1px solid var(--demo-line);
    border-radius: var(--demo-radius-lg);
    background: var(--demo-subtle);
    font-family:
      ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New',
      monospace;
    font-size: 13px;
    line-height: 1.5;
  }
  .json-demo [role='tree'][data-state='disabled'] {
    opacity: 0.5;
  }
  .json-demo [data-part='item'] {
    box-sizing: border-box;
    display: flex;
    align-items: center;
    gap: 4px;
    min-height: 28px;
    padding: 2px 6px;
    border-radius: var(--demo-radius-sm);
    cursor: pointer;
  }
  /* A leaf has no twisty: pad it by the twisty's width so keys line up. */
  .json-demo [data-part='item']:not([aria-expanded]) {
    padding-inline-start: 34px;
  }
  .json-demo [role='tree'][data-state='disabled'] [data-part='item'] {
    cursor: not-allowed;
  }
  .json-demo [data-part='item']:hover {
    background: var(--demo-muted);
  }
  /* Rows sit flush against each other: the outline goes inside the row. */
  .json-demo [data-part='item']:focus-visible {
    outline: 2px solid var(--demo-ring);
    outline-offset: -2px;
  }
  /* Selected: the tint, and a heavier weight so it is not the colour alone. */
  .json-demo [data-part='item'][data-state='selected'] {
    background: var(--demo-accent-soft);
    font-weight: 600;
  }
  .json-demo [data-part='indicator'] {
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: 24px;
    height: 24px;
    color: var(--demo-fg-subtle);
  }
  .json-demo [data-part='indicator'][data-state='open'] {
    transform: rotate(90deg);
  }
  @media (prefers-reduced-motion: no-preference) {
    .json-demo [data-part='indicator'] {
      transition: transform 0.15s;
    }
  }
  /* The guide line sits under the middle of the twisty. */
  .json-demo [data-part='children'] {
    margin-inline-start: 17px;
    padding-inline-start: 6px;
    border-inline-start: 1px dashed var(--demo-line);
  }
  .json-demo [data-json='key'] {
    color: var(--demo-accent-fg);
  }
  .json-demo [data-json='string'] {
    color: var(--demo-success-fg);
  }
  .json-demo [data-json='number'] {
    color: var(--demo-warning-fg);
  }
  .json-demo [data-json='boolean'] {
    color: var(--demo-info-fg);
  }
  .json-demo [data-json='null'] {
    color: var(--demo-fg-subtle);
    font-style: italic;
  }
  .json-demo [data-json='punct'],
  .json-demo [data-json='summary'] {
    color: var(--demo-fg-subtle);
  }
</style>`;

export const TailwindJsonTree: Story = {
  name: 'Tailwind — JSON tree',
  parameters: { tailwind: true },
  args: {
    ariaLabel: 'package.json',
    defaultExpanded: '$.keywords,$.author',
    outerClass: [
      'block rounded-lg border border-line bg-subtle p-1.5 font-mono text-[13px]',
      TW_DISABLED,
      '[&_[data-part=item]]:flex [&_[data-part=item]]:min-h-7 [&_[data-part=item]]:cursor-pointer [&_[data-part=item]]:items-center [&_[data-part=item]]:gap-1 [&_[data-part=item]]:rounded-sm [&_[data-part=item]]:px-1.5 [&_[data-part=item]]:py-0.5',
      '[&_[data-part=item]:not([aria-expanded])]:ps-[34px]',
      '[&_[data-part=item]:not([data-state=selected]):hover]:bg-muted [&_[data-part=item][data-state=selected]]:bg-accent-soft [&_[data-part=item][data-state=selected]]:font-semibold',
      TW_ROW_FOCUS,
      TW_TWISTY,
      '[&_[data-part=children]]:ms-[17px] [&_[data-part=children]]:border-s [&_[data-part=children]]:border-dashed [&_[data-part=children]]:border-line [&_[data-part=children]]:ps-1.5',
    ].join(' '),
  },
  render: (args) => html`
    <div class="w-full max-w-[340px]" data-json-demo>
      ${jsonToolbar(
        'mb-2 flex flex-wrap gap-1.5 text-xs [&>button]:cursor-pointer [&>button]:rounded-md [&>button]:border [&>button]:border-line-strong [&>button]:bg-surface [&>button]:inline-flex [&>button]:h-8 [&>button]:items-center [&>button]:px-2.5 [&>button]:font-medium [&>button:hover]:bg-muted [&>button:focus-visible]:outline-2 [&>button:focus-visible]:outline-offset-2 [&>button:focus-visible]:outline-ring',
      )}
      ${renderTreeRoot(
        args,
        jsonTree({
          key: 'text-accent-fg',
          punct: 'text-fg-subtle',
          string: 'text-success-fg',
          number: 'text-warning-fg',
          boolean: 'text-info-fg',
          null: 'italic text-fg-subtle',
          summary: 'text-fg-subtle',
        }),
      )}
    </div>
  `,
  play: inTestRunner(jsonPlay),
};

export const CSSJsonTree: Story = {
  name: 'CSS — JSON tree',
  parameters: { tailwind: false },
  args: { ariaLabel: 'package.json', defaultExpanded: '$.keywords,$.author' },
  render: (args) =>
    html`${JSON_CSS}
      <div class="json-demo" data-json-demo>
        ${jsonToolbar()}${renderTreeRoot(args, jsonTree())}
      </div>`,
  play: inTestRunner(jsonPlay),
};

// ── Multi-select ───────────────────────────────────────────────────────────
// `multiple` turns the tree into a picker: a click or Space toggles a row in or out of the
// set, Shift + Up/Down extends a range. The look is the Styled pair's rows; a selected row also
// gets a check mark at its end, so the set reads without the tint, and the footer counts it.

/** Counts the selection into the footer; the tree's change event bubbles to the card. */
const countSelection = (e: CustomEvent<string | string[]>) => {
  const n = Array.isArray(e.detail) ? e.detail.length : e.detail ? 1 : 0;
  const out = (e.currentTarget as HTMLElement).querySelector('[data-selection-count]');
  if (out) out.textContent = `${formatNumber(n)} selected`;
};

/** The footer's first count: `defaultSelected` is a list with `multiple`, as the tree reads it. */
const initialCount = (args: Record<string, any>) => {
  const v: string | string[] | undefined = args.defaultSelected;
  const list = Array.isArray(v) ? v : (v ?? '').split(',');
  const n = args.multiple ? list.map((x) => x.trim()).filter(Boolean).length : v ? 1 : 0;
  return `${formatNumber(n)} selected`;
};

const SHARE_FILES = html`
  <empty-tortilla-tree-item value="assets" label="assets">
    ${CHEVRON}
    <empty-tortilla-tree-item value="logo" label="logo.svg"></empty-tortilla-tree-item>
    <empty-tortilla-tree-item value="hero" label="hero.png"></empty-tortilla-tree-item>
    <empty-tortilla-tree-item value="icons" label="icons.zip"></empty-tortilla-tree-item>
  </empty-tortilla-tree-item>
  <empty-tortilla-tree-item value="docs-dir" label="docs">
    ${CHEVRON}
    <empty-tortilla-tree-item value="brief" label="brief.pdf"></empty-tortilla-tree-item>
    <empty-tortilla-tree-item value="notes" label="notes.md"></empty-tortilla-tree-item>
  </empty-tortilla-tree-item>
  <empty-tortilla-tree-item value="budget" label="budget.xlsx"></empty-tortilla-tree-item>
`;

const multiSelectPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  expect(canvas.getByRole('tree')).toHaveAttribute('aria-multiselectable', 'true');
  // Two rows start selected (`defaultSelected` takes a list with `multiple`).
  expect(canvas.getByRole('status')).toHaveTextContent('2 selected');
  expect(canvas.getByRole('treeitem', { name: 'brief.pdf' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await userEvent.click(canvas.getByRole('treeitem', { name: 'hero.png' }));
  await waitFor(() => expect(canvas.getByRole('status')).toHaveTextContent('3 selected'));
  // The count updates from the change event before the row re-renders, so wait for the mark.
  const hero = canvas.getByRole('treeitem', { name: 'hero.png' });
  await waitFor(() => {
    expect(hero).toHaveAttribute('data-state', 'selected');
    expect(getComputedStyle(hero, '::after').borderBottomWidth).toBe('2px');
  });
};

/** Tailwind: the check mark at the end of a selected row, drawn with two borders. */
const TW_SELECTED_CHECK = [
  "[&_[data-part=item][data-state=selected]]:after:content-['']",
  '[&_[data-part=item][data-state=selected]]:after:me-1.5 [&_[data-part=item][data-state=selected]]:after:mb-0.5 [&_[data-part=item][data-state=selected]]:after:h-2.5 [&_[data-part=item][data-state=selected]]:after:w-1.5 [&_[data-part=item][data-state=selected]]:after:shrink-0 [&_[data-part=item][data-state=selected]]:after:rotate-45',
  '[&_[data-part=item][data-state=selected]]:after:border-r-2 [&_[data-part=item][data-state=selected]]:after:border-b-2 [&_[data-part=item][data-state=selected]]:after:border-current',
].join(' ');

export const TailwindMultiSelect: Story = {
  name: 'Tailwind — Multi-select',
  parameters: { tailwind: true },
  args: {
    multiple: true,
    ariaLabel: 'Files to attach',
    defaultExpanded: 'assets,docs-dir',
    defaultSelected: 'logo,brief',
    outerClass: [
      'block select-none text-sm',
      TW_DISABLED,
      '[&_[data-part=item]]:flex [&_[data-part=item]]:min-h-7 [&_[data-part=item]]:cursor-pointer [&_[data-part=item]]:items-center [&_[data-part=item]]:gap-1 [&_[data-part=item]]:rounded-md [&_[data-part=item]]:px-2 [&_[data-part=item]]:py-0.5',
      '[&_[data-part=item]:not([aria-expanded])]:ps-9',
      '[&_[data-part=item]:not([data-state=selected]):hover]:bg-muted [&_[data-part=item][data-state=selected]]:bg-accent-soft [&_[data-part=item][data-state=selected]]:font-medium [&_[data-part=item][data-state=selected]]:text-accent-fg',
      TW_SELECTED_CHECK,
      TW_ROW_FOCUS,
      TW_TWISTY,
      '[&_[data-part=label]]:flex [&_[data-part=label]]:min-w-0 [&_[data-part=label]]:flex-1 [&_[data-part=label]]:items-center [&_[data-part=label]]:gap-1.5',
      '[&_[data-part=children]]:ms-[19px] [&_[data-part=children]]:border-s [&_[data-part=children]]:border-line [&_[data-part=children]]:ps-1',
    ].join(' '),
  },
  render: (args) => html`
    <div
      class="w-64 max-w-full rounded-lg border border-line bg-surface text-sm"
      @emptyTortillaTreeChange=${countSelection}
    >
      <p class="m-0 border-b border-line px-3 py-2 font-semibold">Attach files</p>
      <div class="p-2">${renderTreeRoot(args, SHARE_FILES)}</div>
      <p class="m-0 flex flex-wrap justify-between gap-x-3 border-t border-line px-3 py-2 text-xs">
        <span role="status" class="font-medium" data-selection-count>${initialCount(args)}</span>
        <span class="text-fg-subtle">Shift + arrows select a range</span>
      </p>
    </div>
  `,
  play: inTestRunner(multiSelectPlay),
};

export const CSSMultiSelect: Story = {
  name: 'CSS — Multi-select',
  parameters: { tailwind: false },
  args: {
    multiple: true,
    ariaLabel: 'Files to attach',
    defaultExpanded: 'assets,docs-dir',
    defaultSelected: 'logo,brief',
  },
  render: (args) => html`
    <style>
      .tree-multi {
        box-sizing: border-box;
        width: 256px;
        max-inline-size: 100%;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        font-size: 14px;
        line-height: 20px;
      }
      .tree-multi .tree-multi-title {
        margin: 0;
        padding: 8px 12px;
        border-bottom: 1px solid var(--demo-line);
        font-weight: 600;
      }
      .tree-multi .tree-multi-body {
        padding: 8px;
        user-select: none;
      }
      .tree-multi .tree-multi-foot {
        display: flex;
        flex-wrap: wrap;
        justify-content: space-between;
        gap: 0 12px;
        margin: 0;
        padding: 8px 12px;
        border-top: 1px solid var(--demo-line);
        font-size: 12px;
        line-height: 16px;
      }
      .tree-multi [data-selection-count] {
        font-weight: 500;
      }
      .tree-multi .tree-multi-hint {
        color: var(--demo-fg-subtle);
      }
      .tree-multi [role='tree'][data-state='disabled'] {
        opacity: 0.5;
      }
      .tree-multi [data-part='item'] {
        box-sizing: border-box;
        display: flex;
        align-items: center;
        gap: 4px;
        min-height: 28px;
        padding: 2px 8px;
        border-radius: var(--demo-radius);
        cursor: pointer;
      }
      /* A leaf has no twisty: pad it by the twisty's width so labels line up. */
      .tree-multi [data-part='item']:not([aria-expanded]) {
        padding-inline-start: 36px;
      }
      .tree-multi [role='tree'][data-state='disabled'] [data-part='item'] {
        cursor: not-allowed;
      }
      .tree-multi [data-part='item']:hover {
        background: var(--demo-muted);
      }
      /* Rows sit flush against each other: the outline goes inside the row. */
      .tree-multi [data-part='item']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      .tree-multi [data-part='item'][data-state='selected'] {
        background: var(--demo-accent-soft);
        color: var(--demo-accent-fg);
        font-weight: 500;
      }
      /* The check mark at the end of a selected row, drawn with two borders. */
      .tree-multi [data-part='item'][data-state='selected']::after {
        content: '';
        flex: none;
        box-sizing: border-box;
        width: 6px;
        height: 10px;
        margin-inline-end: 6px;
        margin-bottom: 2px;
        border-right: 2px solid currentColor;
        border-bottom: 2px solid currentColor;
        transform: rotate(45deg);
      }
      .tree-multi [data-part='indicator'] {
        display: inline-flex;
        flex: none;
        align-items: center;
        justify-content: center;
        width: 24px;
        height: 24px;
        color: var(--demo-fg-subtle);
      }
      .tree-multi [data-part='indicator'][data-state='open'] {
        transform: rotate(90deg);
      }
      @media (prefers-reduced-motion: no-preference) {
        .tree-multi [data-part='indicator'] {
          transition: transform 0.15s;
        }
      }
      .tree-multi [data-part='label'] {
        display: flex;
        align-items: center;
        gap: 6px;
        flex: 1;
        min-width: 0;
      }
      /* The guide line sits under the middle of the twisty. */
      .tree-multi [data-part='children'] {
        margin-inline-start: 19px;
        padding-inline-start: 4px;
        border-inline-start: 1px solid var(--demo-line);
      }
    </style>
    <div class="tree-multi" @emptyTortillaTreeChange=${countSelection}>
      <p class="tree-multi-title">Attach files</p>
      <div class="tree-multi-body">${renderTreeRoot(args, SHARE_FILES)}</div>
      <p class="tree-multi-foot">
        <span role="status" data-selection-count>${initialCount(args)}</span>
        <span class="tree-multi-hint">Shift + arrows select a range</span>
      </p>
    </div>
  `,
  play: inTestRunner(multiSelectPlay),
};

// ── Navigation (expand on select) ──────────────────────────────────────────
// `expandOnSelect` makes a branch's row do double duty, as in a docs sidebar: one click on a
// section both selects it and opens or closes it, so the whole row is the target and the
// chevron moves to the end as a plain hint. Rows indent from `aria-level`, sections read
// heavier than pages, and the current page is the tint plus a heavier weight.

const DOCS_NAV = html`
  <empty-tortilla-tree-item value="start" label="Getting started">
    ${CHEVRON}
    <empty-tortilla-tree-item value="intro" label="Introduction"></empty-tortilla-tree-item>
    <empty-tortilla-tree-item value="install" label="Installation"></empty-tortilla-tree-item>
    <empty-tortilla-tree-item value="theming" label="Theming"></empty-tortilla-tree-item>
  </empty-tortilla-tree-item>
  <empty-tortilla-tree-item value="components-nav" label="Components">
    ${CHEVRON}
    <empty-tortilla-tree-item value="button-nav" label="Button"></empty-tortilla-tree-item>
    <empty-tortilla-tree-item value="dialog-nav" label="Dialog"></empty-tortilla-tree-item>
    <empty-tortilla-tree-item value="tree-nav" label="Tree"></empty-tortilla-tree-item>
  </empty-tortilla-tree-item>
  <empty-tortilla-tree-item value="guides" label="Guides">
    ${CHEVRON}
    <empty-tortilla-tree-item value="a11y" label="Accessibility"></empty-tortilla-tree-item>
    <empty-tortilla-tree-item value="ssr" label="Server rendering"></empty-tortilla-tree-item>
  </empty-tortilla-tree-item>
  <empty-tortilla-tree-item value="changelog-nav" label="Changelog"></empty-tortilla-tree-item>
`;

const navPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const guides = canvas.getByRole('treeitem', { name: 'Guides' });
  expect(guides).toHaveAttribute('aria-expanded', 'false');
  // A click on the row itself, not the chevron, opens the section.
  await userEvent.click(guides);
  await waitFor(() => expect(guides).toHaveAttribute('aria-expanded', 'true'));
};

export const TailwindNavigation: Story = {
  name: 'Tailwind — Navigation (expand on select)',
  parameters: { tailwind: true },
  args: {
    expandOnSelect: true,
    ariaLabel: 'Documentation',
    defaultExpanded: 'start',
    defaultSelected: 'install',
    outerClass: [
      'block w-60 max-w-full select-none rounded-lg bg-subtle p-2 text-sm',
      TW_DISABLED,
      '[&_[data-part=item]]:flex [&_[data-part=item]]:min-h-8 [&_[data-part=item]]:cursor-pointer [&_[data-part=item]]:items-center [&_[data-part=item]]:gap-2 [&_[data-part=item]]:rounded-md [&_[data-part=item]]:px-2.5 [&_[data-part=item]]:text-fg-muted',
      "[&_[data-part=item][aria-level='2']]:ps-6 [&_[data-part=item][aria-expanded]]:font-medium [&_[data-part=item][aria-expanded]]:text-fg",
      '[&_[data-part=item]:not([data-state=selected]):hover]:bg-muted [&_[data-part=item][data-state=selected]]:bg-accent-soft [&_[data-part=item][data-state=selected]]:font-semibold [&_[data-part=item][data-state=selected]]:text-accent-fg',
      TW_ROW_FOCUS,
      TW_TWISTY,
      '[&_[data-part=indicator]]:order-1 [&_[data-part=indicator]]:-me-1.5',
      '[&_[data-part=label]]:min-w-0 [&_[data-part=label]]:flex-1',
      '[&_[data-part=children]]:mb-1',
    ].join(' '),
  },
  render: (args) => renderTreeRoot(args, DOCS_NAV),
  play: inTestRunner(navPlay),
};

export const CSSNavigation: Story = {
  name: 'CSS — Navigation (expand on select)',
  parameters: { tailwind: false },
  args: {
    expandOnSelect: true,
    ariaLabel: 'Documentation',
    defaultExpanded: 'start',
    defaultSelected: 'install',
    outerClass: 'tree-nav',
  },
  render: (args) => html`
    <style>
      .tree-nav {
        display: block;
        box-sizing: border-box;
        width: 240px;
        max-inline-size: 100%;
        padding: 8px;
        border-radius: var(--demo-radius-lg);
        background: var(--demo-subtle);
        font-size: 14px;
        line-height: 20px;
        user-select: none;
      }
      .tree-nav[data-state='disabled'] {
        opacity: 0.5;
      }
      .tree-nav [data-part='item'] {
        box-sizing: border-box;
        display: flex;
        align-items: center;
        gap: 8px;
        min-height: 32px;
        padding: 0 10px;
        border-radius: var(--demo-radius);
        color: var(--demo-fg-muted);
        cursor: pointer;
      }
      .tree-nav[data-state='disabled'] [data-part='item'] {
        cursor: not-allowed;
      }
      /* Indent from the level the component derives; sections read heavier than pages. */
      .tree-nav [data-part='item'][aria-level='2'] {
        padding-inline-start: 24px;
      }
      .tree-nav [data-part='item'][aria-expanded] {
        color: var(--demo-fg);
        font-weight: 500;
      }
      .tree-nav [data-part='item']:hover {
        background: var(--demo-muted);
      }
      /* Rows sit flush against each other: the outline goes inside the row. */
      .tree-nav [data-part='item']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      .tree-nav [data-part='item'][data-state='selected'] {
        background: var(--demo-accent-soft);
        color: var(--demo-accent-fg);
        font-weight: 600;
      }
      /* The chevron sits at the end of the row: a hint, the row is the target. */
      .tree-nav [data-part='indicator'] {
        order: 1;
        display: inline-flex;
        flex: none;
        align-items: center;
        justify-content: center;
        width: 24px;
        height: 24px;
        margin-inline-end: -6px;
        color: var(--demo-fg-subtle);
      }
      .tree-nav [data-part='indicator'][data-state='open'] {
        transform: rotate(90deg);
      }
      @media (prefers-reduced-motion: no-preference) {
        .tree-nav [data-part='indicator'] {
          transition: transform 0.15s;
        }
      }
      .tree-nav [data-part='label'] {
        flex: 1;
        min-width: 0;
      }
      .tree-nav [data-part='children'] {
        margin-bottom: 4px;
      }
    </style>
    ${renderTreeRoot(args, DOCS_NAV)}
  `,
  play: inTestRunner(navPlay),
};
