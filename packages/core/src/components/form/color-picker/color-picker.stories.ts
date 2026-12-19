import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Form/ColorPicker',
  component: 'empty-tortilla-color-picker',
  tags: ['autodocs'],
  args: {
    errorLive: 'polite',
    statusLive: 'polite',
    invalidHexText: '{text} is not a hex colour; kept {value}',
    disabled: false,
    hexLabel: 'Hex color value',
    hueLabel: 'Hue',
    invalid: false,
    opacityLabel: 'Opacity',
    readonly: false,
    saturationLabel: 'Saturation and brightness',
    saturationValueText: 'Saturation {saturation}%, Brightness {brightness}%',
    showAlpha: false,
    showInput: true,
    swatchesLabel: 'Color swatches',
    // demo-theme-raw: the colour a picker edits (and the swatches it offers) is data, the same in both themes
    value: '#3b82f6',
  },
  argTypes: {
    errorLive: { control: 'select', options: ['polite', 'assertive', 'off'] },
    statusLive: { control: 'select', options: ['polite', 'assertive', 'off'] },
    invalidHexText: { control: 'text' },
    ariaLabelledby: { control: 'text' },
    locale: { control: 'text' },
    value: { control: 'color' },
    defaultValue: { control: 'color' },
    disabled: { control: 'boolean' },
    readonly: { control: 'boolean' },
    swatches: { control: 'text' },
    showInput: { control: 'boolean' },
    showAlpha: { control: 'boolean' },
    ariaLabel: { control: 'text' },
    outerClass: { control: 'text' },
    swatchClass: { control: 'text' },
    swatchesLabel: { control: 'text' },
    label: { control: 'text' },
    helperText: { control: 'text' },
    errorText: { control: 'text' },
    invalid: { control: 'boolean' },
    name: { control: 'text' },
    saturationLabel: { control: 'text' },
    hueLabel: { control: 'text' },
    opacityLabel: { control: 'text' },
    hexLabel: { control: 'text' },
    saturationValueText: { control: 'text' },
    labelClass: { control: 'text' },
    helperClass: { control: 'text' },
    errorClass: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

/**
 * Geometry, not decoration — and the one place a story in this file is allowed
 * to carry styling. The gradient area and the slider thumbs have no intrinsic
 * size, so with no stylesheet there is nothing to drag and nothing to see; the
 * behaviour stories below would be neither usable nor testable. What colour it
 * needs (the rings that keep a thumb visible on any colour, the edge of a swatch,
 * the focus ring) comes from the demo theme; the chrome stays in the Tailwind/CSS
 * pair at the bottom.
 */
const BASE_STYLES = html`
  <style>
    .cp-demo empty-tortilla-color-picker {
      display: block;
      width: 240px;
      max-width: 100%;
    }
    /* No clipping on the area: the two overlays take its corners instead, so the thumb
       stays whole when it sits on an edge. A drag here picks a colour, so it must not
       pan the page on touch. */
    .cp-demo [data-part='gradient'] {
      width: 100%;
      height: 160px;
      border-radius: var(--demo-radius-sm);
      cursor: crosshair;
      touch-action: none;
    }
    .cp-demo [data-part='gradient-white'],
    .cp-demo [data-part='gradient-black'] {
      border-radius: inherit;
    }
    /* The component paints the hue/alpha ramp on the slider wrapper, so the spacing and
       the rounded ends go on the wrapper too. */
    .cp-demo [data-part='hue-slider'],
    .cp-demo [data-part='alpha-slider'] {
      margin-top: 10px;
      border-radius: 8px;
      /* An edge of its own: the opacity ramp fades to nothing at one end. */
      box-shadow: inset 0 0 0 1px var(--demo-line-strong);
    }
    .cp-demo [data-part='hue-slider'] [data-part='input'],
    .cp-demo [data-part='alpha-slider'] [data-part='input'] {
      width: 100%;
      height: 16px;
      cursor: pointer;
      appearance: none;
      background: transparent;
    }
    /* The component renders its own data-part=thumb over the ramp, so the native range
       control has to get out of the way — without this its default track and thumb paint
       on top of the gradient. */
    /* appearance: none AND a zero size: in Chrome an unsized appearance-less thumb collapses
       the pointer mapping, so every click lands on the minimum. */
    .cp-demo [data-part='hue-slider'] [data-part='input']::-webkit-slider-thumb,
    .cp-demo [data-part='alpha-slider'] [data-part='input']::-webkit-slider-thumb {
      appearance: none;
      width: 0;
      height: 0;
    }
    .cp-demo [data-part='hue-slider'] [data-part='input']::-moz-range-thumb,
    .cp-demo [data-part='alpha-slider'] [data-part='input']::-moz-range-thumb {
      width: 0;
      height: 0;
      border: 0;
      background: transparent;
    }
    .cp-demo [data-part='hue-slider'] [data-part='input']::-webkit-slider-runnable-track,
    .cp-demo [data-part='alpha-slider'] [data-part='input']::-webkit-slider-runnable-track,
    .cp-demo [data-part='hue-slider'] [data-part='input']::-moz-range-track,
    .cp-demo [data-part='alpha-slider'] [data-part='input']::-moz-range-track {
      background: transparent;
    }
    /* A thumb sits on a colour, not on a themed surface: two rings of opposite tone (the
       surface, then the text colour) keep it visible on any colour in either theme. */
    .cp-demo [data-part='gradient-thumb'] {
      box-sizing: border-box;
      width: 14px;
      height: 14px;
      border-radius: 50%;
      border: 2px solid var(--demo-surface);
      box-shadow: 0 0 0 1px var(--demo-fg);
    }
    .cp-demo [data-part='hue-slider'] [data-part='thumb'],
    .cp-demo [data-part='alpha-slider'] [data-part='thumb'] {
      box-sizing: border-box;
      width: 16px;
      height: 16px;
      border-radius: 50%;
      border: 2px solid var(--demo-surface);
      box-shadow: 0 0 0 1px var(--demo-fg);
      background: var(--demo-surface);
    }
    .cp-demo [data-part='input-row'] {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-top: 10px;
    }
    .cp-demo [data-part='preview'] {
      box-sizing: border-box;
      width: 30px;
      height: 30px;
      border-radius: var(--demo-radius);
      border: 1px solid var(--demo-line);
      flex-shrink: 0;
    }
    .cp-demo [data-part='hex-input'] {
      flex: 1;
      font-size: 13px;
      font-family: monospace;
      padding: 5px 8px;
      border: 1px solid var(--demo-line-strong);
      border-radius: var(--demo-radius);
      text-transform: lowercase;
    }
    .cp-demo [data-part='swatches'] {
      margin-top: 10px;
    }
    /* The flex row has to go on the toggle-group's own root, not on
       data-part=swatches: the swatches sit inside an empty-tortilla-toggle-group,
       so that host is the only flex item and the eight colours stacked into one
       22px-wide column instead of wrapping across the panel. */
    .cp-demo [data-part='swatches'] [data-empty-tortilla-component-name='toggle-group'] {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }
    /* Every swatch has an edge, so a white one shows on a light page and a black one on a
       dark page. The selected one swaps it for an accent frame with a gap inside: a change
       of shape, whatever colour the swatch is. */
    .cp-demo [data-part='swatches'] [data-empty-tortilla-component-name='toggle'] {
      box-sizing: border-box;
      width: 24px;
      height: 24px;
      border-radius: var(--demo-radius-sm);
      border: 1px solid var(--demo-line-strong);
      cursor: pointer;
      padding: 0;
    }
    .cp-demo [data-part='swatches'] [data-empty-tortilla-component-name='toggle']:hover {
      transform: scale(1.1);
    }
    @media (prefers-reduced-motion: no-preference) {
      .cp-demo [data-part='swatches'] [data-empty-tortilla-component-name='toggle'] {
        transition: transform 0.1s;
      }
    }
    .cp-demo
      [data-part='swatches']
      [data-empty-tortilla-component-name='toggle'][aria-checked='true'] {
      border: 2px solid var(--demo-accent);
      box-shadow: inset 0 0 0 2px var(--demo-bg);
    }
    /* The colours here are the content, not decoration: forced colours would blank every
       one of them (the area, both ramps, the preview, the swatches). */
    .cp-demo [data-part='gradient'],
    .cp-demo [data-part='hue-slider'],
    .cp-demo [data-part='alpha-slider'],
    .cp-demo [data-part='preview'],
    .cp-demo [data-part='swatches'] [data-empty-tortilla-component-name='toggle'] {
      forced-color-adjust: none;
    }
    /* Focus. The strips take the ring on the wrapper: once the thumb above has a size the
       component fades the native input out, and its own focus ring goes with it. */
    .cp-demo [data-part='gradient']:focus-visible,
    .cp-demo [data-part='hue-slider']:has(:focus-visible),
    .cp-demo [data-part='alpha-slider']:has(:focus-visible),
    .cp-demo [data-part='hex-input']:focus-visible,
    .cp-demo [data-part='swatches'] [data-empty-tortilla-component-name='toggle']:focus-visible {
      outline: 2px solid var(--demo-ring);
      outline-offset: 2px;
    }
    .cp-demo [data-empty-tortilla-component-name='color-picker'][data-state='disabled'] {
      opacity: 0.5;
      pointer-events: none;
    }
  </style>
`;

/** Every prop bound through args so any story's Controls panel works. */
const renderColorPicker = (args: Record<string, any>) => html`
  <empty-tortilla-color-picker
    .errorLive=${args.errorLive ?? 'polite'}
    .statusLive=${args.statusLive ?? 'polite'}
    .invalidHexText=${args.invalidHexText ?? '{text} is not a hex colour; kept {value}'}
    .value=${args.value ?? /* demo-theme-raw: the picked colour is data */ '#3b82f6'}
    .defaultValue=${args.defaultValue}
    ?disabled=${Boolean(args.disabled)}
    ?readonly=${Boolean(args.readonly)}
    .swatches=${args.swatches}
    .showInput=${args.showInput ?? true}
    ?show-alpha=${Boolean(args.showAlpha)}
    .ariaLabel=${args.ariaLabel}
    .ariaLabelledby=${args.ariaLabelledby}
    .swatchesLabel=${args.swatchesLabel}
    .outerClass=${args.outerClass}
    .swatchClass=${args.swatchClass}
    .label=${args.label}
    .helperText=${args.helperText}
    .errorText=${args.errorText}
    .invalid=${Boolean(args.invalid)}
    .name=${args.name}
    .saturationLabel=${args.saturationLabel ?? 'Saturation and brightness'}
    .hueLabel=${args.hueLabel ?? 'Hue'}
    .opacityLabel=${args.opacityLabel ?? 'Opacity'}
    .hexLabel=${args.hexLabel ?? 'Hex color value'}
    .locale=${args.locale}
    .saturationValueText=${args.saturationValueText ??
    'Saturation {saturation}%, Brightness {brightness}%'}
    .labelClass=${args.labelClass}
    .helperClass=${args.helperClass}
    .errorClass=${args.errorClass}
  ></empty-tortilla-color-picker>
`;

// ── Default ────────────────────────────────────────────────────────────────

/**
 * Bare by design: the colour area, the hue strip (a native range input over its painted
 * ramp) and the hex field, laid out as plain blocks. One exception: the colour area has no
 * intrinsic height, so the story gives it one; without it the area is zero pixels tall and
 * there is nothing to click or drag. Its thumb and the preview have no size bare, so they do
 * not show; the styled pairs draw them.
 */
export const Default: Story = {
  // demo-theme-raw: the picked colour and the swatches are data, the same in both themes
  args: { value: '#3b82f6', showInput: true },
  render: (args) =>
    html`<!-- default-unstyled-exception: the colour area has no intrinsic height; bare it is zero pixels tall and cannot be clicked or dragged -->
      <style>
        [data-cp-area-height] [data-part='gradient'] {
          block-size: 160px;
        }
      </style>
      <div data-cp-area-height>${renderColorPicker(args)}</div>`,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // demo-theme-raw: the value the story was given, read back from the hex field
    expect(canvas.getByDisplayValue('#3b82f6')).toBeInTheDocument();
  }),
};

