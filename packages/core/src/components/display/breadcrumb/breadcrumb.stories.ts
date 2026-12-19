import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Display/Breadcrumb',
  component: 'empty-tortilla-breadcrumb',
  tags: ['autodocs'],
  args: {
    overflowLabel: 'Show more breadcrumbs',
    overflowMenuLabel: 'More breadcrumbs',
    overflowText: '...',
  },
  argTypes: {
    ariaLabel: { control: 'text' },
    maxVisible: { control: 'number' },
    outerClass: { control: 'text' },
    listClass: { control: 'text' },
    overflowItemClass: { control: 'text' },
    overflowClass: { control: 'text' },
    overflowTriggerClass: { control: 'text' },
    overflowPanelClass: { control: 'text' },
    overflowMenuClass: { control: 'text' },
    overflowMenuItemClass: { control: 'text' },
    overflowText: { control: 'text' },
    overflowLabel: { control: 'text' },
    overflowMenuLabel: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

// ── Default ────────────────────────────────────────────────────────────────

/**
 * Bare by design: the trail as plain links and text, with the separators the component
 * writes between them.
 */
export const Default: Story = {
  args: { ariaLabel: 'Breadcrumb' },
  render: (args) => html`
    <empty-tortilla-breadcrumb
      .ariaLabel=${args.ariaLabel}
      .maxVisible=${args.maxVisible}
      .outerClass=${args.outerClass}
      .listClass=${args.listClass}
      .overflowItemClass=${args.overflowItemClass}
      .overflowClass=${args.overflowClass}
      .overflowTriggerClass=${args.overflowTriggerClass}
      .overflowPanelClass=${args.overflowPanelClass}
      .overflowMenuClass=${args.overflowMenuClass}
      .overflowMenuItemClass=${args.overflowMenuItemClass}
      .overflowText=${args.overflowText ?? '...'}
      .overflowLabel=${args.overflowLabel ?? 'Show more breadcrumbs'}
      .overflowMenuLabel=${args.overflowMenuLabel ?? 'More breadcrumbs'}
    >
      <empty-tortilla-breadcrumb-item href="#home">Home</empty-tortilla-breadcrumb-item>
      <empty-tortilla-breadcrumb-item href="#products">Products</empty-tortilla-breadcrumb-item>
      <empty-tortilla-breadcrumb-item current>Widget</empty-tortilla-breadcrumb-item>
    </empty-tortilla-breadcrumb>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Home')).toBeInTheDocument();
    expect(canvas.getByText('Products')).toBeInTheDocument();
    expect(canvas.getByText('Widget')).toBeInTheDocument();
  }),
};

// ── Custom Separator ────────────────────────────────────────────────────────

export const CustomSeparator: Story = {
  render: (args) => html`
    <empty-tortilla-breadcrumb
      .ariaLabel=${args.ariaLabel}
      .maxVisible=${args.maxVisible}
      .outerClass=${args.outerClass}
      .listClass=${args.listClass}
      .overflowItemClass=${args.overflowItemClass}
      .overflowClass=${args.overflowClass}
      .overflowTriggerClass=${args.overflowTriggerClass}
      .overflowPanelClass=${args.overflowPanelClass}
      .overflowMenuClass=${args.overflowMenuClass}
      .overflowMenuItemClass=${args.overflowMenuItemClass}
      .overflowText=${args.overflowText ?? '...'}
      .overflowLabel=${args.overflowLabel ?? 'Show more breadcrumbs'}
      .overflowMenuLabel=${args.overflowMenuLabel ?? 'More breadcrumbs'}
    >
      <empty-tortilla-breadcrumb-item href="#home">
        Home
        <span slot="separator"> &gt; </span>
      </empty-tortilla-breadcrumb-item>
      <empty-tortilla-breadcrumb-item href="#products">
        Products
        <span slot="separator"> &gt; </span>
      </empty-tortilla-breadcrumb-item>
      <empty-tortilla-breadcrumb-item current>
        Widget
        <span slot="separator"> &gt; </span>
      </empty-tortilla-breadcrumb-item>
    </empty-tortilla-breadcrumb>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Home')).toBeInTheDocument();
    expect(canvas.getByText('Widget')).toBeInTheDocument();
  }),
};

// ── Long Path ───────────────────────────────────────────────────────────────

