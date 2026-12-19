import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { ref } from 'lit/directives/ref.js';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Interactive/Tabs',
  component: 'empty-tortilla-tabs',
  tags: ['autodocs'],
  args: {
    defaultValue: 'tab1',
    hiddenUntilFound: false,
    syncHash: false,
  },
  argTypes: {
    value: { control: 'text' },
    defaultValue: { control: 'text' },
    orientation: { control: 'select', options: ['horizontal', 'vertical'] },
    activationMode: { control: 'select', options: ['automatic', 'manual'] },
    hiddenUntilFound: { control: 'boolean' },
    syncHash: { control: 'boolean' },
    // The tablist's accessible name.
    ariaLabel: { control: 'text' },
    outerClass: { control: 'text' },
    listClass: { control: 'text' },
    tabClass: { control: 'text' },
    indicatorClass: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

// ── Default ────────────────────────────────────────────────────────────────

/**
 * Bare by design: three native buttons as tabs and the panel they show, in the browser's own
 * look. Only the selected panel is visible; nothing else marks the selected tab.
 */
export const Default: Story = {
  args: { defaultValue: 'tab1' },
  render: (args) => html`
    <empty-tortilla-tabs
      .value=${args.value}
      .defaultValue=${args.defaultValue ?? 'tab1'}
      .orientation=${args.orientation}
      .activationMode=${args.activationMode}
      .hiddenUntilFound=${Boolean(args.hiddenUntilFound)}
      .ariaLabel=${args.ariaLabel}
      .syncHash=${Boolean(args.syncHash)}
      .outerClass=${args.outerClass}
      .listClass=${args.listClass}
      .tabClass=${args.tabClass}
      .indicatorClass=${args.indicatorClass}
    >
      <button slot="tabs" data-tab-id="tab1">Tab 1</button>
      <button slot="tabs" data-tab-id="tab2">Tab 2</button>
      <button slot="tabs" data-tab-id="tab3">Tab 3</button>
      <empty-tortilla-tab-panel tab-id="tab1"><p>Panel 1 content</p></empty-tortilla-tab-panel>
      <empty-tortilla-tab-panel tab-id="tab2"><p>Panel 2 content</p></empty-tortilla-tab-panel>
      <empty-tortilla-tab-panel tab-id="tab3"><p>Panel 3 content</p></empty-tortilla-tab-panel>
    </empty-tortilla-tabs>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const tab2 = canvas.getByText('Tab 2');
    await userEvent.click(tab2);
    await waitFor(() => {
      expect(tab2).toHaveAttribute('data-state', 'selected');
    });
  }),
};

// ── Vertical ────────────────────────────────────────────────────────────────

export const Vertical: Story = {
  args: { defaultValue: 'tab1', orientation: 'vertical' },
  render: (args) => html`
    <empty-tortilla-tabs
      .value=${args.value}
      .defaultValue=${args.defaultValue ?? 'tab1'}
      .orientation=${args.orientation ?? 'vertical'}
      .activationMode=${args.activationMode}
      .hiddenUntilFound=${Boolean(args.hiddenUntilFound)}
      .ariaLabel=${args.ariaLabel}
      .syncHash=${Boolean(args.syncHash)}
      .outerClass=${args.outerClass}
      .listClass=${args.listClass}
      .tabClass=${args.tabClass}
      .indicatorClass=${args.indicatorClass}
    >
      <button slot="tabs" data-tab-id="tab1">Tab 1</button>
      <button slot="tabs" data-tab-id="tab2">Tab 2</button>
      <button slot="tabs" data-tab-id="tab3">Tab 3</button>
      <empty-tortilla-tab-panel tab-id="tab1"
        ><p>Vertical panel 1 content</p></empty-tortilla-tab-panel
      >
      <empty-tortilla-tab-panel tab-id="tab2"
        ><p>Vertical panel 2 content</p></empty-tortilla-tab-panel
      >
      <empty-tortilla-tab-panel tab-id="tab3"
        ><p>Vertical panel 3 content</p></empty-tortilla-tab-panel
      >
    </empty-tortilla-tabs>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const tab3 = canvas.getByText('Tab 3');
    await userEvent.click(tab3);
    await waitFor(() => {
      expect(tab3).toHaveAttribute('data-state', 'selected');
    });
  }),
};

// ── Manual Activation ───────────────────────────────────────────────────────

