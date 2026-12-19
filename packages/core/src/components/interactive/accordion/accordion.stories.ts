import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { ref } from 'lit/directives/ref.js';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Interactive/Accordion',
  component: 'empty-tortilla-accordion',
  tags: ['autodocs'],
  args: {
    multiple: false,
    hiddenUntilFound: false,
    syncHash: false,
    headingLevel: 3,
  },
  argTypes: {
    multiple: { control: 'boolean' },
    // Not seeded: `Infinity` is nothing a number control can show, and the component's own
    // fallback (`this.maxOpen ?? Infinity`) already makes an unset control behave as
    // unlimited. The `table.defaultValue` is the Docs page's props-table annotation.
    maxOpen: { control: 'number', table: { defaultValue: { summary: 'Infinity' } } },
    // The open items' values (a comma list in HTML); the accordion writes it as items open.
    value: { control: 'object' },
    defaultValue: { control: 'text' },
    hiddenUntilFound: { control: 'boolean' },
    syncHash: { control: 'boolean' },
    // 1-6 wraps the trigger in role="heading" with that aria-level (3 by default); 0 renders none.
    headingLevel: { control: { type: 'number', min: 0, max: 6, step: 1 } },
    outerClass: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

/**
 * Every top-level prop bound through args; item structure is each story's
 * demo content, kept as fixed markup (as in the card and tree stories).
 */
const renderAccordionRoot = (args: Record<string, any>, slot: ReturnType<typeof html>) => html`
  <empty-tortilla-accordion
    ?multiple=${Boolean(args.multiple)}
    .maxOpen=${args.maxOpen}
    .hiddenUntilFound=${Boolean(args.hiddenUntilFound)}
    .headingLevel=${args.headingLevel}
    .syncHash=${Boolean(args.syncHash)}
    .value=${args.value}
    .defaultValue=${args.defaultValue}
    .outerClass=${args.outerClass}
    >${slot}</empty-tortilla-accordion
  >
`;

// ── Default (unstyled) ─────────────────────────────────────────────────────

/**
 * Bare by design: three items, each a native trigger button over its content, in the browser's
 * own look; the third is disabled. A closed item's content is hidden, and nothing else marks
 * which is open.
 */
export const Default: Story = {
  render: (args) =>
    renderAccordionRoot(
      args,
      html`
        <empty-tortilla-accordion-item value="item-1" trigger-text="What is Empty Tortilla?">
          <span slot="content">Empty Tortilla is a headless web component library.</span>
        </empty-tortilla-accordion-item>
        <empty-tortilla-accordion-item value="item-2" trigger-text="Is it framework-agnostic?">
          <span slot="content"
            >Yes — it works with React, Vue, Angular, Svelte, SolidJS, and vanilla HTML.</span
          >
        </empty-tortilla-accordion-item>
        <empty-tortilla-accordion-item value="item-3" trigger-text="Disabled section" disabled>
          <span slot="content">A disabled section cannot be opened.</span>
        </empty-tortilla-accordion-item>
      `,
    ),
  play: inTestRunner(async ({ canvasElement }) => {
    const trigger = canvasElement.querySelector<HTMLElement>('[data-part="trigger"]')!;
    await userEvent.click(trigger);
    await waitFor(() => {
      expect(trigger).toHaveAttribute('aria-expanded', 'true');
    });
  }),
};

/**
 * Bare by design: two items, the second open on load through `defaultValue`. Its content shows;
 * nothing else marks it as open.
 */
export const DefaultOpen: Story = {
  name: 'Default open item',
  args: { defaultValue: 'item-2' },
  render: (args) =>
    renderAccordionRoot(
      args,
      html`
        <empty-tortilla-accordion-item value="item-1" trigger-text="Section 1">
          <span slot="content">Content for section 1.</span>
        </empty-tortilla-accordion-item>
        <empty-tortilla-accordion-item value="item-2" trigger-text="Section 2 (opens by default)">
          <span slot="content">Content for section 2.</span>
        </empty-tortilla-accordion-item>
      `,
    ),
  play: inTestRunner(async ({ canvasElement }) => {
    // triggers in order: Section 1 (0), Section 2 (1)
    const triggers = canvasElement.querySelectorAll<HTMLElement>('[data-part="trigger"]');
    await waitFor(() => {
      expect(triggers[1]).toHaveAttribute('aria-expanded', 'true');
    });
    expect(within(canvasElement).getByText('Content for section 2.')).toBeInTheDocument();
  }),
};

export const MultipleOpen: Story = {
  name: 'Multiple items open',
  args: { multiple: true },
  render: (args) =>
    renderAccordionRoot(
      args,
      html`
        <empty-tortilla-accordion-item value="item-1" trigger-text="Section 1">
          <span slot="content">Content 1.</span>
        </empty-tortilla-accordion-item>
        <empty-tortilla-accordion-item value="item-2" trigger-text="Section 2">
          <span slot="content">Content 2.</span>
        </empty-tortilla-accordion-item>
        <empty-tortilla-accordion-item value="item-3" trigger-text="Section 3">
          <span slot="content">Content 3.</span>
        </empty-tortilla-accordion-item>
      `,
    ),
  play: inTestRunner(async ({ canvasElement }) => {
    // triggers in order: Section 1 (0), Section 2 (1), Section 3 (2)
    const triggers = canvasElement.querySelectorAll<HTMLElement>('[data-part="trigger"]');
    await userEvent.click(triggers[0]);
    await userEvent.click(triggers[1]);
    await waitFor(() => {
      expect(triggers[0]).toHaveAttribute('aria-expanded', 'true');
      expect(triggers[1]).toHaveAttribute('aria-expanded', 'true');
    });
  }),
};

// A longer FAQ-style list makes the FIFO eviction behavior obvious: with only
// 2 items ever open, opening a 3rd+ visibly bumps the oldest one closed.
const FAQ_ITEMS = [
  {
    value: 'q1',
    trigger: 'What is Empty Tortilla?',
    content: 'A headless web component library.',
  },
  {
    value: 'q2',
    trigger: 'Is it framework-agnostic?',
    content: 'Yes — React, Vue, Angular, Svelte, SolidJS, and vanilla HTML.',
  },
  {
    value: 'q3',
    trigger: 'Does it support dark mode?',
    content: 'It ships no styles at all, so dark mode is entirely up to your own CSS.',
  },
  {
    value: 'q4',
    trigger: 'Is it accessible?',
    content: 'Every component follows the relevant WAI-ARIA APG pattern.',
  },
  {
    value: 'q5',
    trigger: 'Can I customize the styling?',
    content: 'Every part has a matching *Class prop and a data-part CSS hook.',
  },
  {
    value: 'q6',
    trigger: 'Where can I find the docs?',
    content: 'In the Storybook sidebar, right here.',
  },
];

const renderFaqItems = () => html`
  ${FAQ_ITEMS.map(
    (item) => html`
      <empty-tortilla-accordion-item value=${item.value} trigger-text=${item.trigger}>
        <span slot="content">${item.content}</span>
      </empty-tortilla-accordion-item>
    `,
  )}
`;

/**
 * `multiple` with `maxOpen: 2`: at most two sections are open at once. Open a third and the
 * one opened longest ago closes to make room.
 */
export const MaxOpenCap: Story = {
  name: 'Multiple open, capped',
  args: { multiple: true, maxOpen: 2 },
  render: (args) => renderAccordionRoot(args, renderFaqItems()),
  play: inTestRunner(async ({ canvasElement }) => {
    const triggers = canvasElement.querySelectorAll<HTMLElement>('[data-part="trigger"]');
    await userEvent.click(triggers[0]);
    await userEvent.click(triggers[1]);
    await waitFor(() => {
      expect(triggers[0]).toHaveAttribute('aria-expanded', 'true');
      expect(triggers[1]).toHaveAttribute('aria-expanded', 'true');
    });
    // Opening a 3rd item beyond maxOpen=2 closes the oldest (item 1) first.
    await userEvent.click(triggers[2]);
    await waitFor(() => {
      expect(triggers[0]).toHaveAttribute('aria-expanded', 'false');
      expect(triggers[1]).toHaveAttribute('aria-expanded', 'true');
      expect(triggers[2]).toHaveAttribute('aria-expanded', 'true');
    });
    // Keep going — the cap holds across more than one eviction cycle, not
    // just the first one.
    await userEvent.click(triggers[3]);
    await waitFor(() => {
      expect(triggers[1]).toHaveAttribute('aria-expanded', 'false');
      expect(triggers[2]).toHaveAttribute('aria-expanded', 'true');
      expect(triggers[3]).toHaveAttribute('aria-expanded', 'true');
    });
  }),
};

// ── Styled (Tailwind / CSS pair) ───────────────────────────────────────────
// Three items in one bordered panel, the third disabled. The same markup in both stories; only
// the classes differ.

const STYLED_ITEMS = [
  {
    value: 'item-1',
    trigger: 'What is Empty Tortilla?',
    content: 'Empty Tortilla is a headless web component library built with Stencil.',
  },
  {
    value: 'item-2',
    trigger: 'Is it framework-agnostic?',
    content: 'Yes — works with React, Vue, Angular, Svelte, SolidJS, and vanilla HTML.',
  },
  {
    value: 'item-3',
    trigger: 'Disabled section',
    content: 'A disabled section cannot be opened.',
    disabled: true,
  },
];

type ItemClasses = { outer?: string; trigger?: string; icon?: string; content?: string };

const renderStyledItems = (c: ItemClasses = {}) => html`
  ${STYLED_ITEMS.map(
    (item) => html`
      <empty-tortilla-accordion-item
        value=${item.value}
        ?disabled=${Boolean(item.disabled)}
        .outerClass=${c.outer}
        .triggerClass=${c.trigger}
        .triggerIconClass=${c.icon}
        .contentClass=${c.content}
      >
        <span slot="trigger">${item.trigger}</span>
        <empty-tortilla-icon slot="trigger-icon" icon="lucide:chevron-down"></empty-tortilla-icon>
        <span slot="content">${item.content}</span>
      </empty-tortilla-accordion-item>
    `,
  )}
`;

const styledPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const trigger = canvasElement.querySelector<HTMLElement>('[data-part="trigger"]')!;
  await userEvent.click(trigger);
  await waitFor(() => {
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
  });
  const triggers = canvasElement.querySelectorAll<HTMLElement>('[data-part="trigger"]');
  expect(triggers).toHaveLength(3);
  expect(triggers[2]).toBeDisabled();
};

