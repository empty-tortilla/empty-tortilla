import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing } from 'lit';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Navigation/Navigation Menu',
  component: 'empty-tortilla-navigation-menu',
  tags: ['autodocs'],
  args: {
    delayDuration: 200,
    ariaLabel: 'Main navigation',
    orientation: 'horizontal',
    skipDelayDuration: 300,
  },
  argTypes: {
    value: { control: 'text' },
    defaultValue: { control: 'text' },
    orientation: { control: 'select', options: ['horizontal', 'vertical'] },
    delayDuration: { control: 'number' },
    skipDelayDuration: { control: 'number' },
    ariaLabel: { control: 'text' },
    outerClass: { control: 'text' },
    listClass: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

// ── Default ────────────────────────────────────────────────────────────────

/**
 * Bare by design: three items with no classes and no stylesheet, so the triggers are plain
 * buttons in a row of list items and an open panel is a plain list of links.
 */
export const Default: Story = {
  args: { ariaLabel: 'Main navigation' },
  render: (args) => html`
    <empty-tortilla-navigation-menu
      .value=${args.value}
      .defaultValue=${args.defaultValue}
      .orientation=${args.orientation}
      .delayDuration=${args.delayDuration}
      .skipDelayDuration=${args.skipDelayDuration}
      .ariaLabel=${args.ariaLabel ?? 'Main navigation'}
      .outerClass=${args.outerClass}
      .listClass=${args.listClass}
    >
      <empty-tortilla-navigation-menu-item value="products">
        <span slot="trigger">Products</span>
        <div slot="content">
          <ul>
            <li><a href="#cameras">Cameras</a></li>
            <li><a href="#lenses">Lenses</a></li>
            <li><a href="#accessories">Accessories</a></li>
          </ul>
        </div>
      </empty-tortilla-navigation-menu-item>
      <empty-tortilla-navigation-menu-item value="docs">
        <span slot="trigger">Documentation</span>
        <div slot="content">
          <ul>
            <li><a href="#getting-started">Getting started</a></li>
            <li><a href="#api">API reference</a></li>
            <li><a href="#components">Components</a></li>
          </ul>
        </div>
      </empty-tortilla-navigation-menu-item>
      <empty-tortilla-navigation-menu-item value="about">
        <span slot="trigger">About</span>
        <div slot="content">
          <ul>
            <li><a href="#team">Team</a></li>
            <li><a href="#blog">Blog</a></li>
          </ul>
        </div>
      </empty-tortilla-navigation-menu-item>
    </empty-tortilla-navigation-menu>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const trigger = canvasElement.querySelector<HTMLButtonElement>('button[data-part="trigger"]')!;
    await userEvent.click(trigger);
    await waitFor(() => {
      expect(canvasElement.querySelector('[data-part="content"]')!.hasAttribute('hidden')).toBe(
        false,
      );
    });
  }),
};

// ── Vertical ───────────────────────────────────────────────────────────────

export const Vertical: Story = {
  parameters: {
    docs: {
      description: {
        story: 'Vertical orientation — arrow keys navigate up/down, ArrowRight enters the submenu.',
      },
    },
  },
  args: { ariaLabel: 'Sidebar navigation', orientation: 'vertical' },
  render: (args) => html`
    <empty-tortilla-navigation-menu
      .value=${args.value}
      .defaultValue=${args.defaultValue}
      .orientation=${args.orientation ?? 'vertical'}
      .delayDuration=${args.delayDuration}
      .skipDelayDuration=${args.skipDelayDuration}
      .ariaLabel=${args.ariaLabel ?? 'Sidebar navigation'}
      .outerClass=${args.outerClass}
      .listClass=${args.listClass}
    >
      <empty-tortilla-navigation-menu-item value="getting-started">
        <span slot="trigger">Getting started</span>
        <div slot="content">
          <ul style="list-style:none;padding:0;margin:0">
            <li><a href="#install">Installation</a></li>
            <li><a href="#quickstart">Quick start</a></li>
          </ul>
        </div>
      </empty-tortilla-navigation-menu-item>
      <empty-tortilla-navigation-menu-item value="components">
        <span slot="trigger">Components</span>
        <div slot="content">
          <ul style="list-style:none;padding:0;margin:0">
            <li><a href="#button">Button</a></li>
            <li><a href="#input">Input</a></li>
            <li><a href="#dialog">Dialog</a></li>
          </ul>
        </div>
      </empty-tortilla-navigation-menu-item>
      <empty-tortilla-navigation-menu-item value="resources">
        <span slot="trigger">Resources</span>
        <div slot="content">
          <ul style="list-style:none;padding:0;margin:0">
            <li><a href="#github">GitHub</a></li>
            <li><a href="#changelog">Changelog</a></li>
          </ul>
        </div>
      </empty-tortilla-navigation-menu-item>
    </empty-tortilla-navigation-menu>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    await waitFor(() => {
      expect(canvasElement.querySelector('[data-orientation="vertical"]')).not.toBeNull();
    });
  }),
};

// ── Vertical (CSS / Tailwind pair) ────────────────────────────────────────
// A docs sidebar: the panels expand inline under their trigger instead of floating, and the
// trigger's chevron turns to point down while its panel is open (it points along the reading
// direction while closed, so it mirrors under RTL). One markup for both: a Lucide chevron in
// the `trigger-icon` slot and the section's links in the `content` slot.

