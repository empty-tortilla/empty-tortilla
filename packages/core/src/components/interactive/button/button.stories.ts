import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner, themeColor } from '../../../story-utils';

const meta: Meta = {
  title: 'Interactive/Button',
  component: 'empty-tortilla-button',
  tags: ['autodocs'],
  args: {
    disabled: false,
    focusableWhenDisabled: false,
    onEmptyTortillaButtonClick: fn(),
  },
  argTypes: {
    label: { control: 'text' },
    disabled: { control: 'boolean' },
    focusableWhenDisabled: { control: 'boolean' },
    disabledReason: { control: 'text' },
    type: { control: 'select', options: ['button', 'submit', 'reset'] },
    ariaLabel: { control: 'text' },
    ariaDescribedby: { control: 'text' },
    role: {
      control: 'select',
      options: [
        undefined,
        'menuitem',
        'menuitemcheckbox',
        'menuitemradio',
        'tab',
        'link',
        'switch',
        'option',
        'radio',
        'checkbox',
      ],
    },
    outerClass: { control: 'text' },
    labelClass: { control: 'text' },
    startIconClass: { control: 'text' },
    endIconClass: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

/** Every prop bound through args so any story's Controls panel works. */
const renderButton = (args: Record<string, any>, slot: ReturnType<typeof html> = html``) => html`
  <empty-tortilla-button
    .label=${args.label}
    ?disabled=${Boolean(args.disabled)}
    .focusableWhenDisabled=${Boolean(args.focusableWhenDisabled)}
    .disabledReason=${args.disabledReason}
    .type=${args.type}
    .ariaLabel=${args.ariaLabel}
    .ariaDescribedby=${args.ariaDescribedby}
    .role=${args.role}
    .outerClass=${args.outerClass}
    .labelClass=${args.labelClass}
    .startIconClass=${args.startIconClass}
    .endIconClass=${args.endIconClass}
    @emptyTortillaButtonClick="${args.onEmptyTortillaButtonClick}"
  >
    ${slot}
  </empty-tortilla-button>
`;

/**
 * The house button in Tailwind: 36 px high, 12 px of inline padding, the label and icons on one
 * centre line. The start and end icon wrappers are always rendered, so an unused one is hidden
 * (`:empty`) rather than left to take a gap. `data-state` covers both ways of being disabled
 * (`disabled` and, with `focusableWhenDisabled`, `aria-disabled`), so hover stays off either;
 * only a natively disabled button is faded (see "Focusable when disabled" for the other).
 */
const TW_CONTROL =
  'inline-flex h-9 cursor-pointer items-center justify-center gap-2 rounded-md text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-50 data-[state=disabled]:cursor-not-allowed [&>[data-part]:empty]:hidden';
const TW_BUTTON = `${TW_CONTROL} px-3`;
const TW_PRIMARY = `${TW_BUTTON} bg-accent text-on-accent data-[state=default]:hover:bg-accent-hover`;
const TW_SECONDARY_LOOK =
  'border border-line-strong bg-surface text-fg data-[state=default]:hover:bg-muted';
const TW_SECONDARY = `${TW_BUTTON} ${TW_SECONDARY_LOOK}`;
/** An icon wrapper: a flex box, so the inline `<svg>` sits on the centre line, not a baseline. */
const TW_ICON_SLOT = 'flex shrink-0 [&>*]:flex';

// ── Default (unstyled) ─────────────────────────────────────────────────────

/**
 * Bare by design: the browser's own `<button>`, labelled "Button". The styled pairs below show it
 * dressed.
 */
export const Default: Story = {
  args: { label: 'Button' },
  render: (args) => renderButton(args),
  play: inTestRunner(async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button'));
    expect(args.onEmptyTortillaButtonClick).toHaveBeenCalledOnce();
  }),
};

// ── Styled ─────────────────────────────────────────────────────────────────
// Three treatments, each written twice — once in Tailwind, once in plain CSS —
// so whichever stack you are on there is a version to copy.

export const TailwindStyled: Story = {
  name: 'Tailwind — Primary',
  parameters: { tailwind: true },
  args: {
    label: 'Save changes',
    outerClass: TW_PRIMARY,
  },
  render: (args) => renderButton(args),
  play: inTestRunner(async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button'));
    expect(args.onEmptyTortillaButtonClick).toHaveBeenCalledOnce();
  }),
};

export const TailwindWithIcon: Story = {
  name: 'Tailwind — With Icon',
  parameters: { tailwind: true },
  args: {
    label: 'Add item',
    outerClass: `${TW_BUTTON} bg-success text-on-success data-[state=default]:hover:bg-success-hover`,
    startIconClass: TW_ICON_SLOT,
  },
  render: (args) =>
    renderButton(
      args,
      html`<empty-tortilla-icon
        slot="start-icon"
        icon="lucide:plus"
        size="16"
      ></empty-tortilla-icon>`,
    ),
  play: inTestRunner(async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button'));
    expect(args.onEmptyTortillaButtonClick).toHaveBeenCalledOnce();
  }),
};

export const TailwindDisabled: Story = {
  name: 'Tailwind — Disabled',
  parameters: { tailwind: true },
  args: {
    label: 'Processing...',
    disabled: true,
    outerClass: TW_PRIMARY,
  },
  render: (args) => renderButton(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('button')).toBeDisabled();
  }),
};

