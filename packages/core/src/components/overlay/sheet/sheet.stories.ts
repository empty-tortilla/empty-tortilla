import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Overlay/Sheet',
  component: 'empty-tortilla-sheet',
  tags: ['autodocs'],
  args: {
    disableAnimations: false,
    modal: true,
    heading: 'Sheet',
    hideCloseButton: false,
    side: 'right',
    swipeToDismiss: false,
    swipeThreshold: 0.25,
    handleLabel: 'Resize sheet, size {position} of {total}',
    onEmptyTortillaSheetOpen: fn(),
    onEmptyTortillaSheetClose: fn(),
    onEmptyTortillaSheetSnapChange: fn(),
  },
  argTypes: {
    side: {
      control: 'select',
      options: ['top', 'right', 'bottom', 'left', 'start', 'end'],
    },
    initialFocus: { control: 'text' },
    open: { control: 'boolean' },
    defaultOpen: { control: 'boolean' },
    closeOnOverlayClick: { control: 'boolean' },
    closeOnEscape: { control: 'boolean' },
    modal: { control: 'boolean' },
    heading: { control: 'text' },
    description: { control: 'text' },
    closeLabel: { control: 'text' },
    disableAnimations: { control: 'boolean' },
    overlayClass: { control: 'text' },
    panelClass: { control: 'text' },
    headerClass: { control: 'text' },
    titleClass: { control: 'text' },
    descriptionClass: { control: 'text' },
    closeButtonClass: { control: 'text' },
    footerClass: { control: 'text' },
    label: { control: 'text' },
    hideCloseButton: { control: 'boolean' },
    swipeToDismiss: { control: 'boolean' },
    swipeThreshold: { control: { type: 'range', min: 0.05, max: 1, step: 0.05 } },
    snapPoints: { control: 'object' },
    activeSnapPoint: { control: 'number' },
    handleLabel: { control: 'text' },
    locale: { control: 'text' },
    handleClass: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

/** Closes the sheet a footer button sits in, through the component's own `hide()` method. */
const closeSheet = (e: Event) =>
  (e.currentTarget as HTMLElement)
    .closest<HTMLElement & { hide(): Promise<void> }>('empty-tortilla-sheet')!
    .hide();

// ── Default (unstyled) ─────────────────────────────────────────────────────

/**
 * Bare by design: a trigger button and, once open, a heading, the body and a close button, with no
 * classes and no stylesheet. Nothing slides in until a stylesheet says so.
 */
export const Default: Story = {
  args: {
    heading: 'Sheet',
    side: 'right',
    closeOnOverlayClick: true,
    closeOnEscape: true,
    modal: true,
  },
  render: (args) => html`
    <empty-tortilla-sheet
      .open=${args.open}
      .defaultOpen=${args.defaultOpen}
      .heading=${args.heading ?? 'Sheet'}
      .side=${args.side ?? 'right'}
      .description=${args.description}
      .closeOnOverlayClick=${args.closeOnOverlayClick ?? true}
      .closeOnEscape=${args.closeOnEscape ?? true}
      .modal=${args.modal ?? true}
      .closeLabel=${args.closeLabel}
      .initialFocus=${args.initialFocus}
      ?disable-animations=${Boolean(args.disableAnimations)}
      .overlayClass=${args.overlayClass}
      .panelClass=${args.panelClass}
      .headerClass=${args.headerClass}
      .titleClass=${args.titleClass}
      .descriptionClass=${args.descriptionClass}
      .closeButtonClass=${args.closeButtonClass}
      .footerClass=${args.footerClass}
      @emptyTortillaSheetOpen="${args.onEmptyTortillaSheetOpen}"
      @emptyTortillaSheetClose="${args.onEmptyTortillaSheetClose}"
      .label=${args.label}
      .hideCloseButton=${Boolean(args.hideCloseButton)}
      ?swipe-to-dismiss=${Boolean(args.swipeToDismiss)}
      .swipeThreshold=${args.swipeThreshold ?? 0.25}
      .snapPoints=${args.snapPoints}
      .activeSnapPoint=${args.activeSnapPoint}
      .handleLabel=${args.handleLabel ?? 'Resize sheet, size {position} of {total}'}
      .locale=${args.locale}
      .handleClass=${args.handleClass}
      @emptyTortillaSheetSnapChange="${args.onEmptyTortillaSheetSnapChange}"
    >
      <button slot="trigger">Open sheet</button>
      <p>Sheet panel content goes here.</p>
    </empty-tortilla-sheet>
  `,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByText('Open sheet'));
    expect(args.onEmptyTortillaSheetOpen).toHaveBeenCalledOnce();
    await waitFor(() => {
      expect(canvas.getByText('Sheet panel content goes here.')).toBeVisible();
    });
  }),
};

// ── All Sides ──────────────────────────────────────────────────────────────

/**
 * One sheet per edge. The library draws nothing, so this story pins each open panel to the
 * edge its `side` names (a plain `[data-side]` rule, the least that shows where it opens);
 * the styled stories below add the slide-in.
 */
