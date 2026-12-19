import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Form/Tag Input',
  component: 'empty-tortilla-tag-input',
  tags: ['autodocs'],
  args: {
    live: 'polite',
    errorLive: 'polite',
    addOnBlur: true,
    addOnPaste: true,
    addOnTab: true,
    allowDuplicates: false,
    duplicateTagText: '{tag} is already added',
    editable: false,
    invalidTagText: '{tag} is not valid',
    maxTagsText: 'Up to {max} tags',
    tagRemovedText: '{tag} removed',
    tagAddedText: '{tag} added',
    tagsSummaryText: '{"one":"{count} tag: {tags}","other":"{count} tags: {tags}"}',
    inputHintText: 'Arrow back from the start of the field to reach the tags',
    editTagLabel: '{label}: {tag}',
    tagHintText: 'Delete or Backspace removes the tag',
    tagsLabel: '{label} tags',
    editableTagHintText: 'Enter or F2 edits the tag; Delete or Backspace removes it',
    requiredMessage: 'Add at least one tag',
    delimiter: ',',
    disabled: false,
    invalid: false,
    label: 'Technologies',
    placeholder: 'Type and press Enter…',
    readonly: false,
    removeTagLabel: 'Remove {tag}',
    required: false,
    onEmptyTortillaTagInputChange: fn(),
    onEmptyTortillaTagInputSubmit: fn(),
    onEmptyTortillaTagInputAdd: fn(),
    onEmptyTortillaTagInputRemove: fn(),
    onEmptyTortillaTagInputReject: fn(),
    onEmptyTortillaTagInputEdit: fn(),
  },
  argTypes: {
    live: { control: 'select', options: ['polite', 'assertive', 'off'] },
    errorLive: { control: 'select', options: ['polite', 'assertive', 'off'] },
    label: { control: 'text' },
    helperText: { control: 'text' },
    errorText: { control: 'text' },
    placeholder: { control: 'text' },
    delimiter: { control: 'text' },
    maxTags: { control: 'number' },
    addOnTab: { control: 'boolean' },
    addOnBlur: { control: 'boolean' },
    addOnPaste: { control: 'boolean' },
    allowDuplicates: { control: 'boolean' },
    editable: { control: 'boolean' },
    validate: {
      control: false,
      description: 'Function prop — `(tag, tags) => boolean | string`; set it in code.',
    },
    tagRemovedText: { control: 'text' },
    tagAddedText: { control: 'text' },
    tagsSummaryText: { control: 'text' },
    inputHintText: { control: 'text' },
    ariaLabel: { control: 'text' },
    ariaLabelledby: { control: 'text' },
    duplicateTagText: { control: 'text' },
    invalidTagText: { control: 'text' },
    maxTagsText: { control: 'text' },
    editTagLabel: { control: 'text' },
    tagHintText: { control: 'text' },
    tagsLabel: { control: 'text' },
    editableTagHintText: { control: 'text' },
    requiredMessage: { control: 'text' },
    locale: { control: 'text' },
    tagEditInputClass: { control: 'text' },
    invalid: { control: 'boolean' },
    disabled: { control: 'boolean' },
    readonly: { control: 'boolean' },
    required: { control: 'boolean' },
    value: { control: 'object' },
    defaultValue: { control: 'object' },
    name: { control: 'text' },
    inputId: { control: 'text' },
    outerClass: { control: 'text' },
    labelClass: { control: 'text' },
    tagsWrapperClass: { control: 'text' },
    tagClass: { control: 'text' },
    tagRemoveClass: { control: 'text' },
    inputClass: { control: 'text' },
    helperClass: { control: 'text' },
    errorClass: { control: 'text' },
    removeTagLabel: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

/** Every prop bound through args so any story's Controls panel works. */
const renderTagInput = (args: Record<string, any>) => html`
  <empty-tortilla-tag-input
    .live=${args.live ?? 'polite'}
    .errorLive=${args.errorLive ?? 'polite'}
    .label=${args.label ?? 'Technologies'}
    .helperText=${args.helperText}
    .errorText=${args.errorText}
    .placeholder=${args.placeholder ?? 'Type and press Enter…'}
    .value=${args.value}
    .defaultValue=${args.defaultValue}
    .delimiter=${args.delimiter}
    .addOnTab=${args.addOnTab ?? true}
    .addOnBlur=${args.addOnBlur ?? true}
    .addOnPaste=${args.addOnPaste ?? true}
    ?allow-duplicates=${Boolean(args.allowDuplicates)}
    ?editable=${Boolean(args.editable)}
    .validate=${args.validate}
    .tagRemovedText=${args.tagRemovedText ?? '{tag} removed'}
    .tagAddedText=${args.tagAddedText ?? '{tag} added'}
    .tagsSummaryText=${args.tagsSummaryText}
    .inputHintText=${args.inputHintText}
    .ariaLabel=${args.ariaLabel ?? null}
    .ariaLabelledby=${args.ariaLabelledby}
    .duplicateTagText=${args.duplicateTagText ?? '{tag} is already added'}
    .invalidTagText=${args.invalidTagText ?? '{tag} is not valid'}
    .maxTagsText=${args.maxTagsText ?? 'Up to {max} tags'}
    .editTagLabel=${args.editTagLabel ?? '{label}: {tag}'}
    .tagHintText=${args.tagHintText ?? 'Delete or Backspace removes the tag'}
    .tagsLabel=${args.tagsLabel ?? '{label} tags'}
    .editableTagHintText=${args.editableTagHintText ??
    'Enter or F2 edits the tag; Delete or Backspace removes it'}
    .requiredMessage=${args.requiredMessage ?? 'Add at least one tag'}
    .locale=${args.locale}
    .tagEditInputClass=${args.tagEditInputClass}
    .maxTags=${args.maxTags}
    ?invalid=${Boolean(args.invalid)}
    ?disabled=${Boolean(args.disabled)}
    ?readonly=${Boolean(args.readonly)}
    ?required=${Boolean(args.required)}
    .name=${args.name}
    .inputId=${args.inputId}
    .outerClass=${args.outerClass}
    .labelClass=${args.labelClass}
    .tagsWrapperClass=${args.tagsWrapperClass}
    .tagClass=${args.tagClass}
    .tagRemoveClass=${args.tagRemoveClass}
    .inputClass=${args.inputClass}
    .helperClass=${args.helperClass}
    .errorClass=${args.errorClass}
    @emptyTortillaTagInputChange="${args.onEmptyTortillaTagInputChange}"
    @emptyTortillaTagInputSubmit="${args.onEmptyTortillaTagInputSubmit}"
    @emptyTortillaTagInputAdd="${args.onEmptyTortillaTagInputAdd}"
    @emptyTortillaTagInputRemove="${args.onEmptyTortillaTagInputRemove}"
    @emptyTortillaTagInputReject="${args.onEmptyTortillaTagInputReject}"
    @emptyTortillaTagInputEdit="${args.onEmptyTortillaTagInputEdit}"
    .removeTagLabel=${args.removeTagLabel ?? 'Remove {tag}'}
  ></empty-tortilla-tag-input>
`;

// ── Default (unstyled) ─────────────────────────────────────────────────────

export const Default: Story = {
  args: {
    label: 'Technologies',
    placeholder: 'Type and press Enter…',
    addOnTab: true,
    addOnBlur: true,
  },
  render: renderTagInput,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole('textbox');
    await userEvent.type(input, 'React');
    await userEvent.keyboard('{Enter}');
    await waitFor(() => {
      expect(canvas.getByText('React')).toBeInTheDocument();
    });
  }),
};