/** Shared by the three CSS stories below. */
const BUTTON_CSS = html`
  <style>
    /* The class prop lands on the button itself — this component's outer element
       IS the <button> — so the selector is the class, not a descendant of it. */
    .btn-demo {
      box-sizing: border-box;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      block-size: 36px;
      margin: 0;
      padding: 0 12px;
      border: none;
      border-radius: var(--demo-radius);
      background: var(--demo-accent);
      color: var(--demo-on-accent);
      font: inherit;
      font-size: 14px;
      font-weight: 500;
      line-height: 20px;
      cursor: pointer;
    }
    .btn-demo[data-state='default']:hover {
      background: var(--demo-accent-hover);
    }
    /* The icon wrappers are always rendered: an unused one must not take a gap. */
    .btn-demo > [data-part]:empty {
      display: none;
    }
    /* A flex box, so the inline svg sits on the centre line rather than a baseline. */
    .btn-demo [data-part$='-icon'],
    .btn-demo [data-part$='-icon'] > * {
      display: flex;
      flex-shrink: 0;
    }
    .btn-demo:focus-visible {
      outline: 2px solid var(--demo-ring);
      outline-offset: 2px;
    }
    /* data-state covers both ways of being disabled (disabled, and aria-disabled with
       focusableWhenDisabled); only a natively disabled button is faded. */
    .btn-demo[data-state='disabled'] {
      cursor: not-allowed;
    }
    .btn-demo:disabled {
      opacity: 0.5;
    }
  </style>
`;

export const CSSStyled: Story = {
  name: 'CSS — Primary',
  // No Tailwind at all: these rules are the whole design.
  parameters: { tailwind: false },
  args: { label: 'Save changes', outerClass: 'btn-demo' },
  render: (args) => html`${BUTTON_CSS}${renderButton(args)}`,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const btn = canvas.getByRole('button');
    expect(getComputedStyle(btn).backgroundColor).toBe(themeColor('--demo-accent'));
    await userEvent.click(btn);
    expect(args.onEmptyTortillaButtonClick).toHaveBeenCalledOnce();
  }),
};

export const CSSWithIcon: Story = {
  name: 'CSS — With Icon',
  parameters: { tailwind: false },
  args: { label: 'Add item', outerClass: 'btn-demo btn-success' },
  render: (args) => html`
    ${BUTTON_CSS}
    <style>
      .btn-success {
        background: var(--demo-success);
        color: var(--demo-on-success);
      }
      .btn-success[data-state='default']:hover {
        background: var(--demo-success-hover);
      }
    </style>
    ${renderButton(
      args,
      html`<empty-tortilla-icon
        slot="start-icon"
        icon="lucide:plus"
        size="16"
      ></empty-tortilla-icon>`,
    )}
  `,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button'));
    expect(args.onEmptyTortillaButtonClick).toHaveBeenCalledOnce();
  }),
};

export const CSSDisabled: Story = {
  name: 'CSS — Disabled',
  parameters: { tailwind: false },
  args: { label: 'Processing...', disabled: true, outerClass: 'btn-demo' },
  render: (args) => html`${BUTTON_CSS}${renderButton(args)}`,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const btn = canvas.getByRole('button');
    expect(btn).toBeDisabled();
    expect(getComputedStyle(btn).opacity).toBe('0.5');
  }),
};

// ── Focusable when disabled ───────────────────────────────────────────────

/**
 * A disabled button that keeps its Tab stop is drawn in muted colours instead of faded: opacity
 * would fade its focus ring with it, below the 3:1 a focus indicator needs.
 */
const TW_SOFT_DISABLED =
  'data-focusable-when-disabled:border-line data-focusable-when-disabled:bg-muted data-focusable-when-disabled:text-fg-disabled';

const FOCUSABLE_DISABLED_ARGS = {
  label: 'Publish',
  disabled: true,
  focusableWhenDisabled: true,
  disabledReason: 'Add a title before publishing.',
};

const focusableDisabledPlay = async ({
  args,
  canvasElement,
}: {
  args: any;
  canvasElement: HTMLElement;
}) => {
  const canvas = within(canvasElement);
  const publish = canvas.getByRole('button', { name: 'Publish' });
  // The control itself, not `toBeDisabled()`: jest-dom also counts the host's `disabled`
  // attribute as disabling everything inside, which the browser does not.
  expect((publish as HTMLInputElement).disabled).toBe(false);
  expect(publish).toHaveAttribute('aria-disabled', 'true');
  expect(publish).toHaveAccessibleDescription('Add a title before publishing.');
  await userEvent.tab();
  expect(publish).toHaveFocus();
  await userEvent.keyboard('{Enter}');
  await userEvent.click(publish);
  expect(args.onEmptyTortillaButtonClick).not.toHaveBeenCalled();
  // The tooltip-paired button is reachable too, and its tooltip opens on focus.
  await userEvent.tab();
  const schedule = canvas.getByRole('button', { name: 'Schedule' });
  expect(schedule).toHaveFocus();
  await waitFor(() =>
    expect(within(canvasElement.ownerDocument.body).getByRole('tooltip')).toBeVisible(),
  );
};

/**
 * `focusableWhenDisabled`: both buttons are disabled but keep their Tab stop, so a keyboard or
 * screen-reader user can still reach them and learn why. "Publish" reads its `disabledReason`
 * as its description. "Schedule" shows the other pairing: the reason in a tooltip that opens on
 * focus or hover, which becomes the description itself. Press Tab to move between them.
 */
