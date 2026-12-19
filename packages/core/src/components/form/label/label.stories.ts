import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing } from 'lit';
import { expect, userEvent, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Form/Label',
  component: 'empty-tortilla-label',
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Generic, reusable labeling primitive composed internally by every form/grouping ' +
          'component in this library that needs a label. Renders as a real `<label>` ' +
          '(default), a `<legend>`, or a bare `<span>`, and supports optional `start`/`end` ' +
          'content (an icon, avatar, image, badge, `<kbd>` — anything) plus a customizable ' +
          'required-field indicator.',
      },
    },
  },
  args: {
    as: 'label',
    contentSlotName: 'label',
    required: false,
  },
  argTypes: {
    as: { control: 'select', options: ['label', 'legend', 'span'] },
    contentSlotName: { control: 'select', options: ['label', 'legend', 'default'] },
    label: { control: 'text' },
    for: { control: 'text' },
    labelId: { control: 'text' },
    state: { control: 'text' },
    required: { control: 'boolean' },
    requiredIndicatorText: { control: 'text' },
    requiredText: { control: 'text' },
    outerClass: { control: 'text' },
    startClass: { control: 'text' },
    endClass: { control: 'text' },
    requiredIndicatorClass: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

/** Every prop bound through args so any story's Controls panel works. */
const renderLabel = (args: Record<string, any>) => html`
  <empty-tortilla-label
    .as=${args.as}
    .contentSlotName=${args.contentSlotName}
    .label=${args.label}
    .for=${args.for}
    .labelId=${args.labelId}
    .state=${args.state}
    ?required=${Boolean(args.required)}
    .requiredIndicatorText=${args.requiredIndicatorText}
    .requiredText=${args.requiredText}
    .outerClass=${args.outerClass}
    .startClass=${args.startClass}
    .endClass=${args.endClass}
    .requiredIndicatorClass=${args.requiredIndicatorClass}
  ></empty-tortilla-label>
`;

// ── Default ────────────────────────────────────────────────────────────────

/**
 * Bare by design: a real `<label for>` with its text, inline before a plain native input;
 * clicking the label focuses the input.
 */
export const Default: Story = {
  args: { label: 'Email address', for: 'label-story-email' },
  render: (args) => html`
    ${renderLabel(args)}
    <input id="label-story-email" type="email" placeholder="you@example.com" />
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const label = canvasElement.querySelector('[data-empty-tortilla-component-name="label"]')!;
    expect(label.tagName).toBe('LABEL');
    expect(canvas.getByText('Email address')).toBeInTheDocument();
    const input = canvasElement.querySelector<HTMLInputElement>('#label-story-email')!;
    (label as HTMLElement).click();
    expect(document.activeElement).toBe(input);
  }),
};

// ── With start/end content ────────────────────────────────────────────────
// The differentiator vs. a plain <label>: compose any other component before/after the text.

export const WithStartEndContent: Story = {
  args: { label: 'Verified account', for: 'label-story-verified' },
  render: (args) => html`
    <div style="display:flex;flex-direction:column;gap:4px;font-family:sans-serif;">
      <empty-tortilla-label
        .as=${args.as}
        .contentSlotName=${args.contentSlotName}
        .label=${args.label}
        .for=${args.for}
        .labelId=${args.labelId}
        .state=${args.state}
        ?required=${Boolean(args.required)}
        .requiredIndicatorText=${args.requiredIndicatorText}
        .requiredText=${args.requiredText}
        .outerClass=${args.outerClass}
        .startClass=${args.startClass}
        .endClass=${args.endClass}
        .requiredIndicatorClass=${args.requiredIndicatorClass}
      >
        <empty-tortilla-icon
          slot="start"
          icon="lucide:shield-check"
          size="14"
        ></empty-tortilla-icon>
        <empty-tortilla-badge slot="end" label="New"></empty-tortilla-badge>
      </empty-tortilla-label>
      <input id="label-story-verified" type="text" />
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    expect(
      canvasElement.querySelector('[data-part="start"] empty-tortilla-icon'),
    ).toBeInTheDocument();
    expect(
      canvasElement.querySelector('[data-part="end"] empty-tortilla-badge'),
    ).toBeInTheDocument();
  }),
};

