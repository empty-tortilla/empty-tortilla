import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const PEOPLE = [
  { value: 'ada', label: 'Ada Lovelace', description: 'Mathematician' },
  { value: 'alan', label: 'Alan Turing', description: 'Logician' },
  { value: 'grace', label: 'Grace Hopper', description: 'Rear Admiral' },
  { value: 'katherine', label: 'Katherine Johnson', description: 'Aerospace' },
  { value: 'margaret', label: 'Margaret Hamilton', description: 'Software engineering' },
];

const meta: Meta = {
  title: 'Form/Mention',
  component: 'empty-tortilla-mention',
  tags: ['autodocs'],
  args: {
    live: 'polite',
    errorLive: 'polite',
    allowSpaces: false,
    ariaLabel: 'Comment',
    disabled: false,
    filterMode: 'contains',
    insertSpace: true,
    invalid: false,
    label: 'Comment',
    manualFilter: false,
    multiline: true,
    options: PEOPLE,
    popupAnchor: 'caret',
    readonly: false,
    required: false,
    rows: 3,
    searchDescription: true,
    statusTemplate: '{count} results available',
    onEmptyTortillaMentionInput: fn(),
    onEmptyTortillaMentionChange: fn(),
    onEmptyTortillaMentionSubmit: fn(),
    onEmptyTortillaMentionSearch: fn(),
    onEmptyTortillaMention: fn(),
    onEmptyTortillaMentionFocus: fn(),
    onEmptyTortillaMentionBlur: fn(),
  },
  argTypes: {
    live: { control: 'select', options: ['polite', 'assertive', 'off'] },
    errorLive: { control: 'select', options: ['polite', 'assertive', 'off'] },
    locale: { control: 'text' },
    label: { control: 'text' },
    helperText: { control: 'text' },
    errorText: { control: 'text' },
    placeholder: { control: 'text' },
    value: { control: 'text' },
    defaultValue: { control: 'text' },
    requiredMessage: { control: 'text' },
    ariaLabelledby: { control: 'text' },
    triggers: { control: false, description: 'string[] — set via a story fixture' },
    options: { control: false, description: 'MentionOption[] — set via a story fixture' },
    filterMode: {
      control: 'select',
      options: [
        'exact',
        'startsWith',
        'wholeWord',
        'wordStartsWith',
        'acronym',
        'contains',
        'endsWith',
        'typo',
        'fuzzy',
      ],
    },
    searchDescription: { control: 'boolean' },
    allowSpaces: { control: 'boolean' },
    maxResults: { control: 'number' },
    insertSpace: { control: 'boolean' },
    manualFilter: { control: 'boolean' },
    emptyText: { control: 'text' },
    popupAnchor: { control: 'inline-radio', options: ['caret', 'field'] },
    statusTemplate: { control: 'text' },
    multiline: { control: 'boolean' },
    rows: { control: 'number' },
    invalid: { control: 'boolean' },
    disabled: { control: 'boolean' },
    required: { control: 'boolean' },
    readonly: { control: 'boolean' },
    name: { control: 'text' },
    inputId: { control: 'text' },
    ariaDescribedby: { control: 'text' },
    ariaLabel: { control: 'text' },
    outerClass: { control: 'text' },
    labelClass: { control: 'text' },
    inputWrapperClass: { control: 'text' },
    inputClass: { control: 'text' },
    listboxClass: { control: 'text' },
    optionClass: { control: 'text' },
    emptyClass: { control: 'text' },
    helperClass: { control: 'text' },
    errorClass: { control: 'text' },
  },
};
export default meta;
type Story = StoryObj;

/** Every prop bound through args so any story's Controls panel works. */
const render = (args: Record<string, any>) => html`
  <empty-tortilla-mention
    .live=${args.live ?? 'polite'}
    .errorLive=${args.errorLive ?? 'polite'}
    .label=${args.label ?? 'Comment'}
    .helperText=${args.helperText}
    .errorText=${args.errorText}
    .placeholder=${args.placeholder}
    .value=${args.value}
    .defaultValue=${args.defaultValue}
    .triggers=${args.triggers ?? ['@']}
    .options=${args.options ?? PEOPLE}
    .filterMode=${args.filterMode ?? 'contains'}
    .searchDescription=${args.searchDescription ?? true}
    .allowSpaces=${args.allowSpaces ?? false}
    .maxResults=${args.maxResults}
    .insertSpace=${args.insertSpace ?? true}
    .manualFilter=${args.manualFilter ?? false}
    .emptyText=${args.emptyText}
    .popupAnchor=${args.popupAnchor ?? 'caret'}
    .locale=${args.locale}
    .statusTemplate=${args.statusTemplate ?? '{count} results available'}
    .multiline=${args.multiline ?? true}
    .rows=${args.rows ?? 3}
    ?invalid=${Boolean(args.invalid)}
    ?disabled=${Boolean(args.disabled)}
    ?required=${Boolean(args.required)}
    ?readonly=${Boolean(args.readonly)}
    .name=${args.name}
    .requiredMessage=${args.requiredMessage}
    .ariaLabelledby=${args.ariaLabelledby}
    .inputId=${args.inputId}
    .ariaDescribedby=${args.ariaDescribedby}
    .ariaLabel=${args.ariaLabel}
    .outerClass=${args.outerClass}
    .labelClass=${args.labelClass}
    .inputWrapperClass=${args.inputWrapperClass}
    .inputClass=${args.inputClass}
    .listboxClass=${args.listboxClass}
    .optionClass=${args.optionClass}
    .emptyClass=${args.emptyClass}
    .helperClass=${args.helperClass}
    .errorClass=${args.errorClass}
    @emptyTortillaMentionInput=${args.onEmptyTortillaMentionInput}
    @emptyTortillaMentionChange=${args.onEmptyTortillaMentionChange}
    @emptyTortillaMentionSubmit=${args.onEmptyTortillaMentionSubmit}
    @emptyTortillaMentionSearch=${args.onEmptyTortillaMentionSearch}
    @emptyTortillaMention=${args.onEmptyTortillaMention}
    @emptyTortillaMentionFocus=${args.onEmptyTortillaMentionFocus}
    @emptyTortillaMentionBlur=${args.onEmptyTortillaMentionBlur}
  ></empty-tortilla-mention>
`;

