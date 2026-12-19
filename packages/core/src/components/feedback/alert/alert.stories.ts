import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, svg } from 'lit';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Feedback/Alert',
  component: 'empty-tortilla-alert',
  tags: ['autodocs'],
  args: {
    disableAnimations: false,
    dismissLabel: 'Dismiss',
    dismissible: false,
    heading: 'Info alert',
    manual: false,
    variant: 'info',
    onEmptyTortillaAlertDismiss: fn(),
  },
  argTypes: {
    variant: { control: 'select', options: ['info', 'success', 'warning', 'error'] },
    heading: { control: 'text' },
    dismissible: { control: 'boolean' },
    dismissLabel: { control: 'text' },
    disableAnimations: { control: 'boolean' },
    outerClass: { control: 'text' },
    iconClass: { control: 'text' },
    titleClass: { control: 'text' },
    descriptionClass: { control: 'text' },
    closeButtonClass: { control: 'text' },
    actionsClass: { control: 'text' },
    live: { control: 'select', options: ['polite', 'assertive', 'off'] },
    manual: { control: 'boolean' },
  },
};

export default meta;
type Story = StoryObj;

// ── All Variants ───────────────────────────────────────────────────────────

export const AllVariants: Story = {
  // Gallery story: 4 instances for comparison. The first is bound to args so
  // Controls has a real effect; the other three stay fixed as visual context.
  args: { variant: 'info', heading: 'Info alert' },
  render: (args) => html`
    <div style="display:flex;flex-direction:column;gap:12px;">
      <empty-tortilla-alert
        .variant=${args.variant ?? 'info'}
        .heading=${args.heading ?? 'Info alert'}
        ?dismissible=${Boolean(args.dismissible)}
        .dismissLabel=${args.dismissLabel}
        ?disable-animations=${Boolean(args.disableAnimations)}
        .outerClass=${args.outerClass}
        .iconClass=${args.iconClass}
        .titleClass=${args.titleClass}
        .descriptionClass=${args.descriptionClass}
        .closeButtonClass=${args.closeButtonClass}
        .actionsClass=${args.actionsClass}
        @emptyTortillaAlertDismiss="${args.onEmptyTortillaAlertDismiss}"
        .live=${args.live}
        .manual=${Boolean(args.manual)}
      >
        <span slot="description">This is an info message.</span>
      </empty-tortilla-alert>
      <empty-tortilla-alert variant="success" heading="Success alert">
        <span slot="description">This is a success message.</span>
      </empty-tortilla-alert>
      <empty-tortilla-alert variant="warning" heading="Warning alert">
        <span slot="description">This is a warning message.</span>
      </empty-tortilla-alert>
      <empty-tortilla-alert variant="error" heading="Error alert">
        <span slot="description">This is an error message.</span>
      </empty-tortilla-alert>
    </div>
  `,
};

// ── Default ────────────────────────────────────────────────────────────────

/**
 * Bare by design: the title and the description as plain text, with `data-variant` set; a
 * variant has no colour until a stylesheet gives it one.
 */
export const Default: Story = {
  args: {
    heading: 'Heads up!',
    variant: 'info',
  },
  render: (args) => html`
    <empty-tortilla-alert
      .variant=${args.variant}
      .heading=${args.heading}
      ?dismissible=${Boolean(args.dismissible)}
      .dismissLabel=${args.dismissLabel}
      ?disable-animations=${Boolean(args.disableAnimations)}
      .outerClass=${args.outerClass}
      .iconClass=${args.iconClass}
      .titleClass=${args.titleClass}
      .descriptionClass=${args.descriptionClass}
      .closeButtonClass=${args.closeButtonClass}
      .actionsClass=${args.actionsClass}
      @emptyTortillaAlertDismiss="${args.onEmptyTortillaAlertDismiss}"
      .live=${args.live}
      .manual=${Boolean(args.manual)}
    >
      <span slot="description">This is an informational alert with a description.</span>
    </empty-tortilla-alert>
  `,
};

// ── Dismissible ────────────────────────────────────────────────────────────

export const Dismissible: Story = {
  args: { variant: 'info', heading: 'You have 3 unread messages', dismissible: true },
  render: (args) => html`
    <empty-tortilla-alert
      .variant=${args.variant ?? 'info'}
      .heading=${args.heading ?? 'You have 3 unread messages'}
      ?dismissible=${args.dismissible ?? true}
      .dismissLabel=${args.dismissLabel}
      ?disable-animations=${Boolean(args.disableAnimations)}
      .outerClass=${args.outerClass}
      .iconClass=${args.iconClass}
      .titleClass=${args.titleClass}
      .descriptionClass=${args.descriptionClass}
      .closeButtonClass=${args.closeButtonClass}
      .actionsClass=${args.actionsClass}
      @emptyTortillaAlertDismiss="${args.onEmptyTortillaAlertDismiss}"
      .live=${args.live}
      .manual=${Boolean(args.manual)}
    ></empty-tortilla-alert>
  `,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const closeBtn = canvas.getByRole('button', { name: /dismiss/i });
    await userEvent.click(closeBtn);
    expect(args.onEmptyTortillaAlertDismiss).toHaveBeenCalledOnce();
    await waitFor(() => {
      const root = canvasElement.querySelector('[data-empty-tortilla-component-name="alert"]');
      expect(root).toHaveAttribute('hidden');
    });
  }),
};

// ── With Icon Slot ─────────────────────────────────────────────────────────

export const WithIconSlot: Story = {
  args: { variant: 'success', heading: 'Payment confirmed' },
  render: (args) => html`
    <empty-tortilla-alert
      .variant=${args.variant ?? 'success'}
      .heading=${args.heading ?? 'Payment confirmed'}
      ?dismissible=${Boolean(args.dismissible)}
      .dismissLabel=${args.dismissLabel}
      ?disable-animations=${Boolean(args.disableAnimations)}
      .outerClass=${args.outerClass}
      .iconClass=${args.iconClass}
      .titleClass=${args.titleClass}
      .descriptionClass=${args.descriptionClass}
      .closeButtonClass=${args.closeButtonClass}
      .actionsClass=${args.actionsClass}
      .live=${args.live}
      .manual=${Boolean(args.manual)}
    >
      <span slot="icon" style="font-size:20px;color:var(--demo-success-fg);">✓</span>
      <span slot="description">Your payment of $49.99 has been processed successfully.</span>
    </empty-tortilla-alert>
  `,
};