const TW_ITEM: ItemClasses = {
  outer: 'bg-surface',
  trigger:
    'flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3 text-start text-sm font-medium text-fg enabled:hover:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50',
  icon: 'ms-auto flex shrink-0 motion-safe:transition-transform motion-safe:duration-200 data-[state=open]:rotate-180 [&>*]:flex',
  content: 'px-4 py-3 text-sm text-fg-muted data-[state=closed]:hidden',
};

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    outerClass:
      'w-full max-w-lg divide-y divide-line overflow-hidden rounded-lg border border-line *:block',
  },
  render: (args) => renderAccordionRoot(args, renderStyledItems(TW_ITEM)),
  play: inTestRunner(styledPlay),
};

// ── Plain CSS styled ───────────────────────────────────────────────────────

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  render: (args) => html`
    <style>
      /* Scoped to the accordion root: each nested item carries its own
         [data-empty-tortilla-component-name='accordion-item'] and wraps a collapsible. */
      .css-accordion-demo [data-empty-tortilla-component-name='accordion'] {
        box-sizing: border-box;
        width: 100%;
        max-width: 512px;
        overflow: hidden;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
      }
      .css-accordion-demo empty-tortilla-accordion-item {
        display: block;
      }
      .css-accordion-demo empty-tortilla-accordion-item + empty-tortilla-accordion-item {
        border-top: 1px solid var(--demo-line);
      }
      .css-accordion-demo [data-empty-tortilla-component-name='collapsible'] {
        background: var(--demo-surface);
      }
      .css-accordion-demo [data-part='trigger'] {
        box-sizing: border-box;
        display: flex;
        width: 100%;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        margin: 0;
        padding: 12px 16px;
        border: none;
        background: none;
        color: var(--demo-fg);
        font: inherit;
        font-size: 14px;
        font-weight: 500;
        line-height: 20px;
        text-align: start;
        cursor: pointer;
      }
      .css-accordion-demo [data-part='trigger']:hover:not(:disabled) {
        background: var(--demo-muted);
      }
      /* Inset: the root clips its children to the rounded corners. */
      .css-accordion-demo [data-part='trigger']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      .css-accordion-demo [data-part='trigger']:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
      /* Flex boxes, so the chevron's inline svg sits on the centre line, not a baseline. */
      .css-accordion-demo [data-part='trigger-icon'],
      .css-accordion-demo [data-part='trigger-icon'] > * {
        display: flex;
      }
      .css-accordion-demo [data-part='trigger-icon'] {
        flex-shrink: 0;
        margin-inline-start: auto;
      }
      .css-accordion-demo [data-part='trigger-icon'][data-state='open'] {
        transform: rotate(180deg);
      }
      @media (prefers-reduced-motion: no-preference) {
        .css-accordion-demo [data-part='trigger-icon'] {
          transition: transform 0.2s;
        }
      }
      .css-accordion-demo [data-part='content'] {
        padding: 12px 16px;
        color: var(--demo-fg-muted);
        font-size: 14px;
        line-height: 20px;
      }
      .css-accordion-demo [data-part='content'][data-state='closed'] {
        display: none;
      }
    </style>
    <div class="css-accordion-demo">${renderAccordionRoot(args, renderStyledItems())}</div>
  `,
  play: inTestRunner(styledPlay),
};

