import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing } from 'lit';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Navigation/Skip Nav',
  component: 'empty-tortilla-skip-nav',
  tags: ['autodocs'],
  args: {
    target: '[data-page-main]',
    label: 'Skip to content',
    hideUntilFocus: true,
    onEmptyTortillaSkipNavSkip: fn(),
  },
  argTypes: {
    target: { control: 'text' },
    label: { control: 'text' },
    hideUntilFocus: { control: 'boolean' },
    outerClass: { control: 'text' },
    linkClass: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

/**
 * Every prop bound through args so any story's Controls panel works. The page
 * around the link is the fixture: a nav to skip over and a `main` to land on.
 */
const renderPage = (args: Record<string, any>, cls = '') => html`
  <div class=${cls || nothing}>
    <empty-tortilla-skip-nav
      .target=${args.target ?? '[data-page-main]'}
      .label=${args.label ?? 'Skip to content'}
      .hideUntilFocus=${args.hideUntilFocus ?? true}
      .outerClass=${args.outerClass}
      .linkClass=${args.linkClass}
      @emptyTortillaSkipNavSkip=${args.onEmptyTortillaSkipNavSkip}
    ></empty-tortilla-skip-nav>
    <nav data-page-nav aria-label="Site">
      <a href="#one">Products</a>
      <a href="#two">Pricing</a>
      <a href="#three">Docs</a>
      <a href="#four">Blog</a>
    </nav>
    <main data-page-main>
      <h2>The article</h2>
      <p>
        ${(args.hideUntilFocus ?? true)
          ? 'Press Tab once from the top of the page: the skip link appears. Enter lands here.'
          : 'The skip link stays on show at the top of the page. Follow it and focus lands here.'}
      </p>
      <button type="button">First control in main</button>
    </main>
  </div>
`;

const play = async ({ args, canvasElement }: { args: any; canvasElement: HTMLElement }) => {
  const outer = canvasElement.querySelector<HTMLElement>(
    '[data-empty-tortilla-component-name="skip-nav"]',
  )!;
  const link = canvasElement.querySelector<HTMLElement>('[data-part="link"] a')!;
  if (args.hideUntilFocus ?? true) expect(outer).toHaveAttribute('data-state', 'hidden');
  link.focus();
  await waitFor(() => expect(outer).toHaveAttribute('data-state', 'visible'));
  await userEvent.click(link);
  await waitFor(() => expect(args.onEmptyTortillaSkipNavSkip).toHaveBeenCalledOnce());
  const main = canvasElement.querySelector<HTMLElement>('[data-page-main]')!;
  expect(main).toHaveAttribute('tabindex', '-1');
  expect(document.activeElement).toBe(main);
};

/**
 * Bare by design: the skip link, a nav and a `main`, with no classes and no stylesheet. The
 * link stays out of sight until it has focus; press Tab once from the top to see it.
 */
export const Default: Story = {
  render: (args) => renderPage(args),
  play: inTestRunner(play),
};

/** Always visible — for a page that gives the skip link a permanent place in its header. */
export const AlwaysVisible: Story = {
  args: { hideUntilFocus: false, label: 'Jump to the article' },
  render: (args) => renderPage(args),
  play: inTestRunner(play),
};

// ── Styled: Tailwind / CSS pair ────────────────────────────────────────────
// One design twice: a card standing in for the page, and the skip link as a primary button
// that lands at its top start corner once it has focus.

/** The page around the link — the card, its nav and its main — shared by the Tailwind stories. */
const TW_PAGE =
  'relative rounded-xl border border-line bg-surface p-6 font-sans [&_[data-page-nav]]:flex [&_[data-page-nav]]:flex-wrap [&_[data-page-nav]]:gap-x-4 [&_[data-page-nav]]:gap-y-1 [&_[data-page-nav]_a]:inline-block [&_[data-page-nav]_a]:rounded-sm [&_[data-page-nav]_a]:py-0.5 [&_[data-page-nav]_a]:text-sm [&_[data-page-nav]_a]:text-fg-muted [&_[data-page-nav]_a]:underline-offset-4 [&_[data-page-nav]_a:hover]:text-fg [&_[data-page-nav]_a:hover]:underline [&_[data-page-nav]_a:focus-visible]:outline-2 [&_[data-page-nav]_a:focus-visible]:outline-offset-2 [&_[data-page-nav]_a:focus-visible]:outline-ring [&_[data-page-main]]:mt-6 [&_[data-page-main]]:rounded-lg [&_[data-page-main]]:bg-subtle [&_[data-page-main]]:p-4 [&_[data-page-main]:focus]:outline-2 [&_[data-page-main]:focus]:outline-offset-2 [&_[data-page-main]:focus]:outline-ring [&_[data-page-main]_h2]:text-base [&_[data-page-main]_h2]:font-semibold [&_[data-page-main]_h2]:text-fg [&_[data-page-main]_p]:mt-2 [&_[data-page-main]_p]:text-sm [&_[data-page-main]_p]:text-fg-muted [&_[data-page-main]_button]:mt-4 [&_[data-page-main]_button]:inline-flex [&_[data-page-main]_button]:h-9 [&_[data-page-main]_button]:items-center [&_[data-page-main]_button]:rounded-md [&_[data-page-main]_button]:border [&_[data-page-main]_button]:border-line-strong [&_[data-page-main]_button]:bg-surface [&_[data-page-main]_button]:px-3 [&_[data-page-main]_button]:text-sm [&_[data-page-main]_button]:font-medium [&_[data-page-main]_button]:text-fg [&_[data-page-main]_button:hover]:bg-muted [&_[data-page-main]_button:focus-visible]:outline-2 [&_[data-page-main]_button:focus-visible]:outline-offset-2 [&_[data-page-main]_button:focus-visible]:outline-ring';

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    // The component keeps the link off-screen until focus; the stylesheet says where it lands.
    outerClass:
      'data-[state=visible]:absolute data-[state=visible]:start-3 data-[state=visible]:top-3 data-[state=visible]:z-10',
    linkClass:
      'inline-block rounded-md bg-accent px-4 py-2 text-sm font-semibold text-on-accent no-underline shadow-lg hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
  },
  render: (args) => renderPage(args, TW_PAGE),
  play: inTestRunner(play),
};

