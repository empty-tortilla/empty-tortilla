import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Form/Knob',
  component: 'empty-tortilla-knob',
  tags: ['autodocs'],
  args: {
    label: 'Volume',
    min: 0,
    max: 100,
    step: 1,
    startAngle: -135,
    sweep: 270,
    disabled: false,
    readonly: false,
    required: false,
    showOutput: false,
    outputLive: 'off',
    valueText: '{value}',
    onEmptyTortillaKnobInput: fn(),
    onEmptyTortillaKnobChange: fn(),
  },
  argTypes: {
    numberFormat: { control: 'object' },
    locale: { control: 'text' },
    label: { control: 'text' },
    min: { control: 'number' },
    max: { control: 'number' },
    step: { control: 'number' },
    largeStep: { control: 'number' },
    startAngle: { control: { type: 'number', min: -180, max: 180 } },
    sweep: { control: { type: 'number', min: 30, max: 360 } },
    value: { control: 'number' },
    defaultValue: { control: 'number' },
    disabled: { control: 'boolean' },
    readonly: { control: 'boolean' },
    required: { control: 'boolean' },
    ariaLabel: { control: 'text' },
    ariaLabelledby: { control: 'text' },
    showOutput: { control: 'boolean' },
    outputLive: { control: 'select', options: ['polite', 'assertive', 'off'] },
    valueText: { control: 'text' },
    name: { control: 'text' },
    outerClass: { control: 'text' },
    headerClass: { control: 'text' },
    dialClass: { control: 'text' },
    trackClass: { control: 'text' },
    indicatorClass: { control: 'text' },
    outputClass: { control: 'text' },
    labelClass: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

/** Every prop bound through args so any story's Controls panel works. */
const renderKnob = (args: Record<string, any>, slot: ReturnType<typeof html> = html``) => html`
  <empty-tortilla-knob
    .label=${args.label ?? 'Volume'}
    .min=${args.min ?? 0}
    .max=${args.max ?? 100}
    .step=${args.step ?? 1}
    .largeStep=${args.largeStep}
    .startAngle=${args.startAngle ?? -135}
    .sweep=${args.sweep ?? 270}
    .value=${args.value}
    .defaultValue=${args.defaultValue}
    ?disabled=${Boolean(args.disabled)}
    ?readonly=${Boolean(args.readonly)}
    ?required=${Boolean(args.required)}
    .ariaLabel=${args.ariaLabel}
    .ariaLabelledby=${args.ariaLabelledby}
    .showOutput=${Boolean(args.showOutput)}
    .outputLive=${args.outputLive ?? 'off'}
    .valueText=${args.valueText ?? '{value}'}
    .name=${args.name}
    .outerClass=${args.outerClass}
    .locale=${args.locale}
    .numberFormat=${args.numberFormat}
    .headerClass=${args.headerClass}
    .dialClass=${args.dialClass}
    .trackClass=${args.trackClass}
    .indicatorClass=${args.indicatorClass}
    .outputClass=${args.outputClass}
    .labelClass=${args.labelClass}
    @emptyTortillaKnobInput=${(e: CustomEvent<number>) => {
      args.onEmptyTortillaKnobInput?.(e);
      // The readout slotted inside the dial follows the value (the styled stories use it).
      const readout = (e.currentTarget as HTMLElement).querySelector<HTMLElement>('[data-readout]');
      if (readout) readout.textContent = `${e.detail}${readout.dataset.readout ?? ''}`;
    }}
    @emptyTortillaKnobChange=${args.onEmptyTortillaKnobChange}
    >${slot}</empty-tortilla-knob
  >
`;

const play = async ({ args, canvasElement }: { args: any; canvasElement: HTMLElement }) => {
  const dial = within(canvasElement).getByRole('slider');
  const before = Number(dial.getAttribute('aria-valuenow'));
  dial.focus();
  await userEvent.keyboard('{ArrowUp}');
  await waitFor(() => expect(Number(dial.getAttribute('aria-valuenow'))).toBeGreaterThan(before));
  expect(args.onEmptyTortillaKnobChange).toHaveBeenCalled();
  // The readout slotted inside the dial (styled stories) follows the value.
  const readout = canvasElement.querySelector('[data-readout]');
  if (readout) expect(readout.textContent).toBe(`${dial.getAttribute('aria-valuenow')}%`);
};

// The unstyled stories draw the least a dial needs to be seen at all: a ring and a pointer turned
// by the angle the component writes. Scoped to the state-marks wrapper, so only these use it.
const BARE_DIAL = html`<style>
  [data-story-state-marks] [data-empty-tortilla-component-name='knob'] [data-part='dial'] {
    position: relative;
    width: 64px;
    height: 64px;
    border: 2px solid var(--demo-line-strong);
    border-radius: 50%;
  }
  [data-story-state-marks] [data-empty-tortilla-component-name='knob'] [data-part='indicator'] {
    position: absolute;
    inset: 0;
    display: grid;
    justify-content: center;
    transform: rotate(var(--empty-tortilla-knob-angle));
  }
  [data-story-state-marks]
    [data-empty-tortilla-component-name='knob']
    [data-part='indicator']::before {
    content: '';
    width: 2px;
    height: 24px;
    margin-top: 4px;
    background: var(--demo-fg);
  }
</style>`;

/**
 * Bare by design: the label, the value readout and the dial, which the library draws nothing
 * into. Focus the dial and press the arrow keys, or drag round its centre, and watch the
 * readout. One exception: the dial has no size of its own, so the story gives it a size and
 * an edge; without it there is nothing to see or drag.
 */
export const Default: Story = {
  args: { value: 40, showOutput: true },
  render: (args) =>
    html`<!-- default-unstyled-exception: the dial has no size of its own; bare it is zero pixels and cannot be seen or dragged -->
      <style>
        [data-knob-area] [data-part='dial'] {
          inline-size: 64px;
          block-size: 64px;
          border: 1px solid;
        }
      </style>
      <div data-knob-area>${renderKnob(args)}</div>`,
  play: inTestRunner(play),
};

/** Switched off: out of the tab order, and neither keys nor a drag turn it. */
export const Disabled: Story = {
  parameters: { stateMarks: true },
  args: { value: 40, disabled: true, showOutput: true },
  render: (args) => html`${BARE_DIAL}${renderKnob(args)}`,
  play: inTestRunner(async ({ canvasElement }) => {
    expect(within(canvasElement).getByRole('slider')).toHaveAttribute('aria-disabled', 'true');
  }),
};

/** Focusable and announced, with its value locked at 40: neither keys nor a drag turn it. */
export const Readonly: Story = {
  parameters: { stateMarks: true },
  args: { value: 40, readonly: true, showOutput: true },
  render: (args) => html`${BARE_DIAL}${renderKnob(args)}`,
  play: inTestRunner(async ({ canvasElement }) => {
    const dial = within(canvasElement).getByRole('slider');
    expect(dial).toHaveAttribute('aria-readonly', 'true');
    dial.focus();
    await userEvent.keyboard('{ArrowUp}');
    expect(dial).toHaveAttribute('aria-valuenow', '40');
  }),
};

/**
 * The dial is drawn by the stylesheet from two things the component gives it: the angle custom
 * property (rotates the indicator) and `data-percent` (fills a conic arc through a second custom
 * property here). Nothing is positioned by the component.
 */
export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    value: 65,
    showOutput: true,
    valueText: '{value}%',
    outerClass:
      'inline-grid w-40 gap-3 rounded-lg border border-line bg-surface p-5 shadow-sm data-[state=disabled]:opacity-50',
    headerClass: 'flex items-center justify-between gap-3',
    labelClass: 'text-xs font-semibold uppercase tracking-widest text-fg-muted',
    outputClass: 'ms-auto font-mono text-sm tabular-nums text-accent-fg',
    dialClass:
      'relative mx-auto grid h-28 w-28 cursor-grab place-items-center rounded-full bg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-[dragging=true]:cursor-grabbing data-[dragging=true]:shadow-md data-[state=disabled]:cursor-not-allowed data-[state=readonly]:cursor-default',
    // The mask's opaque stop is a theme token: a mask is never seen, only its alpha counts.
    trackClass:
      'absolute inset-1 rounded-full [background:conic-gradient(from_-135deg,var(--demo-accent)_calc(var(--pct)*2.7deg),var(--demo-line-strong)_0_270deg,transparent_270deg)] [mask:radial-gradient(circle,transparent_60%,var(--demo-fg)_61%)]',
    indicatorClass:
      'absolute inset-0 grid justify-center [transform:rotate(var(--empty-tortilla-knob-angle))] before:mt-2 before:block before:h-4 before:w-1 before:rounded-full before:bg-fg',
  },
  render: (args) =>
    html`<style>
        .knob-tw [data-part='dial'] {
          --pct: attr(data-percent);
        }
        /* attr() in a custom property is not yet interoperable: mirror data-percent by hand. */
        ${Array.from({ length: 101 }, (_, i) => `.knob-tw [data-percent='${i}']{--pct:${i}}`).join(
          '\n',
        )}
      </style>
      <div class="knob-tw">
        ${renderKnob(
          args,
          html`<span class="text-lg font-semibold tabular-nums" data-readout="%"
            >${args.value ?? 65}%</span
          >`,
        )}
      </div>`,
  play: inTestRunner(play),
};

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  args: { value: 65, showOutput: true, valueText: '{value}%' },
  render: (args) => html`
    <style>
      .knob-css [data-empty-tortilla-component-name='knob'] {
        display: inline-grid;
        gap: 12px;
        box-sizing: border-box;
        width: 160px;
        padding: 20px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-sm);
      }
      .knob-css [data-empty-tortilla-component-name='knob'][data-state='disabled'] {
        opacity: 0.5;
      }
      .knob-css [data-part='header'] {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
      }
      .knob-css [data-empty-tortilla-component-name='label'] {
        font-size: 12px;
        line-height: 16px;
        font-weight: 600;
        letter-spacing: 0.1em;
        text-transform: uppercase;
        color: var(--demo-fg-muted);
      }
      .knob-css [data-part='output'] {
        margin-inline-start: auto;
        font-family:
          ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New',
          monospace;
        font-size: 14px;
        line-height: 20px;
        font-variant-numeric: tabular-nums;
        color: var(--demo-accent-fg);
      }
      .knob-css [data-part='dial'] {
        position: relative;
        display: grid;
        place-items: center;
        width: 112px;
        height: 112px;
        margin: 0 auto;
        border-radius: 9999px;
        background: var(--demo-subtle);
        cursor: grab;
        font-size: 18px;
        line-height: 28px;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
      }
      .knob-css [data-part='dial'][data-state='disabled'] {
        cursor: not-allowed;
      }
      .knob-css [data-part='dial'][data-state='readonly'] {
        cursor: default;
      }
      .knob-css [data-part='dial'][data-dragging='true'] {
        cursor: grabbing;
        box-shadow: var(--demo-shadow);
      }
      .knob-css [data-part='dial']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      /* The arc: --pct mirrors data-percent (attr() in custom properties is not interoperable yet). */
      .knob-css [data-part='track'] {
        position: absolute;
        inset: 4px;
        border-radius: 9999px;
        background: conic-gradient(
          from -135deg,
          var(--demo-accent) calc(var(--pct, 0) * 2.7deg),
          var(--demo-line-strong) 0 270deg,
          transparent 270deg
        );
        /* A mask: only the alpha of its opaque stop counts. */
        mask: radial-gradient(circle, transparent 60%, var(--demo-fg) 61%);
      }
      /* The pointer: rotated by the component's angle. */
      .knob-css [data-part='indicator'] {
        position: absolute;
        inset: 0;
        display: grid;
        justify-content: center;
        transform: rotate(var(--empty-tortilla-knob-angle));
      }
      .knob-css [data-part='indicator']::before {
        content: '';
        display: block;
        width: 4px;
        height: 16px;
        margin-top: 8px;
        border-radius: 9999px;
        background: var(--demo-fg);
      }
      ${Array.from({ length: 101 }, (_, i) => `.knob-css [data-percent='${i}']{--pct:${i}}`).join(
        '\n',
      )}
    </style>
    <div class="knob-css">
      ${renderKnob(args, html`<span data-readout="%">${args.value ?? 65}%</span>`)}
    </div>
  `,
  play: inTestRunner(play),
};

