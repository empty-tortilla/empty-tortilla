import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { unsafeHTML } from 'lit/directives/unsafe-html.js';
import { expect, userEvent, within } from 'storybook/test';
import { inTestRunner, themeColor } from '../../../story-utils';

const SAMPLE = `export function greet(name: string) {
  const greeting = \`Hello, \${name}\`;
  console.log(greeting);
  return greeting;
}`;

const LONG = Array.from({ length: 24 }, (_, i) => `const line${i + 1} = ${i + 1};`).join('\n');

/** Enough shapes — comments, strings, numbers, calls — to show a token palette off. */
const SNIPPET = `// Resolve a user, cache the result for an hour.
import { cache } from './cache';

const TTL = 3600;

export async function loadUser(id: string) {
  const hit = cache.get(id);
  if (hit) return hit;

  const res = await fetch(\`/api/users/\${id}\`);
  if (!res.ok) {
    throw new Error(\`user \${id} failed: \${res.status}\`);
  }

  const user = await res.json();
  cache.set(id, user, TTL);
  return user;
}`;

// ── A three-line highlighter, so the styled stories have real tokens ───────
// The component ships no highlighting engine on purpose (see `PreHighlighted`
// below). This is the consumer side of that bargain, small enough to read: a
// tokenizer, and one class per token kind so the same markup can be painted by
// Tailwind utilities or by a stylesheet.

type TokenKind = 'comment' | 'string' | 'number' | 'keyword' | 'fn';

const RULES: [TokenKind, RegExp][] = [
  ['comment', /\/\/[^\n]*|\/\*[\s\S]*?\*\//y],
  ['string', /`(?:\\[\s\S]|[^`\\])*`|'(?:\\[\s\S]|[^'\\])*'|"(?:\\[\s\S]|[^"\\])*"/y],
  ['number', /\b\d+(?:\.\d+)?\b/y],
  [
    'keyword',
    /\b(?:export|import|from|function|async|await|const|let|var|return|if|else|for|while|new|throw|class|extends|type|interface|typeof|of|in|null|true|false|undefined)\b/y,
  ],
  ['fn', /\b[A-Za-z_$][\w$]*(?=\()/y],
];

const escapeHtml = (s: string) =>
  s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]!);

/**
 * `classes` maps a token kind to the class name that paints it. Returns a raw
 * HTML *string* rather than a lit template on purpose: everything slotted into
 * the default slot lands inside `<pre>`, where a stray newline from a formatted
 * template is a visible blank line that also pushes the gutter out of step. One
 * `unsafeHTML` of one string has no edges for whitespace to hide in.
 */
const highlight = (code: string, classes: Record<TokenKind, string>) => {
  let out = '';
  let i = 0;
  while (i < code.length) {
    const hit = RULES.find(([, re]) => {
      re.lastIndex = i;
      return re.test(code);
    });
    if (hit) {
      hit[1].lastIndex = i;
      const [text] = hit[1].exec(code)!;
      out += `<span class="${classes[hit[0]]}">${escapeHtml(text)}</span>`;
      i += text.length;
    } else {
      out += escapeHtml(code[i]!);
      i += 1;
    }
  }
  return out;
};

/** The header bar's label (a file name, a language), slotted into `actions` before the button. */
const barLabel = (text: string, className: string) =>
  `<span slot="actions" class="${className}">${escapeHtml(text)}</span>`;

/** The copy button, as markup, so it can share that one string with the code. */
const copyButton = (outerClass?: string, code: string = SNIPPET) =>
  `<empty-tortilla-copy-button slot="actions" label="Copy"${
    outerClass ? ` outer-class="${outerClass}"` : ''
  } value="${escapeHtml(code).replace(/"/g, '&quot;')}"></empty-tortilla-copy-button>`;

const meta: Meta = {
  title: 'Display/Code Block',
  component: 'empty-tortilla-code-block',
  tags: ['autodocs'],
  args: {
    code: SAMPLE,
    label: 'Code',
    language: 'ts',
    showLineNumbers: false,
    startLine: 1,
    wrap: false,
  },
  argTypes: {
    code: { control: 'text' },
    language: { control: 'text' },
    showLineNumbers: { control: 'boolean' },
    startLine: { control: 'number' },
    wrap: { control: 'boolean' },
    maxHeight: { control: 'text' },
    label: { control: 'text' },
    outerClass: { control: 'text' },
    preClass: { control: 'text' },
    codeClass: { control: 'text' },
    lineNumbersClass: { control: 'text' },
    actionsClass: { control: 'text' },
  },
};
export default meta;
type Story = StoryObj;