// ── maxOpen — Tailwind styled ──────────────────────────────────────────────

export const MaxOpenTailwindStyled: Story = {
  name: 'Tailwind — Multiple open, capped',
  parameters: { tailwind: true },
  args: {
    multiple: true,
    maxOpen: 2,
    outerClass:
      'w-full max-w-lg divide-y divide-line overflow-hidden rounded-lg border border-line *:block',
  },
  render: (args) =>
    renderAccordionRoot(
      args,
      html`
        ${FAQ_ITEMS.map(
          (item) => html`
            <empty-tortilla-accordion-item
              value=${item.value}
              .outerClass=${TW_ITEM.outer}
              .triggerClass=${TW_ITEM.trigger}
              .triggerIconClass=${TW_ITEM.icon}
              .contentClass=${TW_ITEM.content}
            >
              <span slot="trigger">${item.trigger}</span>
              <empty-tortilla-icon
                slot="trigger-icon"
                icon="lucide:chevron-down"
              ></empty-tortilla-icon>
              <span slot="content">${item.content}</span>
            </empty-tortilla-accordion-item>
          `,
        )}
      `,
    ),
  play: inTestRunner(async ({ canvasElement }) => {
    const triggers = canvasElement.querySelectorAll<HTMLElement>('[data-part="trigger"]');
    await userEvent.click(triggers[0]);
    await userEvent.click(triggers[1]);
    await waitFor(() => {
      expect(triggers[0]).toHaveAttribute('aria-expanded', 'true');
      expect(triggers[1]).toHaveAttribute('aria-expanded', 'true');
    });
    await userEvent.click(triggers[2]);
    await waitFor(() => {
      expect(triggers[0]).toHaveAttribute('aria-expanded', 'false');
      expect(triggers[1]).toHaveAttribute('aria-expanded', 'true');
      expect(triggers[2]).toHaveAttribute('aria-expanded', 'true');
    });
  }),
};