export const TailwindFocusableDisabled: Story = {
  name: 'Tailwind — Focusable when disabled',
  parameters: { tailwind: true },
  args: {
    ...FOCUSABLE_DISABLED_ARGS,
    outerClass: `${TW_PRIMARY} ${TW_SOFT_DISABLED}`,
  },
  render: (args) => html`
    <div class="flex flex-wrap items-center gap-3 p-12">
      ${renderButton(args)}
      <empty-tortilla-tooltip
        outer-class="max-w-56 rounded-md bg-fg px-3 py-2 text-xs text-canvas shadow-md"
        arrow-class="absolute h-2 w-2 rotate-45 bg-fg"
      >
        <empty-tortilla-button
          slot="trigger"
          label="Schedule"
          disabled
          focusable-when-disabled
          outer-class=${`${TW_SECONDARY} ${TW_SOFT_DISABLED}`}
        ></empty-tortilla-button>
        Scheduling needs a publish date in the post settings.
      </empty-tortilla-tooltip>
    </div>
  `,
  play: inTestRunner(focusableDisabledPlay),
};

/**
 * The CSS twin: "Publish" keeps its Tab stop and reads its `disabledReason`; "Schedule" gives
 * its reason in a tooltip on focus or hover. Press Tab to move between them.
 */
export const CSSFocusableDisabled: Story = {
  name: 'CSS — Focusable when disabled',
  parameters: { tailwind: false },
  args: { ...FOCUSABLE_DISABLED_ARGS, outerClass: 'btn-demo' },
  render: (args) => html`
    ${BUTTON_CSS}
    <style>
      .fwd-demo {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 12px;
        padding: 48px;
      }
      .fwd-demo .btn-secondary {
        border: 1px solid var(--demo-line-strong);
        background: var(--demo-surface);
        color: var(--demo-fg);
      }
      .fwd-demo .btn-secondary[data-state='default']:hover {
        background: var(--demo-muted);
      }
      /* Disabled but focusable: muted colours instead of a fade, which would fade the focus
         ring with it, below the 3:1 a focus indicator needs. */
      .fwd-demo .btn-demo[data-focusable-when-disabled] {
        border-color: var(--demo-line);
        background: var(--demo-muted);
        color: var(--demo-fg-disabled);
      }
      .fwd-demo [data-empty-tortilla-component-name='tooltip'] {
        box-sizing: border-box;
        max-width: 224px;
        padding: 8px 12px;
        border-radius: var(--demo-radius);
        background: var(--demo-fg);
        color: var(--demo-bg);
        box-shadow: var(--demo-shadow);
        font-size: 12px;
        line-height: 16px;
      }
      .fwd-demo [data-part='arrow'] {
        position: absolute;
        width: 8px;
        height: 8px;
        background: var(--demo-fg);
        transform: rotate(45deg);
      }
    </style>
    <div class="fwd-demo">
      ${renderButton(args)}
      <empty-tortilla-tooltip>
        <empty-tortilla-button
          slot="trigger"
          label="Schedule"
          disabled
          focusable-when-disabled
          outer-class="btn-demo btn-secondary"
        ></empty-tortilla-button>
        Scheduling needs a publish date in the post settings.
      </empty-tortilla-tooltip>
    </div>
  `,
  play: inTestRunner(focusableDisabledPlay),
};

// ── Icon-only ──────────────────────────────────────────────────────────────

/**
 * Unstyled on purpose: the point is the accessible name. With no text in the
 * button, `ariaLabel` is the only thing standing between a screen-reader user
 * and a control announced as "button".
 */
export const IconOnly: Story = {
  name: 'Icon-only (with aria-label)',
  args: { ariaLabel: 'Delete item' },
  render: (args) =>
    renderButton(
      args,
      html`<empty-tortilla-icon slot="start-icon" icon="lucide:trash-2"></empty-tortilla-icon>`,
    ),
  play: inTestRunner(async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const btn = canvas.getByRole('button', { name: 'Delete item' });
    await userEvent.click(btn);
    expect(args.onEmptyTortillaButtonClick).toHaveBeenCalledOnce();
  }),
};

// ── Icon-only — styled ─────────────────────────────────────────────────────
// The square, label-less layout: a row of item actions (Edit, Duplicate, Delete) where each
// button is only its icon, named by `ariaLabel`. The first is the args-bound one; the other two
// are fixed context. 36 px squares, the secondary look, the label part dropped from the layout.

const ICON_ONLY_ARGS = { ariaLabel: 'Edit item' };

const ICON_ONLY_CONTEXT = [
  { label: 'Duplicate item', icon: 'lucide:copy' },
  { label: 'Delete item', icon: 'lucide:trash-2' },
];

