import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Form/Slider',
  component: 'empty-tortilla-slider',
  tags: ['autodocs'],
  args: {
    disabled: false,
    focusableWhenDisabled: false,
    label: 'Volume',
    orientation: 'horizontal',
    range: false,
    rangeOutputFormat: '{start} – {end}',
    startThumbLabel: '{label} minimum',
    endThumbLabel: '{label} maximum',
    readonly: false,
    showOutput: false,
    minStepsBetweenThumbs: 0,
    restrictToMarks: false,
    outputLive: 'off',
    onEmptyTortillaSliderChange: fn(),
    onEmptyTortillaSliderInput: fn(),
  },
  argTypes: {
    focusableWhenDisabled: { control: 'boolean' },
    disabledReason: { control: 'text' },
    numberFormat: { control: 'object' },
    locale: { control: 'text' },
    label: { control: 'text' },
    min: { control: 'number' },
    max: { control: 'number' },
    step: { control: 'number' },
    value: { control: 'number' },
    defaultValue: { control: 'number' },
    disabled: { control: 'boolean' },
    readonly: { control: 'boolean' },
    showOutput: { control: 'boolean' },
    orientation: { control: 'select', options: ['horizontal', 'vertical'] },
    range: { control: 'boolean' },
    rangeOutputFormat: { control: 'text' },
    startThumbLabel: { control: 'text' },
    endThumbLabel: { control: 'text' },
    ariaLabel: { control: 'text' },
    ariaLabelledby: { control: 'text' },
    outputLive: { control: 'select', options: ['off', 'polite', 'assertive'] },
    name: { control: 'text' },
    inputId: { control: 'text' },
    outerClass: { control: 'text' },
    controlClass: { control: 'text' },
    trackClass: { control: 'text' },
    rangeClass: { control: 'text' },
    thumbClass: { control: 'text' },
    inputClass: { control: 'text' },
    labelClass: { control: 'text' },
    outputClass: { control: 'text' },
    largeStep: { control: 'number' },
    minStepsBetweenThumbs: { control: { type: 'number', min: 0 } },
    marks: { control: 'object' },
    restrictToMarks: { control: 'boolean' },
    marksClass: { control: 'text' },
    markClass: { control: 'text' },
    markLabelClass: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

/** Every prop bound through args so any story's Controls panel works. */
const renderSlider = (args: Record<string, any>) => html`
  <empty-tortilla-slider
    .label=${args.label ?? 'Volume'}
    .min=${args.min}
    .max=${args.max}
    .step=${args.step}
    .value=${args.value}
    .defaultValue=${args.defaultValue}
    ?disabled=${Boolean(args.disabled)}
    .focusableWhenDisabled=${Boolean(args.focusableWhenDisabled)}
    .disabledReason=${args.disabledReason}
    ?readonly=${Boolean(args.readonly)}
    ?show-output=${Boolean(args.showOutput)}
    .orientation=${args.orientation}
    .ariaLabel=${args.ariaLabel}
    .ariaLabelledby=${args.ariaLabelledby}
    .outputLive=${args.outputLive ?? 'off'}
    .name=${args.name}
    .inputId=${args.inputId}
    .outerClass=${args.outerClass}
    .locale=${args.locale}
    .numberFormat=${args.numberFormat}
    .controlClass=${args.controlClass}
    .trackClass=${args.trackClass}
    .rangeClass=${args.rangeClass}
    .thumbClass=${args.thumbClass}
    .inputClass=${args.inputClass}
    .labelClass=${args.labelClass}
    .outputClass=${args.outputClass}
    .largeStep=${args.largeStep}
    .minStepsBetweenThumbs=${args.minStepsBetweenThumbs ?? 0}
    .marks=${args.marks}
    ?restrict-to-marks=${Boolean(args.restrictToMarks)}
    .marksClass=${args.marksClass}
    .markClass=${args.markClass}
    .markLabelClass=${args.markLabelClass}
    .rangeOutputFormat=${args.rangeOutputFormat ?? '{start} – {end}'}
    .startThumbLabel=${args.startThumbLabel ?? '{label} minimum'}
    .endThumbLabel=${args.endThumbLabel ?? '{label} maximum'}
    ?range=${Boolean(args.range)}
    @emptyTortillaSliderChange="${args.onEmptyTortillaSliderChange}"
    @emptyTortillaSliderInput="${args.onEmptyTortillaSliderInput}"
  ></empty-tortilla-slider>
`;

// ── The look every styled slider shares ────────────────────────────────────
// The component draws the track and the fill (`track`, `range` parts); the native input is laid
// over them, transparent apart from its thumb (sized: an `appearance: none` thumb with no size
// loses Chrome's pointer mapping). Track `line-strong` (it is the control's only boundary), fill
// `accent`, thumb a surface disc with an accent rim; focus is an outline on the thumb; disabled
// greys all three. In range mode the component brings the input nearest the pointer to the
// front, so a click always reaches the thumb the user is aiming at; `data-active` marks it.
// The input itself carries a transparent 2 px outline, as in the CSS twin: invisible, painted by
// forced colours, and the box the thumb's focus outline belongs to.

const RANGE_INPUT_TW =
  'absolute inset-0 m-0 h-full w-full cursor-pointer appearance-none bg-transparent outline-2 outline-solid outline-transparent ' +
  '[&::-webkit-slider-runnable-track]:bg-transparent [&::-moz-range-track]:bg-transparent ' +
  '[&::-webkit-slider-thumb]:box-border [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-accent [&::-webkit-slider-thumb]:bg-surface [&::-webkit-slider-thumb]:shadow-sm ' +
  '[&::-moz-range-thumb]:box-border [&::-moz-range-thumb]:h-5 [&::-moz-range-thumb]:w-5 [&::-moz-range-thumb]:appearance-none [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-accent [&::-moz-range-thumb]:bg-surface [&::-moz-range-thumb]:shadow-sm ' +
  '[&:focus-visible::-webkit-slider-thumb]:outline-2 [&:focus-visible::-webkit-slider-thumb]:outline-solid [&:focus-visible::-webkit-slider-thumb]:outline-offset-2 [&:focus-visible::-webkit-slider-thumb]:outline-ring [&:focus-visible::-moz-range-thumb]:outline-2 [&:focus-visible::-moz-range-thumb]:outline-solid [&:focus-visible::-moz-range-thumb]:outline-offset-2 [&:focus-visible::-moz-range-thumb]:outline-ring ' +
  'data-[active=true]:z-[2] data-[state=disabled]:cursor-not-allowed data-[state=disabled]:[&::-webkit-slider-thumb]:border-line-strong data-[state=disabled]:[&::-moz-range-thumb]:border-line-strong';

/** The drawn parts of every Tailwind slider below, and its header. */
const SLIDER_TW = {
  labelClass: 'text-sm font-medium text-fg',
  outputClass: 'ms-auto text-sm tabular-nums text-accent-fg',
  controlClass: 'relative h-6',
  trackClass:
    'absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-line-strong [[data-state=disabled]_&]:bg-line',
  rangeClass:
    'absolute top-0 h-full rounded-full bg-accent [[data-state=disabled]_&]:bg-fg-disabled',
  thumbClass: 'hidden',
  inputClass: RANGE_INPUT_TW,
};

/** The same look in plain CSS, scoped under `scope` (an element around the slider). */
const sliderCss = (scope: string) => `
      ${scope} [data-part='header'] {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }
      ${scope} [data-empty-tortilla-component-name='label'] {
        font-size: 14px;
        font-weight: 500;
        line-height: 20px;
        color: var(--demo-fg);
      }
      ${scope} [data-part='output'] {
        font-size: 14px;
        line-height: 20px;
        font-variant-numeric: tabular-nums;
        color: var(--demo-accent-fg);
      }
      /* The control is the stacking box: track, fill and the input(s) are absolute inside it. */
      ${scope} [data-part='control'] {
        position: relative;
        height: 24px;
      }
      ${scope} [data-part='track'] {
        position: absolute;
        inset-inline: 0;
        top: 50%;
        height: 6px;
        translate: 0 -50%;
        border-radius: 9999px;
        background: var(--demo-line-strong);
      }
      /* inset-inline-start and width come from the component, in percent. */
      ${scope} [data-part='range'] {
        position: absolute;
        top: 0;
        height: 100%;
        border-radius: 9999px;
        background: var(--demo-accent);
      }
      ${scope} [data-part='thumb'] {
        display: none;
      }
      /* Disabled: the track in the separator colour, so its extent still shows on the page. */
      ${scope} [data-state='disabled'] [data-part='track'] {
        background: var(--demo-line);
      }
      ${scope} [data-state='disabled'] [data-part='range'] {
        background: var(--demo-fg-disabled);
      }
      ${scope} [data-part='input'] {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        margin: 0;
        padding: 0;
        appearance: none;
        background: transparent;
        outline: 2px solid transparent;
        cursor: pointer;
      }
      ${scope} [data-part='input'][data-active='true'] {
        z-index: 2;
      }
      ${scope} [data-part='input'][data-state='disabled'] {
        cursor: not-allowed;
      }
      ${scope} [data-part='input']::-webkit-slider-runnable-track {
        background: transparent;
      }
      ${scope} [data-part='input']::-moz-range-track {
        background: transparent;
      }
      /* One rule per engine, the pseudo-element on every selector, and a size on the thumb. */
      ${scope} [data-part='input']::-webkit-slider-thumb {
        box-sizing: border-box;
        width: 20px;
        height: 20px;
        appearance: none;
        border: 2px solid var(--demo-accent);
        border-radius: 9999px;
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-sm);
      }
      ${scope} [data-part='input']::-moz-range-thumb {
        box-sizing: border-box;
        width: 20px;
        height: 20px;
        appearance: none;
        border: 2px solid var(--demo-accent);
        border-radius: 9999px;
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-sm);
      }
      ${scope} [data-part='input']:focus-visible::-webkit-slider-thumb {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      ${scope} [data-part='input']:focus-visible::-moz-range-thumb {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      ${scope} [data-part='input'][data-state='disabled']::-webkit-slider-thumb {
        border-color: var(--demo-line-strong);
      }
      ${scope} [data-part='input'][data-state='disabled']::-moz-range-thumb {
        border-color: var(--demo-line-strong);
      }
`;

// ── Default ────────────────────────────────────────────────────────────────

export const Default: Story = {
  args: { label: 'Volume' },
  render: renderSlider,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const slider = canvas.getByRole('slider');
    await userEvent.click(slider);
    await userEvent.keyboard('{ArrowRight}');
    expect(args.onEmptyTortillaSliderInput).toHaveBeenCalled();
  }),
};