// ── With swatches ──────────────────────────────────────────────────────────

export const WithSwatches: Story = {
  name: 'With swatches',
  // demo-theme-raw-start: the picked colour and the swatches are data, the same in both themes
  args: {
    value: '#ef4444',
    swatches: '#ef4444,#f97316,#eab308,#22c55e,#3b82f6,#8b5cf6,#ec4899,#64748b,#000000,#ffffff',
  },
  // demo-theme-raw-end
  render: (args) =>
    html`${BASE_STYLES}
      <div class="cp-demo">${renderColorPicker(args)}</div>`,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getAllByRole('radio').length).toBe(10);
  }),
};

// ── With alpha ─────────────────────────────────────────────────────────────

export const WithAlpha: Story = {
  name: 'With alpha',
  // demo-theme-raw: the picked colour and the swatches are data, the same in both themes
  args: { value: '#8b5cf6', showAlpha: true },
  render: (args) =>
    html`${BASE_STYLES}
      <div class="cp-demo">${renderColorPicker(args)}</div>`,
  play: inTestRunner(async ({ canvasElement }) => {
    expect(
      canvasElement.querySelector('[data-part="alpha-slider"] [data-part="input"]'),
    ).toBeInTheDocument();
  }),
};

// ── Disabled ───────────────────────────────────────────────────────────────

