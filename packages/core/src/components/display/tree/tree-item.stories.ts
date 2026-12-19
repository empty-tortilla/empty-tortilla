import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, svg } from 'lit';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

// The item on its own panel: the first (branch) item of a small tree is bound to args, its
// children and the sibling leaf are fixed context. The styled pairs dress the item through its
// own hooks — `outerClass` and `checkboxClass` in Tailwind, its parts in CSS — with the same
// look as the tree's Styled and Checkable pairs.
const meta: Meta = {
  title: 'Display/TreeItem',
  component: 'empty-tortilla-tree-item',
  tags: ['autodocs'],
  args: {
    value: 'src',
    label: 'src',
    disabled: false,
  },
  argTypes: {
    value: { control: 'text' },
    label: { control: 'text' },
    disabled: { control: 'boolean' },
    expanded: { control: 'boolean' },
    selected: { control: 'boolean' },
    outerClass: { control: 'text' },
    checkboxClass: { control: 'text' },
    itemClass: { control: 'text' },
    indicatorClass: { control: 'text' },
    labelClass: { control: 'text' },
    childrenClass: { control: 'text' },
    checkable: {
      control: false,
      description: 'Written by the parent tree from its own `checkable`, not by Controls.',
    },
    checked: {
      control: false,
      description: 'Written by the parent tree (checked leaves roll up), not by Controls.',
    },
    indeterminate: {
      control: false,
      description: 'Written by the parent tree (part of the branch checked), not by Controls.',
    },
  },
};

export default meta;
type Story = StoryObj;

type Children = ReturnType<typeof html>;

/** The item under test, every prop of its own bound through args; `children` is its content. */
const renderItem = (args: Record<string, any>, children: Children) => html`
  <empty-tortilla-tree-item
    .value=${args.value}
    .label=${args.label}
    .disabled=${args.disabled}
    ?expanded=${args.expanded}
    ?selected=${args.selected}
    .outerClass=${args.outerClass}
    .checkboxClass=${args.checkboxClass}
    .itemClass=${args.itemClass}
    .indicatorClass=${args.indicatorClass}
    .labelClass=${args.labelClass}
    .childrenClass=${args.childrenClass}
  >
    ${children}
  </empty-tortilla-tree-item>
`;

/**
 * Bare by design: a small file tree as plain lines, with no styles. The Controls panel drives
 * the "src" folder, its two files and the README beside it are fixed context. Click "src" or
 * press Enter on it to open it.
 */
export const Default: Story = {
  render: (args) => html`
    <empty-tortilla-tree aria-label="Files">
      ${renderItem(
        args,
        html`
          <empty-tortilla-tree-item value="button" label="Button.tsx"></empty-tortilla-tree-item>
          <empty-tortilla-tree-item value="input" label="Input.tsx"></empty-tortilla-tree-item>
        `,
      )}
      <empty-tortilla-tree-item value="readme" label="README.md"></empty-tortilla-tree-item>
    </empty-tortilla-tree>
  `,
  play: inTestRunner(async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('treeitem', { name: args.label })).toBeInTheDocument();
  }),
};

// ── Shared glyphs ──────────────────────────────────────────────────────────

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
  aria-hidden="true"
>
  <path d="M3 2l4 3-4 3" />
</svg>`;

/** Lucide folder and file (MIT), in the `icon` slot before the label. */
const ICON = (kind: 'folder' | 'file', cls: string) =>
  html`<svg
    slot="icon"
    class=${cls}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    ${kind === 'folder'
      ? svg`<path
          d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"
        />`
      : svg`<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" /><path
            d="M14 2v4a2 2 0 0 0 2 2h4"
          />`}
  </svg>`;

const CHECK_GLYPH = (cls: string) =>
  html`<svg
    slot="checkbox"
    class=${cls}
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

const MIXED_GLYPH = (cls: string) =>
  html`<svg
    slot="checkbox"
    class=${cls}
    viewBox="0 0 12 12"
    fill="none"
    stroke="currentColor"
    stroke-width="1.8"
    stroke-linecap="round"
    aria-hidden="true"
  >
    <path d="M3 6h6" />
  </svg>`;

