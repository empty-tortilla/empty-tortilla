import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing } from 'lit';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Feedback/Chat Scroller',
  component: 'empty-tortilla-chat-scroller',
  tags: ['autodocs'],
  args: {
    live: 'polite',
    logLive: 'polite',
    follow: true,
    threshold: 48,
    loadOlder: false,
    loadingOlder: false,
    label: 'Team chat',
    jumpLabel: 'Jump to latest ({count})',
    jumpLabelRead: 'Jump to latest',
    jumpMode: 'unread',
    unreadLabel: { one: '{count} new message', other: '{count} new messages' },
    behavior: 'smooth',
    onEmptyTortillaChatScrollerChange: fn(),
    onEmptyTortillaChatScrollerLoadOlder: fn(),
  },
  argTypes: {
    live: { control: 'select', options: ['polite', 'assertive', 'off'] },
    logLive: { control: 'select', options: ['polite', 'assertive', 'off'] },
    follow: { control: 'boolean' },
    threshold: { control: 'number' },
    loadOlder: { control: 'boolean' },
    loadingOlder: { control: 'boolean' },
    label: { control: 'text' },
    jumpLabel: { control: 'text' },
    jumpLabelRead: { control: 'text' },
    jumpMode: { control: 'inline-radio', options: ['unread', 'paused'] },
    anchorTurns: { control: 'text' },
    unreadLabel: { control: 'object' },
    locale: { control: 'text' },
    behavior: { control: 'inline-radio', options: ['smooth', 'auto'] },
    outerClass: { control: 'text' },
    viewportClass: { control: 'text' },
    contentClass: { control: 'text' },
    jumpClass: { control: 'text' },
    topSentinelClass: { control: 'text' },
  },
};
export default meta;
type Story = StoryObj;

// ── Sample conversation ────────────────────────────────────────────────────

const PEOPLE = ['Ana', 'Bilal', 'Chen'] as const;
const LINES = [
  'Did the deploy go out?',
  'Yes, 14:05. Watching the error rate now.',
  'Looks flat so far. I will keep an eye on the queue.',
  'The migration took longer than the rehearsal — 4 minutes instead of 2.',
  'That is the index rebuild; expected on the first run.',
  'Noted. Can someone check the mobile build too?',
  'On it.',
  'Mobile is fine, same version as web.',
  'Great. I am writing the release note.',
  'Add the retry fix to it, people asked twice.',
  'Done. Anything else before I post it?',
  'No, ship it.',
];

interface Message {
  author: string;
  text: string;
  own: boolean;
}
const message = (i: number, text = LINES[i % LINES.length]): Message => ({
  author: PEOPLE[i % PEOPLE.length],
  text,
  own: i % PEOPLE.length === 0,
});
const conversation = (count: number) => Array.from({ length: count }, (_, i) => message(i));

type RowClasses = { row?: string; bubble?: string; author?: string };

/** A message row: plain markup the pair styles. `data-own` marks the reader's own messages. */
const row = (m: Message, classes: RowClasses = {}) => html`
  <li data-own=${m.own ? 'true' : 'false'} class=${classes.row || nothing}>
    <span data-author class=${classes.author || nothing}>${m.author}</span>
    <p data-bubble class=${classes.bubble || nothing}>${m.text}</p>
  </li>
`;

/** The same row, built for appending at run time. */
const makeRow = (m: Message, classes: RowClasses = {}) => {
  const li = document.createElement('li');
  li.dataset.own = m.own ? 'true' : 'false';
  if (classes.row) li.className = classes.row;
  const author = document.createElement('span');
  author.setAttribute('data-author', '');
  if (classes.author) author.className = classes.author;
  author.textContent = m.author;
  const bubble = document.createElement('p');
  bubble.setAttribute('data-bubble', '');
  if (classes.bubble) bubble.className = classes.bubble;
  bubble.textContent = m.text;
  li.append(author, bubble);
  return li;
};

/** Every prop bound through args so any story's Controls panel works. */
const renderScroller = (args: Record<string, any>, slot: ReturnType<typeof html>) => html`
  <empty-tortilla-chat-scroller
    .live=${args.live ?? 'polite'}
    .logLive=${args.logLive ?? 'polite'}
    .follow=${args.follow ?? true}
    .threshold=${args.threshold ?? 48}
    .loadOlder=${Boolean(args.loadOlder)}
    .loadingOlder=${Boolean(args.loadingOlder)}
    .label=${args.label ?? 'Team chat'}
    .jumpLabel=${args.jumpLabel ?? 'Jump to latest ({count})'}
    .jumpLabelRead=${args.jumpLabelRead ?? 'Jump to latest'}
    .jumpMode=${args.jumpMode ?? 'unread'}
    .anchorTurns=${args.anchorTurns}
    .unreadLabel=${args.unreadLabel}
    .locale=${args.locale}
    .behavior=${args.behavior ?? 'smooth'}
    .outerClass=${args.outerClass}
    .viewportClass=${args.viewportClass}
    .contentClass=${args.contentClass}
    .jumpClass=${args.jumpClass}
    .topSentinelClass=${args.topSentinelClass}
    @emptyTortillaChatScrollerChange=${args.onEmptyTortillaChatScrollerChange}
    @emptyTortillaChatScrollerLoadOlder=${args.onEmptyTortillaChatScrollerLoadOlder}
    >${slot}</empty-tortilla-chat-scroller
  >
`;

