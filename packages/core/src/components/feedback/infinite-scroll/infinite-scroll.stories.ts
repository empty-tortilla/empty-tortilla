import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing } from 'lit';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Feedback/Infinite Scroll',
  component: 'empty-tortilla-infinite-scroll',
  tags: ['autodocs'],
  args: {
    live: 'polite',
    done: false,
    endLabel: 'No more items',
    loadedEndLabel: '{loaded} {end}',
    loadMoreLabel: 'Load more',
    loadedLabel: 'More items loaded',
    loadedRangeLabel: { one: 'Item {from} loaded', other: 'Items {from} to {to} loaded' },
    focusNewItems: true,
    itemSelector: '',
    locale: '',
    loading: false,
    loadingLabel: 'Loading more',
    manual: false,
    root: '#is-box-default',
    rootMargin: '0px',
    onEmptyTortillaInfiniteScrollLoadMore: fn(),
  },
  argTypes: {
    live: { control: 'select', options: ['polite', 'assertive', 'off'] },
    loading: { control: 'boolean' },
    done: { control: 'boolean' },
    manual: { control: 'boolean' },
    root: { control: 'text' },
    rootMargin: { control: 'text' },
    loadMoreLabel: { control: 'text' },
    loadingLabel: { control: 'text' },
    loadedLabel: { control: 'text' },
    loadedRangeLabel: { control: 'object' },
    focusNewItems: { control: 'boolean' },
    itemSelector: { control: 'text' },
    locale: { control: 'text' },
    endLabel: { control: 'text' },
    loadedEndLabel: { control: 'text' },
    outerClass: { control: 'text' },
    contentClass: { control: 'text' },
    footerClass: { control: 'text' },
    loadMoreClass: { control: 'text' },
    spinnerClass: { control: 'text' },
  },
};
export default meta;
type Story = StoryObj;

const rows = (count: number, from = 1, cls = '') =>
  Array.from({ length: count }, (_, i) => html`<li class=${cls}>Row ${from + i}</li>`);

/**
 * Every prop bound through args so any story's Controls panel works.
 * `root` names the story's own scroll box so the observer measures against it, not the
 * (unscrollable) canvas. Each story has its own box id: on the docs page every story is in one
 * document, and a shared id would resolve to the first story's box.
 */
const render = (
  args: Record<string, any>,
  content: unknown = html`<ul>
    ${rows(30)}
  </ul>`,
) => html`
  <empty-tortilla-infinite-scroll
    .live=${args.live ?? 'polite'}
    .loading=${Boolean(args.loading)}
    .done=${Boolean(args.done)}
    .manual=${Boolean(args.manual)}
    .root=${args.root ?? '#is-box-default'}
    .rootMargin=${args.rootMargin ?? '0px'}
    .loadMoreLabel=${args.loadMoreLabel ?? 'Load more'}
    .loadingLabel=${args.loadingLabel ?? 'Loading more'}
    .loadedLabel=${args.loadedLabel ?? 'More items loaded'}
    .loadedRangeLabel=${args.loadedRangeLabel}
    .focusNewItems=${args.focusNewItems ?? true}
    .itemSelector=${args.itemSelector || undefined}
    .locale=${args.locale || undefined}
    .endLabel=${args.endLabel ?? 'No more items'}
    .loadedEndLabel=${args.loadedEndLabel ?? '{loaded} {end}'}
    .outerClass=${args.outerClass}
    .contentClass=${args.contentClass}
    .footerClass=${args.footerClass}
    .loadMoreClass=${args.loadMoreClass}
    .spinnerClass=${args.spinnerClass}
    @emptyTortillaInfiniteScrollLoadMore=${args.onEmptyTortillaInfiniteScrollLoadMore}
  >
    ${content}
  </empty-tortilla-infinite-scroll>
`;

