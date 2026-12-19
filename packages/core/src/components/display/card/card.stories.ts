import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Display/Card',
  component: 'empty-tortilla-card',
  tags: ['autodocs'],
  argTypes: {
    outerClass: { control: 'text' },
    headerClass: { control: 'text' },
    bodyClass: { control: 'text' },
    footerClass: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

/**
 * Every prop bound through args; children are the story's demo content and
 * intentionally not args-driven: slotted content is not one controllable value.
 */
const renderCard = (args: Record<string, any>, slot: ReturnType<typeof html>) => html`
  <empty-tortilla-card
    .outerClass=${args.outerClass}
    .headerClass=${args.headerClass}
    .bodyClass=${args.bodyClass}
    .footerClass=${args.footerClass}
    >${slot}</empty-tortilla-card
  >
`;

// ── Default (body only) ──────────────────────────────────────────────────

/**
 * Bare by design: a card with only body content and no styles is just its text.
 */
export const Default: Story = {
  render: (args) => renderCard(args, html`This is a plain card with only body content.`),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText(/plain card/i)).toBeInTheDocument();
  }),
};

// ── With Header and Footer ───────────────────────────────────────────────

export const WithHeaderAndFooter: Story = {
  render: (args) =>
    renderCard(
      args,
      html`
        <h3 slot="header">Card title</h3>
        This card has a header and a footer, in addition to its body content.
        <div slot="footer">Footer actions</div>
      `,
    ),
};

// ── Tailwind Styled ───────────────────────────────────────────────────────

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    outerClass: 'max-w-sm rounded-lg border border-line bg-surface shadow-sm',
    headerClass: 'px-4 py-3 border-b border-line font-semibold text-fg',
    bodyClass: 'px-4 py-3 text-sm text-fg-muted',
    footerClass: 'px-4 py-3 border-t border-line flex flex-wrap justify-end gap-2',
  },
  render: (args) =>
    renderCard(
      args,
      html`
        <span slot="header">Payment method</span>
        Update your billing details and payment method for the account.
        <button
          slot="footer"
          type="button"
          class="cursor-pointer rounded-md px-3 py-2 text-sm font-medium text-fg hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Cancel
        </button>
        <button
          slot="footer"
          type="button"
          class="cursor-pointer rounded-md bg-accent px-3 py-2 text-sm font-medium text-on-accent hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Save
        </button>
      `,
    ),
};

// ── CSS Styled ────────────────────────────────────────────────────────────

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  render: (args) => html`
    <style>
      .css-card-demo [data-empty-tortilla-component-name='card'] {
        box-sizing: border-box;
        max-width: 24rem;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-sm);
      }
      .css-card-demo [data-part='header'] {
        padding: 12px 16px;
        border-bottom: 1px solid var(--demo-line);
        color: var(--demo-fg);
        font-weight: 600;
        line-height: 24px;
      }
      .css-card-demo [data-part='body'] {
        padding: 12px 16px;
        color: var(--demo-fg-muted);
        font-size: 14px;
        line-height: 20px;
      }
      .css-card-demo [data-part='footer'] {
        display: flex;
        flex-wrap: wrap;
        justify-content: flex-end;
        gap: 8px;
        padding: 12px 16px;
        border-top: 1px solid var(--demo-line);
      }
      .css-card-demo [data-part='footer'] button {
        margin: 0;
        padding: 8px 12px;
        border: 0;
        border-radius: var(--demo-radius);
        background: transparent;
        color: var(--demo-fg);
        font: inherit;
        font-size: 14px;
        font-weight: 500;
        line-height: 20px;
        cursor: pointer;
      }
      .css-card-demo [data-part='footer'] button:hover {
        background: var(--demo-muted);
      }
      .css-card-demo [data-part='footer'] button.primary {
        background: var(--demo-accent);
        color: var(--demo-on-accent);
      }
      .css-card-demo [data-part='footer'] button.primary:hover {
        background: var(--demo-accent-hover);
      }
      .css-card-demo [data-part='footer'] button:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
    </style>
    <div class="css-card-demo">
      ${renderCard(
        args,
        html`
          <span slot="header">Payment method</span>
          Update your billing details and payment method for the account.
          <button slot="footer" type="button">Cancel</button>
          <button slot="footer" type="button" class="primary">Save</button>
        `,
      )}
    </div>
  `,
};

// ── Comment (a card with a header, a body and nested replies) ─────────────────────────────
// Ant Design's Comment is a card: author and time in the header, the text in the body, the
// actions in the footer. Replies are the same card nested inside a collapsible in the footer.

type CommentData = { author: string; initials: string; time: string; text: string };

const COMMENT: CommentData = {
  author: 'Priya Natarajan',
  initials: 'PN',
  time: '2 hours ago',
  text: 'The new focus ring looks great in dark mode. Could we bump the offset a touch so it clears the border on the ghost buttons?',
};
const REPLIES: CommentData[] = [
  {
    author: 'Tomás Rivera',
    initials: 'TR',
    time: '1 hour ago',
    text: 'Good call. A 2px offset clears it everywhere I tried.',
  },
  {
    author: 'Priya Natarajan',
    initials: 'PN',
    time: '40 minutes ago',
    text: 'Perfect, shipping it with the next batch.',
  },
];