// ── Required ───────────────────────────────────────────────────────────────
// The default "*" indicator, and a fully customized one via requiredIndicatorText.

export const Required: Story = {
  args: { label: 'Password', for: 'label-story-password', required: true },
  render: (args) => html`
    <div style="display:flex;flex-direction:column;gap:4px;font-family:sans-serif;">
      ${renderLabel(args)}
      <input id="label-story-password" type="password" />
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    expect(canvasElement.querySelector('[data-part="required-indicator"]')).toHaveTextContent('*');
  }),
};

export const RequiredCustomIndicator: Story = {
  name: 'Required — custom indicator text',
  args: {
    label: 'Password',
    for: 'label-story-password-2',
    required: true,
    requiredIndicatorText: '(required)',
  },
  render: (args) => html`
    <div style="display:flex;flex-direction:column;gap:4px;font-family:sans-serif;">
      ${renderLabel(args)}
      <input id="label-story-password-2" type="password" />
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    expect(canvasElement.querySelector('[data-part="required-indicator"]')).toHaveTextContent(
      '(required)',
    );
  }),
};

// ── As legend ──────────────────────────────────────────────────────────────
// Composed inside a native <fieldset> for a group of controls — no `for` (legend has none).
// The `<legend>` is rendered inside the label's own host, so it is not the fieldset's child
// and does not name the group by itself: the fieldset points at it with `aria-labelledby`
// (`labelId`), the way `empty-tortilla-fieldset` wires its own legend.

export const AsLegend: Story = {
  args: {
    as: 'legend',
    contentSlotName: 'legend',
    label: 'Shipping address',
    labelId: 'label-story-address-legend',
  },
  render: (args) => html`
    <fieldset style="font-family:sans-serif;" aria-labelledby=${args.labelId ?? nothing}>
      <empty-tortilla-label
        .as=${args.as}
        .contentSlotName=${args.contentSlotName}
        .label=${args.label}
        .for=${args.for}
        .labelId=${args.labelId}
        .state=${args.state}
        ?required=${Boolean(args.required)}
        .requiredIndicatorText=${args.requiredIndicatorText}
        .requiredText=${args.requiredText}
        .outerClass=${args.outerClass}
        .startClass=${args.startClass}
        .endClass=${args.endClass}
        .requiredIndicatorClass=${args.requiredIndicatorClass}
      ></empty-tortilla-label>
      <label for="label-story-street">Street</label>
      <input id="label-story-street" type="text" />
    </fieldset>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const root = canvasElement.querySelector('[data-empty-tortilla-component-name="label"]')!;
    expect(root.tagName).toBe('LEGEND');
  }),
};

// ── As span ────────────────────────────────────────────────────────────────

/**
 * A `<span>` label, for a control that `for` cannot point at: here a custom switch, named by
 * the label through `aria-labelledby`. Click the switch to turn it on and off. Clicking the text
 * does nothing, since only a native `<label>` passes its clicks on.
 */
export const AsSpan: Story = {
  args: { as: 'span', label: 'Notifications', labelId: 'label-story-span-id' },
  render: (args) => html`
    <div style="display:flex;align-items:center;gap:8px;font-family:sans-serif;">
      <empty-tortilla-label
        .as=${args.as}
        .contentSlotName=${args.contentSlotName}
        .label=${args.label}
        .for=${args.for}
        .labelId=${args.labelId}
        .state=${args.state}
        ?required=${Boolean(args.required)}
        .requiredIndicatorText=${args.requiredIndicatorText}
        .requiredText=${args.requiredText}
        .outerClass=${args.outerClass}
        .startClass=${args.startClass}
        .endClass=${args.endClass}
        .requiredIndicatorClass=${args.requiredIndicatorClass}
      ></empty-tortilla-label>
      <style>
        .label-span-switch {
          all: unset;
          position: relative;
          width: 44px;
          height: 24px;
          border-radius: 9999px;
          background: var(--demo-line-strong);
          cursor: pointer;
        }
        .label-span-switch::after {
          content: '';
          position: absolute;
          inset-block-start: 2px;
          inset-inline-start: 2px;
          width: 20px;
          height: 20px;
          border-radius: 9999px;
          background: var(--demo-surface);
        }
        .label-span-switch[aria-checked='true'] {
          background: var(--demo-accent);
        }
        .label-span-switch[aria-checked='true']::after {
          inset-inline-start: 22px;
        }
        .label-span-switch:focus-visible {
          outline: 2px solid var(--demo-ring);
          outline-offset: 2px;
        }
      </style>
      <button
        type="button"
        class="label-span-switch"
        role="switch"
        aria-checked="false"
        aria-labelledby="label-story-span-id"
        @click=${(e: Event) => {
          const button = e.currentTarget as HTMLElement;
          button.setAttribute(
            'aria-checked',
            String(button.getAttribute('aria-checked') !== 'true'),
          );
        }}
      ></button>
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const root = canvasElement.querySelector('[data-empty-tortilla-component-name="label"]')!;
    expect(root.tagName).toBe('SPAN');
    expect(root).toHaveAttribute('id', 'label-story-span-id');
    const toggle = within(canvasElement).getByRole('switch', { name: 'Notifications' });
    await userEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-checked', 'true');
  }),
};

