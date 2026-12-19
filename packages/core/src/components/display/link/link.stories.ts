import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, fn, userEvent, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

/**
 * The canvas is an iframe, and a story never leaves it: a click that would open another page
 * (`external`, or a `target` picked in the controls) or go to another address (an `href` typed
 * into the control) is cancelled here, so the link still shows its `href`, `target` and `rel`
 * in the DOM. A #fragment in the same tab goes through.
 */
const keepInStory = (e: MouseEvent) => {
  const link = (e.target as Element).closest('a');
  if (!link) return;
  const target = link.getAttribute('target');
  if (!link.getAttribute('href')?.startsWith('#') || (target && target !== '_self'))
    e.preventDefault();
};

const meta: Meta = {
  title: 'Display/Link',
  component: 'empty-tortilla-link',
  tags: ['autodocs'],
  decorators: [(story) => html`<div @click=${keepInStory}>${story()}</div>`],
  args: {
    disabled: false,
    external: false,
    onEmptyTortillaLinkClick: fn(),
  },
  argTypes: {
    href: { control: 'text' },
    label: { control: 'text' },
    target: { control: 'select', options: [undefined, '_self', '_blank', '_parent', '_top'] },
    rel: { control: 'text' },
    external: { control: 'boolean' },
    disabled: { control: 'boolean' },
    outerClass: { control: 'text' },
    startIconClass: { control: 'text' },
    endIconClass: { control: 'text' },
    ariaLabel: { control: 'text' },
    current: {
      control: 'select',
      options: [undefined, 'page', 'step', 'location', 'date', 'time', 'true'],
    },
  },
};

export default meta;
type Story = StoryObj;

/**
 * Every prop bound through args so any story's Controls panel works.
 * Deliberately has NO child/slot expression: lit-html still
 * plants a comment-marker node at a `${...}` child position even when the
 * interpolated value is an empty template, and `link.tsx`'s default slot
 * (`<slot>{this.label}</slot>`) treats that phantom marker as "real slotted
 * content" — hiding its own `<slot-fb>` fallback without ever rendering
 * anything visible in its place (label-only stories go invisible). Every
 * story below that needs real default-slot content therefore gets its own
 * one-off template (see WithIcons) rather than threading a `slot` param
 * through this shared helper.
 */
const renderLink = (args: Record<string, any>) => html`
  <empty-tortilla-link
    .href=${args.href}
    .label=${args.label}
    .target=${args.target}
    .rel=${args.rel}
    ?external=${Boolean(args.external)}
    ?disabled=${Boolean(args.disabled)}
    .outerClass=${args.outerClass}
    .startIconClass=${args.startIconClass}
    .endIconClass=${args.endIconClass}
    @emptyTortillaLinkClick="${args.onEmptyTortillaLinkClick}"
    .ariaLabel=${args.ariaLabel}
    .current=${args.current}
  ></empty-tortilla-link>
`;

// ── Default ────────────────────────────────────────────────────────────────

/**
 * Bare by design: a plain `<a>` with no styles of its own.
 */
export const Default: Story = {
  args: { href: '#docs', label: 'Read the docs' },
  render: (args) => renderLink(args),
  play: inTestRunner(async ({ canvasElement, args }) => {
    // label is rendered via the fallback-content path (no real slotted
    // children), which Stencil's light-DOM slot polyfill wraps in a
    // <slot-fb> element — getByText(...).tagName would resolve to that
    // wrapper, not the real <a>, so assert the tag via [data-empty-tortilla-component-name="link"]
    // instead.
    const link = canvasElement.querySelector('[data-empty-tortilla-component-name="link"]')!;
    expect(link.tagName).toBe('A');
    expect(link).toHaveAttribute('href', args.href);
    expect(link.textContent).toContain(args.label);
  }),
};

// ── No href (renders a <span>) ────────────────────────────────────────────

export const NoHref: Story = {
  args: { label: 'Not a link' },
  render: (args) => renderLink(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const root = canvasElement.querySelector('[data-empty-tortilla-component-name="link"]')!;
    expect(root.tagName).toBe('SPAN');
  }),
};

// ── Disabled ───────────────────────────────────────────────────────────────

