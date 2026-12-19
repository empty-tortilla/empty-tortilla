import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing, type TemplateResult } from 'lit';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Display/Overflow List',
  component: 'empty-tortilla-overflow-list',
  tags: ['autodocs'],
  args: {
    minVisible: 0,
    collapseFrom: 'end',
    moreLabel: 'More',
    menuLabel: 'More items',
    gap: 8,
    onEmptyTortillaOverflowListSelect: fn(),
    onEmptyTortillaOverflowListChange: fn(),
  },
  argTypes: {
    minVisible: { control: { type: 'number', min: 0 } },
    collapseFrom: { control: 'inline-radio', options: ['start', 'end'] },
    moreLabel: { control: 'text' },
    menuLabel: { control: 'text' },
    gap: { control: { type: 'number', min: 0 } },
    outerClass: { control: 'text' },
    listClass: { control: 'text' },
    triggerClass: { control: 'text' },
    panelClass: { control: 'text' },
    menuClass: { control: 'text' },
    menuItemClass: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

const TABS = ['Overview', 'Activity', 'Members', 'Billing', 'Integrations', 'Security', 'Advanced'];

/** The clicked item becomes the current one (a click from the menu lands here too). */
const markCurrent = (e: Event) => {
  const btn = e.currentTarget as HTMLElement;
  btn
    .closest('[data-overflow-demo]')!
    .querySelectorAll('[aria-current]')
    .forEach((b) => b.removeAttribute('aria-current'));
  btn.setAttribute('aria-current', 'page');
};

/**
 * Every prop bound through args so any story's Controls panel works. The
 * items are the consumer's own buttons; `data-value` names each in the menu. The demo box is
 * resizable so the fold can be watched. `boxCls` and `itemCls` are the styled stories' looks
 * (the CSS ones scope their rules under `.overflow-demo.css`); the Default passes none.
 */
const renderList = (
  args: Record<string, any>,
  itemCls = '',
  boxCls = '',
  slots: { items?: TemplateResult; trigger?: TemplateResult } = {},
) => html`
  <!-- default-unstyled-exception: a narrow, resizable box is the canvas this component needs; in the full-width canvas nothing folds -->
  <div
    data-overflow-demo
    class=${boxCls || nothing}
    style="resize: horizontal; overflow: hidden; width: 480px; max-width: 100%"
  >
    <empty-tortilla-overflow-list
      .minVisible=${args.minVisible ?? 0}
      .collapseFrom=${args.collapseFrom ?? 'end'}
      .moreLabel=${args.moreLabel ?? 'More'}
      .menuLabel=${args.menuLabel ?? 'More items'}
      .gap=${args.gap ?? 8}
      .outerClass=${args.outerClass}
      .listClass=${args.listClass}
      .triggerClass=${args.triggerClass}
      .panelClass=${args.panelClass}
      .menuClass=${args.menuClass}
      .menuItemClass=${args.menuItemClass}
      @emptyTortillaOverflowListSelect=${args.onEmptyTortillaOverflowListSelect}
      @emptyTortillaOverflowListChange=${args.onEmptyTortillaOverflowListChange}
    >
      ${slots.trigger ?? nothing}
      ${slots.items ??
      TABS.map(
        (t) => html`
          <button
            type="button"
            class=${itemCls || nothing}
            data-value=${t.toLowerCase()}
            @click=${markCurrent}
          >
            ${t}
          </button>
        `,
      )}
    </empty-tortilla-overflow-list>
  </div>
`;

const play = async ({ args, canvasElement }: { args: any; canvasElement: HTMLElement }) => {
  const outer = canvasElement.querySelector<HTMLElement>(
    '[data-empty-tortilla-component-name="overflow-list"]',
  )!;
  // 480 px cannot hold seven tabs: some fold into the menu.
  await waitFor(() => expect(outer).toHaveAttribute('data-state', 'overflowing'));
  const hidden = canvasElement.querySelectorAll('[data-overflow="true"]');
  expect(hidden.length).toBeGreaterThan(0);
  const more = within(canvasElement).getByRole('button', { name: args.moreLabel ?? 'More' });
  await userEvent.click(more);
  const item = await within(canvasElement).findByRole('menuitem', { name: 'Advanced' });
  await userEvent.click(item);
  await waitFor(() => expect(args.onEmptyTortillaOverflowListSelect).toHaveBeenCalledOnce());
  // The original tab took the click: it is current now.
  const advanced = Array.from(canvasElement.querySelectorAll('button[data-value="advanced"]'))[0];
  expect(advanced).toHaveAttribute('aria-current', 'page');
};

/**
 * Bare by design: seven plain buttons, the "More" trigger and its menu, with no styles. The
 * one exception is the box around them: 480px wide and resizable, so the tabs that don't fit
 * fold into the menu. Drag its bottom-right corner to watch items fold and return.
 */
export const Default: Story = {
  render: (args) => renderList(args),
  play: inTestRunner(play),
};

/** Fold from the start: the newest crumbs stay in view. */
export const CollapseFromStart: Story = {
  args: { collapseFrom: 'start', minVisible: 1, moreLabel: '…' },
  render: (args) => renderList(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const outer = canvasElement.querySelector<HTMLElement>(
      '[data-empty-tortilla-component-name="overflow-list"]',
    )!;
    await waitFor(() => expect(outer).toHaveAttribute('data-state', 'overflowing'));
    const first = canvasElement.querySelector('button[data-value="overview"]')!;
    expect(first).toHaveAttribute('data-overflow', 'true');
  }),
};

