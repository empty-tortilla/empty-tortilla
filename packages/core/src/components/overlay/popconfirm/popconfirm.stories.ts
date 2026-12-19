import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner, themeColor } from '../../../story-utils';

const meta: Meta = {
  title: 'Overlay/Popconfirm',
  component: 'empty-tortilla-popconfirm',
  tags: ['autodocs'],
  args: {
    cancelLabel: 'Cancel',
    confirmLabel: 'Delete',
    description: 'This cannot be undone.',
    heading: 'Delete this row?',
    initialFocus: 'cancel',
    offset: 8,
    pendingOnConfirm: false,
    placement: 'top',
    onEmptyTortillaPopconfirmConfirm: fn(),
    onEmptyTortillaPopconfirmCancel: fn(),
    onEmptyTortillaPopconfirmOpen: fn(),
    onEmptyTortillaPopconfirmClose: fn(),
    strategy: 'absolute',
  },
  argTypes: {
    open: { control: 'boolean' },
    defaultOpen: { control: 'boolean' },
    strategy: { control: 'inline-radio', options: ['absolute', 'fixed'] },
    zIndex: { control: 'number' },
    heading: { control: 'text' },
    description: { control: 'text' },
    confirmLabel: { control: 'text' },
    cancelLabel: { control: 'text' },
    initialFocus: { control: 'inline-radio', options: ['cancel', 'confirm'] },
    pendingOnConfirm: { control: 'boolean' },
    placement: {
      control: 'select',
      options: ['top', 'bottom', 'left', 'right', 'start', 'end'],
    },
    offset: { control: 'number' },
    outerClass: { control: 'text' },
    panelClass: { control: 'text' },
    promptClass: { control: 'text' },
    headingClass: { control: 'text' },
    descriptionClass: { control: 'text' },
    actionsClass: { control: 'text' },
    confirmButtonClass: { control: 'text' },
    cancelButtonClass: { control: 'text' },
  },
};
export default meta;
type Story = StoryObj;

/** Every prop bound through args so any story's Controls panel works. */
const render = (args: Record<string, any>, trigger?: unknown) => html`
  <empty-tortilla-popconfirm
    .open=${args.open ?? false}
    .defaultOpen=${args.defaultOpen}
    .strategy=${args.strategy ?? 'absolute'}
    .zIndex=${args.zIndex}
    .heading=${args.heading ?? 'Delete this row?'}
    .description=${args.description ?? 'This cannot be undone.'}
    .confirmLabel=${args.confirmLabel ?? 'Delete'}
    .cancelLabel=${args.cancelLabel ?? 'Cancel'}
    .initialFocus=${args.initialFocus ?? 'cancel'}
    .pendingOnConfirm=${args.pendingOnConfirm ?? false}
    .placement=${args.placement ?? 'top'}
    .offset=${args.offset ?? 8}
    .outerClass=${args.outerClass}
    .panelClass=${args.panelClass}
    .promptClass=${args.promptClass}
    .headingClass=${args.headingClass}
    .descriptionClass=${args.descriptionClass}
    .actionsClass=${args.actionsClass}
    .confirmButtonClass=${args.confirmButtonClass}
    .cancelButtonClass=${args.cancelButtonClass}
    @emptyTortillaPopconfirmConfirm=${args.onEmptyTortillaPopconfirmConfirm}
    @emptyTortillaPopconfirmCancel=${args.onEmptyTortillaPopconfirmCancel}
    @emptyTortillaPopconfirmOpen=${args.onEmptyTortillaPopconfirmOpen}
    @emptyTortillaPopconfirmClose=${args.onEmptyTortillaPopconfirmClose}
  >
    ${trigger ??
    html`<empty-tortilla-button slot="trigger" label="Delete"></empty-tortilla-button>`}
  </empty-tortilla-popconfirm>
`;

/**
 * The prompt plus a line under it that names the last answer, so the outcome of a press is
 * visible on the canvas as well as in the Actions panel.
 */
const renderWithAnswer = (args: Record<string, any>) => {
  const show = (e: Event, text: string) => {
    const out = (e.currentTarget as HTMLElement).parentElement!.querySelector('[data-answer]');
    if (out) out.textContent = text;
  };
  return html`<div>
    ${render({
      ...args,
      onEmptyTortillaPopconfirmConfirm: (e: Event) => {
        args.onEmptyTortillaPopconfirmConfirm?.(e);
        show(e, 'Last answer: confirm');
      },
      onEmptyTortillaPopconfirmCancel: (e: CustomEvent<{ reason: string }>) => {
        args.onEmptyTortillaPopconfirmCancel?.(e);
        show(e, `Last answer: cancel, reason "${e.detail.reason}"`);
      },
    })}
    <p data-answer aria-live="polite">Last answer: none yet</p>
  </div>`;
};