// ── maxOpen — CSS styled ───────────────────────────────────────────────────

export const MaxOpenCSSStyled: Story = {
  name: 'CSS — Multiple open, capped',
  parameters: { tailwind: false },
  args: { multiple: true, maxOpen: 2 },
  render: (args) => html`
    <style>
      /* Scoped to the accordion root: each nested item carries its own
         [data-empty-tortilla-component-name='accordion-item'] and wraps a collapsible. */
      .css-accordion-maxopen-demo [data-empty-tortilla-component-name='accordion'] {
        box-sizing: border-box;
        width: 100%;
        max-width: 512px;
        overflow: hidden;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
      }
      .css-accordion-maxopen-demo empty-tortilla-accordion-item {
        display: block;
      }
      .css-accordion-maxopen-demo empty-tortilla-accordion-item + empty-tortilla-accordion-item {
        border-top: 1px solid var(--demo-line);
      }
      .css-accordion-maxopen-demo [data-empty-tortilla-component-name='collapsible'] {
        background: var(--demo-surface);
      }
      .css-accordion-maxopen-demo [data-part='trigger'] {
        box-sizing: border-box;
        display: flex;
        width: 100%;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        margin: 0;
        padding: 12px 16px;
        border: none;
        background: none;
        color: var(--demo-fg);
        font: inherit;
        font-size: 14px;
        font-weight: 500;
        line-height: 20px;
        text-align: start;
        cursor: pointer;
      }
      .css-accordion-maxopen-demo [data-part='trigger']:hover {
        background: var(--demo-muted);
      }
      /* Inset: the root clips its children to the rounded corners. */
      .css-accordion-maxopen-demo [data-part='trigger']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      .css-accordion-maxopen-demo [data-part='trigger']:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
      /* Flex boxes, so the chevron's inline svg sits on the centre line, not a baseline. */
      .css-accordion-maxopen-demo [data-part='trigger-icon'],
      .css-accordion-maxopen-demo [data-part='trigger-icon'] > * {
        display: flex;
      }
      .css-accordion-maxopen-demo [data-part='trigger-icon'] {
        flex-shrink: 0;
        margin-inline-start: auto;
      }
      .css-accordion-maxopen-demo [data-part='trigger-icon'][data-state='open'] {
        transform: rotate(180deg);
      }
      @media (prefers-reduced-motion: no-preference) {
        .css-accordion-maxopen-demo [data-part='trigger-icon'] {
          transition: transform 0.2s;
        }
      }
      .css-accordion-maxopen-demo [data-part='content'] {
        padding: 12px 16px;
        color: var(--demo-fg-muted);
        font-size: 14px;
        line-height: 20px;
      }
      .css-accordion-maxopen-demo [data-part='content'][data-state='closed'] {
        display: none;
      }
    </style>
    <div class="css-accordion-maxopen-demo">
      ${renderAccordionRoot(
        args,
        html`
          ${FAQ_ITEMS.map(
            (item) => html`
              <empty-tortilla-accordion-item value=${item.value}>
                <span slot="trigger">${item.trigger}</span>
                <empty-tortilla-icon
                  slot="trigger-icon"
                  icon="lucide:chevron-down"
                ></empty-tortilla-icon>
                <span slot="content">${item.content}</span>
              </empty-tortilla-accordion-item>
            `,
          )}
        `,
      )}
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const triggers = canvasElement.querySelectorAll<HTMLElement>('[data-part="trigger"]');
    await userEvent.click(triggers[0]);
    await userEvent.click(triggers[1]);
    await waitFor(() => {
      expect(triggers[0]).toHaveAttribute('aria-expanded', 'true');
      expect(triggers[1]).toHaveAttribute('aria-expanded', 'true');
    });
    await userEvent.click(triggers[2]);
    await waitFor(() => {
      expect(triggers[0]).toHaveAttribute('aria-expanded', 'false');
      expect(triggers[1]).toHaveAttribute('aria-expanded', 'true');
      expect(triggers[2]).toHaveAttribute('aria-expanded', 'true');
    });
  }),
};

// ── Show all sections (GOV.UK accordion) ───────────────────────────────────
// A "Show all sections" button above the accordion, built on `openAll()` / `closeAll()`. Its
// label and `aria-expanded` follow the items: once every item is open it reads "Hide all
// sections", and opening or closing a single item by hand updates it too. `multiple` is on —
// `openAll()` has no effect on a single-open accordion. The button's text is static markup (not a
// lit binding) because `syncShowAll` rewrites it.

const SHOW_ALL_LABELS = { show: 'Show all sections', hide: 'Hide all sections' };

const allOpen = (root: Element) =>
  Array.from(
    root.querySelectorAll<HTMLElement & { open?: boolean }>('empty-tortilla-accordion-item'),
  ).every((item) => item.open);

/** Re-reads the items and updates the toggle's label and `aria-expanded`. */
const syncShowAll = (root: Element) => {
  const toggle = root.querySelector<HTMLButtonElement>('[data-show-all]');
  if (!toggle) return;
  const open = allOpen(root);
  toggle.textContent = open ? SHOW_ALL_LABELS.hide : SHOW_ALL_LABELS.show;
  toggle.setAttribute('aria-expanded', String(open));
};

const toggleAll = async (e: Event) => {
  const root = (e.currentTarget as HTMLElement).closest('[data-show-all-demo]')!;
  const accordion = root.querySelector<
    HTMLElement & { openAll(): Promise<void>; closeAll(): Promise<void> }
  >('empty-tortilla-accordion')!;
  await (allOpen(root) ? accordion.closeAll() : accordion.openAll());
  syncShowAll(root);
};

/** The accordion's `emptyTortillaAccordionChange` fires after it has updated its items, so the state is current. */
// `currentTarget` is only set while the event dispatches — read it before the frame.
const onItemToggled = (e: Event) => {
  const root = e.currentTarget as Element;
  requestAnimationFrame(() => syncShowAll(root));
};

const showAllPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const toggle = canvas.getByRole('button', { name: SHOW_ALL_LABELS.show });
  expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await userEvent.click(toggle);
  await waitFor(() => {
    canvasElement
      .querySelectorAll('[data-part="trigger"]')
      .forEach((t) => expect(t).toHaveAttribute('aria-expanded', 'true'));
    expect(toggle).toHaveTextContent(SHOW_ALL_LABELS.hide);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
  });
  // Closing one item by hand puts the toggle back to "Show all".
  await userEvent.click(canvasElement.querySelector<HTMLElement>('[data-part="trigger"]')!);
  await waitFor(() => expect(toggle).toHaveTextContent(SHOW_ALL_LABELS.show));
};

export const TailwindShowAllSections: Story = {
  name: 'Tailwind — Show all sections',
  parameters: { tailwind: true },
  args: {
    multiple: true,
    outerClass: 'w-full max-w-lg border-t border-line',
  },
  render: (args) => html`
    <div data-show-all-demo class="max-w-lg" @emptyTortillaAccordionChange=${onItemToggled}>
      <button
        type="button"
        data-show-all
        aria-expanded="false"
        class="mb-2 inline-flex items-center gap-2 rounded-sm px-1 py-1 text-sm font-semibold text-accent-fg underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        @click=${toggleAll}
      >
        Show all sections
      </button>
      ${renderAccordionRoot(
        args,
        html`
          ${FAQ_ITEMS.map(
            (item) => html`
              <empty-tortilla-accordion-item
                value=${item.value}
                outer-class="border-b border-line"
                trigger-class="flex w-full items-center justify-between gap-4 rounded-sm py-4 text-start text-base font-semibold text-fg hover:text-accent-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                trigger-icon-class="flex shrink-0 motion-safe:transition-transform motion-safe:duration-200 data-[state=open]:rotate-180 [&>*]:flex"
                content-class="pb-4 text-sm text-fg-muted data-[state=closed]:hidden"
              >
                <span slot="trigger">${item.trigger}</span>
                <empty-tortilla-icon
                  slot="trigger-icon"
                  icon="lucide:chevron-down"
                ></empty-tortilla-icon>
                <span slot="content">${item.content}</span>
              </empty-tortilla-accordion-item>
            `,
          )}
        `,
      )}
    </div>
  `,
  play: inTestRunner(showAllPlay),
};

export const CSSShowAllSections: Story = {
  name: 'CSS — Show all sections',
  parameters: { tailwind: false },
  args: { multiple: true },
  render: (args) => html`
    <style>
      .css-accordion-showall {
        max-width: 512px;
      }
      .css-accordion-showall [data-show-all] {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        margin: 0 0 8px;
        padding: 4px;
        border: none;
        border-radius: var(--demo-radius-sm);
        background: none;
        color: var(--demo-accent-fg);
        font: inherit;
        font-size: 14px;
        font-weight: 600;
        line-height: 20px;
        text-underline-offset: 4px;
        cursor: pointer;
      }
      .css-accordion-showall [data-show-all]:hover {
        text-decoration: underline;
      }
      .css-accordion-showall [data-show-all]:focus-visible,
      .css-accordion-showall [data-part='trigger']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .css-accordion-showall
        empty-tortilla-accordion
        > [data-empty-tortilla-component-name='accordion'] {
        border-top: 1px solid var(--demo-line);
      }
      .css-accordion-showall empty-tortilla-accordion-item {
        display: block;
        border-bottom: 1px solid var(--demo-line);
      }
      .css-accordion-showall [data-part='trigger'] {
        box-sizing: border-box;
        display: flex;
        width: 100%;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        margin: 0;
        padding: 16px 0;
        border: none;
        border-radius: var(--demo-radius-sm);
        background: none;
        color: var(--demo-fg);
        font: inherit;
        font-size: 16px;
        font-weight: 600;
        line-height: 24px;
        text-align: start;
        cursor: pointer;
      }
      .css-accordion-showall [data-part='trigger']:hover {
        color: var(--demo-accent-fg);
      }
      /* Flex boxes, so the chevron's inline svg sits on the centre line, not a baseline. */
      .css-accordion-showall [data-part='trigger-icon'],
      .css-accordion-showall [data-part='trigger-icon'] > * {
        display: flex;
      }
      .css-accordion-showall [data-part='trigger-icon'] {
        flex-shrink: 0;
      }
      .css-accordion-showall [data-part='trigger-icon'][data-state='open'] {
        transform: rotate(180deg);
      }
      @media (prefers-reduced-motion: no-preference) {
        .css-accordion-showall [data-part='trigger-icon'] {
          transition: transform 0.2s;
        }
      }
      .css-accordion-showall [data-part='content'] {
        padding-bottom: 16px;
        color: var(--demo-fg-muted);
        font-size: 14px;
        line-height: 20px;
      }
      .css-accordion-showall [data-part='content'][data-state='closed'] {
        display: none;
      }
    </style>
    <div
      class="css-accordion-showall"
      data-show-all-demo
      @emptyTortillaAccordionChange=${onItemToggled}
    >
      <button type="button" data-show-all aria-expanded="false" @click=${toggleAll}>
        Show all sections
      </button>
      ${renderAccordionRoot(
        args,
        html`
          ${FAQ_ITEMS.map(
            (item) => html`
              <empty-tortilla-accordion-item value=${item.value}>
                <span slot="trigger">${item.trigger}</span>
                <empty-tortilla-icon
                  slot="trigger-icon"
                  icon="lucide:chevron-down"
                ></empty-tortilla-icon>
                <span slot="content">${item.content}</span>
              </empty-tortilla-accordion-item>
            `,
          )}
        `,
      )}
    </div>
  `,
  play: inTestRunner(showAllPlay),
};

// ── Find in page + URL fragment ─────────────────────────────────────────────

/**
 * `hiddenUntilFound` keeps closed sections searchable: Ctrl/⌘+F for "serial number" opens the
 * warranty section. `syncHash` deep-links: the open section's `value` is the URL fragment, and
 * loading the page with `#returns` opens that section. Closed content is hidden by the browser
 * (`hidden="until-found"`), so neither stylesheet hides `[data-state='closed']` content itself,
 * and the content padding sits on an inner element (a `content-visibility: hidden` box keeps
 * its own padding).
 */
const FIND_ITEMS = [
  {
    value: 'delivery',
    trigger: 'Delivery',
    content:
      'Orders placed before 2 pm ship the same day. Standard delivery takes two to four working days.',
  },
  {
    value: 'returns',
    trigger: 'Returns',
    content:
      'Return any unused item within 30 days for a full refund. Print the prepaid label from your account.',
  },
  {
    value: 'warranty',
    trigger: 'Warranty',
    content:
      'Every device carries a two-year warranty. Keep the serial number from the box; support asks for it.',
  },
];

/**
 * Storybook shows the story in a frame whose address bar a visitor never sees, so the story
 * prints the frame's fragment: after each change, and whenever the address itself moves (Back,
 * Forward, a fragment typed by hand), which fires no change event when it names nothing here.
 */
const hashLine = () =>
  html`URL fragment (this preview frame's own address):
    <code data-hash ${ref(watchHash)}>${location.hash || 'none'}</code>`;

/** Follows the frame's `hashchange` for as long as the readout is on the page. */
const watchHash = (out?: Element) => {
  if (!out) return;
  const show = () => {
    if (!out.isConnected) {
      window.removeEventListener('hashchange', show);
      return;
    }
    out.textContent = location.hash || 'none';
  };
  window.addEventListener('hashchange', show);
};

const showHash = (e: Event) => {
  const out = (e.currentTarget as HTMLElement).querySelector('[data-hash]');
  if (out) out.textContent = location.hash || 'none';
};

const findInPagePlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const contents = canvasElement.querySelectorAll<HTMLElement>('[data-part="content"]');
  await waitFor(() => expect(contents[2]).toHaveAttribute('hidden', 'until-found'));
  // What the browser does on a find-in-page match: drop `hidden`, then fire beforematch.
  contents[2].removeAttribute('hidden');
  contents[2].dispatchEvent(new Event('beforematch', { bubbles: true }));
  const triggers = canvasElement.querySelectorAll<HTMLElement>('[data-part="trigger"]');
  await waitFor(() => expect(triggers[2]).toHaveAttribute('aria-expanded', 'true'));
  await userEvent.click(triggers[1]);
  await waitFor(() => expect(location.hash).toBe('#returns'));
  expect(canvasElement.querySelector('[data-hash]')).toHaveTextContent('#returns');
  history.replaceState(history.state, '', location.pathname + location.search);
};

