import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Overlay/Collapsible',
  component: 'empty-tortilla-collapsible',
  tags: ['autodocs'],
  args: {
    disableAnimations: false,
    disabled: false,
    hiddenUntilFound: false,
    syncHash: false,
    manual: false,
    triggerText: 'Show details',
    onEmptyTortillaCollapsibleOpen: fn(),
    onEmptyTortillaCollapsibleClose: fn(),
  },
  argTypes: {
    open: { control: 'boolean' },
    defaultOpen: { control: 'boolean' },
    disabled: { control: 'boolean' },
    hiddenUntilFound: { control: 'boolean' },
    // Needs an `id` on the host; the fragment is read on load and on hashchange.
    syncHash: { control: 'boolean' },
    triggerText: { control: 'text' },
    disableAnimations: { control: 'boolean' },
    manual: { control: 'boolean' },
    // 1-6 wraps the trigger in role="heading" with that aria-level; unset (or 0) renders none.
    headingLevel: { control: { type: 'number', min: 0, max: 6, step: 1 } },
    outerClass: { control: 'text' },
    headingClass: { control: 'text' },
    triggerClass: { control: 'text' },
    triggerIconClass: { control: 'text' },
    contentClass: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

/**
 * The styled stories' chevrons: a 16px stroke icon put straight into the `trigger-icon` slot, a
 * block box so it centres on the label line (a text glyph sits on the baseline instead). The
 * part around it rotates with `data-state`.
 */
const chevron = (d: string) =>
  html`<svg
    slot="trigger-icon"
    aria-hidden="true"
    viewBox="0 0 16 16"
    width="16"
    height="16"
    fill="none"
    stroke="currentColor"
    stroke-width="1.5"
    stroke-linecap="round"
    stroke-linejoin="round"
    style="display:block"
  >
    <path d=${d} />
  </svg>`;
const CHEVRON_DOWN = chevron('m4 6 4 4 4-4');
const CHEVRON_UP = chevron('m4 10 4-4 4 4');

// ── Default ────────────────────────────────────────────────────────────────

/**
 * Bare by design: a trigger button and a panel with no classes and no stylesheet. The panel shows
 * and hides; nothing animates.
 */
export const Default: Story = {
  args: { triggerText: 'Show details' },
  render: (args) => html`
    <empty-tortilla-collapsible
      .open=${args.open}
      .defaultOpen=${args.defaultOpen}
      ?disabled=${Boolean(args.disabled)}
      .hiddenUntilFound=${Boolean(args.hiddenUntilFound)}
      .syncHash=${Boolean(args.syncHash)}
      .triggerText=${args.triggerText ?? 'Show details'}
      ?disable-animations=${Boolean(args.disableAnimations)}
      ?manual=${Boolean(args.manual)}
      .outerClass=${args.outerClass}
      .headingLevel=${args.headingLevel}
      .headingClass=${args.headingClass}
      .triggerClass=${args.triggerClass}
      .triggerIconClass=${args.triggerIconClass}
      .contentClass=${args.contentClass}
      @emptyTortillaCollapsibleOpen="${args.onEmptyTortillaCollapsibleOpen}"
      @emptyTortillaCollapsibleClose="${args.onEmptyTortillaCollapsibleClose}"
    >
      <p>This panel is revealed when the trigger is activated.</p>
    </empty-tortilla-collapsible>
  `,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const btn = canvas.getByRole('button', { name: /show details/i });
    await userEvent.click(btn);
    expect(args.onEmptyTortillaCollapsibleOpen).toHaveBeenCalled();
  }),
};

// ── Disabled ───────────────────────────────────────────────────────────────

export const Disabled: Story = {
  args: { triggerText: 'Disabled', disabled: true },
  render: (args) => html`
    <empty-tortilla-collapsible
      .open=${args.open}
      .defaultOpen=${args.defaultOpen}
      ?disabled=${args.disabled ?? true}
      .hiddenUntilFound=${Boolean(args.hiddenUntilFound)}
      .syncHash=${Boolean(args.syncHash)}
      .triggerText=${args.triggerText ?? 'Disabled'}
      ?disable-animations=${Boolean(args.disableAnimations)}
      ?manual=${Boolean(args.manual)}
      .outerClass=${args.outerClass}
      .headingLevel=${args.headingLevel}
      .headingClass=${args.headingClass}
      .triggerClass=${args.triggerClass}
      .triggerIconClass=${args.triggerIconClass}
      .contentClass=${args.contentClass}
      @emptyTortillaCollapsibleOpen="${args.onEmptyTortillaCollapsibleOpen}"
      @emptyTortillaCollapsibleClose="${args.onEmptyTortillaCollapsibleClose}"
    >
      <p>Never shown.</p>
    </empty-tortilla-collapsible>
  `,
};