export const AllSides: Story = {
  // `side` is what this gallery varies across instances on purpose — excluded
  // via a story-local argTypes override, same reasoning as popover's
  // AllPlacements. Every other prop is still bound onto all four.
  parameters: { stateMarks: true },
  argTypes: {
    heading: { control: false, description: 'Each instance is headed by its own side.' },
    side: {
      control: false,
      description: 'Driven by this story itself (one of each), not by Controls.',
    },
  },
  render: (args) => html`
    <style>
      [data-story-state-marks] [data-part='panel'][data-side] {
        position: fixed;
        z-index: 1;
        padding: 8px;
        background: var(--demo-surface);
        border: 1px solid var(--demo-line);
      }
      [data-story-state-marks] [data-part='panel']:is([data-side='left'], [data-side='right']) {
        top: 0;
        bottom: 0;
        width: 16rem;
      }
      [data-story-state-marks] [data-part='panel']:is([data-side='top'], [data-side='bottom']) {
        left: 0;
        right: 0;
      }
      [data-story-state-marks] [data-part='panel'][data-side='left'] {
        left: 0;
      }
      [data-story-state-marks] [data-part='panel'][data-side='right'] {
        right: 0;
      }
      [data-story-state-marks] [data-part='panel'][data-side='top'] {
        top: 0;
      }
      [data-story-state-marks] [data-part='panel'][data-side='bottom'] {
        bottom: 0;
      }
    </style>
    <div style="display: flex; gap: 12px; flex-wrap: wrap;">
      ${(['right', 'left', 'bottom', 'top'] as const).map(
        (side) => html`
          <empty-tortilla-sheet
            .open=${args.open}
            .defaultOpen=${args.defaultOpen}
            side="${side}"
            .closeOnOverlayClick=${args.closeOnOverlayClick ?? true}
            .closeOnEscape=${args.closeOnEscape ?? true}
            .modal=${args.modal ?? true}
            .heading=${args.heading ?? `${side} sheet`}
            .description=${args.description}
            .closeLabel=${args.closeLabel}
            .initialFocus=${args.initialFocus}
            ?disable-animations=${Boolean(args.disableAnimations)}
            .overlayClass=${args.overlayClass}
            .panelClass=${args.panelClass}
            .headerClass=${args.headerClass}
            .titleClass=${args.titleClass}
            .descriptionClass=${args.descriptionClass}
            .closeButtonClass=${args.closeButtonClass}
            .footerClass=${args.footerClass}
            .label=${args.label}
            .hideCloseButton=${Boolean(args.hideCloseButton)}
            ?swipe-to-dismiss=${Boolean(args.swipeToDismiss)}
            .swipeThreshold=${args.swipeThreshold ?? 0.25}
            .snapPoints=${args.snapPoints}
            .activeSnapPoint=${args.activeSnapPoint}
            .handleLabel=${args.handleLabel ?? 'Resize sheet, size {position} of {total}'}
            .locale=${args.locale}
            .handleClass=${args.handleClass}
            @emptyTortillaSheetSnapChange="${args.onEmptyTortillaSheetSnapChange}"
          >
            <button slot="trigger">Open ${side}</button>
            <p style="padding: 16px;">Opens from the ${side}.</p>
          </empty-tortilla-sheet>
        `,
      )}
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByText('Open right'));
    await waitFor(() => {
      expect(canvas.getByText('Opens from the right.')).toBeVisible();
    });
  }),
};

// ── Tailwind Styled ────────────────────────────────────────────────────────

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    heading: 'Account settings',
    side: 'right',
    overlayClass: 'fixed inset-0 bg-overlay flex justify-end',
    panelClass:
      'w-80 max-w-full h-full bg-surface text-fg rounded-s-xl border-s border-line shadow-lg flex flex-col',
    headerClass: 'flex items-center justify-between px-6 py-4 border-b border-line',
    titleClass: 'text-lg font-semibold text-fg',
    closeButtonClass:
      'grid h-8 w-8 place-items-center rounded-md text-lg leading-none text-fg-muted hover:bg-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
    footerClass: 'px-6 py-4 border-t border-line flex gap-2',
  },
  render: (args) => html`
    <style>
      @keyframes et-sheet-in-right {
        from {
          transform: translateX(100%);
        }
        to {
          transform: translateX(0);
        }
      }
      @keyframes et-sheet-out-right {
        from {
          transform: translateX(0);
        }
        to {
          transform: translateX(100%);
        }
      }
      @keyframes et-overlay-in {
        from {
          opacity: 0;
        }
        to {
          opacity: 1;
        }
      }
      @keyframes et-overlay-out {
        from {
          opacity: 1;
        }
        to {
          opacity: 0;
        }
      }
      @media (prefers-reduced-motion: no-preference) {
        .tw-sheet-demo [data-part='overlay'][data-state='open'] {
          animation: et-overlay-in 200ms ease both;
        }
        .tw-sheet-demo [data-part='overlay'][data-state='closing'] {
          animation: et-overlay-out 220ms ease both;
        }
        .tw-sheet-demo [data-part='panel'][data-side='right'][data-state='open'] {
          animation: et-sheet-in-right 280ms cubic-bezier(0.32, 0, 0.15, 1) both;
        }
        .tw-sheet-demo [data-part='panel'][data-side='right'][data-state='closing'] {
          animation: et-sheet-out-right 240ms cubic-bezier(0.32, 0, 0.15, 1) both;
        }
      }
    </style>
    <div class="tw-sheet-demo">
      <empty-tortilla-sheet
        .open=${args.open}
        .defaultOpen=${args.defaultOpen}
        .heading=${args.heading ?? 'Account settings'}
        .side=${args.side ?? 'right'}
        .description=${args.description}
        .closeOnOverlayClick=${args.closeOnOverlayClick ?? true}
        .closeOnEscape=${args.closeOnEscape ?? true}
        .modal=${args.modal ?? true}
        .closeLabel=${args.closeLabel}
        .initialFocus=${args.initialFocus}
        ?disable-animations=${Boolean(args.disableAnimations)}
        .overlayClass=${args.overlayClass ?? 'fixed inset-0 bg-overlay flex justify-end'}
        .panelClass=${args.panelClass ??
        'w-80 max-w-full h-full bg-surface text-fg rounded-s-xl border-s border-line shadow-lg flex flex-col'}
        .headerClass=${args.headerClass ??
        'flex items-center justify-between px-6 py-4 border-b border-line'}
        .titleClass=${args.titleClass ?? 'text-lg font-semibold text-fg'}
        .descriptionClass=${args.descriptionClass}
        .closeButtonClass=${args.closeButtonClass ??
        'grid h-8 w-8 place-items-center rounded-md text-lg leading-none text-fg-muted hover:bg-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'}
        .footerClass=${args.footerClass ?? 'px-6 py-4 border-t border-line flex gap-2'}
        @emptyTortillaSheetOpen="${args.onEmptyTortillaSheetOpen}"
        @emptyTortillaSheetClose="${args.onEmptyTortillaSheetClose}"
        .label=${args.label}
        .hideCloseButton=${Boolean(args.hideCloseButton)}
        ?swipe-to-dismiss=${Boolean(args.swipeToDismiss)}
        .swipeThreshold=${args.swipeThreshold ?? 0.25}
        .snapPoints=${args.snapPoints}
        .activeSnapPoint=${args.activeSnapPoint}
        .handleLabel=${args.handleLabel ?? 'Resize sheet, size {position} of {total}'}
        .locale=${args.locale}
        .handleClass=${args.handleClass}
        @emptyTortillaSheetSnapChange="${args.onEmptyTortillaSheetSnapChange}"
      >
        <button
          slot="trigger"
          class="inline-flex h-9 items-center justify-center rounded-md bg-accent px-3 text-sm font-medium text-on-accent hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Open settings
        </button>
        <div class="flex-1 overflow-y-auto px-6 py-4 space-y-4">
          <div>
            <label for="tw-sheet-name" class="block text-sm font-medium text-fg mb-1.5"
              >Display name</label
            >
            <input
              id="tw-sheet-name"
              type="text"
              autocomplete="name"
              value="Jane Doe"
              class="block h-9 w-full rounded-md border border-line-strong bg-surface px-3 text-sm text-fg placeholder:text-fg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            />
          </div>
          <div>
            <label for="tw-sheet-email" class="block text-sm font-medium text-fg mb-1.5"
              >Email</label
            >
            <input
              id="tw-sheet-email"
              type="email"
              autocomplete="email"
              value="jane@example.com"
              class="block h-9 w-full rounded-md border border-line-strong bg-surface px-3 text-sm text-fg placeholder:text-fg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            />
          </div>
          <div>
            <label for="tw-sheet-bio" class="block text-sm font-medium text-fg mb-1.5">Bio</label>
            <textarea
              id="tw-sheet-bio"
              rows="3"
              class="block w-full rounded-md border border-line-strong bg-surface px-3 py-2 text-sm text-fg placeholder:text-fg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
Frontend Engineer</textarea
            >
          </div>
        </div>
        <div slot="footer" class="flex flex-1 gap-2">
          <button
            type="button"
            class="inline-flex h-9 flex-1 items-center justify-center rounded-md bg-accent px-3 text-sm font-medium text-on-accent hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            @click=${closeSheet}
          >
            Save changes
          </button>
          <button
            type="button"
            class="inline-flex h-9 flex-1 items-center justify-center rounded-md border border-line-strong bg-surface px-3 text-sm font-medium text-fg hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            @click=${closeSheet}
          >
            Cancel
          </button>
        </div>
      </empty-tortilla-sheet>
    </div>
  `,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByText('Open settings'));
    expect(args.onEmptyTortillaSheetOpen).toHaveBeenCalledOnce();
    await waitFor(() => {
      expect(canvas.getByText('Account settings')).toBeVisible();
    });
  }),
};

// ── CSS Styled ─────────────────────────────────────────────────────────────

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  args: { heading: 'Account settings', side: 'right' },
  render: (args) => html`
    <style>
      @keyframes et-overlay-fade-in {
        from {
          opacity: 0;
        }
        to {
          opacity: 1;
        }
      }
      @keyframes et-overlay-fade-out {
        from {
          opacity: 1;
        }
        to {
          opacity: 0;
        }
      }
      @keyframes et-slide-right-in {
        from {
          transform: translateX(100%);
        }
        to {
          transform: translateX(0);
        }
      }
      @keyframes et-slide-right-out {
        from {
          transform: translateX(0);
        }
        to {
          transform: translateX(100%);
        }
      }
      .css-sheet-demo [data-part='overlay']:not([hidden]) {
        position: fixed;
        inset: 0;
        background: var(--demo-overlay);
        display: flex;
        justify-content: flex-end;
      }
      @media (prefers-reduced-motion: no-preference) {
        .css-sheet-demo [data-part='overlay'][data-state='open'] {
          animation: et-overlay-fade-in 200ms ease both;
        }
        .css-sheet-demo [data-part='overlay'][data-state='closing'] {
          animation: et-overlay-fade-out 220ms ease both;
        }
        .css-sheet-demo [data-part='panel'][data-state='open'] {
          animation: et-slide-right-in 280ms cubic-bezier(0.32, 0, 0.15, 1) both;
        }
        .css-sheet-demo [data-part='panel'][data-state='closing'] {
          animation: et-slide-right-out 240ms cubic-bezier(0.32, 0, 0.15, 1) both;
        }
      }
      .css-sheet-demo [data-part='panel'] {
        box-sizing: border-box;
        width: 320px;
        max-width: 100%;
        height: 100%;
        border-inline-start: 1px solid var(--demo-line);
        border-start-start-radius: var(--demo-radius-xl);
        border-end-start-radius: var(--demo-radius-xl);
        background: var(--demo-surface);
        color: var(--demo-fg);
        display: flex;
        flex-direction: column;
        box-shadow: var(--demo-shadow-lg);
      }
      .css-sheet-demo [data-part='header'] {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 16px 24px;
        border-bottom: 1px solid var(--demo-line);
      }
      .css-sheet-demo [data-part='title'] {
        font-size: 18px;
        line-height: 28px;
        font-weight: 600;
        color: var(--demo-fg);
        margin: 0;
      }
      .css-sheet-demo button {
        margin: 0;
        font: inherit;
        font-size: 14px;
        font-weight: 500;
        line-height: 20px;
        cursor: pointer;
      }
      .css-sheet-demo button:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .css-sheet-demo [data-part='close-button'] {
        display: grid;
        place-items: center;
        width: 32px;
        height: 32px;
        padding: 0;
        border: none;
        border-radius: var(--demo-radius);
        background: transparent;
        color: var(--demo-fg-muted);
        font-size: 18px;
        line-height: 1;
      }
      .css-sheet-demo [data-part='close-button']:hover {
        background: var(--demo-muted);
        color: var(--demo-fg);
      }
      .css-sheet-demo .sheet-body {
        flex: 1;
        overflow-y: auto;
        padding: 16px 24px;
        display: flex;
        flex-direction: column;
        gap: 16px;
      }
      .css-sheet-demo .sheet-body label {
        display: block;
        margin-bottom: 6px;
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        color: var(--demo-fg);
      }
      .css-sheet-demo .sheet-body input,
      .css-sheet-demo .sheet-body textarea {
        box-sizing: border-box;
        display: block;
        width: 100%;
        margin: 0;
        padding: 8px 12px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
        color: var(--demo-fg);
        font: inherit;
        font-size: 14px;
        line-height: 20px;
      }
      .css-sheet-demo .sheet-body input {
        height: 36px;
        padding-block: 0;
      }
      .css-sheet-demo .sheet-body input::placeholder,
      .css-sheet-demo .sheet-body textarea::placeholder {
        color: var(--demo-fg-subtle);
      }
      .css-sheet-demo .sheet-body input:focus-visible,
      .css-sheet-demo .sheet-body textarea:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .css-sheet-demo [data-part='footer'] {
        padding: 16px 24px;
        border-top: 1px solid var(--demo-line);
        display: flex;
        gap: 8px;
      }
      .css-sheet-demo [data-part='footer'] > div {
        display: flex;
        flex: 1;
        gap: 8px;
      }
      .css-sheet-demo [data-part='footer'] button {
        flex: 1;
      }
      .css-sheet-demo .primary,
      .css-sheet-demo .secondary {
        box-sizing: border-box;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        height: 36px;
        padding: 0 12px;
      }
      .css-sheet-demo .primary {
        border: none;
        border-radius: var(--demo-radius);
        background: var(--demo-accent);
        color: var(--demo-on-accent);
      }
      .css-sheet-demo .primary:hover {
        background: var(--demo-accent-hover);
      }
      .css-sheet-demo .secondary {
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
        color: var(--demo-fg);
      }
      .css-sheet-demo .secondary:hover {
        background: var(--demo-muted);
      }
    </style>
    <div class="css-sheet-demo">
      <empty-tortilla-sheet
        .open=${args.open}
        .defaultOpen=${args.defaultOpen}
        .heading=${args.heading ?? 'Account settings'}
        .side=${args.side ?? 'right'}
        .description=${args.description}
        .closeOnOverlayClick=${args.closeOnOverlayClick ?? true}
        .closeOnEscape=${args.closeOnEscape ?? true}
        .modal=${args.modal ?? true}
        .closeLabel=${args.closeLabel}
        .initialFocus=${args.initialFocus}
        ?disable-animations=${Boolean(args.disableAnimations)}
        .overlayClass=${args.overlayClass}
        .panelClass=${args.panelClass}
        .headerClass=${args.headerClass}
        .titleClass=${args.titleClass}
        .descriptionClass=${args.descriptionClass}
        .closeButtonClass=${args.closeButtonClass}
        .footerClass=${args.footerClass}
        @emptyTortillaSheetOpen="${args.onEmptyTortillaSheetOpen}"
        @emptyTortillaSheetClose="${args.onEmptyTortillaSheetClose}"
        .label=${args.label}
        .hideCloseButton=${Boolean(args.hideCloseButton)}
        ?swipe-to-dismiss=${Boolean(args.swipeToDismiss)}
        .swipeThreshold=${args.swipeThreshold ?? 0.25}
        .snapPoints=${args.snapPoints}
        .activeSnapPoint=${args.activeSnapPoint}
        .handleLabel=${args.handleLabel ?? 'Resize sheet, size {position} of {total}'}
        .locale=${args.locale}
        .handleClass=${args.handleClass}
        @emptyTortillaSheetSnapChange="${args.onEmptyTortillaSheetSnapChange}"
      >
        <button slot="trigger" class="primary">Open settings</button>
        <div class="sheet-body">
          <div>
            <label for="css-sheet-name">Display name</label>
            <input id="css-sheet-name" type="text" autocomplete="name" value="Jane Doe" />
          </div>
          <div>
            <label for="css-sheet-email">Email</label>
            <input
              id="css-sheet-email"
              type="email"
              autocomplete="email"
              value="jane@example.com"
            />
          </div>
          <div>
            <label for="css-sheet-bio">Bio</label>
            <textarea id="css-sheet-bio" rows="3">Frontend Engineer</textarea>
          </div>
        </div>
        <div slot="footer">
          <button type="button" class="primary" @click=${closeSheet}>Save changes</button>
          <button type="button" class="secondary" @click=${closeSheet}>Cancel</button>
        </div>
      </empty-tortilla-sheet>
    </div>
  `,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByText('Open settings'));
    expect(args.onEmptyTortillaSheetOpen).toHaveBeenCalledOnce();
    await waitFor(() => {
      expect(canvas.getByText('Account settings')).toBeVisible();
    });
  }),
};

// ── Navigation Drawer (left) ───────────────────────────────────────────────
// The drawer an app's menu button opens: a left side sheet holding the primary navigation.

const NAV_ITEMS = ['Dashboard', 'Projects', 'Team', 'Reports', 'Settings'];

const navDrawerPlay = async ({
  args,
  canvasElement,
}: {
  args: any;
  canvasElement: HTMLElement;
}) => {
  const canvas = within(canvasElement);
  await userEvent.click(canvas.getByText('☰ Menu'));
  expect(args.onEmptyTortillaSheetOpen).toHaveBeenCalledOnce();
  await waitFor(() => {
    expect(canvas.getByText('MyApp')).toBeVisible();
  });
  expect(canvasElement.querySelector('[data-part="panel"]')).toHaveAttribute('data-side', 'left');
};

export const TailwindNavigationDrawer: Story = {
  name: 'Tailwind — Navigation drawer',
  parameters: { tailwind: true },
  args: {
    heading: 'MyApp',
    side: 'left',
    overlayClass: 'fixed inset-0 flex bg-overlay',
    panelClass:
      'flex h-full w-[260px] max-w-full flex-col rounded-e-xl border-e border-line bg-surface text-fg shadow-lg',
    headerClass: 'flex items-center justify-between border-b border-line p-4',
    titleClass: 'm-0 text-base font-bold text-fg',
    closeButtonClass:
      'grid h-8 w-8 place-items-center rounded-md text-lg leading-none text-fg-muted hover:bg-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
  },
  render: (args) => html`
    <style>
      @keyframes et-tw-nav-overlay-in {
        from {
          opacity: 0;
        }
        to {
          opacity: 1;
        }
      }
      @keyframes et-tw-nav-overlay-out {
        from {
          opacity: 1;
        }
        to {
          opacity: 0;
        }
      }
      @keyframes et-tw-slide-left-in {
        from {
          transform: translateX(-100%);
        }
        to {
          transform: translateX(0);
        }
      }
      @keyframes et-tw-slide-left-out {
        from {
          transform: translateX(0);
        }
        to {
          transform: translateX(-100%);
        }
      }
      @media (prefers-reduced-motion: no-preference) {
        .tw-nav-sheet [data-part='overlay'][data-state='open'] {
          animation: et-tw-nav-overlay-in 200ms ease both;
        }
        .tw-nav-sheet [data-part='overlay'][data-state='closing'] {
          animation: et-tw-nav-overlay-out 220ms ease both;
        }
        .tw-nav-sheet [data-part='panel'][data-state='open'] {
          animation: et-tw-slide-left-in 280ms cubic-bezier(0.32, 0, 0.15, 1) both;
        }
        .tw-nav-sheet [data-part='panel'][data-state='closing'] {
          animation: et-tw-slide-left-out 240ms cubic-bezier(0.32, 0, 0.15, 1) both;
        }
      }
    </style>
    <div class="tw-nav-sheet">
      ${renderSheetPair(
        args,
        html`
          <button
            slot="trigger"
            class="inline-flex h-9 items-center justify-center rounded-md border border-line-strong bg-surface px-3 text-sm font-medium text-fg hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            ☰ Menu
          </button>
          <nav class="flex-1 overflow-y-auto p-2">
            ${NAV_ITEMS.map(
              (item) => html`
                <a
                  href="#"
                  class="flex h-9 items-center rounded-md px-3 text-sm text-fg-muted no-underline hover:bg-muted hover:text-fg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
                  >${item}</a
                >
              `,
            )}
          </nav>
        `,
      )}
    </div>
  `,
  play: inTestRunner(navDrawerPlay),
};

export const NavigationDrawer: Story = {
  name: 'CSS — Navigation drawer',
  parameters: { tailwind: false },
  args: { heading: 'MyApp', side: 'left' },
  render: (args) => html`
    <style>
      @keyframes et-nav-overlay-in {
        from {
          opacity: 0;
        }
        to {
          opacity: 1;
        }
      }
      @keyframes et-nav-overlay-out {
        from {
          opacity: 1;
        }
        to {
          opacity: 0;
        }
      }
      @keyframes et-slide-left-in {
        from {
          transform: translateX(-100%);
        }
        to {
          transform: translateX(0);
        }
      }
      @keyframes et-slide-left-out {
        from {
          transform: translateX(0);
        }
        to {
          transform: translateX(-100%);
        }
      }
      .nav-sheet [data-part='overlay']:not([hidden]) {
        position: fixed;
        inset: 0;
        background: var(--demo-overlay);
        display: flex;
      }
      @media (prefers-reduced-motion: no-preference) {
        .nav-sheet [data-part='overlay'][data-state='open'] {
          animation: et-nav-overlay-in 200ms ease both;
        }
        .nav-sheet [data-part='overlay'][data-state='closing'] {
          animation: et-nav-overlay-out 220ms ease both;
        }
        .nav-sheet [data-part='panel'][data-state='open'] {
          animation: et-slide-left-in 280ms cubic-bezier(0.32, 0, 0.15, 1) both;
        }
        .nav-sheet [data-part='panel'][data-state='closing'] {
          animation: et-slide-left-out 240ms cubic-bezier(0.32, 0, 0.15, 1) both;
        }
      }
      .nav-sheet [data-part='panel'] {
        box-sizing: border-box;
        width: 260px;
        max-width: 100%;
        height: 100%;
        border-inline-end: 1px solid var(--demo-line);
        border-start-end-radius: var(--demo-radius-xl);
        border-end-end-radius: var(--demo-radius-xl);
        background: var(--demo-surface);
        color: var(--demo-fg);
        box-shadow: var(--demo-shadow-lg);
        display: flex;
        flex-direction: column;
      }
      .nav-sheet [data-part='header'] {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 16px;
        border-bottom: 1px solid var(--demo-line);
      }
      .nav-sheet [data-part='title'] {
        font-size: 16px;
        line-height: 24px;
        font-weight: 700;
        margin: 0;
        color: var(--demo-fg);
      }
      .nav-sheet button {
        margin: 0;
        font: inherit;
        font-size: 14px;
        font-weight: 500;
        line-height: 20px;
        cursor: pointer;
      }
      .nav-sheet button:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .nav-sheet [slot='trigger'] {
        box-sizing: border-box;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        height: 36px;
        padding: 0 12px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
        color: var(--demo-fg);
      }
      .nav-sheet [slot='trigger']:hover {
        background: var(--demo-muted);
      }
      .nav-sheet [data-part='close-button'] {
        display: grid;
        place-items: center;
        width: 32px;
        height: 32px;
        padding: 0;
        border: none;
        border-radius: var(--demo-radius);
        background: transparent;
        color: var(--demo-fg-muted);
        font-size: 18px;
        line-height: 1;
      }
      .nav-sheet [data-part='close-button']:hover {
        background: var(--demo-muted);
        color: var(--demo-fg);
      }
      .nav-sheet nav {
        flex: 1;
        overflow-y: auto;
        padding: 8px;
      }
      .nav-sheet nav a {
        box-sizing: border-box;
        display: flex;
        align-items: center;
        height: 36px;
        padding: 0 12px;
        border-radius: var(--demo-radius);
        color: var(--demo-fg-muted);
        font-size: 14px;
        line-height: 20px;
        text-decoration: none;
      }
      .nav-sheet nav a:hover {
        background: var(--demo-muted);
        color: var(--demo-fg);
      }
      .nav-sheet nav a:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
    </style>
    <div class="nav-sheet">
      <empty-tortilla-sheet
        .open=${args.open}
        .defaultOpen=${args.defaultOpen}
        .heading=${args.heading ?? 'MyApp'}
        .side=${args.side ?? 'left'}
        .description=${args.description}
        .closeOnOverlayClick=${args.closeOnOverlayClick ?? true}
        .closeOnEscape=${args.closeOnEscape ?? true}
        .modal=${args.modal ?? true}
        .closeLabel=${args.closeLabel}
        .initialFocus=${args.initialFocus}
        ?disable-animations=${Boolean(args.disableAnimations)}
        .overlayClass=${args.overlayClass}
        .panelClass=${args.panelClass}
        .headerClass=${args.headerClass}
        .titleClass=${args.titleClass}
        .descriptionClass=${args.descriptionClass}
        .closeButtonClass=${args.closeButtonClass}
        .footerClass=${args.footerClass}
        @emptyTortillaSheetOpen="${args.onEmptyTortillaSheetOpen}"
        @emptyTortillaSheetClose="${args.onEmptyTortillaSheetClose}"
        .label=${args.label}
        .hideCloseButton=${Boolean(args.hideCloseButton)}
        ?swipe-to-dismiss=${Boolean(args.swipeToDismiss)}
        .swipeThreshold=${args.swipeThreshold ?? 0.25}
        .snapPoints=${args.snapPoints}
        .activeSnapPoint=${args.activeSnapPoint}
        .handleLabel=${args.handleLabel ?? 'Resize sheet, size {position} of {total}'}
        .locale=${args.locale}
        .handleClass=${args.handleClass}
        @emptyTortillaSheetSnapChange="${args.onEmptyTortillaSheetSnapChange}"
      >
        <button slot="trigger">☰ Menu</button>
        <nav>${NAV_ITEMS.map((item) => html` <a href="#">${item}</a> `)}</nav>
      </empty-tortilla-sheet>
    </div>
  `,
  play: inTestRunner(navDrawerPlay),
};

// ── Pairs: bottom sheet, push panel ──────────────────────────────────────────────
// Every prop bound through args, as the stories above; the shape is the stylesheet's.

const renderSheetPair = (args: Record<string, any>, slot: ReturnType<typeof html>) => html`
  <empty-tortilla-sheet
    .open=${args.open}
    .defaultOpen=${args.defaultOpen}
    .heading=${args.heading ?? 'Sheet'}
    .side=${args.side ?? 'right'}
    .description=${args.description}
    .closeOnOverlayClick=${args.closeOnOverlayClick ?? true}
    .closeOnEscape=${args.closeOnEscape ?? true}
    .modal=${args.modal ?? true}
    .closeLabel=${args.closeLabel}
    .initialFocus=${args.initialFocus}
    ?disable-animations=${Boolean(args.disableAnimations)}
    .overlayClass=${args.overlayClass}
    .panelClass=${args.panelClass}
    .headerClass=${args.headerClass}
    .titleClass=${args.titleClass}
    .descriptionClass=${args.descriptionClass}
    .closeButtonClass=${args.closeButtonClass}
    .footerClass=${args.footerClass}
    @emptyTortillaSheetOpen="${args.onEmptyTortillaSheetOpen}"
    @emptyTortillaSheetClose="${args.onEmptyTortillaSheetClose}"
    .label=${args.label}
    .hideCloseButton=${Boolean(args.hideCloseButton)}
    ?swipe-to-dismiss=${Boolean(args.swipeToDismiss)}
    .swipeThreshold=${args.swipeThreshold ?? 0.25}
    .snapPoints=${args.snapPoints}
    .activeSnapPoint=${args.activeSnapPoint}
    .handleLabel=${args.handleLabel ?? 'Resize sheet, size {position} of {total}'}
    .locale=${args.locale}
    .handleClass=${args.handleClass}
    @emptyTortillaSheetSnapChange="${args.onEmptyTortillaSheetSnapChange}"
  >
    ${slot}
  </empty-tortilla-sheet>
`;

const bottomSheetPlay = async ({
  args,
  canvasElement,
}: {
  args: any;
  canvasElement: HTMLElement;
}) => {
  const canvas = within(canvasElement);
  await userEvent.click(canvas.getByRole('button', { name: 'Share' }));
  await waitFor(() =>
    expect(canvasElement.querySelector('[data-part="panel"]')).toHaveAttribute(
      'data-side',
      'bottom',
    ),
  );
  await waitFor(() => expect(canvas.getByText('Copy link')).toBeVisible());
  expect(args.onEmptyTortillaSheetOpen).toHaveBeenCalledOnce();
};

const SHARE_ITEMS = ['Copy link', 'Message', 'Mail', 'More…'];

/**
 * Shared by the bottom sheet and the snap-point twins: the overlay fades in while the whole
 * panel (grabber, header and body together) rises from the bottom edge, only with motion
 * allowed. Same timing as the side and top sheets.
 */
const BOTTOM_SHEET_MOTION = html`
  <style>
    @keyframes et-bottom-sheet-overlay-in {
      from {
        opacity: 0;
      }
      to {
        opacity: 1;
      }
    }
    @keyframes et-bottom-sheet-overlay-out {
      from {
        opacity: 1;
      }
      to {
        opacity: 0;
      }
    }
    @keyframes et-bottom-sheet-slide-in {
      from {
        transform: translateY(100%);
      }
      to {
        transform: translateY(0);
      }
    }
    @keyframes et-bottom-sheet-slide-out {
      from {
        transform: translateY(0);
      }
      to {
        transform: translateY(100%);
      }
    }
    @media (prefers-reduced-motion: no-preference) {
      :is(.tw-bottom-sheet, .bs-demo, .tw-snap-sheet, .snap-demo)
        [data-part='overlay'][data-state='open'] {
        animation: et-bottom-sheet-overlay-in 200ms ease both;
      }
      :is(.tw-bottom-sheet, .bs-demo, .tw-snap-sheet, .snap-demo)
        [data-part='overlay'][data-state='closing'] {
        animation: et-bottom-sheet-overlay-out 220ms ease both;
      }
      :is(.tw-bottom-sheet, .bs-demo, .tw-snap-sheet, .snap-demo)
        [data-part='panel'][data-state='open'] {
        animation: et-bottom-sheet-slide-in 280ms cubic-bezier(0.32, 0, 0.15, 1) both;
      }
      :is(.tw-bottom-sheet, .bs-demo, .tw-snap-sheet, .snap-demo)
        [data-part='panel'][data-state='closing'] {
        animation: et-bottom-sheet-slide-out 240ms cubic-bezier(0.32, 0, 0.15, 1) both;
      }
    }
  </style>
`;

export const TailwindBottomSheet: Story = {
  name: 'Tailwind — Bottom sheet',
  parameters: { tailwind: true },
  args: {
    heading: 'Share this page',
    side: 'bottom',
    overlayClass: 'fixed inset-0 z-50 flex items-end bg-overlay',
    panelClass:
      'relative flex max-h-[80vh] w-full flex-col rounded-t-xl border-t border-line bg-surface pb-6 text-fg shadow-up before:absolute before:left-1/2 before:top-2 before:h-1.5 before:w-10 before:-translate-x-1/2 before:rounded-full before:bg-line-strong before:content-[""]',
    headerClass: 'flex items-center justify-between px-5 pb-2 pt-6',
    titleClass: 'text-base font-semibold text-fg',
    closeButtonClass:
      'grid h-8 w-8 place-items-center rounded-full text-lg leading-none text-fg-muted hover:bg-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
  },
  render: (args) => html`
    ${BOTTOM_SHEET_MOTION}
    <div class="tw-bottom-sheet">
      ${renderSheetPair(
        args,
        html`
          <button
            slot="trigger"
            class="inline-flex h-9 items-center justify-center rounded-md bg-accent px-3 text-sm font-medium text-on-accent hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Share
          </button>
          <ul class="m-0 list-none divide-y divide-line px-2 py-1">
            ${SHARE_ITEMS.map(
              (item) => html`
                <li>
                  <button
                    type="button"
                    class="flex h-10 w-full items-center rounded-md px-3 text-start text-sm text-fg hover:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
                  >
                    ${item}
                  </button>
                </li>
              `,
            )}
          </ul>
        `,
      )}
    </div>
  `,
  play: inTestRunner(bottomSheetPlay),
};

export const CSSBottomSheet: Story = {
  name: 'CSS — Bottom sheet',
  parameters: { tailwind: false },
  args: { heading: 'Share this page', side: 'bottom' },
  render: (args) => html`
    ${BOTTOM_SHEET_MOTION}
    <style>
      .bs-demo button {
        margin: 0;
        font: inherit;
        font-size: 14px;
        font-weight: 500;
        line-height: 20px;
        cursor: pointer;
      }
      .bs-demo button:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .bs-demo [slot='trigger'] {
        box-sizing: border-box;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        height: 36px;
        padding: 0 12px;
        border: 0;
        border-radius: var(--demo-radius);
        background: var(--demo-accent);
        color: var(--demo-on-accent);
      }
      .bs-demo [slot='trigger']:hover {
        background: var(--demo-accent-hover);
      }
      .bs-demo [data-part='overlay']:not([hidden]) {
        position: fixed;
        inset: 0;
        z-index: 50;
        display: flex;
        align-items: flex-end;
        background: var(--demo-overlay);
      }
      .bs-demo [data-part='panel'] {
        box-sizing: border-box;
        position: relative;
        display: flex;
        flex-direction: column;
        width: 100%;
        max-height: 80vh;
        padding-bottom: 24px;
        border-top: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-xl) var(--demo-radius-xl) 0 0;
        background: var(--demo-surface);
        color: var(--demo-fg);
        box-shadow: var(--demo-shadow-up);
      }
      /* The grabber: a hint that the sheet comes from the bottom edge. */
      .bs-demo [data-part='panel']::before {
        content: '';
        position: absolute;
        top: 8px;
        left: 50%;
        width: 40px;
        height: 6px;
        transform: translateX(-50%);
        border-radius: 9999px;
        background: var(--demo-line-strong);
      }
      .bs-demo [data-part='header'] {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 24px 20px 8px;
      }
      .bs-demo [data-part='title'] {
        margin: 0;
        font-size: 16px;
        line-height: 24px;
        font-weight: 600;
        color: var(--demo-fg);
      }
      .bs-demo [data-part='close-button'] {
        display: grid;
        place-items: center;
        width: 32px;
        height: 32px;
        padding: 0;
        border: 0;
        border-radius: 9999px;
        background: transparent;
        color: var(--demo-fg-muted);
        font-size: 18px;
        font-weight: 400;
        line-height: 1;
      }
      .bs-demo [data-part='close-button']:hover {
        background: var(--demo-muted);
        color: var(--demo-fg);
      }
      .bs-demo ul {
        margin: 0;
        padding: 4px 8px;
        list-style: none;
      }
      .bs-demo li + li {
        border-top: 1px solid var(--demo-line);
      }
      .bs-demo li button {
        box-sizing: border-box;
        display: flex;
        align-items: center;
        width: 100%;
        height: 40px;
        padding: 0 12px;
        border: 0;
        border-radius: var(--demo-radius);
        background: transparent;
        text-align: start;
        font-weight: 400;
        color: var(--demo-fg);
      }
      .bs-demo li button:hover {
        background: var(--demo-muted);
      }
      /* The rows touch each other: an inset ring stays clear of the dividers. */
      .bs-demo li button:focus-visible {
        outline-offset: -2px;
      }
    </style>
    <div class="bs-demo">
      ${renderSheetPair(
        args,
        html`
          <button slot="trigger">Share</button>
          <ul>
            ${SHARE_ITEMS.map((item) => html`<li><button type="button">${item}</button></li>`)}
          </ul>
        `,
      )}
    </div>
  `,
  play: inTestRunner(bottomSheetPlay),
};

// ── Top sheet ────────────────────────────────────────────────────────────────
// A search panel that drops from the top edge: full width, only the bottom corners rounded,
// the field first so the dialog's initial focus lands where the reader types.

const RECENT_SEARCHES = ['Date picker', 'Theming', 'Keyboard navigation'];

const topSheetPlay = async ({ args, canvasElement }: { args: any; canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  await userEvent.click(canvas.getByRole('button', { name: 'Search docs' }));
  await waitFor(() =>
    expect(canvasElement.querySelector('[data-part="panel"]')).toHaveAttribute('data-side', 'top'),
  );
  await waitFor(() => expect(canvas.getByRole('searchbox')).toBeVisible());
  expect(args.onEmptyTortillaSheetOpen).toHaveBeenCalledOnce();
};

/** Shared by both twins: the panel slides down from the top edge, only with motion allowed. */
const TOP_SHEET_MOTION = html`
  <style>
    @keyframes et-top-sheet-overlay-in {
      from {
        opacity: 0;
      }
      to {
        opacity: 1;
      }
    }
    @keyframes et-top-sheet-overlay-out {
      from {
        opacity: 1;
      }
      to {
        opacity: 0;
      }
    }
    @keyframes et-top-sheet-slide-in {
      from {
        transform: translateY(-100%);
      }
      to {
        transform: translateY(0);
      }
    }
    @keyframes et-top-sheet-slide-out {
      from {
        transform: translateY(0);
      }
      to {
        transform: translateY(-100%);
      }
    }
    @media (prefers-reduced-motion: no-preference) {
      :is(.tw-top-sheet, .css-top-sheet) [data-part='overlay'][data-state='open'] {
        animation: et-top-sheet-overlay-in 200ms ease both;
      }
      :is(.tw-top-sheet, .css-top-sheet) [data-part='overlay'][data-state='closing'] {
        animation: et-top-sheet-overlay-out 220ms ease both;
      }
      :is(.tw-top-sheet, .css-top-sheet) [data-part='panel'][data-state='open'] {
        animation: et-top-sheet-slide-in 260ms cubic-bezier(0.32, 0, 0.15, 1) both;
      }
      :is(.tw-top-sheet, .css-top-sheet) [data-part='panel'][data-state='closing'] {
        animation: et-top-sheet-slide-out 220ms cubic-bezier(0.32, 0, 0.15, 1) both;
      }
    }
  </style>