export const Disabled: Story = {
  args: { href: '#docs', label: 'Disabled link', disabled: true },
  render: (args) => renderLink(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const root = canvasElement.querySelector('[data-empty-tortilla-component-name="link"]')!;
    expect(root.tagName).toBe('SPAN');
    expect(root).toHaveAttribute('role', 'link');
    expect(root).toHaveAttribute('aria-disabled', 'true');
  }),
};

// ── External ───────────────────────────────────────────────────────────────

export const External: Story = {
  args: { href: '#docs', label: 'Opens in a new tab', external: true },
  render: (args) => renderLink(args),
  play: inTestRunner(async ({ canvasElement, args }) => {
    const root = canvasElement.querySelector<HTMLElement>(
      '[data-empty-tortilla-component-name="link"]',
    )!;
    expect(root).toHaveAttribute('target', '_blank');
    expect(root).toHaveAttribute('rel', 'noopener noreferrer');
    // The click is the link's (it emits), but the new tab never opens: the story cancels it.
    await userEvent.click(root);
    expect(args.onEmptyTortillaLinkClick).toHaveBeenCalled();
  }),
};

// ── With icons ─────────────────────────────────────────────────────────────

// Named-slot content (start-icon/end-icon) doesn't trip the default-slot
// bug documented on renderLink above — but since this story's markup is a
// one-off anyway (icons aren't args-representable), it's still written as
// its own direct template rather than trying to force it through the
// shared helper. The text comes from the `label` prop (no default-slot
// text), so the label control drives it.

/** Icons in the `start-icon` and `end-icon` slots either side of the label. */
export const WithIcons: Story = {
  args: { href: '#docs', label: 'Documentation', external: true },
  render: (args) => html`
    <empty-tortilla-link
      .href=${args.href}
      .label=${args.label ?? 'Documentation'}
      .target=${args.target}
      .rel=${args.rel}
      ?external=${args.external ?? true}
      ?disabled=${Boolean(args.disabled)}
      .outerClass=${args.outerClass}
      .startIconClass=${args.startIconClass}
      .endIconClass=${args.endIconClass}
      @emptyTortillaLinkClick="${args.onEmptyTortillaLinkClick}"
      .ariaLabel=${args.ariaLabel}
      .current=${args.current}
    >
      <empty-tortilla-icon
        slot="start-icon"
        icon="lucide:file-text"
        size="14"
      ></empty-tortilla-icon>
      <empty-tortilla-icon
        slot="end-icon"
        icon="lucide:external-link"
        size="14"
      ></empty-tortilla-icon>
    </empty-tortilla-link>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    expect(
      canvasElement.querySelector('[data-part="start-icon"] empty-tortilla-icon'),
    ).not.toBeNull();
    expect(
      canvasElement.querySelector('[data-part="end-icon"] empty-tortilla-icon'),
    ).not.toBeNull();
    // The label comes from the prop, rendered beside the slotted icons.
    expect(
      canvasElement.querySelector('[data-empty-tortilla-component-name="link"]')!.textContent,
    ).toContain('Documentation');
  }),
};

// ── Tailwind styled ────────────────────────────────────────────────────────
// Gallery story: 2 instances for comparison. The first is bound to args so
// Controls has a real effect; the second stays fixed as visual context.
//
// The link is a flex row so an icon in either slot sits a gap away from the label. The two
// icon wrappers are always rendered, so the empty ones are hidden — otherwise the gap would
// inset a label that has no icon. A disabled link loses its underline as well as its colour.

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    href: '#docs',
    label: 'Read the docs',
    outerClass:
      'inline-flex items-center gap-1 rounded-sm font-medium text-accent-fg underline underline-offset-2 hover:decoration-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&>[data-part]:empty]:hidden',
  },
  render: (args) => html`
    <div class="flex flex-col items-start gap-2 font-sans text-sm">
      ${renderLink(args)}
      <empty-tortilla-link
        href="#docs"
        label="Disabled"
        disabled
        outer-class="inline-flex items-center gap-1 font-medium text-fg-disabled cursor-not-allowed [&>[data-part]:empty]:hidden"
      ></empty-tortilla-link>
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Read the docs')).toBeInTheDocument();
  }),
};

