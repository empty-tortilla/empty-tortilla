import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect } from 'storybook/test';
import { inTestRunner, themeColor } from '../../../story-utils';

const meta: Meta = {
  title: 'Display/Status',
  component: 'empty-tortilla-status',
  tags: ['autodocs'],
  args: {
    indicator: false,
    live: 'off',
    offset: '0px',
    placement: 'bottom-end',
    status: 'default',
  },
  argTypes: {
    status: { control: 'text' },
    label: { control: 'text' },
    statusLabel: { control: 'text' },
    live: { control: 'select', options: ['polite', 'assertive', 'off'] },
    indicator: { control: 'boolean' },
    placement: {
      control: 'inline-radio',
      options: ['top-start', 'top-end', 'bottom-start', 'bottom-end'],
    },
    offset: { control: 'text' },
    outerClass: { control: 'text' },
    anchorClass: { control: 'text' },
    dotClass: { control: 'text' },
    labelClass: { control: 'text' },
  },
};
export default meta;
type Story = StoryObj;

const render = (args: Record<string, any>, slotted?: unknown) => html`
  <empty-tortilla-status
    .status=${args.status ?? 'default'}
    .label=${args.label}
    .statusLabel=${args.statusLabel}
    .live=${args.live ?? 'off'}
    ?indicator=${Boolean(args.indicator)}
    .placement=${args.placement ?? 'bottom-end'}
    .offset=${args.offset ?? '0px'}
    .outerClass=${args.outerClass}
    .anchorClass=${args.anchorClass}
    .dotClass=${args.dotClass}
    .labelClass=${args.labelClass}
    >${slotted ?? ''}</empty-tortilla-status
  >
`;

// ── Unstyled ───────────────────────────────────────────────────────────────
// An `aria-hidden` dot and a visually-hidden label. With no stylesheet the dot
// has no size at all — which is the point: the meaning lives in the label and
// in `data-state`, not in the colour.

/**
 * Bare by design: the dot has no size and no colour until a stylesheet gives it one, so only
 * the label shows.
 */
export const Default: Story = {
  args: { status: 'online', label: 'Online' },
  render: (args) => render(args),
  play: inTestRunner(async ({ canvasElement }) => {
    expect(canvasElement.querySelector('[data-part="dot"]')).toHaveAttribute('aria-hidden', 'true');
  }),
};

export const Statuses: Story = {
  name: 'A set of statuses',
  args: {},
  render: (args) =>
    html`${['online', 'away', 'offline', 'error'].map((s) =>
      render({ ...args, status: s, label: s[0]!.toUpperCase() + s.slice(1) }),
    )}`,
  play: inTestRunner(async ({ canvasElement }) => {
    expect(
      canvasElement.querySelectorAll('[data-empty-tortilla-component-name="status"]'),
    ).toHaveLength(4);
  }),
};

/**
 * Blank on purpose: no `label`, and an unstyled dot has no size. Screen readers still hear
 * "online" — the status is rendered as visually hidden text. Style the dot (see the styled
 * stories) to make it visible.
 */
export const DotOnly: Story = {
  name: 'Dot only, still announced',
  args: { status: 'online' },
  render: (args) => render(args),
  play: inTestRunner(async ({ canvasElement }) => {
    // No visible label, but the meaning is still in the accessibility tree — a bare coloured
    // dot would say nothing at all.
    const label = canvasElement.querySelector<HTMLElement>('[data-part="label"]')!;
    expect(label).toHaveTextContent('online');
    expect(label.getBoundingClientRect().width).toBeLessThanOrEqual(1);
  }),
};