`;

export const TailwindTopSheet: Story = {
  name: 'Tailwind — Top sheet',
  parameters: { tailwind: true },
  args: {
    heading: 'Search',
    side: 'top',
    overlayClass: 'fixed inset-0 z-50 flex items-start bg-overlay',
    panelClass:
      'flex max-h-[80vh] w-full flex-col overflow-y-auto rounded-b-xl border-b border-line bg-surface text-fg shadow-lg',
    headerClass:
      'mx-auto box-border flex w-full max-w-xl items-center justify-between px-5 pb-2 pt-4',
    titleClass: 'm-0 text-base font-semibold text-fg',
    closeButtonClass:
      'grid h-8 w-8 place-items-center rounded-md text-lg leading-none text-fg-muted hover:bg-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
    footerClass: 'hidden',
  },
  render: (args) => html`
    ${TOP_SHEET_MOTION}
    <div class="tw-top-sheet">
      ${renderSheetPair(
        args,
        html`
          <button
            slot="trigger"
            class="inline-flex h-9 items-center justify-center rounded-md border border-line-strong bg-surface px-3 text-sm font-medium text-fg hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Search docs
          </button>
          <div class="mx-auto box-border w-full max-w-xl px-5 pb-5">
            <label for="tw-top-sheet-q" class="mb-1.5 block text-sm font-medium text-fg"
              >Search the docs</label
            >
            <input
              id="tw-top-sheet-q"
              type="search"
              enterkeyhint="search"
              autocomplete="off"
              placeholder="Components, guides, tokens…"
              class="box-border block h-9 w-full rounded-md border border-line-strong bg-surface px-3 text-sm text-fg placeholder:text-fg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            />
            <p class="mb-1 mt-4 text-xs font-medium text-fg-subtle">Recent</p>
            <ul class="-mx-3 list-none p-0">
              ${RECENT_SEARCHES.map(
                (item) => html`
                  <li>
                    <button
                      type="button"
                      class="flex h-9 w-full items-center rounded-md px-3 text-start text-sm text-fg hover:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
                    >
                      ${item}
                    </button>
                  </li>
                `,
              )}
            </ul>
          </div>
        `,
      )}
    </div>
  `,
  play: inTestRunner(topSheetPlay),
};

export const CSSTopSheet: Story = {
  name: 'CSS — Top sheet',
  parameters: { tailwind: false },
  args: { heading: 'Search', side: 'top' },
  render: (args) => html`
    ${TOP_SHEET_MOTION}
    <style>
      .css-top-sheet button {
        margin: 0;
        font: inherit;
        font-size: 14px;
        font-weight: 500;
        line-height: 20px;
        cursor: pointer;
      }
      .css-top-sheet button:focus-visible,
      .css-top-sheet input:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .css-top-sheet [slot='trigger'] {
        box-sizing: border-box;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        height: 36px;
        padding: 0 12px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
        color: var(--demo-fg);
      }
      .css-top-sheet [slot='trigger']:hover {
        background: var(--demo-muted);
      }
      .css-top-sheet [data-part='overlay']:not([hidden]) {
        position: fixed;
        inset: 0;
        z-index: 50;
        display: flex;
        align-items: flex-start;
        background: var(--demo-overlay);
      }
      .css-top-sheet [data-part='panel'] {
        box-sizing: border-box;
        display: flex;
        flex-direction: column;
        width: 100%;
        max-height: 80vh;
        overflow-y: auto;
        border-bottom: 1px solid var(--demo-line);
        border-end-start-radius: var(--demo-radius-xl);
        border-end-end-radius: var(--demo-radius-xl);
        background: var(--demo-surface);
        color: var(--demo-fg);
        box-shadow: var(--demo-shadow-lg);
      }
      /* The header shares the body's centred column, so the title lines up with the field. */
      .css-top-sheet [data-part='header'] {
        box-sizing: border-box;
        display: flex;
        align-items: center;
        justify-content: space-between;
        width: 100%;
        max-width: 576px;
        margin: 0 auto;
        padding: 16px 20px 8px;
      }
      .css-top-sheet [data-part='title'] {
        margin: 0;
        font-size: 16px;
        line-height: 24px;
        font-weight: 600;
        color: var(--demo-fg);
      }
      .css-top-sheet [data-part='close-button'] {
        display: grid;
        place-items: center;
        width: 32px;
        height: 32px;
        padding: 0;
        border: 0;
        border-radius: var(--demo-radius);
        background: transparent;
        color: var(--demo-fg-muted);
        font-size: 18px;
        font-weight: 400;
        line-height: 1;
      }
      .css-top-sheet [data-part='close-button']:hover {
        background: var(--demo-muted);
        color: var(--demo-fg);
      }
      .css-top-sheet [data-part='footer'] {
        display: none;
      }
      .css-top-sheet .top-body {
        box-sizing: border-box;
        width: 100%;
        max-width: 576px;
        margin: 0 auto;
        padding: 0 20px 20px;
      }
      .css-top-sheet .top-body label {
        display: block;
        margin-bottom: 6px;
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        color: var(--demo-fg);
      }
      .css-top-sheet .top-body input {
        box-sizing: border-box;
        display: block;
        width: 100%;
        height: 36px;
        margin: 0;
        padding: 0 12px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
        color: var(--demo-fg);
        font: inherit;
        font-size: 14px;
        line-height: 20px;
      }
      .css-top-sheet .top-body input::placeholder {
        color: var(--demo-fg-subtle);
      }
      .css-top-sheet .top-body p {
        margin: 16px 0 4px;
        font-size: 12px;
        line-height: 16px;
        font-weight: 500;
        color: var(--demo-fg-subtle);
      }
      /* Pulled out by the rows' own padding: their text lines up with the captions above. */
      .css-top-sheet .top-body ul {
        margin: 0 -12px;
        padding: 0;
        list-style: none;
      }
      .css-top-sheet .top-body li button {
        box-sizing: border-box;
        display: flex;
        align-items: center;
        width: 100%;
        height: 36px;
        padding: 0 12px;
        border: 0;
        border-radius: var(--demo-radius);
        background: transparent;
        color: var(--demo-fg);
        font-weight: 400;
        text-align: start;
      }
      .css-top-sheet .top-body li button:hover {
        background: var(--demo-muted);
      }
      .css-top-sheet .top-body li button:focus-visible {
        outline-offset: -2px;
      }
    </style>
    <div class="css-top-sheet">
      ${renderSheetPair(
        args,
        html`
          <button slot="trigger">Search docs</button>
          <div class="top-body">
            <label for="css-top-sheet-q">Search the docs</label>
            <input
              id="css-top-sheet-q"
              type="search"
              enterkeyhint="search"
              autocomplete="off"
              placeholder="Components, guides, tokens…"
            />
            <p>Recent</p>
            <ul>
              ${RECENT_SEARCHES.map(
                (item) => html`<li><button type="button">${item}</button></li>`,
              )}
            </ul>
          </div>
        `,
      )}
    </div>
  `,
  play: inTestRunner(topSheetPlay),
};

/**
 * A push panel: the page shifts to make room instead of being dimmed. The sheet's open and
 * close events drive a data attribute on the layout; the overlay is see-through and lets the
 * page's pointer events through, and the panel keeps its own. The sheet itself is unchanged.
 */
const trackPushOpen = (open: boolean) => (e: Event) =>
  (e.currentTarget as HTMLElement).toggleAttribute('data-open', open);

/**
 * Shared by both twins: the panel slides in from the right edge on the same 300ms ease as the
 * page making room for it, only with motion allowed. There is no backdrop to fade.
 */
const PUSH_PANEL_MOTION = html`
  <style>
    @keyframes et-push-panel-in {
      from {
        transform: translateX(100%);
      }
      to {
        transform: translateX(0);
      }
    }
    @keyframes et-push-panel-out {
      from {
        transform: translateX(0);
      }
      to {
        transform: translateX(100%);
      }
    }
    @media (prefers-reduced-motion: no-preference) {
      :is(.tw-push-layout, .push-demo) [data-part='panel'][data-state='open'] {
        animation: et-push-panel-in 300ms ease both;
      }
      :is(.tw-push-layout, .push-demo) [data-part='panel'][data-state='closing'] {
        animation: et-push-panel-out 300ms ease both;
      }
    }
  </style>
