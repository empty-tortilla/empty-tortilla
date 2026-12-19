import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Form/Switch',
  component: 'empty-tortilla-switch',
  tags: ['autodocs'],
  args: {
    disabled: false,
    label: 'Dark mode',
    readonly: false,
    required: false,
    requiredMessage: 'Turn this on to continue',
    onEmptyTortillaSwitchChange: fn(),
  },
  argTypes: {
    label: { control: 'text' },
    checked: { control: 'boolean' },
    disabled: { control: 'boolean' },
    readonly: { control: 'boolean' },
    defaultChecked: { control: 'boolean' },
    ariaLabel: { control: 'text' },
    ariaLabelledby: { control: 'text' },
    required: { control: 'boolean' },
    requiredMessage: { control: 'text' },
    name: { control: 'text' },
    value: { control: 'text' },
    inputId: { control: 'text' },
    outerClass: { control: 'text' },
    trackClass: { control: 'text' },
    thumbClass: { control: 'text' },
    labelClass: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

// ── Default (unstyled) ─────────────────────────────────────────────────────

/**
 * Bare by design: the label and a `role="switch"` button with nothing drawn in it, so only the
 * label shows; clicking the label toggles it. The track and thumb are the stylesheet's.
 */
export const Default: Story = {
  args: { label: 'Dark mode' },
  render: (args) => html`
    <empty-tortilla-switch
      .label=${args.label ?? 'Dark mode'}
      ?checked=${Boolean(args.checked)}
      ?disabled=${Boolean(args.disabled)}
      ?readonly=${Boolean(args.readonly)}
      .defaultChecked=${args.defaultChecked}
      .ariaLabel=${args.ariaLabel}
      .ariaLabelledby=${args.ariaLabelledby}
      ?required=${Boolean(args.required)}
      .requiredMessage=${args.requiredMessage ?? 'Turn this on to continue'}
      .name=${args.name}
      .value=${args.value}
      .inputId=${args.inputId}
      .outerClass=${args.outerClass}
      .trackClass=${args.trackClass}
      .thumbClass=${args.thumbClass}
      .labelClass=${args.labelClass}
      @emptyTortillaSwitchChange="${args.onEmptyTortillaSwitchChange}"
    ></empty-tortilla-switch>
  `,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('switch'));
    expect(args.onEmptyTortillaSwitchChange).toHaveBeenCalledOnce();
  }),
};

// ── Checked ────────────────────────────────────────────────────────────────

/** On from the start, through `checked`. */
export const Checked: Story = {
  parameters: { stateMarks: true },
  args: { label: 'Notifications', checked: true },
  render: (args) => html`
    <empty-tortilla-switch
      .label=${args.label ?? 'Notifications'}
      ?checked=${args.checked ?? true}
      ?disabled=${Boolean(args.disabled)}
      ?readonly=${Boolean(args.readonly)}
      .defaultChecked=${args.defaultChecked}
      .ariaLabel=${args.ariaLabel}
      .ariaLabelledby=${args.ariaLabelledby}
      ?required=${Boolean(args.required)}
      .requiredMessage=${args.requiredMessage ?? 'Turn this on to continue'}
      .name=${args.name}
      .value=${args.value}
      .inputId=${args.inputId}
      .outerClass=${args.outerClass}
      .trackClass=${args.trackClass}
      .thumbClass=${args.thumbClass}
      .labelClass=${args.labelClass}
      @emptyTortillaSwitchChange="${args.onEmptyTortillaSwitchChange}"
    ></empty-tortilla-switch>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('switch')).toHaveAttribute('aria-checked', 'true');
  }),
};

// ── Disabled ───────────────────────────────────────────────────────────────

export const Disabled: Story = {
  args: { label: 'Airplane mode', disabled: true },
  render: (args) => html`
    <empty-tortilla-switch
      .label=${args.label ?? 'Airplane mode'}
      ?checked=${Boolean(args.checked)}
      ?disabled=${args.disabled ?? true}
      ?readonly=${Boolean(args.readonly)}
      .defaultChecked=${args.defaultChecked}
      .ariaLabel=${args.ariaLabel}
      .ariaLabelledby=${args.ariaLabelledby}
      ?required=${Boolean(args.required)}
      .requiredMessage=${args.requiredMessage ?? 'Turn this on to continue'}
      .name=${args.name}
      .value=${args.value}
      .inputId=${args.inputId}
      .outerClass=${args.outerClass}
      .trackClass=${args.trackClass}
      .thumbClass=${args.thumbClass}
      .labelClass=${args.labelClass}
      @emptyTortillaSwitchChange="${args.onEmptyTortillaSwitchChange}"
    ></empty-tortilla-switch>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('switch')).toBeDisabled();
  }),
};