/** The pills after the bound one in the styled pair. */
const STYLED_MORE = [
  { status: 'away', label: 'Away' },
  { status: 'offline', label: 'Offline' },
];

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    status: 'online',
    label: 'Online',
    outerClass:
      'inline-flex items-center gap-2 rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-fg',
    // Keyed off the status the outer element publishes, so one class string serves them all.
    dotClass:
      'inline-block h-2 w-2 rounded-full bg-line-strong [[data-state=online]_&]:bg-success [[data-state=away]_&]:bg-warning [[data-state=error]_&]:bg-danger',
  },
  // The first pill is bound to the controls; the other two are fixed context.
  render: (args) => html`
    <div class="flex flex-wrap items-center gap-2 font-sans [&>empty-tortilla-status]:flex">
      ${render(args)} ${STYLED_MORE.map((p) => render({ ...args, ...p }))}
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const dot = canvasElement.querySelector<HTMLElement>('[data-part="dot"]')!;
    expect(dot).toHaveClass('[[data-state=online]_&]:bg-success');
    expect(getComputedStyle(dot).backgroundColor).toBe(themeColor('--demo-success'));
  }),
};

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  args: { status: 'online', label: 'Online' },
  render: (args) => html`
    <style>
      .css-status-demo {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
        font-family: ui-sans-serif, system-ui, sans-serif;
      }
      /* The host is the flex item: a flex box itself, so the pill has no line box around it. */
      .css-status-demo > empty-tortilla-status {
        display: flex;
      }
      .css-status-demo [data-empty-tortilla-component-name='status'] {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 4px 10px;
        border-radius: 9999px;
        background: var(--demo-muted);
        font-size: 12px;
        line-height: 16px;
        font-weight: 500;
        color: var(--demo-fg);
      }
      .css-status-demo [data-part='dot'] {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        display: inline-block;
        background: var(--demo-line-strong);
      }
      /* Keyed off the status the outer element publishes. */
      .css-status-demo [data-state='online'] [data-part='dot'] {
        background: var(--demo-success);
      }
      .css-status-demo [data-state='away'] [data-part='dot'] {
        background: var(--demo-warning);
      }
      .css-status-demo [data-state='error'] [data-part='dot'] {
        background: var(--demo-danger);
      }
    </style>
    <div class="css-status-demo">
      ${render(args)} ${STYLED_MORE.map((p) => render({ ...args, ...p }))}
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const dot = canvasElement.querySelector<HTMLElement>('[data-part="dot"]')!;
    expect(getComputedStyle(dot).borderRadius).toBe('50%');
  }),
};

// ── Indicator mode ─────────────────────────────────────────────────────────

const AVATAR_CSS = html`
  <style>
    .indicator-demo {
      display: flex;
      flex-wrap: wrap;
      gap: 22px;
      align-items: center;
      font-family: ui-sans-serif, system-ui, sans-serif;
      font-size: 12px;
      color: var(--demo-fg-muted);
    }
    .indicator-demo .avatar {
      display: block;
      width: 44px;
      height: 44px;
      border-radius: 50%;
      background: var(--demo-emphasis);
    }
    /* The dot needs a ring in the page's own background colour, or it reads as a smudge on
       the avatar rather than a marker sitting on top of it. */
    .indicator-demo [data-part='dot'] {
      width: 12px;
      height: 12px;
      border-radius: 50%;
      background: var(--demo-line-strong);
      box-shadow: 0 0 0 2px var(--demo-bg);
    }
    .indicator-demo [data-state='online'] [data-part='dot'] {
      background: var(--demo-success);
    }
    .indicator-demo [data-state='away'] [data-part='dot'] {
      background: var(--demo-warning);
    }
    /* Offline is hollow as well as grey, so it does not rest on the hue alone. */
    .indicator-demo [data-state='offline'] [data-part='dot'] {
      background: var(--demo-bg);
      box-shadow:
        inset 0 0 0 2px var(--demo-line-strong),
        0 0 0 2px var(--demo-bg);
    }
    .indicator-demo figure {
      margin: 0;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
    }
  </style>
`;

export const Indicator: Story = {
  name: 'Indicator on an avatar',
  args: { indicator: true, status: 'online', statusLabel: 'Ada Lovelace is online' },
  render: (args) => html`
    ${AVATAR_CSS}
    <div class="indicator-demo">${render(args, html`<span class="avatar"></span>`)}</div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const root = canvasElement.querySelector<HTMLElement>(
      '[data-empty-tortilla-component-name="status"]',
    )!;
    const dot = canvasElement.querySelector<HTMLElement>('[data-part="dot"]')!;
    const avatar = canvasElement.querySelector<HTMLElement>('.avatar')!;
    const d = dot.getBoundingClientRect();
    const a = avatar.getBoundingClientRect();
    // Straddling the bottom-end corner: past the avatar's edge, not tucked inside it.
    expect(d.right).toBeGreaterThan(a.right - 1);
    expect(d.bottom).toBeGreaterThan(a.bottom - 1);
    expect(getComputedStyle(root).position).toBe('relative');
  }),
};

export const IndicatorPlacements: Story = {
  name: 'All four corners',
  args: { indicator: true, status: 'online' },
  render: (args) => html`
    ${AVATAR_CSS}
    <div class="indicator-demo">
      ${(['top-start', 'top-end', 'bottom-start', 'bottom-end'] as const).map(
        (placement) => html`
          <figure>
            ${render({ ...args, placement }, html`<span class="avatar"></span>`)}
            <figcaption>${placement}</figcaption>
          </figure>
        `,
      )}
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const roots = canvasElement.querySelectorAll('[data-empty-tortilla-component-name="status"]');
    expect(roots).toHaveLength(4);
    expect(roots[0]).toHaveAttribute('data-placement', 'top-start');
  }),
};