// The Load older story's frame: a viewport that scrolls, a light thread look. Plain <style>, out
// of the Tailwind path and scoped to its own frame; the pairs bring their own. The few colours
// are the demo theme's, so the frame reads in either theme.
const FRAME_CSS = html`
  <style>
    .cs-frame {
      display: grid;
      gap: 8px;
      width: min(360px, 100%);
      font-family:
        system-ui,
        -apple-system,
        'Segoe UI',
        sans-serif;
    }
    .cs-frame empty-tortilla-chat-scroller {
      display: block;
      position: relative;
    }
    .cs-frame [data-part='viewport'] {
      height: 260px;
      overflow: auto;
      border: 1px solid var(--demo-line-strong);
      border-radius: var(--demo-radius-lg);
    }
    .cs-frame ol {
      margin: 0;
      padding: 8px 12px;
      list-style: none;
    }
    .cs-frame li {
      margin: 0 0 8px;
      font-size: 14px;
    }
    .cs-frame [data-author] {
      display: block;
      font-size: 12px;
      color: var(--demo-fg-subtle);
    }
    .cs-frame p {
      margin: 0;
    }
    .cs-frame [data-streaming='true']::after {
      content: 'typing…';
      position: absolute;
      inset-inline-start: 12px;
      bottom: 8px;
      font-size: 12px;
      color: var(--demo-fg-subtle);
    }
    .cs-frame [data-part='jump'] {
      position: absolute;
      left: 50%;
      bottom: 12px;
      transform: translateX(-50%);
      padding: 6px 12px;
      border: 1px solid var(--demo-line-strong);
      border-radius: 9999px;
      background: var(--demo-surface);
      color: var(--demo-fg);
      font: inherit;
      font-size: 13px;
      cursor: pointer;
    }
    .cs-frame .cs-toolbar {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
    }
    .cs-frame .cs-toolbar button {
      padding: 6px 10px;
      border: 1px solid var(--demo-line-strong);
      border-radius: var(--demo-radius);
      background: var(--demo-subtle);
      color: var(--demo-fg);
      font: inherit;
      font-size: 13px;
      cursor: pointer;
    }
    .cs-frame .cs-toolbar output {
      align-self: center;
      font-size: 13px;
      color: var(--demo-fg-subtle);
    }
  </style>
`;

/**
 * Story-side controls: "Add message" appends one line, "Stream reply" grows a message word by
 * word under `aria-busy="true"` and drops the marker when it is complete (the log follows the
 * growth while following; paused, it counts the finished reply as one new message), and the
 * readout mirrors `emptyTortillaChatScrollerChange`. Nothing here is component API.
 */
const controls = (args: Record<string, any>, classes: RowClasses = {}) => {
  let count = 12;
  const list = (btn: HTMLElement) =>
    btn.closest('[data-cs-demo]')!.querySelector<HTMLOListElement>('ol')!;
  const add = (e: Event) => {
    list(e.currentTarget as HTMLElement).appendChild(makeRow(message(count++), classes));
  };
  const stream = (e: Event) => streamInto(list(e.currentTarget as HTMLElement));
  const streamInto = (ol: HTMLOListElement) => {
    const words =
      'Streaming a longer reply so you can watch the log keep the last line in view while it grows word by word.'.split(
        ' ',
      );
    if (message(count).own) count++; // a streamed reply always comes from someone else
    const li = makeRow(message(count++, ''), classes);
    const p = li.querySelector('p')!;
    li.setAttribute('aria-busy', 'true');
    ol.appendChild(li);
    let i = 0;
    const tick = () => {
      if (i >= words.length) {
        li.removeAttribute('aria-busy'); // complete: the log treats this as the message's arrival
        return;
      }
      p.textContent = words.slice(0, ++i).join(' ');
      setTimeout(tick, 120);
    };
    tick();
  };
  const onChange = (e: CustomEvent<{ follow: boolean; unread: number }>) => {
    args.onEmptyTortillaChatScrollerChange?.(e);
    const out = (e.currentTarget as HTMLElement).closest('[data-cs-demo]')!.querySelector('output');
    if (out)
      out.textContent = `${e.detail.follow ? 'Following' : 'Paused'} · ${new Intl.NumberFormat(args.locale).format(e.detail.unread)} unread`;
  };
  /** The reader asks: their own turn (anchored with `anchorTurns`), then a streamed answer. */
  const ask = (e: Event) => {
    const ol = list(e.currentTarget as HTMLElement);
    const turn = {
      author: PEOPLE[0],
      text: 'Can you summarise the incident for the release note?',
      own: true,
    };
    ol.appendChild(makeRow(turn, classes));
    setTimeout(() => streamInto(ol), 400);
  };
  return { add, stream, ask, onChange };
};

