import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

// The item on its own panel: the first of two navigation-menu items is bound to args, the
// second is fixed context. Styled pairs live in the navigation menu's own stories.
const meta: Meta = {
  title: 'Navigation/Navigation Menu Item',
  component: 'empty-tortilla-navigation-menu-item',
  tags: ['autodocs'],
  args: {
    value: 'products',
  },
  argTypes: {
    value: { control: 'text' },
    disabled: { control: 'boolean' },
    open: { control: 'boolean' },
    triggerClass: { control: 'text' },
    triggerIconClass: { control: 'text' },
    contentClass: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

/**
 * Bare by design: two items in a menu with no classes and no stylesheet, so each trigger is a
 * plain button and the open panel a plain list of links under it.
 */
export const Default: Story = {
  render: (args) => html`
    <empty-tortilla-navigation-menu aria-label="Main navigation">
      <empty-tortilla-navigation-menu-item
        .value=${args.value}
        .disabled=${args.disabled}
        ?open=${args.open}
        .triggerClass=${args.triggerClass}
        .triggerIconClass=${args.triggerIconClass}
        .contentClass=${args.contentClass}
      >
        <span slot="trigger">Products</span>
        <div slot="content">
          <ul>
            <li><a href="#cameras">Cameras</a></li>
            <li><a href="#lenses">Lenses</a></li>
          </ul>
        </div>
      </empty-tortilla-navigation-menu-item>
      <empty-tortilla-navigation-menu-item value="docs">
        <span slot="trigger">Documentation</span>
        <div slot="content">
          <ul>
            <li><a href="#api">API reference</a></li>
          </ul>
        </div>
      </empty-tortilla-navigation-menu-item>
    </empty-tortilla-navigation-menu>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Products')).toBeInTheDocument();
    expect(canvas.getByText('Documentation')).toBeInTheDocument();
  }),
};

// ── Styled: Tailwind / CSS pair ────────────────────────────────────────────
// The item's own parts in the look of the navigation menu's styled pair: a ghost trigger with
// a chevron in the `trigger-icon` slot that turns while open, and the popup recipe for the
// panel. Both kinds of item side by side: two expandable items (a `content` slot) and a plain
// link item (no `content`, so no button and no panel). The first item is bound to args.

const PANEL_LINKS = (links: Array<[string, string]>, cls = '') => html`
  <ul slot="content" class="nav-item-links">
    ${links.map(([href, text]) => html`<li><a href="#${href}" class=${cls}>${text}</a></li>`)}
  </ul>
`;

const CHEVRON = html`<empty-tortilla-icon
  slot="trigger-icon"
  icon="lucide:chevron-down"
  .size=${16}
></empty-tortilla-icon>`;

/** The menu with its first item bound to args; the rest are fixed context. */
const renderStyled = (
  args: Record<string, any>,
  cls: {
    menu?: string;
    list?: string;
    trigger?: string;
    icon?: string;
    content?: string;
    link?: string;
    plain?: string;
  } = {},
) => html`
  <empty-tortilla-navigation-menu
    aria-label="Main navigation"
    outer-class=${cls.menu ?? ''}
    list-class=${cls.list ?? ''}
  >
    <empty-tortilla-navigation-menu-item
      .value=${args.value}
      .disabled=${args.disabled}
      ?open=${args.open}
      .triggerClass=${args.triggerClass}
      .triggerIconClass=${args.triggerIconClass}
      .contentClass=${args.contentClass}
    >
      <span slot="trigger">Products</span>
      ${CHEVRON}
      ${PANEL_LINKS(
        [
          ['cameras', 'Cameras'],
          ['lenses', 'Lenses'],
          ['accessories', 'Accessories'],
        ],
        cls.link,
      )}
    </empty-tortilla-navigation-menu-item>
    <empty-tortilla-navigation-menu-item
      value="docs"
      trigger-class=${cls.trigger ?? ''}
      trigger-icon-class=${cls.icon ?? ''}
      content-class=${cls.content ?? ''}
    >
      <span slot="trigger">Docs</span>
      ${CHEVRON}
      ${PANEL_LINKS(
        [
          ['guide', 'Guide'],
          ['api', 'API reference'],
        ],
        cls.link,
      )}
    </empty-tortilla-navigation-menu-item>
    <empty-tortilla-navigation-menu-item value="pricing">
      <a slot="trigger" href="#pricing" class=${cls.plain ?? 'plain-link'}>Pricing</a>
    </empty-tortilla-navigation-menu-item>
  </empty-tortilla-navigation-menu>
`;

const styledPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const products = canvas.getByRole('button', { name: 'Products' });
  await userEvent.click(products);
  await waitFor(() => expect(products).toHaveAttribute('aria-expanded', 'true'));
  expect(products.querySelector('[data-part="trigger-icon"]')).toHaveAttribute(
    'data-state',
    'open',
  );
  // The plain item is a link, not a disclosure.
  expect(canvas.getByRole('link', { name: 'Pricing' })).not.toHaveAttribute('aria-expanded');
};

// The ring is inset: the next trigger sits 4px away.
const TW_TRIGGER =
  'inline-flex items-center gap-1 rounded-md px-3 py-2 text-sm font-medium text-fg hover:bg-muted data-[state=open]:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50 motion-safe:transition-colors';
const TW_ICON =
  'inline-flex leading-none text-fg-subtle [&>*]:flex data-[state=open]:rotate-180 motion-safe:transition-transform';
const TW_CONTENT =
  'absolute start-0 top-full z-50 mt-1 min-w-44 rounded-lg border border-line bg-surface p-1 shadow-md [&_ul]:m-0 [&_ul]:list-none [&_ul]:p-0';
const TW_LINK =
  'block rounded-md px-3 py-2 text-sm text-fg no-underline hover:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring motion-safe:transition-colors';

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    value: 'products',
    triggerClass: TW_TRIGGER,
    triggerIconClass: TW_ICON,
    contentClass: TW_CONTENT,
  },
  render: (args) =>
    renderStyled(args, {
      menu: 'relative font-sans',
      list: 'flex flex-wrap items-center gap-1',
      trigger: TW_TRIGGER,
      icon: TW_ICON,
      content: TW_CONTENT,
      link: TW_LINK,
      plain:
        'inline-block rounded-md px-3 py-2 text-sm font-medium text-fg no-underline hover:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring motion-safe:transition-colors',
    }),
  play: inTestRunner(styledPlay),
};

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  args: { value: 'products' },
  render: (args) => html`
    <style>
      .nav-item-css {
        position: relative;
        font-family: ui-sans-serif, system-ui, sans-serif;
      }
      .nav-item-css [data-part='list'] {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 4px;
      }
      .nav-item-css button[data-part='trigger'],
      .nav-item-css .plain-link {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        margin: 0;
        padding: 8px 12px;
        border: none;
        border-radius: var(--demo-radius);
        background: transparent;
        color: var(--demo-fg);
        font: inherit;
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        text-decoration: none;
        cursor: pointer;
      }
      .nav-item-css button[data-part='trigger']:hover,
      .nav-item-css button[data-part='trigger'][data-state='open'],
      .nav-item-css .plain-link:hover {
        background: var(--demo-muted);
      }
      /* The ring is inset: the next trigger sits 4px away. */
      .nav-item-css button[data-part='trigger']:focus-visible,
      .nav-item-css .plain-link:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      .nav-item-css button[data-part='trigger']:disabled {
        background: transparent;
        opacity: 0.5;
        cursor: not-allowed;
      }
      .nav-item-css [data-part='trigger-icon'] {
        display: inline-flex;
        color: var(--demo-fg-subtle);
        line-height: 1;
      }
      .nav-item-css [data-part='trigger-icon'] > * {
        display: flex;
      }
      .nav-item-css [data-part='trigger-icon'][data-state='open'] {
        rotate: 180deg;
      }
      .nav-item-css [data-part='content'] {
        position: absolute;
        top: 100%;
        inset-inline-start: 0;
        z-index: 50;
        box-sizing: border-box;
        min-inline-size: 176px;
        margin-top: 4px;
        padding: 4px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow);
      }
      .nav-item-css [data-part='content'][hidden] {
        display: none;
      }
      .nav-item-css .nav-item-links {
        margin: 0;
        padding: 0;
        list-style: none;
      }
      .nav-item-css .nav-item-links a {
        display: block;
        padding: 8px 12px;
        border-radius: var(--demo-radius);
        color: var(--demo-fg);
        font-size: 14px;
        line-height: 20px;
        text-decoration: none;
      }
      .nav-item-css .nav-item-links a:hover {
        background: var(--demo-muted);
      }
      .nav-item-css .nav-item-links a:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      @media (prefers-reduced-motion: no-preference) {
        .nav-item-css button[data-part='trigger'],
        .nav-item-css .plain-link,
        .nav-item-css .nav-item-links a {
          transition: background-color 0.15s;
        }
        .nav-item-css [data-part='trigger-icon'] {
          transition: rotate 0.15s;
        }
      }
    </style>
    ${renderStyled(args, { menu: 'nav-item-css' })}
  `,
  play: inTestRunner(styledPlay),
};
