import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { ref } from 'lit/directives/ref.js';
import { expect, waitFor } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Form/FileUpload',
  component: 'empty-tortilla-file-upload',
  tags: ['autodocs'],
  args: {
    live: 'polite',
    errorLive: 'polite',
    disabled: false,
    invalid: false,
    multiple: false,
    readonly: false,
    removeFileLabel: 'Remove {name}',
    dropzoneLabel: 'Upload files',
    showDropzone: true,
    showStatus: false,
    dropZoneEnterText: 'Entered drop zone',
    dropZoneLeaveText: 'Left drop zone',
    filesAddedText: { one: '{name} added', other: '{count} files added: {names}' },
    fileRejectedText: '{name} not added: {reason}',
    rejectTypeText: 'file type not accepted',
    rejectSizeText: 'larger than {max}',
    rejectCountText: { one: 'no more than {max} file', other: 'no more than {max} files' },
    fileRemovedText: '{name} removed',
    fileStateText: '{name}: {state}',
    noFilesText: 'No file chosen',
    filesChosenText: { one: '{name}', other: '{count} files chosen' },
    name: 'attachments',
    required: false,
    requiredMessage: 'Choose a file to continue',
    requiredLabel: 'Required',
  },
  argTypes: {
    live: { control: 'select', options: ['polite', 'assertive', 'off'] },
    errorLive: { control: 'select', options: ['polite', 'assertive', 'off'] },
    showDropzone: { control: 'boolean' },
    dropTarget: { control: 'text' },
    value: { control: 'object' },
    defaultValue: { control: 'object' },
    name: { control: 'text' },
    required: { control: 'boolean' },
    requiredMessage: { control: 'text' },
    requiredLabel: { control: 'text' },
    ariaLabelledby: { control: 'text' },
    sizeFormat: { control: 'object' },
    locale: { control: 'text' },
    label: { control: 'text' },
    ariaLabel: { control: 'text' },
    dropzoneLabel: { control: 'text' },
    helperText: { control: 'text' },
    errorText: { control: 'text' },
    accept: { control: 'text' },
    multiple: { control: 'boolean' },
    maxSize: { control: 'number' },
    maxFiles: { control: 'number' },
    disabled: { control: 'boolean' },
    readonly: { control: 'boolean' },
    invalid: { control: 'boolean' },
    outerClass: { control: 'text' },
    labelClass: { control: 'text' },
    helperClass: { control: 'text' },
    errorClass: { control: 'text' },
    dropzoneClass: { control: 'text' },
    fileListClass: { control: 'text' },
    fileChipClass: { control: 'text' },
    fileRemoveClass: { control: 'text' },
    removeFileLabel: { control: 'text' },
    showStatus: { control: 'boolean' },
    dropZoneEnterText: { control: 'text' },
    dropZoneLeaveText: { control: 'text' },
    filesAddedText: { control: 'object' },
    fileRejectedText: { control: 'text' },
    rejectTypeText: { control: 'text' },
    rejectSizeText: { control: 'text' },
    rejectCountText: { control: 'object' },
    fileRemovedText: { control: 'text' },
    fileStateText: { control: 'text' },
    fileStateLabels: { control: 'object' },
    noFilesText: { control: 'text' },
    filesChosenText: { control: 'object' },
    statusClass: { control: 'text' },
    fileStatusClass: { control: 'text' },
  },
};
export default meta;

type Story = StoryObj;

/** Every prop bound through args so any story's Controls panel works. */
const renderFileUpload = (
  args: Record<string, any>,
  slot: ReturnType<typeof html> = html`Drop files here or click to browse`,
  onChange?: (e: CustomEvent<File[]>) => void,
) => html`
  <empty-tortilla-file-upload
    .live=${args.live ?? 'polite'}
    .errorLive=${args.errorLive ?? 'polite'}
    .label=${args.label}
    .ariaLabel=${args.ariaLabel}
    .ariaLabelledby=${args.ariaLabelledby}
    .value=${args.value}
    .defaultValue=${args.defaultValue}
    .name=${args.name ?? 'attachments'}
    ?required=${Boolean(args.required)}
    .requiredMessage=${args.requiredMessage ?? 'Choose a file to continue'}
    .requiredLabel=${args.requiredLabel ?? 'Required'}
    .dropzoneLabel=${args.dropzoneLabel ?? 'Upload files'}
    .helperText=${args.helperText}
    .errorText=${args.errorText}
    .accept=${args.accept}
    ?multiple=${Boolean(args.multiple)}
    .maxSize=${args.maxSize}
    .maxFiles=${args.maxFiles}
    ?disabled=${Boolean(args.disabled)}
    ?readonly=${Boolean(args.readonly)}
    ?invalid=${Boolean(args.invalid)}
    .outerClass=${args.outerClass}
    .locale=${args.locale}
    .sizeFormat=${args.sizeFormat}
    .labelClass=${args.labelClass}
    .helperClass=${args.helperClass}
    .errorClass=${args.errorClass}
    .showDropzone=${args.showDropzone ?? true}
    .dropTarget=${args.dropTarget}
    .dropzoneClass=${args.dropzoneClass}
    .fileListClass=${args.fileListClass}
    .fileChipClass=${args.fileChipClass}
    .fileRemoveClass=${args.fileRemoveClass}
    .removeFileLabel=${args.removeFileLabel ?? 'Remove {name}'}
    .showStatus=${args.showStatus ?? false}
    .dropZoneEnterText=${args.dropZoneEnterText ?? 'Entered drop zone'}
    .dropZoneLeaveText=${args.dropZoneLeaveText ?? 'Left drop zone'}
    .filesAddedText=${args.filesAddedText ?? {
      one: '{name} added',
      other: '{count} files added: {names}',
    }}
    .fileRejectedText=${args.fileRejectedText ?? '{name} not added: {reason}'}
    .rejectTypeText=${args.rejectTypeText ?? 'file type not accepted'}
    .rejectSizeText=${args.rejectSizeText ?? 'larger than {max}'}
    .rejectCountText=${args.rejectCountText ?? {
      one: 'no more than {max} file',
      other: 'no more than {max} files',
    }}
    .fileRemovedText=${args.fileRemovedText ?? '{name} removed'}
    .fileStateText=${args.fileStateText ?? '{name}: {state}'}
    .fileStateLabels=${args.fileStateLabels}
    .noFilesText=${args.noFilesText ?? 'No file chosen'}
    .filesChosenText=${args.filesChosenText ?? { one: '{name}', other: '{count} files chosen' }}
    .statusClass=${args.statusClass}
    .fileStatusClass=${args.fileStatusClass}
    @emptyTortillaFileUploadChange=${onChange}
  >
    ${slot}
  </empty-tortilla-file-upload>
`;

