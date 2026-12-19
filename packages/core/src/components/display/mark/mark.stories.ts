import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';
import { formatNumber } from '../../../utils/number-format';

const meta: Meta = {
  title: 'Display/Mark',
  component: 'empty-tortilla-mark',
  tags: ['autodocs'],
  args: {
    announce: false,
    announceEnd: 'highlight end',
    announceStart: 'highlight start',
  },
  argTypes: {
    text: { control: 'text' },
    announce: { control: 'boolean' },
    announceStart: { control: 'text' },
    announceEnd: { control: 'text' },
    outerClass: { control: 'text' },
  },
};
export default meta;
type Story = StoryObj;

// No leading or trailing whitespace inside the template: lit renders it verbatim, and a
// newline either side of the tag shows up as a real space in the sentence — which put a gap
// before the full stop in every story that interpolates a highlight mid-sentence.
const render = (args: Record<string, any>, slotted?: unknown) =>
  html`<empty-tortilla-mark
    .text=${args.text}
    ?announce=${Boolean(args.announce)}
    .announceStart=${args.announceStart ?? 'highlight start'}
    .announceEnd=${args.announceEnd ?? 'highlight end'}
    .outerClass=${args.outerClass}
    >${slotted ?? ''}</empty-tortilla-mark
  >`;

/**
 * Bare by design: a plain `<mark>` in a sentence, in the browser's own highlight.
 */
export const Default: Story = {
  args: { text: 'tortilla' },
  render: (args) => html`Results for ${render(args)}`,
  play: inTestRunner(async ({ canvasElement }) => {
    expect(canvasElement.querySelector('mark')).not.toBeNull();
  }),
};

/**
 * Looks the same as Default: the difference is for screen readers. With `announce`, they hear
 * "highlight start" and "highlight end" around the word, from visually hidden text.
 */
export const Announced: Story = {
  name: 'Announced to screen readers',
  args: { text: 'tortilla', announce: true },
  render: (args) => html`Results for ${render(args)}`,
  play: inTestRunner(async ({ canvasElement }) => {
    // Present in the DOM for assistive tech, but taking no visual space.
    const span = canvasElement.querySelector<HTMLElement>('mark > span')!;
    expect(span.textContent).toContain('highlight start');
    expect(span.getBoundingClientRect().width).toBeLessThanOrEqual(1);
  }),
};

// ── Realistic use ──────────────────────────────────────────────────────────

const PROSE = (hits: unknown) => html`
  <p
    style="max-width:44ch;margin:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;font-size:14px;line-height:1.7"
  >
    ${hits}
  </p>
`;

export const MultipleHits: Story = {
  name: 'Several hits in a paragraph',
  args: {},
  render: (args) => html`
    <style>
      /* The theme's highlighter: the page's own text colour reads on it in both themes. */
      .hit-demo [data-empty-tortilla-component-name='mark'] {
        background: var(--demo-highlight);
        color: inherit;
        border-radius: 2px;
        padding: 0 1px;
      }
    </style>
    <div class="hit-demo">
      ${PROSE(
        html`A soft flatbread of Mexican origin, the ${render(args, 'tortilla')} is made from wheat
          flour or nixtamalised maize. The word ${render(args, 'tortilla')} comes from the Spanish
          <em>torta</em>, meaning round cake.`,
      )}
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    expect(canvasElement.querySelectorAll('mark')).toHaveLength(2);
  }),
};

export const WrappingHighlight: Story = {
  name: 'A highlight that wraps lines',
  args: {},
  render: (args) => html`
    <style>
      .wrap-demo [data-empty-tortilla-component-name='mark'] {
        background: var(--demo-accent-soft);
        color: var(--demo-accent-fg);
        padding: 2px 4px;
        border-radius: var(--demo-radius-sm);
        /* The detail this story exists for: without clone, a highlight that wraps gets its
           padding and rounded corners only on the first and last fragments, so the middle
           lines lose the shape entirely. clone repeats the box decoration per line. */
        box-decoration-break: clone;
        -webkit-box-decoration-break: clone;
      }
    </style>
    <div class="wrap-demo">
      ${PROSE(
        html`Search matched
        ${render(
          args,
          'a long run of text that will certainly wrap onto a second and probably a third line',
        )}
        inside this paragraph.`,
      )}
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const mark = canvasElement.querySelector<HTMLElement>('mark')!;
    // Genuinely wrapping, so the story is actually demonstrating its point.
    expect(mark.getClientRects().length).toBeGreaterThan(1);
    expect(getComputedStyle(mark).boxDecorationBreak).toBe('clone');
  }),
};

