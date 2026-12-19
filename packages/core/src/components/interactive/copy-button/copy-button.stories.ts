import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, fn, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Interactive/CopyButton',
  component: 'empty-tortilla-copy-button',
  tags: ['autodocs'],
  args: {
    live: 'polite',
    disabled: false,
    resetDelay: 2000,
    value: 'npm install empty-tortilla',
    onEmptyTortillaCopyButtonCopy: fn(),
    onEmptyTortillaCopyButtonError: fn(),
  },
  argTypes: {
    live: { control: 'select', options: ['polite', 'assertive', 'off'] },
    value: { control: 'text' },
    label: { control: 'text' },
    copiedLabel: { control: 'text' },
    // Announced through the status region when the clipboard write fails. Unset: "Copy failed".
    errorLabel: { control: 'text' },
    // The inner button's name; an icon-only button needs one.
    ariaLabel: { control: 'text' },
    resetDelay: { control: 'number' },
    disabled: { control: 'boolean' },
    outerClass: { control: 'text' },
    labelClass: { control: 'text' },
    startIconClass: { control: 'text' },
    endIconClass: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

/**
 * Real `navigator.clipboard.writeText()` requires a permission grant this test
 * runner's browser context doesn't have by default — stub it so the "copied"
 * state transition is deterministic regardless of the environment's actual
 * clipboard permission state (the real behavior itself is covered by
 * `copy-button.e2e.ts`'s own Playwright tests, which do grant it).
 *
 * Returns a `restore()` function that MUST be called once the play() function
 * is done with it (a `try/finally` around the click+assertions, not just a
 * trailing call — a thrown assertion must not skip it). Without restoring,
 * this globally, permanently replaces `navigator.clipboard` for the whole
 * page: a human manually re-clicking this same rendered story afterward (the
 * normal way to preview a story once its own play() has already run) would
 * see the button flip to "Copied" — the stub always resolves — while never
 * actually touching the real OS clipboard, silently. This is exactly the
 * "shows Copied but paste is stale" bug a real user hit.
 */
const stubClipboard = () => {
  const original = navigator.clipboard;
  Object.defineProperty(navigator, 'clipboard', {
    value: { writeText: async () => {} },
    configurable: true,
  });
  return () => {
    Object.defineProperty(navigator, 'clipboard', {
      value: original,
      configurable: true,
    });
  };
};

/** Every prop bound through args so any story's Controls panel works. */
const renderCopyButton = (args: Record<string, any>) => html`
  <empty-tortilla-copy-button
    .live=${args.live ?? 'polite'}
    .value=${args.value ?? 'npm install empty-tortilla'}
    .label=${args.label}
    .errorLabel=${args.errorLabel}
    .ariaLabel=${args.ariaLabel}
    .copiedLabel=${args.copiedLabel}
    .resetDelay=${args.resetDelay}
    ?disabled=${Boolean(args.disabled)}
    .outerClass=${args.outerClass}
    .labelClass=${args.labelClass}
    .startIconClass=${args.startIconClass}
    .endIconClass=${args.endIconClass}
    @emptyTortillaCopyButtonCopy="${args.onEmptyTortillaCopyButtonCopy}"
    @emptyTortillaCopyButtonError="${args.onEmptyTortillaCopyButtonError}"
  ></empty-tortilla-copy-button>
`;

/**
 * Bare by design: a native button labelled "Copy", as the browser draws it. Click to copy
 * `value`: the label reads "Copied" (the default `copiedLabel`) for `resetDelay` (2 seconds),
 * then goes back to "Copy".
 */
export const Default: Story = {
  args: { value: 'npm install empty-tortilla' },
  render: renderCopyButton,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('button', { name: 'Copy' })).toBeInTheDocument();
  }),
};