// ── With Output ────────────────────────────────────────────────────────────

export const WithOutput: Story = {
  args: { label: 'Brightness', showOutput: true, value: 50 },
  render: renderSlider,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const slider = canvas.getByRole('slider');
    expect(slider).toHaveAttribute('aria-valuenow', '50');
    await userEvent.click(slider);
    await userEvent.keyboard('{ArrowRight}');
    expect(args.onEmptyTortillaSliderInput).toHaveBeenCalled();
  }),
};

// ── Vertical ───────────────────────────────────────────────────────────────

export const Vertical: Story = {
  args: { label: 'Height', orientation: 'vertical' },
  render: renderSlider,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const slider = canvas.getByRole('slider');
    await userEvent.click(slider);
    await userEvent.keyboard('{ArrowUp}');
    expect(args.onEmptyTortillaSliderInput).toHaveBeenCalled();
  }),
};

// ── Disabled ───────────────────────────────────────────────────────────────

export const Disabled: Story = {
  args: { label: 'Volume', disabled: true, value: 30 },
  render: renderSlider,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('slider')).toBeDisabled();
  }),
};

export const Readonly: Story = {
  args: { label: 'Volume', readonly: true, value: 30 },
  render: renderSlider,
  play: inTestRunner(async ({ canvasElement }) => {
    const host = canvasElement.querySelector('empty-tortilla-slider')!;
    // Read-only is not disabled: the value is locked, the control is not switched off.
    expect(host).toHaveAttribute('readonly');
    expect(
      canvasElement.querySelectorAll('input[disabled], select[disabled], button[disabled]'),
    ).toHaveLength(0);
  }),
};

// ── Tailwind styled ────────────────────────────────────────────────────────

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    label: 'Volume',
    showOutput: true,
    value: 60,
    ...SLIDER_TW,
    outerClass:
      'w-64 max-w-full flex flex-col gap-1.5 [&_[data-part=header]]:flex [&_[data-part=header]]:items-center [&_[data-part=header]]:gap-2',
  },
  // The same slider disabled below it, as in the CSS twin.
  render: (args) => html`
    <div class="flex flex-col gap-4">
      ${renderSlider(args)}
      ${renderSlider({ ...args, label: 'Disabled', value: 30, disabled: true, showOutput: false })}
    </div>
  `,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const [slider, disabled] = canvas.getAllByRole('slider');
    expect(disabled).toBeDisabled();
    expect(slider).toHaveAttribute('aria-valuenow', '60');
    await userEvent.click(slider);
    await userEvent.keyboard('{ArrowRight}');
    expect(args.onEmptyTortillaSliderInput).toHaveBeenCalled();
  }),
};

// ── CSS styled ─────────────────────────────────────────────────────────────