/** A minimum of styling on the popup, or it renders as an unpositioned bare list. */
const field = (el: HTMLElement) => el.querySelector<HTMLTextAreaElement>('[data-part="input"]')!;

// ── Unstyled ───────────────────────────────────────────────────────────────
// A textarea and a bare `<ul role="listbox">` — no panel, no highlight. The
// trigger detection, the caret-anchored popup position, the active-option
// tracking and the live-region count are all already working here.

export const Default: Story = {
  args: { helperText: 'Type @ to mention someone' },
  render: (args) => render(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(field(canvasElement), 'thanks @ad');
    await waitFor(() => expect(canvas.getByRole('option', { name: /Ada/ })).toBeInTheDocument());
    await userEvent.keyboard('{Enter}');
    expect(field(canvasElement)).toHaveValue('thanks @ada ');
  }),
};

/**
 * The rule that keeps this out of the way: a trigger only opens the list at a word boundary.
 * Without it, typing an email address opens a mention list halfway through the address.
 */
export const NotInsideAnEmail: Story = {
  name: 'Not inside an email address',
  args: { helperText: 'Type an email — the list stays shut' },
  render: (args) => render(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(field(canvasElement), 'write to ada@example.com');
    expect(canvas.queryByRole('option')).not.toBeInTheDocument();
    // …but a trigger after a space still works.
    await userEvent.type(field(canvasElement), ' or @gr');
    await waitFor(() => expect(canvas.getByRole('option', { name: /Grace/ })).toBeInTheDocument());
  }),
};

/**
 * Type "@a" to open the list, then ArrowDown / ArrowUp to move through it and Enter or Tab to
 * insert the highlighted name. The caret never leaves the field. Escape closes the list and
 * keeps what you typed.
 */
export const KeyboardNavigation: Story = {
  name: 'Keyboard navigation',
  render: (args) => render(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const el = field(canvasElement);
    await userEvent.type(el, '@a');
    await waitFor(() => expect(canvas.getAllByRole('option').length).toBeGreaterThan(1));

    const options = canvas.getAllByRole('option');
    // The list is driven by aria-activedescendant; the caret never leaves the textarea.
    expect(el).toHaveAttribute('aria-activedescendant', options[0]!.id);
    expect(document.activeElement).toBe(el);

    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() =>
      expect(el).toHaveAttribute('aria-activedescendant', canvas.getAllByRole('option')[1]!.id),
    );
    expect(document.activeElement).toBe(el);

    await userEvent.keyboard('{Escape}');
    // queryAllByRole, not queryByRole: the latter throws "found multiple elements" if it runs
    // before the close has re-rendered, which reads as a confusing failure rather than a retry.
    await waitFor(() => expect(canvas.queryAllByRole('option')).toHaveLength(0));
    // Escape closes the list without touching what was typed.
    expect(el).toHaveValue('@a');
  }),
};

export const EnterStillMakesNewlines: Story = {
  name: 'Enter still makes newlines',
  args: { helperText: 'Enter inserts a mention only while the list is open' },
  render: (args) => render(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const el = field(canvasElement);
    await userEvent.type(el, 'first line');
    await userEvent.keyboard('{Enter}');
    await userEvent.type(el, 'second line');
    expect(el.value).toContain('\n');
  }),
};

export const MidSentence: Story = {
  name: 'Inserting mid-sentence',
  args: { defaultValue: 'hi , welcome aboard' },
  render: (args) => render(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const el = field(canvasElement);
    el.focus();
    el.setSelectionRange(3, 3);
    await userEvent.type(el, '@gr', { initialSelectionStart: 3, initialSelectionEnd: 3 });
    await waitFor(() => expect(canvas.getByRole('option', { name: /Grace/ })).toBeInTheDocument());
    await userEvent.keyboard('{Enter}');
    // The rest of the sentence survives, and the caret is left in the middle of it.
    expect(el).toHaveValue('hi @grace , welcome aboard');
    await waitFor(() => expect(el.selectionStart).toBe(10));
  }),
};

/**
 * Click inside "@grace": the name is selected and the list opens with everyone. Pick another
 * person and the whole mention is replaced, keeping the space after it.
 */