// Two sample files for the unstyled stories that need rows to show. A ref on a wrapper fires
// before the upload inside it has rendered, hence the waits. `addFiles()` refuses a read-only
// field, so read-only is lifted for the one synchronous call and put straight back.
const seededUploads = new WeakSet<Element>();
const seedSampleFiles = async (wrapper?: Element) => {
  if (!wrapper || seededUploads.has(wrapper)) return;
  seededUploads.add(wrapper);
  await customElements.whenDefined('empty-tortilla-file-upload');
  await new Promise(requestAnimationFrame);
  const host = wrapper.querySelector('empty-tortilla-file-upload') as
    | (HTMLElement & {
        readonly?: boolean;
        addFiles: (files: File[]) => Promise<void>;
        componentOnReady?: () => Promise<unknown>;
      })
    | null;
  if (!host) return;
  await host.componentOnReady?.();
  const locked = host.readonly;
  host.readonly = false;
  void host.addFiles([
    new File([new Uint8Array(248_000)], 'floor-plan.pdf', { type: 'application/pdf' }),
    new File([new Uint8Array(1_240_000)], 'kitchen.jpg', { type: 'image/jpeg' }),
  ]);
  host.readonly = locked;
};
const withSampleFiles = (content: ReturnType<typeof html>) =>
  html`<div ${ref((el) => void seedSampleFiles(el))}>${content}</div>`;

/** What the helper line promises is what the control enforces: three types, 10 MB a file. */
const DOCUMENT_LIMITS = {
  accept: 'image/png,image/jpeg,application/pdf',
  maxSize: 10 * 1024 * 1024,
  helperText: 'PNG, JPG, PDF up to 10 MB',
};

// ── Unstyled ───────────────────────────────────────────────────────────────
// A label, a `<button>` dropzone and a `<ul>` of chosen files. Drag-and-drop,
// the accept/size/count validation and the read-only vs disabled distinction
// all work here; only the dashed box is missing.

export const Default: Story = {
  args: { label: 'Upload files', ...DOCUMENT_LIMITS },
  render: (args) => renderFileUpload(args),
};

export const Multiple: Story = {
  args: { label: 'Upload documents', multiple: true, maxFiles: 5, helperText: 'Up to 5 files' },
  render: (args) => renderFileUpload(args, html`Drop up to 5 files here`),
};

export const ImageOnly: Story = {
  args: { label: 'Profile photo', accept: 'image/*', helperText: 'JPG, PNG, GIF, WebP' },
  render: (args) => renderFileUpload(args, html`Drop an image or click to browse`),
};

export const WithMaxSize: Story = {
  args: { label: 'Upload file', maxSize: 5 * 1024 * 1024, helperText: 'Max 5 MB per file' },
  render: (args) => renderFileUpload(args, html`Drop file here or click to browse`),
};

export const Disabled: Story = {
  args: { label: 'Upload files', disabled: true, helperText: 'Uploads are currently disabled' },
  render: (args) => renderFileUpload(args),
};

/**
 * Two files already chosen, then locked: they stay on show and the dropzone stays focusable,
 * but there is no picker, a drop is refused and the rows have no remove buttons.
 */
export const Readonly: Story = {
  args: {
    label: 'Upload files',
    readonly: true,
    multiple: true,
    helperText: 'Files can no longer be added or removed',
  },
  render: (args) => withSampleFiles(renderFileUpload(args)),
  play: inTestRunner(async ({ canvasElement }) => {
    const host = canvasElement.querySelector('empty-tortilla-file-upload')!;
    // Read-only is not disabled: the value is locked, the control is not switched off.
    expect(host).toHaveAttribute('readonly');
    expect(
      canvasElement.querySelectorAll('input[disabled], select[disabled], button[disabled]'),
    ).toHaveLength(0);
  }),
};

export const Invalid: Story = {
  args: {
    label: 'Upload files',
    invalid: true,
    errorText: 'File exceeds the 5 MB size limit',
    helperText: 'Max 5 MB',
  },
  render: (args) => renderFileUpload(args),
};

/**
 * Each row's remove button is named from `removeFileLabel`, where `{name}` is the file name:
 * here "Delete floor-plan.pdf". There is no slot for the button's icon; style the button with
 * `fileRemoveClass` or `[data-part="close-button"]`.
 */
export const RemoveButtonLabel: Story = {
  name: 'Remove button label',
  args: { label: 'Upload files', multiple: true, removeFileLabel: 'Delete {name}' },
  render: (args) => withSampleFiles(renderFileUpload(args)),
  play: inTestRunner(async ({ canvasElement }) => {
    await waitFor(() =>
      expect(
        canvasElement.querySelector(
          '[data-part="close-button"][aria-label="Delete floor-plan.pdf"]',
        ),
      ).toBeTruthy(),
    );
  }),
};

// ── Styled (Tailwind / CSS pair) ───────────────────────────────────────────
// The dropzone carries `data-state` for `drag-over`, `disabled` and `invalid`,
// so both versions style all three from the component's own attribute instead
// of tracking the drag themselves.

