import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing } from 'lit';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Interactive/Focus Trap',
  component: 'empty-tortilla-focus-trap',
  tags: ['autodocs'],
  args: {
    returnFocus: true,
    closeOnEscape: true,
    lockScroll: false,
    contents: false,
    onEmptyTortillaFocusTrapChange: fn(),
  },
  argTypes: {
    active: { control: 'boolean' },
    returnFocus: { control: 'boolean' },
    closeOnEscape: { control: 'boolean' },
    lockScroll: { control: 'boolean' },
    contents: { control: 'boolean' },
    outerClass: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

/**
 * Every prop bound through args so any story's Controls panel works. The
 * fixture: a button that turns the trap on, an inline editing card inside it, a button after.
 * `active` is mutable (Escape turns it off), so it is bound bare.
 */
const renderTrap = (args: Record<string, any>, cls = '') => html`
  <div data-trap-demo class=${cls || nothing}>
    <button
      type="button"
      data-open
      @click=${(e: Event) => {
        const trap = (e.currentTarget as HTMLElement)
          .closest('[data-trap-demo]')!
          .querySelector<any>('empty-tortilla-focus-trap');
        trap.active = true;
      }}
    >
      Edit the card
    </button>
    <empty-tortilla-focus-trap
      .active=${args.active}
      .returnFocus=${args.returnFocus ?? true}
      .closeOnEscape=${args.closeOnEscape ?? false}
      .lockScroll=${args.lockScroll ?? false}
      .contents=${args.contents ?? false}
      .outerClass=${args.outerClass}
      @emptyTortillaFocusTrapChange=${args.onEmptyTortillaFocusTrapChange}
    >
      <label>Title <input type="text" value="Quarterly review" /></label>
      <label>Owner <input type="text" autocomplete="name" value="Priya" /></label>
      <div data-actions>
        <button
          type="button"
          data-done
          @click=${(e: Event) => {
            const trap = (e.currentTarget as HTMLElement).closest<any>(
              'empty-tortilla-focus-trap',
            )!;
            trap.active = false;
          }}
        >
          Done
        </button>
      </div>
    </empty-tortilla-focus-trap>
    <button type="button" data-after>After the card</button>
  </div>
`;

const play = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const trap = canvasElement.querySelector<HTMLElement>(
    '[data-empty-tortilla-component-name="focus-trap"]',
  )!;
  expect(trap).toHaveAttribute('data-state', 'inactive');
  await userEvent.click(canvas.getByRole('button', { name: 'Edit the card' }));
  await waitFor(() => expect(trap).toHaveAttribute('data-state', 'active'));
  await waitFor(() => expect(canvasElement.querySelector('input')).toHaveFocus());
  // Tab cycles inside: past the last control, back to the first input.
  await userEvent.tab();
  await userEvent.tab();
  expect(canvas.getByRole('button', { name: 'Done' })).toHaveFocus();
  await userEvent.tab();
  expect(canvasElement.querySelector('input')).toHaveFocus();
  await userEvent.click(canvas.getByRole('button', { name: 'Done' }));
  await waitFor(() => expect(trap).toHaveAttribute('data-state', 'inactive'));
  // Focus went back to the button that opened it.
  await waitFor(() => expect(canvas.getByRole('button', { name: 'Edit the card' })).toHaveFocus());
};

/**
 * Bare by design: a plain button, the card's two labelled inputs and its Done button, and a
 * button after it, all in the browser's own look. Edit the card turns the trap on; Tab then
 * cycles inside the card until Done or Escape lets go. The styled pairs dress it.
 */
export const Default: Story = {
  render: (args) => renderTrap(args),
  play: inTestRunner(play),
};

/**
 * Starts trapped: focus is inside as soon as the story loads; press Escape or Done to release
 * it. Left off the docs page, where taking focus on load would scroll the page to it.
 */