// The scroll box every story renders into. `id` is the story's own (its `root` arg names it);
// the styled pair dresses the box through `cls`.
const box = (id: string, inner: unknown, cls = '') => html`
  <!-- default-unstyled-exception: the feed scrolls inside its own box (the observer's root), so the box needs a height and overflow; focusable so a keyboard user can scroll it once nothing inside is (the "Done" state) -->
  <div
    id=${id}
    data-is-box
    class=${cls || nothing}
    style="block-size: 200px; overflow: auto"
    tabindex="0"
    role="region"
    aria-label="Feed"
  >
    ${inner}
  </div>
`;

// ── Unstyled ───────────────────────────────────────────────────────────────

/**
 * Bare by design: a plain list of rows with the footer's "Load more" button and live region
 * after it; only the scroll box has a height, so there is something to scroll. Nothing
 * answers the request here: scroll the box to the end (or press "Load more") and
 * `emptyTortillaInfiniteScrollLoadMore` shows in the Actions panel, but no rows arrive. Live feed
 * is the same component wired to load.
 */
export const Default: Story = {
  render: (args) => box('is-box-default', render(args)),
  play: inTestRunner(async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('button', { name: 'Load more' })).toBeEnabled();
    // Scrolling the box to the end brings the sentinel into view and asks for more.
    const scroller = canvasElement.querySelector('[data-is-box]')!;
    scroller.scrollTop = scroller.scrollHeight;
    await waitFor(() => expect(args.onEmptyTortillaInfiniteScrollLoadMore).toHaveBeenCalled());
  }),
};

/**
 * A working feed for the stories that load: each request appends ten rows after a short
 * delay, and the fourth page is the last. `args` still drives every prop; only the event
 * handler is replaced, and it forwards to the Controls action too.
 */
const feed = (args: Record<string, any>, rowClass = '') => {
  let page = 1;
  const onLoadMore = (e: Event) => {
    args.onEmptyTortillaInfiniteScrollLoadMore?.(e);
    const el = e.target as HTMLElement & { loading: boolean; done: boolean };
    const list = el.querySelector('ul')!;
    el.loading = true;
    setTimeout(() => {
      page += 1;
      for (let i = 1; i <= 10; i++) {
        const li = document.createElement('li');
        if (rowClass) li.className = rowClass;
        li.textContent = `Row ${(page - 1) * 10 + i}`;
        list.appendChild(li);
      }
      el.loading = false;
      if (page >= 4) el.done = true;
    }, 400);
  };
  return render(
    { ...args, onEmptyTortillaInfiniteScrollLoadMore: onLoadMore },
    html`<ul>
      ${rows(10, 1, rowClass)}
    </ul>`,
  );
};

/** The feed above, unstyled. Watch the live region announce each step. */
export const LiveFeed: Story = {
  name: 'Live feed',
  args: { root: '#is-box-live' },
  render: (args) => box('is-box-live', feed(args)),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const status = canvasElement.querySelector('[data-part="status"]')!;
    await userEvent.click(canvas.getByRole('button', { name: 'Load more' }));
    await waitFor(() => expect(status).toHaveTextContent('Loading more'));
    await waitFor(() => expect(status).toHaveTextContent('Items 11 to 20 loaded'), {
      timeout: 2000,
    });
    expect(canvasElement.querySelectorAll('li').length).toBe(20);
  }),
};

/**
 * `manual` with a working feed: press "Load more" from the keyboard. The button stays focused
 * (only `aria-disabled`) while loading, then focus moves to the first new row and the live
 * region says which rows arrived — a keyboard user reads on from there.
 */
export const ManualFeed: Story = {
  name: 'Manual feed (focus follows the load)',
  args: { manual: true, root: '#is-box-manual-feed' },
  render: (args) => box('is-box-manual-feed', feed(args)),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const button = canvas.getByRole('button', { name: 'Load more' });
    button.focus();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(canvasElement.querySelectorAll('li')[10]).toHaveFocus(), {
      timeout: 2000,
    });
  }),
};

/**
 * `manual`: nothing is observed; the button is the only way to ask. Nothing answers it here, so
 * a press only logs `emptyTortillaInfiniteScrollLoadMore` in the Actions panel; Manual feed loads.
 */