const DOCS_SECTIONS: Array<[string, string, Array<[string, string]>]> = [
  [
    'getting-started',
    'Getting started',
    [
      ['install', 'Installation'],
      ['quickstart', 'Quick start'],
      ['cli', 'CLI usage'],
    ],
  ],
  [
    'components',
    'Components',
    [
      ['button', 'Button'],
      ['input', 'Input'],
      ['dialog', 'Dialog'],
      ['dropdown', 'Dropdown'],
    ],
  ],
  [
    'resources',
    'Resources',
    [
      ['github', 'GitHub'],
      ['changelog', 'Changelog'],
      ['releases', 'Releases'],
    ],
  ],
];

/** The docs sidebar's menu, every prop bound through args; `cls` is the Tailwind look. */
const renderDocsNav = (
  args: Record<string, any>,
  cls: { trigger?: string; icon?: string; content?: string; link?: string } = {},
) => html`
  <empty-tortilla-navigation-menu
    .value=${args.value}
    .defaultValue=${args.defaultValue}
    .orientation=${args.orientation ?? 'vertical'}
    .delayDuration=${args.delayDuration ?? 0}
    .skipDelayDuration=${args.skipDelayDuration}
    .ariaLabel=${args.ariaLabel ?? 'Sidebar navigation'}
    .outerClass=${args.outerClass}
    .listClass=${args.listClass}
  >
    ${DOCS_SECTIONS.map(
      ([value, label, links]) => html`
        <empty-tortilla-navigation-menu-item
          value=${value}
          trigger-class=${cls.trigger ?? ''}
          trigger-icon-class=${cls.icon ?? ''}
          content-class=${cls.content ?? ''}
        >
          <span slot="trigger">${label}</span>
          <empty-tortilla-icon
            slot="trigger-icon"
            icon="lucide:chevron-down"
            .size=${16}
          ></empty-tortilla-icon>
          <div slot="content" class="docs-links">
            ${links.map(
              ([href, text]) => html`<a href="#${href}" class=${cls.link ?? ''}>${text}</a>`,
            )}
          </div>
        </empty-tortilla-navigation-menu-item>
      `,
    )}
  </empty-tortilla-navigation-menu>
`;

const verticalPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const trigger = canvasElement.querySelector<HTMLButtonElement>('button[data-part="trigger"]')!;
  await userEvent.click(trigger);
  await waitFor(() => {
    expect(canvasElement.querySelector('[data-part="content"]')!.hasAttribute('hidden')).toBe(
      false,
    );
  });
  expect(trigger.querySelector('[data-part="trigger-icon"]')).toHaveAttribute('data-state', 'open');
};

export const VerticalStyled: Story = {
  name: 'CSS — Vertical',
  parameters: {
    tailwind: false,
    docs: {
      description: {
        story:
          'Sidebar-style vertical navigation. Content panels expand inline below each trigger. ArrowDown/Up moves between triggers; ArrowRight enters the open panel.',
      },
    },
  },
  args: { ariaLabel: 'Sidebar navigation', orientation: 'vertical', delayDuration: 0 },
  render: (args) => html`
    <div class="nav-vertical-demo">
      <p class="nav-vertical-heading">Documentation</p>
      ${renderDocsNav(args)}
    </div>
    <style>
      .nav-vertical-demo {
        box-sizing: border-box;
        inline-size: 200px;
        max-inline-size: 100%;
        min-block-size: 320px;
        padding: 12px 8px;
        background: var(--demo-subtle);
        border-inline-end: 1px solid var(--demo-line);
        font-family: ui-sans-serif, system-ui, sans-serif;
      }
      .nav-vertical-heading {
        margin-block: 0 8px;
        margin-inline: 8px 0;
        font-size: 12px;
        line-height: 16px;
        font-weight: 600;
        letter-spacing: 0.05em;
        text-transform: uppercase;
        color: var(--demo-fg-subtle);
      }

      /* List */
      .nav-vertical-demo [data-orientation='vertical'] [data-part='list'] {
        display: flex;
        flex-direction: column;
        inline-size: 100%;
      }

      /* Trigger: a 32px row, the label at the start and the chevron at the end. */
      .nav-vertical-demo button[data-part='trigger'] {
        display: flex;
        align-items: center;
        inline-size: 100%;
        box-sizing: border-box;
        margin: 0;
        padding: 6px 8px;
        border: none;
        border-radius: var(--demo-radius);
        background: transparent;
        font: inherit;
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        color: var(--demo-fg);
        cursor: pointer;
        text-align: start;
      }
      .nav-vertical-demo button[data-part='trigger']:hover {
        background: var(--demo-muted);
      }
      /* Heavier while open: the label has the free space, so nothing moves. */
      .nav-vertical-demo button[data-part='trigger'][data-state='open'] {
        font-weight: 600;
      }
      .nav-vertical-demo button[data-part='trigger']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }

      /* Chevron: points along the reading direction while closed, down while open. */
      .nav-vertical-demo [data-part='trigger-icon'] {
        display: flex;
        flex-shrink: 0;
        margin-inline-start: auto;
        color: var(--demo-fg-subtle);
        rotate: -90deg;
      }
      .nav-vertical-demo [data-part='trigger-icon']:dir(rtl) {
        rotate: 90deg;
      }
      .nav-vertical-demo [data-part='trigger-icon'][data-state='open'] {
        rotate: 0deg;
      }
      .nav-vertical-demo [data-part='trigger-icon'] svg {
        display: block;
      }
      @media (prefers-reduced-motion: no-preference) {
        .nav-vertical-demo [data-part='trigger-icon'] {
          transition: rotate 0.15s ease;
        }
      }

      /* Content: expands inline, its links indented under the trigger. */
      .nav-vertical-demo [data-part='content'] {
        display: flex;
        flex-direction: column;
        padding-block: 4px;
        padding-inline: 12px 0;
      }
      .nav-vertical-demo [data-part='content'][hidden] {
        display: none;
      }
      .nav-vertical-demo .docs-links {
        display: contents;
      }
      .nav-vertical-demo [data-part='content'] a {
        display: block;
        padding: 6px 8px;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg-muted);
        text-decoration: none;
        border-radius: var(--demo-radius);
      }
      .nav-vertical-demo [data-part='content'] a:hover {
        color: var(--demo-fg);
        background: var(--demo-muted);
      }
      .nav-vertical-demo [data-part='content'] a:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
    </style>
  `,
  play: inTestRunner(verticalPlay),
};

