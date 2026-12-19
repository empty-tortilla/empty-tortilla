import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, fn, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

// The toast element itself, shown standalone so every prop the provider writes onto it —
// including the lifecycle `toastState` its animations key off — is on the panel. In an app
// the provider creates these; see the toast provider's stories for the queue.
const meta: Meta = {
  title: 'Feedback/Toast',
  component: 'empty-tortilla-toast',
  tags: ['autodocs'],
  args: {
    heading: 'Saved',
    description: 'Your changes have been saved.',
    variant: 'info',
    toastState: 'visible',
    duration: 5000,
    dismissible: true,
    closeLabel: 'Dismiss',
    paused: false,
    onEmptyTortillaToastDismiss: fn(),
    onEmptyTortillaToastAction: fn(),
  },
  argTypes: {
    heading: { control: 'text' },
    description: { control: 'text' },
    variant: { control: 'select', options: ['info', 'success', 'warning', 'error'] },
    toastState: { control: 'select', options: ['entering', 'visible', 'leaving'] },
    duration: { control: 'number' },
    dismissible: { control: 'boolean' },
    closeLabel: { control: 'text' },
    disableAnimations: { control: 'boolean' },
    toastId: { control: 'text' },
    outerClass: { control: 'text' },
    iconClass: { control: 'text' },
    titleClass: { control: 'text' },
    descriptionClass: { control: 'text' },
    closeButtonClass: { control: 'text' },
    progressBarClass: { control: 'text' },
    actionLabel: { control: 'text' },
    live: { control: 'select', options: ['polite', 'assertive', 'off'] },
    paused: { control: 'boolean' },
    actionButtonClass: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

/** Every prop bound through args, so any story's Controls panel works. */
const render = (args: Record<string, any>) => html`
  <empty-tortilla-toast
    .heading=${args.heading}
    .description=${args.description}
    .variant=${args.variant}
    .toastState=${args.toastState}
    .duration=${args.duration}
    .dismissible=${args.dismissible}
    .closeLabel=${args.closeLabel}
    .disableAnimations=${args.disableAnimations}
    .toastId=${args.toastId ?? 'toast-1'}
    .outerClass=${args.outerClass}
    .iconClass=${args.iconClass}
    .titleClass=${args.titleClass}
    .descriptionClass=${args.descriptionClass}
    .closeButtonClass=${args.closeButtonClass}
    .progressBarClass=${args.progressBarClass}
    .actionLabel=${args.actionLabel}
    .live=${args.live}
    .paused=${args.paused ?? false}
    .actionButtonClass=${args.actionButtonClass}
    @emptyTortillaToastDismiss=${args.onEmptyTortillaToastDismiss}
    @emptyTortillaToastAction=${args.onEmptyTortillaToastAction}
  ></empty-tortilla-toast>
`;

/**
 * Bare by design: the title, the description and the Dismiss button as plain text.
 * One toast on its own, as the toast provider would create it. Dismiss only reports: it fires
 * `emptyTortillaToastDismiss` (see the Actions panel) and the toast stays, because removing it
 * is the provider's job. The provider's stories show the queue that does.
 */
export const Default: Story = {
  render: (args) => render(args),
  play: inTestRunner(async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText(args.heading)).toBeInTheDocument();
    expect(canvas.getByRole('button', { name: args.closeLabel })).toBeInTheDocument();
    expect(
      canvasElement.querySelector('[data-empty-tortilla-component-name="toast"]'),
    ).toHaveAttribute('data-state', args.toastState);
  }),
};

// ── Styled: Tailwind / CSS pairs ───────────────────────────────────────────
// The toast element on its own, dressed through its own class props (Tailwind) or its parts
// (CSS). The same two designs as the toast provider's stories, so a toast looks the same
// whether the provider made it or you did.
//
// - "Styled" is the theme's status banner: the variant's soft tint and border, the title in its
//   text colour, the description under it, an action under that, the dismiss button in the
//   corner and the countdown along the bottom edge. The wording carries the meaning.
// - "Snackbar" is the compact layout: one line on the theme's inverse surface (text colour as
//   fill), the action and the dismiss button inline at the end. Its hover fill and focus ring
//   are picked to show on that surface, not on the page.
//
// Gallery stories: the first toast is the one the Controls drive; the others take the same
// class props with their own content, to show the action, the persistent and the
// not-dismissible forms side by side. `paused` is seeded on so the countdown bar holds still in
// a static gallery — untick it to watch the bar run down.

