import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { unsafeHTML } from 'lit/directives/unsafe-html.js';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner, themeColor } from '../../../story-utils';

const meta: Meta = {
  title: 'Form/Rich Text',
  component: 'empty-tortilla-rich-text',
  tags: ['autodocs'],
  args: {
    live: 'polite',
    errorLive: 'polite',
    sanitize: true,
    allowSpaces: false,
    disabled: false,
    filterMode: 'contains',
    insertSpace: true,
    invalid: false,
    label: 'Description',
    manualFilter: false,
    name: 'body',
    placeholder: 'Write something…',
    readonly: false,
    required: false,
    requiredMessage: 'Fill in this field',
    searchDescription: true,
    statusTemplate: { one: '{count} result available', other: '{count} results available' },
    popupPlacement: 'bottom-start',
    toolbarLabel: 'Formatting',
    onEmptyTortillaRichTextInput: fn(),
    onEmptyTortillaRichTextChange: fn(),
    onEmptyTortillaRichTextSearch: fn(),
    onEmptyTortillaRichTextMention: fn(),
    onEmptyTortillaRichTextMentionClick: fn(),
    onEmptyTortillaRichTextFocus: fn(),
    onEmptyTortillaRichTextBlur: fn(),
  },
  argTypes: {
    live: { control: 'select', options: ['polite', 'assertive', 'off'] },
    errorLive: { control: 'select', options: ['polite', 'assertive', 'off'] },
    locale: { control: 'text' },
    ariaLabel: { control: 'text' },
    sanitize: { control: 'boolean' },
    sanitizeOptions: { control: 'object' },
    value: { control: 'text' },
    defaultValue: { control: 'text' },
    ariaLabelledby: { control: 'text' },
    name: { control: 'text' },
    label: { control: 'text' },
    helperText: { control: 'text' },
    errorText: { control: 'text' },
    placeholder: { control: 'text' },
    toolbarLabel: { control: 'text' },
    disabled: { control: 'boolean' },
    readonly: { control: 'boolean' },
    required: { control: 'boolean' },
    requiredMessage: { control: 'text' },
    invalid: { control: 'boolean' },
    ariaDescribedby: { control: 'text' },
    editorId: { control: 'text' },
    triggers: { control: 'object' },
    options: { control: false, description: 'MentionOption[] — set via a story fixture' },
    filterMode: {
      control: 'inline-radio',
      options: ['contains', 'startsWith', 'fuzzy', 'wordStartsWith'],
    },
    searchDescription: { control: 'boolean' },
    allowSpaces: { control: 'boolean' },
    maxResults: { control: 'number' },
    insertSpace: { control: 'boolean' },
    manualFilter: { control: 'boolean' },
    emptyText: { control: 'text' },
    statusTemplate: { control: 'object' },
    popupPlacement: { control: 'inline-radio', options: ['bottom-start', 'top-start'] },
    outerClass: { control: 'text' },
    labelClass: { control: 'text' },
    toolbarClass: { control: 'text' },
    editorClass: { control: 'text' },
    placeholderClass: { control: 'text' },
    mentionClass: { control: 'text' },
    listboxClass: { control: 'text' },
    optionClass: { control: 'text' },
    emptyClass: { control: 'text' },
    helperClass: { control: 'text' },
    errorClass: { control: 'text' },
  },
};
export default meta;
type Story = StoryObj;

/** Who can be mentioned: the same shape as `empty-tortilla-mention`'s options. */
const PEOPLE = [
  { value: 'ada', label: 'Ada Lovelace', description: 'Maths' },
  { value: 'alan', label: 'Alan Turing', description: 'Logic' },
  { value: 'grace', label: 'Grace Hopper', description: 'COBOL' },
  { value: 'linus', label: 'Linus Torvalds', description: 'Kernels' },
];

/**
 * The toolbar is whatever you slot in: each control names a command, the component runs it.
 * The component cannot name a slotted control, so each one carries its own name: a glyph alone
 * ("B", "• List") is what a screen reader would say otherwise.
 */
const TOOLBAR = (cls = '') => html`
  <button slot="toolbar" data-command="bold" aria-label="Bold" class=${cls}>
    <strong>B</strong>
  </button>
  <button slot="toolbar" data-command="italic" aria-label="Italic" class=${cls}><em>I</em></button>
  <button slot="toolbar" data-command="underline" aria-label="Underline" class=${cls}>
    <u>U</u>
  </button>
  <button slot="toolbar" data-command="insertUnorderedList" aria-label="Bulleted list" class=${cls}>
    • List
  </button>
  <button
    slot="toolbar"
    data-command="formatBlock"
    data-value="h2"
    aria-label="Heading 2"
    class=${cls}
  >
    H2
  </button>
`;

/**
 * What gets saved, twice: the value is HTML — its source in a composed `code-block`, and the
 * same markup rendered beside it, both kept in step on `emptyTortillaRichTextInput`. A consumer would
 * post the source; the rendered pane is what a reader of the saved page sees. Both start from
 * the editor's own seeded `value`, so the three agree before the first keystroke.
 */
const SAVED_VALUE =
  '<p>Edit this text and format it with the toolbar: the HTML it saves is shown below.</p>';