// ── Unstyled ───────────────────────────────────────────────────────────────

/**
 * Bare by design: the thread is a plain list and the jump button sits after the log; the one
 * rule gives the viewport a height, so there is something to scroll.
 *
 * At the bottom the log follows: "Add message" scrolls the new line into view. Scroll up to read
 * back and it pauses instead — new messages are counted, and a "Jump to latest (n)" button takes
 * you down. "Stream reply" grows one message word by word; a screen reader hears it once,
 * complete, when it ends; if you scroll up before it ends, it counts once, as one new message.
 * "Jump to latest" puts focus on the log ("Team chat, log"). The readout shows
 * `emptyTortillaChatScrollerChange`.
 */
export const Default: Story = {
  render: (args) => {
    const c = controls(args);
    return html`
      <!-- default-unstyled-exception: the log follows, pauses and jumps only inside a box that scrolls; the viewport gets a height and overflow, nothing else -->
      <style>
        /* default-unstyled-exception: a scroll box for the viewport, nothing else */
        [data-cs-default] [data-part='viewport'] {
          height: 260px;
          overflow: auto;
        }
      </style>
      <div data-cs-demo data-cs-default>
        <div>
          <button type="button" @click=${c.add}>Add message</button>
          <button type="button" @click=${c.stream}>Stream reply</button>
          <output>Following · 0 unread</output>
        </div>
        ${renderScroller(
          { ...args, onEmptyTortillaChatScrollerChange: c.onChange },
          html`<ol>
            ${conversation(12).map((m) => row(m))}
          </ol>`,
        )}
      </div>
    `;
  },
  play: inTestRunner(async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const viewport = canvasElement.querySelector<HTMLElement>('[data-part="viewport"]')!;
    const distance = () => viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight;
    await waitFor(() => expect(distance()).toBeLessThanOrEqual(1));
    // Reading older messages pauses the log; a new message counts instead of scrolling.
    viewport.scrollTop = 0;
    await waitFor(() => expect(args.onEmptyTortillaChatScrollerChange).toHaveBeenCalled());
    await userEvent.click(canvas.getByRole('button', { name: 'Add message' }));
    const jump = await canvas.findByRole('button', { name: 'Jump to latest (1)' });
    expect(viewport.scrollTop).toBe(0);
    await userEvent.click(jump);
    await waitFor(() => expect(distance()).toBeLessThanOrEqual(1));
    await waitFor(() =>
      expect(canvas.queryByRole('button', { name: /Jump to latest/ })).toBeNull(),
    );
    // Focus is on the log, named, not on an anonymous scroll box.
    expect(canvas.getByRole('log', { name: args.label ?? 'Team chat' })).toHaveFocus();
    // A reply that streams in while following, then finishes after the reader scrolled up, is
    // one new message — counted once, at its end.
    const root = canvasElement.querySelector<HTMLElement>(
      '[data-empty-tortilla-component-name="chat-scroller"]',
    )!;
    await userEvent.click(canvas.getByRole('button', { name: 'Stream reply' }));
    await waitFor(() => expect(root.getAttribute('data-streaming')).toBe('true'));
    await new Promise((r) => setTimeout(r, 300));
    viewport.scrollTop = 0;
    await waitFor(() => expect(root.getAttribute('data-state')).toBe('paused'));
    expect(canvas.queryByRole('button', { name: /Jump to latest/ })).toBeNull();
    await canvas.findByRole('button', { name: 'Jump to latest (1)' }, { timeout: 5000 });
    await waitFor(() => expect(root.getAttribute('data-streaming')).toBeNull());
    await new Promise((r) => setTimeout(r, 200));
    expect(canvas.getByRole('button', { name: /Jump to latest/ }).textContent).toContain('(1)');
  }),
};

/**
 * `loadOlder`: scrolling to the top asks for older messages once per approach. This story
 * answers each request after a short delay by prepending five messages; the log keeps the
 * message you were reading in place. It sets `loadingOlder` from the request until the five
 * are in, so a screen reader is not read the history as new messages.
 */