// The chip's own parts (name, size, the remove button) are styled from the chip class,
// so the remove button needs no class prop of its own.
const TW_CLOSE_BTN_BASE =
  '[&_[data-part=close-button]]:grid [&_[data-part=close-button]]:size-6 [&_[data-part=close-button]]:shrink-0 ' +
  '[&_[data-part=close-button]]:cursor-pointer [&_[data-part=close-button]]:place-items-center ' +
  '[&_[data-part=close-button]]:rounded-sm [&_[data-part=close-button]]:text-fg-muted ' +
  '[&_[data-part=close-button]:hover]:bg-danger-soft [&_[data-part=close-button]:hover]:text-danger-fg ' +
  '[&_[data-part=close-button]:focus-visible]:outline-2 [&_[data-part=close-button]:focus-visible]:outline-ring ';
const TW_CLOSE_BTN =
  TW_CLOSE_BTN_BASE + '[&_[data-part=close-button]:focus-visible]:outline-offset-2';
/** In a compact chip the button fills the chip's height: the ring goes inside it. */
const TW_CLOSE_BTN_INSET =
  TW_CLOSE_BTN_BASE + '[&_[data-part=close-button]:focus-visible]:-outline-offset-2';

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    label: 'Upload documents',
    multiple: true,
    ...DOCUMENT_LIMITS,
    outerClass: 'block w-full max-w-[420px] font-sans text-sm',
    labelClass: 'mb-1.5 block font-medium text-fg',
    dropzoneClass:
      'flex w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-line-strong bg-transparent px-6 py-10 text-center text-fg-muted motion-safe:transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-[state=drag-over]:border-solid data-[state=drag-over]:border-accent data-[state=drag-over]:bg-accent-soft data-[state=drag-over]:text-accent-fg data-[state=disabled]:cursor-not-allowed data-[state=disabled]:opacity-50 data-[state=readonly]:cursor-default data-[state=invalid]:border-danger',
    fileListClass: 'm-0 mt-3 flex list-none flex-col gap-1.5 p-0',
    fileChipClass:
      'flex items-center gap-2.5 rounded-lg border border-line bg-subtle px-2.5 py-2 ' +
      '[&_[data-part=file-name]]:min-w-0 [&_[data-part=file-name]]:flex-1 [&_[data-part=file-name]]:truncate ' +
      '[&_[data-part=file-name]]:font-medium [&_[data-part=file-name]]:text-fg ' +
      '[&_[data-part=file-size]]:whitespace-nowrap [&_[data-part=file-size]]:text-xs [&_[data-part=file-size]]:text-fg-subtle ' +
      TW_CLOSE_BTN,
    helperClass: 'mt-1.5 block text-xs text-fg-subtle',
    errorClass: 'mt-1.5 block text-xs font-medium text-danger-fg',
  },
  render: (args) => renderFileUpload(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const zone = canvasElement.querySelector<HTMLElement>('[data-part="dropzone"]')!;
    expect(zone.className).toContain('border-dashed');
    expect(zone).toHaveAttribute('data-state', 'default');
  }),
};

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  // No Tailwind at all: these rules are the whole design.
  parameters: { tailwind: false },
  args: {
    label: 'Upload documents',
    multiple: true,
    ...DOCUMENT_LIMITS,
    outerClass: 'fu-demo',
  },
  render: (args) => html`
    <style>
      .fu-demo {
        display: block;
        width: min(420px, 100%);
        font-family: ui-sans-serif, system-ui, sans-serif;
        font-size: 14px;
        line-height: 20px;
      }
      .fu-demo,
      .fu-demo *,
      .fu-demo *::before,
      .fu-demo *::after {
        box-sizing: border-box;
      }
      .fu-demo [data-empty-tortilla-component-name='label'] {
        display: block;
        margin-bottom: 6px;
        font-weight: 500;
        color: var(--demo-fg);
      }
      .fu-demo [data-part='dropzone'] {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 8px;
        width: 100%;
        margin: 0;
        font: inherit;
        background: none;
        border: 2px dashed var(--demo-line-strong);
        border-radius: var(--demo-radius-lg);
        padding: 40px 24px;
        cursor: pointer;
        color: var(--demo-fg-muted);
        text-align: center;
      }
      @media (prefers-reduced-motion: no-preference) {
        .fu-demo [data-part='dropzone'] {
          transition:
            border-color 0.15s,
            background-color 0.15s,
            color 0.15s;
        }
      }
      .fu-demo [data-part='dropzone']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .fu-demo [data-part='dropzone'][data-state='drag-over'] {
        border-style: solid;
        border-color: var(--demo-accent);
        background: var(--demo-accent-soft);
        color: var(--demo-accent-fg);
      }
      .fu-demo [data-part='dropzone'][data-state='disabled'] {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .fu-demo [data-part='dropzone'][data-state='readonly'] {
        cursor: default;
      }
      .fu-demo [data-part='dropzone'][data-state='invalid'] {
        border-color: var(--demo-danger);
      }
      .fu-demo [data-part='helper'] {
        display: block;
        margin-top: 6px;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .fu-demo [data-part='error'] {
        display: block;
        margin-top: 6px;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-danger-fg);
        font-weight: 500;
      }
      .fu-demo [data-part='file-list'] {
        display: flex;
        flex-direction: column;
        gap: 6px;
        list-style: none;
        margin: 12px 0 0;
        padding: 0;
      }
      .fu-demo [data-empty-tortilla-component-name='chip'] {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 8px 10px;
        border-radius: var(--demo-radius-lg);
        background: var(--demo-subtle);
        border: 1px solid var(--demo-line);
      }
      .fu-demo [data-part='file-name'] {
        flex: 1;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        font-weight: 500;
        color: var(--demo-fg);
      }
      .fu-demo [data-part='file-size'] {
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
        white-space: nowrap;
      }
      .fu-demo [data-part='close-button'] {
        display: grid;
        place-items: center;
        flex-shrink: 0;
        width: 24px;
        height: 24px;
        margin: 0;
        border: none;
        background: none;
        cursor: pointer;
        padding: 0;
        color: var(--demo-fg-muted);
        border-radius: var(--demo-radius-sm);
      }
      .fu-demo [data-part='close-button']:hover {
        color: var(--demo-danger-fg);
        background: var(--demo-danger-soft);
      }
      .fu-demo [data-part='close-button']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
    </style>
    ${renderFileUpload(args)}
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const zone = canvasElement.querySelector<HTMLElement>('[data-part="dropzone"]')!;
    expect(getComputedStyle(zone).borderStyle).toBe('dashed');
    expect(zone).toHaveAttribute('data-state', 'default');
  }),
};

// ── Upload progress ──────────────────────────────────────────────
// The component never uploads; the page does and reports back with setFileState(). This
// stand-in "uploads" each new file in steps and fails any file whose name contains "fail",
// so both the progress and the error path can be tried with any file on disk. Everything a
// sighted user sees is also announced: the drag in and out, the files added or refused, a
// file finishing or failing. The status line under the dropzone says how many are chosen.

const simulated = new WeakSet<File>();
const simulateUploads = (e: CustomEvent<File[]>) => {
  const host = e.target as HTMLElement & {
    setFileState: (
      f: File,
      s: string,
      d?: { message?: string; progress?: number },
    ) => Promise<void>;
  };
  for (const file of e.detail) {
    if (simulated.has(file)) continue;
    simulated.add(file);
    let progress = 0;
    host.setFileState(file, 'uploading', { progress });
    const tick = setInterval(() => {
      progress = Math.min(1, progress + 0.25);
      if (progress < 1) {
        host.setFileState(file, 'uploading', { progress });
        return;
      }
      clearInterval(tick);
      if (/fail/i.test(file.name)) {
        host.setFileState(file, 'error', { message: 'The server refused this file.' });
      } else {
        host.setFileState(file, 'done');
      }
    }, 600);
  }
};

export const TailwindUploadProgress: Story = {
  name: 'Tailwind — Upload progress',
  parameters: { tailwind: true },
  args: {
    label: 'Attachments',
    multiple: true,
    maxFiles: 4,
    maxSize: 10 * 1024 * 1024,
    showStatus: true,
    helperText: 'Up to 4 files, 10 MB each. Name a file "fail…" to see an error.',
    outerClass: 'block w-full max-w-[440px] font-sans text-sm',
    labelClass: 'mb-1.5 block font-medium text-fg',
    dropzoneClass:
      'flex w-full cursor-pointer flex-col items-center gap-1 rounded-lg border-2 border-dashed border-line-strong bg-surface px-6 py-8 text-fg-muted motion-safe:transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-[state=drag-over]:border-solid data-[state=drag-over]:border-accent data-[state=drag-over]:bg-accent-soft data-[state=drag-over]:text-accent-fg data-[state=disabled]:cursor-not-allowed data-[state=disabled]:opacity-50 data-[state=readonly]:cursor-default data-[state=invalid]:border-danger',
    helperClass: 'mt-1.5 block text-xs text-fg-subtle',
    errorClass: 'mt-1.5 block text-xs font-medium text-danger-fg',
    statusClass: 'mt-2 block text-xs font-medium text-fg-muted',
    fileListClass:
      'm-0 mt-3 flex list-none flex-col gap-1.5 p-0 [&>[data-state=error]_[data-empty-tortilla-component-name=chip]]:border-danger [&>[data-state=error]_[data-empty-tortilla-component-name=chip]]:bg-danger-soft [&>[data-state=done]_[data-empty-tortilla-component-name=chip]]:border-success [&>[data-state=error]_[data-part=file-status]]:bg-danger [&>[data-state=error]_[data-part=file-status]]:text-on-danger [&>[data-state=done]_[data-part=file-status]]:bg-success-soft [&>[data-state=done]_[data-part=file-status]]:text-success-fg',
    fileChipClass:
      'flex flex-wrap items-center gap-x-2.5 gap-y-0.5 rounded-lg border border-line bg-subtle px-3 py-2 [&_[data-part=file-name]]:min-w-0 [&_[data-part=file-name]]:flex-1 [&_[data-part=file-name]]:font-medium [&_[data-part=file-name]]:text-fg [&_[data-part=file-size]]:text-xs [&_[data-part=file-size]]:text-fg-muted [&_[data-part=file-progress]]:text-xs [&_[data-part=file-progress]]:tabular-nums [&_[data-part=file-progress]]:text-fg-muted [&_[data-part=file-message]]:order-last [&_[data-part=file-message]]:basis-full [&_[data-part=file-message]]:text-xs [&_[data-part=file-message]]:text-danger-fg ' +
      TW_CLOSE_BTN,
    fileStatusClass:
      'rounded-full bg-muted px-2 py-0.5 text-xs font-semibold uppercase tracking-wide text-fg',
  },
  render: (args) =>
    renderFileUpload(args, html`Drop files here or click to browse`, simulateUploads),
};

export const CSSUploadProgress: Story = {
  name: 'CSS — Upload progress',
  parameters: { tailwind: false },
  args: {
    label: 'Attachments',
    multiple: true,
    maxFiles: 4,
    maxSize: 10 * 1024 * 1024,
    showStatus: true,
    helperText: 'Up to 4 files, 10 MB each. Name a file "fail…" to see an error.',
    outerClass: 'fu-progress',
  },
  render: (args) => html`
    <style>
      .fu-progress {
        display: block;
        width: min(440px, 100%);
        font-family: ui-sans-serif, system-ui, sans-serif;
        font-size: 14px;
        line-height: 20px;
      }
      .fu-progress,
      .fu-progress *,
      .fu-progress *::before,
      .fu-progress *::after {
        box-sizing: border-box;
      }
      .fu-progress [data-empty-tortilla-component-name='label'] {
        display: block;
        margin-bottom: 6px;
        font-weight: 500;
        color: var(--demo-fg);
      }
      .fu-progress [data-part='dropzone'] {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 4px;
        width: 100%;
        margin: 0;
        padding: 32px 24px;
        border: 2px dashed var(--demo-line-strong);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        color: var(--demo-fg-muted);
        font: inherit;
        cursor: pointer;
      }
      @media (prefers-reduced-motion: no-preference) {
        .fu-progress [data-part='dropzone'] {
          transition:
            border-color 0.15s,
            background-color 0.15s,
            color 0.15s;
        }
      }
      .fu-progress [data-part='dropzone']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .fu-progress [data-part='dropzone'][data-state='drag-over'] {
        border-style: solid;
        border-color: var(--demo-accent);
        background: var(--demo-accent-soft);
        color: var(--demo-accent-fg);
      }
      .fu-progress [data-part='dropzone'][data-state='disabled'] {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .fu-progress [data-part='dropzone'][data-state='readonly'] {
        cursor: default;
      }
      .fu-progress [data-part='dropzone'][data-state='invalid'] {
        border-color: var(--demo-danger);
      }
      .fu-progress [data-part='error'] {
        display: block;
        margin-top: 6px;
        font-size: 12px;
        line-height: 16px;
        font-weight: 500;
        color: var(--demo-danger-fg);
      }
      .fu-progress [data-part='helper'] {
        display: block;
        margin-top: 6px;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .fu-progress [data-part='status'] {
        display: block;
        margin-top: 8px;
        font-size: 12px;
        line-height: 16px;
        font-weight: 500;
        color: var(--demo-fg-muted);
      }
      .fu-progress [data-part='file-list'] {
        display: flex;
        flex-direction: column;
        gap: 6px;
        list-style: none;
        margin: 12px 0 0;
        padding: 0;
      }
      .fu-progress [data-empty-tortilla-component-name='chip'] {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 2px 10px;
        padding: 8px 12px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-subtle);
      }
      .fu-progress [data-state='error'] [data-empty-tortilla-component-name='chip'] {
        border-color: var(--demo-danger);
        background: var(--demo-danger-soft);
      }
      .fu-progress [data-state='done'] [data-empty-tortilla-component-name='chip'] {
        border-color: var(--demo-success);
      }
      .fu-progress [data-part='file-name'] {
        flex: 1;
        min-width: 0;
        font-weight: 500;
        color: var(--demo-fg);
      }
      .fu-progress [data-part='file-size'],
      .fu-progress [data-part='file-progress'] {
        font-size: 12px;
        line-height: 16px;
        font-variant-numeric: tabular-nums;
        color: var(--demo-fg-muted);
      }
      .fu-progress [data-part='file-status'] {
        padding: 2px 8px;
        border-radius: 9999px;
        background: var(--demo-muted);
        color: var(--demo-fg);
        font-size: 12px;
        line-height: 16px;
        font-weight: 600;
        letter-spacing: 0.025em;
        text-transform: uppercase;
      }
      .fu-progress [data-state='error'] [data-part='file-status'] {
        background: var(--demo-danger);
        color: var(--demo-on-danger);
      }
      .fu-progress [data-state='done'] [data-part='file-status'] {
        background: var(--demo-success-soft);
        color: var(--demo-success-fg);
      }
      /* Last in the row, so the remove button stays on the file's first line. */
      .fu-progress [data-part='file-message'] {
        order: 9999;
        flex-basis: 100%;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-danger-fg);
      }
      .fu-progress [data-part='close-button'] {
        display: grid;
        place-items: center;
        flex-shrink: 0;
        width: 24px;
        height: 24px;
        margin: 0;
        padding: 0;
        border: 0;
        border-radius: var(--demo-radius-sm);
        background: none;
        color: var(--demo-fg-muted);
        cursor: pointer;
      }
      .fu-progress [data-part='close-button']:hover {
        color: var(--demo-danger-fg);
        background: var(--demo-danger-soft);
      }
      .fu-progress [data-part='close-button']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
    </style>
    ${renderFileUpload(args, html`Drop files here or click to browse`, simulateUploads)}
  `,
};

// ── Single file, compact ───────────────────────────────────────────────────
// The other selection model: one file, which replaces the last. A one-line dropzone fits a
// field in a longer form (a résumé in an application) where the large box of the multi-file
// stories would dominate; it still takes a drop. The "Choose file" pill is plain text inside
// the dropzone button, not a second button.

const SINGLE_ARGS = {
  label: 'Résumé',
  accept: 'application/pdf,.pdf',
  maxSize: 5 * 1024 * 1024,
  helperText: 'One PDF, up to 5 MB. A new file replaces the old one.',
};

export const TailwindSingleFile: Story = {
  name: 'Tailwind — Single file (compact)',
  parameters: { tailwind: true },
  args: {
    ...SINGLE_ARGS,
    outerClass: 'block w-full max-w-[420px] font-sans text-sm',
    labelClass: 'mb-1.5 block font-medium text-fg',
    dropzoneClass:
      'flex min-h-12 w-full cursor-pointer flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-dashed border-line-strong bg-surface px-2 py-2 text-start text-fg-muted hover:bg-subtle motion-safe:transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-[state=drag-over]:border-solid data-[state=drag-over]:border-accent data-[state=drag-over]:bg-accent-soft data-[state=drag-over]:text-accent-fg data-[state=disabled]:cursor-not-allowed data-[state=disabled]:opacity-50 data-[state=readonly]:cursor-default data-[state=invalid]:border-danger',
    helperClass: 'mt-1.5 block text-xs text-fg-subtle',
    errorClass: 'mt-1.5 block text-xs font-medium text-danger-fg',
    fileListClass: 'm-0 mt-2 list-none p-0',
    fileChipClass:
      'flex items-center gap-2.5 rounded-lg border border-line bg-subtle px-2.5 py-2 ' +
      '[&_[data-part=file-name]]:min-w-0 [&_[data-part=file-name]]:flex-1 [&_[data-part=file-name]]:truncate ' +
      '[&_[data-part=file-name]]:font-medium [&_[data-part=file-name]]:text-fg ' +
      '[&_[data-part=file-size]]:whitespace-nowrap [&_[data-part=file-size]]:text-xs [&_[data-part=file-size]]:text-fg-subtle ' +
      TW_CLOSE_BTN,
  },
  render: (args) =>
    renderFileUpload(
      args,
      html`<span
          class="inline-flex h-8 items-center rounded-md border border-line-strong bg-surface px-3 font-medium text-fg shadow-sm"
          >Choose file</span
        ><span>or drop a PDF here</span>`,
    ),
  play: inTestRunner(async ({ canvasElement }) => {
    const zone = canvasElement.querySelector<HTMLElement>('[data-part="dropzone"]')!;
    expect(zone).toHaveAttribute('data-state', 'default');
    expect(canvasElement.querySelector('input[type="file"]')).not.toHaveAttribute('multiple');
  }),
};

export const CSSSingleFile: Story = {
  name: 'CSS — Single file (compact)',
  parameters: { tailwind: false },
  args: { ...SINGLE_ARGS, outerClass: 'fu-single' },
  render: (args) => html`
    <style>
      .fu-single {
        display: block;
        width: min(420px, 100%);
        font-family: ui-sans-serif, system-ui, sans-serif;
        font-size: 14px;
        line-height: 20px;
      }
      .fu-single,
      .fu-single *,
      .fu-single *::before,
      .fu-single *::after {
        box-sizing: border-box;
      }
      .fu-single [data-empty-tortilla-component-name='label'] {
        display: block;
        margin-bottom: 6px;
        font-weight: 500;
        color: var(--demo-fg);
      }
      .fu-single [data-part='dropzone'] {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 4px 12px;
        width: 100%;
        min-height: 48px;
        margin: 0;
        padding: 8px;
        border: 1px dashed var(--demo-line-strong);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        color: var(--demo-fg-muted);
        font: inherit;
        text-align: start;
        cursor: pointer;
      }
      @media (prefers-reduced-motion: no-preference) {
        .fu-single [data-part='dropzone'] {
          transition:
            border-color 0.15s,
            background-color 0.15s,
            color 0.15s;
        }
      }
      .fu-single [data-part='dropzone']:hover {
        background: var(--demo-subtle);
      }
      .fu-single [data-part='dropzone']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .fu-single [data-part='dropzone'][data-state='drag-over'] {
        border-style: solid;
        border-color: var(--demo-accent);
        background: var(--demo-accent-soft);
        color: var(--demo-accent-fg);
      }
      .fu-single [data-part='dropzone'][data-state='disabled'] {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .fu-single [data-part='dropzone'][data-state='readonly'] {
        cursor: default;
      }
      .fu-single [data-part='dropzone'][data-state='invalid'] {
        border-color: var(--demo-danger);
      }
      /* The pill reads as a button but is text inside the one dropzone button. */
      .fu-single .fu-browse {
        display: inline-flex;
        align-items: center;
        height: 32px;
        padding: 0 12px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-sm);
        color: var(--demo-fg);
        font-weight: 500;
      }
      .fu-single [data-part='helper'] {
        display: block;
        margin-top: 6px;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .fu-single [data-part='error'] {
        display: block;
        margin-top: 6px;
        font-size: 12px;
        line-height: 16px;
        font-weight: 500;
        color: var(--demo-danger-fg);
      }
      .fu-single [data-part='file-list'] {
        list-style: none;
        margin: 8px 0 0;
        padding: 0;
      }
      .fu-single [data-empty-tortilla-component-name='chip'] {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 8px 10px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-subtle);
      }
      .fu-single [data-part='file-name'] {
        flex: 1;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        font-weight: 500;
        color: var(--demo-fg);
      }
      .fu-single [data-part='file-size'] {
        font-size: 12px;
        line-height: 16px;
        white-space: nowrap;
        color: var(--demo-fg-subtle);
      }
      .fu-single [data-part='close-button'] {
        display: grid;
        place-items: center;
        flex-shrink: 0;
        width: 24px;
        height: 24px;
        margin: 0;
        padding: 0;
        border: 0;
        border-radius: var(--demo-radius-sm);
        background: none;
        color: var(--demo-fg-muted);
        cursor: pointer;
      }
      .fu-single [data-part='close-button']:hover {
        color: var(--demo-danger-fg);
        background: var(--demo-danger-soft);
      }
      .fu-single [data-part='close-button']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
    </style>
    ${renderFileUpload(
      args,
      html`<span class="fu-browse">Choose file</span><span>or drop a PDF here</span>`,
    )}
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const zone = canvasElement.querySelector<HTMLElement>('[data-part="dropzone"]')!;
    expect(getComputedStyle(zone).borderStyle).toBe('dashed');
    expect(canvasElement.querySelector('input[type="file"]')).not.toHaveAttribute('multiple');
  }),
};