const savedValue = (
  value: string,
  cls: { outer?: string; panel?: string; heading?: string; pre?: string; rendered?: string } = {},
) => html`
  <div class=${cls.outer ?? ''} data-saved>
    <div class=${cls.panel ?? ''}>
      <div class=${cls.heading ?? ''}>What gets saved</div>
      <empty-tortilla-code-block
        language="html"
        label="Saved value"
        wrap
        .code=${value}
        pre-class=${cls.pre ?? ''}
      ></empty-tortilla-code-block>
    </div>
    <div class=${cls.panel ?? ''}>
      <div class=${cls.heading ?? ''}>Rendered</div>
      <div class=${cls.rendered ?? ''} data-rendered>${unsafeHTML(value)}</div>
    </div>
  </div>
`;
const syncSaved = (e: CustomEvent<string>) => {
  const scope = (e.currentTarget as HTMLElement).closest('[data-rt]');
  const block = scope?.querySelector('empty-tortilla-code-block') as
    | (HTMLElement & { code: string })
    | null;
  if (block) block.code = e.detail;
  const rendered = scope?.querySelector<HTMLElement>('[data-rendered]');
  if (rendered) rendered.innerHTML = e.detail;
};

/** Every prop bound through args so any story's Controls panel works. */
const render = (args: Record<string, any>, toolbar: unknown = TOOLBAR()) => html`
  <empty-tortilla-rich-text
    .live=${args.live ?? 'polite'}
    .errorLive=${args.errorLive ?? 'polite'}
    .value=${args.value}
    .defaultValue=${args.defaultValue}
    .name=${args.name ?? 'body'}
    .label=${args.label ?? 'Description'}
    .ariaLabel=${args.ariaLabel ?? null}
    .ariaLabelledby=${args.ariaLabelledby}
    .helperText=${args.helperText}
    .errorText=${args.errorText}
    .requiredMessage=${args.requiredMessage ?? 'Fill in this field'}
    .placeholder=${args.placeholder ?? 'Write something…'}
    .toolbarLabel=${args.toolbarLabel ?? 'Formatting'}
    ?disabled=${Boolean(args.disabled)}
    ?readonly=${Boolean(args.readonly)}
    ?required=${Boolean(args.required)}
    ?invalid=${Boolean(args.invalid)}
    .ariaDescribedby=${args.ariaDescribedby}
    .editorId=${args.editorId}
    .sanitize=${args.sanitize ?? true}
    .sanitizeOptions=${args.sanitizeOptions}
    .triggers=${args.triggers ?? ['@']}
    .options=${args.options ?? []}
    .filterMode=${args.filterMode ?? 'contains'}
    .searchDescription=${args.searchDescription ?? true}
    .allowSpaces=${Boolean(args.allowSpaces)}
    .maxResults=${args.maxResults}
    .insertSpace=${args.insertSpace ?? true}
    .manualFilter=${Boolean(args.manualFilter)}
    .emptyText=${args.emptyText}
    .locale=${args.locale}
    .statusTemplate=${args.statusTemplate ?? {
      one: '{count} result available',
      other: '{count} results available',
    }}
    .popupPlacement=${args.popupPlacement ?? 'bottom-start'}
    .outerClass=${args.outerClass}
    .labelClass=${args.labelClass}
    .toolbarClass=${args.toolbarClass}
    .editorClass=${args.editorClass}
    .placeholderClass=${args.placeholderClass}
    .mentionClass=${args.mentionClass}
    .listboxClass=${args.listboxClass}
    .optionClass=${args.optionClass}
    .emptyClass=${args.emptyClass}
    .helperClass=${args.helperClass}
    .errorClass=${args.errorClass}
    @emptyTortillaRichTextInput=${(e: CustomEvent<string>) => {
      syncSaved(e);
      args.onEmptyTortillaRichTextInput(e);
    }}
    @emptyTortillaRichTextChange=${args.onEmptyTortillaRichTextChange}
    @emptyTortillaRichTextSearch=${args.onEmptyTortillaRichTextSearch}
    @emptyTortillaRichTextMention=${args.onEmptyTortillaRichTextMention}
    @emptyTortillaRichTextMentionClick=${args.onEmptyTortillaRichTextMentionClick}
    @emptyTortillaRichTextFocus=${args.onEmptyTortillaRichTextFocus}
    @emptyTortillaRichTextBlur=${args.onEmptyTortillaRichTextBlur}
  >
    ${toolbar}
  </empty-tortilla-rich-text>
`;

// ── Unstyled ───────────────────────────────────────────────────────────────
// A label, the slotted toolbar (a real toolbar: one Tab stop, arrow keys), a contenteditable
// textbox and its placeholder. The value is the HTML the browser produces.

