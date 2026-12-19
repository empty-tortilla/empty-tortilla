import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing } from 'lit';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Display/Spoiler',
  component: 'empty-tortilla-spoiler',
  tags: ['autodocs'],
  args: {
    blurRadius: 8,
    label: 'Spoiler',
    reHideable: true,
    onEmptyTortillaSpoilerChange: fn(),
    onEmptyTortillaSpoilerReveal: fn(),
    onEmptyTortillaSpoilerHide: fn(),
  },
  argTypes: {
    revealed: { control: 'boolean' },
    defaultRevealed: { control: 'boolean' },
    label: { control: 'text' },
    blurRadius: { control: { type: 'range', min: 0, max: 24, step: 1 } },
    reHideable: { control: 'boolean' },
    outerClass: { control: 'text' },
    triggerClass: { control: 'text' },
    contentClass: { control: 'text' },
  },
};
export default meta;
type Story = StoryObj;

const SECRET = html`<p style="margin:0;font-size:14px;line-height:1.6">The butler did it.</p>`;

/**
 * Every prop bound through args so any story's Controls panel works.
 * `hostStyle` is the host element's own box (none on the bare Default).
 */
const spoiler = (
  args: Record<string, any>,
  content: unknown,
  trigger: unknown = '',
  hostStyle?: string,
) => html`
  <empty-tortilla-spoiler
    .revealed=${args.revealed}
    .defaultRevealed=${args.defaultRevealed}
    .label=${args.label ?? 'Spoiler'}
    .blurRadius=${args.blurRadius ?? 8}
    .reHideable=${args.reHideable ?? true}
    .outerClass=${args.outerClass}
    .triggerClass=${args.triggerClass}
    .contentClass=${args.contentClass}
    @emptyTortillaSpoilerChange=${args.onEmptyTortillaSpoilerChange}
    @emptyTortillaSpoilerReveal=${args.onEmptyTortillaSpoilerReveal}
    @emptyTortillaSpoilerHide=${args.onEmptyTortillaSpoilerHide}
    style=${hostStyle || nothing}
  >
    ${trigger}${content}
  </empty-tortilla-spoiler>
`;

/** Every story but the Default: a block by default, inline for a spoiler set in a sentence. */
const renderSpoiler = (
  args: Record<string, any>,
  content: unknown = SECRET,
  trigger: unknown = '',
  hostStyle = 'display:block;max-width:420px',
) => spoiler(args, content, trigger, hostStyle);

const content = (el: HTMLElement) => el.querySelector<HTMLElement>('[data-part="content"]')!;

/**
 * Bare by design: the trigger and the text with no styles. The blur is the component's own
 * (it is what conceals the text), so it shows anyway. Click to reveal; click "Spoiler" again to
 * blur it again (its `aria-expanded` says which).
 */
export const Default: Story = {
  render: (args) => spoiler(args, html`<p>The butler did it.</p>`),
  play: inTestRunner(async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    expect(getComputedStyle(content(canvasElement)).filter).toContain('blur');
    await userEvent.click(canvas.getByRole('button'));
    await waitFor(() => expect(getComputedStyle(content(canvasElement)).filter).toBe('none'));
    expect(args.onEmptyTortillaSpoilerReveal).toHaveBeenCalled();
  }),
};

/**
 * The point of the component. A blur is a paint effect: on its own it leaves the text readable
 * by a screen reader, tabbable, and selectable-and-copyable. All three are closed while
 * concealed, and all three reopen on reveal.
 */
export const HiddenNotJustBlurred: Story = {
  name: 'Hidden, not just blurred',
  render: (args) =>
    renderSpoiler(
      args,
      html`<p style="margin:0;font-size:14px;line-height:1.6">
        The butler did it — <a href="#end">see chapter 12</a>.
      </p>`,
    ),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const el = content(canvasElement);
    expect(el.hasAttribute('inert')).toBe(true);
    expect(el.getAttribute('aria-hidden')).toBe('true');
    expect(getComputedStyle(el).userSelect).toBe('none');

    // The link inside is genuinely unreachable, not merely blurry: tabbing from the trigger
    // must not land on it.
    const button = canvas.getByRole('button');
    button.focus();
    await userEvent.tab();
    expect(canvasElement.querySelector('a')).not.toBe(document.activeElement);

    await userEvent.click(button);
    await waitFor(() => expect(el.hasAttribute('inert')).toBe(false));
    expect(el.getAttribute('aria-hidden')).toBeNull();
  }),
};

