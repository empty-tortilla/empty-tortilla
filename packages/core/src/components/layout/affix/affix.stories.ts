import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing } from 'lit';
import { expect, fn } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Layout/Affix',
  component: 'empty-tortilla-affix',
  tags: ['autodocs'],
  args: {
    disabled: false,
    offset: 0,
    onEmptyTortillaAffixChange: fn(),
  },
  argTypes: {
    offset: { control: 'number' },
    disabled: { control: 'boolean' },
    outerClass: { control: 'text' },
    contentClass: { control: 'text' },
  },
  parameters: {
    // These stories need real page height to scroll through — a fixed-height
    // docs iframe wouldn't have room to demonstrate pinning at all.
    layout: 'fullscreen',
  },
};

export default meta;
type Story = StoryObj;

/**
 * Every prop bound through args so any story's Controls panel works. `page`
 * is the styled stories' look for the text around the bar; the bare stories pass nothing.
 */
const renderAffix = (args: Record<string, any>, page = '') => html`
  <p class=${page || nothing}>
    ${args.disabled
      ? 'Scroll down — pinning is off, so the bar below scrolls away with the page.'
      : 'Scroll down — the bar below pins once it reaches the offset.'}
  </p>
  <empty-tortilla-affix
    .offset=${args.offset}
    ?disabled=${Boolean(args.disabled)}
    .outerClass=${args.outerClass}
    .contentClass=${args.contentClass}
    @emptyTortillaAffixChange="${args.onEmptyTortillaAffixChange}"
  >
    ${args.disabled ? 'I scroll away with the page' : 'I pin once scrolled past'}
  </empty-tortilla-affix>
  <!-- default-unstyled-exception: page height to scroll through, or the bar has nothing to pin against -->
  <div class=${page || nothing} style="block-size: 1500px">Keep scrolling...</div>
`;

/**
 * Bare by design: a line of text, the bar's own text and a tall block after it, in the
 * browser's own look. Scroll and the bar's text pins to the top of the frame. The one
 * exception is the tall block's height, which gives the page something to scroll through.
 */
export const Default: Story = {
  args: { offset: 0 },
  render: (args) => renderAffix(args),
  play: inTestRunner(async ({ canvasElement }) => {
    expect(
      canvasElement.querySelector('empty-tortilla-affix [data-part="content"]'),
    ).toHaveAttribute('data-state', 'default');
  }),
};

export const WithOffset: Story = {
  name: 'With a top offset',
  args: { offset: 16 },
  render: (args) => renderAffix(args),
  play: inTestRunner(async ({ canvasElement }) => {
    expect(
      canvasElement.querySelector('empty-tortilla-affix [data-part="content"]'),
    ).toHaveAttribute('data-state', 'default');
  }),
};

/** With `disabled` the bar never pins: it stays in the flow and scrolls away like any block. */
export const Disabled: Story = {
  args: { disabled: true },
  render: (args) => renderAffix(args),
  play: inTestRunner(async ({ canvasElement }) => {
    expect(
      canvasElement.querySelector('empty-tortilla-affix [data-part="content"]'),
    ).toHaveAttribute('data-state', 'default');
  }),
};

// ── Tailwind styled ────────────────────────────────────────────────────────

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    offset: 0,
    contentClass: 'bg-accent px-4 py-3 text-sm font-semibold text-on-accent shadow-lg',
  },
  render: (args) => renderAffix(args, 'm-0 p-4 text-sm text-fg-muted'),
  play: inTestRunner(async ({ canvasElement }) => {
    expect(
      canvasElement.querySelector('empty-tortilla-affix [data-part="content"]'),
    ).toHaveAttribute('data-state', 'default');
  }),
};