/** The page around the link, shared by the CSS stories (each adds the link's own rules). */
const CSS_PAGE = html`
  <style>
    .skip-demo.css {
      position: relative;
      padding: 24px;
      border: 1px solid var(--demo-line);
      border-radius: var(--demo-radius-xl);
      background: var(--demo-surface);
      font-family: ui-sans-serif, system-ui, sans-serif;
    }
    .skip-demo.css [data-page-nav] {
      display: flex;
      flex-wrap: wrap;
      gap: 4px 16px;
    }
    .skip-demo.css [data-page-nav] a {
      display: inline-block;
      padding: 2px 0;
      border-radius: var(--demo-radius-sm);
      font-size: 14px;
      line-height: 20px;
      color: var(--demo-fg-muted);
      text-decoration: none;
      text-underline-offset: 4px;
    }
    .skip-demo.css [data-page-nav] a:hover {
      color: var(--demo-fg);
      text-decoration: underline;
    }
    .skip-demo.css [data-page-nav] a:focus-visible {
      outline: 2px solid var(--demo-ring);
      outline-offset: 2px;
    }
    .skip-demo.css [data-page-main] {
      display: block;
      margin-top: 24px;
      padding: 16px;
      border-radius: var(--demo-radius-lg);
      background: var(--demo-subtle);
    }
    .skip-demo.css [data-page-main]:focus {
      outline: 2px solid var(--demo-ring);
      outline-offset: 2px;
    }
    .skip-demo.css [data-page-main] h2 {
      margin: 0;
      font-size: 16px;
      line-height: 24px;
      font-weight: 600;
      color: var(--demo-fg);
    }
    .skip-demo.css [data-page-main] p {
      margin: 8px 0 0;
      font-size: 14px;
      line-height: 20px;
      color: var(--demo-fg-muted);
    }
    /* A fixed 36px control: padding plus the border would make it 38. */
    .skip-demo.css [data-page-main] button {
      box-sizing: border-box;
      display: inline-flex;
      align-items: center;
      height: 36px;
      margin: 16px 0 0;
      padding: 0 12px;
      border: 1px solid var(--demo-line-strong);
      border-radius: var(--demo-radius);
      background: var(--demo-surface);
      color: var(--demo-fg);
      font: inherit;
      font-size: 14px;
      line-height: 20px;
      font-weight: 500;
      cursor: pointer;
    }
    .skip-demo.css [data-page-main] button:hover {
      background: var(--demo-muted);
    }
    .skip-demo.css [data-page-main] button:focus-visible {
      outline: 2px solid var(--demo-ring);
      outline-offset: 2px;
    }
  </style>
`;

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  render: (args) => html`
    ${CSS_PAGE}
    <style>
      /* Where the link lands once it has focus; the component handles hiding it before. */
      .skip-demo.css [data-empty-tortilla-component-name='skip-nav'][data-state='visible'] {
        position: absolute;
        top: 12px;
        inset-inline-start: 12px;
        z-index: 10;
      }
      .skip-demo.css [data-part='link'] a {
        display: inline-block;
        padding: 8px 16px;
        border-radius: var(--demo-radius);
        background: var(--demo-accent);
        color: var(--demo-on-accent);
        font-size: 14px;
        line-height: 20px;
        font-weight: 600;
        text-decoration: none;
        box-shadow: var(--demo-shadow-lg);
      }
      .skip-demo.css [data-part='link'] a:hover {
        background: var(--demo-accent-hover);
      }
      .skip-demo.css [data-part='link'] a:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
    </style>
    ${renderPage(args, 'skip-demo css')}
  `,
  play: inTestRunner(play),
};

