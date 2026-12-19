import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, userEvent, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Interactive/ButtonGroup',
  component: 'empty-tortilla-button-group',
  tags: ['autodocs'],
  args: {
    disabled: false,
    orientation: 'horizontal',
  },
  argTypes: {
    orientation: { control: 'radio', options: ['horizontal', 'vertical'] },
    disabled: { control: 'boolean' },
    ariaLabel: { control: 'text' },
    outerClass: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

// The demo buttons are fixed, real content in every story (matches
// avatar-group.stories.ts's documented exception — children aren't args-driven
// since there's no prop fallback for "which buttons"); only orientation/disabled/
// ariaLabel/outerClass go through args.
const renderGroup = (args: Record<string, any>) => html`
  <empty-tortilla-button-group
    .orientation=${args.orientation}
    ?disabled=${Boolean(args.disabled)}
    .ariaLabel=${args.ariaLabel}
    .outerClass=${args.outerClass}
  >
    <empty-tortilla-button label="Left"></empty-tortilla-button>
    <empty-tortilla-button label="Center"></empty-tortilla-button>
    <empty-tortilla-button label="Right"></empty-tortilla-button>
  </empty-tortilla-button-group>
`;

// ── Default ────────────────────────────────────────────────────────────────

/**
 * Bare by design: three native buttons, Left, Center and Right, in a group named "Text alignment"
 * for screen readers. On screen it is just the buttons, as the browser draws them.
 */
export const Default: Story = {
  args: { ariaLabel: 'Text alignment' },
  render: renderGroup,
  play: inTestRunner(async ({ canvasElement }) => {
    const root = canvasElement.querySelector(
      '[data-empty-tortilla-component-name="button-group"]',
    )!;
    expect(root).toHaveAttribute('role', 'group');
    expect(root).toHaveAttribute('aria-label', 'Text alignment');
    const canvas = within(canvasElement);
    expect(canvas.getByRole('button', { name: 'Left' })).toBeInTheDocument();
  }),
};

// ── Vertical ─────────────────────────────────────────────────────────────────

export const Vertical: Story = {
  args: { orientation: 'vertical', ariaLabel: 'Text alignment' },
  render: renderGroup,
  play: inTestRunner(async ({ canvasElement }) => {
    expect(
      canvasElement.querySelector('[data-empty-tortilla-component-name="button-group"]'),
    ).toHaveAttribute('data-orientation', 'vertical');
  }),
};

// ── Disabled ───────────────────────────────────────────────────────────────
// Demonstrates the group-level cascade: every child button is disabled for free,
// no propagation code needed at the call site.

export const Disabled: Story = {
  args: { ariaLabel: 'Text alignment', disabled: true },
  render: renderGroup,
  play: inTestRunner(async ({ canvasElement }) => {
    const buttons = canvasElement.querySelectorAll('empty-tortilla-button button');
    buttons.forEach((btn) => expect(btn).toBeDisabled());
  }),
};

// ── Tailwind styled ────────────────────────────────────────────────────────
// Joined buttons overlap by their 1 px border; the focused one is raised, so its ring is drawn
// over its neighbours rather than under them.

const TW_JOINED_BUTTON =
  'relative inline-flex h-9 cursor-pointer items-center border border-line-strong bg-surface px-3 text-sm font-medium text-fg enabled:hover:bg-muted focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50';

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: { ariaLabel: 'Text alignment', outerClass: 'inline-flex' },
  render: (args) => html`
    <empty-tortilla-button-group
      .ariaLabel=${args.ariaLabel}
      .orientation=${args.orientation}
      ?disabled=${Boolean(args.disabled)}
      .outerClass=${args.outerClass}
    >
      <empty-tortilla-button
        label="Left"
        outer-class=${`${TW_JOINED_BUTTON} rounded-s-md`}
      ></empty-tortilla-button>
      <empty-tortilla-button
        label="Center"
        outer-class=${`${TW_JOINED_BUTTON} -ms-px`}
      ></empty-tortilla-button>
      <empty-tortilla-button
        label="Right"
        outer-class=${`${TW_JOINED_BUTTON} -ms-px rounded-e-md`}
      ></empty-tortilla-button>
    </empty-tortilla-button-group>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('button', { name: 'Center' })).toBeInTheDocument();
  }),
};

// ── CSS styled ─────────────────────────────────────────────────────────────

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  args: { ariaLabel: 'Text alignment' },
  render: (args) => html`
    <style>
      /* The group root only: each nested empty-tortilla-button is its own
         [data-empty-tortilla-component-name='button']. */
      .css-button-group-demo [data-empty-tortilla-component-name='button-group'] {
        display: inline-flex;
      }
      .css-button-group-demo
        [data-empty-tortilla-component-name='button-group'][data-orientation='vertical'] {
        flex-direction: column;
      }
      .css-button-group-demo button {
        position: relative;
        box-sizing: border-box;
        display: inline-flex;
        align-items: center;
        block-size: 36px;
        margin: 0;
        padding: 0 12px;
        border: 1px solid var(--demo-line-strong);
        border-radius: 0;
        background: var(--demo-surface);
        color: var(--demo-fg);
        font: inherit;
        font-size: 14px;
        font-weight: 500;
        line-height: 20px;
        cursor: pointer;
      }
      .css-button-group-demo button:hover:not(:disabled) {
        background: var(--demo-muted);
      }
      .css-button-group-demo button:focus-visible {
        z-index: 1;
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .css-button-group-demo
        [data-orientation='horizontal']
        empty-tortilla-button:not(:first-child)
        button {
        margin-inline-start: -1px;
      }
      .css-button-group-demo [data-orientation='vertical'] button {
        width: 100%;
      }
      .css-button-group-demo
        [data-orientation='vertical']
        empty-tortilla-button:not(:first-child)
        button {
        margin-block-start: -1px;
      }
      .css-button-group-demo
        [data-orientation='horizontal']
        empty-tortilla-button:first-child
        button {
        border-start-start-radius: var(--demo-radius);
        border-end-start-radius: var(--demo-radius);
      }
      .css-button-group-demo
        [data-orientation='horizontal']
        empty-tortilla-button:last-child
        button {
        border-start-end-radius: var(--demo-radius);
        border-end-end-radius: var(--demo-radius);
      }
      .css-button-group-demo
        [data-orientation='vertical']
        empty-tortilla-button:first-child
        button {
        border-start-start-radius: var(--demo-radius);
        border-start-end-radius: var(--demo-radius);
      }
      .css-button-group-demo [data-orientation='vertical'] empty-tortilla-button:last-child button {
        border-end-start-radius: var(--demo-radius);
        border-end-end-radius: var(--demo-radius);
      }
      .css-button-group-demo button:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
    </style>
    <div class="css-button-group-demo">${renderGroup(args)}</div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('button', { name: 'Right' })).toBeInTheDocument();
  }),
};