export const IndicatorRightToLeft: Story = {
  name: 'Indicator, right to left',
  args: { indicator: true, status: 'online', placement: 'bottom-end' },
  render: (args) => html`
    ${AVATAR_CSS}
    <div class="indicator-demo" dir="rtl">${render(args, html`<span class="avatar"></span>`)}</div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const dot = canvasElement.querySelector<HTMLElement>('[data-part="dot"]')!;
    const avatar = canvasElement.querySelector<HTMLElement>('.avatar')!;
    const d = dot.getBoundingClientRect();
    const a = avatar.getBoundingClientRect();
    // "end" means the left edge in RTL — the logical insets mirror on their own, with no
    // second rule and no direction-aware JS.
    expect(d.left).toBeLessThan(a.left + 1);
    expect(d.bottom).toBeGreaterThan(a.bottom - 1);
  }),
};

// ── Styled, indicator (Tailwind / CSS pair) ────────────────────────────────
// The other shape: the dot pinned to the corner of what it marks. Presence on three avatars —
// online, away, offline (hollow as well as grey, so it never rests on the hue alone) — and an
// unread count on a notifications button, where the `dot` slot carries the number. The first
// avatar is bound to args; the rest are fixed context.

const INDICATOR_PEOPLE = [
  { initials: 'GH', status: 'away', statusLabel: 'Grace Hopper is away' },
  { initials: 'KJ', status: 'offline', statusLabel: 'Katherine Johnson is offline' },
];

const TW_AVATAR =
  'grid size-11 place-items-center rounded-full bg-muted text-sm font-semibold text-fg';
// The ring in the page colour lifts the dot off the avatar instead of reading as a smudge on it.
const TW_INDICATOR_DOT =
  'block size-3 rounded-full bg-line-strong ring-2 ring-canvas [[data-state=online]_&]:bg-success [[data-state=away]_&]:bg-warning [[data-state=offline]_&]:border-2 [[data-state=offline]_&]:border-line-strong [[data-state=offline]_&]:bg-canvas';
const TW_COUNT_DOT =
  'inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-danger px-[5px] text-xs font-semibold leading-none text-on-danger ring-2 ring-canvas';

export const TailwindIndicator: Story = {
  name: 'Tailwind — Indicator',
  parameters: { tailwind: true },
  args: {
    indicator: true,
    status: 'online',
    statusLabel: 'Ada Lovelace is online',
    placement: 'bottom-end',
    offset: '2px',
    dotClass: TW_INDICATOR_DOT,
    anchorClass: 'block',
  },
  render: (args) => html`
    <div class="flex flex-wrap items-center gap-6 font-sans">
      ${render(args, html`<span class=${TW_AVATAR}>AL</span>`)}
      ${INDICATOR_PEOPLE.map((p) =>
        render(
          { ...args, status: p.status, statusLabel: p.statusLabel },
          html`<span class=${TW_AVATAR}>${p.initials}</span>`,
        ),
      )}
      ${render(
        {
          ...args,
          status: 'unread',
          statusLabel: '3 unread',
          placement: 'top-end',
          offset: '4px',
          dotClass: TW_COUNT_DOT,
        },
        html`<span slot="dot">3</span>
          <button
            type="button"
            aria-label="Notifications"
            class="grid size-11 cursor-pointer place-items-center rounded-lg border border-line-strong bg-surface text-fg hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <empty-tortilla-icon
              icon="lucide:bell"
              size="20"
              aria-hidden="true"
            ></empty-tortilla-icon>
          </button>`,
      )}
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const roots = canvasElement.querySelectorAll<HTMLElement>(
      '[data-empty-tortilla-component-name="status"]',
    );
    expect(roots).toHaveLength(4);
    const dot = roots[0]!.querySelector<HTMLElement>('[data-part="dot"]')!;
    expect(getComputedStyle(dot).backgroundColor).toBe(themeColor('--demo-success'));
    expect(roots[0]!.querySelector('[data-part="label"]')).toHaveTextContent(
      'Ada Lovelace is online',
    );
  }),
};

