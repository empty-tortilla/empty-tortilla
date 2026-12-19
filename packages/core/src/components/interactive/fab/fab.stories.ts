import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner, themeColor } from '../../../story-utils';

const meta: Meta = {
  title: 'Interactive/Fab',
  component: 'empty-tortilla-fab',
  tags: ['autodocs'],
  args: {
    disabled: false,
    offset: 24,
    position: 'bottom-end',
    onEmptyTortillaFabClick: fn(),
  },
  argTypes: {
    label: { control: 'text' },
    position: {
      control: 'select',
      options: ['bottom-end', 'bottom-start', 'top-end', 'top-start'],
    },
    offset: { control: 'text' },
    revealAfter: { control: 'number' },
    scrollAction: { control: 'inline-radio', options: ['top', 'bottom'] },
    scrollTarget: { control: 'text' },
    disabled: { control: 'boolean' },
    ariaLabel: { control: 'text' },
    outerClass: { control: 'text' },
    labelClass: { control: 'text' },
    startIconClass: { control: 'text' },
    endIconClass: { control: 'text' },
  },
  parameters: {
    // `position: fixed` pins to the story iframe's own viewport — a full-height
    // canvas keeps it from being clipped by a short docs-page iframe.
    layout: 'fullscreen',
  },
};

export default meta;
type Story = StoryObj;

const FAB_ROOT_CLASS =
  'w-14 h-14 rounded-full bg-accent text-on-accent shadow-lg flex items-center justify-center text-2xl leading-none cursor-pointer hover:bg-accent-hover motion-safe:transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-50 disabled:cursor-not-allowed';

/**
 * Every story below sits inside this mock screen rather than on a blank canvas.
 * A FAB is `position: fixed`, so with nothing around it the story is an empty page
 * with one button stuck in the browser's corner — which says nothing about how the
 * component behaves. The wrapper also carries `transform: translateZ(0)`: a
 * transformed ancestor becomes the containing block for `position: fixed`, which is
 * exactly how you scope a FAB to a panel instead of the whole viewport. That is the
 * one thing worth knowing about placing this component, so it is the demo.
 */
const SCREEN_CSS = html`
  <style>
    .fab-screen {
      position: relative;
      /* Traps the fixed FAB inside this box instead of the viewport. */
      transform: translateZ(0);
      inline-size: 22rem;
      max-inline-size: 100%;
      block-size: 26rem;
      overflow-y: auto;
      box-sizing: border-box;
      border: 1px solid var(--demo-line);
      border-radius: var(--demo-radius-xl);
      background: var(--demo-surface);
      font-family: ui-sans-serif, system-ui, sans-serif;
      line-height: 1.5;
    }
    /* Room under the last row, so it can scroll clear of the button. */
    .fab-screen:not(.fab-screen--feed) {
      padding-block-end: 80px;
    }
    .fab-screen h3 {
      margin: 0;
      padding: 16px 16px 8px;
      font-size: 15px;
      font-weight: 600;
      color: var(--demo-fg);
    }
    .fab-row {
      display: grid;
      grid-template-columns: 32px 1fr;
      gap: 12px;
      align-items: start;
      padding: 12px 16px;
      border-block-start: 1px solid var(--demo-line);
    }
    .fab-avatar {
      inline-size: 32px;
      block-size: 32px;
      border-radius: 999px;
      background: var(--demo-muted);
    }
    .fab-row b {
      display: block;
      font-size: 13px;
      font-weight: 600;
      color: var(--demo-fg);
    }
    .fab-row span {
      display: block;
      font-size: 13px;
      line-height: 1.5;
      color: var(--demo-fg-muted);
    }
  </style>
`;

const MESSAGES: [string, string][] = [
  ['Priya Raman', 'Rescheduled the review to Thursday morning.'],
  ['Deploy bot', 'staging is up to date with main.'],
  ['Théo Marchand', 'Left notes on the pricing page copy.'],
  ['Ana Ruiz', 'Can you take a look at the export bug?'],
  ['Sam Okonkwo', 'Sent over the revised contract.'],
];

/** The content a FAB floats above — the point is that it stays put while this scrolls. */
const screen = (fab: unknown) => html`
  ${SCREEN_CSS}
  <div class="fab-screen">
    <h3>Inbox</h3>
    ${MESSAGES.map(
      ([who, what]) => html`
        <div class="fab-row">
          <div class="fab-avatar" aria-hidden="true"></div>
          <div><b>${who}</b><span>${what}</span></div>
        </div>
      `,
    )}
    ${fab}
  </div>
`;

/** Every prop bound through args so any story's Controls panel works. */
const renderFab = (args: Record<string, any>) => html`
  <empty-tortilla-fab
    .label=${args.label}
    .position=${args.position}
    .offset=${args.offset}
    .revealAfter=${args.revealAfter}
    .scrollAction=${args.scrollAction}
    .scrollTarget=${args.scrollTarget}
    ?disabled=${Boolean(args.disabled)}
    .ariaLabel=${args.ariaLabel ?? 'Compose'}
    .outerClass=${args.outerClass}
    .labelClass=${args.labelClass}
    .startIconClass=${args.startIconClass}
    .endIconClass=${args.endIconClass}
    @emptyTortillaFabClick="${args.onEmptyTortillaFabClick}"
  >
    +
  </empty-tortilla-fab>
`;