export const LongPath: Story = {
  name: 'Long Path (5+ items)',
  render: (args) => html`
    <empty-tortilla-breadcrumb
      .ariaLabel=${args.ariaLabel}
      .maxVisible=${args.maxVisible}
      .outerClass=${args.outerClass}
      .listClass=${args.listClass}
      .overflowItemClass=${args.overflowItemClass}
      .overflowClass=${args.overflowClass}
      .overflowTriggerClass=${args.overflowTriggerClass}
      .overflowPanelClass=${args.overflowPanelClass}
      .overflowMenuClass=${args.overflowMenuClass}
      .overflowMenuItemClass=${args.overflowMenuItemClass}
      .overflowText=${args.overflowText ?? '...'}
      .overflowLabel=${args.overflowLabel ?? 'Show more breadcrumbs'}
      .overflowMenuLabel=${args.overflowMenuLabel ?? 'More breadcrumbs'}
    >
      <empty-tortilla-breadcrumb-item href="#home">Home</empty-tortilla-breadcrumb-item>
      <empty-tortilla-breadcrumb-item href="#category">Category</empty-tortilla-breadcrumb-item>
      <empty-tortilla-breadcrumb-item href="#category/sub"
        >Sub Category</empty-tortilla-breadcrumb-item
      >
      <empty-tortilla-breadcrumb-item href="#category/sub/products"
        >Products</empty-tortilla-breadcrumb-item
      >
      <empty-tortilla-breadcrumb-item href="#category/sub/products/widgets"
        >Widgets</empty-tortilla-breadcrumb-item
      >
      <empty-tortilla-breadcrumb-item current>Super Widget Pro Max</empty-tortilla-breadcrumb-item>
    </empty-tortilla-breadcrumb>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Home')).toBeInTheDocument();
    expect(canvas.getByText('Super Widget Pro Max')).toBeInTheDocument();
  }),
};

// ── Overflow Collapse ────────────────────────────────────────────────────────

export const OverflowCollapse: Story = {
  name: 'Overflow — maxVisible=3',
  args: { maxVisible: 3 },
  render: (args) => html`
    <empty-tortilla-breadcrumb
      .ariaLabel=${args.ariaLabel}
      .maxVisible=${args.maxVisible ?? 3}
      .outerClass=${args.outerClass}
      .listClass=${args.listClass}
      .overflowItemClass=${args.overflowItemClass}
      .overflowClass=${args.overflowClass}
      .overflowTriggerClass=${args.overflowTriggerClass}
      .overflowPanelClass=${args.overflowPanelClass}
      .overflowMenuClass=${args.overflowMenuClass}
      .overflowMenuItemClass=${args.overflowMenuItemClass}
      .overflowText=${args.overflowText ?? '...'}
      .overflowLabel=${args.overflowLabel ?? 'Show more breadcrumbs'}
      .overflowMenuLabel=${args.overflowMenuLabel ?? 'More breadcrumbs'}
    >
      <empty-tortilla-breadcrumb-item href="#home">Home</empty-tortilla-breadcrumb-item>
      <empty-tortilla-breadcrumb-item href="#category">Category</empty-tortilla-breadcrumb-item>
      <empty-tortilla-breadcrumb-item href="#category/sub"
        >Sub Category</empty-tortilla-breadcrumb-item
      >
      <empty-tortilla-breadcrumb-item href="#category/sub/products"
        >Products</empty-tortilla-breadcrumb-item
      >
      <empty-tortilla-breadcrumb-item href="#category/sub/products/widgets"
        >Widgets</empty-tortilla-breadcrumb-item
      >
      <empty-tortilla-breadcrumb-item current>Super Widget Pro Max</empty-tortilla-breadcrumb-item>
    </empty-tortilla-breadcrumb>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    await waitFor(() => {
      const overflowTrigger = canvasElement.querySelector<HTMLElement>(
        '[data-part="overflow"] [data-part="trigger-button"]',
      );
      expect(overflowTrigger).toBeInTheDocument();
    });
    const overflowTrigger = canvasElement.querySelector<HTMLElement>(
      '[data-part="overflow"] [data-part="trigger-button"]',
    )!;
    await userEvent.click(overflowTrigger);
    await waitFor(() => {
      expect(
        canvasElement.querySelector('[data-part="overflow"] [data-part="panel"]'),
      ).toBeInTheDocument();
    });
  }),
};