const commentCard = (
  args: Record<string, any>,
  c: CommentData,
  classes: Record<string, string>,
  footer: ReturnType<typeof html> = html``,
) =>
  renderCard(
    args,
    html`
      <div slot="header" class=${classes.header ?? ''}>
        <span class=${classes.avatar ?? ''} aria-hidden="true">${c.initials}</span>
        <span class=${classes.author ?? ''}>${c.author}</span>
        <time class=${classes.time ?? ''}>${c.time}</time>
      </div>
      <p class=${classes.text ?? ''}>${c.text}</p>
      ${footer}
    `,
  );

const commentThread = (args: Record<string, any>, classes: Record<string, string>) => html`
  <div class=${`comment-demo ${classes.root ?? ''}`.trim()}>
    ${commentCard(
      args,
      COMMENT,
      classes,
      html`
        <div slot="footer" class=${classes.footer ?? ''}>
          <button type="button" class=${classes.action ?? ''}>Reply</button>
          <button type="button" class=${classes.action ?? ''}>Like</button>
          <empty-tortilla-collapsible
            class=${classes.replies ?? ''}
            trigger-text=${`${REPLIES.length} replies`}
            .triggerClass=${classes.action}
            .contentClass=${classes.repliesContent}
          >
            ${REPLIES.map((r) => commentCard(args, r, classes))}
          </empty-tortilla-collapsible>
        </div>
      `,
    )}
  </div>
`;

const commentPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  expect(canvas.getByText(COMMENT.text)).toBeInTheDocument();
  expect(canvas.getByText(REPLIES[0].text)).not.toBeVisible();
  await userEvent.click(canvas.getByRole('button', { name: '2 replies' }));
  await waitFor(() => expect(canvas.getByText(REPLIES[0].text)).toBeVisible());
  expect(canvas.getAllByText(COMMENT.author)).toHaveLength(2);
};

export const TailwindComment: Story = {
  name: 'Tailwind — Comment',
  parameters: { tailwind: true },
  args: {
    outerClass: 'block rounded-lg border border-line bg-surface',
    headerClass: 'px-4 pt-3',
    bodyClass: 'px-4 py-2 text-sm text-fg-muted',
    footerClass: 'px-4 pb-3',
  },
  render: (args) =>
    commentThread(args, {
      root: 'w-full max-w-[28rem]',
      header: 'flex items-center gap-2',
      avatar:
        'grid h-8 w-8 shrink-0 place-items-center rounded-full bg-muted text-xs font-semibold text-fg',
      author: 'text-sm font-semibold text-fg',
      time: 'text-xs text-fg-subtle',
      text: 'm-0',
      // The actions are ghost buttons: the negative margin lines their labels up with the text.
      footer: '-ms-2 flex flex-wrap items-center gap-1',
      action:
        'min-h-6 cursor-pointer rounded-md px-2 py-1 text-xs font-medium text-fg-muted hover:bg-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
      replies: 'basis-full',
      repliesContent: 'ms-2 mt-3 flex flex-col gap-3 border-s-2 border-line ps-4',
    }),
  play: inTestRunner(commentPlay),
};

export const CSSComment: Story = {
  name: 'CSS — Comment',
  parameters: { tailwind: false },
  args: { outerClass: 'css-comment' },
  render: (args) => html`
    <style>
      .css-comment-demo {
        width: min(28rem, 100%);
        line-height: 1.5;
      }
      .css-comment-demo .css-comment {
        display: block;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
      }
      .css-comment-demo .css-comment [data-part='header'] {
        padding: 12px 16px 0;
      }
      .css-comment-demo .css-comment [data-part='header'] > div {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .css-comment-demo .css-comment [data-part='header'] span[aria-hidden] {
        display: grid;
        flex-shrink: 0;
        place-items: center;
        width: 32px;
        height: 32px;
        border-radius: 9999px;
        background: var(--demo-muted);
        color: var(--demo-fg);
        font-size: 12px;
        font-weight: 600;
        line-height: 16px;
      }
      .css-comment-demo .css-comment [data-part='header'] span:not([aria-hidden]) {
        color: var(--demo-fg);
        font-size: 14px;
        font-weight: 600;
        line-height: 20px;
      }
      .css-comment-demo .css-comment [data-part='header'] time {
        color: var(--demo-fg-subtle);
        font-size: 12px;
        line-height: 16px;
      }
      .css-comment-demo .css-comment [data-part='body'] {
        padding: 8px 16px;
        color: var(--demo-fg-muted);
        font-size: 14px;
        line-height: 20px;
      }
      .css-comment-demo .css-comment [data-part='body'] p {
        margin: 0;
      }
      .css-comment-demo .css-comment [data-part='footer'] {
        padding: 0 16px 12px;
      }
      /* The actions are ghost buttons: the negative margin lines their labels up with the text. */
      .css-comment-demo .css-comment [data-part='footer'] > div {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 4px;
        margin-inline-start: -8px;
      }
      .css-comment-demo .css-comment [data-part='footer'] button {
        min-height: 24px;
        margin: 0;
        padding: 4px 8px;
        border: 0;
        border-radius: var(--demo-radius);
        background: transparent;
        color: var(--demo-fg-muted);
        font: inherit;
        font-size: 12px;
        font-weight: 500;
        line-height: 16px;
        cursor: pointer;
      }
      .css-comment-demo .css-comment [data-part='footer'] button:hover {
        background: var(--demo-muted);
        color: var(--demo-fg);
      }
      .css-comment-demo .css-comment [data-part='footer'] button:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .css-comment-demo .css-comment [data-part='footer'] empty-tortilla-collapsible {
        flex-basis: 100%;
      }
      /* :not([hidden]) — a display on the content part would otherwise show the closed replies. */
      .css-comment-demo .css-comment [data-part='footer'] [data-part='content']:not([hidden]) {
        display: flex;
        flex-direction: column;
        gap: 12px;
        margin-top: 12px;
        margin-inline-start: 8px;
        padding-inline-start: 16px;
        border-inline-start: 2px solid var(--demo-line);
      }
    </style>
    ${commentThread(args, { root: 'css-comment-demo' })}
  `,
  play: inTestRunner(commentPlay),
};