export const Default: Story = {
  render: (args) => render(args),
  play: inTestRunner(async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const editor = canvas.getByRole('textbox', { name: 'Description' });
    expect(canvas.getByRole('toolbar', { name: 'Formatting' })).toBeInTheDocument();
    expect(canvasElement.querySelector('[data-part="placeholder"]')).toBeVisible();
    await userEvent.click(editor);
    await userEvent.keyboard('Hello');
    await waitFor(() => expect(args.onEmptyTortillaRichTextInput).toHaveBeenCalled());
    expect(canvasElement.querySelector('[data-part="placeholder"]')).not.toBeVisible();
    // Select the word and make it bold: the value is now markup, and the button reports it.
    // (A real user would drag or Shift+Home; userEvent cannot move a contenteditable
    // selection, so the range is set directly.)
    window.getSelection()!.selectAllChildren(editor);
    await userEvent.click(canvas.getByRole('button', { name: 'Bold' }));
    await waitFor(() => expect(editor.innerHTML).toMatch(/<(b|strong)>Hello<\/(b|strong)>/));
    await waitFor(() =>
      expect(canvas.getByRole('button', { name: 'Bold' })).toHaveAttribute('aria-pressed', 'true'),
    );
  }),
};

export const WithValue: Story = {
  name: 'With a value',
  args: {
    value: '<p>An <strong>existing</strong> description with a <a href="#">link</a>.</p>',
    helperText: 'Select text and use the toolbar to format it',
  },
  render: (args) => render(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const editor = within(canvasElement).getByRole('textbox');
    expect(editor.querySelector('strong')).toHaveTextContent('existing');
    expect(canvasElement.querySelector('[data-part="placeholder"]')).not.toBeVisible();
  }),
};

export const Readonly: Story = {
  args: { readonly: true, value: '<p>You can read this, not edit it.</p>' },
  render: (args) => render(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const editor = within(canvasElement).getByRole('textbox');
    expect(editor).toHaveAttribute('aria-readonly', 'true');
    expect(editor).toHaveAttribute('contenteditable', 'false');
  }),
};

export const Disabled: Story = {
  args: { disabled: true, value: '<p>Nothing to do here.</p>' },
  render: (args) => render(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('textbox')).toHaveAttribute('aria-disabled', 'true');
    expect(canvas.getByRole('button', { name: 'Bold' })).toBeDisabled();
  }),
};

export const Invalid: Story = {
  args: { invalid: true, required: true, errorText: 'A description is required' },
  render: (args) => render(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('textbox')).toHaveAttribute('aria-invalid', 'true');
    expect(canvas.getByRole('alert')).toHaveTextContent('A description is required');
  }),
};

/**
 * `options` switch mentions on: `@` at a word boundary opens the list at the caret, the arrow
 * keys move, Enter or Tab insert a chip (`[data-part="mention"]`, non-editable, followed by a
 * space), Escape closes. The chip is part of the saved HTML; `emptyTortillaRichTextMention` reports
 * each one. Click a chip and it is selected — type to replace it, or press Backspace — and
 * `emptyTortillaRichTextMentionClick` fires with its value. Type `@a` in the editor to try it.
 */
export const Mentions: Story = {
  args: { options: PEOPLE, emptyText: 'No one matches', placeholder: 'Type @ to mention…' },
  render: (args) => render(args),
  play: inTestRunner(async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const editor = canvas.getByRole('textbox', { name: 'Description' });
    await userEvent.click(editor);
    await userEvent.keyboard('Ping @a');
    await waitFor(() => expect(canvas.getByRole('listbox')).toBeVisible());
    const options = canvas.getAllByRole('option');
    // Everyone with an "a" in their name, best match first.
    expect(options).toHaveLength(4);
    expect(editor).toHaveAttribute('aria-activedescendant', options[0]!.id);
    expect(args.onEmptyTortillaRichTextSearch).toHaveBeenLastCalledWith(
      expect.objectContaining({ detail: { trigger: '@', query: 'a' } }),
    );
    await userEvent.keyboard('{ArrowDown}{Enter}');
    await waitFor(() =>
      expect(canvasElement.querySelector('[data-part="listbox"]')).not.toBeVisible(),
    );
    const chip = editor.querySelector('[data-part="mention"]')!;
    expect(chip).toHaveTextContent('@Alan Turing');
    expect(chip).toHaveAttribute('data-value', 'alan');
    expect(chip).toHaveAttribute('contenteditable', 'false');
    expect(args.onEmptyTortillaRichTextMention).toHaveBeenCalledTimes(1);
    expect(args.onEmptyTortillaRichTextMention.mock.calls[0][0].detail.option.value).toBe('alan');
    // The caret went on after the chip: the next word is plain text.
    await userEvent.keyboard('thanks');
    await waitFor(() => expect(editor.textContent).toMatch(/Ping @Alan Turing\u00A0thanks/));
    expect(chip.textContent).toBe('@Alan Turing');
    // A click on the chip selects it, reports it and opens the list for everyone; the choice
    // replaces the chip whole.
    await userEvent.click(chip);
    await waitFor(() => expect(args.onEmptyTortillaRichTextMentionClick).toHaveBeenCalledTimes(1));
    expect(args.onEmptyTortillaRichTextMentionClick.mock.calls[0][0].detail).toMatchObject({
      trigger: '@',
      value: 'alan',
      label: '@Alan Turing',
    });
    expect(window.getSelection()!.toString()).toBe('@Alan Turing');
    await waitFor(() => expect(canvas.getAllByRole('option')).toHaveLength(PEOPLE.length));
    await userEvent.keyboard('{ArrowDown}{ArrowDown}{Enter}');
    await waitFor(() =>
      expect(editor.querySelector('[data-part="mention"]')).toHaveAttribute('data-value', 'grace'),
    );
    expect(editor.querySelectorAll('[data-part="mention"]')).toHaveLength(1);
    expect(editor.textContent).toMatch(/Ping @Grace Hopper\u00A0thanks/);
  }),
};