// ── Full turn (360° sweep) ─────────────────────────────────────────────────
// `startAngle: 0` and `sweep: 360` make a heading dial: no dead zone, the whole ring is the
// range and north sits at twelve o'clock. The arc becomes a full ring that fills clockwise from
// the top, four compass marks replace the gap at the bottom, and the readout is in degrees.

/** One arrow step turns the heading by `step` degrees; the readout inside the dial follows. */
const fullTurnPlay = async ({ args, canvasElement }: { args: any; canvasElement: HTMLElement }) => {
  const dial = within(canvasElement).getByRole('slider');
  expect(dial).toHaveAttribute('aria-valuetext', `${args.value}°`);
  dial.focus();
  await userEvent.keyboard('{ArrowUp}');
  await waitFor(() =>
    expect(dial).toHaveAttribute('aria-valuenow', String(args.value + args.step)),
  );
  expect(args.onEmptyTortillaKnobChange).toHaveBeenCalled();
  expect(canvasElement.querySelector('[data-readout]')!.textContent).toBe(
    `${args.value + args.step}°`,
  );
};

/**
 * The four compass points round the dial's edge: each mark is turned to its place, and its
 * letter turned back so it stays upright. The dial's content is hidden from AT already.
 */
const compass = (cls: string, letterCls: string) =>
  ['N', 'E', 'S', 'W'].map(
    (p, i) =>
      html`<span class=${cls} data-compass=${p} style="--turn: ${i * 90}deg"
        ><span class=${letterCls} data-compass-letter>${p}</span></span
      >`,
  );