// ── Tailwind styled ────────────────────────────────────────────────────────

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    triggerText: 'What is headless UI?',
    outerClass: 'overflow-hidden rounded-lg border border-line',
    triggerClass:
      'flex w-full cursor-pointer items-center justify-between bg-subtle px-4 py-3 text-start text-sm font-medium text-fg hover:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring',
    triggerIconClass:
      'ms-2 flex shrink-0 text-fg-muted motion-safe:transition-transform data-[state=open]:rotate-180',
    contentClass: 'border-t border-line bg-surface px-4 py-3 text-sm text-fg-muted',
  },
  render: (args) => html`
    <div class="w-80 max-w-full">
      <empty-tortilla-collapsible
        .open=${args.open}
        .defaultOpen=${args.defaultOpen}
        ?disabled=${Boolean(args.disabled)}
        .hiddenUntilFound=${Boolean(args.hiddenUntilFound)}
        .syncHash=${Boolean(args.syncHash)}
        .triggerText=${args.triggerText ?? 'What is headless UI?'}
        ?disable-animations=${Boolean(args.disableAnimations)}
        ?manual=${Boolean(args.manual)}
        .outerClass=${args.outerClass ?? 'overflow-hidden rounded-lg border border-line'}
        .headingLevel=${args.headingLevel}
        .headingClass=${args.headingClass}
        .triggerClass=${args.triggerClass ??
        'flex w-full cursor-pointer items-center justify-between bg-subtle px-4 py-3 text-start text-sm font-medium text-fg hover:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring'}
        .triggerIconClass=${args.triggerIconClass ??
        'ms-2 flex shrink-0 text-fg-muted motion-safe:transition-transform data-[state=open]:rotate-180'}
        .contentClass=${args.contentClass ??
        'border-t border-line bg-surface px-4 py-3 text-sm text-fg-muted'}
        @emptyTortillaCollapsibleOpen="${args.onEmptyTortillaCollapsibleOpen}"
        @emptyTortillaCollapsibleClose="${args.onEmptyTortillaCollapsibleClose}"
      >
        ${CHEVRON_DOWN}
        <p class="m-0">Headless UI ships behavior and accessibility without prescribing styles.</p>
      </empty-tortilla-collapsible>
    </div>
  `,
};

// ── CSS styled ─────────────────────────────────────────────────────────────

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  args: { triggerText: 'Show details' },
  render: (args) => html`
    <style>
      .css-dsc-demo {
        width: 320px;
        max-width: 100%;
        font-size: 14px;
        line-height: 20px;
      }
      .css-dsc-demo [data-empty-tortilla-component-name='collapsible'] {
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        overflow: hidden;
      }
      .css-dsc-demo [data-part='trigger'] {
        display: flex;
        align-items: center;
        justify-content: space-between;
        box-sizing: border-box;
        width: 100%;
        margin: 0;
        padding: 12px 16px;
        border: 0;
        background: var(--demo-subtle);
        color: var(--demo-fg);
        font: inherit;
        font-weight: 500;
        text-align: start;
        cursor: pointer;
      }
      .css-dsc-demo [data-part='trigger']:hover {
        background: var(--demo-muted);
      }
      .css-dsc-demo [data-part='trigger']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      .css-dsc-demo [data-part='content'] {
        padding: 12px 16px;
        border-top: 1px solid var(--demo-line);
        background: var(--demo-surface);
        color: var(--demo-fg-muted);
      }
      .css-dsc-demo [data-part='trigger-icon'] {
        display: flex;
        flex-shrink: 0;
        margin-inline-start: 8px;
        color: var(--demo-fg-muted);
      }
      .css-dsc-demo [data-part='trigger-icon'][data-state='open'] {
        transform: rotate(180deg);
      }
      @media (prefers-reduced-motion: no-preference) {
        .css-dsc-demo [data-part='trigger-icon'] {
          transition: transform 150ms ease;
        }
      }
    </style>
    <div class="css-dsc-demo">
      <empty-tortilla-collapsible
        .open=${args.open}
        .defaultOpen=${args.defaultOpen}
        ?disabled=${Boolean(args.disabled)}
        .hiddenUntilFound=${Boolean(args.hiddenUntilFound)}
        .syncHash=${Boolean(args.syncHash)}
        .triggerText=${args.triggerText ?? 'Show details'}
        ?disable-animations=${Boolean(args.disableAnimations)}
        ?manual=${Boolean(args.manual)}
        .outerClass=${args.outerClass}
        .headingLevel=${args.headingLevel}
        .headingClass=${args.headingClass}
        .triggerClass=${args.triggerClass}
        .triggerIconClass=${args.triggerIconClass}
        .contentClass=${args.contentClass}
        @emptyTortillaCollapsibleOpen="${args.onEmptyTortillaCollapsibleOpen}"
        @emptyTortillaCollapsibleClose="${args.onEmptyTortillaCollapsibleClose}"
      >
        ${CHEVRON_DOWN}
        <p style="margin:0">Simple CSS-styled collapsible.</p>
      </empty-tortilla-collapsible>
    </div>
  `,
};