export const ManualActivation: Story = {
  args: { defaultValue: 'tab1', activationMode: 'manual' },
  render: (args) => html`
    <empty-tortilla-tabs
      .value=${args.value}
      .defaultValue=${args.defaultValue ?? 'tab1'}
      .orientation=${args.orientation}
      .activationMode=${args.activationMode ?? 'manual'}
      .hiddenUntilFound=${Boolean(args.hiddenUntilFound)}
      .ariaLabel=${args.ariaLabel}
      .syncHash=${Boolean(args.syncHash)}
      .outerClass=${args.outerClass}
      .listClass=${args.listClass}
      .tabClass=${args.tabClass}
      .indicatorClass=${args.indicatorClass}
    >
      <button slot="tabs" data-tab-id="tab1">Tab 1</button>
      <button slot="tabs" data-tab-id="tab2">Tab 2</button>
      <button slot="tabs" data-tab-id="tab3">Tab 3</button>
      <empty-tortilla-tab-panel tab-id="tab1"
        ><p>Use arrow keys to move focus, then Enter/Space to select</p></empty-tortilla-tab-panel
      >
      <empty-tortilla-tab-panel tab-id="tab2"><p>Manual panel 2</p></empty-tortilla-tab-panel>
      <empty-tortilla-tab-panel tab-id="tab3"><p>Manual panel 3</p></empty-tortilla-tab-panel>
    </empty-tortilla-tabs>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const tab1 = canvas.getByText('Tab 1');
    await waitFor(() => {
      expect(tab1).toHaveAttribute('data-state', 'selected');
    });
    // In manual mode, clicking still selects
    const tab2 = canvas.getByText('Tab 2');
    await userEvent.click(tab2);
    await waitFor(() => {
      expect(tab2).toHaveAttribute('data-state', 'selected');
    });
  }),
};

// ── Disabled Tab ────────────────────────────────────────────────────────────

export const DisabledTab: Story = {
  args: { defaultValue: 'tab1' },
  render: (args) => html`
    <empty-tortilla-tabs
      .value=${args.value}
      .defaultValue=${args.defaultValue ?? 'tab1'}
      .orientation=${args.orientation}
      .activationMode=${args.activationMode}
      .hiddenUntilFound=${Boolean(args.hiddenUntilFound)}
      .ariaLabel=${args.ariaLabel}
      .syncHash=${Boolean(args.syncHash)}
      .outerClass=${args.outerClass}
      .listClass=${args.listClass}
      .tabClass=${args.tabClass}
      .indicatorClass=${args.indicatorClass}
    >
      <button slot="tabs" data-tab-id="tab1">Tab 1</button>
      <button slot="tabs" data-tab-id="tab2" disabled>Tab 2 (Disabled)</button>
      <button slot="tabs" data-tab-id="tab3">Tab 3</button>
      <empty-tortilla-tab-panel tab-id="tab1"><p>Panel 1 content</p></empty-tortilla-tab-panel>
      <empty-tortilla-tab-panel tab-id="tab2"><p>Panel 2 content</p></empty-tortilla-tab-panel>
      <empty-tortilla-tab-panel tab-id="tab3"><p>Panel 3 content</p></empty-tortilla-tab-panel>
    </empty-tortilla-tabs>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Tab 2 (Disabled)')).toBeDisabled();
    expect(canvas.getByText('Tab 1')).toHaveAttribute('data-state', 'selected');
  }),
};

// ── Tailwind Styled ─────────────────────────────────────────────────────────
// A panel whose first content is not focusable takes a Tab stop of its own (APG), so the
// panel host is a block with the same focus outline as every other control.

const TW_PANEL_HOST =
  'block rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    defaultValue: 'tab1',
    outerClass: 'w-full max-w-lg',
    listClass: 'flex flex-wrap border-b border-line',
    tabClass:
      'inline-flex h-9 cursor-pointer items-center border-b-2 border-transparent px-3 text-sm font-medium text-fg-muted motion-safe:transition-colors hover:text-fg data-[state=default]:hover:border-line-strong data-[state=selected]:border-accent data-[state=selected]:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50',
  },
  render: (args) => html`
    <empty-tortilla-tabs
      .value=${args.value}
      .defaultValue=${args.defaultValue ?? 'tab1'}
      .orientation=${args.orientation}
      .activationMode=${args.activationMode}
      .hiddenUntilFound=${Boolean(args.hiddenUntilFound)}
      .ariaLabel=${args.ariaLabel}
      .syncHash=${Boolean(args.syncHash)}
      .outerClass=${args.outerClass ?? 'w-full max-w-lg'}
      .listClass=${args.listClass ?? 'flex flex-wrap border-b border-line'}
      .tabClass=${args.tabClass ??
      'inline-flex h-9 cursor-pointer items-center border-b-2 border-transparent px-3 text-sm font-medium text-fg-muted motion-safe:transition-colors hover:text-fg data-[state=default]:hover:border-line-strong data-[state=selected]:border-accent data-[state=selected]:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50'}
      .indicatorClass=${args.indicatorClass}
    >
      <button slot="tabs" data-tab-id="tab1">Account</button>
      <button slot="tabs" data-tab-id="tab2">Notifications</button>
      <button slot="tabs" data-tab-id="tab3">Security</button>
      <empty-tortilla-tab-panel tab-id="tab1" class=${TW_PANEL_HOST} outer-class="p-4 text-sm">
        <p>Manage your account settings and preferences.</p>
      </empty-tortilla-tab-panel>
      <empty-tortilla-tab-panel tab-id="tab2" class=${TW_PANEL_HOST} outer-class="p-4 text-sm">
        <p>Configure your notification preferences.</p>
      </empty-tortilla-tab-panel>
      <empty-tortilla-tab-panel tab-id="tab3" class=${TW_PANEL_HOST} outer-class="p-4 text-sm">
        <p>Update your security settings and password.</p>
      </empty-tortilla-tab-panel>
    </empty-tortilla-tabs>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const notificationsTab = canvas.getByText('Notifications');
    await userEvent.click(notificationsTab);
    await waitFor(() => {
      expect(notificationsTab).toHaveAttribute('data-state', 'selected');
    });
    expect(canvas.getByText('Configure your notification preferences.')).toBeInTheDocument();
  }),
};

// ── CSS Styled ──────────────────────────────────────────────────────────────

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  args: { defaultValue: 'tab1' },
  render: (args) => html`
    <style>
      .css-tabs-demo {
        max-inline-size: 32rem;
      }
      .css-tabs-demo [data-part='list'] {
        display: flex;
        flex-wrap: wrap;
        border-bottom: 1px solid var(--demo-line);
      }
      .css-tabs-demo [data-part='tab'] {
        box-sizing: border-box;
        display: inline-flex;
        align-items: center;
        block-size: 36px;
        margin: 0;
        padding: 0 12px;
        border: 0;
        border-bottom: 2px solid transparent;
        background: none;
        color: var(--demo-fg-muted);
        font: inherit;
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        cursor: pointer;
      }
      .css-tabs-demo [data-part='tab']:hover {
        color: var(--demo-fg);
      }
      .css-tabs-demo [data-part='tab'][data-state='default']:hover {
        border-bottom-color: var(--demo-line-strong);
      }
      /* Selected: the text darkens and an accent underline marks it, not a colour alone. */
      .css-tabs-demo [data-part='tab'][data-state='selected'] {
        color: var(--demo-fg);
        border-bottom-color: var(--demo-accent);
      }
      .css-tabs-demo [data-part='tab'][data-state='disabled'] {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .css-tabs-demo [data-part='tab']:focus-visible,
      .css-tabs-demo empty-tortilla-tab-panel:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      @media (prefers-reduced-motion: no-preference) {
        .css-tabs-demo [data-part='tab'] {
          transition:
            color 0.15s,
            border-color 0.15s;
        }
      }
      .css-tabs-demo empty-tortilla-tab-panel:not([hidden]) {
        display: block;
        border-radius: var(--demo-radius);
      }
      .css-tabs-demo [data-empty-tortilla-component-name='tab-panel'] {
        padding: 16px;
        font-size: 14px;
        line-height: 20px;
      }
      .css-tabs-demo empty-tortilla-tab-panel p {
        margin: 0;
      }
      .css-tabs-demo [data-part='indicator'] {
        display: none;
      }
    </style>
    <div class="css-tabs-demo">
      <empty-tortilla-tabs
        .value=${args.value}
        .defaultValue=${args.defaultValue ?? 'tab1'}
        .orientation=${args.orientation}
        .activationMode=${args.activationMode}
        .hiddenUntilFound=${Boolean(args.hiddenUntilFound)}
        .ariaLabel=${args.ariaLabel}
        .syncHash=${Boolean(args.syncHash)}
        .outerClass=${args.outerClass}
        .listClass=${args.listClass}
        .tabClass=${args.tabClass}
        .indicatorClass=${args.indicatorClass}
      >
        <button slot="tabs" data-tab-id="tab1">Account</button>
        <button slot="tabs" data-tab-id="tab2">Notifications</button>
        <button slot="tabs" data-tab-id="tab3">Security</button>
        <empty-tortilla-tab-panel tab-id="tab1"
          ><p>Manage your account settings and preferences.</p></empty-tortilla-tab-panel
        >
        <empty-tortilla-tab-panel tab-id="tab2"
          ><p>Configure your notification preferences.</p></empty-tortilla-tab-panel
        >
        <empty-tortilla-tab-panel tab-id="tab3"
          ><p>Update your security settings and password.</p></empty-tortilla-tab-panel
        >
      </empty-tortilla-tabs>
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const securityTab = canvas.getByText('Security');
    await userEvent.click(securityTab);
    await waitFor(() => {
      expect(securityTab).toHaveAttribute('data-state', 'selected');
    });
  }),
};