/** The other toasts of each gallery: their own content, the story's class props. */
const BANNER_SAMPLES = [
  {
    toastId: 'toast-2',
    variant: 'error',
    heading: 'Upload failed',
    description: 'The network timed out. Nothing was sent.',
    actionLabel: 'Retry',
    live: 'assertive',
    duration: 0,
  },
  {
    toastId: 'toast-3',
    variant: 'info',
    heading: 'Update available',
    description: 'A new version installs on your next restart.',
    actionLabel: undefined,
    dismissible: false,
    duration: 0,
  },
];
const SNACKBAR_SAMPLES = [
  {
    toastId: 'toast-2',
    variant: 'info',
    heading: 'Link copied to clipboard',
    description: undefined,
    actionLabel: undefined,
    duration: 0,
  },
];

const gallery = (args: Record<string, any>, samples: Record<string, unknown>[], cls = '') => html`
  <div class=${cls} data-toasts>
    ${render(args)} ${samples.map((sample) => render({ ...args, ...sample }))}
  </div>
`;

const bannerPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const toasts = canvasElement.querySelectorAll('[data-empty-tortilla-component-name="toast"]');
  expect(Array.from(toasts).map((t) => t.getAttribute('data-variant'))).toEqual([
    'success',
    'error',
    'info',
  ]);
  expect(canvas.getByRole('button', { name: 'Retry' })).toBeInTheDocument();
  // The persistent toasts have no countdown; the not-dismissible one has no close button.
  expect(canvasElement.querySelectorAll('[data-part="progress-bar"]')).toHaveLength(1);
  expect(canvas.getAllByRole('button', { name: 'Dismiss' })).toHaveLength(2);
};