// ── Tailwind styled ────────────────────────────────────────────────────────

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    label: 'Email address',
    for: 'label-story-tw-email',
    required: true,
    outerClass: 'text-sm font-medium text-fg flex items-center gap-1',
    requiredIndicatorClass: 'text-danger-fg',
  },
  render: (args) => html`
    <div class="flex flex-col gap-1.5 w-64 max-w-full">
      ${renderLabel(args)}
      <input
        id="label-story-tw-email"
        type="email"
        class="h-9 rounded-md border border-line-strong bg-surface px-3 text-sm text-fg placeholder:text-fg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      />
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Email address')).toBeInTheDocument();
  }),
};

// ── CSS styled ─────────────────────────────────────────────────────────────

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  args: { label: 'Email address', for: 'label-story-css-email', required: true },
  render: (args) => html`
    <style>
      .css-label-demo {
        display: flex;
        flex-direction: column;
        gap: 6px;
        width: 256px;
        max-inline-size: 100%;
      }
      .css-label-demo [data-empty-tortilla-component-name='label'] {
        display: flex;
        align-items: center;
        gap: 4px;
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        color: var(--demo-fg);
      }
      .css-label-demo [data-part='required-indicator'] {
        color: var(--demo-danger-fg);
      }
      /* A fixed height, no vertical padding: the browser centres the text in it. */
      .css-label-demo input {
        box-sizing: border-box;
        height: 36px;
        margin: 0;
        padding: 0 12px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
        color: var(--demo-fg);
        font: inherit;
        font-size: 14px;
        line-height: 20px;
      }
      .css-label-demo input::placeholder {
        color: var(--demo-fg-subtle);
      }
      .css-label-demo input:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
    </style>
    <div class="css-label-demo">
      ${renderLabel(args)}
      <input id="label-story-css-email" type="email" />
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Email address')).toBeInTheDocument();
  }),
};

// ── Big variations: legend, span, start/end content ───────────────────────
// Each `as` value changes what the label is (a fieldset caption, a plain text node named by
// aria-labelledby), and start/end content changes its layout — so each gets its own pair.

/** The same render as renderLabel, with children for the start/end slots. */
const renderLabelWith = (args: Record<string, any>, slot: ReturnType<typeof html>) => html`
  <empty-tortilla-label
    .as=${args.as}
    .contentSlotName=${args.contentSlotName}
    .label=${args.label}
    .for=${args.for}
    .labelId=${args.labelId}
    .state=${args.state}
    ?required=${Boolean(args.required)}
    .requiredIndicatorText=${args.requiredIndicatorText}
    .requiredText=${args.requiredText}
    .outerClass=${args.outerClass}
    .startClass=${args.startClass}
    .endClass=${args.endClass}
    .requiredIndicatorClass=${args.requiredIndicatorClass}
    >${slot}</empty-tortilla-label
  >
`;

