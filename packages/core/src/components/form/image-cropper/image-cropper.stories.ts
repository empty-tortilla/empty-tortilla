import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

/** A 1200×800 "photo" drawn as SVG: no network, a real natural size. */
const PHOTO =
  'data:image/svg+xml;utf8,' +
  // demo-theme-raw-start: the picture stands in for a photograph, the same picture in both themes
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800" viewBox="0 0 1200 800">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1e3a8a"/><stop offset="1" stop-color="#f472b6"/></linearGradient>
        <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7c3aed"/><stop offset="1" stop-color="#0f172a"/></linearGradient>
      </defs>
      <rect width="1200" height="800" fill="url(#sky)"/>
      <circle cx="850" cy="420" r="110" fill="#fde68a"/>
      <rect y="480" width="1200" height="320" fill="url(#sea)"/>
      <path d="M0 520 Q 300 470 600 520 T 1200 520 V 800 H 0 Z" fill="#312e81" opacity=".8"/>
      <path d="M0 620 Q 300 570 600 620 T 1200 620 V 800 H 0 Z" fill="#1e1b4b" opacity=".9"/>
    </svg>`,
  );
// demo-theme-raw-end

const meta: Meta = {
  title: 'Form/ImageCropper',
  component: 'empty-tortilla-image-cropper',
  tags: ['autodocs'],
  args: {
    live: 'polite',
    errorLive: 'polite',
    src: PHOTO,
    alt: 'Sunset over the sea',
    label: 'Crop image',
    minWidth: 16,
    minHeight: 16,
    initialArea: 0.8,
    keyboardStep: 8,
    disabled: false,
    readonly: false,
    required: false,
    invalid: false,
    cropLabel: 'Crop area {width} by {height} pixels at {x}, {y}',
    readonlyLabel: 'Read only',
    requiredMessage: 'Choose an image to crop',
    requiredLabel: 'Required',
    showControls: false,
    controlsLabel: 'Crop controls',
    moveLeftLabel: 'Move left',
    moveRightLabel: 'Move right',
    moveUpLabel: 'Move up',
    moveDownLabel: 'Move down',
    widerLabel: 'Wider',
    narrowerLabel: 'Narrower',
    tallerLabel: 'Taller',
    shorterLabel: 'Shorter',
    onEmptyTortillaImageCropperInput: fn(),
    onEmptyTortillaImageCropperChange: fn(),
    onEmptyTortillaImageCropperLoad: fn(),
  },
  argTypes: {
    live: { control: 'select', options: ['polite', 'assertive', 'off'] },
    errorLive: { control: 'select', options: ['polite', 'assertive', 'off'] },
    src: { control: 'text' },
    alt: { control: 'text' },
    crossOrigin: { control: 'inline-radio', options: [undefined, 'anonymous', 'use-credentials'] },
    imageWidth: { control: 'number' },
    imageHeight: { control: 'number' },
    value: { control: 'object' },
    defaultValue: { control: 'object' },
    requiredMessage: { control: 'text' },
    requiredLabel: { control: 'text' },
    ariaLabel: { control: 'text' },
    ariaLabelledby: { control: 'text' },
    aspectRatio: { control: 'number' },
    minWidth: { control: 'number' },
    minHeight: { control: 'number' },
    initialArea: { control: { type: 'number', min: 0.05, max: 1, step: 0.05 } },
    keyboardStep: { control: 'number' },
    disabled: { control: 'boolean' },
    readonly: { control: 'boolean' },
    required: { control: 'boolean' },
    invalid: { control: 'boolean' },
    name: { control: 'text' },
    label: { control: 'text' },
    helperText: { control: 'text' },
    errorText: { control: 'text' },
    cropLabel: { control: 'text' },
    readonlyLabel: { control: 'text' },
    showControls: { control: 'boolean' },
    controlsLabel: { control: 'text' },
    moveLeftLabel: { control: 'text' },
    moveRightLabel: { control: 'text' },
    moveUpLabel: { control: 'text' },
    moveDownLabel: { control: 'text' },
    widerLabel: { control: 'text' },
    narrowerLabel: { control: 'text' },
    tallerLabel: { control: 'text' },
    shorterLabel: { control: 'text' },
    locale: { control: 'text' },
    ariaDescribedby: { control: 'text' },
    outerClass: { control: 'text' },
    labelClass: { control: 'text' },
    stageClass: { control: 'text' },
    imageClass: { control: 'text' },
    cropClass: { control: 'text' },
    handleClass: { control: 'text' },
    controlsClass: { control: 'text' },
    controlButtonClass: { control: 'text' },
    helperClass: { control: 'text' },
    errorClass: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

/** Every prop bound through args so any story's Controls panel works. */
const renderCropper = (args: Record<string, any>) => html`
  <empty-tortilla-image-cropper
    .live=${args.live ?? 'polite'}
    .errorLive=${args.errorLive ?? 'polite'}
    .src=${args.src ?? PHOTO}
    .alt=${args.alt ?? ''}
    .crossOrigin=${args.crossOrigin}
    .imageWidth=${args.imageWidth}
    .imageHeight=${args.imageHeight}
    .value=${args.value}
    .defaultValue=${args.defaultValue}
    .aspectRatio=${args.aspectRatio}
    .minWidth=${args.minWidth ?? 16}
    .minHeight=${args.minHeight ?? 16}
    .initialArea=${args.initialArea ?? 0.8}
    .keyboardStep=${args.keyboardStep ?? 8}
    ?disabled=${Boolean(args.disabled)}
    ?readonly=${Boolean(args.readonly)}
    ?required=${Boolean(args.required)}
    ?invalid=${Boolean(args.invalid)}
    .name=${args.name}
    .requiredMessage=${args.requiredMessage ?? 'Choose an image to crop'}
    .requiredLabel=${args.requiredLabel ?? 'Required'}
    .ariaLabel=${args.ariaLabel ?? null}
    .ariaLabelledby=${args.ariaLabelledby}
    .label=${args.label ?? 'Crop image'}
    .helperText=${args.helperText}
    .errorText=${args.errorText}
    .cropLabel=${args.cropLabel ?? 'Crop area {width} by {height} pixels at {x}, {y}'}
    .readonlyLabel=${args.readonlyLabel ?? 'Read only'}
    ?show-controls=${Boolean(args.showControls)}
    .controlsLabel=${args.controlsLabel ?? 'Crop controls'}
    .moveLeftLabel=${args.moveLeftLabel ?? 'Move left'}
    .moveRightLabel=${args.moveRightLabel ?? 'Move right'}
    .moveUpLabel=${args.moveUpLabel ?? 'Move up'}
    .moveDownLabel=${args.moveDownLabel ?? 'Move down'}
    .widerLabel=${args.widerLabel ?? 'Wider'}
    .narrowerLabel=${args.narrowerLabel ?? 'Narrower'}
    .tallerLabel=${args.tallerLabel ?? 'Taller'}
    .shorterLabel=${args.shorterLabel ?? 'Shorter'}
    .locale=${args.locale}
    .ariaDescribedby=${args.ariaDescribedby}
    .outerClass=${args.outerClass}
    .labelClass=${args.labelClass}
    .stageClass=${args.stageClass}
    .imageClass=${args.imageClass}
    .cropClass=${args.cropClass}
    .handleClass=${args.handleClass}
    .controlsClass=${args.controlsClass}
    .controlButtonClass=${args.controlButtonClass}
    .helperClass=${args.helperClass}
    .errorClass=${args.errorClass}
    @emptyTortillaImageCropperInput=${args.onEmptyTortillaImageCropperInput}
    @emptyTortillaImageCropperChange=${(e: CustomEvent) => {
      args.onEmptyTortillaImageCropperChange?.(e);
      // The styled stories show the export next to the cropper: drawn once per commit.
      const host = e.currentTarget as HTMLElement & { toDataURL(): Promise<string> };
      const out = host.parentElement?.querySelector<HTMLImageElement>('[data-preview]');
      if (out) host.toDataURL().then((url: string) => (out.src = url));
    }}
    @emptyTortillaImageCropperLoad=${args.onEmptyTortillaImageCropperLoad}
  ></empty-tortilla-image-cropper>