const twVTrigger =
  'flex w-full cursor-pointer items-center rounded-md border-0 bg-transparent px-2 py-1.5 text-start text-sm font-medium text-fg hover:bg-muted data-[state=open]:font-semibold focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring';
const twVIcon =
  'ms-auto flex shrink-0 text-fg-subtle -rotate-90 rtl:rotate-90 data-[state=open]:rotate-0 motion-safe:transition-[rotate]';
const twVContent = 'flex flex-col py-1 ps-3 [&_.docs-links]:contents';
const twVLink =
  'block rounded-md px-2 py-1.5 text-sm text-fg-muted no-underline hover:bg-muted hover:text-fg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring';

export const TailwindVertical: Story = {
  name: 'Tailwind — Vertical',
  parameters: { tailwind: true },
  args: {
    ariaLabel: 'Sidebar navigation',
    orientation: 'vertical',
    delayDuration: 0,
    listClass: 'flex w-full flex-col',
  },
  render: (args) => html`
    <div
      class="box-border min-h-80 w-[200px] max-w-full border-e border-line bg-subtle px-2 py-3 font-sans"
    >
      <p class="mb-2 ms-2 text-xs font-semibold uppercase tracking-wider text-fg-subtle">
        Documentation
      </p>
      ${renderDocsNav(args, {
        trigger: twVTrigger,
        icon: twVIcon,
        content: twVContent,
        link: twVLink,
      })}
    </div>
  `,
  play: inTestRunner(verticalPlay),
};

// ── With Disabled Item ─────────────────────────────────────────────────────

export const WithDisabled: Story = {
  name: 'With Disabled Item',
  args: { ariaLabel: 'Main navigation' },
  render: (args) => html`
    <empty-tortilla-navigation-menu
      .value=${args.value}
      .defaultValue=${args.defaultValue}
      .orientation=${args.orientation}
      .delayDuration=${args.delayDuration}
      .skipDelayDuration=${args.skipDelayDuration}
      .ariaLabel=${args.ariaLabel ?? 'Main navigation'}
      .outerClass=${args.outerClass}
      .listClass=${args.listClass}
    >
      <empty-tortilla-navigation-menu-item value="products">
        <span slot="trigger">Products</span>
        <div slot="content"><a href="#cameras">Cameras</a></div>
      </empty-tortilla-navigation-menu-item>
      <empty-tortilla-navigation-menu-item value="enterprise" disabled>
        <span slot="trigger">Enterprise</span>
        <div slot="content"><a href="#plans">Plans</a></div>
      </empty-tortilla-navigation-menu-item>
      <empty-tortilla-navigation-menu-item value="docs">
        <span slot="trigger">Docs</span>
        <div slot="content"><a href="#guide">Guide</a></div>
      </empty-tortilla-navigation-menu-item>
    </empty-tortilla-navigation-menu>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    await waitFor(() => {
      const disabled = canvasElement.querySelector<HTMLButtonElement>(
        'button[data-part="trigger"]:disabled',
      );
      expect(disabled).not.toBeNull();
    });
  }),
};

// ── Tailwind — Styled ──────────────────────────────────────────────────────
// The pair is one design: a row of ghost triggers, the open one filled, and the shared popup
// recipe for each panel, its links as menu rows.

// The ring is inset: the next trigger sits 4px away.
const twNavTrigger =
  'inline-flex items-center gap-1 rounded-md px-3 py-2 text-sm font-medium text-fg hover:bg-muted data-[state=open]:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50 motion-safe:transition-colors';
const twNavContent =
  'absolute top-full z-50 mt-1 min-w-44 rounded-lg border border-line bg-surface p-1 shadow-md';
const twNavLink =
  'block rounded-md px-3 py-2 text-sm text-fg no-underline hover:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring motion-safe:transition-colors';

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    ariaLabel: 'Main navigation',
    delayDuration: 150,
    outerClass: 'relative',
    listClass: 'flex flex-wrap items-center gap-1',
  },
  render: (args) => html`
    <empty-tortilla-navigation-menu
      .value=${args.value}
      .defaultValue=${args.defaultValue}
      .orientation=${args.orientation}
      .delayDuration=${args.delayDuration ?? 150}
      .skipDelayDuration=${args.skipDelayDuration}
      .ariaLabel=${args.ariaLabel ?? 'Main navigation'}
      .outerClass=${args.outerClass ?? 'relative'}
      .listClass=${args.listClass ?? 'flex flex-wrap items-center gap-1'}
    >
      <empty-tortilla-navigation-menu-item
        value="products"
        trigger-class=${twNavTrigger}
        content-class=${twNavContent}
      >
        <span slot="trigger">Products</span>
        <ul slot="content" class="m-0 list-none p-0">
          <li><a href="#cameras" class=${twNavLink}>Cameras</a></li>
          <li><a href="#lenses" class=${twNavLink}>Lenses</a></li>
        </ul>
      </empty-tortilla-navigation-menu-item>
      <empty-tortilla-navigation-menu-item
        value="docs"
        trigger-class=${twNavTrigger}
        content-class=${twNavContent}
      >
        <span slot="trigger">Docs</span>
        <ul slot="content" class="m-0 list-none p-0">
          <li><a href="#guide" class=${twNavLink}>Guide</a></li>
          <li><a href="#api" class=${twNavLink}>API</a></li>
        </ul>
      </empty-tortilla-navigation-menu-item>
      <empty-tortilla-navigation-menu-item
        value="about"
        trigger-class=${twNavTrigger}
        content-class=${twNavContent}
      >
        <span slot="trigger">About</span>
        <ul slot="content" class="m-0 list-none p-0">
          <li><a href="#team" class=${twNavLink}>Team</a></li>
        </ul>
      </empty-tortilla-navigation-menu-item>
    </empty-tortilla-navigation-menu>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const trigger = canvasElement.querySelector<HTMLButtonElement>('button[data-part="trigger"]')!;
    await userEvent.click(trigger);
    await waitFor(() => {
      expect(canvasElement.querySelector('[data-part="content"]')!.hasAttribute('hidden')).toBe(
        false,
      );
    });
  }),
};

