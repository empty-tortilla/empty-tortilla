import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const VARIANT_OPTIONS = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'body', 'caption', 'blockquote'];

const meta: Meta = {
  title: 'Display/Text',
  component: 'empty-tortilla-text',
  tags: ['autodocs'],
  args: {
    variant: 'body',
  },
  argTypes: {
    label: { control: 'text' },
    variant: { control: 'select', options: VARIANT_OPTIONS },
    as: { control: 'text' },
    outerClass: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

/** Every prop bound through args so any story's Controls panel works. */
const renderText = (args: Record<string, any>) => html`
  <empty-tortilla-text
    .label=${args.label}
    .variant=${args.variant}
    .as=${args.as}
    .outerClass=${args.outerClass}
  ></empty-tortilla-text>
`;

// ── Default ────────────────────────────────────────────────────────────────

/**
 * Bare by design: no variant chosen, so body text rendered as a `<p>` with no styles; it looks
 * like the page's own paragraph text and the look is yours (see the styled stories).
 */
export const Default: Story = {
  args: { label: 'The quick brown fox jumps over the lazy dog.' },
  render: renderText,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // Note: label is rendered via the fallback-content path (no real slotted
    // children), which Stencil's light-DOM slot polyfill wraps in a
    // `<slot-fb>` element — `getByText(...).tagName` would resolve to that
    // wrapper, not the actual variant tag, so assert the tag via
    // [data-empty-tortilla-component-name="text"] instead.
    expect(canvas.getByText('The quick brown fox jumps over the lazy dog.')).toBeInTheDocument();
    expect(
      canvasElement.querySelector('[data-empty-tortilla-component-name="text"]')!.tagName,
    ).toBe('P');
  }),
};

// ── Headings ───────────────────────────────────────────────────────────────
// Gallery story: one instance per heading level for comparison. The first is
// bound to args so Controls has a real effect; the rest stay fixed context.