export const TailwindFindInPage: Story = {
  name: 'Tailwind — Find in page and deep links',
  parameters: { tailwind: true },
  args: {
    multiple: true,
    hiddenUntilFound: true,
    syncHash: true,
    outerClass: 'w-full max-w-lg border-t border-line',
  },
  render: (args) => html`
    <div class="max-w-lg" @emptyTortillaAccordionChange=${showHash}>
      <p class="mb-3 text-sm text-fg-muted">
        Press Ctrl+F (⌘F) and search for “serial number”: the closed Warranty section opens on the
        match. The section you open is written to the URL fragment.
      </p>
      <p
        class="mb-3 text-sm text-fg-muted [&_code]:font-mono [&_code]:text-[13px] [&_code]:leading-none"
      >
        ${hashLine()}
      </p>
      ${renderAccordionRoot(
        args,
        html`
          ${FIND_ITEMS.map(
            (item) => html`
              <empty-tortilla-accordion-item
                value=${item.value}
                outer-class="border-b border-line"
                trigger-class="flex w-full items-center justify-between gap-4 rounded-sm py-4 text-start text-base font-semibold text-fg hover:text-accent-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                trigger-icon-class="flex shrink-0 motion-safe:transition-transform motion-safe:duration-200 data-[state=open]:rotate-180 [&>*]:flex"
                content-class="text-sm text-fg-muted"
              >
                <span slot="trigger">${item.trigger}</span>
                <empty-tortilla-icon
                  slot="trigger-icon"
                  icon="lucide:chevron-down"
                ></empty-tortilla-icon>
                <p slot="content" class="m-0 pb-4">${item.content}</p>
              </empty-tortilla-accordion-item>
            `,
          )}
        `,
      )}
    </div>
  `,
  play: inTestRunner(findInPagePlay),
};