export const ChangeMention: Story = {
  name: 'Changing a mention',
  args: { defaultValue: 'Ping @grace thanks' },
  render: (args) => render(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const el = field(canvasElement);
    el.focus();
    // A click into `@grace` (the browser lands the caret there) selects the name and lists everyone.
    el.setSelectionRange(6, 6);
    el.click();
    await waitFor(() => expect(canvas.getAllByRole('option')).toHaveLength(5));
    expect(el.value.slice(el.selectionStart, el.selectionEnd)).toBe('grace');
    await userEvent.keyboard('{ArrowDown}{Enter}');
    // The whole mention is replaced; the space after it is reused, not doubled.
    expect(el).toHaveValue('Ping @alan thanks');
    await waitFor(() => expect(el.selectionStart).toBe(11));
  }),
};

/** Type "@ad", press Enter, then type "and @marg" and press Enter again: each mention is inserted where you are typing. */
export const SeveralMentions: Story = {
  name: 'Several mentions in one field',
  render: (args) => render(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const el = field(canvasElement);
    await userEvent.type(el, '@ad');
    await waitFor(() => expect(canvas.getByRole('option', { name: /Ada/ })).toBeInTheDocument());
    await userEvent.keyboard('{Enter}');
    await userEvent.type(el, 'and @marg');
    await waitFor(() =>
      expect(canvas.getByRole('option', { name: /Margaret/ })).toBeInTheDocument(),
    );
    await userEvent.keyboard('{Enter}');
    expect(el).toHaveValue('@ada and @margaret ');
  }),
};

export const MultipleTriggers: Story = {
  name: 'Multiple triggers',
  args: {
    triggers: ['@', '#'],
    helperText: '@ for people, # for issues',
    options: [
      { value: 'ada', label: 'Ada Lovelace' },
      // demo-theme-raw-start: issue numbers ("#312"), not hex colours
      { value: '312', label: '#312 Popup clipped in Safari' },
      { value: '419', label: '#419 Mask eats the caret' },
      // demo-theme-raw-end
    ],
  },
  render: (args) => render(args),
  play: inTestRunner(async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.type(field(canvasElement), 'see #41');
    await waitFor(() => expect(canvas.getByRole('option', { name: /419/ })).toBeInTheDocument());
    expect(args.onEmptyTortillaMentionSearch).toHaveBeenCalledWith(
      expect.objectContaining({ detail: { trigger: '#', query: '41' } }),
    );
  }),
};

export const AllowSpaces: Story = {
  name: 'Names with spaces',
  args: { allowSpaces: true, helperText: 'The query keeps going past a space' },
  render: (args) => render(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(field(canvasElement), '@Katherine Joh');
    await waitFor(() =>
      expect(canvas.getByRole('option', { name: /Katherine/ })).toBeInTheDocument(),
    );
  }),
};

/** Type "@" to open the list: Alan is away, so he is shown but disabled, and the arrow keys skip over him. */
export const DisabledOptions: Story = {
  name: 'Disabled options',
  args: {
    options: [
      { value: 'ada', label: 'Ada Lovelace' },
      { value: 'alan', label: 'Alan Turing', description: 'Away until Friday', disabled: true },
      { value: 'grace', label: 'Grace Hopper' },
    ],
  },
  render: (args) => render(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const el = field(canvasElement);
    await userEvent.type(el, '@');
    await waitFor(() => expect(canvas.getAllByRole('option')).toHaveLength(3));
    const options = canvas.getAllByRole('option');
    expect(options[1]).toHaveAttribute('aria-disabled', 'true');
    // Arrowing down skips straight past it rather than landing on something unselectable.
    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() => expect(el).toHaveAttribute('aria-activedescendant', options[2]!.id));
  }),
};

/** Type "@zzz": no one matches, so the list shows `emptyText` ("No one by that name") and announces it. */
export const EmptyState: Story = {
  name: 'Nothing matches',
  args: { emptyText: 'No one by that name' },
  render: (args) => render(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(field(canvasElement), '@zzz');
    await waitFor(() =>
      expect(canvasElement.querySelector('[data-part="empty"]')).toHaveTextContent(
        'No one by that name',
      ),
    );
    // And it is announced, not only drawn.
    expect(canvas.getByRole('status')).toHaveTextContent('No one by that name');
  }),
};

/**
 * There is no `aria-expanded` here: the field's role is `textbox`, which does not support it.
 * The count is announced through a polite live region instead — which is the more useful thing
 * to hear anyway.
 */
export const Announcement: Story = {
  name: 'Announced to screen readers',
  render: (args) => render(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const el = field(canvasElement);
    expect(el).not.toHaveAttribute('aria-expanded');
    expect(canvas.getByRole('status')).toHaveTextContent('');
    await userEvent.type(el, '@ad');
    await waitFor(() => expect(canvas.getByRole('status')).toHaveTextContent(/results available/));
  }),
};

export const SingleLine: Story = {
  name: 'Single line',
  args: { multiline: false, label: 'Assignee', helperText: 'One mention, no prose' },
  render: (args) => render(args),
  play: inTestRunner(async ({ canvasElement }) => {
    expect(field(canvasElement).tagName).toBe('INPUT');
    await userEvent.type(field(canvasElement), '@gr');
    await waitFor(() =>
      expect(within(canvasElement).getByRole('option', { name: /Grace/ })).toBeInTheDocument(),
    );
  }),
};