// A row of pill tabs. The current one is tinted and outlined, so it is not told apart by
// colour alone; the "More" trigger is a secondary button and its menu the usual popup.
const TW_ITEM =
  'inline-flex h-8 shrink-0 cursor-pointer items-center rounded-md border border-transparent px-3 text-sm font-medium text-fg-muted hover:bg-muted hover:text-fg aria-[current=page]:border-accent aria-[current=page]:bg-accent-soft aria-[current=page]:text-accent-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

const TW_TRIGGER =
  'inline-flex h-8 shrink-0 cursor-pointer items-center rounded-md border border-line-strong bg-surface px-3 text-sm font-medium text-fg hover:bg-muted data-[state=open]:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';
const TW_PANEL = 'z-10 mt-1 min-w-40 rounded-lg border border-line bg-surface p-1 shadow-md';
const TW_MENU_ITEM =
  'block w-full cursor-pointer rounded-md px-3 py-2 text-start text-sm text-fg hover:bg-muted focus:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring data-[state=disabled]:cursor-not-allowed data-[state=disabled]:text-fg-disabled';

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    listClass: 'gap-2',
    triggerClass: TW_TRIGGER,
    panelClass: TW_PANEL,
    menuItemClass: TW_MENU_ITEM,
  },
  render: (args) =>
    renderList(args, TW_ITEM, 'rounded-lg border border-dashed border-line-strong p-2'),
  play: inTestRunner(play),
};