/**
 * Every prop bound through args so any story's Controls panel works.
 *
 * Note the closing tag: `>${slotted}</…` with no line break. Everything in the
 * default slot lands inside `<pre>`, where a newline from a formatted template is
 * a visible blank line that also pushes the line-number gutter out of step.
 */
const render = (args: Record<string, any>, slotted: unknown = '') => html`
  <empty-tortilla-code-block
    .code=${args.code ?? SAMPLE}
    .language=${args.language ?? 'ts'}
    .showLineNumbers=${args.showLineNumbers ?? false}
    .startLine=${args.startLine ?? 1}
    .wrap=${args.wrap ?? false}
    .maxHeight=${args.maxHeight}
    .label=${args.label ?? 'Code'}
    .outerClass=${args.outerClass}
    .preClass=${args.preClass}
    .codeClass=${args.codeClass}
    .lineNumbersClass=${args.lineNumbersClass}
    .actionsClass=${args.actionsClass}
    >${slotted}</empty-tortilla-code-block
  >
`;

// ── Unstyled ───────────────────────────────────────────────────────────────
// The component ships no styles at all, so these render as the browser's own
// `<pre>`: monospace, no panel, no colour. That is the honest starting point —
// everything below the divider is a consumer's stylesheet, not the library's.

export const Default: Story = {
  render: (args) => render(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const code = canvasElement.querySelector('[data-part="code"]')!;
    expect(code.tagName).toBe('CODE');
    // The convention every highlighter and theme keys off, even though this component never
    // reads it.
    expect(code.className).toContain('language-ts');
  }),
};

/**
 * A block that scrolls has to be in the tab order, or everything below the fold is unreachable
 * without a pointer — WCAG 2.1 SC 2.1.1. Tab to it and use the arrow keys.
 */
export const Scrollable: Story = {
  name: 'Scrollable — keyboard reachable',
  args: { code: LONG, maxHeight: '180px', showLineNumbers: true, label: 'Example source' },
  render: (args) => html`
    <button id="cb-before">before</button>
    ${render(args)}
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const pre = canvasElement.querySelector<HTMLElement>('[data-part="pre"]')!;
    expect(pre.scrollHeight).toBeGreaterThan(pre.clientHeight);
    expect(pre).toHaveAttribute('tabindex', '0');
    expect(pre).toHaveAccessibleName('Example source');

    canvasElement.querySelector<HTMLElement>('#cb-before')!.focus();
    await userEvent.tab();
    expect(pre).toHaveFocus();
  }),
};

export const LineNumbers: Story = {
  name: 'Line numbers',
  args: { showLineNumbers: true, startLine: 12 },
  render: (args) => render(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const nums = canvasElement.querySelectorAll('[data-part="line-number"]');
    expect(nums[0]).toHaveTextContent('12');
    // Decoration only: never announced, and never captured by a selection.
    expect(canvasElement.querySelector('[data-part="line-numbers"]')).toHaveAttribute(
      'aria-hidden',
      'true',
    );
  }),
};

// Built as a string, not a template, so the source's own indentation does not leak into the
// <pre>: every space in the slotted markup is shown.
const PRE_HIGHLIGHTED =
  '<span class="tok-kw">export function</span> <span class="tok-fn">greet</span>(name) {\n' +
  '  <span class="tok-kw">return</span> <span class="tok-str">`Hello, ${name}`</span>;\n' +
  '}';

/**
 * There is no highlighting engine here on purpose — it is a large dependency with its own
 * grammar set, and pinning one would force that choice on every consumer. Pass the HTML your
 * highlighter already produces through the default slot.
 *
 * The token colours below are the slotted markup's own, not the component's: this story is
 * otherwise unstyled, so what you see is the browser's `<pre>` plus three spans. They are
 * demo-theme tokens, so they stay readable on the page in either theme.
 */
export const PreHighlighted: Story = {
  name: 'Pre-highlighted markup',
  render: (args) => html`
    <style>
      .tok-kw {
        color: var(--demo-accent-fg);
      }
      .tok-fn {
        color: var(--demo-info-fg);
      }
      .tok-str {
        color: var(--demo-success-fg);
      }
    </style>
    ${render({ ...args, code: undefined }, unsafeHTML(PRE_HIGHLIGHTED))}
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    expect(canvasElement.querySelector('.tok-kw')).not.toBeNull();
    expect(canvasElement.querySelector('[data-part="code"]')!.textContent).toContain('greet');
  }),
};