// ── Body only (Tailwind / CSS pair) ─────────────────────────────────────────
// With nothing in the header or footer slot the card renders neither part: the body is the whole
// card. A help centre's topic tiles — a title, a line of text and a link, all inside the body.

const TOPICS = [
  {
    title: 'Invite your team',
    text: 'Add people by email and choose what each of them can change.',
    href: '#invite',
  },
  {
    title: 'Connect a domain',
    text: 'Point your own domain at the workspace and turn on HTTPS.',
    href: '#domain',
  },
];

const topicCards = (args: Record<string, any>, classes: Record<string, string>) => html`
  <div class=${classes.grid ?? ''}>
    ${TOPICS.map((t) =>
      renderCard(
        args,
        html`
          <h3 class=${classes.title ?? ''}>${t.title}</h3>
          <p class=${classes.text ?? ''}>${t.text}</p>
          <a class=${classes.link ?? ''} href=${t.href}>Read the guide</a>
        `,
      ),
    )}
  </div>
`;

const playBodyOnly = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const cards = canvasElement.querySelectorAll('[data-empty-tortilla-component-name="card"]');
  expect(cards).toHaveLength(2);
  expect(canvasElement.querySelector('[data-part="header"]')).toBeNull();
  expect(canvasElement.querySelector('[data-part="footer"]')).toBeNull();
  expect(within(canvasElement).getAllByRole('link', { name: 'Read the guide' })).toHaveLength(2);
};

export const TailwindBodyOnly: Story = {
  name: 'Tailwind — Body only',
  parameters: { tailwind: true },
  args: {
    outerClass: 'block h-full rounded-lg border border-line bg-surface shadow-sm',
    bodyClass: 'flex h-full flex-col items-start gap-1 p-4',
  },
  render: (args) =>
    topicCards(args, {
      grid: 'grid w-full max-w-2xl gap-3 sm:grid-cols-2',
      title: 'm-0 text-base font-semibold text-fg',
      text: 'm-0 text-sm text-fg-muted',
      link: 'mt-2 inline-flex min-h-6 items-center rounded-sm text-sm font-medium text-accent-fg underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
    }),
  play: inTestRunner(playBodyOnly),
};

export const CSSBodyOnly: Story = {
  name: 'CSS — Body only',
  parameters: { tailwind: false },
  render: (args) => html`
    <style>
      .css-card-topics {
        display: grid;
        gap: 12px;
        width: 100%;
        max-width: 42rem;
      }
      @media (min-width: 640px) {
        .css-card-topics {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
      }
      .css-card-topics [data-empty-tortilla-component-name='card'] {
        box-sizing: border-box;
        height: 100%;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-sm);
      }
      .css-card-topics [data-part='body'] {
        box-sizing: border-box;
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 4px;
        height: 100%;
        padding: 16px;
      }
      .css-card-topics h3 {
        margin: 0;
        color: var(--demo-fg);
        font-size: 16px;
        font-weight: 600;
        line-height: 24px;
      }
      .css-card-topics p {
        margin: 0;
        color: var(--demo-fg-muted);
        font-size: 14px;
        line-height: 20px;
      }
      .css-card-topics a {
        display: inline-flex;
        align-items: center;
        min-height: 24px;
        margin-top: 8px;
        border-radius: var(--demo-radius-sm);
        color: var(--demo-accent-fg);
        font-size: 14px;
        font-weight: 500;
        line-height: 20px;
        text-decoration: underline;
      }
      .css-card-topics a:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
    </style>
    ${topicCards(args, { grid: 'css-card-topics' })}
  `,
  play: inTestRunner(playBodyOnly),
};