// The CSS look the CSS stories share: the dashed demo box, pill tabs, the secondary "more"
// button and the usual popup.
const CSS_LOOK = html`
  <style>
    /* The demo box keeps its inline width, so its padding and border must sit inside it. */
    .overflow-demo.css {
      box-sizing: border-box;
      padding: 8px;
      border: 1px dashed var(--demo-line-strong);
      border-radius: var(--demo-radius-lg);
    }
    .overflow-demo.css .ol-list {
      gap: 8px;
    }
    /* A folded item is hidden: no item's own display rule may bring it back (the same
       guard Tailwind's preflight puts on the attribute). */
    .overflow-demo.css [hidden] {
      display: none !important;
    }
    .overflow-demo.css .ol-tab,
    .overflow-demo.css .ol-more {
      display: inline-flex;
      align-items: center;
      flex-shrink: 0;
      box-sizing: border-box;
      height: 32px;
      margin: 0;
      padding: 0 12px;
      border: 1px solid transparent;
      border-radius: var(--demo-radius);
      background: transparent;
      color: var(--demo-fg-muted);
      font: inherit;
      font-size: 14px;
      line-height: 20px;
      font-weight: 500;
      cursor: pointer;
    }
    .overflow-demo.css .ol-tab:hover {
      background: var(--demo-muted);
      color: var(--demo-fg);
    }
    /* Current: a tint and an edge, not a colour alone. */
    .overflow-demo.css .ol-tab[aria-current='page'] {
      border-color: var(--demo-accent);
      background: var(--demo-accent-soft);
      color: var(--demo-accent-fg);
    }
    .overflow-demo.css .ol-more {
      border-color: var(--demo-line-strong);
      background: var(--demo-surface);
      color: var(--demo-fg);
    }
    .overflow-demo.css .ol-more:hover,
    .overflow-demo.css .ol-more[data-state='open'] {
      background: var(--demo-muted);
    }
    .overflow-demo.css .ol-tab:focus-visible,
    .overflow-demo.css .ol-more:focus-visible {
      outline: 2px solid var(--demo-ring);
      outline-offset: 2px;
    }
    .overflow-demo.css .ol-panel {
      z-index: 10;
      box-sizing: border-box;
      min-inline-size: 160px;
      margin-block-start: 4px;
      padding: 4px;
      border: 1px solid var(--demo-line);
      border-radius: var(--demo-radius-lg);
      background: var(--demo-surface);
      box-shadow: var(--demo-shadow);
    }
    .overflow-demo.css .ol-item {
      display: block;
      box-sizing: border-box;
      inline-size: 100%;
      padding: 8px 12px;
      border-radius: var(--demo-radius);
      color: var(--demo-fg);
      font-size: 14px;
      line-height: 20px;
      text-align: start;
      cursor: pointer;
    }
    .overflow-demo.css .ol-item:hover,
    .overflow-demo.css .ol-item:focus {
      background: var(--demo-muted);
    }
    .overflow-demo.css .ol-item:focus-visible {
      outline: 2px solid var(--demo-ring);
      outline-offset: -2px;
    }
    .overflow-demo.css .ol-item[data-state='disabled'] {
      color: var(--demo-fg-disabled);
      cursor: not-allowed;
    }
  </style>
`;

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  args: {
    listClass: 'ol-list',
    triggerClass: 'ol-more',
    panelClass: 'ol-panel',
    menuItemClass: 'ol-item',
  },
  render: (args) => html` ${CSS_LOOK} ${renderList(args, 'ol-tab', 'overflow-demo css')} `,
  play: inTestRunner(play),
};

// ── Collapse from start ────────────────────────────────────────────────────
// Recently opened files, oldest first: the newest stay in view and the oldest fold into the
// "Earlier" menu, which sits at the start of the row, before the files (in Tab order too).
// Same pill look as the pair above, with a file icon; the current file is the newest.

const FILES = [
  'roadmap.md',
  'budget-2027.xlsx',
  'brand-brief.pdf',
  'standup-notes.md',
  'launch-plan.md',
  'pricing.csv',
  'q4-report.pdf',
];

const renderFiles = (itemCls: string, iconCls = '') => html`
  ${FILES.map(
    (f, i) => html`
      <button
        type="button"
        class=${itemCls}
        data-value=${f}
        data-label=${f}
        aria-current=${i === FILES.length - 1 ? 'page' : nothing}
        @click=${markCurrent}
      >
        <empty-tortilla-icon
          icon="lucide:file-text"
          size="16"
          aria-hidden="true"
          outer-class=${iconCls}
        ></empty-tortilla-icon>
        ${f}
      </button>
    `,
  )}
`;

const startPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const outer = canvasElement.querySelector<HTMLElement>(
    '[data-empty-tortilla-component-name="overflow-list"]',
  )!;
  await waitFor(() => expect(outer).toHaveAttribute('data-state', 'overflowing'));
  // The oldest file folds first; the newest, current one stays in the row.
  expect(canvasElement.querySelector('[data-value="roadmap.md"]')).toHaveAttribute(
    'data-overflow',
    'true',
  );
  const newest = canvasElement.querySelector('[data-value="q4-report.pdf"]')!;
  expect(newest).not.toHaveAttribute('data-overflow');
  expect(newest).toHaveAttribute('aria-current', 'page');
};

