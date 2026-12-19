import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Overlay/Alert Dialog',
  component: 'empty-tortilla-alert-dialog',
  tags: ['autodocs'],
  args: {
    disableAnimations: false,
    heading: 'Delete item?',
    onEmptyTortillaAlertDialogOpen: fn(),
    onEmptyTortillaAlertDialogClose: fn(),
  },
  argTypes: {
    open: { control: 'boolean' },
    defaultOpen: { control: 'boolean' },
    heading: { control: 'text' },
    description: { control: 'text' },
    closeOnOverlayClick: { control: 'boolean' },
    closeOnEscape: { control: 'boolean' },
    hideCloseButton: { control: 'boolean' },
    closeLabel: { control: 'text' },
    initialFocus: { control: 'text' },
    disableAnimations: { control: 'boolean' },
    overlayClass: { control: 'text' },
    panelClass: { control: 'text' },
    headerClass: { control: 'text' },
    titleClass: { control: 'text' },
    descriptionClass: { control: 'text' },
    closeButtonClass: { control: 'text' },
    footerClass: { control: 'text' },
    bodyClass: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

/** Every prop bound through args so any story's Controls panel works. */
const renderAlertDialog = (args: Record<string, any>, slot: ReturnType<typeof html>) => html`
  <empty-tortilla-alert-dialog
    .open=${args.open}
    .defaultOpen=${args.defaultOpen}
    .heading=${args.heading ?? 'Delete item?'}
    .description=${args.description}
    .closeLabel=${args.closeLabel}
    .initialFocus=${args.initialFocus}
    ?close-on-overlay-click=${Boolean(args.closeOnOverlayClick)}
    ?close-on-escape=${Boolean(args.closeOnEscape)}
    .hideCloseButton=${args.hideCloseButton ?? true}
    ?disable-animations=${Boolean(args.disableAnimations)}
    .overlayClass=${args.overlayClass}
    .panelClass=${args.panelClass}
    .headerClass=${args.headerClass}
    .titleClass=${args.titleClass}
    .descriptionClass=${args.descriptionClass}
    .closeButtonClass=${args.closeButtonClass}
    .footerClass=${args.footerClass}
    .bodyClass=${args.bodyClass}
    @emptyTortillaAlertDialogOpen="${args.onEmptyTortillaAlertDialogOpen}"
    @emptyTortillaAlertDialogClose="${args.onEmptyTortillaAlertDialogClose}"
  >
    ${slot}
  </empty-tortilla-alert-dialog>
`;

// A page-level handler for the raw (unstyled) stories: any button inside the
// dialog's footer that carries `data-action="close"` calls hide() on its
// nearest empty-tortilla-alert-dialog ancestor. This mirrors how a consumer
// would wire their own Cancel/Confirm buttons — the component itself never
// auto-closes on click, non-dismissable is the whole point.
const closeOnFooterClick = (e: Event) => {
  const target = e.target as HTMLElement;
  if (target.closest('[data-action="close"]')) {
    (target.closest('empty-tortilla-alert-dialog') as any)?.hide();
  }
};

// ── Default (unstyled) ─────────────────────────────────────────────────────

/**
 * Bare by design: a trigger button and, once open, a heading, a paragraph and two footer
 * buttons, with no classes and no stylesheet. Only the footer's buttons close it.
 */
export const Default: Story = {
  args: {
    heading: 'Delete item?',
  },
  render: (args) =>
    renderAlertDialog(
      args,
      html`
        <button slot="trigger">Delete</button>
        <p>This action cannot be undone. All data will be permanently removed.</p>
        <div slot="footer" @click="${closeOnFooterClick}">
          <button data-action="close">Cancel</button>
          <button data-action="close">Delete</button>
        </div>
      `,
    ),
  play: inTestRunner(async ({ args, canvasElement }) => {
    // Scoped to the trigger element directly — the footer also has a "Delete"
    // button once open, so a text query would be ambiguous.
    await userEvent.click(canvasElement.querySelector('[slot="trigger"]')!);
    expect(args.onEmptyTortillaAlertDialogOpen).toHaveBeenCalledOnce();
    await waitFor(() => {
      expect(canvasElement.querySelector('[data-part="overlay"]')).not.toHaveAttribute('hidden');
    });
    // No header close (X) button by default — only the footer's actions can close it.
    expect(canvasElement.querySelector('[data-part="close-button"]')).toBeNull();
  }),
};

// ── Dismissable override ────────────────────────────────────────────────────

export const DismissableOverride: Story = {
  name: 'Dismissable — opted back in',
  args: {
    heading: 'Discard draft?',
    closeOnOverlayClick: true,
    closeOnEscape: true,
    hideCloseButton: false,
  },
  render: (args) =>
    renderAlertDialog(
      args,
      html`
        <button slot="trigger">Discard</button>
        <p>
          You have unsaved changes. This dialog opts back into overlay-click/Escape/close-button
          dismissal — off by default for every alert dialog, on here via explicit props.
        </p>
        <div slot="footer" style="display:flex;gap:8px;justify-content:flex-end;margin-top:16px;">
          <button data-action="close" @click="${closeOnFooterClick}">Keep editing</button>
          <button data-action="close" @click="${closeOnFooterClick}">Discard</button>
        </div>
      `,
    ),
  play: inTestRunner(async ({ args, canvasElement }) => {
    // Scoped to the trigger element directly — the footer also has a
    // "Discard" button once open, so a text query would be ambiguous.
    await userEvent.click(canvasElement.querySelector('[slot="trigger"]')!);
    expect(args.onEmptyTortillaAlertDialogOpen).toHaveBeenCalledOnce();
    await waitFor(() => {
      expect(canvasElement.querySelector('[data-part="close-button"]')).not.toBeNull();
    });
  }),
};

// ── Controlled ─────────────────────────────────────────────────────────────

export const Controlled: Story = {
  // `open` is deliberately left unbound here — this story's whole point is
  // toggling it imperatively via the buttons below, not via a static arg.
  args: { heading: 'Controlled Alert Dialog' },
  render: (args) => {
    const openDialog = (e: Event) => {
      const dialog = (e.target as HTMLElement)
        .closest('div')!
        .parentElement!.querySelector('empty-tortilla-alert-dialog') as any;
      if (dialog) dialog.open = true;
    };
    const closeDialog = (e: Event) => {
      const dialog = (e.target as HTMLElement)
        .closest('div')!
        .parentElement!.querySelector('empty-tortilla-alert-dialog') as any;
      if (dialog) dialog.open = false;
    };
    return html`
      <div style="display:flex;flex-direction:column;gap:8px;align-items:flex-start;">
        <div style="display:flex;gap:8px;">
          <button @click="${openDialog}">Open via prop</button>
          <button @click="${closeDialog}">Close via prop</button>
        </div>
        ${renderAlertDialog(
          args,
          html`
            <p>This alert dialog is controlled externally via the open prop.</p>
            <div
              slot="footer"
              style="display:flex;gap:8px;justify-content:flex-end;margin-top:16px;"
            >
              <button data-action="close" @click="${closeOnFooterClick}">OK</button>
            </div>
          `,
        )}
      </div>
    `;
  },
  play: inTestRunner(async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByText('Open via prop'));
    await waitFor(() => {
      expect(args.onEmptyTortillaAlertDialogOpen).toHaveBeenCalledOnce();
    });
    await userEvent.click(canvas.getByText('Close via prop'));
    await waitFor(() => {
      expect(args.onEmptyTortillaAlertDialogClose).toHaveBeenCalledOnce();
    });
  }),
};

