import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Feedback/Block UI',
  component: 'empty-tortilla-block-ui',
  tags: ['autodocs'],
  args: {
    live: 'polite',
    blocked: true,
    fullscreen: false,
    label: 'Loading',
  },
  argTypes: {
    live: { control: 'select', options: ['polite', 'assertive', 'off'] },
    blocked: { control: 'boolean' },
    label: { control: 'text' },
    fullscreen: { control: 'boolean' },
    outerClass: { control: 'text' },
    contentClass: { control: 'text' },
    overlayClass: { control: 'text' },
    spinnerClass: { control: 'text' },
  },
};
export default meta;
type Story = StoryObj;

/**
 * The forms only save through their Save button, but a native submit (a script's
 * `requestSubmit()`, a submit button added later) would load the response in place of the
 * story, so it is stopped.
 */
const keepSubmitInStory = (e: SubmitEvent) => e.preventDefault();

const form = (onSave?: (e: Event) => void) => html`
  <form @submit=${keepSubmitInStory}>
    <label>Name <input name="name" type="text" autocomplete="name" value="Ada" /></label>
    <label
      >Email <input name="email" type="email" autocomplete="email" value="ada@example.com"
    /></label>
    <button type="button" @click=${onSave}>Save</button>
  </form>
`;
const FORM = form();

/** Every prop bound through args so any story's Controls panel works. */
const render = (args: Record<string, any>, content: unknown = FORM, overlay: unknown = '') => html`
  <empty-tortilla-block-ui
    .live=${args.live ?? 'polite'}
    .blocked=${args.blocked ?? true}
    .label=${args.label ?? 'Loading'}
    .fullscreen=${Boolean(args.fullscreen)}
    .outerClass=${args.outerClass}
    .contentClass=${args.contentClass}
    .overlayClass=${args.overlayClass}
    .spinnerClass=${args.spinnerClass}
  >
    ${content} ${overlay}
  </empty-tortilla-block-ui>
`;

// ── Unstyled ───────────────────────────────────────────────────────────────

/**
 * Bare by design: the region, inert and busy, an overlay after it with the composed spinner,
 * and a live region. Nothing dims and nothing is centred; the Tailwind and CSS pairs below
 * carry the look.
 */
export const Default: Story = {
  render: (args) => render(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const content = canvasElement.querySelector('[data-part="content"]')!;
    expect(content).toHaveAttribute('inert');
    expect(content).toHaveAttribute('aria-busy', 'true');
    expect(canvasElement.querySelector('[data-part="overlay"]')).toBeVisible();
    expect(canvasElement.querySelector('[data-part="status"]')).toHaveTextContent('Loading');
  }),
};

const toggleButtons = (cls = '') => {
  const setBlocked = (e: Event, blocked: boolean) => {
    const root = (e.target as HTMLElement).closest('.bu-host')!;
    (root.querySelector('empty-tortilla-block-ui') as HTMLElement & { blocked: boolean }).blocked =
      blocked;
  };
  return html`
    <p class="bu-toggles" style="display:flex;gap:8px;margin:0 0 12px">
      <button class=${cls} @click=${(e: Event) => setBlocked(e, true)}>Block</button>
      <button class=${cls} @click=${(e: Event) => setBlocked(e, false)}>Unblock</button>
    </p>
  `;
};

/** How long the Toggle story's pretend save takes. */
const SAVE_MS = 1500;

/** Save in the Toggle story: block the region, then release it once the "request" is done. */
const fakeSave = (e: Event) => {
  const bu = (e.currentTarget as HTMLElement).closest('empty-tortilla-block-ui') as HTMLElement & {
    blocked: boolean;
  };
  bu.blocked = true;
  setTimeout(() => (bu.blocked = false), SAVE_MS);
};

/**
 * Press Save: the form locks while it "saves", then is usable again with its values intact.
 * Focus on Save is parked on the overlay during the block and comes back afterwards. Block and
 * Unblock hold either state for a closer look.
 */