// ── Sticky safety tray (a collapsible pinned to the bottom) ───────────────────────────────
// Pharma sites keep the Important Safety Information in view: a tray pinned to the bottom of
// the viewport (position: sticky here — `affix` pins to the top only), collapsed to a summary
// line, expanding to the full text over the page.

const ISI_TEXT = [
  'Do not take with grapefruit juice or if you have severe liver problems.',
  'Tell your doctor about all medicines you take, including supplements.',
  'Common side effects include headache, nausea and dizziness. If any effect lasts or worsens, tell your doctor promptly.',
];

const safetyTray = (args: Record<string, any>, classes: Record<string, string>) => html`
  <div class=${classes.page ?? 'isi-page'}>
    <p class=${classes.copy ?? ''}>
      Scroll this page: the safety tray stays pinned to the bottom edge, collapsed to its summary
      until it is expanded.
    </p>
    ${Array.from({ length: 6 }, () => html`<p class=${classes.copy ?? ''}>Body copy.</p>`)}
    <div class=${classes.tray ?? 'isi-tray'}>
      <empty-tortilla-collapsible
        .open=${args.open}
        .defaultOpen=${args.defaultOpen}
        ?disabled=${Boolean(args.disabled)}
        .hiddenUntilFound=${Boolean(args.hiddenUntilFound)}
        .syncHash=${Boolean(args.syncHash)}
        .triggerText=${args.triggerText ?? 'Important safety information'}
        ?disable-animations=${Boolean(args.disableAnimations)}
        ?manual=${Boolean(args.manual)}
        .outerClass=${args.outerClass}
        .headingLevel=${args.headingLevel}
        .headingClass=${args.headingClass}
        .triggerClass=${args.triggerClass}
        .triggerIconClass=${args.triggerIconClass}
        .contentClass=${args.contentClass}
        @emptyTortillaCollapsibleOpen="${args.onEmptyTortillaCollapsibleOpen}"
        @emptyTortillaCollapsibleClose="${args.onEmptyTortillaCollapsibleClose}"
      >
        <!-- The title in a span of its own, so the hover underline marks the words and not the
             chevron beside them (an underline on the button reaches every child). -->
        <span slot="trigger" class=${classes.title ?? 'isi-title'}
          >${args.triggerText ?? 'Important safety information'}</span
        >
        ${CHEVRON_UP}
        <!-- The scrolling box is focusable so keyboard users can scroll it (WCAG 2.1.1). -->
        <div
          class=${classes.scroll ?? 'isi-scroll'}
          tabindex="0"
          role="region"
          aria-label="Safety information text"
        >
          ${ISI_TEXT.map((t) => html`<p class=${classes.line ?? ''}>${t}</p>`)}
        </div>
      </empty-tortilla-collapsible>
    </div>
  </div>
`;

const trayPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const trigger = canvas.getByRole('button', { name: /important safety information/i });
  await userEvent.click(trigger);
  await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'true'));
  expect(canvas.getByText(/grapefruit/)).toBeVisible();
};