/** Read-only, not disabled: the switch stays focusable and announces "on", but clicking does not turn it off. */
export const Readonly: Story = {
  parameters: { stateMarks: true },
  args: { label: 'Airplane mode', readonly: true, checked: true },
  render: (args) => html`
    <empty-tortilla-switch
      .label=${args.label ?? 'Airplane mode'}
      ?checked=${Boolean(args.checked)}
      ?disabled=${Boolean(args.disabled)}
      ?readonly=${args.readonly ?? true}
      .defaultChecked=${args.defaultChecked}
      .ariaLabel=${args.ariaLabel}
      .ariaLabelledby=${args.ariaLabelledby}
      ?required=${Boolean(args.required)}
      .requiredMessage=${args.requiredMessage ?? 'Turn this on to continue'}
      .name=${args.name}
      .value=${args.value}
      .inputId=${args.inputId}
      .outerClass=${args.outerClass}
      .trackClass=${args.trackClass}
      .thumbClass=${args.thumbClass}
      .labelClass=${args.labelClass}
      @emptyTortillaSwitchChange="${args.onEmptyTortillaSwitchChange}"
    ></empty-tortilla-switch>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const host = canvasElement.querySelector('empty-tortilla-switch')!;
    // Read-only is not disabled: the value is locked, the control is not switched off.
    expect(host).toHaveAttribute('readonly');
    expect(
      canvasElement.querySelectorAll('input[disabled], select[disabled], button[disabled]'),
    ).toHaveLength(0);
  }),
};

// ── Tailwind styled ────────────────────────────────────────────────────────

/**
 * The track: a 36×20 pill whose 2px padding holds a 16px thumb. A flex box, not an inline one,
 * so the toggle host around it is exactly the track's height and the track centres on the
 * label's line. Checked reads the button's own `aria-checked`, so a disabled switch keeps it.
 */
const TW_TRACK =
  'flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full bg-line-strong p-0.5 motion-safe:transition-colors [&[aria-checked=true]]:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50';
const TW_THUMB =
  'block size-4 rounded-full bg-surface shadow-sm motion-safe:transition-[margin] [[aria-checked=true]_&]:ms-4';
const TW_LABEL = 'text-sm font-medium text-fg data-[state=disabled]:text-fg-disabled';
const TW_OUTER = 'flex items-center gap-2';

/**
 * Off, on and disabled. The first switch is bound to Controls; the other two are fixed context
 * with the same classes.
 */
export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    label: 'Dark mode',
    labelClass: TW_LABEL,
    trackClass: TW_TRACK,
    thumbClass: TW_THUMB,
    outerClass: TW_OUTER,
  },
  render: (args) => html`
    <div class="flex flex-wrap gap-x-6 gap-y-3">
      <empty-tortilla-switch
        .label=${args.label ?? 'Dark mode'}
        ?checked=${Boolean(args.checked)}
        ?disabled=${Boolean(args.disabled)}
        ?readonly=${Boolean(args.readonly)}
        .defaultChecked=${args.defaultChecked}
        .ariaLabel=${args.ariaLabel}
        .ariaLabelledby=${args.ariaLabelledby}
        ?required=${Boolean(args.required)}
        .requiredMessage=${args.requiredMessage ?? 'Turn this on to continue'}
        .name=${args.name}
        .value=${args.value}
        .inputId=${args.inputId}
        .outerClass=${args.outerClass ?? TW_OUTER}
        .trackClass=${args.trackClass ?? TW_TRACK}
        .thumbClass=${args.thumbClass ?? TW_THUMB}
        .labelClass=${args.labelClass ?? TW_LABEL}
        @emptyTortillaSwitchChange="${args.onEmptyTortillaSwitchChange}"
      ></empty-tortilla-switch>
      <empty-tortilla-switch
        label="Notifications"
        checked
        outer-class=${TW_OUTER}
        track-class=${TW_TRACK}
        thumb-class=${TW_THUMB}
        label-class=${TW_LABEL}
      ></empty-tortilla-switch>
      <empty-tortilla-switch
        label="Airplane mode"
        disabled
        outer-class=${TW_OUTER}
        track-class=${TW_TRACK}
        thumb-class=${TW_THUMB}
        label-class=${TW_LABEL}
      ></empty-tortilla-switch>
    </div>
  `,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const [dark, notifications] = canvas.getAllByRole('switch');
    expect(notifications).toHaveAttribute('aria-checked', 'true');
    await userEvent.click(dark!);
    expect(args.onEmptyTortillaSwitchChange).toHaveBeenCalledOnce();
  }),
};

// ── CSS styled ─────────────────────────────────────────────────────────────

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  args: { label: 'Dark mode' },
  render: (args) => html`
    <style>
      .css-switch-demo {
        display: flex;
        flex-wrap: wrap;
        gap: 12px 24px;
      }
      .css-switch-demo [data-empty-tortilla-component-name='switch'] {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .css-switch-demo label[data-empty-tortilla-component-name='label'] {
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        color: var(--demo-fg);
      }
      .css-switch-demo label[data-empty-tortilla-component-name='label'][data-state='disabled'] {
        color: var(--demo-fg-disabled);
      }
      /* A 36x20 pill whose 2px padding holds a 16px thumb. A flex box, not an inline one, so
         the toggle host around it is exactly the track's height. */
      .css-switch-demo [data-part='track'] button {
        display: flex;
        flex-shrink: 0;
        align-items: center;
        box-sizing: border-box;
        inline-size: 36px;
        block-size: 20px;
        margin: 0;
        padding: 2px;
        border: none;
        border-radius: 9999px;
        background: var(--demo-line-strong);
        cursor: pointer;
      }
      .css-switch-demo [data-part='track'] button:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      /* Checked is read off the button, so a disabled switch keeps it. */
      .css-switch-demo [data-part='track'] button[aria-checked='true'] {
        background: var(--demo-accent);
      }
      .css-switch-demo [data-part='track'] button:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .css-switch-demo [data-part='thumb'] {
        display: block;
        inline-size: 16px;
        block-size: 16px;
        border-radius: 9999px;
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-sm);
      }
      .css-switch-demo button[aria-checked='true'] [data-part='thumb'] {
        margin-inline-start: 16px;
      }
      @media (prefers-reduced-motion: no-preference) {
        .css-switch-demo [data-part='track'] button {
          transition: background-color 0.15s;
        }
        .css-switch-demo [data-part='thumb'] {
          transition: margin 0.15s;
        }
      }
    </style>
    <div class="css-switch-demo">
      <empty-tortilla-switch
        .label=${args.label ?? 'Dark mode'}
        ?checked=${Boolean(args.checked)}
        ?disabled=${Boolean(args.disabled)}
        ?readonly=${Boolean(args.readonly)}
        .defaultChecked=${args.defaultChecked}
        .ariaLabel=${args.ariaLabel}
        .ariaLabelledby=${args.ariaLabelledby}
        ?required=${Boolean(args.required)}
        .requiredMessage=${args.requiredMessage ?? 'Turn this on to continue'}
        .name=${args.name}
        .value=${args.value}
        .inputId=${args.inputId}
        .outerClass=${args.outerClass}
        .trackClass=${args.trackClass}
        .thumbClass=${args.thumbClass}
        .labelClass=${args.labelClass}
        @emptyTortillaSwitchChange="${args.onEmptyTortillaSwitchChange}"
      ></empty-tortilla-switch>
      <empty-tortilla-switch label="Notifications" checked></empty-tortilla-switch>
      <empty-tortilla-switch label="Airplane mode" disabled></empty-tortilla-switch>
    </div>
  `,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const [dark, notifications] = canvas.getAllByRole('switch');
    expect(notifications).toHaveAttribute('aria-checked', 'true');
    await userEvent.click(dark!);
    expect(args.onEmptyTortillaSwitchChange).toHaveBeenCalledOnce();
  }),
};

// ── Settings list ──────────────────────────────────────────────────────────
// The full-width layout: each switch is a row of a settings card, its label filling the row at
// the start and the track pushed to the end. The label is the real `<label for>` stretched over
// the row's height, so a press anywhere on the text toggles the switch. The first row is the
// story's args; the others reuse its classes.

const SETTINGS_ROWS = [
  { label: 'Push notifications', checked: false },
  { label: 'Weekly digest', checked: true },
];

const settingsList = (args: Record<string, any>, listClass: string) => html`
  <ul class=${listClass}>
    <li>
      <empty-tortilla-switch
        .label=${args.label ?? 'Email notifications'}
        ?checked=${Boolean(args.checked)}
        ?disabled=${Boolean(args.disabled)}
        ?readonly=${Boolean(args.readonly)}
        .defaultChecked=${args.defaultChecked}
        .ariaLabel=${args.ariaLabel}
        .ariaLabelledby=${args.ariaLabelledby}
        ?required=${Boolean(args.required)}
        .requiredMessage=${args.requiredMessage ?? 'Turn this on to continue'}
        .name=${args.name}
        .value=${args.value}
        .inputId=${args.inputId}
        .outerClass=${args.outerClass}
        .trackClass=${args.trackClass}
        .thumbClass=${args.thumbClass}
        .labelClass=${args.labelClass}
        @emptyTortillaSwitchChange="${args.onEmptyTortillaSwitchChange}"
      ></empty-tortilla-switch>
    </li>
    ${SETTINGS_ROWS.map(
      (row) => html`
        <li>
          <empty-tortilla-switch
            .label=${row.label}
            ?checked=${row.checked}
            .outerClass=${args.outerClass}
            .trackClass=${args.trackClass}
            .thumbClass=${args.thumbClass}
            .labelClass=${args.labelClass}
          ></empty-tortilla-switch>
        </li>
      `,
    )}
  </ul>
`;

const settingsPlay = async ({
  args,
  canvasElement,
}: {
  args: Record<string, any>;
  canvasElement: HTMLElement;
}) => {
  const canvas = within(canvasElement);
  const email = canvas.getByRole('switch', { name: 'Email notifications' });
  expect(email).toHaveAttribute('aria-checked', 'true');
  // The label fills the row: pressing the text toggles the switch.
  await userEvent.click(canvas.getByText('Email notifications'));
  // The attribute lands on Stencil's next render, not synchronously with the click.
  await waitFor(() => expect(email).toHaveAttribute('aria-checked', 'false'));
  expect(args.onEmptyTortillaSwitchChange).toHaveBeenCalledOnce();
};

export const TailwindSettingsList: Story = {
  name: 'Tailwind — Settings list',
  parameters: { tailwind: true },
  args: {
    label: 'Email notifications',
    checked: true,
    outerClass: 'flex items-center justify-between gap-4 px-4',
    labelClass: 'flex-1 cursor-pointer py-3 text-sm text-fg',
    trackClass: TW_TRACK,
    thumbClass: TW_THUMB,
  },
  render: (args) =>
    settingsList(
      args,
      'm-0 w-full max-w-sm list-none divide-y divide-line rounded-lg border border-line bg-surface p-0',
    ),
  play: inTestRunner(settingsPlay),
};

export const CSSSettingsList: Story = {
  name: 'CSS — Settings list',
  parameters: { tailwind: false },
  args: {
    label: 'Email notifications',
    checked: true,
  },
  render: (args) => html`
    <style>
      .css-switch-list {
        box-sizing: border-box;
        inline-size: 100%;
        max-inline-size: 24rem;
        margin: 0;
        padding: 0;
        list-style: none;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
      }
      .css-switch-list > li + li {
        border-block-start: 1px solid var(--demo-line);
      }
      .css-switch-list [data-empty-tortilla-component-name='switch'] {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        padding-inline: 16px;
      }
      .css-switch-list label[data-empty-tortilla-component-name='label'] {
        flex: 1;
        padding-block: 12px;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg);
        cursor: pointer;
      }
      .css-switch-list [data-part='track'] button {
        display: flex;
        flex-shrink: 0;
        align-items: center;
        box-sizing: border-box;
        inline-size: 36px;
        block-size: 20px;
        margin: 0;
        padding: 2px;
        border: none;
        border-radius: 9999px;
        background: var(--demo-line-strong);
        cursor: pointer;
      }
      .css-switch-list [data-part='track'] button:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .css-switch-list [data-part='track'] button[aria-checked='true'] {
        background: var(--demo-accent);
      }
      .css-switch-list [data-part='track'] button:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .css-switch-list [data-part='thumb'] {
        display: block;
        inline-size: 16px;
        block-size: 16px;
        border-radius: 9999px;
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-sm);
      }
      .css-switch-list button[aria-checked='true'] [data-part='thumb'] {
        margin-inline-start: 16px;
      }
      @media (prefers-reduced-motion: no-preference) {
        .css-switch-list [data-part='track'] button {
          transition: background-color 0.15s;
        }
        .css-switch-list [data-part='thumb'] {
          transition: margin 0.15s;
        }
      }
    </style>
    ${settingsList(args, 'css-switch-list')}
  `,
  play: inTestRunner(settingsPlay),
};