export const HighlightKinds: Story = {
  name: 'Different kinds of highlight',
  args: {},
  render: (args) => html`
    <style>
      .kinds-demo {
        display: flex;
        flex-direction: column;
        gap: 10px;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
        font-size: 14px;
      }
      .kinds-demo mark {
        border-radius: 3px;
        padding: 0 3px;
        box-decoration-break: clone;
        -webkit-box-decoration-break: clone;
      }
      /* One rule per meaning, keyed off a class the consumer passes through outerClass —
         <mark> carries "relevant here", and which *kind* of relevance is theirs to say. */
      .kinds-demo .kind-search {
        background: var(--demo-highlight);
        color: inherit;
      }
      .kinds-demo .kind-added {
        background: var(--demo-success-soft);
        color: var(--demo-success-fg);
      }
      .kinds-demo .kind-removed {
        background: var(--demo-danger-soft);
        color: var(--demo-danger-fg);
        text-decoration: line-through;
      }
      .kinds-demo .kind-quiet {
        background: none;
        color: inherit;
        box-shadow: inset 0 -0.5em 0 var(--demo-highlight);
      }
    </style>
    <div class="kinds-demo">
      <div>
        Search hit: the ${render({ ...args, outerClass: 'kind-search' }, 'tortilla')} is round.
      </div>
      <div>Added: we now ship ${render({ ...args, outerClass: 'kind-added' }, 'three sizes')}.</div>
      <div>
        Removed: we no longer ship ${render({ ...args, outerClass: 'kind-removed' }, 'the tin')}.
      </div>
      <div>
        Understated: an ${render({ ...args, outerClass: 'kind-quiet' }, 'inset shadow')} instead of
        a fill.
      </div>
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    expect(canvasElement.querySelectorAll('mark')).toHaveLength(4);
    expect(canvasElement.querySelector('.kind-removed')).not.toBeNull();
  }),
};

// ── Tailwind styled ────────────────────────────────────────────────────────

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    // A highlighter stroke over the lower half of the line, in the theme's highlight colour;
    // the text keeps the page's colour, readable on it in both themes. box-decoration-clone
    // repeats the stroke's padding on every line of a highlight that wraps.
    outerClass:
      'bg-transparent bg-linear-to-b from-transparent from-55% to-highlight to-55% px-0.5 text-inherit box-decoration-clone selection:bg-accent selection:text-on-accent',
  },
  render: (args) => html`
    <p class="m-0 max-w-[44ch] font-sans text-sm leading-7">
      A soft flatbread of Mexican origin, the ${render(args, 'tortilla')} is made from wheat flour
      or ${render(args, 'nixtamalised maize, a process that wraps across lines')} in most of the
      country.
    </p>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const marks = canvasElement.querySelectorAll<HTMLElement>('mark');
    expect(marks).toHaveLength(2);
    expect(getComputedStyle(marks[1]!).boxDecorationBreak).toBe('clone');
  }),
};