export const LoadOlder: Story = {
  name: 'Load older',
  args: { loadOlder: true },
  render: (args) => {
    let oldest = 0;
    const onLoadOlder = (e: Event) => {
      args.onEmptyTortillaChatScrollerLoadOlder?.(e);
      const host = e.currentTarget as HTMLElement & { loadingOlder: boolean };
      const list = host.querySelector('ol')!;
      host.loadingOlder = true;
      setTimeout(() => {
        for (let i = 0; i < 5; i++) {
          oldest -= 1;
          const li = document.createElement('li');
          li.dataset.own = 'false';
          li.innerHTML = '<span data-author></span><p data-bubble></p>';
          li.querySelector('span')!.textContent = PEOPLE[Math.abs(oldest) % PEOPLE.length];
          li.querySelector('p')!.textContent = `Earlier message ${oldest}`;
          list.insertBefore(li, list.firstChild);
        }
        host.loadingOlder = false;
      }, 300);
    };
    const c = controls(args);
    return html`
      ${FRAME_CSS}
      <div class="cs-frame" data-cs-demo>
        <div class="cs-toolbar"><output>Following · 0 unread</output></div>
        ${renderScroller(
          {
            ...args,
            onEmptyTortillaChatScrollerChange: c.onChange,
            onEmptyTortillaChatScrollerLoadOlder: onLoadOlder,
          },
          html`<ol>
            ${conversation(12).map((m) => row(m))}
          </ol>`,
        )}
      </div>
    `;
  },
  play: inTestRunner(async ({ canvasElement, args }) => {
    const viewport = canvasElement.querySelector<HTMLElement>('[data-part="viewport"]')!;
    const first = canvasElement.querySelector<HTMLElement>('ol > li')!;
    await waitFor(() =>
      expect(
        viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight,
      ).toBeLessThanOrEqual(1),
    );
    viewport.scrollTop = 0;
    await waitFor(() => expect(args.onEmptyTortillaChatScrollerLoadOlder).toHaveBeenCalledTimes(1));
    const before = first.getBoundingClientRect().top;
    await waitFor(() => expect(canvasElement.querySelectorAll('ol > li').length).toBe(17), {
      timeout: 2000,
    });
    // The message the reader was on has not moved.
    await waitFor(() =>
      expect(Math.round(first.getBoundingClientRect().top)).toBe(Math.round(before)),
    );
  }),
};

// ── Styled: Tailwind / CSS pair ────────────────────────────────────────────
// A chat thread: bubbles on alternating sides, author captions, a floating "Jump to latest"
// pill that appears over the thread while paused. The same design twice.

const TW_FOCUS =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';
// Every bubble hugs its text: the reader's own on the end side, everyone else's on the start.
const TW_ROW = 'flex flex-col items-start gap-0.5 data-[own=true]:items-end';
const TW_BUBBLE =
  'max-w-[80%] rounded-xl bg-muted px-3 py-2 text-sm text-fg [li[data-own=true]_&]:bg-accent [li[data-own=true]_&]:text-on-accent';
// The caption lines up with the bubble's text, not its rounded edge.
const TW_AUTHOR = 'px-3 text-xs text-fg-subtle';
const TW_BUTTON = `inline-flex h-9 items-center rounded-md border border-line-strong bg-surface px-3 text-sm font-medium text-fg hover:bg-muted ${TW_FOCUS}`;

export const TailwindThread: Story = {
  name: 'Tailwind — Thread',
  parameters: { tailwind: true },
  args: {
    // A pulsing dot in the thread's gutter while a reply is still streaming in.
    outerClass:
      "relative block data-[streaming=true]:after:absolute data-[streaming=true]:after:bottom-4 data-[streaming=true]:after:start-[3px] data-[streaming=true]:after:h-2 data-[streaming=true]:after:w-2 data-[streaming=true]:after:rounded-full data-[streaming=true]:after:bg-accent data-[streaming=true]:after:content-[''] motion-safe:data-[streaming=true]:after:animate-pulse",
    viewportClass: `h-72 overflow-auto rounded-lg border border-line bg-surface ${TW_FOCUS}`,
    // The jump button's focus target; inside the scroll box, so its outline is drawn inwards.
    contentClass:
      'p-3 rounded-lg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring',
    jumpClass: `absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-medium text-accent-fg shadow-md hover:bg-accent-soft ${TW_FOCUS}`,
  },
  render: (args) => {
    const c = controls(args, { row: TW_ROW, bubble: TW_BUBBLE, author: TW_AUTHOR });
    return html`
      <div class="cs-tw grid w-full max-w-[380px] gap-3 font-sans" data-cs-demo>
        <div class="flex flex-wrap items-center gap-2">
          <button type="button" class=${TW_BUTTON} @click=${c.add}>Add message</button>
          <button type="button" class=${TW_BUTTON} @click=${c.stream}>Stream reply</button>
          ${args.anchorTurns
            ? html`<button
                type="button"
                class="inline-flex h-9 items-center rounded-md border border-transparent bg-accent px-3 text-sm font-medium text-on-accent hover:bg-accent-hover ${TW_FOCUS}"
                @click=${c.ask}
              >
                Ask a question
              </button>`
            : ''}
          <output class="text-xs tabular-nums text-fg-subtle">Following · 0 unread</output>
        </div>
        ${renderScroller(
          { ...args, onEmptyTortillaChatScrollerChange: c.onChange },
          html`<ol class="m-0 flex list-none flex-col gap-2 p-0">
            ${conversation(12).map((m) =>
              row(m, { row: TW_ROW, bubble: TW_BUBBLE, author: TW_AUTHOR }),
            )}
          </ol>`,
        )}
      </div>
    `;
  },
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const viewport = canvasElement.querySelector<HTMLElement>('[data-part="viewport"]')!;
    viewport.scrollTop = 0;
    await userEvent.click(canvas.getByRole('button', { name: 'Add message' }));
    const jump = await canvas.findByRole('button', { name: 'Jump to latest (1)' });
    expect(jump.className).toContain('rounded-full');
  }),
};