// ── Vertical (map zoom controls) ───────────────────────────────────────────
// The other orientation: a stacked, joined set of icon-only buttons in the corner of a map —
// Zoom in, Zoom out, Recentre. Each button is named by `aria-label`; the joins run along the
// block axis (the top button rounds its top corners, the bottom one its bottom corners).

const ZOOM_BUTTONS = [
  { label: 'Zoom in', icon: 'lucide:plus' },
  { label: 'Zoom out', icon: 'lucide:minus' },
  { label: 'Recentre map', icon: 'lucide:locate-fixed' },
];

const renderZoomGroup = (
  args: Record<string, any>,
  buttonClass: (i: number) => string = () => '',
) => html`
  <empty-tortilla-button-group
    .orientation=${args.orientation}
    ?disabled=${Boolean(args.disabled)}
    .ariaLabel=${args.ariaLabel}
    .outerClass=${args.outerClass}
  >
    ${ZOOM_BUTTONS.map(
      (b, i) => html`
        <empty-tortilla-button .ariaLabel=${b.label} .outerClass=${buttonClass(i)}>
          <empty-tortilla-icon slot="start-icon" icon=${b.icon} size="18"></empty-tortilla-icon>
        </empty-tortilla-button>
      `,
    )}
  </empty-tortilla-button-group>
`;