/**
 * Bare by design: the browser's own `<button>` with a "+" in it, pinned to the bottom-end
 * corner. The one exception is the wrapper's layout: a FAB is `position: fixed`, and the
 * wrapper's transform and height make it the containing block, so on a docs page the button
 * stays inside its story instead of floating over the page. The round accent button is in
 * the styled pairs.
 */
export const Default: Story = {
  render: (args) => html`
    <!-- default-unstyled-exception: the transform makes this box the fixed FAB's containing block, so it stays in its story on a docs page -->
    <div style="transform: translateZ(0); block-size: 12rem">${renderFab(args)}</div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('button', { name: 'Compose' })).toBeInTheDocument();
  }),
};

export const Positions: Story = {
  args: { outerClass: FAB_ROOT_CLASS },
  name: 'All corners',
  parameters: { tailwind: true },
  // Gallery story: 4 distinct corners at once — the whole point is comparing
  // them side by side, so it can't collapse to one args-driven instance (same
  // reasoning as tooltip/popover's own AllPlacements galleries).
  argTypes: {
    position: { control: false, description: 'Driven by this story itself (one of each).' },
    ariaLabel: { control: false, description: 'Driven by this story itself (names the corner).' },
  },
  render: (args) =>
    screen(html`
      ${(['top-start', 'top-end', 'bottom-start', 'bottom-end'] as const).map(
        (position) => html`
          <empty-tortilla-fab
            aria-label="${position}"
            position="${position}"
            .offset=${args.offset}
            .revealAfter=${args.revealAfter}
            .scrollAction=${args.scrollAction}
            .scrollTarget=${args.scrollTarget}
            ?disabled=${Boolean(args.disabled)}
            .outerClass=${args.outerClass ?? FAB_ROOT_CLASS}
            @emptyTortillaFabClick="${args.onEmptyTortillaFabClick}"
            .label=${args.label}
            .labelClass=${args.labelClass}
            .startIconClass=${args.startIconClass}
            .endIconClass=${args.endIconClass}
          >
            +
          </empty-tortilla-fab>
        `,
      )}
    `),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    for (const position of ['top-start', 'top-end', 'bottom-start', 'bottom-end']) {
      expect(canvas.getByRole('button', { name: position })).toBeInTheDocument();
    }
  }),
};

export const Disabled: Story = {
  parameters: { tailwind: true },
  args: { outerClass: FAB_ROOT_CLASS, disabled: true },
  render: (args) => screen(renderFab(args)),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('button', { name: 'Compose' })).toBeDisabled();
  }),
};

// ── With icon ────────────────────────────────────────────────────────────

export const WithIcon: Story = {
  args: { outerClass: FAB_ROOT_CLASS },
  name: 'With icon',
  parameters: { tailwind: true },
  render: (args) =>
    screen(html`
      <empty-tortilla-fab
        .position=${args.position}
        .offset=${args.offset}
        .revealAfter=${args.revealAfter}
        .scrollAction=${args.scrollAction}
        .scrollTarget=${args.scrollTarget}
        ?disabled=${Boolean(args.disabled)}
        .ariaLabel=${args.ariaLabel ?? 'Compose'}
        .outerClass=${args.outerClass ?? FAB_ROOT_CLASS}
        @emptyTortillaFabClick="${args.onEmptyTortillaFabClick}"
        .label=${args.label}
        .labelClass=${args.labelClass}
        .startIconClass=${args.startIconClass}
        .endIconClass=${args.endIconClass}
      >
        <empty-tortilla-icon icon="lucide:plus" size="24px"></empty-tortilla-icon>
      </empty-tortilla-fab>
    `),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('button', { name: 'Compose' })).toBeInTheDocument();
  }),
};

// ── Tailwind styled ────────────────────────────────────────────────────────

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: { ariaLabel: 'Compose', outerClass: FAB_ROOT_CLASS },
  render: (args) => screen(renderFab(args)),
  play: inTestRunner(async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await canvas.getByRole('button', { name: 'Compose' }).click();
    expect(args.onEmptyTortillaFabClick).toHaveBeenCalledOnce();
  }),
};

// ── CSS styled ─────────────────────────────────────────────────────────────

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  // No Tailwind at all: these rules are the whole design.
  parameters: { tailwind: false },
  args: { ariaLabel: 'Compose', outerClass: 'fab-button' },
  render: (args) => html`
    <style>
      /* outerClass is forwarded to the composed button, so the class lands on the
         button itself. The previous selector looked for the fab's name attribute on
         a descendant, where it never appears — the fab sets it on its own host. */
      .fab-screen .fab-button {
        display: flex;
        align-items: center;
        justify-content: center;
        box-sizing: border-box;
        inline-size: 56px;
        block-size: 56px;
        margin: 0;
        padding: 0;
        border: none;
        border-radius: 999px;
        background: var(--demo-accent);
        color: var(--demo-on-accent);
        font: inherit;
        font-size: 24px;
        line-height: 1;
        cursor: pointer;
        box-shadow: var(--demo-shadow-lg);
      }
      @media (prefers-reduced-motion: no-preference) {
        .fab-screen .fab-button {
          transition: background-color 150ms ease;
        }
      }
      .fab-screen .fab-button:hover:not(:disabled) {
        background: var(--demo-accent-hover);
      }
      .fab-screen .fab-button:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .fab-screen .fab-button:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
    </style>
    ${screen(renderFab(args))}
  `,
  play: inTestRunner(async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const fab = canvas.getByRole('button', { name: 'Compose' });
    expect(getComputedStyle(fab).backgroundColor).toBe(themeColor('--demo-accent'));
    // The fab puts `position: fixed` on the composed button's host element, not on
    // the <button> itself — so that is where to read it.
    const positioned = canvasElement.querySelector<HTMLElement>(
      'empty-tortilla-fab empty-tortilla-button',
    )!;
    expect(getComputedStyle(positioned).position).toBe('fixed');
    // …and it resolves against the demo screen, not the viewport: the transformed
    // ancestor is the containing block.
    const screenBox = canvasElement.querySelector('.fab-screen')!.getBoundingClientRect();
    const fabBox = fab.getBoundingClientRect();
    expect(fabBox.right).toBeLessThanOrEqual(screenBox.right + 1);
    expect(fabBox.bottom).toBeLessThanOrEqual(screenBox.bottom + 1);

    await userEvent.click(fab);
    expect(args.onEmptyTortillaFabClick).toHaveBeenCalledOnce();
  }),
};

// ── Scroll to top ──────────────────────────────────────────────────────────

/**
 * A "back to top" button is this component with two more props, not a component of its own:
 * `revealAfter` hides it until the box has scrolled 300px, and `scrollAction` scrolls the box
 * back up on click. The box stands in for the page (`scrollTarget` names it); leave
 * `scrollTarget` empty in your own app to watch the viewport. A transformed frame around the
 * box pins the button to the box's corner instead of the whole canvas.
 */
export const ScrollToTop: Story = {
  name: 'Scroll to top',
  parameters: { tailwind: true },
  args: {
    outerClass: FAB_ROOT_CLASS,
    ariaLabel: 'Back to top',
    revealAfter: 300,
    scrollAction: 'top',
    scrollTarget: '#scroll-to-top-box',
  },
  render: (args) => html`
    <style>
      .scroll-to-top-frame {
        position: relative;
        /* A transformed ancestor is the containing block for the fixed FAB: it pins here. */
        transform: translateZ(0);
        box-sizing: border-box;
        inline-size: 22rem;
        max-inline-size: calc(100% - 32px);
        block-size: 240px;
        margin: 16px;
      }
      #scroll-to-top-box {
        box-sizing: border-box;
        block-size: 100%;
        overflow: auto;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
      }
    </style>
    <div class="scroll-to-top-frame">
      <div id="scroll-to-top-box">
        <div style="height: 2000px; padding: 12px; font-family: system-ui, sans-serif">
          <p>Scroll this box down past 300px and the button appears.</p>
        </div>
      </div>
      <empty-tortilla-fab
        .label=${args.label}
        .position=${args.position ?? 'bottom-end'}
        .offset=${args.offset}
        .revealAfter=${args.revealAfter ?? 300}
        .scrollAction=${args.scrollAction ?? 'top'}
        .scrollTarget=${args.scrollTarget ?? '#scroll-to-top-box'}
        ?disabled=${Boolean(args.disabled)}
        .ariaLabel=${args.ariaLabel ?? 'Back to top'}
        .outerClass=${args.outerClass ?? FAB_ROOT_CLASS}
        .labelClass=${args.labelClass}
        .startIconClass=${args.startIconClass}
        .endIconClass=${args.endIconClass}
        @emptyTortillaFabClick="${args.onEmptyTortillaFabClick}"
      >
        ↑
      </empty-tortilla-fab>
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const fab = canvasElement.querySelector('empty-tortilla-fab')!;
    expect(fab).toHaveAttribute('hidden');
    const scroller = canvasElement.querySelector('#scroll-to-top-box')!;
    scroller.scrollTop = 800;
    scroller.dispatchEvent(new Event('scroll'));
    await waitFor(() => expect(fab).not.toHaveAttribute('hidden'));
    expect(fab).toHaveAttribute('data-state', 'visible');
    // Pinned to the box's corner, not the canvas's.
    const box = scroller.getBoundingClientRect();
    const button = fab.querySelector('button')!.getBoundingClientRect();
    expect(button.right).toBeLessThanOrEqual(box.right + 1);
    expect(button.bottom).toBeLessThanOrEqual(box.bottom + 1);
    await userEvent.click(fab.querySelector('button')!);
    await waitFor(() => expect(scroller.scrollTop).toBe(0));
  }),
};