export const Disabled: Story = {
  // demo-theme-raw: the picked colour and the swatches are data, the same in both themes
  args: { value: '#3b82f6', disabled: true, swatches: '#ef4444,#3b82f6,#22c55e' },
  render: (args) =>
    html`${BASE_STYLES}
      <div class="cp-demo">${renderColorPicker(args)}</div>`,
  play: inTestRunner(async ({ canvasElement }) => {
    expect(
      canvasElement
        .querySelector('[data-empty-tortilla-component-name="color-picker"]')!
        .getAttribute('data-state'),
    ).toBe('disabled');
  }),
};

export const Readonly: Story = {
  // demo-theme-raw: the picked colour and the swatches are data, the same in both themes
  args: { value: '#3b82f6', readonly: true, swatches: '#ef4444,#3b82f6,#22c55e' },
  render: (args) =>
    html`${BASE_STYLES}
      <div class="cp-demo">${renderColorPicker(args)}</div>`,
  play: inTestRunner(async ({ canvasElement }) => {
    const host = canvasElement.querySelector('empty-tortilla-color-picker')!;
    // Read-only is not disabled: the value is locked, the control is not switched off.
    expect(host).toHaveAttribute('readonly');
    expect(
      canvasElement.querySelectorAll('input[disabled], select[disabled], button[disabled]'),
    ).toHaveLength(0);
  }),
};