export const WithCopyButton: Story = {
  name: 'With a copy button',
  args: { showLineNumbers: true },
  render: (args) =>
    render(
      args,
      html`<empty-tortilla-copy-button
        slot="actions"
        .value=${SAMPLE}
        label="Copy"
      ></empty-tortilla-copy-button>`,
    ),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('button', { name: /copy/i })).toBeInTheDocument();
  }),
};

export const Wrapped: Story = {
  name: 'Soft wrap',
  args: {
    wrap: true,
    code: 'const aVeryLongLine = "this line is long enough that it would otherwise scroll sideways forever and ever";',
  },
  render: (args) => render(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const pre = canvasElement.querySelector<HTMLElement>('[data-part="pre"]')!;
    expect(getComputedStyle(pre).whiteSpace).toBe('pre-wrap');
    // Wrapped and unbounded, it cannot scroll — so it adds no tab stop that would do nothing.
    expect(pre).not.toHaveAttribute('tabindex');
  }),
};

// ── Styled: dark panel (Tailwind / CSS pair) ───────────────────────────────
// The same design twice, so you can copy whichever one matches your stack. Both
// dress a scrollable, highlighted block with line numbers and a copy button.
//
// The panel is dark in both themes, and it gets there without a colour of its
// own. Every demo-theme token is a `light-dark()` pair, so pinning
// `color-scheme: dark` on the panel (`scheme-dark` in Tailwind) makes every token
// inside it resolve to its dark half, whatever theme the page around it is in —
// the scrollbar included.
//
// Contrast is the thing to get right and the easy thing to get wrong. The gutter
// and the comment token are the two people wash out: here they are `fg-subtle`,
// 7.9:1 on the panel — quieter than the code at 14.8:1, still comfortably
// readable. Every token colour below clears 4.5:1 on the same ground.
//
// The copy button sits in a 40px header bar above the code, beside the file name: the
// `actions` part comes before the `<pre>` in the markup, so styled as a bar it pushes the
// code down instead of floating over it, and the button never covers a line or the
// scrollbar at any width. The bar follows the page's direction (the name at the start, Copy
// at the end); the code below it is always left to right.

/** Classes shared by the two header-bar pairs: the bar, its label and the compact button. */
const BAR = {
  // 40px above its rule (content-box, so the rule adds to it): the 32px button sits a whole
  // 4px in from the top, the bottom and the end.
  actions:
    'box-content flex h-10 items-center justify-between gap-3 border-b border-line ps-4 pe-1',
  label: 'min-w-0 truncate font-mono text-xs text-fg-muted',
  button:
    'flex h-8 items-center rounded-md border border-line-strong bg-surface px-2.5 text-xs font-medium text-fg hover:bg-muted motion-safe:transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
};

const DARK = {
  outer: 'scheme-dark max-w-2xl overflow-hidden rounded-lg border border-line bg-subtle',
  // The outline sits inside the block: the panel clips, so an outset ring would be cut off.
  pre: 'm-0 py-4 pe-4 ps-0 font-mono text-[13px] leading-relaxed [tab-size:2] text-fg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring',
  lineNumbers: 'me-4 border-e border-line px-4 text-fg-subtle',
};

/** The file the dark panel's snippet stands for, shown in its header bar. */
const FILE_NAME = 'load-user.ts';

/**
 * The bar is 40px above its rule with a 32px button 4px in, and the button ends above the
 * code: it can cover no line, at any width.
 */
const expectBarAboveCode = (canvasElement: HTMLElement) => {
  const actions = canvasElement.querySelector<HTMLElement>('[data-part="actions"]')!;
  const pre = canvasElement.querySelector<HTMLElement>('[data-part="pre"]')!;
  const button = actions.querySelector('button')!;
  expect(actions.clientHeight).toBe(40);
  expect(button.getBoundingClientRect().height).toBe(32);
  expect(button.getBoundingClientRect().top - actions.getBoundingClientRect().top).toBe(4);
  expect(button.getBoundingClientRect().bottom).toBeLessThanOrEqual(
    pre.getBoundingClientRect().top,
  );
};

/**
 * Token classes: Tailwind utilities, then the class names the CSS stories paint. Theme
 * tokens, so one palette serves the dark panel and the theme-following snippet alike.
 */