export const CSSThread: Story = {
  name: 'CSS — Thread',
  parameters: { tailwind: false },
  args: { outerClass: 'cs-css-root' },
  render: (args) => {
    const c = controls(args);
    return html`
      <style>
        .cs-css {
          display: grid;
          gap: 12px;
          width: min(380px, 100%);
          font-family:
            system-ui,
            -apple-system,
            'Segoe UI',
            sans-serif;
        }
        .cs-css .cs-toolbar {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 8px;
        }
        .cs-css .cs-toolbar button {
          display: inline-flex;
          align-items: center;
          box-sizing: border-box;
          height: 36px;
          padding: 0 12px;
          border: 1px solid var(--demo-line-strong);
          border-radius: var(--demo-radius);
          background: var(--demo-surface);
          color: var(--demo-fg);
          font: inherit;
          font-size: 14px;
          font-weight: 500;
          line-height: 20px;
          cursor: pointer;
        }
        .cs-css .cs-toolbar button:hover {
          background: var(--demo-muted);
        }
        .cs-css .cs-toolbar button[data-primary] {
          border-color: transparent;
          background: var(--demo-accent);
          color: var(--demo-on-accent);
        }
        .cs-css .cs-toolbar button[data-primary]:hover {
          background: var(--demo-accent-hover);
        }
        .cs-css button:focus-visible,
        .cs-css [data-part='viewport']:focus-visible {
          outline: 2px solid var(--demo-ring);
          outline-offset: 2px;
        }
        /* The jump button's focus target, inside the scroll box: its outline is drawn inwards. */
        .cs-css [data-part='content']:focus-visible {
          outline: 2px solid var(--demo-ring);
          outline-offset: -2px;
        }
        .cs-css output {
          font-size: 12px;
          font-variant-numeric: tabular-nums;
          line-height: 16px;
          color: var(--demo-fg-subtle);
        }
        .cs-css .cs-css-root {
          position: relative;
          display: block;
        }
        /* A pulsing dot in the thread's gutter while a reply is still streaming in. */
        .cs-css .cs-css-root[data-streaming='true']::after {
          content: '';
          position: absolute;
          inset-inline-start: 3px;
          bottom: 16px;
          width: 8px;
          height: 8px;
          border-radius: 9999px;
          background: var(--demo-accent);
        }
        @keyframes cs-pulse {
          50% {
            opacity: 0.5;
          }
        }
        @media (prefers-reduced-motion: no-preference) {
          .cs-css .cs-css-root[data-streaming='true']::after {
            animation: cs-pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
          }
        }
        .cs-css [data-part='viewport'] {
          box-sizing: border-box;
          height: 288px;
          overflow: auto;
          border: 1px solid var(--demo-line);
          border-radius: var(--demo-radius-lg);
          background: var(--demo-surface);
        }
        .cs-css [data-part='content'] {
          padding: 12px;
        }
        .cs-css ol {
          display: flex;
          flex-direction: column;
          gap: 8px;
          margin: 0;
          padding: 0;
          list-style: none;
        }
        /* Every bubble hugs its text: the reader's own on the end side, everyone else's on
           the start. */
        .cs-css li {
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          gap: 2px;
        }
        .cs-css li[data-own='true'] {
          align-items: flex-end;
        }
        /* The caption lines up with the bubble's text, not its rounded edge. */
        .cs-css [data-author] {
          padding: 0 12px;
          font-size: 12px;
          line-height: 16px;
          color: var(--demo-fg-subtle);
        }
        .cs-css [data-bubble] {
          box-sizing: border-box;
          max-width: 80%;
          margin: 0;
          padding: 8px 12px;
          border-radius: var(--demo-radius-xl);
          background: var(--demo-muted);
          color: var(--demo-fg);
          font-size: 14px;
          line-height: 20px;
        }
        .cs-css li[data-own='true'] [data-bubble] {
          background: var(--demo-accent);
          color: var(--demo-on-accent);
        }
        .cs-css [data-part='jump'] {
          position: absolute;
          left: 50%;
          bottom: 12px;
          transform: translateX(-50%);
          padding: 6px 12px;
          border: 1px solid var(--demo-line);
          border-radius: 9999px;
          background: var(--demo-surface);
          color: var(--demo-accent-fg);
          font: inherit;
          font-size: 12px;
          font-weight: 500;
          line-height: 16px;
          box-shadow: var(--demo-shadow);
          cursor: pointer;
        }
        .cs-css [data-part='jump']:hover {
          background: var(--demo-accent-soft);
        }
      </style>
      <div class="cs-css" data-cs-demo>
        <div class="cs-toolbar">
          <button type="button" @click=${c.add}>Add message</button>
          <button type="button" @click=${c.stream}>Stream reply</button>
          ${args.anchorTurns
            ? html`<button type="button" data-primary @click=${c.ask}>Ask a question</button>`
            : ''}
          <output>Following · 0 unread</output>
        </div>
        ${renderScroller(
          { ...args, onEmptyTortillaChatScrollerChange: c.onChange },
          html`<ol>
            ${conversation(12).map((m) => row(m))}
          </ol>`,
        )}
      </div>
    `;
  },
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const viewport = canvasElement.querySelector<HTMLElement>('[data-part="viewport"]')!;
    viewport.scrollTop = 0;
    await userEvent.click(canvas.getByRole('button', { name: 'Add message' }));
    const jump = await canvas.findByRole('button', { name: 'Jump to latest (1)' });
    expect(getComputedStyle(jump).position).toBe('absolute');
  }),
};