export const Active: Story = {
  // Focus on load would pull the docs page down to this story (an iframe does not stop it:
  // a focus scroll reaches the parent frame too), so it is only in the sidebar.
  tags: ['!autodocs'],
  args: { active: true },
  render: (args) => renderTrap(args),
  play: inTestRunner(async ({ canvasElement }) => {
    await waitFor(() => expect(canvasElement.querySelector('input')).toHaveFocus());
  }),
};

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    outerClass:
      'mt-3 grid gap-4 rounded-lg border border-line bg-surface p-4 motion-safe:transition-shadow data-[state=active]:border-accent data-[state=active]:shadow-lg [&_label]:grid [&_label]:gap-1.5 [&_label]:text-sm [&_label]:font-medium [&_label]:text-fg [&_input]:h-9 [&_input]:rounded-md [&_input]:border [&_input]:border-line-strong [&_input]:bg-surface [&_input]:px-3 [&_input]:text-sm [&_input]:font-normal [&_input]:text-fg [&_input]:focus-visible:outline-2 [&_input]:focus-visible:outline-offset-2 [&_input]:focus-visible:outline-ring [&_[data-actions]]:flex [&_[data-actions]]:justify-end [&_[data-done]]:inline-flex [&_[data-done]]:h-9 [&_[data-done]]:cursor-pointer [&_[data-done]]:items-center [&_[data-done]]:rounded-md [&_[data-done]]:bg-accent [&_[data-done]]:px-3 [&_[data-done]]:text-sm [&_[data-done]]:font-medium [&_[data-done]]:text-on-accent [&_[data-done]]:hover:bg-accent-hover [&_[data-done]]:focus-visible:outline-2 [&_[data-done]]:focus-visible:outline-offset-2 [&_[data-done]]:focus-visible:outline-ring',
  },
  render: (args) =>
    renderTrap(
      args,
      'w-80 max-w-full [&_[data-open]]:inline-flex [&_[data-open]]:h-9 [&_[data-open]]:cursor-pointer [&_[data-open]]:items-center [&_[data-open]]:rounded-md [&_[data-open]]:border [&_[data-open]]:border-line-strong [&_[data-open]]:bg-surface [&_[data-open]]:px-3 [&_[data-open]]:text-sm [&_[data-open]]:font-medium [&_[data-open]]:text-fg [&_[data-open]]:hover:bg-muted [&_[data-open]]:focus-visible:outline-2 [&_[data-open]]:focus-visible:outline-offset-2 [&_[data-open]]:focus-visible:outline-ring [&_[data-after]]:mt-3 [&_[data-after]]:inline-flex [&_[data-after]]:h-9 [&_[data-after]]:cursor-pointer [&_[data-after]]:items-center [&_[data-after]]:rounded-md [&_[data-after]]:border [&_[data-after]]:border-line-strong [&_[data-after]]:bg-surface [&_[data-after]]:px-3 [&_[data-after]]:text-sm [&_[data-after]]:font-medium [&_[data-after]]:text-fg-muted [&_[data-after]]:hover:bg-muted [&_[data-after]]:focus-visible:outline-2 [&_[data-after]]:focus-visible:outline-offset-2 [&_[data-after]]:focus-visible:outline-ring',
    ),
  play: inTestRunner(play),
};

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  render: (args) => html`
    <style>
      .trap-css {
        width: 320px;
        max-width: 100%;
        font-family: ui-sans-serif, system-ui, sans-serif;
        line-height: 1.5;
      }
      .trap-css button,
      .trap-css input {
        box-sizing: border-box;
        margin: 0;
        font: inherit;
        font-size: 14px;
        line-height: 20px;
      }
      .trap-css [data-open],
      .trap-css [data-after] {
        display: inline-flex;
        align-items: center;
        block-size: 36px;
        padding: 0 12px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
        color: var(--demo-fg);
        font-weight: 500;
        cursor: pointer;
      }
      .trap-css [data-after] {
        margin-top: 12px;
        color: var(--demo-fg-muted);
      }
      .trap-css [data-open]:hover,
      .trap-css [data-after]:hover {
        background: var(--demo-muted);
      }
      .trap-css [data-empty-tortilla-component-name='focus-trap'] {
        display: grid;
        gap: 16px;
        margin-top: 12px;
        padding: 16px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
      }
      @media (prefers-reduced-motion: no-preference) {
        .trap-css [data-empty-tortilla-component-name='focus-trap'] {
          transition: box-shadow 0.15s ease;
        }
      }
      .trap-css [data-empty-tortilla-component-name='focus-trap'][data-state='active'] {
        border-color: var(--demo-accent);
        box-shadow: var(--demo-shadow-lg);
      }
      .trap-css label {
        display: grid;
        gap: 6px;
        font-size: 14px;
        font-weight: 500;
        line-height: 20px;
        color: var(--demo-fg);
      }
      .trap-css input {
        block-size: 36px;
        padding: 0 12px;
        font-weight: 400;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
        color: var(--demo-fg);
      }
      .trap-css [data-actions] {
        display: flex;
        justify-content: flex-end;
      }
      .trap-css [data-done] {
        display: inline-flex;
        align-items: center;
        block-size: 36px;
        padding: 0 12px;
        border: none;
        border-radius: var(--demo-radius);
        background: var(--demo-accent);
        color: var(--demo-on-accent);
        font-weight: 500;
        cursor: pointer;
      }
      .trap-css [data-done]:hover {
        background: var(--demo-accent-hover);
      }
      .trap-css button:focus-visible,
      .trap-css input:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
    </style>
    ${renderTrap(args, 'trap-css')}
  `,
  play: inTestRunner(play),
};