// ── Speed dial: fab + dropdown-menu ────────────────────────────────────────
// Not a component of its own: a speed dial is this FAB as the trigger of an
// `empty-tortilla-dropdown-menu`. The FAB's button is `position: fixed`, so its host has no box
// in flow; the menu anchors to the button itself through the dropdown's `anchor`.

/** Each action with its icon in the menu item's `icon` slot (`[data-part="icon"]` wraps it). */
const DIAL_ACTIONS = html`
  <empty-tortilla-menu-item value="message">
    <empty-tortilla-icon slot="icon" icon="lucide:mail" size="18"></empty-tortilla-icon>
    New message
  </empty-tortilla-menu-item>
  <empty-tortilla-menu-item value="event">
    <empty-tortilla-icon slot="icon" icon="lucide:calendar-plus" size="18"></empty-tortilla-icon>
    New event
  </empty-tortilla-menu-item>
  <empty-tortilla-menu-item value="upload">
    <empty-tortilla-icon slot="icon" icon="lucide:upload" size="18"></empty-tortilla-icon>
    Upload a file
  </empty-tortilla-menu-item>
`;

/** What each action says once chosen, in a toast from the screen's own provider. */
const DIAL_DONE: Record<string, string> = {
  message: 'New message started',
  event: 'New event created',
  upload: 'Choose a file to upload',
};