export const OverflowMaxOne: Story = {
  name: 'Overflow — maxVisible=1 (last item + dropdown)',
  args: { maxVisible: 1 },
  render: (args) => html`
    <empty-tortilla-breadcrumb
      .ariaLabel=${args.ariaLabel}
      .maxVisible=${args.maxVisible ?? 1}
      .outerClass=${args.outerClass}
      .listClass=${args.listClass}
      .overflowItemClass=${args.overflowItemClass}
      .overflowClass=${args.overflowClass}
      .overflowTriggerClass=${args.overflowTriggerClass}
      .overflowPanelClass=${args.overflowPanelClass}
      .overflowMenuClass=${args.overflowMenuClass}
      .overflowMenuItemClass=${args.overflowMenuItemClass}
      .overflowText=${args.overflowText ?? '...'}
      .overflowLabel=${args.overflowLabel ?? 'Show more breadcrumbs'}
      .overflowMenuLabel=${args.overflowMenuLabel ?? 'More breadcrumbs'}
    >
      <empty-tortilla-breadcrumb-item href="#home">Home</empty-tortilla-breadcrumb-item>
      <empty-tortilla-breadcrumb-item href="#category">Category</empty-tortilla-breadcrumb-item>
      <empty-tortilla-breadcrumb-item href="#category/sub"
        >Sub Category</empty-tortilla-breadcrumb-item
      >
      <empty-tortilla-breadcrumb-item current>Current Page</empty-tortilla-breadcrumb-item>
    </empty-tortilla-breadcrumb>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    await waitFor(() => {
      expect(
        canvasElement.querySelector('[data-part="overflow"] [data-part="trigger-button"]'),
      ).toBeInTheDocument();
    });
    const canvas = within(canvasElement);
    expect(canvas.getByText('Current Page')).toBeInTheDocument();
  }),
};

export const OverflowAllCollapsed: Story = {
  name: 'Overflow — maxVisible=0 (dropdown only)',
  args: { maxVisible: 0 },
  render: (args) => html`
    <empty-tortilla-breadcrumb
      .ariaLabel=${args.ariaLabel}
      .maxVisible=${args.maxVisible ?? 0}
      .outerClass=${args.outerClass}
      .listClass=${args.listClass}
      .overflowItemClass=${args.overflowItemClass}
      .overflowClass=${args.overflowClass}
      .overflowTriggerClass=${args.overflowTriggerClass}
      .overflowPanelClass=${args.overflowPanelClass}
      .overflowMenuClass=${args.overflowMenuClass}
      .overflowMenuItemClass=${args.overflowMenuItemClass}
      .overflowText=${args.overflowText ?? '...'}
      .overflowLabel=${args.overflowLabel ?? 'Show more breadcrumbs'}
      .overflowMenuLabel=${args.overflowMenuLabel ?? 'More breadcrumbs'}
    >
      <empty-tortilla-breadcrumb-item href="#home">Home</empty-tortilla-breadcrumb-item>
      <empty-tortilla-breadcrumb-item href="#category">Category</empty-tortilla-breadcrumb-item>
      <empty-tortilla-breadcrumb-item current>Current Page</empty-tortilla-breadcrumb-item>
    </empty-tortilla-breadcrumb>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    await waitFor(() => {
      expect(
        canvasElement.querySelector('[data-part="overflow"] [data-part="trigger-button"]'),
      ).toBeInTheDocument();
    });
  }),
};

// ── Overflow — Tailwind Styled ───────────────────────────────────────────────