const fullTurnArgs = {
  label: 'Heading',
  min: 0,
  max: 359,
  step: 15,
  startAngle: 0,
  sweep: 360,
  showOutput: true,
  valueText: '{value}°',
};

export const TailwindFullTurn: Story = {
  name: 'Tailwind — Full turn',
  parameters: { tailwind: true },
  args: {
    ...fullTurnArgs,
    value: 45,
    outerClass:
      'inline-grid w-48 max-w-full gap-3 rounded-lg border border-line bg-surface p-5 shadow-sm data-[state=disabled]:opacity-50',
    headerClass: 'flex items-center justify-between gap-3',
    labelClass: 'text-xs font-semibold uppercase tracking-widest text-fg-muted',
    outputClass: 'ms-auto font-mono text-sm tabular-nums text-accent-fg',
    dialClass:
      'relative mx-auto grid h-36 w-36 cursor-grab place-items-center rounded-full bg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-[dragging=true]:cursor-grabbing data-[dragging=true]:shadow-md data-[state=disabled]:cursor-not-allowed data-[state=readonly]:cursor-default',
    // The mask's opaque stop is a theme token: a mask is never seen, only its alpha counts.
    trackClass:
      'absolute inset-1 rounded-full [background:conic-gradient(var(--demo-accent)_calc(var(--pct)*3.6deg),var(--demo-line-strong)_0)] [mask:radial-gradient(circle,transparent_64%,var(--demo-fg)_65%)]',
    indicatorClass:
      'absolute inset-0 grid justify-center [transform:rotate(var(--empty-tortilla-knob-angle))] before:mt-2.5 before:block before:h-0 before:w-0 before:border-x-[6px] before:border-b-[12px] before:border-x-transparent before:border-b-fg',
  },
  render: (args) =>
    html`<style>
        ${Array.from(
          { length: 101 },
          (_, i) => `.knob-turn-tw [data-percent='${i}']{--pct:${i}}`,
        ).join('\n')}
      </style>
      <div class="knob-turn-tw">
        ${renderKnob(
          args,
          html`${compass(
              'absolute inset-0 grid justify-center pt-6 text-[10px] font-semibold leading-none text-fg-subtle [transform:rotate(var(--turn))]',
              'block self-start [transform:rotate(calc(var(--turn)*-1))]',
            )}<span class="text-lg font-semibold tabular-nums" data-readout="°"
              >${args.value ?? 45}°</span
            >`,
        )}
      </div>`,
  play: inTestRunner(fullTurnPlay),
};