const toastSelection = (e: CustomEvent<{ value: string }>) => {
  const provider = (e.currentTarget as HTMLElement)
    .closest('[data-dial]')
    ?.querySelector<
      HTMLElement & { add(o: object): Promise<string> }
    >('empty-tortilla-toast-provider');
  void provider?.add({ heading: DIAL_DONE[e.detail.value], variant: 'success', duration: 3000 });
};

const renderDial = (
  args: Record<string, any>,
  cls: { panel?: string; menu?: string; item?: string; toasts?: string } = {},
) => html`
  <empty-tortilla-toast-provider
    placement="top-end"
    region-label="Notifications"
    .outerClass=${cls.toasts}
  ></empty-tortilla-toast-provider>
  <empty-tortilla-dropdown-menu
    anchor="#dial-fab button"
    placement="top-end"
    strategy="fixed"
    menu-label="Create"
    .panelClass=${cls.panel}
    .menuClass=${cls.menu}
    .itemClass=${cls.item}
    @emptyTortillaDropdownMenuSelect=${(e: CustomEvent<{ value: string }>) => {
      toastSelection(e);
      args.onEmptyTortillaDropdownMenuSelect(e);
    }}
  >
    <empty-tortilla-fab
      id="dial-fab"
      slot="trigger"
      .label=${args.label}
      .position=${args.position}
      .offset=${args.offset}
      .revealAfter=${args.revealAfter}
      .scrollAction=${args.scrollAction}
      .scrollTarget=${args.scrollTarget}
      ?disabled=${Boolean(args.disabled)}
      .ariaLabel=${args.ariaLabel ?? 'Create'}
      .outerClass=${args.outerClass ?? FAB_ROOT_CLASS}
      .labelClass=${args.labelClass}
      .startIconClass=${args.startIconClass}
      .endIconClass=${args.endIconClass}
      @emptyTortillaFabClick="${args.onEmptyTortillaFabClick}"
    >
      +
    </empty-tortilla-fab>
    ${DIAL_ACTIONS}
  </empty-tortilla-dropdown-menu>
`;

const dialPlay = async ({ canvasElement, args }: { canvasElement: HTMLElement; args: any }) => {
  const canvas = within(canvasElement);
  const fab = canvas.getByRole('button', { name: 'Create' });
  await userEvent.click(fab);
  await waitFor(() => expect(canvas.getByRole('menuitem', { name: 'New event' })).toBeVisible());
  // Each action carries its icon (the glyph itself loads on its own); the name stays the text.
  expect(
    canvas
      .getByRole('menuitem', { name: 'New event' })
      .querySelector('[data-part="icon"] empty-tortilla-icon'),
  ).toHaveAttribute('icon', 'lucide:calendar-plus');
  // The menu floats from the FAB's button, not from its empty host — once the popover has
  // positioned it (its placement runs after the panel shows).
  await waitFor(() =>
    expect(canvas.getByRole('menu').getBoundingClientRect().bottom).toBeLessThanOrEqual(
      fab.getBoundingClientRect().top + 1,
    ),
  );
  await userEvent.click(canvas.getByRole('menuitem', { name: 'New event' }));
  expect(args.onEmptyTortillaDropdownMenuSelect).toHaveBeenCalledOnce();
  expect(args.onEmptyTortillaDropdownMenuSelect.mock.calls[0][0].detail.value).toBe('event');
  await waitFor(() => expect(canvas.queryByRole('menuitem', { name: 'New event' })).toBeNull());
  // The choice is confirmed by a toast from the screen's provider.
  await waitFor(() => expect(canvas.getByText('New event created')).toBeVisible());
};