// ── With pre-populated tags ────────────────────────────────────────────────

/** Starts with three tags from `defaultValue`; add more or remove them as usual. */
export const WithTags: Story = {
  name: 'Pre-populated tags',
  args: {
    label: 'Favourite frameworks',
    placeholder: 'Add more…',
    defaultValue: ['React', 'Vue', 'Svelte'],
  },
  render: renderTagInput,
  play: inTestRunner(async ({ canvasElement }) => {
    await waitFor(() => {
      expect(canvasElement.querySelectorAll('[data-part="tag"]')).toHaveLength(3);
    });
  }),
};

// ── Max tags ───────────────────────────────────────────────────────────────

export const MaxTags: Story = {
  name: 'Max tags (3)',
  args: {
    label: 'Select up to 3 tags',
    placeholder: 'Add a tag…',
    maxTags: 3,
    helperText: 'You can add up to 3 tags.',
  },
  render: renderTagInput,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole('textbox');
    await userEvent.type(input, 'a');
    await userEvent.keyboard('{Enter}');
    await userEvent.type(input, 'b');
    await userEvent.keyboard('{Enter}');
    await userEvent.type(input, 'c');
    await userEvent.keyboard('{Enter}');
    await waitFor(() => {
      expect(canvasElement.querySelectorAll('[data-part="tag"]')).toHaveLength(3);
      // The input stays enabled at the limit (the field's Tab stop); the fourth is refused.
      expect(input).not.toBeDisabled();
    });
  }),
};