const TOKENS_TW: Record<TokenKind, string> = {
  comment: 'text-fg-subtle italic',
  string: 'text-success-fg',
  number: 'text-warning-fg',
  keyword: 'text-accent-fg',
  fn: 'text-info-fg',
};
const TOKEN_CLASSES: Record<TokenKind, string> = {
  comment: 'tok-comment',
  string: 'tok-string',
  number: 'tok-number',
  keyword: 'tok-keyword',
  fn: 'tok-fn',
};

/**
 * A demo-theme token as the dark panel paints it: under `color-scheme: dark` the token's
 * `light-dark()` pair resolves to its dark half, whatever theme the page is in.
 */
const darkHalf = (token: string) => {
  const probe = document.createElement('span');
  probe.style.cssText = `display: none; color-scheme: dark; color: var(${token})`;
  document.body.appendChild(probe);
  const value = getComputedStyle(probe).color;
  probe.remove();
  return value;
};

export const TailwindStyled: Story = {
  name: 'Tailwind — Dark panel',
  parameters: { tailwind: true },
  args: {
    showLineNumbers: true,
    maxHeight: '260px',
    // `code` still carries the source: the gutter counts its lines, and the copy
    // button needs the plain text. The slot below only supplies the *markup*.
    code: SNIPPET,
    label: 'Example source',
    outerClass: DARK.outer,
    preClass: DARK.pre,
    lineNumbersClass: DARK.lineNumbers,
    actionsClass: BAR.actions,
  },
  render: (args) =>
    render(
      args,
      unsafeHTML(
        barLabel(FILE_NAME, BAR.label) +
          copyButton(BAR.button, args.code) +
          highlight(args.code ?? SNIPPET, TOKENS_TW),
      ),
    ),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const pre = canvasElement.querySelector<HTMLElement>('[data-part="pre"]')!;
    expect(pre.className).toContain('font-mono');
    expect(pre).toHaveAttribute('tabindex', '0');
    expect(canvas.getByRole('button', { name: /copy/i })).toBeInTheDocument();
    expect(canvas.getByText(FILE_NAME)).toBeInTheDocument();
    // Tokens really are in the markup, and the gutter still counts the source.
    expect(canvasElement.querySelector('.text-accent-fg')).toHaveTextContent('import');
    expect(canvasElement.querySelectorAll('[data-part="line-number"]')).toHaveLength(
      SNIPPET.split('\n').length,
    );
    expectBarAboveCode(canvasElement);
  }),
};

