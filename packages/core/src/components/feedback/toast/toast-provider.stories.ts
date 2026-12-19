import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, waitFor } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Feedback/ToastProvider',
  component: 'empty-tortilla-toast-provider',
  tags: ['autodocs'],
  args: {
    defaultDuration: 5000,
    live: 'polite',
    disableAnimations: false,
    maxVisible: 5,
    placement: 'bottom-right',
    regionLabel: 'Notifications',
    pauseOnInteraction: true,
    pauseOnWindowBlur: true,
    hotkey: 'F6',
    closeLabel: 'Dismiss',
  },
  argTypes: {
    live: { control: 'select', options: ['polite', 'assertive', 'off'] },
    placement: {
      control: 'select',
      options: [
        'top-left',
        'top-center',
        'top-right',
        'top-start',
        'top-end',
        'bottom-left',
        'bottom-center',
        'bottom-right',
        'bottom-start',
        'bottom-end',
      ],
    },
    // 0 means no limit.
    maxVisible: { control: { type: 'number', min: 0, max: 10 } },
    defaultDuration: { control: { type: 'number', min: 0, max: 10000, step: 500 } },
    outerClass: { control: 'text' },
    disableAnimations: { control: 'boolean' },
    // The following configure the toast instance created by the Default story's
    // "Show toast" button (passed to `provider.add({...})`), since individual
    // `empty-tortilla-toast` elements are always spawned imperatively, never
    // rendered statically. Limited to what `ToastOptions` (toast-provider.tsx)
    // actually accepts. The dismiss label and the per-toast class props are
    // provider props (below), forwarded to every toast it renders.
    variant: { control: 'select', options: ['info', 'success', 'warning', 'error'] },
    heading: { control: 'text' },
    description: { control: 'text' },
    duration: { control: { type: 'number', min: 0, max: 10000, step: 500 } },
    dismissible: { control: 'boolean' },
    regionLabel: { control: 'text' },
    pauseOnInteraction: { control: 'boolean' },
    pauseOnWindowBlur: { control: 'boolean' },
    hotkey: { control: 'text' },
    actionButtonClass: { control: 'text' },
    toastClass: { control: 'text' },
    iconClass: { control: 'text' },
    titleClass: { control: 'text' },
    descriptionClass: { control: 'text' },
    closeButtonClass: { control: 'text' },
    progressBarClass: { control: 'text' },
    closeLabel: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

/**
 * The little a toast queue cannot be seen without, for the unstyled stories below: the region
 * fixed in the corner its `placement` names, each toast a plain card, the enter and leave
 * states. Scoped to `.toast-plain` — the wrapper those stories share — so it styles nothing
 * else on a docs page. Every colour is a demo-theme token.
 */
const POSITIONED_STYLE = html`
  <style>
    /* Scoped by component name: each toast inside the region carries its own
       data-empty-tortilla-component-name, so a bare attribute selector here would position
       every individual toast too. */
    .toast-plain [data-empty-tortilla-component-name='toast-provider'] {
      position: fixed;
      z-index: 50;
      display: flex;
      flex-direction: column;
      gap: 8px;
      width: min(320px, calc(100vw - 32px));
    }
    .toast-plain [data-placement^='top'] {
      top: 16px;
    }
    .toast-plain [data-placement^='bottom'] {
      bottom: 16px;
    }
    .toast-plain [data-placement$='left'] {
      left: 16px;
    }
    .toast-plain [data-placement$='right'] {
      right: 16px;
    }
    .toast-plain [data-placement$='center'] {
      left: 50%;
      translate: -50% 0;
    }
    .toast-plain [data-empty-tortilla-component-name='toast'] {
      padding: 12px 16px;
      border: 1px solid var(--demo-line);
      border-radius: var(--demo-radius-lg);
      background: var(--demo-surface);
      box-shadow: var(--demo-shadow);
      font-size: 14px;
    }
    /* The variant, as a stripe on the leading edge; the wording says the rest. */
    .toast-plain [data-empty-tortilla-component-name='toast'][data-variant='info'] {
      border-inline-start: 4px solid var(--demo-info);
    }
    .toast-plain [data-empty-tortilla-component-name='toast'][data-variant='success'] {
      border-inline-start: 4px solid var(--demo-success);
    }
    .toast-plain [data-empty-tortilla-component-name='toast'][data-variant='warning'] {
      border-inline-start: 4px solid var(--demo-warning);
    }
    .toast-plain [data-empty-tortilla-component-name='toast'][data-variant='error'] {
      border-inline-start: 4px solid var(--demo-danger);
    }
    .toast-plain [data-empty-tortilla-component-name='toast'][data-state='entering'] {
      opacity: 0;
      translate: 0 8px;
    }
    .toast-plain [data-empty-tortilla-component-name='toast'][data-state='leaving'] {
      opacity: 0;
    }
    @media (prefers-reduced-motion: no-preference) {
      .toast-plain [data-empty-tortilla-component-name='toast']:not([data-no-animation]) {
        transition:
          opacity 0.2s,
          translate 0.2s;
      }
    }
    /* The composed alert lays its parts out flat: title and description stacked, the dismiss
       button in the corner. */
    .toast-plain [data-empty-tortilla-component-name='alert'] {
      display: grid;
      grid-template-columns: 1fr auto;
      column-gap: 12px;
      align-items: start;
    }
    .toast-plain [data-part='icon']:empty,
    .toast-plain [data-part='description']:empty,
    .toast-plain [data-part='actions']:empty {
      display: none;
    }
    .toast-plain [data-part='title'] {
      grid-column: 1;
      grid-row: 1;
      font-weight: 600;
    }
    .toast-plain [data-part='description'] {
      grid-column: 1;
      grid-row: 2;
      margin-top: 2px;
      font-size: 13px;
      color: var(--demo-fg-muted);
    }
    .toast-plain [data-part='close-button'] {
      grid-column: 2;
      grid-row: 1;
      min-width: 24px;
      min-height: 24px;
      padding: 0;
      border: none;
      background: none;
      color: var(--demo-fg-muted);
      font-size: 14px;
      line-height: 1;
      cursor: pointer;
    }
  </style>
`;

/** The trigger of the unstyled stories: a bare button with an edge, nothing else. */
const PLAIN_BUTTON =
  'padding:8px 16px;border-radius:6px;border:1px solid var(--demo-line-strong);cursor:pointer;';

// ── Default ────────────────────────────────────────────────────────────────

/**
 * Bare by design: the region is a plain block in the page flow and each toast a plain alert
 * inside it, so "Show toast" adds one after another under the button. `placement` only sets
 * `data-placement` here; pinning the region to a corner is the stylesheet's job (see the
 * stories below and the styled pair).
 */
export const Default: Story = {
  args: {
    placement: 'bottom-right',
    defaultDuration: 5000,
    variant: 'info',
    heading: 'Hello!',
    description: 'This is a default toast.',
    dismissible: true,
  },
  render: (args) => {
    const placement = args.placement ?? 'bottom-right';
    const defaultDuration = args.defaultDuration ?? 5000;
    return html`
      <div>
        <button
          type="button"
          @click="${async (e: Event) => {
            const provider = (e.target as HTMLElement)
              .closest('div')!
              .querySelector('empty-tortilla-toast-provider') as any;
            await provider.componentOnReady?.();
            provider.add({
              heading: args.heading ?? 'Hello!',
              description: args.description ?? 'This is a default toast.',
              variant: args.variant ?? 'info',
              duration: args.duration,
              dismissible: args.dismissible ?? true,
            });
          }}"
        >
          Show toast
        </button>
        <empty-tortilla-toast-provider
          .live=${args.live ?? 'polite'}
          id="story-provider"
          placement="${placement}"
          default-duration="${defaultDuration}"
          .maxVisible=${args.maxVisible}
          .outerClass=${args.outerClass}
          ?disable-animations=${Boolean(args.disableAnimations)}
          .regionLabel=${args.regionLabel ?? 'Notifications'}
          .pauseOnInteraction=${args.pauseOnInteraction ?? true}
          .pauseOnWindowBlur=${args.pauseOnWindowBlur ?? true}
          .hotkey=${args.hotkey ?? 'F6'}
          .actionButtonClass=${args.actionButtonClass}
          .toastClass=${args.toastClass}
          .iconClass=${args.iconClass}
          .titleClass=${args.titleClass}
          .descriptionClass=${args.descriptionClass}
          .closeButtonClass=${args.closeButtonClass}
          .progressBarClass=${args.progressBarClass}
          .closeLabel=${args.closeLabel}
        ></empty-tortilla-toast-provider>
      </div>
    `;
  },
};

// Every story below this point still binds every provider-level prop
// (placement/maxVisible/defaultDuration/outerClass/disableAnimations) through
// args. Only the per-click toast *content* stays fixed where the story's
// whole point is demonstrating specific, distinct toasts (all 4 variants,
// a persistent one, a numbered stack, …) — that content isn't representable
// as a single args value, same reasoning as command-palette's item lists.

// ── All Variants ───────────────────────────────────────────────────────────

export const AllVariants: Story = {
  // Per-click toast *content* — the whole point of this story is demonstrating
  // specific, distinct toasts, so these aren't representable as a single args
  // value (same reasoning as command-palette's item lists). Excluded via a
  // story-local argTypes override rather than left silently unbound.
  argTypes: {
    variant: { control: false },
    heading: { control: false },
    description: { control: false },
    duration: { control: false },
    dismissible: { control: false },
  },
  args: { placement: 'bottom-right' },
  render: (args) => {
    const variants = ['info', 'success', 'warning', 'error'] as const;
    return html`
      <div
        class="toast-plain"
        style="min-height:300px;display:flex;flex-direction:column;gap:8px;align-items:flex-start;"
      >
        ${POSITIONED_STYLE}
        <empty-tortilla-toast-provider
          .live=${args.live ?? 'polite'}
          id="story-variants"
          .placement=${args.placement ?? 'bottom-right'}
          .maxVisible=${args.maxVisible}
          .defaultDuration=${args.defaultDuration}
          .outerClass=${args.outerClass}
          ?disable-animations=${Boolean(args.disableAnimations)}
          .regionLabel=${args.regionLabel ?? 'Notifications'}
          .pauseOnInteraction=${args.pauseOnInteraction ?? true}
          .pauseOnWindowBlur=${args.pauseOnWindowBlur ?? true}
          .hotkey=${args.hotkey ?? 'F6'}
          .actionButtonClass=${args.actionButtonClass}
          .toastClass=${args.toastClass}
          .iconClass=${args.iconClass}
          .titleClass=${args.titleClass}
          .descriptionClass=${args.descriptionClass}
          .closeButtonClass=${args.closeButtonClass}
          .progressBarClass=${args.progressBarClass}
          .closeLabel=${args.closeLabel}
        ></empty-tortilla-toast-provider>
        ${variants.map(
          (v) => html`
            <button
              type="button"
              style=${PLAIN_BUTTON}
              data-variant="${v}"
              @click="${async (e: Event) => {
                const provider = (e.target as HTMLElement)
                  .closest('div')!
                  .querySelector('empty-tortilla-toast-provider') as any;
                await provider.componentOnReady?.();
                const variant = (e.target as HTMLElement).getAttribute('data-variant') as string;
                provider.add({
                  heading: `${variant.charAt(0).toUpperCase() + variant.slice(1)} message`,
                  description: `This is a ${variant} notification.`,
                  variant,
                  duration: 4000,
                });
              }}"
            >
              Show ${v}
            </button>
          `,
        )}
      </div>
    `;
  },
};