export const TailwindSafetyTray: Story = {
  name: 'Tailwind — Sticky safety tray',
  parameters: { tailwind: true },
  args: {
    triggerText: 'Important safety information',
    outerClass: 'border-t border-warning bg-warning-soft text-fg',
    triggerClass:
      'group flex w-full cursor-pointer items-center justify-between px-4 py-2 text-start text-sm font-semibold uppercase tracking-wide text-warning-fg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring',
    triggerIconClass:
      'ms-2 flex shrink-0 motion-safe:transition-transform data-[state=open]:rotate-180',
    contentClass: 'px-4 pb-3 text-sm',
  },
  render: (args) =>
    safetyTray(args, {
      page: 'relative h-64 w-full max-w-lg overflow-y-auto rounded-lg border border-line',
      copy: 'px-4 py-2 text-sm text-fg-muted',
      tray: 'sticky bottom-0',
      title: 'group-hover:underline group-hover:underline-offset-3',
      scroll:
        'max-h-40 overflow-y-auto rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
      line: 'mb-2',
    }),
  play: inTestRunner(trayPlay),
};

export const CSSSafetyTray: Story = {
  name: 'CSS — Sticky safety tray',
  parameters: { tailwind: false },
  args: { triggerText: 'Important safety information', outerClass: 'isi-box' },
  render: (args) => html`
    <style>
      .isi-page {
        position: relative;
        box-sizing: border-box;
        width: 100%;
        max-width: 32rem;
        height: 16rem;
        overflow-y: auto;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
      }
      .isi-page > p {
        margin: 0;
        padding: 8px 16px;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg-muted);
      }
      .isi-page .isi-tray {
        position: sticky;
        bottom: 0;
      }
      .isi-page .isi-box {
        display: block;
        border-top: 1px solid var(--demo-warning);
        background: var(--demo-warning-soft);
        color: var(--demo-fg);
      }
      .isi-page .isi-box [data-part='trigger'] {
        display: flex;
        box-sizing: border-box;
        width: 100%;
        align-items: center;
        justify-content: space-between;
        margin: 0;
        border: 0;
        padding: 8px 16px;
        background: transparent;
        color: var(--demo-warning-fg);
        font: inherit;
        font-size: 14px;
        line-height: 20px;
        font-weight: 600;
        letter-spacing: 0.025em;
        text-transform: uppercase;
        text-align: start;
        cursor: pointer;
      }
      .isi-page .isi-box [data-part='trigger']:hover .isi-title {
        text-decoration: underline;
        text-underline-offset: 3px;
      }
      .isi-page .isi-box [data-part='trigger']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      .isi-page .isi-box [data-part='trigger-icon'] {
        display: flex;
        flex-shrink: 0;
        margin-inline-start: 8px;
      }
      .isi-page .isi-box [data-part='trigger-icon'][data-state='open'] {
        transform: rotate(180deg);
      }
      @media (prefers-reduced-motion: no-preference) {
        .isi-page .isi-box [data-part='trigger-icon'] {
          transition: transform 150ms ease;
        }
      }
      .isi-page .isi-box [data-part='content'] {
        padding: 0 16px 12px;
        font-size: 14px;
        line-height: 20px;
      }
      .isi-page .isi-scroll {
        max-height: 10rem;
        overflow-y: auto;
        border-radius: var(--demo-radius-sm);
      }
      .isi-page .isi-scroll:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .isi-page .isi-box [data-part='content'] p {
        margin: 0 0 8px;
      }
    </style>
    ${safetyTray(args, {})}
  `,
  play: inTestRunner(trayPlay),
};

// ── Options tile ────────────────────────────────────────────────────────────

/**
 * Carbon's "options tile": a settings tile whose header row holds the expandable title and, on
 * the same row but outside the trigger (a control may not sit inside a button), a switch that
 * turns the whole feature on. The switch also enables the options inside the tile.
 */
const onFeatureToggle = (e: CustomEvent<boolean>) => {
  const tile = (e.target as HTMLElement).closest('[data-options-tile]');
  const options = tile?.querySelector<HTMLFieldSetElement>('fieldset');
  if (options) options.disabled = !e.detail;
};