`;

/**
 * Download buttons next to the export preview (the pattern the signature pad's stories use):
 * disabled until the image is known, then they save the component's own `toDataURL()` —
 * PNG as is, JPEG at 0.92 on the canvas the component draws. Nothing here is the component's.
 */
const save = (href: string, name: string) => {
  const a = document.createElement('a');
  a.href = href;
  a.download = name;
  a.click();
};
const downloadCrop = (type: 'png' | 'jpeg') => async (e: Event) => {
  const root = (e.currentTarget as HTMLElement).closest('[data-cropper-demo]')!;
  const cropper = root.querySelector('empty-tortilla-image-cropper') as HTMLElement & {
    toDataURL: (type?: string, quality?: number) => Promise<string>;
  };
  const url =
    type === 'png' ? await cropper.toDataURL() : await cropper.toDataURL('image/jpeg', 0.92);
  if (url) save(url, type === 'png' ? 'crop.png' : 'crop.jpg');
};
/** Once the image is known: the downloads turn on and the preview shows the starting crop. */
const enableDownloads = (e: Event) => {
  const root = e.currentTarget as HTMLElement;
  root
    .querySelectorAll<HTMLButtonElement>('[data-download]')
    .forEach((btn) => (btn.disabled = false));
  const cropper = root.querySelector('empty-tortilla-image-cropper') as HTMLElement & {
    toDataURL: () => Promise<string>;
  };
  const out = root.querySelector<HTMLImageElement>('[data-preview]');
  if (out)
    void cropper.toDataURL().then((url) => {
      if (url) out.src = url;
    });
};
const downloadButtons = (cls = '') => html`
  <button type="button" class=${cls} data-download disabled @click=${downloadCrop('png')}>
    Download PNG
  </button>
  <button type="button" class=${cls} data-download disabled @click=${downloadCrop('jpeg')}>
    Download JPEG
  </button>