/**
 * The same spoiler as Default, showing the click target: while concealed, the reveal button
 * covers the whole blurred area, so a click anywhere on it reveals — there is no small button
 * to hunt for.
 */
export const ClickAnywhere: Story = {
  name: 'Click anywhere on the blur',
  render: (args) => renderSpoiler(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const button = canvasElement.querySelector<HTMLElement>('[data-part="trigger"]')!;
    const root = canvasElement.querySelector<HTMLElement>(
      '[data-empty-tortilla-component-name="spoiler"]',
    )!;
    // While concealed the trigger covers the whole area, so there is no small target to find.
    const b = button.getBoundingClientRect();
    const r = root.getBoundingClientRect();
    expect(Math.round(b.width)).toBeGreaterThanOrEqual(Math.round(r.width) - 2);
    expect(Math.round(b.height)).toBeGreaterThanOrEqual(Math.round(r.height) - 2);
  }),
};

/**
 * The same spoiler as Default, by keyboard: Tab to it and press Enter (or Space) to reveal,
 * then Enter again to blur it again. The label stays "Spoiler"; `aria-expanded` says the state.
 */
export const Keyboard: Story = {
  render: (args) => renderSpoiler(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const button = canvas.getByRole('button');
    button.focus();
    expect(button).toHaveAttribute('aria-expanded', 'false');
    await userEvent.keyboard('{Enter}');
    await waitFor(() =>
      expect(canvas.getByRole('button')).toHaveAttribute('aria-expanded', 'true'),
    );
    canvas.getByRole('button').focus();
    await userEvent.keyboard('{Enter}');
    await waitFor(() =>
      expect(canvas.getByRole('button')).toHaveAttribute('aria-expanded', 'false'),
    );
  }),
};

export const OneWay: Story = {
  name: 'Reveal once, no way back',
  args: { reHideable: false, label: 'Reveal answer' },
  render: (args) => renderSpoiler(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button'));
    // A button that can no longer do anything is worse in the tab order than no button.
    await waitFor(() => expect(canvas.queryByRole('button')).not.toBeInTheDocument());
  }),
};

export const BlurStrength: Story = {
  name: 'Blur strength',
  args: { blurRadius: 18 },
  render: (args) => renderSpoiler(args),
  play: inTestRunner(async ({ canvasElement }) => {
    expect(getComputedStyle(content(canvasElement)).filter).toBe('blur(18px)');
  }),
};

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    label: 'Ending',
    blurRadius: 10,
    outerClass: 'max-w-md font-sans',
    // Two looks off the one class string: a dashed plate over the blur while concealed, a
    // small button above the text once revealed (one label; `aria-expanded` says the state).
    triggerClass:
      'cursor-pointer border border-line-strong font-medium text-fg motion-safe:transition-[background-color,border-color] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-[state=concealed]:grid data-[state=concealed]:place-items-center data-[state=concealed]:rounded-lg data-[state=concealed]:border-dashed data-[state=concealed]:text-xs data-[state=concealed]:font-semibold data-[state=concealed]:uppercase data-[state=concealed]:tracking-wider data-[state=concealed]:backdrop-blur-[2px] data-[state=concealed]:hover:border-accent data-[state=revealed]:mb-2 data-[state=revealed]:inline-flex data-[state=revealed]:h-8 data-[state=revealed]:items-center data-[state=revealed]:rounded-md data-[state=revealed]:bg-surface data-[state=revealed]:px-3 data-[state=revealed]:text-xs data-[state=revealed]:hover:bg-muted',
    // Dimmed as well as blurred while concealed, so the label on the plate stays readable.
    contentClass:
      'rounded-lg border border-line bg-surface p-5 text-sm leading-relaxed text-fg shadow-sm motion-safe:transition-[filter,opacity] motion-safe:duration-200 data-[state=concealed]:opacity-40',
  },
  render: (args) =>
    renderSpoiler(
      args,
      html`
        <p class="m-0 mb-2 text-xs font-semibold uppercase tracking-wider text-fg-subtle">
          Chapter 14
        </p>
        <p class="m-0">
          The butler had been in the conservatory the whole evening — the letter proved it, and the
          letter was in his own hand.
        </p>
      `,
    ),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const button = canvas.getByRole('button');
    expect(button.className).toContain('backdrop-blur');
    await userEvent.click(button);
    await waitFor(() =>
      expect(getComputedStyle(canvas.getByRole('button')).position).toBe('static'),
    );
  }),
};