// ── Styled: vertical (Tailwind / CSS pair) ──────────────────────────────────
// `orientation="vertical"`: a settings page, the tabs in a column beside the panel and moved
// with Up/Down. The Styled pair's look turned on its side — the list's rule and the selected
// tab's accent bar sit on the inline-end edge (start/end, so they follow the text direction).
// The list stays beside the panel at every width; the tab names wrap rather than push the
// panel off the page.

const VERTICAL_TABS = [
  ['general', 'General', 'Your workspace name, language and time zone.'],
  ['notifications', 'Notifications', 'Choose which events send you an email or a push alert.'],
  ['billing', 'Billing', 'Your plan, payment method and past invoices.'],
] as const;

const renderVerticalTabs = (
  args: Record<string, any>,
  panel: { host?: string; body?: string; title?: string; text?: string } = {},
) => html`
  <empty-tortilla-tabs
    .value=${args.value}
    .defaultValue=${args.defaultValue ?? 'general'}
    .orientation=${args.orientation ?? 'vertical'}
    .activationMode=${args.activationMode}
    .hiddenUntilFound=${Boolean(args.hiddenUntilFound)}
    .ariaLabel=${args.ariaLabel}
    .syncHash=${Boolean(args.syncHash)}
    .outerClass=${args.outerClass}
    .listClass=${args.listClass}
    .tabClass=${args.tabClass}
    .indicatorClass=${args.indicatorClass}
  >
    ${VERTICAL_TABS.map(
      ([id, label]) => html`<button slot="tabs" data-tab-id=${id}>${label}</button>`,
    )}
    ${VERTICAL_TABS.map(
      ([id, label, body]) =>
        html`<empty-tortilla-tab-panel
          tab-id=${id}
          class=${panel.host ?? ''}
          outer-class=${panel.body ?? ''}
        >
          <h3 class=${panel.title ?? ''}>${label}</h3>
          <p class=${panel.text ?? ''}>${body}</p>
        </empty-tortilla-tab-panel>`,
    )}
  </empty-tortilla-tabs>
`;

const verticalPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  expect(canvas.getByRole('tablist')).toHaveAttribute('aria-orientation', 'vertical');
  canvas.getByRole('tab', { name: 'General' }).focus();
  await userEvent.keyboard('{ArrowDown}');
  await waitFor(() =>
    expect(canvas.getByRole('tab', { name: 'Notifications' })).toHaveAttribute(
      'data-state',
      'selected',
    ),
  );
};