export const Toggle: Story = {
  args: { blocked: false, label: 'Saving' },
  render: (args) =>
    html`<div class="bu-host">${toggleButtons()} ${render(args, form(fakeSave))}</div>`,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const content = canvasElement.querySelector('[data-part="content"]')!;
    const status = canvasElement.querySelector('[data-part="status"]')!;
    const save = canvas.getByRole('button', { name: 'Save' });
    expect(content).not.toHaveAttribute('inert');
    await userEvent.click(save);
    await waitFor(() => expect(content).toHaveAttribute('inert'));
    expect(save).not.toHaveFocus();
    // Focus waits on the cover, which is named "Saving": focus says it, the region stays quiet.
    await waitFor(() => expect(canvas.getByRole('group', { name: 'Saving' })).toHaveFocus());
    expect(status).toHaveTextContent('');
    // The save finishes on its own and focus goes back where it was.
    await waitFor(() => expect(content).not.toHaveAttribute('inert'), { timeout: SAVE_MS * 2 });
    await waitFor(() => expect(save).toHaveFocus());
    expect(status).toHaveTextContent('');
    // Block and Unblock drive the same prop by hand.
    await userEvent.click(canvas.getByRole('button', { name: 'Block' }));
    await waitFor(() => expect(content).toHaveAttribute('inert'));
    await userEvent.click(canvas.getByRole('button', { name: 'Unblock' }));
    await waitFor(() => expect(content).not.toHaveAttribute('inert'));
  }),
};

/** Anything in the `overlay` slot replaces the spinner. */
export const CustomOverlay: Story = {
  name: 'Custom overlay content',
  args: { label: 'Waiting for the server' },
  render: (args) =>
    render(args, FORM, html`<p slot="overlay" style="margin:0">Waiting for the server…</p>`),
  play: inTestRunner(async ({ canvasElement }) => {
    expect(within(canvasElement).getByText('Waiting for the server…')).toBeVisible();
    // Stencil keeps the superseded fallback in the DOM, hidden, rather than removing it.
    expect(canvasElement.querySelector('empty-tortilla-spinner')).not.toBeVisible();
  }),
};

// ── Styled: Tailwind / CSS pair ────────────────────────────────────────────
// The same design twice: a profile card whose form dims under a frosted sheet with a ring
// spinner, and two buttons above it to block and release it. The spinner's outer element is
// an inline `<span>` (its only child is the visually-hidden label), so the ring needs
// `display: block` before width and height mean anything.

const TW_FOCUS =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';
const TW_INPUT = `h-9 rounded-md border border-line-strong bg-surface px-3 text-sm font-normal text-fg placeholder:text-fg-subtle ${TW_FOCUS}`;
/** The secondary button of the demo theme: the Block / Unblock toggles above each pair. */
const TW_SECONDARY = `inline-flex h-9 items-center rounded-md border border-line-strong bg-surface px-3 text-sm font-medium text-fg hover:bg-muted ${TW_FOCUS}`;
/**
 * The overlay is a script-only focus target (`tabindex="-1"`): it holds focus while the content
 * is inert, and the cover itself shows where focus is, so it draws no ring of its own. The
 * transparent outline still shows in forced colours.
 */
const TW_OVERLAY_FOCUS = 'outline-hidden';

const TW_FORM = html`
  <form class="flex flex-col gap-4" @submit=${keepSubmitInStory}>
    <div>
      <h3 class="text-base font-semibold text-fg">Profile</h3>
      <p class="text-sm text-fg-muted">Changes are saved when you press Save.</p>
    </div>
    <label class="flex flex-col gap-1.5 text-sm font-medium text-fg">
      Name
      <input name="name" type="text" autocomplete="name" value="Ada Lovelace" class=${TW_INPUT} />
    </label>
    <label class="flex flex-col gap-1.5 text-sm font-medium text-fg">
      Email
      <input
        name="email"
        type="email"
        autocomplete="email"
        value="ada@example.com"
        class=${TW_INPUT}
      />
    </label>
    <button
      type="button"
      class="inline-flex h-9 items-center self-start rounded-md bg-accent px-3 text-sm font-medium text-on-accent hover:bg-accent-hover ${TW_FOCUS}"
    >
      Save
    </button>
  </form>
`;

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    label: 'Saving',
    outerClass: 'w-full max-w-96 rounded-lg border border-line bg-surface p-4 font-sans shadow-sm',
    contentClass:
      'motion-safe:transition-opacity motion-safe:duration-150 [[data-state=blocked]_&]:opacity-40',
    overlayClass: `flex flex-col items-center justify-center gap-3 rounded-lg bg-surface/60 backdrop-blur-[2px] ${TW_OVERLAY_FOCUS}`,
    spinnerClass:
      'block h-9 w-9 motion-safe:animate-spin rounded-full border-4 border-muted border-t-accent',
  },
  render: (args) => html`
    <div class="bu-host font-sans">${toggleButtons(TW_SECONDARY)} ${render(args, TW_FORM)}</div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const content = canvasElement.querySelector('[data-part="content"]')!;
    expect(content).toHaveAttribute('inert');
    // Waited for: the dimming is a 150 ms transition when a frame was painted before the block.
    await waitFor(() => expect(getComputedStyle(content).opacity).toBe('0.4'));
    await userEvent.click(canvas.getByRole('button', { name: 'Unblock' }));
    await waitFor(() => expect(content).not.toHaveAttribute('inert'));
    await waitFor(() => expect(getComputedStyle(content).opacity).toBe('1'));
  }),
};

const CSS_FORM = html`
  <form class="bu-form" @submit=${keepSubmitInStory}>
    <div>
      <h3>Profile</h3>
      <p>Changes are saved when you press Save.</p>
    </div>
    <label>Name <input name="name" type="text" autocomplete="name" value="Ada Lovelace" /></label>
    <label
      >Email <input name="email" type="email" autocomplete="email" value="ada@example.com"
    /></label>
    <button type="button">Save</button>
  </form>