/** The stand-in map has no tiles: the buttons move a zoom readout so a click shows. */
const MAP_ZOOM = { start: 12, min: 3, max: 18 };

const onZoomClick = (e: Event) => {
  const map = e.currentTarget as HTMLElement;
  const label = (e.target as HTMLElement).closest('empty-tortilla-button')?.ariaLabel;
  const current = Number(map.dataset.zoom ?? MAP_ZOOM.start);
  const next =
    label === 'Zoom in'
      ? Math.min(current + 1, MAP_ZOOM.max)
      : label === 'Zoom out'
        ? Math.max(current - 1, MAP_ZOOM.min)
        : MAP_ZOOM.start;
  map.dataset.zoom = String(next);
  map.querySelector('[data-zoom-level]')!.textContent = new Intl.NumberFormat().format(next);
};

const mapCaption = html`Map of Leith Harbour, zoom
  <span data-zoom-level>${new Intl.NumberFormat().format(MAP_ZOOM.start)}</span>`;

const zoomPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const group = canvas.getByRole('group', { name: 'Map zoom' });
  expect(group).toHaveAttribute('data-orientation', 'vertical');
  expect(within(group).getAllByRole('button')).toHaveLength(3);
  const level = canvasElement.querySelector('[data-zoom-level]')!;
  await userEvent.click(within(group).getByRole('button', { name: 'Zoom in' }));
  expect(level).toHaveTextContent('13');
  await userEvent.click(within(group).getByRole('button', { name: 'Recentre map' }));
  expect(level).toHaveTextContent('12');
};

const TW_ZOOM_BUTTON =
  'relative flex size-9 cursor-pointer items-center justify-center border border-line-strong bg-surface text-fg enabled:hover:bg-muted focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50 [&_[data-part=start-icon]]:flex [&_empty-tortilla-icon]:flex';

/** Zoom in, Zoom out and Recentre stacked in the map corner; each click moves the zoom shown. */
export const TailwindVertical: Story = {
  name: 'Tailwind — Vertical',
  parameters: { tailwind: true },
  args: {
    orientation: 'vertical',
    ariaLabel: 'Map zoom',
    outerClass: 'inline-flex flex-col rounded-md shadow-md',
  },
  render: (args) => html`
    <div
      class="relative h-48 w-80 max-w-full overflow-hidden rounded-lg border border-line bg-subtle"
      @emptyTortillaButtonClick=${onZoomClick}
    >
      <p class="m-0 p-4 text-sm text-fg-subtle">${mapCaption}</p>
      <div class="absolute end-3 top-3">
        ${renderZoomGroup(args, (i) =>
          i === 0
            ? `${TW_ZOOM_BUTTON} rounded-t-md`
            : i === ZOOM_BUTTONS.length - 1
              ? `${TW_ZOOM_BUTTON} -mt-px rounded-b-md`
              : `${TW_ZOOM_BUTTON} -mt-px`,
        )}
      </div>
    </div>
  `,
  play: inTestRunner(zoomPlay),
};