export const OverflowTailwindStyled: Story = {
  name: 'Tailwind — Overflow',
  parameters: { tailwind: true },
  // The midline ellipsis sits on the text's centre line, where three full stops would sit on
  // its baseline; the trigger keeps its own name (overflowLabel), so the glyph is only seen.
  args: {
    maxVisible: 3,
    overflowText: '⋯',
    outerClass: 'py-3',
    listClass: 'flex flex-wrap items-center text-sm',
  },
  render: (args) => html`
    <style>
      /* The overflow menu and the separator before it are built by the breadcrumb. They take
         class props (overflowItemClass, overflowClass, overflowTriggerClass, overflowPanelClass,
         overflowMenuClass, overflowMenuItemClass; the separator copies the next crumb's
         separatorClass), but this story still reaches them with data-part selectors, the
         same way the CSS twin below does. */
      .tw-breadcrumb-overflow [data-part='overflow-item'] > [data-part='separator'] {
        /* inline-block trims the spaces around the slash, so the margins are the whole gap. */
        display: inline-block;
        margin: 0 8px;
        color: var(--demo-fg-subtle);
      }
      .tw-breadcrumb-overflow [data-part='overflow'] {
        position: relative;
        display: inline-flex;
        align-items: center;
      }
      .tw-breadcrumb-overflow [data-part='overflow'] [data-part='trigger-button'] {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        box-sizing: border-box;
        min-width: 28px;
        min-height: 24px;
        margin: 0;
        padding: 0 6px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
        color: var(--demo-fg);
        font: inherit;
        font-size: 14px;
        font-weight: 600;
        line-height: 20px;
        cursor: pointer;
      }
      .tw-breadcrumb-overflow [data-part='overflow'] [data-part='trigger-button']:hover,
      .tw-breadcrumb-overflow
        [data-part='overflow']
        [data-part='trigger-button'][data-state='open'] {
        background: var(--demo-muted);
      }
      .tw-breadcrumb-overflow [data-part='overflow'] [data-part='trigger-button']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .tw-breadcrumb-overflow [data-part='overflow'] [data-part='panel'] {
        /* No position, offsets or transform here: the menu places the panel itself (flip and
           shift keep it in the viewport), and a centring transform would undo that. */
        box-sizing: border-box;
        min-width: 140px;
        margin: 0;
        padding: 4px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow);
        z-index: 10;
      }
      .tw-breadcrumb-overflow
        [data-part='overflow']
        [data-empty-tortilla-component-name='menu-item'] {
        display: block;
        padding: 8px 12px;
        border-radius: var(--demo-radius);
        color: var(--demo-fg);
        font-size: 14px;
        line-height: 20px;
        text-decoration: none;
        cursor: pointer;
      }
      .tw-breadcrumb-overflow
        [data-part='overflow']
        [data-empty-tortilla-component-name='menu-item']:hover,
      .tw-breadcrumb-overflow
        [data-part='overflow']
        [data-empty-tortilla-component-name='menu-item']:focus {
        background: var(--demo-muted);
      }
      .tw-breadcrumb-overflow
        [data-part='overflow']
        [data-empty-tortilla-component-name='menu-item']:focus-visible {
        /* Inset, so the ring stays inside the panel's 4px padding. */
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
    </style>
    <div class="tw-breadcrumb-overflow">
      <empty-tortilla-breadcrumb
        .ariaLabel=${args.ariaLabel}
        .maxVisible=${args.maxVisible ?? 3}
        .outerClass=${args.outerClass ?? 'py-3'}
        .listClass=${args.listClass ?? 'flex flex-wrap items-center text-sm'}
        .overflowItemClass=${args.overflowItemClass}
        .overflowClass=${args.overflowClass}
        .overflowTriggerClass=${args.overflowTriggerClass}
        .overflowPanelClass=${args.overflowPanelClass}
        .overflowMenuClass=${args.overflowMenuClass}
        .overflowMenuItemClass=${args.overflowMenuItemClass}
        .overflowText=${args.overflowText ?? '...'}
        .overflowLabel=${args.overflowLabel ?? 'Show more breadcrumbs'}
        .overflowMenuLabel=${args.overflowMenuLabel ?? 'More breadcrumbs'}
      >
        <empty-tortilla-breadcrumb-item
          href="#home"
          link-class="inline-flex min-h-6 items-center rounded-sm text-fg-muted hover:text-fg hover:underline motion-safe:transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          separator-class="mx-2 inline-block text-fg-subtle"
          >Home</empty-tortilla-breadcrumb-item
        >
        <empty-tortilla-breadcrumb-item
          href="#category"
          link-class="inline-flex min-h-6 items-center rounded-sm text-fg-muted hover:text-fg hover:underline motion-safe:transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          separator-class="mx-2 inline-block text-fg-subtle"
          >Category</empty-tortilla-breadcrumb-item
        >
        <empty-tortilla-breadcrumb-item
          href="#category/sub"
          link-class="inline-flex min-h-6 items-center rounded-sm text-fg-muted hover:text-fg hover:underline motion-safe:transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          separator-class="mx-2 inline-block text-fg-subtle"
          >Sub Category</empty-tortilla-breadcrumb-item
        >
        <empty-tortilla-breadcrumb-item
          href="#category/sub/products"
          link-class="inline-flex min-h-6 items-center rounded-sm text-fg-muted hover:text-fg hover:underline motion-safe:transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          separator-class="mx-2 inline-block text-fg-subtle"
          >Products</empty-tortilla-breadcrumb-item
        >
        <empty-tortilla-breadcrumb-item
          href="#category/sub/products/widgets"
          link-class="inline-flex min-h-6 items-center rounded-sm text-fg-muted hover:text-fg hover:underline motion-safe:transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          separator-class="mx-2 inline-block text-fg-subtle"
          >Widgets</empty-tortilla-breadcrumb-item
        >
        <empty-tortilla-breadcrumb-item
          current
          link-class="inline-flex min-h-6 items-center font-medium text-accent-fg"
          separator-class="mx-2 inline-block text-fg-subtle"
          >Super Widget Pro Max</empty-tortilla-breadcrumb-item
        >
      </empty-tortilla-breadcrumb>
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    await waitFor(() => {
      expect(
        canvasElement.querySelector('[data-part="overflow"] [data-part="trigger-button"]'),
      ).toBeInTheDocument();
    });
    const overflowTrigger = canvasElement.querySelector<HTMLElement>(
      '[data-part="overflow"] [data-part="trigger-button"]',
    )!;
    await userEvent.click(overflowTrigger);
    await waitFor(() => {
      expect(
        canvasElement.querySelector('[data-part="overflow"] [data-part="panel"]'),
      ).toBeInTheDocument();
    });
  }),
};

// ── Overflow — CSS Styled ────────────────────────────────────────────────────

export const OverflowCSSStyled: Story = {
  name: 'CSS — Overflow',
  parameters: { tailwind: false },
  args: { maxVisible: 3, overflowText: '⋯' },
  render: (args) => html`
    <style>
      .css-overflow-demo nav {
        padding: 12px 0;
      }
      .css-overflow-demo [data-part='list'] {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        font-size: 14px;
        line-height: 20px;
      }
      .css-overflow-demo [data-part='separator'] {
        /* inline-block trims the spaces around the slash, so the margins are the whole gap. */
        display: inline-block;
        margin: 0 8px;
        color: var(--demo-fg-subtle);
      }
      .css-overflow-demo [data-part='link'] {
        display: inline-flex;
        align-items: center;
        min-height: 24px;
      }
      .css-overflow-demo a[data-part='link'] {
        border-radius: var(--demo-radius-sm);
        color: var(--demo-fg-muted);
        text-decoration: none;
      }
      .css-overflow-demo a[data-part='link']:hover {
        color: var(--demo-fg);
        text-decoration: underline;
      }
      .css-overflow-demo a[data-part='link']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .css-overflow-demo [data-part='link'][data-state='active'] {
        color: var(--demo-accent-fg);
        font-weight: 500;
      }
      @media (prefers-reduced-motion: no-preference) {
        .css-overflow-demo a[data-part='link'] {
          transition: color 0.15s;
        }
      }
      /* The overflow menu: its trigger, panel and items. */
      .css-overflow-demo [data-part='overflow'] {
        position: relative;
        display: inline-flex;
        align-items: center;
      }
      .css-overflow-demo [data-part='overflow'] [data-part='trigger-button'] {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        box-sizing: border-box;
        min-width: 28px;
        min-height: 24px;
        margin: 0;
        padding: 0 6px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
        color: var(--demo-fg);
        font: inherit;
        font-size: 14px;
        font-weight: 600;
        line-height: 20px;
        cursor: pointer;
      }
      .css-overflow-demo [data-part='overflow'] [data-part='trigger-button']:hover,
      .css-overflow-demo [data-part='overflow'] [data-part='trigger-button'][data-state='open'] {
        background: var(--demo-muted);
      }
      .css-overflow-demo [data-part='overflow'] [data-part='trigger-button']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .css-overflow-demo [data-part='overflow'] [data-part='panel'] {
        /* No position, offsets or transform here: the menu places the panel itself (flip and
           shift keep it in the viewport), and a centring transform would undo that. */
        box-sizing: border-box;
        min-width: 140px;
        margin: 0;
        padding: 4px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow);
        z-index: 10;
      }
      .css-overflow-demo [data-part='overflow'] [data-empty-tortilla-component-name='menu-item'] {
        display: block;
        padding: 8px 12px;
        border-radius: var(--demo-radius);
        color: var(--demo-fg);
        font-size: 14px;
        line-height: 20px;
        text-decoration: none;
        cursor: pointer;
      }
      .css-overflow-demo
        [data-part='overflow']
        [data-empty-tortilla-component-name='menu-item']:hover,
      .css-overflow-demo
        [data-part='overflow']
        [data-empty-tortilla-component-name='menu-item']:focus {
        background: var(--demo-muted);
      }
      .css-overflow-demo
        [data-part='overflow']
        [data-empty-tortilla-component-name='menu-item']:focus-visible {
        /* Inset, so the ring stays inside the panel's 4px padding. */
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
    </style>
    <div class="css-overflow-demo">
      <empty-tortilla-breadcrumb
        .ariaLabel=${args.ariaLabel}
        .maxVisible=${args.maxVisible ?? 3}
        .outerClass=${args.outerClass}
        .listClass=${args.listClass}
        .overflowItemClass=${args.overflowItemClass}
        .overflowClass=${args.overflowClass}
        .overflowTriggerClass=${args.overflowTriggerClass}
        .overflowPanelClass=${args.overflowPanelClass}
        .overflowMenuClass=${args.overflowMenuClass}
        .overflowMenuItemClass=${args.overflowMenuItemClass}
        .overflowText=${args.overflowText ?? '...'}
        .overflowLabel=${args.overflowLabel ?? 'Show more breadcrumbs'}
        .overflowMenuLabel=${args.overflowMenuLabel ?? 'More breadcrumbs'}
      >
        <empty-tortilla-breadcrumb-item href="#home">Home</empty-tortilla-breadcrumb-item>
        <empty-tortilla-breadcrumb-item href="#category">Category</empty-tortilla-breadcrumb-item>
        <empty-tortilla-breadcrumb-item href="#category/sub"
          >Sub Category</empty-tortilla-breadcrumb-item
        >
        <empty-tortilla-breadcrumb-item href="#category/sub/products"
          >Products</empty-tortilla-breadcrumb-item
        >
        <empty-tortilla-breadcrumb-item href="#category/sub/products/widgets"
          >Widgets</empty-tortilla-breadcrumb-item
        >
        <empty-tortilla-breadcrumb-item current
          >Super Widget Pro Max</empty-tortilla-breadcrumb-item
        >
      </empty-tortilla-breadcrumb>
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    await waitFor(() => {
      expect(
        canvasElement.querySelector('[data-part="overflow"] [data-part="trigger-button"]'),
      ).toBeInTheDocument();
    });
    const overflowTrigger = canvasElement.querySelector<HTMLElement>(
      '[data-part="overflow"] [data-part="trigger-button"]',
    )!;
    await userEvent.click(overflowTrigger);
    await waitFor(() => {
      expect(
        canvasElement.querySelector('[data-part="overflow"] [data-part="panel"]'),
      ).toBeInTheDocument();
    });
  }),
};