`;

/**
 * A drag does its per-step work only: one Input per step and nothing exported while the box
 * moves. At release, one Change and the preview is drawn once.
 */
const dragPlay = async ({ args, canvasElement }: { args: any; canvasElement: HTMLElement }) => {
  const host = canvasElement.querySelector('empty-tortilla-image-cropper') as any;
  const crop = canvasElement.querySelector<HTMLElement>('[data-part="crop"]')!;
  const out = canvasElement.querySelector<HTMLImageElement>('[data-preview]')!;
  // The previews of the load and of the base play's key press have landed.
  const settled: string = await host.toDataURL();
  await waitFor(() => expect(out.src).toBe(settled));
  const inputs = args.onEmptyTortillaImageCropperInput.mock.calls.length;
  const changes = args.onEmptyTortillaImageCropperChange.mock.calls.length;
  const before = out.src;
  const proto = HTMLCanvasElement.prototype;
  const { toBlob, toDataURL } = proto;
  let exports = 0;
  proto.toBlob = function (this: HTMLCanvasElement, ...a: Parameters<typeof toBlob>) {
    exports++;
    return toBlob.apply(this, a);
  };
  proto.toDataURL = function (this: HTMLCanvasElement, ...a: Parameters<typeof toDataURL>) {
    exports++;
    return toDataURL.apply(this, a);
  };
  try {
    const r = crop.getBoundingClientRect();
    const fire = (type: string, dx: number) =>
      crop.dispatchEvent(
        new PointerEvent(type, {
          bubbles: true,
          cancelable: true,
          pointerId: 7,
          pointerType: 'mouse',
          isPrimary: true,
          button: type === 'pointermove' ? -1 : 0,
          buttons: type === 'pointerup' ? 0 : 1,
          clientX: r.left + r.width / 2 + dx,
          clientY: r.top + r.height / 2,
        }),
      );
    fire('pointerdown', 0);
    for (let i = 1; i <= 20; i++) fire('pointermove', i);
    expect(exports).toBe(0);
    expect(args.onEmptyTortillaImageCropperInput).toHaveBeenCalledTimes(inputs + 20);
    expect(args.onEmptyTortillaImageCropperChange).toHaveBeenCalledTimes(changes);
    fire('pointerup', 20);
    expect(args.onEmptyTortillaImageCropperInput).toHaveBeenCalledTimes(inputs + 20);
    expect(args.onEmptyTortillaImageCropperChange).toHaveBeenCalledTimes(changes + 1);
    await waitFor(() => expect(out.src).not.toBe(before));
    expect(exports).toBe(1);
  } finally {
    proto.toBlob = toBlob;
    proto.toDataURL = toDataURL;
  }
};

/** The styled play: the base play, a drag, then a download through a stubbed anchor click. */
const styledPlay = async (ctx: { args: any; canvasElement: HTMLElement }) => {
  await play(ctx);
  await dragPlay(ctx);
  const canvas = within(ctx.canvasElement);
  const png = canvas.getByRole('button', { name: 'Download PNG' });
  await waitFor(() => expect(png).toBeEnabled());
  const saved: string[] = [];
  const click = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function (this: HTMLAnchorElement) {
    saved.push(this.download + ' ' + this.href.slice(0, 22));
  };
  try {
    await userEvent.click(png);
    await waitFor(() => expect(saved).toEqual(['crop.png data:image/png;base64,']));
  } finally {
    HTMLAnchorElement.prototype.click = click;
  }
};

// Minimal geometry so the unstyled stories can be operated: the image needs a size, the handles too.
const BASE_CSS = html`<style>
  .ic-base [data-part='image'] {
    width: 480px; /* the component caps it at 100% of the stage */
  }
  .ic-base [data-part='crop'] {
    /* The frame is drawn on the photograph: the on-media colour, the same in both themes. */
    outline: 2px solid var(--demo-on-media);
    box-shadow: 0 0 0 9999px var(--demo-overlay);
    cursor: move;
  }
  .ic-base [data-part='crop']:focus-visible {
    /* The frame is an outline, so it stands where the browser's focus ring would: focus doubles it. */
    outline-width: 4px;
  }
  .ic-base [data-part='stage'] {
    overflow: hidden;
  }
  .ic-base [data-part='handle'] {
    width: 12px;
    height: 12px;
    /* The handles are drawn on the photograph: on-media with a scrim edge, as in both themes. */
    background: var(--demo-on-media);
    border: 1px solid var(--demo-scrim);
  }