// ── Styled: Tailwind / CSS pair ────────────────────────────────────────────
// The same design twice: a tinted box in the variant's soft colour with a border in the
// variant's own, the heading in the variant's text colour and the body in the page's. The
// component always renders its parts, used or not, so the box is a grid that places the ones
// in use (heading over description, the dismiss button at the end) and hides the empty ones.

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    variant: 'info',
    heading: 'Scheduled maintenance',
    outerClass:
      'grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 gap-y-0.5 rounded-lg border border-info bg-info-soft p-4 text-fg [&>[data-part=actions]:empty]:hidden [&>[data-part=icon]:empty]:hidden',
    titleClass: 'col-start-1 row-start-1 text-sm font-semibold text-info-fg',
    descriptionClass: 'col-start-1 row-start-2 text-sm',
  },
  render: (args) => html`
    <div style="display:flex;flex-direction:column;gap:12px;">
      <empty-tortilla-alert
        .variant=${args.variant ?? 'info'}
        .heading=${args.heading ?? 'Scheduled maintenance'}
        ?dismissible=${Boolean(args.dismissible)}
        .dismissLabel=${args.dismissLabel}
        ?disable-animations=${Boolean(args.disableAnimations)}
        .outerClass=${args.outerClass ??
        'grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 gap-y-0.5 rounded-lg border border-info bg-info-soft p-4 text-fg [&>[data-part=actions]:empty]:hidden [&>[data-part=icon]:empty]:hidden'}
        .iconClass=${args.iconClass}
        .titleClass=${args.titleClass ??
        'col-start-1 row-start-1 text-sm font-semibold text-info-fg'}
        .descriptionClass=${args.descriptionClass ?? 'col-start-1 row-start-2 text-sm'}
        .closeButtonClass=${args.closeButtonClass}
        .actionsClass=${args.actionsClass}
        @emptyTortillaAlertDismiss="${args.onEmptyTortillaAlertDismiss}"
        .live=${args.live}
        .manual=${Boolean(args.manual)}
      >
        <span slot="description">The service will be unavailable on Sunday from 2–4 AM.</span>
      </empty-tortilla-alert>
      <empty-tortilla-alert
        variant="success"
        heading="Upload complete"
        outer-class="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 gap-y-0.5 rounded-lg border border-success bg-success-soft p-4 text-fg [&>[data-part=actions]:empty]:hidden [&>[data-part=icon]:empty]:hidden"
        title-class="col-start-1 row-start-1 text-sm font-semibold text-success-fg"
        description-class="col-start-1 row-start-2 text-sm"
      >
        <span slot="description">3 files were uploaded successfully.</span>
      </empty-tortilla-alert>
      <empty-tortilla-alert
        variant="warning"
        heading="Approaching limit"
        outer-class="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 gap-y-0.5 rounded-lg border border-warning bg-warning-soft p-4 text-fg [&>[data-part=actions]:empty]:hidden [&>[data-part=icon]:empty]:hidden"
        title-class="col-start-1 row-start-1 text-sm font-semibold text-warning-fg"
        description-class="col-start-1 row-start-2 text-sm"
      >
        <span slot="description">You are using 90% of your storage.</span>
      </empty-tortilla-alert>
      <empty-tortilla-alert
        variant="error"
        heading="Export failed"
        dismissible
        outer-class="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 gap-y-0.5 rounded-lg border border-danger bg-danger-soft p-4 text-fg [&>[data-part=actions]:empty]:hidden [&>[data-part=icon]:empty]:hidden"
        title-class="col-start-1 row-start-1 text-sm font-semibold text-danger-fg"
        description-class="col-start-1 row-start-2 text-sm"
        close-button-class="col-start-2 row-start-1 -m-1 grid h-7 w-7 cursor-pointer place-items-center rounded-md text-base leading-none text-fg-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <span slot="description">Could not generate the report. Please retry.</span>
      </empty-tortilla-alert>
    </div>
  `,
};

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  // No Tailwind at all: these rules are the whole design.
  parameters: { tailwind: false },
  args: { variant: 'info', heading: 'Scheduled maintenance' },
  render: (args) => html`
    <style>
      .css-alert-demo {
        display: flex;
        flex-direction: column;
        gap: 12px;
      }
      .css-alert-demo [data-empty-tortilla-component-name='alert'] {
        display: grid;
        grid-template-columns: minmax(0, 1fr) auto;
        align-items: start;
        gap: 2px 12px;
        box-sizing: border-box;
        padding: 16px;
        border: 1px solid var(--demo-info);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-info-soft);
        color: var(--demo-fg);
        font-size: 14px;
        line-height: 20px;
      }
      /* "display: grid" above would beat the browser's own [hidden] rule and keep a dismissed
         alert on screen. */
      .css-alert-demo [data-empty-tortilla-component-name='alert'][hidden],
      .css-alert-demo [data-part='icon']:empty,
      .css-alert-demo [data-part='actions']:empty {
        display: none;
      }
      .css-alert-demo [data-variant='info'] [data-part='title'] {
        color: var(--demo-info-fg);
      }
      .css-alert-demo [data-variant='success'] {
        border-color: var(--demo-success);
        background: var(--demo-success-soft);
      }
      .css-alert-demo [data-variant='success'] [data-part='title'] {
        color: var(--demo-success-fg);
      }
      .css-alert-demo [data-variant='warning'] {
        border-color: var(--demo-warning);
        background: var(--demo-warning-soft);
      }
      .css-alert-demo [data-variant='warning'] [data-part='title'] {
        color: var(--demo-warning-fg);
      }
      .css-alert-demo [data-variant='error'] {
        border-color: var(--demo-danger);
        background: var(--demo-danger-soft);
      }
      .css-alert-demo [data-variant='error'] [data-part='title'] {
        color: var(--demo-danger-fg);
      }
      .css-alert-demo [data-part='title'] {
        grid-area: 1 / 1;
        font-weight: 600;
      }
      .css-alert-demo [data-part='description'] {
        grid-area: 2 / 1;
      }
      .css-alert-demo [data-part='close-button'] {
        grid-area: 1 / 2;
        display: grid;
        place-items: center;
        width: 28px;
        height: 28px;
        margin: -4px;
        padding: 0;
        border: 0;
        border-radius: var(--demo-radius);
        background: none;
        color: var(--demo-fg-muted);
        font: inherit;
        font-size: 16px;
        line-height: 1;
        cursor: pointer;
      }
      .css-alert-demo [data-part='close-button']:hover {
        color: var(--demo-fg);
      }
      .css-alert-demo [data-part='close-button']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
    </style>
    <div class="css-alert-demo">
      <empty-tortilla-alert
        .variant=${args.variant ?? 'info'}
        .heading=${args.heading ?? 'Scheduled maintenance'}
        ?dismissible=${Boolean(args.dismissible)}
        .dismissLabel=${args.dismissLabel}
        ?disable-animations=${Boolean(args.disableAnimations)}
        .outerClass=${args.outerClass}
        .iconClass=${args.iconClass}
        .titleClass=${args.titleClass}
        .descriptionClass=${args.descriptionClass}
        .closeButtonClass=${args.closeButtonClass}
        .actionsClass=${args.actionsClass}
        @emptyTortillaAlertDismiss="${args.onEmptyTortillaAlertDismiss}"
        .live=${args.live}
        .manual=${Boolean(args.manual)}
      >
        <span slot="description">The service will be unavailable on Sunday from 2–4 AM.</span>
      </empty-tortilla-alert>
      <empty-tortilla-alert variant="success" heading="Upload complete">
        <span slot="description">3 files were uploaded successfully.</span>
      </empty-tortilla-alert>
      <empty-tortilla-alert variant="warning" heading="Approaching limit">
        <span slot="description">You are using 90% of your storage.</span>
      </empty-tortilla-alert>
      <empty-tortilla-alert variant="error" heading="Export failed" dismissible>
        <span slot="description">Could not generate the report. Please retry.</span>
      </empty-tortilla-alert>
    </div>
  `,
};