`;

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  // No Tailwind at all: these rules are the whole design, ready to paste into your own
  // stylesheet. Everything is scoped under the story's own wrapper, so nothing reaches the
  // other stories on the docs page.
  parameters: { tailwind: false },
  args: { label: 'Saving', outerClass: 'bu-demo' },
  render: (args) => html`
    <style>
      .bu-css {
        font-family:
          system-ui,
          -apple-system,
          'Segoe UI',
          sans-serif;
      }
      .bu-css .bu-toggles button {
        display: inline-flex;
        align-items: center;
        box-sizing: border-box;
        height: 36px;
        padding: 0 12px;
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
      .bu-css .bu-toggles button:hover {
        background: var(--demo-muted);
      }
      .bu-css button:focus-visible,
      .bu-css input:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .bu-css .bu-demo {
        box-sizing: border-box;
        width: min(384px, 100%);
        padding: 16px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-sm);
      }
      .bu-css .bu-form {
        display: flex;
        flex-direction: column;
        gap: 16px;
      }
      .bu-css .bu-form h3 {
        margin: 0;
        font-size: 16px;
        font-weight: 600;
        line-height: 24px;
      }
      .bu-css .bu-form p {
        margin: 0;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg-muted);
      }
      .bu-css .bu-form label {
        display: flex;
        flex-direction: column;
        gap: 6px;
        font-size: 14px;
        font-weight: 500;
        line-height: 20px;
      }
      .bu-css .bu-form input {
        box-sizing: border-box;
        height: 36px;
        padding: 0 12px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
        color: var(--demo-fg);
        font: inherit;
        font-weight: 400;
      }
      .bu-css .bu-form button {
        display: inline-flex;
        align-items: center;
        align-self: flex-start;
        box-sizing: border-box;
        height: 36px;
        padding: 0 12px;
        border: 0;
        border-radius: var(--demo-radius);
        background: var(--demo-accent);
        color: var(--demo-on-accent);
        font: inherit;
        font-size: 14px;
        font-weight: 500;
        line-height: 20px;
        cursor: pointer;
      }
      .bu-css .bu-form button:hover {
        background: var(--demo-accent-hover);
      }
      /* Driven by the component's own state attribute. */
      .bu-css .bu-demo[data-state='blocked'] [data-part='content'] {
        opacity: 0.4;
      }
      /* "display: flex" below would beat the UA stylesheet's [hidden] rule and keep the overlay
         on screen after unblocking — Tailwind's preflight guards [hidden] with !important,
         plain CSS has to do it itself. */
      .bu-css .bu-demo [data-part='overlay'][hidden] {
        display: none;
      }
      .bu-css .bu-demo [data-part='overlay'] {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 12px;
        border-radius: var(--demo-radius-lg);
        /* The frosted sheet: the surface colour at 60%, so the spinner on it stays opaque. */
        background: color-mix(in srgb, var(--demo-surface) 60%, transparent);
        backdrop-filter: blur(2px);
        /* A script-only focus target (tabindex="-1"): it holds focus while the content is
           inert, and the cover itself shows where focus is, so it draws no ring of its own.
           The transparent outline still shows in forced colours. */
        outline: 2px solid transparent;
        outline-offset: 2px;
      }
      /* The spinner's outer element is an inline span: block it before sizing it. */
      .bu-css .bu-demo [data-empty-tortilla-component-name='spinner'] {
        display: block;
        box-sizing: border-box;
        width: 36px;
        height: 36px;
        border: 4px solid var(--demo-muted);
        border-top-color: var(--demo-accent);
        border-radius: 50%;
      }
      @media (prefers-reduced-motion: no-preference) {
        .bu-css .bu-demo [data-part='content'] {
          transition: opacity 150ms ease;
        }
        .bu-css .bu-demo [data-empty-tortilla-component-name='spinner'] {
          animation: bu-spin 1s linear infinite;
        }
      }
      @keyframes bu-spin {
        to {
          transform: rotate(360deg);
        }
      }
    </style>
    <div class="bu-host bu-css">${toggleButtons()} ${render(args, CSS_FORM)}</div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const content = canvasElement.querySelector('[data-part="content"]')!;
    // Waited for: the dimming is a 150 ms transition when a frame was painted before the block.
    await waitFor(() => expect(getComputedStyle(content).opacity).toBe('0.4'));
    const spinner = canvasElement.querySelector('[data-empty-tortilla-component-name="spinner"]')!;
    expect(getComputedStyle(spinner).display).toBe('block');
    await userEvent.click(canvas.getByRole('button', { name: 'Unblock' }));
    await waitFor(() => expect(content).not.toHaveAttribute('inert'));
  }),
};