// ── Without a dropzone ─────────────────────────────────────────────────────
// `showDropzone={false}`: the component renders only the file list, and the host draws its
// own trigger — here a message composer's paperclip, which calls `openPicker()`. The composer
// is the `dropTarget`: a drop anywhere on it adds the files, and while files are dragged over
// it the component marks it `data-drag-over="true"`, which shows the "Drop to attach" overlay
// (crossing the text box, the chips and the toolbar inside never hides it). Both take the same
// accept / size / count checks and announcements as the dropzone. Two attachments are put in
// on first render so the chips are there to see; Send clears them.

type UploadHost = HTMLElement & {
  openPicker: () => Promise<void>;
  addFiles: (files: File[]) => Promise<void>;
  clearFiles: () => Promise<void>;
  componentOnReady?: () => Promise<unknown>;
};

const uploadIn = (el: Element) =>
  el.closest('[data-composer]')!.querySelector('empty-tortilla-file-upload') as UploadHost;

const seededComposers = new WeakSet<Element>();
/** Runs from a ref on the composer, which fires before its later children are rendered. */
const seedAttachments = async (composer?: Element) => {
  if (!composer || seededComposers.has(composer)) return;
  seededComposers.add(composer);
  await customElements.whenDefined('empty-tortilla-file-upload');
  await new Promise(requestAnimationFrame);
  const host = composer.querySelector('empty-tortilla-file-upload') as UploadHost | null;
  await host?.componentOnReady?.();
  await host?.addFiles([
    new File([new Uint8Array(248_000)], 'floor-plan.pdf', { type: 'application/pdf' }),
    new File([new Uint8Array(1_240_000)], 'kitchen-before-renovation.jpg', {
      type: 'image/jpeg',
    }),
  ]);
};