// ── Icon and actions (Tailwind / CSS pair) ─────────────────────────────────
// The fuller layout: the `icon` slot takes a column of its own beside the text, and the
// `actions` slot adds a row of buttons under the description — "Update card", "Retry". Same
// tinted box as the pair above, every variant from one rule set keyed on `data-variant`, so the
// Controls panel's variant switch re-colours the first alert. The icon is not colour alone: each
// variant draws its own glyph.

/**
 * The error alert is on screen and was read aloud assertively: the box itself is not a live
 * region, its announcer is (see the alert's class doc).
 */
const expectErrorAlert = async (canvasElement: HTMLElement, text: string) => {
  const alert = canvasElement.querySelector<HTMLElement>(
    '[data-empty-tortilla-component-name="alert"][data-variant="error"]',
  )!;
  expect(alert).toHaveTextContent(text);
  await waitFor(() =>
    expect(
      alert.querySelector('[data-part="announcement"] [data-lane="assertive"]'),
    ).toHaveTextContent(text),
  );
};

const ALERT_ICONS: Record<string, ReturnType<typeof svg>> = {
  info: svg`<circle cx="12" cy="12" r="10" /><path d="M12 16v-4M12 8h.01" />`,
  success: svg`<circle cx="12" cy="12" r="10" /><path d="m9 12 2 2 4-4" />`,
  warning: svg`<path
      d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"
    /><path d="M12 9v4M12 17h.01" />`,
  error: svg`<circle cx="12" cy="12" r="10" /><path d="M12 8v4M12 16h.01" />`,
};

const alertIcon = (variant: string) => html`
  <svg
    slot="icon"
    viewBox="0 0 24 24"
    width="20"
    height="20"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    ${ALERT_ICONS[variant] ?? ALERT_ICONS.info}
  </svg>
`;

interface ActionAlertClasses {
  primary?: string;
  secondary?: string;
}

/** Two alerts: the first bound to args, the second a fixed warning for context. */
const renderActionAlerts = (
  args: Record<string, any>,
  c: ActionAlertClasses = {},
  fixed: Record<string, string | undefined> = {},
) => html`
  <empty-tortilla-alert
    .variant=${args.variant ?? 'error'}
    .heading=${args.heading ?? 'Payment failed'}
    ?dismissible=${args.dismissible ?? true}
    .dismissLabel=${args.dismissLabel}
    ?disable-animations=${Boolean(args.disableAnimations)}
    .outerClass=${args.outerClass}
    .iconClass=${args.iconClass}
    .titleClass=${args.titleClass}
    .descriptionClass=${args.descriptionClass}
    .closeButtonClass=${args.closeButtonClass}
    .actionsClass=${args.actionsClass}
    @emptyTortillaAlertDismiss="${args.onEmptyTortillaAlertDismiss}"
    .live=${args.live}
    .manual=${Boolean(args.manual)}
  >
    ${alertIcon(args.variant ?? 'error')}
    <span slot="description"
      >We could not charge your card. Update it to keep the Team plan active.</span
    >
    <button slot="actions" type="button" class=${c.primary ?? ''} data-primary>Update card</button>
    <button slot="actions" type="button" class=${c.secondary ?? ''}>Retry</button>
  </empty-tortilla-alert>
  <empty-tortilla-alert
    variant="warning"
    heading="Your trial ends soon"
    .outerClass=${fixed.outer}
    .iconClass=${fixed.icon}
    .titleClass=${fixed.title}
    .descriptionClass=${fixed.description}
    .actionsClass=${fixed.actions}
  >
    ${alertIcon('warning')}
    <span slot="description">Add a payment method to keep your projects after the trial.</span>
    <button slot="actions" type="button" class=${c.primary ?? ''} data-primary>
      Add payment method
    </button>
  </empty-tortilla-alert>
`;

const TW_ACTION_ALERT = {
  outer:
    'grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-x-3 gap-y-0.5 rounded-lg border p-4 text-sm text-fg data-[variant=info]:border-info data-[variant=info]:bg-info-soft data-[variant=success]:border-success data-[variant=success]:bg-success-soft data-[variant=warning]:border-warning data-[variant=warning]:bg-warning-soft data-[variant=error]:border-danger data-[variant=error]:bg-danger-soft [&>[data-part=actions]:empty]:hidden',
  icon: 'col-start-1 row-span-3 row-start-1 flex h-5 items-center [[data-variant=info]>&]:text-info-fg [[data-variant=success]>&]:text-success-fg [[data-variant=warning]>&]:text-warning-fg [[data-variant=error]>&]:text-danger-fg',
  title:
    'col-start-2 row-start-1 font-semibold [[data-variant=info]>&]:text-info-fg [[data-variant=success]>&]:text-success-fg [[data-variant=warning]>&]:text-warning-fg [[data-variant=error]>&]:text-danger-fg',
  description: 'col-start-2 row-start-2',
  actions: 'col-start-2 row-start-3 mt-3 flex flex-wrap gap-2',
  close:
    'col-start-3 row-start-1 -m-1 grid h-7 w-7 cursor-pointer place-items-center rounded-md text-base leading-none text-fg-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
};