// ── Fullscreen (Tailwind / CSS pair) ───────────────────────────────────────
// `fullscreen` fixes the overlay to the viewport instead of the region: the whole app waits, as
// while a site publishes. Here the "viewport" is a small app frame — `contain: paint` makes the
// frame the containing block of the fixed overlay, so the story covers its frame and not the
// docs page around it. In an app, leave the frame out and the overlay covers the window. The
// cover is the modal backdrop of the demo theme; the composed spinner becomes a surface tile
// with the ring drawn by its own ::before, so it reads on the backdrop in either theme.

interface AppClasses {
  frame?: string;
  header?: string;
  brand?: string;
  body?: string;
  title?: string;
  text?: string;
  primary?: string;
}

const renderAppFrame = (args: Record<string, any>, c: AppClasses = {}) => html`
  <div data-app-frame class=${c.frame ?? ''}>
    ${render(
      args,
      html`
        <header class=${c.header ?? ''}>
          <span class=${c.brand ?? ''}>Acme Sites</span>
          <button type="button" class=${c.primary ?? ''}>Publish</button>
        </header>
        <div class=${c.body ?? ''}>
          <h3 class=${c.title ?? ''}>Spring launch</h3>
          <p class=${c.text ?? ''}>
            Your changes go live on acme.example when publishing finishes. Editing is paused until
            then.
          </p>
        </div>
      `,
    )}
  </div>
`;

