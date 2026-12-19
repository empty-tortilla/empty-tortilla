import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

// The panel on its own panel: the first of three tab panels is bound to args, the other two
// are fixed context. The styled pair reuses the look of the tabs' own Styled pair.
const meta: Meta = {
  title: 'Interactive/TabPanel',
  component: 'empty-tortilla-tab-panel',
  tags: ['autodocs'],
  args: {
    tabId: 'tab1',
  },
  argTypes: {
    tabId: { control: 'text' },
    outerClass: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

/**
 * Bare by design: three native buttons as tabs and the panel they show, in the browser's own
 * look. The first panel is bound to the controls; only the selected panel is visible.
 */
export const Default: Story = {
  render: (args) => html`
    <empty-tortilla-tabs default-value="tab1">
      <button slot="tabs" data-tab-id="tab1">Tab 1</button>
      <button slot="tabs" data-tab-id="tab2">Tab 2</button>
      <button slot="tabs" data-tab-id="tab3">Tab 3</button>
      <empty-tortilla-tab-panel .tabId=${args.tabId} .outerClass=${args.outerClass}>
        <p>Panel 1 content</p>
      </empty-tortilla-tab-panel>
      <empty-tortilla-tab-panel tab-id="tab2"><p>Panel 2 content</p></empty-tortilla-tab-panel>
      <empty-tortilla-tab-panel tab-id="tab3"><p>Panel 3 content</p></empty-tortilla-tab-panel>
    </empty-tortilla-tabs>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('tabpanel')).toHaveTextContent('Panel 1 content');
  }),
};

// ── Styled (Tailwind / CSS pair) ────────────────────────────────────────────
// The tabs' own "Styled" look, with the panel's two boxes styled: the host, which takes a Tab
// stop of its own when its first content is text (APG) and so gets the same focus outline as
// every other control, and the inner wrapper (`outerClass`), which holds the padding. The
// first panel is the args-bound one; the other two share its classes as fixed context.

const PANELS = [
  ['tab1', 'Account', 'Manage your account settings and preferences.'],
  ['tab2', 'Notifications', 'Configure your notification preferences.'],
  ['tab3', 'Security', 'Update your security settings and password.'],
] as const;

const renderStyled = (
  args: Record<string, any>,
  c: { tabs?: string; list?: string; tab?: string; host?: string; body: string },
) => html`
  <empty-tortilla-tabs
    default-value="tab1"
    outer-class=${c.tabs ?? ''}
    list-class=${c.list ?? ''}
    tab-class=${c.tab ?? ''}
  >
    ${PANELS.map(([id, label]) => html`<button slot="tabs" data-tab-id=${id}>${label}</button>`)}
    <empty-tortilla-tab-panel
      .tabId=${args.tabId}
      .outerClass=${args.outerClass}
      class=${c.host ?? ''}
    >
      <p>${PANELS[0][2]}</p>
    </empty-tortilla-tab-panel>
    ${PANELS.slice(1).map(
      ([id, , body]) =>
        html`<empty-tortilla-tab-panel tab-id=${id} outer-class=${c.body} class=${c.host ?? ''}
          ><p>${body}</p></empty-tortilla-tab-panel
        >`,
    )}
  </empty-tortilla-tabs>
`;

const styledPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const panel = canvas.getByRole('tabpanel');
  expect(panel).toHaveTextContent('Manage your account settings');
  // Text first, so the panel is a Tab stop of its own.
  expect(panel).toHaveAttribute('tabindex', '0');
  await userEvent.click(canvas.getByRole('tab', { name: 'Security' }));
  await waitFor(() =>
    expect(canvas.getByRole('tabpanel')).toHaveTextContent('Update your security settings'),
  );
};

const TW_BODY = 'p-4 text-sm';

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: { outerClass: TW_BODY },
  render: (args) =>
    renderStyled(args, {
      tabs: 'w-full max-w-lg font-sans',
      list: 'flex flex-wrap border-b border-line',
      tab: 'inline-flex h-9 cursor-pointer items-center border-b-2 border-transparent px-3 text-sm font-medium text-fg-muted motion-safe:transition-colors hover:text-fg data-[state=default]:hover:border-line-strong data-[state=selected]:border-accent data-[state=selected]:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
      host: 'block rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
      body: TW_BODY,
    }),
  play: inTestRunner(styledPlay),
};

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  args: { outerClass: 'tp-body' },
  render: (args) => html`
    <style>
      .tp-demo {
        max-inline-size: 32rem;
      }
      .tp-demo [data-part='list'] {
        display: flex;
        flex-wrap: wrap;
        border-bottom: 1px solid var(--demo-line);
      }
      .tp-demo [data-part='tab'] {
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
      .tp-demo [data-part='tab']:hover {
        color: var(--demo-fg);
      }
      .tp-demo [data-part='tab'][data-state='default']:hover {
        border-bottom-color: var(--demo-line-strong);
      }
      /* Selected: the text darkens and an accent underline marks it, not a colour alone. */
      .tp-demo [data-part='tab'][data-state='selected'] {
        color: var(--demo-fg);
        border-bottom-color: var(--demo-accent);
      }
      @media (prefers-reduced-motion: no-preference) {
        .tp-demo [data-part='tab'] {
          transition:
            color 0.15s,
            border-color 0.15s;
        }
      }
      .tp-demo [data-part='indicator'] {
        display: none;
      }
      /* The panel host: a block, rounded so its focus outline matches the tabs'. */
      .tp-demo empty-tortilla-tab-panel:not([hidden]) {
        display: block;
        border-radius: var(--demo-radius);
      }
      .tp-demo [data-part='tab']:focus-visible,
      .tp-demo empty-tortilla-tab-panel:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      /* The panel's own wrapper, the outerClass box. */
      .tp-demo .tp-body {
        padding: 16px;
        font-size: 14px;
        line-height: 20px;
      }
      .tp-demo .tp-body p {
        margin: 0;
      }
    </style>
    <div class="tp-demo">${renderStyled(args, { body: 'tp-body' })}</div>
  `,
  play: inTestRunner(styledPlay),
};