const optionsTile = (args: Record<string, any>, classes: Record<string, string>) => html`
  <section class=${classes.tile} data-options-tile>
    <empty-tortilla-collapsible
      .open=${args.open}
      .defaultOpen=${args.defaultOpen}
      ?disabled=${Boolean(args.disabled)}
      .hiddenUntilFound=${Boolean(args.hiddenUntilFound)}
      .syncHash=${Boolean(args.syncHash)}
      .triggerText=${args.triggerText}
      ?disable-animations=${Boolean(args.disableAnimations)}
      ?manual=${Boolean(args.manual)}
      .outerClass=${args.outerClass}
      .headingLevel=${args.headingLevel}
      .headingClass=${args.headingClass}
      .triggerClass=${args.triggerClass}
      .triggerIconClass=${args.triggerIconClass}
      .contentClass=${args.contentClass}
      @emptyTortillaCollapsibleOpen="${args.onEmptyTortillaCollapsibleOpen}"
      @emptyTortillaCollapsibleClose="${args.onEmptyTortillaCollapsibleClose}"
    >
      ${CHEVRON_DOWN}
      <fieldset class=${classes.options} disabled>
        <legend class=${classes.legend}>Spell-check options</legend>
        <label class=${classes.option}><input type="checkbox" checked /> Check as you type</label>
        <label class=${classes.option}><input type="checkbox" /> Ignore words in UPPERCASE</label>
        <label class=${classes.option}><input type="checkbox" /> Ignore words with numbers</label>
      </fieldset>
    </empty-tortilla-collapsible>
    <empty-tortilla-switch
      class=${classes.switchHost}
      .ariaLabel=${'Spell check'}
      outer-class=${classes.switch}
      track-class=${classes.track}
      thumb-class=${classes.thumb}
      @emptyTortillaSwitchChange=${onFeatureToggle}
    ></empty-tortilla-switch>
  </section>
`;

const optionsTilePlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const toggle = canvas.getByRole('switch', { name: 'Spell check' });
  const trigger = canvas.getByRole('button', { name: /spell check/i });
  await userEvent.click(trigger);
  await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'true'));
  const first = canvas.getByRole('checkbox', { name: 'Check as you type' });
  expect(first).toBeDisabled();
  await userEvent.click(toggle);
  await waitFor(() => expect(first).toBeEnabled());
  // The switch never toggled the tile.
  expect(trigger).toHaveAttribute('aria-expanded', 'true');
};

export const TailwindOptionsTile: Story = {
  name: 'Tailwind — Options tile',
  parameters: { tailwind: true },
  args: {
    triggerText: 'Spell check',
    outerClass: 'block',
    triggerClass:
      'flex w-full cursor-pointer items-center gap-2 rounded-lg py-4 ps-4 pe-20 text-start text-sm font-semibold text-fg hover:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring data-[state=open]:rounded-b-none',
    triggerIconClass:
      'order-first flex shrink-0 text-fg-muted motion-safe:transition-transform data-[state=open]:rotate-180',
    contentClass: 'border-t border-line px-4 py-3',
  },
  render: (args) =>
    optionsTile(args, {
      tile: 'relative w-96 max-w-full rounded-lg border border-line bg-surface',
      options: 'm-0 flex flex-col gap-2 border-0 p-0 disabled:opacity-50',
      legend: 'sr-only',
      option: 'flex items-center gap-2 text-sm text-fg accent-accent',
      switchHost: 'absolute end-4 top-3.5',
      switch: 'flex items-center',
      track:
        'inline-flex h-6 w-11 cursor-pointer items-center rounded-full bg-line-strong px-0.5 motion-safe:transition-colors [&[aria-checked=true]]:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
      thumb:
        'block h-5 w-5 rounded-full bg-surface shadow-sm motion-safe:transition-[margin] [[aria-checked=true]_&]:ms-5',
    }),
  play: inTestRunner(optionsTilePlay),
};