// ── Persistent ────────────────────────────────────────────────────────────

export const Persistent: Story = {
  // Per-click toast *content* — the whole point of this story is demonstrating
  // specific, distinct toasts, so these aren't representable as a single args
  // value (same reasoning as command-palette's item lists). Excluded via a
  // story-local argTypes override rather than left silently unbound.
  argTypes: {
    variant: { control: false },
    heading: { control: false },
    description: { control: false },
    duration: { control: false },
    dismissible: { control: false },
  },
  args: { placement: 'bottom-right' },
  render: (args) => html`
    <div
      class="toast-plain"
      style="min-height:200px;display:flex;flex-direction:column;gap:8px;align-items:flex-start;"
    >
      ${POSITIONED_STYLE}
      <empty-tortilla-toast-provider
        .live=${args.live ?? 'polite'}
        id="story-persist"
        .placement=${args.placement ?? 'bottom-right'}
        .maxVisible=${args.maxVisible}
        .defaultDuration=${args.defaultDuration}
        .outerClass=${args.outerClass}
        ?disable-animations=${Boolean(args.disableAnimations)}
        .regionLabel=${args.regionLabel ?? 'Notifications'}
        .pauseOnInteraction=${args.pauseOnInteraction ?? true}
        .pauseOnWindowBlur=${args.pauseOnWindowBlur ?? true}
        .hotkey=${args.hotkey ?? 'F6'}
        .actionButtonClass=${args.actionButtonClass}
        .toastClass=${args.toastClass}
        .iconClass=${args.iconClass}
        .titleClass=${args.titleClass}
        .descriptionClass=${args.descriptionClass}
        .closeButtonClass=${args.closeButtonClass}
        .progressBarClass=${args.progressBarClass}
        .closeLabel=${args.closeLabel}
      ></empty-tortilla-toast-provider>
      <button
        type="button"
        style=${PLAIN_BUTTON}
        @click="${async (e: Event) => {
          const provider = (e.target as HTMLElement)
            .closest('div')!
            .querySelector('empty-tortilla-toast-provider') as any;
          await provider.componentOnReady?.();
          provider.add({
            heading: 'Action required',
            description: 'This toast will not auto-dismiss.',
            variant: 'warning',
            duration: 0,
          });
        }}"
      >
        Show persistent toast
      </button>
    </div>
  `,
};

// ── Stacked ────────────────────────────────────────────────────────────────