// ── Anchored turn (Tailwind / CSS pair) ────────────────────────────────────

const playAnchored = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  await userEvent.click(canvas.getByRole('button', { name: 'Ask a question' }));
  const root = canvasElement.querySelector('[data-empty-tortilla-component-name="chat-scroller"]')!;
  await waitFor(() => expect(root).toHaveAttribute('data-state', 'anchored'));
  expect(await canvas.findByRole('button', { name: 'Jump to latest' })).toBeInTheDocument();
};

const ANCHOR_ARGS = { anchorTurns: "li[data-own='true']", jumpMode: 'paused' };

/**
 * `anchorTurns="li[data-own='true']"`: "Ask a question" sends your own turn, which scrolls to
 * the top of the viewport; the answer then streams in beneath it instead of the log chasing the
 * bottom. `jumpMode="paused"` keeps a "Jump to latest" button while anchored or reading back,
 * even with nothing unread.
 */
export const TailwindAnchoredTurn: Story = {
  ...TailwindThread,
  name: 'Tailwind — Anchored turn',
  parameters: { tailwind: true },
  args: { ...TailwindThread.args, ...ANCHOR_ARGS },
  render: (args, context) => TailwindThread.render!(args, context),
  play: inTestRunner(playAnchored),
};

/**
 * `anchorTurns="li[data-own='true']"`: "Ask a question" sends your own turn, which scrolls to
 * the top of the viewport; the answer then streams in beneath it instead of the log chasing the
 * bottom. `jumpMode="paused"` keeps a "Jump to latest" button while anchored or reading back,
 * even with nothing unread.
 */
export const CSSAnchoredTurn: Story = {
  ...CSSThread,
  name: 'CSS — Anchored turn',
  parameters: { tailwind: false },
  args: { ...CSSThread.args, ...ANCHOR_ARGS },
  render: (args, context) => CSSThread.render!(args, context),
  play: inTestRunner(playAnchored),
};

// ── Load older (Tailwind / CSS pair) ───────────────────────────────────────
// The pill is the story's own polite status, mounted from the start and empty while idle
// (`:empty` hides it).

const OLDER = [
  'Morning! Is the release still on for today?',
  'Yes, right after the standup.',
  'I will freeze the main branch at 13:30.',
  'Remember the changelog this time.',
  'Who is on call tonight?',
  'Me. Ping me if the queue backs up.',
  'Staging looks healthy after the rehearsal.',
  'Rehearsal migration took 2 minutes.',
  'Good. Production has more rows, expect longer.',
  'Kicking off the release thread here.',
];

/** The history handler: shows the pill, prepends a page after a short delay, then the divider. */
const olderLoader = (args: Record<string, any>, classes: RowClasses, startClass = '') => {
  let page = 0;
  let busy = false;
  return (e: Event) => {
    args.onEmptyTortillaChatScrollerLoadOlder?.(e);
    const host = e.currentTarget as HTMLElement;
    const list = host.querySelector('ol')!;
    const status = host.parentElement!.querySelector<HTMLElement>('[data-older-status]')!;
    if (busy || page * 5 >= OLDER.length) return;
    busy = true;
    status.textContent = 'Loading earlier messages…';
    setTimeout(() => {
      const batch = OLDER.slice(OLDER.length - (page + 1) * 5, OLDER.length - page * 5);
      page += 1;
      for (let i = batch.length - 1; i >= 0; i--) {
        list.insertBefore(makeRow(message(page * 5 + i, batch[i]), classes), list.firstChild);
      }
      if (page * 5 >= OLDER.length) {
        const start = document.createElement('li');
        start.dataset.start = '';
        if (startClass) start.className = startClass;
        start.textContent = 'Start of the conversation';
        list.insertBefore(start, list.firstChild);
      }
      status.textContent = '';
      busy = false;
    }, 600);
  };
};