const composerHandlers = {
  attach: (e: Event) => void uploadIn(e.currentTarget as Element).openPicker(),
  send: (e: Event) => {
    const composer = (e.currentTarget as Element).closest('[data-composer]')!;
    composer.querySelector('textarea')!.value = '';
    void uploadIn(composer).clearFiles();
  },
};

const COMPOSER_ARGS = {
  label: 'Attachments',
  multiple: true,
  maxFiles: 3,
  maxSize: 10 * 1024 * 1024,
  showDropzone: false,
};

const PAPERCLIP = html`<svg
  viewBox="0 0 24 24"
  width="18"
  height="18"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
  aria-hidden="true"
>
  <path
    d="m21.4 11.1-9.2 9.2a6 6 0 0 1-8.5-8.5l9.2-9.2a4 4 0 0 1 5.7 5.7l-9.2 9.2a2 2 0 0 1-2.8-2.8l8.5-8.5"
  />
</svg>`;

/** Put on the composer: seeds its file list once, after the first render. */
const seedRef = ref((el) => void seedAttachments(el));

/**
 * A file dragged over the composer, crossing its children as a pointer does (the next
 * element's `dragenter` comes before the last one's `dragleave`), then out, then dropped.
 */
const composerPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  expect(canvasElement.querySelector('[data-part="dropzone"]')).toBeNull();
  await waitFor(() =>
    expect(canvasElement.querySelectorAll('[data-part="file-item"]')).toHaveLength(2),
  );
  const composer = canvasElement.querySelector<HTMLElement>('[data-composer]')!;
  const overlay = composer.querySelector<HTMLElement>('[data-drop-overlay]')!;
  const textbox = composer.querySelector('textarea')!;
  const chip = composer.querySelector('[data-part="file-item"]')!;
  const dt = new DataTransfer();
  dt.items.add(new File(['x'], 'notes.txt', { type: 'text/plain' }));
  const fire = (el: Element, type: string, relatedTarget: Element | null = null) =>
    el.dispatchEvent(
      new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer: dt, relatedTarget }),
    );

  expect(overlay).not.toBeVisible();
  fire(textbox, 'dragenter');
  fire(textbox, 'dragover');
  await waitFor(() => expect(composer).toHaveAttribute('data-drag-over', 'true'));
  await waitFor(() => expect(overlay).toBeVisible());
  fire(chip, 'dragenter', textbox);
  fire(textbox, 'dragleave', chip);
  expect(composer).toHaveAttribute('data-drag-over', 'true');
  fire(chip, 'dragleave', canvasElement.ownerDocument.body);
  await waitFor(() => expect(composer).not.toHaveAttribute('data-drag-over'));
  await waitFor(() => expect(overlay).not.toBeVisible());

  fire(textbox, 'dragenter');
  fire(textbox, 'dragover');
  fire(textbox, 'drop');
  await waitFor(() =>
    expect(canvasElement.querySelectorAll('[data-part="file-item"]')).toHaveLength(3),
  );
  expect(composer).not.toHaveAttribute('data-drag-over');
};

