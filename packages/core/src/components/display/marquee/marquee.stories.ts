import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Display/Marquee',
  component: 'empty-tortilla-marquee',
  tags: ['autodocs'],
  args: {
    direction: 'left',
    disableAnimations: false,
    gap: 32,
    pauseOnHover: true,
    paused: false,
    controls: false,
    pauseLabel: 'Pause',
    playLabel: 'Play',
    speed: 40,
  },
  argTypes: {
    speed: { control: 'number' },
    direction: { control: 'select', options: ['left', 'right'] },
    gap: { control: 'text' },
    pauseOnHover: { control: 'boolean' },
    paused: { control: 'boolean' },
    controls: { control: 'boolean' },
    pauseLabel: { control: 'text' },
    playLabel: { control: 'text' },
    disableAnimations: { control: 'boolean' },
    outerClass: { control: 'text' },
    trackClass: { control: 'text' },
    playPauseButtonClass: { control: 'text' },
    ariaLabel: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

/** Every prop bound through args, around `content`, so any story's Controls panel works. */
const marquee = (args: Record<string, any>, content: unknown) => html`
  <empty-tortilla-marquee
    .speed=${args.speed}
    .direction=${args.direction}
    .gap=${args.gap}
    .pauseOnHover=${Boolean(args.pauseOnHover)}
    .paused=${Boolean(args.paused)}
    .controls=${Boolean(args.controls)}
    .pauseLabel=${args.pauseLabel}
    .playLabel=${args.playLabel}
    .disableAnimations=${Boolean(args.disableAnimations)}
    .outerClass=${args.outerClass}
    .trackClass=${args.trackClass}
    .playPauseButtonClass=${args.playPauseButtonClass}
    .ariaLabel=${args.ariaLabel}
    >${content}</empty-tortilla-marquee
  >
`;

const renderMarquee = (args: Record<string, any>) =>
  marquee(args, html`<span>Breaking news — this just in —</span>`);

export const Default: Story = {
  render: renderMarquee,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getAllByText(/Breaking news/)[0]).toBeInTheDocument();
  }),
};

export const FastAndReversed: Story = {
  name: 'Fast, reversed direction',
  args: { speed: 120, direction: 'right' },
  render: renderMarquee,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getAllByText(/Breaking news/)[0]).toBeInTheDocument();
  }),
};

export const Disabled: Story = {
  name: 'Disabled (static)',
  args: { disableAnimations: true },
  render: renderMarquee,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getAllByText(/Breaking news/)).toHaveLength(1);
  }),
};

export const PauseOnHover: Story = {
  name: 'Pause on hover',
  args: { pauseOnHover: true, speed: 60 },
  render: renderMarquee,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getAllByText(/Breaking news/)[0]).toBeInTheDocument();
  }),
};

// ── Pause button (Tailwind / CSS pair) ─────────────────────────────────────
// `controls` renders a play/pause button before the content: anyone can stop the motion
// (WCAG 2.2.2), not only someone who can hover it or tab into it. Its name is the action
// ("Pause" / "Play"). The bar is a flex row with the button pinned at its start; the button is
// opaque and sits above the track, so the ticker slides in beneath it. Paused, it takes the
// accent tint. The focus ring is drawn inside the button: the bar clips its overflow. Its
// content is two icons in the `play-pause-button` slot; the stylesheet shows the one for the
// button's `data-state`.

const PAUSE_TICKER = 'Markets open higher · Rates hold steady · Earnings season starts Monday ·';

const PAUSE_ICONS = html`<empty-tortilla-icon
    slot="play-pause-button"
    data-icon="pause"
    icon="lucide:pause"
    size="16"
  ></empty-tortilla-icon
  ><empty-tortilla-icon
    slot="play-pause-button"
    data-icon="play"
    icon="lucide:play"
    size="16"
  ></empty-tortilla-icon>`;