/** The CSS twin: Zoom in, Zoom out and Recentre move the zoom shown on the map. */
export const CSSVertical: Story = {
  name: 'CSS — Vertical',
  parameters: { tailwind: false },
  args: { orientation: 'vertical', ariaLabel: 'Map zoom' },
  render: (args) => html`
    <style>
      .css-button-group-map {
        position: relative;
        box-sizing: border-box;
        width: 320px;
        max-width: 100%;
        height: 192px;
        overflow: hidden;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-subtle);
      }
      .css-button-group-map p {
        margin: 0;
        padding: 16px;
        color: var(--demo-fg-subtle);
        font-size: 14px;
        line-height: 20px;
      }
      .css-button-group-map .map-controls {
        position: absolute;
        inset-block-start: 12px;
        inset-inline-end: 12px;
      }
      .css-button-group-map [data-empty-tortilla-component-name='button-group'] {
        display: inline-flex;
        border-radius: var(--demo-radius);
        box-shadow: var(--demo-shadow);
      }
      .css-button-group-map [data-orientation='vertical'] {
        flex-direction: column;
      }
      .css-button-group-map button {
        position: relative;
        box-sizing: border-box;
        display: flex;
        width: 36px;
        height: 36px;
        align-items: center;
        justify-content: center;
        margin: 0;
        padding: 0;
        border: 1px solid var(--demo-line-strong);
        border-radius: 0;
        background: var(--demo-surface);
        color: var(--demo-fg);
        font: inherit;
        cursor: pointer;
      }
      /* Flex boxes, so the inline svg sits on the centre line rather than a baseline. */
      .css-button-group-map button [data-part='start-icon'],
      .css-button-group-map button empty-tortilla-icon {
        display: flex;
      }
      .css-button-group-map button:hover:not(:disabled) {
        background: var(--demo-muted);
      }
      .css-button-group-map button:focus-visible {
        z-index: 1;
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .css-button-group-map button:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .css-button-group-map
        [data-orientation='vertical']
        empty-tortilla-button:not(:first-child)
        button {
        margin-block-start: -1px;
      }
      .css-button-group-map [data-orientation='vertical'] empty-tortilla-button:first-child button {
        border-start-start-radius: var(--demo-radius);
        border-start-end-radius: var(--demo-radius);
      }
      .css-button-group-map [data-orientation='vertical'] empty-tortilla-button:last-child button {
        border-end-start-radius: var(--demo-radius);
        border-end-end-radius: var(--demo-radius);
      }
    </style>
    <div class="css-button-group-map" @emptyTortillaButtonClick=${onZoomClick}>
      <p>${mapCaption}</p>
      <div class="map-controls">${renderZoomGroup(args)}</div>
    </div>
  `,
  play: inTestRunner(zoomPlay),
};

// ── Share tools (BBC GEL, DSFR "share") ────────────────────────────────────
// A labelled group of share links plus a copy-link button: the group gives the set one name
// ("Share this page"), each network is a real link, and "Copy link" is
// `empty-tortilla-copy-button`. In a page each href is the network's share intent URL (a
// `mailto:` for email), so it works without JavaScript; the canvas is an iframe the story must
// not leave, so here the hrefs are #fragments and a click says where it would go instead.
// Network names are plain text — no logos (trademarks; demo rule). Each outbound link says it
// opens a new tab in its accessible name, since `external` opens one.

const SHARE_URL = 'https://example.com/articles/headless-components';
const SHARE_LINKS = [
  { label: 'Email', href: '#share-email', external: false, opens: 'a new email in your mail app' },
  {
    label: 'LinkedIn',
    href: '#share-linkedin',
    external: true,
    opens: "LinkedIn's share page in a new tab",
  },
  {
    label: 'Bluesky',
    href: '#share-bluesky',
    external: true,
    opens: "Bluesky's post composer in a new tab",
  },
  {
    label: 'Facebook',
    href: '#share-facebook',
    external: true,
    opens: "Facebook's share page in a new tab",
  },
];

/** A share link keeps the story in its frame and says what it would open. */
const shareClick = (e: MouseEvent) => {
  const href = (e.target as Element).closest('a')?.getAttribute('href');
  const link = SHARE_LINKS.find((l) => l.href === href);
  if (!link) return;
  e.preventDefault();
  const result = (e.currentTarget as Element).parentElement?.querySelector('[data-share-result]');
  if (result) result.textContent = `In a page, this opens ${link.opens}.`;
};

const renderShareGroup = (
  args: Record<string, any>,
  classes: { link?: string; copy?: string; result?: string } = {},
) => html`
  <empty-tortilla-button-group
    .orientation=${args.orientation}
    ?disabled=${Boolean(args.disabled)}
    .ariaLabel=${args.ariaLabel}
    .outerClass=${args.outerClass}
    @click=${shareClick}
  >
    ${SHARE_LINKS.map(
      (link) => html`
        <empty-tortilla-link
          href=${link.href}
          label=${link.label}
          ?external=${link.external}
          .ariaLabel=${link.external
            ? `Share on ${link.label} (opens in a new tab)`
            : 'Share by email'}
          .outerClass=${classes.link}
        ></empty-tortilla-link>
      `,
    )}
    <empty-tortilla-copy-button
      value=${SHARE_URL}
      label="Copy link"
      copied-label="Link copied"
      .outerClass=${classes.copy}
    ></empty-tortilla-copy-button>
  </empty-tortilla-button-group>
  <p data-share-result role="status" class=${classes.result ?? ''}></p>
`;

const sharePlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const group = canvas.getByRole('group', { name: 'Share this page' });
  const linkedin = within(group).getByRole('link', { name: /LinkedIn/ });
  expect(linkedin).toHaveAttribute('target', '_blank');
  expect(within(group).getByRole('link', { name: 'Share by email' })).toHaveAttribute(
    'href',
    '#share-email',
  );
  expect(within(group).getByRole('button', { name: /Copy link/ })).toBeInTheDocument();
  // The new tab never opens: the click stays in the story and says where it would go.
  await userEvent.click(linkedin);
  expect(canvasElement.querySelector('[data-share-result]')).toHaveTextContent(
    "In a page, this opens LinkedIn's share page in a new tab.",
  );
};

export const TailwindShareTools: Story = {
  name: 'Tailwind — Share tools',
  parameters: { tailwind: true },
  args: { ariaLabel: 'Share this page', outerClass: 'flex flex-wrap items-center gap-2' },
  render: (args) => html`
    <div>
      <p class="mb-1.5 text-sm font-semibold text-fg">Share this page</p>
      ${renderShareGroup(args, {
        link: 'inline-flex h-9 items-center rounded-full border border-line-strong bg-surface px-3 text-sm font-medium text-fg no-underline hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&>[data-part]:empty]:hidden',
        copy: 'inline-flex h-9 cursor-pointer items-center rounded-full border border-accent bg-accent px-3 text-sm font-medium text-on-accent hover:border-accent-hover hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&>[data-part]:empty]:hidden',
        result: 'mt-2 text-sm text-fg-muted',
      })}
    </div>
  `,
  play: inTestRunner(sharePlay),
};

export const CSSShareTools: Story = {
  name: 'CSS — Share tools',
  parameters: { tailwind: false },
  args: { ariaLabel: 'Share this page' },
  render: (args) => html`
    <style>
      .css-share-tools p {
        margin: 0 0 6px;
        color: var(--demo-fg);
        font-size: 14px;
        font-weight: 600;
        line-height: 20px;
      }
      .css-share-tools [data-empty-tortilla-component-name='button-group'] {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
      }
      .css-share-tools [data-empty-tortilla-component-name='link'],
      .css-share-tools button {
        box-sizing: border-box;
        display: inline-flex;
        align-items: center;
        block-size: 36px;
        margin: 0;
        padding: 0 12px;
        border: 1px solid var(--demo-line-strong);
        border-radius: 9999px;
        background: var(--demo-surface);
        color: var(--demo-fg);
        font: inherit;
        font-size: 14px;
        font-weight: 500;
        line-height: 20px;
        text-decoration: none;
        cursor: pointer;
      }
      .css-share-tools [data-empty-tortilla-component-name='link']:hover {
        background: var(--demo-muted);
      }
      .css-share-tools button {
        border-color: var(--demo-accent);
        background: var(--demo-accent);
        color: var(--demo-on-accent);
      }
      .css-share-tools button:hover {
        border-color: var(--demo-accent-hover);
        background: var(--demo-accent-hover);
      }
      .css-share-tools [data-empty-tortilla-component-name='link']:focus-visible,
      .css-share-tools button:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      /* The parts of a link or button with nothing in them must not take a gap. */
      .css-share-tools
        :is([data-empty-tortilla-component-name='link'], button)
        > [data-part]:empty {
        display: none;
      }
      .css-share-tools [data-share-result] {
        margin: 8px 0 0;
        color: var(--demo-fg-muted);
        font-weight: 400;
      }
    </style>
    <div class="css-share-tools">
      <p>Share this page</p>
      ${renderShareGroup(args)}
    </div>
  `,
  play: inTestRunner(sharePlay),
};
