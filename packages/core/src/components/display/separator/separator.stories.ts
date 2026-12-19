import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, within } from 'storybook/test';
import { inTestRunner, themeColor } from '../../../story-utils';

const meta: Meta = {
  title: 'Display/Separator',
  component: 'empty-tortilla-separator',
  tags: ['autodocs'],
  args: {
    decorative: true,
    orientation: 'horizontal',
  },
  argTypes: {
    orientation: { control: 'select', options: ['horizontal', 'vertical'] },
    decorative: { control: 'boolean' },
    outerClass: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

/** Every prop bound through args so any story's Controls panel works. */
const renderSeparator = (args: Record<string, any>) => html`
  <empty-tortilla-separator
    .orientation=${args.orientation ?? 'horizontal'}
    .decorative=${args.decorative}
    .outerClass=${args.outerClass}
  ></empty-tortilla-separator>
`;

// ── Unstyled ───────────────────────────────────────────────────────────────
// Nothing is visible here, and that is the honest result: a separator with no
// stylesheet is a zero-height element. What the component actually contributes
// is in the DOM — `data-orientation`, and either `role="separator"` or
// `role="none"` depending on `decorative` — which is what these stories assert.
// The rule you would draw from it is in the styled pair at the bottom.

/**
 * Bare by design: with no stylesheet a separator is a zero-height element, so the canvas is
 * blank. What it adds is in the DOM — `data-orientation`, and `role="none"` while `decorative`, so screen readers skip it.
 * The styled stories below draw the rule.
 */
export const Default: Story = {
  args: { orientation: 'horizontal', decorative: true },
  render: (args) => renderSeparator(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const sep = canvasElement.querySelector('[data-empty-tortilla-component-name="separator"]')!;
    expect(sep).toHaveAttribute('data-orientation', 'horizontal');
    // Decorative: out of the accessibility tree entirely, so a screen reader does
    // not announce a divider that is only there to look like one.
    expect(sep).toHaveAttribute('role', 'none');
  }),
};

/**
 * The separator sits between "Left" and "Right" but draws nothing until you style it; it carries
 * `data-orientation="vertical"` for your CSS to key off.
 */
export const Vertical: Story = {
  args: { orientation: 'vertical', decorative: true },
  render: (args) => html`
    <div style="display:flex;align-items:stretch;height:60px;gap:12px">
      <span>Left</span>
      ${renderSeparator(args)}
      <span>Right</span>
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const sep = canvasElement.querySelector('[data-empty-tortilla-component-name="separator"]')!;
    expect(sep).toHaveAttribute('data-orientation', 'vertical');
  }),
};

/**
 * With `decorative` off the separator is a real structural break: `role="separator"`, so screen
 * readers announce it between the two paragraphs. Still blank until styled.
 */
export const Semantic: Story = {
  name: 'Semantic (role="separator")',
  args: { orientation: 'horizontal', decorative: false },
  render: (args) => html`
    <p>Paragraph above.</p>
    ${renderSeparator(args)}
    <p>Paragraph below.</p>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // Not decorative: this one is a real structural break, so it is announced.
    // No `aria-orientation` — horizontal is the role's own default, and spelling
    // out a default is noise in the accessibility tree.
    const sep = canvas.getByRole('separator');
    expect(sep).toHaveAttribute('data-orientation', 'horizontal');
    expect(sep).not.toHaveAttribute('aria-orientation');
  }),
};