// ── Invalid ────────────────────────────────────────────────────────────────

export const InvalidState: Story = {
  name: 'Invalid',
  args: {
    label: 'Required tags',
    placeholder: 'Add a tag…',
    invalid: true,
    errorText: 'At least one tag is required.',
  },
  render: renderTagInput,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await waitFor(() => {
      expect(canvas.getByText('At least one tag is required.')).toBeInTheDocument();
    });
  }),
};

// ── Disabled ───────────────────────────────────────────────────────────────

export const Disabled: Story = {
  args: { label: 'Disabled field', placeholder: 'Cannot type here', disabled: true },
  render: renderTagInput,
};

/** Read-only, not disabled: the field stays focusable and its tags can be read, but none can be added or removed. */
export const Readonly: Story = {
  args: {
    label: 'Read-only field',
    placeholder: 'No tags yet',
    readonly: true,
    value: ['Design', 'Research'],
  },
  render: renderTagInput,
  play: inTestRunner(async ({ canvasElement }) => {
    const host = canvasElement.querySelector('empty-tortilla-tag-input')!;
    // Read-only is not disabled: the value is locked, the control is not switched off.
    expect(host).toHaveAttribute('readonly');
    expect(
      canvasElement.querySelectorAll('input[disabled], select[disabled], button[disabled]'),
    ).toHaveLength(0);
  }),
};

// ── Tailwind Styled ────────────────────────────────────────────────────────
// One look for the styled tag inputs: the text-control box (36px while it holds one row), its
// tags 24px chips 4px in from the edge, and the typing area padded so its text starts 12px in,
// where every text field's does. The box takes the ring while you type; a tag you walk into
// with ArrowLeft takes its own, inset so it never touches the next tag.

/** The field stack: label, box, helper and error, 6px apart. */
const TW_FIELD =
  '[&_[data-empty-tortilla-component-name=field]]:flex [&_[data-empty-tortilla-component-name=field]]:flex-col [&_[data-empty-tortilla-component-name=field]]:gap-1.5';
const TW_TAGS_WRAPPER =
  'flex min-h-9 cursor-text flex-wrap items-center gap-1 rounded-md border border-line-strong bg-surface p-1 has-[[data-part=input]:focus-visible]:outline-2 has-[[data-part=input]:focus-visible]:outline-offset-2 has-[[data-part=input]:focus-visible]:outline-ring data-[state=invalid]:border-danger data-[state=readonly]:bg-subtle data-[state=disabled]:cursor-not-allowed data-[state=disabled]:opacity-50';
/** A tag: the chip, its text and (when removable) the remove button. */
const TW_TAG =
  'inline-flex h-6 items-center gap-1 rounded-sm bg-accent-soft ps-2 pe-1 text-xs font-medium text-accent-fg has-[[data-part=tag-text]:focus-visible]:outline-2 has-[[data-part=tag-text]:focus-visible]:-outline-offset-2 has-[[data-part=tag-text]:focus-visible]:outline-ring [&_[data-part=tag-text]]:outline-hidden';