export const Manual: Story = {
  args: { manual: true, root: '#is-box-manual' },
  render: (args) =>
    box(
      'is-box-manual',
      render(
        args,
        html`<ul>
          ${rows(3)}
        </ul>`,
      ),
    ),
  play: inTestRunner(async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    // Three short rows: the sentinel is in view, yet nothing was asked for.
    await new Promise((r) => setTimeout(r, 150));
    expect(args.onEmptyTortillaInfiniteScrollLoadMore).not.toHaveBeenCalled();
    await userEvent.click(canvas.getByRole('button', { name: 'Load more' }));
    expect(args.onEmptyTortillaInfiniteScrollLoadMore).toHaveBeenCalledTimes(1);
  }),
};

export const Loading: Story = {
  args: { loading: true, root: '#is-box-loading' },
  render: (args) => box('is-box-loading', render(args)),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // aria-disabled, not disabled, so a focused button keeps focus through the load.
    expect(canvas.getByRole('button', { name: 'Load more' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    expect(canvasElement.querySelector('[data-part="loading"]')).toBeVisible();
    expect(canvasElement.querySelector('empty-tortilla-spinner')).not.toBeNull();
  }),
};

export const Done: Story = {
  args: { done: true, root: '#is-box-done' },
  render: (args) => box('is-box-done', render(args)),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.queryByRole('button', { name: 'Load more' })).toBeNull();
    expect(canvas.getByText('No more items')).toBeVisible();
  }),
};

// ── Styled: Tailwind / CSS pair ────────────────────────────────────────────
// The same design twice, on the working feed: a card that scrolls, rows with a hairline between
// them, a centred footer with a quiet "Load more" button, a ring spinner in the accent and a
// muted end note. The spinner's outer element is an inline `<span>`, so the ring needs
// `display: block` before width and height mean anything. The button is only ever
// `aria-disabled` while loading, so that — not `:disabled` — is the state to style: the spinner
// takes the label's place on the button (they share one grid cell), so nothing in the footer
// moves and a focused button stays where it was. Click the button (or scroll the box) to see
// pages arrive.