// ── Tailwind Styled ────────────────────────────────────────────────────────

// The styled stories' buttons: 36 px high with 12 px of inline padding, and a 1 px border on
// every kind (transparent on a filled one), so a row of them shares one height and baseline.
const TW_BUTTON =
  'inline-flex h-9 cursor-pointer items-center justify-center rounded-md border px-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';
const TW_SECONDARY = `${TW_BUTTON} border-line-strong bg-surface text-fg hover:bg-muted`;
const TW_DANGER = `${TW_BUTTON} border-transparent bg-danger text-on-danger hover:bg-danger-hover`;
const TW_PRIMARY = `${TW_BUTTON} border-transparent bg-accent text-on-accent hover:bg-accent-hover`;

/** The same buttons for the `CSS — …` twins, scoped under the demo's root class. */
const cssButtons = (root: string) => `
  .${root} .css-btn {
    appearance: none;
    box-sizing: border-box;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    height: 36px;
    margin: 0;
    padding: 0 12px;
    border: 1px solid transparent;
    border-radius: var(--demo-radius);
    font: inherit;
    font-size: 14px;
    line-height: 20px;
    font-weight: 500;
    cursor: pointer;
  }
  .${root} .css-btn:focus-visible {
    outline: 2px solid var(--demo-ring);
    outline-offset: 2px;
  }
  .${root} .css-btn-secondary {
    border-color: var(--demo-line-strong);
    background: var(--demo-surface);
    color: var(--demo-fg);
  }
  .${root} .css-btn-secondary:hover {
    background: var(--demo-muted);
  }
  .${root} .css-btn-danger {
    background: var(--demo-danger);
    color: var(--demo-on-danger);
  }
  .${root} .css-btn-danger:hover {
    background: var(--demo-danger-hover);
  }
  .${root} .css-btn-primary {
    background: var(--demo-accent);
    color: var(--demo-on-accent);
  }
  .${root} .css-btn-primary:hover {
    background: var(--demo-accent-hover);
  }
`;