export const CSSStyled: Story = {
  name: 'CSS — Dark panel',
  // No Tailwind at all: the rules below are the whole design, so what you read is
  // what you would paste into your own stylesheet.
  parameters: { tailwind: false },
  args: {
    showLineNumbers: true,
    maxHeight: '260px',
    code: SNIPPET,
    label: 'Example source',
    outerClass: 'cb-dark',
  },
  render: (args) => html`
    <style>
      /* Pinned to the dark half of the theme: the tokens are light-dark() pairs, and
         color-scheme decides which half every one of them resolves to in here. */
      .cb-dark {
        color-scheme: dark;
        box-sizing: border-box;
        max-width: 42rem;
        overflow: hidden;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-subtle);
      }
      .cb-dark [data-part='pre'] {
        box-sizing: border-box;
        margin: 0;
        padding-block: 16px;
        padding-inline: 0 16px;
        color: var(--demo-fg);
        font-family:
          ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New',
          monospace;
        font-size: 13px;
        line-height: 1.625;
        tab-size: 2;
      }
      /* Without a reset the browser gives the code element its own monospace face. The
         gutter is in the pre's, and two faces on one line push the numbers out of step. */
      .cb-dark [data-part='code'] {
        font: inherit;
      }
      /* Inside the block: the panel clips, so an outset ring would be cut off. */
      .cb-dark [data-part='pre']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      /* The gutter is a float, so its border is the rule between numbers and code. */
      .cb-dark [data-part='line-numbers'] {
        margin-inline-end: 16px;
        padding-inline: 16px;
        border-inline-end: 1px solid var(--demo-line);
        color: var(--demo-fg-subtle);
      }
      /* A bar above the code (the actions come before the pre), so the button never covers
         a line: 40 px tall above its rule, the file name at the start, Copy at the end, a
         whole 4 px in. */
      .cb-dark [data-part='actions'] {
        box-sizing: content-box;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        height: 40px;
        padding-inline: 16px 4px;
        border-block-end: 1px solid var(--demo-line);
      }
      .cb-dark .cb-file {
        min-width: 0;
        overflow: hidden;
        color: var(--demo-fg-muted);
        font-family:
          ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New',
          monospace;
        font-size: 12px;
        line-height: 16px;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      /* A compact 32 px button; a flex box, not an inline one, so it does not sit on a text
         line inside the copy button's host. */
      .cb-dark [data-part='actions'] button {
        display: flex;
        align-items: center;
        box-sizing: border-box;
        height: 32px;
        padding: 0 10px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
        color: var(--demo-fg);
        font: inherit;
        font-size: 12px;
        font-weight: 500;
        line-height: 16px;
        cursor: pointer;
      }
      .cb-dark [data-part='actions'] button:hover {
        background: var(--demo-muted);
      }
      .cb-dark [data-part='actions'] button:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      @media (prefers-reduced-motion: no-preference) {
        .cb-dark [data-part='actions'] button {
          transition: background-color 0.15s;
        }
      }
      /* One rule per token kind. Every one clears 4.5:1 on the panel — a palette
         whose comments vanish is a palette that has not been checked. */
      .cb-dark .tok-comment {
        color: var(--demo-fg-subtle);
        font-style: italic;
      }
      .cb-dark .tok-string {
        color: var(--demo-success-fg);
      }
      .cb-dark .tok-number {
        color: var(--demo-warning-fg);
      }
      .cb-dark .tok-keyword {
        color: var(--demo-accent-fg);
      }
      .cb-dark .tok-fn {
        color: var(--demo-info-fg);
      }
    </style>
    ${render(
      args,
      unsafeHTML(
        barLabel(FILE_NAME, 'cb-file') +
          copyButton(undefined, args.code) +
          highlight(args.code ?? SNIPPET, TOKEN_CLASSES),
      ),
    )}
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const pre = canvasElement.querySelector<HTMLElement>('[data-part="pre"]')!;
    // The panel pins the dark scheme, so its text is the dark half of the token in any theme.
    expect(getComputedStyle(pre).colorScheme).toBe('dark');
    expect(getComputedStyle(pre).color).toBe(darkHalf('--demo-fg'));
    expect(pre).toHaveAttribute('tabindex', '0');
    expect(canvas.getByRole('button', { name: /copy/i })).toBeInTheDocument();
    expect(getComputedStyle(canvas.getByText(FILE_NAME)).color).toBe(darkHalf('--demo-fg-muted'));
    const keyword = canvasElement.querySelector<HTMLElement>('.tok-keyword')!;
    expect(getComputedStyle(keyword).color).toBe(darkHalf('--demo-accent-fg'));
    expectBarAboveCode(canvasElement);
  }),
};

// ── Styled: light docs snippet (Tailwind / CSS pair) ───────────────────────
// The same parts, the other way to theme them: no pinned scheme, so the snippet
// follows the page — a light well on a light page, a dark one on a dark page. The
// component contributes no colour of its own, so nothing here is fighting a
// built-in default.

export const TailwindLight: Story = {
  name: 'Tailwind — Light snippet',
  parameters: { tailwind: true },
  args: {
    showLineNumbers: true,
    code: SNIPPET,
    outerClass: 'relative max-w-xl overflow-hidden rounded-lg border border-line bg-subtle',
    preClass:
      'm-0 py-3.5 pe-4 ps-0 font-mono text-[13px] leading-relaxed [tab-size:2] text-fg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring',
    lineNumbersClass: 'me-3.5 border-e border-line px-3.5 text-fg-subtle',
  },
  render: (args) => render(args, unsafeHTML(highlight(args.code ?? SNIPPET, TOKENS_TW))),
  play: inTestRunner(async ({ canvasElement }) => {
    const gutter = canvasElement.querySelector<HTMLElement>('[data-part="line-numbers"]')!;
    // 5.1:1 on the well in the light theme, 7.9:1 in the dark — a gutter still has to be legible.
    expect(gutter.className).toContain('text-fg-subtle');
    expect(canvasElement.querySelector('.text-accent-fg')).toHaveTextContent('import');
  }),
};

export const CSSLight: Story = {
  name: 'CSS — Light snippet',
  parameters: { tailwind: false },
  args: { showLineNumbers: true, code: SNIPPET, outerClass: 'cb-light' },
  render: (args) => html`
    <style>
      .cb-light {
        box-sizing: border-box;
        max-width: 36rem;
        overflow: hidden;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-subtle);
      }
      .cb-light [data-part='pre'] {
        box-sizing: border-box;
        margin: 0;
        padding-block: 14px;
        padding-inline: 0 16px;
        color: var(--demo-fg);
        font-family:
          ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New',
          monospace;
        font-size: 13px;
        line-height: 1.625;
        tab-size: 2;
      }
      /* One face for the gutter and the code, or the numbers drift out of step. */
      .cb-light [data-part='code'] {
        font: inherit;
      }
      /* Inside the block: the snippet clips, so an outset ring would be cut off. */
      .cb-light [data-part='pre']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      .cb-light [data-part='line-numbers'] {
        margin-inline-end: 14px;
        padding-inline: 14px;
        border-inline-end: 1px solid var(--demo-line);
        color: var(--demo-fg-subtle);
      }
      /* The same five token classes as the dark panel, and the same tokens: with no
         pinned scheme they follow the page, so the markup and the rules do not change
         between themes — only what the tokens resolve to does. */
      .cb-light .tok-comment {
        color: var(--demo-fg-subtle);
        font-style: italic;
      }
      .cb-light .tok-string {
        color: var(--demo-success-fg);
      }
      .cb-light .tok-number {
        color: var(--demo-warning-fg);
      }
      .cb-light .tok-keyword {
        color: var(--demo-accent-fg);
      }
      .cb-light .tok-fn {
        color: var(--demo-info-fg);
      }
    </style>
    ${render(args, unsafeHTML(highlight(args.code ?? SNIPPET, TOKEN_CLASSES)))}
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const gutter = canvasElement.querySelector<HTMLElement>('[data-part="line-numbers"]')!;
    expect(getComputedStyle(gutter).color).toBe(themeColor('--demo-fg-subtle'));
    const keyword = canvasElement.querySelector<HTMLElement>('.tok-keyword')!;
    expect(getComputedStyle(keyword).color).toBe(themeColor('--demo-accent-fg'));
  }),
};