// ── Styled (Tailwind / CSS pair) ───────────────────────────────────────────
// The popup is the part that needs a stylesheet most: an unstyled listbox is
// transparent and lands on top of the text underneath it. Both versions give it
// a surface, and colour the active row from the component's own
// `data-state="active"` rather than tracking the highlight themselves.

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    helperText: 'Type @ to mention a teammate',
    outerClass: 'flex max-w-md flex-col gap-1.5',
    labelClass: 'mb-1.5 block text-sm font-medium text-fg data-[state=disabled]:text-fg-disabled',
    inputClass:
      'block w-full resize-y rounded-md border border-line-strong bg-surface px-3 py-2 text-sm leading-relaxed text-fg placeholder:text-fg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-[state=invalid]:border-danger data-[state=disabled]:cursor-not-allowed data-[state=disabled]:opacity-50 data-[state=readonly]:bg-subtle',
    listboxClass:
      'z-10 m-0 mt-1 w-56 max-w-[calc(100vw-2rem)] list-none rounded-lg border border-line bg-surface p-1 shadow-md',
    optionClass:
      'flex cursor-pointer flex-wrap items-center gap-x-2 rounded-md px-3 py-2 text-sm text-fg data-[state=active]:bg-muted data-[state=disabled]:cursor-not-allowed data-[state=disabled]:text-fg-disabled [&_[data-part=option-description]]:text-xs [&_[data-part=option-description]]:text-fg-subtle',
    helperClass: 'mt-1.5 block text-xs text-fg-subtle',
    errorClass: 'mt-1.5 block text-xs text-danger-fg',
  },
  render: (args) => render(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(field(canvasElement), '@ad');
    await waitFor(() => expect(canvas.getByRole('option', { name: /Ada/ })).toBeInTheDocument());
    expect(canvas.getAllByRole('option')[0]!.className).toContain('data-[state=active]');
  }),
};

export const RightToLeft: Story = {
  name: 'Right to left',
  args: {
    label: 'تعليق',
    helperText: 'اكتب @ للإشارة إلى شخص',
    popupAnchor: 'field',
    options: [
      { value: 'ada', label: 'آدا لوفليس' },
      { value: 'grace', label: 'غريس هوبر' },
    ],
  },
  render: (args) => html`<div dir="rtl">${render(args)}</div>`,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(field(canvasElement), '@');
    await waitFor(() => expect(canvas.getAllByRole('option').length).toBe(2));
    const list = canvasElement.querySelector<HTMLElement>('[data-part="listbox"]')!;
    const wrapper = canvasElement.querySelector<HTMLElement>('[data-part="input-wrapper"]')!;
    // Anchored to the field's inline start, which is its right edge here — `left: 0` would
    // park it against the end.
    expect(Math.round(list.getBoundingClientRect().right)).toBeCloseTo(
      Math.round(wrapper.getBoundingClientRect().right),
      -1,
    );
  }),
};

/**
 * An option can project any markup into its row — an avatar, a status dot, a badge — instead
 * of the built-in label/description text. The row still carries `aria-label` from the option's
 * `label`, because arbitrary markup does not reliably produce a usable accessible name.
 */