export const CSSOptionsTile: Story = {
  name: 'CSS — Options tile',
  parameters: { tailwind: false },
  args: { triggerText: 'Spell check', outerClass: 'ot-collapsible' },
  render: (args) => html`
    <style>
      .ot-tile {
        position: relative;
        box-sizing: border-box;
        width: 384px;
        max-width: 100%;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
      }
      .ot-tile .ot-collapsible [data-part='trigger'] {
        display: flex;
        box-sizing: border-box;
        width: 100%;
        align-items: center;
        gap: 8px;
        margin: 0;
        padding-block: 16px;
        padding-inline: 16px 80px;
        border: none;
        border-radius: var(--demo-radius-lg);
        background: none;
        font: inherit;
        font-size: 14px;
        line-height: 20px;
        font-weight: 600;
        color: var(--demo-fg);
        text-align: start;
        cursor: pointer;
      }
      .ot-tile .ot-collapsible [data-part='trigger'][data-state='open'] {
        border-end-start-radius: 0;
        border-end-end-radius: 0;
      }
      .ot-tile .ot-collapsible [data-part='trigger']:hover {
        background: var(--demo-muted);
      }
      .ot-tile .ot-collapsible [data-part='trigger']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      .ot-tile .ot-collapsible [data-part='trigger-icon'] {
        order: -1;
        display: flex;
        flex-shrink: 0;
        color: var(--demo-fg-muted);
      }
      .ot-tile .ot-collapsible [data-part='trigger-icon'][data-state='open'] {
        transform: rotate(180deg);
      }
      .ot-tile .ot-collapsible [data-part='content'] {
        padding: 12px 16px;
        border-top: 1px solid var(--demo-line);
      }
      .ot-tile .ot-options {
        display: flex;
        flex-direction: column;
        gap: 8px;
        margin: 0;
        padding: 0;
        border: 0;
        min-inline-size: 0;
      }
      .ot-tile .ot-options:disabled {
        opacity: 0.5;
      }
      .ot-tile .ot-legend {
        position: absolute;
        width: 1px;
        height: 1px;
        padding: 0;
        margin: -1px;
        overflow: hidden;
        clip: rect(0 0 0 0);
        white-space: nowrap;
        border: 0;
      }
      .ot-tile .ot-option {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg);
        accent-color: var(--demo-accent);
      }
      .ot-tile .ot-option input {
        margin: 0;
      }
      .ot-tile .ot-switch-host {
        position: absolute;
        top: 14px;
        inset-inline-end: 16px;
      }
      .ot-tile .ot-track {
        display: inline-flex;
        align-items: center;
        box-sizing: border-box;
        width: 44px;
        height: 24px;
        margin: 0;
        padding: 0 2px;
        border: none;
        border-radius: 9999px;
        background: var(--demo-line-strong);
        cursor: pointer;
      }
      .ot-tile .ot-track[aria-checked='true'] {
        background: var(--demo-accent);
      }
      .ot-tile .ot-track:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .ot-tile .ot-thumb {
        display: block;
        width: 20px;
        height: 20px;
        border-radius: 9999px;
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-sm);
      }
      .ot-tile [aria-checked='true'] .ot-thumb {
        margin-inline-start: 20px;
      }
      @media (prefers-reduced-motion: no-preference) {
        .ot-tile .ot-track {
          transition: background-color 150ms;
        }
        .ot-tile .ot-thumb {
          transition: margin 150ms;
        }
        .ot-tile .ot-collapsible [data-part='trigger-icon'] {
          transition: transform 150ms;
        }
      }
    </style>
    ${optionsTile(args, {
      tile: 'ot-tile',
      options: 'ot-options',
      legend: 'ot-legend',
      option: 'ot-option',
      switchHost: 'ot-switch-host',
      switch: '',
      track: 'ot-track',
      thumb: 'ot-thumb',
    })}
  `,
  play: inTestRunner(optionsTilePlay),
};

// ── Find in page + URL fragment ───────────────────────────────────────

// Each story prefixes the ids (tw-, css-) so the two on the docs page never answer each
// other's links or fragments.
const FIND_FAQ = [
  {
    id: 'tracking',
    question: 'How do I track my parcel?',
    answer:
      'The dispatch email carries your tracking number. Enter it on the carrier’s site; updates appear within a day.',
  },
  {
    id: 'address',
    question: 'Can I change the delivery address?',
    answer:
      'Until the order ships, yes: open the order in your account and edit the address. After dispatch, contact the carrier.',
  },
];

/** Prints the iframe's URL fragment, which Storybook keeps out of the address bar. */
const showFragment = (e: Event) => {
  const root = (e.currentTarget as HTMLElement).closest('[data-find-demo]');
  // The collapsible writes the fragment after it emits; read it on the next task.
  setTimeout(() => {
    const out = root?.querySelector('output');
    if (out) out.textContent = location.hash || '(none)';
  });
};