// ── CSS styled ─────────────────────────────────────────────────────────────

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  args: {},
  render: (args) => html`
    <style>
      .css-mark-demo {
        max-width: 44ch;
        margin: 0;
        font-family: ui-sans-serif, system-ui, sans-serif;
        font-size: 14px;
        line-height: 28px;
      }
      /* Matched by component-name rather than the bare mark tag, so the rule cannot reach a
         <mark> a consumer wrote by hand elsewhere in the same page. */
      /* A highlighter stroke over the lower half of the line, in the theme's highlight
         colour; the text keeps the page's colour, readable on it in both themes. */
      .css-mark-demo [data-empty-tortilla-component-name='mark'] {
        background: linear-gradient(180deg, transparent 55%, var(--demo-highlight) 55%);
        color: inherit;
        padding: 0 2px;
        /* Keeps the underline-style gradient intact on every line of a wrapped highlight. */
        box-decoration-break: clone;
        -webkit-box-decoration-break: clone;
      }
      .css-mark-demo [data-empty-tortilla-component-name='mark']::selection {
        background: var(--demo-accent);
        color: var(--demo-on-accent);
      }
    </style>
    <p class="css-mark-demo">
      A soft flatbread of Mexican origin, the ${render(args, 'tortilla')} is made from wheat flour
      or ${render(args, 'nixtamalised maize, a process that wraps across lines')} in most of the
      country.
    </p>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const mark = canvasElement.querySelector<HTMLElement>('mark')!;
    expect(getComputedStyle(mark).backgroundImage).toContain('gradient');
  }),
};

// ── Announced diff ─────────────────────────────────────────────────────────
// A suggested edit: removed text and its replacement, inline. Here the highlight IS the
// meaning, so `announce` is on — without it a screen reader hears "over 50 35 dollars" — and
// each kind names itself: the removed marks are bound to the controls, the added ones say
// "inserted". Neither kind relies on colour: removed is struck through, added underlined.
// The amounts go through Intl like every shown number.

const usd = (n: number) =>
  formatNumber(n, undefined, { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const days = (n: number) => formatNumber(n);

const DIFF_ARGS = {
  announce: true,
  announceStart: 'deleted',
  announceEnd: 'end deleted',
};

const diffPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const marks = canvasElement.querySelectorAll<HTMLElement>('mark');
  expect(marks).toHaveLength(4);
  // Each boundary is spoken: removed marks say "deleted", added ones "inserted".
  expect(marks[0]!.textContent).toContain('deleted');
  expect(marks[1]!.textContent).toContain('inserted');
  expect(getComputedStyle(marks[0]!).textDecorationLine).toContain('line-through');
};

const diffSentence = (removed: (t: string) => unknown, added: (t: string) => unknown) => html`
  Orders over ${removed(usd(50))} ${added(usd(35))} ship free within ${removed(days(5))}
  ${added(days(3))} working days.
`;

export const TailwindDiff: Story = {
  name: 'Tailwind — Announced diff',
  parameters: { tailwind: true },
  args: {
    ...DIFF_ARGS,
    outerClass: 'rounded-sm bg-danger-soft px-0.5 text-danger-fg line-through box-decoration-clone',
  },
  render: (args) => html`
    <div class="w-full max-w-md rounded-lg border border-line bg-surface p-4 font-sans">
      <p class="m-0 mb-2 text-xs font-medium text-fg-subtle">Suggested edit · Shipping policy</p>
      <p class="m-0 text-sm leading-7 text-fg">
        ${diffSentence(
          (t) => render(args, t),
          (t) =>
            render(
              {
                ...args,
                announceStart: 'inserted',
                announceEnd: 'end inserted',
                outerClass:
                  'rounded-sm bg-success-soft px-0.5 text-success-fg underline underline-offset-2 box-decoration-clone',
              },
              t,
            ),
        )}
      </p>
    </div>
  `,
  play: inTestRunner(diffPlay),
};

export const CSSDiff: Story = {
  name: 'CSS — Announced diff',
  parameters: { tailwind: false },
  args: { ...DIFF_ARGS, outerClass: 'diff-removed' },
  render: (args) => html`
    <style>
      .css-diff {
        box-sizing: border-box;
        width: 100%;
        max-width: 28rem;
        padding: 16px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        font-family: ui-sans-serif, system-ui, sans-serif;
      }
      .css-diff .meta {
        margin: 0 0 8px;
        font-size: 12px;
        font-weight: 500;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .css-diff .text {
        margin: 0;
        font-size: 14px;
        line-height: 28px;
        color: var(--demo-fg);
      }
      .css-diff [data-empty-tortilla-component-name='mark'] {
        padding: 0 2px;
        border-radius: var(--demo-radius-sm);
        box-decoration-break: clone;
        -webkit-box-decoration-break: clone;
      }
      .css-diff .diff-removed {
        background: var(--demo-danger-soft);
        color: var(--demo-danger-fg);
        text-decoration: line-through;
      }
      .css-diff .diff-added {
        background: var(--demo-success-soft);
        color: var(--demo-success-fg);
        text-decoration: underline;
        text-underline-offset: 2px;
      }
    </style>
    <div class="css-diff">
      <p class="meta">Suggested edit · Shipping policy</p>
      <p class="text">
        ${diffSentence(
          (t) => render(args, t),
          (t) =>
            render(
              {
                ...args,
                announceStart: 'inserted',
                announceEnd: 'end inserted',
                outerClass: 'diff-added',
              },
              t,
            ),
        )}
      </p>
    </div>
  `,
  play: inTestRunner(diffPlay),
};