/**
 * The parts of the `Tailwind — …` stories that have no class prop (only outerClass, labelClass,
 * helperClass and swatchClass do), reached by part and painted from the same tokens.
 */
const TW_PARTS = html`
  <style>
    /* Scoped to these stories. Only outerClass and swatchClass exist as class props,
         so the gradient, sliders, preview and hex field are reached by part — even in
         the Tailwind version — and take their colours from the same theme tokens the
         utilities map onto. Scoping matters: these selectors used to be bare, so on
         the autodocs page they restyled every other color-picker story too. */

    /* No clipping on the area: the two overlays take its corners instead, so the thumb
         stays whole when it sits on an edge. A drag here picks a colour, so it must not
         pan the page on touch. */
    .cp-tw [data-part='gradient'] {
      inline-size: 100%;
      block-size: 10rem;
      border-radius: var(--demo-radius);
      cursor: crosshair;
      touch-action: none;
    }
    .cp-tw [data-part='gradient-white'],
    .cp-tw [data-part='gradient-black'] {
      border-radius: inherit;
    }
    /* A thumb sits on a colour, not on a themed surface: two rings of opposite tone (the
         surface, then the text colour) keep it visible on any colour in either theme. */
    .cp-tw [data-part='gradient-thumb'],
    .cp-tw [data-part='hue-slider'] [data-part='thumb'],
    .cp-tw [data-part='alpha-slider'] [data-part='thumb'] {
      box-sizing: border-box;
      inline-size: 16px;
      block-size: 16px;
      border: 2px solid var(--demo-surface);
      border-radius: 9999px;
      box-shadow: 0 0 0 1px var(--demo-fg);
    }
    .cp-tw [data-part='hue-slider'] [data-part='thumb'],
    .cp-tw [data-part='alpha-slider'] [data-part='thumb'] {
      background: var(--demo-surface);
    }
    /* The component paints each ramp on the strip's wrapper: 12px to look at, with an
         edge of its own because the opacity ramp fades to nothing at one end. */
    .cp-tw [data-part='hue-slider'],
    .cp-tw [data-part='alpha-slider'] {
      position: relative;
      display: block;
      block-size: 12px;
      margin-block-start: 12px;
      border-radius: 9999px;
      box-shadow: inset 0 0 0 1px var(--demo-line-strong);
    }
    /* … and 24px to touch: the native input (the pointer and keyboard target) is twice
         the strip's height and centred on it. */
    .cp-tw [data-part='hue-slider'] [data-part='control'],
    .cp-tw [data-part='alpha-slider'] [data-part='control'] {
      position: relative;
      inset-block-start: -6px;
    }
    .cp-tw [data-part='hue-slider'] [data-part='input'],
    .cp-tw [data-part='alpha-slider'] [data-part='input'] {
      inline-size: 100%;
      block-size: 24px;
      cursor: pointer;
      appearance: none;
      background: transparent;
    }
    /* The component renders its own data-part=thumb over the ramp, so the native range
         control has to get out of the way — without this its default track and thumb paint
         on top of the gradient. One rule per engine, and the pseudo-element on every
         selector of the list: a bare input selector in the same list used to zero the
         input itself, so the strip could not be pointed at. */
    .cp-tw [data-part='hue-slider'] [data-part='input']::-webkit-slider-thumb,
    .cp-tw [data-part='alpha-slider'] [data-part='input']::-webkit-slider-thumb {
      appearance: none;
      inline-size: 0;
      block-size: 0;
      border: 0;
      background: transparent;
    }
    .cp-tw [data-part='hue-slider'] [data-part='input']::-moz-range-thumb,
    .cp-tw [data-part='alpha-slider'] [data-part='input']::-moz-range-thumb {
      inline-size: 0;
      block-size: 0;
      border: 0;
      background: transparent;
    }
    .cp-tw [data-part='hue-slider'] [data-part='input']::-webkit-slider-runnable-track,
    .cp-tw [data-part='alpha-slider'] [data-part='input']::-webkit-slider-runnable-track {
      background: transparent;
    }
    .cp-tw [data-part='hue-slider'] [data-part='input']::-moz-range-track,
    .cp-tw [data-part='alpha-slider'] [data-part='input']::-moz-range-track {
      background: transparent;
    }
    .cp-tw [data-part='input-row'] {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-block-start: 12px;
    }
    .cp-tw [data-part='preview'] {
      box-sizing: border-box;
      inline-size: 32px;
      block-size: 32px;
      flex-shrink: 0;
      border: 1px solid var(--demo-line);
      border-radius: var(--demo-radius);
    }
    .cp-tw [data-part='hex-input'] {
      flex: 1;
      box-sizing: border-box;
      min-inline-size: 0;
      block-size: 32px;
      margin: 0;
      padding: 0 10px;
      border: 1px solid var(--demo-line-strong);
      border-radius: var(--demo-radius);
      background: var(--demo-surface);
      color: var(--demo-fg);
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 13px;
      line-height: 20px;
      text-transform: lowercase;
    }
    .cp-tw [data-part='swatches'] {
      margin-block-start: 12px;
    }
    /* The swatches are buttons inside inline hosts: blocks all the way down, so the row is
       the swatches' own 24px with no line of text leading under it. */
    .cp-tw
      [data-part='swatches']
      :is(
        empty-tortilla-toggle-group,
        empty-tortilla-toggle-group-item,
        empty-tortilla-toggle,
        [data-empty-tortilla-component-name='toggle-group-item'],
        [data-empty-tortilla-component-name='toggle']
      ) {
      display: block;
    }
    /* The row that was missing: the swatches are inside a toggle-group, so the
         wrap has to go on that element rather than on data-part=swatches. */
    .cp-tw [data-part='swatches'] [data-empty-tortilla-component-name='toggle-group'] {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }
    /* The colours here are the content, not decoration: forced colours would blank every
         one of them (the swatches say the same through forced-color-adjust-none). */
    .cp-tw [data-part='gradient'],
    .cp-tw [data-part='hue-slider'],
    .cp-tw [data-part='alpha-slider'],
    .cp-tw [data-part='preview'] {
      forced-color-adjust: none;
    }
    /* Focus. The strips take the ring on the wrapper: once the thumb above has a size the
         component fades the native input out, and its own focus ring goes with it. */
    .cp-tw [data-part='gradient']:focus-visible,
    .cp-tw [data-part='hue-slider']:has(:focus-visible),
    .cp-tw [data-part='alpha-slider']:has(:focus-visible),
    .cp-tw [data-part='hex-input']:focus-visible {
      outline: 2px solid var(--demo-ring);
      outline-offset: 2px;
    }
  </style>
`;