// ── CSS — Styled ───────────────────────────────────────────────────────────

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  args: { ariaLabel: 'Main navigation', delayDuration: 150 },
  render: (args) => html`
    <div class="nav-css-demo">
      <empty-tortilla-navigation-menu
        .value=${args.value}
        .defaultValue=${args.defaultValue}
        .orientation=${args.orientation}
        .delayDuration=${args.delayDuration ?? 150}
        .skipDelayDuration=${args.skipDelayDuration}
        .ariaLabel=${args.ariaLabel ?? 'Main navigation'}
        .outerClass=${args.outerClass}
        .listClass=${args.listClass}
      >
        <empty-tortilla-navigation-menu-item value="products">
          <span slot="trigger">Products</span>
          <div slot="content">
            <a href="#cameras">Cameras</a>
            <a href="#lenses">Lenses</a>
          </div>
        </empty-tortilla-navigation-menu-item>
        <empty-tortilla-navigation-menu-item value="docs">
          <span slot="trigger">Docs</span>
          <div slot="content">
            <a href="#guide">Guide</a>
            <a href="#api">API</a>
          </div>
        </empty-tortilla-navigation-menu-item>
        <empty-tortilla-navigation-menu-item value="about">
          <span slot="trigger">About</span>
          <div slot="content">
            <a href="#team">Team</a>
          </div>
        </empty-tortilla-navigation-menu-item>
      </empty-tortilla-navigation-menu>
    </div>
    <style>
      .nav-css-demo [data-part='list'] {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 4px;
        margin: 0;
        padding: 0;
        list-style: none;
      }
      .nav-css-demo [data-empty-tortilla-component-name='navigation-menu-item'] {
        position: relative;
      }
      .nav-css-demo button[data-part='trigger'] {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        margin: 0;
        padding: 8px 12px;
        border: none;
        border-radius: var(--demo-radius);
        background: transparent;
        font: inherit;
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        color: var(--demo-fg);
        cursor: pointer;
      }
      .nav-css-demo button[data-part='trigger']:hover,
      .nav-css-demo button[data-part='trigger'][data-state='open'] {
        background: var(--demo-muted);
      }
      /* The ring is inset: the next trigger sits 4px away. */
      .nav-css-demo button[data-part='trigger']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      .nav-css-demo button[data-part='trigger']:disabled {
        background: transparent;
        opacity: 0.5;
        cursor: not-allowed;
      }
      .nav-css-demo [data-part='content'] {
        position: absolute;
        top: calc(100% + 4px);
        inset-inline-start: 0;
        z-index: 50;
        box-sizing: border-box;
        min-inline-size: 176px;
        padding: 4px;
        background: var(--demo-surface);
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        box-shadow: var(--demo-shadow);
      }
      .nav-css-demo [data-part='content'][hidden] {
        display: none;
      }
      .nav-css-demo [data-part='content'] a {
        display: block;
        padding: 8px 12px;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg);
        text-decoration: none;
        border-radius: var(--demo-radius);
      }
      .nav-css-demo [data-part='content'] a:hover {
        background: var(--demo-muted);
      }
      .nav-css-demo [data-part='content'] a:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      @media (prefers-reduced-motion: no-preference) {
        .nav-css-demo button[data-part='trigger'],
        .nav-css-demo [data-part='content'] a {
          transition:
            background-color 0.15s,
            color 0.15s;
        }
      }
    </style>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const trigger = canvasElement.querySelector<HTMLButtonElement>('button[data-part="trigger"]')!;
    await userEvent.click(trigger);
    await waitFor(() => {
      expect(canvasElement.querySelector('[data-part="content"]')!.hasAttribute('hidden')).toBe(
        false,
      );
    });
  }),
};

// ── Mega Menu ──────────────────────────────────────────────────────────────
// Rich content in a panel: a grid of described links under Products, plain link lists under the
// other two. One markup for the pair: a Lucide chevron in each expandable trigger's
// `trigger-icon` slot (it turns while the panel is open), and the last panel opening towards the
// start so it stays on a narrow screen.

const MEGA_PRODUCTS: Array<[string, string, string]> = [
  ['cameras', 'Cameras', 'Mirrorless & DSLR'],
  ['lenses', 'Lenses', 'Prime & zoom'],
  ['accessories', 'Accessories', 'Bags, straps, filters'],
  ['software', 'Software', 'Editing & tethering'],
];

const MEGA_LINKS: Record<string, Array<[string, string]>> = {
  docs: [
    ['getting-started', 'Getting started'],
    ['api', 'API reference'],
    ['examples', 'Examples'],
  ],
  about: [
    ['company', 'Company'],
    ['blog', 'Blog'],
    ['careers', 'Careers'],
  ],
};

const MEGA_CHEVRON = html`<empty-tortilla-icon
  slot="trigger-icon"
  icon="lucide:chevron-down"
  .size=${16}