/** Pause stops the motion; Play starts it again at once, with the pointer and focus still on it. */
const pauseButtonPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const track = canvasElement.querySelector<HTMLElement>('[data-part="track"]')!;
  const playState = () => track.getAnimations()[0]?.playState;
  await waitFor(() => expect(playState()).toBe('running'));
  await userEvent.click(canvas.getByRole('button', { name: 'Pause' }));
  const play = await canvas.findByRole('button', { name: 'Play' });
  expect(play).toHaveAttribute('data-state', 'paused');
  await waitFor(() => expect(playState()).toBe('paused'));
  await userEvent.click(play);
  expect(await canvas.findByRole('button', { name: 'Pause' })).toHaveFocus();
  await waitFor(() => expect(playState()).toBe('running'));
};

export const TailwindPauseButton: Story = {
  name: 'Tailwind — With a pause button',
  parameters: { tailwind: true },
  args: {
    controls: true,
    speed: 60,
    outerClass: 'flex w-full max-w-96 rounded-md border border-line bg-subtle',
    trackClass: 'items-center py-2 ps-3',
    playPauseButtonClass:
      'grid w-9 shrink-0 cursor-pointer place-items-center border-e border-line bg-surface text-fg data-[state=playing]:hover:bg-muted data-[state=paused]:bg-accent-soft data-[state=paused]:text-accent-fg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring [&[data-state=paused]_[data-icon=pause]]:hidden [&[data-state=playing]_[data-icon=play]]:hidden',
  },
  render: (args) =>
    marquee(
      args,
      html`${PAUSE_ICONS}<span class="text-sm font-medium whitespace-nowrap text-fg-muted"
          >${PAUSE_TICKER}</span
        >`,
    ),
  play: inTestRunner(pauseButtonPlay),
};

export const CSSPauseButton: Story = {
  name: 'CSS — With a pause button',
  parameters: { tailwind: false },
  args: { controls: true, speed: 60 },
  render: (args) => html`
    <style>
      .css-pause-marquee-demo [data-empty-tortilla-component-name='marquee'] {
        box-sizing: border-box;
        display: flex;
        width: 100%;
        max-inline-size: 384px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius);
        background: var(--demo-subtle);
      }
      .css-pause-marquee-demo [data-part='play-pause-button'] {
        box-sizing: border-box;
        display: grid;
        place-items: center;
        flex-shrink: 0;
        width: 36px;
        margin: 0;
        padding: 0;
        border: 0;
        border-inline-end: 1px solid var(--demo-line);
        background: var(--demo-surface);
        color: var(--demo-fg);
        font: inherit;
        cursor: pointer;
      }
      /* Two icons in the slot: the one for the button's state shows, as a block. */
      .css-pause-marquee-demo
        [data-part='play-pause-button']
        [data-empty-tortilla-component-name='icon'] {
        display: block;
      }
      .css-pause-marquee-demo
        [data-part='play-pause-button'][data-state='paused']
        [data-icon='pause'],
      .css-pause-marquee-demo
        [data-part='play-pause-button'][data-state='playing']
        [data-icon='play'] {
        display: none;
      }
      .css-pause-marquee-demo [data-part='play-pause-button'][data-state='playing']:hover {
        background: var(--demo-muted);
      }
      .css-pause-marquee-demo [data-part='play-pause-button'][data-state='paused'] {
        background: var(--demo-accent-soft);
        color: var(--demo-accent-fg);
      }
      .css-pause-marquee-demo [data-part='play-pause-button']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      .css-pause-marquee-demo [data-part='track'] {
        align-items: center;
        padding-block: 8px;
        padding-inline-start: 12px;
      }
      .css-pause-marquee-demo .ticker {
        color: var(--demo-fg-muted);
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        white-space: nowrap;
      }
    </style>
    <div class="css-pause-marquee-demo">
      ${marquee(args, html`${PAUSE_ICONS}<span class="ticker">${PAUSE_TICKER}</span>`)}
    </div>
  `,
  play: inTestRunner(pauseButtonPlay),
};