/** The whole design of the `CSS — …` stories, so the pairs below cannot drift apart. */
const CSS_PARTS = html`
  <style>
    /* The panel is the component's own outer element. */
    .picker-wrap [data-empty-tortilla-component-name='color-picker'] {
      display: block;
      box-sizing: border-box;
      inline-size: 264px;
      max-inline-size: 100%;
      padding: 12px;
      border: 1px solid var(--demo-line);
      border-radius: var(--demo-radius-lg);
      background: var(--demo-surface);
      box-shadow: var(--demo-shadow-sm);
    }
    /* The label sits above the area; helper text under the swatches. Child combinators: the
       composed hue and opacity sliders have labels of their own, which are not this field's. */
    .picker-wrap.picker-labelled
      [data-empty-tortilla-component-name='field']
      > empty-tortilla-label
      > [data-empty-tortilla-component-name='label'] {
      display: block;
      margin-block-end: 6px;
      font-size: 14px;
      line-height: 20px;
      font-weight: 500;
      color: var(--demo-fg);
    }
    .picker-wrap [data-empty-tortilla-component-name='field'] > [data-part='helper']:not(:empty) {
      display: block;
      margin-block-start: 6px;
      font-size: 12px;
      line-height: 16px;
      color: var(--demo-fg-subtle);
    }
    .picker-wrap [data-empty-tortilla-component-name='color-picker'][data-state='disabled'] {
      opacity: 0.5;
      pointer-events: none;
    }
    /* No clipping on the area: the two overlays take its corners instead, so the thumb
         stays whole when it sits on an edge. A drag here picks a colour, so it must not
         pan the page on touch. */
    .picker-wrap [data-part='gradient'] {
      inline-size: 100%;
      block-size: 10rem;
      border-radius: var(--demo-radius);
      cursor: crosshair;
      touch-action: none;
    }
    .picker-wrap [data-part='gradient-white'],
    .picker-wrap [data-part='gradient-black'] {
      border-radius: inherit;
    }
    /* A thumb sits on a colour, not on a themed surface: two rings of opposite tone (the
         surface, then the text colour) keep it visible on any colour in either theme. */
    .picker-wrap [data-part='gradient-thumb'],
    .picker-wrap [data-part='hue-slider'] [data-part='thumb'],
    .picker-wrap [data-part='alpha-slider'] [data-part='thumb'] {
      box-sizing: border-box;
      inline-size: 16px;
      block-size: 16px;
      border: 2px solid var(--demo-surface);
      border-radius: 9999px;
      box-shadow: 0 0 0 1px var(--demo-fg);
    }
    .picker-wrap [data-part='hue-slider'] [data-part='thumb'],
    .picker-wrap [data-part='alpha-slider'] [data-part='thumb'] {
      background: var(--demo-surface);
    }
    /* The component paints each ramp on the strip's wrapper: 12px to look at, with an
         edge of its own because the opacity ramp fades to nothing at one end. */
    .picker-wrap [data-part='hue-slider'],
    .picker-wrap [data-part='alpha-slider'] {
      position: relative;
      display: block;
      block-size: 12px;
      margin-block-start: 12px;
      border-radius: 9999px;
      box-shadow: inset 0 0 0 1px var(--demo-line-strong);
    }
    /* … and 24px to touch: the native input (the pointer and keyboard target) is twice
         the strip's height and centred on it. */
    .picker-wrap [data-part='hue-slider'] [data-part='control'],
    .picker-wrap [data-part='alpha-slider'] [data-part='control'] {
      position: relative;
      inset-block-start: -6px;
    }
    .picker-wrap [data-part='hue-slider'] [data-part='input'],
    .picker-wrap [data-part='alpha-slider'] [data-part='input'] {
      inline-size: 100%;
      block-size: 24px;
      cursor: pointer;
      appearance: none;
      background: transparent;
    }
    /* The component renders its own data-part=thumb over the ramp, so the native range
         control has to get out of the way. */
    .picker-wrap [data-part='hue-slider'] [data-part='input']::-webkit-slider-thumb,
    .picker-wrap [data-part='alpha-slider'] [data-part='input']::-webkit-slider-thumb {
      appearance: none;
      inline-size: 0;
      block-size: 0;
      border: 0;
      background: transparent;
    }
    .picker-wrap [data-part='hue-slider'] [data-part='input']::-moz-range-thumb,
    .picker-wrap [data-part='alpha-slider'] [data-part='input']::-moz-range-thumb {
      inline-size: 0;
      block-size: 0;
      border: 0;
      background: transparent;
    }
    .picker-wrap [data-part='hue-slider'] [data-part='input']::-webkit-slider-runnable-track,
    .picker-wrap [data-part='alpha-slider'] [data-part='input']::-webkit-slider-runnable-track {
      background: transparent;
    }
    .picker-wrap [data-part='hue-slider'] [data-part='input']::-moz-range-track,
    .picker-wrap [data-part='alpha-slider'] [data-part='input']::-moz-range-track {
      background: transparent;
    }
    .picker-wrap [data-part='input-row'] {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-block-start: 12px;
    }
    .picker-wrap [data-part='preview'] {
      box-sizing: border-box;
      inline-size: 32px;
      block-size: 32px;
      flex-shrink: 0;
      border: 1px solid var(--demo-line);
      border-radius: var(--demo-radius);
    }
    .picker-wrap [data-part='hex-input'] {
      flex: 1;
      box-sizing: border-box;
      min-inline-size: 0;
      block-size: 32px;
      margin: 0;
      padding: 0 10px;
      border: 1px solid var(--demo-line-strong);
      border-radius: var(--demo-radius);
      background: var(--demo-surface);
      color: var(--demo-fg);
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 13px;
      line-height: 20px;
      text-transform: lowercase;
    }
    .picker-wrap [data-part='swatches'] {
      margin-block-start: 12px;
    }
    /* The swatches are buttons inside inline hosts: blocks all the way down, so the row is
       the swatches' own 24px with no line of text leading under it. */
    .picker-wrap
      [data-part='swatches']
      :is(
        empty-tortilla-toggle-group,
        empty-tortilla-toggle-group-item,
        empty-tortilla-toggle,
        [data-empty-tortilla-component-name='toggle-group-item'],
        [data-empty-tortilla-component-name='toggle']
      ) {
      display: block;
    }
    /* The flex row goes on the toggle-group's own root: the swatches sit inside an
         empty-tortilla-toggle-group, so putting it on data-part=swatches makes that
         host the only flex item and the colours stack in a single column. */
    .picker-wrap [data-part='swatches'] [data-empty-tortilla-component-name='toggle-group'] {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }
    /* Every swatch has an edge (a white one still shows on a light panel); the selected
         one swaps it for an accent frame with a gap inside — a change of shape, whatever
         its colour. The fill is the component's: each swatch paints its own colour. */
    .picker-wrap [data-part='swatches'] [data-empty-tortilla-component-name='toggle'] {
      box-sizing: border-box;
      inline-size: 24px;
      block-size: 24px;
      margin: 0;
      padding: 0;
      border: 1px solid var(--demo-line-strong);
      border-radius: var(--demo-radius-sm);
      appearance: none;
      cursor: pointer;
    }
    .picker-wrap [data-part='swatches'] [data-empty-tortilla-component-name='toggle']:hover {
      scale: 1.1;
    }
    @media (prefers-reduced-motion: no-preference) {
      .picker-wrap [data-part='swatches'] [data-empty-tortilla-component-name='toggle'] {
        transition: scale 0.15s;
      }
    }
    .picker-wrap
      [data-part='swatches']
      [data-empty-tortilla-component-name='toggle'][aria-checked='true'] {
      border: 2px solid var(--demo-accent);
      box-shadow: inset 0 0 0 2px var(--demo-surface);
    }
    /* The colours here are the content, not decoration: forced colours would blank every
         one of them (the area, both ramps, the preview, the swatches). */
    .picker-wrap [data-part='gradient'],
    .picker-wrap [data-part='hue-slider'],
    .picker-wrap [data-part='alpha-slider'],
    .picker-wrap [data-part='preview'],
    .picker-wrap [data-part='swatches'] [data-empty-tortilla-component-name='toggle'] {
      forced-color-adjust: none;
    }
    /* Focus. The strips take the ring on the wrapper: once the thumb above has a size the
         component fades the native input out, and its own focus ring goes with it. */
    .picker-wrap [data-part='gradient']:focus-visible,
    .picker-wrap [data-part='hue-slider']:has(:focus-visible),
    .picker-wrap [data-part='alpha-slider']:has(:focus-visible),
    .picker-wrap [data-part='hex-input']:focus-visible,
    .picker-wrap
      [data-part='swatches']
      [data-empty-tortilla-component-name='toggle']:focus-visible {
      outline: 2px solid var(--demo-ring);
      outline-offset: 2px;
    }
  </style>
`;

