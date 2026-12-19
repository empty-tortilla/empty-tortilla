import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner, themeColor } from '../../../story-utils';

const meta: Meta = {
  title: 'Interactive/Toggle',
  component: 'empty-tortilla-toggle',
  tags: ['autodocs'],
  args: {
    disabled: false,
    manual: false,
    readonly: false,
    onEmptyTortillaToggleChange: fn(),
    label: 'Bold',
    pressedRole: 'button',
  },
  argTypes: {
    pressed: { control: 'boolean' },
    defaultPressed: { control: 'boolean' },
    disabled: { control: 'boolean' },
    manual: { control: 'boolean' },
    value: { control: 'text' },
    label: { control: 'text' },
    ariaLabel: { control: 'text' },
    pressedRole: { control: 'select', options: ['button', 'radio'] },
    outerClass: { control: 'text' },
    readonly: { control: 'boolean' },
  },
};

export default meta;
type Story = StoryObj;

/**
 * Bare by design: the browser's own button, labelled "Bold". Whether it is pressed lives in
 * `aria-pressed` and `data-state`, which nothing on screen shows; the styled pairs draw it.
 */
export const Default: Story = {
  render: (args) => html`
    <empty-tortilla-toggle
      .pressed=${args.pressed}
      .defaultPressed=${args.defaultPressed}
      ?disabled=${Boolean(args.disabled)}
      ?manual=${Boolean(args.manual)}
      .value=${args.value}
      .label=${args.label}
      .ariaLabel=${args.ariaLabel}
      .pressedRole=${args.pressedRole}
      .outerClass=${args.outerClass}
      @emptyTortillaToggleChange=${args.onEmptyTortillaToggleChange}
      .readonly=${Boolean(args.readonly)}
    ></empty-tortilla-toggle>
  `,
  play: inTestRunner(async ({ args, canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Bold' }));
    expect(args.onEmptyTortillaToggleChange).toHaveBeenCalledOnce();
  }),
};

/**
 * A toggle only makes sense next to its siblings: one on its own shows a single
 * state, and the whole point of `aria-pressed` is telling on from off. Both styled
 * stories render the formatting row you would actually build.
 */
const toolbar = (args: Record<string, any>, cls: string) => html`
  <div role="group" aria-label="Text formatting" style="display:flex;flex-wrap:wrap;gap:8px">
    ${Default.render!({ ...args, label: 'Bold', defaultPressed: true, outerClass: cls }, {} as any)}
    ${Default.render!({ ...args, label: 'Italic', outerClass: cls }, {} as any)}
    ${Default.render!({ ...args, label: 'Underline', outerClass: cls }, {} as any)}
  </div>
`;

// ── Styled (Tailwind / CSS pair) ───────────────────────────────────────────
// A pressed toggle has to look pressed without relying on colour alone at the
// same time as announcing `aria-pressed` — both versions invert the fill and
// keep the border, so the change is legible in a high-contrast theme too.

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    outerClass:
      'inline-flex h-9 cursor-pointer items-center rounded-md border border-line-strong bg-surface px-3 text-sm font-medium text-fg motion-safe:transition-colors data-[state=off]:hover:bg-muted data-[state=on]:border-accent data-[state=on]:bg-accent data-[state=on]:text-on-accent data-[state=on]:hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50',
  },
  render: (args) => toolbar(args, args.outerClass),
};

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  // No Tailwind at all: these rules are the whole design.
  parameters: { tailwind: false },
  args: { outerClass: 'toggle-demo' },
  render: (args) => html`
    <style>
      .toggle-demo {
        box-sizing: border-box;
        display: inline-flex;
        align-items: center;
        block-size: 36px;
        margin: 0;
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
      .toggle-demo[data-state='off']:hover {
        background: var(--demo-muted);
      }
      /* Driven by the component's own data-state attribute, so the stylesheet
         never tracks pressed itself — it reacts to what the button announces. */
      .toggle-demo[data-state='on'] {
        background: var(--demo-accent);
        border-color: var(--demo-accent);
        color: var(--demo-on-accent);
      }
      .toggle-demo[data-state='on']:hover {
        background: var(--demo-accent-hover);
      }
      .toggle-demo:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .toggle-demo:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
      @media (prefers-reduced-motion: no-preference) {
        .toggle-demo {
          transition:
            background-color 0.15s,
            border-color 0.15s,
            color 0.15s;
        }
      }
    </style>
    ${toolbar(args, 'toggle-demo')}
  `,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    // Both states on screen at once — Bold starts pressed, Italic does not.
    expect(canvas.getByRole('button', { name: 'Bold' })).toHaveAttribute('data-state', 'on');
    const button = canvas.getByRole('button', { name: 'Italic' });
    expect(button).toHaveAttribute('data-state', 'off');
    await userEvent.click(button);
    // `toHaveBeenCalled`, not `…Once`: Bold starts pressed via `defaultPressed`, which
    // emits on mount, so this row has already fired one change before the click.
    expect(args.onEmptyTortillaToggleChange).toHaveBeenCalled();
    // Settle first: the state attribute lands on Stencil's next async render, not
    // synchronously with the click.
    await waitFor(() => expect(button).toHaveAttribute('data-state', 'on'));
    // The fill transitions (0.15s under no-preference), so the accent is reached, not there
    // on the frame the state flips.
    const accent = themeColor('--demo-accent');
    await waitFor(() => expect(getComputedStyle(button).backgroundColor).toBe(accent));
  }),
};