/** Keyframes cannot be written as a utility class; this is the one rule the bar needs. */
const TW_COUNTDOWN = html`
  <style>
    @keyframes et-toast-countdown {
      from {
        transform: scaleX(1);
      }
      to {
        transform: scaleX(0);
      }
    }
  </style>
`;

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    variant: 'success',
    heading: 'File saved',
    description: 'Your changes have been saved.',
    duration: 5000,
    paused: true,
    outerClass: [
      'relative overflow-hidden rounded-lg border p-3 font-sans shadow-md',
      'data-[variant=info]:border-info data-[variant=info]:bg-info-soft data-[variant=success]:border-success data-[variant=success]:bg-success-soft data-[variant=warning]:border-warning data-[variant=warning]:bg-warning-soft data-[variant=error]:border-danger data-[variant=error]:bg-danger-soft',
      'data-[state=entering]:translate-y-2 data-[state=entering]:opacity-0 data-[state=leaving]:opacity-0 motion-safe:transition-[opacity,translate] motion-safe:duration-200 data-[no-animation]:transition-none',
      // A two-column grid: text stacked in the first column, the dismiss button in the corner,
      // the empty parts taken out.
      '[&_[data-empty-tortilla-component-name=alert]]:grid [&_[data-empty-tortilla-component-name=alert]]:grid-cols-[1fr_auto] [&_[data-empty-tortilla-component-name=alert]]:items-start [&_[data-empty-tortilla-component-name=alert]]:gap-x-3',
      '[&_[data-part=icon]:empty]:hidden [&_[data-part=description]:empty]:hidden [&_[data-part=actions]:empty]:hidden',
      '[&_[data-part=actions]]:col-start-1 [&_[data-part=actions]]:row-start-3 [&_[data-part=actions]]:mt-2',
    ].join(' '),
    titleClass:
      'col-start-1 row-start-1 text-sm font-semibold [[data-variant=info]_&]:text-info-fg [[data-variant=success]_&]:text-success-fg [[data-variant=warning]_&]:text-warning-fg [[data-variant=error]_&]:text-danger-fg',
    descriptionClass: 'col-start-1 row-start-2 mt-0.5 text-[13px] leading-snug text-fg-muted',
    // Pulled out by its own margin, the button takes no more height than the title's line,
    // and its centre is the title's.
    closeButtonClass:
      'col-start-2 row-start-1 -m-1 grid size-7 shrink-0 place-items-center rounded-md text-sm leading-none text-fg-muted hover:bg-emphasis hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
    actionButtonClass:
      'inline-flex h-8 items-center rounded-md border border-line-strong bg-surface px-2.5 text-sm font-medium text-fg hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
    // The countdown, in the variant's colour, run down for the toast's own duration and frozen
    // while paused. It is motion: a reader who asked for less does not get the bar at all.
    progressBarClass:
      'absolute inset-x-0 bottom-0 h-1 origin-left rtl:origin-right [[data-variant=info]_&]:bg-info [[data-variant=success]_&]:bg-success [[data-variant=warning]_&]:bg-warning [[data-variant=error]_&]:bg-danger motion-safe:[animation:et-toast-countdown_var(--empty-tortilla-toast-duration)_linear_forwards] motion-reduce:hidden [[data-no-animation]_&]:hidden [[data-paused]_&]:[animation-play-state:paused]',
  },
  render: (args) => html`
    ${TW_COUNTDOWN} ${gallery(args, BANNER_SAMPLES, 'flex w-80 max-w-full flex-col gap-2')}
  `,
  play: inTestRunner(bannerPlay),
};

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  // No Tailwind at all: these rules are the whole design, ready to paste into your own
  // stylesheet.
  parameters: { tailwind: false },
  args: {
    variant: 'success',
    heading: 'File saved',
    description: 'Your changes have been saved.',
    duration: 5000,
    paused: true,
    outerClass: 'css-toast',
  },
  render: (args) => html`
    <style>
      .css-toast-gallery {
        display: flex;
        flex-direction: column;
        gap: 8px;
        width: min(320px, 100%);
      }
      .css-toast {
        position: relative;
        box-sizing: border-box;
        overflow: hidden;
        padding: 12px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow);
        font-size: 14px;
        line-height: 20px;
      }
      .css-toast[data-variant='info'] {
        border-color: var(--demo-info);
        background: var(--demo-info-soft);
      }
      .css-toast[data-variant='success'] {
        border-color: var(--demo-success);
        background: var(--demo-success-soft);
      }
      .css-toast[data-variant='warning'] {
        border-color: var(--demo-warning);
        background: var(--demo-warning-soft);
      }
      .css-toast[data-variant='error'] {
        border-color: var(--demo-danger);
        background: var(--demo-danger-soft);
      }
      .css-toast[data-state='entering'] {
        opacity: 0;
        translate: 0 8px;
      }
      .css-toast[data-state='leaving'] {
        opacity: 0;
      }
      /* A two-column grid: text stacked in the first column, the dismiss button in the
         corner, the empty parts taken out. */
      .css-toast [data-empty-tortilla-component-name='alert'] {
        display: grid;
        grid-template-columns: 1fr auto;
        column-gap: 12px;
        align-items: start;
      }
      .css-toast [data-part='icon']:empty,
      .css-toast [data-part='description']:empty,
      .css-toast [data-part='actions']:empty {
        display: none;
      }
      .css-toast [data-part='title'] {
        grid-column: 1;
        grid-row: 1;
        font-weight: 600;
      }
      .css-toast[data-variant='info'] [data-part='title'] {
        color: var(--demo-info-fg);
      }
      .css-toast[data-variant='success'] [data-part='title'] {
        color: var(--demo-success-fg);
      }
      .css-toast[data-variant='warning'] [data-part='title'] {
        color: var(--demo-warning-fg);
      }
      .css-toast[data-variant='error'] [data-part='title'] {
        color: var(--demo-danger-fg);
      }
      .css-toast [data-part='description'] {
        grid-column: 1;
        grid-row: 2;
        margin-top: 2px;
        font-size: 13px;
        line-height: 1.375;
        color: var(--demo-fg-muted);
      }
      .css-toast [data-part='actions'] {
        grid-column: 1;
        grid-row: 3;
        margin-top: 8px;
      }
      /* Pulled out by its own margin, the button takes no more height than the title's line,
         and its centre is the title's. */
      .css-toast [data-part='close-button'] {
        grid-column: 2;
        grid-row: 1;
        display: grid;
        place-items: center;
        box-sizing: border-box;
        width: 28px;
        height: 28px;
        margin: -4px;
        padding: 0;
        border: 0;
        border-radius: var(--demo-radius);
        background: transparent;
        color: var(--demo-fg-muted);
        font: inherit;
        line-height: 1;
        cursor: pointer;
      }
      .css-toast [data-part='close-button']:hover {
        background: var(--demo-emphasis);
        color: var(--demo-fg);
      }
      .css-toast [data-part='action-button'] {
        display: inline-flex;
        align-items: center;
        box-sizing: border-box;
        height: 32px;
        margin: 0;
        padding: 0 10px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
        color: var(--demo-fg);
        font: inherit;
        font-size: 14px;
        font-weight: 500;
        line-height: 20px;
        cursor: pointer;
      }
      .css-toast [data-part='action-button']:hover {
        background: var(--demo-muted);
      }
      .css-toast [data-part='close-button']:focus-visible,
      .css-toast [data-part='action-button']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      /* The countdown, in the variant's colour, run down for the toast's own duration and
         frozen while paused. It is motion: drawn only for a reader who has not asked for
         less. */
      .css-toast [data-part='progress-bar'] {
        display: none;
      }
      @media (prefers-reduced-motion: no-preference) {
        .css-toast:not([data-no-animation]) {
          transition:
            opacity 0.2s cubic-bezier(0.4, 0, 0.2, 1),
            translate 0.2s cubic-bezier(0.4, 0, 0.2, 1);
        }
        .css-toast:not([data-no-animation]) > [data-part='progress-bar'] {
          position: absolute;
          inset-inline: 0;
          bottom: 0;
          display: block;
          height: 4px;
          transform-origin: left;
          animation: css-toast-countdown var(--empty-tortilla-toast-duration) linear forwards;
        }
        .css-toast:not([data-no-animation]) > [data-part='progress-bar']:dir(rtl) {
          transform-origin: right;
        }
        .css-toast[data-variant='info'] > [data-part='progress-bar'] {
          background: var(--demo-info);
        }
        .css-toast[data-variant='success'] > [data-part='progress-bar'] {
          background: var(--demo-success);
        }
        .css-toast[data-variant='warning'] > [data-part='progress-bar'] {
          background: var(--demo-warning);
        }
        .css-toast[data-variant='error'] > [data-part='progress-bar'] {
          background: var(--demo-danger);
        }
        .css-toast[data-paused] > [data-part='progress-bar'] {
          animation-play-state: paused;
        }
      }
      @keyframes css-toast-countdown {
        from {
          transform: scaleX(1);
        }
        to {
          transform: scaleX(0);
        }
      }
    </style>
    ${gallery(args, BANNER_SAMPLES, 'css-toast-gallery')}
  `,
  play: inTestRunner(bannerPlay),
};

const snackbarPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  expect(
    canvasElement.querySelectorAll('[data-empty-tortilla-component-name="toast"]'),
  ).toHaveLength(2);
  expect(canvas.getByRole('button', { name: 'Undo' })).toBeInTheDocument();
  // Persistent: no countdown on either.
  expect(canvasElement.querySelector('[data-part="progress-bar"]')).toBeNull();
};

export const TailwindSnackbar: Story = {
  name: 'Tailwind — Snackbar',
  parameters: { tailwind: true },
  args: {
    variant: 'info',
    heading: 'Message archived',
    description: '',
    actionLabel: 'Undo',
    duration: 0,
    outerClass: [
      'rounded-lg bg-fg py-2 ps-4 pe-2 font-sans text-canvas shadow-lg',
      'data-[state=entering]:translate-y-2 data-[state=entering]:opacity-0 data-[state=leaving]:opacity-0 motion-safe:transition-[opacity,translate] motion-safe:duration-200 data-[no-animation]:transition-none',
      // One line: the title takes the room, the action and the dismiss button sit at the end;
      // a description, when there is one, goes under the title.
      '[&_[data-empty-tortilla-component-name=alert]]:grid [&_[data-empty-tortilla-component-name=alert]]:grid-cols-[1fr_auto_auto] [&_[data-empty-tortilla-component-name=alert]]:items-center [&_[data-empty-tortilla-component-name=alert]]:gap-x-1',
      '[&_[data-part=icon]:empty]:hidden [&_[data-part=description]:empty]:hidden [&_[data-part=actions]:empty]:hidden',
      '[&_[data-part=actions]]:col-start-2 [&_[data-part=actions]]:row-start-1',
    ].join(' '),
    titleClass: 'col-start-1 row-start-1 py-1.5 pe-2 text-sm font-medium',
    descriptionClass: 'col-start-1 row-start-2 pb-1.5 text-[13px] leading-snug',
    closeButtonClass:
      'col-start-3 row-start-1 grid size-8 place-items-center rounded-full text-sm leading-none hover:bg-fg-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-canvas',
    actionButtonClass:
      'inline-flex h-8 items-center rounded-md px-2.5 text-sm font-semibold hover:bg-fg-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-canvas',
    progressBarClass: 'hidden',
  },
  render: (args) => gallery(args, SNACKBAR_SAMPLES, 'flex w-full max-w-sm flex-col gap-2'),
  play: inTestRunner(snackbarPlay),
};