/**
 * A mention already in the text is changed the way one is in `empty-tortilla-mention`: click
 * the chip and the list opens with everyone — a choice replaces the chip, typing replaces its
 * name (the `@` stays) and narrows the list, Escape leaves it alone.
 */
export const ChangeMention: Story = {
  name: 'Changing a mention',
  args: {
    options: PEOPLE,
    value:
      '<p>Ping <span data-part="mention" data-trigger="@" data-value="grace" contenteditable="false">@Grace Hopper</span>&nbsp;thanks</p>',
  },
  render: (args) => render(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const editor = canvas.getByRole('textbox', { name: 'Description' });
    const chip = () => editor.querySelector('[data-part="mention"]');
    await userEvent.click(chip()!);
    await waitFor(() => expect(canvas.getAllByRole('option')).toHaveLength(PEOPLE.length));
    expect(window.getSelection()!.toString()).toBe('@Grace Hopper');
    // A choice replaces the chip whole; the space after it is kept, not doubled.
    await userEvent.click(canvas.getByRole('option', { name: /Alan/ }));
    await waitFor(() => expect(chip()).toHaveAttribute('data-value', 'alan'));
    expect(editor.querySelectorAll('[data-part="mention"]')).toHaveLength(1);
    expect(editor.textContent).toMatch(/^Ping @Alan Turing\u00A0thanks$/);
    // Typing over the opened chip keeps its trigger and narrows the list.
    await userEvent.click(chip()!);
    await waitFor(() => expect(canvas.getAllByRole('option')).toHaveLength(PEOPLE.length));
    await userEvent.keyboard('gr');
    await waitFor(() => expect(canvas.getAllByRole('option')).toHaveLength(1));
    expect(chip()).toBeNull();
    expect(editor.textContent).toMatch(/^Ping @gr\u00A0thanks$/);
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(chip()).toHaveAttribute('data-value', 'grace'));
    expect(editor.textContent).toMatch(/^Ping @Grace Hopper\u00A0thanks$/);
  }),
};

/**
 * `insertHtml()` is the door for everything a fixed toolbar command cannot say: an emoji from
 * a picker, a link from a dialog, an image once uploaded. Here two emoji buttons and a Link
 * button sit in the toolbar and call it on the editor: click into the text, then press one.
 */
export const InsertHtml: Story = {
  name: 'Insert HTML (emoji, links)',
  render: (args) => {
    const insert = (e: Event, html: string) => {
      e.preventDefault();
      const editor = (e.currentTarget as HTMLElement).closest('empty-tortilla-rich-text') as
        | (HTMLElement & { insertHtml: (html: string) => Promise<void> })
        | null;
      void editor?.insertHtml(html);
    };
    return render(
      args,
      html`
        ${TOOLBAR()}
        <button
          slot="toolbar"
          @mousedown=${(e: Event) => e.preventDefault()}
          @click=${(e: Event) => insert(e, '🎉')}
          aria-label="Insert party popper"
        >
          🎉
        </button>
        <button
          slot="toolbar"
          @mousedown=${(e: Event) => e.preventDefault()}
          @click=${(e: Event) => insert(e, '👍')}
          aria-label="Insert thumbs up"
        >
          👍
        </button>
        <button
          slot="toolbar"
          @mousedown=${(e: Event) => e.preventDefault()}
          @click=${(e: Event) => insert(e, '<a href="#docs">a link</a>')}
          aria-label="Insert link"
        >
          Link
        </button>
      `,
    );
  },
  play: inTestRunner(async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const editor = canvas.getByRole('textbox', { name: 'Description' });
    await userEvent.click(editor);
    await userEvent.keyboard('Done');
    await userEvent.click(canvas.getByRole('button', { name: 'Insert party popper' }));
    await waitFor(() => expect(editor.textContent).toContain('Done🎉'));
    await userEvent.click(canvas.getByRole('button', { name: 'Insert link' }));
    await waitFor(() => expect(editor.querySelector('a')).toHaveAttribute('href', '#docs'));
    expect(args.onEmptyTortillaRichTextInput).toHaveBeenCalled();
  }),
};

// ── Styled: Tailwind / CSS pair ────────────────────────────────────────────
// The same design twice: a bordered card whose top strip is the toolbar, quiet buttons that
// turn inverse when pressed (the pressed state is a strong change of fill, not a hue), a padded
// editor with a subtle placeholder and the focus outline — and mentions: an accent chip in the
// text, a floating list with the active row on the muted fill.

/** Compact (32px) toolbar buttons; the focus outline is inset, so it stays inside the strip. */
const TW_TOOL =
  'inline-flex h-8 min-w-8 cursor-pointer items-center justify-center rounded-md px-2 text-sm text-fg hover:bg-muted aria-pressed:bg-fg aria-pressed:text-canvas focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50';
/** The composed field is the stack: label, editor, helper and error, 6px apart. */
const TW_FIELD_STACK =
  '[&_[data-empty-tortilla-component-name=field]]:flex [&_[data-empty-tortilla-component-name=field]]:flex-col [&_[data-empty-tortilla-component-name=field]]:gap-1.5';