export const TailwindWithoutDropzone: Story = {
  name: 'Tailwind — Without a dropzone (composer)',
  parameters: { tailwind: true },
  args: {
    ...COMPOSER_ARGS,
    dropTarget: 'fu-composer-tailwind',
    outerClass: 'block',
    fileListClass: 'm-0 flex list-none flex-wrap gap-1.5 px-3 pb-2 pt-0',
    fileChipClass:
      'flex max-w-full items-center gap-1.5 rounded-md border border-line bg-subtle py-0.5 ps-2 pe-0.5 text-xs ' +
      '[&_[data-part=file-name]]:min-w-0 [&_[data-part=file-name]]:max-w-40 [&_[data-part=file-name]]:truncate ' +
      '[&_[data-part=file-name]]:font-medium [&_[data-part=file-name]]:text-fg ' +
      '[&_[data-part=file-size]]:whitespace-nowrap [&_[data-part=file-size]]:text-fg-subtle ' +
      TW_CLOSE_BTN_INSET,
  },
  render: (args) => html`
    <div
      id="fu-composer-tailwind"
      data-composer
      ${seedRef}
      class="group/composer relative w-full max-w-[480px] rounded-xl border border-line-strong bg-surface font-sans text-sm shadow-sm has-[textarea:focus-visible]:outline-2 has-[textarea:focus-visible]:outline-offset-2 has-[textarea:focus-visible]:outline-ring data-[drag-over=true]:border-accent"
    >
      <textarea
        aria-label="Reply"
        placeholder="Write a reply…"
        rows="3"
        class="block w-full resize-none border-0 bg-transparent px-3 pb-2 pt-3 text-sm text-fg outline-hidden placeholder:text-fg-subtle"
      ></textarea>
      ${renderFileUpload(args, html``)}
      <div class="flex items-center justify-between gap-2 border-t border-line px-2 py-2">
        <div class="flex items-center gap-2">
          <button
            type="button"
            aria-label="Attach files"
            class="grid size-8 cursor-pointer place-items-center rounded-md text-fg-muted hover:bg-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            @click=${composerHandlers.attach}
          >
            ${PAPERCLIP}
          </button>
          <span class="text-xs text-fg-subtle">Up to 3 files, 10 MB each</span>
        </div>
        <button
          type="button"
          class="cursor-pointer rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-on-accent hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          @click=${composerHandlers.send}
        >
          Send
        </button>
      </div>
      <div
        data-drop-overlay
        aria-hidden="true"
        class="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-1.5 rounded-[inherit] border-2 border-dashed border-accent bg-accent-soft/95 text-sm font-medium text-accent-fg opacity-0 motion-safe:transition-opacity group-data-[drag-over=true]/composer:opacity-100"
      >
        ${PAPERCLIP}
        <span>Drop to attach</span>
      </div>
    </div>
  `,
  play: inTestRunner(composerPlay),
};