// demo-theme-raw: the swatches a picker offers are data, the same in both themes
const SWATCHES = '#ef4444,#f97316,#eab308,#22c55e,#3b82f6,#6366f1,#ec4899,#111827';

// ── Tailwind styled ────────────────────────────────────────────────────────

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    // The full layout: area, hue and opacity strips, hex field and swatches.
    showAlpha: true,
    // demo-theme-raw-start: the picked colour and the swatches are data, the same in both themes
    value: '#6366f1',
    swatches: SWATCHES,
    // demo-theme-raw-end
    outerClass:
      'block w-66 max-w-full rounded-lg border border-line bg-surface p-3 shadow-sm data-[state=disabled]:pointer-events-none data-[state=disabled]:opacity-50',
    // The one part with a class prop of its own. `aria-checked` is the component's
    // own state, so the selected frame never has to be tracked separately: every swatch
    // has an edge (a white one still shows on a light panel), the selected one swaps it
    // for an accent frame with a gap inside — a change of shape, whatever its colour.
    swatchClass:
      'size-6 cursor-pointer rounded-sm border border-line-strong p-0 forced-color-adjust-none motion-safe:transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-checked:border-2 aria-checked:border-accent aria-checked:inset-ring-2 aria-checked:inset-ring-surface',
  },
  render: (args) =>
    html`${TW_PARTS}
      <div class="cp-tw">${renderColorPicker(args)}</div>`,
  play: inTestRunner(async ({ canvasElement }) => {
    expect(canvasElement.querySelector('[data-part="gradient"]')).toBeInTheDocument();
    const swatches = canvasElement.querySelectorAll<HTMLElement>(
      '[data-part="swatches"] [data-empty-tortilla-component-name="toggle"]',
    );
    expect(swatches).toHaveLength(8);
    // Laid out across the panel, not stacked: the second swatch sits to the side of
    // the first and on the same line.
    const a = swatches[0]!.getBoundingClientRect();
    const b = swatches[1]!.getBoundingClientRect();
    expect(b.left).toBeGreaterThan(a.left);
    expect(Math.abs(b.top - a.top)).toBeLessThan(2);
  }),
};