/** One outline round the toolbar and the editor, the one box they make, when the editor has focus. */
const TW_CARD_FOCUS =
  '[&_[data-part=control]]:rounded-lg [&_[data-part=control]:has([data-part=editor]:focus-visible)]:outline-2 [&_[data-part=control]:has([data-part=editor]:focus-visible)]:outline-offset-2 [&_[data-part=control]:has([data-part=editor]:focus-visible)]:outline-ring';

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    value: SAVED_VALUE,
    helperText: 'Select text and use the toolbar to format it, or type @ to mention someone',
    options: PEOPLE,
    emptyText: 'No one matches',
    outerClass: `relative ${TW_FIELD_STACK} ${TW_CARD_FOCUS}`,
    labelClass: 'block text-sm font-medium text-fg',
    toolbarClass:
      'flex flex-wrap gap-1 rounded-t-lg border border-b-0 border-line-strong bg-subtle p-1',
    editorClass:
      'min-h-32 rounded-b-lg border border-line-strong bg-surface px-3 py-2 text-sm text-fg outline-hidden aria-invalid:border-danger aria-readonly:bg-subtle aria-disabled:cursor-not-allowed aria-disabled:opacity-50 [&_a]:text-accent-fg [&_a]:underline [&_h2]:text-lg [&_h2]:font-semibold [&_ul]:list-disc [&_ul]:ps-5',
    // The placeholder overlays the empty editor: pulled up by the editor's min-height, so it
    // sits at the top of the editor, below the toolbar, as in the CSS twin.
    placeholderClass: 'pointer-events-none absolute -mt-32 px-3 py-2 text-sm text-fg-subtle',
    mentionClass: 'rounded-sm bg-accent-soft px-1 font-medium text-accent-fg',
    listboxClass:
      'z-10 m-0 max-h-56 w-64 max-w-[calc(100vw-2rem)] list-none overflow-auto rounded-lg border border-line bg-surface p-1 text-sm shadow-md',
    optionClass:
      'flex min-h-8 cursor-pointer items-baseline gap-2 rounded-md px-2.5 py-1.5 text-fg data-[state=active]:bg-muted data-[state=disabled]:cursor-not-allowed data-[state=disabled]:text-fg-disabled [&_[data-part=option-description]]:text-xs [&_[data-part=option-description]]:text-fg-subtle',
    emptyClass: 'px-2.5 py-1.5 text-sm text-fg-subtle',
    helperClass: 'block text-xs text-fg-subtle',
    errorClass: 'block text-xs text-danger-fg',
  },
  render: (args) => html`
    <div class="rt-tw w-full max-w-[32rem]" data-rt>
      ${render(args, TOOLBAR(TW_TOOL))}
      ${savedValue(args.value ?? '', {
        outer: 'mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2',
        panel: 'min-w-0 overflow-hidden rounded-lg border border-line bg-subtle',
        heading:
          'border-b border-line px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-fg-subtle',
        pre: 'm-0 whitespace-pre-wrap break-all px-3 py-2 font-mono text-xs text-fg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring',
        rendered:
          'px-3 py-2 text-sm text-fg [&_a]:text-accent-fg [&_a]:underline [&_h2]:text-lg [&_h2]:font-semibold [&_ul]:list-disc [&_ul]:ps-5 [&_p]:my-1',
      })}
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvasElement.querySelector('[data-part="editor"]')!.className).toContain(
      'rounded-b-lg',
    );
    const block = canvasElement.querySelector('empty-tortilla-code-block')!;
    const rendered = canvasElement.querySelector('[data-rendered]')!;
    expect(block).toHaveTextContent('Edit this text');
    expect(rendered.querySelector('p')).toHaveTextContent('Edit this text');
    expect(canvas.getByRole('textbox')).toHaveTextContent('Edit this text');
    await userEvent.click(canvas.getByRole('textbox'));
    await userEvent.keyboard('Hi @gr');
    await waitFor(() => expect(canvas.getByRole('listbox')).toBeVisible());
    await waitFor(() =>
      expect(canvas.getByRole('option', { name: /Grace/ })).toHaveAttribute('data-state', 'active'),
    );
    expect(canvas.getByRole('option', { name: /Grace/ }).className).toContain('rounded-md');
    await userEvent.keyboard('{Enter}');
    await waitFor(() =>
      expect(canvasElement.querySelector('[data-part="mention"]')!.className).toContain(
        'bg-accent-soft',
      ),
    );
    await waitFor(() => expect(block).toHaveTextContent(/data-part="mention"/));
    await waitFor(() => expect(rendered).toHaveTextContent(/Hi @Grace Hopper/));
  }),
};

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  // No Tailwind at all: these rules are the whole design, ready to paste into your own
  // stylesheet.
  parameters: { tailwind: false },
  args: {
    value: SAVED_VALUE,
    outerClass: 'rt-demo',
    helperText: 'Select text and use the toolbar to format it, or type @ to mention someone',
    options: PEOPLE,
    emptyText: 'No one matches',
  },
  render: (args) => html`
    <style>
      .rt-demo {
        position: relative;
      }
      /* The composed field is the stack: label, editor, helper and error, 6px apart. */
      .rt-demo [data-empty-tortilla-component-name='field'] {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .rt-demo [data-empty-tortilla-component-name='label'] {
        display: block;
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        color: var(--demo-fg);
      }
      .rt-demo [data-part='toolbar'] [role='toolbar'] {
        display: flex;
        flex-wrap: wrap;
        gap: 4px;
        padding: 4px;
        border: 1px solid var(--demo-line-strong);
        border-block-end: 0;
        border-start-start-radius: var(--demo-radius-lg);
        border-start-end-radius: var(--demo-radius-lg);
        background: var(--demo-subtle);
      }
      /* Compact (32px) toolbar buttons; the focus outline is inset, so it stays inside the strip. */
      .rt-demo [data-part='toolbar'] button {
        box-sizing: border-box;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: 32px;
        height: 32px;
        margin: 0;
        padding: 0 8px;
        border: 0;
        border-radius: var(--demo-radius);
        background: transparent;
        color: var(--demo-fg);
        font: inherit;
        font-size: 14px;
        line-height: 20px;
        cursor: pointer;
      }
      .rt-demo [data-part='toolbar'] button:hover {
        background: var(--demo-muted);
      }
      /* Pressed is the inverse surface: a strong change of fill, not a hue. */
      .rt-demo [data-part='toolbar'] button[aria-pressed='true'] {
        background: var(--demo-fg);
        color: var(--demo-bg);
      }
      .rt-demo [data-part='toolbar'] button:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      .rt-demo [data-part='toolbar'] button:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .rt-demo [data-part='editor'] {
        box-sizing: border-box;
        min-height: 128px;
        padding: 8px 12px;
        border: 1px solid var(--demo-line-strong);
        border-end-start-radius: var(--demo-radius-lg);
        border-end-end-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg);
      }
      /* One outline round the toolbar and the editor, the one box they make. */
      .rt-demo [data-part='editor'] {
        outline: 2px solid transparent;
      }
      .rt-demo [data-part='control'] {
        border-radius: var(--demo-radius-lg);
      }
      .rt-demo [data-part='control']:has([data-part='editor']:focus-visible) {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .rt-demo [data-part='editor'][aria-invalid='true'] {
        border-color: var(--demo-danger);
      }
      .rt-demo [data-part='editor'][aria-readonly='true'] {
        background: var(--demo-subtle);
      }
      .rt-demo [data-part='editor'][aria-disabled='true'] {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .rt-demo [data-part='editor'] p {
        margin: 0;
      }
      .rt-demo [data-part='editor'] h2 {
        margin: 0;
        font-size: 18px;
        line-height: 28px;
        font-weight: 600;
      }
      .rt-demo [data-part='editor'] ul {
        margin: 0;
        padding-inline-start: 20px;
        list-style: disc;
      }
      .rt-demo [data-part='editor'] a {
        color: var(--demo-accent-fg);
        text-decoration: underline;
      }
      .rt-demo [data-part='placeholder'] {
        position: absolute;
        margin-top: -128px;
        padding: 8px 12px;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg-subtle);
        pointer-events: none;
      }
      /* Mentions: the chip in the text (and in the rendered value), the list at the caret. */
      .rt-demo [data-part='mention'],
      .rt-saved [data-part='mention'] {
        padding: 0 4px;
        border-radius: var(--demo-radius-sm);
        background: var(--demo-accent-soft);
        color: var(--demo-accent-fg);
        font-weight: 500;
      }
      /* The listbox's own list element sits inside the listbox part's box. */
      .rt-demo [data-part='listbox'] [role='listbox'] {
        margin: 0;
        padding: 0;
      }
      .rt-demo [data-part='listbox'] {
        box-sizing: border-box;
        z-index: 10;
        width: 256px;
        max-width: calc(100vw - 2rem);
        max-height: 224px;
        margin: 0;
        padding: 4px;
        overflow: auto;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow);
        font-size: 14px;
        line-height: 20px;
        list-style: none;
      }
      .rt-demo [data-part='option'] {
        box-sizing: border-box;
        display: flex;
        align-items: baseline;
        gap: 8px;
        min-height: 32px;
        padding: 6px 10px;
        border-radius: var(--demo-radius);
        color: var(--demo-fg);
        cursor: pointer;
      }
      .rt-demo [data-part='option'][data-state='active'] {
        background: var(--demo-muted);
      }
      .rt-demo [data-part='option'][data-state='disabled'] {
        color: var(--demo-fg-disabled);
        cursor: not-allowed;
      }
      .rt-demo [data-part='option-description'] {
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .rt-demo [data-part='empty'] {
        padding: 6px 10px;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg-subtle);
      }
      .rt-demo [data-part='helper'] {
        display: block;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .rt-demo [data-part='error'] {
        display: block;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-danger-fg);
      }
      .rt-saved {
        display: grid;
        grid-template-columns: minmax(0, 1fr);
        gap: 16px;
        margin-top: 16px;
      }
      @media (min-width: 640px) {
        .rt-saved {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
      }
      .rt-saved .panel {
        overflow: hidden;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-subtle);
      }
      .rt-saved .rendered {
        padding: 8px 12px;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg);
      }
      .rt-saved .rendered p {
        margin: 4px 0;
      }
      .rt-saved .rendered h2 {
        margin: 0;
        font-size: 18px;
        line-height: 28px;
        font-weight: 600;
      }
      .rt-saved .rendered ul {
        margin: 0;
        padding-inline-start: 20px;
        list-style: disc;
      }
      .rt-saved .rendered a {
        color: var(--demo-accent-fg);
        text-decoration: underline;
      }
      .rt-saved .heading {
        padding: 6px 12px;
        border-bottom: 1px solid var(--demo-line);
        font-size: 12px;
        line-height: 16px;
        font-weight: 600;
        letter-spacing: 0.025em;
        text-transform: uppercase;
        color: var(--demo-fg-subtle);
      }
      .rt-saved [data-part='pre'] {
        margin: 0;
        padding: 8px 12px;
        font-family:
          ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New',
          monospace;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg);
        white-space: pre-wrap;
        word-break: break-all;
      }
      /* The browser gives code its own monospace font; take the block's (as preflight does). */
      .rt-saved [data-part='code'] {
        font: inherit;
      }
      .rt-saved [data-part='pre']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      .rt-frame {
        width: min(512px, 100%);
      }
    </style>
    <div class="rt-frame" data-rt>
      ${render(args)}
      ${savedValue(args.value ?? '', {
        outer: 'rt-saved',
        panel: 'panel',
        heading: 'heading',
        rendered: 'rendered',
      })}
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(getComputedStyle(canvasElement.querySelector('[data-part="editor"]')!).minHeight).toBe(
      '128px',
    );
    const block = canvasElement.querySelector('empty-tortilla-code-block')!;
    const rendered = canvasElement.querySelector('[data-rendered]')!;
    await userEvent.click(canvas.getByRole('textbox'));
    await userEvent.keyboard('Hi @gr');
    await waitFor(() => expect(canvas.getByRole('listbox')).toBeVisible());
    // Read outside waitFor: themeColor adds a probe to the page, and a waitFor callback that
    // mutates the page re-triggers itself until it passes, starving the render it waits for.
    const muted = themeColor('--demo-muted');
    const accentSoft = themeColor('--demo-accent-soft');
    await waitFor(() =>
      expect(getComputedStyle(canvas.getByRole('option', { name: /Grace/ })).backgroundColor).toBe(
        muted,
      ),
    );
    await userEvent.keyboard('{Enter}');
    await waitFor(() =>
      expect(
        getComputedStyle(canvasElement.querySelector('[data-part="mention"]')!).backgroundColor,
      ).toBe(accentSoft),
    );
    await waitFor(() => expect(block).toHaveTextContent(/data-part="mention"/));
    await waitFor(() => expect(rendered).toHaveTextContent(/Hi @Grace Hopper/));
  }),
};