// ── CSS styled ─────────────────────────────────────────────────────────────
// Gallery story: 2 instances for comparison — same first-instance-bound
// pattern as TailwindStyled above.

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  args: { href: '#docs', label: 'Read the docs' },
  render: (args) => html`
    <style>
      .css-link-demo {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 8px;
        font-family: ui-sans-serif, system-ui, sans-serif;
        font-size: 14px;
        line-height: 20px;
      }
      .css-link-demo [data-empty-tortilla-component-name='link'] {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        border-radius: var(--demo-radius-sm);
        color: var(--demo-accent-fg);
        font-weight: 500;
        text-decoration: underline;
        text-underline-offset: 2px;
      }
      /* The icon wrappers are always rendered; an empty one must not take a gap. */
      .css-link-demo [data-empty-tortilla-component-name='link'] > [data-part]:empty {
        display: none;
      }
      .css-link-demo [data-empty-tortilla-component-name='link']:hover {
        text-decoration-thickness: 2px;
      }
      .css-link-demo [data-empty-tortilla-component-name='link']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      /* Disabled is not colour alone: the underline that says "link" goes too. */
      .css-link-demo [data-empty-tortilla-component-name='link'][data-state='disabled'] {
        color: var(--demo-fg-disabled);
        text-decoration: none;
        cursor: not-allowed;
      }
    </style>
    <div class="css-link-demo">
      ${renderLink(args)}
      <empty-tortilla-link href="#docs" label="Disabled" disabled></empty-tortilla-link>
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Read the docs')).toBeInTheDocument();
  }),
};

// ── With icons ─────────────────────────────────────────────────────────────
// A resources list: each link carries a start icon, and the one that leaves the site
// (`external`) also an end icon plus visually-hidden "(opens in a new tab)" — the component
// sets target and rel but never says so itself. The icons are inline SVG in currentColor, so
// they follow the link's colour. Only named slots are filled, so `label` still renders through
// the component's own fallback and its control stays live. The first link is bound to the
// controls; the other two are fixed context.

const glyph = (d: string) =>
  html`<svg
    viewBox="0 0 24 24"
    width="16"
    height="16"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
    style="display:block"
  >
    <path d=${d} />
  </svg>`;

const BOOK = 'M4 5a2 2 0 0 1 2-2h14v16H6a2 2 0 0 0-2 2zM4 21V5M8 7h8';
const EXTERNAL = 'M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5';
const DOWNLOAD = 'M12 4v11M7 10l5 5 5-5M5 20h14';
const HISTORY = 'M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 8v4l3 2';

const ICON_LINKS_ARGS = {
  href: '#docs',
  label: 'Documentation',
  external: true,
};

const iconLinksPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const docs = canvas.getByRole('link', { name: 'Documentation (opens in a new tab)' });
  expect(docs).toHaveAttribute('target', '_blank');
  expect(docs.querySelector('[data-part="start-icon"] svg')).not.toBeNull();
  expect(canvas.getByRole('link', { name: 'Download the PDF' })).toBeInTheDocument();
};

const TW_ICON_LINK =
  'inline-flex items-center gap-1.5 rounded-sm py-0.5 font-medium text-accent-fg underline underline-offset-2 hover:decoration-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&>[data-part]:empty]:hidden';

export const TailwindWithIcons: Story = {
  name: 'Tailwind — With icons',
  parameters: { tailwind: true },
  args: {
    ...ICON_LINKS_ARGS,
    outerClass: TW_ICON_LINK,
    startIconClass: 'text-fg-subtle',
    endIconClass: 'text-fg-subtle',
  },
  render: (args) => html`
    <section class="font-sans text-sm">
      <h2 class="mb-2 text-sm font-semibold text-fg">Resources</h2>
      <ul class="m-0 flex list-none flex-col items-start gap-2 p-0">
        <li>
          <empty-tortilla-link
            .href=${args.href}
            .label=${args.label}
            .target=${args.target}
            .rel=${args.rel}
            ?external=${Boolean(args.external)}
            ?disabled=${Boolean(args.disabled)}
            .outerClass=${args.outerClass}
            .startIconClass=${args.startIconClass}
            .endIconClass=${args.endIconClass}
            @emptyTortillaLinkClick="${args.onEmptyTortillaLinkClick}"
            .ariaLabel=${args.ariaLabel}
            .current=${args.current}
          >
            <span slot="start-icon">${glyph(BOOK)}</span>
            <span slot="end-icon">
              ${glyph(EXTERNAL)}<span class="sr-only">(opens in a new tab)</span>
            </span>
          </empty-tortilla-link>
        </li>
        <li>
          <empty-tortilla-link
            href="#download"
            label="Download the PDF"
            outer-class=${TW_ICON_LINK}
            start-icon-class="text-fg-subtle"
          >
            <span slot="start-icon">${glyph(DOWNLOAD)}</span>
          </empty-tortilla-link>
        </li>
        <li>
          <empty-tortilla-link
            href="#changelog"
            label="Changelog"
            outer-class=${TW_ICON_LINK}
            start-icon-class="text-fg-subtle"
          >
            <span slot="start-icon">${glyph(HISTORY)}</span>
          </empty-tortilla-link>
        </li>
      </ul>
    </section>
  `,
  play: inTestRunner(iconLinksPlay),
};

export const CSSWithIcons: Story = {
  name: 'CSS — With icons',
  parameters: { tailwind: false },
  args: ICON_LINKS_ARGS,
  render: (args) => html`
    <style>
      .css-icon-links {
        font-family: ui-sans-serif, system-ui, sans-serif;
        font-size: 14px;
        line-height: 20px;
      }
      .css-icon-links h2 {
        margin: 0 0 8px;
        font-size: 14px;
        font-weight: 600;
        line-height: 20px;
        color: var(--demo-fg);
      }
      .css-icon-links ul {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 8px;
        margin: 0;
        padding: 0;
        list-style: none;
      }
      .css-icon-links [data-empty-tortilla-component-name='link'] {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 2px 0;
        border-radius: var(--demo-radius-sm);
        color: var(--demo-accent-fg);
        font-weight: 500;
        text-decoration: underline;
        text-underline-offset: 2px;
      }
      .css-icon-links [data-empty-tortilla-component-name='link']:hover {
        text-decoration-thickness: 2px;
      }
      .css-icon-links [data-empty-tortilla-component-name='link']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      /* The icon wrappers are always rendered; an empty one must not take a gap. */
      .css-icon-links [data-empty-tortilla-component-name='link'] > [data-part]:empty {
        display: none;
      }
      .css-icon-links [data-part='start-icon'],
      .css-icon-links [data-part='end-icon'] {
        color: var(--demo-fg-subtle);
      }
      .css-icon-links .visually-hidden {
        position: absolute;
        width: 1px;
        height: 1px;
        margin: -1px;
        padding: 0;
        overflow: hidden;
        clip: rect(0, 0, 0, 0);
        white-space: nowrap;
        border: 0;
      }
    </style>
    <section class="css-icon-links">
      <h2>Resources</h2>
      <ul>
        <li>
          <empty-tortilla-link
            .href=${args.href}
            .label=${args.label}
            .target=${args.target}
            .rel=${args.rel}
            ?external=${Boolean(args.external)}
            ?disabled=${Boolean(args.disabled)}
            .outerClass=${args.outerClass}
            .startIconClass=${args.startIconClass}
            .endIconClass=${args.endIconClass}
            @emptyTortillaLinkClick="${args.onEmptyTortillaLinkClick}"
            .ariaLabel=${args.ariaLabel}
            .current=${args.current}
          >
            <span slot="start-icon">${glyph(BOOK)}</span>
            <span slot="end-icon">
              ${glyph(EXTERNAL)}<span class="visually-hidden">(opens in a new tab)</span>
            </span>
          </empty-tortilla-link>
        </li>
        <li>
          <empty-tortilla-link href="#download" label="Download the PDF">
            <span slot="start-icon">${glyph(DOWNLOAD)}</span>
          </empty-tortilla-link>
        </li>
        <li>
          <empty-tortilla-link href="#changelog" label="Changelog">
            <span slot="start-icon">${glyph(HISTORY)}</span>
          </empty-tortilla-link>
        </li>
      </ul>
    </section>
  `,
  play: inTestRunner(iconLinksPlay),
};
