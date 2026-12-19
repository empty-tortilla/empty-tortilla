import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';
import { registerIcons } from '../../../icons';

// An app's own artwork, registered the same way as a published set. Lucide itself is
// registered once for the whole Storybook, in .storybook/preview.ts.
registerIcons({
  prefix: 'acme',
  width: 24,
  height: 24,
  icons: {
    logo: {
      body: '<g fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M7 15l5-8 5 8z"/></g>',
    },
  },
});

const iconRoot = (canvasElement: HTMLElement) =>
  canvasElement.querySelector('[data-empty-tortilla-component-name="icon"]')!;

const meta: Meta = {
  title: 'Display/Icon',
  component: 'empty-tortilla-icon',
  tags: ['autodocs'],
  argTypes: {
    icon: { control: 'text', description: 'Icon name, `prefix:name`, e.g. "lucide:star"' },
    size: { control: 'text', description: 'CSS length or number (px)' },
    color: { control: 'color', type: { name: 'string', required: false } },
    ariaLabel: { control: 'text' },
    outerClass: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

/** Every prop bound through args so any story's Controls panel works. */
const renderIcon = (args: Record<string, any>) => html`
  <empty-tortilla-icon
    .icon=${args.icon}
    .size=${args.size}
    .color=${args.color}
    .ariaLabel=${args.ariaLabel}
    .outerClass=${args.outerClass}
  ></empty-tortilla-icon>
`;

/**
 * Bare by design: the SVG at its default size in the text colour, with no styles.
 */
export const Default: Story = {
  args: { icon: 'lucide:star' },
  render: renderIcon,
  play: inTestRunner(async ({ canvasElement }) => {
    const root = iconRoot(canvasElement);
    expect(root.tagName.toLowerCase()).toBe('svg');
    expect(root.getAttribute('data-state')).toBe('ready');
    expect(root.querySelector('path')).toBeInTheDocument();
  }),
};

/**
 * Looks the same as Default. The difference is for screen readers: with `ariaLabel` the icon
 * is announced as an image named "Star icon"; without it, it is decorative and skipped.
 */
export const WithAriaLabel: Story = {
  args: {
    icon: 'lucide:star',
    ariaLabel: 'Star icon',
  },
  render: renderIcon,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('img', { name: /star icon/i })).toBeInTheDocument();
  }),
};

export const Sized: Story = {
  args: { icon: 'lucide:star', size: '48px' },
  render: renderIcon,
  play: inTestRunner(async ({ canvasElement }) => {
    // `size` is not reflected to a host attribute: it is the inline font-size of the
    // `<svg>`, which is 1em high.
    const inner = iconRoot(canvasElement) as SVGSVGElement;
    expect(inner.style.fontSize).toBe('48px');
    expect(inner.getBoundingClientRect().height).toBe(48);
  }),
};

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  args: { icon: 'lucide:star', outerClass: 'text-[32px] text-accent-fg' },
  parameters: { tailwind: true },
  render: renderIcon,
  play: inTestRunner(async ({ canvasElement }) => {
    expect(canvasElement.querySelector('empty-tortilla-icon')).toBeInTheDocument();
  }),
};

/**
 * Draws an empty box on purpose. Nothing is fetched by default, and no set with the prefix
 * `example` is registered, so the icon stays an empty `1em` `<svg>` with
 * `data-state="missing"`, and the console says once which name to register.
 */
export const NotRegistered: Story = {
  name: 'Not registered',
  args: { icon: 'example:not-registered' },
  render: renderIcon,
  play: inTestRunner(async ({ canvasElement }) => {
    const root = iconRoot(canvasElement);
    expect(root.getAttribute('data-state')).toBe('missing');
    expect(root.childElementCount).toBe(0);
  }),
};

/**
 * An icon of the app's own, registered at start-up with `registerIcons({ prefix: 'acme',
 * icons: { logo: { body } } })`. Its markup is cleaned like any other set's.
 */
export const OwnIcon: Story = {
  name: 'Own icon',
  args: { icon: 'acme:logo', size: 32, ariaLabel: 'Acme' },
  render: renderIcon,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('img', { name: 'Acme' })).toBeInTheDocument();
    expect(iconRoot(canvasElement).getAttribute('data-state')).toBe('ready');
  }),
};

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  args: { icon: 'lucide:star' },
  render: (args) => html`
    <style>
      /* A block, as Tailwind's base styles make every svg: inline, the icon would sit on a
         text line with room for descenders below it. */
      .my-icon-demo [data-empty-tortilla-component-name='icon'] {
        display: block;
        font-size: 32px;
        color: var(--demo-accent-fg);
      }
    </style>
    <div class="my-icon-demo">${renderIcon(args)}</div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    expect(canvasElement.querySelector('empty-tortilla-icon')).toBeInTheDocument();
  }),
};