export const CSSStyled: Story = {
  args: { showOutput: true, value: 60 },
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  render: (args) => html`
    <style>
      .css-slider-demo {
        display: flex;
        flex-direction: column;
        gap: 16px;
      }
      .css-slider-demo [data-empty-tortilla-component-name='slider'] {
        display: flex;
        flex-direction: column;
        gap: 6px;
        width: min(256px, 100%);
      }
      ${sliderCss('.css-slider-demo')}
    </style>
    <div class="css-slider-demo">
      <empty-tortilla-slider
        .label=${args.label ?? 'Volume'}
        .min=${args.min}
        .max=${args.max}
        .step=${args.step}
        .value=${args.value ?? 60}
        .defaultValue=${args.defaultValue}
        ?disabled=${Boolean(args.disabled)}
        .focusableWhenDisabled=${Boolean(args.focusableWhenDisabled)}
        .disabledReason=${args.disabledReason}
        ?readonly=${Boolean(args.readonly)}
        ?show-output=${args.showOutput ?? true}
        .orientation=${args.orientation}
        .ariaLabel=${args.ariaLabel}
        .ariaLabelledby=${args.ariaLabelledby}
        .outputLive=${args.outputLive ?? 'off'}
        .name=${args.name}
        .inputId=${args.inputId}
        .outerClass=${args.outerClass}
        .controlClass=${args.controlClass}
        .trackClass=${args.trackClass}
        .rangeClass=${args.rangeClass}
        .thumbClass=${args.thumbClass}
        .inputClass=${args.inputClass}
        .labelClass=${args.labelClass}
        .outputClass=${args.outputClass}
        .largeStep=${args.largeStep}
        .minStepsBetweenThumbs=${args.minStepsBetweenThumbs ?? 0}
        .marks=${args.marks}
        ?restrict-to-marks=${Boolean(args.restrictToMarks)}
        .marksClass=${args.marksClass}
        .markClass=${args.markClass}
        .markLabelClass=${args.markLabelClass}
        .locale=${args.locale}
        .numberFormat=${args.numberFormat}
        .rangeOutputFormat=${args.rangeOutputFormat ?? '{start} – {end}'}
        .startThumbLabel=${args.startThumbLabel ?? '{label} minimum'}
        .endThumbLabel=${args.endThumbLabel ?? '{label} maximum'}
        ?range=${Boolean(args.range)}
        @emptyTortillaSliderChange="${args.onEmptyTortillaSliderChange}"
      ></empty-tortilla-slider>
      <empty-tortilla-slider label="Disabled" disabled value="30"></empty-tortilla-slider>
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const sliders = canvas.getAllByRole('slider');
    expect(sliders).toHaveLength(2);
    expect(sliders[0]).toHaveAttribute('aria-valuenow', '60');
    expect(sliders[1]).toBeDisabled();
  }),
};

// ── Focusable when disabled ───────────────────────────────────────────────

/**
 * A disabled slider that keeps its Tab stop: it is announced disabled, with `disabledReason` as
 * its description, and the keys or a drag change nothing.
 */
const FOCUSABLE_DISABLED_ARGS = {
  label: 'Master volume',
  value: 40,
  showOutput: true,
  disabled: true,
  focusableWhenDisabled: true,
  disabledReason: 'Your administrator has locked the volume.',
};

const focusableDisabledPlay = async ({
  args,
  canvasElement,
}: {
  args: any;
  canvasElement: HTMLElement;
}) => {
  const slider = within(canvasElement).getByRole('slider');
  // The control itself, not `toBeDisabled()`: jest-dom also counts the host's `disabled`
  // attribute as disabling everything inside, which the browser does not.
  expect((slider as HTMLInputElement).disabled).toBe(false);
  expect(slider).toHaveAttribute('aria-disabled', 'true');
  expect(slider).toHaveAccessibleDescription('Your administrator has locked the volume.');
  // Real Tab reaches it (slider.e2e.ts checks that in both browsers); user-event's emulated
  // `tab()` skips a range input inside a host carrying `disabled`, so focus it directly here.
  slider.focus();
  expect(slider).toHaveFocus();
  await userEvent.keyboard('{ArrowRight}{End}');
  expect(slider).toHaveAttribute('aria-valuenow', '40');
  expect(args.onEmptyTortillaSliderInput).not.toHaveBeenCalled();
};

export const TailwindFocusableDisabled: Story = {
  name: 'Tailwind — Focusable when disabled',
  parameters: { tailwind: true },
  args: {
    ...FOCUSABLE_DISABLED_ARGS,
    ...SLIDER_TW,
    outputClass: 'ms-auto text-sm tabular-nums text-fg-subtle',
    outerClass:
      'flex w-full max-w-72 flex-col gap-1.5 [&_[data-part=header]]:flex [&_[data-part=header]]:items-center [&_[data-part=header]]:gap-2',
  },
  render: (args) => html`
    <div class="flex flex-col gap-3 p-4">
      ${renderSlider(args)}
      <p class="max-w-72 text-xs text-fg-subtle">
        Tab reaches the slider; it is read as disabled with its reason, and the keys do nothing.
      </p>
    </div>
  `,
  play: inTestRunner(focusableDisabledPlay),
};

export const CSSFocusableDisabled: Story = {
  name: 'CSS — Focusable when disabled',
  parameters: { tailwind: false },
  args: { ...FOCUSABLE_DISABLED_ARGS, outerClass: 'fwd-slider' },
  render: (args) => html`
    <style>
      .fwd-demo {
        display: flex;
        flex-direction: column;
        gap: 12px;
        padding: 16px;
      }
      .fwd-demo .fwd-slider {
        display: flex;
        flex-direction: column;
        gap: 6px;
        width: min(288px, 100%);
      }
      .fwd-demo .fwd-slider [data-part='output'] {
        color: var(--demo-fg-subtle);
      }
      .fwd-demo .fwd-note {
        max-width: 288px;
        margin: 0;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      ${sliderCss('.fwd-demo')}
    </style>
    <div class="fwd-demo">
      ${renderSlider(args)}
      <p class="fwd-note">
        Tab reaches the slider; it is read as disabled with its reason, and the keys do nothing.
      </p>
    </div>
  `,
  play: inTestRunner(focusableDisabledPlay),
};

// ── Range ──────────────────────────────────────────────────────────────────

/** Two thumbs, one value: the pair is ascending and each end is its own tab stop. */
export const Range: Story = {
  args: { label: 'Price', range: true, value: [20, 80], showOutput: true },
  render: renderSlider,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const sliders = canvas.getAllByRole('slider');
    expect(sliders).toHaveLength(2);
    expect(sliders[0]).toHaveAccessibleName('Price minimum');
    expect(sliders[1]).toHaveAccessibleName('Price maximum');
    expect(canvasElement.querySelector('[data-part="output"]')).toHaveTextContent('20 – 80');
    await userEvent.click(sliders[1]);
    await userEvent.keyboard('{ArrowRight}');
    expect(args.onEmptyTortillaSliderInput).toHaveBeenCalled();
    const last = (args.onEmptyTortillaSliderInput as ReturnType<typeof fn>).mock.calls.at(-1)![0];
    // The detail is the pair: the start end stays, the end end moved.
    expect(last.detail).toEqual([20, 81]);
  }),
};

export const TailwindRange: Story = {
  name: 'Tailwind — Range',
  parameters: { tailwind: true },
  args: {
    label: 'Price',
    range: true,
    value: [200, 650],
    min: 0,
    max: 1000,
    step: 10,
    showOutput: true,
    // Dollars from the formatter, not from a "$" typed into `rangeOutputFormat`: each thumb's
    // spoken value (`aria-valuetext`) is then the "$200" the output shows.
    numberFormat: { style: 'currency', currency: 'USD', maximumFractionDigits: 0 },
    ...SLIDER_TW,
    outerClass:
      'w-full max-w-80 flex flex-col gap-1.5 [&_[data-part=header]]:flex [&_[data-part=header]]:items-center [&_[data-part=header]]:gap-2',
  },
  render: renderSlider,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const sliders = canvas.getAllByRole('slider');
    expect(sliders).toHaveLength(2);
    expect(canvasElement.querySelector('[data-part="output"]')).toHaveTextContent('$200 – $650');
    await userEvent.click(sliders[0]);
    await userEvent.keyboard('{ArrowRight}');
    expect(args.onEmptyTortillaSliderInput).toHaveBeenCalled();
    // Stencil renders on the next animation frame.
    const fill = canvasElement.querySelector<HTMLElement>('[data-part="range"]')!;
    await waitFor(() => expect(fill.style.insetInlineStart).toBe('21%'));
  }),
};

export const CSSRange: Story = {
  name: 'CSS — Range',
  parameters: { tailwind: false },
  args: {
    label: 'Price',
    range: true,
    value: [200, 650],
    min: 0,
    max: 1000,
    step: 10,
    showOutput: true,
    // Dollars from the formatter, not from a "$" typed into `rangeOutputFormat`: each thumb's
    // spoken value (`aria-valuetext`) is then the "$200" the output shows.
    numberFormat: { style: 'currency', currency: 'USD', maximumFractionDigits: 0 },
  },
  render: (args) => html`
    <style>
      .css-range-demo {
        width: min(320px, 100%);
      }
      .css-range-demo [data-empty-tortilla-component-name='slider'] {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      ${sliderCss('.css-range-demo')}
    </style>
    <div class="css-range-demo">${renderSlider(args)}</div>
  `,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const sliders = canvas.getAllByRole('slider');
    expect(sliders).toHaveLength(2);
    expect(canvasElement.querySelector('[data-part="output"]')).toHaveTextContent('$200 – $650');
    await userEvent.click(sliders[1]);
    await userEvent.keyboard('{ArrowLeft}');
    expect(args.onEmptyTortillaSliderInput).toHaveBeenCalled();
    await waitFor(() => expect(sliders[1]).toHaveAttribute('aria-valuenow', '640'));
  }),
};

// ── Vertical (`orientation="vertical"`) ────────────────────────────────────
// A three-band equalizer: the same track, fill and thumb as above, standing up. The component
// stands the native input up itself (bottom is the minimum, ArrowUp raises the value, and the
// platform reports a vertical slider) and places the fill from the bottom (`bottom` and
// `height`), so the drawn track is simply a tall one; nothing mirrors under RTL.

const VERTICAL_ARGS = {
  label: 'Bass',
  orientation: 'vertical',
  range: false,
  value: 4,
  min: -12,
  max: 12,
  step: 1,
  showOutput: true,
  numberFormat: { signDisplay: 'exceptZero' },
};

/** The other two bands of the equalizer: the same args, their own label and value. */
const EQ_BANDS = [
  { label: 'Mid', value: -2 },
  { label: 'Treble', value: 6 },
];

const verticalPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const sliders = within(canvasElement).getAllByRole('slider');
  expect(sliders).toHaveLength(3);
  expect(sliders[0]).toHaveAccessibleName('Bass');
  // Standing up: the control is taller than it is wide.
  const control = canvasElement.querySelector<HTMLElement>('[data-part="control"]')!;
  expect(control.offsetHeight).toBeGreaterThan(control.offsetWidth);
  sliders[0].focus();
  await userEvent.keyboard('{ArrowUp}');
  await waitFor(() => expect(sliders[0]).toHaveAttribute('aria-valuenow', '5'));
  expect(canvasElement.querySelector('[data-part="output"]')).toHaveTextContent('+5');
};

export const TailwindVertical: Story = {
  name: 'Tailwind — Vertical',
  parameters: { tailwind: true },
  args: {
    ...VERTICAL_ARGS,
    ...SLIDER_TW,
    outerClass:
      'flex w-16 flex-col items-center gap-1.5 [&_[data-part=header]]:flex [&_[data-part=header]]:flex-col [&_[data-part=header]]:items-center',
    outputClass: 'text-sm tabular-nums text-accent-fg',
    controlClass: 'relative h-40 w-6',
    trackClass:
      'absolute inset-y-0 left-1/2 w-1.5 -translate-x-1/2 rounded-full bg-line-strong [[data-state=disabled]_&]:bg-line',
    rangeClass:
      'absolute left-0 w-full rounded-full bg-accent [[data-state=disabled]_&]:bg-fg-disabled',
  },
  render: (args) => html`
    <div
      role="group"
      aria-labelledby="eq-tw-title"
      class="inline-flex max-w-full flex-col gap-3 rounded-lg border border-line bg-surface p-4"
    >
      <p id="eq-tw-title" class="m-0 text-sm font-semibold text-fg">Equalizer</p>
      <div class="flex flex-wrap gap-4">
        ${renderSlider(args)} ${EQ_BANDS.map((band) => renderSlider({ ...args, ...band }))}
      </div>
    </div>
  `,
  play: inTestRunner(verticalPlay),
};

export const CSSVertical: Story = {
  name: 'CSS — Vertical',
  parameters: { tailwind: false },
  args: { ...VERTICAL_ARGS },
  render: (args) => html`
    <style>
      .css-eq-demo {
        box-sizing: border-box;
        display: inline-flex;
        flex-direction: column;
        gap: 12px;
        max-width: 100%;
        padding: 16px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
      }
      .css-eq-demo .css-eq-title {
        margin: 0;
        font-size: 14px;
        font-weight: 600;
        line-height: 20px;
      }
      .css-eq-demo .css-eq-bands {
        display: flex;
        flex-wrap: wrap;
        gap: 16px;
      }
      .css-eq-demo [data-empty-tortilla-component-name='slider'] {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 6px;
        width: 64px;
      }
      ${sliderCss('.css-eq-demo')} .css-eq-demo [data-part='header'] {
        flex-direction: column;
        gap: 0;
      }
      .css-eq-demo [data-part='control'] {
        width: 24px;
        height: 160px;
      }
      /* A tall track; bottom and height of the fill come from the component, in percent. */
      .css-eq-demo [data-part='track'] {
        inset: 0 auto;
        left: 50%;
        width: 6px;
        height: auto;
        translate: -50% 0;
      }
      .css-eq-demo [data-part='range'] {
        top: auto;
        left: 0;
        width: 100%;
      }
    </style>
    <div class="css-eq-demo" role="group" aria-labelledby="eq-css-title">
      <p id="eq-css-title" class="css-eq-title">Equalizer</p>
      <div class="css-eq-bands">
        ${renderSlider(args)} ${EQ_BANDS.map((band) => renderSlider({ ...args, ...band }))}
      </div>
    </div>
  `,
  play: inTestRunner(verticalPlay),
};

// ── Image compare (a slider driving a clip-path) ──────────────────────────────

/** Two 800×500 "photos" drawn as SVG: the same scene, one washed out. */
// demo-theme-raw-start: the two photos are image content, identical in both themes
const comparePhoto = (after: boolean) =>
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500" viewBox="0 0 800 500">
      <rect width="800" height="500" fill="${after ? '#0ea5e9' : '#94a3b8'}"/>
      <circle cx="600" cy="140" r="70" fill="${after ? '#fde047' : '#e2e8f0'}"/>
      <path d="M0 320 Q 200 260 400 320 T 800 320 V 500 H 0 Z" fill="${after ? '#166534' : '#64748b'}"/>
      <path d="M0 400 Q 200 340 400 400 T 800 400 V 500 H 0 Z" fill="${after ? '#14532d' : '#475569'}"/>
      <text x="24" y="60" font-family="sans-serif" font-size="40" font-weight="700" fill="#fff" opacity=".85">${after ? 'After' : 'Before'}</text>
    </svg>`,
  );
// demo-theme-raw-end

/**
 * The slider is laid over the two images; its `emptyTortillaSliderInput` value becomes `--pos` on
 * the container, which clips the "after" layer and places the divider. The thumb — positioned
 * by the slider itself at `inset-inline-start: X%` — is drawn as the divider's grip. It lives
 * inside the `track` part, so the track stays rendered (unpainted, over the whole control).
 */
/** The grip's glyph, two chevrons: a mask, so it takes the colour painted behind it. */
const GRIP_ICON = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M9 7l-5 5 5 5M15 7l5 5-5 5'/%3E%3C/svg%3E")`;

const setComparePosition = (e: CustomEvent<number | [number, number]>) =>
  (e.currentTarget as HTMLElement).style.setProperty('--pos', Number(e.detail) + '%');

const comparePlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const box = canvasElement.querySelector<HTMLElement>('[data-compare]')!;
  const input = within(canvasElement).getByRole('slider');
  input.focus();
  await userEvent.keyboard('{ArrowRight}');
  await waitFor(() => expect(box.style.getPropertyValue('--pos')).toBe('51%'));
  await expect(within(canvasElement).getByAltText('After')).toBeInTheDocument();
};

export const TailwindImageCompare: Story = {
  name: 'Tailwind — Image compare',
  parameters: { tailwind: true },
  args: {
    label: 'Before and after',
    value: 50,
    showOutput: false,
    outerClass: 'absolute inset-0 flex flex-col',
    labelClass: 'sr-only',
    controlClass: 'relative flex-1',
    trackClass: 'pointer-events-none absolute inset-0',
    // The divider line, a 40px disc on it, and the chevrons centred on the disc (a mask from
    // the container's --grip, above the disc).
    thumbClass:
      'pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-surface shadow-md after:absolute after:top-1/2 after:left-1/2 after:size-10 after:-translate-x-1/2 after:-translate-y-1/2 after:rounded-full after:border-2 after:border-surface after:bg-fg after:shadow-lg before:absolute before:top-1/2 before:left-1/2 before:z-[1] before:size-5 before:-translate-x-1/2 before:-translate-y-1/2 before:bg-canvas before:[mask:var(--grip)_center/contain_no-repeat]',
    inputClass: 'absolute inset-0 m-0 h-full w-full cursor-ew-resize opacity-0',
  },
  render: (args) => html`
    <div
      data-compare
      class="relative w-full max-w-[640px] select-none overflow-hidden rounded-xl shadow-lg [--pos:50%] has-[[data-part=input]:focus-visible]:outline-2 has-[[data-part=input]:focus-visible]:outline-offset-2 has-[[data-part=input]:focus-visible]:outline-ring"
      style=${`--grip: ${GRIP_ICON}`}
      @emptyTortillaSliderInput=${setComparePosition}
    >
      <img src=${comparePhoto(false)} alt="Before" class="block w-full" draggable="false" />
      <img
        src=${comparePhoto(true)}
        alt="After"
        class="absolute inset-0 block w-full [clip-path:inset(0_0_0_var(--pos))]"
        draggable="false"
      />
      ${renderSlider(args)}
    </div>
  `,
  play: inTestRunner(comparePlay),
};

export const CSSImageCompare: Story = {
  name: 'CSS — Image compare',
  parameters: { tailwind: false },
  args: { label: 'Before and after', value: 50, showOutput: false },
  render: (args) => html`
    <style>
      .cmp {
        --pos: 50%;
        --grip: ${GRIP_ICON};
        position: relative;
        width: min(640px, 100%);
        max-width: 100%;
        overflow: hidden;
        border-radius: var(--demo-radius-xl);
        box-shadow: var(--demo-shadow-lg);
        user-select: none;
      }
      .cmp img {
        display: block;
        width: 100%;
      }
      .cmp .after {
        position: absolute;
        inset: 0;
        clip-path: inset(0 0 0 var(--pos));
      }
      .cmp [data-empty-tortilla-component-name='slider'] {
        position: absolute;
        inset: 0;
        display: flex;
        flex-direction: column;
      }
      .cmp [data-part='header'] {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip: rect(0 0 0 0);
      }
      .cmp [data-part='control'] {
        position: relative;
        flex: 1;
      }
      .cmp [data-part='track'] {
        position: absolute;
        inset: 0;
        pointer-events: none;
      }
      /* The thumb is placed by the slider (inset-inline-start); it becomes the divider. */
      .cmp [data-part='thumb'] {
        position: absolute;
        top: 0;
        bottom: 0;
        width: 2px;
        transform: translateX(-50%);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow);
        pointer-events: none;
      }
      /* A 40px disc on the line, and the chevrons centred on it (a mask, above the disc). */
      .cmp [data-part='thumb']::after {
        content: '';
        position: absolute;
        top: 50%;
        left: 50%;
        width: 40px;
        height: 40px;
        transform: translate(-50%, -50%);
        box-sizing: border-box;
        border: 2px solid var(--demo-surface);
        border-radius: 9999px;
        background: var(--demo-fg);
        box-shadow: var(--demo-shadow-lg);
      }
      .cmp [data-part='thumb']::before {
        content: '';
        position: absolute;
        top: 50%;
        left: 50%;
        z-index: 1;
        width: 20px;
        height: 20px;
        transform: translate(-50%, -50%);
        background: var(--demo-bg);
        mask: var(--grip) center / contain no-repeat;
      }
      .cmp [data-part='input'] {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        margin: 0;
        opacity: 0;
        cursor: ew-resize;
      }
      .cmp:has([data-part='input']:focus-visible) {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
    </style>
    <div class="cmp" data-compare @emptyTortillaSliderInput=${setComparePosition}>
      <img src=${comparePhoto(false)} alt="Before" draggable="false" />
      <img src=${comparePhoto(true)} alt="After" class="after" draggable="false" />
      ${renderSlider(args)}
    </div>
  `,
  play: inTestRunner(comparePlay),
};

// ── Pair: slide to confirm ───────────────────────────────────────────────────────
// The iOS "slide to unlock" pattern (CSS-Tricks' shimmer, shadcn's slide-to-confirm button):
// a pill track, a round handle that travels it, a fill trailing the handle, a shimmering hint
// that fades as the handle advances, "Release to confirm" near the end, and a snap-back with
// a little spring when released short of it. The drawing is the component's own `track`,
// `range` and `thumb` parts; the native range input sits over them, invisible, and keeps the
// pointer and the keyboard. One number drives every visual: `--stc-p` (0–1), a registered
// custom property (`@property`) mirrored from `emptyTortillaSliderInput`, so it can transition —
// the snap-back and the final settle are one `transition` on that property under a
// `data-snapping` flag, and the fill, the handle, the hint's opacity and parallax all follow
// it. Keyboard steps write the same property, so they animate too. Story-side only.

const CONFIRM_NEAR = 0.85;
const SNAP_MS = 550;

const confirmRoot = (e: Event) =>
  (e.currentTarget as HTMLElement).closest<HTMLElement>('[data-confirm]')!;

const setConfirmProgress = (root: HTMLElement, ratio: number) => {
  const r = Math.min(1, Math.max(0, ratio));
  root.style.setProperty('--stc-p', r.toFixed(4));
  // "Release to confirm" holds from the near mark through the very end, until the release:
  // a `< 1` bound here made the label vanish the moment the handle touched the end.
  root.toggleAttribute('data-near', r >= CONFIRM_NEAR && !root.hasAttribute('data-confirmed'));
};

/** Animates `--stc-p` to `to` under the snapping flag, then drops the flag. */
const settleConfirm = (root: HTMLElement, to: number) => {
  root.setAttribute('data-snapping', '');
  setConfirmProgress(root, to);
  window.clearTimeout(Number(root.dataset.snapTimer));
  root.dataset.snapTimer = String(
    window.setTimeout(() => root.removeAttribute('data-snapping'), SNAP_MS + 50),
  );
};

const onConfirmInput = (e: CustomEvent<number>) => {
  const root = confirmRoot(e);
  const max = Number(root.dataset.max ?? 100);
  root.removeAttribute('data-snapping');
  setConfirmProgress(root, e.detail / max);
};

const onConfirmChange = (e: CustomEvent<number>) => {
  const root = confirmRoot(e);
  const slider = root.querySelector('empty-tortilla-slider') as HTMLElement & {
    value?: number;
    disabled?: boolean;
  };
  const max = Number(root.dataset.max ?? 100);
  const status = root.querySelector<HTMLElement>('[data-confirm-status]')!;
  if (e.detail >= max) {
    root.setAttribute('data-confirmed', '');
    settleConfirm(root, 1);
    slider.disabled = true;
    status.textContent = 'Confirmed — the order was placed.';
    return;
  }
  // Short of the end: the value goes back to 0 at once (the native input is invisible), the
  // drawing springs back.
  slider.value = 0;
  settleConfirm(root, 0);
};

const onConfirmReset = (e: Event) => {
  const root = confirmRoot(e);
  const slider = root.querySelector('empty-tortilla-slider') as HTMLElement & {
    value?: number;
    disabled?: boolean;
  };
  root.removeAttribute('data-confirmed');
  slider.disabled = false;
  slider.value = 1;
  slider.value = 0;
  settleConfirm(root, 0);
  root.querySelector<HTMLElement>('[data-confirm-status]')!.textContent = '';
};

const slideToConfirmPlay = async ({
  args,
  canvasElement,
}: {
  args: any;
  canvasElement: HTMLElement;
}) => {
  const canvas = within(canvasElement);
  const slider = canvas.getByRole('slider', { name: 'Slide to confirm' });
  const root = canvasElement.querySelector<HTMLElement>('[data-confirm]')!;
  const near = root.querySelector<HTMLElement>('[data-confirm-near]')!;
  expect(slider).toHaveAttribute('aria-valuenow', '0');
  // "Release to confirm" shows from the near mark up to and including the end, until release.
  setConfirmProgress(root, 0.9);
  expect(root).toHaveAttribute('data-near');
  setConfirmProgress(root, 1);
  expect(root).toHaveAttribute('data-near');
  await waitFor(() => expect(getComputedStyle(near).opacity).toBe('1'));
  setConfirmProgress(root, 0);
  expect(root).not.toHaveAttribute('data-near');
  // A short slide snaps back to the start. Focus, not a click: a click on a range input lands
  // mid-track, a change of its own whose snap-back raced the keyboard step's.
  slider.focus();
  expect(slider).toHaveFocus();
  await userEvent.keyboard('{ArrowRight}');
  await waitFor(() => expect(slider).toHaveAttribute('aria-valuenow', '0'));
  expect(canvasElement.querySelector('[data-confirm]')).not.toHaveAttribute('data-confirmed');
  // All the way to the end confirms.
  await userEvent.keyboard('{End}');
  await waitFor(() => expect(canvas.getByRole('status')).toHaveTextContent('Confirmed'));
  expect(canvasElement.querySelector('[data-confirm]')).toHaveAttribute('data-confirmed');
  expect(args.onEmptyTortillaSliderChange).toHaveBeenCalled();
};

const slideToConfirmArgs = {
  label: 'Slide to confirm',
  min: 0,
  max: 100,
  step: 1,
  value: 0,
  showOutput: false,
};

/* The glyphs drawn in the handle: a double chevron before, a check once confirmed. They are
   masks, so the glyph takes the theme colour the variant paints behind it (--stc-glyph). */
const CONFIRM_ARROW = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M6 7l5 5-5 5M13 7l5 5-5 5'/%3E%3C/svg%3E")`;
const CONFIRM_CHECK = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2.8' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M5 12.5l4.5 4.5L19 7.5'/%3E%3C/svg%3E")`;

/*
 * Shared by both variants: the geometry and the motion. Sizes come from three custom
 * properties the variants set (pill height, padding, handle size); colours are the variant's
 * (--stc-hint and --stc-shine for the shimmer, --stc-glyph for the handle's glyph). The
 * registered property is what transitions; everything else is derived from it. Every
 * transition and animation is behind prefers-reduced-motion: no-preference.
 */
const SLIDE_TO_CONFIRM_MOTION = `
  @property --stc-p {
    syntax: '<number>';
    inherits: true;
    initial-value: 0;
  }
  [data-confirm] {
    --stc-p: 0;
    --stc-travel: calc(100% - var(--stc-handle));
    --stc-x: calc(max(0, var(--stc-p)) * var(--stc-travel));
  }
  [data-confirm] [data-empty-tortilla-component-name='slider'],
  [data-confirm] [data-part='control'] {
    position: absolute;
    inset: 0;
  }
  [data-confirm] [data-part='header'] label {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0 0 0 0);
    white-space: nowrap;
  }
  [data-confirm] [data-part='track'] {
    position: absolute;
    inset: var(--stc-pad);
    border-radius: 999px;
  }
  /* The fill runs from the start to the handle's far edge — derived, so the inline width the
     component writes is overridden on purpose. */
  [data-confirm] [data-part='range'] {
    position: absolute;
    inset: 0 auto 0 0;
    width: calc(var(--stc-x) + var(--stc-handle)) !important;
    border-radius: 999px;
    opacity: calc(min(1, var(--stc-p) * 6));
  }
  [data-confirm] [data-part='thumb'] {
    position: absolute;
    top: 0;
    inset-inline-start: var(--stc-x) !important;
    width: var(--stc-handle);
    height: var(--stc-handle);
    border-radius: 50%;
  }
  [data-confirm] [data-part='thumb']::after {
    content: '';
    position: absolute;
    inset: 0;
    background: var(--stc-glyph);
    -webkit-mask: ${CONFIRM_ARROW} center / 22px 22px no-repeat;
    mask: ${CONFIRM_ARROW} center / 22px 22px no-repeat;
  }
  [data-confirm][data-confirmed] [data-part='thumb']::after {
    -webkit-mask-image: ${CONFIRM_CHECK};
    mask-image: ${CONFIRM_CHECK};
  }
  [data-confirm] [data-part='input'] {
    position: absolute;
    inset: 0;
    z-index: 2;
    width: 100%;
    height: 100%;
    margin: 0;
    appearance: none;
    background: transparent;
    opacity: 0;
    cursor: grab;
  }
  [data-confirm] [data-part='input']:active {
    cursor: grabbing;
  }
  [data-confirm] [data-part='input']:disabled {
    cursor: default;
  }
  [data-confirm] [data-part='input']::-webkit-slider-thumb {
    width: var(--stc-handle);
    height: var(--stc-handle);
    appearance: none;
  }
  [data-confirm] [data-part='input']::-moz-range-thumb {
    width: var(--stc-handle);
    height: var(--stc-handle);
    border: 0;
  }
  /* The texts are centred on the pill; the hint is shifted into the room right of the handle
     at rest, fades and drifts with the progress. */
  [data-confirm] [data-confirm-text] {
    position: absolute;
    inset: 0;
    z-index: 1;
    display: grid;
    place-items: center;
    pointer-events: none;
    user-select: none;
    white-space: nowrap;
  }
  [data-confirm] [data-confirm-text] > span {
    grid-area: 1 / 1;
  }
  [data-confirm] [data-confirm-hint] {
    opacity: calc(1 - var(--stc-p) * 2.6);
    transform: translateX(calc(var(--stc-handle) / 2 + var(--stc-p) * 28px));
    color: var(--stc-hint);
  }
  /* Fade in only: on the way out (a snap-back) the text must not linger over the hint. */
  [data-confirm] [data-confirm-near],
  [data-confirm] [data-confirm-done] {
    opacity: 0;
  }
  [data-confirm][data-near] [data-confirm-near],
  [data-confirm][data-confirmed] [data-confirm-done] {
    opacity: 1;
  }
  [data-confirm][data-near] [data-confirm-hint],
  [data-confirm][data-confirmed] [data-confirm-hint],
  [data-confirm][data-confirmed] [data-confirm-near] {
    opacity: 0;
    animation: none;
  }
  @media (prefers-reduced-motion: no-preference) {
    [data-confirm][data-snapping] {
      transition: --stc-p ${SNAP_MS}ms cubic-bezier(0.22, 1.2, 0.36, 1);
    }
    [data-confirm][data-confirmed] [data-part='thumb'] {
      animation: stc-pop 0.45s cubic-bezier(0.34, 1.56, 0.64, 1) both;
    }
    [data-confirm] [data-confirm-hint] {
      background: linear-gradient(90deg, var(--stc-hint) 0 38%, var(--stc-shine) 50%, var(--stc-hint) 62% 100%);
      background-size: 240% 100%;
      -webkit-background-clip: text;
      background-clip: text;
      -webkit-text-fill-color: transparent;
      animation: stc-shimmer 2.6s ease-in-out infinite;
    }
    [data-confirm][data-near] [data-confirm-near],
    [data-confirm][data-confirmed] [data-confirm-done] {
      transition: opacity 0.2s ease;
    }
  }
  @keyframes stc-shimmer {
    from { background-position: 120% 0; }
    to { background-position: -120% 0; }
  }
  @keyframes stc-pop {
    0% { transform: scale(1); }
    40% { transform: scale(1.18); }
    100% { transform: scale(1); }
  }
`;

const renderConfirmText = () => html`
  <span data-confirm-text aria-hidden="true">
    <span data-confirm-hint>Slide to confirm</span>
    <span data-confirm-near>Release to confirm</span>
    <span data-confirm-done>Confirmed</span>
  </span>
`;

export const TailwindSlideToConfirm: Story = {
  name: 'Tailwind — Slide to confirm',
  parameters: { tailwind: true },
  args: {
    ...slideToConfirmArgs,
    labelClass: 'sr-only',
    rangeClass:
      'bg-accent motion-safe:transition-colors motion-safe:duration-300 group-data-[near]:bg-accent-hover group-data-[confirmed]:bg-success',
    thumbClass:
      'border border-line-strong bg-surface shadow-md [--stc-glyph:var(--demo-accent-fg)] group-data-[confirmed]:[--stc-glyph:var(--demo-success-fg)]',
  },
  render: (args) => html`
    <style>
      ${SLIDE_TO_CONFIRM_MOTION}
    </style>
    <div
      data-confirm
      data-max=${args.max ?? 100}
      class="stc-tw group flex w-full max-w-80 flex-col gap-2 font-sans [--stc-handle:48px] [--stc-hint:var(--demo-fg-muted)] [--stc-pad:4px] [--stc-shine:var(--demo-fg)]"
      @emptyTortillaSliderInput=${onConfirmInput}
      @emptyTortillaSliderChange=${onConfirmChange}
    >
      <div
        class="relative h-14 rounded-full border border-line-strong bg-muted motion-safe:transition-colors motion-safe:duration-300 has-[[data-part=input]:focus-visible]:outline-2 has-[[data-part=input]:focus-visible]:outline-offset-2 has-[[data-part=input]:focus-visible]:outline-ring group-data-[confirmed]:border-success group-data-[confirmed]:bg-success-soft group-data-[near]:bg-accent-soft"
      >
        <span
          class="contents text-sm font-semibold tracking-wide text-fg-muted group-data-[confirmed]:text-on-success group-data-[near]:text-on-accent"
          >${renderConfirmText()}</span
        >
        ${renderSlider(args)}
      </div>
      <div class="flex min-h-6 items-center justify-between text-xs text-fg-subtle">
        <span data-confirm-status role="status"></span>
        <button
          type="button"
          class="hidden min-h-6 rounded-sm px-1 font-medium text-accent-fg underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring group-data-[confirmed]:inline-block"
          @click=${onConfirmReset}
        >
          Reset
        </button>
      </div>
    </div>
  `,
  play: inTestRunner(slideToConfirmPlay),
};

export const CSSSlideToConfirm: Story = {
  name: 'CSS — Slide to confirm',
  parameters: { tailwind: false },
  args: { ...slideToConfirmArgs },
  render: (args) => html`
    <style>
      ${SLIDE_TO_CONFIRM_MOTION} .stc-demo {
        --stc-handle: 48px;
        --stc-pad: 4px;
        --stc-hint: var(--demo-fg-muted);
        --stc-shine: var(--demo-fg);
        display: flex;
        flex-direction: column;
        gap: 8px;
        width: min(320px, 100%);
      }
      .stc-demo .stc-pill {
        box-sizing: border-box;
        position: relative;
        height: 56px;
        border: 1px solid var(--demo-line-strong);
        border-radius: 9999px;
        background: var(--demo-muted);
        font-size: 14px;
        font-weight: 600;
        line-height: 20px;
        letter-spacing: 0.025em;
        color: var(--demo-fg-muted);
      }
      .stc-demo[data-near] .stc-pill {
        background: var(--demo-accent-soft);
        color: var(--demo-on-accent);
      }
      .stc-demo[data-confirmed] .stc-pill {
        border-color: var(--demo-success);
        background: var(--demo-success-soft);
        color: var(--demo-on-success);
      }
      .stc-demo .stc-pill:has([data-part='input']:focus-visible) {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .stc-demo [data-part='range'] {
        background: var(--demo-accent);
      }
      .stc-demo[data-near] [data-part='range'] {
        background: var(--demo-accent-hover);
      }
      .stc-demo[data-confirmed] [data-part='range'] {
        background: var(--demo-success);
      }
      .stc-demo [data-part='thumb'] {
        --stc-glyph: var(--demo-accent-fg);
        box-sizing: border-box;
        border: 1px solid var(--demo-line-strong);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow);
      }
      .stc-demo[data-confirmed] [data-part='thumb'] {
        --stc-glyph: var(--demo-success-fg);
      }
      @media (prefers-reduced-motion: no-preference) {
        .stc-demo .stc-pill,
        .stc-demo [data-part='range'] {
          transition: background-color 0.3s ease;
        }
      }
      .stc-demo .stc-foot {
        display: flex;
        align-items: center;
        justify-content: space-between;
        min-height: 24px;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .stc-demo .stc-foot button {
        display: none;
        min-height: 24px;
        margin: 0;
        padding: 0 4px;
        border: 0;
        border-radius: var(--demo-radius-sm);
        background: transparent;
        font: inherit;
        font-weight: 500;
        color: var(--demo-accent-fg);
        text-decoration: underline;
        cursor: pointer;
      }
      .stc-demo .stc-foot button:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .stc-demo[data-confirmed] .stc-foot button {
        display: inline-block;
      }
    </style>
    <div
      class="stc-demo"
      data-confirm
      data-max=${args.max ?? 100}
      @emptyTortillaSliderInput=${onConfirmInput}
      @emptyTortillaSliderChange=${onConfirmChange}
    >
      <div class="stc-pill">${renderConfirmText()} ${renderSlider(args)}</div>
      <div class="stc-foot">
        <span data-confirm-status role="status"></span>
        <button type="button" @click=${onConfirmReset}>Reset</button>
      </div>
    </div>
  `,
  play: inTestRunner(slideToConfirmPlay),
};

// ── Marks (`marks`) ────────────────────────────────────────────────────────
// Ticks along the track: a bare number is a tick, `{ value, label? }` a labelled one whose
// label is the value formatted like the output (`numberFormat` — degrees here). The marks sit
// in a box inset by half the thumb, so a tick lines up with the thumb's centre at that value.
// Shift+Arrow and PageUp/PageDown move ten steps.

const MARKS_ARGS = {
  label: 'Thermostat',
  range: false,
  value: 21,
  min: 10,
  max: 30,
  step: 0.5,
  showOutput: true,
  numberFormat: { style: 'unit', unit: 'celsius', maximumFractionDigits: 1 },
  marks: [
    { value: 10 },
    12.5,
    { value: 15 },
    17.5,
    { value: 20 },
    22.5,
    { value: 25 },
    27.5,
    { value: 30 },
  ],
};

const marksPlay = async ({
  args,
  canvasElement,
}: {
  args: Record<string, any>;
  canvasElement: HTMLElement;
}) => {
  await waitFor(() => expect(canvasElement.querySelectorAll('[data-part="mark"]')).toHaveLength(9));
  expect(canvasElement.querySelectorAll('[data-part="mark-label"]')).toHaveLength(5);
  expect(canvasElement.querySelector('[data-part="mark-label"]')).toHaveTextContent('10°C');
  const slider = within(canvasElement).getByRole('slider');
  slider.focus();
  await userEvent.keyboard('{PageUp}');
  await waitFor(() => expect(slider).toHaveAttribute('aria-valuenow', '26'));
  expect(args.onEmptyTortillaSliderInput).toHaveBeenCalled();
};

/** The Tailwind range look (own track, overlaid input) with a row of marks under it. */
const MARKS_TW = {
  ...SLIDER_TW,
  outerClass:
    'w-full max-w-80 flex flex-col gap-1.5 pb-10 [&_[data-part=header]]:flex [&_[data-part=header]]:items-center [&_[data-part=header]]:gap-2',
  marksClass: 'pointer-events-none absolute inset-x-2.5 top-1/2',
  markClass:
    'absolute h-2 w-px -translate-x-1/2 translate-y-1.5 bg-line-strong data-[in-range=true]:bg-accent',
  markLabelClass:
    'absolute left-1/2 top-3 -translate-x-1/2 whitespace-nowrap text-xs tabular-nums text-fg-subtle [[data-part=mark]:nth-child(even)>&]:top-7',
};

/**
 * Ticks along the track: a bare number is a tick, `{ value, label? }` a labelled one whose label
 * is the value formatted like the output (degrees here). A tick lines up with the thumb's centre
 * at that value. Shift+Arrow and PageUp / PageDown move ten steps.
 */
export const TailwindMarks: Story = {
  name: 'Tailwind — Marks',
  parameters: { tailwind: true },
  args: { ...MARKS_ARGS, ...MARKS_TW },
  render: renderSlider,
  play: inTestRunner(marksPlay),
};

/** On the CSS Range stylesheet: the marks box, the ticks and their labels. */
const MARKS_CSS = `
      .css-range-demo {
        padding-bottom: 40px;
      }
      .css-range-demo [data-part='marks'] {
        position: absolute;
        inset-inline: 10px;
        top: 50%;
        pointer-events: none;
      }
      .css-range-demo [data-part='mark'] {
        position: absolute;
        width: 1px;
        height: 8px;
        translate: -50% 6px;
        background: var(--demo-line-strong);
      }
      .css-range-demo [data-part='mark'][data-in-range='true'] {
        background: var(--demo-accent);
      }
      .css-range-demo [data-part='mark-label'] {
        position: absolute;
        top: 12px;
        left: 50%;
        translate: -50% 0;
        white-space: nowrap;
        font-size: 12px;
        line-height: 16px;
        font-variant-numeric: tabular-nums;
        color: var(--demo-fg-subtle);
      }
      /* Every other label a row lower: uneven marks (64, 128, 256 GB) sit too close for one row. */
      .css-range-demo [data-part='mark']:nth-child(even) [data-part='mark-label'] {
        top: 28px;
      }
`;

/**
 * Ticks along the track: a bare number is a tick, `{ value, label? }` a labelled one whose label
 * is the value formatted like the output (degrees here). A tick lines up with the thumb's centre
 * at that value. Shift+Arrow and PageUp / PageDown move ten steps.
 */
export const CSSMarks: Story = {
  name: 'CSS — Marks',
  parameters: { tailwind: false },
  args: { ...MARKS_ARGS },
  render: (args) => html`
    <style>
      ${MARKS_CSS}
    </style>
    ${CSSRange.render!(args, undefined as never)}
  `,
  play: inTestRunner(marksPlay),
};

// ── Restricted to marks (`restrictToMarks`) ────────────────────────────────
// The value can only be one of the marks, which need not be evenly spaced: the arrows go to
// the next mark, a drag snaps to the nearest one.

const RESTRICTED_ARGS = {
  label: 'Storage',
  range: false,
  value: 256,
  min: 64,
  max: 1024,
  step: 1,
  showOutput: true,
  restrictToMarks: true,
  numberFormat: { style: 'unit', unit: 'gigabyte' },
  marks: [
    { value: 64 },
    { value: 128 },
    { value: 256 },
    { value: 512 },
    // No label of its own: a mark reads as the output and the thumb's spoken value do there.
    { value: 1024 },
  ],
};

const restrictedPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const slider = within(canvasElement).getByRole('slider');
  slider.focus();
  await userEvent.keyboard('{ArrowRight}');
  await waitFor(() => expect(slider).toHaveAttribute('aria-valuenow', '512'));
  await userEvent.keyboard('{ArrowLeft}{ArrowLeft}');
  await waitFor(() => expect(slider).toHaveAttribute('aria-valuenow', '128'));
  await userEvent.keyboard('{End}');
  await waitFor(() => expect(slider).toHaveAttribute('aria-valuenow', '1024'));
};