export const CSSSnackbar: Story = {
  name: 'CSS — Snackbar',
  parameters: { tailwind: false },
  args: {
    variant: 'info',
    heading: 'Message archived',
    description: '',
    actionLabel: 'Undo',
    duration: 0,
    outerClass: 'css-snackbar',
  },
  render: (args) => html`
    <style>
      .css-snackbar-gallery {
        display: flex;
        flex-direction: column;
        gap: 8px;
        width: 100%;
        max-width: 384px;
      }
      .css-snackbar {
        box-sizing: border-box;
        padding-block: 8px;
        padding-inline: 16px 8px;
        border-radius: var(--demo-radius-lg);
        background: var(--demo-fg);
        box-shadow: var(--demo-shadow-lg);
        color: var(--demo-bg);
        font-size: 14px;
        line-height: 20px;
      }
      .css-snackbar[data-state='entering'] {
        opacity: 0;
        translate: 0 8px;
      }
      .css-snackbar[data-state='leaving'] {
        opacity: 0;
      }
      @media (prefers-reduced-motion: no-preference) {
        .css-snackbar:not([data-no-animation]) {
          transition:
            opacity 0.2s cubic-bezier(0.4, 0, 0.2, 1),
            translate 0.2s cubic-bezier(0.4, 0, 0.2, 1);
        }
      }
      /* One line: the title takes the room, the action and the dismiss button sit at the
         end; a description, when there is one, goes under the title. */
      .css-snackbar [data-empty-tortilla-component-name='alert'] {
        display: grid;
        grid-template-columns: 1fr auto auto;
        align-items: center;
        column-gap: 4px;
      }
      .css-snackbar [data-part='icon']:empty,
      .css-snackbar [data-part='description']:empty,
      .css-snackbar [data-part='actions']:empty,
      .css-snackbar [data-part='progress-bar'] {
        display: none;
      }
      .css-snackbar [data-part='title'] {
        grid-column: 1;
        grid-row: 1;
        padding-block: 6px;
        padding-inline-end: 8px;
        font-weight: 500;
      }
      .css-snackbar [data-part='description'] {
        grid-column: 1;
        grid-row: 2;
        padding-bottom: 6px;
        font-size: 13px;
        line-height: 1.375;
      }
      .css-snackbar [data-part='actions'] {
        grid-column: 2;
        grid-row: 1;
      }
      .css-snackbar [data-part='action-button'],
      .css-snackbar [data-part='close-button'] {
        box-sizing: border-box;
        margin: 0;
        border: 0;
        background: transparent;
        color: inherit;
        font: inherit;
        cursor: pointer;
      }
      .css-snackbar [data-part='action-button'] {
        display: inline-flex;
        align-items: center;
        height: 32px;
        padding: 0 10px;
        border-radius: var(--demo-radius);
        font-weight: 600;
      }
      .css-snackbar [data-part='close-button'] {
        grid-column: 3;
        grid-row: 1;
        display: grid;
        place-items: center;
        width: 32px;
        height: 32px;
        padding: 0;
        border-radius: 9999px;
        line-height: 1;
      }
      /* On the inverse surface: a hover fill and a focus ring that show on it. */
      .css-snackbar [data-part='action-button']:hover,
      .css-snackbar [data-part='close-button']:hover {
        background: var(--demo-fg-hover);
      }
      .css-snackbar [data-part='action-button']:focus-visible,
      .css-snackbar [data-part='close-button']:focus-visible {
        outline: 2px solid var(--demo-bg);
        outline-offset: 2px;
      }
    </style>
    ${gallery(args, SNACKBAR_SAMPLES, 'css-snackbar-gallery')}
  `,
  play: inTestRunner(snackbarPlay),
};
