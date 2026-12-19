import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing } from 'lit';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Display/Rolling Number',
  component: 'empty-tortilla-rolling-number',
  tags: ['autodocs'],
  args: {
    value: 1234,
    locale: 'en',
    duration: 600,
    disableAnimations: false,
  },
  argTypes: {
    value: { control: 'number' },
    locale: { control: 'text' },
    numberFormat: { control: 'object' },
    duration: { control: { type: 'number', min: 0, step: 100 } },
    disableAnimations: { control: 'boolean' },
    outerClass: { control: 'text' },
    digitClass: { control: 'text' },
    stripClass: { control: 'text' },
    charClass: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

/**
 * The base styles give each column a height and clip it, and stack the strip — without that an
 * odometer is a column of ten digits. Every story has them (`renderOdometer`), the bare Default
 * included: they are geometry only, and without them the component does not work at all.
 */
const BASE_CSS = html`
  <!-- default-unstyled-exception: bare, every column prints its whole 0 to 9 strip and no value can be read; one digit's height and a clip, nothing else -->
  <style>
    [data-rolling-demo] [data-part='digit'] {
      display: inline-block;
      height: 1em;
      overflow: hidden;
      vertical-align: top;
    }
    [data-rolling-demo] [data-part='strip'] {
      display: flex;
      flex-direction: column;
      line-height: 1;
    }
    [data-rolling-demo] [data-part='char'] {
      display: inline-block;
      height: 1em;
      line-height: 1;
      vertical-align: top;
    }
  </style>
`;

/**
 * Every prop bound through args so any story's Controls panel works. Two
 * buttons change the value so the roll can be seen; their icons are decoration, so each is
 * named for what it does ("Add 250"). `cls` holds the styled stories' looks.
 */
const renderNumber = (
  args: Record<string, any>,
  cls: { root?: string; controls?: string; button?: string; primary?: string } = {},
) => html`
  <div data-rolling-demo class=${cls.root || nothing}>
    <empty-tortilla-rolling-number
      .value=${args.value ?? 1234}
      .locale=${args.locale ?? 'en'}
      .numberFormat=${args.numberFormat}
      .duration=${args.duration ?? 600}
      ?disable-animations=${Boolean(args.disableAnimations)}
      .outerClass=${args.outerClass}
      .digitClass=${args.digitClass}
      .stripClass=${args.stripClass}
      .charClass=${args.charClass}
    ></empty-tortilla-rolling-number>
    <div data-controls class=${cls.controls || nothing} role="group" aria-label="Change the value">
      <button
        type="button"
        class=${cls.button || nothing}
        aria-label="Subtract 37"
        @click=${(e: Event) => bump(e, -37)}
      >
        <empty-tortilla-icon icon="lucide:minus" size="14" aria-hidden="true"></empty-tortilla-icon>
        37
      </button>
      <button
        type="button"
        data-primary
        class=${cls.primary || nothing}
        aria-label="Add 250"
        @click=${(e: Event) => bump(e, 250)}
      >
        <empty-tortilla-icon icon="lucide:plus" size="14" aria-hidden="true"></empty-tortilla-icon>
        250
      </button>
    </div>
  </div>
`;

const bump = (e: Event, by: number) => {
  const el = (e.currentTarget as HTMLElement)
    .closest('[data-rolling-demo]')!
    .querySelector<any>('empty-tortilla-rolling-number');
  el.value = Number(el.value) + by;
};

/** The odometer with its base styles: every story but the Default. */
const renderOdometer = (args: Record<string, any>, cls: Parameters<typeof renderNumber>[1] = {}) =>
  html`${BASE_CSS}${renderNumber(args, cls)}`;

const play = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const value = canvasElement.querySelector<HTMLElement>('[data-part="value"]')!;
  const before = value.textContent;
  await userEvent.click(canvas.getByRole('button', { name: 'Add 250' }));
  await waitFor(() => expect(value.textContent).not.toBe(before));
  expect(canvasElement.querySelectorAll('[data-part="digit"]').length).toBeGreaterThan(0);
};

