import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing } from 'lit';
import { expect, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

// The item on its own panel: the middle crumb of a three-crumb trail is bound to args (the
// first crumb never shows a separator, so the middle one shows everything an item renders);
// the other two are fixed context. The styled pairs reuse the look of the breadcrumb's own
// "Tailwind — Styled" / "CSS — Styled" pair, so an item copied from here matches a trail
// copied from there.
const meta: Meta = {
  title: 'Display/BreadcrumbItem',
  component: 'empty-tortilla-breadcrumb-item',
  tags: ['autodocs'],
  args: {
    label: 'Products',
    href: '#products',
    current: false,
  },
  argTypes: {
    label: { control: 'text' },
    href: { control: 'text' },
    current: { control: 'boolean' },
    outerClass: { control: 'text' },
    linkClass: { control: 'text' },
    separatorClass: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

/** The args-bound middle crumb. `separator` is optional slot content for its separator. */
const renderItem = (args: Record<string, any>, separator: unknown = nothing) => html`
  <empty-tortilla-breadcrumb-item
    .label=${args.label}
    .href=${args.href}
    .current=${Boolean(args.current)}
    .outerClass=${args.outerClass}
    .linkClass=${args.linkClass}
    .separatorClass=${args.separatorClass}
    >${separator}</empty-tortilla-breadcrumb-item
  >
`;

/**
 * Bare by design: three crumbs as plain links and text, with the separators the breadcrumb
 * writes; the Controls panel drives the middle one.
 */
export const Default: Story = {
  render: (args) => html`
    <empty-tortilla-breadcrumb aria-label="Breadcrumb">
      <empty-tortilla-breadcrumb-item label="Home" href="#home"></empty-tortilla-breadcrumb-item>
      ${renderItem(args)}
      <empty-tortilla-breadcrumb-item label="Widget" current></empty-tortilla-breadcrumb-item>
    </empty-tortilla-breadcrumb>
  `,
  play: inTestRunner(async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('link', { name: args.label })).toHaveAttribute('href', args.href);
  }),
};

// ── Tailwind class sets ─────────────────────────────────────────────────────
// One link class for every crumb: a real link is muted and underlines under the pointer;
// the current page (a span with data-state="active") is accent and heavier, so the state
// is carried by weight as well as colour.

const TW_ITEM = 'inline-flex items-center';
const TW_LINK =
  'inline-flex min-h-6 items-center rounded-sm text-fg-muted [&[href]:hover]:text-fg [&[href]:hover]:underline motion-safe:transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-[state=active]:font-medium data-[state=active]:text-accent-fg';
const TW_SEPARATOR = 'mx-2 inline-block text-fg-subtle';
// The chevron variant: the separator holds an icon, so it centres it and drops the text gap.
const TW_CHEVRON_SEPARATOR = 'mx-1.5 inline-flex items-center text-fg-subtle';

const twArgs = { outerClass: TW_ITEM, linkClass: TW_LINK, separatorClass: TW_SEPARATOR };

/** The fixed context crumbs either side, styled with the same classes as the bound one. */
const twFirst = (separatorClass: string, separator: unknown = nothing) => html`
  <empty-tortilla-breadcrumb-item
    href="#home"
    outer-class=${TW_ITEM}
    link-class=${TW_LINK}
    separator-class=${separatorClass}
    >Home${separator}</empty-tortilla-breadcrumb-item
  >
`;
const twLast = (separatorClass: string, separator: unknown = nothing) => html`
  <empty-tortilla-breadcrumb-item
    current
    outer-class=${TW_ITEM}
    link-class=${TW_LINK}
    separator-class=${separatorClass}
    >Widget${separator}</empty-tortilla-breadcrumb-item
  >
`;

// An icon separator: aria-hidden already sits on the separator part, the SVG only paints. An
// SVG could go straight into the slot (the first crumb hides whatever is slotted there); the
// span is here to carry the separator class.
const chevron = (cls?: string) =>
  html`<span slot="separator" class=${cls ?? nothing}
    ><svg
      viewBox="0 0 16 16"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      stroke-width="1.75"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M6 3.5 10.5 8 6 12.5" /></svg
  ></span>`;

const checkCrumbs = async ({
  canvasElement,
  args,
}: {
  canvasElement: HTMLElement;
  args: Record<string, any>;
}) => {
  const canvas = within(canvasElement);
  expect(canvas.getByRole('link', { name: args.label })).toHaveAttribute('href', args.href);
  const current = canvas.getByText('Widget');
  expect(current).toHaveAttribute('aria-current', 'page');
  expect(current).toHaveAttribute('data-state', 'active');
  // The first crumb never shows a separator; the other two each have one.
  expect(canvasElement.querySelectorAll('[data-part="separator"]')).toHaveLength(2);
};

// ── Tailwind — Styled ───────────────────────────────────────────────────────

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: twArgs,
  render: (args) => html`
    <empty-tortilla-breadcrumb
      aria-label="Breadcrumb"
      outer-class="py-3"
      list-class="flex flex-wrap items-center text-sm"
    >
      ${twFirst(TW_SEPARATOR)}
      ${renderItem({
        ...args,
        outerClass: args.outerClass ?? TW_ITEM,
        linkClass: args.linkClass ?? TW_LINK,
        separatorClass: args.separatorClass ?? TW_SEPARATOR,
      })}
      ${twLast(TW_SEPARATOR)}
    </empty-tortilla-breadcrumb>
  `,
  play: inTestRunner(checkCrumbs),
};