export const TailwindVertical: Story = {
  name: 'Tailwind — Vertical',
  parameters: { tailwind: true },
  args: {
    defaultValue: 'general',
    orientation: 'vertical',
    outerClass: 'flex w-full max-w-lg gap-4 font-sans',
    listClass: 'flex w-36 shrink-0 flex-col border-e border-line',
    tabClass:
      '-me-px cursor-pointer border-e-2 border-transparent px-3 py-2 text-start text-sm font-medium text-fg-muted motion-safe:transition-colors hover:text-fg data-[state=default]:hover:border-line-strong data-[state=selected]:border-accent data-[state=selected]:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50',
  },
  render: (args) =>
    renderVerticalTabs(args, {
      host: `min-w-0 flex-1 ${TW_PANEL_HOST}`,
      body: 'px-2 py-2',
      title: 'text-sm font-semibold text-fg',
      text: 'mt-1 text-sm text-fg-muted',
    }),
  play: inTestRunner(verticalPlay),
};

export const CSSVertical: Story = {
  name: 'CSS — Vertical',
  parameters: { tailwind: false },
  args: { defaultValue: 'general', orientation: 'vertical', outerClass: 'css-vtabs' },
  render: (args) => html`
    <style>
      .css-vtabs {
        display: flex;
        gap: 16px;
        inline-size: 100%;
        max-inline-size: 32rem;
      }
      .css-vtabs [data-part='list'] {
        display: flex;
        flex-direction: column;
        flex-shrink: 0;
        box-sizing: border-box;
        inline-size: 9rem;
        border-inline-end: 1px solid var(--demo-line);
      }
      .css-vtabs [data-part='tab'] {
        margin: 0;
        margin-inline-end: -1px;
        padding: 8px 12px;
        border: 0;
        border-inline-end: 2px solid transparent;
        background: none;
        color: var(--demo-fg-muted);
        font: inherit;
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        text-align: start;
        cursor: pointer;
      }
      .css-vtabs [data-part='tab']:hover {
        color: var(--demo-fg);
      }
      .css-vtabs [data-part='tab'][data-state='default']:hover {
        border-inline-end-color: var(--demo-line-strong);
      }
      /* Selected: the text darkens and an accent bar marks it, not a colour alone. */
      .css-vtabs [data-part='tab'][data-state='selected'] {
        color: var(--demo-fg);
        border-inline-end-color: var(--demo-accent);
      }
      .css-vtabs [data-part='tab'][data-state='disabled'] {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .css-vtabs [data-part='tab']:focus-visible,
      .css-vtabs empty-tortilla-tab-panel:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      @media (prefers-reduced-motion: no-preference) {
        .css-vtabs [data-part='tab'] {
          transition:
            color 0.15s,
            border-color 0.15s;
        }
      }
      .css-vtabs [data-part='indicator'] {
        display: none;
      }
      .css-vtabs empty-tortilla-tab-panel:not([hidden]) {
        display: block;
        flex: 1;
        min-inline-size: 0;
        border-radius: var(--demo-radius);
      }
      .css-vtabs [data-empty-tortilla-component-name='tab-panel'] {
        padding: 8px;
      }
      .css-vtabs empty-tortilla-tab-panel h3 {
        margin: 0;
        font-size: 14px;
        line-height: 20px;
        font-weight: 600;
      }
      .css-vtabs empty-tortilla-tab-panel p {
        margin: 4px 0 0;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg-muted);
      }
    </style>
    ${renderVerticalTabs(args)}
  `,
  play: inTestRunner(verticalPlay),
};

// ── Sliding indicator (the built-in `indicator` part, moved by CSS) ───────────────────────────
// The component renders an empty `indicator` span after the tabs and positions nothing. The
// Tailwind pair anchors it to the selected tab with CSS anchor positioning; browsers without
// it get the same geometry from a few lines of script reading the selected tab's offset.

const SLIDING_TABS = [
  ['tab1', 'Account', 'Manage your account settings and preferences.'],
  ['tab2', 'Notifications', 'Configure your notification preferences.'],
  ['tab3', 'Security', 'Update your security settings and password.'],
] as const;

/** Fallback for browsers without anchor positioning: the indicator follows the selected tab. */
const positionIndicator = (root: HTMLElement) => {
  if (CSS.supports('anchor-name: --tab')) return;
  const selected = root.querySelector<HTMLElement>('[slot="tabs"][data-state="selected"]');
  const indicator = root.querySelector<HTMLElement>('[data-part="indicator"]');
  if (!selected || !indicator) return;
  indicator.style.insetInlineStart = `${selected.offsetLeft}px`;
  indicator.style.inlineSize = `${selected.offsetWidth}px`;
};

const slidingPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const indicator = canvasElement.querySelector<HTMLElement>('[data-part="indicator"]')!;
  const before = indicator.getBoundingClientRect().left;
  await userEvent.click(canvas.getByText('Security'));
  await waitFor(() =>
    expect(canvas.getByText('Security')).toHaveAttribute('data-state', 'selected'),
  );
  await waitFor(() => expect(indicator.getBoundingClientRect().left).toBeGreaterThan(before));
};

const renderSlidingTabs = (
  args: Record<string, any>,
  wrapperClass: string,
  panel: { host?: string; body?: string } = {},
) => html`
  <div
    class=${wrapperClass}
    @emptyTortillaTabsChange=${(e: Event) =>
      requestAnimationFrame(() => positionIndicator(e.currentTarget as HTMLElement))}
  >
    <empty-tortilla-tabs
      .value=${args.value}
      .defaultValue=${args.defaultValue ?? 'tab1'}
      .orientation=${args.orientation}
      .activationMode=${args.activationMode}
      .hiddenUntilFound=${Boolean(args.hiddenUntilFound)}
      .ariaLabel=${args.ariaLabel}
      .syncHash=${Boolean(args.syncHash)}
      .outerClass=${args.outerClass}
      .listClass=${args.listClass}
      .tabClass=${args.tabClass}
      .indicatorClass=${args.indicatorClass}
    >
      ${SLIDING_TABS.map(
        ([id, label]) => html`<button slot="tabs" data-tab-id=${id}>${label}</button>`,
      )}
      ${SLIDING_TABS.map(
        ([id, , body]) =>
          html`<empty-tortilla-tab-panel
            tab-id=${id}
            class=${panel.host ?? ''}
            outer-class=${panel.body ?? ''}
            >${body}</empty-tortilla-tab-panel
          >`,
      )}
    </empty-tortilla-tabs>
  </div>
`;