const DELIVERY = [
  { value: 'standard', label: 'Standard', hint: 'Free' },
  { value: 'express', label: 'Express', hint: 'Next day' },
  { value: 'pickup', label: 'Pick up in store', hint: 'Today' },
];

const playLegend = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const root = canvasElement.querySelector('[data-empty-tortilla-component-name="label"]')!;
  expect(root.tagName).toBe('LEGEND');
  // The fieldset is named by the legend it points at (`aria-labelledby` → `labelId`), so the
  // radios' group takes its name.
  expect(within(canvasElement).getByRole('group', { name: /Delivery/ })).toBeInTheDocument();
};

export const TailwindLegend: Story = {
  name: 'Tailwind — As legend (fieldset)',
  parameters: { tailwind: true },
  args: {
    as: 'legend',
    contentSlotName: 'legend',
    label: 'Delivery',
    labelId: 'label-tw-delivery-legend',
    required: true,
    outerClass: 'flex items-center gap-1 px-1 text-sm font-semibold text-fg',
    requiredIndicatorClass: 'text-danger-fg',
  },
  render: (args) => html`
    <fieldset
      aria-labelledby=${args.labelId ?? nothing}
      class="m-0 w-72 min-w-0 max-w-full rounded-lg border border-line bg-surface px-3 pb-3 pt-1"
    >
      ${renderLabel(args)}
      <div class="mt-1 flex flex-col gap-1">
        ${DELIVERY.map(
          (o, i) => html`
            <label
              class="flex min-h-9 cursor-pointer items-center gap-3 rounded-md px-2 text-sm text-fg hover:bg-muted has-[:checked]:font-medium"
            >
              <input
                type="radio"
                name="label-tw-delivery"
                value=${o.value}
                ?checked=${i === 0}
                class="m-0 size-4 accent-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              />
              ${o.label}
              <span class="ms-auto text-fg-subtle">${o.hint}</span>
            </label>
          `,
        )}
      </div>
    </fieldset>
  `,
  play: inTestRunner(playLegend),
};

export const CSSLegend: Story = {
  name: 'CSS — As legend (fieldset)',
  parameters: { tailwind: false },
  args: {
    as: 'legend',
    contentSlotName: 'legend',
    label: 'Delivery',
    labelId: 'label-css-delivery-legend',
    required: true,
  },
  render: (args) => html`
    <style>
      .css-label-legend {
        box-sizing: border-box;
        width: 288px;
        max-inline-size: 100%;
        min-inline-size: 0;
        margin: 0;
        padding: 4px 12px 12px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
      }
      .css-label-legend [data-empty-tortilla-component-name='label'] {
        display: flex;
        align-items: center;
        gap: 4px;
        padding: 0 4px;
        font-size: 14px;
        line-height: 20px;
        font-weight: 600;
        color: var(--demo-fg);
      }
      .css-label-legend [data-part='required-indicator'] {
        color: var(--demo-danger-fg);
      }
      .css-label-legend .options {
        display: flex;
        flex-direction: column;
        gap: 4px;
        margin-top: 4px;
      }
      .css-label-legend .option {
        display: flex;
        align-items: center;
        gap: 12px;
        min-height: 36px;
        padding: 0 8px;
        border-radius: var(--demo-radius);
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg);
        cursor: pointer;
      }
      .css-label-legend .option:hover {
        background: var(--demo-muted);
      }
      .css-label-legend .option:has(:checked) {
        font-weight: 500;
      }
      .css-label-legend input {
        width: 16px;
        height: 16px;
        margin: 0;
        accent-color: var(--demo-accent);
      }
      .css-label-legend input:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .css-label-legend .hint {
        margin-inline-start: auto;
        color: var(--demo-fg-subtle);
      }
    </style>
    <fieldset class="css-label-legend" aria-labelledby=${args.labelId ?? nothing}>
      ${renderLabel(args)}
      <div class="options">
        ${DELIVERY.map(
          (o, i) => html`
            <label class="option">
              <input type="radio" name="label-css-delivery" value=${o.value} ?checked=${i === 0} />
              ${o.label}
              <span class="hint">${o.hint}</span>
            </label>
          `,
        )}
      </div>
    </fieldset>
  `,
  play: inTestRunner(playLegend),
};