export const TailwindSpeedDial: Story = {
  name: 'Tailwind — Speed dial',
  parameters: { tailwind: true },
  args: {
    ariaLabel: 'Create',
    outerClass: FAB_ROOT_CLASS,
    onEmptyTortillaDropdownMenuSelect: fn(),
  },
  render: (args) =>
    screen(html`
      <style>
        @keyframes dial-toast-in {
          from {
            opacity: 0;
            transform: translateY(-8px);
          }
        }
        @keyframes dial-toast-out {
          to {
            opacity: 0;
            transform: translateY(-8px);
          }
        }
        /* A toast added by the provider has nothing in its icon slot: draw the check here. */
        [data-dial] [data-empty-tortilla-component-name='alert'] [data-part='icon']::before {
          content: '';
          width: 16px;
          height: 16px;
          background: currentColor;
          mask: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'><path d='M20 6 9 17l-5-5'/></svg>")
            center / contain no-repeat;
        }
      </style>
      <div data-dial>
        ${renderDial(args, {
          toasts:
            'pointer-events-none fixed end-4 top-4 z-30 flex w-80 max-w-[calc(100%-2rem)] flex-col gap-2 [&_[data-empty-tortilla-component-name=toast]]:pointer-events-auto [&_[data-empty-tortilla-component-name=toast]]:overflow-hidden [&_[data-empty-tortilla-component-name=toast]]:rounded-lg [&_[data-empty-tortilla-component-name=toast]]:border [&_[data-empty-tortilla-component-name=toast]]:border-success [&_[data-empty-tortilla-component-name=toast]]:bg-success-soft [&_[data-empty-tortilla-component-name=toast]]:text-fg [&_[data-empty-tortilla-component-name=toast]]:shadow-lg motion-safe:[&_[data-empty-tortilla-component-name=toast][data-state=entering]]:animate-[dial-toast-in_220ms_ease-out_both] motion-safe:[&_[data-empty-tortilla-component-name=toast][data-state=leaving]]:animate-[dial-toast-out_180ms_ease-in_both] [&_[data-empty-tortilla-component-name=alert]]:flex [&_[data-empty-tortilla-component-name=alert]]:items-center [&_[data-empty-tortilla-component-name=alert]]:gap-3 [&_[data-empty-tortilla-component-name=alert]]:px-3 [&_[data-empty-tortilla-component-name=alert]]:py-2.5 [&_[data-part=icon]]:grid [&_[data-part=icon]]:h-8 [&_[data-part=icon]]:w-8 [&_[data-part=icon]]:shrink-0 [&_[data-part=icon]]:place-items-center [&_[data-part=icon]]:rounded-full [&_[data-part=icon]]:bg-success [&_[data-part=icon]]:text-on-success [&_[data-part=title]]:flex-1 [&_[data-part=title]]:text-sm [&_[data-part=title]]:font-medium [&_[data-part=title]]:text-fg [&_[data-part=description]:empty]:hidden [&_[data-part=actions]:empty]:hidden [&_[data-part=close-button]]:grid [&_[data-part=close-button]]:h-7 [&_[data-part=close-button]]:w-7 [&_[data-part=close-button]]:shrink-0 [&_[data-part=close-button]]:cursor-pointer [&_[data-part=close-button]]:place-items-center [&_[data-part=close-button]]:rounded-md [&_[data-part=close-button]]:text-fg-muted [&_[data-part=close-button]]:hover:bg-muted [&_[data-part=close-button]]:hover:text-fg [&_[data-part=close-button]]:focus-visible:outline-2 [&_[data-part=close-button]]:focus-visible:outline-offset-2 [&_[data-part=close-button]]:focus-visible:outline-ring [&_[data-part=progress-bar]]:h-0.5 [&_[data-part=progress-bar]]:bg-success',
          panel: 'z-20 rounded-lg border border-line bg-surface p-1 shadow-md',
          menu: 'flex min-w-44 flex-col gap-0.5',
          item: 'flex cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-start text-sm text-fg hover:bg-muted focus-visible:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring [&_[data-part=icon]]:flex [&_[data-part=icon]>*]:flex [&_[data-part=icon]]:text-fg-subtle [&:focus-visible_[data-part=icon]]:text-accent-fg [&_[data-part=shortcut]:empty]:hidden',
        })}
      </div>
    `),
  play: inTestRunner(async (ctx) => {
    await dialPlay(ctx);
    expect(ctx.canvasElement.querySelector('[data-part="panel"]')!.className).toContain(
      'rounded-lg',
    );
  }),
};