// ── Always visible (Tailwind / CSS pair) ───────────────────────────────────
// `hideUntilFocus: false`: the link has a permanent place at the top of the page instead of
// appearing over it on focus, so it is styled as an in-flow link — a utility strip above the
// site nav — not a floating button. The page around it is the styled pair's.

export const TailwindAlwaysVisible: Story = {
  name: 'Tailwind — Always visible',
  parameters: { tailwind: true },
  args: {
    hideUntilFocus: false,
    label: 'Skip to the article',
    // A flex row, so the link's line box is its own and not the page's taller default.
    outerClass: 'mb-4 flex border-b border-line pb-3 text-sm',
    linkClass:
      'inline-block rounded-sm py-0.5 text-sm font-medium text-accent-fg underline underline-offset-4 hover:no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
  },
  render: (args) => renderPage(args, TW_PAGE),
  play: inTestRunner(play),
};

export const CSSAlwaysVisible: Story = {
  name: 'CSS — Always visible',
  parameters: { tailwind: false },
  args: { hideUntilFocus: false, label: 'Skip to the article' },
  render: (args) => html`
    ${CSS_PAGE}
    <style>
      /* Scoped one class deeper than the styled pair, whose floating-button rules share a
         docs page with these: everything they set is set again here. */
      .skip-demo.css.always [data-empty-tortilla-component-name='skip-nav'] {
        position: static;
        display: flex;
        font-size: 14px;
        line-height: 20px;
        margin-bottom: 16px;
        padding-bottom: 12px;
        border-bottom: 1px solid var(--demo-line);
      }
      .skip-demo.css.always [data-part='link'] a {
        display: inline-block;
        padding: 2px 0;
        background: none;
        box-shadow: none;
        border-radius: var(--demo-radius-sm);
        color: var(--demo-accent-fg);
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        text-decoration: underline;
        text-underline-offset: 4px;
      }
      .skip-demo.css.always [data-part='link'] a:hover {
        background: none;
        text-decoration: none;
      }
      .skip-demo.css.always [data-part='link'] a:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
    </style>
    ${renderPage(args, 'skip-demo css always')}
  `,
  play: inTestRunner(play),
};