export const TailwindFullscreen: Story = {
  name: 'Tailwind — Fullscreen',
  parameters: { tailwind: true },
  args: {
    label: 'Publishing',
    fullscreen: true,
    overlayClass: `z-10 grid place-items-center rounded-xl bg-overlay ${TW_OVERLAY_FOCUS}`,
    spinnerClass:
      "grid h-16 w-16 place-items-center rounded-xl bg-surface shadow-lg before:h-8 before:w-8 before:rounded-full before:border-4 before:border-muted before:border-t-accent before:content-[''] motion-safe:before:animate-spin",
  },
  render: (args) => html`
    <div class="bu-host font-sans">
      ${toggleButtons(TW_SECONDARY)}
      ${renderAppFrame(args, {
        frame:
          'relative min-h-60 w-full max-w-md rounded-xl border border-line bg-canvas text-fg [contain:paint]',
        header: 'flex items-center justify-between gap-3 border-b border-line px-4 py-3',
        brand: 'text-sm font-semibold',
        body: 'flex flex-col gap-1 p-4',
        title: 'text-base font-semibold',
        text: 'text-sm text-fg-muted',
        primary: `inline-flex h-8 items-center rounded-md bg-accent px-2.5 text-sm font-medium text-on-accent hover:bg-accent-hover ${TW_FOCUS}`,
      })}
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const overlay = canvasElement.querySelector<HTMLElement>('[data-part="overlay"]')!;
    const frame = canvasElement.querySelector<HTMLElement>('[data-app-frame]')!;
    expect(getComputedStyle(overlay).position).toBe('fixed');
    // Contained by the frame, not the page.
    expect(Math.round(overlay.getBoundingClientRect().width)).toBe(frame.clientWidth);
  }),
};

export const CSSFullscreen: Story = {
  name: 'CSS — Fullscreen',
  parameters: { tailwind: false },
  args: { label: 'Publishing', fullscreen: true, outerClass: 'bu-full' },
  render: (args) => html`
    <style>
      .bu-full-demo {
        font-family:
          system-ui,
          -apple-system,
          'Segoe UI',
          sans-serif;
      }
      .bu-full-demo .bu-toggles button,
      .bu-full-demo header button {
        display: inline-flex;
        align-items: center;
        box-sizing: border-box;
        height: 36px;
        padding: 0 12px;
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
      .bu-full-demo .bu-toggles button:hover {
        background: var(--demo-muted);
      }
      .bu-full-demo header button {
        height: 32px;
        padding: 0 10px;
        border: 0;
        background: var(--demo-accent);
        color: var(--demo-on-accent);
      }
      .bu-full-demo header button:hover {
        background: var(--demo-accent-hover);
      }
      .bu-full-demo button:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      /* The frame stands in for the viewport: contain: paint makes it the containing block of
         the fixed overlay. */
      .bu-full-demo [data-app-frame] {
        position: relative;
        box-sizing: border-box;
        width: 100%;
        max-width: 448px;
        min-height: 240px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-xl);
        background: var(--demo-bg);
        color: var(--demo-fg);
        contain: paint;
      }
      .bu-full-demo header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 12px 16px;
        border-bottom: 1px solid var(--demo-line);
      }
      .bu-full-demo header span {
        font-size: 14px;
        font-weight: 600;
        line-height: 20px;
      }
      .bu-full-demo header + div {
        display: flex;
        flex-direction: column;
        gap: 4px;
        padding: 16px;
      }
      .bu-full-demo h3 {
        margin: 0;
        font-size: 16px;
        font-weight: 600;
        line-height: 24px;
      }
      .bu-full-demo p {
        margin: 0;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg-muted);
      }
      .bu-full-demo .bu-toggles {
        margin: 0 0 12px;
      }
      .bu-full [data-part='overlay'] {
        z-index: 10;
        display: grid;
        place-items: center;
        border-radius: var(--demo-radius-xl);
        background: var(--demo-overlay);
        /* A script-only focus target: see the Styled pair. */
        outline: 2px solid transparent;
        outline-offset: 2px;
      }
      /* "display: grid" above would beat the UA stylesheet's [hidden] rule. */
      .bu-full [data-part='overlay'][hidden] {
        display: none;
      }
      /* The spinner's outer element is the tile; its ::before is the ring. */
      .bu-full [data-empty-tortilla-component-name='spinner'] {
        display: grid;
        place-items: center;
        width: 64px;
        height: 64px;
        border-radius: var(--demo-radius-xl);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-lg);
      }
      .bu-full [data-empty-tortilla-component-name='spinner']::before {
        content: '';
        box-sizing: border-box;
        width: 32px;
        height: 32px;
        border: 4px solid var(--demo-muted);
        border-top-color: var(--demo-accent);
        border-radius: 50%;
      }
      @media (prefers-reduced-motion: no-preference) {
        .bu-full [data-empty-tortilla-component-name='spinner']::before {
          animation: bu-full-spin 1s linear infinite;
        }
      }
      @keyframes bu-full-spin {
        to {
          transform: rotate(360deg);
        }
      }
    </style>
    <div class="bu-host bu-full-demo">${toggleButtons()} ${renderAppFrame(args)}</div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const overlay = canvasElement.querySelector<HTMLElement>('[data-part="overlay"]')!;
    expect(getComputedStyle(overlay).position).toBe('fixed');
    const spinner = canvasElement.querySelector('[data-empty-tortilla-component-name="spinner"]')!;
    expect(getComputedStyle(spinner).display).toBe('grid');
  }),
};