export const TailwindSlidingIndicator: Story = {
  name: 'Tailwind — Sliding indicator',
  parameters: { tailwind: true },
  args: {
    defaultValue: 'tab1',
    outerClass: 'w-full max-w-lg',
    listClass: 'relative flex flex-wrap border-b border-line',
    tabClass:
      'cursor-pointer px-3 py-2 text-sm font-medium text-fg-muted motion-safe:transition-colors hover:text-fg data-[state=selected]:text-fg data-[state=selected]:[anchor-name:--tab] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
    indicatorClass:
      'pointer-events-none absolute bottom-0 h-0.5 rounded-full bg-accent motion-safe:transition-[inset-inline-start,inline-size] motion-safe:duration-300 motion-safe:ease-[cubic-bezier(0.4,0,0.2,1)] [inset-inline-start:anchor(--tab_left)] [inline-size:anchor-size(--tab_width)]',
  },
  render: (args) =>
    renderSlidingTabs(args, 'tw-sliding-tabs', { host: TW_PANEL_HOST, body: 'p-4 text-sm' }),
  play: inTestRunner(slidingPlay),
};

export const CSSSlidingIndicator: Story = {
  name: 'CSS — Sliding indicator',
  parameters: { tailwind: false },
  args: { defaultValue: 'tab1', outerClass: 'css-sliding-tabs' },
  render: (args) => html`
    <style>
      .css-sliding-tabs {
        inline-size: 100%;
        max-inline-size: 32rem;
      }
      .css-sliding-tabs [data-part='list'] {
        position: relative;
        display: flex;
        flex-wrap: wrap;
        border-bottom: 1px solid var(--demo-line);
      }
      .css-sliding-tabs [data-part='tab'] {
        margin: 0;
        padding: 8px 12px;
        border: 0;
        background: none;
        color: var(--demo-fg-muted);
        font: inherit;
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        cursor: pointer;
      }
      .css-sliding-tabs [data-part='tab']:hover {
        color: var(--demo-fg);
      }
      .css-sliding-tabs [data-part='tab'][data-state='selected'] {
        color: var(--demo-fg);
        anchor-name: --css-tab;
      }
      .css-sliding-tabs [data-part='tab']:focus-visible,
      .css-sliding-tabs empty-tortilla-tab-panel:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      /* The indicator sits under the selected tab. Anchor positioning where it exists; the
         story's script writes the same two properties elsewhere. */
      .css-sliding-tabs [data-part='indicator'] {
        position: absolute;
        bottom: 0;
        height: 2px;
        border-radius: 9999px;
        background: var(--demo-accent);
        pointer-events: none;
      }
      @supports (anchor-name: --css-tab) {
        .css-sliding-tabs [data-part='indicator'] {
          inset-inline-start: anchor(--css-tab left);
          inline-size: anchor-size(--css-tab width);
        }
      }
      @media (prefers-reduced-motion: no-preference) {
        .css-sliding-tabs [data-part='tab'] {
          transition: color 0.15s;
        }
        .css-sliding-tabs [data-part='indicator'] {
          transition:
            inset-inline-start 0.3s cubic-bezier(0.4, 0, 0.2, 1),
            inline-size 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }
      }
      .css-sliding-tabs empty-tortilla-tab-panel:not([hidden]) {
        display: block;
        border-radius: var(--demo-radius);
      }
      .css-sliding-tabs [data-empty-tortilla-component-name='tab-panel'] {
        padding: 16px;
        font-size: 14px;
        line-height: 20px;
      }
    </style>
    ${renderSlidingTabs(args, 'css-sliding-tabs-demo')}
  `,
  play: inTestRunner(slidingPlay),
};

// ── Overflowing tabs ──────────────────────────────────────────────────────
// More tabs than the row can hold: an `empty-tortilla-overflow-list` in the `tabs` slot folds
// the ones that do not fit into a "More" menu (Astryx TabMenu, Swiss and DSFR overflowing
// tabs). Tabs finds the triggers inside the wrapper; folded tabs are `hidden`, so the arrow
// keys skip them and they never hold the Tab stop — they are reached through the menu, and
// choosing one selects it. While the selected tab is folded, the trigger takes the selected
// tab's look (tabs gives it `data-selected="true"`) and names it ("More: Billing"), and the
// menu checks its entry. Narrow the window to fold more of them.

const OVERFLOW_TABS = [
  'Overview',
  'Activity',
  'Members',
  'Billing',
  'Integrations',
  'Security',
  'Notifications',
  'Advanced',
];