// ── Tailwind styled ────────────────────────────────────────────────────────

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    speed: 60,
    outerClass: 'w-full max-w-80 rounded-md border border-line bg-subtle',
    trackClass: 'py-2',
  },
  render: (args) =>
    marquee(
      args,
      html`
        <span class="px-2 text-sm font-medium whitespace-nowrap text-fg-muted"
          >★ Featured — New release available now —</span
        >
      `,
    ),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getAllByText(/Featured/)[0]).toBeInTheDocument();
  }),
};

// ── CSS styled ─────────────────────────────────────────────────────────────

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  args: { speed: 60 },
  render: (args) => html`
    <style>
      .css-marquee-demo [data-empty-tortilla-component-name='marquee'] {
        box-sizing: border-box;
        width: 100%;
        max-inline-size: 320px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius);
        background: var(--demo-subtle);
      }
      .css-marquee-demo [data-part='track'] {
        padding-block: 8px;
      }
      .css-marquee-demo .ticker {
        padding-inline: 8px;
        color: var(--demo-fg-muted);
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        white-space: nowrap;
      }
    </style>
    <div class="css-marquee-demo">
      ${marquee(args, html`<span class="ticker">★ Featured — New release available now —</span>`)}
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getAllByText(/Featured/)[0]).toBeInTheDocument();
  }),
};

// ── Composed with other components ─────────────────────────────────────────

/**
 * The default slot holds arbitrary content, not just text — including other
 * `empty-tortilla-*` components. Here each ticker item composes
 * `empty-tortilla-avatar` + a name label + `empty-tortilla-icon`. The second copy
 * that keeps the loop seamless is inert and hidden from screen readers, components
 * included.
 */
export const WithComposedComponents: Story = {
  name: 'Composed — Avatar + Icon',
  args: { speed: 50, gap: 40 },
  render: (args) =>
    marquee(
      args,
      html`
        <div style="display: inline-flex; align-items: center; gap: 8px; white-space: nowrap;">
          <empty-tortilla-avatar name="Ada Lovelace"></empty-tortilla-avatar>
          <span>Ada Lovelace</span>
        </div>
        <div style="display: inline-flex; align-items: center; gap: 8px; white-space: nowrap;">
          <empty-tortilla-icon icon="lucide:star" size="20px"></empty-tortilla-icon>
          <span>Featured contributor</span>
        </div>
        <div style="display: inline-flex; align-items: center; gap: 8px; white-space: nowrap;">
          <empty-tortilla-avatar name="Grace Hopper"></empty-tortilla-avatar>
          <span>Grace Hopper</span>
        </div>
        <div style="display: inline-flex; align-items: center; gap: 8px; white-space: nowrap;">
          <empty-tortilla-icon icon="lucide:sparkles" size="20px"></empty-tortilla-icon>
          <span>New release shipped</span>
        </div>
        <div style="display: inline-flex; align-items: center; gap: 8px; white-space: nowrap;">
          <empty-tortilla-avatar name="Katherine Johnson"></empty-tortilla-avatar>
          <span>Katherine Johnson</span>
        </div>
      `,
    ),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getAllByText('Ada Lovelace')[0]).toBeInTheDocument();
    expect(canvasElement.querySelector('empty-tortilla-avatar')).toBeInTheDocument();
    expect(canvasElement.querySelector('empty-tortilla-icon')).toBeInTheDocument();
  }),
};

// A person is a neutral chip (surface, hairline, the avatar's initials on the chip fill);
// an announcement is a tinted one, its icon taking the chip's text colour.
const TW_CHIP =
  'inline-flex items-center gap-2 rounded-full border px-3 py-1 text-sm font-medium whitespace-nowrap shadow-sm';
const TW_PERSON = `${TW_CHIP} border-line bg-surface ps-1 text-fg`;
const TW_AVATAR =
  'grid size-6 place-items-center overflow-hidden rounded-full bg-muted text-[10px] font-semibold text-fg';

export const WithComposedComponentsTailwindStyled: Story = {
  name: 'Tailwind — Composed avatar + icon',
  parameters: { tailwind: true },
  args: {
    speed: 50,
    gap: 16,
    outerClass: 'w-full max-w-[420px] rounded-lg border border-line bg-subtle shadow-sm',
    trackClass: 'py-3',
  },
  render: (args) =>
    marquee(
      args,
      html`
        <div class=${TW_PERSON}>
          <empty-tortilla-avatar
            name="Ada Lovelace"
            outer-class=${TW_AVATAR}
          ></empty-tortilla-avatar>
          <span>Ada Lovelace</span>
        </div>
        <div class="${TW_CHIP} border-transparent bg-accent-soft text-accent-fg">
          <empty-tortilla-icon icon="lucide:star" size="18px"></empty-tortilla-icon>
          <span>Featured contributor</span>
        </div>
        <div class=${TW_PERSON}>
          <empty-tortilla-avatar
            name="Grace Hopper"
            outer-class=${TW_AVATAR}
          ></empty-tortilla-avatar>
          <span>Grace Hopper</span>
        </div>
        <div class="${TW_CHIP} border-transparent bg-success-soft text-success-fg">
          <empty-tortilla-icon icon="lucide:sparkles" size="18px"></empty-tortilla-icon>
          <span>New release shipped</span>
        </div>
        <div class=${TW_PERSON}>
          <empty-tortilla-avatar
            name="Katherine Johnson"
            outer-class=${TW_AVATAR}
          ></empty-tortilla-avatar>
          <span>Katherine Johnson</span>
        </div>
      `,
    ),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getAllByText('Ada Lovelace')[0]).toBeInTheDocument();
    expect(canvasElement.querySelector('empty-tortilla-avatar')).toBeInTheDocument();
    expect(canvasElement.querySelector('empty-tortilla-icon')).toBeInTheDocument();
  }),
};

export const WithComposedComponentsCSSStyled: Story = {
  name: 'CSS — Composed avatar + icon',
  parameters: { tailwind: false },
  args: { speed: 50, gap: 16 },
  render: (args) => html`
    <style>
      .css-composed-marquee-demo [data-empty-tortilla-component-name='marquee'] {
        box-sizing: border-box;
        width: 100%;
        max-inline-size: 420px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-subtle);
        box-shadow: var(--demo-shadow-sm);
      }
      .css-composed-marquee-demo [data-part='track'] {
        padding-block: 12px;
      }
      /* A person is a neutral chip; an announcement is a tinted one. */
      .css-composed-marquee-demo .ct-item {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 4px 12px;
        border: 1px solid var(--demo-line);
        border-radius: 9999px;
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-sm);
        color: var(--demo-fg);
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        white-space: nowrap;
      }
      .css-composed-marquee-demo .ct-item[data-variant='person'] {
        padding-inline-start: 4px;
      }
      .css-composed-marquee-demo .ct-item[data-variant='accent'] {
        border-color: transparent;
        background: var(--demo-accent-soft);
        color: var(--demo-accent-fg);
      }
      .css-composed-marquee-demo .ct-item[data-variant='success'] {
        border-color: transparent;
        background: var(--demo-success-soft);
        color: var(--demo-success-fg);
      }
      /* An icon is a block in its flex row, so it centres on the text instead of sitting on
         a baseline. */
      .css-composed-marquee-demo [data-empty-tortilla-component-name='icon'] {
        display: block;
      }
      /* The avatar ships no look: the circle and its initials are drawn here. */
      .css-composed-marquee-demo [data-empty-tortilla-component-name='avatar'] {
        display: grid;
        place-items: center;
        width: 24px;
        height: 24px;
        overflow: hidden;
        border-radius: 9999px;
        background: var(--demo-muted);
        color: var(--demo-fg);
        font-size: 10px;
        line-height: 1.5;
        font-weight: 600;
      }
    </style>
    <div class="css-composed-marquee-demo">
      ${marquee(
        args,
        html`
          <div class="ct-item" data-variant="person">
            <empty-tortilla-avatar name="Ada Lovelace"></empty-tortilla-avatar>
            <span>Ada Lovelace</span>
          </div>
          <div class="ct-item" data-variant="accent">
            <empty-tortilla-icon icon="lucide:star" size="18px"></empty-tortilla-icon>
            <span>Featured contributor</span>
          </div>
          <div class="ct-item" data-variant="person">
            <empty-tortilla-avatar name="Grace Hopper"></empty-tortilla-avatar>
            <span>Grace Hopper</span>
          </div>
          <div class="ct-item" data-variant="success">
            <empty-tortilla-icon icon="lucide:sparkles" size="18px"></empty-tortilla-icon>
            <span>New release shipped</span>
          </div>
          <div class="ct-item" data-variant="person">
            <empty-tortilla-avatar name="Katherine Johnson"></empty-tortilla-avatar>
            <span>Katherine Johnson</span>
          </div>
        `,
      )}
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getAllByText('Ada Lovelace')[0]).toBeInTheDocument();
    expect(canvasElement.querySelector('empty-tortilla-avatar')).toBeInTheDocument();
    expect(canvasElement.querySelector('empty-tortilla-icon')).toBeInTheDocument();
  }),
};