export const RichOptions: Story = {
  name: 'Rich options (avatars)',
  args: {
    helperText: 'Type @ to mention a teammate',
    options: [
      { value: 'ada', label: 'Ada Lovelace', slot: 'ada' },
      { value: 'alan', label: 'Alan Turing', slot: 'alan' },
      { value: 'grace', label: 'Grace Hopper', slot: 'grace' },
    ],
  },
  render: (args) => html`
    <style>
      .mention-demo [data-part='option'] {
        align-items: center;
        gap: 10px;
      }
      .person {
        display: flex;
        align-items: center;
        gap: 10px;
      }
      .person empty-tortilla-avatar [data-empty-tortilla-component-name='avatar'] {
        display: grid;
        place-items: center;
        width: 28px;
        height: 28px;
        border-radius: 999px;
        background: var(--demo-muted);
        color: var(--demo-fg);
        font-size: 12px;
        font-weight: 600;
      }
      .person .who {
        display: grid;
        line-height: 1.25;
      }
      .person .role {
        color: var(--demo-fg-subtle);
        font-size: 12px;
      }
      .person .dot {
        margin-inline-start: auto;
        width: 8px;
        height: 8px;
        border-radius: 999px;
        background: var(--demo-success);
      }
    </style>
    <empty-tortilla-mention
      .live=${args.live ?? 'polite'}
      .errorLive=${args.errorLive ?? 'polite'}
      class="mention-demo"
      .label=${args.label ?? 'Comment'}
      .helperText=${args.helperText}
      .options=${args.options}
      .popupAnchor=${args.popupAnchor ?? 'caret'}
      @emptyTortillaMention=${args.onEmptyTortillaMention}
      .errorText=${args.errorText}
      .placeholder=${args.placeholder}
      .value=${args.value}
      .defaultValue=${args.defaultValue}
      .triggers=${args.triggers ?? ['@']}
      .filterMode=${args.filterMode ?? 'contains'}
      .searchDescription=${args.searchDescription ?? true}
      .allowSpaces=${Boolean(args.allowSpaces)}
      .maxResults=${args.maxResults}
      .insertSpace=${args.insertSpace ?? true}
      .manualFilter=${Boolean(args.manualFilter)}
      .emptyText=${args.emptyText}
      .locale=${args.locale}
      .statusTemplate=${args.statusTemplate ?? '{count} results available'}
      .multiline=${args.multiline ?? true}
      .rows=${args.rows ?? 3}
      .invalid=${Boolean(args.invalid)}
      .disabled=${Boolean(args.disabled)}
      .required=${Boolean(args.required)}
      .readonly=${Boolean(args.readonly)}
      .name=${args.name}
      .requiredMessage=${args.requiredMessage}
      .ariaLabelledby=${args.ariaLabelledby}
      .inputId=${args.inputId}
      .ariaDescribedby=${args.ariaDescribedby}
      .ariaLabel=${args.ariaLabel}
      .outerClass=${args.outerClass}
      .labelClass=${args.labelClass}
      .inputWrapperClass=${args.inputWrapperClass}
      .inputClass=${args.inputClass}
      .listboxClass=${args.listboxClass}
      .optionClass=${args.optionClass}
      .emptyClass=${args.emptyClass}
      .helperClass=${args.helperClass}
      .errorClass=${args.errorClass}
    >
      <span class="person" slot="ada">
        <empty-tortilla-avatar name="Ada Lovelace"></empty-tortilla-avatar>
        <span class="who">Ada Lovelace <span class="role">Mathematician</span></span>
        <span class="dot" aria-hidden="true"></span>
      </span>
      <span class="person" slot="alan">
        <empty-tortilla-avatar name="Alan Turing"></empty-tortilla-avatar>
        <span class="who">Alan Turing <span class="role">Logician</span></span>
      </span>
      <span class="person" slot="grace">
        <empty-tortilla-avatar name="Grace Hopper"></empty-tortilla-avatar>
        <span class="who">Grace Hopper <span class="role">Rear Admiral</span></span>
        <span class="dot" aria-hidden="true"></span>
      </span>
    </empty-tortilla-mention>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(field(canvasElement), '@a');
    await waitFor(() => expect(canvas.getAllByRole('option').length).toBeGreaterThan(0));

    // The avatar really is inside the option row, so the listbox still owns its options.
    const avatar = canvasElement.querySelector('empty-tortilla-avatar')!;
    expect(avatar.closest('[role="option"]')).not.toBeNull();

    // Named from `label`, not from whatever the markup happens to announce as.
    expect(canvas.getByRole('option', { name: 'Ada Lovelace' })).toBeInTheDocument();

    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(field(canvasElement)).toHaveValue('@ada '));
  }),
};

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  // No Tailwind at all: these rules are the whole design.
  parameters: { tailwind: false },
  args: { helperText: 'Type @ to mention a teammate', outerClass: 'css-mention-demo' },
  render: (args) => html`
    <style>
      .css-mention-demo {
        display: flex;
        flex-direction: column;
        gap: 6px;
        max-width: 448px;
      }
      .css-mention-demo empty-tortilla-label [data-empty-tortilla-component-name='label'] {
        display: block;
        margin-bottom: 6px;
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        color: var(--demo-fg);
      }
      .css-mention-demo [data-part='input'] {
        display: block;
        width: 100%;
        box-sizing: border-box;
        margin: 0;
        padding: 8px 12px;
        font: inherit;
        font-size: 14px;
        line-height: 1.625;
        color: var(--demo-fg);
        background: var(--demo-surface);
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        resize: vertical;
      }
      .css-mention-demo [data-part='input']::placeholder {
        color: var(--demo-fg-subtle);
      }
      .css-mention-demo [data-part='input']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .css-mention-demo [data-part='input'][data-state='invalid'] {
        border-color: var(--demo-danger);
      }
      .css-mention-demo [data-part='input'][data-state='readonly'] {
        background: var(--demo-subtle);
      }
      .css-mention-demo [data-part='input'][data-state='disabled'] {
        opacity: 0.5;
        cursor: not-allowed;
      }
      /* The listbox's own list element sits inside the listbox part's box. */
      .css-mention-demo [data-part='listbox'] [role='listbox'] {
        margin: 0;
        padding: 0;
      }
      .css-mention-demo [data-part='listbox'] {
        box-sizing: border-box;
        margin: 4px 0 0;
        padding: 4px;
        list-style: none;
        width: 224px;
        max-width: calc(100vw - 32px);
        background: var(--demo-surface);
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        box-shadow: var(--demo-shadow);
        z-index: 10;
      }
      .css-mention-demo [data-part='option'] {
        display: flex;
        flex-wrap: wrap;
        column-gap: 8px;
        align-items: center;
        padding: 8px 12px;
        border-radius: var(--demo-radius);
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg);
        cursor: pointer;
      }
      .css-mention-demo [data-part='option'][data-state='active'] {
        background: var(--demo-muted);
      }
      .css-mention-demo [data-part='option'][data-state='disabled'] {
        color: var(--demo-fg-disabled);
        cursor: not-allowed;
      }
      .css-mention-demo [data-part='option-description'] {
        color: var(--demo-fg-subtle);
        font-size: 12px;
        line-height: 16px;
      }
      .css-mention-demo [data-part='empty'] {
        padding: 8px 12px;
        font-size: 14px;
        color: var(--demo-fg-subtle);
      }
      .css-mention-demo [data-part='helper'] {
        display: block;
        margin-top: 6px;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .css-mention-demo [data-part='error'] {
        display: block;
        margin-top: 6px;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-danger-fg);
      }
      .css-mention-demo
        empty-tortilla-label
        [data-empty-tortilla-component-name='label'][data-state='disabled'] {
        color: var(--demo-fg-disabled);
      }
    </style>
    ${render(args)}
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(field(canvasElement), '@ad');
    await waitFor(() => expect(canvas.getByRole('option', { name: /Ada/ })).toBeInTheDocument());
    const list = canvasElement.querySelector<HTMLElement>('[data-part="listbox"]')!;
    // The popup is painted with the theme's surface token, whichever theme is on.
    const probe = document.createElement('div');
    probe.style.background = 'var(--demo-surface)';
    canvasElement.append(probe);
    const surface = getComputedStyle(probe).backgroundColor;
    probe.remove();
    expect(getComputedStyle(list).backgroundColor).toBe(surface);
  }),
};