/** The typing area; each story sets its minimum width. */
const TW_INPUT =
  'h-6 flex-1 border-none bg-transparent px-2 text-sm text-fg outline-hidden placeholder:text-fg-subtle disabled:cursor-not-allowed';

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    label: 'Technologies',
    placeholder: 'Add a tag…',
    helperText: 'Press Enter, Tab, or , to add a tag',
    outerClass: `flex w-full max-w-md flex-col ${TW_FIELD}`,
    labelClass: 'text-sm font-medium text-fg',
    tagsWrapperClass: TW_TAGS_WRAPPER,
    tagClass: TW_TAG,
    // The glyph stays 16 px; the ::after grows the button's hit area to 24 px (WCAG 2.5.8).
    tagRemoveClass:
      'relative inline-flex size-4 cursor-pointer items-center justify-center rounded-sm text-[10px] leading-none after:absolute after:-inset-1 enabled:hover:bg-accent enabled:hover:text-on-accent motion-safe:transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed',
    inputClass: `${TW_INPUT} min-w-24`,
    helperClass: 'text-xs text-fg-subtle',
    errorClass: 'text-xs text-danger-fg',
  },
  render: renderTagInput,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole('textbox');
    await userEvent.type(input, 'React');
    await userEvent.keyboard('{Enter}');
    await userEvent.type(input, 'TypeScript');
    await userEvent.keyboard('{Enter}');
    await waitFor(() => {
      expect(canvasElement.querySelectorAll('[data-part="tag"]')).toHaveLength(2);
    });
  }),
};

/** The CSS Styled look, scoped under `scope` (an element whose direct child is the tag input). */
const tagInputCss = (scope: string) => `
      /* Direct child: each tag is an empty-tortilla-chip with a root of its own, so a
         descendant rule on the component root could reach into the pills. */
      ${scope}
        > empty-tortilla-tag-input
        > [data-empty-tortilla-component-name='tag-input'] {
        display: flex;
        flex-direction: column;
        inline-size: min(28rem, 100%);
      }
      /* The field stack: label, box, helper and error, 6px apart. */
      ${scope} [data-empty-tortilla-component-name='field'] {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      ${scope} [data-empty-tortilla-component-name='label'] {
        font-size: 14px;
        font-weight: 500;
        line-height: 20px;
        color: var(--demo-fg);
      }
      /* The text-control box (36px while it holds one row), its tags 4px in from the edge. */
      ${scope} [data-part='tags-wrapper'] {
        box-sizing: border-box;
        display: flex;
        flex-wrap: wrap;
        gap: 4px;
        align-items: center;
        min-height: 36px;
        padding: 4px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
        cursor: text;
      }
      /* The box takes the ring while you type; a tag you walk into takes its own. */
      ${scope} [data-part='tags-wrapper']:has([data-part='input']:focus-visible) {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      ${scope} [data-part='tags-wrapper'][data-state='invalid'] {
        border-color: var(--demo-danger);
      }
      ${scope} [data-part='tags-wrapper'][data-state='readonly'] {
        background: var(--demo-subtle);
      }
      ${scope} [data-part='tags-wrapper'][data-state='disabled'] {
        opacity: 0.5;
        cursor: not-allowed;
      }
      /* The tag is an empty-tortilla-chip: the host carries [data-part="tag"], the
         visible pill is the chip's own root one level in. */
      ${scope} [data-part='tag'] [data-empty-tortilla-component-name='chip'] {
        box-sizing: border-box;
        display: inline-flex;
        align-items: center;
        gap: 4px;
        height: 24px;
        padding-inline: 8px 4px;
        border-radius: var(--demo-radius-sm);
        background: var(--demo-accent-soft);
        color: var(--demo-accent-fg);
        font-size: 12px;
        font-weight: 500;
        line-height: 16px;
      }
      /* A tag walked into with ArrowLeft: an inset ring on the whole chip, so it never
         touches the next tag. */
      ${scope} [data-part='tag'] [data-empty-tortilla-component-name='chip']:has([data-part='tag-text']:focus-visible) {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      ${scope} [data-part='tag-text'] {
        outline: 2px solid transparent;
      }
      ${scope} [data-part='close-button'] {
        position: relative;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 16px;
        height: 16px;
        margin: 0;
        padding: 0;
        border: none;
        border-radius: var(--demo-radius-sm);
        background: transparent;
        color: inherit;
        font: inherit;
        font-size: 10px;
        line-height: 1;
        cursor: pointer;
      }
      /* The glyph stays 16 px; this grows the button's hit area to 24 px (WCAG 2.5.8). */
      ${scope} [data-part='close-button']::after {
        content: '';
        position: absolute;
        inset: -4px;
      }
      ${scope} [data-part='close-button']:enabled:hover {
        background: var(--demo-accent);
        color: var(--demo-on-accent);
      }
      ${scope} [data-part='close-button']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      ${scope} [data-part='close-button']:disabled {
        cursor: not-allowed;
      }
      /* The typing area: its text starts 12px in, where every text field's does. */
      ${scope} [data-part='input'] {
        box-sizing: border-box;
        flex: 1;
        min-width: 96px;
        height: 24px;
        margin: 0;
        padding: 0 8px;
        border: none;
        outline: 2px solid transparent;
        background: transparent;
        color: var(--demo-fg);
        font: inherit;
        font-size: 14px;
        line-height: 20px;
      }
      ${scope} [data-part='input']::placeholder {
        color: var(--demo-fg-subtle);
      }
      ${scope} [data-part='input']:disabled {
        cursor: not-allowed;
      }
      ${scope} [data-part='helper'],
      ${scope} [data-part='error'] {
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      ${scope} [data-part='error'] {
        color: var(--demo-danger-fg);
      }
      @media (prefers-reduced-motion: no-preference) {
        ${scope} [data-part='close-button'] {
          transition:
            background-color 0.15s,
            color 0.15s;
        }
      }
`;