/** A custom switch is a button, which a label's for cannot name: it points at the span instead. */
const toggleSwitch = (e: Event) => {
  const button = e.currentTarget as HTMLElement;
  button.setAttribute('aria-checked', String(button.getAttribute('aria-checked') !== 'true'));
};

const playSpan = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const root = canvasElement.querySelector('[data-empty-tortilla-component-name="label"]')!;
  expect(root.tagName).toBe('SPAN');
  expect(
    within(canvasElement).getByRole('switch', { name: 'Reply notifications' }),
  ).toBeInTheDocument();
};

export const TailwindSpan: Story = {
  name: 'Tailwind — As span (custom switch)',
  parameters: { tailwind: true },
  args: {
    as: 'span',
    label: 'Reply notifications',
    labelId: 'label-tw-span-id',
    outerClass: 'text-sm font-medium text-fg',
  },
  render: (args) => html`
    <div
      class="flex w-80 max-w-full items-center justify-between gap-4 rounded-lg border border-line bg-surface p-4"
    >
      <div class="flex min-w-0 flex-col gap-0.5">
        ${renderLabel(args)}
        <span id="label-tw-span-desc" class="text-sm text-fg-subtle"
          >Email me when someone answers my comment</span
        >
      </div>
      <button
        type="button"
        role="switch"
        aria-checked="true"
        aria-labelledby=${args.labelId ?? 'label-tw-span-id'}
        aria-describedby="label-tw-span-desc"
        class="group inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full bg-line-strong p-0 aria-checked:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        @click=${toggleSwitch}
      >
        <span
          class="ms-0.5 size-5 rounded-full bg-surface shadow-sm group-aria-checked:ms-[22px] motion-safe:transition-[margin]"
        ></span>
      </button>
    </div>
  `,
  play: inTestRunner(playSpan),
};

export const CSSSpan: Story = {
  name: 'CSS — As span (custom switch)',
  parameters: { tailwind: false },
  args: { as: 'span', label: 'Reply notifications', labelId: 'label-css-span-id' },
  render: (args) => html`
    <style>
      .css-label-span {
        box-sizing: border-box;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        width: 320px;
        max-inline-size: 100%;
        padding: 16px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        font-size: 14px;
        line-height: 20px;
      }
      .css-label-span .text {
        display: flex;
        flex-direction: column;
        gap: 2px;
        min-width: 0;
      }
      .css-label-span [data-empty-tortilla-component-name='label'] {
        font-weight: 500;
        color: var(--demo-fg);
      }
      .css-label-span .desc {
        color: var(--demo-fg-subtle);
      }
      .css-label-span button {
        display: inline-flex;
        align-items: center;
        flex-shrink: 0;
        box-sizing: border-box;
        width: 44px;
        height: 24px;
        margin: 0;
        padding: 0;
        border: 0;
        border-radius: 9999px;
        background: var(--demo-line-strong);
        cursor: pointer;
      }
      .css-label-span button[aria-checked='true'] {
        background: var(--demo-accent);
      }
      .css-label-span button:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .css-label-span .thumb {
        width: 20px;
        height: 20px;
        margin-inline-start: 2px;
        border-radius: 9999px;
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-sm);
      }
      .css-label-span button[aria-checked='true'] .thumb {
        margin-inline-start: 22px;
      }
      @media (prefers-reduced-motion: no-preference) {
        .css-label-span .thumb {
          transition: margin 150ms ease;
        }
      }
    </style>
    <div class="css-label-span">
      <div class="text">
        ${renderLabel(args)}
        <span id="label-css-span-desc" class="desc">Email me when someone answers my comment</span>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked="true"
        aria-labelledby=${args.labelId ?? 'label-css-span-id'}
        aria-describedby="label-css-span-desc"
        @click=${toggleSwitch}
      >
        <span class="thumb"></span>
      </button>
    </div>
  `,
  play: inTestRunner(playSpan),
};