// ── Single line, field-anchored (Tailwind / CSS pair) ──────────────────────
// `multiline: false` swaps the textarea for an `<input>`, and `popupAnchor: 'field'` drops the
// list under the field instead of following the caret: the assignee-picker layout.

const SINGLE_LINE_ARGS = {
  multiline: false,
  popupAnchor: 'field',
  label: 'Assignee',
  placeholder: 'Type @ and a name',
  helperText: 'One person from the team',
};

const playSingleLine = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const el = field(canvasElement);
  expect(el.tagName).toBe('INPUT');
  await userEvent.type(el, '@gr');
  await waitFor(() =>
    expect(within(canvasElement).getByRole('option', { name: /Grace/ })).toBeInTheDocument(),
  );
};

export const TailwindSingleLine: Story = {
  name: 'Tailwind — Single line (field-anchored list)',
  parameters: { tailwind: true },
  args: {
    ...SINGLE_LINE_ARGS,
    outerClass: 'flex w-72 max-w-full flex-col gap-1.5',
    labelClass: 'mb-1.5 block text-sm font-medium text-fg data-[state=disabled]:text-fg-disabled',
    inputClass:
      'block h-9 w-full rounded-md border border-line-strong bg-surface px-3 text-sm text-fg placeholder:text-fg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-[state=invalid]:border-danger data-[state=disabled]:cursor-not-allowed data-[state=disabled]:opacity-50 data-[state=readonly]:bg-subtle',
    listboxClass:
      'z-10 m-0 mt-1 w-64 max-w-[calc(100vw-2rem)] list-none rounded-lg border border-line bg-surface p-1 shadow-md',
    optionClass:
      'flex cursor-pointer flex-wrap items-center gap-x-2 rounded-md px-3 py-2 text-sm text-fg data-[state=active]:bg-muted data-[state=disabled]:cursor-not-allowed data-[state=disabled]:text-fg-disabled [&_[data-part=option-description]]:text-xs [&_[data-part=option-description]]:text-fg-subtle',
    emptyClass: 'px-3 py-2 text-sm text-fg-subtle',
    helperClass: 'mt-1.5 block text-xs text-fg-subtle',
    errorClass: 'mt-1.5 block text-xs text-danger-fg',
  },
  render: (args) => render(args),
  play: inTestRunner(playSingleLine),
};

export const CSSSingleLine: Story = {
  name: 'CSS — Single line (field-anchored list)',
  parameters: { tailwind: false },
  args: { ...SINGLE_LINE_ARGS, outerClass: 'css-mention-single' },
  render: (args) => html`
    <style>
      .css-mention-single {
        display: flex;
        flex-direction: column;
        gap: 6px;
        width: 288px;
        max-inline-size: 100%;
      }
      .css-mention-single empty-tortilla-label [data-empty-tortilla-component-name='label'] {
        display: block;
        margin-bottom: 6px;
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        color: var(--demo-fg);
      }
      /* A fixed height, no vertical padding: the browser centres the text in it. */
      .css-mention-single [data-part='input'] {
        display: block;
        width: 100%;
        height: 36px;
        box-sizing: border-box;
        margin: 0;
        padding: 0 12px;
        font: inherit;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg);
        background: var(--demo-surface);
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
      }
      .css-mention-single [data-part='input']::placeholder {
        color: var(--demo-fg-subtle);
      }
      .css-mention-single [data-part='input']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .css-mention-single [data-part='input'][data-state='invalid'] {
        border-color: var(--demo-danger);
      }
      .css-mention-single [data-part='input'][data-state='readonly'] {
        background: var(--demo-subtle);
      }
      .css-mention-single [data-part='input'][data-state='disabled'] {
        opacity: 0.5;
        cursor: not-allowed;
      }
      /* The listbox's own list element sits inside the listbox part's box. */
      .css-mention-single [data-part='listbox'] [role='listbox'] {
        margin: 0;
        padding: 0;
      }
      .css-mention-single [data-part='listbox'] {
        box-sizing: border-box;
        margin: 4px 0 0;
        padding: 4px;
        list-style: none;
        width: 256px;
        max-width: calc(100vw - 32px);
        background: var(--demo-surface);
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        box-shadow: var(--demo-shadow);
        z-index: 10;
      }
      .css-mention-single [data-part='option'] {
        display: flex;
        flex-wrap: wrap;
        column-gap: 8px;
        align-items: center;
        padding: 8px 12px;
        border-radius: var(--demo-radius);
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg);
        cursor: pointer;
      }
      .css-mention-single [data-part='option'][data-state='active'] {
        background: var(--demo-muted);
      }
      .css-mention-single [data-part='option'][data-state='disabled'] {
        color: var(--demo-fg-disabled);
        cursor: not-allowed;
      }
      .css-mention-single [data-part='option-description'] {
        color: var(--demo-fg-subtle);
        font-size: 12px;
        line-height: 16px;
      }
      .css-mention-single [data-part='empty'] {
        padding: 8px 12px;
        font-size: 14px;
        color: var(--demo-fg-subtle);
      }
      .css-mention-single [data-part='helper'] {
        display: block;
        margin-top: 6px;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .css-mention-single [data-part='error'] {
        display: block;
        margin-top: 6px;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-danger-fg);
      }
      .css-mention-single
        empty-tortilla-label
        [data-empty-tortilla-component-name='label'][data-state='disabled'] {
        color: var(--demo-fg-disabled);
      }
    </style>
    ${render(args)}
  `,
  play: inTestRunner(playSingleLine),
};