// ── Styled: soft-wrapped request (Tailwind / CSS pair) ─────────────────────
// The other layout: `wrap` soft-wraps long lines instead of scrolling them, which suits a
// docs snippet a reader copies rather than reads line by line — a long shell command, an
// API request. Unbounded and wrapped, the block cannot scroll, so the component leaves it
// out of the tab order: the copy button is the only stop. No gutter either: a wrapped line
// spans several rows, and one number per source line would no longer sit beside its line.
// The copy button sits in the same header bar as the dark panel's, beside the language, so
// the wrapped text takes the whole width and never runs under it.

const REQUEST = `curl -X POST https://api.example.com/v1/projects -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" -d '{"name":"empty-tortilla","visibility":"private"}'`;

/** The soft-wrapped request's language, shown in its header bar. */
const LANGUAGE_NAME = 'Shell';

const WRAP = {
  outer: 'max-w-xl overflow-hidden rounded-lg border border-line bg-subtle',
  // The outline only shows if a control turns wrap off and the block starts to scroll.
  pre: 'm-0 px-4 py-3 font-mono text-[13px] leading-relaxed text-fg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring',
};

export const TailwindSoftWrap: Story = {
  name: 'Tailwind — Soft wrap',
  parameters: { tailwind: true },
  args: {
    wrap: true,
    code: REQUEST,
    language: 'shell',
    label: 'API request',
    outerClass: WRAP.outer,
    preClass: WRAP.pre,
    actionsClass: BAR.actions,
  },
  render: (args) =>
    render(
      args,
      unsafeHTML(barLabel(LANGUAGE_NAME, BAR.label) + copyButton(BAR.button, args.code ?? REQUEST)),
    ),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const pre = canvasElement.querySelector<HTMLElement>('[data-part="pre"]')!;
    expect(getComputedStyle(pre).whiteSpace).toBe('pre-wrap');
    // Wrapped and unbounded: nothing to scroll, so no tab stop on the block itself.
    expect(pre).not.toHaveAttribute('tabindex');
    expect(canvas.getByRole('button', { name: /copy/i })).toBeInTheDocument();
    expectBarAboveCode(canvasElement);
  }),
};