const STYLED_ARGS = {
  heading: 'Delete project?',
  description: 'This will permanently delete the project and all of its data.',
};

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    ...STYLED_ARGS,
    overlayClass:
      'fixed inset-0 z-50 flex items-center justify-center bg-overlay p-4 backdrop-blur-[2px]',
    panelClass: 'w-full max-w-md rounded-xl border border-line bg-surface p-6 shadow-lg',
    headerClass:
      "flex items-center gap-3 before:flex before:size-10 before:flex-none before:items-center before:justify-center before:rounded-full before:bg-danger-soft before:text-lg before:text-danger-fg before:content-['⚠']",
    titleClass: 'm-0 text-lg font-semibold text-fg',
    descriptionClass: 'mt-3 text-sm text-fg-muted',
    footerClass: 'mt-6 flex flex-wrap justify-end gap-2',
  },
  render: (args) =>
    renderAlertDialog(
      args,
      html`
        <button slot="trigger" class=${TW_SECONDARY}>Delete project</button>
        <div slot="footer" style="display:contents" @click="${closeOnFooterClick}">
          <button data-action="close" class=${TW_SECONDARY}>Cancel</button>
          <button data-action="close" class=${TW_DANGER}>Delete</button>
        </div>
      `,
    ),
  play: inTestRunner(async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByText('Delete project'));
    expect(args.onEmptyTortillaAlertDialogOpen).toHaveBeenCalledOnce();
    await waitFor(() => {
      expect(canvasElement.querySelector('[data-part="overlay"]')).not.toHaveAttribute('hidden');
    });
  }),
};

// ── CSS Styled ─────────────────────────────────────────────────────────────

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  args: { ...STYLED_ARGS },
  render: (args) => html`
    <style>
      .css-alert-dialog-demo [data-part='overlay'] {
        position: fixed;
        inset: 0;
        z-index: 50;
        display: flex;
        align-items: center;
        justify-content: center;
        box-sizing: border-box;
        padding: 16px;
        background: var(--demo-overlay);
        backdrop-filter: blur(2px);
      }
      .css-alert-dialog-demo [data-part='overlay'][hidden] {
        display: none;
      }
      .css-alert-dialog-demo [data-part='panel'] {
        box-sizing: border-box;
        width: 100%;
        max-width: 28rem;
        padding: 24px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-xl);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-lg);
      }
      .css-alert-dialog-demo [data-part='header'] {
        display: flex;
        align-items: center;
        gap: 12px;
      }
      .css-alert-dialog-demo [data-part='header']::before {
        content: '⚠';
        flex: none;
        width: 40px;
        height: 40px;
        border-radius: 9999px;
        background: var(--demo-danger-soft);
        color: var(--demo-danger-fg);
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 18px;
        line-height: 28px;
      }
      .css-alert-dialog-demo [data-part='title'] {
        margin: 0;
        font-size: 18px;
        line-height: 28px;
        font-weight: 600;
        color: var(--demo-fg);
      }
      .css-alert-dialog-demo [data-part='description'] {
        margin: 12px 0 0;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg-muted);
      }
      .css-alert-dialog-demo [data-part='footer'] {
        display: flex;
        flex-wrap: wrap;
        justify-content: flex-end;
        gap: 8px;
        margin-top: 24px;
      }
      ${cssButtons('css-alert-dialog-demo')}
    </style>
    <div class="css-alert-dialog-demo">
      ${renderAlertDialog(
        args,
        html`
          <button slot="trigger" class="css-btn css-btn-secondary">Delete project</button>
          <div slot="footer" style="display:contents" @click="${closeOnFooterClick}">
            <button data-action="close" class="css-btn css-btn-secondary">Cancel</button>
            <button data-action="close" class="css-btn css-btn-danger">Delete</button>
          </div>
        `,
      )}
    </div>
  `,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvasElement.querySelector('[slot="trigger"]')!);
    expect(args.onEmptyTortillaAlertDialogOpen).toHaveBeenCalledOnce();
    await waitFor(() => {
      expect(canvas.getByText(STYLED_ARGS.description)).toBeVisible();
    });
  }),
};