export const TailwindWithActions: Story = {
  name: 'Tailwind — Icon and actions',
  parameters: { tailwind: true },
  args: {
    variant: 'error',
    heading: 'Payment failed',
    dismissible: true,
    outerClass: TW_ACTION_ALERT.outer,
    iconClass: TW_ACTION_ALERT.icon,
    titleClass: TW_ACTION_ALERT.title,
    descriptionClass: TW_ACTION_ALERT.description,
    actionsClass: TW_ACTION_ALERT.actions,
    closeButtonClass: TW_ACTION_ALERT.close,
  },
  render: (args) => html`
    <div class="flex max-w-xl flex-col gap-3 font-sans">
      ${renderActionAlerts(
        args,
        {
          primary:
            'inline-flex h-8 items-center rounded-md border border-line-strong bg-surface px-2.5 text-sm font-medium text-fg hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
          secondary:
            'inline-flex h-8 items-center rounded-md px-2.5 text-sm font-medium text-fg underline underline-offset-2 hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
        },
        TW_ACTION_ALERT,
      )}
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expectErrorAlert(canvasElement, 'Payment failed');
    expect(canvas.getByRole('button', { name: 'Update card' })).toBeVisible();
    const icon = canvasElement.querySelector<HTMLElement>('[data-part="icon"]')!;
    expect(getComputedStyle(icon).gridRowStart).toBe('1');
  }),
};

export const CSSWithActions: Story = {
  name: 'CSS — Icon and actions',
  parameters: { tailwind: false },
  args: { variant: 'error', heading: 'Payment failed', dismissible: true },
  render: (args) => html`
    <style>
      .alert-actions-demo {
        display: flex;
        flex-direction: column;
        gap: 12px;
        max-width: 576px;
        font-family:
          system-ui,
          -apple-system,
          'Segoe UI',
          sans-serif;
      }
      .alert-actions-demo [data-empty-tortilla-component-name='alert'] {
        display: grid;
        grid-template-columns: auto minmax(0, 1fr) auto;
        align-items: start;
        gap: 2px 12px;
        box-sizing: border-box;
        padding: 16px;
        border: 1px solid var(--demo-info);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-info-soft);
        color: var(--demo-fg);
        font-size: 14px;
        line-height: 20px;
      }
      /* "display: grid" above would beat the browser's own [hidden] rule and keep a dismissed
         alert on screen. */
      .alert-actions-demo [data-empty-tortilla-component-name='alert'][hidden],
      .alert-actions-demo [data-part='actions']:empty {
        display: none;
      }
      .alert-actions-demo [data-part='icon'] {
        grid-area: 1 / 1 / 4 / 2;
        display: flex;
        align-items: center;
        height: 20px;
      }
      .alert-actions-demo [data-part='title'] {
        grid-area: 1 / 2;
        font-weight: 600;
      }
      .alert-actions-demo [data-part='description'] {
        grid-area: 2 / 2;
      }
      .alert-actions-demo [data-part='actions'] {
        grid-area: 3 / 2;
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin-top: 12px;
      }
      .alert-actions-demo [data-variant='info'] :is([data-part='icon'], [data-part='title']) {
        color: var(--demo-info-fg);
      }
      .alert-actions-demo [data-variant='success'] {
        border-color: var(--demo-success);
        background: var(--demo-success-soft);
      }
      .alert-actions-demo [data-variant='success'] :is([data-part='icon'], [data-part='title']) {
        color: var(--demo-success-fg);
      }
      .alert-actions-demo [data-variant='warning'] {
        border-color: var(--demo-warning);
        background: var(--demo-warning-soft);
      }
      .alert-actions-demo [data-variant='warning'] :is([data-part='icon'], [data-part='title']) {
        color: var(--demo-warning-fg);
      }
      .alert-actions-demo [data-variant='error'] {
        border-color: var(--demo-danger);
        background: var(--demo-danger-soft);
      }
      .alert-actions-demo [data-variant='error'] :is([data-part='icon'], [data-part='title']) {
        color: var(--demo-danger-fg);
      }
      .alert-actions-demo [data-part='actions'] button {
        display: inline-flex;
        align-items: center;
        box-sizing: border-box;
        height: 32px;
        padding: 0 10px;
        border: 0;
        border-radius: var(--demo-radius);
        background: transparent;
        color: var(--demo-fg);
        font: inherit;
        font-weight: 500;
        text-decoration: underline;
        text-underline-offset: 2px;
        cursor: pointer;
      }
      .alert-actions-demo [data-part='actions'] button[data-primary] {
        border: 1px solid var(--demo-line-strong);
        background: var(--demo-surface);
        text-decoration: none;
      }
      .alert-actions-demo [data-part='actions'] button:hover {
        background: var(--demo-muted);
      }
      .alert-actions-demo [data-part='close-button'] {
        grid-area: 1 / 3;
        display: grid;
        place-items: center;
        width: 28px;
        height: 28px;
        margin: -4px;
        padding: 0;
        border: 0;
        border-radius: var(--demo-radius);
        background: none;
        color: var(--demo-fg-muted);
        font: inherit;
        font-size: 16px;
        line-height: 1;
        cursor: pointer;
      }
      .alert-actions-demo [data-part='close-button']:hover {
        color: var(--demo-fg);
      }
      .alert-actions-demo button:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
    </style>
    <div class="alert-actions-demo">${renderActionAlerts(args)}</div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    await expectErrorAlert(canvasElement, 'Payment failed');
    const actions = canvasElement.querySelector<HTMLElement>('[data-part="actions"]')!;
    expect(getComputedStyle(actions).display).toBe('flex');
  }),
};

// ── Pair: consent banner ─────────────────────────────────────────────────────────
// A labelled region with Accept all / Reject / Settings; Settings opens a per-category panel
// (Necessary is always on) with Save. Every resolution persists the choice, hides the banner
// (a small "Cookie settings" link brings it back) and shows a toast saying what is on. Every prop is bound through args as in
// the stories above; the persistence, the panel and the toast are the story's — the alert only
// lends its parts, the toast provider is composed.

type Consent = { analytics: boolean; marketing: boolean };

const CONSENT_KEY = 'empty-tortilla-consent-demo';