// ── Burger ─────────────────────────────────────────────────────────────────
// A hamburger button is a toggle with an animated glyph: `aria-pressed` says whether the menu
// is open, `data-state` drives the three bars. The component owns the state and the name; the
// stylesheet owns the animation (and stops it under reduced motion).

const BURGER_BARS = html`<span class="bar" aria-hidden="true"></span
  ><span class="bar" aria-hidden="true"></span><span class="bar" aria-hidden="true"></span>`;

/** The bars are the toggle's slotted content, so the render is the Default one with children. */
const renderBurger = (args: Record<string, any>) => html`
  <empty-tortilla-toggle
    .pressed=${args.pressed}
    .defaultPressed=${args.defaultPressed}
    ?disabled=${Boolean(args.disabled)}
    ?manual=${Boolean(args.manual)}
    .value=${args.value}
    .label=${args.label}
    .ariaLabel=${args.ariaLabel}
    .pressedRole=${args.pressedRole}
    .outerClass=${args.outerClass}
    @emptyTortillaToggleChange=${args.onEmptyTortillaToggleChange}
    .readonly=${Boolean(args.readonly)}
    .toggleId=${args.toggleId}
    >${BURGER_BARS}</empty-tortilla-toggle
  >
`;

const burgerPlay = async ({ args, canvasElement }: { args: any; canvasElement: HTMLElement }) => {
  const button = within(canvasElement).getByRole('button', { name: 'Menu' });
  expect(button).toHaveAttribute('aria-pressed', 'false');
  await userEvent.click(button);
  expect(args.onEmptyTortillaToggleChange).toHaveBeenCalled();
  await waitFor(() => expect(button).toHaveAttribute('aria-pressed', 'true'));
  expect(canvasElement.querySelectorAll('.bar')).toHaveLength(3);
};

export const TailwindBurger: Story = {
  name: 'Tailwind — Burger',
  parameters: { tailwind: true },
  args: {
    ariaLabel: 'Menu',
    outerClass:
      'group grid h-10 w-10 cursor-pointer place-items-center rounded-md border border-line-strong bg-surface text-fg hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&_.bar]:col-start-1 [&_.bar]:row-start-1 [&_.bar]:block [&_.bar]:h-0.5 [&_.bar]:w-5 [&_.bar]:rounded-full [&_.bar]:bg-current motion-safe:[&_.bar]:transition-transform motion-safe:[&_.bar]:duration-200 [&_.bar:nth-child(1)]:-translate-y-1.5 [&_.bar:nth-child(3)]:translate-y-1.5 data-[state=on]:[&_.bar:nth-child(1)]:translate-y-0 data-[state=on]:[&_.bar:nth-child(1)]:rotate-45 data-[state=on]:[&_.bar:nth-child(2)]:scale-x-0 data-[state=on]:[&_.bar:nth-child(3)]:translate-y-0 data-[state=on]:[&_.bar:nth-child(3)]:-rotate-45',
  },
  render: (args) => renderBurger(args),
  play: inTestRunner(burgerPlay),
};

export const CSSBurger: Story = {
  name: 'CSS — Burger',
  parameters: { tailwind: false },
  args: { ariaLabel: 'Menu', outerClass: 'burger-demo' },
  render: (args) => html`
    <style>
      .burger-demo {
        display: grid;
        place-items: center;
        box-sizing: border-box;
        width: 40px;
        height: 40px;
        margin: 0;
        padding: 0;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
        color: var(--demo-fg);
        cursor: pointer;
      }
      .burger-demo:hover {
        background: var(--demo-muted);
      }
      .burger-demo:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .burger-demo .bar {
        grid-area: 1 / 1;
        display: block;
        width: 20px;
        height: 2px;
        border-radius: 999px;
        background: currentColor;
      }
      .burger-demo .bar:nth-child(1) {
        transform: translateY(-6px);
      }
      .burger-demo .bar:nth-child(3) {
        transform: translateY(6px);
      }
      /* The X: driven by the toggle's own data-state, never by a class the demo tracks. */
      .burger-demo[data-state='on'] .bar:nth-child(1) {
        transform: rotate(45deg);
      }
      .burger-demo[data-state='on'] .bar:nth-child(2) {
        transform: scaleX(0);
      }
      .burger-demo[data-state='on'] .bar:nth-child(3) {
        transform: rotate(-45deg);
      }
      @media (prefers-reduced-motion: no-preference) {
        .burger-demo .bar {
          transition: transform 0.2s ease;
        }
      }
    </style>
    ${renderBurger(args)}
  `,
  play: inTestRunner(burgerPlay),
};