// ── Styled: comment box (no toolbar) ───────────────────────────────────────
// Nothing slotted in `toolbar`, so the component hides its toolbar part and the editor stands
// alone: a compact composer with every corner rounded, formatting left to the browser's own
// shortcuts (Ctrl/Cmd+B, I, U), mentions opening above the caret (`popupPlacement:
// 'top-start'`, it flips when there is no room) and the post button beside it, the page's own.

const playCommentBox = async ({
  args,
  canvasElement,
}: {
  args: Record<string, any>;
  canvasElement: HTMLElement;
}) => {
  const canvas = within(canvasElement);
  expect(canvasElement.querySelector('[data-part="toolbar"]')).not.toBeVisible();
  await userEvent.click(canvas.getByRole('textbox', { name: 'Comment' }));
  await userEvent.keyboard('Looks good @li');
  await waitFor(() => expect(canvas.getByRole('listbox')).toBeVisible());
  await userEvent.keyboard('{Enter}');
  await waitFor(() =>
    expect(canvasElement.querySelector('[data-part="mention"]')).toHaveAttribute(
      'data-value',
      'linus',
    ),
  );
  expect(args.onEmptyTortillaRichTextMention).toHaveBeenCalledTimes(1);
};

export const TailwindCommentBox: Story = {
  name: 'Tailwind — Comment box (no toolbar)',
  parameters: { tailwind: true },
  args: {
    label: 'Comment',
    name: 'comment',
    placeholder: 'Add a comment… type @ to mention',
    helperText: 'Ctrl+B, Ctrl+I and Ctrl+U format the selection',
    options: PEOPLE,
    emptyText: 'No one matches',
    popupPlacement: 'top-start',
    outerClass: `relative ${TW_FIELD_STACK}`,
    labelClass: 'block text-sm font-medium text-fg',
    editorClass:
      'min-h-20 rounded-lg border border-line-strong bg-surface px-3 py-2 text-sm text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-invalid:border-danger aria-readonly:bg-subtle aria-disabled:cursor-not-allowed aria-disabled:opacity-50 [&_a]:text-accent-fg [&_a]:underline [&_p]:m-0',
    placeholderClass: 'pointer-events-none absolute -mt-20 px-3 py-2 text-sm text-fg-subtle',
    mentionClass: 'rounded-sm bg-accent-soft px-1 font-medium text-accent-fg',
    listboxClass:
      'z-10 m-0 max-h-56 w-64 max-w-[calc(100vw-2rem)] list-none overflow-auto rounded-lg border border-line bg-surface p-1 text-sm shadow-md',
    optionClass:
      'flex min-h-8 cursor-pointer items-baseline gap-2 rounded-md px-2.5 py-1.5 text-fg data-[state=active]:bg-muted data-[state=disabled]:cursor-not-allowed data-[state=disabled]:text-fg-disabled [&_[data-part=option-description]]:text-xs [&_[data-part=option-description]]:text-fg-subtle',
    emptyClass: 'px-2.5 py-1.5 text-sm text-fg-subtle',
    helperClass: 'block text-xs text-fg-subtle',
    errorClass: 'block text-xs text-danger-fg',
  },
  render: (args) => html`
    <div class="flex w-full max-w-[32rem] flex-col gap-2" data-rt>
      ${render(args, '')}
      <div class="flex justify-end">
        <button
          type="button"
          class="rounded-md bg-accent px-3 py-2 text-sm font-medium text-on-accent hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Comment
        </button>
      </div>
    </div>
  `,
  play: inTestRunner(playCommentBox),
};