/**
 * The value can only be one of the marks, which need not be evenly spaced: the arrow keys go to
 * the next mark, and a drag snaps to the nearest one.
 */
export const TailwindRestrictedMarks: Story = {
  name: 'Tailwind — Restricted to marks',
  parameters: { tailwind: true },
  args: { ...RESTRICTED_ARGS, ...MARKS_TW },
  render: renderSlider,
  play: inTestRunner(restrictedPlay),
};

/**
 * The value can only be one of the marks, which need not be evenly spaced: the arrow keys go to
 * the next mark, and a drag snaps to the nearest one.
 */
export const CSSRestrictedMarks: Story = {
  name: 'CSS — Restricted to marks',
  parameters: { tailwind: false },
  args: { ...RESTRICTED_ARGS },
  render: CSSMarks.render,
  play: inTestRunner(restrictedPlay),
};

// ── Minimum gap between thumbs (`minStepsBetweenThumbs`) ───────────────────
// Range mode: the two ends stay at least ten steps ($100) apart, by pointer and by keyboard.

const gapPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const sliders = within(canvasElement).getAllByRole('slider');
  sliders[0].focus();
  await userEvent.keyboard('{End}');
  await waitFor(() => expect(sliders[0]).toHaveAttribute('aria-valuenow', '550'));
  expect(canvasElement.querySelector('[data-part="output"]')).toHaveTextContent('$550 – $650');
};