></empty-tortilla-icon>`;

/** The mega menu, every prop bound through args; `cls` is the Tailwind look. */
const renderMega = (
  args: Record<string, any>,
  cls: {
    trigger?: string;
    icon?: string;
    wide?: string;
    content?: string;
    end?: string;
    grid?: string;
    card?: string;
    title?: string;
    blurb?: string;
    link?: string;
  } = {},
) => html`
  <empty-tortilla-navigation-menu
    .value=${args.value}
    .defaultValue=${args.defaultValue}
    .orientation=${args.orientation}
    .delayDuration=${args.delayDuration ?? 150}
    .skipDelayDuration=${args.skipDelayDuration}
    .ariaLabel=${args.ariaLabel ?? 'Main navigation'}
    .outerClass=${args.outerClass}
    .listClass=${args.listClass}
  >
    <empty-tortilla-navigation-menu-item
      value="products"
      trigger-class=${cls.trigger ?? ''}
      trigger-icon-class=${cls.icon ?? ''}
      content-class=${cls.wide ?? 'wide'}
    >
      <span slot="trigger">Products</span>
      ${MEGA_CHEVRON}
      <div slot="content" class=${cls.grid ?? 'cards'}>
        ${MEGA_PRODUCTS.map(
          ([href, title, blurb]) => html`
            <a href="#${href}" class=${cls.card ?? 'card'}>
              <strong class=${cls.title ?? 'title'}>${title}</strong>
              <span class=${cls.blurb ?? 'blurb'}>${blurb}</span>
            </a>
          `,
        )}
      </div>
    </empty-tortilla-navigation-menu-item>
    ${(['docs', 'about'] as const).map(
      (value) => html`
        <empty-tortilla-navigation-menu-item
          value=${value}
          trigger-class=${cls.trigger ?? ''}
          trigger-icon-class=${cls.icon ?? ''}
          content-class=${value === 'about' ? (cls.end ?? 'opens-start') : (cls.content ?? '')}
        >
          <span slot="trigger">${value === 'docs' ? 'Documentation' : 'About'}</span>
          ${MEGA_CHEVRON}
          <div slot="content">
            ${MEGA_LINKS[value].map(
              ([href, text]) => html`<a href="#${href}" class=${cls.link ?? 'link'}>${text}</a>`,
            )}
          </div>
        </empty-tortilla-navigation-menu-item>
      `,
    )}
  </empty-tortilla-navigation-menu>