/** The same button with its own `copiedLabel` ("Copied!") and a shorter `resetDelay` (1.5 s). */
export const ClickToCopy: Story = {
  name: 'Click to copy',
  args: { value: 'npm install empty-tortilla', copiedLabel: 'Copied!', resetDelay: 1500 },
  render: renderCopyButton,
  play: inTestRunner(async ({ canvasElement, args }) => {
    const restoreClipboard = stubClipboard();
    try {
      const canvas = within(canvasElement);
      const button = canvas.getByRole('button', { name: 'Copy' });
      const host = canvasElement.querySelector('empty-tortilla-copy-button')!;
      button.click();
      // "Copied!" shows and the status says it; the button keeps its name, "Copy".
      await waitFor(() => expect(host).toHaveAttribute('data-state', 'copied'));
      expect(canvasElement.querySelector('[data-part="copied-label"]')).toBeVisible();
      expect(canvasElement.querySelector('[data-part="status"]')).toHaveTextContent('Copied!');
      expect(button).toHaveAccessibleName('Copy');
      expect(args.onEmptyTortillaCopyButtonCopy).toHaveBeenCalledWith(
        expect.objectContaining({ detail: 'npm install empty-tortilla' }),
      );
      await waitFor(
        () => {
          expect(canvas.getByRole('button', { name: 'Copy' })).toBeInTheDocument();
        },
        { timeout: 3000 },
      );
    } finally {
      restoreClipboard();
    }
  }),
};

export const Disabled: Story = {
  args: { value: 'npm install empty-tortilla', disabled: true },
  render: renderCopyButton,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('button')).toBeDisabled();
  }),
};

// ── With icons ────────────────────────────────────────────────────────────
// The start-icon/end-icon slots forward straight to the inner empty-tortilla-button's
// own identically-named slots — shown in both states since they aren't state-specific.

