import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Layout/Bleed',
  component: 'empty-tortilla-bleed',
  tags: ['autodocs'],
  argTypes: {
    inline: { control: 'text' },
    block: { control: 'text' },
    outerClass: { control: 'text' },
  },
};
export default meta;
type Story = StoryObj;

const render = (args: Record<string, any>, content: unknown) => html`
  <empty-tortilla-bleed .inline=${args.inline} .block=${args.block} .outerClass=${args.outerClass}>
    ${content}
  </empty-tortilla-bleed>
`;

/**
 * The container's padding is drawn as a visible rose band (a tint of a categorical hue) so the
 * effect is legible at a glance: anything sitting in the surface-coloured area is respecting the
 * padding, anything crossing into the rose is bleeding through it. Without that, the component looks like it does nothing.
 */
const DEMO_CSS = html`
  <style>
    .bleed-demo {
      display: flex;
      flex-wrap: wrap;
      gap: 24px;
      align-items: flex-start;
      font-size: 14px;
      line-height: 20px;
      color: var(--demo-fg-muted);
    }
    .bleed-card {
      position: relative;
      box-sizing: border-box;
      width: 280px;
      max-width: 100%;
      padding: 24px;
      border-radius: var(--demo-radius-lg);
      border: 1px solid var(--demo-line);
      background: color-mix(in srgb, var(--demo-cat-4) 18%, var(--demo-surface));
      overflow: hidden;
    }
    /* The surface-coloured inner area is exactly the content box, so the rose that shows through IS the
       padding — nothing here is a drawn approximation of it. */
    .bleed-card::before {
      content: '';
      position: absolute;
      inset: 24px;
      background: var(--demo-surface);
      z-index: 0;
    }
    .bleed-card > * {
      position: relative;
      z-index: 1;
    }
    .bleed-caption {
      margin: 0 0 8px;
      font-size: 12px;
      line-height: 16px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--demo-fg-subtle);
    }
    .bleed-band {
      background: var(--demo-accent);
      color: var(--demo-on-accent);
      padding: 8px 24px;
      font-size: 12px;
      line-height: 16px;
      font-weight: 500;
      text-align: center;
    }
    .bleed-prose {
      margin: 12px 0 0;
    }
  </style>
`;

// ── The point of the component ─────────────────────────────────────────────

/**
 * Bare by design: two lines of text in a padded box. The first starts at the padding; the
 * second sits in a bleed and starts 24px further out, at the box's own edge. The one
 * exception is the box's padding: a bleed only shows against padding it can cross.
 */
export const Default: Story = {
  name: 'With and without',
  args: { inline: '24px' },
  render: (args) => html`
    <!-- default-unstyled-exception: the padding the bleed crosses; with none there is nothing to see -->
    <div data-box style="padding: 24px">
      <p data-plain>Without bleed: this line starts at the padding.</p>
      ${render(args, html`<p data-bled>With bleed: this line starts at the box's edge.</p>`)}
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const box = canvasElement.querySelector<HTMLElement>('[data-box]')!.getBoundingClientRect();
    const plain = canvasElement.querySelector<HTMLElement>('[data-plain]')!.getBoundingClientRect();
    const bled = canvasElement.querySelector<HTMLElement>('[data-bled]')!.getBoundingClientRect();
    // The first respects the padding; the second reaches the box's own edge.
    expect(Math.round(plain.left - box.left)).toBeGreaterThan(20);
    expect(Math.round(bled.left - box.left)).toBeLessThanOrEqual(2);
  }),
};

export const FullBleedImage: Story = {
  name: 'A full-bleed image',
  args: { inline: '24px' },
  render: (args) => html`
    ${DEMO_CSS}
    <div class="bleed-demo">
      <div class="bleed-card">
        <p class="bleed-caption">Article card</p>
        <p class="bleed-prose" style="margin-top:0">Padded prose introduces the picture.</p>
        ${render(
          args,
          html`<div
            style="height:110px;background:linear-gradient(135deg,var(--demo-accent),var(--demo-info));display:flex;align-items:center;justify-content:center;color:var(--demo-on-accent);font-size:12px"
          >
            image, edge to edge
          </div>`,
        )}
        <p class="bleed-prose">And padded prose continues underneath it.</p>
      </div>
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const card = canvasElement.querySelector<HTMLElement>('.bleed-card')!;
    const img = canvasElement.querySelector<HTMLElement>(
      '[data-empty-tortilla-component-name="bleed"] > div',
    )!;
    expect(Math.round(img.getBoundingClientRect().width)).toBeGreaterThanOrEqual(
      Math.round(card.getBoundingClientRect().width) - 4,
    );
  }),
};

export const BothAxes: Story = {
  name: 'Both axes',
  args: { inline: '24px', block: '24px' },
  render: (args) => html`
    ${DEMO_CSS}
    <div class="bleed-demo">
      <div class="bleed-card" style="padding-bottom:0">
        <p class="bleed-caption">Inline only</p>
        ${render(
          { inline: '24px' },
          html`<div
            class="bleed-band"
            style="background:var(--demo-info);color:var(--demo-on-info)"
          >
            inline
          </div>`,
        )}
      </div>
      <div class="bleed-card" style="padding-bottom:0">
        <p class="bleed-caption">Inline and block</p>
        ${render(args, html`<div class="bleed-band">inline + block</div>`)}
      </div>
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const roots = canvasElement.querySelectorAll<HTMLElement>(
      '[data-empty-tortilla-component-name="bleed"]',
    );
    expect(roots[0]!.style.marginInline).toBe('-24px');
    expect(roots[0]!.style.marginBlock).toBe('');
    expect(roots[1]!.style.marginBlock).toBe('-24px');
  }),
};