const TW_FILE = `${TW_ITEM} gap-1.5`;
// An icon has no width until its SVG arrives; the row re-measures when it does, but reserving
// the 1em box measures every item at its final width at once, with no re-fold. A block, so it
// centres on the label instead of sitting on its baseline.
const TW_ICON = 'block size-[1em] shrink-0';

export const TailwindCollapseFromStart: Story = {
  name: 'Tailwind — Collapse from start',
  parameters: { tailwind: true },
  args: {
    collapseFrom: 'start',
    minVisible: 1,
    moreLabel: 'Earlier',
    menuLabel: 'Earlier files',
    listClass: 'gap-2',
    triggerClass: TW_TRIGGER,
    panelClass: TW_PANEL,
    menuItemClass: TW_MENU_ITEM,
  },
  render: (args) =>
    renderList(args, '', 'rounded-lg border border-dashed border-line-strong p-2', {
      items: renderFiles(TW_FILE, TW_ICON),
    }),
  play: inTestRunner(startPlay),
};

export const CSSCollapseFromStart: Story = {
  name: 'CSS — Collapse from start',
  parameters: { tailwind: false },
  args: {
    collapseFrom: 'start',
    minVisible: 1,
    moreLabel: 'Earlier',
    menuLabel: 'Earlier files',
    listClass: 'ol-list',
    triggerClass: 'ol-more',
    panelClass: 'ol-panel',
    menuItemClass: 'ol-item',
  },
  render: (args) => html`
    ${CSS_LOOK}
    <style>
      /* A file tab: an icon before the name. */
      .overflow-demo.css .ol-tab.ol-file {
        gap: 6px;
      }
      /* An icon has no width until its SVG arrives; the row re-measures when it does, but
         reserving the 1em box measures every item at its final width at once, with no re-fold.
         A block, so it centres on the label instead of sitting on its baseline. */
      .overflow-demo.css .ol-icon {
        display: block;
        inline-size: 1em;
        block-size: 1em;
        flex-shrink: 0;
      }
    </style>
    ${renderList(args, '', 'overflow-demo css', {
      items: renderFiles('ol-tab ol-file', 'ol-icon'),
    })}
  `,
  play: inTestRunner(startPlay),
};

// ── Custom trigger ─────────────────────────────────────────────────────────
// A row of actions whose "more" control is the consumer's own icon button in the `trigger`
// slot, in place of the built-in text button. The button names itself and says it opens a
// menu; the popover adds `aria-expanded`, which the open look keys on.

const ACTIONS: Array<[string, string]> = [
  ['Edit', 'lucide:pencil'],
  ['Duplicate', 'lucide:copy'],
  ['Share', 'lucide:share-2'],
  ['Move', 'lucide:folder-input'],
  ['Export', 'lucide:download'],
  ['Archive', 'lucide:archive'],
  ['Delete', 'lucide:trash-2'],
];

const renderActions = (itemCls: string, dangerCls: string, iconCls = '') => html`
  ${ACTIONS.map(
    ([label, icon]) => html`
      <button
        type="button"
        class="${itemCls} ${label === 'Delete' ? dangerCls : ''}"
        data-value=${label.toLowerCase()}
        data-label=${label}
      >
        <empty-tortilla-icon
          icon=${icon}
          size="16"
          aria-hidden="true"
          outer-class=${iconCls}
        ></empty-tortilla-icon>
        ${label}
      </button>
    `,
  )}
`;

const kebab = (cls: string) => html`
  <button slot="trigger" type="button" class=${cls} aria-label="More actions" aria-haspopup="menu">
    <empty-tortilla-icon icon="lucide:ellipsis" size="18" aria-hidden="true"></empty-tortilla-icon>
  </button>
`;