const CONSENT_CATEGORIES = [
  {
    key: 'necessary',
    name: 'Necessary',
    text: 'Sign-in, security and your saved preferences. Always on.',
    locked: true,
  },
  {
    key: 'analytics',
    name: 'Analytics',
    text: 'Anonymous usage statistics that help us improve the site.',
    locked: false,
  },
  {
    key: 'marketing',
    name: 'Marketing',
    text: 'Personalised offers here and on partner sites.',
    locked: false,
  },
] as const;

const readConsent = (): Consent | null => {
  try {
    const raw = localStorage.getItem(CONSENT_KEY);
    return raw ? (JSON.parse(raw) as Consent) : null;
  } catch {
    return null;
  }
};

const writeConsent = (choice: Consent | null) => {
  try {
    if (choice === null) localStorage.removeItem(CONSENT_KEY);
    else localStorage.setItem(CONSENT_KEY, JSON.stringify(choice));
  } catch {
    // Storage blocked: the banner still swaps for this page view.
  }
};

const consentOn = (c: Consent) =>
  ['Necessary', c.analytics && 'Analytics', c.marketing && 'Marketing'].filter(Boolean).join(', ');
const consentOff = (c: Consent) =>
  [!c.analytics && 'Analytics', !c.marketing && 'Marketing'].filter(Boolean).join(', ') || 'none';

/** The toast's heading and description for a choice: the banner is gone by then, so the toast
 *  is the only confirmation. */
const consentToastCopy = (c: Consent) =>
  c.analytics && c.marketing
    ? { heading: 'All cookies accepted', description: 'Necessary, Analytics and Marketing are on.' }
    : !c.analytics && !c.marketing
      ? { heading: 'Only necessary cookies', description: 'Analytics and Marketing are off.' }
      : {
          heading: 'Preferences saved',
          description: `On: ${consentOn(c)}. Off: ${consentOff(c)}.`,
        };

/** Hides the banner once a choice is made (or shows it again), leaving only the small
 *  "Cookie settings" link that reopens it. */
const showConsent = (root: HTMLElement, choice: Consent | null) => {
  const banner = root.querySelector<HTMLElement>('[data-consent-banner]')!;
  const done = root.querySelector<HTMLElement>('[data-consent-done]')!;
  const settings = root.querySelector<HTMLElement>('[data-consent-settings]')!;
  banner.hidden = choice !== null;
  done.hidden = choice === null;
  settings.hidden = true;
  root.querySelector('[data-consent-open]')?.setAttribute('aria-expanded', 'false');
};

const toastConsent = async (root: HTMLElement, choice: Consent) => {
  const provider = root.querySelector('empty-tortilla-toast-provider') as
    | (HTMLElement & { add(o: Record<string, unknown>): Promise<string> })
    | null;
  if (!provider) return;
  await (provider as any).componentOnReady?.();
  await provider.add({ variant: 'success', ...consentToastCopy(choice), duration: 6000 });
};

const consentRoot = (e: Event) =>
  (e.currentTarget as HTMLElement).closest<HTMLElement>('[data-consent-demo]')!;

const consentFormValue = (root: HTMLElement): Consent => ({
  analytics: root.querySelector<HTMLInputElement>('[data-consent-toggle="analytics"]')!.checked,
  marketing: root.querySelector<HTMLInputElement>('[data-consent-toggle="marketing"]')!.checked,
});

const consentResolve = (root: HTMLElement, choice: Consent) => {
  writeConsent(choice);
  showConsent(root, choice);
  void toastConsent(root, choice);
};

const consentChoice = (choice: 'all' | 'none') => (e: Event) =>
  consentResolve(
    consentRoot(e),
    choice === 'all'
      ? { analytics: true, marketing: true }
      : { analytics: false, marketing: false },
  );

/** Save from the settings panel: the form's own submit. */
const consentSave = (e: Event) => {
  e.preventDefault();
  const root = consentRoot(e);
  consentResolve(root, consentFormValue(root));
};

const consentToggleSettings = (e: Event) => {
  const root = consentRoot(e);
  const settings = root.querySelector<HTMLElement>('[data-consent-settings]')!;
  settings.hidden = !settings.hidden;
  (e.currentTarget as HTMLElement).setAttribute('aria-expanded', String(!settings.hidden));
  if (!settings.hidden) settings.querySelector<HTMLInputElement>('input:not([disabled])')?.focus();
};

const consentReset = (e: Event) => {
  const root = consentRoot(e);
  writeConsent(null);
  showConsent(root, null);
};

const renderConsentAlert = (args: Record<string, any>, slot: ReturnType<typeof html>) => html`
  <empty-tortilla-alert
    .variant=${args.variant ?? 'info'}
    .heading=${args.heading ?? 'We use cookies'}
    ?dismissible=${Boolean(args.dismissible)}
    .dismissLabel=${args.dismissLabel}
    ?disable-animations=${Boolean(args.disableAnimations)}
    .outerClass=${args.outerClass}
    .iconClass=${args.iconClass}
    .titleClass=${args.titleClass}
    .descriptionClass=${args.descriptionClass}
    .closeButtonClass=${args.closeButtonClass}
    .actionsClass=${args.actionsClass}
    @emptyTortillaAlertDismiss="${args.onEmptyTortillaAlertDismiss}"
    .live=${args.live}
    .manual=${Boolean(args.manual)}
  >
    ${slot}
  </empty-tortilla-alert>
`;

/** The per-category panel: one row per category, a switch each, Necessary locked on. */
const renderConsentSettings = (classes: Record<string, string>) => html`
  <form
    data-consent-settings
    class=${classes.form ?? ''}
    hidden
    aria-label="Cookie preferences"
    @submit=${consentSave}
  >
    ${CONSENT_CATEGORIES.map(
      (c) => html`
        <label class=${classes.row ?? ''}>
          <span class=${classes.copy ?? ''}>
            <span class=${classes.name ?? ''}>${c.name}</span>
            <span class=${classes.text ?? ''}>${c.text}</span>
          </span>
          <input
            type="checkbox"
            role="switch"
            class=${classes.switch ?? ''}
            data-consent-toggle=${c.key}
            ?checked=${c.locked}
            ?disabled=${c.locked}
          />
        </label>
      `,
    )}
    <button type="submit" class=${classes.save ?? ''}>Save preferences</button>
  </form>
`;

/** The composed toast provider and the stylesheet its toasts need (there is no Tailwind hook
 *  into the provider's own children): the demo theme's popup card with a success edge, a drawn
 *  check, heading and description, a dismiss button and a shrinking time bar; enter and leave
 *  are transitions. Every colour is a demo-theme token, so the toast follows the theme switch in
 *  both stories. */