</style>`;

/** Waits for the image, moves the box one step with the keyboard, checks the model followed. */
const play = async ({ args, canvasElement }: { args: any; canvasElement: HTMLElement }) => {
  const crop = canvasElement.querySelector<HTMLElement>('[data-part="crop"]')!;
  await waitFor(() => expect(crop).not.toHaveAttribute('hidden'), { timeout: 5000 });
  expect(args.onEmptyTortillaImageCropperLoad).toHaveBeenCalled();
  // The box is named by the label and a rect text it points at (aria-labelledby).
  const rectText = () => canvasElement.querySelector(`[id="${crop.id}-rect"]`)?.textContent;
  const before = rectText();
  crop.focus();
  await userEvent.keyboard('{ArrowRight}');
  await waitFor(() => expect(rectText()).not.toBe(before));
  expect(args.onEmptyTortillaImageCropperChange).toHaveBeenCalled();
};

/**
 * Bare by design: the label, the photograph at its own size (never wider than the canvas),
 * the crop box over it with its eight handles, and the helper text. One exception: the box
 * and the handles have no edge or size of their own, so the story draws a dashed edge and
 * gives the handles a size; without it there is nothing to see or grab on the photograph.
 */
export const Default: Story = {
  args: { helperText: 'Drag the box or a handle; arrow keys move, Ctrl + arrows resize.' },
  render: (args) =>
    html`<!-- default-unstyled-exception: the crop box and its handles have no edge or size of their own; bare there is nothing to see or grab on the photograph -->
      <style>
        [data-ic-handles] [data-part='crop'] {
          outline: 2px dashed;
        }
        /* The edge is an outline, so it stands where the browser's focus ring would: focus draws it solid and wider. */
        [data-ic-handles] [data-part='crop']:focus-visible {
          outline: 4px solid;
        }
        [data-ic-handles] [data-part='handle'] {
          width: 12px;
          height: 12px;
          background: currentColor;
        }
      </style>
      <div data-ic-handles>${renderCropper(args)}</div>`,
  play: inTestRunner(play),
};

export const Square: Story = {
  name: 'Locked ratio (1:1)',
  args: { aspectRatio: 1, helperText: 'The box keeps a square through every resize.' },
  render: (args) =>
    html`${BASE_CSS}
      <div class="ic-base">${renderCropper(args)}</div>`,
  play: inTestRunner(async ({ canvasElement }) => {
    const host = canvasElement.querySelector('empty-tortilla-image-cropper') as any;
    await waitFor(async () => expect(await host.getCrop()).toBeDefined(), { timeout: 5000 });
    const rect = await host.getCrop();
    expect(Math.round(rect.width)).toBe(Math.round(rect.height));
  }),
};

export const Disabled: Story = {
  args: { disabled: true, defaultValue: { x: 200, y: 100, width: 800, height: 500 } },
  render: (args) =>
    html`${BASE_CSS}
      <div class="ic-base">${renderCropper(args)}</div>`,
  play: inTestRunner(async ({ canvasElement }) => {
    const crop = canvasElement.querySelector<HTMLElement>('[data-part="crop"]')!;
    await waitFor(() => expect(crop).not.toHaveAttribute('hidden'), { timeout: 5000 });
    expect(crop).toHaveAttribute('aria-disabled', 'true');
    expect(within(canvasElement).getByRole('group')).toHaveAttribute('tabindex', '-1');
  }),
};

/** Read-only: the crop is shown and focusable, and says so in its description (not `aria-readonly`, which a group may not carry). */
export const Readonly: Story = {
  args: { readonly: true, defaultValue: { x: 200, y: 100, width: 800, height: 500 } },
  render: (args) =>
    html`${BASE_CSS}
      <div class="ic-base">${renderCropper(args)}</div>`,
  play: inTestRunner(async ({ canvasElement }) => {
    const crop = canvasElement.querySelector<HTMLElement>('[data-part="crop"]')!;
    await waitFor(() => expect(crop).not.toHaveAttribute('hidden'), { timeout: 5000 });
    expect(crop).not.toHaveAttribute('aria-readonly');
    expect(crop).toHaveAccessibleDescription(expect.stringContaining('Read only'));
  }),
};

/** Without dragging (WCAG 2.5.7): `showControls` adds buttons that move and resize the crop one step per click. */
export const WithControls: Story = {
  args: { showControls: true, keyboardStep: 40 },
  render: (args) =>
    html`${BASE_CSS}
      <div class="ic-base">${renderCropper(args)}</div>`,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const crop = canvasElement.querySelector<HTMLElement>('[data-part="crop"]')!;
    await waitFor(() => expect(crop).not.toHaveAttribute('hidden'), { timeout: 5000 });
    const right = within(canvasElement).getByRole('button', { name: 'Move right' });
    await waitFor(() => expect(right).toBeEnabled());
    await userEvent.click(right);
    expect(args.onEmptyTortillaImageCropperChange).toHaveBeenCalled();
  }),
};

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    aspectRatio: 16 / 9,
    helperText: 'Drag the box or a handle; arrow keys move, Ctrl + arrows resize.',
    outerClass:
      'inline-flex max-w-full flex-col rounded-lg border border-line bg-surface p-4 shadow-sm data-[state=invalid]:border-danger data-[state=disabled]:opacity-50 data-[state=disabled]:[&_[data-part=crop]]:cursor-not-allowed data-[state=readonly]:[&_[data-part=crop]]:cursor-default',
    // The label, helper and error are the composed field's: spaced by their own margins.
    labelClass: 'mb-1.5 block text-xs font-semibold uppercase tracking-widest text-fg-muted',
    stageClass: 'overflow-hidden rounded-md align-top',
    imageClass: 'w-[480px] select-none',
    // The frame and the handles are drawn on the photograph, in the on-media colour with a
    // scrim edge (the same in both themes); the focus ring sits against the frame.
    cropClass:
      'cursor-move outline-2 -outline-offset-2 outline-transparent shadow-[inset_0_0_0_2px_color-mix(in_srgb,var(--demo-on-media)_90%,transparent),0_0_0_9999px_var(--demo-overlay)] focus-visible:outline-ring data-[dragging]:outline-ring',
    handleClass:
      'h-3 w-3 rounded-sm border border-scrim bg-on-media before:absolute before:-inset-1.5 before:content-[""] data-[edge=n]:cursor-ns-resize data-[edge=s]:cursor-ns-resize data-[edge=e]:cursor-ew-resize data-[edge=w]:cursor-ew-resize data-[edge=ne]:cursor-nesw-resize data-[edge=sw]:cursor-nesw-resize data-[edge=nw]:cursor-nwse-resize data-[edge=se]:cursor-nwse-resize',
    helperClass: 'mt-1.5 block text-xs text-fg-subtle',
    errorClass: 'mt-1.5 block text-xs text-danger-fg',
  },
  render: (args) => html`
    <div
      class="flex flex-wrap items-start gap-6"
      data-cropper-demo
      @emptyTortillaImageCropperLoad=${enableDownloads}
    >
      ${renderCropper(args)}
      <figure class="m-0 flex flex-col gap-2">
        <figcaption class="text-xs font-semibold uppercase tracking-widest text-fg-muted">
          Export (toDataURL)
        </figcaption>
        <img
          data-preview
          alt="Cropped result"
          class="w-60 max-w-full rounded-lg border border-line bg-subtle"
          src=${PHOTO}
        />
        <div class="flex flex-wrap gap-2">
          ${downloadButtons(
            'inline-flex h-8 cursor-pointer items-center rounded-md bg-accent px-2.5 text-sm font-medium text-on-accent hover:enabled:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50',
          )}
        </div>
      </figure>
    </div>
  `,
  play: inTestRunner(styledPlay),
};

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  args: {
    aspectRatio: 16 / 9,
    helperText: 'Drag the box or a handle; arrow keys move, Ctrl + arrows resize.',
  },
  render: (args) => html`
    <style>
      .ic-css {
        display: flex;
        flex-wrap: wrap;
        align-items: flex-start;
        gap: 24px;
      }
      .ic-css [data-empty-tortilla-component-name='image-cropper'] {
        display: inline-flex;
        flex-direction: column;
        box-sizing: border-box;
        max-inline-size: 100%;
        padding: 16px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-sm);
      }
      /* The label, helper and error are the composed field's: spaced by their own margins. */
      .ic-css empty-tortilla-label [data-empty-tortilla-component-name='label'] {
        display: block;
        margin-bottom: 6px;
      }
      .ic-css empty-tortilla-label [data-empty-tortilla-component-name='label'],
      .ic-css figcaption {
        font-size: 12px;
        line-height: 16px;
        font-weight: 600;
        letter-spacing: 0.1em;
        text-transform: uppercase;
        color: var(--demo-fg-muted);
      }
      .ic-css [data-empty-tortilla-component-name='image-cropper'][data-state='invalid'] {
        border-color: var(--demo-danger);
      }
      .ic-css [data-empty-tortilla-component-name='image-cropper'][data-state='disabled'] {
        opacity: 0.5;
      }
      .ic-css [data-state='disabled'] [data-part='crop'] {
        cursor: not-allowed;
      }
      .ic-css [data-state='readonly'] [data-part='crop'] {
        cursor: default;
      }
      .ic-css [data-part='stage'] {
        vertical-align: top;
        overflow: hidden;
        border-radius: var(--demo-radius);
      }
      .ic-css [data-part='image'] {
        width: 480px; /* the component caps it at 100% of the stage */
        user-select: none;
      }
      /* The ring is inset: the stage clips whatever crosses the photograph's edge. */
      .ic-css [data-part='crop'] {
        cursor: move;
        outline: 2px solid transparent;
        outline-offset: -2px;
        /* The frame is drawn on the photograph: the on-media colour, the same in both themes. */
        box-shadow:
          inset 0 0 0 2px color-mix(in srgb, var(--demo-on-media) 90%, transparent),
          0 0 0 9999px var(--demo-overlay);
      }
      .ic-css [data-part='crop']:focus-visible,
      .ic-css [data-part='crop'][data-dragging] {
        outline-color: var(--demo-ring);
      }
      .ic-css [data-part='handle'] {
        box-sizing: border-box;
        width: 12px;
        height: 12px;
        border-radius: var(--demo-radius-sm);
        /* The handles are drawn on the photograph: on-media with a scrim edge, as in both themes. */
        border: 1px solid var(--demo-scrim);
        background: var(--demo-on-media);
      }
      /* A 24 px hit area around the 12 px handle. */
      .ic-css [data-part='handle']::before {
        content: '';
        position: absolute;
        inset: -6px;
      }
      .ic-css [data-edge='n'],
      .ic-css [data-edge='s'] {
        cursor: ns-resize;
      }
      .ic-css [data-edge='e'],
      .ic-css [data-edge='w'] {
        cursor: ew-resize;
      }
      .ic-css [data-edge='ne'],
      .ic-css [data-edge='sw'] {
        cursor: nesw-resize;
      }
      .ic-css [data-edge='nw'],
      .ic-css [data-edge='se'] {
        cursor: nwse-resize;
      }
      .ic-css [data-part='helper'] {
        display: block;
        margin-top: 6px;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .ic-css [data-part='error'] {
        display: block;
        margin-top: 6px;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-danger-fg);
      }
      .ic-css figure {
        display: flex;
        flex-direction: column;
        gap: 8px;
        margin: 0;
      }
      .ic-css [data-preview] {
        display: block;
        box-sizing: border-box;
        width: 240px;
        max-inline-size: 100%;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-subtle);
      }
      .ic-css .ic-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }
      .ic-css .ic-actions button {
        display: inline-flex;
        align-items: center;
        box-sizing: border-box;
        height: 32px;
        margin: 0;
        border: 0;
        border-radius: var(--demo-radius);
        padding: 0 10px;
        font: inherit;
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        color: var(--demo-on-accent);
        background: var(--demo-accent);
        cursor: pointer;
      }
      .ic-css .ic-actions button:hover:enabled {
        background: var(--demo-accent-hover);
      }
      .ic-css .ic-actions button:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .ic-css .ic-actions button:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
    </style>
    <div class="ic-css" data-cropper-demo @emptyTortillaImageCropperLoad=${enableDownloads}>
      ${renderCropper(args)}
      <figure>
        <figcaption>Export (toDataURL)</figcaption>
        <img data-preview alt="Cropped result" src=${PHOTO} />
        <div class="ic-actions">${downloadButtons()}</div>
      </figure>
    </div>
  `,
  play: inTestRunner(styledPlay),
};

// ── Free crop (no aspect ratio) ──────────────────────────────────────────────
// With no `aspectRatio` the eight handles stop being equivalent: a side handle changes one
// dimension only. So the side handles are drawn as bars along their edge and the corners as
// squares, and a rule-of-thirds grid helps square the shot up. Same card as the styled pair.

/** Ctrl + Right grows the width alone: the height stays where it was. */
const freePlay = async ({ args, canvasElement }: { args: any; canvasElement: HTMLElement }) => {
  const host = canvasElement.querySelector('empty-tortilla-image-cropper') as any;
  const crop = canvasElement.querySelector<HTMLElement>('[data-part="crop"]')!;
  await waitFor(() => expect(crop).not.toHaveAttribute('hidden'), { timeout: 5000 });
  expect(args.aspectRatio).toBeUndefined();
  const before = await host.getCrop();
  crop.focus();
  await userEvent.keyboard('{Control>}{ArrowLeft}{/Control}');
  await waitFor(async () => expect((await host.getCrop()).width).toBeLessThan(before.width));
  expect(Math.round((await host.getCrop()).height)).toBe(Math.round(before.height));
};

export const TailwindFreeCrop: Story = {
  name: 'Tailwind — Free crop',
  parameters: { tailwind: true },
  args: {
    label: 'Crop photo',
    helperText: 'Drag a side bar to change one dimension, a corner to change both.',
    outerClass:
      'inline-flex max-w-full flex-col rounded-lg border border-line bg-surface p-4 shadow-sm data-[state=invalid]:border-danger data-[state=disabled]:opacity-50 data-[state=disabled]:[&_[data-part=crop]]:cursor-not-allowed data-[state=readonly]:[&_[data-part=crop]]:cursor-default',
    // The label, helper and error are the composed field's: spaced by their own margins.
    labelClass: 'mb-1.5 block text-xs font-semibold uppercase tracking-widest text-fg-muted',
    stageClass: 'overflow-hidden rounded-md align-top',
    imageClass: 'w-[480px] select-none',
    // The frame, the thirds grid and the handles are drawn on the photograph, in the on-media
    // colour with a scrim edge (the same in both themes); the focus ring sits against the frame.
    cropClass:
      'cursor-move outline-2 -outline-offset-2 outline-transparent shadow-[inset_0_0_0_2px_color-mix(in_srgb,var(--demo-on-media)_90%,transparent),0_0_0_9999px_var(--demo-overlay)] [background:linear-gradient(to_right,color-mix(in_srgb,var(--demo-on-media)_45%,transparent)_1px,transparent_1px)_0_0/33.34%_100%,linear-gradient(color-mix(in_srgb,var(--demo-on-media)_45%,transparent)_1px,transparent_1px)_0_0/100%_33.34%] focus-visible:outline-ring data-[dragging]:outline-ring',
    handleClass:
      'h-3 w-3 rounded-sm border border-scrim bg-on-media before:absolute before:-inset-[9px] before:content-[""] data-[edge=n]:h-1.5 data-[edge=n]:w-6 data-[edge=s]:h-1.5 data-[edge=s]:w-6 data-[edge=e]:h-6 data-[edge=e]:w-1.5 data-[edge=w]:h-6 data-[edge=w]:w-1.5 data-[edge=n]:rounded-full data-[edge=s]:rounded-full data-[edge=e]:rounded-full data-[edge=w]:rounded-full data-[edge=n]:cursor-ns-resize data-[edge=s]:cursor-ns-resize data-[edge=e]:cursor-ew-resize data-[edge=w]:cursor-ew-resize data-[edge=ne]:cursor-nesw-resize data-[edge=sw]:cursor-nesw-resize data-[edge=nw]:cursor-nwse-resize data-[edge=se]:cursor-nwse-resize',
    helperClass: 'mt-1.5 block text-xs text-fg-subtle',
    errorClass: 'mt-1.5 block text-xs text-danger-fg',
  },
  render: (args) => renderCropper(args),
  play: inTestRunner(freePlay),
};

export const CSSFreeCrop: Story = {
  name: 'CSS — Free crop',
  parameters: { tailwind: false },
  args: {
    label: 'Crop photo',
    helperText: 'Drag a side bar to change one dimension, a corner to change both.',
  },
  render: (args) => html`
    <style>
      .ic-free [data-empty-tortilla-component-name='image-cropper'] {
        display: inline-flex;
        flex-direction: column;
        box-sizing: border-box;
        max-inline-size: 100%;
        padding: 16px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-sm);
      }
      /* The label, helper and error are the composed field's: spaced by their own margins. */
      .ic-free empty-tortilla-label [data-empty-tortilla-component-name='label'] {
        display: block;
        margin-bottom: 6px;
        font-size: 12px;
        line-height: 16px;
        font-weight: 600;
        letter-spacing: 0.1em;
        text-transform: uppercase;
        color: var(--demo-fg-muted);
      }
      .ic-free [data-empty-tortilla-component-name='image-cropper'][data-state='invalid'] {
        border-color: var(--demo-danger);
      }
      .ic-free [data-empty-tortilla-component-name='image-cropper'][data-state='disabled'] {
        opacity: 0.5;
      }
      .ic-free [data-state='disabled'] [data-part='crop'] {
        cursor: not-allowed;
      }
      .ic-free [data-state='readonly'] [data-part='crop'] {
        cursor: default;
      }
      .ic-free [data-part='stage'] {
        vertical-align: top;
        overflow: hidden;
        border-radius: var(--demo-radius);
      }
      .ic-free [data-part='image'] {
        width: 480px; /* the component caps it at 100% of the stage */
        user-select: none;
      }
      /* The ring is inset: the stage clips whatever crosses the photograph's edge. */
      .ic-free [data-part='crop'] {
        cursor: move;
        outline: 2px solid transparent;
        outline-offset: -2px;
        /* The frame and the thirds grid are drawn on the photograph: the on-media colour, the
           same in both themes. */
        box-shadow:
          inset 0 0 0 2px color-mix(in srgb, var(--demo-on-media) 90%, transparent),
          0 0 0 9999px var(--demo-overlay);
        background:
          linear-gradient(
              to right,
              color-mix(in srgb, var(--demo-on-media) 45%, transparent) 1px,
              transparent 1px
            )
            0 0 / 33.34% 100%,
          linear-gradient(
              color-mix(in srgb, var(--demo-on-media) 45%, transparent) 1px,
              transparent 1px
            )
            0 0 / 100% 33.34%;
      }
      .ic-free [data-part='crop']:focus-visible,
      .ic-free [data-part='crop'][data-dragging] {
        outline-color: var(--demo-ring);
      }
      .ic-free [data-part='handle'] {
        box-sizing: border-box;
        width: 12px;
        height: 12px;
        border-radius: var(--demo-radius-sm);
        /* The handles are drawn on the photograph: on-media with a scrim edge, as in both themes. */
        border: 1px solid var(--demo-scrim);
        background: var(--demo-on-media);
      }
      /* A hit area of at least 24 px around every handle. */
      .ic-free [data-part='handle']::before {
        content: '';
        position: absolute;
        inset: -9px;
      }
      /* Side handles change one dimension: bars along their edge. */
      .ic-free [data-edge='n'],
      .ic-free [data-edge='s'] {
        width: 24px;
        height: 6px;
        border-radius: 9999px;
        cursor: ns-resize;
      }
      .ic-free [data-edge='e'],
      .ic-free [data-edge='w'] {
        width: 6px;
        height: 24px;
        border-radius: 9999px;
        cursor: ew-resize;
      }
      .ic-free [data-edge='ne'],
      .ic-free [data-edge='sw'] {
        cursor: nesw-resize;
      }
      .ic-free [data-edge='nw'],
      .ic-free [data-edge='se'] {
        cursor: nwse-resize;
      }
      .ic-free [data-part='helper'] {
        display: block;
        margin-top: 6px;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .ic-free [data-part='error'] {
        display: block;
        margin-top: 6px;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-danger-fg);
      }
    </style>
    <div class="ic-free">${renderCropper(args)}</div>
  `,
  play: inTestRunner(freePlay),
};