const playStartEnd = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  expect(canvasElement.querySelector('[data-part="start"] empty-tortilla-icon')).not.toBeNull();
  expect(canvasElement.querySelector('[data-part="end"] empty-tortilla-badge')).not.toBeNull();
};

export const TailwindStartEnd: Story = {
  name: 'Tailwind — With start/end content',
  parameters: { tailwind: true },
  args: {
    label: 'Recovery email',
    for: 'label-tw-recovery',
    outerClass: 'flex flex-wrap items-center gap-1.5 text-sm font-medium text-fg',
    startClass: 'inline-flex text-fg-muted empty:hidden',
    endClass: 'inline-flex empty:hidden',
  },
  render: (args) => html`
    <div class="flex w-72 max-w-full flex-col gap-1.5">
      ${renderLabelWith(
        args,
        html`<empty-tortilla-icon slot="start" icon="lucide:mail" size="16"></empty-tortilla-icon
          ><empty-tortilla-badge
            slot="end"
            label="Recommended"
            outer-class="rounded-full bg-accent-soft px-2 py-0.5 text-xs font-medium text-accent-fg"
          ></empty-tortilla-badge>`,
      )}
      <input
        id="label-tw-recovery"
        type="email"
        autocomplete="email"
        placeholder="you@example.com"
        aria-describedby="label-tw-recovery-help"
        class="h-9 rounded-md border border-line-strong bg-surface px-3 text-sm text-fg placeholder:text-fg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      />
      <span id="label-tw-recovery-help" class="text-xs text-fg-subtle"
        >Only used to get you back into your account.</span
      >
    </div>
  `,
  play: inTestRunner(playStartEnd),
};

export const CSSStartEnd: Story = {
  name: 'CSS — With start/end content',
  parameters: { tailwind: false },
  args: { label: 'Recovery email', for: 'label-css-recovery' },
  render: (args) => html`
    <style>
      .css-label-startend {
        display: flex;
        flex-direction: column;
        gap: 6px;
        width: 288px;
        max-inline-size: 100%;
      }
      .css-label-startend [data-empty-tortilla-component-name='label'] {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        color: var(--demo-fg);
      }
      .css-label-startend [data-part='start'],
      .css-label-startend [data-part='end'] {
        display: inline-flex;
      }
      .css-label-startend [data-part='start']:empty,
      .css-label-startend [data-part='end']:empty {
        display: none;
      }
      .css-label-startend [data-part='start'] {
        color: var(--demo-fg-muted);
      }
      /* An inline svg sits on the text baseline and grows the row; a block one does not. */
      .css-label-startend [data-part='start'] svg {
        display: block;
      }
      .css-label-startend [data-empty-tortilla-component-name='badge'] {
        padding: 2px 8px;
        border-radius: 9999px;
        background: var(--demo-accent-soft);
        color: var(--demo-accent-fg);
        font-size: 12px;
        line-height: 16px;
        font-weight: 500;
      }
      /* A fixed height, no vertical padding: the browser centres the text in it. */
      .css-label-startend input {
        box-sizing: border-box;
        height: 36px;
        margin: 0;
        padding: 0 12px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
        color: var(--demo-fg);
        font: inherit;
        font-size: 14px;
        line-height: 20px;
      }
      .css-label-startend input::placeholder {
        color: var(--demo-fg-subtle);
      }
      .css-label-startend input:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .css-label-startend .help {
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
    </style>
    <div class="css-label-startend">
      ${renderLabelWith(
        args,
        html`<empty-tortilla-icon slot="start" icon="lucide:mail" size="16"></empty-tortilla-icon
          ><empty-tortilla-badge slot="end" label="Recommended"></empty-tortilla-badge>`,
      )}
      <input
        id="label-css-recovery"
        type="email"
        autocomplete="email"
        placeholder="you@example.com"
        aria-describedby="label-css-recovery-help"
      />
      <span id="label-css-recovery-help" class="help"
        >Only used to get you back into your account.</span
      >
    </div>
  `,
  play: inTestRunner(playStartEnd),
};