const iconOnlyPlay = async ({ args, canvasElement }: { args: any; canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const edit = canvas.getByRole('button', { name: 'Edit item' });
  expect(edit.getBoundingClientRect().width).toBeGreaterThanOrEqual(24);
  await userEvent.click(edit);
  expect(args.onEmptyTortillaButtonClick).toHaveBeenCalledOnce();
  expect(canvas.getByRole('button', { name: 'Delete item' })).toBeInTheDocument();
};

const TW_ICON_BUTTON = `${TW_CONTROL} w-9 ${TW_SECONDARY_LOOK}`;

export const TailwindIconOnly: Story = {
  name: 'Tailwind — Icon-only',
  parameters: { tailwind: true },
  args: {
    ...ICON_ONLY_ARGS,
    outerClass: TW_ICON_BUTTON,
    startIconClass: TW_ICON_SLOT,
  },
  render: (args) => html`
    <div class="flex flex-wrap items-center gap-2">
      ${renderButton(
        args,
        html`<empty-tortilla-icon
          slot="start-icon"
          icon="lucide:pencil"
          size="18"
        ></empty-tortilla-icon>`,
      )}
      ${ICON_ONLY_CONTEXT.map(
        (b) => html`
          <empty-tortilla-button
            .ariaLabel=${b.label}
            outer-class=${TW_ICON_BUTTON}
            start-icon-class=${TW_ICON_SLOT}
          >
            <empty-tortilla-icon slot="start-icon" icon=${b.icon} size="18"></empty-tortilla-icon>
          </empty-tortilla-button>
        `,
      )}
    </div>
  `,
  play: inTestRunner(iconOnlyPlay),
};

export const CSSIconOnly: Story = {
  name: 'CSS — Icon-only',
  parameters: { tailwind: false },
  args: { ...ICON_ONLY_ARGS, outerClass: 'btn-demo btn-demo--icon' },
  render: (args) => html`
    ${BUTTON_CSS}
    <style>
      .icon-only-demo {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
      }
      .icon-only-demo .btn-demo--icon {
        inline-size: 36px;
        padding: 0;
        border: 1px solid var(--demo-line-strong);
        background: var(--demo-surface);
        color: var(--demo-fg);
      }
      .icon-only-demo .btn-demo--icon[data-state='default']:hover {
        background: var(--demo-muted);
      }
    </style>
    <div class="icon-only-demo">
      ${renderButton(
        args,
        html`<empty-tortilla-icon
          slot="start-icon"
          icon="lucide:pencil"
          size="18"
        ></empty-tortilla-icon>`,
      )}
      ${ICON_ONLY_CONTEXT.map(
        (b) => html`
          <empty-tortilla-button .ariaLabel=${b.label} outer-class="btn-demo btn-demo--icon">
            <empty-tortilla-icon slot="start-icon" icon=${b.icon} size="18"></empty-tortilla-icon>
          </empty-tortilla-button>
        `,
      )}
    </div>
  `,
  play: inTestRunner(iconOnlyPlay),
};

// ── Download trigger ───────────────────────────────────────────────────────
// A "download" is a button whose click builds a Blob, points a temporary `<a download>` at it
// and clicks that; the object URL is revoked afterwards. Nothing here needs a component: the
// button owns the semantics and the states, the handler owns the file.

const REPORT = () =>
  ['date,visits', '2026-09-01,1240', '2026-09-02,1315', '2026-09-03,1188'].join('\n');

const download = (name: string, text: string, type = 'text/csv') => {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  // Revoke on the next tick: the click has started the save by then.
  setTimeout(() => URL.revokeObjectURL(url), 0);
};

const renderDownload = (args: Record<string, any>) =>
  renderButton(
    {
      ...args,
      label: args.label,
      onEmptyTortillaButtonClick: (e: CustomEvent) => {
        args.onEmptyTortillaButtonClick?.(e);
        download('visits.csv', REPORT());
      },
    },
    html`<empty-tortilla-icon
      slot="start-icon"
      icon="lucide:download"
      size="16"
    ></empty-tortilla-icon>`,
  );

/** Stubs the save so the play never opens a real download; restored in `finally`. */
const downloadPlay = async ({ args, canvasElement }: { args: any; canvasElement: HTMLElement }) => {
  const saved: string[] = [];
  const origCreate = URL.createObjectURL;
  const origRevoke = URL.revokeObjectURL;
  const origClick = HTMLAnchorElement.prototype.click;
  URL.createObjectURL = () => 'blob:stub';
  URL.revokeObjectURL = () => undefined;
  HTMLAnchorElement.prototype.click = function (this: HTMLAnchorElement) {
    saved.push(this.download);
  };
  try {
    await userEvent.click(within(canvasElement).getByRole('button'));
    expect(args.onEmptyTortillaButtonClick).toHaveBeenCalledOnce();
    expect(saved).toEqual(['visits.csv']);
  } finally {
    URL.createObjectURL = origCreate;
    URL.revokeObjectURL = origRevoke;
    HTMLAnchorElement.prototype.click = origClick;
  }
};

export const TailwindDownload: Story = {
  name: 'Tailwind — Download trigger',
  parameters: { tailwind: true },
  args: {
    label: 'Download report (.csv)',
    outerClass: `${TW_SECONDARY} shadow-sm`,
    startIconClass: `${TW_ICON_SLOT} text-fg-muted`,
  },
  render: (args) => renderDownload(args),
  play: inTestRunner(downloadPlay),
};

export const CSSDownload: Story = {
  name: 'CSS — Download trigger',
  parameters: { tailwind: false },
  args: { label: 'Download report (.csv)', outerClass: 'btn-demo btn-demo--secondary' },
  render: (args) => html`
    ${BUTTON_CSS}
    <style>
      .btn-demo--secondary {
        border: 1px solid var(--demo-line-strong);
        background: var(--demo-surface);
        color: var(--demo-fg);
        box-shadow: var(--demo-shadow-sm);
      }
      .btn-demo--secondary[data-state='default']:hover {
        background: var(--demo-muted);
      }
      .btn-demo--secondary [data-part='start-icon'] {
        color: var(--demo-fg-muted);
      }
    </style>
    ${renderDownload(args)}
  `,
  play: inTestRunner(downloadPlay),
};

// ── Pair: timed button ───────────────────────────────────────────────────────────
// An "undo send": the button starts idle, a click starts a composed countdown timer and turns
// the button into Undo, a second click cancels, and when the countdown completes the button
// fires on its own and the message is sent. The countdown is drawn twice by the stylesheet — a
// fill sweeping across the button and a ring around the seconds — as CSS animations the length
// of the countdown, keyed off the demo root's `data-phase`; under reduced motion both step on
// the timer's ticks instead. A composed toast provider confirms the send. Nothing here is a
// button feature.

const TIMED_MS = 3000;

type TimedPhase = 'idle' | 'running' | 'sent';

const timedRoot = (e: Event) =>
  (e.currentTarget as HTMLElement).closest<HTMLElement>('[data-timed]')!;

const timedPhase = (root: HTMLElement) => (root.dataset.phase ?? 'idle') as TimedPhase;

const timedTimer = (root: HTMLElement) =>
  root.querySelector('empty-tortilla-timer') as HTMLElement & {
    start(): Promise<void>;
    pause(): Promise<void>;
    reset(): Promise<void>;
  };

const timedButton = (root: HTMLElement) =>
  root.querySelector('empty-tortilla-button') as HTMLElement & {
    label?: string;
    disabled?: boolean;
  };

const timedStatus = (root: HTMLElement, text: string) => {
  root.querySelector<HTMLElement>('[data-timed-status]')!.textContent = text;
};

/** Reduced-motion fallback, the seconds readout and the status line, all from the ticks. */
const setTimedProgress = (root: HTMLElement, elapsed: number) => {
  root.style.setProperty('--progress', String(Math.min(1, elapsed / TIMED_MS)));
  const seconds = Math.max(0, Math.ceil((TIMED_MS - elapsed) / 1000));
  root.querySelector<HTMLElement>('[data-timed-seconds]')!.textContent = seconds.toLocaleString();
  if (timedPhase(root) === 'running') timedStatus(root, `Sending in ${seconds.toLocaleString()}…`);
};

const onTimedTick = (e: CustomEvent<{ elapsed: number; remaining: number }>) =>
  setTimedProgress(timedRoot(e), e.detail.elapsed);

const toastTimed = async (root: HTMLElement, description: string) => {
  const provider = root.querySelector('empty-tortilla-toast-provider') as
    | (HTMLElement & { add(o: Record<string, unknown>): Promise<string> })
    | null;
  if (!provider) return;
  await (provider as any).componentOnReady?.();
  await provider.add({ variant: 'success', heading: 'Message sent', description });
};

/** The composed timer, once it is upgraded: its methods only exist on a hydrated element, so a
 *  story loaded against a half-built bundle must not leave the demo stuck in a phase. */
const timedClockReady = async (root: HTMLElement) => {
  await customElements.whenDefined('empty-tortilla-timer');
  const timer = timedTimer(root);
  await (timer as any).componentOnReady?.();
  return timer;
};

const timedStart = async (root: HTMLElement) => {
  const timer = await timedClockReady(root);
  await timer.reset();
  await timer.start();
  // The phase (and with it the ring and fill) only starts once the clock really runs.
  root.dataset.phase = 'running';
  root.removeAttribute('data-auto');
  setTimedProgress(root, 0);
  timedButton(root).label = 'Undo';
};

const timedUndo = async (root: HTMLElement) => {
  root.dataset.phase = 'idle';
  timedButton(root).label = 'Send';
  timedStatus(root, 'Cancelled — nothing was sent.');
  await (await timedClockReady(root)).reset();
};

const timedSent = (root: HTMLElement) => {
  root.dataset.phase = 'sent';
  timedStatus(root, 'Sent.');
  const button = timedButton(root);
  button.label = 'Sent';
  button.disabled = true;
  root.querySelector<HTMLElement>('[data-timed-restart]')!.hidden = false;
  void toastTimed(root, 'Sent when the countdown ended.');
};

/** The countdown ended: the button fires on its own. */
const onTimedComplete = (e: Event) => {
  const root = timedRoot(e);
  root.setAttribute('data-auto', '');
  root.querySelector<HTMLButtonElement>('button')!.click();
};

/** Shown only once the message is sent: puts the demo back to idle, focus on Send. */
const onTimedRestart = async (e: Event) => {
  const root = timedRoot(e);
  root.dataset.phase = 'idle';
  root.removeAttribute('data-auto');
  timedStatus(root, '');
  const button = timedButton(root);
  button.label = 'Send';
  button.disabled = false;
  (e.currentTarget as HTMLElement).hidden = true;
  await (await timedClockReady(root)).reset();
  root.querySelector<HTMLButtonElement>('empty-tortilla-button button')?.focus();
};

const onTimedClick = (args: Record<string, any>) => async (e: CustomEvent) => {
  args.onEmptyTortillaButtonClick?.(e);
  const root = timedRoot(e);
  switch (timedPhase(root)) {
    case 'idle':
      await timedStart(root);
      break;
    case 'running':
      if (root.hasAttribute('data-auto')) timedSent(root);
      else await timedUndo(root);
      break;
    default:
      break;
  }
};

const timedPlay = async ({ args, canvasElement }: { args: any; canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const root = canvasElement.querySelector<HTMLElement>('[data-timed]')!;
  const hasStatus = (text: string) =>
    canvas.getAllByRole('status').some((el) => el.textContent?.includes(text));
  // Idle → the click starts the countdown and the button becomes Undo.
  await userEvent.click(canvas.getByRole('button', { name: 'Send' }));
  await waitFor(() => expect(canvas.getByRole('button', { name: 'Undo' })).toBeInTheDocument());
  expect(root.dataset.phase).toBe('running');
  // The composed timer has a live region of its own: look for the story's text, not the role.
  await waitFor(() => expect(hasStatus('Sending in')).toBe(true));
  // Undo → back to idle, nothing sent.
  await userEvent.click(canvas.getByRole('button', { name: 'Undo' }));
  await waitFor(() => expect(canvas.getByRole('button', { name: 'Send' })).toBeInTheDocument());
  expect(hasStatus('Cancelled')).toBe(true);
  // Start again and let it run out: the button fires on its own.
  await userEvent.click(canvas.getByRole('button', { name: 'Send' }));
  await waitFor(() => expect(args.onEmptyTortillaButtonClick).toHaveBeenCalledTimes(4), {
    timeout: TIMED_MS + 2000,
  });
  await waitFor(() => expect(hasStatus('Sent.')).toBe(true));
  // The button re-renders its new label a frame after the prop is set.
  await waitFor(() => expect(canvas.getByRole('button', { name: 'Sent' })).toBeDisabled());
  // In the notifications region: the provider's announcer holds a hidden copy of the text.
  await waitFor(() =>
    expect(
      within(canvas.getByRole('region', { name: 'Notifications' })).getByText('Message sent'),
    ).toBeVisible(),
  );
  // Only now is there something to reset: "Send another" puts the demo back to idle.
  await userEvent.click(canvas.getByRole('button', { name: 'Send another' }));
  await waitFor(() => expect(canvas.getByRole('button', { name: 'Send' })).not.toBeDisabled());
  expect(canvas.queryByRole('button', { name: 'Send another' })).toBeNull();
};

const renderTimedButton = (args: Record<string, any>, timerSlot: ReturnType<typeof html>) => html`
  <empty-tortilla-button
    .label=${args.label}
    ?disabled=${Boolean(args.disabled)}
    .focusableWhenDisabled=${Boolean(args.focusableWhenDisabled)}
    .disabledReason=${args.disabledReason}
    .type=${args.type}
    .ariaLabel=${args.ariaLabel}
    .ariaDescribedby=${args.ariaDescribedby}
    .role=${args.role}
    .outerClass=${args.outerClass}
    .labelClass=${args.labelClass}
    .startIconClass=${args.startIconClass}
    .endIconClass=${args.endIconClass}
    @emptyTortillaButtonClick="${onTimedClick(args)}"
  >
    ${timerSlot}
  </empty-tortilla-button>
`;

/** The button's end icon: a paper plane while idle, then the ring around the seconds (two
 *  circles, the second one drawn down by the animation) and a drawn check once sent. The seconds
 *  are trimmed to their cap height (`text-box`), as the label is, so the digit, the ring and the
 *  label share one centre line whatever the font's ascent and descent. */
const timedRing = (ringClass: string, secondsClass: string) => html`
  <span slot="end-icon" data-timed-ring class=${ringClass}>
    <!-- The plane's drawing sits high in its square: the view box lowers it onto the centre. -->
    <svg
      data-timed-plane
      viewBox="0 -0.75 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d="M14.5 9.5 9 15" />
      <path
        d="M21.7 2.3a1 1 0 0 0-1.1-.2L2.6 9.3a1 1 0 0 0 .1 1.9l6.9 2.3 2.3 6.9a1 1 0 0 0 1.9.1l7.2-18a1 1 0 0 0-.3-1.2Z"
      />
    </svg>
    <svg data-timed-dial viewBox="0 0 24 24" aria-hidden="true">
      <circle data-ring-track cx="12" cy="12" r="10" pathLength="100"></circle>
      <circle data-ring-progress cx="12" cy="12" r="10" pathLength="100"></circle>
    </svg>
    <span data-timed-seconds class=${secondsClass} aria-hidden="true">3</span>
    <svg
      data-timed-check
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="3"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d="M6 12 10 16 18 8" />
    </svg>
  </span>
`;

/** The composed countdown: outside the button so its face does not join the button's name;
 *  visually hidden, its live region still announces. */
const timedClock = html`
  <empty-tortilla-timer
    mode="countdown"
    .duration=${TIMED_MS}
    complete-label="Sending"
    @emptyTortillaTimerTick=${onTimedTick}
    @emptyTortillaTimerComplete=${onTimedComplete}
  ></empty-tortilla-timer>
`;

/** The animations, keyed off the demo root's attributes; the same in both stories. */
const TIMED_MOTION = html`
  <style>
    @keyframes timed-fill {
      from {
        transform: scaleX(0);
      }
      to {
        transform: scaleX(1);
      }
    }
    @keyframes timed-ring {
      from {
        stroke-dashoffset: 100;
      }
      to {
        stroke-dashoffset: 0;
      }
    }
    [data-timed] {
      --timed-ms: ${TIMED_MS}ms;
      --progress: 0;
    }
    [data-timed] [data-empty-tortilla-component-name='button']::before {
      content: '';
      position: absolute;
      inset: 0;
      transform: scaleX(0);
      transform-origin: left;
      pointer-events: none;
    }
    [data-timed] [data-timed-dial] {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      transform: rotate(-90deg);
      fill: none;
      stroke-width: 2.5;
    }
    /* Block boxes, so no inline baseline gap moves them off the ring's centre. */
    [data-timed] [data-timed-plane],
    [data-timed] [data-timed-check] {
      display: block;
      width: 16px;
      height: 16px;
    }
    /* Idle shows the plane; running shows the dial with the seconds, sent the dial with the
       check. */
    [data-timed]:not([data-phase='running']):not([data-phase='sent']) [data-timed-dial],
    [data-timed]:not([data-phase='running']) [data-timed-seconds],
    [data-timed]:not([data-phase='sent']) [data-timed-check],
    [data-timed][data-phase='running'] [data-timed-plane],
    [data-timed][data-phase='sent'] [data-timed-plane] {
      display: none;
    }
    [data-timed] [data-ring-progress] {
      stroke-dasharray: 100;
      stroke-dashoffset: 100;
      stroke-linecap: round;
    }
    /* The animations run while the phase is running; undo removes them (back to zero) and
       sent pins them at the end. */
    [data-timed][data-phase='running'] [data-empty-tortilla-component-name='button']::before {
      animation: timed-fill var(--timed-ms) linear forwards;
    }
    [data-timed][data-phase='running'] [data-ring-progress] {
      animation: timed-ring var(--timed-ms) linear forwards;
    }
    [data-timed][data-phase='sent'] [data-empty-tortilla-component-name='button']::before {
      animation: none;
      transform: scaleX(1);
    }
    [data-timed][data-phase='sent'] [data-ring-progress] {
      animation: none;
      stroke-dashoffset: 0;
    }
    [data-timed]:not([data-phase='sent']) [data-timed-restart] {
      display: none;
    }
    /* The composed timer keeps its live region and name; the ring shows the seconds. */
    [data-timed] empty-tortilla-timer {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }
    @media (prefers-reduced-motion: reduce) {
      [data-timed] [data-empty-tortilla-component-name='button']::before,
      [data-timed] [data-ring-progress] {
        animation: none !important;
      }
      [data-timed]:not([data-phase='sent']) [data-empty-tortilla-component-name='button']::before {
        transform: scaleX(var(--progress));
      }
      [data-timed]:not([data-phase='sent']) [data-ring-progress] {
        stroke-dashoffset: calc(100 - var(--progress) * 100);
      }
    }
    /* The confirmation toast (the provider's children have no Tailwind hook). */
    [data-timed] [data-empty-tortilla-component-name='toast-provider'] {
      position: fixed;
      inset-inline-end: 16px;
      bottom: 16px;
      z-index: 9999;
      display: flex;
      flex-direction: column;
      gap: 8px;
      width: min(320px, calc(100vw - 32px));
    }
    [data-timed] empty-tortilla-toast [data-empty-tortilla-component-name='toast'] {
      box-sizing: border-box;
      display: flex;
      align-items: flex-start;
      gap: 12px;
      padding: 12px 16px;
      border: 1px solid var(--demo-success);
      border-radius: var(--demo-radius-lg);
      background: var(--demo-success-soft);
      box-shadow: var(--demo-shadow);
      font-size: 14px;
      line-height: 20px;
      color: var(--demo-fg);
    }
    @media (prefers-reduced-motion: no-preference) {
      [data-timed] empty-tortilla-toast [data-empty-tortilla-component-name='toast'] {
        transition:
          opacity 0.2s,
          transform 0.2s;
      }
    }
    [data-timed] empty-tortilla-toast [data-empty-tortilla-component-name='alert'] {
      display: grid;
      flex: 1;
      grid-template-columns: auto 1fr auto;
      gap: 2px 12px;
      align-items: start;
    }
    [data-timed] empty-tortilla-toast [data-part='icon'] {
      display: grid;
      grid-row: 1 / span 2;
      place-items: center;
      width: 22px;
      height: 22px;
      border-radius: 9999px;
      background: var(--demo-success);
      color: var(--demo-on-success);
      font-size: 12px;
      font-weight: 700;
    }
    [data-timed] empty-tortilla-toast [data-part='icon']::before {
      content: '✓';
    }
    [data-timed] empty-tortilla-toast [data-part='title'] {
      grid-column: 2;
      font-weight: 600;
      line-height: 22px;
    }
    [data-timed] empty-tortilla-toast [data-part='description'] {
      grid-column: 2;
      font-size: 13px;
      color: var(--demo-fg-muted);
    }
    [data-timed] empty-tortilla-toast [data-part='actions'] {
      display: none;
    }
    [data-timed] empty-tortilla-toast [data-part='close-button'] {
      box-sizing: border-box;
      display: grid;
      grid-column: 3;
      grid-row: 1;
      place-items: center;
      min-width: 24px;
      min-height: 24px;
      margin: -1px -4px 0 0;
      padding: 0;
      border: 0;
      border-radius: var(--demo-radius-sm);
      background: none;
      color: var(--demo-fg-muted);
      font: inherit;
      line-height: 1;
      cursor: pointer;
    }
    [data-timed] empty-tortilla-toast [data-part='close-button']:hover {
      background: var(--demo-muted);
      color: var(--demo-fg);
    }
    [data-timed] empty-tortilla-toast [data-part='close-button']:focus-visible {
      outline: 2px solid var(--demo-ring);
      outline-offset: 2px;
    }
    [data-timed]
      empty-tortilla-toast[data-state='entering']
      [data-empty-tortilla-component-name='toast'] {
      opacity: 0;
      transform: translateY(8px);
    }
    [data-timed]
      empty-tortilla-toast[data-state='leaving']
      [data-empty-tortilla-component-name='toast'] {
      opacity: 0;
      transform: translateY(-4px);
    }
  </style>
`;

const TIMED_TOAST = html`
  <empty-tortilla-toast-provider
    placement="bottom-right"
    region-label="Notifications"
  ></empty-tortilla-toast-provider>
`;

/**
 * Click Send to start a three-second countdown; the button turns into Undo, which cancels it.
 * Let it run out and the message is sent on its own; "Send another" then resets the demo.
 */
export const TailwindTimedButton: Story = {
  name: 'Tailwind — Timed button',
  parameters: { tailwind: true },
  args: {
    label: 'Send',
    outerClass:
      'group relative inline-flex h-9 cursor-pointer items-center gap-3 overflow-hidden rounded-md bg-accent px-3 text-sm font-medium text-on-accent shadow-sm motion-safe:transition-colors hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring before:bg-on-accent/20 disabled:cursor-default group-data-[phase=running]/timed:bg-fg group-data-[phase=running]/timed:text-canvas group-data-[phase=running]/timed:hover:bg-fg-hover group-data-[phase=sent]/timed:bg-success group-data-[phase=sent]/timed:text-on-success group-data-[phase=sent]/timed:hover:bg-success group-data-[phase=sent]/timed:before:opacity-0',
    // No start icon here: its empty wrapper would still take a gap and push the label off centre.
    startIconClass: 'empty:hidden',
    // Trimmed to the cap height, so its box centre is the letters' centre; the minimum width
    // keeps the button the same size as Send turns into Undo and Sent.
    labelClass:
      'relative block min-w-10 text-center leading-none [text-box:trim-both_cap_alphabetic]',
    endIconClass: 'relative flex',
  },
  render: (args) => html`
    ${TIMED_MOTION}
    <div data-timed data-phase="idle" class="group/timed flex flex-wrap items-center gap-3">
      ${renderTimedButton(
        args,
        timedRing(
          'relative grid size-6 place-items-center [&_[data-ring-track]]:stroke-current [&_[data-ring-track]]:opacity-25 [&_[data-ring-progress]]:stroke-current',
          'block text-[11px] font-semibold tabular-nums leading-none [text-box:trim-both_cap_alphabetic]',
        ),
      )}
      ${timedClock}
      <button
        type="button"
        data-timed-restart
        class="rounded-sm px-1 py-0.5 text-sm text-fg-muted underline hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        hidden
        @click=${onTimedRestart}
      >
        Send another
      </button>
      <span data-timed-status role="status" class="text-sm text-fg-muted"></span>
      ${TIMED_TOAST}
    </div>
  `,
  play: inTestRunner(timedPlay),
};

/** The CSS twin of the Timed button: Send, Undo while it counts down, Send another once sent. */
export const CSSTimedButton: Story = {
  name: 'CSS — Timed button',
  parameters: { tailwind: false },
  args: { label: 'Send', outerClass: 'btn-demo btn-timed' },
  render: (args) => html`
    ${BUTTON_CSS} ${TIMED_MOTION}
    <style>
      .timed-demo {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 12px;
      }
      .timed-demo .btn-timed {
        position: relative;
        gap: 12px;
        overflow: hidden;
        box-shadow: var(--demo-shadow-sm);
      }
      @media (prefers-reduced-motion: no-preference) {
        .timed-demo .btn-timed {
          transition: background-color 0.15s;
        }
      }
      .timed-demo .btn-timed::before {
        background: color-mix(in srgb, var(--demo-on-accent) 20%, transparent);
      }
      /* Sent: the sweep has done its job; the solid fill keeps the label readable. */
      .timed-demo[data-phase='sent'] .btn-timed::before {
        opacity: 0;
      }
      .timed-demo .btn-timed [data-part='label'],
      .timed-demo .btn-timed [data-part='end-icon'] {
        position: relative;
        line-height: 1;
      }
      /* Trimmed to the cap height, so its box centre is the letters' centre; the minimum width
         keeps the button the same size as Send turns into Undo and Sent. */
      .timed-demo .btn-timed [data-part='label'] {
        display: block;
        min-inline-size: 40px;
        text-align: center;
        text-box: trim-both cap alphabetic;
      }
      .timed-demo .btn-timed [data-part='end-icon'] {
        display: flex;
      }
      .timed-demo [data-timed-ring] {
        position: relative;
        display: grid;
        place-items: center;
        width: 24px;
        height: 24px;
      }
      .timed-demo [data-ring-track] {
        stroke: currentColor;
        opacity: 0.25;
      }
      .timed-demo [data-ring-progress] {
        stroke: currentColor;
      }
      /* The label's face and line height, tabular digits, trimmed the same way. */
      .timed-demo [data-timed-seconds] {
        display: block;
        font-size: 11px;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
        line-height: 1;
        text-box: trim-both cap alphabetic;
      }
      .timed-demo[data-phase='running'] .btn-timed {
        background: var(--demo-fg);
        color: var(--demo-bg);
      }
      .timed-demo[data-phase='running'] .btn-timed:hover {
        background: var(--demo-fg-hover);
      }
      .timed-demo[data-phase='sent'] .btn-timed,
      .timed-demo[data-phase='sent'] .btn-timed[data-state='disabled'] {
        background: var(--demo-success);
        color: var(--demo-on-success);
        opacity: 1;
        cursor: default;
      }
      .timed-demo [data-timed-restart] {
        margin: 0;
        padding: 2px 4px;
        border: 0;
        border-radius: var(--demo-radius-sm);
        background: transparent;
        color: var(--demo-fg-muted);
        font: inherit;
        font-size: 14px;
        line-height: 20px;
        text-decoration: underline;
        cursor: pointer;
      }
      .timed-demo [data-timed-restart]:hover {
        color: var(--demo-fg);
      }
      .timed-demo [data-timed-restart]:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .timed-demo [data-timed-status] {
        color: var(--demo-fg-muted);
        font-size: 14px;
        line-height: 20px;
      }
    </style>
    <div class="timed-demo" data-timed data-phase="idle">
      ${renderTimedButton(args, timedRing('', ''))} ${timedClock}
      <button type="button" data-timed-restart hidden @click=${onTimedRestart}>Send another</button>
      <span data-timed-status role="status"></span>
      ${TIMED_TOAST}
    </div>
  `,
  play: inTestRunner(timedPlay),
};