export const Stacked: Story = {
  // Per-click toast *content* — the whole point of this story is demonstrating
  // specific, distinct toasts, so these aren't representable as a single args
  // value (same reasoning as command-palette's item lists). Excluded via a
  // story-local argTypes override rather than left silently unbound.
  argTypes: {
    variant: { control: false },
    heading: { control: false },
    description: { control: false },
    duration: { control: false },
    dismissible: { control: false },
  },
  args: { placement: 'bottom-right', maxVisible: 5 },
  render: (args) => {
    let count = 0;
    const variants = ['info', 'success', 'warning', 'error'] as const;
    return html`
      <div
        class="toast-plain"
        style="min-height:300px;display:flex;flex-direction:column;gap:8px;align-items:flex-start;"
      >
        ${POSITIONED_STYLE}
        <empty-tortilla-toast-provider
          .live=${args.live ?? 'polite'}
          id="story-stacked"
          .placement=${args.placement ?? 'bottom-right'}
          .maxVisible=${args.maxVisible ?? 5}
          .defaultDuration=${args.defaultDuration}
          .outerClass=${args.outerClass}
          ?disable-animations=${Boolean(args.disableAnimations)}
          .regionLabel=${args.regionLabel ?? 'Notifications'}
          .pauseOnInteraction=${args.pauseOnInteraction ?? true}
          .pauseOnWindowBlur=${args.pauseOnWindowBlur ?? true}
          .hotkey=${args.hotkey ?? 'F6'}
          .actionButtonClass=${args.actionButtonClass}
          .toastClass=${args.toastClass}
          .iconClass=${args.iconClass}
          .titleClass=${args.titleClass}
          .descriptionClass=${args.descriptionClass}
          .closeButtonClass=${args.closeButtonClass}
          .progressBarClass=${args.progressBarClass}
          .closeLabel=${args.closeLabel}
        ></empty-tortilla-toast-provider>
        <button
          type="button"
          style=${PLAIN_BUTTON}
          @click="${async (e: Event) => {
            const provider = (e.target as HTMLElement)
              .closest('div')!
              .querySelector('empty-tortilla-toast-provider') as any;
            await provider.componentOnReady?.();
            count++;
            provider.add({
              heading: `Toast #${count}`,
              variant: variants[count % variants.length],
              duration: 0,
            });
          }}"
        >
          Add toast
        </button>
      </div>
    `;
  },
  play: inTestRunner(async ({ canvasElement }) => {
    // Pre-load 3 toasts
    const provider = canvasElement.querySelector('empty-tortilla-toast-provider') as any;
    await provider.componentOnReady?.();
    await provider.add({ heading: 'Toast 1', variant: 'info', duration: 0 });
    await provider.add({ heading: 'Toast 2', variant: 'success', duration: 0 });
    await provider.add({ heading: 'Toast 3', variant: 'warning', duration: 0 });
    await waitFor(() => {
      expect(canvasElement.querySelectorAll('empty-tortilla-toast').length).toBeGreaterThanOrEqual(
        3,
      );
    });
  }),
};

// ── Bottom Placement ────────────────────────────────────────────────────────

export const BottomPlacement: Story = {
  // Per-click toast *content* — the whole point of this story is demonstrating
  // specific, distinct toasts, so these aren't representable as a single args
  // value (same reasoning as command-palette's item lists). Excluded via a
  // story-local argTypes override rather than left silently unbound.
  argTypes: {
    variant: { control: false },
    heading: { control: false },
    description: { control: false },
    duration: { control: false },
    dismissible: { control: false },
  },
  name: 'Bottom — Left Placement',
  args: { placement: 'bottom-left' },
  render: (args) => html`
    <div
      class="toast-plain"
      style="min-height:200px;display:flex;flex-direction:column;gap:8px;align-items:flex-start;"
    >
      ${POSITIONED_STYLE}
      <empty-tortilla-toast-provider
        .live=${args.live ?? 'polite'}
        id="story-bottom"
        .placement=${args.placement ?? 'bottom-left'}
        .maxVisible=${args.maxVisible}
        .defaultDuration=${args.defaultDuration}
        .outerClass=${args.outerClass}
        ?disable-animations=${Boolean(args.disableAnimations)}
        .regionLabel=${args.regionLabel ?? 'Notifications'}
        .pauseOnInteraction=${args.pauseOnInteraction ?? true}
        .pauseOnWindowBlur=${args.pauseOnWindowBlur ?? true}
        .hotkey=${args.hotkey ?? 'F6'}
        .actionButtonClass=${args.actionButtonClass}
        .toastClass=${args.toastClass}
        .iconClass=${args.iconClass}
        .titleClass=${args.titleClass}
        .descriptionClass=${args.descriptionClass}
        .closeButtonClass=${args.closeButtonClass}
        .progressBarClass=${args.progressBarClass}
        .closeLabel=${args.closeLabel}
      ></empty-tortilla-toast-provider>
      <button
        type="button"
        style=${PLAIN_BUTTON}
        @click="${async (e: Event) => {
          const provider = (e.target as HTMLElement)
            .closest('div')!
            .querySelector('empty-tortilla-toast-provider') as any;
          await provider.componentOnReady?.();
          provider.add({ heading: 'Bottom left!', variant: 'info', duration: 3000 });
        }}"
      >
        Show toast (bottom-left)
      </button>
    </div>
  `,
};

// ── Styled: Tailwind / CSS pairs ───────────────────────────────────────────
// One toast design, written twice (utilities, then plain CSS) and used by both pairs below.
//
// The provider creates each toast itself, so `ToastOptions` carries no class fields — every
// per-toast rule is reached from the provider's own `outerClass` (Tailwind: arbitrary
// variants) or from the region down (CSS).
//
// - The region is a fixed stack in the corner its `placement` names, never wider than the
//   screen. Focus brought in by the hotkey lands on the region itself, so it shows an outline.
// - A toast is the theme's status banner: the variant's soft tint, its border, and the title in
//   its text colour. The wording carries the meaning; the colour only backs it up.
// - The composed alert's children are icon, title, description, actions and close as flat
//   siblings, so they are placed by grid line: text stacked in the first column, the dismiss
//   button in the corner, and the parts that are empty taken out.
// - Motion — the enter and leave transition, the countdown bar — runs only for a reader who
//   has not asked for less, and `disableAnimations` (`data-no-animation`) switches it off too.

type ProviderEl = HTMLElement & {
  add: (o: Record<string, unknown>) => Promise<string>;
  update: (id: string, o: Record<string, unknown>) => Promise<void>;
  componentOnReady?: () => Promise<unknown>;
};

/** The provider that shares `root` with the button that was pressed. */
const providerOf = async (e: Event, root: string) => {
  const provider = (e.currentTarget as HTMLElement)
    .closest(root)!
    .querySelector<ProviderEl>('empty-tortilla-toast-provider')!;
  await provider.componentOnReady?.();
  return provider;
};

const TW_TOASTS = [
  'fixed z-50 flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2 rounded-xl',
  'data-[placement^=top]:top-4 data-[placement^=bottom]:bottom-4 data-[placement$=left]:left-4 data-[placement$=right]:right-4',
  'data-[placement$=center]:left-1/2 data-[placement$=center]:-translate-x-1/2',
  'focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring',
  // `[&>*>[data-variant]]` — grandchild, not descendant. The toast composes
  // empty-tortilla-alert, which carries `data-variant` too, so a descendant selector styled
  // both and every toast rendered as a box inside a box. The grandchild path hits the toast
  // root and only that.
  '[&>*>[data-variant]]:relative [&>*>[data-variant]]:overflow-hidden [&>*>[data-variant]]:rounded-lg [&>*>[data-variant]]:border [&>*>[data-variant]]:p-3 [&>*>[data-variant]]:shadow-md',
  '[&>*>[data-variant=info]]:border-info [&>*>[data-variant=info]]:bg-info-soft',
  '[&>*>[data-variant=success]]:border-success [&>*>[data-variant=success]]:bg-success-soft',
  '[&>*>[data-variant=warning]]:border-warning [&>*>[data-variant=warning]]:bg-warning-soft',
  '[&>*>[data-variant=error]]:border-danger [&>*>[data-variant=error]]:bg-danger-soft',
  '[&>*>[data-state=entering]]:translate-y-2 [&>*>[data-state=entering]]:opacity-0 [&>*>[data-state=leaving]]:opacity-0',
  '[&>*>[data-variant]]:motion-safe:transition-[opacity,translate] [&>*>[data-variant]]:motion-safe:duration-200 [&>*>[data-no-animation]]:transition-none',
  // A two-column grid, not a flex row: a row put the description beside the heading instead
  // of under it.
  '[&_[data-empty-tortilla-component-name=alert]]:grid [&_[data-empty-tortilla-component-name=alert]]:grid-cols-[1fr_auto] [&_[data-empty-tortilla-component-name=alert]]:items-start [&_[data-empty-tortilla-component-name=alert]]:gap-x-3',
  '[&_[data-part=icon]:empty]:hidden [&_[data-part=description]:empty]:hidden [&_[data-part=actions]:empty]:hidden',
  '[&_[data-part=title]]:col-start-1 [&_[data-part=title]]:row-start-1 [&_[data-part=title]]:text-sm [&_[data-part=title]]:font-semibold',
  '[&_[data-variant=info]_[data-part=title]]:text-info-fg [&_[data-variant=success]_[data-part=title]]:text-success-fg [&_[data-variant=warning]_[data-part=title]]:text-warning-fg [&_[data-variant=error]_[data-part=title]]:text-danger-fg',
  '[&_[data-part=description]]:col-start-1 [&_[data-part=description]]:row-start-2 [&_[data-part=description]]:mt-0.5 [&_[data-part=description]]:text-[13px] [&_[data-part=description]]:leading-snug [&_[data-part=description]]:text-fg-muted',
  '[&_[data-part=actions]]:col-start-1 [&_[data-part=actions]]:row-start-3 [&_[data-part=actions]]:mt-2',
  // No `before:content` here: the composed alert already renders a glyph in the dismiss
  // button, and adding one produced two ✕ per toast.
  // Pulled out by its own margin, the dismiss button takes no more height than the title's line,
  // and its centre is the title's.
  '[&_[data-part=close-button]]:col-start-2 [&_[data-part=close-button]]:row-start-1 [&_[data-part=close-button]]:-m-1 [&_[data-part=close-button]]:grid [&_[data-part=close-button]]:size-7 [&_[data-part=close-button]]:shrink-0 [&_[data-part=close-button]]:place-items-center [&_[data-part=close-button]]:rounded-md [&_[data-part=close-button]]:text-sm [&_[data-part=close-button]]:leading-none [&_[data-part=close-button]]:text-fg-muted',
  '[&_[data-part=close-button]]:hover:bg-emphasis [&_[data-part=close-button]]:hover:text-fg [&_[data-part=close-button]]:focus-visible:outline-2 [&_[data-part=close-button]]:focus-visible:outline-offset-2 [&_[data-part=close-button]]:focus-visible:outline-ring',
  // The countdown: a bar along the bottom edge in the variant's colour, run down by the
  // et-toast-countdown keyframes for the toast's own duration and frozen while the provider
  // holds the timer. It is motion, so a reader who asked for less does not get the bar at all.
  '[&_[data-part=progress-bar]]:absolute [&_[data-part=progress-bar]]:inset-x-0 [&_[data-part=progress-bar]]:bottom-0 [&_[data-part=progress-bar]]:h-1 [&_[data-part=progress-bar]]:origin-left [&_[data-part=progress-bar]]:rtl:origin-right',
  '[&_[data-variant=info]_[data-part=progress-bar]]:bg-info [&_[data-variant=success]_[data-part=progress-bar]]:bg-success [&_[data-variant=warning]_[data-part=progress-bar]]:bg-warning [&_[data-variant=error]_[data-part=progress-bar]]:bg-danger',
  '[&_[data-part=progress-bar]]:motion-safe:[animation:et-toast-countdown_var(--empty-tortilla-toast-duration)_linear_forwards] [&_[data-part=progress-bar]]:motion-reduce:hidden [&_[data-no-animation]_[data-part=progress-bar]]:hidden',
  '[&_[data-paused]_[data-part=progress-bar]]:[animation-play-state:paused]',
];

/** The secondary button of the demo theme: the triggers, and a toast's action. */
const TW_BUTTON =
  'inline-flex h-9 items-center rounded-md border border-line-strong bg-surface px-3 text-sm font-medium text-fg hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';
const TW_ACTION_BUTTON =
  'inline-flex h-8 items-center rounded-md border border-line-strong bg-surface px-2.5 text-sm font-medium text-fg hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

/** Keyframes cannot be written as a utility class; this is the one rule the bar needs. */
const TW_COUNTDOWN = html`
  <style>
    @keyframes et-toast-countdown {
      from {
        transform: scaleX(1);
      }
      to {
        transform: scaleX(0);
      }
    }
  </style>