const playLoadOlder = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const viewport = canvasElement.querySelector<HTMLElement>('[data-part="viewport"]')!;
  const status = canvasElement.querySelector<HTMLElement>('[data-older-status]')!;
  const items = () => canvasElement.querySelectorAll('ol > li').length;
  // Nothing is asked while the log first settles at its end, even shown only after it loaded.
  const initial = items();
  await new Promise((r) => setTimeout(r, 400));
  expect(status).toHaveTextContent('');
  expect(status).not.toBeVisible();
  expect(items()).toBe(initial);
  const before = items();
  viewport.scrollTop = 0;
  await waitFor(() => expect(status).toHaveTextContent('Loading earlier messages…'));
  expect(status).toBeVisible();
  await waitFor(() => expect(items()).toBeGreaterThan(before), { timeout: 2000 });
  await waitFor(() => expect(status).toHaveTextContent(''));
};

/**
 * `loadOlder`: the thread pages its history in. Scroll to the top and a "Loading earlier
 * messages…" pill shows over the thread while the story fetches the previous five, which are
 * prepended — the log keeps you on the message you were looking at. Two pages in, the history
 * runs out and a "Start of the conversation" divider closes the top.
 */
export const TailwindLoadOlder: Story = {
  name: 'Tailwind — Load older',
  parameters: { tailwind: true },
  args: {
    loadOlder: true,
    outerClass: 'relative block',
    viewportClass: `h-72 overflow-auto rounded-lg border border-line bg-surface ${TW_FOCUS}`,
    // The jump button's focus target; inside the scroll box, so its outline is drawn inwards.
    contentClass:
      'p-3 rounded-lg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring',
    jumpClass: `absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-medium text-accent-fg shadow-md hover:bg-accent-soft ${TW_FOCUS}`,
  },
  render: (args) => {
    const classes = { row: TW_ROW, bubble: TW_BUBBLE, author: TW_AUTHOR };
    const c = controls(args, classes);
    const onLoadOlder = olderLoader(
      args,
      classes,
      "flex items-center gap-3 py-1 text-xs text-fg-subtle before:h-px before:flex-1 before:bg-line before:content-[''] after:h-px after:flex-1 after:bg-line after:content-['']",
    );
    return html`
      <div class="cs-tw grid w-full max-w-[380px] gap-3 font-sans" data-cs-demo>
        <div class="flex flex-wrap items-center gap-2">
          <span class="text-sm text-fg-muted">Scroll to the top for earlier messages.</span>
          <output class="text-xs tabular-nums text-fg-subtle">Following · 0 unread</output>
        </div>
        <div class="relative">
          ${renderScroller(
            {
              ...args,
              onEmptyTortillaChatScrollerChange: c.onChange,
              onEmptyTortillaChatScrollerLoadOlder: onLoadOlder,
            },
            html`<ol class="m-0 flex list-none flex-col gap-2 p-0">
              ${conversation(12).map((m) => row(m, classes))}
            </ol>`,
          )}
          <p
            data-older-status
            role="status"
            class="pointer-events-none absolute left-1/2 top-3 z-10 m-0 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-medium text-fg-muted shadow-md before:block before:h-3 before:w-3 before:rounded-full before:border-2 before:border-muted before:border-t-accent before:content-[''] empty:hidden motion-safe:before:animate-spin"
          ></p>
        </div>
      </div>
    `;
  },
  play: inTestRunner(playLoadOlder),
};

/**
 * `loadOlder`: the thread pages its history in. Scroll to the top and a "Loading earlier
 * messages…" pill shows over the thread while the story fetches the previous five, which are
 * prepended — the log keeps you on the message you were looking at. Two pages in, the history
 * runs out and a "Start of the conversation" divider closes the top.
 */
