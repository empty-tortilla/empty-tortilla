import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner, themeColor } from '../../../story-utils';

const meta: Meta = {
  title: 'Form/Signature Pad',
  component: 'empty-tortilla-signature-pad',
  tags: ['autodocs'],
  args: {
    live: 'polite',
    errorLive: 'polite',
    clearLabel: 'Clear signature',
    clearedLabel: 'Signature cleared',
    disabled: false,
    emptyLabel: 'Empty',
    height: 160,
    helperText: 'Draw with a mouse, a finger or a stylus',
    invalid: false,
    label: 'Sign here',
    name: 'signature',
    penColor: 'currentColor',
    penWidth: 2,
    readonly: false,
    required: false,
    signedLabel: 'Signed',
    strokeLabel: 'Signature updated',
    requiredLabel: 'Required',
    requiredMessage: 'Sign to continue',
    width: 400,
    onEmptyTortillaSignaturePadChange: fn(),
    onEmptyTortillaSignaturePadClear: fn(),
  },
  argTypes: {
    live: { control: 'select', options: ['polite', 'assertive', 'off'] },
    errorLive: { control: 'select', options: ['polite', 'assertive', 'off'] },
    value: { control: 'text' },
    defaultValue: { control: 'text' },
    crossOrigin: { control: 'select', options: [undefined, 'anonymous', 'use-credentials'] },
    requiredLabel: { control: 'text' },
    requiredMessage: { control: 'text' },
    ariaLabel: { control: 'text' },
    ariaLabelledby: { control: 'text' },
    name: { control: 'text' },
    label: { control: 'text' },
    helperText: { control: 'text' },
    errorText: { control: 'text' },
    clearLabel: { control: 'text' },
    emptyLabel: { control: 'text' },
    signedLabel: { control: 'text' },
    strokeLabel: { control: 'text' },
    clearedLabel: { control: 'text' },
    penColor: { control: 'color' },
    penWidth: { control: 'number' },
    width: { control: 'number' },
    height: { control: 'number' },
    disabled: { control: 'boolean' },
    readonly: { control: 'boolean' },
    required: { control: 'boolean' },
    invalid: { control: 'boolean' },
    ariaDescribedby: { control: 'text' },
    padId: { control: 'text' },
    outerClass: { control: 'text' },
    labelClass: { control: 'text' },
    canvasClass: { control: 'text' },
    clearButtonClass: { control: 'text' },
    actionsClass: { control: 'text' },
    helperClass: { control: 'text' },
    errorClass: { control: 'text' },
  },
};
export default meta;
type Story = StoryObj;

/**
 * The pen seeds as `currentColor`: ink in the theme's text colour. A canvas cannot resolve
 * `currentColor` itself (it paints black), so the story hands the component the token's value
 * for the theme on screen; Storybook re-renders on a theme switch, so the next stroke follows.
 * Any other colour picked in Controls is passed through as is.
 */
const ink = (color?: string) =>
  !color || color.toLowerCase() === 'currentcolor' ? themeColor('--demo-fg') : color;

/** Every prop bound through args so any story's Controls panel works. */
const render = (args: Record<string, any>, actions: unknown = '') => html`
  <empty-tortilla-signature-pad
    .live=${args.live ?? 'polite'}
    .errorLive=${args.errorLive ?? 'polite'}
    .value=${args.value}
    .defaultValue=${args.defaultValue}
    .crossOrigin=${args.crossOrigin}
    .requiredLabel=${args.requiredLabel ?? 'Required'}
    .requiredMessage=${args.requiredMessage ?? 'Sign to continue'}
    .ariaLabel=${args.ariaLabel ?? null}
    .ariaLabelledby=${args.ariaLabelledby}
    .name=${args.name ?? 'signature'}
    .label=${args.label ?? 'Sign here'}
    .helperText=${args.helperText ?? 'Draw with a mouse, a finger or a stylus'}
    .errorText=${args.errorText}
    .clearLabel=${args.clearLabel ?? 'Clear signature'}
    .emptyLabel=${args.emptyLabel ?? 'Empty'}
    .signedLabel=${args.signedLabel ?? 'Signed'}
    .strokeLabel=${args.strokeLabel ?? 'Signature updated'}
    .clearedLabel=${args.clearedLabel ?? 'Signature cleared'}
    .penColor=${ink(args.penColor ?? 'currentColor')}
    .penWidth=${args.penWidth ?? 2}
    .width=${args.width ?? 400}
    .height=${args.height ?? 160}
    ?disabled=${Boolean(args.disabled)}
    ?readonly=${Boolean(args.readonly)}
    ?required=${Boolean(args.required)}
    ?invalid=${Boolean(args.invalid)}
    .ariaDescribedby=${args.ariaDescribedby}
    .padId=${args.padId}
    .outerClass=${args.outerClass}
    .labelClass=${args.labelClass}
    .canvasClass=${args.canvasClass}
    .clearButtonClass=${args.clearButtonClass}
    .actionsClass=${args.actionsClass}
    .helperClass=${args.helperClass}
    .errorClass=${args.errorClass}
    @emptyTortillaSignaturePadChange=${(e: CustomEvent<string>) => {
      enableDownload(e);
      args.onEmptyTortillaSignaturePadChange(e);
    }}
    @emptyTortillaSignaturePadClear=${args.onEmptyTortillaSignaturePadClear}
  >
    ${actions}
  </empty-tortilla-signature-pad>
`;