// ── Unstyled ───────────────────────────────────────────────────────────────
// A trigger and a bare prompt. The roles, the focus order and the two dismissal
// reasons are all already correct here; only the chrome is missing.

/**
 * Bare by design: a trigger and, once open, the prompt with its two buttons, with no classes and
 * no stylesheet.
 */
export const Default: Story = {
  render: (args) => render(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Delete' }));
    // alertdialog, not dialog: a screen reader announces its description on open.
    const prompt = await waitFor(() => canvas.getByRole('alertdialog'));
    expect(prompt).toHaveAccessibleName('Delete this row?');
    expect(prompt).toHaveAccessibleDescription('This cannot be undone.');
  }),
};

/**
 * Focus starts on **cancel**, the safe option. `popover` would focus whichever control happens
 * to come first in the panel — so a reflexive `Enter` on a destructive prompt would carry the
 * action out. Try it: press Delete, then Enter straight away; the line below reads "cancel".
 */
export const FocusStartsSafe: Story = {
  name: 'Focus starts on the safe action',
  render: (args) => renderWithAnswer(args),
  play: inTestRunner(async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Cancel' })).toHaveFocus());

    await userEvent.keyboard('{Enter}');
    expect(args.onEmptyTortillaPopconfirmConfirm).not.toHaveBeenCalled();
    expect(args.onEmptyTortillaPopconfirmCancel).toHaveBeenCalledWith(
      expect.objectContaining({ detail: { reason: 'cancel' } }),
    );
    expect(canvas.getByText(/^Last answer:/)).toHaveTextContent('reason "cancel"');
  }),
};

/**
 * Escape and an outside click are real outcomes, not just "the popup went away". They report
 * `reason: 'dismiss'`, so a consumer can tell an abandoned prompt from an unanswered one. Press
 * Delete, then Escape or click outside: the line below reads "dismiss"; the Cancel button reads
 * "cancel".
 */
export const DismissIsReported: Story = {
  name: 'Dismissal is reported',
  render: (args) => renderWithAnswer(args),
  play: inTestRunner(async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Delete' }));
    await waitFor(() => canvas.getByRole('alertdialog'));
    await userEvent.keyboard('{Escape}');
    await waitFor(() =>
      expect(args.onEmptyTortillaPopconfirmCancel).toHaveBeenCalledWith(
        expect.objectContaining({ detail: { reason: 'dismiss' } }),
      ),
    );
    expect(canvas.getByText(/^Last answer:/)).toHaveTextContent('reason "dismiss"');
  }),
};

/**
 * Confirming usually starts async work. With `pendingOnConfirm` the prompt stays open with both
 * buttons `aria-disabled` (focus stays on them) until `resolve()` is called, so a double-click
 * cannot fire the action twice.
 */
export const Pending: Story = {
  name: 'Pending while the work runs',
  args: { pendingOnConfirm: true },
  render: (args) =>
    render({
      ...args,
      // A lit binding rather than an inline <script>: Storybook re-inserts a story's script
      // tags through simulatePageLoad, where `document.currentScript` is null and the insert
      // throws as an unhandled error.
      onEmptyTortillaPopconfirmConfirm: (e: Event) => {
        args.onEmptyTortillaPopconfirmConfirm?.(e);
        const el = e.currentTarget as HTMLElement & { resolve: () => Promise<void> };
        setTimeout(() => el.resolve(), 1200);
      },
    }),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Delete' }));
    await waitFor(() => canvas.getByRole('alertdialog'));
    await userEvent.click(
      canvasElement.querySelector<HTMLElement>('[data-part="confirm-button"]')!,
    );
    // Held open with both buttons aria-disabled — a second click cannot fire the action again.
    await waitFor(() =>
      expect(canvasElement.querySelector('[data-part="confirm-button"]')).toHaveAttribute(
        'aria-disabled',
        'true',
      ),
    );
    expect(canvasElement.querySelector('[data-part="cancel-button"]')).toHaveAttribute(
      'aria-disabled',
      'true',
    );
  }),
};

// ── Styled (Tailwind / CSS pair) ───────────────────────────────────────────
// Both versions give the destructive action the loud fill and cancel the quiet
// one — while focus still starts on cancel, so the emphasis and the default
// action deliberately disagree. The trigger is a 36px button; the prompt's
// buttons are the 32px compact size.