export const WithIcon: Story = {
  name: 'With icon',
  args: { value: 'npm install empty-tortilla', copiedLabel: 'Copied', resetDelay: 1500 },
  render: (args) => html`
    <empty-tortilla-copy-button
      .live=${args.live ?? 'polite'}
      .value=${args.value ?? 'npm install empty-tortilla'}
      .errorLabel=${args.errorLabel}
      .ariaLabel=${args.ariaLabel}
      .copiedLabel=${args.copiedLabel}
      .resetDelay=${args.resetDelay}
      ?disabled=${Boolean(args.disabled)}
      .outerClass=${args.outerClass}
      .labelClass=${args.labelClass}
      .startIconClass=${args.startIconClass}
      .endIconClass=${args.endIconClass}
      @emptyTortillaCopyButtonCopy="${args.onEmptyTortillaCopyButtonCopy}"
      @emptyTortillaCopyButtonError="${args.onEmptyTortillaCopyButtonError}"
      .label=${args.label}
    >
      <empty-tortilla-icon slot="start-icon" icon="lucide:copy"></empty-tortilla-icon>
      Copy
    </empty-tortilla-copy-button>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('button', { name: /Copy/ })).toBeInTheDocument();
  }),
};

// ── Styled (Tailwind / CSS pair) ───────────────────────────────────────────
// A secondary button with a glyph before its label: a copy glyph and "Copy", a check and
// "Copied!" while the copied state lasts. A real copy also adds a toast, since the button's own
// "Copied!" reverts and a copy has no other lasting feedback.

/** Adds the confirmation toast to the story's own provider. */
const toastCopy = async (e: Event) => {
  const provider = (e.target as HTMLElement)
    .closest('[data-copy-demo]')
    ?.querySelector('empty-tortilla-toast-provider') as
    | (HTMLElement & { add(o: object): Promise<string>; componentOnReady?(): Promise<unknown> })
    | null;
  await provider?.componentOnReady?.();
  await provider?.add({ heading: 'Copied to clipboard!', variant: 'success', duration: 2000 });
};

type StyledClasses = { root?: string; content?: string; toasts?: string };

/** The styled pair's markup: every prop bound through args, the toast provider beside it. */
const renderStyled = (args: Record<string, any>, c: StyledClasses = {}) => html`
  <div class=${c.root ?? ''} data-copy-demo>
    <empty-tortilla-toast-provider
      placement="bottom-right"
      region-label="Notifications"
      .outerClass=${c.toasts}
    ></empty-tortilla-toast-provider>
    <empty-tortilla-copy-button
      .live=${args.live ?? 'polite'}
      .value=${args.value ?? 'npm install empty-tortilla'}
      .label=${args.label}
      .errorLabel=${args.errorLabel}
      .ariaLabel=${args.ariaLabel}
      .copiedLabel=${args.copiedLabel}
      .resetDelay=${args.resetDelay}
      ?disabled=${Boolean(args.disabled)}
      .outerClass=${args.outerClass}
      .labelClass=${args.labelClass}
      .startIconClass=${args.startIconClass}
      .endIconClass=${args.endIconClass}
      @emptyTortillaCopyButtonCopy=${(e: Event) => {
        args.onEmptyTortillaCopyButtonCopy(e);
        void toastCopy(e);
      }}
      @emptyTortillaCopyButtonError="${args.onEmptyTortillaCopyButtonError}"
    >
      <span class=${c.content ?? ''}>
        <empty-tortilla-icon icon="lucide:copy" size="16"></empty-tortilla-icon>
        Copy
      </span>
      <span slot="copied" class=${c.content ?? ''}>
        <empty-tortilla-icon icon="lucide:check" size="16"></empty-tortilla-icon>
        Copied!
      </span>
    </empty-tortilla-copy-button>
  </div>
`;

const styledPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const restoreClipboard = stubClipboard();
  try {
    const canvas = within(canvasElement);
    const button = canvas.getByRole('button', { name: /Copy/ });
    button.click();
    await waitFor(() =>
      expect(canvasElement.querySelector('empty-tortilla-copy-button')).toHaveAttribute(
        'data-state',
        'copied',
      ),
    );
    // Exactly one of "Copy"/"Copied!" is shown at a time (a real bug
    // fixed here: an unnamed "Copied!" text node used to land in the
    // default slot alongside "Copy", so both showed simultaneously). Both
    // are permanently mounted (so the real "copied" slot content maps
    // correctly — see copy-button.tsx's own comment). While copied, "Copy" is
    // visually hidden but stays the button's name.
    expect(canvasElement.querySelector('[data-part="copied-label"]')).toBeVisible();
    expect(
      canvasElement.querySelector('[data-part="copy-label"]')!.getAttribute('style'),
    ).toContain('clip');
    expect(button.getAttribute('aria-label') ?? button.textContent).toMatch(/Copy/);
    await waitFor(() => {
      expect(canvasElement.querySelector('empty-tortilla-toast')).not.toBeNull();
    });
    expect(canvasElement.querySelector('empty-tortilla-toast')!.textContent).toContain(
      'Copied to clipboard!',
    );
  } finally {
    restoreClipboard();
  }
};

/** The confirmation toast (the provider's children have no class props of their own). */
const TOAST_REGION_CLASS =
  'pointer-events-none fixed bottom-4 end-4 z-50 flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2 [&_[data-empty-tortilla-component-name=toast]]:pointer-events-auto [&_[data-empty-tortilla-component-name=toast]]:overflow-hidden [&_[data-empty-tortilla-component-name=toast]]:rounded-lg [&_[data-empty-tortilla-component-name=toast]]:border [&_[data-empty-tortilla-component-name=toast]]:border-success [&_[data-empty-tortilla-component-name=toast]]:bg-success-soft [&_[data-empty-tortilla-component-name=toast]]:text-fg [&_[data-empty-tortilla-component-name=toast]]:shadow-lg motion-safe:[&_[data-empty-tortilla-component-name=toast][data-state=entering]]:animate-[copy-toast-in_220ms_ease-out_both] motion-safe:[&_[data-empty-tortilla-component-name=toast][data-state=leaving]]:animate-[copy-toast-out_180ms_ease-in_both] [&_[data-empty-tortilla-component-name=alert]]:flex [&_[data-empty-tortilla-component-name=alert]]:items-center [&_[data-empty-tortilla-component-name=alert]]:gap-3 [&_[data-empty-tortilla-component-name=alert]]:px-3 [&_[data-empty-tortilla-component-name=alert]]:py-2.5 [&_[data-part=icon]]:grid [&_[data-part=icon]]:h-8 [&_[data-part=icon]]:w-8 [&_[data-part=icon]]:shrink-0 [&_[data-part=icon]]:place-items-center [&_[data-part=icon]]:rounded-full [&_[data-part=icon]]:bg-success [&_[data-part=icon]]:text-on-success [&_[data-part=title]]:flex-1 [&_[data-part=title]]:text-sm [&_[data-part=title]]:font-medium [&_[data-part=title]]:text-fg [&_[data-part=description]:empty]:hidden [&_[data-part=actions]:empty]:hidden [&_[data-part=close-button]]:grid [&_[data-part=close-button]]:h-7 [&_[data-part=close-button]]:w-7 [&_[data-part=close-button]]:shrink-0 [&_[data-part=close-button]]:cursor-pointer [&_[data-part=close-button]]:place-items-center [&_[data-part=close-button]]:rounded-md [&_[data-part=close-button]]:text-fg-muted [&_[data-part=close-button]]:hover:bg-muted [&_[data-part=close-button]]:hover:text-fg [&_[data-part=close-button]]:focus-visible:outline-2 [&_[data-part=close-button]]:focus-visible:outline-offset-2 [&_[data-part=close-button]]:focus-visible:outline-ring [&_[data-part=progress-bar]]:h-0.5 [&_[data-part=progress-bar]]:bg-success';

/** The toast's entrance and exit, and the check a toast added by the provider has no slot for. */
const TOAST_MOTION = html`
  <style>
    @keyframes copy-toast-in {
      from {
        opacity: 0;
        transform: translateY(8px);
      }
    }
    @keyframes copy-toast-out {
      to {
        opacity: 0;
        transform: translateY(8px);
      }
    }
    [data-copy-demo] [data-empty-tortilla-component-name='alert'] [data-part='icon']::before {
      content: '';
      width: 16px;
      height: 16px;
      background: currentColor;
      mask: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'><path d='M20 6 9 17l-5-5'/></svg>")
        center / contain no-repeat;
    }
  </style>
`;

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    value: 'npm install empty-tortilla',
    copiedLabel: 'Copied!',
    resetDelay: 1500,
    outerClass:
      'inline-flex h-9 cursor-pointer items-center rounded-md border border-line-strong bg-surface px-3 text-sm font-medium text-fg hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50 [[data-state=copied]_&]:border-success [[data-state=copied]_&]:text-success-fg [&>[data-part]:empty]:hidden',
    // The label part holds the two states, each in a wrapper the component shows or hides:
    // flex boxes all the way down, so the glyph and the text share the button's centre line.
    labelClass: 'flex [&>span]:flex',
  },
  render: (args) => html`
    ${TOAST_MOTION}
    ${renderStyled(args, {
      content: 'flex items-center gap-2 [&>*]:flex',
      toasts: TOAST_REGION_CLASS,
    })}
  `,
  play: inTestRunner(styledPlay),
};

// ── CSS styled ─────────────────────────────────────────────────────────────

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  args: {
    value: 'npm install empty-tortilla',
    copiedLabel: 'Copied!',
    resetDelay: 1500,
    outerClass: 'copy-demo-button',
  },
  render: (args) => html`
    ${TOAST_MOTION}
    <style>
      .copy-demo-button {
        display: inline-flex;
        align-items: center;
        box-sizing: border-box;
        block-size: 36px;
        margin: 0;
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
      .copy-demo-button:hover {
        background: var(--demo-muted);
      }
      .copy-demo-button:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .copy-demo-button:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
      [data-state='copied'] .copy-demo-button {
        border-color: var(--demo-success);
        color: var(--demo-success-fg);
      }
      /* The icon wrappers are always rendered: an unused one must not take a gap. */
      .copy-demo-button > [data-part]:empty {
        display: none;
      }
      /* The label part holds the two states, each in a wrapper the component shows or hides:
         flex boxes all the way down, so the glyph and the text share the button's centre line. */
      .copy-demo-button [data-part='label'],
      .copy-demo-button [data-part='label'] > span {
        display: flex;
      }
      .copy-demo-content {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .copy-demo-content > * {
        display: flex;
      }
      /* The confirmation toast, bottom end of the canvas. */
      .copy-demo-toasts {
        position: fixed;
        inset-block-end: 16px;
        inset-inline-end: 16px;
        z-index: 50;
        display: flex;
        flex-direction: column;
        gap: 8px;
        inline-size: 320px;
        max-inline-size: calc(100vw - 32px);
        pointer-events: none;
      }
      .copy-demo-toasts [data-empty-tortilla-component-name='toast'] {
        overflow: hidden;
        border: 1px solid var(--demo-success);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-success-soft);
        color: var(--demo-fg);
        box-shadow: var(--demo-shadow-lg);
        pointer-events: auto;
      }
      @media (prefers-reduced-motion: no-preference) {
        .copy-demo-toasts [data-empty-tortilla-component-name='toast'][data-state='entering'] {
          animation: copy-toast-in 220ms ease-out both;
        }
        .copy-demo-toasts [data-empty-tortilla-component-name='toast'][data-state='leaving'] {
          animation: copy-toast-out 180ms ease-in both;
        }
      }
      .copy-demo-toasts [data-empty-tortilla-component-name='alert'] {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 10px 12px;
      }
      .copy-demo-toasts [data-part='icon'] {
        display: grid;
        flex-shrink: 0;
        place-items: center;
        inline-size: 32px;
        block-size: 32px;
        border-radius: 9999px;
        background: var(--demo-success);
        color: var(--demo-on-success);
      }
      .copy-demo-toasts [data-part='title'] {
        flex: 1;
        font-size: 14px;
        font-weight: 500;
        line-height: 20px;
        color: var(--demo-fg);
      }
      .copy-demo-toasts [data-part='description']:empty,
      .copy-demo-toasts [data-part='actions']:empty {
        display: none;
      }
      .copy-demo-toasts [data-part='close-button'] {
        display: grid;
        flex-shrink: 0;
        place-items: center;
        inline-size: 28px;
        block-size: 28px;
        margin: 0;
        padding: 0;
        border: 0;
        border-radius: var(--demo-radius);
        background: none;
        color: var(--demo-fg-muted);
        font: inherit;
        cursor: pointer;
      }
      .copy-demo-toasts [data-part='close-button']:hover {
        background: var(--demo-muted);
        color: var(--demo-fg);
      }
      .copy-demo-toasts [data-part='close-button']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .copy-demo-toasts [data-part='progress-bar'] {
        block-size: 2px;
        background: var(--demo-success);
      }
    </style>
    ${renderStyled(args, { content: 'copy-demo-content', toasts: 'copy-demo-toasts' })}
  `,
  play: inTestRunner(styledPlay),
};

// ── Inline snippet: icon-only, inside the thing it copies ────────────────────────────────────
// The compact layout: no visible label, the button sits at the end of the command it copies and
// swaps its glyph for a check. `ariaLabel` names the icon-only button ("Copy command") in both
// states; the status announcement ("Copied") is what a screen reader hears after a copy.

type SnippetClasses = {
  root?: string;
  code?: string;
  state?: string;
};

/** The snippet: a code well with the copy button at its end. Every prop bound through args. */
const renderSnippet = (args: Record<string, any>, c: SnippetClasses = {}) => html`
  <div class=${`cb-snippet ${c.root ?? ''}`.trim()}>
    <code class=${c.code ?? ''}>${args.value ?? 'npm install empty-tortilla'}</code>
    <empty-tortilla-copy-button
      .live=${args.live ?? 'polite'}
      .value=${args.value ?? 'npm install empty-tortilla'}
      .label=${args.label}
      .errorLabel=${args.errorLabel}
      .ariaLabel=${args.ariaLabel}
      .copiedLabel=${args.copiedLabel}
      .resetDelay=${args.resetDelay}
      ?disabled=${Boolean(args.disabled)}
      .outerClass=${args.outerClass}
      .labelClass=${args.labelClass}
      .startIconClass=${args.startIconClass}
      .endIconClass=${args.endIconClass}
      @emptyTortillaCopyButtonCopy="${args.onEmptyTortillaCopyButtonCopy}"
      @emptyTortillaCopyButtonError="${args.onEmptyTortillaCopyButtonError}"
    >
      <span class=${c.state ?? ''}>
        <empty-tortilla-icon icon="lucide:copy" size="16px"></empty-tortilla-icon>
      </span>
      <span slot="copied" class=${c.state ?? ''}>
        <empty-tortilla-icon icon="lucide:check" size="16px"></empty-tortilla-icon>
      </span>
    </empty-tortilla-copy-button>
  </div>
`;

const snippetPlay = async ({ canvasElement, args }: { canvasElement: HTMLElement; args: any }) => {
  const restoreClipboard = stubClipboard();
  try {
    const canvas = within(canvasElement);
    canvas.getByRole('button', { name: 'Copy command' }).click();
    await waitFor(() =>
      expect(canvasElement.querySelector('[data-part="status"]')).toHaveTextContent('Copied'),
    );
    expect(canvas.getByRole('button', { name: 'Copy command' })).toBeVisible();
    expect(args.onEmptyTortillaCopyButtonCopy).toHaveBeenCalledWith(
      expect.objectContaining({ detail: 'npm install empty-tortilla' }),
    );
    expect(canvasElement.querySelector('empty-tortilla-copy-button')).toHaveAttribute(
      'data-state',
      'copied',
    );
  } finally {
    restoreClipboard();
  }
};

const SNIPPET_ARGS = {
  value: 'npm install empty-tortilla',
  ariaLabel: 'Copy command',
  resetDelay: 1500,
};

export const TailwindInlineSnippet: Story = {
  name: 'Tailwind — Inline snippet',
  parameters: { tailwind: true },
  args: {
    ...SNIPPET_ARGS,
    outerClass:
      'inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-fg-muted hover:bg-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50 [[data-state=copied]_&]:text-success-fg [&>[data-part]:empty]:hidden',
    // Flex boxes down to the glyph, so it sits in the middle of the square, not on a baseline.
    labelClass: 'flex [&>span]:flex',
  },
  render: (args) =>
    renderSnippet(args, {
      root: 'flex w-80 max-w-full items-center gap-2 rounded-lg border border-line bg-subtle py-1 ps-3 pe-1 leading-none',
      code: 'min-w-0 flex-1 font-mono text-sm wrap-anywhere text-fg',
      state: 'flex [&>*]:flex',
    }),
  play: inTestRunner(snippetPlay),
};

export const CSSInlineSnippet: Story = {
  name: 'CSS — Inline snippet',
  // No Tailwind at all: these rules are the whole design.
  parameters: { tailwind: false },
  args: { ...SNIPPET_ARGS, outerClass: 'cb-snippet-btn' },
  render: (args) => html`
    <style>
      .cb-snippet.css {
        display: flex;
        align-items: center;
        gap: 8px;
        box-sizing: border-box;
        inline-size: 320px;
        max-inline-size: 100%;
        padding-block: 4px;
        padding-inline: 12px 4px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-subtle);
        line-height: 1;
      }
      .cb-snippet.css code {
        flex: 1;
        min-inline-size: 0;
        overflow-wrap: anywhere;
        font-family:
          ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New',
          monospace;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg);
      }
      .cb-snippet.css .cb-snippet-btn {
        display: inline-flex;
        flex-shrink: 0;
        align-items: center;
        justify-content: center;
        box-sizing: border-box;
        inline-size: 32px;
        block-size: 32px;
        margin: 0;
        padding: 0;
        border: 0;
        border-radius: var(--demo-radius);
        background: transparent;
        color: var(--demo-fg-muted);
        font: inherit;
        cursor: pointer;
      }
      .cb-snippet.css .cb-snippet-btn:hover {
        background: var(--demo-muted);
        color: var(--demo-fg);
      }
      .cb-snippet.css .cb-snippet-btn:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .cb-snippet.css .cb-snippet-btn:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .cb-snippet.css [data-state='copied'] .cb-snippet-btn {
        color: var(--demo-success-fg);
      }
      /* Flex boxes down to the glyph, so it sits in the middle of the square, not on a
         baseline. */
      .cb-snippet.css .cb-snippet-btn > [data-part]:empty {
        display: none;
      }
      .cb-snippet.css .cb-snippet-btn [data-part='label'],
      .cb-snippet.css .cb-snippet-btn [data-part='label'] > span,
      .cb-snippet.css .state,
      .cb-snippet.css .state > * {
        display: flex;
      }
    </style>
    ${renderSnippet(args, { root: 'css', state: 'state' })}
  `,
  play: inTestRunner(snippetPlay),
};