// ── CSS styled ─────────────────────────────────────────────────────────────

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  // No Tailwind at all: these rules are the whole design, resets included.
  parameters: { tailwind: false },
  args: {
    showAlpha: true,
    // demo-theme-raw-start: the picked colour and the swatches are data, the same in both themes
    value: '#6366f1',
    swatches: SWATCHES,
    // demo-theme-raw-end
  },
  render: (args) =>
    html`${CSS_PARTS}
      <div class="picker-wrap">${renderColorPicker(args)}</div>`,
  play: inTestRunner(async ({ canvasElement }) => {
    expect(
      canvasElement.querySelector('[data-part="alpha-slider"] [data-part="input"]'),
    ).toBeInTheDocument();
    expect(
      canvasElement.querySelectorAll(
        '[data-part="swatches"] [data-empty-tortilla-component-name="toggle"]',
      ),
    ).toHaveLength(8);
  }),
};

// ── Compact: no hex field, no opacity ──────────────────────────────────────
// showInput off: the area, the hue strip and a swatch row only — the picker a toolbar or a
// popover offers when a typed value is not the point (a label colour, a highlight).

const COMPACT_ARGS = {
  label: 'Label colour',
  helperText: 'Shown on the board and in filters.',
  showInput: false,
  showAlpha: false,
  // demo-theme-raw-start: the picked colour and the swatches are data, the same in both themes
  value: '#22c55e',
  swatches: SWATCHES,
  // demo-theme-raw-end
};

const compactPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  expect(canvas.getByRole('group', { name: 'Label colour' })).toBeInTheDocument();
  // No hex row and no opacity strip: the area, the hue strip and the swatches.
  expect(canvasElement.querySelector('[data-part="input-row"]')).toBeNull();
  expect(canvasElement.querySelector('[data-part="alpha-slider"]')).toBeNull();
  expect(canvas.getAllByRole('radio')).toHaveLength(8);
};

export const TailwindCompact: Story = {
  name: 'Tailwind — Compact',
  parameters: { tailwind: true },
  args: {
    ...COMPACT_ARGS,
    outerClass:
      'block w-66 max-w-full rounded-lg border border-line bg-surface p-3 shadow-sm data-[state=disabled]:pointer-events-none data-[state=disabled]:opacity-50',
    labelClass: 'mb-1.5 block text-sm font-medium text-fg',
    helperClass: 'mt-1.5 block text-xs text-fg-subtle empty:hidden',
    swatchClass:
      'size-6 cursor-pointer rounded-sm border border-line-strong p-0 forced-color-adjust-none motion-safe:transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-checked:border-2 aria-checked:border-accent aria-checked:inset-ring-2 aria-checked:inset-ring-surface',
  },
  render: (args) =>
    html`${TW_PARTS}
      <div class="cp-tw">${renderColorPicker(args)}</div>`,
  play: inTestRunner(compactPlay),
};

export const CSSCompact: Story = {
  name: 'CSS — Compact',
  parameters: { tailwind: false },
  args: COMPACT_ARGS,
  render: (args) =>
    html`${CSS_PARTS}
      <div class="picker-wrap picker-labelled">${renderColorPicker(args)}</div>`,
  play: inTestRunner(compactPlay),
};