/** The look every Tailwind prompt shares. */
const TW_PROMPT = {
  outerClass: 'inline-block font-sans',
  promptClass:
    'w-64 max-w-[calc(100vw-2rem)] rounded-lg border border-line bg-surface p-4 shadow-md',
  headingClass: 'text-sm font-semibold text-fg',
  descriptionClass: 'mt-1 text-[13px] leading-5 text-fg-muted',
  actionsClass: 'mt-3 flex flex-wrap justify-end gap-2',
};

/** A 36px trigger; add the text colour. */
const TW_TRIGGER =
  'inline-flex h-9 cursor-pointer items-center justify-center rounded-md border border-line-strong bg-surface px-3 text-sm font-medium hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

/** A 32px button in the prompt; add the colours. */
const TW_BUTTON =
  'inline-flex h-8 cursor-pointer items-center justify-center rounded-md border px-2.5 text-[13px] leading-5 font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

const TW_CANCEL = `${TW_BUTTON} border-line-strong bg-surface text-fg hover:bg-muted aria-disabled:cursor-progress aria-disabled:opacity-50`;

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    ...TW_PROMPT,
    cancelButtonClass: TW_CANCEL,
    confirmButtonClass: `${TW_BUTTON} border-danger bg-danger text-on-danger hover:border-danger-hover hover:bg-danger-hover aria-disabled:cursor-progress aria-disabled:opacity-50`,
  },
  render: (args) =>
    render(
      args,
      html`<empty-tortilla-button
        slot="trigger"
        label="Delete"
        outer-class="${TW_TRIGGER} text-danger-fg"
      ></empty-tortilla-button>`,
    ),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Delete' }));
    await waitFor(() =>
      expect(canvasElement.querySelector('[data-part="prompt"]')!.className).toContain('shadow-md'),
    );
  }),
};

/** The CSS look every styled prompt shares, scoped under the `.pc` outer class. */
const PC_CSS = html`
  <style>
    .pc {
      display: inline-block;
      font-family: ui-sans-serif, system-ui, sans-serif;
    }
    .pc *,
    .pc *::before,
    .pc *::after {
      box-sizing: border-box;
    }
    .pc [slot='trigger'] button {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      height: 36px;
      margin: 0;
      padding: 0 12px;
      border: 1px solid var(--demo-line-strong);
      border-radius: var(--demo-radius);
      background: var(--demo-surface);
      color: var(--demo-danger-fg);
      font: inherit;
      font-size: 14px;
      font-weight: 500;
      line-height: 20px;
      cursor: pointer;
    }
    .pc [slot='trigger'] button:hover {
      background: var(--demo-muted);
    }
    .pc [data-part='prompt'] {
      width: 256px;
      max-inline-size: calc(100vw - 32px);
      background: var(--demo-surface);
      border: 1px solid var(--demo-line);
      border-radius: var(--demo-radius-lg);
      box-shadow: var(--demo-shadow);
      padding: 16px;
    }
    .pc [data-part='heading'] {
      font-size: 14px;
      font-weight: 600;
      line-height: 20px;
      color: var(--demo-fg);
    }
    .pc [data-part='description'] {
      margin-top: 4px;
      font-size: 13px;
      line-height: 20px;
      color: var(--demo-fg-muted);
    }
    .pc [data-part='actions'] {
      display: flex;
      flex-wrap: wrap;
      justify-content: flex-end;
      gap: 8px;
      margin-top: 12px;
    }
    .pc [data-part='cancel-button'],
    .pc [data-part='confirm-button'],
    .pc [slot='actions'] {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      height: 32px;
      margin: 0;
      padding: 0 10px;
      border-radius: var(--demo-radius);
      font: inherit;
      font-size: 13px;
      font-weight: 500;
      line-height: 20px;
      cursor: pointer;
    }
    .pc [data-part='cancel-button'] {
      border: 1px solid var(--demo-line-strong);
      background: var(--demo-surface);
      color: var(--demo-fg);
    }
    .pc [data-part='cancel-button']:hover {
      background: var(--demo-muted);
    }
    .pc [data-part='confirm-button'] {
      border: 1px solid var(--demo-danger);
      background: var(--demo-danger);
      color: var(--demo-on-danger);
    }
    .pc [data-part='confirm-button']:hover {
      border-color: var(--demo-danger-hover);
      background: var(--demo-danger-hover);
    }
    .pc [slot='trigger'] button:focus-visible,
    .pc [data-part='cancel-button']:focus-visible,
    .pc [data-part='confirm-button']:focus-visible,
    .pc [slot='actions']:focus-visible {
      outline: 2px solid var(--demo-ring);
      outline-offset: 2px;
    }
    .pc[data-pending] [data-part='confirm-button'],
    .pc[data-pending] [data-part='cancel-button'] {
      opacity: 0.5;
      cursor: progress;
    }
  </style>
`;

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  // No Tailwind at all: these rules are the whole design.
  parameters: { tailwind: false },
  args: { outerClass: 'pc' },
  render: (args) => html` ${PC_CSS} ${render(args)} `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Delete' }));
    const prompt = await waitFor(() => canvas.getByRole('alertdialog'));
    expect(getComputedStyle(prompt).backgroundColor).toBe(themeColor('--demo-surface'));
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Cancel' })).toHaveFocus());
  }),
};