export const CssStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  args: { label: 'Ending', blurRadius: 10 },
  render: (args) => html`
    <style>
      .sp[data-empty-tortilla-component-name='spoiler'] {
        max-width: 28rem;
        font-family: ui-sans-serif, system-ui, sans-serif;
      }
      .sp [data-part='content'] {
        box-sizing: border-box;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-sm);
        padding: 20px;
        font-size: 14px;
        line-height: 1.625;
        color: var(--demo-fg);
      }
      /* Dimmed as well as blurred while concealed, so the label on the plate stays readable. */
      .sp [data-part='content'][data-state='concealed'] {
        opacity: 0.4;
      }
      .sp [data-part='content'] p {
        margin: 0;
      }
      .sp [data-part='content'] .sp-eyebrow {
        margin-bottom: 8px;
        font-size: 12px;
        line-height: 16px;
        font-weight: 600;
        letter-spacing: 0.05em;
        text-transform: uppercase;
        color: var(--demo-fg-subtle);
      }
      .sp [data-part='trigger'] {
        box-sizing: border-box;
        border: 1px solid var(--demo-line-strong);
        font: inherit;
        font-weight: 500;
        color: var(--demo-fg);
        cursor: pointer;
      }
      /* Concealed: a dashed plate over the blur, so it reads as "there is something here"
         rather than as a rendering fault. */
      .sp [data-part='trigger'][data-state='concealed'] {
        display: grid;
        place-items: center;
        border-style: dashed;
        border-radius: var(--demo-radius-lg);
        background: transparent;
        backdrop-filter: blur(2px);
        font-size: 12px;
        line-height: 16px;
        font-weight: 600;
        letter-spacing: 0.05em;
        text-transform: uppercase;
      }
      .sp [data-part='trigger'][data-state='concealed']:hover {
        border-color: var(--demo-accent);
      }
      .sp [data-part='trigger']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      /* Revealed: the plate becomes a small, quiet button above the text, the same label. */
      .sp [data-part='trigger'][data-state='revealed'] {
        display: inline-flex;
        align-items: center;
        height: 32px;
        margin: 0 0 8px;
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
        padding: 0 12px;
        font-size: 12px;
        line-height: 16px;
      }
      .sp [data-part='trigger'][data-state='revealed']:hover {
        background: var(--demo-muted);
      }
      @media (prefers-reduced-motion: no-preference) {
        .sp [data-part='content'] {
          transition:
            filter 200ms ease,
            opacity 200ms ease;
        }
        .sp [data-part='trigger'] {
          transition:
            background-color 150ms ease,
            border-color 150ms ease;
        }
      }
    </style>
    ${renderSpoiler(
      { ...args, outerClass: 'sp' },
      html`
        <p class="sp-eyebrow">Chapter 14</p>
        <p>
          The butler had been in the conservatory the whole evening — the letter proved it, and the
          letter was in his own hand.
        </p>
      `,
    )}
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // The two states are separately targetable, which is what makes the plate/pill swap
    // possible at all from CSS alone.
    expect(getComputedStyle(canvas.getByRole('button')).textTransform).toBe('uppercase');
    await userEvent.click(canvas.getByRole('button'));
    await waitFor(() =>
      expect(getComputedStyle(canvas.getByRole('button')).textTransform).toBe('none'),
    );
  }),
};

/**
 * The shape most people picture: a short spoiler set inline in a sentence, blacked out until
 * clicked. It is `display: inline` on the host, so it flows with the text rather than
 * breaking the paragraph. One-way: once read, no control is left behind mid-sentence.
 */
const INLINE_PROSE_TEXT = html`<span>the lighthouse keeper had never existed</span>`;

export const TailwindInlineInProse: Story = {
  name: 'Tailwind — Inline in prose',
  parameters: { tailwind: true },
  args: {
    label: 'spoiler',
    blurRadius: 5,
    reHideable: false,
    // The block padding makes the bar, and the trigger covering it, 24 px tall.
    outerClass: 'inline py-0.5',
    // Redacted: the text takes the colour of the bar it sits on — the control-edge grey,
    // which stands out from the page in both themes without turning into a white slab.
    contentClass:
      'inline rounded-sm bg-line-strong px-1 py-0.5 text-line-strong motion-safe:transition-colors data-[state=revealed]:bg-emphasis data-[state=revealed]:text-fg',
    triggerClass:
      'cursor-pointer rounded-sm border-0 bg-transparent p-0 text-transparent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-[state=revealed]:hidden',
  },
  render: (args) => html`
    <p class="m-0 max-w-[46ch] font-sans text-sm leading-7 text-fg">
      She read the last page twice before she understood:
      ${renderSpoiler(args, INLINE_PROSE_TEXT, '', 'display:inline')} — and the rest of the book
      rearranged itself around it.
    </p>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(content(canvasElement).hasAttribute('inert')).toBe(true);
    await userEvent.click(canvas.getByRole('button'));
    await waitFor(() => expect(content(canvasElement).hasAttribute('inert')).toBe(false));
    expect(canvas.queryByRole('button')).not.toBeInTheDocument();
  }),
};