`;

const pushPanelPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const layout = canvasElement.querySelector<HTMLElement>('[data-push-layout]')!;
  await userEvent.click(canvas.getByRole('button', { name: 'Filters' }));
  await waitFor(() => expect(layout).toHaveAttribute('data-open'));
  await waitFor(() => expect(canvas.getByText('Price range')).toBeVisible());
  await userEvent.click(canvas.getByRole('button', { name: 'Close sheet' }));
  await waitFor(() => expect(layout).not.toHaveAttribute('data-open'));
};

export const TailwindPushPanel: Story = {
  name: 'Tailwind — Push panel',
  parameters: { tailwind: true },
  args: {
    heading: 'Filters',
    side: 'right',
    closeOnOverlayClick: false,
    overlayClass: 'pointer-events-none fixed inset-0 z-40 flex justify-end',
    panelClass:
      'pointer-events-auto flex h-full w-80 max-w-full flex-col rounded-s-xl border-s border-line bg-surface text-fg shadow-lg',
    headerClass: 'flex items-center justify-between border-b border-line px-5 py-4',
    titleClass: 'text-base font-semibold text-fg',
    closeButtonClass:
      'grid h-8 w-8 place-items-center rounded-md text-lg leading-none text-fg-muted hover:bg-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
  },
  render: (args) => html`
    ${PUSH_PANEL_MOTION}
    <div
      data-push-layout
      class="tw-push-layout relative min-h-[320px] overflow-hidden rounded-xl border border-line bg-subtle p-6 motion-safe:transition-[padding] motion-safe:duration-300 sm:data-[open]:pe-[21rem]"
      @emptyTortillaSheetOpen=${trackPushOpen(true)}
      @emptyTortillaSheetClose=${trackPushOpen(false)}
    >
      <div class="mb-4 flex items-center justify-between">
        <h2 class="m-0 text-lg font-semibold text-fg">Products</h2>
        ${renderSheetPair(
          args,
          html`
            <button
              slot="trigger"
              class="inline-flex h-8 items-center justify-center rounded-md border border-line-strong bg-surface px-2.5 text-[13px] leading-5 font-medium text-fg hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              Filters
            </button>
            <div class="flex flex-col gap-4 p-5 text-sm text-fg-muted">
              <label class="flex flex-col gap-1.5">
                <span class="font-medium text-fg">Price range</span>
                <input
                  type="range"
                  min="0"
                  max="500"
                  value="250"
                  class="accent-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                />
              </label>
              <label class="flex items-center gap-2">
                <input
                  type="checkbox"
                  class="size-4 accent-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                />
                In stock only
              </label>
            </div>
          `,
        )}
      </div>
      <div class="grid grid-cols-3 gap-3">
        ${[1, 2, 3, 4, 5, 6].map(
          (n) => html`
            <div
              class="min-h-20 rounded-lg border border-line bg-surface p-3 text-sm text-fg-muted"
            >
              Product ${n}
            </div>
          `,
        )}
      </div>
    </div>
  `,
  play: inTestRunner(pushPanelPlay),
};

export const CSSPushPanel: Story = {
  name: 'CSS — Push panel',
  parameters: { tailwind: false },
  args: { heading: 'Filters', side: 'right', closeOnOverlayClick: false },
  render: (args) => html`
    ${PUSH_PANEL_MOTION}
    <style>
      .push-demo {
        box-sizing: border-box;
        position: relative;
        min-height: 320px;
        overflow: hidden;
        padding: 24px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-xl);
        background: var(--demo-subtle);
      }
      @media (prefers-reduced-motion: no-preference) {
        .push-demo {
          transition: padding 0.3s ease;
        }
      }
      /* Open: the page makes room for the panel instead of being dimmed, where there is room
         for both; on a narrow screen the panel covers the page instead. */
      @media (min-width: 640px) {
        .push-demo[data-open] {
          padding-inline-end: 336px;
        }
      }
      .push-demo .push-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 16px;
      }
      .push-demo h2 {
        margin: 0;
        font-size: 18px;
        line-height: 28px;
        font-weight: 600;
        color: var(--demo-fg);
      }
      .push-demo button {
        margin: 0;
        font: inherit;
        font-size: 14px;
        font-weight: 500;
        line-height: 20px;
        cursor: pointer;
      }
      .push-demo button:focus-visible,
      .push-demo input:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .push-demo [slot='trigger'] {
        box-sizing: border-box;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        height: 32px;
        padding: 0 10px;
        font-size: 13px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
        color: var(--demo-fg);
      }
      .push-demo [slot='trigger']:hover {
        background: var(--demo-muted);
      }
      .push-demo .push-grid {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 12px;
      }
      .push-demo .push-grid div {
        box-sizing: border-box;
        min-height: 80px;
        padding: 12px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg-muted);
      }
      .push-demo [data-part='overlay']:not([hidden]) {
        position: fixed;
        inset: 0;
        z-index: 40;
        display: flex;
        justify-content: flex-end;
        pointer-events: none;
      }
      .push-demo [data-part='panel'] {
        box-sizing: border-box;
        display: flex;
        flex-direction: column;
        width: 320px;
        max-width: 100%;
        height: 100%;
        border-inline-start: 1px solid var(--demo-line);
        border-start-start-radius: var(--demo-radius-xl);
        border-end-start-radius: var(--demo-radius-xl);
        background: var(--demo-surface);
        color: var(--demo-fg);
        box-shadow: var(--demo-shadow-lg);
        pointer-events: auto;
      }
      .push-demo [data-part='header'] {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 16px 20px;
        border-bottom: 1px solid var(--demo-line);
      }
      .push-demo [data-part='title'] {
        margin: 0;
        font-size: 16px;
        line-height: 24px;
        font-weight: 600;
        color: var(--demo-fg);
      }
      .push-demo [data-part='close-button'] {
        display: grid;
        place-items: center;
        width: 32px;
        height: 32px;
        padding: 0;
        border: 0;
        border-radius: var(--demo-radius);
        background: transparent;
        color: var(--demo-fg-muted);
        font-size: 18px;
        font-weight: 400;
        line-height: 1;
      }
      .push-demo [data-part='close-button']:hover {
        background: var(--demo-muted);
        color: var(--demo-fg);
      }
      .push-demo .push-body {
        display: flex;
        flex-direction: column;
        gap: 16px;
        padding: 20px;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg-muted);
      }
      .push-demo .push-body label {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .push-demo .push-body label > span {
        font-weight: 500;
        color: var(--demo-fg);
      }
      .push-demo .push-body input {
        margin: 0;
        accent-color: var(--demo-accent);
      }
      .push-demo .push-body input[type='checkbox'] {
        width: 16px;
        height: 16px;
      }
      .push-demo .push-body .row {
        flex-direction: row;
        align-items: center;
        gap: 8px;
      }
    </style>
    <div
      class="push-demo"
      data-push-layout
      @emptyTortillaSheetOpen=${trackPushOpen(true)}
      @emptyTortillaSheetClose=${trackPushOpen(false)}
    >
      <div class="push-head">
        <h2>Products</h2>
        ${renderSheetPair(
          args,
          html`
            <button slot="trigger">Filters</button>
            <div class="push-body">
              <label>
                <span>Price range</span>
                <input type="range" min="0" max="500" value="250" />
              </label>
              <label class="row"><input type="checkbox" /> In stock only</label>
            </div>
          `,
        )}
      </div>
      <div class="push-grid">${[1, 2, 3, 4, 5, 6].map((n) => html`<div>Product ${n}</div>`)}</div>
    </div>
  `,
  play: inTestRunner(pushPanelPlay),
};

// ── Swipe and snap points ─────────────────────────────────────────────────────
// `[data-dragging]` turns the height transition off so the panel follows the pointer; reduced
// motion turns it off altogether. The list scrolls, not the panel, so the grabber and the header
// stay put while it does.

const SNAP_ITEMS = ['Lisbon', 'Porto', 'Coimbra', 'Faro', 'Braga', 'Évora', 'Sintra', 'Aveiro'];

const snapSheetPlay = async ({
  args,
  canvasElement,
}: {
  args: any;
  canvasElement: HTMLElement;
}) => {
  const canvas = within(canvasElement);
  await userEvent.click(canvas.getByRole('button', { name: 'Nearby places' }));
  const handle = await waitFor(() => canvas.getByRole('button', { name: /Resize sheet/ }));
  expect(handle).toHaveAccessibleName('Resize sheet, size 1 of 3');
  handle.focus();
  await userEvent.keyboard('{ArrowUp}');
  expect(args.onEmptyTortillaSheetSnapChange).toHaveBeenCalledWith(
    expect.objectContaining({ detail: 1 }),
  );
  await waitFor(() =>
    expect(canvasElement.querySelector('[data-part="panel"]')).toHaveAttribute(
      'data-snap-point',
      '1',
    ),
  );
};

/**
 * A bottom sheet that rests at three heights (30%, 60%, 90% of the viewport) and scrolls inside.
 * Drag the header or the handle to resize it, or focus the handle: Enter steps to the next
 * height, ArrowUp and ArrowDown grow and shrink it. Dragging below the smallest height closes it.
 */
export const TailwindSnapPoints: Story = {
  name: 'Tailwind — Swipe and snap points',
  parameters: { tailwind: true },
  args: {
    heading: 'Nearby places',
    side: 'bottom',
    swipeToDismiss: true,
    snapPoints: [0.3, 0.6, 0.9],
    overlayClass: 'fixed inset-0 z-50 flex items-end bg-overlay',
    panelClass:
      'relative flex w-full flex-col overflow-hidden rounded-t-xl border-t border-line bg-surface text-fg shadow-up motion-safe:transition-[height] motion-safe:duration-200 data-[dragging]:transition-none',
    headerClass: 'flex shrink-0 items-center justify-between px-5 pb-2 pt-8',
    titleClass: 'text-base font-semibold text-fg',
    closeButtonClass:
      'grid h-8 w-8 place-items-center rounded-full text-lg leading-none text-fg-muted hover:bg-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
    handleClass:
      'absolute left-1/2 top-1 z-20 block h-6 w-16 -translate-x-1/2 cursor-grab rounded-full border-0 bg-transparent after:mx-auto after:block after:h-1.5 after:w-10 after:rounded-full after:bg-line-strong after:content-[""] focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ring',
    footerClass: 'hidden',
  },
  render: (args) => html`
    ${BOTTOM_SHEET_MOTION}
    <div class="tw-snap-sheet">
      ${renderSheetPair(
        args,
        html`
          <button
            slot="trigger"
            class="inline-flex h-9 items-center justify-center rounded-md bg-accent px-3 text-sm font-medium text-on-accent hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Nearby places
          </button>
          <ul class="m-0 min-h-0 flex-1 list-none overflow-y-auto overscroll-contain px-2 pb-6">
            ${SNAP_ITEMS.map(
              (item) =>
                html`<li class="border-t border-line px-3 py-3 text-sm text-fg">${item}</li>`,
            )}
          </ul>
        `,
      )}
    </div>
  `,
  play: inTestRunner(snapSheetPlay),
};

/**
 * A bottom sheet that rests at three heights (30%, 60%, 90% of the viewport) and scrolls inside.
 * Drag the header or the handle to resize it, or focus the handle: Enter steps to the next
 * height, ArrowUp and ArrowDown grow and shrink it. Dragging below the smallest height closes it.
 */
export const CSSSnapPoints: Story = {
  name: 'CSS — Swipe and snap points',
  parameters: { tailwind: false },
  args: {
    heading: 'Nearby places',
    side: 'bottom',
    swipeToDismiss: true,
    snapPoints: [0.3, 0.6, 0.9],
  },
  render: (args) => html`
    ${BOTTOM_SHEET_MOTION}
    <style>
      .snap-demo button {
        margin: 0;
        font: inherit;
        font-size: 14px;
        font-weight: 500;
        line-height: 20px;
        cursor: pointer;
      }
      .snap-demo button:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .snap-demo [slot='trigger'] {
        box-sizing: border-box;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        height: 36px;
        padding: 0 12px;
        border: 0;
        border-radius: var(--demo-radius);
        background: var(--demo-accent);
        color: var(--demo-on-accent);
      }
      .snap-demo [slot='trigger']:hover {
        background: var(--demo-accent-hover);
      }
      .snap-demo [data-part='overlay']:not([hidden]) {
        position: fixed;
        inset: 0;
        z-index: 50;
        display: flex;
        align-items: flex-end;
        background: var(--demo-overlay);
      }
      .snap-demo [data-part='panel'] {
        box-sizing: border-box;
        position: relative;
        display: flex;
        flex-direction: column;
        width: 100%;
        overflow: hidden;
        border-top: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-xl) var(--demo-radius-xl) 0 0;
        background: var(--demo-surface);
        color: var(--demo-fg);
        box-shadow: var(--demo-shadow-up);
      }
      @media (prefers-reduced-motion: no-preference) {
        .snap-demo [data-part='panel'] {
          transition: height 200ms ease;
        }
      }
      .snap-demo [data-part='panel'][data-dragging] {
        transition: none;
      }
      .snap-demo [data-part='handle'] {
        position: absolute;
        top: 4px;
        left: 50%;
        z-index: 2;
        width: 64px;
        height: 24px;
        transform: translateX(-50%);
        border: 0;
        padding: 0;
        border-radius: 9999px;
        background: transparent;
        cursor: grab;
      }
      .snap-demo [data-part='handle']::after {
        content: '';
        display: block;
        width: 40px;
        height: 6px;
        margin: 0 auto;
        border-radius: 9999px;
        background: var(--demo-line-strong);
      }
      .snap-demo [data-part='handle']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 0;
      }
      .snap-demo [data-part='header'] {
        display: flex;
        flex-shrink: 0;
        align-items: center;
        justify-content: space-between;
        padding: 32px 20px 8px;
      }
      .snap-demo [data-part='title'] {
        margin: 0;
        font-size: 16px;
        line-height: 24px;
        font-weight: 600;
        color: var(--demo-fg);
      }
      .snap-demo [data-part='close-button'] {
        display: grid;
        place-items: center;
        width: 32px;
        height: 32px;
        padding: 0;
        border: 0;
        border-radius: 9999px;
        background: transparent;
        color: var(--demo-fg-muted);
        font-size: 18px;
        font-weight: 400;
        line-height: 1;
      }
      .snap-demo [data-part='close-button']:hover {
        background: var(--demo-muted);
        color: var(--demo-fg);
      }
      .snap-demo [data-part='footer'] {
        display: none;
      }
      .snap-demo ul {
        flex: 1;
        min-height: 0;
        margin: 0;
        padding: 0 8px 24px;
        overflow-y: auto;
        overscroll-behavior: contain;
        list-style: none;
      }
      .snap-demo li {
        padding: 12px;
        border-top: 1px solid var(--demo-line);
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg);
      }
    </style>
    <div class="snap-demo">
      ${renderSheetPair(
        args,
        html`
          <button slot="trigger">Nearby places</button>
          <ul>
            ${SNAP_ITEMS.map((item) => html`<li>${item}</li>`)}
          </ul>
        `,
      )}
    </div>
  `,
  play: inTestRunner(snapSheetPlay),
};

const PINS = ['Harbour Café', 'Old Mill Bakery', 'Riverside Deli'];

/** Pins behind the sheet stay clickable: the page behind a non-modal sheet is live. */
const pickPin = (e: Event) => {
  const pin = (e.target as HTMLElement).closest<HTMLElement>('[data-pin]');
  const map = pin?.closest<HTMLElement>('[data-map]');
  if (!pin || !map) return;
  map.querySelectorAll('[data-pin]').forEach((p) => p.removeAttribute('aria-pressed'));
  pin.setAttribute('aria-pressed', 'true');
  const out = map.querySelector('[data-picked]');
  if (out) out.textContent = pin.dataset.pin ?? '';
};

/**
 * Shared by both twins: the results panel rises from the bottom of the map (which clips it), only
 * with motion allowed. There is no backdrop to fade: the map stays live.
 */
const NON_MODAL_MOTION = html`
  <style>
    @keyframes et-results-sheet-in {
      from {
        transform: translateY(100%);
      }
      to {
        transform: translateY(0);
      }
    }
    @keyframes et-results-sheet-out {
      from {
        transform: translateY(0);
      }
      to {
        transform: translateY(100%);
      }
    }
    @media (prefers-reduced-motion: no-preference) {
      :is(.tw-nonmodal, .nonmodal-demo) [data-part='panel'][data-state='open'] {
        animation: et-results-sheet-in 280ms cubic-bezier(0.32, 0, 0.15, 1) both;
      }
      :is(.tw-nonmodal, .nonmodal-demo) [data-part='panel'][data-state='closing'] {
        animation: et-results-sheet-out 240ms cubic-bezier(0.32, 0, 0.15, 1) both;
      }
    }
  </style>