export const RightToLeft: Story = {
  name: 'Right to left',
  args: { inline: '24px' },
  render: (args) => html`
    ${DEMO_CSS}
    <div class="bleed-demo">
      <div class="bleed-card" dir="rtl">
        <p class="bleed-caption">مع النزف</p>
        ${render(args, html`<div class="bleed-band">من الحافة إلى الحافة</div>`)}
        <p class="bleed-prose">نص محاذي داخل الحشو.</p>
      </div>
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    // margin-inline mirrors on its own — there is no physical margin-left here to get wrong,
    // so the band reaches both card edges regardless of direction.
    const card = canvasElement.querySelector<HTMLElement>('.bleed-card')!;
    const band = canvasElement.querySelector<HTMLElement>('.bleed-band')!;
    const c = card.getBoundingClientRect();
    const b = band.getBoundingClientRect();
    expect(Math.round(b.right - c.right)).toBeGreaterThanOrEqual(-4);
    expect(Math.round(c.left - b.left)).toBeGreaterThanOrEqual(-4);
  }),
};

// ── Styled (Tailwind / CSS pair) ───────────────────────────────────────────
// A card whose banner escapes the padding. The component itself takes only one
// class prop — everything visible here belongs to the card around it, which is
// the point: `bleed` contributes a negative margin and nothing else.

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: { inline: '24px' },
  render: (args) => html`
    <div
      class="w-[280px] max-w-full overflow-hidden rounded-lg border border-line bg-surface p-6 font-sans"
    >
      <p class="mb-2 text-xs font-semibold uppercase tracking-wider text-fg-subtle">
        Release notes
      </p>
      ${render(
        args,
        html`<div class="bg-accent px-6 py-2 text-center text-xs font-medium text-on-accent">
          Version 2.0 is out
        </div>`,
      )}
      <p class="mt-3 text-sm text-fg-muted">
        The banner above breaks out of the card's padding; this paragraph does not.
      </p>
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const root = canvasElement.querySelector<HTMLElement>(
      '[data-empty-tortilla-component-name="bleed"]',
    )!;
    const banner = root.querySelector<HTMLElement>('div')!;
    const card = canvasElement.querySelector<HTMLElement>('.rounded-lg')!;
    expect(root.style.marginInline).toBe('-24px');
    expect(Math.round(banner.getBoundingClientRect().width)).toBeGreaterThanOrEqual(
      Math.round(card.getBoundingClientRect().width) - 4,
    );
  }),
};

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  // No Tailwind at all: these rules are the whole design.
  parameters: { tailwind: false },
  args: { inline: '24px' },
  render: (args) => html`
    <style>
      .bleed-release {
        box-sizing: border-box;
        inline-size: 280px;
        max-inline-size: 100%;
        overflow: hidden;
        padding: 24px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        font-family: ui-sans-serif, system-ui, sans-serif;
        line-height: 1.5;
      }
      .bleed-release .eyebrow {
        margin: 0 0 8px;
        font-size: 12px;
        line-height: 16px;
        font-weight: 600;
        letter-spacing: 0.05em;
        text-transform: uppercase;
        color: var(--demo-fg-subtle);
      }
      .bleed-release .banner {
        padding: 8px 24px;
        background: var(--demo-accent);
        color: var(--demo-on-accent);
        font-size: 12px;
        line-height: 16px;
        font-weight: 500;
        text-align: center;
      }
      .bleed-release .prose {
        margin: 12px 0 0;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg-muted);
      }
    </style>
    <div class="bleed-release">
      <p class="eyebrow">Release notes</p>
      ${render(args, html`<div class="banner">Version 2.0 is out</div>`)}
      <p class="prose">
        The banner above breaks out of the card's padding; this paragraph does not.
      </p>
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const root = canvasElement.querySelector<HTMLElement>(
      '[data-empty-tortilla-component-name="bleed"]',
    )!;
    const banner = canvasElement.querySelector<HTMLElement>('.banner')!;
    const card = canvasElement.querySelector<HTMLElement>('.bleed-release')!;
    expect(root.style.marginInline).toBe('-24px');
    expect(Math.round(banner.getBoundingClientRect().width)).toBeGreaterThanOrEqual(
      Math.round(card.getBoundingClientRect().width) - 4,
    );
  }),
};

// ── Styled: both axes (Tailwind / CSS pair) ────────────────────────────────
// With `block` as well as `inline` the cover image reaches the card's top edge too: the
// negative top margin pulls it up through the padding. The bottom margin is negative as well,
// so the eyebrow below carries a 40px top margin; the two collapse to a 16px gap.

const coverPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const root = canvasElement.querySelector<HTMLElement>(
    '[data-empty-tortilla-component-name="bleed"]',
  )!;
  const cover = root.querySelector<HTMLElement>('[role="img"]')!;
  const card = root.closest<HTMLElement>('article')!;
  expect(root.style.marginInline).toBe('-24px');
  expect(root.style.marginBlock).toBe('-24px');
  const c = card.getBoundingClientRect();
  const i = cover.getBoundingClientRect();
  // Flush with the card's top and both sides (inside its 1px border).
  expect(Math.round(i.top - c.top)).toBeLessThanOrEqual(2);
  expect(Math.round(i.width)).toBeGreaterThanOrEqual(Math.round(c.width) - 4);
};

export const TailwindCoverImage: Story = {
  name: 'Tailwind — Cover image (both axes)',
  parameters: { tailwind: true },
  args: { inline: '24px', block: '24px' },
  render: (args) => html`
    <article
      class="w-[280px] max-w-full overflow-hidden rounded-lg border border-line bg-surface p-6 font-sans shadow-sm"
    >
      ${render(
        args,
        html`<div
          role="img"
          aria-label="Ridge line at dawn"
          class="flex h-32 items-end bg-gradient-to-br from-accent to-info p-3 text-on-accent"
        >
          <svg aria-hidden="true" viewBox="0 0 64 24" class="h-6 w-16" fill="currentColor">
            <path d="M0 24 18 6l10 10 8-8 28 16Z" />
          </svg>
        </div>`,
      )}
      <p class="mt-10 text-xs font-semibold uppercase tracking-wider text-fg-subtle">Field guide</p>
      <h3 class="mt-1 text-base font-semibold text-fg">Ridge trail at dawn</h3>
      <p class="mt-2 text-sm text-fg-muted">
        The cover runs to the card's top and side edges; the text keeps the 24px padding.
      </p>
    </article>
  `,
  play: inTestRunner(coverPlay),
};

export const CSSCoverImage: Story = {
  name: 'CSS — Cover image (both axes)',
  parameters: { tailwind: false },
  args: { inline: '24px', block: '24px' },
  render: (args) => html`
    <style>
      .bleed-cover {
        box-sizing: border-box;
        inline-size: 280px;
        max-inline-size: 100%;
        overflow: hidden;
        padding: 24px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-sm);
        font-family: ui-sans-serif, system-ui, sans-serif;
        line-height: 1.5;
      }
      .bleed-cover .cover {
        box-sizing: border-box;
        display: flex;
        align-items: flex-end;
        block-size: 128px;
        padding: 12px;
        background: linear-gradient(to bottom right, var(--demo-accent), var(--demo-info));
        color: var(--demo-on-accent);
      }
      .bleed-cover .cover svg {
        display: block;
        inline-size: 64px;
        block-size: 24px;
      }
      /* 40px collapses with the image's -24px bottom margin into a 16px gap. */
      .bleed-cover .eyebrow {
        margin: 40px 0 0;
        font-size: 12px;
        line-height: 16px;
        font-weight: 600;
        letter-spacing: 0.05em;
        text-transform: uppercase;
        color: var(--demo-fg-subtle);
      }
      .bleed-cover h3 {
        margin: 4px 0 0;
        font-size: 16px;
        line-height: 24px;
        font-weight: 600;
        color: var(--demo-fg);
      }
      .bleed-cover .prose {
        margin: 8px 0 0;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg-muted);
      }
    </style>
    <article class="bleed-cover">
      ${render(
        args,
        html`<div class="cover" role="img" aria-label="Ridge line at dawn">
          <svg aria-hidden="true" viewBox="0 0 64 24" fill="currentColor">
            <path d="M0 24 18 6l10 10 8-8 28 16Z" />
          </svg>
        </div>`,
      )}
      <p class="eyebrow">Field guide</p>
      <h3>Ridge trail at dawn</h3>
      <p class="prose">
        The cover runs to the card's top and side edges; the text keeps the 24px padding.
      </p>
    </article>
  `,
  play: inTestRunner(coverPlay),
};