/** Range mode with a minimum gap: the two ends stay at least ten steps ($100) apart, by pointer and by keyboard. */
export const TailwindMinGap: Story = {
  name: 'Tailwind — Minimum gap between thumbs',
  parameters: { tailwind: true },
  args: { ...TailwindRange.args, minStepsBetweenThumbs: 10 },
  render: renderSlider,
  play: inTestRunner(gapPlay),
};

/** Range mode with a minimum gap: the two ends stay at least ten steps ($100) apart, by pointer and by keyboard. */
export const CSSMinGap: Story = {
  name: 'CSS — Minimum gap between thumbs',
  parameters: { tailwind: false },
  args: { ...CSSRange.args, value: [200, 650], minStepsBetweenThumbs: 10 },
  render: CSSRange.render,
  play: inTestRunner(gapPlay),
};

// ── Slider + number input (a slider and a number-field bound together) ─────
// Two controls on one value: the slider for the coarse drag, the field for a typed figure (its
// own min/max clamp an out-of-range entry when it is committed). Each writes the other's
// `value`: a drag moves the field, typing moves the slider as soon as the text is a number in
// range, and a committed entry (Enter, blur, the steppers) settles both. A write from script
// fires no event, so the two never echo each other. Both read their value as a percentage
// (`numberFormat`), and the field is the slider's height so their centres meet on one line.
// The field's error ("Enter a number." for text that is not one) is taken out of the row's
// flow and hangs under the field, on a line the pair keeps free, so it never lifts the field
// off the slider's line. The steppers stay focusable at 0% and 100% (`aria-disabled`), and
// fade there.
// Composition only: two labels (the field's is visually hidden), each control its own tab stop.