const findInPage = (
  args: Record<string, any>,
  classes: Record<string, string>,
  prefix: string,
) => html`
  <div data-find-demo class=${classes.root}>
    <p class=${classes.hint}>
      Press Ctrl+F (⌘F) and search for “tracking number”: the closed answer opens on the match.
      Opening an answer writes its id to the URL fragment;
      <a class=${classes.link} href="#${prefix}-address" @click=${showFragment}
        >link to the address answer</a
      >
      opens that one.
    </p>
    ${FIND_FAQ.map(
      (item) => html`
        <empty-tortilla-collapsible
          id=${`${prefix}-${item.id}`}
          .open=${args.open}
          .defaultOpen=${args.defaultOpen}
          ?disabled=${Boolean(args.disabled)}
          .hiddenUntilFound=${Boolean(args.hiddenUntilFound)}
          .syncHash=${Boolean(args.syncHash)}
          .triggerText=${args.triggerText}
          ?disable-animations=${Boolean(args.disableAnimations)}
          ?manual=${Boolean(args.manual)}
          .outerClass=${args.outerClass}
          .headingLevel=${args.headingLevel}
          .headingClass=${args.headingClass}
          .triggerClass=${args.triggerClass}
          .triggerIconClass=${args.triggerIconClass}
          .contentClass=${args.contentClass}
          @emptyTortillaCollapsibleOpen=${(e: Event) => {
            args.onEmptyTortillaCollapsibleOpen?.(e);
            showFragment(e);
          }}
          @emptyTortillaCollapsibleClose=${(e: Event) => {
            args.onEmptyTortillaCollapsibleClose?.(e);
            showFragment(e);
          }}
        >
          <span slot="trigger">${item.question}</span>
          ${CHEVRON_DOWN}
          <p class=${classes.answer}>${item.answer}</p>
        </empty-tortilla-collapsible>
      `,
    )}
    <p class=${classes.fragment}>URL fragment: <output>(none)</output></p>
  </div>
`;

const findInPagePlay =
  (prefix: string) =>
  async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const contents = canvasElement.querySelectorAll<HTMLElement>('[data-part="content"]');
    await waitFor(() => expect(contents[0]).toHaveAttribute('hidden', 'until-found'));
    // What the browser does on a find-in-page match: drop `hidden`, then fire beforematch.
    contents[0].removeAttribute('hidden');
    contents[0].dispatchEvent(new Event('beforematch', { bubbles: true }));
    const triggers = canvasElement.querySelectorAll<HTMLElement>('[data-part="trigger"]');
    await waitFor(() => expect(triggers[0]).toHaveAttribute('aria-expanded', 'true'));
    await waitFor(() => expect(location.hash).toBe(`#${prefix}-tracking`));
    await userEvent.click(triggers[1]);
    await waitFor(() => expect(location.hash).toBe(`#${prefix}-address`));
    history.replaceState(history.state, '', location.pathname + location.search);
  };

/**
 * `hiddenUntilFound` keeps closed answers searchable: Ctrl/⌘+F for "tracking number" opens the
 * first one. `syncHash` deep-links: each collapsible has an `id`, opening one writes it to the
 * URL fragment, and a link to that id (or loading the page with it) opens that one. Storybook
 * shows the story in an iframe whose URL is not in the address bar, so the story prints the
 * fragment under the list. Closed content is hidden by the browser (`hidden="until-found"`), so
 * neither stylesheet hides `[data-state='closed']` content itself, and the content padding sits
 * on an inner element (a `content-visibility: hidden` box keeps its own padding).
 */
