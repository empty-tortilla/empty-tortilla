import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Feedback/Skeleton',
  component: 'empty-tortilla-skeleton',
  tags: ['autodocs'],
  args: {
    live: 'polite',
    disableAnimations: false,
    height: '12px',
    loadingLabel: 'Loading',
    variant: 'text',
    width: '200px',
  },
  argTypes: {
    live: { control: 'select', options: ['polite', 'assertive', 'off'] },
    variant: { control: 'select', options: ['text', 'circle', 'rect'] },
    width: { control: 'text' },
    height: { control: 'text' },
    loadingLabel: { control: 'text' },
    disableAnimations: { control: 'boolean' },
    outerClass: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

// ── Default ────────────────────────────────────────────────────────────────

/**
 * Bare by design: an empty inline box with its width and height, a `role="status"` and the
 * hidden loading label. With no fill it shows nothing at all, which is what the library
 * contributes; the styled pair below gives it the muted fill and the pulse.
 */
export const Default: Story = {
  args: { variant: 'text', width: '200px', height: '12px' },
  render: (args) => html`
    <empty-tortilla-skeleton
      .live=${args.live ?? 'polite'}
      .variant=${args.variant ?? 'text'}
      .width=${args.width ?? '200px'}
      .height=${args.height ?? '12px'}
      .loadingLabel=${args.loadingLabel}
      ?disable-animations=${Boolean(args.disableAnimations)}
      .outerClass=${args.outerClass}
    ></empty-tortilla-skeleton>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const el = canvasElement.querySelector(
      'empty-tortilla-skeleton [data-empty-tortilla-component-name="skeleton"]',
    )!;
    expect(el.getAttribute('role')).toBe('status');
  }),
};

// ── Styled (Tailwind / CSS pair) ───────────────────────────────────────────
// The same card-loading mockup twice: an avatar, two lines of text and a media block, each a
// skeleton on the theme's muted fill. The pulse runs only when the reader has not asked for
// reduced motion (WCAG 2.3.3), and the component's own `data-no-animation` — the
// `disableAnimations` control — switches it off on top of that.
//
// Gallery stories: one instance, the avatar, is bound to args so Controls has a real effect; the
// rest stay fixed to keep the mockup's proportions coherent.

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    variant: 'circle',
    width: '40px',
    height: '40px',
    outerClass:
      'block rounded-full bg-muted motion-safe:animate-pulse data-[no-animation]:animate-none',
  },
  render: (args) => html`
    <div class="flex w-64 max-w-full flex-col gap-3">
      <div class="flex items-center gap-3">
        <empty-tortilla-skeleton
          .live=${args.live ?? 'polite'}
          class="block shrink-0"
          .variant=${args.variant ?? 'circle'}
          .width=${args.width ?? '40px'}
          .height=${args.height ?? '40px'}
          .loadingLabel=${args.loadingLabel}
          ?disable-animations=${Boolean(args.disableAnimations)}
          .outerClass=${args.outerClass ??
          'block rounded-full bg-muted motion-safe:animate-pulse data-[no-animation]:animate-none'}
        ></empty-tortilla-skeleton>
        <div class="flex min-w-0 flex-1 flex-col gap-2">
          <empty-tortilla-skeleton
            .live=${args.live ?? 'polite'}
            class="block"
            width="100%"
            height="12px"
            outer-class="block rounded-sm bg-muted motion-safe:animate-pulse"
          ></empty-tortilla-skeleton>
          <empty-tortilla-skeleton
            .live=${args.live ?? 'polite'}
            class="block"
            width="60%"
            height="10px"
            outer-class="block rounded-sm bg-muted motion-safe:animate-pulse"
          ></empty-tortilla-skeleton>
        </div>
      </div>
      <empty-tortilla-skeleton
        .live=${args.live ?? 'polite'}
        class="block"
        variant="rect"
        width="100%"
        height="120px"
        outer-class="block rounded-lg bg-muted motion-safe:animate-pulse"
      ></empty-tortilla-skeleton>
    </div>
  `,
};

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  // No Tailwind at all: these rules are the whole design, ready to paste into your own
  // stylesheet.
  parameters: { tailwind: false },
  args: { variant: 'circle', width: '40px', height: '40px' },
  render: (args) => html`
    <style>
      .css-skel-demo {
        display: flex;
        flex-direction: column;
        gap: 12px;
        width: 256px;
        max-width: 100%;
      }
      .css-skel-demo .css-skel-row {
        display: flex;
        align-items: center;
        gap: 12px;
      }
      .css-skel-demo .css-skel-lines {
        display: flex;
        flex: 1;
        flex-direction: column;
        gap: 8px;
        min-width: 0;
      }
      .css-skel-demo empty-tortilla-skeleton {
        display: block;
        flex: none;
        max-width: 100%;
      }
      .css-skel-demo [data-empty-tortilla-component-name='skeleton'] {
        display: block;
        max-width: 100%;
        border-radius: var(--demo-radius-sm);
        background: var(--demo-muted);
      }
      .css-skel-demo [data-empty-tortilla-component-name='skeleton'][data-variant='circle'] {
        border-radius: 9999px;
      }
      .css-skel-demo [data-empty-tortilla-component-name='skeleton'][data-variant='rect'] {
        border-radius: var(--demo-radius-lg);
      }
      @media (prefers-reduced-motion: no-preference) {
        .css-skel-demo [data-empty-tortilla-component-name='skeleton']:not([data-no-animation]) {
          animation: css-skel-pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
        }
      }
      @keyframes css-skel-pulse {
        50% {
          opacity: 0.5;
        }
      }
    </style>
    <div class="css-skel-demo">
      <div class="css-skel-row">
        <empty-tortilla-skeleton
          .live=${args.live ?? 'polite'}
          .variant=${args.variant ?? 'circle'}
          .width=${args.width ?? '40px'}
          .height=${args.height ?? '40px'}
          .loadingLabel=${args.loadingLabel}
          ?disable-animations=${Boolean(args.disableAnimations)}
          .outerClass=${args.outerClass}
        ></empty-tortilla-skeleton>
        <div class="css-skel-lines">
          <empty-tortilla-skeleton
            .live=${args.live ?? 'polite'}
            variant="text"
            width="100%"
            height="12px"
          ></empty-tortilla-skeleton>
          <empty-tortilla-skeleton
            .live=${args.live ?? 'polite'}
            variant="text"
            width="60%"
            height="10px"
          ></empty-tortilla-skeleton>
        </div>
      </div>
      <empty-tortilla-skeleton
        .live=${args.live ?? 'polite'}
        variant="rect"
        width="100%"
        height="120px"
      ></empty-tortilla-skeleton>
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getAllByRole('status').length).toBeGreaterThan(0);
  }),
};