// ── Pending (pendingOnConfirm) ─────────────────────────────────────────────
// A confirm that starts async work: the prompt stays open with both buttons aria-disabled until
// `resolve()`, and the confirm button shows a spinner while `[data-pending]` is set. The spinner
// takes the label's place inside the same box, so the button keeps its size and nothing beside
// it moves; the label stays its accessible name. The spinner only turns when the reader allows
// motion.

/** Confirms, then resolves after a second and a half — standing in for the request. */
const withWork = (args: Record<string, any>) => (e: Event) => {
  args.onEmptyTortillaPopconfirmConfirm?.(e);
  const el = e.currentTarget as HTMLElement & { resolve: () => Promise<void> };
  setTimeout(() => el.resolve(), 1500);
};

const pendingPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  await userEvent.click(canvas.getByRole('button', { name: 'Archive' }));
  await waitFor(() => canvas.getByRole('alertdialog', { name: 'Archive this project?' }));
  await userEvent.click(canvas.getByRole('button', { name: 'Archive project' }));
  await waitFor(() =>
    expect(canvasElement.querySelector('[data-part="confirm-button"]')).toHaveAttribute(
      'aria-disabled',
      'true',
    ),
  );
  expect(canvasElement.querySelector('[data-pending]')).not.toBeNull();
  await waitFor(() => expect(canvas.queryByRole('alertdialog')).toBeNull(), { timeout: 4000 });
};

const PENDING_ARGS = {
  heading: 'Archive this project?',
  description: 'Members lose access until someone restores it.',
  confirmLabel: 'Archive project',
  pendingOnConfirm: true,
  placement: 'bottom',
};

export const TailwindPending: Story = {
  name: 'Tailwind — Pending',
  parameters: { tailwind: true },
  args: {
    ...PENDING_ARGS,
    ...TW_PROMPT,
    cancelButtonClass: TW_CANCEL,
    confirmButtonClass: `${TW_BUTTON} relative border-accent bg-accent text-on-accent hover:border-accent-hover hover:bg-accent-hover aria-disabled:cursor-progress aria-disabled:text-transparent aria-disabled:opacity-70 aria-disabled:before:absolute aria-disabled:before:inset-0 aria-disabled:before:m-auto aria-disabled:before:size-3 aria-disabled:before:rounded-full aria-disabled:before:border-2 aria-disabled:before:border-on-accent aria-disabled:before:border-e-transparent aria-disabled:before:content-[''] motion-safe:aria-disabled:before:animate-spin`,
  },
  render: (args) =>
    render(
      { ...args, onEmptyTortillaPopconfirmConfirm: withWork(args) },
      html`<empty-tortilla-button
        slot="trigger"
        label="Archive"
        outer-class="${TW_TRIGGER} text-fg"
      ></empty-tortilla-button>`,
    ),
  play: inTestRunner(pendingPlay),
};

export const CSSPending: Story = {
  name: 'CSS — Pending',
  parameters: { tailwind: false },
  args: { ...PENDING_ARGS, outerClass: 'pc pc-pending' },
  render: (args) => html`
    ${PC_CSS}
    <style>
      .pc-pending [slot='trigger'] button {
        color: var(--demo-fg);
      }
      .pc-pending [data-part='confirm-button'] {
        position: relative;
        border-color: var(--demo-accent);
        background: var(--demo-accent);
        color: var(--demo-on-accent);
      }
      .pc-pending [data-part='confirm-button']:hover {
        border-color: var(--demo-accent-hover);
        background: var(--demo-accent-hover);
      }
      .pc-pending[data-pending] [data-part='confirm-button'] {
        color: transparent;
        opacity: 0.7;
      }
      .pc-pending[data-pending] [data-part='confirm-button']::before {
        content: '';
        position: absolute;
        inset: 0;
        margin: auto;
        width: 12px;
        height: 12px;
        border: 2px solid var(--demo-on-accent);
        border-inline-end-color: transparent;
        border-radius: 9999px;
      }
      @keyframes pc-spin {
        to {
          transform: rotate(360deg);
        }
      }
      @media (prefers-reduced-motion: no-preference) {
        .pc-pending[data-pending] [data-part='confirm-button']::before {
          animation: pc-spin 1s linear infinite;
        }
      }
    </style>
    ${render(
      { ...args, onEmptyTortillaPopconfirmConfirm: withWork(args) },
      html`<empty-tortilla-button slot="trigger" label="Archive"></empty-tortilla-button>`,
    )}
  `,
  play: inTestRunner(pendingPlay),
};

