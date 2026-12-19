import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, userEvent, waitFor } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

// The item on its own panel: the first item of a two-item accordion is bound to args, the
// second is fixed context. The styled pairs reuse the look of the accordion's own pairs.
const meta: Meta = {
  title: 'Interactive/AccordionItem',
  component: 'empty-tortilla-accordion-item',
  tags: ['autodocs'],
  args: {
    value: 'item-1',
    triggerText: 'What is Empty Tortilla?',
    disabled: false,
  },
  argTypes: {
    value: { control: 'text' },
    triggerText: { control: 'text' },
    disabled: { control: 'boolean' },
    open: { control: 'boolean' },
    disableAnimations: { control: 'boolean' },
    // Mutable (the parent accordion writes it when its own is set), so not seeded.
    hiddenUntilFound: { control: 'boolean' },
    // Mutable (the parent accordion writes it when its own is set), so not seeded.
    headingLevel: { control: { type: 'number', min: 0, max: 6, step: 1 } },
    outerClass: { control: 'text' },
    headingClass: { control: 'text' },
    triggerClass: { control: 'text' },
    triggerIconClass: { control: 'text' },
    contentClass: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

/** The args-bound item; `slot` is its trigger / icon / content children. */
const renderItem = (args: Record<string, any>, slot: ReturnType<typeof html>) => html`
  <empty-tortilla-accordion-item
    .value=${args.value}
    .triggerText=${args.triggerText}
    .disabled=${args.disabled}
    ?open=${args.open}
    .disableAnimations=${args.disableAnimations}
    .hiddenUntilFound=${args.hiddenUntilFound}
    .outerClass=${args.outerClass}
    .headingLevel=${args.headingLevel}
    .headingClass=${args.headingClass}
    .triggerClass=${args.triggerClass}
    .triggerIconClass=${args.triggerIconClass}
    .contentClass=${args.contentClass}
    >${slot}</empty-tortilla-accordion-item
  >
`;

/**
 * Bare by design: two items, each a native trigger button over its content, in the browser's own
 * look. The first item is bound to the controls; a closed item's content is hidden.
 */
export const Default: Story = {
  render: (args) => html`
    <empty-tortilla-accordion>
      ${renderItem(
        args,
        html`<span slot="content">Empty Tortilla is a headless web component library.</span>`,
      )}
      <empty-tortilla-accordion-item value="item-2" trigger-text="Is it framework-agnostic?">
        <span slot="content"
          >Yes — it works with React, Vue, Angular, Svelte and vanilla HTML.</span
        >
      </empty-tortilla-accordion-item>
    </empty-tortilla-accordion>
  `,
  play: inTestRunner(async ({ canvasElement, args }) => {
    const item = canvasElement.querySelector('empty-tortilla-accordion-item')!;
    const trigger = item.querySelector<HTMLElement>('[data-part="trigger"]')!;
    expect(trigger).toHaveTextContent(args.triggerText);
    await userEvent.click(trigger);
    await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'true'));
  }),
};

// ── Styled ─────────────────────────────────────────────────────────────────
// The accordion's own "Styled" look: a bordered card, rows split by a line, a chevron that
// turns when the row opens. The first item is the args-bound one; the label comes from
// `triggerText`, the fallback for an item with no trigger slot.

const TW_ITEM = {
  outerClass: 'bg-surface',
  triggerClass:
    'flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3 text-start text-sm font-medium text-fg enabled:hover:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50',
  triggerIconClass:
    'ms-auto flex shrink-0 motion-safe:transition-transform motion-safe:duration-200 data-[state=open]:rotate-180 [&>*]:flex',
  contentClass: 'px-4 py-3 text-sm text-fg-muted data-[state=closed]:hidden',
};

const TW_ROOT =
  'w-full max-w-lg divide-y divide-line overflow-hidden rounded-lg border border-line *:block';

const chevron = html`<empty-tortilla-icon
  slot="trigger-icon"
  icon="lucide:chevron-down"
></empty-tortilla-icon>`;

const openPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const trigger = canvasElement.querySelector<HTMLElement>('[data-part="trigger"]')!;
  await userEvent.click(trigger);
  await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'true'));
};

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: { ...TW_ITEM },
  render: (args) => html`
    <empty-tortilla-accordion outer-class=${TW_ROOT}>
      ${renderItem(
        args,
        html`${chevron}<span slot="content"
            >Empty Tortilla is a headless web component library.</span
          >`,
      )}
      <empty-tortilla-accordion-item
        value="item-2"
        trigger-text="Is it framework-agnostic?"
        outer-class=${TW_ITEM.outerClass}
        trigger-class=${TW_ITEM.triggerClass}
        trigger-icon-class=${TW_ITEM.triggerIconClass}
        content-class=${TW_ITEM.contentClass}
      >
        ${chevron}
        <span slot="content"
          >Yes — it works with React, Vue, Angular, Svelte and vanilla HTML.</span
        >
      </empty-tortilla-accordion-item>
    </empty-tortilla-accordion>
  `,
  play: inTestRunner(openPlay),
};

/** The CSS twin of the Styled look; scoped to its wrapper, keyed off data-part / data-state. */
const ITEM_CSS = (scope: string) => html`
  <style>
    .${scope} [data-empty-tortilla-component-name='accordion'] {
      box-sizing: border-box;
      width: 100%;
      max-width: 512px;
      overflow: hidden;
      border: 1px solid var(--demo-line);
      border-radius: var(--demo-radius-lg);
    }
    .${scope} empty-tortilla-accordion-item {
      display: block;
    }
    .${scope} empty-tortilla-accordion-item + empty-tortilla-accordion-item {
      border-top: 1px solid var(--demo-line);
    }
    .${scope} [data-empty-tortilla-component-name='collapsible'] {
      background: var(--demo-surface);
    }
    .${scope} [data-part='trigger'] {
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
    .${scope} [data-part='trigger']:hover:not(:disabled) {
      background: var(--demo-muted);
    }
    /* Inset: the root clips its children to the rounded corners. */
    .${scope} [data-part='trigger']:focus-visible {
      outline: 2px solid var(--demo-ring);
      outline-offset: -2px;
    }
    .${scope} [data-part='trigger']:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }
    /* Flex boxes, so the chevron's inline svg sits on the centre line, not a baseline. */
    .${scope} [data-part='trigger-icon'],
    .${scope} [data-part='trigger-icon'] > * {
      display: flex;
    }
    .${scope} [data-part='trigger-icon'] {
      flex-shrink: 0;
      margin-inline-start: auto;
    }
    .${scope} [data-part='trigger-icon'][data-state='open'] {
      transform: rotate(180deg);
    }
    @media (prefers-reduced-motion: no-preference) {
      .${scope} [data-part='trigger-icon'] {
        transition: transform 0.2s;
      }
    }
    .${scope} [data-part='content'] {
      padding: 12px 16px;
      color: var(--demo-fg-muted);
      font-size: 14px;
      line-height: 20px;
    }
    .${scope} [data-part='content'][data-state='closed'] {
      display: none;
    }
  </style>
`;

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  render: (args) => html`
    ${ITEM_CSS('css-accordion-item-demo')}
    <div class="css-accordion-item-demo">
      <empty-tortilla-accordion>
        ${renderItem(
          args,
          html`${chevron}<span slot="content"
              >Empty Tortilla is a headless web component library.</span
            >`,
        )}
        <empty-tortilla-accordion-item value="item-2" trigger-text="Is it framework-agnostic?">
          ${chevron}
          <span slot="content"
            >Yes — it works with React, Vue, Angular, Svelte and vanilla HTML.</span
          >
        </empty-tortilla-accordion-item>
      </empty-tortilla-accordion>
    </div>
  `,
  play: inTestRunner(openPlay),
};

// ── Custom trigger (trigger slot) ──────────────────────────────────────────
// A checkout summary: each row's trigger is the `trigger` slot — a title and the current
// answer under it — instead of the plain `triggerText` line, so a reader sees what is filled
// in without opening the row. The slot replaces `triggerText`, so that control is off here.