`;

const megaPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const trigger = canvasElement.querySelector<HTMLButtonElement>('button[data-part="trigger"]')!;
  await userEvent.click(trigger);
  await waitFor(() => {
    expect(canvasElement.querySelector('[data-part="content"]')!.hasAttribute('hidden')).toBe(
      false,
    );
  });
};

export const MegaMenu: Story = {
  name: 'CSS — Mega menu',
  parameters: {
    tailwind: false,
    docs: {
      description: {
        story:
          'Rich content in the submenu panel — links, descriptions, and grouped sections. The content slot accepts any HTML.',
      },
    },
  },
  args: { ariaLabel: 'Main navigation', delayDuration: 150 },
  render: (args) => html`
    <div class="nav-mega-demo">${renderMega(args)}</div>
    <style>
      .nav-mega-demo {
        font-family: ui-sans-serif, system-ui, sans-serif;
      }
      .nav-mega-demo [data-part='list'] {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 4px;
      }
      .nav-mega-demo [data-empty-tortilla-component-name='navigation-menu-item'] {
        position: relative;
      }
      .nav-mega-demo button[data-part='trigger'] {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        margin: 0;
        padding: 8px 12px;
        border: none;
        border-radius: var(--demo-radius);
        background: transparent;
        font: inherit;
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        color: var(--demo-fg);
        cursor: pointer;
      }
      .nav-mega-demo button[data-part='trigger']:hover,
      .nav-mega-demo button[data-part='trigger'][data-state='open'] {
        background: var(--demo-muted);
      }
      /* The ring is inset: the next trigger sits 4px away. */
      .nav-mega-demo button[data-part='trigger']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      .nav-mega-demo [data-part='trigger-icon'] {
        display: flex;
        color: var(--demo-fg-subtle);
      }
      .nav-mega-demo [data-part='trigger-icon'] svg {
        display: block;
      }
      .nav-mega-demo [data-part='trigger-icon'][data-state='open'] {
        rotate: 180deg;
      }
      @media (prefers-reduced-motion: no-preference) {
        .nav-mega-demo [data-part='trigger-icon'] {
          transition: rotate 0.15s;
        }
      }
      .nav-mega-demo [data-part='content'] {
        position: absolute;
        top: calc(100% + 4px);
        inset-inline-start: 0;
        z-index: 50;
        box-sizing: border-box;
        min-inline-size: 240px;
        padding: 8px;
        background: var(--demo-surface);
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        box-shadow: var(--demo-shadow);
      }
      .nav-mega-demo [data-part='content'][hidden] {
        display: none;
      }
      /* The products grid gets room for its two columns, within a narrow screen. */
      .nav-mega-demo [data-part='content'].wide {
        inline-size: 416px;
        max-inline-size: calc(100vw - 32px);
      }
      /* The last panel opens towards the start, so it stays on a narrow screen. */
      .nav-mega-demo [data-part='content'].opens-start {
        inset-inline: auto 0;
      }
      .nav-mega-demo .cards {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 4px;
      }
      .nav-mega-demo .card {
        display: flex;
        flex-direction: column;
        gap: 4px;
        padding: 12px;
        border-radius: var(--demo-radius);
        text-decoration: none;
      }
      .nav-mega-demo .card:hover {
        background: var(--demo-muted);
      }
      .nav-mega-demo .card:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      .nav-mega-demo .title {
        font-size: 14px;
        line-height: 20px;
        font-weight: 600;
        color: var(--demo-fg);
      }
      .nav-mega-demo .blurb {
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .nav-mega-demo .link {
        display: block;
        padding: 8px 12px;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg);
        text-decoration: none;
        border-radius: var(--demo-radius);
      }
      .nav-mega-demo .link:hover {
        background: var(--demo-muted);
      }
      .nav-mega-demo .link:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
    </style>
  `,
  play: inTestRunner(megaPlay),
};

// The ring is inset: the next trigger sits 4px away.
const twMegaTrigger =
  'inline-flex items-center gap-1 rounded-md px-3 py-2 text-sm font-medium text-fg hover:bg-muted data-[state=open]:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring';
const twMegaIcon =
  'flex text-fg-subtle data-[state=open]:rotate-180 motion-safe:transition-[rotate]';
const twMegaPanel =
  'absolute top-[calc(100%+4px)] z-50 box-border min-w-60 rounded-lg border border-line bg-surface p-2 shadow-md';
const twMegaFocus =
  'focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring';

export const TailwindMegaMenu: Story = {
  name: 'Tailwind — Mega menu',
  parameters: { tailwind: true },
  args: {
    ariaLabel: 'Main navigation',
    delayDuration: 150,
    listClass:
      'flex flex-wrap items-center gap-1 font-sans [&_[data-empty-tortilla-component-name=navigation-menu-item]]:relative',
  },
  render: (args) =>
    renderMega(args, {
      trigger: twMegaTrigger,
      icon: twMegaIcon,
      wide: `${twMegaPanel} start-0 w-[416px] max-w-[calc(100vw-32px)]`,
      content: `${twMegaPanel} start-0`,
      end: `${twMegaPanel} end-0`,
      grid: 'grid grid-cols-2 gap-1',
      card: `flex flex-col gap-1 rounded-md p-3 no-underline hover:bg-muted ${twMegaFocus}`,
      title: 'text-sm font-semibold text-fg',
      blurb: 'text-xs text-fg-subtle',
      link: `block rounded-md px-3 py-2 text-sm text-fg no-underline hover:bg-muted ${twMegaFocus}`,
    }),
  play: inTestRunner(megaPlay),
};

// ── Bottom nav: navigation-menu pinned to the bottom ───────────────────────
// Not a component of its own: a mobile bottom bar is this menu's landmark and list with
// plain link items — destinations, so links with `aria-current="page"`, not tabs (a tablist
// promises in-page panels). The page owns which link is current and moves it on click.

const DESTINATIONS = [
  ['home', 'Home', 'lucide:house'],
  ['search', 'Search', 'lucide:search'],
  ['inbox', 'Inbox', 'lucide:bell'],
  ['me', 'Me', 'lucide:user'],
] as const;

/** What each destination shows: the page's content follows the current link. */
const PAGES: Record<string, [string, string]> = {
  home: ['Home', 'Your day at a glance: two meetings, one deploy, nothing on fire.'],
  search: ['Search', 'Find a message, a person or a file.'],
  inbox: ['Inbox', 'Priya accepted the review. Deploy bot says staging is green.'],
  me: ['Me', 'Priya Raman · Settings, appearance, sign out.'],
};

const showPage = (screen: Element | null, value: string) => {
  const page = screen?.querySelector('[data-page]');
  if (!page) return;
  const [heading, text] = PAGES[value] ?? [value, ''];
  page.querySelector('h2')!.textContent = heading;
  page.querySelector('p')!.textContent = text;
};

const setCurrent = (e: Event) => {
  e.preventDefault();
  const link = e.currentTarget as HTMLElement;
  link
    .closest('empty-tortilla-navigation-menu')
    ?.querySelectorAll('a[aria-current]')
    .forEach((a) => a.removeAttribute('aria-current'));
  link.setAttribute('aria-current', 'page');
  showPage(link.closest('[data-screen]'), link.getAttribute('href')!.slice(1));
};

const PAGE = (heading = '', text = '') => html`
  <div data-page>
    <h2 class=${heading}>${PAGES.home[0]}</h2>
    <p class=${text}>${PAGES.home[1]}</p>
  </div>
`;

const renderBottomNav = (args: Record<string, any>, link = '', icon = '') => html`
  <empty-tortilla-navigation-menu
    .value=${args.value}
    .defaultValue=${args.defaultValue}
    .orientation=${args.orientation ?? 'horizontal'}
    .delayDuration=${args.delayDuration}
    .skipDelayDuration=${args.skipDelayDuration}
    .ariaLabel=${args.ariaLabel ?? 'Primary'}
    .outerClass=${args.outerClass}
    .listClass=${args.listClass}
  >
    ${DESTINATIONS.map(
      ([value, text, glyph], i) => html`
        <empty-tortilla-navigation-menu-item value=${value}>
          <a
            slot="trigger"
            href=${'#' + value}
            class=${link}
            aria-current=${i === 0 ? 'page' : nothing}
            @click=${setCurrent}
          >
            <empty-tortilla-icon icon=${glyph} .size=${20} class=${icon}></empty-tortilla-icon>
            <span>${text}</span>
          </a>
        </empty-tortilla-navigation-menu-item>
      `,
    )}
  </empty-tortilla-navigation-menu>