const CONSENT_TOAST = html`
  <style>
    @keyframes consent-toast-time {
      from {
        transform: scaleX(1);
      }
      to {
        transform: scaleX(0);
      }
    }
    [data-consent-demo] [data-empty-tortilla-component-name='toast-provider'] {
      position: fixed;
      inset-block-end: 20px;
      inset-inline-end: 20px;
      z-index: 9999;
      display: flex;
      flex-direction: column;
      gap: 8px;
      width: 360px;
      max-width: calc(100vw - 40px);
      font-family:
        system-ui,
        -apple-system,
        'Segoe UI',
        sans-serif;
    }
    [data-consent-demo] empty-tortilla-toast {
      display: block;
    }
    [data-consent-demo] empty-tortilla-toast [data-empty-tortilla-component-name='toast'] {
      position: relative;
      display: flex;
      align-items: stretch;
      overflow: hidden;
      border: 1px solid var(--demo-line);
      border-radius: var(--demo-radius-lg);
      background: var(--demo-surface);
      box-shadow: var(--demo-shadow);
      color: var(--demo-fg);
      font-size: 14px;
    }
    /* The accent edge. */
    [data-consent-demo] empty-tortilla-toast [data-empty-tortilla-component-name='toast']::before {
      content: '';
      flex: none;
      width: 4px;
      background: var(--demo-success);
    }
    /* The composed alert's host is a content-sized block: a short toast (Reject's) would leave
       the card's far side empty, so the host stretches and the grid inside fills it. */
    [data-consent-demo] empty-tortilla-toast empty-tortilla-alert {
      display: flex;
      flex: 1;
      min-width: 0;
    }
    [data-consent-demo] empty-tortilla-toast [data-empty-tortilla-component-name='alert'] {
      display: grid;
      flex: 1;
      min-width: 0;
      grid-template-columns: auto minmax(0, 1fr) auto;
      grid-template-rows: auto auto;
      gap: 2px 12px;
      align-items: start;
      padding: 12px 12px 16px;
    }
    [data-consent-demo] empty-tortilla-toast [data-part='icon'] {
      display: grid;
      grid-row: 1 / span 2;
      place-items: center;
      width: 28px;
      height: 28px;
      border-radius: 9999px;
      background: var(--demo-success-soft);
      color: var(--demo-success-fg);
    }
    /* The check is a mask, so it takes the icon's colour; only the image's alpha is used. */
    [data-consent-demo] empty-tortilla-toast [data-part='icon']::before {
      content: '';
      width: 14px;
      height: 14px;
      background: currentColor;
      -webkit-mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M20 6 9 17l-5-5'/%3E%3C/svg%3E")
        center / contain no-repeat;
      mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M20 6 9 17l-5-5'/%3E%3C/svg%3E")
        center / contain no-repeat;
    }
    [data-consent-demo] empty-tortilla-toast [data-part='title'] {
      grid-column: 2;
      font-weight: 600;
      line-height: 28px;
    }
    [data-consent-demo] empty-tortilla-toast [data-part='description'] {
      grid-column: 2;
      font-size: 13px;
      line-height: 1.45;
      color: var(--demo-fg-muted);
    }
    [data-consent-demo] empty-tortilla-toast [data-part='actions'] {
      display: none;
    }
    [data-consent-demo] empty-tortilla-toast [data-part='close-button'] {
      grid-column: 3;
      grid-row: 1;
      display: grid;
      place-items: center;
      width: 28px;
      height: 28px;
      margin: 0;
      margin-inline-end: -4px;
      padding: 0;
      border: 0;
      border-radius: var(--demo-radius);
      background: none;
      color: var(--demo-fg-muted);
      font: inherit;
      font-size: 16px;
      line-height: 1;
      cursor: pointer;
    }
    [data-consent-demo] empty-tortilla-toast [data-part='close-button']:hover {
      background: var(--demo-muted);
      color: var(--demo-fg);
    }
    [data-consent-demo] empty-tortilla-toast [data-part='close-button']:focus-visible {
      outline: 2px solid var(--demo-ring);
      outline-offset: 2px;
    }
    /* The time left before auto-dismiss, shrinking along the bottom edge. */
    [data-consent-demo] empty-tortilla-toast [data-part='progress-bar'] {
      position: absolute;
      inset-block-end: 0;
      inset-inline: 4px 0;
      height: 3px;
      background: color-mix(in srgb, var(--demo-success) 45%, transparent);
      transform-origin: left;
    }
    [data-consent-demo] empty-tortilla-toast [data-part='progress-bar']:dir(rtl) {
      transform-origin: right;
    }
    [data-consent-demo]
      empty-tortilla-toast[data-state='entering']
      [data-empty-tortilla-component-name='toast'] {
      opacity: 0;
      transform: translateY(12px) scale(0.97);
    }
    [data-consent-demo]
      empty-tortilla-toast[data-state='leaving']
      [data-empty-tortilla-component-name='toast'] {
      opacity: 0;
      transform: translateX(16px);
    }
    /* Motion only for readers who have not asked for less of it: without it the toast simply
       appears and goes, and the time bar stays full. */
    @media (prefers-reduced-motion: no-preference) {
      [data-consent-demo] empty-tortilla-toast [data-empty-tortilla-component-name='toast'] {
        transition:
          opacity 0.25s cubic-bezier(0.2, 0, 0, 1),
          transform 0.25s cubic-bezier(0.2, 0, 0, 1);
      }
      [data-consent-demo] empty-tortilla-toast [data-part='close-button'] {
        transition:
          background 0.15s,
          color 0.15s;
      }
      [data-consent-demo] empty-tortilla-toast [data-part='progress-bar'] {
        animation: consent-toast-time 6s linear forwards;
      }
    }
  </style>
  <empty-tortilla-toast-provider
    placement="bottom-right"
    region-label="Notifications"
  ></empty-tortilla-toast-provider>
`;

const consentPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const root = canvasElement.querySelector<HTMLElement>('[data-consent-demo]')!;
  // Start from no choice whatever an earlier run left behind.
  writeConsent(null);
  showConsent(root, null);
  expect(canvas.getByRole('region', { name: 'Cookie consent' })).toBeVisible();
  const settings = root.querySelector<HTMLElement>('[data-consent-settings]')!;
  // The settings panel only shows once Settings is clicked.
  expect(settings).not.toBeVisible();
  await userEvent.click(canvas.getByRole('button', { name: 'Accept all' }));
  // The banner goes; the toast is the confirmation.
  await waitFor(() =>
    expect(canvas.queryByRole('region', { name: 'Cookie consent' })).not.toBeInTheDocument(),
  );
  expect(readConsent()).toEqual({ analytics: true, marketing: true });
  await waitFor(() => expect(canvas.getByText('All cookies accepted')).toBeVisible());
  await userEvent.click(canvas.getByRole('button', { name: 'Cookie settings' }));
  await waitFor(() => expect(canvas.getByRole('region', { name: 'Cookie consent' })).toBeVisible());
  expect(readConsent()).toBeNull();
  // Settings: only analytics on, then save.
  await userEvent.click(canvas.getByRole('button', { name: 'Settings' }));
  const analytics = canvas.getByRole('switch', { name: /Analytics/ });
  await waitFor(() => expect(analytics).toBeVisible());
  expect(canvas.getByRole('switch', { name: /Necessary/ })).toBeDisabled();
  await userEvent.click(analytics);
  await userEvent.click(canvas.getByRole('button', { name: 'Save preferences' }));
  await waitFor(() =>
    expect(canvas.queryByRole('region', { name: 'Cookie consent' })).not.toBeInTheDocument(),
  );
  await waitFor(() => expect(canvas.getByText('Preferences saved')).toBeVisible());
  expect(canvas.getByText('On: Necessary, Analytics. Off: Marketing.')).toBeVisible();
  expect(readConsent()).toEqual({ analytics: true, marketing: false });
  writeConsent(null);
};

export const TailwindConsentBanner: Story = {
  name: 'Tailwind — Consent banner',
  parameters: { tailwind: true },
  args: {
    heading: 'We use cookies',
    variant: 'info',
    live: 'off',
    // The icon tile beside the title, the text under the title, the actions on a row of their
    // own at the end.
    outerClass:
      'grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-3 rounded-xl border border-line bg-surface p-4 text-fg shadow-lg',
    iconClass:
      'col-start-1 row-span-2 row-start-1 grid size-8 place-items-center rounded-full bg-accent-soft text-accent-fg [&>*]:flex',
    titleClass: 'col-start-2 row-start-1 flex min-h-8 items-center text-sm font-semibold',
    descriptionClass: 'col-start-2 row-start-2 text-sm text-fg-muted',
    actionsClass:
      'col-span-2 col-start-1 row-start-3 mt-4 flex flex-wrap items-center justify-end gap-2',
  },
  render: (args) => html`
    <div data-consent-demo class="w-[36rem] max-w-full">
      <section
        data-consent-banner
        aria-label="Cookie consent"
        class="flex flex-col gap-2"
        ?hidden=${readConsent() !== null}
      >
        ${renderConsentAlert(
          args,
          html`
            <empty-tortilla-icon slot="icon" icon="lucide:cookie" size="16"></empty-tortilla-icon>
            <span slot="description"
              >Essential cookies keep the site working. Analytics and marketing cookies are your
              choice — accept all, reject them, or pick in Settings.</span
            >
            <button
              slot="actions"
              type="button"
              class="inline-flex h-8 items-center rounded-md px-2.5 text-sm font-medium text-fg hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              @click=${consentChoice('none')}
            >
              Reject
            </button>
            <button
              slot="actions"
              type="button"
              data-consent-open
              aria-expanded="false"
              class="inline-flex h-8 items-center rounded-md px-2.5 text-sm font-medium text-fg hover:bg-muted aria-expanded:bg-emphasis focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              @click=${consentToggleSettings}
            >
              Settings
            </button>
            <button
              slot="actions"
              type="button"
              class="inline-flex h-8 items-center rounded-md bg-accent px-2.5 text-sm font-medium text-on-accent hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              @click=${consentChoice('all')}
            >
              Accept all
            </button>
          `,
        )}
        ${renderConsentSettings({
          form: 'flex flex-col gap-1 rounded-xl border border-line bg-surface p-2 shadow-lg',
          row: 'flex items-center gap-4 rounded-lg px-3 py-2 has-[:enabled]:cursor-pointer has-[:enabled]:hover:bg-muted',
          copy: 'flex flex-1 flex-col',
          name: 'text-sm font-medium text-fg',
          text: 'text-xs text-fg-subtle',
          switch:
            'relative h-6 w-10 shrink-0 cursor-pointer appearance-none rounded-full bg-line-strong before:absolute before:start-0.5 before:top-0.5 before:h-5 before:w-5 before:rounded-full before:bg-surface before:shadow-sm before:content-[""] checked:bg-accent checked:before:start-[18px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50 motion-safe:transition-colors motion-safe:before:transition-[inset]',
          // Its end lines up with the switches' end, a row's padding in from the panel's edge.
          save: 'me-3 mt-1 inline-flex h-8 items-center self-end rounded-md bg-accent px-2.5 text-sm font-medium text-on-accent hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
        })}
      </section>
      <p data-consent-done class="text-xs text-fg-subtle" ?hidden=${readConsent() === null}>
        <button
          type="button"
          class="inline-flex min-h-6 items-center gap-1.5 rounded-md px-2 py-1 font-medium text-fg-muted underline decoration-line-strong underline-offset-2 hover:bg-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          @click=${consentReset}
        >
          <empty-tortilla-icon icon="lucide:cookie" size="14"></empty-tortilla-icon>
          Cookie settings
        </button>
      </p>
      ${CONSENT_TOAST}
    </div>
  `,
  play: inTestRunner(consentPlay),
};