const CHECKOUT_ITEMS = [
  {
    value: 'shipping',
    title: 'Shipping address',
    summary: '12 Harbour Street, Leith',
    content: 'Deliveries go to this address. Change it before 2 pm to ship today.',
  },
  {
    value: 'payment',
    title: 'Payment',
    summary: 'Card ending 4242',
    content: 'You are charged when the order ships, not when you place it.',
  },
];

const SLOT_ARG_TYPES: Meta['argTypes'] = {
  triggerText: {
    control: false,
    description: 'Replaced by the trigger slot in this story; see "Styled" for the fallback.',
  },
};

export const TailwindCustomTrigger: Story = {
  name: 'Tailwind — Custom trigger',
  parameters: { tailwind: true },
  args: { ...TW_ITEM, value: 'shipping' },
  argTypes: SLOT_ARG_TYPES,
  render: (args) => {
    const [first, second] = CHECKOUT_ITEMS;
    const trigger = (item: (typeof CHECKOUT_ITEMS)[number]) => html`
      <span slot="trigger" class="flex min-w-0 flex-col gap-0.5">
        <span class="font-semibold text-fg">${item.title}</span>
        <span class="text-sm font-normal text-fg-muted">${item.summary}</span>
      </span>
    `;
    return html`
      <empty-tortilla-accordion outer-class=${TW_ROOT}>
        ${renderItem(
          args,
          html`${trigger(first)}${chevron}<span slot="content">${first.content}</span>`,
        )}
        <empty-tortilla-accordion-item
          value=${second.value}
          outer-class=${TW_ITEM.outerClass}
          trigger-class=${TW_ITEM.triggerClass}
          trigger-icon-class=${TW_ITEM.triggerIconClass}
          content-class=${TW_ITEM.contentClass}
        >
          ${trigger(second)}${chevron}
          <span slot="content">${second.content}</span>
        </empty-tortilla-accordion-item>
      </empty-tortilla-accordion>
    `;
  },
  play: inTestRunner(async ({ canvasElement }) => {
    const trigger = canvasElement.querySelector<HTMLElement>('[data-part="trigger"]')!;
    expect(trigger).toHaveTextContent('Shipping address');
    expect(trigger).toHaveTextContent('12 Harbour Street, Leith');
    await openPlay({ canvasElement });
  }),
};

export const CSSCustomTrigger: Story = {
  name: 'CSS — Custom trigger',
  parameters: { tailwind: false },
  args: { value: 'shipping' },
  argTypes: SLOT_ARG_TYPES,
  render: (args) => {
    const [first, second] = CHECKOUT_ITEMS;
    const trigger = (item: (typeof CHECKOUT_ITEMS)[number]) => html`
      <span slot="trigger" class="checkout-trigger">
        <span class="checkout-title">${item.title}</span>
        <span class="checkout-summary">${item.summary}</span>
      </span>
    `;
    return html`
      ${ITEM_CSS('css-accordion-item-checkout')}
      <style>
        .css-accordion-item-checkout .checkout-trigger {
          display: flex;
          min-width: 0;
          flex-direction: column;
          gap: 2px;
        }
        .css-accordion-item-checkout .checkout-title {
          color: var(--demo-fg);
          font-weight: 600;
        }
        .css-accordion-item-checkout .checkout-summary {
          color: var(--demo-fg-muted);
          font-weight: 400;
        }
      </style>
      <div class="css-accordion-item-checkout">
        <empty-tortilla-accordion>
          ${renderItem(
            args,
            html`${trigger(first)}${chevron}<span slot="content">${first.content}</span>`,
          )}
          <empty-tortilla-accordion-item value=${second.value}>
            ${trigger(second)}${chevron}
            <span slot="content">${second.content}</span>
          </empty-tortilla-accordion-item>
        </empty-tortilla-accordion>
      </div>
    `;
  },
  play: inTestRunner(async ({ canvasElement }) => {
    const trigger = canvasElement.querySelector<HTMLElement>('[data-part="trigger"]')!;
    expect(trigger).toHaveTextContent('Shipping address');
    await openPlay({ canvasElement });
  }),
};