/**
 * Download buttons in the `actions` slot, one group: disabled until there is a signature, then
 * each saves the PNG the component already holds as its value, in its format. Each reads its
 * format and says "Download …" as its name. Nothing here is the component's — it only offers
 * the slot and the value.
 */
const DOWNLOAD_ICON = html`<svg
  data-icon
  viewBox="0 0 24 24"
  width="16"
  height="16"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
  aria-hidden="true"
>
  <path d="M12 3v12M7 10l5 5 5-5M5 21h14" />
</svg>`;
const downloadButtons = (groupCls = '', cls = '') => html`
  <div slot="actions" data-downloads class=${groupCls}>
    ${(['png', 'jpeg', 'svg'] as const).map(
      (type) => html`
        <button
          type="button"
          data-download
          class=${cls}
          aria-label=${`Download ${type.toUpperCase()}`}
          disabled
          @click=${download(type)}
        >
          ${DOWNLOAD_ICON}${type.toUpperCase()}
        </button>
      `,
    )}
  </div>
`;
const enableDownload = (e: CustomEvent<string>) => {
  (e.currentTarget as HTMLElement)
    .querySelectorAll<HTMLButtonElement>('[data-download]')
    .forEach((btn) => (btn.disabled = !e.detail));
};
const save = (href: string, name: string) => {
  const a = document.createElement('a');
  a.href = href;
  a.download = name;
  a.click();
};
/**
 * PNG is the value as is; JPEG has no alpha, so the strokes are redrawn on the theme's surface
 * first (the ink is the theme's text colour, so it stays readable); SVG is the component's own
 * `toSVG()` — the strokes as vector paths.
 */