// ── Overlay: the trap as a modal surface ─────────────────────────────────────────────────────
// The other mode the component is built for: a custom overlay that is not one of the library's
// dialogs — here a "focus mode" editor that covers the page. `lockScroll` keeps the page still
// behind it and `closeOnEscape` lets Escape leave it; the backdrop is the trap's own wrapper, so
// a click on it (outside the panel) closes it too. The panel inside carries the dialog
// semantics (`role="dialog"`, `aria-modal`, a name), and the opener reports `aria-expanded`.

type OverlayClasses = {
  root?: string;
  page?: string;
  open?: string;
  panel?: string;
  title?: string;
  label?: string;
  field?: string;
  footer?: string;
  hint?: string;
  done?: string;
};

const setOverlay = (root: Element | null, open: boolean) => {
  if (!root) return;
  root.querySelector<any>('empty-tortilla-focus-trap')!.active = open;
  root.querySelector('[data-open]')?.setAttribute('aria-expanded', String(open));
};

/** Every prop bound through args; `id` keeps the panel's name unique on a docs page. */
const renderOverlay = (args: Record<string, any>, id: string, c: OverlayClasses = {}) => html`
  <div class=${`trap-overlay ${c.root ?? ''}`.trim()}>
    <p class=${c.page ?? ''}>Release notes for 4.2 are still a draft.</p>
    <button
      type="button"
      class=${c.open ?? ''}
      data-open
      aria-haspopup="dialog"
      aria-expanded=${args.active ? 'true' : 'false'}
      @click=${(e: Event) =>
        setOverlay((e.currentTarget as HTMLElement).closest('.trap-overlay'), true)}
    >
      Open in focus mode
    </button>
    <empty-tortilla-focus-trap
      .active=${args.active}
      .returnFocus=${args.returnFocus ?? true}
      .closeOnEscape=${args.closeOnEscape ?? true}
      .lockScroll=${args.lockScroll ?? true}
      .contents=${args.contents ?? false}
      .outerClass=${args.outerClass}
      @emptyTortillaFocusTrapChange=${(e: CustomEvent<boolean>) => {
        (e.currentTarget as HTMLElement)
          .closest('.trap-overlay')
          ?.querySelector('[data-open]')
          ?.setAttribute('aria-expanded', String(e.detail));
        args.onEmptyTortillaFocusTrapChange?.(e);
      }}
      @click=${(e: Event) => {
        // A click on the backdrop itself (the wrapper), not on the panel inside it.
        if ((e.target as HTMLElement).matches('[data-empty-tortilla-component-name="focus-trap"]'))
          setOverlay((e.currentTarget as HTMLElement).closest('.trap-overlay'), false);
      }}
    >
      <div class=${c.panel ?? ''} role="dialog" aria-modal="true" aria-labelledby=${`${id}-title`}>
        <h2 class=${c.title ?? ''} id=${`${id}-title`}>Focus mode</h2>
        <label class=${c.label ?? ''}>
          Title
          <input class=${c.field ?? ''} type="text" value="What's new in 4.2" />
        </label>
        <label class=${c.label ?? ''}>
          Notes
          <textarea
            class=${c.field ?? ''}
            rows="5"
            .value=${'Faster search, a calmer inbox and a dark theme that follows your system.'}
          ></textarea>
        </label>
        <div class=${c.footer ?? ''}>
          <p class=${c.hint ?? ''}>Press Esc to leave focus mode.</p>
          <button
            type="button"
            class=${c.done ?? ''}
            @click=${(e: Event) =>
              setOverlay((e.currentTarget as HTMLElement).closest('.trap-overlay'), false)}
          >
            Done
          </button>
        </div>
      </div>
    </empty-tortilla-focus-trap>
  </div>
`;

const overlayPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const trap = canvasElement.querySelector<HTMLElement>(
    '[data-empty-tortilla-component-name="focus-trap"]',
  )!;
  const opener = canvas.getByRole('button', { name: 'Open in focus mode' });
  expect(trap).toHaveAttribute('data-state', 'inactive');
  await userEvent.click(opener);
  await waitFor(() => expect(trap).toHaveAttribute('data-state', 'active'));
  expect(opener).toHaveAttribute('aria-expanded', 'true');
  await waitFor(() => expect(canvas.getByRole('textbox', { name: 'Title' })).toHaveFocus());
  // An overlay holds the page still behind it.
  expect(document.body.style.overflow).toBe('hidden');
  // Shift+Tab from the first field wraps to the last stop.
  await userEvent.tab({ shift: true });
  expect(canvas.getByRole('button', { name: 'Done' })).toHaveFocus();
  await userEvent.keyboard('{Escape}');
  await waitFor(() => expect(trap).toHaveAttribute('data-state', 'inactive'));
  expect(opener).toHaveAttribute('aria-expanded', 'false');
  await waitFor(() => expect(opener).toHaveFocus());
  expect(document.body.style.overflow).not.toBe('hidden');
};

const OVERLAY_ARGS = { closeOnEscape: true, lockScroll: true, returnFocus: true };

export const TailwindOverlay: Story = {
  name: 'Tailwind — Overlay',
  parameters: { tailwind: true },
  args: {
    ...OVERLAY_ARGS,
    outerClass:
      'fixed inset-0 z-50 flex items-center justify-center bg-overlay p-4 data-[state=inactive]:hidden',
  },
  render: (args) =>
    renderOverlay(args, 'trap-overlay-tw', {
      root: 'grid w-80 max-w-full justify-items-start gap-3',
      page: 'm-0 text-sm text-fg-muted',
      open: 'inline-flex h-9 cursor-pointer items-center rounded-md border border-line-strong bg-surface px-3 text-sm font-medium text-fg hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
      panel:
        'grid max-h-full w-full max-w-lg gap-4 overflow-y-auto rounded-xl border border-line bg-surface p-5 shadow-lg',
      title: 'm-0 text-base font-semibold text-fg',
      label: 'grid gap-1.5 text-sm font-medium text-fg',
      field:
        'rounded-md border border-line-strong bg-surface px-3 py-2 text-sm font-normal text-fg [&:not(textarea)]:h-9 [&:not(textarea)]:py-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
      footer: 'flex flex-wrap items-center justify-between gap-3',
      hint: 'm-0 text-xs text-fg-subtle',
      done: 'inline-flex h-9 cursor-pointer items-center rounded-md bg-accent px-3 text-sm font-medium text-on-accent hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
    }),
  play: inTestRunner(overlayPlay),
};