// ── CSS styled ─────────────────────────────────────────────────────────────

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  args: { offset: 0 },
  render: (args) => html`
    <style>
      .css-affix-demo {
        font-size: 14px;
        line-height: 20px;
      }
      .css-affix-demo .page {
        margin: 0;
        padding: 16px;
        color: var(--demo-fg-muted);
      }
      .css-affix-demo empty-tortilla-affix [data-part='content'] {
        padding: 12px 16px;
        background: var(--demo-accent);
        color: var(--demo-on-accent);
        font-weight: 600;
        box-shadow: var(--demo-shadow-lg);
      }
    </style>
    <div class="css-affix-demo">${renderAffix(args, 'page')}</div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    expect(
      canvasElement.querySelector('empty-tortilla-affix [data-part="content"]'),
    ).toHaveAttribute('data-state', 'default');
  }),
};

// ── Combined with bleed ────────────────────────────────────────────────────

/**
 * A sticky section header that runs edge to edge inside a padded article — the one place
 * `empty-tortilla-affix` and `empty-tortilla-bleed` genuinely want to be used together.
 *
 * **The nesting order matters, and getting it wrong fails quietly.** Affix measures its own
 * `[data-part="content"]` box when it pins, and freezes that width while fixed:
 *
 * - **bleed *outside* affix** (this story) — bleed widens the containing block *before* the
 *   measurement, so affix measures the full 448px and the fixed box matches what is on screen.
 * - **bleed *inside* affix** — affix measures the unbled 400px and the bled child simply
 *   overflows it by 24px on each side. It *looks* right, which is the trap: the moment
 *   anything is styled on affix's own content part — a background, a border, a shadow — that
 *   styling renders 400px wide against a 448px child, leaving a 24px notch at each end. It
 *   also breaks outright under `overflow: hidden`.
 *
 * The padding is drawn as a rose band (a tint of a categorical hue) here so the bleed is
 * visible, the same device the bleed stories use.
 */
export const StickyFullBleedHeader: Story = {
  name: 'Sticky full-bleed header',
  args: { contentClass: 'sticky-bar', offset: 0 },
  render: (args) => html`
    <style>
      .article {
        /* 400px of text plus the 24px padding on each side; border-box so max-width
           keeps the padding inside a narrow viewport. */
        box-sizing: border-box;
        width: 448px;
        max-width: 100%;
        margin: 0 auto;
        padding: 24px;
        background: color-mix(in srgb, var(--demo-cat-4) 18%, var(--demo-surface));
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg-muted);
      }
      /* A background on affix's own content part — which is exactly what exposes the wrong
         nesting, and here sits flush because the nesting is right. */
      .sticky-bar {
        background: var(--demo-accent);
        color: var(--demo-on-accent);
        padding: 8px 24px;
        font-size: 13px;
        line-height: 20px;
        font-weight: 600;
      }
    </style>
    <div class="article">
      <p style="margin:0 0 16px">Scroll down. The accent bar pins, and stays edge to edge.</p>

      <!-- bleed OUTSIDE affix: it widens the box before affix measures it. -->
      <empty-tortilla-bleed inline="24px">
        <empty-tortilla-affix
          .offset=${args.offset}
          ?disabled=${Boolean(args.disabled)}
          .outerClass=${args.outerClass}
          .contentClass=${args.contentClass ?? 'sticky-bar'}
          @emptyTortillaAffixChange="${args.onEmptyTortillaAffixChange}"
        >
          Section header — full bleed, and sticky
        </empty-tortilla-affix>
      </empty-tortilla-bleed>

      <p style="margin:16px 0 0">
        The bar above spans the article's full width, padding included, and keeps that width once it
        pins. Body copy stays inset by the same 24px.
      </p>
      <div style="height:1200px"></div>
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const article = canvasElement.querySelector<HTMLElement>('.article')!;
    const content = canvasElement.querySelector<HTMLElement>(
      'empty-tortilla-affix [data-part="content"]',
    )!;
    const a = article.getBoundingClientRect();
    const c = content.getBoundingClientRect();
    // Affix's own box — not merely a child overflowing it — spans the padded article edge to
    // edge. That is the difference between the two nestings, and the reason this one is right.
    expect(Math.round(c.width)).toBeGreaterThanOrEqual(Math.round(a.width) - 1);
    expect(Math.round(c.left)).toBeLessThanOrEqual(Math.round(a.left) + 1);
  }),
};