const renderOverflowTabs = (
  args: Record<string, any>,
  classes: {
    list?: string;
    trigger?: string;
    panel?: string;
    item?: string;
    tab?: string;
    panelHost?: string;
    panelBody?: string;
  } = {},
) => {
  // While the selected tab is folded into the menu, the trigger says which one it is: checked
  // when the selection changes (once it has settled: a Change can be cancelled) and when the
  // fold changes (a wider row unfolds the tab again).
  const syncMoreLabel = (e: Event) => {
    const tabs = (e.currentTarget as HTMLElement).closest('empty-tortilla-tabs') as HTMLElement & {
      value?: string;
    };
    requestAnimationFrame(() => {
      const list = tabs.querySelector<HTMLElement & { moreLabel: string }>(
        'empty-tortilla-overflow-list',
      );
      const selected = Array.from(tabs.querySelectorAll<HTMLElement>('[data-tab-id]')).find(
        (tab) => tab.dataset.tabId === tabs.value,
      );
      if (!list) return;
      const label = selected?.hidden ? `More: ${selected.textContent?.trim()}` : 'More';
      if (list.moreLabel !== label) list.moreLabel = label;
    });
  };
  return html`
    <empty-tortilla-tabs
      .value=${args.value}
      .defaultValue=${args.defaultValue ?? 'overview'}
      .orientation=${args.orientation}
      .activationMode=${args.activationMode}
      .hiddenUntilFound=${Boolean(args.hiddenUntilFound)}
      .ariaLabel=${args.ariaLabel}
      .syncHash=${Boolean(args.syncHash)}
      .outerClass=${args.outerClass}
      .listClass=${args.listClass}
      .tabClass=${args.tabClass}
      .indicatorClass=${args.indicatorClass}
      @emptyTortillaTabsChange=${syncMoreLabel}
    >
      <empty-tortilla-overflow-list
        slot="tabs"
        more-label="More"
        menu-label="More tabs"
        @emptyTortillaOverflowListChange=${syncMoreLabel}
        .listClass=${classes.list}
        .triggerClass=${classes.trigger}
        .panelClass=${classes.panel}
        .menuItemClass=${classes.item}
      >
        ${OVERFLOW_TABS.map(
          (label) =>
            html`<button
              type="button"
              data-tab-id=${label.toLowerCase()}
              class=${classes.tab ?? ''}
            >
              ${label}
            </button>`,
        )}
      </empty-tortilla-overflow-list>
      ${OVERFLOW_TABS.map(
        (label) =>
          html`<empty-tortilla-tab-panel
            tab-id=${label.toLowerCase()}
            class=${classes.panelHost ?? ''}
          >
            <p class=${classes.panelBody ?? ''}>${label} settings.</p>
          </empty-tortilla-tab-panel>`,
      )}
    </empty-tortilla-tabs>
  `;
};

const overflowPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  // The narrow box cannot hold eight tabs: some fold, and the More trigger appears.
  await waitFor(() =>
    expect(canvasElement.querySelectorAll('[data-tab-id][hidden]').length).toBeGreaterThan(0),
  );
  const visibleTabs = canvas.getAllByRole('tab');
  expect(visibleTabs[0]).toHaveAttribute('tabindex', '0');
  // Choose a folded tab through the menu: the trigger holds the selection and says so.
  const more = () =>
    canvasElement.querySelector<HTMLElement>('[data-part="more"] [data-part="trigger-button"]')!;
  expect(more()).not.toHaveAttribute('data-selected');
  await userEvent.click(more());
  await userEvent.click(await canvas.findByRole('menuitemradio', { name: 'Advanced' }));
  await waitFor(() => expect(more()).toHaveAttribute('data-selected', 'true'));
  await waitFor(() => expect(more()).toHaveAccessibleName('More: Advanced'));
  // In the menu, the selected tab's entry is the checked one.
  await userEvent.click(more());
  await waitFor(() =>
    expect(canvas.getByRole('menuitemradio', { name: 'Advanced' })).toHaveAttribute(
      'aria-checked',
      'true',
    ),
  );
  await userEvent.keyboard('{Escape}');
  // Back to a tab in the row: the trigger lets go.
  await userEvent.click(canvas.getByRole('tab', { name: 'Overview' }));
  await waitFor(() => expect(more()).not.toHaveAttribute('data-selected'));
  await waitFor(() => expect(more()).toHaveAccessibleName('More'));
};

export const TailwindOverflowingTabs: Story = {
  name: 'Tailwind — Overflowing tabs',
  parameters: { tailwind: true },
  args: {
    defaultValue: 'overview',
    outerClass: 'w-[min(22rem,100%)] rounded-lg border border-line p-3',
    listClass: 'border-b border-line',
  },
  render: (args) =>
    renderOverflowTabs(args, {
      list: 'flex items-center',
      // Selected: the text darkens and an accent underline marks it, not a colour alone.
      tab: 'cursor-pointer whitespace-nowrap px-3 py-2 text-sm font-medium text-fg-muted hover:text-fg data-[state=selected]:text-fg data-[state=selected]:shadow-[inset_0_-2px_0_var(--color-accent)] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring',
      // Holding the selected tab, the trigger looks like a selected tab: dark text, the underline.
      trigger:
        'cursor-pointer whitespace-nowrap px-3 py-2 text-sm font-medium text-fg-muted hover:text-fg data-[state=open]:text-fg data-[selected=true]:text-fg data-[selected=true]:shadow-[inset_0_-2px_0_var(--color-accent)] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring',
      panel: 'z-10 mt-1 min-w-40 rounded-lg border border-line bg-surface p-1 shadow-md',
      // The selected tab's entry: accent, semibold and a check drawn with two borders.
      item: "flex w-full cursor-pointer items-center rounded-md px-3 py-2 text-start text-sm text-fg hover:bg-muted focus:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring data-[state=checked]:font-semibold data-[state=checked]:text-accent-fg data-[state=checked]:after:ms-auto data-[state=checked]:after:h-2.5 data-[state=checked]:after:w-1.5 data-[state=checked]:after:shrink-0 data-[state=checked]:after:-translate-y-px data-[state=checked]:after:rotate-45 data-[state=checked]:after:border-r-2 data-[state=checked]:after:border-b-2 data-[state=checked]:after:border-current data-[state=checked]:after:content-['']",
      panelHost: TW_PANEL_HOST,
      panelBody: 'pt-3 text-sm',
    }),
  play: inTestRunner(overflowPlay),
};