export const CSSSpeedDial: Story = {
  name: 'CSS — Speed dial',
  // No Tailwind at all: these rules are the whole design, ready to paste into your own
  // stylesheet.
  parameters: { tailwind: false },
  args: { ariaLabel: 'Create', outerClass: 'fab-button', onEmptyTortillaDropdownMenuSelect: fn() },
  render: (args) => html`
    <style>
      .fab-screen .fab-button {
        display: flex;
        align-items: center;
        justify-content: center;
        box-sizing: border-box;
        inline-size: 56px;
        block-size: 56px;
        margin: 0;
        padding: 0;
        border: none;
        border-radius: 999px;
        background: var(--demo-accent);
        color: var(--demo-on-accent);
        font: inherit;
        font-size: 24px;
        line-height: 1;
        cursor: pointer;
        box-shadow: var(--demo-shadow-lg);
      }
      @media (prefers-reduced-motion: no-preference) {
        .fab-screen .fab-button {
          transition: background-color 150ms ease;
        }
      }
      .fab-screen .fab-button:hover:not(:disabled) {
        background: var(--demo-accent-hover);
      }
      .fab-screen .fab-button:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .fab-screen .fab-button:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .dial-demo [data-part='panel'] {
        z-index: 20;
        box-sizing: border-box;
        padding: 4px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow);
        color: var(--demo-fg);
        font-family: ui-sans-serif, system-ui, sans-serif;
      }
      .dial-demo [role='menu'] {
        display: flex;
        flex-direction: column;
        gap: 2px;
        min-width: 176px;
        margin: 0;
        padding: 0;
        list-style: none;
      }
      .dial-demo [role='menuitem'] {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 8px 12px;
        border-radius: var(--demo-radius);
        font-size: 14px;
        line-height: 20px;
        text-align: start;
        color: var(--demo-fg);
        cursor: pointer;
      }
      .dial-demo [role='menuitem']:hover,
      .dial-demo [role='menuitem']:focus-visible {
        background: var(--demo-muted);
      }
      .dial-demo [role='menuitem']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      /* Flex boxes, so the glyph sits on the row's centre line rather than a baseline. */
      .dial-demo [role='menuitem'] [data-part='icon'],
      .dial-demo [role='menuitem'] [data-part='icon'] > * {
        display: flex;
      }
      .dial-demo [role='menuitem'] [data-part='icon'] {
        color: var(--demo-fg-subtle);
      }
      /* The shortcut wrapper is always rendered: empty, it takes no gap. */
      .dial-demo [role='menuitem'] [data-part='shortcut']:empty {
        display: none;
      }
      .dial-demo [role='menuitem']:focus-visible [data-part='icon'] {
        color: var(--demo-accent-fg);
      }
      /* The confirmation toasts, top end of the screen: one row (icon, text, dismiss)
         with a progress line, sliding in and fading out. */
      .dial-demo empty-tortilla-toast-provider > * {
        position: fixed;
        top: 16px;
        inset-inline-end: 16px;
        z-index: 30;
        display: flex;
        flex-direction: column;
        gap: 8px;
        width: 320px;
        max-width: calc(100% - 32px);
        pointer-events: none;
      }
      .dial-demo [data-empty-tortilla-component-name='toast'] {
        overflow: hidden;
        border: 1px solid var(--demo-success);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-success-soft);
        color: var(--demo-fg);
        box-shadow: var(--demo-shadow-lg);
        pointer-events: auto;
      }
      @media (prefers-reduced-motion: no-preference) {
        .dial-demo [data-empty-tortilla-component-name='toast'][data-state='entering'] {
          animation: dial-toast-in 220ms ease-out both;
        }
        .dial-demo [data-empty-tortilla-component-name='toast'][data-state='leaving'] {
          animation: dial-toast-out 180ms ease-in both;
        }
      }
      @keyframes dial-toast-in {
        from {
          opacity: 0;
          transform: translateY(-8px);
        }
      }
      @keyframes dial-toast-out {
        to {
          opacity: 0;
          transform: translateY(-8px);
        }
      }
      .dial-demo [data-empty-tortilla-component-name='alert'] {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 10px 12px;
      }
      .dial-demo [data-empty-tortilla-component-name='alert'] [data-part='icon'] {
        display: grid;
        flex-shrink: 0;
        place-items: center;
        width: 32px;
        height: 32px;
        border-radius: 999px;
        background: var(--demo-success);
        color: var(--demo-on-success);
      }
      /* A toast added by the provider has nothing in its icon slot: draw the check here. */
      .dial-demo [data-empty-tortilla-component-name='alert'] [data-part='icon']::before {
        content: '';
        width: 16px;
        height: 16px;
        background: currentColor;
        mask: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'><path d='M20 6 9 17l-5-5'/></svg>")
          center / contain no-repeat;
      }
      .dial-demo [data-empty-tortilla-component-name='alert'] [data-part='title'] {
        flex: 1;
        font-size: 14px;
        font-weight: 500;
        color: var(--demo-fg);
      }
      .dial-demo [data-empty-tortilla-component-name='alert'] [data-part='description']:empty,
      .dial-demo [data-empty-tortilla-component-name='alert'] [data-part='actions']:empty {
        display: none;
      }
      .dial-demo [data-empty-tortilla-component-name='alert'] [data-part='close-button'] {
        display: grid;
        flex-shrink: 0;
        place-items: center;
        width: 28px;
        height: 28px;
        margin: 0;
        padding: 0;
        border: 0;
        border-radius: var(--demo-radius);
        background: none;
        color: var(--demo-fg-muted);
        font: inherit;
        cursor: pointer;
      }
      .dial-demo [data-empty-tortilla-component-name='alert'] [data-part='close-button']:hover {
        background: var(--demo-muted);
        color: var(--demo-fg);
      }
      .dial-demo
        [data-empty-tortilla-component-name='alert']
        [data-part='close-button']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .dial-demo [data-empty-tortilla-component-name='toast'] [data-part='progress-bar'] {
        height: 2px;
        background: var(--demo-success);
      }
    </style>
    ${screen(html`<div class="dial-demo" data-dial>${renderDial(args)}</div>`)}
  `,
  play: inTestRunner(async (ctx) => {
    await dialPlay(ctx);
    expect(
      getComputedStyle(ctx.canvasElement.querySelector('[data-part="panel"]')!).borderRadius,
    ).toBe('8px');
  }),
};