// ── Styled (Tailwind / CSS pair) ───────────────────────────────────────────
// The tree's own Styled look, put on the items: a card, rows that fill on hover and tint when
// selected (and turn medium weight, so selection is not the tint alone), a twisty with a 24 px
// hit area, a guide line per level, a folder or file icon in the `icon` slot. A leaf has no
// twisty, so it is padded by the twisty's width and the labels of one level line up.

/**
 * The bound `src` branch keeps its children and sibling in a fixed file tree; `items` dresses
 * every item (Tailwind passes its `outerClass`, CSS nothing) and `icon` its icons.
 */
const renderFiles = (
  args: Record<string, any>,
  wrapper: string,
  item: string,
  icon: string,
) => html`
  <div class=${wrapper}>
    <empty-tortilla-tree aria-label="Files" default-expanded="src,components">
      ${renderItem(
        args,
        html`
          ${CHEVRON}${ICON('folder', icon)}
          <empty-tortilla-tree-item value="components" label="components" outer-class=${item}>
            ${CHEVRON}${ICON('folder', icon)}
            <empty-tortilla-tree-item value="button" label="Button.tsx" outer-class=${item}>
              ${ICON('file', icon)}
            </empty-tortilla-tree-item>
            <empty-tortilla-tree-item value="input" label="Input.tsx" outer-class=${item}>
              ${ICON('file', icon)}
            </empty-tortilla-tree-item>
          </empty-tortilla-tree-item>
          <empty-tortilla-tree-item value="main" label="main.ts" outer-class=${item}>
            ${ICON('file', icon)}
          </empty-tortilla-tree-item>
        `,
      )}
      <empty-tortilla-tree-item value="readme" label="README.md" outer-class=${item}>
        ${ICON('file', icon)}
      </empty-tortilla-tree-item>
    </empty-tortilla-tree>
  </div>
`;

const filesPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const src = canvas.getByRole('treeitem', { name: 'src' });
  expect(src).toHaveAttribute('aria-expanded', 'true');
  expect(src.querySelector('[data-part="label"] svg')).not.toBeNull();
  await userEvent.click(canvas.getByRole('treeitem', { name: 'Button.tsx' }));
  await waitFor(() =>
    expect(canvas.getByRole('treeitem', { name: 'Button.tsx' })).toHaveAttribute(
      'aria-selected',
      'true',
    ),
  );
};

/**
 * Tailwind: one item's look, on its outer `<div>`. Every variant goes through `>` so it styles
 * this item's own row and group, never a nested item's (each nested item carries the same
 * string).
 */
const TW_ITEM = [
  'block',
  '[&>[data-part=item]]:flex [&>[data-part=item]]:min-h-7 [&>[data-part=item]]:cursor-pointer [&>[data-part=item]]:items-center [&>[data-part=item]]:gap-1 [&>[data-part=item]]:rounded-md [&>[data-part=item]]:px-2 [&>[data-part=item]]:py-0.5',
  '[&>[data-part=item]:not([aria-expanded])]:ps-9',
  '[&>[data-part=item]:not([data-state=selected]):hover]:bg-muted [&>[data-part=item][data-state=selected]]:bg-accent-soft [&>[data-part=item][data-state=selected]]:font-medium [&>[data-part=item][data-state=selected]]:text-accent-fg',
  '[&>[data-part=item]:focus-visible]:outline-2 [&>[data-part=item]:focus-visible]:-outline-offset-2 [&>[data-part=item]:focus-visible]:outline-ring',
  'data-[state=disabled]:[&>[data-part=item]]:cursor-not-allowed data-[state=disabled]:[&>[data-part=item]]:opacity-50',
  '[&>[data-part=item]>[data-part=indicator]]:inline-flex [&>[data-part=item]>[data-part=indicator]]:size-6 [&>[data-part=item]>[data-part=indicator]]:shrink-0 [&>[data-part=item]>[data-part=indicator]]:items-center [&>[data-part=item]>[data-part=indicator]]:justify-center [&>[data-part=item]>[data-part=indicator]]:text-fg-subtle [&>[data-part=item]>[data-part=indicator]]:motion-safe:transition-transform [&>[data-part=item]>[data-part=indicator][data-state=open]]:rotate-90',
  '[&>[data-part=item]>[data-part=label]]:flex [&>[data-part=item]>[data-part=label]]:min-w-0 [&>[data-part=item]>[data-part=label]]:flex-1 [&>[data-part=item]>[data-part=label]]:items-center [&>[data-part=item]>[data-part=label]]:gap-1.5',
  '[&>[data-part=children]]:ms-[19px] [&>[data-part=children]]:border-s [&>[data-part=children]]:border-line [&>[data-part=children]]:ps-1',
].join(' ');