export const CSSWithoutDropzone: Story = {
  name: 'CSS — Without a dropzone (composer)',
  parameters: { tailwind: false },
  args: { ...COMPOSER_ARGS, dropTarget: 'fu-composer-css', outerClass: 'fu-composer-files' },
  render: (args) => html`
    <style>
      .fu-composer,
      .fu-composer *,
      .fu-composer *::before,
      .fu-composer *::after {
        box-sizing: border-box;
      }
      .fu-composer {
        position: relative;
        width: 100%;
        max-width: 480px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius-xl);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-sm);
        font-family: ui-sans-serif, system-ui, sans-serif;
        font-size: 14px;
        line-height: 20px;
      }
      /* The ring belongs to the composer as a whole while the text is being typed. */
      .fu-composer:has(textarea:focus-visible) {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .fu-composer textarea {
        display: block;
        width: 100%;
        margin: 0;
        padding: 12px 12px 8px;
        border: 0;
        background: transparent;
        color: var(--demo-fg);
        font: inherit;
        resize: none;
        outline: 2px solid transparent;
      }
      .fu-composer textarea::placeholder {
        color: var(--demo-fg-subtle);
        opacity: 1;
      }
      .fu-composer .fu-composer-files {
        display: block;
      }
      .fu-composer [data-part='file-list'] {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        margin: 0;
        padding: 0 12px 8px;
        list-style: none;
      }
      .fu-composer [data-empty-tortilla-component-name='chip'] {
        display: flex;
        align-items: center;
        gap: 6px;
        max-width: 100%;
        padding-block: 2px;
        padding-inline: 8px 2px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius);
        background: var(--demo-subtle);
        font-size: 12px;
        line-height: 16px;
      }
      .fu-composer [data-part='file-name'] {
        min-width: 0;
        max-width: 10rem;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        font-weight: 500;
        color: var(--demo-fg);
      }
      .fu-composer [data-part='file-size'] {
        white-space: nowrap;
        color: var(--demo-fg-subtle);
      }
      .fu-composer [data-part='close-button'] {
        display: grid;
        place-items: center;
        flex-shrink: 0;
        width: 24px;
        height: 24px;
        margin: 0;
        padding: 0;
        border: 0;
        border-radius: var(--demo-radius-sm);
        background: none;
        color: var(--demo-fg-muted);
        cursor: pointer;
      }
      .fu-composer [data-part='close-button']:hover {
        color: var(--demo-danger-fg);
        background: var(--demo-danger-soft);
      }
      /* The button fills the compact chip's height: the ring goes inside it. */
      .fu-composer [data-part='close-button']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      .fu-composer .toolbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 8px;
        border-top: 1px solid var(--demo-line);
      }
      .fu-composer .toolbar-start {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .fu-composer .hint {
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .fu-composer button {
        margin: 0;
        font: inherit;
        cursor: pointer;
      }
      .fu-composer .attach {
        display: grid;
        place-items: center;
        width: 32px;
        height: 32px;
        padding: 0;
        border: 0;
        border-radius: var(--demo-radius);
        background: none;
        color: var(--demo-fg-muted);
      }
      .fu-composer .attach:hover {
        background: var(--demo-muted);
        color: var(--demo-fg);
      }
      .fu-composer .send {
        padding: 6px 12px;
        border: 0;
        border-radius: var(--demo-radius);
        background: var(--demo-accent);
        color: var(--demo-on-accent);
        font-size: 14px;
        font-weight: 500;
      }
      .fu-composer .send:hover {
        background: var(--demo-accent-hover);
      }
      .fu-composer button:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      /* The component marks the composer while files are dragged over it. */
      .fu-composer[data-drag-over='true'] {
        border-color: var(--demo-accent);
      }
      .fu-composer .drop-overlay {
        position: absolute;
        inset: 0;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 6px;
        border: 2px dashed var(--demo-accent);
        border-radius: inherit;
        background: color-mix(in oklab, var(--demo-accent-soft) 95%, transparent);
        color: var(--demo-accent-fg);
        font-weight: 500;
        opacity: 0;
        pointer-events: none;
      }
      .fu-composer[data-drag-over='true'] .drop-overlay {
        opacity: 1;
      }
      @media (prefers-reduced-motion: no-preference) {
        .fu-composer .drop-overlay {
          transition: opacity 0.15s cubic-bezier(0.4, 0, 0.2, 1);
        }
      }
    </style>
    <div id="fu-composer-css" data-composer ${seedRef} class="fu-composer">
      <textarea aria-label="Reply" placeholder="Write a reply…" rows="3"></textarea>
      ${renderFileUpload(args, html``)}
      <div class="toolbar">
        <div class="toolbar-start">
          <button
            type="button"
            class="attach"
            aria-label="Attach files"
            @click=${composerHandlers.attach}
          >
            ${PAPERCLIP}
          </button>
          <span class="hint">Up to 3 files, 10 MB each</span>
        </div>
        <button type="button" class="send" @click=${composerHandlers.send}>Send</button>
      </div>
      <div class="drop-overlay" data-drop-overlay aria-hidden="true">
        ${PAPERCLIP}
        <span>Drop to attach</span>
      </div>
    </div>
  `,
  play: inTestRunner(composerPlay),
};