// ── CSS Styled ─────────────────────────────────────────────────────────────

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  // The Tailwind twin's args.
  args: {
    label: 'Technologies',
    placeholder: 'Add a tag…',
    helperText: 'Press Enter, Tab, or , to add a tag',
  },
  render: (args) => html`
    <style>
      ${tagInputCss('.tag-input-demo')}
    </style>
    <div class="tag-input-demo">${renderTagInput(args)}</div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole('textbox');
    await userEvent.type(input, 'JavaScript');
    await userEvent.keyboard('{Enter}');
    await userEvent.type(input, 'Python');
    await userEvent.keyboard('{Enter}');
    await waitFor(() => {
      expect(canvasElement.querySelectorAll('[data-part="tag"]')).toHaveLength(2);
    });
  }),
};

// ── R13: recipients — paste to split, validation, editable tags ────────────

const isEmail = (tag: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(tag) || 'Enter an email address';

const recipientsArgs = {
  label: 'Recipients',
  placeholder: 'Paste or type addresses…',
  helperText:
    'Paste a comma- or line-separated list. ArrowLeft walks into the tags; Delete removes one; Enter edits it.',
  editable: true,
  delimiter: ',; ',
  defaultValue: ['ada@example.com', 'grace@example.com'],
  validate: isEmail,
};

const playRecipients = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const input = canvas.getByRole('textbox', { name: /Recipients/ });
  await userEvent.click(input);
  await userEvent.paste('alan@example.com, not-an-email');
  await waitFor(() => {
    expect(canvasElement.querySelectorAll('[data-part="tag"]')).toHaveLength(3);
    expect(input).toHaveValue('not-an-email');
  });
  await userEvent.clear(input);
  await userEvent.keyboard('{ArrowLeft}{Delete}');
  await waitFor(() => expect(canvasElement.querySelectorAll('[data-part="tag"]')).toHaveLength(2));
};

export const TailwindRecipients: Story = {
  name: 'Tailwind — Recipients (paste, validate, edit)',
  parameters: { tailwind: true },
  args: {
    ...recipientsArgs,
    outerClass: `flex w-full max-w-md flex-col ${TW_FIELD}`,
    labelClass: 'text-sm font-medium text-fg',
    tagsWrapperClass: TW_TAGS_WRAPPER,
    tagClass: TW_TAG,
    // The glyph stays 16 px; the ::after grows the button's hit area to 24 px (WCAG 2.5.8).
    tagRemoveClass:
      'relative inline-flex size-4 cursor-pointer items-center justify-center rounded-sm text-[10px] leading-none after:absolute after:-inset-1 enabled:hover:bg-accent enabled:hover:text-on-accent motion-safe:transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed',
    // A tag being edited keeps the tag's box (24px, 4px corners) with the accent edge, narrow
    // enough to leave the typing area on the same row; its ring is inset, so it never touches
    // the next tag.
    tagEditInputClass:
      'h-6 w-40 max-w-full rounded-sm border border-accent bg-surface px-2 text-xs font-medium text-fg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring',
    inputClass: `${TW_INPUT} min-w-32`,
    helperClass: 'text-xs text-fg-subtle',
    errorClass: 'text-xs text-danger-fg',
  },
  render: renderTagInput,
  play: inTestRunner(playRecipients),
};

/** On the CSS Styled stylesheet: a wider typing area and the edit input in the tag's shape. */
const RECIPIENTS_CSS = `
      .recipients-demo [data-part='input'] {
        min-width: 8rem;
      }
      /* A tag being edited keeps the tag's box (24px, 4px corners) with the accent edge; its
         ring is inset, so it never touches the next tag. */
      .recipients-demo [data-part='tag-edit-input'] {
        box-sizing: border-box;
        inline-size: 10rem;
        max-inline-size: 100%;
        height: 24px;
        margin: 0;
        padding: 0 8px;
        border: 1px solid var(--demo-accent);
        border-radius: var(--demo-radius-sm);
        background: var(--demo-surface);
        color: var(--demo-fg);
        font: inherit;
        font-size: 12px;
        font-weight: 500;
        line-height: 16px;
      }
      .recipients-demo [data-part='tag-edit-input']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