const TW_TREE_CARD =
  'w-64 max-w-full select-none rounded-lg border border-line bg-surface p-2 text-sm';

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: { expanded: true, outerClass: TW_ITEM },
  render: (args) => renderFiles(args, TW_TREE_CARD, TW_ITEM, 'size-4 shrink-0 text-fg-subtle'),
  play: inTestRunner(filesPlay),
};

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  args: { expanded: true },
  render: (args) => html`
    <style>
      .ti-files {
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
      .ti-files [data-part='item'] {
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
      .ti-files [data-part='item']:not([aria-expanded]) {
        padding-inline-start: 36px;
      }
      .ti-files [data-part='item']:not([data-state='selected']):hover {
        background: var(--demo-muted);
      }
      /* Rows sit flush against each other: the outline goes inside the row. */
      .ti-files [data-part='item']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      .ti-files [data-part='item'][data-state='selected'] {
        background: var(--demo-accent-soft);
        color: var(--demo-accent-fg);
        font-weight: 500;
      }
      .ti-files [data-part='item'][data-state='disabled'] {
        cursor: not-allowed;
        opacity: 0.5;
      }
      .ti-files [data-part='indicator'] {
        display: inline-flex;
        flex: none;
        align-items: center;
        justify-content: center;
        width: 24px;
        height: 24px;
        color: var(--demo-fg-subtle);
      }
      .ti-files [data-part='indicator'][data-state='open'] {
        transform: rotate(90deg);
      }
      @media (prefers-reduced-motion: no-preference) {
        .ti-files [data-part='indicator'] {
          transition: transform 0.15s;
        }
      }
      .ti-files [data-part='label'] {
        display: flex;
        align-items: center;
        gap: 6px;
        flex: 1;
        min-width: 0;
      }
      .ti-files .ti-icon {
        flex: none;
        width: 16px;
        height: 16px;
        color: var(--demo-fg-subtle);
      }
      /* The guide line sits under the middle of the twisty. */
      .ti-files [data-part='children'] {
        margin-inline-start: 19px;
        padding-inline-start: 4px;
        border-inline-start: 1px solid var(--demo-line);
      }
    </style>
    ${renderFiles(args, 'ti-files', '', 'ti-icon')}
  `,
  play: inTestRunner(filesPlay),
};

// ── Checkable (Tailwind / CSS pair) ────────────────────────────────────────
// The tree's `checkable` gives every item a tri-state `checkbox` part, a different row: box,
// then label, the branch rolling its leaves up to `mixed`. The tree's Checkable look again: the
// row indents from `aria-level` so hover and selection span the width, a leaf shifts its box by
// the chevron it lacks, the box keeps 18 px and grows its hit area to the row, the check and
// dash glyphs are slotted into it and shown by its `data-state`.

type CheckClasses = { item: string; box: string; check: string; mixed: string };