export const InlineInProse: Story = {
  name: 'CSS — Inline in prose',
  parameters: { tailwind: false },
  args: {
    label: 'spoiler',
    blurRadius: 5,
    reHideable: false,
    outerClass: 'inline-sp',
  },
  render: (args) => html`
    <style>
      .sp-prose {
        margin: 0;
        max-width: 46ch;
        font-family: ui-sans-serif, system-ui, sans-serif;
        font-size: 14px;
        line-height: 28px;
        color: var(--demo-fg);
      }
      /* The block padding makes the bar, and the trigger covering it, 24 px tall. */
      .sp-prose .inline-sp[data-empty-tortilla-component-name='spoiler'] {
        display: inline;
        padding-block: 2px;
      }
      /* Redacted: the text takes the colour of the bar it sits on. The bar is the control-edge
         grey, which stands out from the page in both themes without turning into a white slab
         in the dark one. */
      .sp-prose .inline-sp [data-part='content'] {
        display: inline;
        border-radius: var(--demo-radius-sm);
        background: var(--demo-line-strong);
        color: var(--demo-line-strong);
        padding: 2px 4px;
      }
      .sp-prose .inline-sp [data-part='content'][data-state='revealed'] {
        background: var(--demo-emphasis);
        color: var(--demo-fg);
      }
      .sp-prose .inline-sp [data-part='trigger'][data-state='concealed'] {
        border: 0;
        border-radius: var(--demo-radius-sm);
        padding: 0;
        background: transparent;
        font: inherit;
        color: transparent;
        cursor: pointer;
      }
      .sp-prose .inline-sp [data-part='trigger']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .sp-prose .inline-sp [data-part='trigger'][data-state='revealed'] {
        display: none;
      }
      @media (prefers-reduced-motion: no-preference) {
        .sp-prose .inline-sp [data-part='content'] {
          transition: color 160ms ease;
        }
      }
    </style>
    <p class="sp-prose">
      She read the last page twice before she understood:
      ${renderSpoiler(args, INLINE_PROSE_TEXT, '', 'display:inline')} — and the rest of the book
      rearranged itself around it.
    </p>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const el = content(canvasElement);
    // Redacted: the text is the same colour as its background, and unreachable besides.
    expect(el.hasAttribute('inert')).toBe(true);
    await userEvent.click(canvas.getByRole('button'));
    await waitFor(() => expect(content(canvasElement).hasAttribute('inert')).toBe(false));
    // One-way inline: no lingering control mid-sentence once it has been read.
    expect(canvas.queryByRole('button')).not.toBeInTheDocument();
  }),
};

/**
 * A content warning, where the concealed thing is a picture rather than a sentence — and where
 * the reason for concealment has to be readable *before* the reveal, not after.
 */
export const ContentWarning: Story = {
  name: 'Content warning',
  args: { label: 'Sensitive image', blurRadius: 16 },
  render: (args) => html`
    <style>
      .cw[data-empty-tortilla-component-name='spoiler'] {
        max-width: 360px;
        font-family: ui-sans-serif, system-ui, sans-serif;
      }
      .cw [data-part='content'] {
        overflow: hidden;
        border-radius: var(--demo-radius-lg);
      }
      /* Dimmed as well as blurred while concealed, so the reason stays readable over any
         picture. */
      .cw [data-part='content'][data-state='concealed'] {
        opacity: 0.35;
      }
      /* A stand-in for the photograph, painted from the theme so its caption stays readable. */
      .cw [data-part='content'] .plate {
        display: grid;
        place-items: center;
        min-height: 200px;
        background: linear-gradient(
          135deg,
          var(--demo-danger),
          var(--demo-warning) 55%,
          var(--demo-success)
        );
        color: var(--demo-on-danger);
        font-size: 13px;
        letter-spacing: 0.04em;
      }
      .cw [data-part='trigger'] {
        box-sizing: border-box;
        font: inherit;
        color: var(--demo-fg);
        cursor: pointer;
      }
      .cw [data-part='trigger'][data-state='concealed'] {
        display: grid;
        place-items: center;
        gap: 6px;
        border: 1px dashed var(--demo-line-strong);
        border-radius: var(--demo-radius-lg);
        padding: 8px 16px;
        background: transparent;
        font-size: 13px;
        font-weight: 600;
      }
      .cw [data-part='trigger']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .cw [data-part='trigger'][data-state='revealed'] {
        display: inline-flex;
        align-items: center;
        height: 32px;
        margin: 0 0 8px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
        padding: 0 12px;
        font-size: 12px;
        line-height: 16px;
        font-weight: 500;
      }
      .cw [data-part='trigger'][data-state='revealed']:hover {
        background: var(--demo-muted);
      }
    </style>
    ${renderSpoiler({ ...args, outerClass: 'cw' }, html`<div class="plate">the photograph</div>`)}
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // The label states *why* it is hidden, and it is on the button — so it is announced
    // before the reveal rather than describing something already on screen.
    const button = canvas.getByRole('button', { name: /sensitive image/i });
    expect(button).toBeInTheDocument();
    await userEvent.click(button);
    // One name in both states: the state is `aria-expanded`'s to say.
    await waitFor(() =>
      expect(canvas.getByRole('button', { name: /sensitive image/i })).toHaveAttribute(
        'aria-expanded',
        'true',
      ),
    );
  }),
};