export const CSSConsentBanner: Story = {
  name: 'CSS — Consent banner',
  parameters: { tailwind: false },
  args: { heading: 'We use cookies', variant: 'info', live: 'off' },
  render: (args) => html`
    <style>
      .consent-demo {
        width: 36rem;
        max-width: 100%;
        font-family:
          system-ui,
          -apple-system,
          'Segoe UI',
          sans-serif;
      }
      .consent-demo [data-consent-banner] {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      /* The icon tile beside the title, the text under the title, the actions on a row of
         their own at the end. */
      .consent-demo [data-consent-banner] [data-empty-tortilla-component-name='alert'] {
        display: grid;
        grid-template-columns: auto minmax(0, 1fr);
        align-items: start;
        column-gap: 12px;
        box-sizing: border-box;
        padding: 16px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-xl);
        background: var(--demo-surface);
        color: var(--demo-fg);
        box-shadow: var(--demo-shadow-lg);
      }
      .consent-demo [data-consent-banner] [data-part='icon'] {
        grid-area: 1 / 1 / 3 / 2;
        display: grid;
        place-items: center;
        width: 32px;
        height: 32px;
        border-radius: 9999px;
        background: var(--demo-accent-soft);
        color: var(--demo-accent-fg);
      }
      /* An icon is a block in its box, so no line box adds space under it. */
      .consent-demo empty-tortilla-icon {
        display: flex;
      }
      .consent-demo [data-consent-banner] [data-part='title'] {
        grid-area: 1 / 2;
        display: flex;
        align-items: center;
        min-height: 32px;
        font-size: 14px;
        font-weight: 600;
        line-height: 20px;
      }
      .consent-demo [data-consent-banner] [data-part='description'] {
        grid-area: 2 / 2;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg-muted);
      }
      .consent-demo [data-consent-banner] [data-part='actions'] {
        grid-area: 3 / 1 / 4 / 3;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: flex-end;
        gap: 8px;
        margin-top: 16px;
      }
      .consent-demo [data-consent-banner] [data-part='actions'] button,
      .consent-demo [data-consent-settings] button {
        display: inline-flex;
        align-items: center;
        box-sizing: border-box;
        height: 32px;
        padding: 0 10px;
        border: 0;
        border-radius: var(--demo-radius);
        background: transparent;
        font: inherit;
        font-size: 14px;
        font-weight: 500;
        line-height: 20px;
        color: var(--demo-fg);
        cursor: pointer;
      }
      .consent-demo [data-consent-banner] [data-part='actions'] button:hover {
        background: var(--demo-muted);
      }
      .consent-demo [data-consent-banner] [data-part='actions'] button[aria-expanded='true'] {
        background: var(--demo-emphasis);
      }
      .consent-demo [data-consent-banner] [data-part='actions'] button[data-primary],
      .consent-demo [data-consent-settings] button {
        background: var(--demo-accent);
        color: var(--demo-on-accent);
      }
      .consent-demo [data-consent-banner] [data-part='actions'] button[data-primary]:hover,
      .consent-demo [data-consent-settings] button:hover {
        background: var(--demo-accent-hover);
      }
      .consent-demo button:focus-visible,
      .consent-demo [data-consent-settings] input:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      /* The settings panel: one row per category, a switch each. */
      .consent-demo [data-consent-settings] {
        display: flex;
        flex-direction: column;
        gap: 4px;
        box-sizing: border-box;
        margin: 0;
        padding: 8px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-xl);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-lg);
      }
      .consent-demo [data-consent-settings] label {
        display: flex;
        align-items: center;
        gap: 16px;
        padding: 8px 12px;
        border-radius: var(--demo-radius-lg);
        cursor: pointer;
      }
      .consent-demo [data-consent-settings] label:has(input:enabled):hover {
        background: var(--demo-muted);
      }
      .consent-demo [data-consent-settings] label:has(input:disabled) {
        cursor: default;
      }
      .consent-demo [data-consent-settings] label > span {
        display: flex;
        flex: 1;
        flex-direction: column;
      }
      .consent-demo [data-consent-settings] label > span > span:first-child {
        font-size: 14px;
        font-weight: 500;
        line-height: 20px;
      }
      .consent-demo [data-consent-settings] label > span > span:last-child {
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .consent-demo [data-consent-settings] input {
        position: relative;
        flex-shrink: 0;
        width: 40px;
        height: 24px;
        margin: 0;
        appearance: none;
        border-radius: 9999px;
        background: var(--demo-line-strong);
        cursor: pointer;
      }
      .consent-demo [data-consent-settings] input::before {
        content: '';
        position: absolute;
        top: 2px;
        inset-inline-start: 2px;
        width: 20px;
        height: 20px;
        border-radius: 9999px;
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-sm);
      }
      .consent-demo [data-consent-settings] input:checked {
        background: var(--demo-accent);
      }
      .consent-demo [data-consent-settings] input:checked::before {
        inset-inline-start: 18px;
      }
      .consent-demo [data-consent-settings] input:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
      @media (prefers-reduced-motion: no-preference) {
        .consent-demo [data-consent-settings] input {
          transition: background-color 0.15s;
        }
        .consent-demo [data-consent-settings] input::before {
          transition: inset 0.15s;
        }
      }
      /* Its end lines up with the switches' end, a row's padding in from the panel's edge. */
      .consent-demo [data-consent-settings] button {
        align-self: flex-end;
        margin-top: 4px;
        margin-inline-end: 12px;
      }
      /* Author display rules would beat the hidden attribute (lesson 105). */
      .consent-demo [hidden] {
        display: none !important;
      }
      .consent-demo [data-consent-done] {
        margin: 0;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .consent-demo [data-consent-done] button {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        min-height: 24px;
        padding: 4px 8px;
        border: 0;
        border-radius: var(--demo-radius);
        background: transparent;
        font: inherit;
        font-weight: 500;
        color: var(--demo-fg-muted);
        text-decoration: underline;
        text-decoration-color: var(--demo-line-strong);
        text-underline-offset: 2px;
        cursor: pointer;
      }
      .consent-demo [data-consent-done] button:hover {
        background: var(--demo-muted);
        color: var(--demo-fg);
      }
    </style>
    <div data-consent-demo class="consent-demo">
      <section data-consent-banner aria-label="Cookie consent" ?hidden=${readConsent() !== null}>
        ${renderConsentAlert(
          args,
          html`
            <empty-tortilla-icon slot="icon" icon="lucide:cookie" size="16"></empty-tortilla-icon>
            <span slot="description"
              >Essential cookies keep the site working. Analytics and marketing cookies are your
              choice — accept all, reject them, or pick in Settings.</span
            >
            <button slot="actions" type="button" @click=${consentChoice('none')}>Reject</button>
            <button
              slot="actions"
              type="button"
              data-consent-open
              aria-expanded="false"
              @click=${consentToggleSettings}
            >
              Settings
            </button>
            <button slot="actions" type="button" data-primary @click=${consentChoice('all')}>
              Accept all
            </button>
          `,
        )}
        ${renderConsentSettings({})}
      </section>
      <p data-consent-done ?hidden=${readConsent() === null}>
        <button type="button" @click=${consentReset}>
          <empty-tortilla-icon icon="lucide:cookie" size="14"></empty-tortilla-icon>
          Cookie settings
        </button>
      </p>
      ${CONSENT_TOAST}
    </div>
  `,
  play: inTestRunner(consentPlay),
};