// ── Tailwind Styled ─────────────────────────────────────────────────────────

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: { outerClass: 'py-3', listClass: 'flex flex-wrap items-center text-sm' },
  render: (args) => html`
    <empty-tortilla-breadcrumb
      .ariaLabel=${args.ariaLabel}
      .maxVisible=${args.maxVisible}
      .outerClass=${args.outerClass ?? 'py-3'}
      .listClass=${args.listClass ?? 'flex flex-wrap items-center text-sm'}
      .overflowItemClass=${args.overflowItemClass}
      .overflowClass=${args.overflowClass}
      .overflowTriggerClass=${args.overflowTriggerClass}
      .overflowPanelClass=${args.overflowPanelClass}
      .overflowMenuClass=${args.overflowMenuClass}
      .overflowMenuItemClass=${args.overflowMenuItemClass}
      .overflowText=${args.overflowText ?? '...'}
      .overflowLabel=${args.overflowLabel ?? 'Show more breadcrumbs'}
      .overflowMenuLabel=${args.overflowMenuLabel ?? 'More breadcrumbs'}
    >
      <empty-tortilla-breadcrumb-item
        href="#home"
        link-class="inline-flex min-h-6 items-center rounded-sm text-fg-muted hover:text-fg hover:underline motion-safe:transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        separator-class="mx-2 inline-block text-fg-subtle"
        >Home</empty-tortilla-breadcrumb-item
      >
      <empty-tortilla-breadcrumb-item
        href="#products"
        link-class="inline-flex min-h-6 items-center rounded-sm text-fg-muted hover:text-fg hover:underline motion-safe:transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        separator-class="mx-2 inline-block text-fg-subtle"
        >Products</empty-tortilla-breadcrumb-item
      >
      <empty-tortilla-breadcrumb-item
        current
        link-class="inline-flex min-h-6 items-center font-medium text-accent-fg"
        separator-class="mx-2 inline-block text-fg-subtle"
        >Widget</empty-tortilla-breadcrumb-item
      >
    </empty-tortilla-breadcrumb>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Home')).toBeInTheDocument();
    expect(canvas.getByText('Products')).toBeInTheDocument();
    expect(canvas.getByText('Widget')).toBeInTheDocument();
  }),
};

// ── CSS Styled ──────────────────────────────────────────────────────────────

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  render: (args) => html`
    <style>
      .css-breadcrumb-demo nav {
        padding: 12px 0;
      }
      .css-breadcrumb-demo [data-part='list'] {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        font-size: 14px;
        line-height: 20px;
      }
      .css-breadcrumb-demo [data-part='separator'] {
        /* inline-block trims the spaces around the slash, so the margins are the whole gap. */
        display: inline-block;
        margin: 0 8px;
        color: var(--demo-fg-subtle);
      }
      .css-breadcrumb-demo [data-part='link'] {
        display: inline-flex;
        align-items: center;
        min-height: 24px;
      }
      .css-breadcrumb-demo a[data-part='link'] {
        border-radius: var(--demo-radius-sm);
        color: var(--demo-fg-muted);
        text-decoration: none;
      }
      .css-breadcrumb-demo a[data-part='link']:hover {
        color: var(--demo-fg);
        text-decoration: underline;
      }
      .css-breadcrumb-demo a[data-part='link']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .css-breadcrumb-demo [data-part='link'][data-state='active'] {
        color: var(--demo-accent-fg);
        font-weight: 500;
      }
      @media (prefers-reduced-motion: no-preference) {
        .css-breadcrumb-demo a[data-part='link'] {
          transition: color 0.15s;
        }
      }
    </style>
    <div class="css-breadcrumb-demo">
      <empty-tortilla-breadcrumb
        .ariaLabel=${args.ariaLabel}
        .maxVisible=${args.maxVisible}
        .outerClass=${args.outerClass}
        .listClass=${args.listClass}
        .overflowItemClass=${args.overflowItemClass}
        .overflowClass=${args.overflowClass}
        .overflowTriggerClass=${args.overflowTriggerClass}
        .overflowPanelClass=${args.overflowPanelClass}
        .overflowMenuClass=${args.overflowMenuClass}
        .overflowMenuItemClass=${args.overflowMenuItemClass}
        .overflowText=${args.overflowText ?? '...'}
        .overflowLabel=${args.overflowLabel ?? 'Show more breadcrumbs'}
        .overflowMenuLabel=${args.overflowMenuLabel ?? 'More breadcrumbs'}
      >
        <empty-tortilla-breadcrumb-item href="#home">Home</empty-tortilla-breadcrumb-item>
        <empty-tortilla-breadcrumb-item href="#products">Products</empty-tortilla-breadcrumb-item>
        <empty-tortilla-breadcrumb-item current>Widget</empty-tortilla-breadcrumb-item>
      </empty-tortilla-breadcrumb>
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Home')).toBeInTheDocument();
    expect(canvas.getByText('Products')).toBeInTheDocument();
    expect(canvas.getByText('Widget')).toBeInTheDocument();
  }),
};