/** The bound `project` branch, with fixed permission leaves under it and a sibling leaf. */
const renderPermissions = (args: Record<string, any>, wrapper: string, c: CheckClasses) => {
  const glyphs = html`${CHECK_GLYPH(c.check)}${MIXED_GLYPH(c.mixed)}`;
  const leaf = (value: string, label: string) => html`
    <empty-tortilla-tree-item
      value=${value}
      label=${label}
      outer-class=${c.item}
      checkbox-class=${c.box}
    >
      ${glyphs}
    </empty-tortilla-tree-item>
  `;
  return html`
    <div class=${wrapper}>
      <empty-tortilla-tree
        aria-label="Permissions"
        checkable
        default-expanded="project"
        .defaultChecked=${['read']}
      >
        ${renderItem(
          args,
          html`${CHEVRON}${glyphs}${leaf('read', 'Read')}${leaf('write', 'Write')}${leaf(
            'delete',
            'Delete',
          )}`,
        )}
        ${leaf('notifications', 'Notifications')}
      </empty-tortilla-tree>
    </div>
  `;
};

const checkablePlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const row = (v: string) =>
    canvasElement.querySelector<HTMLElement>(
      `empty-tortilla-tree-item[value="${v}"] [data-part="item"]`,
    )!;
  expect(row('project')).toHaveAttribute('aria-checked', 'mixed');
  expect(row('project').querySelector('[data-part="checkbox"]')).toHaveAttribute(
    'data-state',
    'indeterminate',
  );
  await userEvent.click(row('project').querySelector<HTMLElement>('[data-part="checkbox"]')!);
  await waitFor(() => expect(row('project')).toHaveAttribute('aria-checked', 'true'));
  await waitFor(() => expect(row('delete')).toHaveAttribute('aria-checked', 'true'));
};

/** Tailwind: one checkable row's look, on the item's outer `<div>`, `>` throughout as above. */
const TW_CHECK_ITEM = [
  'block',
  '[&>[data-part=item]]:flex [&>[data-part=item]]:min-h-8 [&>[data-part=item]]:cursor-pointer [&>[data-part=item]]:items-center [&>[data-part=item]]:gap-2 [&>[data-part=item]]:rounded-md [&>[data-part=item]]:px-2',
  '[&>[data-part=item]:not([data-state=selected]):hover]:bg-muted [&>[data-part=item][data-state=selected]]:bg-accent-soft',
  '[&>[data-part=item]:focus-visible]:outline-2 [&>[data-part=item]:focus-visible]:-outline-offset-2 [&>[data-part=item]:focus-visible]:outline-ring',
  'data-[state=disabled]:[&>[data-part=item]]:cursor-not-allowed data-[state=disabled]:[&>[data-part=item]]:opacity-50',
  "[&>[data-part=item][aria-level='2']]:ps-7",
  '[&>[data-part=item]:not([aria-expanded])>[data-part=checkbox]]:ms-8',
  '[&>[data-part=item]>[data-part=label]]:flex-1 [&>[data-part=item][aria-expanded]:not([data-state=selected])>[data-part=label]]:font-medium [&>[data-part=item][data-state=selected]>[data-part=label]]:font-semibold',
  '[&>[data-part=item]>[data-part=indicator]]:inline-flex [&>[data-part=item]>[data-part=indicator]]:size-6 [&>[data-part=item]>[data-part=indicator]]:shrink-0 [&>[data-part=item]>[data-part=indicator]]:items-center [&>[data-part=item]>[data-part=indicator]]:justify-center [&>[data-part=item]>[data-part=indicator]]:rounded-sm [&>[data-part=item]>[data-part=indicator]]:text-fg-subtle [&>[data-part=item]>[data-part=indicator]]:motion-safe:transition-transform [&>[data-part=item]>[data-part=indicator]:hover]:bg-emphasis [&>[data-part=item]>[data-part=indicator]:hover]:text-fg [&>[data-part=item]>[data-part=indicator][data-state=open]]:rotate-90',
].join(' ');

const TW_CHECK_BOX =
  'group/cb relative grid h-[18px] w-[18px] shrink-0 place-items-center rounded-sm border-[1.5px] border-line-strong bg-surface text-on-accent motion-safe:transition-colors after:absolute after:-inset-[7px] data-[state=checked]:border-accent data-[state=checked]:bg-accent data-[state=indeterminate]:border-accent data-[state=indeterminate]:bg-accent';