/**
 * Any element or component can be the trigger. It does not have to be focusable itself — the
 * click handler and `aria-expanded`/`aria-controls` are wired to the real focusable descendant
 * inside it, so a wrapper component works.
 *
 * A custom trigger sits in normal flow above the content rather than covering the blur:
 * covering it is a sensible default for a bare button, not something to impose on a component
 * that has its own box.
 */
export const CustomTriggerTailwind: Story = {
  name: 'Tailwind — Custom trigger',
  parameters: { tailwind: true },
  args: { blurRadius: 12 },
  render: (args) => html`
    <div class="max-w-md font-sans">
      <div class="overflow-hidden rounded-lg border border-line bg-surface shadow-sm">
        <div
          class="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3"
        >
          <div>
            <p class="m-0 text-xs font-semibold uppercase tracking-wider text-fg-subtle">
              Compensation
            </p>
            <p class="m-0 text-sm font-medium text-fg">Senior Engineer · Band 4</p>
          </div>
          ${renderSpoiler(
            args,
            html`<div class="grid gap-1 rounded-lg bg-subtle px-4 py-3 text-end tabular-nums">
              <p class="m-0 text-xl font-semibold tracking-tight text-fg">£96,400</p>
              <p class="m-0 text-xs text-fg-subtle">+ 12% bonus target</p>
            </div>`,
            // The mark comes off the trigger's own aria-expanded, which the component keeps
            // current: a hollow ring while concealed, a filled green dot once revealed.
            html`<empty-tortilla-button
              slot="trigger"
              id="tw-trigger"
              label="Show salary"
              outer-class="mb-2 inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-md border border-line-strong bg-surface px-3 text-xs font-medium text-fg motion-safe:transition-[background-color] hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring before:size-2 before:shrink-0 before:rounded-full before:border-[1.5px] before:border-fg-subtle before:content-[''] aria-expanded:before:border-success aria-expanded:before:bg-success [&>[data-part]:empty]:hidden"
            ></empty-tortilla-button>`,
          )}
        </div>
        <p class="m-0 px-5 py-3 text-[13px] leading-relaxed text-fg-subtle">
          Visible to the hiring panel only. Revealing is recorded in the audit log.
        </p>
      </div>
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    // The composed component is a wrapper: the aria lands on the real <button> inside it.
    const inner = canvasElement.querySelector<HTMLElement>('#tw-trigger button')!;
    expect(inner).toHaveAttribute('aria-expanded', 'false');
    expect(inner.getAttribute('aria-controls')).toBeTruthy();
    // …and the built-in button was not rendered alongside it.
    expect(canvasElement.querySelector('[data-part="trigger"]')).toBeNull();

    const el = content(canvasElement);
    expect(el.hasAttribute('inert')).toBe(true);
    await userEvent.click(inner);
    await waitFor(() => expect(el.hasAttribute('inert')).toBe(false));
    await waitFor(() =>
      expect(canvasElement.querySelector('#tw-trigger button')).toHaveAttribute(
        'aria-expanded',
        'true',
      ),
    );
  }),
};

export const CustomTriggerCss: Story = {
  name: 'CSS — Custom trigger',
  parameters: { tailwind: false },
  args: { blurRadius: 12 },
  render: (args) => html`
    <style>
      .ct-card {
        box-sizing: border-box;
        max-width: 28rem;
        overflow: hidden;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-sm);
        font-family: ui-sans-serif, system-ui, sans-serif;
        line-height: 1.5;
      }
      .ct-card .ct-head {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 12px 20px;
        border-bottom: 1px solid var(--demo-line);
      }
      .ct-card .ct-eyebrow {
        margin: 0;
        font-size: 12px;
        line-height: 16px;
        font-weight: 600;
        letter-spacing: 0.05em;
        text-transform: uppercase;
        color: var(--demo-fg-subtle);
      }
      .ct-card .ct-title {
        margin: 0;
        font-size: 14px;
        line-height: calc(20 / 14);
        font-weight: 500;
        color: var(--demo-fg);
      }
      .ct-card .ct-note {
        margin: 0;
        padding: 12px 20px;
        font-size: 13px;
        line-height: 1.625;
        color: var(--demo-fg-subtle);
      }
      .ct-card .ct-amount {
        display: grid;
        gap: 4px;
        border-radius: var(--demo-radius-lg);
        background: var(--demo-subtle);
        padding: 12px 16px;
        text-align: end;
        font-variant-numeric: tabular-nums;
      }
      .ct-card .ct-amount strong {
        font-size: 20px;
        line-height: calc(28 / 20);
        font-weight: 600;
        letter-spacing: -0.025em;
        color: var(--demo-fg);
      }
      .ct-card .ct-amount span {
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }

      /* The slotted trigger is styled entirely by the consumer — the component only wires
         behaviour and ARIA onto it, and never imposes position or layout. */
      .ct-card .ct-trigger {
        display: inline-flex;
        flex-shrink: 0;
        align-items: center;
        gap: 6px;
        box-sizing: border-box;
        height: 32px;
        margin: 0 0 8px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
        padding: 0 12px;
        font: inherit;
        font-size: 12px;
        line-height: calc(16 / 12);
        font-weight: 500;
        color: var(--demo-fg);
        cursor: pointer;
      }
      .ct-card .ct-trigger:hover {
        background: var(--demo-muted);
      }
      .ct-card .ct-trigger:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      /* State comes off the trigger's own aria-expanded, which the component keeps current —
         no extra class or prop needed on the consumer's side. The mark changes shape as well
         as colour: a hollow ring while concealed, a filled dot once revealed. */
      .ct-card .ct-trigger::before {
        content: '';
        box-sizing: border-box;
        flex-shrink: 0;
        width: 8px;
        height: 8px;
        border: 1.5px solid var(--demo-fg-subtle);
        border-radius: 9999px;
      }
      .ct-card .ct-trigger[aria-expanded='true']::before {
        border-color: var(--demo-success);
        background: var(--demo-success);
      }
      @media (prefers-reduced-motion: no-preference) {
        .ct-card .ct-trigger {
          transition: background-color 150ms ease;
        }
      }
    </style>
    <div class="ct-card">
      <div class="ct-head">
        <div>
          <p class="ct-eyebrow">Compensation</p>
          <p class="ct-title">Senior Engineer · Band 4</p>
        </div>
        ${renderSpoiler(
          args,
          html`<div class="ct-amount">
            <strong>£96,400</strong>
            <span>+ 12% bonus target</span>
          </div>`,
          html`<button class="ct-trigger" slot="trigger" id="css-trigger" type="button">
            Show salary
          </button>`,
        )}
      </div>
      <p class="ct-note">
        Visible to the hiring panel only. Revealing is recorded in the audit log.
      </p>
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const trigger = canvasElement.querySelector<HTMLElement>('#css-trigger')!;
    // A plain <button> is focusable itself, so the ARIA goes straight onto it.
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(canvasElement.querySelector('[data-part="trigger"]')).toBeNull();
    // Nothing positional is imposed on an element the consumer owns.
    expect(getComputedStyle(trigger).position).toBe('static');

    await userEvent.click(trigger);
    await waitFor(() =>
      expect(canvasElement.querySelector('#css-trigger')).toHaveAttribute('aria-expanded', 'true'),
    );
    await waitFor(() => expect(content(canvasElement).hasAttribute('inert')).toBe(false));
  }),
};