// ── CSS — Styled ────────────────────────────────────────────────────────────

const cssTheme = () => html`
  <style>
    .css-crumb-demo nav {
      padding: 12px 0;
    }
    .css-crumb-demo [data-part='list'] {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      font-size: 14px;
      line-height: 20px;
    }
    .css-crumb-demo empty-tortilla-breadcrumb-item {
      display: inline-flex;
      align-items: center;
    }
    .css-crumb-demo [data-part='separator'] {
      /* inline-block trims the spaces around the slash, so the margins are the whole gap. */
      display: inline-block;
      margin: 0 8px;
      color: var(--demo-fg-subtle);
    }
    .css-crumb-demo [data-part='link'] {
      display: inline-flex;
      align-items: center;
      min-height: 24px;
      color: var(--demo-fg-muted);
    }
    .css-crumb-demo a[data-part='link'] {
      border-radius: var(--demo-radius-sm);
      text-decoration: none;
    }
    .css-crumb-demo a[data-part='link']:hover {
      color: var(--demo-fg);
      text-decoration: underline;
    }
    .css-crumb-demo a[data-part='link']:focus-visible {
      outline: 2px solid var(--demo-ring);
      outline-offset: 2px;
    }
    .css-crumb-demo [data-part='link'][data-state='active'] {
      color: var(--demo-accent-fg);
      font-weight: 500;
    }
    @media (prefers-reduced-motion: no-preference) {
      .css-crumb-demo a[data-part='link'] {
        transition: color 0.15s;
      }
    }
    /* The chevron variant: the separator holds an icon, so it centres it and drops the
       text gap. */
    .css-crumb-demo--chevron [data-part='separator'] {
      display: inline-flex;
      align-items: center;
      margin: 0 6px;
    }
    /* The icon's own span; :not([hidden]) leaves the first crumb's copy hidden. */
    .css-crumb-demo--chevron [slot='separator']:not([hidden]) {
      display: inline-flex;
    }
  </style>
`;

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  render: (args) => html`
    ${cssTheme()}
    <div class="css-crumb-demo">
      <empty-tortilla-breadcrumb aria-label="Breadcrumb">
        <empty-tortilla-breadcrumb-item href="#home">Home</empty-tortilla-breadcrumb-item>
        ${renderItem(args)}
        <empty-tortilla-breadcrumb-item current>Widget</empty-tortilla-breadcrumb-item>
      </empty-tortilla-breadcrumb>
    </div>
  `,
  play: inTestRunner(checkCrumbs),
};

// ── Custom separator (icon in the separator slot) ───────────────────────────
// Each crumb brings its own separator through slot="separator" — here a chevron icon in
// place of the default slash. The first crumb's slotted separator is never shown.

export const TailwindChevron: Story = {
  name: 'Tailwind — Chevron separator',
  parameters: { tailwind: true },
  args: { ...twArgs, separatorClass: TW_CHEVRON_SEPARATOR },
  render: (args) => html`
    <empty-tortilla-breadcrumb
      aria-label="Breadcrumb"
      outer-class="py-3"
      list-class="flex flex-wrap items-center text-sm"
    >
      ${twFirst(TW_CHEVRON_SEPARATOR, chevron('inline-flex'))}
      ${renderItem(
        {
          ...args,
          outerClass: args.outerClass ?? TW_ITEM,
          linkClass: args.linkClass ?? TW_LINK,
          separatorClass: args.separatorClass ?? TW_CHEVRON_SEPARATOR,
        },
        chevron('inline-flex'),
      )}
      ${twLast(TW_CHEVRON_SEPARATOR, chevron('inline-flex'))}
    </empty-tortilla-breadcrumb>
  `,
  play: inTestRunner(checkCrumbs),
};

export const CSSChevron: Story = {
  name: 'CSS — Chevron separator',
  parameters: { tailwind: false },
  render: (args) => html`
    ${cssTheme()}
    <div class="css-crumb-demo css-crumb-demo--chevron">
      <empty-tortilla-breadcrumb aria-label="Breadcrumb">
        <empty-tortilla-breadcrumb-item href="#home"
          >Home${chevron()}</empty-tortilla-breadcrumb-item
        >
        ${renderItem(args, chevron())}
        <empty-tortilla-breadcrumb-item current>Widget${chevron()}</empty-tortilla-breadcrumb-item>
      </empty-tortilla-breadcrumb>
    </div>
  `,
  play: inTestRunner(checkCrumbs),
};