export const CSSOverlay: Story = {
  name: 'CSS — Overlay',
  // No Tailwind at all: these rules are the whole design.
  parameters: { tailwind: false },
  args: { ...OVERLAY_ARGS, outerClass: 'trap-backdrop' },
  render: (args) => html`
    <style>
      .trap-overlay.css {
        display: grid;
        justify-items: start;
        gap: 12px;
        inline-size: 320px;
        max-inline-size: 100%;
        font-family: ui-sans-serif, system-ui, sans-serif;
        line-height: 1.5;
      }
      .trap-overlay.css p {
        margin: 0;
      }
      .trap-overlay.css .page {
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg-muted);
      }
      .trap-overlay.css button,
      .trap-overlay.css input,
      .trap-overlay.css textarea {
        box-sizing: border-box;
        margin: 0;
        font: inherit;
        font-size: 14px;
        line-height: 20px;
      }
      .trap-overlay.css .open {
        display: inline-flex;
        align-items: center;
        block-size: 36px;
        padding: 0 12px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
        color: var(--demo-fg);
        font-weight: 500;
        cursor: pointer;
      }
      .trap-overlay.css .open:hover {
        background: var(--demo-muted);
      }
      .trap-overlay.css .trap-backdrop {
        position: fixed;
        inset: 0;
        z-index: 50;
        display: flex;
        align-items: center;
        justify-content: center;
        box-sizing: border-box;
        padding: 16px;
        background: var(--demo-overlay);
      }
      .trap-overlay.css .trap-backdrop[data-state='inactive'] {
        display: none;
      }
      .trap-overlay.css .panel {
        display: grid;
        gap: 16px;
        box-sizing: border-box;
        inline-size: 100%;
        max-inline-size: 32rem;
        max-block-size: 100%;
        overflow-y: auto;
        padding: 20px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-xl);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-lg);
      }
      .trap-overlay.css h2 {
        margin: 0;
        font-size: 16px;
        font-weight: 600;
        line-height: 24px;
        color: var(--demo-fg);
      }
      .trap-overlay.css label {
        display: grid;
        gap: 6px;
        font-size: 14px;
        font-weight: 500;
        line-height: 20px;
        color: var(--demo-fg);
      }
      .trap-overlay.css input,
      .trap-overlay.css textarea {
        padding: 8px 12px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
        color: var(--demo-fg);
        font-weight: 400;
      }
      .trap-overlay.css input {
        block-size: 36px;
        padding-block: 0;
      }
      .trap-overlay.css .footer {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
      }
      .trap-overlay.css .hint {
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .trap-overlay.css .done {
        display: inline-flex;
        align-items: center;
        block-size: 36px;
        padding: 0 12px;
        border: none;
        border-radius: var(--demo-radius);
        background: var(--demo-accent);
        color: var(--demo-on-accent);
        font-weight: 500;
        cursor: pointer;
      }
      .trap-overlay.css .done:hover {
        background: var(--demo-accent-hover);
      }
      .trap-overlay.css button:focus-visible,
      .trap-overlay.css input:focus-visible,
      .trap-overlay.css textarea:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
    </style>
    ${renderOverlay(args, 'trap-overlay-css', {
      root: 'css',
      page: 'page',
      open: 'open',
      panel: 'panel',
      footer: 'footer',
      hint: 'hint',
      done: 'done',
    })}
  `,
  play: inTestRunner(overlayPlay),
};
