import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Feedback/Spinner',
  component: 'empty-tortilla-spinner',
  tags: ['autodocs'],
  args: {
    live: 'polite',
    disableAnimations: false,
    loadingLabel: 'Loading',
    size: '24px',
  },
  argTypes: {
    live: { control: 'select', options: ['polite', 'assertive', 'off'] },
    size: { control: 'text' },
    loadingLabel: { control: 'text' },
    disableAnimations: { control: 'boolean' },
    outerClass: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

// ── Default ────────────────────────────────────────────────────────────────

/**
 * Bare by design: an empty inline element sized by `size`, with `role="status"` and the
 * hidden loading label. With no ring drawn it shows nothing at all, which is what the library
 * contributes; the styled pair below draws the ring and spins it.
 */
export const Default: Story = {
  args: { size: '24px' },
  render: (args) => html`
    <empty-tortilla-spinner
      .live=${args.live ?? 'polite'}
      .size=${args.size ?? '24px'}
      .loadingLabel=${args.loadingLabel}
      ?disable-animations=${Boolean(args.disableAnimations)}
      .outerClass=${args.outerClass}
    ></empty-tortilla-spinner>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const el = canvasElement.querySelector(
      'empty-tortilla-spinner [data-empty-tortilla-component-name="spinner"]',
    )!;
    expect(el.getAttribute('role')).toBe('status');
    expect(el.getAttribute('aria-live')).toBe('polite');
  }),
};

// ── Disabled (animations off) ─────────────────────────────────────────────
// A ring has to be drawn before "it does not spin" means anything, so this one is dressed.

const RING_CLASS =
  'inline-block rounded-full border-2 border-current border-t-transparent motion-safe:animate-spin data-[no-animation]:animate-none';

export const DisabledAnimations: Story = {
  name: 'Reduced Motion (disableAnimations)',
  parameters: { tailwind: true },
  args: { size: '24px', disableAnimations: true, outerClass: RING_CLASS },
  render: (args) => html`
    <empty-tortilla-spinner
      .live=${args.live ?? 'polite'}
      .size=${args.size ?? '24px'}
      .loadingLabel=${args.loadingLabel}
      ?disable-animations=${Boolean(args.disableAnimations)}
      .outerClass=${args.outerClass ?? RING_CLASS}
    ></empty-tortilla-spinner>
  `,
};

// ── Styled (Tailwind / CSS pair) ───────────────────────────────────────────
// The same ring three times over, in the theme's accent: a border in the current colour with
// one side left out. The spin runs only when the reader has not asked for reduced motion
// (WCAG 2.3.3), and the component's own `data-no-animation` — the `disableAnimations`
// control — switches it off on top of that.

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    size: '16px',
    outerClass:
      'inline-block rounded-full border-2 border-current border-t-transparent motion-safe:animate-spin data-[no-animation]:animate-none',
  },
  render: (args) => html`
    <div class="flex flex-wrap items-center gap-6 text-accent-fg">
      <empty-tortilla-spinner
        .live=${args.live ?? 'polite'}
        class="flex"
        .size=${args.size ?? '16px'}
        .loadingLabel=${args.loadingLabel}
        ?disable-animations=${Boolean(args.disableAnimations)}
        .outerClass=${args.outerClass ??
        'inline-block rounded-full border-2 border-current border-t-transparent motion-safe:animate-spin data-[no-animation]:animate-none'}
      ></empty-tortilla-spinner>
      <empty-tortilla-spinner
        .live=${args.live ?? 'polite'}
        class="flex"
        size="24px"
        loading-label="Loading results"
        outer-class="inline-block rounded-full border-2 border-current border-t-transparent motion-safe:animate-spin"
      ></empty-tortilla-spinner>
      <empty-tortilla-spinner
        .live=${args.live ?? 'polite'}
        class="flex"
        size="40px"
        loading-label="Loading page"
        outer-class="inline-block rounded-full border-4 border-current border-t-transparent motion-safe:animate-spin"
      ></empty-tortilla-spinner>
    </div>
  `,
};

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  // No Tailwind at all: these rules are the whole design, ready to paste into your own
  // stylesheet.
  parameters: { tailwind: false },
  args: { size: '16px' },
  render: (args) => html`
    <style>
      .css-spinner-demo {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 24px;
        color: var(--demo-accent-fg);
      }
      .css-spinner-demo empty-tortilla-spinner {
        display: flex;
      }
      .css-spinner-demo [data-empty-tortilla-component-name='spinner'] {
        display: inline-block;
        box-sizing: border-box;
        border: 2px solid currentColor;
        border-top-color: transparent;
        border-radius: 9999px;
      }
      .css-spinner-demo .css-spinner-lg {
        border-width: 4px;
      }
      @media (prefers-reduced-motion: no-preference) {
        .css-spinner-demo [data-empty-tortilla-component-name='spinner']:not([data-no-animation]) {
          animation: css-spinner-spin 1s linear infinite;
        }
      }
      @keyframes css-spinner-spin {
        to {
          transform: rotate(360deg);
        }
      }
    </style>
    <div class="css-spinner-demo">
      <empty-tortilla-spinner
        .live=${args.live ?? 'polite'}
        .size=${args.size ?? '16px'}
        .loadingLabel=${args.loadingLabel}
        ?disable-animations=${Boolean(args.disableAnimations)}
        .outerClass=${args.outerClass}
      ></empty-tortilla-spinner>
      <empty-tortilla-spinner
        .live=${args.live ?? 'polite'}
        size="24px"
        loading-label="Loading results"
      ></empty-tortilla-spinner>
      <empty-tortilla-spinner
        .live=${args.live ?? 'polite'}
        size="40px"
        loading-label="Loading page"
        outer-class="css-spinner-lg"
      ></empty-tortilla-spinner>
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getAllByRole('status').length).toBeGreaterThan(0);
  }),
};