type PairSlider = HTMLElement & { value?: number | [number, number]; min?: number; max?: number };
type PairField = HTMLElement & { value?: number | null };

const pairOf = (e: Event) => {
  const root = (e.target as HTMLElement).closest('[data-pair]')!;
  return {
    slider: root.querySelector('empty-tortilla-slider') as PairSlider,
    field: root.querySelector('empty-tortilla-number-field') as PairField,
  };
};

/** The slider moved (a drag or a key): the field shows its value. */
const syncFromSlider = (e: CustomEvent<number | [number, number]>) => {
  if (typeof e.detail !== 'number') return;
  pairOf(e).field.value = e.detail;
};

/** The field's text is a number: the slider follows while it is in range, and on commit. */
const syncFromField = (e: CustomEvent<number | null>) => {
  const { slider } = pairOf(e);
  const n = e.detail;
  if (n === null || Number.isNaN(n)) return;
  const committed = e.type === 'emptyTortillaNumberFieldChange';
  if (!committed && (n < (slider.min ?? 0) || n > (slider.max ?? 100))) return;
  slider.value = n;
};

const PAIR_ARGS = {
  label: 'Opacity',
  range: false,
  value: 40,
  min: 0,
  max: 100,
  step: 1,
  showOutput: false,
  // `unit: 'percent'` shows 40 as "40%" (a `style: 'percent'` would read 40 as 4,000%).
  numberFormat: { style: 'unit', unit: 'percent' },
};

const numberPairPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const slider = canvas.getByRole('slider');
  const input = canvas.getByRole('spinbutton', { name: 'Opacity value' }) as HTMLInputElement;
  const field = canvasElement.querySelector('empty-tortilla-number-field') as PairField;
  // The slider and the field are one row: their centres meet on one line.
  const box = (el: Element) => el.getBoundingClientRect();
  const control = canvasElement.querySelector('[data-part="control"]')!;
  const wrapper = canvasElement.querySelector('[data-part="input-wrapper"]')!;
  const middle = (r: DOMRect) => r.top + r.height / 2;
  expect(Math.abs(middle(box(control)) - middle(box(wrapper)))).toBeLessThanOrEqual(1);
  // Slider → field.
  slider.focus();
  await userEvent.keyboard('{ArrowRight}');
  await waitFor(() => expect(field.value).toBe(41));
  expect(input).toHaveValue('41%');
  // Field → slider: typing moves it as soon as the text is a number in range.
  await userEvent.clear(input);
  await userEvent.type(input, '75');
  await waitFor(() => expect(slider).toHaveAttribute('aria-valuenow', '75'));
  // An out-of-range entry is clamped on commit, and the slider settles with it.
  await userEvent.clear(input);
  await userEvent.type(input, '140{Enter}');
  await waitFor(() => expect(field.value).toBe(100));
  await waitFor(() => expect(slider).toHaveAttribute('aria-valuenow', '100'));
  // The steppers commit too.
  await userEvent.click(
    canvasElement.querySelector<HTMLElement>('[data-part="decrement-button"]')!,
  );
  await waitFor(() => expect(slider).toHaveAttribute('aria-valuenow', '99'));
};