// ── Rich options (Tailwind / CSS pair) ─────────────────────────────────────
// Options naming a `slot` project the matching light-DOM child into their row — an avatar
// beside the name and role — which changes the row's structure, so it gets its own pair.

const RICH_PEOPLE = [
  { value: 'ada', label: 'Ada Lovelace', slot: 'ada' },
  { value: 'alan', label: 'Alan Turing', slot: 'alan' },
  { value: 'grace', label: 'Grace Hopper', slot: 'grace' },
];

/** `render` with three projected rows; class names come from the story (Tailwind) or default. */
const renderRich = (
  args: Record<string, any>,
  cls: { person?: string; avatar?: string; who?: string; role?: string } = {},
) => html`
  <empty-tortilla-mention
    .live=${args.live ?? 'polite'}
    .errorLive=${args.errorLive ?? 'polite'}
    .label=${args.label ?? 'Comment'}
    .helperText=${args.helperText}
    .errorText=${args.errorText}
    .placeholder=${args.placeholder}
    .value=${args.value}
    .defaultValue=${args.defaultValue}
    .triggers=${args.triggers ?? ['@']}
    .options=${args.options ?? PEOPLE}
    .filterMode=${args.filterMode ?? 'contains'}
    .searchDescription=${args.searchDescription ?? true}
    .allowSpaces=${args.allowSpaces ?? false}
    .maxResults=${args.maxResults}
    .insertSpace=${args.insertSpace ?? true}
    .manualFilter=${args.manualFilter ?? false}
    .emptyText=${args.emptyText}
    .popupAnchor=${args.popupAnchor ?? 'caret'}
    .locale=${args.locale}
    .statusTemplate=${args.statusTemplate ?? '{count} results available'}
    .multiline=${args.multiline ?? true}
    .rows=${args.rows ?? 3}
    ?invalid=${Boolean(args.invalid)}
    ?disabled=${Boolean(args.disabled)}
    ?required=${Boolean(args.required)}
    ?readonly=${Boolean(args.readonly)}
    .name=${args.name}
    .requiredMessage=${args.requiredMessage}
    .ariaLabelledby=${args.ariaLabelledby}
    .inputId=${args.inputId}
    .ariaDescribedby=${args.ariaDescribedby}
    .ariaLabel=${args.ariaLabel}
    .outerClass=${args.outerClass}
    .labelClass=${args.labelClass}
    .inputWrapperClass=${args.inputWrapperClass}
    .inputClass=${args.inputClass}
    .listboxClass=${args.listboxClass}
    .optionClass=${args.optionClass}
    .emptyClass=${args.emptyClass}
    .helperClass=${args.helperClass}
    .errorClass=${args.errorClass}
    @emptyTortillaMentionInput=${args.onEmptyTortillaMentionInput}
    @emptyTortillaMentionChange=${args.onEmptyTortillaMentionChange}
    @emptyTortillaMentionSubmit=${args.onEmptyTortillaMentionSubmit}
    @emptyTortillaMentionSearch=${args.onEmptyTortillaMentionSearch}
    @emptyTortillaMention=${args.onEmptyTortillaMention}
    @emptyTortillaMentionFocus=${args.onEmptyTortillaMentionFocus}
    @emptyTortillaMentionBlur=${args.onEmptyTortillaMentionBlur}
  >
    <span class=${cls.person ?? 'person'} slot="ada">
      <empty-tortilla-avatar name="Ada Lovelace" .outerClass=${cls.avatar}></empty-tortilla-avatar>
      <span class=${cls.who ?? 'who'}
        >Ada Lovelace <span class=${cls.role ?? 'role'}>Mathematician</span></span
      >
    </span>
    <span class=${cls.person ?? 'person'} slot="alan">
      <empty-tortilla-avatar name="Alan Turing" .outerClass=${cls.avatar}></empty-tortilla-avatar>
      <span class=${cls.who ?? 'who'}
        >Alan Turing <span class=${cls.role ?? 'role'}>Logician</span></span
      >
    </span>
    <span class=${cls.person ?? 'person'} slot="grace">
      <empty-tortilla-avatar name="Grace Hopper" .outerClass=${cls.avatar}></empty-tortilla-avatar>
      <span class=${cls.who ?? 'who'}
        >Grace Hopper <span class=${cls.role ?? 'role'}>Rear Admiral</span></span
      >
    </span>
  </empty-tortilla-mention>
`;

const playRich = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  await userEvent.type(field(canvasElement), '@a');
  await waitFor(() => expect(canvas.getAllByRole('option').length).toBeGreaterThan(0));
  expect(canvasElement.querySelector('empty-tortilla-avatar')!.closest('[role="option"]')).not.toBe(
    null,
  );
  expect(canvas.getByRole('option', { name: 'Ada Lovelace' })).toBeInTheDocument();
};