const loadsTwice = async (canvasElement: HTMLElement) => {
  const canvas = within(canvasElement);
  await userEvent.click(canvas.getByRole('button', { name: 'Load more' }));
  await waitFor(() => expect(canvasElement.querySelectorAll('li').length).toBe(20), {
    timeout: 2000,
  });
};

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    root: '#is-box-tailwind',
    outerClass: 'font-sans',
    // The content wrapper's only child is the <ul>, so `divide-y` there would separate nothing;
    // the hairlines go between the rows.
    contentClass: '[&_ul]:m-0 [&_ul]:list-none [&_ul]:p-0 [&_li+li]:border-t [&_li+li]:border-line',
    // The 1px sentinel on the first row; the loading spinner, the button and the end note
    // stacked in one cell of the second.
    footerClass:
      'grid place-items-center pb-3 pt-[11px] text-sm text-fg-subtle [&>:not([data-part=sentinel])]:col-start-1 [&>:not([data-part=sentinel])]:row-start-2 [&>[data-part=loading]]:pointer-events-none [&>[data-part=loading]]:z-10',
    loadMoreClass:
      'inline-flex h-9 items-center rounded-md border border-line-strong bg-surface px-3 text-sm font-medium text-fg hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-disabled:cursor-progress aria-disabled:text-transparent aria-disabled:hover:bg-surface',
    spinnerClass:
      'block size-4 rounded-full border-2 border-current border-t-transparent text-accent-fg motion-safe:animate-spin',
  },
  render: (args) =>
    box(
      'is-box-tailwind',
      feed(args, 'box-border min-h-8 px-3 text-sm leading-8'),
      'box-border w-full max-w-sm rounded-lg border border-line bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
    ),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('button', { name: 'Load more' }).className).toContain('rounded-md');
    await loadsTwice(canvasElement);
  }),
};

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  // No Tailwind at all: these rules are the whole design, ready to paste into your own
  // stylesheet.
  parameters: { tailwind: false },
  args: { root: '#is-box-css', outerClass: 'is-demo' },
  render: (args) => html`
    <style>
      /* The scroll box: a card, with a focus ring of its own (it is a Tab stop). */
      .is-demo-box {
        box-sizing: border-box;
        width: 100%;
        max-width: 384px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
      }
      .is-demo ul {
        margin: 0;
        padding: 0;
        list-style: none;
      }
      .is-demo-box:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .is-demo li {
        box-sizing: border-box;
        min-height: 32px;
        padding: 0 12px;
        font-size: 14px;
        line-height: 32px;
      }
      .is-demo li + li {
        border-top: 1px solid var(--demo-line);
      }
      /* The 1px sentinel on the first row; the loading spinner, the button and the end note
         stacked in one cell of the second. */
      .is-demo [data-part='footer'] {
        display: grid;
        place-items: center;
        padding: 11px 0 12px;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg-subtle);
      }
      .is-demo [data-part='footer'] > :not([data-part='sentinel']) {
        grid-area: 2 / 1;
      }
      .is-demo [data-part='loading'] {
        z-index: 1;
        pointer-events: none;
      }
      .is-demo [data-part='load-more'] {
        display: inline-flex;
        align-items: center;
        box-sizing: border-box;
        height: 36px;
        margin: 0;
        padding: 0 12px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
        color: var(--demo-fg);
        font: inherit;
        font-weight: 500;
        cursor: pointer;
      }
      .is-demo [data-part='load-more']:hover {
        background: var(--demo-muted);
      }
      .is-demo [data-part='load-more']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      /* Loading: the button is aria-disabled, never disabled, so it keeps its focus; the
         spinner takes its label's place. */
      .is-demo [data-part='load-more'][aria-disabled='true'] {
        background: var(--demo-surface);
        color: transparent;
        cursor: progress;
      }
      /* The spinner's outer element is an inline span: block it before sizing it. */
      .is-demo [data-empty-tortilla-component-name='spinner'] {
        display: block;
        box-sizing: border-box;
        width: 16px;
        height: 16px;
        border: 2px solid currentColor;
        border-top-color: transparent;
        border-radius: 9999px;
        color: var(--demo-accent-fg);
      }
      @media (prefers-reduced-motion: no-preference) {
        .is-demo [data-empty-tortilla-component-name='spinner'] {
          animation: is-spin 1s linear infinite;
        }
      }
      @keyframes is-spin {
        to {
          transform: rotate(360deg);
        }
      }
    </style>
    ${box('is-box-css', feed(args), 'is-demo-box')}
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(getComputedStyle(canvas.getByRole('button', { name: 'Load more' })).cursor).toBe(
      'pointer',
    );
    await loadsTwice(canvasElement);
  }),
};

// ── Styled: Tailwind / CSS pair — manual (the button is the only trigger) ─────────────────
// A comment thread under an article: nothing loads on scroll, the reader asks with a
// full-width "Show more comments" button at the foot of the card. While a page loads, the
// `loading` slot shows two skeleton comments where the new ones will land (hidden from
// assistive tech: the component's live region already says "Loading more"), and the `end`
// slot closes the thread with a note instead of the bare end label. Pressed from the keyboard,
// focus moves to the first new comment, so each comment row draws a focus outline of its own.

const COMMENTS = [
  ['Priya Raman', '2 h', 'The section on caching finally made it click for me.'],
  ['Théo Marchand', '2 h', 'Would love a follow-up on invalidation strategies.'],
  ['Ana Ruiz', '1 h', 'We hit exactly this in production last spring.'],
  ['Sam Okonkwo', '58 min', 'Bookmarking this for the next onboarding cohort.'],
  ['Mei Tanaka', '41 min', 'The diagram in part two is worth the read alone.'],
  ['Jonas Weber', '30 min', 'Does this still hold with HTTP/3 in the mix?'],
  ['Fatima Al-Sayed', '12 min', 'Shared it with the platform team, thank you.'],
  ['Lucas Silva', '5 min', 'Clear, short and practical. More like this please.'],
] as const;
const PAGE = 3;

type CommentClasses = Partial<
  Record<'item' | 'avatar' | 'body' | 'meta' | 'who' | 'when' | 'what', string>
>;

const initials = (name: string) =>
  name
    .split(' ')
    .map((p) => p[0])
    .join('');

/** One comment as a DOM node, for the rows a load appends. */
const commentNode = ([who, when, what]: readonly string[], cls: CommentClasses) => {
  const li = document.createElement('li');
  li.className = cls.item ?? '';
  li.innerHTML = `<span aria-hidden="true"></span><div><div><span></span> <span></span></div><p></p></div>`;
  const [avatar, body] = Array.from(li.children) as HTMLElement[];
  const [meta, text] = Array.from(body.children) as HTMLElement[];
  const [name, time] = Array.from(meta.querySelectorAll('span'));
  avatar.className = cls.avatar ?? '';
  avatar.dataset.avatar = '';
  avatar.textContent = initials(who);
  body.className = cls.body ?? '';
  meta.className = cls.meta ?? '';
  name.className = cls.who ?? '';
  name.dataset.who = '';
  name.textContent = who;
  time.className = cls.when ?? '';
  time.dataset.when = '';
  time.textContent = when;
  text.className = cls.what ?? '';
  text.textContent = what;
  return li;
};

/** The thread: the first page rendered, the rest appended three at a time on request. */
const thread = (
  args: Record<string, any>,
  cls: CommentClasses &
    Partial<
      Record<'skeleton' | 'skeletonHost' | 'skeletonRow' | 'skeletonLines' | 'end', string>
    > = {},
) => {
  let shown = PAGE;
  const onLoadMore = (e: Event) => {
    args.onEmptyTortillaInfiniteScrollLoadMore?.(e);
    const el = e.target as HTMLElement & { loading: boolean; done: boolean };
    const list = el.querySelector('ul')!;
    el.loading = true;
    setTimeout(() => {
      for (const c of COMMENTS.slice(shown, shown + PAGE)) list.appendChild(commentNode(c, cls));
      shown += PAGE;
      el.loading = false;
      if (shown >= COMMENTS.length) el.done = true;
    }, 600);
  };
  const skeletonRow = html`
    <div class=${cls.skeletonRow ?? ''} data-skeleton-row>
      <empty-tortilla-skeleton
        class=${cls.skeletonHost ?? ''}
        variant="circle"
        width="32px"
        height="32px"
        outer-class=${cls.skeleton ?? ''}
      ></empty-tortilla-skeleton>
      <div class=${cls.skeletonLines ?? ''} data-skeleton-lines>
        <empty-tortilla-skeleton
          class=${cls.skeletonHost ?? ''}
          width="40%"
          height="10px"
          outer-class=${cls.skeleton ?? ''}
        ></empty-tortilla-skeleton>
        <empty-tortilla-skeleton
          class=${cls.skeletonHost ?? ''}
          width="90%"
          height="10px"
          outer-class=${cls.skeleton ?? ''}
        ></empty-tortilla-skeleton>
      </div>
    </div>
  `;
  return render(
    { ...args, onEmptyTortillaInfiniteScrollLoadMore: onLoadMore },
    html`
      <ul>
        ${COMMENTS.slice(0, PAGE).map(
          ([who, when, what]) => html`
            <li class=${cls.item ?? ''}>
              <span class=${cls.avatar ?? ''} data-avatar aria-hidden="true">${initials(who)}</span>
              <div class=${cls.body ?? ''}>
                <div class=${cls.meta ?? ''}>
                  <span class=${cls.who ?? ''} data-who>${who}</span>
                  <span class=${cls.when ?? ''} data-when>${when}</span>
                </div>
                <p class=${cls.what ?? ''}>${what}</p>
              </div>
            </li>
          `,
        )}
      </ul>
      <div slot="loading" aria-hidden="true">${skeletonRow}${skeletonRow}</div>
      <p slot="end" class=${cls.end ?? ''}>That is every comment. Join the conversation below.</p>
    `,
  );
};

const manualPlay = async ({ canvasElement, args }: { canvasElement: HTMLElement; args: any }) => {
  const canvas = within(canvasElement);
  // Manual: the first page is in view and nothing was asked for on its own.
  await new Promise((r) => setTimeout(r, 150));
  expect(args.onEmptyTortillaInfiniteScrollLoadMore).not.toHaveBeenCalled();
  const button = canvas.getByRole('button', { name: 'Show more comments' });
  button.focus();
  await userEvent.keyboard('{Enter}');
  await waitFor(() => expect(canvasElement.querySelectorAll('li')[PAGE]).toHaveFocus(), {
    timeout: 2000,
  });
  expect(canvasElement.querySelectorAll('li').length).toBe(PAGE * 2);
};

export const TailwindManual: Story = {
  name: 'Tailwind — Manual',
  parameters: { tailwind: true },
  args: {
    manual: true,
    root: '',
    loadMoreLabel: 'Show more comments',
    loadingLabel: 'Loading comments',
    loadedLabel: 'More comments loaded',
    loadedRangeLabel: { one: 'Comment {from} loaded', other: 'Comments {from} to {to} loaded' },
    endLabel: 'No more comments',
    outerClass:
      'w-full max-w-md overflow-hidden rounded-lg border border-line bg-surface font-sans shadow-sm',
    contentClass: 'px-4 [&_ul]:m-0 [&_ul]:list-none [&_ul]:p-0',
    // The 1px sentinel is the footer's first flex item: pulled up by one gap so it adds none.
    footerClass:
      'flex flex-col gap-3 border-t border-line p-4 text-sm text-fg-subtle [&>[data-part=sentinel]]:-mb-3',
    loadMoreClass:
      'h-9 w-full rounded-md border border-line-strong bg-surface px-3 text-sm font-medium text-fg hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-disabled:cursor-not-allowed aria-disabled:opacity-50 aria-disabled:hover:bg-surface',
  },
  render: (args) => html`
    <section class="w-full max-w-md" aria-labelledby="tw-comments-heading">
      <h3 id="tw-comments-heading" class="mb-3 text-base font-semibold text-fg">Comments</h3>
      ${thread(args, {
        item: 'flex gap-3 py-3 [&+&]:border-t [&+&]:border-line focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring',
        avatar:
          'grid size-8 shrink-0 place-items-center rounded-full bg-accent-soft text-xs font-semibold text-accent-fg',
        body: 'min-w-0 flex-1',
        meta: 'flex flex-wrap items-baseline gap-x-2',
        who: 'text-sm font-semibold text-fg',
        when: 'text-xs text-fg-subtle',
        what: 'mt-0.5 text-sm text-fg-muted',
        skeletonRow: 'flex items-start gap-3 py-1',
        skeletonHost: 'block shrink-0',
        skeletonLines: 'flex min-w-0 flex-1 flex-col gap-1.5',
        skeleton:
          'block rounded-sm bg-muted motion-safe:animate-pulse data-[variant=circle]:rounded-full',
        end: 'm-0 text-center',
      })}
    </section>
  `,
  play: inTestRunner(manualPlay),
};

export const CSSManual: Story = {
  name: 'CSS — Manual',
  // No Tailwind at all: these rules are the whole design, ready to paste into your own
  // stylesheet.
  parameters: { tailwind: false },
  args: {
    manual: true,
    root: '',
    loadMoreLabel: 'Show more comments',
    loadingLabel: 'Loading comments',
    loadedLabel: 'More comments loaded',
    loadedRangeLabel: { one: 'Comment {from} loaded', other: 'Comments {from} to {to} loaded' },
    endLabel: 'No more comments',
    outerClass: 'is-thread',
  },
  render: (args) => html`
    <style>
      .is-thread-demo {
        box-sizing: border-box;
        width: 100%;
        max-width: 448px;
      }
      .is-thread-demo h3 {
        margin: 0 0 12px;
        font-size: 16px;
        font-weight: 600;
        line-height: 1.5;
        color: var(--demo-fg);
      }
      .is-thread {
        box-sizing: border-box;
        overflow: hidden;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-sm);
      }
      .is-thread [data-part='content'] {
        padding: 0 16px;
      }
      .is-thread ul {
        margin: 0;
        padding: 0;
        list-style: none;
      }
      .is-thread li {
        display: flex;
        gap: 12px;
        padding: 12px 0;
      }
      .is-thread li + li {
        border-top: 1px solid var(--demo-line);
      }
      /* Focus lands here after a keyboard load: the row shows where it went. */
      .is-thread li:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      .is-thread [data-avatar] {
        display: grid;
        flex: none;
        place-items: center;
        width: 32px;
        height: 32px;
        border-radius: 9999px;
        background: var(--demo-accent-soft);
        color: var(--demo-accent-fg);
        font-size: 12px;
        font-weight: 600;
        line-height: 16px;
      }
      .is-thread li > div {
        flex: 1;
        min-width: 0;
      }
      .is-thread li > div > div {
        display: flex;
        flex-wrap: wrap;
        align-items: baseline;
        column-gap: 8px;
      }
      .is-thread [data-who] {
        font-size: 14px;
        font-weight: 600;
        line-height: 20px;
        color: var(--demo-fg);
      }
      .is-thread [data-when] {
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .is-thread li p {
        margin: 2px 0 0;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg-muted);
      }
      .is-thread [data-part='footer'] {
        display: flex;
        flex-direction: column;
        gap: 12px;
        padding: 16px;
        border-top: 1px solid var(--demo-line);
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg-subtle);
      }
      /* The 1px sentinel is the footer's first flex item: pulled up by one gap so it adds
         none. */
      .is-thread [data-part='sentinel'] {
        margin-bottom: -12px;
      }
      .is-thread [data-part='load-more'] {
        box-sizing: border-box;
        width: 100%;
        height: 36px;
        margin: 0;
        padding: 0 12px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
        color: var(--demo-fg);
        font: inherit;
        font-weight: 500;
        cursor: pointer;
      }
      .is-thread [data-part='load-more']:hover {
        background: var(--demo-muted);
      }
      .is-thread [data-part='load-more']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .is-thread [data-part='load-more'][aria-disabled='true'] {
        background: var(--demo-surface);
        opacity: 0.5;
        cursor: not-allowed;
      }
      /* The skeleton comments of the loading slot. */
      .is-thread [data-skeleton-row] {
        display: flex;
        align-items: flex-start;
        gap: 12px;
        padding: 4px 0;
      }
      .is-thread [data-skeleton-lines] {
        display: flex;
        flex: 1;
        flex-direction: column;
        gap: 6px;
        min-width: 0;
      }
      .is-thread empty-tortilla-skeleton {
        display: block;
        flex: none;
      }
      .is-thread [data-empty-tortilla-component-name='skeleton'] {
        display: block;
        max-width: 100%;
        border-radius: var(--demo-radius-sm);
        background: var(--demo-muted);
      }
      .is-thread [data-empty-tortilla-component-name='skeleton'][data-variant='circle'] {
        border-radius: 9999px;
      }
      @media (prefers-reduced-motion: no-preference) {
        .is-thread [data-empty-tortilla-component-name='skeleton'] {
          animation: is-thread-pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
        }
      }
      @keyframes is-thread-pulse {
        50% {
          opacity: 0.5;
        }
      }
      .is-thread [slot='end'] {
        margin: 0;
        text-align: center;
      }
    </style>
    <section class="is-thread-demo" aria-labelledby="css-comments-heading">
      <h3 id="css-comments-heading">Comments</h3>
      ${thread(args)}
    </section>
  `,
  play: inTestRunner(manualPlay),
};