/** `h1` to `h6` render real heading tags, so the page outline is right without extra markup. */
export const Headings: Story = {
  args: { variant: 'h1', label: 'Section heading' },
  render: (args) => html`
    <div style="display: flex; flex-direction: column; gap: 0.5rem;">
      <empty-tortilla-text
        .label=${args.label ?? 'Section heading'}
        .variant=${args.variant ?? 'h1'}
        .as=${args.as}
        .outerClass=${args.outerClass}
      ></empty-tortilla-text>
      <empty-tortilla-text variant="h2">Heading level 2</empty-tortilla-text>
      <empty-tortilla-text variant="h3">Heading level 3</empty-tortilla-text>
      <empty-tortilla-text variant="h4">Heading level 4</empty-tortilla-text>
      <empty-tortilla-text variant="h5">Heading level 5</empty-tortilla-text>
      <empty-tortilla-text variant="h6">Heading level 6</empty-tortilla-text>
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Heading level 6').tagName).toBe('H6');
  }),
};

// ── Body ───────────────────────────────────────────────────────────────────

/**
 * The same `<p>` as Default, with `variant="body"` written out — the body entry in the set of
 * variants (headings, body, caption, blockquote).
 */
export const Body: Story = {
  args: {
    variant: 'body',
    label: 'Body text renders as a native <p> by default, carrying normal paragraph semantics.',
  },
  render: renderText,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText(/Body text renders/)).toBeInTheDocument();
    expect(
      canvasElement.querySelector('[data-empty-tortilla-component-name="text"]')!.tagName,
    ).toBe('P');
  }),
};

// ── Caption ────────────────────────────────────────────────────────────────

/**
 * `caption` renders an inline `<span>` with `data-variant="caption"` — small print under a
 * figure or beside a field. Unstyled it looks like plain text; your CSS makes it small and muted.
 */
export const Caption: Story = {
  args: { variant: 'caption', label: 'Photo: the harbour at dawn' },
  render: renderText,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Photo: the harbour at dawn')).toBeInTheDocument();
    expect(
      canvasElement.querySelector('[data-empty-tortilla-component-name="text"]')!.tagName,
    ).toBe('SPAN');
  }),
};

// ── Blockquote ─────────────────────────────────────────────────────────────

/** `blockquote` renders a native `<blockquote>` for a quotation set apart from the text. */
export const Blockquote: Story = {
  args: {
    variant: 'blockquote',
    label: '"Simplicity is prerequisite for reliability." — Edsger W. Dijkstra',
  },
  render: renderText,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText(/Simplicity is prerequisite/)).toBeInTheDocument();
    expect(
      canvasElement.querySelector('[data-empty-tortilla-component-name="text"]')!.tagName,
    ).toBe('BLOCKQUOTE');
  }),
};

// ── As override ────────────────────────────────────────────────────────────

/**
 * `as` changes the rendered tag: here `variant="h2"` renders a `<div>`. It is still announced
 * as a level-2 heading (`role="heading"`, `aria-level="2"`) and keeps `data-variant="h2"`, so
 * your heading styles still apply. Unstyled, a `<div>` looks like plain text.
 */
export const AsOverride: Story = {
  name: 'As — Tag Override',
  args: { variant: 'h2', as: 'div', label: 'A level-2 heading, rendered as a <div>' },
  render: renderText,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('A level-2 heading, rendered as a <div>')).toBeInTheDocument();
    const root = canvasElement.querySelector('[data-empty-tortilla-component-name="text"]')!;
    expect(root.tagName).toBe('DIV');
    expect(root).toHaveAttribute('role', 'heading');
    expect(root).toHaveAttribute('aria-level', '2');
  }),
};

// ── Styled (Tailwind / CSS pair) ───────────────────────────────────────────
// One small type system in both flavours, keyed off the `data-variant` the element publishes:
// a heading look and a quotation look. The Tailwind story opens on the heading, the CSS story
// on the quotation; switch `variant` in either and it is the same design.

// A heading bound to the controls, with a pull quote under it as fixed context: one class
// string serves both, keyed off the `data-variant` each element publishes.

const STYLED_QUOTE = 'Design is not just what it looks like — design is how it works.';

const styledPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  expect(canvas.getByText('Styled heading')).toBeInTheDocument();
  const tags = Array.from(
    canvasElement.querySelectorAll('[data-empty-tortilla-component-name="text"]'),
  ).map((el) => el.tagName);
  expect(tags).toEqual(['H1', 'BLOCKQUOTE']);
};

const TW_STYLED =
  'm-0 text-fg data-[variant=h1]:text-3xl data-[variant=h1]:leading-tight data-[variant=h1]:font-bold data-[variant=h1]:tracking-tight data-[variant=blockquote]:mt-4 data-[variant=blockquote]:border-s-[3px] data-[variant=blockquote]:border-accent data-[variant=blockquote]:ps-4 data-[variant=blockquote]:text-sm data-[variant=blockquote]:leading-6 data-[variant=blockquote]:italic data-[variant=blockquote]:text-fg-muted';

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: { variant: 'h1', label: 'Styled heading', outerClass: TW_STYLED },
  render: (args) => html`
    <div class="max-w-md font-sans">
      ${renderText(args)}
      <empty-tortilla-text variant="blockquote" outer-class=${TW_STYLED}
        >${STYLED_QUOTE}</empty-tortilla-text
      >
    </div>
  `,
  play: inTestRunner(styledPlay),
};

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  args: { variant: 'h1', label: 'Styled heading', outerClass: 'css-text-demo' },
  render: (args) => html`
    <style>
      .css-text-wrap {
        max-width: 28rem;
        font-family: ui-sans-serif, system-ui, sans-serif;
      }
      /* No preflight here: headings and quotations come with the browser's own margins. */
      .css-text-wrap .css-text-demo[data-empty-tortilla-component-name='text'] {
        margin: 0;
        color: var(--demo-fg);
      }
      .css-text-wrap .css-text-demo[data-variant='h1'] {
        font-size: 30px;
        line-height: 1.25;
        font-weight: 700;
        letter-spacing: -0.025em;
      }
      .css-text-wrap .css-text-demo[data-variant='blockquote'] {
        margin-block-start: 16px;
        padding-inline-start: 16px;
        border-inline-start: 3px solid var(--demo-accent);
        font-size: 14px;
        line-height: 24px;
        font-style: italic;
        color: var(--demo-fg-muted);
      }
    </style>
    <div class="css-text-wrap">
      ${renderText(args)}
      <empty-tortilla-text variant="blockquote" outer-class="css-text-demo"
        >${STYLED_QUOTE}</empty-tortilla-text
      >
    </div>
  `,
  play: inTestRunner(styledPlay),
};

// ── Type scale (Tailwind / CSS pair) ───────────────────────────────────────
// Every variant on one page, the way they meet in an article: a caption as the eyebrow, the
// headings, the body and a pull quote. One class string serves all of them, keyed off the
// `data-variant` each element publishes; the title is bound to args, the rest is fixed context.

const TW_TYPE_SCALE =
  'm-0 text-fg data-[variant=h1]:text-3xl data-[variant=h1]:font-bold data-[variant=h1]:leading-tight data-[variant=h1]:tracking-tight data-[variant=h2]:mt-6 data-[variant=h2]:text-xl data-[variant=h2]:font-semibold data-[variant=h2]:leading-snug data-[variant=h3]:mt-4 data-[variant=h3]:text-base data-[variant=h3]:font-semibold data-[variant=body]:mt-2 data-[variant=body]:text-sm data-[variant=body]:leading-6 data-[variant=body]:text-fg-muted data-[variant=caption]:mb-2 data-[variant=caption]:block data-[variant=caption]:text-xs data-[variant=caption]:font-medium data-[variant=caption]:uppercase data-[variant=caption]:tracking-wider data-[variant=caption]:text-fg-subtle data-[variant=blockquote]:my-4 data-[variant=blockquote]:border-s-[3px] data-[variant=blockquote]:border-accent data-[variant=blockquote]:ps-4 data-[variant=blockquote]:text-lg data-[variant=blockquote]:italic data-[variant=blockquote]:leading-normal';

const typeScale = (args: Record<string, any>, cls: string) => html`
  <empty-tortilla-text variant="caption" outer-class=${cls}
    >Release notes · 12 November 2026</empty-tortilla-text
  >
  ${renderText(args)}
  <empty-tortilla-text variant="body" outer-class=${cls}
    >Search now answers as you type, and the inbox stops pinging you about threads you have already
    read.</empty-tortilla-text
  >
  <empty-tortilla-text variant="h2" outer-class=${cls}>What changed</empty-tortilla-text>
  <empty-tortilla-text variant="body" outer-class=${cls}
    >Results arrive in under 100 ms for most workspaces, ranked by what you opened
    last.</empty-tortilla-text
  >
  <empty-tortilla-text variant="blockquote" outer-class=${cls}
    >“I stopped keeping a second tab open just to find things.”</empty-tortilla-text
  >
  <empty-tortilla-text variant="h3" outer-class=${cls}>Known issues</empty-tortilla-text>
  <empty-tortilla-text variant="body" outer-class=${cls}
    >Archived threads take a minute longer to appear in results.</empty-tortilla-text
  >
`;

const typeScalePlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const tags = Array.from(
    canvasElement.querySelectorAll('[data-empty-tortilla-component-name="text"]'),
  ).map((el) => el.tagName);
  expect(tags).toEqual(['SPAN', 'H1', 'P', 'H2', 'P', 'BLOCKQUOTE', 'H3', 'P']);
};

export const TailwindTypeScale: Story = {
  name: 'Tailwind — Type scale',
  parameters: { tailwind: true },
  args: { variant: 'h1', label: 'Faster search, calmer inbox', outerClass: TW_TYPE_SCALE },
  render: (args) => html`
    <article class="max-w-prose font-sans">${typeScale(args, TW_TYPE_SCALE)}</article>
  `,
  play: inTestRunner(typeScalePlay),
};

export const CSSTypeScale: Story = {
  name: 'CSS — Type scale',
  parameters: { tailwind: false },
  args: { variant: 'h1', label: 'Faster search, calmer inbox', outerClass: 'type-scale' },
  render: (args) => html`
    <style>
      .css-type-scale {
        max-inline-size: 65ch;
        font-family: ui-sans-serif, system-ui, sans-serif;
      }
      /* No preflight here: headings, paragraphs and quotations bring the browser's margins. */
      .css-type-scale .type-scale {
        margin: 0;
        color: var(--demo-fg);
      }
      .css-type-scale .type-scale[data-variant='h1'] {
        font-size: 30px;
        line-height: 1.25;
        font-weight: 700;
        letter-spacing: -0.025em;
      }
      .css-type-scale .type-scale[data-variant='h2'] {
        margin-block-start: 24px;
        font-size: 20px;
        line-height: 1.375;
        font-weight: 600;
      }
      .css-type-scale .type-scale[data-variant='h3'] {
        margin-block-start: 16px;
        font-size: 16px;
        line-height: 1.5;
        font-weight: 600;
      }
      .css-type-scale .type-scale[data-variant='body'] {
        margin-block-start: 8px;
        font-size: 14px;
        line-height: 24px;
        color: var(--demo-fg-muted);
      }
      .css-type-scale .type-scale[data-variant='caption'] {
        display: block;
        margin-block-end: 8px;
        font-size: 12px;
        line-height: calc(16 / 12);
        font-weight: 500;
        letter-spacing: 0.05em;
        text-transform: uppercase;
        color: var(--demo-fg-subtle);
      }
      .css-type-scale .type-scale[data-variant='blockquote'] {
        margin-block: 16px;
        padding-inline-start: 16px;
        border-inline-start: 3px solid var(--demo-accent);
        font-size: 18px;
        line-height: 1.5;
        font-style: italic;
      }
    </style>
    <article class="css-type-scale">${typeScale(args, 'type-scale')}</article>
  `,
  play: inTestRunner(typeScalePlay),
};

// ── Truncate (`line-clamp` plus an expand button) ──────────────────────────

const LONG_TEXT =
  'Headless components ship behaviour and accessibility and leave every pixel to you. This paragraph runs on long enough to need clamping at two lines, so the story can show the expand control taking the clamp off and putting it back, with the text itself untouched.';

const truncate = (args: Record<string, any>, classes: { clamped: string; button: string }) => html`
  <div
    class="truncate-demo"
    data-clamped="true"
    @click=${(e: Event) => {
      const btn = (e.target as HTMLElement).closest('button');
      if (!btn) return;
      const root = e.currentTarget as HTMLElement;
      const text = root.querySelector<HTMLElement>('[data-empty-tortilla-component-name="text"]')!;
      const clamped = root.dataset.clamped === 'true';
      root.dataset.clamped = clamped ? 'false' : 'true';
      text.classList.toggle('is-clamped', !clamped);
      btn.setAttribute('aria-expanded', clamped ? 'true' : 'false');
      btn.textContent = clamped ? 'Show less' : 'Show more';
    }}
  >
    <empty-tortilla-text
      .label=${args.label ?? LONG_TEXT}
      .variant=${args.variant}
      .as=${args.as}
      .outerClass=${`${args.outerClass ?? ''} is-clamped ${classes.clamped}`.trim()}
    ></empty-tortilla-text>
    <button type="button" class=${classes.button} aria-expanded="false">Show more</button>
  </div>
`;

const truncatePlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const text = canvasElement.querySelector<HTMLElement>(
    '[data-empty-tortilla-component-name="text"]',
  )!;
  expect(text.classList.contains('is-clamped')).toBe(true);
  await userEvent.click(canvas.getByRole('button', { name: 'Show more' }));
  await waitFor(() => expect(text.classList.contains('is-clamped')).toBe(false));
  expect(canvas.getByRole('button', { name: 'Show less' })).toHaveAttribute(
    'aria-expanded',
    'true',
  );
};

export const TailwindTruncate: Story = {
  name: 'Tailwind — Truncate',
  parameters: { tailwind: true },
  args: {
    variant: 'body',
    label: LONG_TEXT,
    outerClass: 'max-w-md text-sm leading-6 text-fg',
  },
  render: (args) => html`
    <style>
      /* The clamp itself: a class the button toggles; Tailwind has no state for it. */
      .truncate-demo .is-clamped {
        display: -webkit-box;
        -webkit-box-orient: vertical;
        -webkit-line-clamp: 2;
        overflow: hidden;
      }
    </style>
    ${truncate(args, {
      clamped: '',
      button:
        'mt-1 inline-flex min-h-6 cursor-pointer items-center rounded-sm text-sm font-medium text-accent-fg underline underline-offset-2 hover:no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
    })}
  `,
  play: inTestRunner(truncatePlay),
};

export const CSSTruncate: Story = {
  name: 'CSS — Truncate',
  parameters: { tailwind: false },
  args: { variant: 'body', label: LONG_TEXT, outerClass: 'css-truncate-text' },
  render: (args) => html`
    <style>
      .css-truncate-demo .truncate-demo {
        max-width: 28rem;
        font-family: ui-sans-serif, system-ui, sans-serif;
      }
      .css-truncate-demo .css-truncate-text {
        margin: 0;
        font-size: 14px;
        line-height: calc(24 / 14);
        color: var(--demo-fg);
      }
      .css-truncate-demo .is-clamped {
        display: -webkit-box;
        -webkit-box-orient: vertical;
        -webkit-line-clamp: 2;
        overflow: hidden;
      }
      /* A text button: the link look, so it keeps the underline. */
      .css-truncate-demo button {
        display: inline-flex;
        align-items: center;
        min-height: 24px;
        margin: 4px 0 0;
        border: 0;
        border-radius: var(--demo-radius-sm);
        padding: 0;
        background: none;
        font: inherit;
        font-size: 14px;
        line-height: calc(20 / 14);
        font-weight: 500;
        color: var(--demo-accent-fg);
        text-decoration: underline;
        text-underline-offset: 2px;
        cursor: pointer;
      }
      .css-truncate-demo button:hover {
        text-decoration: none;
      }
      .css-truncate-demo button:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
    </style>
    <div class="css-truncate-demo">${truncate(args, { clamped: '', button: '' })}</div>
  `,
  play: inTestRunner(truncatePlay),
};