// ── Styled (Tailwind / CSS pair) ───────────────────────────────────────────
// One rule does it in both directions, keyed off `data-orientation` rather than
// off a second class, so a consumer switching the prop does not also have to
// switch the styling.

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: { orientation: 'horizontal', decorative: true },
  render: (args) => html`
    <div
      class="flex w-72 max-w-full flex-col gap-4 font-sans text-sm text-fg has-[[data-orientation=vertical]]:flex-row"
    >
      <div>Account settings</div>
      ${renderSeparator({
        ...args,
        // Vertical: the element stretches with its row, and the rule fills the element.
        outerClass:
          'block bg-line data-[orientation=horizontal]:h-px data-[orientation=vertical]:h-full data-[orientation=vertical]:w-px',
      })}
      <div>Notifications</div>
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const sep = canvasElement.querySelector<HTMLElement>(
      '[data-empty-tortilla-component-name="separator"]',
    )!;
    expect(Math.round(sep.getBoundingClientRect().height)).toBe(1);
  }),
};

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  // No Tailwind at all: these rules are the whole design.
  parameters: { tailwind: false },
  args: { orientation: 'horizontal', decorative: true, outerClass: 'sep-rule' },
  render: (args) => html`
    <style>
      .sep-demo {
        inline-size: 18rem;
        max-inline-size: 100%;
        font-family: ui-sans-serif, system-ui, sans-serif;
        font-size: 14px;
        line-height: calc(20 / 14);
        color: var(--demo-fg);
      }
      /* A vertical rule needs a row to stand in. */
      .sep-demo:has(.sep-rule[data-orientation='vertical']) {
        display: flex;
      }
      .sep-demo .sep-rule {
        display: block;
        background: var(--demo-line);
      }
      .sep-demo .sep-rule[data-orientation='horizontal'] {
        block-size: 1px;
        margin-block: 16px;
      }
      /* Vertical: the element stretches with its row, and the rule fills the element. */
      .sep-demo .sep-rule[data-orientation='vertical'] {
        inline-size: 1px;
        block-size: 100%;
        margin-inline: 16px;
      }
    </style>
    <div class="sep-demo">
      <div>Account settings</div>
      ${renderSeparator(args)}
      <div>Notifications</div>
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const sep = canvasElement.querySelector<HTMLElement>('.sep-rule')!;
    // The rule is the theme's separator colour, whichever theme the canvas is in.
    expect(getComputedStyle(sep).backgroundColor).toBe(themeColor('--demo-line'));
    expect(Math.round(sep.getBoundingClientRect().height)).toBe(1);
  }),
};

// ── Styled, vertical (Tailwind / CSS pair) ─────────────────────────────────
// The other layout: short upright rules between the items of a row — an article's meta line.
// The rule takes its height from the row's text rather than from a fixed parent, and the row
// wraps on a narrow screen instead of scrolling.

export const TailwindVertical: Story = {
  name: 'Tailwind — Vertical',
  parameters: { tailwind: true },
  args: {
    orientation: 'vertical',
    decorative: true,
    outerClass:
      'block bg-line data-[orientation=horizontal]:h-px data-[orientation=horizontal]:w-full data-[orientation=vertical]:h-4 data-[orientation=vertical]:w-px',
  },
  render: (args) => html`
    <div
      class="flex max-w-full flex-wrap items-center gap-x-3 gap-y-1 font-sans text-sm text-fg-muted"
    >
      <span class="font-medium text-fg">Mara Okafor</span>
      ${renderSeparator(args)}
      <span>12 November 2026</span>
      ${renderSeparator(args)}
      <span>6 min read</span>
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const seps = canvasElement.querySelectorAll<HTMLElement>(
      '[data-empty-tortilla-component-name="separator"]',
    );
    expect(seps).toHaveLength(2);
    expect(seps[0]).toHaveAttribute('data-orientation', 'vertical');
    expect(Math.round(seps[0]!.getBoundingClientRect().width)).toBe(1);
  }),
};

export const CSSVertical: Story = {
  name: 'CSS — Vertical',
  parameters: { tailwind: false },
  args: { orientation: 'vertical', decorative: true, outerClass: 'sep-meta-rule' },
  render: (args) => html`
    <style>
      .sep-meta {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 4px 12px;
        max-inline-size: 100%;
        font-family: ui-sans-serif, system-ui, sans-serif;
        font-size: 14px;
        line-height: calc(20 / 14);
        color: var(--demo-fg-muted);
      }
      .sep-meta .sep-meta-author {
        font-weight: 500;
        color: var(--demo-fg);
      }
      .sep-meta .sep-meta-rule {
        display: block;
        background: var(--demo-line);
      }
      .sep-meta .sep-meta-rule[data-orientation='vertical'] {
        inline-size: 1px;
        block-size: 16px;
      }
      .sep-meta .sep-meta-rule[data-orientation='horizontal'] {
        inline-size: 100%;
        block-size: 1px;
      }
    </style>
    <div class="sep-meta">
      <span class="sep-meta-author">Mara Okafor</span>
      ${renderSeparator(args)}
      <span>12 November 2026</span>
      ${renderSeparator(args)}
      <span>6 min read</span>
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const sep = canvasElement.querySelector<HTMLElement>('.sep-meta-rule')!;
    expect(sep).toHaveAttribute('data-orientation', 'vertical');
    expect(getComputedStyle(sep).backgroundColor).toBe(themeColor('--demo-line'));
    expect(Math.round(sep.getBoundingClientRect().width)).toBe(1);
  }),
};