export const TailwindRichOptions: Story = {
  name: 'Tailwind — Rich options (avatars)',
  parameters: { tailwind: true },
  args: {
    helperText: 'Type @ to mention a teammate',
    options: RICH_PEOPLE,
    outerClass: 'flex max-w-md flex-col gap-1.5',
    labelClass: 'mb-1.5 block text-sm font-medium text-fg data-[state=disabled]:text-fg-disabled',
    inputClass:
      'block w-full resize-y rounded-md border border-line-strong bg-surface px-3 py-2 text-sm leading-relaxed text-fg placeholder:text-fg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-[state=invalid]:border-danger data-[state=disabled]:cursor-not-allowed data-[state=disabled]:opacity-50 data-[state=readonly]:bg-subtle',
    listboxClass:
      'z-10 m-0 mt-1 w-64 max-w-[calc(100vw-2rem)] list-none rounded-lg border border-line bg-surface p-1 shadow-md',
    optionClass:
      'flex cursor-pointer items-center rounded-md px-3 py-2 text-sm text-fg data-[state=active]:bg-muted data-[state=disabled]:cursor-not-allowed data-[state=disabled]:text-fg-disabled',
    helperClass: 'mt-1.5 block text-xs text-fg-subtle',
    errorClass: 'mt-1.5 block text-xs text-danger-fg',
  },
  render: (args) =>
    renderRich(args, {
      person: 'flex items-center gap-2.5',
      avatar:
        'grid size-7 shrink-0 place-items-center rounded-full bg-emphasis text-xs font-semibold text-fg',
      who: 'grid leading-tight',
      role: 'text-xs text-fg-subtle',
    }),
  play: inTestRunner(playRich),
};

export const CSSRichOptions: Story = {
  name: 'CSS — Rich options (avatars)',
  parameters: { tailwind: false },
  args: {
    helperText: 'Type @ to mention a teammate',
    options: RICH_PEOPLE,
    outerClass: 'css-mention-rich',
  },
  render: (args) => html`
    <style>
      .css-mention-rich {
        display: flex;
        flex-direction: column;
        gap: 6px;
        max-width: 448px;
      }
      .css-mention-rich empty-tortilla-label [data-empty-tortilla-component-name='label'] {
        display: block;
        margin-bottom: 6px;
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        color: var(--demo-fg);
      }
      .css-mention-rich [data-part='input'] {
        display: block;
        width: 100%;
        box-sizing: border-box;
        margin: 0;
        padding: 8px 12px;
        font: inherit;
        font-size: 14px;
        line-height: 1.625;
        color: var(--demo-fg);
        background: var(--demo-surface);
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        resize: vertical;
      }
      .css-mention-rich [data-part='input']::placeholder {
        color: var(--demo-fg-subtle);
      }
      .css-mention-rich [data-part='input']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .css-mention-rich [data-part='input'][data-state='invalid'] {
        border-color: var(--demo-danger);
      }
      .css-mention-rich [data-part='input'][data-state='readonly'] {
        background: var(--demo-subtle);
      }
      .css-mention-rich [data-part='input'][data-state='disabled'] {
        opacity: 0.5;
        cursor: not-allowed;
      }
      /* The listbox's own list element sits inside the listbox part's box. */
      .css-mention-rich [data-part='listbox'] [role='listbox'] {
        margin: 0;
        padding: 0;
      }
      .css-mention-rich [data-part='listbox'] {
        box-sizing: border-box;
        margin: 4px 0 0;
        padding: 4px;
        list-style: none;
        width: 256px;
        max-width: calc(100vw - 32px);
        background: var(--demo-surface);
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        box-shadow: var(--demo-shadow);
        z-index: 10;
      }
      .css-mention-rich [data-part='option'] {
        display: flex;
        align-items: center;
        padding: 8px 12px;
        border-radius: var(--demo-radius);
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg);
        cursor: pointer;
      }
      .css-mention-rich [data-part='option'][data-state='active'] {
        background: var(--demo-muted);
      }
      .css-mention-rich [data-part='option'][data-state='disabled'] {
        color: var(--demo-fg-disabled);
        cursor: not-allowed;
      }
      .css-mention-rich .person {
        display: flex;
        align-items: center;
        gap: 10px;
      }
      .css-mention-rich [data-empty-tortilla-component-name='avatar'] {
        display: grid;
        place-items: center;
        flex-shrink: 0;
        width: 28px;
        height: 28px;
        border-radius: 9999px;
        background: var(--demo-emphasis);
        color: var(--demo-fg);
        font-size: 12px;
        font-weight: 600;
      }
      .css-mention-rich .who {
        display: grid;
        line-height: 1.25;
      }
      .css-mention-rich .role {
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .css-mention-rich [data-part='helper'] {
        display: block;
        margin-top: 6px;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .css-mention-rich [data-part='error'] {
        display: block;
        margin-top: 6px;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-danger-fg);
      }
      .css-mention-rich
        empty-tortilla-label
        [data-empty-tortilla-component-name='label'][data-state='disabled'] {
        color: var(--demo-fg-disabled);
      }
    </style>
    ${renderRich(args)}
  `,
  play: inTestRunner(playRich),
};