`;

const bottomNavPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const nav = canvas.getByRole('navigation', { name: 'Primary' });
  const links = within(nav).getAllByRole('link');
  expect(links).toHaveLength(4);
  expect(links[0]).toHaveAttribute('aria-current', 'page');
  expect(canvas.getByRole('heading', { level: 2 })).toHaveTextContent('Home');
  await userEvent.click(within(nav).getByRole('link', { name: /Inbox/ }));
  expect(within(nav).getByRole('link', { name: /Inbox/ })).toHaveAttribute('aria-current', 'page');
  expect(links[0]).not.toHaveAttribute('aria-current');
  // The page shows the destination.
  expect(canvas.getByRole('heading', { level: 2 })).toHaveTextContent('Inbox');
  expect(canvas.getByText(/Priya accepted the review/)).toBeVisible();
  // Bottom of its screen, one link per destination across the width.
  const bar = nav.getBoundingClientRect();
  const screen = canvasElement.querySelector('[data-screen]')!.getBoundingClientRect();
  expect(Math.abs(bar.bottom - screen.bottom)).toBeLessThan(2);
};

export const TailwindBottomNav: Story = {
  name: 'Tailwind — Bottom nav',
  parameters: { tailwind: true },
  args: {
    ariaLabel: 'Primary',
    outerClass: 'absolute inset-x-0 bottom-0 border-t border-line bg-surface',
    listClass: 'grid grid-cols-4',
  },
  render: (args) => html`
    <div
      data-screen
      class="relative h-[28rem] w-80 max-w-full overflow-hidden rounded-3xl border border-line-strong bg-subtle font-sans"
    >
      <div class="p-4">
        ${PAGE('m-0 text-lg font-semibold text-fg', 'mt-2 text-sm text-fg-muted')}
      </div>
      ${renderBottomNav(
        args,
        'relative flex flex-col items-center gap-1 py-2 text-xs font-medium text-fg-muted no-underline hover:text-fg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring aria-[current=page]:font-semibold aria-[current=page]:text-accent-fg aria-[current=page]:before:absolute aria-[current=page]:before:inset-x-6 aria-[current=page]:before:top-0 aria-[current=page]:before:h-0.5 aria-[current=page]:before:rounded-full aria-[current=page]:before:bg-accent',
        'block',
      )}
    </div>
  `,
  play: inTestRunner(async (ctx) => {
    await bottomNavPlay(ctx);
    expect(within(ctx.canvasElement).getByRole('navigation').className).toContain('bottom-0');
  }),
};

export const CSSBottomNav: Story = {
  name: 'CSS — Bottom nav',
  // No Tailwind at all: these rules are the whole design, ready to paste into your own
  // stylesheet.
  parameters: { tailwind: false },
  args: { ariaLabel: 'Primary', outerClass: 'bottom-nav', listClass: 'bottom-nav-list' },
  render: (args) => html`
    <style>
      .phone {
        position: relative;
        box-sizing: border-box;
        width: 320px;
        max-width: 100%;
        height: 448px;
        overflow: hidden;
        border: 1px solid var(--demo-line-strong);
        border-radius: 24px;
        background: var(--demo-subtle);
        font-family: ui-sans-serif, system-ui, sans-serif;
      }
      .phone .page {
        padding: 16px;
      }
      .phone .page h2 {
        margin: 0;
        font-size: 18px;
        line-height: 28px;
        font-weight: 600;
        color: var(--demo-fg);
      }
      .phone .page p {
        margin: 8px 0 0;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg-muted);
      }
      .bottom-nav {
        position: absolute;
        inset-inline: 0;
        bottom: 0;
        border-top: 1px solid var(--demo-line);
        background: var(--demo-surface);
      }
      .bottom-nav-list {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
      }
      .bottom-nav a {
        position: relative;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 4px;
        padding: 8px 0;
        font-size: 12px;
        line-height: 16px;
        font-weight: 500;
        color: var(--demo-fg-muted);
        text-decoration: none;
      }
      .bottom-nav a:hover {
        color: var(--demo-fg);
      }
      .bottom-nav a:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      .bottom-nav a[aria-current='page'] {
        font-weight: 600;
        color: var(--demo-accent-fg);
      }
      /* The current destination is marked by a bar too, not by its colour alone. */
      .bottom-nav a[aria-current='page']::before {
        content: '';
        position: absolute;
        inset-inline: 24px;
        top: 0;
        height: 2px;
        border-radius: 9999px;
        background: var(--demo-accent);
      }
      .bottom-nav empty-tortilla-icon,
      .bottom-nav empty-tortilla-icon svg {
        display: block;
      }
    </style>
    <div data-screen class="phone">
      <div class="page">${PAGE()}</div>
      ${renderBottomNav(args)}
    </div>
  `,
  play: inTestRunner(async (ctx) => {
    await bottomNavPlay(ctx);
    // The current link takes the theme's accent text colour, whichever theme is on.
    const probe = document.createElement('span');
    probe.style.color = 'var(--demo-accent-fg)';
    ctx.canvasElement.append(probe);
    const accentFg = getComputedStyle(probe).color;
    probe.remove();
    expect(
      getComputedStyle(within(ctx.canvasElement).getByRole('link', { name: /Inbox/ })).color,
    ).toBe(accentFg);
  }),
};

// ── Current section ────────────────────────────────────────────────────────
// "Lenses" is the current page (`aria-current="page"` on its link), so the Products trigger is
// marked `aria-current="true"` and its item `data-current="true"` while the panel is closed —
// the reader and the eye both learn which section they are in (DSFR). Clicking a link moves
// `aria-current`; the triggers follow.

const SECTIONS: Array<[string, string, string[]]> = [
  ['products', 'Products', ['Cameras', 'Lenses']],
  ['docs', 'Docs', ['Guide', 'API']],
  ['about', 'About', ['Team']],
];

const moveCurrent = (e: Event) => {
  const link = (e.target as HTMLElement).closest('a');
  if (!link) return;
  e.preventDefault();
  link
    .closest('empty-tortilla-navigation-menu')
    ?.querySelectorAll('a[aria-current]')
    .forEach((a) => a.removeAttribute('aria-current'));
  link.setAttribute('aria-current', 'page');
};

const renderCurrentSection = (args: Record<string, any>, cls: Record<string, string> = {}) => html`
  <empty-tortilla-navigation-menu
    .value=${args.value}
    .defaultValue=${args.defaultValue}
    .orientation=${args.orientation ?? 'horizontal'}
    .delayDuration=${args.delayDuration ?? 200}
    .skipDelayDuration=${args.skipDelayDuration ?? 300}
    .ariaLabel=${args.ariaLabel ?? 'Main navigation'}
    .outerClass=${args.outerClass}
    .listClass=${args.listClass}
    @click=${moveCurrent}
  >
    ${SECTIONS.map(
      ([value, label, links]) => html`
        <empty-tortilla-navigation-menu-item
          value=${value}
          .triggerClass=${cls.trigger}
          .contentClass=${cls.content}
        >
          <span slot="trigger">${label}</span>
          <ul slot="content" class=${cls.list ?? nothing}>
            ${links.map(
              (l) =>
                html`<li>
                  <a
                    href="#${l.toLowerCase()}"
                    class=${cls.link ?? nothing}
                    aria-current=${l === 'Lenses' ? 'page' : nothing}
                    >${l}</a
                  >
                </li>`,
            )}
          </ul>
        </empty-tortilla-navigation-menu-item>
      `,
    )}
  </empty-tortilla-navigation-menu>