export const CSSIndicator: Story = {
  name: 'CSS — Indicator',
  parameters: { tailwind: false },
  args: {
    indicator: true,
    status: 'online',
    statusLabel: 'Ada Lovelace is online',
    placement: 'bottom-end',
    offset: '2px',
    dotClass: 'presence',
  },
  render: (args) => html`
    <style>
      .css-indicator-demo {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 24px;
        font-family: ui-sans-serif, system-ui, sans-serif;
      }
      .css-indicator-demo [data-part='anchor'] {
        display: block;
      }
      .css-indicator-demo .avatar {
        display: grid;
        place-items: center;
        inline-size: 44px;
        block-size: 44px;
        border-radius: 9999px;
        background: var(--demo-muted);
        font-size: 14px;
        line-height: calc(20 / 14);
        font-weight: 600;
        color: var(--demo-fg);
      }
      /* The ring in the page colour lifts the dot off the avatar instead of reading as a
         smudge on it. */
      .css-indicator-demo .presence {
        display: block;
        box-sizing: border-box;
        inline-size: 12px;
        block-size: 12px;
        border-radius: 9999px;
        background: var(--demo-line-strong);
        box-shadow: 0 0 0 2px var(--demo-bg);
      }
      .css-indicator-demo [data-state='online'] .presence {
        background: var(--demo-success);
      }
      .css-indicator-demo [data-state='away'] .presence {
        background: var(--demo-warning);
      }
      /* Offline is hollow as well as grey, so it does not rest on the hue alone. */
      .css-indicator-demo [data-state='offline'] .presence {
        border: 2px solid var(--demo-line-strong);
        background: var(--demo-bg);
      }
      .css-indicator-demo .count {
        display: inline-flex;
        box-sizing: border-box;
        align-items: center;
        justify-content: center;
        min-inline-size: 18px;
        block-size: 18px;
        padding: 0 5px;
        border-radius: 9999px;
        background: var(--demo-danger);
        box-shadow: 0 0 0 2px var(--demo-bg);
        font-size: 12px;
        line-height: 1;
        font-weight: 600;
        color: var(--demo-on-danger);
      }
      .css-indicator-demo .bell {
        display: grid;
        box-sizing: border-box;
        place-items: center;
        inline-size: 44px;
        block-size: 44px;
        margin: 0;
        padding: 0;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        color: var(--demo-fg);
        font: inherit;
        cursor: pointer;
      }
      /* The icon is a block, so it sits in the middle of the square button. */
      .css-indicator-demo .bell [data-empty-tortilla-component-name='icon'] {
        display: block;
      }
      .css-indicator-demo .bell:hover {
        background: var(--demo-muted);
      }
      .css-indicator-demo .bell:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
    </style>
    <div class="css-indicator-demo">
      ${render(args, html`<span class="avatar">AL</span>`)}
      ${INDICATOR_PEOPLE.map((p) =>
        render(
          { ...args, status: p.status, statusLabel: p.statusLabel },
          html`<span class="avatar">${p.initials}</span>`,
        ),
      )}
      ${render(
        {
          ...args,
          status: 'unread',
          statusLabel: '3 unread',
          placement: 'top-end',
          offset: '4px',
          dotClass: 'count',
        },
        html`<span slot="dot">3</span>
          <button type="button" class="bell" aria-label="Notifications">
            <empty-tortilla-icon
              icon="lucide:bell"
              size="20"
              aria-hidden="true"
            ></empty-tortilla-icon>
          </button>`,
      )}
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const roots = canvasElement.querySelectorAll<HTMLElement>(
      '[data-empty-tortilla-component-name="status"]',
    );
    expect(roots).toHaveLength(4);
    const dot = roots[0]!.querySelector<HTMLElement>('[data-part="dot"]')!;
    expect(getComputedStyle(dot).backgroundColor).toBe(themeColor('--demo-success'));
    expect(roots[3]!.querySelector('[data-part="label"]')).toHaveTextContent('3 unread');
  }),
};

export const IndicatorWithCount: Story = {
  name: 'Indicator with a count',
  args: { indicator: true, status: 'unread', placement: 'top-end', statusLabel: '3 unread' },
  render: (args) => html`
    ${AVATAR_CSS}
    <style>
      .count-demo [data-part='dot'] {
        min-width: 18px;
        height: 18px;
        box-sizing: border-box;
        padding: 0 5px;
        border-radius: 9999px;
        background: var(--demo-danger);
        color: var(--demo-on-danger);
        font-size: 12px;
        line-height: 1;
        font-weight: 600;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 0 0 2px var(--demo-bg);
      }
      .count-demo .bell {
        display: inline-flex;
        width: 36px;
        height: 36px;
        box-sizing: border-box;
        align-items: center;
        justify-content: center;
        border-radius: var(--demo-radius-lg);
        border: 1px solid var(--demo-line);
        background: var(--demo-surface);
        color: var(--demo-fg);
      }
      .count-demo .bell [data-empty-tortilla-component-name='icon'] {
        display: block;
      }
    </style>
    <div class="indicator-demo count-demo">
      ${render(
        args,
        // Both slots in one fragment: the count replaces the dot, the bell is the anchor.
        html`<span slot="dot">3</span
          ><span class="bell" aria-hidden="true"
            ><empty-tortilla-icon icon="lucide:bell" size="18"></empty-tortilla-icon
          ></span>`,
      )}
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    // The dot slot takes arbitrary content, so the same positioning serves a count badge.
    expect(canvasElement.querySelector('[data-part="label"]')).toHaveTextContent('3 unread');
  }),
};