// ── Custom actions (the actions slot) ──────────────────────────────────────
// Three answers instead of two: the `actions` slot replaces both built-in buttons, so the
// labels and the confirm and cancel classes no longer apply and each button settles the prompt
// itself with `resolve()`. Keep the safe answer first.

const answer = (e: Event) =>
  (e.currentTarget as HTMLElement)
    .closest<HTMLElement & { resolve: () => Promise<void> }>('empty-tortilla-popconfirm')!
    .resolve();

const unsavedActions = (c: {
  trigger: string;
  keep: string;
  discard: string;
  save: string;
}) => html`
  <empty-tortilla-button
    slot="trigger"
    label="Close editor"
    outer-class=${c.trigger}
  ></empty-tortilla-button>
  <button slot="actions" type="button" class=${c.keep} @click=${answer}>Keep editing</button>
  <button slot="actions" type="button" class=${c.discard} @click=${answer}>Discard</button>
  <button slot="actions" type="button" class=${c.save} @click=${answer}>Save</button>
`;

const actionsPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  await userEvent.click(canvas.getByRole('button', { name: 'Close editor' }));
  const prompt = await waitFor(() => canvas.getByRole('alertdialog'));
  expect(prompt).toHaveAccessibleName('Discard unsaved changes?');
  expect(canvasElement.querySelector('[data-part="confirm-button"]')).toBeNull();
  await userEvent.click(canvas.getByRole('button', { name: 'Keep editing' }));
  await waitFor(() => expect(canvas.queryByRole('alertdialog')).toBeNull());
};

const ACTIONS_ARGS = {
  heading: 'Discard unsaved changes?',
  description: 'Your edits to “Pricing page” have not been saved.',
  placement: 'bottom',
};

export const TailwindCustomActions: Story = {
  name: 'Tailwind — Custom actions',
  parameters: { tailwind: true },
  args: {
    ...ACTIONS_ARGS,
    ...TW_PROMPT,
    promptClass:
      'w-72 max-w-[calc(100vw-2rem)] rounded-lg border border-line bg-surface p-4 shadow-md',
  },
  render: (args) =>
    render(
      args,
      unsavedActions({
        trigger: `${TW_TRIGGER} text-fg`,
        keep: `${TW_BUTTON} border-line-strong bg-surface text-fg hover:bg-muted`,
        discard: `${TW_BUTTON} border-line-strong bg-surface text-danger-fg hover:bg-danger-soft`,
        save: `${TW_BUTTON} border-accent bg-accent text-on-accent hover:border-accent-hover hover:bg-accent-hover`,
      }),
    ),
  play: inTestRunner(actionsPlay),
};

export const CSSCustomActions: Story = {
  name: 'CSS — Custom actions',
  parameters: { tailwind: false },
  args: { ...ACTIONS_ARGS, outerClass: 'pc pc-actions' },
  render: (args) => html`
    ${PC_CSS}
    <style>
      .pc-actions [slot='trigger'] button {
        color: var(--demo-fg);
      }
      .pc-actions [data-part='prompt'] {
        width: 288px;
      }
      .pc-actions [slot='actions'] {
        border: 1px solid var(--demo-line-strong);
        background: var(--demo-surface);
        color: var(--demo-fg);
      }
      .pc-actions [slot='actions']:hover {
        background: var(--demo-muted);
      }
      .pc-actions .pc-discard {
        color: var(--demo-danger-fg);
      }
      .pc-actions .pc-discard:hover {
        background: var(--demo-danger-soft);
      }
      .pc-actions .pc-save {
        border-color: var(--demo-accent);
        background: var(--demo-accent);
        color: var(--demo-on-accent);
      }
      .pc-actions .pc-save:hover {
        border-color: var(--demo-accent-hover);
        background: var(--demo-accent-hover);
      }
    </style>
    ${render(
      args,
      unsavedActions({ trigger: '', keep: '', discard: 'pc-discard', save: 'pc-save' }),
    )}
  `,
  play: inTestRunner(actionsPlay),
};