// ── Static (reduced motion) ────────────────────────────────────────────────
// Under `prefers-reduced-motion: reduce` (or `disableAnimations`) the marquee does not scroll and
// renders one copy of its content, so a row built to slide past is wider than the box (which then
// scrolls: a focusable region while it overflows). The
// track and the outer element say so with `data-state="static"`: the stylesheet lets the content
// wrap into a tag cloud instead, and the same classes keep the scrolling row when motion is on.

const STATIC_TAGS = ['Design systems', 'Accessibility', 'Web components', 'Performance', 'i18n'];

const renderStaticTags = (args: Record<string, any>, chipCls = '') =>
  marquee(
    args,
    STATIC_TAGS.map((t) => html`<span class="tag ${chipCls}">${t}</span>`),
  );

const staticPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const outer = canvasElement.querySelector('[data-empty-tortilla-component-name="marquee"]')!;
  expect(outer).toHaveAttribute('data-state', 'static');
  // One copy only: no clone to scroll into view.
  expect(canvasElement.querySelector('[data-part="content-clone"]')).toBeNull();
  expect(within(canvasElement).getAllByText('Accessibility')).toHaveLength(1);
};

export const TailwindStatic: Story = {
  name: 'Tailwind — Static (reduced motion)',
  parameters: { tailwind: true },
  args: {
    speed: 50,
    gap: 8,
    disableAnimations: true,
    outerClass: 'w-full max-w-80 rounded-lg border border-line bg-subtle p-3',
    trackClass:
      'max-w-full data-[state=static]:[&>[data-part=content]]:max-w-full data-[state=static]:[&>[data-part=content]]:flex-wrap [&>[data-part=content]]:gap-2',
  },
  render: (args) =>
    renderStaticTags(
      args,
      'rounded-full border border-line bg-surface px-3 py-1 text-sm font-medium whitespace-nowrap text-fg',
    ),
  play: inTestRunner(staticPlay),
};

export const CSSStatic: Story = {
  name: 'CSS — Static (reduced motion)',
  parameters: { tailwind: false },
  args: { speed: 50, gap: 8, disableAnimations: true },
  render: (args) => html`
    <style>
      .css-static-marquee-demo [data-empty-tortilla-component-name='marquee'] {
        box-sizing: border-box;
        width: 100%;
        max-inline-size: 320px;
        padding: 12px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-subtle);
      }
      .css-static-marquee-demo [data-part='track'] {
        max-inline-size: 100%;
      }
      .css-static-marquee-demo [data-part='content'] {
        gap: 8px;
      }
      /* Not scrolling: one copy, so let it wrap instead of clipping at the edge. */
      .css-static-marquee-demo [data-part='track'][data-state='static'] > [data-part='content'] {
        max-inline-size: 100%;
        flex-wrap: wrap;
      }
      .css-static-marquee-demo .tag {
        padding: 4px 12px;
        border: 1px solid var(--demo-line);
        border-radius: 9999px;
        background: var(--demo-surface);
        color: var(--demo-fg);
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        white-space: nowrap;
      }
    </style>
    <div class="css-static-marquee-demo">${renderStaticTags(args)}</div>
  `,
  play: inTestRunner(staticPlay),
};