// ── Dismissable (close button, Escape, backdrop) ───────────────────────────
// The opted-back-in variation: a header close (X) button sits at the end of the title row, and
// Escape or a backdrop click also leave. For a low-stakes confirmation such as discarding a
// draft, where leaving without choosing is a safe "keep editing".

const dismissPlay = async ({
  args,
  canvasElement,
}: {
  args: Record<string, any>;
  canvasElement: HTMLElement;
}) => {
  await userEvent.click(canvasElement.querySelector('[slot="trigger"]')!);
  expect(args.onEmptyTortillaAlertDialogOpen).toHaveBeenCalledOnce();
  const close = await waitFor(() => {
    const btn = canvasElement.querySelector<HTMLElement>('[data-part="close-button"]');
    expect(btn).not.toBeNull();
    return btn!;
  });
  expect(close).toHaveAccessibleName('Close');
  await userEvent.click(close);
  await waitFor(() => expect(args.onEmptyTortillaAlertDialogClose).toHaveBeenCalledOnce());
};

export const TailwindDismissable: Story = {
  name: 'Tailwind — Dismissable',
  parameters: { tailwind: true },
  args: {
    heading: 'Discard draft?',
    description: 'Your reply has not been sent. Discarding it cannot be undone.',
    closeOnOverlayClick: true,
    closeOnEscape: true,
    hideCloseButton: false,
    closeLabel: 'Close',
    overlayClass:
      'fixed inset-0 z-50 flex items-center justify-center bg-overlay p-4 backdrop-blur-[2px]',
    panelClass: 'w-full max-w-md rounded-xl border border-line bg-surface p-6 shadow-lg',
    headerClass:
      "flex items-center gap-3 before:flex before:size-10 before:flex-none before:items-center before:justify-center before:rounded-full before:bg-danger-soft before:text-lg before:text-danger-fg before:content-['⚠']",
    titleClass: 'm-0 min-w-0 flex-1 text-lg font-semibold text-fg',
    closeButtonClass:
      '-me-2 inline-flex size-8 flex-none cursor-pointer items-center justify-center rounded-md text-sm text-fg-muted hover:bg-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
    descriptionClass: 'mt-3 text-sm text-fg-muted',
    footerClass: 'mt-6 flex flex-wrap justify-end gap-2',
  },
  render: (args) =>
    renderAlertDialog(
      args,
      html`
        <button slot="trigger" aria-haspopup="dialog" class=${TW_SECONDARY}>Discard draft</button>
        <div slot="footer" style="display:contents" @click="${closeOnFooterClick}">
          <button data-action="close" class=${TW_SECONDARY}>Keep editing</button>
          <button data-action="close" class=${TW_DANGER}>Discard</button>
        </div>
      `,
    ),
  play: inTestRunner(dismissPlay),
};