export const CSSOverflowingTabs: Story = {
  name: 'CSS — Overflowing tabs',
  parameters: { tailwind: false },
  args: { defaultValue: 'overview', outerClass: 'css-overflow-tabs' },
  render: (args) => html`
    <style>
      .css-overflow-tabs {
        box-sizing: border-box;
        inline-size: min(22rem, 100%);
        padding: 12px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
      }
      .css-overflow-tabs [data-part='list'] {
        border-bottom: 1px solid var(--demo-line);
      }
      .css-overflow-tabs [data-empty-tortilla-component-name='overflow-list'] [data-part='list'] {
        display: flex;
        align-items: center;
        border: 0;
      }
      .css-overflow-tabs [data-part='tab'],
      .css-overflow-tabs .ot-more {
        margin: 0;
        padding: 8px 12px;
        border: 0;
        background: none;
        white-space: nowrap;
        color: var(--demo-fg-muted);
        font: inherit;
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        cursor: pointer;
      }
      .css-overflow-tabs [data-part='tab']:hover,
      .css-overflow-tabs .ot-more:hover,
      .css-overflow-tabs .ot-more[data-state='open'] {
        color: var(--demo-fg);
      }
      /* Selected: the text darkens and an accent underline marks it, not a colour alone. The
         trigger looks the same while it holds the selected tab. */
      .css-overflow-tabs [data-part='tab'][data-state='selected'],
      .css-overflow-tabs .ot-more[data-selected='true'] {
        color: var(--demo-fg);
        box-shadow: inset 0 -2px 0 var(--demo-accent);
      }
      .css-overflow-tabs [data-part='tab']:focus-visible,
      .css-overflow-tabs .ot-more:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      .css-overflow-tabs .ot-panel {
        z-index: 10;
        box-sizing: border-box;
        min-inline-size: 160px;
        margin-block-start: 4px;
        padding: 4px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow);
      }
      .css-overflow-tabs .ot-item {
        display: flex;
        align-items: center;
        box-sizing: border-box;
        inline-size: 100%;
        padding: 8px 12px;
        border-radius: var(--demo-radius);
        color: var(--demo-fg);
        font-size: 14px;
        line-height: 20px;
        text-align: start;
        cursor: pointer;
      }
      .css-overflow-tabs .ot-item:hover,
      .css-overflow-tabs .ot-item:focus {
        background: var(--demo-muted);
      }
      .css-overflow-tabs .ot-item:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      /* The selected tab's entry: accent, semibold and a check drawn with two borders. */
      .css-overflow-tabs .ot-item[data-state='checked'] {
        color: var(--demo-accent-fg);
        font-weight: 600;
      }
      .css-overflow-tabs .ot-item[data-state='checked']::after {
        content: '';
        flex-shrink: 0;
        /* The borders count in the 6 by 10 box, as they do under Tailwind's reset. */
        box-sizing: border-box;
        inline-size: 6px;
        block-size: 10px;
        margin-inline-start: auto;
        border: solid currentColor;
        border-width: 0 2px 2px 0;
        transform: translateY(-1px) rotate(45deg);
      }
      .css-overflow-tabs empty-tortilla-tab-panel:not([hidden]) {
        display: block;
        border-radius: var(--demo-radius);
      }
      .css-overflow-tabs empty-tortilla-tab-panel p {
        margin: 0;
        padding-block-start: 12px;
        font-size: 14px;
        line-height: 20px;
      }
      .css-overflow-tabs empty-tortilla-tab-panel:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
    </style>
    ${renderOverflowTabs(args, { trigger: 'ot-more', panel: 'ot-panel', item: 'ot-item' })}
  `,
  play: inTestRunner(overflowPlay),
};

// ── Find in page + URL fragment ─────────────────────────────────────────────

/**
 * `hiddenUntilFound`: Ctrl/⌘+F reaches the text of the inactive panels, and a match selects
 * its tab. `syncHash`: the selected tab's id is the URL fragment, so `#billing` links straight
 * to that tab.
 */
const renderFindTabs = (args: Record<string, any>, panelClass: string, panelHostClass = '') => html`
  <empty-tortilla-tabs
    .value=${args.value}
    .defaultValue=${args.defaultValue ?? 'profile'}
    .orientation=${args.orientation}
    .activationMode=${args.activationMode}
    .hiddenUntilFound=${Boolean(args.hiddenUntilFound)}
    .ariaLabel=${args.ariaLabel}
    .syncHash=${Boolean(args.syncHash)}
    .outerClass=${args.outerClass}
    .listClass=${args.listClass}
    .tabClass=${args.tabClass}
    .indicatorClass=${args.indicatorClass}
  >
    <button slot="tabs" data-tab-id="profile">Profile</button>
    <button slot="tabs" data-tab-id="billing">Billing</button>
    <button slot="tabs" data-tab-id="api">API keys</button>
    <empty-tortilla-tab-panel tab-id="profile" class=${panelHostClass} outer-class=${panelClass}>
      <p>Your display name and avatar appear on every comment you post.</p>
    </empty-tortilla-tab-panel>
    <empty-tortilla-tab-panel tab-id="billing" class=${panelHostClass} outer-class=${panelClass}>
      <p>Invoices are emailed on the first of the month. Change the VAT number on file here.</p>
    </empty-tortilla-tab-panel>
    <empty-tortilla-tab-panel tab-id="api" class=${panelHostClass} outer-class=${panelClass}>
      <p>Rotate a key at any time; the old one keeps working for 24 hours.</p>
    </empty-tortilla-tab-panel>
  </empty-tortilla-tabs>
`;