`;

/**
 * The same design as plain CSS, scoped to `.css-toasts` — the wrapper class the two CSS stories
 * share, so it styles nothing else on a docs page.
 */
const CSS_TOASTS = html`
  <style>
    .css-toasts [data-empty-tortilla-component-name='toast-provider'] {
      position: fixed;
      z-index: 50;
      display: flex;
      flex-direction: column;
      gap: 8px;
      width: min(320px, calc(100vw - 32px));
      border-radius: var(--demo-radius-xl);
    }
    .css-toasts [data-placement^='top'] {
      top: 16px;
    }
    .css-toasts [data-placement^='bottom'] {
      bottom: 16px;
    }
    .css-toasts [data-placement$='left'] {
      left: 16px;
    }
    .css-toasts [data-placement$='right'] {
      right: 16px;
    }
    .css-toasts [data-placement$='center'] {
      left: 50%;
      translate: -50% 0;
    }
    /* Focus brought in by the hotkey lands on the region itself: show where it went. */
    .css-toasts [data-empty-tortilla-component-name='toast-provider']:focus-visible {
      outline: 2px solid var(--demo-ring);
      outline-offset: 4px;
    }
    /* A toast: the status banner of the theme. */
    .css-toasts [data-empty-tortilla-component-name='toast'] {
      position: relative;
      box-sizing: border-box;
      overflow: hidden;
      padding: 12px;
      border: 1px solid var(--demo-line);
      border-radius: var(--demo-radius-lg);
      background: var(--demo-surface);
      box-shadow: var(--demo-shadow);
      font-size: 14px;
      line-height: 20px;
    }
    .css-toasts [data-empty-tortilla-component-name='toast'][data-variant='info'] {
      border-color: var(--demo-info);
      background: var(--demo-info-soft);
    }
    .css-toasts [data-empty-tortilla-component-name='toast'][data-variant='success'] {
      border-color: var(--demo-success);
      background: var(--demo-success-soft);
    }
    .css-toasts [data-empty-tortilla-component-name='toast'][data-variant='warning'] {
      border-color: var(--demo-warning);
      background: var(--demo-warning-soft);
    }
    .css-toasts [data-empty-tortilla-component-name='toast'][data-variant='error'] {
      border-color: var(--demo-danger);
      background: var(--demo-danger-soft);
    }
    .css-toasts [data-empty-tortilla-component-name='toast'][data-state='entering'] {
      opacity: 0;
      translate: 0 8px;
    }
    .css-toasts [data-empty-tortilla-component-name='toast'][data-state='leaving'] {
      opacity: 0;
    }
    /* The composed alert lays its parts out flat, so they are placed by grid line: text
       stacked in the first column, the dismiss button in the corner. */
    .css-toasts [data-empty-tortilla-component-name='alert'] {
      display: grid;
      grid-template-columns: 1fr auto;
      column-gap: 12px;
      align-items: start;
    }
    .css-toasts [data-part='icon']:empty,
    .css-toasts [data-part='description']:empty,
    .css-toasts [data-part='actions']:empty {
      display: none;
    }
    .css-toasts [data-part='title'] {
      grid-column: 1;
      grid-row: 1;
      font-weight: 600;
    }
    .css-toasts [data-variant='info'] [data-part='title'] {
      color: var(--demo-info-fg);
    }
    .css-toasts [data-variant='success'] [data-part='title'] {
      color: var(--demo-success-fg);
    }
    .css-toasts [data-variant='warning'] [data-part='title'] {
      color: var(--demo-warning-fg);
    }
    .css-toasts [data-variant='error'] [data-part='title'] {
      color: var(--demo-danger-fg);
    }
    .css-toasts [data-part='description'] {
      grid-column: 1;
      grid-row: 2;
      margin-top: 2px;
      font-size: 13px;
      line-height: 1.375;
      color: var(--demo-fg-muted);
    }
    .css-toasts [data-part='actions'] {
      grid-column: 1;
      grid-row: 3;
      margin-top: 8px;
    }
    /* Pulled out by its own margin, the dismiss button takes no more height than the title's
       line, and its centre is the title's. */
    .css-toasts [data-part='close-button'] {
      grid-column: 2;
      grid-row: 1;
      display: grid;
      place-items: center;
      box-sizing: border-box;
      width: 28px;
      height: 28px;
      margin: -4px;
      padding: 0;
      border: 0;
      border-radius: var(--demo-radius);
      background: transparent;
      color: var(--demo-fg-muted);
      font: inherit;
      line-height: 1;
      cursor: pointer;
    }
    .css-toasts [data-part='close-button']:hover {
      background: var(--demo-emphasis);
      color: var(--demo-fg);
    }
    .css-toasts [data-part='close-button']:focus-visible,
    .css-toasts [data-part='action-button']:focus-visible,
    .css-toasts .toast-trigger:focus-visible {
      outline: 2px solid var(--demo-ring);
      outline-offset: 2px;
    }
    /* The secondary button of the theme: the triggers, and (smaller) a toast's action. */
    .css-toasts [data-part='action-button'],
    .css-toasts .toast-trigger {
      display: inline-flex;
      align-items: center;
      box-sizing: border-box;
      height: 36px;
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
    .css-toasts [data-part='action-button'] {
      height: 32px;
      padding: 0 10px;
    }
    .css-toasts [data-part='action-button']:hover,
    .css-toasts .toast-trigger:hover {
      background: var(--demo-muted);
    }
    /* The countdown: a bar along the bottom edge in the colour of the variant. It is motion,
       so it is drawn only for a reader who has not asked for less. */
    .css-toasts [data-part='progress-bar'] {
      display: none;
    }
    @media (prefers-reduced-motion: no-preference) {
      .css-toasts [data-empty-tortilla-component-name='toast']:not([data-no-animation]) {
        transition:
          opacity 0.2s cubic-bezier(0.4, 0, 0.2, 1),
          translate 0.2s cubic-bezier(0.4, 0, 0.2, 1);
      }
      .css-toasts :not([data-no-animation]) > [data-part='progress-bar'] {
        position: absolute;
        inset-inline: 0;
        bottom: 0;
        display: block;
        height: 4px;
        transform-origin: left;
        animation: css-toast-countdown var(--empty-tortilla-toast-duration) linear forwards;
      }
      .css-toasts :not([data-no-animation]) > [data-part='progress-bar']:dir(rtl) {
        transform-origin: right;
      }
      .css-toasts [data-variant='info'] > [data-part='progress-bar'] {
        background: var(--demo-info);
      }
      .css-toasts [data-variant='success'] > [data-part='progress-bar'] {
        background: var(--demo-success);
      }
      .css-toasts [data-variant='warning'] > [data-part='progress-bar'] {
        background: var(--demo-warning);
      }
      .css-toasts [data-variant='error'] > [data-part='progress-bar'] {
        background: var(--demo-danger);
      }
      /* Frozen while the provider holds the timer. */
      .css-toasts [data-paused] > [data-part='progress-bar'] {
        animation-play-state: paused;
      }
    }
    @keyframes css-toast-countdown {
      from {
        transform: scaleX(1);
      }
      to {
        transform: scaleX(0);
      }
    }
  </style>
`;

// ── Styled ─────────────────────────────────────────────────────────────────

/** One toast per variant, so the four tints can be compared side by side. */
const SAMPLES = [
  {
    label: 'Save a file',
    heading: 'File saved',
    description: 'Your changes have been saved.',
    variant: 'success',
  },
  {
    label: 'Fail an upload',
    heading: 'Upload failed',
    description: 'The network timed out. Nothing was sent.',
    variant: 'error',
  },
  {
    label: 'Find an update',
    heading: 'Update available',
    description: 'A new version is ready to install.',
    variant: 'info',
  },
  {
    label: 'Fill the disk',
    heading: 'Storage almost full',
    description: 'Free some space to keep syncing.',
    variant: 'warning',
  },
];

/** The triggers of the styled pair: each queues its sample on the provider under `root`. */
const sampleButtons = (root: string, cls: { row: string; button: string }) => html`
  <div class=${cls.row}>
    ${SAMPLES.map(
      ({ label, ...toast }) => html`
        <button
          type="button"
          class=${cls.button}
          @click=${async (e: Event) => (await providerOf(e, root)).add(toast)}
        >
          ${label}
        </button>
      `,
    )}
  </div>
`;

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    placement: 'bottom-right',
    // Bound explicitly: lit passes an explicit `undefined` for any unset arg, which
    // clobbers the component's class-field default.
    maxVisible: 5,
    outerClass: TW_TOASTS.join(' '),
  },
  render: (args) => html`
    ${TW_COUNTDOWN}
    <div class="tw-toast-demo" style="min-height:240px">
      ${sampleButtons('.tw-toast-demo', { row: 'flex flex-wrap gap-2', button: TW_BUTTON })}
      <empty-tortilla-toast-provider
        .live=${args.live ?? 'polite'}
        id="story-tw"
        .placement=${args.placement ?? 'bottom-right'}
        .maxVisible=${args.maxVisible}
        .defaultDuration=${args.defaultDuration}
        .outerClass=${args.outerClass}
        ?disable-animations=${Boolean(args.disableAnimations)}
        .regionLabel=${args.regionLabel ?? 'Notifications'}
        .pauseOnInteraction=${args.pauseOnInteraction ?? true}
        .pauseOnWindowBlur=${args.pauseOnWindowBlur ?? true}
        .hotkey=${args.hotkey ?? 'F6'}
        .actionButtonClass=${args.actionButtonClass}
        .toastClass=${args.toastClass}
        .iconClass=${args.iconClass}
        .titleClass=${args.titleClass}
        .descriptionClass=${args.descriptionClass}
        .closeButtonClass=${args.closeButtonClass}
        .progressBarClass=${args.progressBarClass}
        .closeLabel=${args.closeLabel}
      ></empty-tortilla-toast-provider>
    </div>
  `,
  // Queued from the play function as well as from the buttons: the test asserts the stack
  // without clicking. `duration: 0` keeps them up.
  play: inTestRunner(async ({ canvasElement }) => {
    const provider = canvasElement.querySelector<
      HTMLElement & {
        add: (o: unknown) => Promise<unknown>;
        componentOnReady?: () => Promise<unknown>;
      }
    >('empty-tortilla-toast-provider')!;
    await provider.componentOnReady?.();
    // `await` each add: the method is async (it may dismiss the oldest toast first),
    // so firing both synchronously races the queue and one of them can be dropped.
    await provider.add({
      heading: 'File saved',
      description: 'Your changes have been saved.',
      variant: 'success',
      duration: 0,
    });
    await provider.add({
      heading: 'Upload failed',
      description: 'The network timed out after 30 seconds.',
      variant: 'error',
      duration: 0,
    });
    // The toast root is identified by component name — there is no `data-part="toast"`.
    await waitFor(() =>
      expect(
        canvasElement.querySelectorAll('[data-empty-tortilla-component-name="toast"]'),
      ).toHaveLength(2),
    );
  }),
};

export const CSSStyled: Story = {
  // Per-click toast *content* — the whole point of this story is demonstrating
  // specific, distinct toasts, so these aren't representable as a single args
  // value (same reasoning as command-palette's item lists). Excluded via a
  // story-local argTypes override rather than left silently unbound.
  argTypes: {
    variant: { control: false },
    heading: { control: false },
    description: { control: false },
    duration: { control: false },
    dismissible: { control: false },
  },
  name: 'CSS — Styled',
  // No Tailwind at all: these rules are the whole design, ready to paste into your own
  // stylesheet.
  parameters: { tailwind: false },
  args: { placement: 'bottom-right' },
  render: (args) => html`
    ${CSS_TOASTS}
    <style>
      .css-toast-demo .toast-triggers {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }
    </style>
    <div class="css-toasts css-toast-demo" style="min-height:240px">
      ${sampleButtons('.css-toast-demo', { row: 'toast-triggers', button: 'toast-trigger' })}
      <empty-tortilla-toast-provider
        .live=${args.live ?? 'polite'}
        id="story-css"
        .placement=${args.placement ?? 'bottom-right'}
        .maxVisible=${args.maxVisible}
        .defaultDuration=${args.defaultDuration}
        .outerClass=${args.outerClass}
        ?disable-animations=${Boolean(args.disableAnimations)}
        .regionLabel=${args.regionLabel ?? 'Notifications'}
        .pauseOnInteraction=${args.pauseOnInteraction ?? true}
        .pauseOnWindowBlur=${args.pauseOnWindowBlur ?? true}
        .hotkey=${args.hotkey ?? 'F6'}
        .actionButtonClass=${args.actionButtonClass}
        .toastClass=${args.toastClass}
        .iconClass=${args.iconClass}
        .titleClass=${args.titleClass}
        .descriptionClass=${args.descriptionClass}
        .closeButtonClass=${args.closeButtonClass}
        .progressBarClass=${args.progressBarClass}
        .closeLabel=${args.closeLabel}
      ></empty-tortilla-toast-provider>
    </div>
  `,
};

// ── Actions, pausing and the hotkey ────────────────────────────────────────

/** The demo's three triggers and the note under them, shared by the pair. */
const actionDemoButtons = (
  root: string,
  hotkey: string,
  cls: { row: string; button: string; note: string; kbd: string },
) => html`
  <div class=${cls.row}>
    <button
      type="button"
      class=${cls.button}
      @click=${async (e: Event) => {
        const p = await providerOf(e, root);
        await p.add({
          heading: 'Message archived',
          description: 'It is in the Archive folder.',
          variant: 'info',
          actionLabel: 'Undo',
        });
      }}
    >
      Archive message
    </button>
    <button
      type="button"
      class=${cls.button}
      @click=${async (e: Event) => {
        const p = await providerOf(e, root);
        const id = await p.add({ heading: 'Uploading report.pdf…', duration: 0 });
        setTimeout(
          () =>
            p.update(id, {
              heading: 'report.pdf uploaded',
              variant: 'success',
              duration: 6000,
            }),
          2000,
        );
      }}
    >
      Upload a file
    </button>
    <button
      type="button"
      class=${cls.button}
      @click=${async (e: Event) => {
        const p = await providerOf(e, root);
        await p.add({
          heading: 'Payment declined',
          description: 'Your card was refused. Nothing was charged.',
          variant: 'error',
          live: 'assertive',
          actionLabel: 'Retry',
        });
      }}
    >
      Payment failed
    </button>
  </div>
  <p class=${cls.note}>
    Point at the notifications or tab into them and the countdown stops. Press
    <kbd class=${cls.kbd}>${hotkey}</kbd> to jump to the notifications and
    <kbd class=${cls.kbd}>${hotkey}</kbd> again to come back.
  </p>
`;

/**
 * The three things a queued notification needs beyond text: an action the reader can reach
 * (Undo, which keeps the toast up until used or dismissed), a toast that changes in place
 * (Uploading → Uploaded through `update()`), and an urgent one (`live: 'assertive'`, read out
 * at once). Every toast's countdown stops while the pointer is over the stack, focus is in
 * it or the window is in the background; the bar shows it.
 */
export const TailwindActions: Story = {
  name: 'Tailwind — Actions and pausing',
  parameters: { tailwind: true },
  args: {
    placement: 'bottom-right',
    maxVisible: 5,
    defaultDuration: 6000,
    outerClass: TW_TOASTS.join(' '),
    actionButtonClass: TW_ACTION_BUTTON,
  },
  render: (args) => html`
    ${TW_COUNTDOWN}
    <div class="tw-toast-actions" style="min-height:260px">
      ${actionDemoButtons('.tw-toast-actions', args.hotkey ?? 'F6', {
        row: 'flex flex-wrap gap-2',
        button: TW_BUTTON,
        note: 'mt-3 max-w-[46ch] text-[13px] leading-normal text-fg-muted',
        kbd: 'rounded-sm border border-line-strong bg-subtle px-1.5 font-sans text-xs text-fg',
      })}
      <empty-tortilla-toast-provider
        .live=${args.live ?? 'polite'}
        .placement=${args.placement ?? 'bottom-right'}
        .maxVisible=${args.maxVisible}
        .defaultDuration=${args.defaultDuration}
        .outerClass=${args.outerClass}
        ?disable-animations=${Boolean(args.disableAnimations)}
        .regionLabel=${args.regionLabel ?? 'Notifications'}
        .pauseOnInteraction=${args.pauseOnInteraction ?? true}
        .pauseOnWindowBlur=${args.pauseOnWindowBlur ?? true}
        .hotkey=${args.hotkey ?? 'F6'}
        .actionButtonClass=${args.actionButtonClass}
        .toastClass=${args.toastClass}
        .iconClass=${args.iconClass}
        .titleClass=${args.titleClass}
        .descriptionClass=${args.descriptionClass}
        .closeButtonClass=${args.closeButtonClass}
        .progressBarClass=${args.progressBarClass}
        .closeLabel=${args.closeLabel}
      ></empty-tortilla-toast-provider>
    </div>
  `,
};

/**
 * The three things a queued notification needs beyond text: an action the reader can reach
 * (Undo, which keeps the toast up until used or dismissed), a toast that changes in place
 * (Uploading → Uploaded through `update()`), and an urgent one (`live: 'assertive'`, read out
 * at once). Every toast's countdown stops while the pointer is over the stack, focus is in
 * it or the window is in the background; the bar shows it.
 */
export const CSSActions: Story = {
  name: 'CSS — Actions and pausing',
  // No Tailwind at all: these rules are the whole design, ready to paste into your own
  // stylesheet.
  parameters: { tailwind: false },
  args: {
    placement: 'bottom-right',
    maxVisible: 5,
    defaultDuration: 6000,
  },
  render: (args) => html`
    ${CSS_TOASTS}
    <style>
      .css-toast-actions .toast-triggers {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }
      .css-toast-actions .toast-note {
        max-width: 46ch;
        margin: 12px 0 0;
        font-size: 13px;
        line-height: 1.5;
        color: var(--demo-fg-muted);
      }
      .css-toast-actions .toast-note kbd {
        padding: 0 6px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius-sm);
        background: var(--demo-subtle);
        color: var(--demo-fg);
        font: inherit;
        font-size: 12px;
      }
    </style>
    <div class="css-toasts css-toast-actions" style="min-height:260px">
      ${actionDemoButtons('.css-toast-actions', args.hotkey ?? 'F6', {
        row: 'toast-triggers',
        button: 'toast-trigger',
        note: 'toast-note',
        kbd: '',
      })}
      <empty-tortilla-toast-provider
        .live=${args.live ?? 'polite'}
        .placement=${args.placement ?? 'bottom-right'}
        .maxVisible=${args.maxVisible}
        .defaultDuration=${args.defaultDuration}
        .outerClass=${args.outerClass}
        ?disable-animations=${Boolean(args.disableAnimations)}
        .regionLabel=${args.regionLabel ?? 'Notifications'}
        .pauseOnInteraction=${args.pauseOnInteraction ?? true}
        .pauseOnWindowBlur=${args.pauseOnWindowBlur ?? true}
        .hotkey=${args.hotkey ?? 'F6'}
        .actionButtonClass=${args.actionButtonClass}
        .toastClass=${args.toastClass}
        .iconClass=${args.iconClass}
        .titleClass=${args.titleClass}
        .descriptionClass=${args.descriptionClass}
        .closeButtonClass=${args.closeButtonClass}
        .progressBarClass=${args.progressBarClass}
        .closeLabel=${args.closeLabel}
      ></empty-tortilla-toast-provider>
    </div>
  `,
};

// ── Styled: Tailwind / CSS pair — snackbar (compact, bottom centre) ─────────────────────
// The compact form of the queue: one-line snackbars on the theme's inverse surface (text colour
// as fill), stacked in the bottom centre — the phone layout, where a corner stack has no room.
// The title takes the line, the action ("Undo") and the dismiss button sit at its end; a
// description, when one is given, goes under the title. Hover fill and focus ring are picked to
// show on the inverse surface. No countdown bar: an action toast never auto-dismisses, and the
// one-line form has no edge to spare for it. Every other placement still works — the region
// rules cover all six — but the snackbar is designed for `bottom-center`.

const TW_SNACKBARS = [
  'fixed z-50 flex w-96 max-w-[calc(100vw-2rem)] flex-col gap-2 rounded-xl',
  'data-[placement^=top]:top-4 data-[placement^=bottom]:bottom-4 data-[placement$=left]:left-4 data-[placement$=right]:right-4',
  'data-[placement$=center]:left-1/2 data-[placement$=center]:-translate-x-1/2',
  'focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring',
  // Grandchild, not descendant: the composed alert carries `data-variant` too (see TW_TOASTS).
  '[&>*>[data-variant]]:rounded-lg [&>*>[data-variant]]:bg-fg [&>*>[data-variant]]:py-2 [&>*>[data-variant]]:ps-4 [&>*>[data-variant]]:pe-2 [&>*>[data-variant]]:text-sm [&>*>[data-variant]]:text-canvas [&>*>[data-variant]]:shadow-lg',
  '[&>*>[data-state=entering]]:translate-y-2 [&>*>[data-state=entering]]:opacity-0 [&>*>[data-state=leaving]]:opacity-0',
  '[&>*>[data-variant]]:motion-safe:transition-[opacity,translate] [&>*>[data-variant]]:motion-safe:duration-200 [&>*>[data-no-animation]]:transition-none',
  '[&_[data-empty-tortilla-component-name=alert]]:grid [&_[data-empty-tortilla-component-name=alert]]:grid-cols-[1fr_auto_auto] [&_[data-empty-tortilla-component-name=alert]]:items-center [&_[data-empty-tortilla-component-name=alert]]:gap-x-1',
  '[&_[data-part=icon]:empty]:hidden [&_[data-part=description]:empty]:hidden [&_[data-part=actions]:empty]:hidden [&_[data-part=progress-bar]]:hidden',
  '[&_[data-part=title]]:col-start-1 [&_[data-part=title]]:row-start-1 [&_[data-part=title]]:py-1.5 [&_[data-part=title]]:pe-2 [&_[data-part=title]]:font-medium',
  '[&_[data-part=description]]:col-start-1 [&_[data-part=description]]:row-start-2 [&_[data-part=description]]:pb-1.5 [&_[data-part=description]]:text-[13px] [&_[data-part=description]]:leading-snug',
  '[&_[data-part=actions]]:col-start-2 [&_[data-part=actions]]:row-start-1',
  '[&_[data-part=close-button]]:col-start-3 [&_[data-part=close-button]]:row-start-1 [&_[data-part=close-button]]:grid [&_[data-part=close-button]]:size-8 [&_[data-part=close-button]]:place-items-center [&_[data-part=close-button]]:rounded-full [&_[data-part=close-button]]:leading-none',
  '[&_[data-part=close-button]]:hover:bg-fg-hover [&_[data-part=close-button]]:focus-visible:outline-2 [&_[data-part=close-button]]:focus-visible:outline-offset-2 [&_[data-part=close-button]]:focus-visible:outline-canvas',
];
const TW_SNACKBAR_ACTION =
  'inline-flex h-8 items-center rounded-md px-2.5 text-sm font-semibold hover:bg-fg-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-canvas';

const snackbarButtons = (root: string, cls: { row: string; button: string }) => html`
  <div class=${cls.row}>
    <button
      type="button"
      class=${cls.button}
      @click=${async (e: Event) =>
        (await providerOf(e, root)).add({ heading: 'Message archived', actionLabel: 'Undo' })}
    >
      Archive message
    </button>
    <button
      type="button"
      class=${cls.button}
      @click=${async (e: Event) =>
        (await providerOf(e, root)).add({ heading: 'Link copied to clipboard' })}
    >
      Copy link
    </button>
  </div>