export const CSSDismissable: Story = {
  name: 'CSS — Dismissable',
  parameters: { tailwind: false },
  args: {
    heading: 'Discard draft?',
    description: 'Your reply has not been sent. Discarding it cannot be undone.',
    closeOnOverlayClick: true,
    closeOnEscape: true,
    hideCloseButton: false,
    closeLabel: 'Close',
  },
  render: (args) => html`
    <style>
      .css-alert-dialog-dismiss [data-part='overlay'] {
        position: fixed;
        inset: 0;
        z-index: 50;
        display: flex;
        align-items: center;
        justify-content: center;
        box-sizing: border-box;
        padding: 16px;
        background: var(--demo-overlay);
        backdrop-filter: blur(2px);
      }
      .css-alert-dialog-dismiss [data-part='overlay'][hidden] {
        display: none;
      }
      .css-alert-dialog-dismiss [data-part='panel'] {
        box-sizing: border-box;
        width: 100%;
        max-width: 28rem;
        padding: 24px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-xl);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-lg);
      }
      .css-alert-dialog-dismiss [data-part='header'] {
        display: flex;
        align-items: center;
        gap: 12px;
      }
      .css-alert-dialog-dismiss [data-part='header']::before {
        content: '⚠';
        flex: none;
        width: 40px;
        height: 40px;
        border-radius: 9999px;
        background: var(--demo-danger-soft);
        color: var(--demo-danger-fg);
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 18px;
        line-height: 28px;
      }
      .css-alert-dialog-dismiss [data-part='title'] {
        flex: 1;
        min-width: 0;
        margin: 0;
        font-size: 18px;
        line-height: 28px;
        font-weight: 600;
        color: var(--demo-fg);
      }
      .css-alert-dialog-dismiss [data-part='close-button'] {
        appearance: none;
        display: inline-flex;
        flex: none;
        align-items: center;
        justify-content: center;
        box-sizing: border-box;
        width: 32px;
        height: 32px;
        margin: 0;
        margin-inline-end: -8px;
        padding: 0;
        border: 0;
        border-radius: var(--demo-radius);
        background: transparent;
        color: var(--demo-fg-muted);
        font: inherit;
        font-size: 14px;
        line-height: 20px;
        cursor: pointer;
      }
      .css-alert-dialog-dismiss [data-part='close-button']:hover {
        background: var(--demo-muted);
        color: var(--demo-fg);
      }
      .css-alert-dialog-dismiss [data-part='close-button']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .css-alert-dialog-dismiss [data-part='description'] {
        margin: 12px 0 0;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg-muted);
      }
      .css-alert-dialog-dismiss [data-part='footer'] {
        display: flex;
        flex-wrap: wrap;
        justify-content: flex-end;
        gap: 8px;
        margin-top: 24px;
      }
      ${cssButtons('css-alert-dialog-dismiss')}
    </style>
    <div class="css-alert-dialog-dismiss">
      ${renderAlertDialog(
        args,
        html`
          <button slot="trigger" aria-haspopup="dialog" class="css-btn css-btn-secondary">
            Discard draft
          </button>
          <div slot="footer" style="display:contents" @click="${closeOnFooterClick}">
            <button data-action="close" class="css-btn css-btn-secondary">Keep editing</button>
            <button data-action="close" class="css-btn css-btn-danger">Discard</button>
          </div>
        `,
      )}
    </div>
  `,
  play: inTestRunner(dismissPlay),
};

// ── Without a trigger (opened by the app) ──────────────────────────────────
// No trigger slot: the page opens the dialog itself by setting open, here on an idle timeout
// (the button stands in for the timer). Only the footer's actions close it, as with every
// alert dialog.

const openFromPage = (e: Event) => {
  const root = (e.currentTarget as HTMLElement).closest('[data-session-demo]');
  const dialog = root?.querySelector('empty-tortilla-alert-dialog') as any;
  if (dialog) dialog.open = true;
};

const sessionPlay = async ({
  args,
  canvasElement,
}: {
  args: Record<string, any>;
  canvasElement: HTMLElement;
}) => {
  const canvas = within(canvasElement);
  expect(canvasElement.querySelector('[slot="trigger"]')).toBeNull();
  const opener = canvas.getByRole('button', { name: 'Simulate idle timeout' });
  await userEvent.click(opener);
  await waitFor(() => expect(args.onEmptyTortillaAlertDialogOpen).toHaveBeenCalledOnce());
  await userEvent.click(await canvas.findByRole('button', { name: 'Stay signed in' }));
  await waitFor(() => expect(args.onEmptyTortillaAlertDialogClose).toHaveBeenCalledOnce());
  await waitFor(() =>
    expect(canvasElement.querySelector('[data-part="overlay"]')).toHaveAttribute('hidden'),
  );
};