// ── Chevron separator (Tailwind / CSS pair) ─────────────────────────────────
// Each item's `separator` slot replaces the default slash with an icon. The first item draws no
// separator at all, so it gets no slot content. The chevron points along the reading direction,
// so it is mirrored under RTL.

const chevron = (cls = '') => html`
  <svg
    class=${cls}
    viewBox="0 0 16 16"
    width="16"
    height="16"
    fill="none"
    stroke="currentColor"
    stroke-width="1.5"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path d="M6 3.5 10.5 8 6 12.5" />
  </svg>
`;

const playChevronSeparator = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  expect(canvas.getByRole('link', { name: 'Settings' })).toBeInTheDocument();
  expect(canvas.getByText('Billing')).toHaveAttribute('aria-current', 'page');
  // Two separators, each the slotted chevron rather than the default slash.
  const separators = canvasElement.querySelectorAll('[data-part="separator"]');
  expect(separators).toHaveLength(2);
  separators.forEach((sep) => expect(sep.querySelector('svg')).not.toBeNull());
};

export const TailwindChevronSeparator: Story = {
  name: 'Tailwind — Chevron separator',
  parameters: { tailwind: true },
  args: { outerClass: 'py-3', listClass: 'flex flex-wrap items-center text-sm' },
  render: (args) => html`
    <empty-tortilla-breadcrumb
      .ariaLabel=${args.ariaLabel}
      .maxVisible=${args.maxVisible}
      .outerClass=${args.outerClass ?? 'py-3'}
      .listClass=${args.listClass ?? 'flex flex-wrap items-center text-sm'}
      .overflowItemClass=${args.overflowItemClass}
      .overflowClass=${args.overflowClass}
      .overflowTriggerClass=${args.overflowTriggerClass}
      .overflowPanelClass=${args.overflowPanelClass}
      .overflowMenuClass=${args.overflowMenuClass}
      .overflowMenuItemClass=${args.overflowMenuItemClass}
      .overflowText=${args.overflowText ?? '...'}
      .overflowLabel=${args.overflowLabel ?? 'Show more breadcrumbs'}
      .overflowMenuLabel=${args.overflowMenuLabel ?? 'More breadcrumbs'}
    >
      <empty-tortilla-breadcrumb-item
        href="#home"
        link-class="inline-flex min-h-6 items-center rounded-sm text-fg-muted hover:text-fg hover:underline motion-safe:transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >Home</empty-tortilla-breadcrumb-item
      >
      <empty-tortilla-breadcrumb-item
        href="#settings"
        link-class="inline-flex min-h-6 items-center rounded-sm text-fg-muted hover:text-fg hover:underline motion-safe:transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        separator-class="mx-1 inline-flex items-center align-middle text-fg-subtle"
        >Settings<span slot="separator" class="flex"
          >${chevron('rtl:-scale-x-100')}</span
        ></empty-tortilla-breadcrumb-item
      >
      <empty-tortilla-breadcrumb-item
        current
        link-class="inline-flex min-h-6 items-center font-medium text-accent-fg"
        separator-class="mx-1 inline-flex items-center align-middle text-fg-subtle"
        >Billing<span slot="separator" class="flex"
          >${chevron('rtl:-scale-x-100')}</span
        ></empty-tortilla-breadcrumb-item
      >
    </empty-tortilla-breadcrumb>
  `,
  play: inTestRunner(playChevronSeparator),
};