// ── Extended FAB: icon and label ─────────────────────────────────────────────────────────────
// The full layout of the same button: a pill carrying a glyph and a visible label, for the one
// primary action of a screen that has room to name it. The visible text is the name, so the
// `ariaLabel` it is given repeats it.

type ExtendedClasses = { content?: string };

const renderExtended = (args: Record<string, any>, c: ExtendedClasses = {}) => html`
  <empty-tortilla-fab
    .label=${args.label}
    .position=${args.position}
    .offset=${args.offset}
    .revealAfter=${args.revealAfter}
    .scrollAction=${args.scrollAction}
    .scrollTarget=${args.scrollTarget}
    ?disabled=${Boolean(args.disabled)}
    .ariaLabel=${args.ariaLabel}
    .outerClass=${args.outerClass}
    .labelClass=${args.labelClass}
    .startIconClass=${args.startIconClass}
    .endIconClass=${args.endIconClass}
    @emptyTortillaFabClick="${args.onEmptyTortillaFabClick}"
  >
    <span class=${c.content ?? ''}>
      <empty-tortilla-icon icon="lucide:pencil" size="20px"></empty-tortilla-icon>
      Compose
    </span>
  </empty-tortilla-fab>
`;

const extendedPlay = async ({ canvasElement, args }: { canvasElement: HTMLElement; args: any }) => {
  const canvas = within(canvasElement);
  const fab = canvas.getByRole('button', { name: 'Compose' });
  expect(fab).toHaveTextContent('Compose');
  // Still pinned to the demo screen's corner, label and all.
  const screenBox = canvasElement.querySelector('.fab-screen')!.getBoundingClientRect();
  expect(fab.getBoundingClientRect().right).toBeLessThanOrEqual(screenBox.right + 1);
  await userEvent.click(fab);
  expect(args.onEmptyTortillaFabClick).toHaveBeenCalledOnce();
};

export const TailwindExtended: Story = {
  name: 'Tailwind — Extended',
  parameters: { tailwind: true },
  args: {
    ariaLabel: 'Compose',
    outerClass:
      'flex h-14 cursor-pointer items-center rounded-full bg-accent ps-4 pe-5 text-sm font-semibold text-on-accent shadow-lg hover:bg-accent-hover motion-safe:transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50 [&>[data-part]:empty]:hidden',
    // Flex boxes down to the glyph, so it and the label share the pill's centre line.
    labelClass: 'flex',
  },
  render: (args) => screen(renderExtended(args, { content: 'flex items-center gap-2 [&>*]:flex' })),
  play: inTestRunner(extendedPlay),
};

export const CSSExtended: Story = {
  name: 'CSS — Extended',
  // No Tailwind at all: these rules are the whole design.
  parameters: { tailwind: false },
  args: { ariaLabel: 'Compose', outerClass: 'fab-extended' },
  render: (args) => html`
    <style>
      .fab-screen .fab-extended {
        display: flex;
        align-items: center;
        box-sizing: border-box;
        block-size: 56px;
        margin: 0;
        padding-block: 0;
        padding-inline: 16px 20px;
        border: none;
        border-radius: 999px;
        background: var(--demo-accent);
        color: var(--demo-on-accent);
        font: inherit;
        font-size: 14px;
        font-weight: 600;
        line-height: 20px;
        cursor: pointer;
        box-shadow: var(--demo-shadow-lg);
      }
      @media (prefers-reduced-motion: no-preference) {
        .fab-screen .fab-extended {
          transition: background-color 150ms ease;
        }
      }
      .fab-screen .fab-extended:hover:not(:disabled) {
        background: var(--demo-accent-hover);
      }
      .fab-screen .fab-extended:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .fab-screen .fab-extended:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
      /* Flex boxes down to the glyph, so it and the label share the pill's centre line. */
      .fab-screen .fab-extended > [data-part]:empty {
        display: none;
      }
      .fab-screen .fab-extended [data-part='label'],
      .fab-screen .fab-extended-content > * {
        display: flex;
      }
      .fab-screen .fab-extended-content {
        display: flex;
        align-items: center;
        gap: 8px;
      }
    </style>
    ${screen(renderExtended(args, { content: 'fab-extended-content' }))}
  `,
  play: inTestRunner(extendedPlay),
};

// ── Scroll to top, styled ────────────────────────────────────────────────────────────────────
// The scroll-revealed variation inside the mock screen: a long feed scrolls under a fixed
// header, and once it has moved 160px a quieter, surface-coloured button appears in the corner
// and takes the feed back to its start. The screen itself does not scroll (it only pins the
// button); the feed does, and `scrollTarget` names it. Each story has its own feed id, so the
// two can share a docs page.