const triggerPlay = async ({ args, canvasElement }: { args: any; canvasElement: HTMLElement }) => {
  const outer = canvasElement.querySelector<HTMLElement>(
    '[data-empty-tortilla-component-name="overflow-list"]',
  )!;
  await waitFor(() => expect(outer).toHaveAttribute('data-state', 'overflowing'));
  // The slotted button replaces the built-in one.
  expect(canvasElement.querySelector('[data-part="trigger-button"]')).toBeNull();
  await userEvent.click(within(canvasElement).getByRole('button', { name: 'More actions' }));
  const item = await within(canvasElement).findByRole('menuitem', { name: 'Delete' });
  await userEvent.click(item);
  await waitFor(() => expect(args.onEmptyTortillaOverflowListSelect).toHaveBeenCalledOnce());
};

const TW_ACTION =
  'inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium text-fg hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

export const TailwindCustomTrigger: Story = {
  name: 'Tailwind — Custom trigger',
  parameters: { tailwind: true },
  args: {
    menuLabel: 'More actions',
    gap: 4,
    listClass: 'gap-1',
    panelClass: TW_PANEL,
    menuItemClass: TW_MENU_ITEM,
  },
  render: (args) =>
    renderList(args, '', 'rounded-lg border border-line bg-surface p-1 shadow-sm', {
      items: renderActions(TW_ACTION, 'text-danger-fg', TW_ICON),
      trigger: kebab(
        'inline-grid size-8 shrink-0 cursor-pointer place-items-center rounded-md text-fg hover:bg-muted aria-expanded:bg-emphasis focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
      ),
    }),
  play: inTestRunner(triggerPlay),
};

export const CSSCustomTrigger: Story = {
  name: 'CSS — Custom trigger',
  parameters: { tailwind: false },
  args: {
    menuLabel: 'More actions',
    gap: 4,
    listClass: 'ol-list',
    panelClass: 'ol-panel',
    menuItemClass: 'ol-item',
  },
  render: (args) => html`
    ${CSS_LOOK}
    <style>
      /* A toolbar card instead of the dashed demo box. */
      .overflow-demo.css.toolbar {
        padding: 4px;
        border: 1px solid var(--demo-line);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-sm);
      }
      .overflow-demo.css.toolbar .ol-list {
        gap: 4px;
      }
      .overflow-demo.css .ol-action,
      .overflow-demo.css .ol-kebab {
        display: inline-flex;
        flex-shrink: 0;
        align-items: center;
        justify-content: center;
        gap: 6px;
        box-sizing: border-box;
        margin: 0;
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
      .overflow-demo.css .ol-action {
        padding: 6px 12px;
      }
      .overflow-demo.css .ol-action.ol-danger {
        color: var(--demo-danger-fg);
      }
      .overflow-demo.css .ol-kebab {
        inline-size: 32px;
        block-size: 32px;
        padding: 0;
      }
      .overflow-demo.css .ol-kebab [data-empty-tortilla-component-name='icon'] {
        display: block;
      }
      .overflow-demo.css .ol-action:hover,
      .overflow-demo.css .ol-kebab:hover {
        background: var(--demo-muted);
      }
      .overflow-demo.css .ol-kebab[aria-expanded='true'] {
        background: var(--demo-emphasis);
      }
      .overflow-demo.css .ol-action:focus-visible,
      .overflow-demo.css .ol-kebab:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      /* An icon has no width until its SVG arrives; the row re-measures when it does, but
         reserving the 1em box measures every item at its final width at once, with no re-fold.
         A block, so it centres on the label instead of sitting on its baseline. */
      .overflow-demo.css .ol-icon {
        display: block;
        inline-size: 1em;
        block-size: 1em;
        flex-shrink: 0;
      }
    </style>
    ${renderList(args, '', 'overflow-demo css toolbar', {
      items: renderActions('ol-action', 'ol-danger', 'ol-icon'),
      trigger: kebab('ol-kebab'),
    })}
  `,
  play: inTestRunner(triggerPlay),
};