export const CSSCommentBox: Story = {
  name: 'CSS — Comment box (no toolbar)',
  parameters: { tailwind: false },
  args: {
    label: 'Comment',
    name: 'comment',
    placeholder: 'Add a comment… type @ to mention',
    helperText: 'Ctrl+B, Ctrl+I and Ctrl+U format the selection',
    options: PEOPLE,
    emptyText: 'No one matches',
    popupPlacement: 'top-start',
    outerClass: 'rtc-demo',
  },
  render: (args) => html`
    <style>
      .rtc-frame {
        display: flex;
        flex-direction: column;
        gap: 8px;
        inline-size: min(512px, 100%);
      }
      .rtc-demo {
        position: relative;
      }
      /* The composed field is the stack: label, editor, helper and error, 6px apart. */
      .rtc-demo [data-empty-tortilla-component-name='field'] {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .rtc-demo [data-empty-tortilla-component-name='label'] {
        display: block;
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        color: var(--demo-fg);
      }
      .rtc-demo [data-part='editor'] {
        box-sizing: border-box;
        min-height: 80px;
        padding: 8px 12px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg);
      }
      .rtc-demo [data-part='editor']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .rtc-demo [data-part='editor'][aria-invalid='true'] {
        border-color: var(--demo-danger);
      }
      .rtc-demo [data-part='editor'][aria-readonly='true'] {
        background: var(--demo-subtle);
      }
      .rtc-demo [data-part='editor'][aria-disabled='true'] {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .rtc-demo [data-part='editor'] p {
        margin: 0;
      }
      .rtc-demo [data-part='editor'] a {
        color: var(--demo-accent-fg);
        text-decoration: underline;
      }
      .rtc-demo [data-part='placeholder'] {
        position: absolute;
        margin-top: -80px;
        padding: 8px 12px;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg-subtle);
        pointer-events: none;
      }
      .rtc-demo [data-part='mention'] {
        padding: 0 4px;
        border-radius: var(--demo-radius-sm);
        background: var(--demo-accent-soft);
        color: var(--demo-accent-fg);
        font-weight: 500;
      }
      /* The listbox's own list element sits inside the listbox part's box. */
      .rtc-demo [data-part='listbox'] [role='listbox'] {
        margin: 0;
        padding: 0;
      }
      .rtc-demo [data-part='listbox'] {
        box-sizing: border-box;
        z-index: 10;
        width: 256px;
        max-width: calc(100vw - 2rem);
        max-height: 224px;
        margin: 0;
        padding: 4px;
        overflow: auto;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow);
        font-size: 14px;
        line-height: 20px;
        list-style: none;
      }
      .rtc-demo [data-part='option'] {
        box-sizing: border-box;
        display: flex;
        align-items: baseline;
        gap: 8px;
        min-height: 32px;
        padding: 6px 10px;
        border-radius: var(--demo-radius);
        color: var(--demo-fg);
        cursor: pointer;
      }
      .rtc-demo [data-part='option'][data-state='active'] {
        background: var(--demo-muted);
      }
      .rtc-demo [data-part='option'][data-state='disabled'] {
        color: var(--demo-fg-disabled);
        cursor: not-allowed;
      }
      .rtc-demo [data-part='option-description'] {
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .rtc-demo [data-part='empty'] {
        padding: 6px 10px;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg-subtle);
      }
      .rtc-demo [data-part='helper'] {
        display: block;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .rtc-demo [data-part='error'] {
        display: block;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-danger-fg);
      }
      .rtc-actions {
        display: flex;
        justify-content: flex-end;
      }
      .rtc-actions button {
        margin: 0;
        padding: 8px 12px;
        border: none;
        border-radius: var(--demo-radius);
        background: var(--demo-accent);
        color: var(--demo-on-accent);
        font: inherit;
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        cursor: pointer;
      }
      .rtc-actions button:hover {
        background: var(--demo-accent-hover);
      }
      .rtc-actions button:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
    </style>
    <div class="rtc-frame" data-rt>
      ${render(args, '')}
      <div class="rtc-actions"><button type="button">Comment</button></div>
    </div>
  `,
  play: inTestRunner(playCommentBox),
};