`;

const playCurrentSection = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const products = canvas.getByRole('button', { name: 'Products' });
  await waitFor(() => expect(products).toHaveAttribute('aria-current', 'true'));
  expect(canvas.getByRole('button', { name: 'Docs' })).not.toHaveAttribute('aria-current');
};

export const TailwindCurrentSection: Story = {
  name: 'Tailwind — Current section',
  parameters: { tailwind: true },
  args: {
    outerClass: 'relative',
    listClass: 'flex flex-wrap items-center gap-1 list-none m-0 p-0',
  },
  render: (args) =>
    renderCurrentSection(args, {
      trigger:
        'relative rounded-md px-3 py-2 text-sm font-medium text-fg hover:bg-muted data-[state=open]:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring aria-[current=true]:text-accent-fg aria-[current=true]:after:absolute aria-[current=true]:after:inset-x-3 aria-[current=true]:after:bottom-0 aria-[current=true]:after:h-0.5 aria-[current=true]:after:bg-accent',
      content:
        'absolute top-full z-50 mt-1 min-w-44 rounded-lg border border-line bg-surface p-1 shadow-md',
      list: 'list-none m-0 p-0',
      link: 'block rounded-md px-3 py-2 text-sm text-fg no-underline hover:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring aria-[current=page]:font-semibold aria-[current=page]:text-accent-fg',
    }),
  play: inTestRunner(playCurrentSection),
};

export const CSSCurrentSection: Story = {
  name: 'CSS — Current section',
  parameters: { tailwind: false },
  args: { outerClass: 'nav-current' },
  render: (args) => html`
    <style>
      .nav-current {
        font-family: ui-sans-serif, system-ui, sans-serif;
      }
      .nav-current [data-part='list'] {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 4px;
        list-style: none;
        margin: 0;
        padding: 0;
      }
      .nav-current [data-empty-tortilla-component-name='navigation-menu-item'] {
        position: relative;
      }
      .nav-current button[data-part='trigger'] {
        position: relative;
        margin: 0;
        padding: 8px 12px;
        border: none;
        border-radius: var(--demo-radius);
        background: transparent;
        font: inherit;
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        color: var(--demo-fg);
        cursor: pointer;
      }
      .nav-current button[data-part='trigger']:hover,
      .nav-current button[data-part='trigger'][data-state='open'] {
        background: var(--demo-muted);
      }
      /* The ring is inset: the next trigger sits 4px away. */
      .nav-current button[data-part='trigger']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      /* The section of the current page: accent text and an underline bar. */
      .nav-current button[data-part='trigger'][aria-current='true'] {
        color: var(--demo-accent-fg);
      }
      .nav-current button[data-part='trigger'][aria-current='true']::after {
        content: '';
        position: absolute;
        inset-inline: 12px;
        bottom: 0;
        height: 2px;
        background: var(--demo-accent);
      }
      .nav-current [data-part='content'] {
        position: absolute;
        top: calc(100% + 4px);
        inset-inline-start: 0;
        z-index: 50;
        box-sizing: border-box;
        min-inline-size: 176px;
        padding: 4px;
        background: var(--demo-surface);
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        box-shadow: var(--demo-shadow);
      }
      .nav-current [data-part='content'][hidden] {
        display: none;
      }
      .nav-current [data-part='content'] ul {
        list-style: none;
        margin: 0;
        padding: 0;
      }
      .nav-current [data-part='content'] a {
        display: block;
        padding: 8px 12px;
        border-radius: var(--demo-radius);
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg);
        text-decoration: none;
      }
      .nav-current [data-part='content'] a:hover {
        background: var(--demo-muted);
      }
      .nav-current [data-part='content'] a:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      .nav-current [data-part='content'] a[aria-current='page'] {
        font-weight: 600;
        color: var(--demo-accent-fg);
      }
    </style>
    ${renderCurrentSection(args)}
  `,
  play: inTestRunner(playCurrentSection),
};