`;

const snackbarPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const provider = canvasElement.querySelector<ProviderEl>('empty-tortilla-toast-provider')!;
  await provider.componentOnReady?.();
  await provider.add({ heading: 'Message archived', actionLabel: 'Undo' });
  await provider.add({ heading: 'Link copied to clipboard', duration: 0 });
  await waitFor(() =>
    expect(
      canvasElement.querySelectorAll('[data-empty-tortilla-component-name="toast"]'),
    ).toHaveLength(2),
  );
  expect(
    canvasElement.querySelector('[data-empty-tortilla-component-name="toast-provider"]'),
  ).toHaveAttribute('data-placement', 'bottom-center');
};

export const TailwindSnackbar: Story = {
  name: 'Tailwind — Snackbar',
  parameters: { tailwind: true },
  args: {
    placement: 'bottom-center',
    maxVisible: 3,
    defaultDuration: 5000,
    outerClass: TW_SNACKBARS.join(' '),
    actionButtonClass: TW_SNACKBAR_ACTION,
  },
  render: (args) => html`
    <div class="tw-snackbar-demo" style="min-height:200px">
      ${snackbarButtons('.tw-snackbar-demo', { row: 'flex flex-wrap gap-2', button: TW_BUTTON })}
      <empty-tortilla-toast-provider
        .live=${args.live ?? 'polite'}
        .placement=${args.placement ?? 'bottom-center'}
        .maxVisible=${args.maxVisible}
        .defaultDuration=${args.defaultDuration}
        .outerClass=${args.outerClass}
        ?disable-animations=${Boolean(args.disableAnimations)}
        .regionLabel=${args.regionLabel ?? 'Notifications'}
        .pauseOnInteraction=${args.pauseOnInteraction ?? true}
        .pauseOnWindowBlur=${args.pauseOnWindowBlur ?? true}
        .hotkey=${args.hotkey ?? 'F6'}
        .actionButtonClass=${args.actionButtonClass}
        .toastClass=${args.toastClass}
        .iconClass=${args.iconClass}
        .titleClass=${args.titleClass}
        .descriptionClass=${args.descriptionClass}
        .closeButtonClass=${args.closeButtonClass}
        .progressBarClass=${args.progressBarClass}
        .closeLabel=${args.closeLabel}
      ></empty-tortilla-toast-provider>
    </div>
  `,
  play: inTestRunner(snackbarPlay),
};

export const CSSSnackbar: Story = {
  name: 'CSS — Snackbar',
  // No Tailwind at all: these rules are the whole design, ready to paste into your own
  // stylesheet.
  parameters: { tailwind: false },
  args: {
    placement: 'bottom-center',
    maxVisible: 3,
    defaultDuration: 5000,
  },
  render: (args) => html`
    <style>
      .css-snackbars .toast-triggers {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }
      .css-snackbars .toast-trigger {
        display: inline-flex;
        align-items: center;
        box-sizing: border-box;
        height: 36px;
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
      .css-snackbars .toast-trigger:hover {
        background: var(--demo-muted);
      }
      .css-snackbars .toast-trigger:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .css-snackbars [data-empty-tortilla-component-name='toast-provider'] {
        position: fixed;
        z-index: 50;
        display: flex;
        flex-direction: column;
        gap: 8px;
        width: min(384px, calc(100vw - 32px));
        border-radius: var(--demo-radius-xl);
      }
      .css-snackbars [data-placement^='top'] {
        top: 16px;
      }
      .css-snackbars [data-placement^='bottom'] {
        bottom: 16px;
      }
      .css-snackbars [data-placement$='left'] {
        left: 16px;
      }
      .css-snackbars [data-placement$='right'] {
        right: 16px;
      }
      .css-snackbars [data-placement$='center'] {
        left: 50%;
        translate: -50% 0;
      }
      /* Focus brought in by the hotkey lands on the region itself: show where it went. */
      .css-snackbars [data-empty-tortilla-component-name='toast-provider']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 4px;
      }
      /* A snackbar: one line on the inverse surface. */
      .css-snackbars [data-empty-tortilla-component-name='toast'] {
        box-sizing: border-box;
        padding-block: 8px;
        padding-inline: 16px 8px;
        border-radius: var(--demo-radius-lg);
        background: var(--demo-fg);
        box-shadow: var(--demo-shadow-lg);
        color: var(--demo-bg);
        font-size: 14px;
        line-height: 20px;
      }
      .css-snackbars [data-empty-tortilla-component-name='toast'][data-state='entering'] {
        opacity: 0;
        translate: 0 8px;
      }
      .css-snackbars [data-empty-tortilla-component-name='toast'][data-state='leaving'] {
        opacity: 0;
      }
      @media (prefers-reduced-motion: no-preference) {
        .css-snackbars [data-empty-tortilla-component-name='toast']:not([data-no-animation]) {
          transition:
            opacity 0.2s cubic-bezier(0.4, 0, 0.2, 1),
            translate 0.2s cubic-bezier(0.4, 0, 0.2, 1);
        }
      }
      /* The title takes the line, the action and the dismiss button sit at its end; a
         description, when there is one, goes under the title. */
      .css-snackbars [data-empty-tortilla-component-name='alert'] {
        display: grid;
        grid-template-columns: 1fr auto auto;
        align-items: center;
        column-gap: 4px;
      }
      .css-snackbars [data-part='icon']:empty,
      .css-snackbars [data-part='description']:empty,
      .css-snackbars [data-part='actions']:empty,
      .css-snackbars [data-part='progress-bar'] {
        display: none;
      }
      .css-snackbars [data-part='title'] {
        grid-column: 1;
        grid-row: 1;
        padding-block: 6px;
        padding-inline-end: 8px;
        font-weight: 500;
      }
      .css-snackbars [data-part='description'] {
        grid-column: 1;
        grid-row: 2;
        padding-bottom: 6px;
        font-size: 13px;
        line-height: 1.375;
      }
      .css-snackbars [data-part='actions'] {
        grid-column: 2;
        grid-row: 1;
      }
      .css-snackbars [data-part='action-button'],
      .css-snackbars [data-part='close-button'] {
        box-sizing: border-box;
        margin: 0;
        border: 0;
        background: transparent;
        color: inherit;
        font: inherit;
        cursor: pointer;
      }
      .css-snackbars [data-part='action-button'] {
        display: inline-flex;
        align-items: center;
        height: 32px;
        padding: 0 10px;
        border-radius: var(--demo-radius);
        font-weight: 600;
      }
      .css-snackbars [data-part='close-button'] {
        grid-column: 3;
        grid-row: 1;
        display: grid;
        place-items: center;
        width: 32px;
        height: 32px;
        padding: 0;
        border-radius: 9999px;
        line-height: 1;
      }
      /* On the inverse surface: a hover fill and a focus ring that show on it. */
      .css-snackbars [data-part='action-button']:hover,
      .css-snackbars [data-part='close-button']:hover {
        background: var(--demo-fg-hover);
      }
      .css-snackbars [data-part='action-button']:focus-visible,
      .css-snackbars [data-part='close-button']:focus-visible {
        outline: 2px solid var(--demo-bg);
        outline-offset: 2px;
      }
    </style>
    <div class="css-snackbars" style="min-height:200px">
      ${snackbarButtons('.css-snackbars', { row: 'toast-triggers', button: 'toast-trigger' })}
      <empty-tortilla-toast-provider
        .live=${args.live ?? 'polite'}
        .placement=${args.placement ?? 'bottom-center'}
        .maxVisible=${args.maxVisible}
        .defaultDuration=${args.defaultDuration}
        .outerClass=${args.outerClass}
        ?disable-animations=${Boolean(args.disableAnimations)}
        .regionLabel=${args.regionLabel ?? 'Notifications'}
        .pauseOnInteraction=${args.pauseOnInteraction ?? true}
        .pauseOnWindowBlur=${args.pauseOnWindowBlur ?? true}
        .hotkey=${args.hotkey ?? 'F6'}
        .actionButtonClass=${args.actionButtonClass}
        .toastClass=${args.toastClass}
        .iconClass=${args.iconClass}
        .titleClass=${args.titleClass}
        .descriptionClass=${args.descriptionClass}
        .closeButtonClass=${args.closeButtonClass}
        .progressBarClass=${args.progressBarClass}
        .closeLabel=${args.closeLabel}
      ></empty-tortilla-toast-provider>
    </div>
  `,
  play: inTestRunner(snackbarPlay),
};