export const CSSFullTurn: Story = {
  name: 'CSS — Full turn',
  parameters: { tailwind: false },
  args: { ...fullTurnArgs, value: 45 },
  render: (args) => html`
    <style>
      .knob-turn-css [data-empty-tortilla-component-name='knob'] {
        display: inline-grid;
        gap: 12px;
        box-sizing: border-box;
        width: 192px;
        max-inline-size: 100%;
        padding: 20px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-sm);
      }
      .knob-turn-css [data-empty-tortilla-component-name='knob'][data-state='disabled'] {
        opacity: 0.5;
      }
      .knob-turn-css [data-part='header'] {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
      }
      .knob-turn-css [data-empty-tortilla-component-name='label'] {
        font-size: 12px;
        line-height: 16px;
        font-weight: 600;
        letter-spacing: 0.1em;
        text-transform: uppercase;
        color: var(--demo-fg-muted);
      }
      .knob-turn-css [data-part='output'] {
        margin-inline-start: auto;
        font-family:
          ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New',
          monospace;
        font-size: 14px;
        line-height: 20px;
        font-variant-numeric: tabular-nums;
        color: var(--demo-accent-fg);
      }
      .knob-turn-css [data-part='dial'] {
        position: relative;
        display: grid;
        place-items: center;
        width: 144px;
        height: 144px;
        margin: 0 auto;
        border-radius: 9999px;
        background: var(--demo-subtle);
        cursor: grab;
        font-size: 18px;
        line-height: 28px;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
      }
      .knob-turn-css [data-part='dial'][data-state='disabled'] {
        cursor: not-allowed;
      }
      .knob-turn-css [data-part='dial'][data-state='readonly'] {
        cursor: default;
      }
      .knob-turn-css [data-part='dial'][data-dragging='true'] {
        cursor: grabbing;
        box-shadow: var(--demo-shadow);
      }
      .knob-turn-css [data-part='dial']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      /* A full ring, filled clockwise from twelve o'clock; --pct mirrors data-percent. */
      .knob-turn-css [data-part='track'] {
        position: absolute;
        inset: 4px;
        border-radius: 9999px;
        background: conic-gradient(
          var(--demo-accent) calc(var(--pct, 0) * 3.6deg),
          var(--demo-line-strong) 0
        );
        /* A mask: only the alpha of its opaque stop counts. */
        mask: radial-gradient(circle, transparent 64%, var(--demo-fg) 65%);
      }
      /* The pointer: a triangle at the rim, rotated by the component's angle. */
      .knob-turn-css [data-part='indicator'] {
        position: absolute;
        inset: 0;
        display: grid;
        justify-content: center;
        transform: rotate(var(--empty-tortilla-knob-angle));
      }
      .knob-turn-css [data-part='indicator']::before {
        content: '';
        display: block;
        width: 0;
        height: 0;
        margin-top: 10px;
        border-inline: 6px solid transparent;
        border-bottom: 12px solid var(--demo-fg);
      }
      .knob-turn-css [data-compass] {
        position: absolute;
        inset: 0;
        display: grid;
        justify-content: center;
        padding-top: 24px;
        font-size: 10px;
        line-height: 1;
        font-weight: 600;
        color: var(--demo-fg-subtle);
        transform: rotate(var(--turn));
      }
      .knob-turn-css [data-compass-letter] {
        display: block;
        align-self: start;
        transform: rotate(calc(var(--turn) * -1));
      }
      ${Array.from(
        { length: 101 },
        (_, i) => `.knob-turn-css [data-percent='${i}']{--pct:${i}}`,
      ).join('\n')}
    </style>
    <div class="knob-turn-css">
      ${renderKnob(
        args,
        html`${compass('', '')}<span data-readout="°">${args.value ?? 45}°</span>`,
      )}
    </div>
  `,
  play: inTestRunner(fullTurnPlay),
};