/**
 * Bare apart from geometry: each column is one digit high and clipped, which the component
 * needs to read as an odometer at all (without it every digit's full strip of 0 to 9 runs
 * inline). No look: no colour, font or spacing. The two buttons change the value.
 */
export const Default: Story = {
  render: (args) => renderOdometer(args),
  play: inTestRunner(play),
};

export const Currency: Story = {
  args: { value: 48250.5, locale: 'de-DE', numberFormat: { style: 'currency', currency: 'EUR' } },
  render: (args) => renderOdometer(args),
  play: inTestRunner(play),
};

// The odometer is a card; each digit sits in its own cell, tinted while it rolls. It is a size
// smaller under 640 px so six digits still fit a phone at the WCAG text-spacing settings.
const TW_BUTTON =
  'inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md border px-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    value: 128_530,
    outerClass:
      'inline-flex items-baseline rounded-lg border border-line bg-surface px-4 py-4 font-mono text-4xl leading-none font-semibold tabular-nums text-fg shadow-md sm:px-6 sm:text-5xl sm:leading-none',
    digitClass:
      'rounded-md bg-muted px-1 motion-safe:transition-colors [[data-state=rolling]_&]:bg-accent-soft',
    charClass: 'px-0.5 text-fg-subtle',
  },
  render: (args) =>
    renderOdometer(args, {
      root: 'inline-grid gap-3',
      controls: 'flex gap-2',
      button: `${TW_BUTTON} border-line-strong bg-surface text-fg hover:bg-muted`,
      primary: `${TW_BUTTON} border-transparent bg-accent text-on-accent hover:bg-accent-hover`,
    }),
  play: inTestRunner(play),
};

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  args: { value: 128_530 },
  render: (args) => html`
    <style>
      [data-rolling-demo].css {
        display: inline-grid;
        gap: 12px;
      }
      /* A card; a size smaller under 640 px so six digits fit a phone with text spacing on. */
      [data-rolling-demo].css [data-empty-tortilla-component-name='rolling-number'] {
        display: inline-flex;
        align-items: baseline;
        padding: 16px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow);
        color: var(--demo-fg);
        font-family:
          ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New',
          monospace;
        font-size: 36px;
        line-height: 1;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
      }
      @media (min-width: 640px) {
        [data-rolling-demo].css [data-empty-tortilla-component-name='rolling-number'] {
          padding-inline: 24px;
          font-size: 48px;
        }
      }
      /* Each digit in its own cell, tinted while it rolls. */
      [data-rolling-demo].css [data-part='digit'] {
        padding: 0 4px;
        border-radius: var(--demo-radius);
        background: var(--demo-muted);
      }
      [data-rolling-demo].css [data-state='rolling'] [data-part='digit'] {
        background: var(--demo-accent-soft);
      }
      @media (prefers-reduced-motion: no-preference) {
        [data-rolling-demo].css [data-part='digit'] {
          transition: background-color 0.15s ease;
        }
      }
      [data-rolling-demo].css [data-part='char'] {
        padding: 0 2px;
        color: var(--demo-fg-subtle);
      }
      [data-rolling-demo].css [data-controls] {
        display: flex;
        gap: 8px;
      }
      [data-rolling-demo].css [data-controls] button {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        box-sizing: border-box;
        height: 36px;
        margin: 0;
        padding: 0 12px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
        color: var(--demo-fg);
        font: inherit;
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        cursor: pointer;
      }
      /* An icon is a block in the button's flex row, so it centres on the label. */
      [data-rolling-demo].css [data-controls] [data-empty-tortilla-component-name='icon'] {
        display: block;
      }
      [data-rolling-demo].css [data-controls] button:hover {
        background: var(--demo-muted);
      }
      [data-rolling-demo].css [data-controls] button:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      [data-rolling-demo].css [data-controls] [data-primary] {
        border-color: transparent;
        background: var(--demo-accent);
        color: var(--demo-on-accent);
      }
      [data-rolling-demo].css [data-controls] [data-primary]:hover {
        background: var(--demo-accent-hover);
      }
    </style>
    ${renderOdometer(args, { root: 'css' })}
  `,
  play: inTestRunner(play),
};