export const TailwindCheckable: Story = {
  name: 'Tailwind — Checkable',
  parameters: { tailwind: true },
  args: {
    value: 'project',
    label: 'Project',
    expanded: true,
    outerClass: TW_CHECK_ITEM,
    checkboxClass: TW_CHECK_BOX,
  },
  render: (args) =>
    renderPermissions(
      args,
      'w-72 max-w-full select-none rounded-lg border border-line bg-surface p-2 text-sm',
      {
        item: TW_CHECK_ITEM,
        box: TW_CHECK_BOX,
        check: 'hidden h-3 w-3 group-data-[state=checked]/cb:block',
        mixed: 'hidden h-3 w-3 group-data-[state=indeterminate]/cb:block',
      },
    ),
  play: inTestRunner(checkablePlay),
};

export const CSSCheckable: Story = {
  name: 'CSS — Checkable',
  parameters: { tailwind: false },
  args: { value: 'project', label: 'Project', expanded: true },
  render: (args) => html`
    <style>
      .ti-check {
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
      .ti-check [data-part='item'] {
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
      .ti-check [data-part='item'][aria-level='2'] {
        padding-inline-start: 28px;
      }
      .ti-check [data-part='item']:not([data-state='selected']):hover {
        background: var(--demo-muted);
      }
      .ti-check [data-part='item'][data-state='selected'] {
        background: var(--demo-accent-soft);
      }
      .ti-check [data-part='item'][data-state='disabled'] {
        cursor: not-allowed;
        opacity: 0.5;
      }
      /* Rows sit flush against each other: the outline goes inside the row. */
      .ti-check [data-part='item']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      .ti-check [data-part='indicator'] {
        display: inline-flex;
        flex: none;
        align-items: center;
        justify-content: center;
        width: 24px;
        height: 24px;
        border-radius: var(--demo-radius-sm);
        color: var(--demo-fg-subtle);
      }
      .ti-check [data-part='indicator']:hover {
        background: var(--demo-emphasis);
        color: var(--demo-fg);
      }
      .ti-check [data-part='indicator'][data-state='open'] {
        transform: rotate(90deg);
      }
      /* A leaf has no chevron: shift its box by the chevron's width so boxes line up. */
      .ti-check [data-part='item']:not([aria-expanded]) > [data-part='checkbox'] {
        margin-inline-start: 32px;
      }
      .ti-check [data-part='checkbox'] {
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
      .ti-check [data-part='checkbox']::after {
        content: '';
        position: absolute;
        inset: -7px;
      }
      .ti-check [data-part='checkbox'][data-state='checked'],
      .ti-check [data-part='checkbox'][data-state='indeterminate'] {
        border-color: var(--demo-accent);
        background: var(--demo-accent);
      }
      .ti-check [data-part='checkbox'] svg {
        display: none;
        width: 12px;
        height: 12px;
      }
      .ti-check [data-part='checkbox'][data-state='checked'] .ti-glyph-check,
      .ti-check [data-part='checkbox'][data-state='indeterminate'] .ti-glyph-mixed {
        display: block;
      }
      @media (prefers-reduced-motion: no-preference) {
        .ti-check [data-part='indicator'] {
          transition: transform 0.15s;
        }
        .ti-check [data-part='checkbox'] {
          transition:
            background-color 0.12s,
            border-color 0.12s;
        }
      }
      .ti-check [data-part='label'] {
        flex: 1;
      }
      /* A branch reads heavier than its leaves; the selected row heavier still, so selection
         is not the tint alone. */
      .ti-check [data-part='item'][aria-expanded] [data-part='label'] {
        font-weight: 500;
      }
      .ti-check [data-part='item'][data-state='selected'] [data-part='label'] {
        font-weight: 600;
      }
    </style>
    ${renderPermissions(args, 'ti-check', {
      item: '',
      box: '',
      check: 'ti-glyph-check',
      mixed: 'ti-glyph-mixed',
    })}
  `,
  play: inTestRunner(checkablePlay),
};