// ── Custom overlay (Tailwind / CSS pair) ───────────────────────────────────
// The `overlay` slot replaces the spinner with the story's own notice: a small card that says
// what is happening and offers Cancel. The overlay is not inert — only the content is — so the
// one control left is the way out. "Refresh" in the card's header starts the block again.

const INVOICES = [
  { customer: 'Northwind Traders', status: 'Paid' },
  { customer: 'Contoso Ltd', status: 'Due' },
  { customer: 'Fabrikam Inc', status: 'Overdue' },
];

interface InvoiceClasses {
  header?: string;
  title?: string;
  refresh?: string;
  list?: string;
  row?: string;
  badge?: Record<string, string>;
  notice?: string;
  ring?: string;
  noticeText?: string;
  cancel?: string;
}

const setBlockedFrom = (e: Event, blocked: boolean) => {
  const root = (e.currentTarget as HTMLElement).closest('.bu-host')!;
  (root.querySelector('empty-tortilla-block-ui') as HTMLElement & { blocked: boolean }).blocked =
    blocked;
};

const renderInvoices = (args: Record<string, any>, c: InvoiceClasses = {}) =>
  render(
    args,
    html`
      <div class=${c.header ?? ''}>
        <h3 class=${c.title ?? ''}>Recent invoices</h3>
        <button
          type="button"
          class=${c.refresh ?? ''}
          @click=${(e: Event) => setBlockedFrom(e, true)}
        >
          Refresh
        </button>
      </div>
      <ul class=${c.list ?? ''}>
        ${INVOICES.map(
          (i) => html`
            <li class=${c.row ?? ''}>
              <span>${i.customer}</span>
              <span data-status=${i.status.toLowerCase()} class=${c.badge?.[i.status] ?? ''}
                >${i.status}</span
              >
            </li>
          `,
        )}
      </ul>
    `,
    html`
      <div slot="overlay" class=${c.notice ?? ''}>
        <span aria-hidden="true" class=${c.ring ?? ''} data-ring></span>
        <span class=${c.noticeText ?? ''}>Refreshing invoices…</span>
        <button
          type="button"
          class=${c.cancel ?? ''}
          @click=${(e: Event) => setBlockedFrom(e, false)}
        >
          Cancel
        </button>
      </div>
    `,
  );

const playCustomOverlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const content = canvasElement.querySelector('[data-part="content"]')!;
  expect(content).toHaveAttribute('inert');
  expect(canvas.getByText('Refreshing invoices…')).toBeVisible();
  await userEvent.click(canvas.getByRole('button', { name: 'Cancel' }));
  await waitFor(() => expect(content).not.toHaveAttribute('inert'));
  await userEvent.click(canvas.getByRole('button', { name: 'Refresh' }));
  await waitFor(() => expect(content).toHaveAttribute('inert'));
};

export const TailwindCustomOverlay: Story = {
  name: 'Tailwind — Custom overlay',
  parameters: { tailwind: true },
  args: {
    label: 'Refreshing invoices',
    outerClass: 'w-full max-w-96 rounded-lg border border-line bg-surface font-sans text-fg',
    contentClass:
      'motion-safe:transition-opacity motion-safe:duration-150 [[data-state=blocked]_&]:opacity-40',
    overlayClass: `flex items-center justify-center rounded-lg bg-surface/60 p-4 backdrop-blur-[2px] ${TW_OVERLAY_FOCUS}`,
  },
  render: (args) => html`
    <div class="bu-host font-sans">
      ${renderInvoices(args, {
        header: 'flex items-center justify-between gap-3 border-b border-line px-4 py-3',
        title: 'text-sm font-semibold',
        refresh: `inline-flex h-8 items-center rounded-md px-2.5 text-sm font-medium text-fg hover:bg-muted ${TW_FOCUS}`,
        list: 'm-0 list-none divide-y divide-line p-0',
        row: 'flex items-center justify-between gap-3 px-4 py-3 text-sm',
        badge: {
          Paid: 'rounded-full bg-success-soft px-2 py-0.5 text-xs font-medium text-success-fg',
          Due: 'rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-fg',
          Overdue: 'rounded-full bg-danger-soft px-2 py-0.5 text-xs font-medium text-danger-fg',
        },
        notice:
          'flex flex-wrap items-center justify-center gap-3 rounded-lg border border-line bg-surface py-2 pe-2 ps-4 text-sm shadow-md',
        ring: 'block h-4 w-4 shrink-0 rounded-full border-2 border-muted border-t-accent motion-safe:animate-spin',
        noticeText: 'font-medium',
        cancel: `inline-flex h-8 items-center rounded-md border border-line-strong bg-surface px-2.5 text-sm font-medium text-fg hover:bg-muted ${TW_FOCUS}`,
      })}
    </div>
  `,
  play: inTestRunner(playCustomOverlay),
};