export const TailwindFindInPage: Story = {
  name: 'Tailwind — Find in page and deep links',
  parameters: { tailwind: true },
  args: {
    hiddenUntilFound: true,
    syncHash: true,
    triggerText: undefined,
    outerClass: 'border-b border-line',
    triggerClass:
      '-mx-2 flex w-[calc(100%+1rem)] cursor-pointer items-center justify-between gap-4 rounded-md px-2 py-4 text-start text-base font-semibold text-fg hover:text-accent-fg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring',
    triggerIconClass:
      'flex shrink-0 text-fg-muted motion-safe:transition-transform data-[state=open]:rotate-180',
    contentClass: 'text-sm text-fg-muted',
  },
  render: (args) =>
    findInPage(
      args,
      {
        root: 'w-full max-w-lg [&>empty-tortilla-collapsible:first-of-type]:border-t [&>empty-tortilla-collapsible:first-of-type]:border-line [&>empty-tortilla-collapsible]:block',
        hint: 'mb-3 text-sm text-fg-muted',
        link: 'rounded-sm text-accent-fg underline underline-offset-2 hover:decoration-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
        answer: 'm-0 pb-4',
        fragment: 'mt-3 text-sm text-fg-muted [&_output]:font-mono [&_output]:text-fg',
      },
      'tw',
    ),
  play: inTestRunner(findInPagePlay('tw')),
};

/**
 * `hiddenUntilFound` keeps closed answers searchable: Ctrl/⌘+F for "tracking number" opens the
 * first one. `syncHash` deep-links: each collapsible has an `id`, opening one writes it to the
 * URL fragment, and a link to that id (or loading the page with it) opens that one. Storybook
 * shows the story in an iframe whose URL is not in the address bar, so the story prints the
 * fragment under the list. Closed content is hidden by the browser (`hidden="until-found"`), so
 * neither stylesheet hides `[data-state='closed']` content itself, and the content padding sits
 * on an inner element (a `content-visibility: hidden` box keeps its own padding).
 */
export const CSSFindInPage: Story = {
  name: 'CSS — Find in page and deep links',
  parameters: { tailwind: false },
  args: {
    hiddenUntilFound: true,
    syncHash: true,
    triggerText: undefined,
    outerClass: 'faq-item',
  },
  render: (args) => html`
    <style>
      .faq-find {
        max-width: 32rem;
      }
      .faq-find > empty-tortilla-collapsible {
        display: block;
      }
      .faq-find > empty-tortilla-collapsible:first-of-type {
        border-top: 1px solid var(--demo-line);
      }
      .faq-find .faq-item {
        border-bottom: 1px solid var(--demo-line);
      }
      .faq-find .faq-hint,
      .faq-find .faq-fragment {
        margin: 0 0 12px;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg-muted);
      }
      .faq-find .faq-fragment {
        margin: 12px 0 0;
      }
      .faq-find .faq-fragment output {
        font-family:
          ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New',
          monospace;
        color: var(--demo-fg);
      }
      .faq-find .faq-link {
        border-radius: var(--demo-radius-sm);
        color: var(--demo-accent-fg);
        text-decoration: underline;
        text-underline-offset: 2px;
      }
      .faq-find .faq-link:hover {
        text-decoration-thickness: 2px;
      }
      .faq-find .faq-link:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      /* The row reaches 8px past the text column on each side, so the inset focus ring stays
         inside the row (clear of the dividers) without touching the question's first letter. */
      .faq-find [data-part='trigger'] {
        display: flex;
        box-sizing: border-box;
        width: calc(100% + 16px);
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        margin: 0 -8px;
        padding: 16px 8px;
        border: none;
        border-radius: var(--demo-radius);
        background: none;
        font: inherit;
        font-size: 16px;
        line-height: 24px;
        font-weight: 600;
        color: var(--demo-fg);
        text-align: start;
        cursor: pointer;
      }
      .faq-find [data-part='trigger']:hover {
        color: var(--demo-accent-fg);
      }
      .faq-find [data-part='trigger']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      .faq-find [data-part='trigger-icon'] {
        display: flex;
        flex-shrink: 0;
        color: var(--demo-fg-muted);
      }
      .faq-find [data-part='trigger-icon'][data-state='open'] {
        transform: rotate(180deg);
      }
      @media (prefers-reduced-motion: no-preference) {
        .faq-find [data-part='trigger-icon'] {
          transition: transform 150ms ease;
        }
      }
      /* No padding here: a content-visibility hidden box would keep it while closed. */
      .faq-find [data-part='content'] {
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg-muted);
      }
      .faq-find .faq-answer {
        margin: 0;
        padding-bottom: 16px;
      }
    </style>
    ${findInPage(
      args,
      {
        root: 'faq-find',
        hint: 'faq-hint',
        link: 'faq-link',
        answer: 'faq-answer',
        fragment: 'faq-fragment',
      },
      'css',
    )}
  `,
  play: inTestRunner(findInPagePlay('css')),
};