/** The slider (every prop bound to args) and the field, under one `[data-pair]` root. */
const renderNumberPair = (
  args: Record<string, any>,
  fieldClasses: Record<string, string | undefined> = {},
) => html`
  <div
    data-pair
    class=${fieldClasses.pairClass ?? ''}
    @emptyTortillaSliderInput=${syncFromSlider}
    @emptyTortillaNumberFieldInput=${syncFromField}
    @emptyTortillaNumberFieldChange=${syncFromField}
  >
    <div class=${fieldClasses.sliderWrapClass ?? ''}>${renderSlider(args)}</div>
    <empty-tortilla-number-field
      label="Opacity value"
      .value=${args.value ?? 40}
      .min=${args.min ?? 0}
      .max=${args.max ?? 100}
      .step=${args.step ?? 1}
      .decimals=${0}
      .locale=${args.locale}
      .numberFormat=${args.numberFormat}
      decrement-label="Decrease opacity"
      increment-label="Increase opacity"
      .outerClass=${fieldClasses.outerClass}
      .labelClass=${fieldClasses.labelClass}
      .inputWrapperClass=${fieldClasses.inputWrapperClass}
      .inputClass=${fieldClasses.inputClass}
      .errorClass=${fieldClasses.errorClass}
      .decrementButtonClass=${fieldClasses.buttonClass}
      .incrementButtonClass=${fieldClasses.buttonClass}
    ></empty-tortilla-number-field>
  </div>
`;

export const TailwindWithNumberInput: Story = {
  name: 'Tailwind — Slider + number input',
  parameters: { tailwind: true },
  args: {
    ...SLIDER_TW,
    ...PAIR_ARGS,
    // The control is the field's height, so the two centre on one line.
    controlClass: 'relative h-9',
    outerClass:
      'flex flex-col gap-1.5 [&_[data-part=header]]:flex [&_[data-part=header]]:items-center [&_[data-part=header]]:gap-2',
  },
  render: (args) =>
    renderNumberPair(args, {
      // The bottom padding is the line the field's error hangs on.
      pairClass: 'flex w-full max-w-96 items-end gap-4 pb-6',
      sliderWrapClass: 'min-w-0 flex-1',
      outerClass: 'relative w-28 shrink-0',
      labelClass: 'sr-only',
      errorClass: 'absolute end-0 top-full mt-1 block whitespace-nowrap text-xs text-danger-fg',
      inputWrapperClass:
        'flex h-9 items-stretch overflow-hidden rounded-md border border-line-strong bg-surface has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-ring data-[state=invalid]:border-danger',
      inputClass:
        'min-w-0 flex-1 bg-transparent text-center text-sm tabular-nums text-fg outline-hidden',
      buttonClass:
        'grid h-full w-7 cursor-pointer select-none place-items-center text-fg-muted hover:enabled:not-aria-disabled:bg-muted hover:enabled:not-aria-disabled:text-fg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:cursor-not-allowed aria-disabled:opacity-50',
    }),
  play: inTestRunner(numberPairPlay),
};

export const CSSWithNumberInput: Story = {
  name: 'CSS — Slider + number input',
  parameters: { tailwind: false },
  args: { ...PAIR_ARGS },
  render: (args) => html`
    <style>
      /* The bottom padding is the line the field's error hangs on. */
      .css-pair-demo [data-pair] {
        display: flex;
        align-items: flex-end;
        gap: 16px;
        width: min(384px, 100%);
        padding-block-end: 24px;
      }
      .css-pair-demo .pair-slider {
        flex: 1;
        min-width: 0;
      }
      .css-pair-demo .pair-slider [data-empty-tortilla-component-name='slider'] {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .css-pair-demo [data-empty-tortilla-component-name='number-field'] {
        position: relative;
        flex-shrink: 0;
        width: 112px;
      }
      /* Out of the row's flow, under the field: the error never lifts the field off the
         slider's line. */
      .css-pair-demo [data-empty-tortilla-component-name='number-field'] [data-part='error'] {
        position: absolute;
        inset-block-start: 100%;
        inset-inline-end: 0;
        display: block;
        margin-top: 4px;
        font-size: 12px;
        line-height: 16px;
        white-space: nowrap;
        color: var(--demo-danger-fg);
      }
      .css-pair-demo
        [data-empty-tortilla-component-name='number-field']
        [data-empty-tortilla-component-name='label'] {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }
      /* The field is the slider control's height (36px, below), so the two centre on one line. */
      .css-pair-demo
        [data-empty-tortilla-component-name='number-field']
        [data-part='input-wrapper'] {
        display: flex;
        align-items: stretch;
        box-sizing: border-box;
        height: 36px;
        overflow: hidden;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
      }
      .css-pair-demo
        [data-empty-tortilla-component-name='number-field']
        [data-part='input-wrapper']:has(input:focus-visible) {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .css-pair-demo
        [data-empty-tortilla-component-name='number-field']
        [data-part='input-wrapper'][data-state='invalid'] {
        border-color: var(--demo-danger);
      }
      .css-pair-demo [data-empty-tortilla-component-name='number-field'] [data-part='input'] {
        box-sizing: border-box;
        flex: 1;
        min-width: 0;
        margin: 0;
        padding: 0;
        border: 0;
        background: transparent;
        color: var(--demo-fg);
        font: inherit;
        font-size: 14px;
        line-height: 20px;
        text-align: center;
        font-variant-numeric: tabular-nums;
        outline: 2px solid transparent;
      }
      .css-pair-demo [data-empty-tortilla-component-name='number-field'] button {
        display: grid;
        place-items: center;
        box-sizing: border-box;
        width: 28px;
        height: 100%;
        margin: 0;
        padding: 0;
        border: 0;
        background: transparent;
        color: var(--demo-fg-muted);
        font: inherit;
        cursor: pointer;
        user-select: none;
      }
      .css-pair-demo
        [data-empty-tortilla-component-name='number-field']
        button:enabled:hover:not([aria-disabled='true']) {
        background: var(--demo-muted);
        color: var(--demo-fg);
      }
      .css-pair-demo [data-empty-tortilla-component-name='number-field'] button:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      /* At 0% and 100% a stepper stays focusable (aria-disabled), and fades like a disabled
         one. */
      .css-pair-demo
        [data-empty-tortilla-component-name='number-field']
        button:is(:disabled, [aria-disabled='true']) {
        opacity: 0.5;
        cursor: not-allowed;
      }
      ${sliderCss('.css-pair-demo .pair-slider')}
        .css-pair-demo
        .pair-slider
        [data-part='control'] {
        height: 36px;
      }
    </style>
    <div class="css-pair-demo">${renderNumberPair(args, { sliderWrapClass: 'pair-slider' })}</div>
  `,
  play: inTestRunner(numberPairPlay),
};