export const CSSSoftWrap: Story = {
  name: 'CSS — Soft wrap',
  parameters: { tailwind: false },
  args: {
    wrap: true,
    code: REQUEST,
    language: 'shell',
    label: 'API request',
    outerClass: 'cb-wrap',
  },
  render: (args) => html`
    <style>
      .cb-wrap {
        box-sizing: border-box;
        max-width: 36rem;
        overflow: hidden;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-subtle);
      }
      /* The whole width is the code's: the button is in the bar above. */
      .cb-wrap [data-part='pre'] {
        box-sizing: border-box;
        margin: 0;
        padding: 12px 16px;
        color: var(--demo-fg);
        font-family:
          ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New',
          monospace;
        font-size: 13px;
        line-height: 1.625;
      }
      .cb-wrap [data-part='code'] {
        font: inherit;
      }
      /* Only reachable if wrap is turned off and the block starts to scroll. */
      .cb-wrap [data-part='pre']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      /* The dark panel's 40 px bar: the language at the start, Copy at the end, 4 px in. */
      .cb-wrap [data-part='actions'] {
        box-sizing: content-box;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        height: 40px;
        padding-inline: 16px 4px;
        border-block-end: 1px solid var(--demo-line);
      }
      .cb-wrap .cb-lang {
        min-width: 0;
        overflow: hidden;
        color: var(--demo-fg-muted);
        font-family:
          ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New',
          monospace;
        font-size: 12px;
        line-height: 16px;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      /* A compact 32 px button; a flex box, not an inline one, so it does not sit on a text
         line inside the copy button's host. */
      .cb-wrap [data-part='actions'] button {
        display: flex;
        align-items: center;
        box-sizing: border-box;
        height: 32px;
        padding: 0 10px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
        color: var(--demo-fg);
        font: inherit;
        font-size: 12px;
        font-weight: 500;
        line-height: 16px;
        cursor: pointer;
      }
      .cb-wrap [data-part='actions'] button:hover {
        background: var(--demo-muted);
      }
      .cb-wrap [data-part='actions'] button:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      @media (prefers-reduced-motion: no-preference) {
        .cb-wrap [data-part='actions'] button {
          transition: background-color 0.15s;
        }
      }
    </style>
    ${render(
      args,
      unsafeHTML(barLabel(LANGUAGE_NAME, 'cb-lang') + copyButton(undefined, args.code ?? REQUEST)),
    )}
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const pre = canvasElement.querySelector<HTMLElement>('[data-part="pre"]')!;
    expect(getComputedStyle(pre).whiteSpace).toBe('pre-wrap');
    expect(getComputedStyle(pre).paddingInlineEnd).toBe('16px');
    expect(pre).not.toHaveAttribute('tabindex');
    expect(getComputedStyle(within(canvasElement).getByText(LANGUAGE_NAME)).color).toBe(
      themeColor('--demo-fg-muted'),
    );
    expectBarAboveCode(canvasElement);
  }),
};

// ── Terminal ───────────────────────────────────────────────────────────────
// A terminal *is* a code block: a prompt glyph
// per line, a dark ground, a monospace face and a copy button — so it is a stylesheet on
// this component, not a new tag. The prompt lines carry `data-prompt` so a stylesheet can
// mark them and the copy value stays the commands without the `$`.
//
// Like the dark panel it pins `color-scheme: dark`, so it is a dark window on either page and
// still paints with theme tokens only — the three dots are the theme's danger, warning and
// success fills. The window chrome stays physical (dots on the left, copy on the right): the
// dots are one pseudo-element and two box-shadows, which do not mirror, and a shell session
// reads left to right in any locale. The copy button sits in the title bar, above the scroll
// area, so no scrollbar ever reaches it.

const SESSION = `npm install @empty-tortilla/core
added 6 packages, and audited 7 packages in 3s
found 0 vulnerabilities
npm ls @empty-tortilla/core
my-app@1.0.0 /home/you/my-app
└── @empty-tortilla/core@0.0.1
npm run dev`;

/** Commands become prompt lines, output stays plain. */
const terminal = (session: string, promptClass: string, outputClass: string) =>
  session
    .split('\n')
    .map((line) =>
      line.startsWith('npm ')
        ? `<span data-prompt class="${promptClass}">${escapeHtml(line)}</span>`
        : `<span class="${outputClass}">${escapeHtml(line)}</span>`,
    )
    .join('\n');

const COMMANDS = SESSION.split('\n')
  .filter((l) => l.startsWith('npm '))
  .join('\n');

/**
 * A shell session styled as a terminal window. Command lines get a `$` prompt from the
 * stylesheet; output lines stay plain. Copy copies the three commands only, without prompts
 * or output.
 */
export const TailwindTerminal: Story = {
  name: 'Tailwind — Terminal',
  parameters: { tailwind: true },
  args: {
    code: SESSION,
    language: 'shell',
    label: 'Terminal',
    outerClass:
      'scheme-dark relative max-w-xl overflow-hidden rounded-lg border border-line bg-subtle pt-10 shadow-sm before:absolute before:left-3 before:top-3.5 before:h-3 before:w-3 before:rounded-full before:bg-danger before:shadow-[18px_0_0_var(--demo-warning),36px_0_0_var(--demo-success)]',
    preClass:
      'm-0 overflow-x-auto px-4 pb-4 font-mono text-[13px] leading-6 text-fg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring',
    actionsClass: 'absolute right-2 top-1 flex',
  },
  render: (args) =>
    render(
      args,
      unsafeHTML(
        copyButton(
          'flex h-8 items-center rounded-md px-2.5 text-xs font-medium text-fg hover:bg-muted motion-safe:transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
          COMMANDS,
        ) +
          terminal(
            args.code ?? SESSION,
            // Single quotes inside the class: it is written into a double-quoted attribute.
            "text-fg before:me-2 before:text-accent-fg before:content-['$']",
            'text-fg-muted',
          ),
      ),
    ),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvasElement.querySelectorAll('[data-prompt]')).toHaveLength(3);
    // The copy button carries the commands only — what you would paste into your own shell.
    expect(canvas.getByRole('button', { name: /copy/i })).toBeInTheDocument();
    expect(
      (canvasElement.querySelector('empty-tortilla-copy-button') as HTMLElement & { value: string })
        .value,
    ).toBe(COMMANDS);
  }),
};

/**
 * A shell session styled as a terminal window. Command lines get a `$` prompt from the
 * stylesheet; output lines stay plain. Copy copies the three commands only, without prompts
 * or output.
 */
export const CSSTerminal: Story = {
  name: 'CSS — Terminal',
  parameters: { tailwind: false },
  args: { code: SESSION, language: 'shell', label: 'Terminal', outerClass: 'cb-term' },
  render: (args) => html`
    <style>
      /* Pinned to the dark half of the theme, like the dark panel: a terminal is a dark
         window on a light page too. */
      .cb-term {
        color-scheme: dark;
        box-sizing: border-box;
        position: relative;
        max-width: 36rem;
        overflow: hidden;
        padding-top: 40px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-subtle);
        box-shadow: var(--demo-shadow-sm);
      }
      /* Window chrome: three dots drawn with one pseudo-element, centred in the 40 px bar
         with the copy button. */
      .cb-term::before {
        content: '';
        position: absolute;
        top: 14px;
        left: 12px;
        width: 12px;
        height: 12px;
        border-radius: 9999px;
        background: var(--demo-danger);
        box-shadow:
          18px 0 0 var(--demo-warning),
          36px 0 0 var(--demo-success);
      }
      .cb-term [data-part='actions'] {
        position: absolute;
        top: 4px;
        right: 8px;
        display: flex;
      }
      /* A compact 32 px button; a flex box, not an inline one, so it does not sit on a text
         line inside the copy button's host. */
      .cb-term [data-part='actions'] button {
        display: flex;
        align-items: center;
        box-sizing: border-box;
        height: 32px;
        padding: 0 10px;
        border: 0;
        border-radius: var(--demo-radius);
        background: transparent;
        color: var(--demo-fg);
        font: inherit;
        font-size: 12px;
        font-weight: 500;
        line-height: 16px;
        cursor: pointer;
      }
      .cb-term [data-part='actions'] button:hover {
        background: var(--demo-muted);
      }
      .cb-term [data-part='actions'] button:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      @media (prefers-reduced-motion: no-preference) {
        .cb-term [data-part='actions'] button {
          transition: background-color 0.15s;
        }
      }
      .cb-term [data-part='pre'] {
        box-sizing: border-box;
        margin: 0;
        padding: 0 16px 16px;
        overflow-x: auto;
        color: var(--demo-fg);
        font-family:
          ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New',
          monospace;
        font-size: 13px;
        line-height: 24px;
      }
      .cb-term [data-part='code'] {
        font: inherit;
      }
      /* Inside the block: the window clips, so an outset ring would be cut off. */
      .cb-term [data-part='pre']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      .cb-term [data-prompt] {
        color: var(--demo-fg);
      }
      .cb-term [data-prompt]::before {
        content: '$';
        margin-inline-end: 8px;
        color: var(--demo-accent-fg);
      }
      .cb-term .out {
        color: var(--demo-fg-muted);
      }
    </style>
    ${render(
      args,
      unsafeHTML(copyButton(undefined, COMMANDS) + terminal(args.code ?? SESSION, '', 'out')),
    )}
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const prompt = canvasElement.querySelector<HTMLElement>('[data-prompt]')!;
    expect(getComputedStyle(prompt, '::before').content).toBe('"$"');
    expect(
      getComputedStyle(canvasElement.querySelector('[data-part="pre"]')!).fontFamily,
    ).toContain('monospace');
  }),
};