export const CSSFindInPage: Story = {
  name: 'CSS — Find in page and deep links',
  parameters: { tailwind: false },
  args: { multiple: true, hiddenUntilFound: true, syncHash: true },
  render: (args) => html`
    <style>
      .css-accordion-find {
        max-width: 512px;
      }
      .css-accordion-find .find-hint {
        margin: 0 0 12px;
        color: var(--demo-fg-muted);
        font-size: 14px;
        line-height: 20px;
      }
      /* The fragment: a monospace face at a set size and line height, so it never grows the
         line (a bare code element would take the browser's smaller default monospace). */
      .css-accordion-find .find-hint code {
        font-family:
          ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New',
          monospace;
        font-size: 13px;
        line-height: 1;
      }
      .css-accordion-find empty-tortilla-accordion-item {
        display: block;
        border-bottom: 1px solid var(--demo-line);
      }
      .css-accordion-find
        empty-tortilla-accordion
        > [data-empty-tortilla-component-name='accordion'] {
        border-top: 1px solid var(--demo-line);
      }
      .css-accordion-find [data-part='trigger'] {
        box-sizing: border-box;
        display: flex;
        width: 100%;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        margin: 0;
        padding: 16px 0;
        border: none;
        border-radius: var(--demo-radius-sm);
        background: none;
        color: var(--demo-fg);
        font: inherit;
        font-size: 16px;
        font-weight: 600;
        line-height: 24px;
        text-align: start;
        cursor: pointer;
      }
      .css-accordion-find [data-part='trigger']:hover {
        color: var(--demo-accent-fg);
      }
      .css-accordion-find [data-part='trigger']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      /* Flex boxes, so the chevron's inline svg sits on the centre line, not a baseline. */
      .css-accordion-find [data-part='trigger-icon'],
      .css-accordion-find [data-part='trigger-icon'] > * {
        display: flex;
      }
      .css-accordion-find [data-part='trigger-icon'] {
        flex-shrink: 0;
      }
      .css-accordion-find [data-part='trigger-icon'][data-state='open'] {
        transform: rotate(180deg);
      }
      @media (prefers-reduced-motion: no-preference) {
        .css-accordion-find [data-part='trigger-icon'] {
          transition: transform 0.2s;
        }
      }
      .css-accordion-find [data-part='content'] {
        color: var(--demo-fg-muted);
        font-size: 14px;
        line-height: 20px;
      }
      .css-accordion-find [data-part='content'] p {
        margin: 0;
        padding-bottom: 16px;
      }
    </style>
    <div class="css-accordion-find" @emptyTortillaAccordionChange=${showHash}>
      <p class="find-hint">
        Press Ctrl+F (⌘F) and search for “serial number”: the closed Warranty section opens on the
        match. The section you open is written to the URL fragment.
      </p>
      <p class="find-hint">${hashLine()}</p>
      ${renderAccordionRoot(
        args,
        html`
          ${FIND_ITEMS.map(
            (item) => html`
              <empty-tortilla-accordion-item value=${item.value}>
                <span slot="trigger">${item.trigger}</span>
                <empty-tortilla-icon
                  slot="trigger-icon"
                  icon="lucide:chevron-down"
                ></empty-tortilla-icon>
                <p slot="content">${item.content}</p>
              </empty-tortilla-accordion-item>
            `,
          )}
        `,
      )}
    </div>
  `,
  play: inTestRunner(findInPagePlay),
};
