import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Layout/Aspect Ratio',
  component: 'empty-tortilla-aspect-ratio',
  tags: ['autodocs'],
  args: {
    ratio: '1 / 1',
  },
  argTypes: {
    ratio: { control: 'text' },
    outerClass: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

// ── Default (1:1) ──────────────────────────────────────────────────────────

/**
 * Bare by design: the component paints nothing, so what you see is a line of text in an
 * invisible box. The ratio shows only in that box's size — 200 × 200 here, which the play
 * measures. The one exception is the 200px-wide parent: the box takes its width from its
 * parent, so without one it would be as wide, and as tall, as the canvas.
 */
export const Default: Story = {
  args: { ratio: '1 / 1' },
  render: (args) => html`
    <!-- default-unstyled-exception: a sized parent, since the box takes its width from it and its height from the ratio -->
    <div style="inline-size: 200px">
      <empty-tortilla-aspect-ratio .ratio=${args.ratio ?? '1 / 1'} .outerClass=${args.outerClass}>
        Slotted content
      </empty-tortilla-aspect-ratio>
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const box = canvasElement
      .querySelector('[data-empty-tortilla-component-name="aspect-ratio"]')!
      .getBoundingClientRect();
    expect(Math.round(box.width)).toBe(200);
    expect(Math.round(box.height)).toBe(200);
  }),
};

// ── 16 / 9 ─────────────────────────────────────────────────────────────────

export const SixteenNine: Story = {
  name: '16 / 9 (video)',
  args: { ratio: '16 / 9', outerClass: 'ar-demo' },
  render: (args) => html`
    <div style="width: 320px; max-width: 100%;">
      <empty-tortilla-aspect-ratio
        .ratio=${args.ratio ?? '16 / 9'}
        .outerClass=${args.outerClass ?? 'ar-demo'}
      >
        <div class="ar-fill">16 / 9</div>
      </empty-tortilla-aspect-ratio>
      <style>
        .ar-demo {
          background: var(--demo-muted);
          border-radius: var(--demo-radius-lg);
          overflow: hidden;
        }
        .ar-fill {
          position: absolute;
          inset: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          color: var(--demo-on-accent);
          font-size: 14px;
          line-height: 20px;
          font-weight: 600;
          background: linear-gradient(135deg, var(--demo-accent), var(--demo-accent-hover));
        }
      </style>
    </div>
  `,
};

// ── With image ─────────────────────────────────────────────────────────────

export const WithImage: Story = {
  args: { ratio: '4 / 3', outerClass: 'ar-img' },
  render: (args) => html`
    <div style="width: 320px; max-width: 100%;">
      <empty-tortilla-aspect-ratio
        .ratio=${args.ratio ?? '4 / 3'}
        .outerClass=${args.outerClass ?? 'ar-img'}
      >
        <img
          src="https://images.unsplash.com/photo-1506619216599-9d16d0903dfd?w=800"
          alt="Landscape"
        />
      </empty-tortilla-aspect-ratio>
      <style>
        .ar-img {
          border-radius: var(--demo-radius-lg);
          overflow: hidden;
        }
        .ar-img img {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          object-fit: cover;
        }
      </style>
    </div>
  `,
};

// ── Tailwind styled ────────────────────────────────────────────────────────
// Gallery story: 3 instances for visual comparison. The first is bound to
// args so Controls has a real effect; the other two are fixed comparison
// context — that's the only part a single args object can't represent.

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    ratio: '1 / 1',
    outerClass: 'rounded-lg bg-gradient-to-br from-accent to-accent-hover',
  },
  render: (args) => html`
    <div class="grid grid-cols-3 gap-4" style="width: 480px; max-width: 100%;">
      <empty-tortilla-aspect-ratio
        .ratio=${args.ratio ?? '1 / 1'}
        .outerClass=${args.outerClass ?? 'rounded-lg bg-gradient-to-br from-accent to-accent-hover'}
      ></empty-tortilla-aspect-ratio>
      <empty-tortilla-aspect-ratio
        ratio="1 / 1"
        outer-class="rounded-lg bg-gradient-to-br from-info to-info-fg"
      ></empty-tortilla-aspect-ratio>
      <empty-tortilla-aspect-ratio
        ratio="1 / 1"
        outer-class="rounded-lg bg-gradient-to-br from-success to-success-fg"
      ></empty-tortilla-aspect-ratio>
    </div>
  `,
};

// ── CSS styled ─────────────────────────────────────────────────────────────
// The same gallery as the Tailwind twin: the first tile is bound to args, the other two are
// fixed comparison context.

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  args: { ratio: '1 / 1' },
  render: (args) => html`
    <style>
      .css-ar-demo {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 16px;
        width: 480px;
        max-width: 100%;
      }
      .css-ar-demo [data-empty-tortilla-component-name='aspect-ratio'] {
        border-radius: var(--demo-radius-lg);
        background: linear-gradient(to bottom right, var(--demo-accent), var(--demo-accent-hover));
      }
      .css-ar-demo .info [data-empty-tortilla-component-name='aspect-ratio'] {
        background: linear-gradient(to bottom right, var(--demo-info), var(--demo-info-fg));
      }
      .css-ar-demo .success [data-empty-tortilla-component-name='aspect-ratio'] {
        background: linear-gradient(to bottom right, var(--demo-success), var(--demo-success-fg));
      }
    </style>
    <div class="css-ar-demo">
      <empty-tortilla-aspect-ratio
        .ratio=${args.ratio ?? '1 / 1'}
        .outerClass=${args.outerClass}
      ></empty-tortilla-aspect-ratio>
      <empty-tortilla-aspect-ratio class="info" ratio="1 / 1"></empty-tortilla-aspect-ratio>
      <empty-tortilla-aspect-ratio class="success" ratio="1 / 1"></empty-tortilla-aspect-ratio>
    </div>
  `,
};

// ── Styled: media (Tailwind / CSS pair) ────────────────────────────────────
// What the component is for: a frame that holds its shape before the media loads. The
// children are absolutely positioned inside it — a poster, a play button, a duration chip —
// so the card below never jumps when the real thumbnail arrives.

const PLAY_ICON = html`<svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor">
  <path d="M8 5.5v13l10.5-6.5Z" />
</svg>`;

export const TailwindMedia: Story = {
  name: 'Tailwind — Video thumbnail',
  parameters: { tailwind: true },
  args: { ratio: '16 / 9', outerClass: 'bg-gradient-to-br from-accent to-info' },
  render: (args) => html`
    <article
      class="w-[320px] max-w-full overflow-hidden rounded-lg border border-line bg-surface font-sans shadow-sm"
    >
      <empty-tortilla-aspect-ratio .ratio=${args.ratio ?? '16 / 9'} .outerClass=${args.outerClass}>
        <button
          type="button"
          aria-label="Play: Building a design system"
          class="absolute inset-0 m-auto flex size-12 items-center justify-center rounded-full bg-surface text-fg shadow-md hover:bg-muted focus-visible:shadow-[0_0_0_2px_var(--demo-surface)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&_svg]:block [&_svg]:size-6"
        >
          ${PLAY_ICON}
        </button>
        <span
          class="absolute end-2 bottom-2 rounded-sm bg-fg px-1.5 py-0.5 text-xs font-medium text-canvas"
          >12:48</span
        >
      </empty-tortilla-aspect-ratio>
      <div class="p-4">
        <h3 class="text-sm font-semibold text-fg">Building a design system</h3>
        <p class="mt-1 text-xs text-fg-subtle">Design team · 2 days ago</p>
      </div>
    </article>
  `,
};

export const CSSMedia: Story = {
  name: 'CSS — Video thumbnail',
  parameters: { tailwind: false },
  args: { ratio: '16 / 9' },
  render: (args) => html`
    <style>
      .ar-video {
        box-sizing: border-box;
        inline-size: 320px;
        max-inline-size: 100%;
        overflow: hidden;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-sm);
        font-family: ui-sans-serif, system-ui, sans-serif;
      }
      .ar-video [data-empty-tortilla-component-name='aspect-ratio'] {
        background: linear-gradient(to bottom right, var(--demo-accent), var(--demo-info));
      }
      .ar-video .play {
        position: absolute;
        inset: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        inline-size: 48px;
        block-size: 48px;
        margin: auto;
        padding: 0;
        border: 0;
        border-radius: 9999px;
        background: var(--demo-surface);
        color: var(--demo-fg);
        box-shadow: var(--demo-shadow);
        cursor: pointer;
      }
      .ar-video .play:hover {
        background: var(--demo-muted);
      }
      /* The ring sits on the media, where the accent gradient would swallow it: a surface
         halo fills the offset so the ring always has a plain edge beside it. */
      .ar-video .play:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
        box-shadow: 0 0 0 2px var(--demo-surface);
      }
      .ar-video .play svg {
        display: block;
        inline-size: 24px;
        block-size: 24px;
      }
      .ar-video .duration {
        position: absolute;
        inset-inline-end: 8px;
        inset-block-end: 8px;
        padding: 2px 6px;
        border-radius: var(--demo-radius-sm);
        background: var(--demo-fg);
        color: var(--demo-bg);
        font-size: 12px;
        line-height: 16px;
        font-weight: 500;
      }
      .ar-video .body {
        padding: 16px;
      }
      .ar-video h3 {
        margin: 0;
        font-size: 14px;
        line-height: 20px;
        font-weight: 600;
        color: var(--demo-fg);
      }
      .ar-video .meta {
        margin: 4px 0 0;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
    </style>
    <article class="ar-video">
      <empty-tortilla-aspect-ratio .ratio=${args.ratio ?? '16 / 9'} .outerClass=${args.outerClass}>
        <button type="button" class="play" aria-label="Play: Building a design system">
          ${PLAY_ICON}
        </button>
        <span class="duration">12:48</span>
      </empty-tortilla-aspect-ratio>
      <div class="body">
        <h3>Building a design system</h3>
        <p class="meta">Design team · 2 days ago</p>
      </div>
    </article>
  `,
};