// ── Inline loading (a spinner inside a button) ────────────────────────────────────────────
// The "loading button" of other kits is a button whose label is joined by a spinner while the
// request runs, then by a result. The button is disabled and `aria-busy` while loading; the
// spinner is the live region that announces it. State lives on the wrapper's `data-state`.

const SAVE_DELAY = 700;

const saveFlow = (e: Event) => {
  const btn = e.currentTarget as HTMLButtonElement;
  const root = btn.closest<HTMLElement>('.inline-loading')!;
  const spinner = root.querySelector<HTMLElement>('empty-tortilla-spinner')!;
  const label = root.querySelector<HTMLElement>('[data-label]')!;
  root.dataset.state = 'loading';
  btn.disabled = true;
  btn.setAttribute('aria-busy', 'true');
  spinner.hidden = false;
  label.textContent = 'Saving…';
  window.setTimeout(() => {
    root.dataset.state = 'done';
    btn.disabled = false;
    btn.removeAttribute('aria-busy');
    spinner.hidden = true;
    label.textContent = 'Saved';
  }, SAVE_DELAY);
};

const inlineLoading = (args: Record<string, any>, classes: Record<string, string>) => html`
  <div class=${`inline-loading ${classes.root ?? ''}`.trim()} data-state="idle">
    <button type="button" class=${classes.button ?? ''} @click=${saveFlow}>
      <empty-tortilla-spinner
        .live=${args.live ?? 'polite'}
        hidden
        class=${classes.spinner ?? ''}
        .size=${args.size ?? '16px'}
        .loadingLabel=${args.loadingLabel ?? 'Saving'}
        ?disable-animations=${Boolean(args.disableAnimations)}
        .outerClass=${args.outerClass}
      ></empty-tortilla-spinner>
      <span class=${classes.check ?? ''} data-check aria-hidden="true">✓</span>
      <span data-label>Save changes</span>
    </button>
  </div>
`;

const inlinePlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const button = canvas.getByRole('button', { name: /save changes/i });
  const spinner = canvasElement.querySelector<HTMLElement>('empty-tortilla-spinner')!;
  expect(spinner.hidden).toBe(true);
  await userEvent.click(button);
  await waitFor(() => expect(spinner.hidden).toBe(false));
  expect(button).toHaveAttribute('aria-busy', 'true');
  await waitFor(() => expect(canvas.getByRole('status')).toHaveTextContent('Saving'));
  await waitFor(() => expect(button).toHaveTextContent('Saved'), { timeout: SAVE_DELAY + 1000 });
  expect(spinner.hidden).toBe(true);
  expect(button).not.toBeDisabled();
};

export const TailwindInlineLoading: Story = {
  name: 'Tailwind — Inline loading',
  parameters: { tailwind: true },
  args: {
    size: '16px',
    loadingLabel: 'Saving',
    outerClass:
      'inline-block rounded-full border-2 border-current border-t-transparent motion-safe:animate-spin data-[no-animation]:animate-none',
  },
  render: (args) =>
    inlineLoading(args, {
      root: 'group',
      // The primary button of the demo theme; once saved it turns to the success fill, and the
      // check mark and the new label say so without the colour.
      button:
        'inline-flex h-9 min-w-40 items-center justify-center gap-2 rounded-md bg-accent px-4 py-2 text-sm font-medium text-on-accent motion-safe:transition-colors hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-progress disabled:opacity-80 group-data-[state=done]:bg-success group-data-[state=done]:text-on-success group-data-[state=done]:hover:bg-success',
      // The host is a flex item of the button; as a flex box itself it is exactly the ring's size.
      spinner: 'flex',
      check: 'hidden group-data-[state=done]:inline',
    }),
  play: inTestRunner(inlinePlay),
};

export const CSSInlineLoading: Story = {
  name: 'CSS — Inline loading',
  parameters: { tailwind: false },
  args: { size: '16px', loadingLabel: 'Saving', outerClass: 'css-inline-spinner' },
  render: (args) => html`
    <style>
      .css-inline-loading > button {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        box-sizing: border-box;
        min-width: 10rem;
        height: 36px;
        margin: 0;
        padding: 8px 16px;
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
      .css-inline-loading > button:hover {
        background: var(--demo-accent-hover);
      }
      .css-inline-loading > button:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .css-inline-loading > button:disabled {
        cursor: progress;
        opacity: 0.8;
      }
      /* Saved: the success fill, with the check mark and the new label to say so. */
      .css-inline-loading[data-state='done'] > button {
        background: var(--demo-success);
        color: var(--demo-on-success);
      }
      .css-inline-loading [data-check] {
        display: none;
      }
      .css-inline-loading[data-state='done'] [data-check] {
        display: inline;
      }
      .css-inline-loading empty-tortilla-spinner:not([hidden]) {
        display: flex;
      }
      .css-inline-loading .css-inline-spinner {
        display: inline-block;
        box-sizing: border-box;
        border: 2px solid currentColor;
        border-top-color: transparent;
        border-radius: 9999px;
      }
      @media (prefers-reduced-motion: no-preference) {
        .css-inline-loading > button {
          transition: background-color 0.15s;
        }
        .css-inline-loading .css-inline-spinner:not([data-no-animation]) {
          animation: css-inline-spin 1s linear infinite;
        }
      }
      @keyframes css-inline-spin {
        to {
          transform: rotate(360deg);
        }
      }
    </style>
    ${inlineLoading(args, { root: 'css-inline-loading' })}
  `,
  play: inTestRunner(inlinePlay),
};