const download = (type: 'png' | 'jpeg' | 'svg') => async (e: Event) => {
  const pad = (e.currentTarget as HTMLElement).closest('empty-tortilla-signature-pad') as
    | (HTMLElement & { value?: string; toSVG: () => Promise<string> })
    | null;
  if (!pad?.value) return;
  if (type === 'png') return save(pad.value, 'signature.png');
  if (type === 'svg') {
    const svg = await pad.toSVG();
    return save(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`, 'signature.svg');
  }
  const img = new Image();
  img.onload = () => {
    const c = document.createElement('canvas');
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = themeColor('--demo-surface');
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(img, 0, 0);
    save(c.toDataURL('image/jpeg', 0.92), 'signature.jpg');
  };
  img.src = pad.value;
};

/** Draws a stroke with real pointer events, the way a finger or a mouse would. */
const draw = async (canvasElement: HTMLElement) => {
  const canvas = canvasElement.querySelector('[data-part="canvas"]') as HTMLCanvasElement;
  const rect = canvas.getBoundingClientRect();
  // Bitmap coordinates: the content box (inside a styled border), scaled to the bitmap size.
  const sx = canvas.width / canvas.clientWidth;
  const sy = canvas.height / canvas.clientHeight;
  const at = (x: number, y: number) => ({
    clientX: rect.left + canvas.clientLeft + x / sx,
    clientY: rect.top + canvas.clientTop + y / sy,
  });
  await userEvent.pointer([
    { keys: '[MouseLeft>]', target: canvas, coords: at(20, 40) },
    { target: canvas, coords: at(80, 70) },
    { target: canvas, coords: at(160, 50) },
    { keys: '[/MouseLeft]', target: canvas, coords: at(160, 50) },
  ]);
};

// ── Unstyled ───────────────────────────────────────────────────────────────

/**
 * Bare by design: a label, a bare canvas the size it was given, and a Clear button. The pen
 * is the only thing drawn; the border and the hint that this is a signing area are the
 * stylesheet's.
 */
export const Default: Story = {
  render: (args) => render(args),
  play: inTestRunner(async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('img', { name: 'Sign here' })).toBeInTheDocument();
    // Nothing to clear: aria-disabled, not disabled, so it keeps focus when it empties the pad.
    const clear = canvas.getByRole('button', { name: 'Clear signature' });
    expect(clear).toHaveAttribute('aria-disabled', 'true');
    expect(clear).not.toBeDisabled();
    await draw(canvasElement);
    await waitFor(() => expect(args.onEmptyTortillaSignaturePadChange).toHaveBeenCalledTimes(1));
    expect(String(args.onEmptyTortillaSignaturePadChange.mock.calls[0][0].detail)).toMatch(
      /^data:image\/png;base64,/,
    );
    await waitFor(() =>
      expect(canvas.getByRole('button', { name: 'Clear signature' })).not.toHaveAttribute(
        'aria-disabled',
      ),
    );
    await userEvent.click(canvas.getByRole('button', { name: 'Clear signature' }));
    await waitFor(() => expect(args.onEmptyTortillaSignaturePadClear).toHaveBeenCalledTimes(1));
    await waitFor(() =>
      expect(canvasElement.querySelector('[data-part="status"]')).toHaveTextContent(
        'Signature cleared',
      ),
    );
  }),
};

/**
 * Read-only with a signature already on it: the drawing is kept and shown, a new stroke does
 * nothing, and Clear is switched off.
 */
export const Readonly: Story = {
  args: { readonly: true },
  render: (args) => render({ ...args, value: args.value ?? storedSignature() }),
  play: inTestRunner(async ({ canvasElement, args }) => {
    await draw(canvasElement);
    expect(args.onEmptyTortillaSignaturePadChange).not.toHaveBeenCalled();
    // ARIA allows no aria-readonly on role img, so the canvas carries none; Clear stays disabled.
    expect(within(canvasElement).getByRole('img')).not.toHaveAttribute('aria-readonly');
    expect(within(canvasElement).getByRole('button', { name: 'Clear signature' })).toBeDisabled();
  }),
};

/** Disabled with a signature already on it: nothing can be drawn or cleared. */
export const Disabled: Story = {
  args: { disabled: true },
  render: (args) => render({ ...args, value: args.value ?? storedSignature() }),
  play: inTestRunner(async ({ canvasElement }) => {
    expect(within(canvasElement).getByRole('button', { name: 'Clear signature' })).toBeDisabled();
  }),
};

export const Invalid: Story = {
  args: { invalid: true, required: true, errorText: 'A signature is required' },
  render: (args) => render(args),
  play: inTestRunner(async ({ canvasElement }) => {
    expect(within(canvasElement).getByRole('alert')).toHaveTextContent('A signature is required');
  }),
};

// ── Styled: Tailwind / CSS pair ────────────────────────────────────────────
// The same design twice: a paper-like pad with a dashed baseline, a quiet clear button, the
// helper naming the keyboard alternative.

/** Compact (32px) outlined buttons, icon and text on one centre line. */
const TW_BUTTON =
  'inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-md border border-line-strong bg-surface px-2.5 text-sm font-medium text-fg hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-surface aria-disabled:cursor-not-allowed aria-disabled:opacity-50 aria-disabled:hover:bg-surface [&_[data-icon]]:block [&_[data-icon]]:shrink-0';
/** The download group: pushed to the end of the actions row, its own wrap. */
const TW_DOWNLOADS = 'ms-auto flex flex-wrap gap-2';
/** The composed field is the stack: label, pad and its actions, helper, error, 6px apart. */
const TW_FIELD_STACK =
  '[&_[data-empty-tortilla-component-name=field]]:flex [&_[data-empty-tortilla-component-name=field]]:flex-col [&_[data-empty-tortilla-component-name=field]]:gap-1.5';

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    // Block-level and as wide as its content: no line box around it, so no strut above it.
    outerClass: `group flex w-fit max-w-full flex-col ${TW_FIELD_STACK}`,
    labelClass: 'block text-sm font-medium text-fg',
    canvasClass:
      'block cursor-crosshair rounded-lg border border-line-strong bg-surface text-fg [background-image:linear-gradient(transparent_75%,var(--demo-line)_75%,var(--demo-line)_calc(75%+1px),transparent_calc(75%+1px))] group-data-[state=invalid]:border-danger group-data-[state=readonly]:cursor-default group-data-[state=readonly]:bg-subtle group-data-[state=disabled]:cursor-not-allowed group-data-[state=disabled]:opacity-50',
    actionsClass: 'mt-2 flex flex-wrap items-center gap-2',
    clearButtonClass: TW_BUTTON,
    helperClass: 'block text-xs text-fg-subtle',
    errorClass: 'block text-xs text-danger-fg',
  },
  render: (args) => render(args, downloadButtons(TW_DOWNLOADS, TW_BUTTON)),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvasElement.querySelector('[data-part="canvas"]')!.className).toContain('rounded-lg');
    const png = canvas.getByRole('button', { name: 'Download PNG' });
    const jpeg = canvas.getByRole('button', { name: 'Download JPEG' });
    const svg = canvas.getByRole('button', { name: 'Download SVG' });
    expect(png).toBeDisabled();
    expect(jpeg).toBeDisabled();
    expect(svg).toBeDisabled();
    await draw(canvasElement);
    await waitFor(() => expect(png).toBeEnabled());
    expect(jpeg).toBeEnabled();
    expect(svg).toBeEnabled();
    const pad = canvasElement.querySelector('empty-tortilla-signature-pad') as HTMLElement & {
      toSVG: () => Promise<string>;
    };
    expect(await pad.toSVG()).toMatch(
      /^<svg [^>]*><path d="M20 40L80 70L160 50(L160 50)?"\/><\/svg>$/,
    );
  }),
};

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  // No Tailwind at all: these rules are the whole design, ready to paste into your own
  // stylesheet.
  parameters: { tailwind: false },
  args: { outerClass: 'sp-demo' },
  render: (args) => html`
    <style>
      /* Block-level and as wide as its content: no line box around it, so no strut above it. */
      .sp-demo {
        display: flex;
        flex-direction: column;
        width: fit-content;
        max-width: 100%;
      }
      /* The composed field is the stack: label, pad and its actions, helper, error, 6px apart. */
      .sp-demo [data-empty-tortilla-component-name='field'] {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .sp-demo empty-tortilla-label [data-empty-tortilla-component-name='label'] {
        display: block;
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        color: var(--demo-fg);
      }
      .sp-demo [data-part='canvas'] {
        display: block;
        box-sizing: border-box;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius-lg);
        background:
          linear-gradient(
            transparent 75%,
            var(--demo-line) 75%,
            var(--demo-line) calc(75% + 1px),
            transparent calc(75% + 1px)
          ),
          var(--demo-surface);
        /* The pen is currentColor: the ink is the canvas's text colour. */
        color: var(--demo-fg);
        cursor: crosshair;
      }
      .sp-demo[data-state='invalid'] [data-part='canvas'] {
        border-color: var(--demo-danger);
      }
      .sp-demo[data-state='readonly'] [data-part='canvas'] {
        background-color: var(--demo-subtle);
        cursor: default;
      }
      .sp-demo[data-state='disabled'] [data-part='canvas'] {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .sp-demo [data-part='actions'] {
        display: flex;
        margin-top: 8px;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
      }
      /* The download group: pushed to the end of the actions row, its own wrap. */
      .sp-demo [data-downloads] {
        display: flex;
        margin-inline-start: auto;
        flex-wrap: wrap;
        gap: 8px;
      }
      /* Compact (32px) outlined buttons, icon and text on one centre line. */
      .sp-demo [data-part='actions'] button {
        box-sizing: border-box;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        height: 32px;
        margin: 0;
        padding: 0 10px;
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
      .sp-demo [data-part='actions'] button [data-icon] {
        display: block;
        flex-shrink: 0;
      }
      .sp-demo [data-part='actions'] button:enabled:not([aria-disabled='true']):hover {
        background: var(--demo-muted);
      }
      .sp-demo [data-part='actions'] button:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .sp-demo [data-part='actions'] button:disabled,
      .sp-demo [data-part='actions'] button[aria-disabled='true'] {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .sp-demo [data-part='helper'] {
        display: block;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .sp-demo [data-part='error'] {
        display: block;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-danger-fg);
      }
    </style>
    ${render(args, downloadButtons())}
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(getComputedStyle(canvasElement.querySelector('[data-part="canvas"]')!).cursor).toBe(
      'crosshair',
    );
    const png = canvas.getByRole('button', { name: 'Download PNG' });
    const jpeg = canvas.getByRole('button', { name: 'Download JPEG' });
    const svg = canvas.getByRole('button', { name: 'Download SVG' });
    expect(png).toBeDisabled();
    expect(jpeg).toBeDisabled();
    expect(svg).toBeDisabled();
    await draw(canvasElement);
    await waitFor(() => expect(png).toBeEnabled());
    expect(jpeg).toBeEnabled();
    expect(svg).toBeEnabled();
    const pad = canvasElement.querySelector('empty-tortilla-signature-pad') as HTMLElement & {
      toSVG: () => Promise<string>;
    };
    expect(await pad.toSVG()).toMatch(
      /^<svg [^>]*><path d="M20 40L80 70L160 50(L160 50)?"\/><\/svg>$/,
    );
  }),
};

// ── Styled: a signature on file (read-only display) ─────────────────────────
// The other side of the pad: a document already signed. `readonly` with a `value` restores
// the bitmap and locks it; the design drops what only matters while signing — the control's
// strong edge, the crosshair, the Clear and download row — and reads as a record: a quiet
// card, the ink on the subtle well, a "Signed" badge the page adds beside it. Switch
// `readonly` off in Controls and the editing look of the pair above comes back.

/**
 * A stand-in for a stored signature: a few pen strokes drawn once in the theme's ink and
 * returned as a PNG data URL, the shape `value` takes. A real page loads it from its record.
 */
const storedSignature = () => {
  if (typeof document === 'undefined') return undefined;
  const c = document.createElement('canvas');
  c.width = 400;
  c.height = 160;
  const ctx = c.getContext('2d');
  if (!ctx) return undefined;
  ctx.strokeStyle = themeColor('--demo-fg');
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(40, 120);
  ctx.quadraticCurveTo(68, 18, 92, 120);
  ctx.moveTo(56, 86);
  ctx.lineTo(84, 82);
  ctx.moveTo(136, 96);
  ctx.bezierCurveTo(112, 80, 104, 122, 128, 119);
  ctx.bezierCurveTo(140, 117, 144, 100, 144, 40);
  ctx.moveTo(144, 112);
  ctx.bezierCurveTo(148, 124, 170, 122, 178, 104);
  ctx.bezierCurveTo(160, 92, 150, 120, 176, 120);
  ctx.bezierCurveTo(220, 118, 236, 70, 270, 96);
  ctx.bezierCurveTo(296, 116, 326, 84, 360, 92);
  ctx.stroke();
  return c.toDataURL('image/png');
};

const CHECK = html`<svg
  viewBox="0 0 16 16"
  width="14"
  height="14"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
  aria-hidden="true"
>
  <path d="M3 8.5l3 3 7-7" />
</svg>`;

const playSigned = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const pad = canvasElement.querySelector('empty-tortilla-signature-pad') as HTMLElement & {
    value?: string;
  };
  expect(String(pad.value)).toMatch(/^data:image\/png;base64,/);
  expect(
    canvasElement.querySelector('[data-empty-tortilla-component-name="signature-pad"]'),
  ).toHaveAttribute('data-state', 'readonly');
  // The badge, by its text among the visible matches: the pad's own status says "Signed" too.
  const badge = canvas
    .getAllByText('Signed')
    .find((el) => !el.closest('[data-empty-tortilla-component-name="signature-pad"]'));
  expect(badge).toBeVisible();
  // While read-only the Clear row is not part of the record.
  expect(canvasElement.querySelector('[data-part="actions"]')).not.toBeVisible();
};

export const TailwindSigned: Story = {
  name: 'Tailwind — Signed (read-only)',
  parameters: { tailwind: true },
  args: {
    readonly: true,
    label: 'Signature of Ada Lovelace',
    helperText: 'Signed electronically. The signature can no longer be changed.',
    outerClass: `group flex max-w-full flex-col ${TW_FIELD_STACK}`,
    labelClass: 'block text-sm font-medium text-fg-muted',
    canvasClass:
      'block cursor-crosshair rounded-lg border border-line-strong bg-surface text-fg [background-image:linear-gradient(transparent_75%,var(--demo-line)_75%,var(--demo-line)_calc(75%+1px),transparent_calc(75%+1px))] group-data-[state=invalid]:border-danger group-data-[state=readonly]:cursor-default group-data-[state=readonly]:border-line group-data-[state=readonly]:bg-subtle group-data-[state=disabled]:cursor-not-allowed group-data-[state=disabled]:opacity-50',
    actionsClass: 'mt-2 flex flex-wrap items-center gap-2 group-data-[state=readonly]:hidden',
    clearButtonClass: TW_BUTTON,
    helperClass: 'block text-xs text-fg-subtle',
    errorClass: 'block text-xs text-danger-fg',
  },
  render: (args) => html`
    <div class="inline-flex max-w-full flex-col gap-3 rounded-lg border border-line bg-surface p-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="text-sm font-semibold text-fg">Consent form</span>
        <span
          class="inline-flex items-center gap-1 rounded-full bg-success-soft px-2 py-0.5 text-xs font-medium text-success-fg"
          >${CHECK} Signed</span
        >
      </div>
      ${render({ ...args, value: args.value ?? storedSignature() })}
    </div>
  `,
  play: inTestRunner(playSigned),
};

export const CSSSigned: Story = {
  name: 'CSS — Signed (read-only)',
  parameters: { tailwind: false },
  args: {
    readonly: true,
    label: 'Signature of Ada Lovelace',
    helperText: 'Signed electronically. The signature can no longer be changed.',
    outerClass: 'sps-demo',
  },
  render: (args) => html`
    <style>
      .sps-card {
        display: inline-flex;
        flex-direction: column;
        gap: 12px;
        box-sizing: border-box;
        max-width: 100%;
        padding: 16px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
      }
      .sps-head {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }
      .sps-title {
        font-size: 14px;
        line-height: 20px;
        font-weight: 600;
        color: var(--demo-fg);
      }
      .sps-badge {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 2px 8px;
        border-radius: 9999px;
        background: var(--demo-success-soft);
        color: var(--demo-success-fg);
        font-size: 12px;
        line-height: 16px;
        font-weight: 500;
      }
      .sps-demo {
        display: flex;
        flex-direction: column;
        max-width: 100%;
      }
      /* The composed field is the stack: label, pad and its actions, helper, error, 6px apart. */
      .sps-demo [data-empty-tortilla-component-name='field'] {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .sps-demo empty-tortilla-label [data-empty-tortilla-component-name='label'] {
        display: block;
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        color: var(--demo-fg-muted);
      }
      .sps-demo [data-part='canvas'] {
        display: block;
        box-sizing: border-box;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius-lg);
        background:
          linear-gradient(
            transparent 75%,
            var(--demo-line) 75%,
            var(--demo-line) calc(75% + 1px),
            transparent calc(75% + 1px)
          ),
          var(--demo-surface);
        color: var(--demo-fg);
        cursor: crosshair;
      }
      .sps-demo[data-state='invalid'] [data-part='canvas'] {
        border-color: var(--demo-danger);
      }
      /* The record: a quiet edge on the subtle well, no crosshair. */
      .sps-demo[data-state='readonly'] [data-part='canvas'] {
        border-color: var(--demo-line);
        background-color: var(--demo-subtle);
        cursor: default;
      }
      .sps-demo[data-state='disabled'] [data-part='canvas'] {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .sps-demo [data-part='actions'] {
        display: flex;
        margin-top: 8px;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
      }
      .sps-demo[data-state='readonly'] [data-part='actions'] {
        display: none;
      }
      .sps-demo [data-part='actions'] button {
        box-sizing: border-box;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        height: 32px;
        margin: 0;
        padding: 0 10px;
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
      .sps-demo [data-part='actions'] button:enabled:not([aria-disabled='true']):hover {
        background: var(--demo-muted);
      }
      .sps-demo [data-part='actions'] button:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .sps-demo [data-part='actions'] button:disabled,
      .sps-demo [data-part='actions'] button[aria-disabled='true'] {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .sps-demo [data-part='helper'] {
        display: block;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .sps-demo [data-part='error'] {
        display: block;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-danger-fg);
      }
    </style>
    <div class="sps-card">
      <div class="sps-head">
        <span class="sps-title">Consent form</span>
        <span class="sps-badge">${CHECK} Signed</span>
      </div>
      ${render({ ...args, value: args.value ?? storedSignature() })}
    </div>
  `,
  play: inTestRunner(playSigned),
};