const FIND_HINT =
  'Press Ctrl+F (⌘F) and search for “VAT number”: the Billing tab is selected on the match. The selected tab is written to the URL fragment.';

/**
 * Storybook shows the story in a frame whose address bar a visitor never sees, so the story
 * prints the frame's fragment: after each change, and whenever the address itself moves (Back,
 * Forward, a fragment typed by hand), which fires no change event when it names nothing here.
 */
const hashLine = () =>
  html`URL fragment (this preview frame's own address):
    <code data-hash ${ref(watchHash)}>${location.hash || 'none'}</code>`;

/** Follows the frame's `hashchange` for as long as the readout is on the page. */
const watchHash = (out?: Element) => {
  if (!out) return;
  const show = () => {
    if (!out.isConnected) {
      window.removeEventListener('hashchange', show);
      return;
    }
    out.textContent = location.hash || 'none';
  };
  window.addEventListener('hashchange', show);
};

const showHash = (e: Event) => {
  const out = (e.currentTarget as HTMLElement).querySelector('[data-hash]');
  if (out) out.textContent = location.hash || 'none';
};

const findTabsPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const panels = canvasElement.querySelectorAll<HTMLElement>('empty-tortilla-tab-panel');
  await waitFor(() => expect(panels[1]).toHaveAttribute('hidden', 'until-found'));
  // What the browser does on a find-in-page match: drop `hidden`, then fire beforematch.
  panels[1].removeAttribute('hidden');
  panels[1].dispatchEvent(new Event('beforematch', { bubbles: true }));
  const canvas = within(canvasElement);
  await waitFor(() =>
    expect(canvas.getByRole('tab', { name: 'Billing' })).toHaveAttribute('aria-selected', 'true'),
  );
  await waitFor(() => expect(location.hash).toBe('#billing'));
  expect(canvasElement.querySelector('[data-hash]')).toHaveTextContent('#billing');
  history.replaceState(history.state, '', location.pathname + location.search);
};

export const TailwindFindInPage: Story = {
  name: 'Tailwind — Find in page and deep links',
  parameters: { tailwind: true },
  args: {
    defaultValue: 'profile',
    hiddenUntilFound: true,
    syncHash: true,
    outerClass: 'w-full max-w-lg font-sans',
    listClass: 'flex flex-wrap border-b border-line',
    tabClass:
      'inline-flex h-9 cursor-pointer items-center border-b-2 border-transparent px-3 text-sm font-medium text-fg-muted motion-safe:transition-colors hover:text-fg data-[state=default]:hover:border-line-strong data-[state=selected]:border-accent data-[state=selected]:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50',
  },
  render: (args) => html`
    <div @emptyTortillaTabsChange=${showHash}>
      <p class="mb-3 max-w-lg text-sm text-fg-muted">${FIND_HINT}</p>
      <p
        class="mb-3 max-w-lg text-sm text-fg-muted [&_code]:font-mono [&_code]:text-[13px] [&_code]:leading-none"
      >
        ${hashLine()}
      </p>
      ${renderFindTabs(args, 'p-4 text-sm', TW_PANEL_HOST)}
    </div>
  `,
  play: inTestRunner(findTabsPlay),
};

export const CSSFindInPage: Story = {
  name: 'CSS — Find in page and deep links',
  parameters: { tailwind: false },
  args: { defaultValue: 'profile', hiddenUntilFound: true, syncHash: true, outerClass: 'ft-tabs' },
  render: (args) => html`
    <style>
      .ft-hint {
        max-inline-size: 32rem;
        margin: 0 0 12px;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg-muted);
      }
      /* The fragment: a monospace face at a set size and line height, so it never grows the
         line (a bare code element would take the browser's smaller default monospace). */
      .ft-hint code {
        font-family:
          ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New',
          monospace;
        font-size: 13px;
        line-height: 1;
      }
      .ft-tabs {
        max-inline-size: 32rem;
      }
      .ft-tabs [data-part='list'] {
        display: flex;
        flex-wrap: wrap;
        border-bottom: 1px solid var(--demo-line);
      }
      .ft-tabs [data-part='tab'] {
        box-sizing: border-box;
        display: inline-flex;
        align-items: center;
        block-size: 36px;
        margin: 0;
        padding: 0 12px;
        border: 0;
        border-bottom: 2px solid transparent;
        background: none;
        color: var(--demo-fg-muted);
        font: inherit;
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        cursor: pointer;
      }
      .ft-tabs [data-part='tab']:hover {
        color: var(--demo-fg);
      }
      .ft-tabs [data-part='tab'][data-state='default']:hover {
        border-bottom-color: var(--demo-line-strong);
      }
      /* Selected: the text darkens and an accent underline marks it, not a colour alone. */
      .ft-tabs [data-part='tab'][data-state='selected'] {
        color: var(--demo-fg);
        border-bottom-color: var(--demo-accent);
      }
      .ft-tabs [data-part='tab']:focus-visible,
      .ft-tabs empty-tortilla-tab-panel:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      @media (prefers-reduced-motion: no-preference) {
        .ft-tabs [data-part='tab'] {
          transition:
            color 0.15s,
            border-color 0.15s;
        }
      }
      .ft-tabs empty-tortilla-tab-panel:not([hidden]) {
        display: block;
        border-radius: var(--demo-radius);
      }
      .ft-panel {
        padding: 16px;
        font-size: 14px;
        line-height: 20px;
      }
      .ft-panel p {
        margin: 0;
      }
    </style>
    <div @emptyTortillaTabsChange=${showHash}>
      <p class="ft-hint">${FIND_HINT}</p>
      <p class="ft-hint">${hashLine()}</p>
      ${renderFindTabs(args, 'ft-panel')}
    </div>
  `,
  play: inTestRunner(findTabsPlay),
};