`;

export const CSSRecipients: Story = {
  name: 'CSS — Recipients (paste, validate, edit)',
  parameters: { tailwind: false },
  args: { ...recipientsArgs },
  render: (args) => html`
    <style>
      ${tagInputCss('.recipients-demo')}
      ${RECIPIENTS_CSS}
    </style>
    <div class="recipients-demo">${renderTagInput(args)}</div>
  `,
  play: inTestRunner(playRecipients),
};

// ── Read-only display (`readonly`) ─────────────────────────────────────────
// The tags shown, not edited: no remove buttons (the chips are not removable), the field on
// the `subtle` well, neutral chips. The input keeps its Tab stop and announces read-only, and
// ArrowLeft still walks into the tags, so each can be read.

const readonlyArgs = {
  label: 'Skills',
  placeholder: 'No skills yet',
  helperText: 'Managed by your team lead.',
  readonly: true,
  value: ['Design systems', 'Accessibility', 'TypeScript'],
};

const playReadonly = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  await waitFor(() => expect(canvasElement.querySelectorAll('[data-part="tag"]')).toHaveLength(3));
  expect(canvasElement.querySelectorAll('[data-part="close-button"]')).toHaveLength(0);
  const input = within(canvasElement).getByRole('textbox', { name: 'Skills' });
  expect(input).toHaveAttribute('readonly');
  expect(input).not.toBeDisabled();
};

/** On the CSS Styled stylesheet: the width, neutral chips, and an input that stays beside them. */
const READONLY_CSS = `
      /* Neutral chips with no remove button, so the same padding on both sides. */
      .tag-ro-demo [data-part='tag'] [data-empty-tortilla-component-name='chip'] {
        padding-inline: 8px;
        background: var(--demo-muted);
        color: var(--demo-fg);
      }
      .tag-ro-demo [data-part='input'] {
        min-width: 32px;
      }
`;

export const TailwindReadonly: Story = {
  name: 'Tailwind — Read-only',
  parameters: { tailwind: true },
  args: {
    ...TailwindStyled.args,
    ...readonlyArgs,
    // Nothing is typed here: a small minimum keeps the input beside the tags, not on a row of its own.
    inputClass:
      'h-6 min-w-8 flex-1 border-none bg-transparent px-2 text-sm text-fg outline-hidden placeholder:text-fg-subtle',
    // Neutral chips with no remove button, so the same padding on both sides.
    tagClass:
      'inline-flex h-6 items-center rounded-sm bg-muted px-2 text-xs font-medium text-fg has-[[data-part=tag-text]:focus-visible]:outline-2 has-[[data-part=tag-text]:focus-visible]:-outline-offset-2 has-[[data-part=tag-text]:focus-visible]:outline-ring [&_[data-part=tag-text]]:outline-hidden',
  },
  render: renderTagInput,
  play: inTestRunner(playReadonly),
};

export const CSSReadonly: Story = {
  name: 'CSS — Read-only',
  parameters: { tailwind: false },
  args: { ...readonlyArgs },
  render: (args) => html`
    <style>
      ${tagInputCss('.tag-ro-demo')}
      ${READONLY_CSS}
    </style>
    <div class="tag-ro-demo">${renderTagInput(args)}</div>
  `,
  play: inTestRunner(playReadonly),
};