const FEED: [string, string][] = [
  ['Priya Raman', 'Rescheduled the review to Thursday morning.'],
  ['Deploy bot', 'staging is up to date with main.'],
  ['Théo Marchand', 'Left notes on the pricing page copy.'],
  ['Ana Ruiz', 'Can you take a look at the export bug?'],
  ['Sam Okonkwo', 'Sent over the revised contract.'],
  ['Lena Fischer', 'Shared the Q3 roadmap draft.'],
  ['Deploy bot', 'production deploy finished.'],
  ['Kofi Mensah', 'Booked the room for Friday.'],
  ['Mei Tanaka', 'Approved the new onboarding flow.'],
  ['Ravi Patel', 'Closed three stale tickets.'],
  ['Ines Duarte', 'Uploaded the brand assets.'],
  ['Deploy bot', 'nightly backup completed.'],
];

const FEED_CSS = html`
  <style>
    .fab-screen.fab-screen--feed {
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }
    .fab-feed {
      flex: 1;
      min-block-size: 0;
      overflow-y: auto;
      /* Room under the last row, so it can scroll clear of the button. */
      padding-block-end: 72px;
    }
    .fab-feed:focus-visible {
      outline: 2px solid var(--demo-ring);
      outline-offset: -2px;
    }
  </style>
`;

const feedScreen = (feedId: string, fab: unknown) => html`
  ${SCREEN_CSS}${FEED_CSS}
  <div class="fab-screen fab-screen--feed">
    <h3>Activity</h3>
    <div class="fab-feed" id=${feedId} tabindex="0" role="region" aria-label="Activity feed">
      ${FEED.map(
        ([who, what]) => html`
          <div class="fab-row">
            <div class="fab-avatar" aria-hidden="true"></div>
            <div><b>${who}</b><span>${what}</span></div>
          </div>
        `,
      )}
    </div>
    ${fab}
  </div>
`;

const renderScrollTop = (args: Record<string, any>) => html`
  <empty-tortilla-fab
    .label=${args.label}
    .position=${args.position}
    .offset=${args.offset}
    .revealAfter=${args.revealAfter}
    .scrollAction=${args.scrollAction}
    .scrollTarget=${args.scrollTarget}
    ?disabled=${Boolean(args.disabled)}
    .ariaLabel=${args.ariaLabel}
    .outerClass=${args.outerClass}
    .labelClass=${args.labelClass}
    .startIconClass=${args.startIconClass}
    .endIconClass=${args.endIconClass}
    @emptyTortillaFabClick="${args.onEmptyTortillaFabClick}"
  >
    <empty-tortilla-icon icon="lucide:arrow-up" size="20px"></empty-tortilla-icon>
  </empty-tortilla-fab>
`;

const scrollTopPlay = async ({
  canvasElement,
  args,
}: {
  canvasElement: HTMLElement;
  args: any;
}) => {
  const fab = canvasElement.querySelector('empty-tortilla-fab')!;
  expect(fab).toHaveAttribute('hidden');
  const feed = canvasElement.querySelector<HTMLElement>(args.scrollTarget)!;
  feed.scrollTop = 400;
  feed.dispatchEvent(new Event('scroll'));
  await waitFor(() => expect(fab).toHaveAttribute('data-state', 'visible'));
  await userEvent.click(within(canvasElement).getByRole('button', { name: 'Back to top' }));
  await waitFor(() => expect(feed.scrollTop).toBe(0));
  expect(args.onEmptyTortillaFabClick).toHaveBeenCalledOnce();
};

const SCROLL_TOP_ARGS = { ariaLabel: 'Back to top', revealAfter: 160, scrollAction: 'top' };

export const TailwindScrollToTop: Story = {
  name: 'Tailwind — Scroll to top',
  parameters: { tailwind: true },
  args: {
    ...SCROLL_TOP_ARGS,
    scrollTarget: '#activity-feed-tw',
    outerClass:
      'flex h-12 w-12 cursor-pointer items-center justify-center rounded-full border border-line-strong bg-surface text-fg shadow-md hover:bg-muted motion-safe:transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50',
  },
  render: (args) => feedScreen('activity-feed-tw', renderScrollTop(args)),
  play: inTestRunner(scrollTopPlay),
};

export const CSSScrollToTop: Story = {
  name: 'CSS — Scroll to top',
  // No Tailwind at all: these rules are the whole design.
  parameters: { tailwind: false },
  args: { ...SCROLL_TOP_ARGS, scrollTarget: '#activity-feed-css', outerClass: 'fab-to-top' },
  render: (args) => html`
    <style>
      .fab-screen .fab-to-top {
        display: flex;
        align-items: center;
        justify-content: center;
        box-sizing: border-box;
        inline-size: 48px;
        block-size: 48px;
        margin: 0;
        padding: 0;
        border: 1px solid var(--demo-line-strong);
        border-radius: 999px;
        background: var(--demo-surface);
        color: var(--demo-fg);
        font: inherit;
        line-height: 1;
        cursor: pointer;
        box-shadow: var(--demo-shadow);
      }
      @media (prefers-reduced-motion: no-preference) {
        .fab-screen .fab-to-top {
          transition: background-color 150ms ease;
        }
      }
      .fab-screen .fab-to-top:hover:not(:disabled) {
        background: var(--demo-muted);
      }
      .fab-screen .fab-to-top:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .fab-screen .fab-to-top:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
    </style>
    ${feedScreen('activity-feed-css', renderScrollTop(args))}
  `,
  play: inTestRunner(scrollTopPlay),
};