export const TailwindWithoutTrigger: Story = {
  name: 'Tailwind — Without a trigger',
  parameters: { tailwind: true },
  args: {
    heading: 'Still there?',
    description: 'You have been inactive for a while. Stay signed in to keep your unsaved changes.',
    overlayClass:
      'fixed inset-0 z-50 flex items-center justify-center bg-overlay p-4 backdrop-blur-[2px]',
    panelClass: 'w-full max-w-md rounded-xl border border-line bg-surface p-6 shadow-lg',
    headerClass:
      "flex items-center gap-3 before:flex before:size-10 before:flex-none before:items-center before:justify-center before:rounded-full before:bg-warning-soft before:text-lg before:font-bold before:text-warning-fg before:content-['!']",
    titleClass: 'm-0 text-lg font-semibold text-fg',
    descriptionClass: 'mt-3 text-sm text-fg-muted',
    footerClass: 'mt-6 flex flex-wrap justify-end gap-2',
  },
  render: (args) => html`
    <div data-session-demo class="flex max-w-md flex-col items-start gap-3">
      <p class="m-0 text-sm text-fg-muted">
        The app opens this dialog itself when the session is about to time out.
      </p>
      <button aria-haspopup="dialog" class=${TW_SECONDARY} @click=${openFromPage}>
        Simulate idle timeout
      </button>
      ${renderAlertDialog(
        args,
        html`
          <div slot="footer" style="display:contents" @click="${closeOnFooterClick}">
            <button data-action="close" class=${TW_SECONDARY}>Sign out</button>
            <button data-action="close" class=${TW_PRIMARY}>Stay signed in</button>
          </div>
        `,
      )}
    </div>
  `,
  play: inTestRunner(sessionPlay),
};

export const CSSWithoutTrigger: Story = {
  name: 'CSS — Without a trigger',
  parameters: { tailwind: false },
  args: {
    heading: 'Still there?',
    description: 'You have been inactive for a while. Stay signed in to keep your unsaved changes.',
  },
  render: (args) => html`
    <style>
      .css-alert-dialog-session {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 12px;
        max-width: 28rem;
      }
      .css-alert-dialog-session .css-hint {
        margin: 0;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg-muted);
      }
      .css-alert-dialog-session [data-part='overlay'] {
        position: fixed;
        inset: 0;
        z-index: 50;
        display: flex;
        align-items: center;
        justify-content: center;
        box-sizing: border-box;
        padding: 16px;
        background: var(--demo-overlay);
        backdrop-filter: blur(2px);
      }
      .css-alert-dialog-session [data-part='overlay'][hidden] {
        display: none;
      }
      .css-alert-dialog-session [data-part='panel'] {
        box-sizing: border-box;
        width: 100%;
        max-width: 28rem;
        padding: 24px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-xl);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-lg);
      }
      .css-alert-dialog-session [data-part='header'] {
        display: flex;
        align-items: center;
        gap: 12px;
      }
      .css-alert-dialog-session [data-part='header']::before {
        content: '!';
        flex: none;
        width: 40px;
        height: 40px;
        border-radius: 9999px;
        background: var(--demo-warning-soft);
        color: var(--demo-warning-fg);
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 18px;
        line-height: 28px;
        font-weight: 700;
      }
      .css-alert-dialog-session [data-part='title'] {
        margin: 0;
        font-size: 18px;
        line-height: 28px;
        font-weight: 600;
        color: var(--demo-fg);
      }
      .css-alert-dialog-session [data-part='description'] {
        margin: 12px 0 0;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg-muted);
      }
      .css-alert-dialog-session [data-part='footer'] {
        display: flex;
        flex-wrap: wrap;
        justify-content: flex-end;
        gap: 8px;
        margin-top: 24px;
      }
      ${cssButtons('css-alert-dialog-session')}
    </style>
    <div class="css-alert-dialog-session" data-session-demo>
      <p class="css-hint">
        The app opens this dialog itself when the session is about to time out.
      </p>
      <button aria-haspopup="dialog" class="css-btn css-btn-secondary" @click=${openFromPage}>
        Simulate idle timeout
      </button>
      ${renderAlertDialog(
        args,
        html`
          <div slot="footer" style="display:contents" @click="${closeOnFooterClick}">
            <button data-action="close" class="css-btn css-btn-secondary">Sign out</button>
            <button data-action="close" class="css-btn css-btn-primary">Stay signed in</button>
          </div>
        `,
      )}
    </div>
  `,
  play: inTestRunner(sessionPlay),
};