`;

const nonModalPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  await userEvent.click(canvas.getByRole('button', { name: 'Show results' }));
  const panel = canvasElement.querySelector<HTMLElement>('[data-part="panel"]')!;
  await waitFor(() => expect(panel).toBeVisible());
  await expect(panel).not.toHaveAttribute('aria-modal');
  // The map behind is still usable while the sheet is open.
  await userEvent.click(canvas.getByRole('button', { name: 'Old Mill Bakery' }));
  await expect(canvasElement.querySelector('[data-picked]')).toHaveTextContent('Old Mill Bakery');
  await expect(panel).toBeVisible();
  await userEvent.click(canvas.getByRole('button', { name: 'Close sheet' }));
  await waitFor(() => expect(panel).not.toBeVisible());
};

export const TailwindNonModal: Story = {
  name: 'Tailwind — Non-modal results sheet',
  parameters: { tailwind: true },
  args: {
    heading: 'Results',
    side: 'bottom',
    modal: false,
    overlayClass: 'absolute inset-x-0 bottom-0 z-10',
    panelClass:
      'flex max-h-56 flex-col rounded-t-xl border border-b-0 border-line bg-surface text-fg shadow-up',
    headerClass: 'flex items-center justify-between px-5 pt-4 pb-2',
    titleClass: 'text-base font-semibold text-fg',
    closeButtonClass:
      'grid h-8 w-8 place-items-center rounded-md text-lg leading-none text-fg-muted hover:bg-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
  },
  render: (args) => html`
    ${NON_MODAL_MOTION}
    <div
      data-map
      class="tw-nonmodal relative h-[360px] overflow-clip rounded-xl border border-line bg-[linear-gradient(135deg,var(--demo-success-soft),var(--demo-info-soft))]"
      @click=${pickPin}
    >
      <p class="m-3 inline-block rounded-sm bg-surface px-2 py-1 text-sm text-fg">
        Selected: <strong data-picked>none</strong>
      </p>
      ${PINS.map(
        (name, i) => html`
          <button
            type="button"
            data-pin=${name}
            class="absolute -translate-x-1/2 rounded-full border border-success bg-surface px-3 py-1 text-xs font-medium whitespace-nowrap text-success-fg shadow-sm aria-pressed:bg-success aria-pressed:text-on-success focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            style="left: ${20 + i * 30}%; top: ${22 + (i % 2) * 18}%"
          >
            ${name}
          </button>
        `,
      )}
      ${renderSheetPair(
        args,
        html`
          <button
            slot="trigger"
            class="absolute end-3 top-3 inline-flex h-8 items-center justify-center rounded-md bg-accent px-2.5 text-[13px] leading-5 font-medium text-on-accent hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Show results
          </button>
          <ul class="m-0 list-none overflow-auto px-5 pb-4 text-sm text-fg-muted">
            ${PINS.map((name) => html`<li class="border-b border-line py-2">${name}</li>`)}
          </ul>
        `,
      )}
    </div>
  `,
  play: inTestRunner(nonModalPlay),
};

export const CSSNonModal: Story = {
  name: 'CSS — Non-modal results sheet',
  parameters: { tailwind: false },
  args: { heading: 'Results', side: 'bottom', modal: false },
  render: (args) => html`
    ${NON_MODAL_MOTION}
    <style>
      /* clip, not hidden: a hidden box still scrolls, and focus moving into the rising panel
         would scroll the whole map up instead of letting the panel slide. */
      .nonmodal-demo {
        box-sizing: border-box;
        position: relative;
        height: 360px;
        overflow: clip;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-xl);
        background: linear-gradient(135deg, var(--demo-success-soft), var(--demo-info-soft));
      }
      .nonmodal-demo .picked {
        display: inline-block;
        margin: 12px;
        padding: 4px 8px;
        border-radius: var(--demo-radius-sm);
        background: var(--demo-surface);
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg);
      }
      .nonmodal-demo button {
        margin: 0;
        font: inherit;
        cursor: pointer;
      }
      .nonmodal-demo button:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .nonmodal-demo [data-pin] {
        position: absolute;
        transform: translateX(-50%);
        padding: 4px 12px;
        border: 1px solid var(--demo-success);
        border-radius: 9999px;
        background: var(--demo-surface);
        color: var(--demo-success-fg);
        box-shadow: var(--demo-shadow-sm);
        font-size: 12px;
        font-weight: 500;
        line-height: 16px;
        white-space: nowrap;
      }
      /* Colour only: a bolder label would widen the pin. */
      .nonmodal-demo [data-pin][aria-pressed='true'] {
        background: var(--demo-success);
        color: var(--demo-on-success);
      }
      .nonmodal-demo .show-btn {
        box-sizing: border-box;
        position: absolute;
        top: 12px;
        inset-inline-end: 12px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        height: 32px;
        padding: 0 10px;
        border: 0;
        border-radius: var(--demo-radius);
        background: var(--demo-accent);
        color: var(--demo-on-accent);
        font-size: 13px;
        font-weight: 500;
        line-height: 20px;
      }
      .nonmodal-demo .show-btn:hover {
        background: var(--demo-accent-hover);
      }
      /* No backdrop: the overlay only positions the panel at the bottom of the map. */
      .nonmodal-demo [data-part='overlay'] {
        position: absolute;
        inset: auto 0 0 0;
        z-index: 10;
      }
      .nonmodal-demo [data-part='overlay'][hidden] {
        display: none;
      }
      .nonmodal-demo [data-part='panel'] {
        box-sizing: border-box;
        display: flex;
        flex-direction: column;
        max-height: 14rem;
        border: 1px solid var(--demo-line);
        border-bottom: 0;
        border-radius: var(--demo-radius-xl) var(--demo-radius-xl) 0 0;
        background: var(--demo-surface);
        color: var(--demo-fg);
        box-shadow: var(--demo-shadow-up);
      }
      .nonmodal-demo [data-part='header'] {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 16px 20px 8px;
      }
      .nonmodal-demo [data-part='title'] {
        margin: 0;
        font-size: 16px;
        line-height: 24px;
        font-weight: 600;
        color: var(--demo-fg);
      }
      .nonmodal-demo [data-part='close-button'] {
        display: grid;
        place-items: center;
        width: 32px;
        height: 32px;
        padding: 0;
        border: 0;
        border-radius: var(--demo-radius);
        background: transparent;
        color: var(--demo-fg-muted);
        font-size: 18px;
        line-height: 1;
      }
      .nonmodal-demo [data-part='close-button']:hover {
        background: var(--demo-muted);
        color: var(--demo-fg);
      }
      .nonmodal-demo [data-part='close-button'] svg {
        width: 16px;
        height: 16px;
      }
      .nonmodal-demo .results {
        margin: 0;
        padding: 0 20px 16px;
        overflow: auto;
        list-style: none;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg-muted);
      }
      .nonmodal-demo .results li {
        padding: 8px 0;
        border-bottom: 1px solid var(--demo-line);
      }
    </style>
    <div data-map class="nonmodal-demo" @click=${pickPin}>
      <p class="picked">Selected: <strong data-picked>none</strong></p>
      ${PINS.map(
        (name, i) => html`
          <button
            type="button"
            data-pin=${name}
            style="left: ${20 + i * 30}%; top: ${22 + (i % 2) * 18}%"
          >
            ${name}
          </button>
        `,
      )}
      ${renderSheetPair(
        args,
        html`
          <button slot="trigger" class="show-btn">Show results</button>
          <ul class="results">
            ${PINS.map((name) => html`<li>${name}</li>`)}
          </ul>
        `,
      )}
    </div>
  `,
  play: inTestRunner(nonModalPlay),
};