export const CSSCustomOverlay: Story = {
  name: 'CSS — Custom overlay',
  parameters: { tailwind: false },
  args: { label: 'Refreshing invoices', outerClass: 'bu-inv' },
  render: (args) => html`
    <style>
      .bu-inv-demo {
        font-family:
          system-ui,
          -apple-system,
          'Segoe UI',
          sans-serif;
        font-size: 14px;
        line-height: 20px;
      }
      .bu-inv-demo .bu-inv {
        box-sizing: border-box;
        width: min(384px, 100%);
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        color: var(--demo-fg);
      }
      .bu-inv-demo [data-part='content'] > div:first-child {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 12px 16px;
        border-bottom: 1px solid var(--demo-line);
      }
      .bu-inv-demo h3 {
        margin: 0;
        font-size: 14px;
        font-weight: 600;
        line-height: 20px;
      }
      .bu-inv-demo ul {
        margin: 0;
        padding: 0;
        list-style: none;
      }
      .bu-inv-demo li {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 12px 16px;
      }
      .bu-inv-demo li + li {
        border-top: 1px solid var(--demo-line);
      }
      .bu-inv-demo [data-status] {
        padding: 2px 8px;
        border-radius: 9999px;
        background: var(--demo-muted);
        font-size: 12px;
        font-weight: 500;
        line-height: 16px;
      }
      .bu-inv-demo [data-status='paid'] {
        background: var(--demo-success-soft);
        color: var(--demo-success-fg);
      }
      .bu-inv-demo [data-status='overdue'] {
        background: var(--demo-danger-soft);
        color: var(--demo-danger-fg);
      }
      .bu-inv-demo button {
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
        cursor: pointer;
      }
      .bu-inv-demo button:hover {
        background: var(--demo-muted);
      }
      .bu-inv-demo button:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .bu-inv-demo .bu-inv[data-state='blocked'] [data-part='content'] {
        opacity: 0.4;
      }
      .bu-inv-demo [data-part='overlay'] {
        display: flex;
        align-items: center;
        justify-content: center;
        box-sizing: border-box;
        padding: 16px;
        border-radius: var(--demo-radius-lg);
        /* The frosted sheet: the surface colour at 60%, so the notice on it stays opaque. */
        background: color-mix(in srgb, var(--demo-surface) 60%, transparent);
        backdrop-filter: blur(2px);
        /* A script-only focus target: see the Styled pair. */
        outline: 2px solid transparent;
        outline-offset: 2px;
      }
      /* "display: flex" above would beat the UA stylesheet's [hidden] rule. */
      .bu-inv-demo [data-part='overlay'][hidden] {
        display: none;
      }
      .bu-inv-demo [slot='overlay'] {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: center;
        gap: 12px;
        padding-block: 8px;
        padding-inline: 16px 8px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow);
        font-weight: 500;
      }
      .bu-inv-demo [slot='overlay'] button {
        border: 1px solid var(--demo-line-strong);
        background: var(--demo-surface);
      }
      .bu-inv-demo [slot='overlay'] button:hover {
        background: var(--demo-muted);
      }
      .bu-inv-demo [data-ring] {
        display: block;
        flex-shrink: 0;
        box-sizing: border-box;
        width: 16px;
        height: 16px;
        border: 2px solid var(--demo-muted);
        border-top-color: var(--demo-accent);
        border-radius: 50%;
      }
      @media (prefers-reduced-motion: no-preference) {
        .bu-inv-demo [data-part='content'] {
          transition: opacity 150ms ease;
        }
        .bu-inv-demo [data-ring] {
          animation: bu-inv-spin 1s linear infinite;
        }
      }
      @keyframes bu-inv-spin {
        to {
          transform: rotate(360deg);
        }
      }
    </style>
    <div class="bu-host bu-inv-demo">${renderInvoices(args)}</div>
  `,
  play: inTestRunner(playCustomOverlay),
};