export const CSSLoadOlder: Story = {
  name: 'CSS — Load older',
  parameters: { tailwind: false },
  args: { loadOlder: true, outerClass: 'cs-css-root' },
  render: (args) => {
    const c = controls(args);
    const onLoadOlder = olderLoader(args, {});
    return html`
      <style>
        .cs-css-older {
          display: grid;
          gap: 12px;
          width: min(380px, 100%);
          font-family:
            system-ui,
            -apple-system,
            'Segoe UI',
            sans-serif;
        }
        .cs-css-older .cs-toolbar {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 8px;
          font-size: 14px;
          line-height: 20px;
          color: var(--demo-fg-muted);
        }
        .cs-css-older output {
          font-size: 12px;
          font-variant-numeric: tabular-nums;
          line-height: 16px;
          color: var(--demo-fg-subtle);
        }
        .cs-css-older .cs-thread {
          position: relative;
        }
        .cs-css-older .cs-css-root {
          position: relative;
          display: block;
        }
        .cs-css-older [data-part='viewport'] {
          box-sizing: border-box;
          height: 288px;
          overflow: auto;
          border: 1px solid var(--demo-line);
          border-radius: var(--demo-radius-lg);
          background: var(--demo-surface);
        }
        .cs-css-older button:focus-visible,
        .cs-css-older [data-part='viewport']:focus-visible {
          outline: 2px solid var(--demo-ring);
          outline-offset: 2px;
        }
        .cs-css-older [data-part='content']:focus-visible {
          outline: 2px solid var(--demo-ring);
          outline-offset: -2px;
        }
        .cs-css-older [data-part='content'] {
          padding: 12px;
        }
        .cs-css-older ol {
          display: flex;
          flex-direction: column;
          gap: 8px;
          margin: 0;
          padding: 0;
          list-style: none;
        }
        .cs-css-older li {
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          gap: 2px;
        }
        .cs-css-older li[data-own='true'] {
          align-items: flex-end;
        }
        .cs-css-older [data-author] {
          padding: 0 12px;
          font-size: 12px;
          line-height: 16px;
          color: var(--demo-fg-subtle);
        }
        .cs-css-older [data-bubble] {
          box-sizing: border-box;
          max-width: 80%;
          margin: 0;
          padding: 8px 12px;
          border-radius: var(--demo-radius-xl);
          background: var(--demo-muted);
          color: var(--demo-fg);
          font-size: 14px;
          line-height: 20px;
        }
        .cs-css-older li[data-own='true'] [data-bubble] {
          background: var(--demo-accent);
          color: var(--demo-on-accent);
        }
        /* The divider that closes the top once the history runs out. */
        .cs-css-older li[data-start] {
          flex-direction: row;
          align-items: center;
          gap: 12px;
          padding: 4px 0;
          font-size: 12px;
          line-height: 16px;
          color: var(--demo-fg-subtle);
        }
        .cs-css-older li[data-start]::before,
        .cs-css-older li[data-start]::after {
          content: '';
          flex: 1;
          height: 1px;
          background: var(--demo-line);
        }
        .cs-css-older [data-part='jump'] {
          position: absolute;
          left: 50%;
          bottom: 12px;
          transform: translateX(-50%);
          padding: 6px 12px;
          border: 1px solid var(--demo-line);
          border-radius: 9999px;
          background: var(--demo-surface);
          color: var(--demo-accent-fg);
          font: inherit;
          font-size: 12px;
          font-weight: 500;
          line-height: 16px;
          box-shadow: var(--demo-shadow);
          cursor: pointer;
        }
        .cs-css-older [data-part='jump']:hover {
          background: var(--demo-accent-soft);
        }
        /* The loading pill, over the top of the thread while a page is on its way. */
        .cs-css-older [data-older-status] {
          position: absolute;
          top: 12px;
          left: 50%;
          z-index: 10;
          display: flex;
          align-items: center;
          gap: 8px;
          margin: 0;
          padding: 6px 12px;
          transform: translateX(-50%);
          border: 1px solid var(--demo-line);
          border-radius: 9999px;
          background: var(--demo-surface);
          color: var(--demo-fg-muted);
          box-shadow: var(--demo-shadow);
          font-size: 12px;
          font-weight: 500;
          line-height: 16px;
          white-space: nowrap;
          pointer-events: none;
        }
        .cs-css-older [data-older-status]:empty {
          display: none;
        }
        .cs-css-older [data-older-status]::before {
          content: '';
          display: block;
          box-sizing: border-box;
          width: 12px;
          height: 12px;
          border: 2px solid var(--demo-muted);
          border-top-color: var(--demo-accent);
          border-radius: 50%;
        }
        @media (prefers-reduced-motion: no-preference) {
          .cs-css-older [data-older-status]::before {
            animation: cs-older-spin 1s linear infinite;
          }
        }
        @keyframes cs-older-spin {
          to {
            transform: rotate(360deg);
          }
        }
      </style>
      <div class="cs-css cs-css-older" data-cs-demo>
        <div class="cs-toolbar">
          <span>Scroll to the top for earlier messages.</span>
          <output>Following · 0 unread</output>
        </div>
        <div class="cs-thread">
          ${renderScroller(
            {
              ...args,
              onEmptyTortillaChatScrollerChange: c.onChange,
              onEmptyTortillaChatScrollerLoadOlder: onLoadOlder,
            },
            html`<ol>
              ${conversation(12).map((m) => row(m))}
            </ol>`,
          )}
          <p data-older-status role="status"></p>
        </div>
      </div>
    `;
  },
  play: inTestRunner(playLoadOlder),
};