export const CSSChevronSeparator: Story = {
  name: 'CSS — Chevron separator',
  parameters: { tailwind: false },
  render: (args) => html`
    <style>
      .css-breadcrumb-chevron nav {
        padding: 12px 0;
      }
      .css-breadcrumb-chevron [data-part='list'] {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        font-size: 14px;
        line-height: 20px;
      }
      .css-breadcrumb-chevron [data-part='separator'] {
        display: inline-flex;
        align-items: center;
        margin-inline: 4px;
        color: var(--demo-fg-subtle);
        vertical-align: middle;
      }
      .css-breadcrumb-chevron [slot='separator'] {
        display: flex;
      }
      /* The chevron points along the reading direction. */
      .css-breadcrumb-chevron [data-part='separator'] svg:dir(rtl) {
        transform: scaleX(-1);
      }
      .css-breadcrumb-chevron [data-part='link'] {
        display: inline-flex;
        align-items: center;
        min-height: 24px;
      }
      .css-breadcrumb-chevron a[data-part='link'] {
        border-radius: var(--demo-radius-sm);
        color: var(--demo-fg-muted);
        text-decoration: none;
      }
      .css-breadcrumb-chevron a[data-part='link']:hover {
        color: var(--demo-fg);
        text-decoration: underline;
      }
      .css-breadcrumb-chevron a[data-part='link']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .css-breadcrumb-chevron [data-part='link'][data-state='active'] {
        color: var(--demo-accent-fg);
        font-weight: 500;
      }
      @media (prefers-reduced-motion: no-preference) {
        .css-breadcrumb-chevron a[data-part='link'] {
          transition: color 0.15s;
        }
      }
    </style>
    <div class="css-breadcrumb-chevron">
      <empty-tortilla-breadcrumb
        .ariaLabel=${args.ariaLabel}
        .maxVisible=${args.maxVisible}
        .outerClass=${args.outerClass}
        .listClass=${args.listClass}
        .overflowItemClass=${args.overflowItemClass}
        .overflowClass=${args.overflowClass}
        .overflowTriggerClass=${args.overflowTriggerClass}
        .overflowPanelClass=${args.overflowPanelClass}
        .overflowMenuClass=${args.overflowMenuClass}
        .overflowMenuItemClass=${args.overflowMenuItemClass}
        .overflowText=${args.overflowText ?? '...'}
        .overflowLabel=${args.overflowLabel ?? 'Show more breadcrumbs'}
        .overflowMenuLabel=${args.overflowMenuLabel ?? 'More breadcrumbs'}
      >
        <empty-tortilla-breadcrumb-item href="#home">Home</empty-tortilla-breadcrumb-item>
        <empty-tortilla-breadcrumb-item href="#settings"
          >Settings<span slot="separator">${chevron()}</span></empty-tortilla-breadcrumb-item
        >
        <empty-tortilla-breadcrumb-item current
          >Billing<span slot="separator">${chevron()}</span></empty-tortilla-breadcrumb-item
        >
      </empty-tortilla-breadcrumb>
    </div>
  `,
  play: inTestRunner(playChevronSeparator),
};
