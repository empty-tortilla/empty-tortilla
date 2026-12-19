import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { ref } from 'lit/directives/ref.js';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Form/Combobox',
  component: 'empty-tortilla-combobox',
  tags: ['autodocs'],
  args: {
    live: 'polite',
    errorLive: 'polite',
    filterMode: 'contains',
    allowCustomValue: false,
    multiple: false,
    openOnFocus: false,
    loading: false,
    loadingText: 'Loading…',
    highlightMatches: false,
    deselectedAnnouncement: '{label} removed',
    createLabel: 'Create “{label}”',
    createdAnnouncement: '{label} created',
    removeLabel: 'Remove {label}',
    chipsLabel: '{label} selected values',
    chipHint: 'Delete or Backspace removes the value',
    selectionHint: 'Arrow back from the start of the field to reach the selected values',
    autocomplete: 'off',
    caseSensitive: false,
    clearLabel: 'Clear selection',
    clearable: false,
    closeLabel: 'Close options',
    diacriticInsensitive: false,
    disableAnimations: false,
    disabled: false,
    emptyText: 'No options',
    hideTriggerButton: false,
    invalid: false,
    label: 'Fruit',
    multiTerm: false,
    openLabel: 'Open options',
    placeholder: 'Choose a fruit',
    placement: 'bottom-start',
    readonly: false,
    required: false,
    requiredMessage: 'Select an option',
    virtualize: false,
    selectedAnnouncement: '{label} selected',
    // The count said once typing pauses; one text, or one per plural form.
    resultsLabel: { one: '{count} result', other: '{count} results' },
    clearedAnnouncement: 'Selection cleared',
    strategy: 'absolute',
    offset: 8,
    onEmptyTortillaComboboxChange: fn(),
    onEmptyTortillaComboboxInputChange: fn(),
    onEmptyTortillaComboboxOpen: fn(),
    onEmptyTortillaComboboxClose: fn(),
  },
  argTypes: {
    live: { control: 'select', options: ['polite', 'assertive', 'off'] },
    errorLive: { control: 'select', options: ['polite', 'assertive', 'off'] },
    options: { control: 'object' },
    // Built-in string modes only — Controls can't represent a function value. Stories
    // demonstrating a custom-function filterMode entry set it directly in their own
    // args/render instead, bypassing this control (same pattern as data-table's renderCell).
    // 'none' is deliberately excluded — composing it with real modes isn't meaningful; it's
    // demonstrated via the dedicated AsyncFilter story, which sets it directly in its args.
    filterMode: {
      control: 'multi-select',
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
    diacriticInsensitive: { control: 'boolean' },
    caseSensitive: { control: 'boolean' },
    multiTerm: { control: 'boolean' },
    minQueryLength: { control: 'number' },
    maxResults: { control: 'number' },
    placement: {
      control: 'select',
      options: ['bottom-start', 'bottom', 'bottom-end', 'top-start', 'top', 'top-end'],
    },
    label: { control: 'text' },
    placeholder: { control: 'text' },
    helperText: { control: 'text' },
    errorText: { control: 'text' },
    disabled: { control: 'boolean' },
    readonly: { control: 'boolean' },
    invalid: { control: 'boolean' },
    clearable: { control: 'boolean' },
    value: { control: 'text' },
    defaultValue: { control: 'object' },
    inputValue: { control: 'text' },
    inputId: { control: 'text' },
    disableAnimations: { control: 'boolean' },
    outerClass: { control: 'text' },
    labelClass: { control: 'text' },
    inputWrapperClass: { control: 'text' },
    inputClass: { control: 'text' },
    clearButtonClass: { control: 'text' },
    triggerButtonClass: { control: 'text' },
    chevronClass: { control: 'text' },
    panelClass: { control: 'text' },
    optionClass: { control: 'text' },
    emptyClass: { control: 'text' },
    promptClass: { control: 'text' },
    helperClass: { control: 'text' },
    errorClass: { control: 'text' },
    allowCustomValue: { control: 'boolean' },
    hideTriggerButton: { control: 'boolean' },
    name: { control: 'text' },
    required: { control: 'boolean' },
    requiredMessage: { control: 'text' },
    ariaLabel: { control: 'text' },
    ariaLabelledby: { control: 'text' },
    virtualize: { control: 'boolean' },
    open: { control: 'boolean' },
    defaultOpen: { control: 'boolean' },
    autocomplete: { control: 'text' },
    clearLabel: { control: 'text' },
    openLabel: { control: 'text' },
    closeLabel: { control: 'text' },
    selectedAnnouncement: { control: 'text' },
    resultsLabel: { control: 'object' },
    // Unset: the page's language (the closest `lang`), for the count's digits.
    locale: { control: 'text' },
    clearedAnnouncement: { control: 'text' },
    emptyText: { control: 'text' },
    strategy: { control: 'inline-radio', options: ['absolute', 'fixed'] },
    offset: { control: 'number' },
    zIndex: { control: 'number' },
    multiple: { control: 'boolean' },
    openOnFocus: { control: 'boolean' },
    loading: { control: 'boolean' },
    loadingText: { control: 'text' },
    promptText: { control: 'text' },
    highlightMatches: { control: 'boolean' },
    deselectedAnnouncement: { control: 'text' },
    createLabel: { control: 'text' },
    createdAnnouncement: { control: 'text' },
    removeLabel: { control: 'text' },
    chipsLabel: { control: 'text' },
    chipHint: { control: 'text' },
    selectionHint: { control: 'text' },
    loadingClass: { control: 'text' },
    groupClass: { control: 'text' },
    matchClass: { control: 'text' },
    chipClass: { control: 'text' },
    chipRemoveClass: { control: 'text' },
    createLabelClass: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

const FRUITS = ['Apple', 'Banana', 'Cherry', 'Date', 'Elderberry', 'Fig', 'Grape'];

/** Every prop bound through args so any story's Controls panel works. */
const renderCombobox = (args: Record<string, any>) => html`
  <empty-tortilla-combobox
    .live=${args.live ?? 'polite'}
    .errorLive=${args.errorLive ?? 'polite'}
    .label=${args.label ?? 'Fruit'}
    .placeholder=${args.placeholder ?? 'Choose a fruit'}
    .value=${args.value}
    .defaultValue=${args.defaultValue}
    .inputValue=${args.inputValue}
    .helperText=${args.helperText}
    .errorText=${args.errorText}
    ?disabled=${Boolean(args.disabled)}
    ?readonly=${Boolean(args.readonly)}
    ?invalid=${Boolean(args.invalid)}
    ?clearable=${Boolean(args.clearable)}
    .filterMode=${args.filterMode}
    ?diacritic-insensitive=${Boolean(args.diacriticInsensitive)}
    ?case-sensitive=${Boolean(args.caseSensitive)}
    ?multi-term=${Boolean(args.multiTerm)}
    .minQueryLength=${args.minQueryLength}
    .maxResults=${args.maxResults}
    .placement=${args.placement}
    .inputId=${args.inputId}
    ?disable-animations=${Boolean(args.disableAnimations)}
    .outerClass=${args.outerClass}
    .labelClass=${args.labelClass}
    .inputWrapperClass=${args.inputWrapperClass}
    .inputClass=${args.inputClass}
    .clearButtonClass=${args.clearButtonClass}
    .triggerButtonClass=${args.triggerButtonClass}
    .chevronClass=${args.chevronClass}
    .panelClass=${args.panelClass}
    .optionClass=${args.optionClass}
    .emptyClass=${args.emptyClass}
    .promptClass=${args.promptClass}
    .helperClass=${args.helperClass}
    .errorClass=${args.errorClass}
    @emptyTortillaComboboxChange="${args.onEmptyTortillaComboboxChange}"
    @emptyTortillaComboboxInputChange="${args.onEmptyTortillaComboboxInputChange}"
    @emptyTortillaComboboxOpen="${args.onEmptyTortillaComboboxOpen}"
    @emptyTortillaComboboxClose="${args.onEmptyTortillaComboboxClose}"
    .allowCustomValue=${Boolean(args.allowCustomValue)}
    .hideTriggerButton=${Boolean(args.hideTriggerButton)}
    .name=${args.name}
    .required=${Boolean(args.required)}
    .autocomplete=${args.autocomplete ?? 'off'}
    .clearLabel=${args.clearLabel ?? 'Clear selection'}
    .openLabel=${args.openLabel ?? 'Open options'}
    .closeLabel=${args.closeLabel ?? 'Close options'}
    .selectedAnnouncement=${args.selectedAnnouncement ?? '{label} selected'}
    .resultsLabel=${args.resultsLabel ?? { one: '{count} result', other: '{count} results' }}
    .locale=${args.locale}
    .clearedAnnouncement=${args.clearedAnnouncement ?? 'Selection cleared'}
    .emptyText=${args.emptyText ?? 'No options'}
    .strategy=${args.strategy ?? 'absolute'}
    .offset=${args.offset ?? 8}
    .zIndex=${args.zIndex}
    .requiredMessage=${args.requiredMessage ?? 'Select an option'}
    .ariaLabel=${args.ariaLabel}
    .ariaLabelledby=${args.ariaLabelledby}
    .virtualize=${Boolean(args.virtualize)}
    .open=${Boolean(args.open)}
    .defaultOpen=${args.defaultOpen}
    ?multiple=${Boolean(args.multiple)}
    ?open-on-focus=${Boolean(args.openOnFocus)}
    ?loading=${Boolean(args.loading)}
    .loadingText=${args.loadingText ?? 'Loading…'}
    .promptText=${args.promptText}
    ?highlight-matches=${Boolean(args.highlightMatches)}
    .deselectedAnnouncement=${args.deselectedAnnouncement ?? '{label} removed'}
    .createLabel=${args.createLabel ?? 'Create “{label}”'}
    .createdAnnouncement=${args.createdAnnouncement ?? '{label} created'}
    .removeLabel=${args.removeLabel ?? 'Remove {label}'}
    .chipsLabel=${args.chipsLabel ?? '{label} selected values'}
    .chipHint=${args.chipHint ?? 'Delete or Backspace removes the value'}
    .selectionHint=${args.selectionHint ??
    'Arrow back from the start of the field to reach the selected values'}
    .loadingClass=${args.loadingClass}
    .groupClass=${args.groupClass}
    .matchClass=${args.matchClass}
    .chipClass=${args.chipClass}
    .chipRemoveClass=${args.chipRemoveClass}
    .createLabelClass=${args.createLabelClass}
    .options=${args.options}
  >
    ${FRUITS.map(
      (f) =>
        html`<empty-tortilla-combobox-option
          value="${f.toLowerCase()}"
          label="${f}"
        ></empty-tortilla-combobox-option>`,
    )}
  </empty-tortilla-combobox>
`;

// ── Default ────────────────────────────────────────────────────────────────

export const Default: Story = {
  args: { label: 'Fruit', placeholder: 'Choose a fruit' },
  render: (args) => renderCombobox(args),
  play: inTestRunner(async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole('combobox');
    await userEvent.click(input);
    expect(args.onEmptyTortillaComboboxOpen).toHaveBeenCalledOnce();
    await waitFor(() => {
      expect(canvasElement.querySelector('[data-part="listbox"]')).not.toHaveAttribute('hidden');
    });
  }),
};

// ── With empty state ─────────────────────────────────────────────────────────

/**
 * An empty-state component in the `empty` slot replaces the plain "No options" text. Type
 * something no fruit contains, such as "xyz", to see it.
 */
export const WithEmptyState: Story = {
  args: { label: 'Fruit', placeholder: 'Type "xyz" to see the empty state' },
  render: (args) => html`
    <empty-tortilla-combobox
      .live=${args.live ?? 'polite'}
      .errorLive=${args.errorLive ?? 'polite'}
      .label=${args.label ?? 'Fruit'}
      .placeholder=${args.placeholder ?? 'Choose a fruit'}
      .value=${args.value}
      .defaultValue=${args.defaultValue}
      .inputValue=${args.inputValue}
      .helperText=${args.helperText}
      .errorText=${args.errorText}
      ?disabled=${Boolean(args.disabled)}
      ?readonly=${Boolean(args.readonly)}
      ?invalid=${Boolean(args.invalid)}
      ?clearable=${Boolean(args.clearable)}
      .filterMode=${args.filterMode}
      ?diacritic-insensitive=${Boolean(args.diacriticInsensitive)}
      ?case-sensitive=${Boolean(args.caseSensitive)}
      ?multi-term=${Boolean(args.multiTerm)}
      .minQueryLength=${args.minQueryLength}
      .maxResults=${args.maxResults}
      .placement=${args.placement}
      .inputId=${args.inputId}
      ?disable-animations=${Boolean(args.disableAnimations)}
      .outerClass=${args.outerClass}
      .labelClass=${args.labelClass}
      .inputWrapperClass=${args.inputWrapperClass}
      .inputClass=${args.inputClass}
      .clearButtonClass=${args.clearButtonClass}
      .triggerButtonClass=${args.triggerButtonClass}
      .chevronClass=${args.chevronClass}
      .panelClass=${args.panelClass}
      .optionClass=${args.optionClass}
      .emptyClass=${args.emptyClass}
      .promptClass=${args.promptClass}
      .helperClass=${args.helperClass}
      .errorClass=${args.errorClass}
      @emptyTortillaComboboxChange="${args.onEmptyTortillaComboboxChange}"
      @emptyTortillaComboboxInputChange="${args.onEmptyTortillaComboboxInputChange}"
      @emptyTortillaComboboxOpen="${args.onEmptyTortillaComboboxOpen}"
      @emptyTortillaComboboxClose="${args.onEmptyTortillaComboboxClose}"
      .allowCustomValue=${Boolean(args.allowCustomValue)}
      .hideTriggerButton=${Boolean(args.hideTriggerButton)}
      .name=${args.name}
      .required=${Boolean(args.required)}
      .autocomplete=${args.autocomplete ?? 'off'}
      .clearLabel=${args.clearLabel ?? 'Clear selection'}
      .openLabel=${args.openLabel ?? 'Open options'}
      .closeLabel=${args.closeLabel ?? 'Close options'}
      .selectedAnnouncement=${args.selectedAnnouncement ?? '{label} selected'}
      .resultsLabel=${args.resultsLabel ?? { one: '{count} result', other: '{count} results' }}
      .locale=${args.locale}
      .clearedAnnouncement=${args.clearedAnnouncement ?? 'Selection cleared'}
      .emptyText=${args.emptyText ?? 'No options'}
      .strategy=${args.strategy ?? 'absolute'}
      .offset=${args.offset ?? 8}
      .zIndex=${args.zIndex}
      .requiredMessage=${args.requiredMessage ?? 'Select an option'}
      .ariaLabel=${args.ariaLabel}
      .ariaLabelledby=${args.ariaLabelledby}
      .virtualize=${Boolean(args.virtualize)}
      .open=${Boolean(args.open)}
      .defaultOpen=${args.defaultOpen}
      ?multiple=${Boolean(args.multiple)}
      ?open-on-focus=${Boolean(args.openOnFocus)}
      ?loading=${Boolean(args.loading)}
      .loadingText=${args.loadingText ?? 'Loading…'}
      .promptText=${args.promptText}
      ?highlight-matches=${Boolean(args.highlightMatches)}
      .deselectedAnnouncement=${args.deselectedAnnouncement ?? '{label} removed'}
      .createLabel=${args.createLabel ?? 'Create “{label}”'}
      .createdAnnouncement=${args.createdAnnouncement ?? '{label} created'}
      .removeLabel=${args.removeLabel ?? 'Remove {label}'}
      .chipsLabel=${args.chipsLabel ?? '{label} selected values'}
      .chipHint=${args.chipHint ?? 'Delete or Backspace removes the value'}
      .selectionHint=${args.selectionHint ??
      'Arrow back from the start of the field to reach the selected values'}
      .loadingClass=${args.loadingClass}
      .groupClass=${args.groupClass}
      .matchClass=${args.matchClass}
      .chipClass=${args.chipClass}
      .chipRemoveClass=${args.chipRemoveClass}
      .createLabelClass=${args.createLabelClass}
      .options=${args.options}
    >
      ${FRUITS.map(
        (f) =>
          html`<empty-tortilla-combobox-option
            value="${f.toLowerCase()}"
            label="${f}"
          ></empty-tortilla-combobox-option>`,
      )}
      <empty-tortilla-empty-state
        slot="empty"
        heading="No matches"
        description="Try a different search."
      >
      </empty-tortilla-empty-state>
    </empty-tortilla-combobox>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole('combobox');
    await userEvent.click(input);
    await userEvent.type(input, 'zzz-no-match');
    await waitFor(() => {
      expect(
        canvasElement.querySelector('empty-tortilla-empty-state [data-part="title"]'),
      ).toHaveTextContent('No matches');
    });
  }),
};

// ── Async Filter ──────────────────────────────────────────────────────────

// The fake server, shared with the styled Async pair further down.
const AIRPORTS = [
  'Amsterdam Schiphol (AMS)',
  'Athens (ATH)',
  'Barcelona El Prat (BCN)',
  'Berlin Brandenburg (BER)',
  'Copenhagen (CPH)',
  'Dublin (DUB)',
  'Lisbon (LIS)',
  'London Heathrow (LHR)',
  'Madrid Barajas (MAD)',
  'Paris Charles de Gaulle (CDG)',
  'Rome Fiumicino (FCO)',
  'Tunis Carthage (TUN)',
  'Vienna (VIE)',
  'Zurich (ZRH)',
];

/** A fake server: each keystroke marks the list busy, then answers 700 ms later. */
const asyncSearch = () => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return (e: CustomEvent<{ value: string }>) => {
    const el = e.currentTarget as HTMLElement & { loading?: boolean; options?: string[] };
    const query = e.detail.value.trim().toLowerCase();
    clearTimeout(timer);
    if (!query) {
      el.loading = false;
      el.options = [];
      return;
    }
    el.loading = true;
    timer = setTimeout(() => {
      el.options = AIRPORTS.filter((a) => a.toLowerCase().includes(query));
      el.loading = false;
    }, 700);
  };
};

const asyncArgs = {
  label: 'Airport',
  placeholder: 'Search airports…',
  filterMode: 'none',
  openOnFocus: true,
  highlightMatches: false,
  promptText: 'Type a city or an airport code',
  loadingText: 'Searching airports…',
  emptyText: 'No airport matches',
  hideTriggerButton: true,
  options: [],
};

const playAsync = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const input = canvas.getByRole('combobox');
  await userEvent.click(input);
  // By part, not by text: the prompt is announced politely as well, so the same words are
  // also in the visually hidden status region.
  await waitFor(() => {
    const prompt = canvasElement.querySelector('[data-part="prompt"]');
    expect(prompt).toBeVisible();
    expect(prompt).toHaveTextContent('Type a city or an airport code');
  });
  await userEvent.type(input, 'lis');
  await waitFor(() => expect(canvas.getByRole('option', { name: 'Lisbon (LIS)' })).toBeVisible(), {
    timeout: 3000,
  });
};

/**
 * Filtering done by a server instead of the browser. `filterMode: 'none'` shows the options as
 * given; the page listens for typing, sets `loading`, and replaces `options` with the answer.
 * Here a fake server answers 700 ms after each keystroke: type "lis" or "par".
 */
export const AsyncFilter: Story = {
  args: { ...asyncArgs },
  render: (args) => renderComboboxOptions(args, { onInputChange: asyncSearch() }),
  play: inTestRunner(playAsync),
};

// ── Fuzzy ─────────────────────────────────────────────────────────────────

/** Matches letters in order with gaps allowed: type "ap", or scattered letters like "cry" for Cherry. */
export const Fuzzy: Story = {
  args: { label: 'Fruit', placeholder: 'Type "cry" for Cherry…', filterMode: 'fuzzy' },
  render: (args) => renderCombobox(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole('combobox');
    await userEvent.click(input);
    await userEvent.type(input, 'cry');
    await waitFor(() => {
      const options = canvasElement.querySelectorAll('[data-part="option"]');
      expect(options.length).toBeGreaterThan(0);
      expect(Array.from(options).some((o) => o.textContent?.includes('Cherry'))).toBe(true);
    });
  }),
};

// ── Composed Modes ────────────────────────────────────────────────────────

/**
 * `filterMode` takes a list of modes; an option shows if any of them matches, and better matches
 * rank first. Type "ap": Apple starts with it, Grape only matches fuzzily (a…p), so Apple leads.
 */
export const ComposedModes: Story = {
  args: { label: 'Fruit', placeholder: 'Type "ap"' },
  argTypes: {
    filterMode: {
      control: false,
      description: 'An array of modes — set by this story itself, not by Controls.',
    },
  },
  render: (args) =>
    renderCombobox({ ...args, filterMode: ['startsWith', 'acronym', 'fuzzy'] as any }),
};

// ── Mixed Custom Function ───────────────────────────────────────────────────

/**
 * A function of your own is just another entry in the `filterMode` list, mixed freely with the
 * built-in mode names. Here it makes "z" match Fig, which no built-in mode would.
 */
export const MixedCustomFn: Story = {
  args: { label: 'Fruit', placeholder: 'Type "z" to also match Fig via the custom fn…' },
  argTypes: {
    filterMode: {
      control: false,
      description: 'A function entry — set by this story itself, not by Controls.',
    },
  },
  render: (args) =>
    renderCombobox({
      ...args,
      filterMode: [
        'startsWith',
        (option: { value: string; label: string }, query: string) =>
          option.value === 'fig' && query.toLowerCase() === 'z',
      ] as any,
    }),
};

// ── Clearable ─────────────────────────────────────────────────────────────

export const Clearable: Story = {
  args: { label: 'Fruit', placeholder: 'Choose a fruit', clearable: true },
  render: (args) => renderCombobox(args),
};

// ── Disabled ─────────────────────────────────────────────────────────────

export const Disabled: Story = {
  args: { label: 'Fruit', placeholder: 'Disabled', disabled: true },
  render: (args) => renderCombobox(args),
};

/** A value you can focus, read and copy, but not change: the list does not open. */
export const Readonly: Story = {
  args: { label: 'Fruit', defaultValue: 'cherry', readonly: true },
  render: (args) => renderCombobox(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const host = canvasElement.querySelector('empty-tortilla-combobox')!;
    // Read-only is not disabled: the value is locked, the control is not switched off.
    expect(host).toHaveAttribute('readonly');
    expect(
      canvasElement.querySelectorAll('input[disabled], select[disabled], button[disabled]'),
    ).toHaveLength(0);
  }),
};

// ── Invalid ───────────────────────────────────────────────────────────────

export const Invalid: Story = {
  args: {
    label: 'Fruit',
    placeholder: 'Choose a fruit',
    invalid: true,
    errorText: 'Please select a fruit.',
  },
  render: (args) => renderCombobox(args),
};

// ── Creatable ─────────────────────────────────────────────────────────────
// multiple + allowCustomValue: a multi-select that also takes new values. While the text is
// none of the skills, the list ends with a create row (a plus and “Create …”); picking it, or
// Enter with nothing highlighted, adds the text as a chip of its own and announces it. A chip
// whose value is none of the options carries data-custom, which the styled pair draws dashed.
// While it is chosen, a created skill has a row of its own after the suggestions: picking it
// there removes it, as picking a chosen suggestion does.

const SKILLS = [
  'Accessibility',
  'CSS',
  'Design systems',
  'Testing',
  'TypeScript',
  'Web components',
];

const creatableArgs = {
  label: 'Skills',
  placeholder: 'Add a skill…',
  helperText:
    'Pick a suggestion or type a new skill and create it. Backspace removes the last one; picking a chosen skill again removes it.',
  multiple: true,
  allowCustomValue: true,
  clearable: true,
  name: 'skills',
  defaultValue: ['Accessibility', 'TypeScript'],
  options: SKILLS,
};

const playCreatable = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const input = canvas.getByRole('combobox');
  await userEvent.click(input);
  await userEvent.type(input, 'Stencil');
  // The create row comes last, after the suggestions, and says what it does.
  const create = await canvas.findByRole('option', { name: 'Create “Stencil”' });
  expect(create.querySelector('[data-part="create-label"]')).toBeInTheDocument();
  await userEvent.click(create);
  await waitFor(() =>
    expect(canvas.getByRole('button', { name: 'Remove Stencil' })).toBeInTheDocument(),
  );
  expect(input).toHaveValue('');
  // The new value is marked, and the announcer says it was created.
  expect(canvasElement.querySelector('[data-part="chip"][data-custom="true"]')).toHaveTextContent(
    'Stencil',
  );
  await waitFor(() =>
    expect(canvasElement.querySelector('[data-part="announcer"]')).toHaveTextContent(
      'Stencil created',
    ),
  );
  // Text that names a suggestion adds the suggestion; there is nothing to create.
  await userEvent.type(input, 'css');
  await waitFor(() => expect(canvas.queryByRole('option', { name: /Create/ })).toBeNull());
};

/** Type a skill that is not in the list, such as “Stencil”, to see the create row. */
export const Creatable: Story = {
  parameters: { stateMarks: true },
  args: { ...creatableArgs },
  render: (args) => renderComboboxOptions(args),
  play: inTestRunner(playCreatable),
};

// ── The demo theme's field, shared by every Tailwind story below ───────────────────────────
// One wrapper, one popup and one option look, so the pairs read as one design in both themes.
// The wrapper carries the control's state in data-state, so invalid, read-only and disabled are
// styled here too and the Controls panel shows them.

/** The bordered box around the input: the focus outline sits here, the input's own is hidden. */
const TW_WRAPPER =
  'rounded-md border border-line-strong bg-surface focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring data-[state=invalid]:border-danger data-[state=readonly]:bg-subtle data-[state=disabled]:cursor-not-allowed data-[state=disabled]:opacity-50';
const TW_INPUT =
  'border-none bg-transparent text-sm text-fg outline-hidden placeholder:text-fg-subtle disabled:cursor-not-allowed';
/** Clear and open/close: a 24 px target at least, as tall as the field. */
const TW_ICON_BTN =
  'inline-flex min-h-6 min-w-6 cursor-pointer items-center justify-center self-stretch border-none bg-transparent text-fg-muted hover:text-fg disabled:cursor-not-allowed';
const TW_PANEL = 'min-w-full rounded-lg border border-line bg-surface p-1 shadow-md';
/** The empty state has no class of its own in the stories that do not seed emptyClass. */
const TW_PANEL_EMPTY =
  '[&_[data-part=empty]]:px-3 [&_[data-part=empty]]:py-2 [&_[data-part=empty]]:text-sm [&_[data-part=empty]]:text-fg-subtle';
/**
 * The cursor row (keyboard or pointer) is always the muted fill; a selected row is the accent
 * tint, heavier, in the accent text colour — so selection never rests on colour alone.
 */
const TW_OPTION =
  'cursor-pointer rounded-md px-3 py-2 text-sm text-fg data-[state=active]:bg-muted data-[state=selected]:bg-accent-soft data-[state=selected_active]:bg-muted data-[state~=selected]:font-semibold data-[state~=selected]:text-accent-fg data-[state=disabled]:cursor-not-allowed data-[state=disabled]:text-fg-disabled';
const TW_ERROR =
  '[&_[data-part=error]]:mt-1.5 [&_[data-part=error]]:block [&_[data-part=error]]:text-xs [&_[data-part=error]]:text-danger-fg';

// ── Tailwind Styled ────────────────────────────────────────────────────────

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    label: 'Favourite fruit',
    placeholder: 'Search fruits…',
    clearable: true,
    outerClass: `relative inline-flex w-full max-w-72 flex-col gap-1.5 ${TW_ERROR}`,
    labelClass: 'mb-1.5 block text-sm font-medium text-fg',
    inputWrapperClass: `flex h-9 items-center ${TW_WRAPPER}`,
    // min-w-0: the native input's intrinsic size would otherwise push the buttons out of the box.
    inputClass: `h-full min-w-0 flex-1 px-3 ${TW_INPUT}`,
    triggerButtonClass: `px-2 ${TW_ICON_BTN}`,
    clearButtonClass: `px-1 text-sm ${TW_ICON_BTN}`,
    panelClass: `${TW_PANEL} ${TW_PANEL_EMPTY}`,
    optionClass: TW_OPTION,
    helperClass: 'mt-1.5 block text-xs text-fg-subtle',
  },
  render: (args) => renderCombobox(args),
  play: inTestRunner(async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole('combobox');
    await userEvent.click(input);
    expect(args.onEmptyTortillaComboboxOpen).toHaveBeenCalledOnce();
    await waitFor(() => {
      expect(canvasElement.querySelector('[data-part="listbox"]')).not.toHaveAttribute('hidden');
    });
  }),
};

// ── CSS Styled ─────────────────────────────────────────────────────────────

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  args: { label: 'Favourite fruit', placeholder: 'Search fruits…', clearable: true },
  render: (args) => html`
    <style>
      /* Component-name scoped for consistency with this convention, even
         though the collision here is harmless in practice: combobox's
         hidden data-carrier options also carry [data-empty-tortilla-component-name='combobox'], but
         they're always inline display:none, which a stylesheet rule can't
         override anyway. */
      .css-combobox-demo [data-empty-tortilla-component-name='combobox'] {
        position: relative;
        display: inline-flex;
        flex-direction: column;
        gap: 6px;
        box-sizing: border-box;
        width: min(288px, 100%);
        line-height: calc(20 / 14);
      }
      .css-combobox-demo [data-empty-tortilla-component-name='label'] {
        display: block;
        margin-bottom: 6px;
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        color: var(--demo-fg);
      }
      /* The bordered box around the input: the focus outline sits here. */
      .css-combobox-demo [data-part='input-wrapper'] {
        display: flex;
        align-items: center;
        box-sizing: border-box;
        height: 36px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
      }
      .css-combobox-demo [data-part='input-wrapper']:focus-within {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .css-combobox-demo [data-part='input-wrapper'][data-state='invalid'] {
        border-color: var(--demo-danger);
      }
      .css-combobox-demo [data-part='input-wrapper'][data-state='readonly'] {
        background: var(--demo-subtle);
      }
      .css-combobox-demo [data-part='input-wrapper'][data-state='disabled'] {
        opacity: 0.5;
        cursor: not-allowed;
      }
      /* min-width: the native input's intrinsic size would otherwise push the buttons out. */
      .css-combobox-demo [data-part='input'] {
        flex: 1;
        min-width: 0;
        box-sizing: border-box;
        height: 100%;
        margin: 0;
        padding: 0 12px;
        border: none;
        outline: 2px solid transparent;
        background: transparent;
        color: var(--demo-fg);
        font: inherit;
        font-size: 14px;
      }
      .css-combobox-demo [data-part='input']::placeholder {
        color: var(--demo-fg-subtle);
        opacity: 1;
      }
      .css-combobox-demo [data-part='input']:disabled {
        cursor: not-allowed;
      }
      /* Clear and open/close: a 24 px target at least, as tall as the field. */
      .css-combobox-demo [data-part='trigger-button'],
      .css-combobox-demo [data-part='clear-button'] {
        display: inline-flex;
        align-items: center;
        align-self: stretch;
        justify-content: center;
        box-sizing: border-box;
        min-width: 24px;
        min-height: 24px;
        margin: 0;
        padding: 0 8px;
        border: none;
        background: none;
        color: var(--demo-fg-muted);
        font: inherit;
        cursor: pointer;
      }
      .css-combobox-demo [data-part='clear-button'] {
        padding: 0 4px;
        font-size: 14px;
      }
      .css-combobox-demo [data-part='trigger-button']:hover,
      .css-combobox-demo [data-part='clear-button']:hover {
        color: var(--demo-fg);
      }
      .css-combobox-demo [data-part='trigger-button']:disabled {
        color: var(--demo-fg-muted);
        cursor: not-allowed;
      }
      .css-combobox-demo [data-part='listbox'] [data-part='panel'] {
        box-sizing: border-box;
        min-width: 100%;
        padding: 4px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow);
      }
      .css-combobox-demo [data-part='listbox'] ul {
        margin: 0;
        padding: 0;
        list-style: none;
      }
      .css-combobox-demo [data-part='option'] {
        padding: 8px 12px;
        border-radius: var(--demo-radius);
        font-size: 14px;
        color: var(--demo-fg);
        cursor: pointer;
      }
      /* A selected row is the accent tint, heavier, in the accent text colour; the cursor row
         (keyboard or pointer) is always the muted fill, selected or not. */
      .css-combobox-demo [data-part='option'][data-state~='selected'] {
        background: var(--demo-accent-soft);
        color: var(--demo-accent-fg);
        font-weight: 600;
      }
      .css-combobox-demo [data-part='option'][data-state~='active'] {
        background: var(--demo-muted);
      }
      .css-combobox-demo [data-part='option'][data-state='disabled'] {
        color: var(--demo-fg-disabled);
        cursor: not-allowed;
      }
      .css-combobox-demo [data-part='empty'] {
        padding: 8px 12px;
        font-size: 14px;
        color: var(--demo-fg-subtle);
      }
      .css-combobox-demo [data-part='helper'] {
        display: block;
        margin-top: 6px;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .css-combobox-demo [data-part='error'] {
        display: block;
        margin-top: 6px;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-danger-fg);
      }
    </style>
    <div class="css-combobox-demo">${renderCombobox(args)}</div>
  `,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole('combobox');
    await userEvent.click(input);
    expect(args.onEmptyTortillaComboboxOpen).toHaveBeenCalledOnce();
    await waitFor(() => {
      expect(canvasElement.querySelector('[data-part="listbox"]')).not.toHaveAttribute('hidden');
    });
  }),
};

// ── Pairs: timezone picker, power search ────────────────────────────────────────
// Both render the combobox with every prop bound and no slotted children: the options come
// through the `options` prop. The data and the token logic are the stories'.

const renderComboboxOptions = (
  args: Record<string, any>,
  extra: Record<string, unknown> = {},
) => html`
  <empty-tortilla-combobox
    .live=${args.live ?? 'polite'}
    .errorLive=${args.errorLive ?? 'polite'}
    .label=${args.label ?? 'Fruit'}
    .placeholder=${args.placeholder ?? 'Choose a fruit'}
    .value=${args.value}
    .defaultValue=${args.defaultValue}
    .inputValue=${args.inputValue}
    .helperText=${args.helperText}
    .errorText=${args.errorText}
    ?disabled=${Boolean(args.disabled)}
    ?readonly=${Boolean(args.readonly)}
    ?invalid=${Boolean(args.invalid)}
    ?clearable=${Boolean(args.clearable)}
    .filterMode=${args.filterMode}
    ?diacritic-insensitive=${Boolean(args.diacriticInsensitive)}
    ?case-sensitive=${Boolean(args.caseSensitive)}
    ?multi-term=${Boolean(args.multiTerm)}
    .minQueryLength=${args.minQueryLength}
    .maxResults=${args.maxResults}
    .placement=${args.placement}
    .inputId=${args.inputId}
    ?disable-animations=${Boolean(args.disableAnimations)}
    .outerClass=${args.outerClass}
    .labelClass=${args.labelClass}
    .inputWrapperClass=${args.inputWrapperClass}
    .inputClass=${args.inputClass}
    .clearButtonClass=${args.clearButtonClass}
    .triggerButtonClass=${args.triggerButtonClass}
    .chevronClass=${args.chevronClass}
    .panelClass=${args.panelClass}
    .optionClass=${args.optionClass}
    .emptyClass=${args.emptyClass}
    .promptClass=${args.promptClass}
    .helperClass=${args.helperClass}
    .errorClass=${args.errorClass}
    @emptyTortillaComboboxChange="${extra.onChange ?? args.onEmptyTortillaComboboxChange}"
    @emptyTortillaComboboxInputChange="${extra.onInputChange ??
    args.onEmptyTortillaComboboxInputChange}"
    @emptyTortillaComboboxOpen="${args.onEmptyTortillaComboboxOpen}"
    @emptyTortillaComboboxClose="${args.onEmptyTortillaComboboxClose}"
    .allowCustomValue=${Boolean(args.allowCustomValue)}
    .hideTriggerButton=${Boolean(args.hideTriggerButton)}
    .name=${args.name}
    .required=${Boolean(args.required)}
    .autocomplete=${args.autocomplete ?? 'off'}
    .clearLabel=${args.clearLabel ?? 'Clear selection'}
    .openLabel=${args.openLabel ?? 'Open options'}
    .closeLabel=${args.closeLabel ?? 'Close options'}
    .selectedAnnouncement=${args.selectedAnnouncement ?? '{label} selected'}
    .resultsLabel=${args.resultsLabel ?? { one: '{count} result', other: '{count} results' }}
    .locale=${args.locale}
    .clearedAnnouncement=${args.clearedAnnouncement ?? 'Selection cleared'}
    .emptyText=${args.emptyText ?? 'No options'}
    .strategy=${args.strategy ?? 'absolute'}
    .offset=${args.offset ?? 8}
    .zIndex=${args.zIndex}
    .requiredMessage=${args.requiredMessage ?? 'Select an option'}
    .ariaLabel=${args.ariaLabel}
    .ariaLabelledby=${args.ariaLabelledby}
    .virtualize=${Boolean(args.virtualize)}
    .open=${Boolean(args.open)}
    .defaultOpen=${args.defaultOpen}
    ?multiple=${Boolean(args.multiple)}
    ?open-on-focus=${Boolean(args.openOnFocus)}
    ?loading=${Boolean(args.loading)}
    .loadingText=${args.loadingText ?? 'Loading…'}
    .promptText=${args.promptText}
    ?highlight-matches=${Boolean(args.highlightMatches)}
    .deselectedAnnouncement=${args.deselectedAnnouncement ?? '{label} removed'}
    .createLabel=${args.createLabel ?? 'Create “{label}”'}
    .createdAnnouncement=${args.createdAnnouncement ?? '{label} created'}
    .removeLabel=${args.removeLabel ?? 'Remove {label}'}
    .chipsLabel=${args.chipsLabel ?? '{label} selected values'}
    .chipHint=${args.chipHint ?? 'Delete or Backspace removes the value'}
    .selectionHint=${args.selectionHint ??
    'Arrow back from the start of the field to reach the selected values'}
    .loadingClass=${args.loadingClass}
    .groupClass=${args.groupClass}
    .matchClass=${args.matchClass}
    .chipClass=${args.chipClass}
    .chipRemoveClass=${args.chipRemoveClass}
    .createLabelClass=${args.createLabelClass}
    .options=${args.options}
    ${ref(extra.ref as never)}
  ></empty-tortilla-combobox>
`;

// -- Timezone picker ---------------------------------------------------------------------

const TIMEZONE_FALLBACK = [
  'Africa/Tunis',
  'America/Los_Angeles',
  'America/New_York',
  'America/Sao_Paulo',
  'Asia/Kolkata',
  'Asia/Tokyo',
  'Australia/Sydney',
  'Europe/London',
  'Europe/Paris',
  'Pacific/Auckland',
  'UTC',
];

/** The zone's current UTC offset, from Intl; blank where the runtime cannot say. */
const utcOffset = (timeZone: string): string => {
  try {
    const part = new Intl.DateTimeFormat('en', { timeZone, timeZoneName: 'shortOffset' })
      .formatToParts(new Date())
      .find((p) => p.type === 'timeZoneName')?.value;
    return part === 'GMT' ? 'UTC+0' : (part ?? '').replace('GMT', 'UTC');
  } catch {
    return '';
  }
};

const timezoneOptions = (): { value: string; label: string }[] => {
  let zones: string[] = TIMEZONE_FALLBACK;
  try {
    const supported = (Intl as any).supportedValuesOf?.('timeZone') as string[] | undefined;
    if (supported?.length) zones = supported;
  } catch {
    // Older runtimes: the fallback list stands.
  }
  return zones.map((tz) => {
    const offset = utcOffset(tz);
    return {
      value: tz,
      label: offset ? `${tz.replace(/_/g, ' ')} (${offset})` : tz.replace(/_/g, ' '),
    };
  });
};

const timezonePlay = async ({ args, canvasElement }: { args: any; canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const input = canvas.getByRole('combobox');
  await userEvent.click(input);
  await userEvent.type(input, 'Europe/Paris');
  const option = await canvas.findByRole('option', { name: /Europe\/Paris/ });
  // The secondary text is the zone's offset from UTC.
  expect(option).toHaveTextContent(/\(UTC[+-−]\d/);
  await userEvent.click(option);
  await waitFor(() =>
    expect(args.onEmptyTortillaComboboxChange).toHaveBeenCalledWith(
      expect.objectContaining({ detail: 'Europe/Paris' }),
    ),
  );
};

const timezoneArgs = {
  label: 'Time zone',
  placeholder: 'Search a city or region…',
  helperText: 'Offsets are as of today · the list scrolls',
  maxResults: undefined,
  clearable: true,
  options: timezoneOptions(),
};

export const TailwindTimezonePicker: Story = {
  name: 'Tailwind — Timezone picker',
  parameters: { tailwind: true },
  args: {
    ...TailwindStyled.args,
    ...timezoneArgs,
    outerClass: `relative inline-flex w-full max-w-80 flex-col gap-1.5 ${TW_ERROR}`,
    // The listbox scrolls its options: every zone is offered, capped in height, not in count.
    // The scroll sits on the listbox itself, not the panel, so the scroller is the widget the
    // arrow keys drive and the list never runs past the panel's edge.
    panelClass: `${TW_PANEL} ${TW_PANEL_EMPTY} [&_ul]:m-0 [&_ul]:list-none [&_ul]:p-0 [&_[role=listbox]]:max-h-60 [&_[role=listbox]]:overflow-y-auto [&_[role=listbox]]:overscroll-contain`,
    optionClass: `flex justify-between gap-3 ${TW_OPTION}`,
  },
  render: (args) => renderComboboxOptions(args),
  play: inTestRunner(timezonePlay),
};

export const CSSTimezonePicker: Story = {
  name: 'CSS — Timezone picker',
  parameters: { tailwind: false },
  args: { ...timezoneArgs },
  render: (args) => html`
    <style>
      .tz-demo [data-empty-tortilla-component-name='combobox'] {
        position: relative;
        display: inline-flex;
        flex-direction: column;
        gap: 6px;
        box-sizing: border-box;
        width: min(320px, 100%);
        line-height: calc(20 / 14);
      }
      .tz-demo [data-empty-tortilla-component-name='label'] {
        display: block;
        margin-bottom: 6px;
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        color: var(--demo-fg);
      }
      /* The bordered box around the input: the focus outline sits here. */
      .tz-demo [data-part='input-wrapper'] {
        display: flex;
        align-items: center;
        box-sizing: border-box;
        height: 36px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
      }
      .tz-demo [data-part='input-wrapper']:focus-within {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .tz-demo [data-part='input-wrapper'][data-state='invalid'] {
        border-color: var(--demo-danger);
      }
      .tz-demo [data-part='input-wrapper'][data-state='readonly'] {
        background: var(--demo-subtle);
      }
      .tz-demo [data-part='input-wrapper'][data-state='disabled'] {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .tz-demo [data-part='input'] {
        flex: 1;
        min-width: 0;
        box-sizing: border-box;
        height: 100%;
        margin: 0;
        padding: 0 12px;
        border: none;
        outline: 2px solid transparent;
        background: transparent;
        color: var(--demo-fg);
        font: inherit;
        font-size: 14px;
      }
      .tz-demo [data-part='input']::placeholder {
        color: var(--demo-fg-subtle);
        opacity: 1;
      }
      .tz-demo [data-part='input']:disabled {
        cursor: not-allowed;
      }
      /* Clear and open/close: a 24 px target at least, as tall as the field. */
      .tz-demo [data-part='trigger-button'],
      .tz-demo [data-part='clear-button'] {
        display: inline-flex;
        align-items: center;
        align-self: stretch;
        justify-content: center;
        box-sizing: border-box;
        min-width: 24px;
        min-height: 24px;
        margin: 0;
        padding: 0 8px;
        border: none;
        background: none;
        color: var(--demo-fg-muted);
        font: inherit;
        cursor: pointer;
      }
      .tz-demo [data-part='clear-button'] {
        padding: 0 4px;
        font-size: 14px;
      }
      .tz-demo [data-part='trigger-button']:hover,
      .tz-demo [data-part='clear-button']:hover {
        color: var(--demo-fg);
      }
      .tz-demo [data-part='trigger-button']:disabled {
        color: var(--demo-fg-muted);
        cursor: not-allowed;
      }
      .tz-demo [data-part='listbox'] [data-part='panel'] {
        box-sizing: border-box;
        min-width: 100%;
        padding: 4px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow);
      }
      .tz-demo [data-part='listbox'] ul {
        margin: 0;
        padding: 0;
        list-style: none;
      }
      /* The listbox scrolls its options: every zone is offered, capped in height, not in count.
         The scroll sits on the listbox itself, not the panel, so the scroller is the widget the
         arrow keys drive and the list never runs past the panel's edge. */
      .tz-demo [data-part='listbox'] [role='listbox'] {
        max-height: 240px;
        overflow-y: auto;
        overscroll-behavior: contain;
      }
      .tz-demo [data-part='option'] {
        padding: 8px 12px;
        border-radius: var(--demo-radius);
        font-size: 14px;
        color: var(--demo-fg);
        cursor: pointer;
      }
      /* A selected row is the accent tint, heavier, in the accent text colour; the cursor row
         (keyboard or pointer) is always the muted fill, selected or not. */
      .tz-demo [data-part='option'][data-state~='selected'] {
        background: var(--demo-accent-soft);
        color: var(--demo-accent-fg);
        font-weight: 600;
      }
      .tz-demo [data-part='option'][data-state~='active'] {
        background: var(--demo-muted);
      }
      .tz-demo [data-part='option'][data-state='disabled'] {
        color: var(--demo-fg-disabled);
        cursor: not-allowed;
      }
      .tz-demo [data-part='empty'] {
        padding: 8px 12px;
        font-size: 14px;
        color: var(--demo-fg-subtle);
      }
      .tz-demo [data-part='helper'] {
        display: block;
        margin-top: 6px;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .tz-demo [data-part='error'] {
        display: block;
        margin-top: 6px;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-danger-fg);
      }
    </style>
    <div class="tz-demo">${renderComboboxOptions(args)}</div>
  `,
  play: inTestRunner(timezonePlay),
};

// -- Power search -------------------------------------------------------------------------
// A search box that understands `key:value` filters, the way issue trackers do. The tag input
// holds the query as tokens: a `key:value` token narrows on one field, a plain token is a
// free-text term matched against the title. The combobox beside it is the guided way to add a
// filter — it offers the keys, then the values of the chosen key, and each pick lands as one
// token; the key chips under the box drop `key:` into the input for typing the value; typing
// `status:open` straight into the box works too. The result table re-filters a small set of
// issues on every change, so the effect of each token is visible. Story-side only: the
// components receive nothing new.

type SearchKey = 'status' | 'assignee' | 'label' | 'priority';
const SEARCH_KEYS: Record<SearchKey, string[]> = {
  status: ['open', 'in progress', 'closed'],
  assignee: ['ana', 'bilal', 'chen', 'unassigned'],
  label: ['bug', 'feature', 'docs'],
  priority: ['low', 'medium', 'high'],
};

type Issue = { id: number; title: string } & Record<SearchKey, string>;
const ISSUES: Issue[] = [
  {
    id: 41,
    title: 'Dialog traps focus twice on reopen',
    status: 'open',
    assignee: 'ana',
    label: 'bug',
    priority: 'high',
  },
  {
    id: 42,
    title: 'Add a relative-time mode to timer',
    status: 'in progress',
    assignee: 'bilal',
    label: 'feature',
    priority: 'medium',
  },
  {
    id: 43,
    title: 'Document the slot forwarding rule',
    status: 'open',
    assignee: 'unassigned',
    label: 'docs',
    priority: 'low',
  },
  {
    id: 44,
    title: 'Combobox loses the caret on Backspace',
    status: 'closed',
    assignee: 'chen',
    label: 'bug',
    priority: 'medium',
  },
  {
    id: 45,
    title: 'Tree: checkable tri-state',
    status: 'in progress',
    assignee: 'ana',
    label: 'feature',
    priority: 'high',
  },
  {
    id: 46,
    title: 'Sheet grabber ignores reduced motion',
    status: 'open',
    assignee: 'chen',
    label: 'bug',
    priority: 'low',
  },
  {
    id: 47,
    title: 'Storybook: dark theme for the data table',
    status: 'open',
    assignee: 'unassigned',
    label: 'docs',
    priority: 'medium',
  },
  {
    id: 48,
    title: 'Virtualise the listbox',
    status: 'closed',
    assignee: 'bilal',
    label: 'feature',
    priority: 'high',
  },
];

const keyOptions = () => Object.keys(SEARCH_KEYS).map((k) => ({ value: `key:${k}`, label: k }));
const isSearchKey = (key: string): key is SearchKey => Object.hasOwn(SEARCH_KEYS, key);
const valueOptions = (key: SearchKey) =>
  SEARCH_KEYS[key].map((v) => ({ value: `val:${v}`, label: `${key}: ${v}` }));

type ComboboxEl = HTMLElement & {
  value?: string | string[] | null;
  options?: unknown;
  show(): Promise<void>;
};
type TagInputEl = HTMLElement & { value: string[] };

type Filter = { key: keyof typeof SEARCH_KEYS; value: string };

/**
 * Splits a token into its filter, or returns null for a free-text term. Matching is exact and
 * case-sensitive by design: the key must be one of `SEARCH_KEYS` as written
 * and the value must equal the issue's field as the table shows it — `status:open` narrows,
 * `Status:Open` matches nothing and the empty state says so. The chip shows the token as typed.
 */
const parseToken = (token: string): Filter | null => {
  const i = token.indexOf(':');
  if (i < 1) return null;
  const key = token.slice(0, i).trim();
  return isSearchKey(key) ? { key, value: token.slice(i + 1).trim() } : null;
};

/** A filter with no value yet (`status:`) narrows nothing. Free-text terms are case-sensitive too. */
const matchIssues = (tokens: string[]): Issue[] =>
  ISSUES.filter((issue) =>
    tokens.every((token) => {
      const f = parseToken(token);
      if (f) return !f.value || issue[f.key] === f.value;
      return issue.title.includes(token.trim());
    }),
  );

const powerRoot = (el: Element) => el.closest<HTMLElement>('[data-power]')!;

/** The result rows are built by hand; each variant hands in the classes its cells get. */
type PowerClasses = Partial<
  Record<
    'row' | 'id' | 'title' | 'label' | 'status' | 'priority' | 'assignee' | 'avatar' | 'empty',
    string
  >
>;
const powerClasses = new WeakMap<HTMLElement, PowerClasses>();
const slug = (v: string) => v.replace(/\s+/g, '-');

const cell = (tag: string, attrs: Record<string, string>, text: string, cls?: string) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  if (cls) el.className = cls;
  el.textContent = text;
  return el;
};

const issueRow = (issue: Issue, c: PowerClasses) => {
  const li = document.createElement('li');
  li.setAttribute('data-power-issue', String(issue.id));
  if (c.row) li.className = c.row;
  const title = cell('span', { 'data-power-title': '' }, '', c.title);
  title.append(
    // The title truncates on a narrow row: the whole of it is in the tooltip.
    cell('span', { 'data-power-text': '', title: issue.title }, issue.title),
    cell('span', { 'data-power-label': '', 'data-value': issue.label }, issue.label, c.label),
  );
  const assignee = cell(
    'span',
    { 'data-power-assignee': '', 'data-value': issue.assignee },
    '',
    c.assignee,
  );
  assignee.append(
    cell(
      'span',
      { 'data-power-avatar': '', 'data-value': issue.assignee, 'aria-hidden': 'true' },
      issue.assignee === 'unassigned' ? '–' : issue.assignee[0],
      c.avatar,
    ),
    cell('span', {}, issue.assignee),
  );
  li.append(
    cell('span', { 'data-power-id': '' }, `#${issue.id}`, c.id),
    title,
    cell(
      'span',
      { 'data-power-badge': 'status', 'data-value': slug(issue.status) },
      issue.status,
      c.status,
    ),
    cell(
      'span',
      { 'data-power-badge': 'priority', 'data-value': issue.priority },
      issue.priority,
      c.priority,
    ),
    assignee,
  );
  return li;
};

/** Re-renders the result table for the tokens now in the search box. */
const refreshPowerResults = (root: HTMLElement) => {
  const tags = root.querySelector('empty-tortilla-tag-input') as TagInputEl | null;
  const list = root.querySelector<HTMLElement>('[data-power-results]');
  const summary = root.querySelector<HTMLElement>('[data-power-summary]');
  const clear = root.querySelector<HTMLElement>('[data-power-clear]');
  if (!tags || !list || !summary) return;
  const c = powerClasses.get(root) ?? {};
  const tokens = tags.value ?? [];
  const hits = matchIssues(tokens);
  const n = new Intl.NumberFormat().format;
  summary.textContent = tokens.length
    ? `${n(hits.length)} of ${n(ISSUES.length)} issues match`
    : `All ${n(ISSUES.length)} issues`;
  clear?.toggleAttribute('hidden', tokens.length === 0);
  list.replaceChildren(...hits.map((issue) => issueRow(issue, c)));
  if (!hits.length) {
    const li = document.createElement('li');
    li.setAttribute('data-power-empty', '');
    if (c.empty) li.className = c.empty;
    li.append(
      cell('strong', {}, 'No issue matches every filter.'),
      cell('span', {}, 'Remove a token or pick another value to widen the search.'),
    );
    list.replaceChildren(li);
  }
};

/**
 * Draws each `key:value` token as a key and a value the stylesheet can tell apart. The tag
 * input renders a token as one text span; this splits that text into three spans once, and a
 * MutationObserver catches the tokens added later. The text itself is unchanged, so the
 * component's own re-renders (which compare text, not nodes) leave the split alone.
 */
const decorateTokens = (root: HTMLElement) => {
  for (const span of root.querySelectorAll<HTMLElement>(
    '[data-part="tag-text"]:not([data-token])',
  )) {
    const f = parseToken(span.textContent ?? '');
    span.setAttribute('data-token', f ? 'filter' : 'term');
    if (!f) continue;
    span.replaceChildren(
      Object.assign(document.createElement('span'), { textContent: f.key }),
      Object.assign(document.createElement('span'), { textContent: ':' }),
      Object.assign(document.createElement('span'), { textContent: f.value }),
    );
    span.children[0].setAttribute('data-token-key', '');
    span.children[1].setAttribute('data-token-sep', '');
    span.children[2].setAttribute('data-token-value', '');
  }
};

const observedRoots = new WeakSet<HTMLElement>();
/** `ref` on the search box: decorate now and on every later render, and draw the results. */
const watchPowerSearch = (classes: PowerClasses) => (el: Element | undefined) => {
  if (!el) return;
  const root = powerRoot(el);
  powerClasses.set(root, classes);
  if (observedRoots.has(root)) return;
  observedRoots.add(root);
  const run = () => {
    decorateTokens(root);
    refreshPowerResults(root);
  };
  new MutationObserver(run).observe(el, { childList: true, subtree: true });
  requestAnimationFrame(run);
};

const onPowerPick = (args: Record<string, any>) => (e: CustomEvent<string | string[] | null>) => {
  args.onEmptyTortillaComboboxChange?.(e);
  const root = powerRoot(e.currentTarget as HTMLElement);
  const cb = root.querySelector('empty-tortilla-combobox') as ComboboxEl;
  const hint = root.querySelector<HTMLElement>('[data-power-hint]')!;
  const value = typeof e.detail === 'string' ? e.detail : '';
  if (!value) return;
  if (value.startsWith('key:')) {
    const key = value.slice(4);
    if (!isSearchKey(key)) return;
    root.dataset.pendingKey = key;
    // Let the combobox finish its own commit first, then re-aim it at the key's values.
    requestAnimationFrame(() => {
      cb.value = '';
      cb.options = valueOptions(key);
      hint.textContent = `Pick a value for ${key}`;
      void cb.show();
    });
    return;
  }
  const key = root.dataset.pendingKey;
  if (!key) return;
  const tags = root.querySelector('empty-tortilla-tag-input') as TagInputEl;
  const token = `${key}:${value.slice(4)}`;
  if (!tags.value.includes(token)) tags.value = [...tags.value, token];
  delete root.dataset.pendingKey;
  requestAnimationFrame(() => {
    cb.value = '';
    cb.options = keyOptions();
    hint.textContent = 'Pick a field';
    refreshPowerResults(root);
  });
};

const onPowerTokens = (e: CustomEvent<string[]>) =>
  refreshPowerResults(powerRoot(e.currentTarget as HTMLElement));

/** A key chip drops `key:` into the search box, ready for the value. */
const onPowerKey = (e: Event) => {
  const btn = e.currentTarget as HTMLElement;
  const input = powerRoot(btn).querySelector<HTMLInputElement>(
    'empty-tortilla-tag-input [data-part="input"]',
  )!;
  input.value = `${btn.dataset.powerKey}:`;
  input.dispatchEvent(new InputEvent('input', { bubbles: true, data: ':' }));
  input.focus();
};

const onPowerClear = (e: Event) => {
  const root = powerRoot(e.currentTarget as HTMLElement);
  (root.querySelector('empty-tortilla-tag-input') as TagInputEl).value = [];
  refreshPowerResults(root);
};

const powerSearchPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const rows = () => canvasElement.querySelectorAll('[data-power-issue]');
  // The seeded `label:bug` token narrows the table before anything is picked.
  await waitFor(() => expect(rows()).toHaveLength(3));
  const input = canvas.getByRole('combobox', { name: 'Add a filter' });
  await userEvent.click(input);
  await userEvent.click(await canvas.findByRole('option', { name: 'status' }));
  await userEvent.click(await canvas.findByRole('option', { name: 'status: open' }));
  // The token's text is split into key, colon and value spans, so read the whole span.
  const tokens = () =>
    Array.from(canvasElement.querySelectorAll('[data-part="tag-text"]'), (s) => s.textContent);
  await waitFor(() => expect(tokens()).toContain('status:open'));
  await waitFor(() => expect(canvas.getByText('Pick a field')).toBeInTheDocument());
  // Two open bugs remain; the token is drawn as a key and a value.
  await waitFor(() => expect(rows()).toHaveLength(2));
  expect(canvasElement.querySelectorAll('[data-token-key]').length).toBeGreaterThanOrEqual(2);
  // A key chip drops `assignee:` into the box; typing the value and Enter adds the token.
  await userEvent.click(canvas.getByRole('button', { name: 'assignee:' }));
  await userEvent.keyboard('ana{Enter}');
  await waitFor(() => expect(tokens()).toContain('assignee:ana'));
  await waitFor(() => expect(rows()).toHaveLength(1));
  // Matching is case-sensitive: `Assignee:ANA` is not a known key, so it is a free-text term
  // that no title contains — nothing matches and the empty state shows.
  await userEvent.keyboard('Assignee:ANA{Enter}');
  await waitFor(() => expect(tokens()).toContain('Assignee:ANA'));
  await waitFor(() => expect(rows()).toHaveLength(0));
  await waitFor(() =>
    expect(canvasElement.querySelector('[data-power-empty]')).toBeInTheDocument(),
  );
  // Clear filters empties the box and shows everything again.
  await userEvent.click(canvas.getByRole('button', { name: 'Clear filters' }));
  await waitFor(() => expect(rows()).toHaveLength(ISSUES.length));
};

const powerSearchArgs = {
  label: 'Add a filter',
  placeholder: 'Add a filter…',
  helperText: undefined,
  clearable: false,
  maxResults: undefined,
  options: keyOptions(),
};

const POWER_SEARCH_DESCRIPTION = `A search box that understands \`key:value\` filters, the way issue trackers do. Each token in the box is one filter (\`status:open\`, \`assignee:ana\`) or, without a known key, a free-text term matched against the title; every token must match, so adding one narrows the table. Matching is **exact and case-sensitive**: keys and values must be typed as listed below (\`Status:Open\` is not a filter — it becomes a free-text term and matches nothing). Three ways in: pick a field then a value in the **Add a filter** combobox and the pair lands as one token; click a key chip to drop \`key:\` into the box and type the value; or type a whole token and press Enter. **Clear filters** empties the box. Vocabulary: ${Object.entries(
  SEARCH_KEYS,
)
  .map(([k, vs]) => `\`${k}\`: ${vs.map((v) => `\`${v}\``).join(', ')}`)
  .join(' · ')}.`;

// From 640 px the table is a five-column grid. Under it the columns cannot sit side by side, so
// a row stacks — id and title on the first line, the badges under them — and the column header
// goes: nothing is cut off at 320 px.
const POWER_GRID =
  'sm:grid sm:grid-cols-[3.25rem_minmax(0,1fr)_7rem_5.5rem_7rem] sm:items-center sm:gap-3';

const TW_POWER_CLASSES: PowerClasses = {
  row: `flex flex-wrap items-center gap-x-3 gap-y-1.5 ${POWER_GRID} px-4 py-2.5 text-sm hover:bg-muted motion-safe:transition-colors`,
  id: 'font-mono text-xs text-fg-subtle',
  title:
    'flex min-w-0 flex-1 basis-[calc(100%-4rem)] items-center gap-2 text-fg sm:[&>[data-power-text]]:truncate',
  label:
    'shrink-0 rounded-sm border border-line bg-subtle px-1.5 py-px font-mono text-xs text-fg-subtle',
  // The dot repeats what the word says; closed is the neutral one.
  status:
    'inline-flex items-center gap-1.5 text-xs font-medium capitalize text-fg-muted before:h-1.5 before:w-1.5 before:rounded-full before:bg-line-strong data-[value=open]:text-success-fg data-[value=open]:before:bg-success data-[value=in-progress]:text-warning-fg data-[value=in-progress]:before:bg-warning',
  priority:
    'inline-flex w-fit rounded-full bg-muted px-2 py-0.5 text-xs font-medium capitalize text-fg data-[value=high]:bg-danger-soft data-[value=high]:text-danger-fg data-[value=low]:bg-info-soft data-[value=low]:text-info-fg data-[value=medium]:bg-warning-soft data-[value=medium]:text-warning-fg',
  assignee:
    'inline-flex items-center gap-1.5 text-xs capitalize text-fg-muted data-[value=unassigned]:text-fg-subtle',
  // bg-emphasis, not bg-muted: the row's hover fill is muted and would swallow the circle.
  avatar:
    'grid h-5 w-5 place-items-center rounded-full bg-emphasis text-xs font-semibold uppercase text-fg data-[value=unassigned]:border data-[value=unassigned]:border-dashed data-[value=unassigned]:border-line-strong data-[value=unassigned]:bg-transparent data-[value=unassigned]:text-fg-subtle',
  empty:
    'flex flex-col items-center gap-1 px-4 py-8 text-center text-sm text-fg-subtle [&>strong]:font-medium [&>strong]:text-fg',
};

const POWER_HEADERS = ['ID', 'Title', 'Status', 'Priority', 'Assignee'];

export const TailwindPowerSearch: Story = {
  name: 'Tailwind — Power search',
  parameters: {
    tailwind: true,
    docs: { description: { story: POWER_SEARCH_DESCRIPTION } },
  },
  args: {
    ...TailwindStyled.args,
    ...powerSearchArgs,
    // Fills its flex item (the host), which the toolbar sizes.
    outerClass: `relative flex w-full flex-col gap-1.5 ${TW_ERROR}`,
    labelClass: 'sr-only',
    // h-10: as tall as the search box beside it.
    inputWrapperClass: `flex h-10 items-center ${TW_WRAPPER}`,
  },
  render: (args) => html`
    <!-- No overflow clip on the card: the filter list hangs below it when few issues match. -->
    <div
      data-power
      class="w-full max-w-[44rem] rounded-lg border border-line bg-surface font-sans shadow-sm"
    >
      <!-- The search box takes the room, the filter picker keeps about 13rem; on a narrow
           screen they wrap and each fills its own line. -->
      <div
        class="flex flex-wrap items-start gap-2 rounded-t-[7px] border-b border-line bg-subtle p-3 [&>empty-tortilla-combobox]:grow [&>empty-tortilla-combobox]:basis-52 [&>empty-tortilla-tag-input]:min-w-0 [&>empty-tortilla-tag-input]:grow-[999] [&>empty-tortilla-tag-input]:basis-64"
      >
        <empty-tortilla-tag-input
          ${ref(watchPowerSearch(TW_POWER_CLASSES))}
          label="Search"
          label-class="sr-only"
          placeholder="Search issues…"
          .value=${['label:bug']}
          outer-class="flex flex-col gap-1"
          tags-wrapper-class="flex min-h-10 cursor-text flex-wrap items-center gap-1.5 rounded-md border border-line-strong bg-surface px-2.5 py-[5px] focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring"
          tag-class="inline-flex min-h-6 items-center gap-1 rounded-md bg-accent-soft px-1.5 font-mono text-xs text-fg [&:has([data-token=term])]:bg-muted [&_[data-token-key]]:font-semibold [&_[data-token-key]]:text-accent-fg [&_[data-token-sep]]:text-fg-muted [&_[data-token-value]]:font-semibold [&_[data-part=tag-text]]:rounded-sm [&_[data-part=tag-text]:focus-visible]:outline-2 [&_[data-part=tag-text]:focus-visible]:outline-offset-2 [&_[data-part=tag-text]:focus-visible]:outline-ring"
          tag-remove-class="-me-1.5 inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-fg-muted hover:text-fg"
          input-class="min-w-20 flex-1 border-none bg-transparent py-1 text-sm text-fg outline-hidden placeholder:text-fg-subtle"
          @emptyTortillaTagInputChange=${onPowerTokens}
        ></empty-tortilla-tag-input>
        ${renderComboboxOptions(args, { onChange: onPowerPick(args) })}
      </div>
      <div
        class="flex flex-wrap items-center gap-1.5 border-b border-line px-3 py-2 text-xs text-fg-subtle"
      >
        <span class="me-1 font-medium text-fg-muted">Filter by</span>
        ${Object.keys(SEARCH_KEYS).map(
          (k) =>
            html`<button
              type="button"
              data-power-key=${k}
              class="min-h-6 cursor-pointer rounded-md border border-line-strong bg-surface px-2 py-0.5 font-mono text-xs text-fg hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-safe:transition-colors"
              @click=${onPowerKey}
            >
              ${k}:
            </button>`,
        )}
        <span>or type a word</span>
        <span data-power-hint class="ms-auto italic">Pick a field</span>
      </div>
      <div
        class="hidden ${POWER_GRID} border-b border-line bg-subtle px-4 py-1.5 text-xs font-medium uppercase tracking-wider text-fg-muted"
        aria-hidden="true"
      >
        ${POWER_HEADERS.map((h) => html`<span>${h}</span>`)}
      </div>
      <ul data-power-results class="m-0 list-none divide-y divide-line p-0"></ul>
      <div
        class="flex min-h-10 flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-2 text-xs text-fg-subtle"
      >
        <span data-power-summary role="status"></span>
        <button
          type="button"
          data-power-clear
          hidden
          class="min-h-6 cursor-pointer rounded-sm font-medium text-accent-fg underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          @click=${onPowerClear}
        >
          Clear filters
        </button>
      </div>
    </div>
  `,
  play: inTestRunner(powerSearchPlay),
};

export const CSSPowerSearch: Story = {
  name: 'CSS — Power search',
  parameters: {
    tailwind: false,
    docs: { description: { story: POWER_SEARCH_DESCRIPTION } },
  },
  args: { ...powerSearchArgs, labelClass: 'ps-visually-hidden' },
  render: (args) => html`
    <style>
      /* A tracker panel: one card, the tools on top, the table under them. No overflow clip on
         the card: the filter list hangs below it when few issues match. */
      .ps-demo {
        --ps-grid: 52px minmax(0, 1fr) 112px 88px 112px;
        --ps-mono:
          ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New',
          monospace;
        box-sizing: border-box;
        width: min(704px, 100%);
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        color: var(--demo-fg);
        font-size: 14px;
        line-height: calc(20 / 14);
        box-shadow: var(--demo-shadow-sm);
      }
      .ps-demo *,
      .ps-demo *::before {
        box-sizing: border-box;
      }
      .ps-demo button,
      .ps-demo input {
        margin: 0;
        font: inherit;
        color: inherit;
      }
      /* The search box takes the room, the filter picker keeps about 208 px; on a narrow screen
         they wrap and each fills its own line. */
      .ps-demo .ps-row {
        display: flex;
        flex-wrap: wrap;
        align-items: flex-start;
        gap: 8px;
        padding: 12px;
        border-bottom: 1px solid var(--demo-line);
        border-radius: calc(var(--demo-radius-lg) - 1px) calc(var(--demo-radius-lg) - 1px) 0 0;
        background: var(--demo-subtle);
      }
      .ps-demo .ps-row > empty-tortilla-tag-input {
        flex: 999 1 256px;
        min-width: 0;
      }
      .ps-demo .ps-row > empty-tortilla-combobox {
        flex: 1 1 208px;
      }
      .ps-demo .ps-visually-hidden {
        position: absolute;
        width: 1px;
        height: 1px;
        margin: -1px;
        padding: 0;
        overflow: hidden;
        clip: rect(0 0 0 0);
        white-space: nowrap;
        border: 0;
      }
      .ps-demo [data-part='tags-wrapper'] {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;
        min-height: 40px;
        padding: 5px 10px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
        cursor: text;
      }
      .ps-demo [data-part='tags-wrapper']:focus-within {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      /* Tokens: a filter reads key, colon, value in three weights on the accent tint; a free
         term is a neutral chip. */
      .ps-demo [data-part='tag'] [data-empty-tortilla-component-name='chip'] {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        min-height: 24px;
        padding: 0 6px;
        border-radius: var(--demo-radius);
        background: var(--demo-accent-soft);
        font-family: var(--ps-mono);
        font-size: 12px;
        line-height: calc(16 / 12);
        color: var(--demo-fg);
      }
      .ps-demo
        [data-part='tag']
        [data-empty-tortilla-component-name='chip']:has([data-token='term']) {
        background: var(--demo-muted);
      }
      .ps-demo [data-token-key] {
        font-weight: 600;
        color: var(--demo-accent-fg);
      }
      .ps-demo [data-token-sep] {
        color: var(--demo-fg-muted);
      }
      .ps-demo [data-token-value] {
        font-weight: 600;
      }
      /* A token is reached with the arrow keys from the input, and shows it. */
      .ps-demo [data-part='tag-text'] {
        border-radius: var(--demo-radius-sm);
      }
      .ps-demo [data-part='tag-text']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      /* The remove button is the full height of its token: a 24 px target. */
      .ps-demo [data-part='tag'] [data-part='close-button'] {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 24px;
        height: 24px;
        margin-inline-end: -6px;
        padding: 0;
        border: 0;
        border-radius: var(--demo-radius);
        background: none;
        color: var(--demo-fg-muted);
        cursor: pointer;
      }
      .ps-demo [data-part='tag'] [data-part='close-button']:hover {
        color: var(--demo-fg);
      }
      .ps-demo [data-part='tags-wrapper'] input {
        flex: 1;
        min-width: 80px;
        padding: 4px 0;
        border: none;
        outline: 2px solid transparent;
        background: transparent;
        font-size: 14px;
        color: var(--demo-fg);
      }
      .ps-demo [data-part='tags-wrapper'] input::placeholder {
        color: var(--demo-fg-subtle);
        opacity: 1;
      }
      /* Fills its flex item (the host), which the toolbar sizes. */
      .ps-demo [data-empty-tortilla-component-name='combobox'] {
        position: relative;
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      /* As tall as the search box beside it; the focus outline sits here. */
      .ps-demo [data-part='input-wrapper'] {
        display: flex;
        align-items: center;
        height: 40px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
      }
      .ps-demo [data-part='input-wrapper']:focus-within {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .ps-demo [data-part='input-wrapper'][data-state='invalid'] {
        border-color: var(--demo-danger);
      }
      .ps-demo [data-part='input-wrapper'][data-state='readonly'] {
        background: var(--demo-subtle);
      }
      .ps-demo [data-part='input-wrapper'][data-state='disabled'] {
        opacity: 0.5;
        cursor: not-allowed;
      }
      /* min-width: the native input's intrinsic size would otherwise push the trigger out. */
      .ps-demo [data-part='input-wrapper'] [data-part='input'] {
        flex: 1;
        min-width: 0;
        height: 100%;
        padding: 0 12px;
        border: none;
        outline: 2px solid transparent;
        background: transparent;
        font-size: 14px;
        color: var(--demo-fg);
      }
      .ps-demo [data-part='input-wrapper'] [data-part='input']::placeholder {
        color: var(--demo-fg-subtle);
        opacity: 1;
      }
      .ps-demo [data-part='trigger-button'],
      .ps-demo [data-part='clear-button'] {
        display: inline-flex;
        align-items: center;
        align-self: stretch;
        justify-content: center;
        min-width: 24px;
        min-height: 24px;
        padding: 0 8px;
        /* The chevron is 1em: 16px, as in the Tailwind twin. */
        font-size: 16px;
        border: none;
        background: none;
        color: var(--demo-fg-muted);
        cursor: pointer;
      }
      .ps-demo [data-part='clear-button'] {
        padding: 0 4px;
        font-size: 14px;
      }
      .ps-demo [data-part='trigger-button']:hover,
      .ps-demo [data-part='clear-button']:hover {
        color: var(--demo-fg);
      }
      .ps-demo [data-part='trigger-button']:disabled {
        color: var(--demo-fg-muted);
        cursor: not-allowed;
      }
      .ps-demo [data-part='listbox'] [data-part='panel'] {
        min-width: 100%;
        padding: 4px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow);
      }
      .ps-demo [data-part='listbox'] ul {
        margin: 0;
        padding: 0;
        list-style: none;
      }
      .ps-demo [data-part='option'] {
        padding: 8px 12px;
        border-radius: var(--demo-radius);
        font-size: 14px;
        color: var(--demo-fg);
        cursor: pointer;
      }
      /* A selected row is the accent tint, heavier, in the accent text colour; the cursor row
         (keyboard or pointer) is always the muted fill, selected or not. */
      .ps-demo [data-part='option'][data-state~='selected'] {
        background: var(--demo-accent-soft);
        color: var(--demo-accent-fg);
        font-weight: 600;
      }
      .ps-demo [data-part='option'][data-state~='active'] {
        background: var(--demo-muted);
      }
      .ps-demo [data-part='option'][data-state='disabled'] {
        color: var(--demo-fg-disabled);
        cursor: not-allowed;
      }
      .ps-demo [data-part='empty'] {
        padding: 8px 12px;
        font-size: 14px;
        color: var(--demo-fg-subtle);
      }
      .ps-demo [data-part='error'] {
        display: block;
        margin-top: 6px;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-danger-fg);
      }
      /* The key chips. */
      .ps-demo .ps-help {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;
        padding: 8px 12px;
        border-bottom: 1px solid var(--demo-line);
        font-size: 12px;
        line-height: calc(16 / 12);
        color: var(--demo-fg-subtle);
      }
      .ps-demo .ps-help > strong {
        margin-inline-end: 4px;
        font-weight: 500;
        color: var(--demo-fg-muted);
      }
      .ps-demo .ps-help button {
        min-height: 24px;
        padding: 2px 8px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
        font-family: var(--ps-mono);
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg);
        cursor: pointer;
      }
      .ps-demo .ps-help button:hover {
        background: var(--demo-muted);
      }
      .ps-demo .ps-help button:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .ps-demo [data-power-hint] {
        margin-inline-start: auto;
        font-style: italic;
      }
      /* The table. From 640 px a five-column grid; under it the columns cannot sit side by
         side, so a row stacks (id and title on the first line, the badges under them) and the
         column header goes: nothing is cut off at 320 px. */
      .ps-demo .ps-head {
        display: none;
        padding: 6px 16px;
        border-bottom: 1px solid var(--demo-line);
        background: var(--demo-subtle);
        font-size: 12px;
        font-weight: 500;
        line-height: 16px;
        letter-spacing: 0.05em;
        text-transform: uppercase;
        color: var(--demo-fg-muted);
      }
      .ps-demo [data-power-results] {
        margin: 0;
        padding: 0;
        list-style: none;
      }
      .ps-demo [data-power-results] > li + li {
        border-top: 1px solid var(--demo-line);
      }
      .ps-demo [data-power-issue] {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px 12px;
        padding: 10px 16px;
      }
      .ps-demo [data-power-issue]:hover {
        background: var(--demo-muted);
      }
      @media (min-width: 640px) {
        .ps-demo .ps-head,
        .ps-demo [data-power-issue] {
          display: grid;
          grid-template-columns: var(--ps-grid);
          align-items: center;
          gap: 12px;
        }
        .ps-demo [data-power-text] {
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
      }
      @media (prefers-reduced-motion: no-preference) {
        .ps-demo .ps-help button,
        .ps-demo [data-power-issue] {
          transition: background-color 0.15s ease;
        }
      }
      .ps-demo [data-power-id] {
        font-family: var(--ps-mono);
        font-size: 12px;
        line-height: calc(16 / 12);
        color: var(--demo-fg-subtle);
      }
      .ps-demo [data-power-title] {
        display: flex;
        flex: 1 1 calc(100% - 64px);
        min-width: 0;
        align-items: center;
        gap: 8px;
      }
      .ps-demo [data-power-label] {
        flex: none;
        padding: 1px 6px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-sm);
        background: var(--demo-subtle);
        font-family: var(--ps-mono);
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      /* The dot repeats what the word says; closed is the neutral one. */
      .ps-demo [data-power-badge='status'] {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        font-size: 12px;
        line-height: calc(16 / 12);
        font-weight: 500;
        text-transform: capitalize;
        color: var(--demo-fg-muted);
      }
      .ps-demo [data-power-badge='status']::before {
        content: '';
        width: 6px;
        height: 6px;
        border-radius: 9999px;
        background: var(--demo-line-strong);
      }
      .ps-demo [data-power-badge='status'][data-value='open'] {
        color: var(--demo-success-fg);
      }
      .ps-demo [data-power-badge='status'][data-value='open']::before {
        background: var(--demo-success);
      }
      .ps-demo [data-power-badge='status'][data-value='in-progress'] {
        color: var(--demo-warning-fg);
      }
      .ps-demo [data-power-badge='status'][data-value='in-progress']::before {
        background: var(--demo-warning);
      }
      .ps-demo [data-power-badge='priority'] {
        display: inline-flex;
        width: fit-content;
        padding: 2px 8px;
        border-radius: 9999px;
        background: var(--demo-muted);
        font-size: 12px;
        line-height: 16px;
        font-weight: 500;
        text-transform: capitalize;
        color: var(--demo-fg);
      }
      .ps-demo [data-power-badge='priority'][data-value='high'] {
        background: var(--demo-danger-soft);
        color: var(--demo-danger-fg);
      }
      .ps-demo [data-power-badge='priority'][data-value='medium'] {
        background: var(--demo-warning-soft);
        color: var(--demo-warning-fg);
      }
      .ps-demo [data-power-badge='priority'][data-value='low'] {
        background: var(--demo-info-soft);
        color: var(--demo-info-fg);
      }
      .ps-demo [data-power-assignee] {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        font-size: 12px;
        line-height: calc(16 / 12);
        text-transform: capitalize;
        color: var(--demo-fg-muted);
      }
      .ps-demo [data-power-assignee][data-value='unassigned'] {
        color: var(--demo-fg-subtle);
      }
      /* The emphasis fill, not the muted one: the row's hover fill is muted and would swallow
         the circle. */
      .ps-demo [data-power-avatar] {
        display: grid;
        width: 20px;
        height: 20px;
        place-items: center;
        border-radius: 9999px;
        background: var(--demo-emphasis);
        font-size: 12px;
        line-height: 16px;
        font-weight: 600;
        text-transform: uppercase;
        color: var(--demo-fg);
      }
      .ps-demo [data-power-avatar][data-value='unassigned'] {
        border: 1px dashed var(--demo-line-strong);
        background: transparent;
        color: var(--demo-fg-subtle);
      }
      .ps-demo [data-power-empty] {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 4px;
        padding: 32px 16px;
        text-align: center;
        color: var(--demo-fg-subtle);
      }
      .ps-demo [data-power-empty] strong {
        font-weight: 500;
        color: var(--demo-fg);
      }
      .ps-demo .ps-foot {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        min-height: 40px;
        padding: 8px 16px;
        border-top: 1px solid var(--demo-line);
        font-size: 12px;
        line-height: calc(16 / 12);
        color: var(--demo-fg-subtle);
      }
      /* A link-like button: underlined, so colour alone does not carry it. */
      .ps-demo .ps-foot button {
        min-height: 24px;
        padding: 0;
        border: 0;
        border-radius: var(--demo-radius-sm);
        background: none;
        font-weight: 500;
        color: var(--demo-accent-fg);
        text-decoration: underline;
        cursor: pointer;
      }
      .ps-demo .ps-foot button:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
    </style>
    <div class="ps-demo" data-power>
      <div class="ps-row">
        <empty-tortilla-tag-input
          ${ref(watchPowerSearch({}))}
          label="Search"
          label-class="ps-visually-hidden"
          placeholder="Search issues…"
          .value=${['label:bug']}
          @emptyTortillaTagInputChange=${onPowerTokens}
        ></empty-tortilla-tag-input>
        ${renderComboboxOptions(args, { onChange: onPowerPick(args) })}
      </div>
      <div class="ps-help">
        <strong>Filter by</strong>
        ${Object.keys(SEARCH_KEYS).map(
          (k) =>
            html`<button type="button" data-power-key=${k} @click=${onPowerKey}>${k}:</button>`,
        )}
        <span>or type a word</span>
        <span data-power-hint>Pick a field</span>
      </div>
      <div class="ps-head" aria-hidden="true">
        ${POWER_HEADERS.map((h) => html`<span>${h}</span>`)}
      </div>
      <ul data-power-results></ul>
      <div class="ps-foot">
        <span data-power-summary role="status"></span>
        <button type="button" data-power-clear hidden @click=${onPowerClear}>Clear filters</button>
      </div>
    </div>
  `,
  play: inTestRunner(powerSearchPlay),
};

// ── Pairs: multiple, groups, async loading, match highlight ────────────────────────

const TW_FIELD = {
  outerClass: `relative inline-flex w-full max-w-80 flex-col gap-1.5 font-sans ${TW_ERROR}`,
  labelClass: 'mb-1.5 block text-sm font-medium text-fg',
  // Wraps: in multiple mode the chips sit before the input and take as many lines as they need.
  // The clear and open buttons stay at the end of the first line: they are placed there and the
  // wrapper keeps their room free, so the wrapping chips and input never strand them on a line
  // of their own.
  inputWrapperClass: `relative flex min-h-9 flex-wrap items-center gap-1 py-[3px] ps-1.5 pe-[60px] ${TW_WRAPPER}`,
  inputClass: `h-7 min-w-20 flex-1 px-1.5 ${TW_INPUT}`,
  triggerButtonClass: `absolute end-0 top-[3px] h-7 w-8 ${TW_ICON_BTN}`,
  clearButtonClass: `absolute end-8 top-[3px] h-7 w-6 text-sm ${TW_ICON_BTN}`,
  // The listbox, not the panel, scrolls: the scroller is the widget the arrow keys drive.
  panelClass: `${TW_PANEL} [&_[role=listbox]]:max-h-70 [&_[role=listbox]]:overflow-y-auto [&_[role=listbox]]:overscroll-contain`,
  optionClass: TW_OPTION,
  emptyClass: 'px-3 py-2 text-sm text-fg-subtle',
  promptClass: 'px-3 py-2 text-sm text-fg-subtle',
  helperClass: 'mt-1.5 block text-xs text-fg-subtle',
};

/**
 * The CSS half of every pair below: one sheet, scoped by the wrapper's class. The same field,
 * popup and option looks as the Tailwind half, written with the demo theme's custom properties.
 */
const CSS_FIELD = `
  .cbx16 [data-empty-tortilla-component-name='combobox'] {
    position: relative;
    display: inline-flex;
    flex-direction: column;
    gap: 6px;
    box-sizing: border-box;
    width: min(320px, 100%);
    line-height: calc(20 / 14);
  }
  .cbx16 [data-empty-tortilla-component-name='label'] {
    display: block;
    margin-bottom: 6px;
    font-size: 14px;
    line-height: 20px;
    font-weight: 500;
    color: var(--demo-fg);
  }
  /* The bordered box around the input: the focus outline sits here. It wraps, so in multiple
     mode the chips take as many lines as they need; the clear and open buttons stay at the end
     of the first line, in room the padding keeps free. */
  .cbx16 [data-part='input-wrapper'] {
    position: relative;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px;
    box-sizing: border-box;
    min-height: 36px;
    padding-block: 3px;
    padding-inline: 6px 60px;
    border: 1px solid var(--demo-line-strong);
    border-radius: var(--demo-radius);
    background: var(--demo-surface);
  }
  .cbx16 [data-part='input-wrapper']:focus-within {
    outline: 2px solid var(--demo-ring);
    outline-offset: 2px;
  }
  .cbx16 [data-part='input-wrapper'][data-state='invalid'] {
    border-color: var(--demo-danger);
  }
  .cbx16 [data-part='input-wrapper'][data-state='readonly'] {
    background: var(--demo-subtle);
  }
  .cbx16 [data-part='input-wrapper'][data-state='disabled'] {
    opacity: 0.5;
    cursor: not-allowed;
  }
  .cbx16 [data-part='input'] {
    flex: 1;
    min-width: 80px;
    box-sizing: border-box;
    height: 28px;
    margin: 0;
    padding: 0 6px;
    border: none;
    outline: 2px solid transparent;
    background: transparent;
    color: var(--demo-fg);
    font: inherit;
    font-size: 14px;
  }
  .cbx16 [data-part='input']::placeholder {
    color: var(--demo-fg-subtle);
    opacity: 1;
  }
  .cbx16 [data-part='input']:disabled {
    cursor: not-allowed;
  }
  /* Clear and open/close: a 24 px target at least, as tall as the line they sit on. */
  .cbx16 [data-part='trigger-button'],
  .cbx16 [data-part='clear-button'] {
    display: inline-flex;
    align-items: center;
    align-self: stretch;
    justify-content: center;
    box-sizing: border-box;
    min-width: 24px;
    min-height: 24px;
    margin: 0;
    padding: 0 8px;
    border: none;
    background: none;
    color: var(--demo-fg-muted);
    font: inherit;
    cursor: pointer;
  }
  .cbx16 [data-part='trigger-button'],
  .cbx16 [data-part='clear-button'] {
    position: absolute;
    top: 3px;
    width: 32px;
    height: 28px;
    padding: 0;
  }
  .cbx16 [data-part='trigger-button'] {
    inset-inline-end: 0;
  }
  .cbx16 [data-part='clear-button'] {
    inset-inline-end: 32px;
    width: 24px;
    font-size: 14px;
  }
  .cbx16 [data-part='trigger-button']:hover,
  .cbx16 [data-part='clear-button']:hover {
    color: var(--demo-fg);
  }
  .cbx16 [data-part='trigger-button']:disabled {
    color: var(--demo-fg-muted);
    cursor: not-allowed;
  }
  .cbx16 [data-part='listbox'] [data-part='panel'] {
    box-sizing: border-box;
    min-width: 100%;
    padding: 4px;
    border: 1px solid var(--demo-line);
    border-radius: var(--demo-radius-lg);
    background: var(--demo-surface);
    box-shadow: var(--demo-shadow);
  }
  .cbx16 [data-part='listbox'] ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  /* The listbox, not the panel, scrolls: the scroller is the widget the arrow keys drive. */
  .cbx16 [data-part='listbox'] [role='listbox'] {
    max-height: 280px;
    overflow-y: auto;
    overscroll-behavior: contain;
  }
  .cbx16 [data-part='option'] {
    padding: 8px 12px;
    border-radius: var(--demo-radius);
    font-size: 14px;
    color: var(--demo-fg);
    cursor: pointer;
  }
  /* A selected row is the accent tint, heavier, in the accent text colour; the cursor row
     (keyboard or pointer) is always the muted fill, selected or not. */
  .cbx16 [data-part='option'][data-state~='selected'] {
    background: var(--demo-accent-soft);
    color: var(--demo-accent-fg);
    font-weight: 600;
  }
  .cbx16 [data-part='option'][data-state~='active'] {
    background: var(--demo-muted);
  }
  .cbx16 [data-part='option'][data-state='disabled'] {
    color: var(--demo-fg-disabled);
    cursor: not-allowed;
  }
  .cbx16 [data-part='empty'],
  .cbx16 [data-part='prompt'],
  .cbx16 [data-part='loading'] {
    padding: 8px 12px;
    font-size: 14px;
    color: var(--demo-fg-subtle);
  }
  .cbx16 [data-part='helper'] {
    display: block;
    margin-top: 6px;
    font-size: 12px;
    line-height: 16px;
    color: var(--demo-fg-subtle);
  }
  .cbx16 [data-part='error'] {
    display: block;
    margin-top: 6px;
    font-size: 12px;
    line-height: 16px;
    color: var(--demo-danger-fg);
  }
`;

/** Chips in multiple mode, shared by the Multiple and Creatable pairs. */
const TW_CHIP =
  'inline-flex min-h-6 items-center gap-1 rounded-full bg-accent-soft ps-2 text-xs font-medium text-accent-fg has-[[data-part=chip-text]:focus-visible]:outline-2 has-[[data-part=chip-text]:focus-visible]:-outline-offset-2 has-[[data-part=chip-text]:focus-visible]:outline-ring [&_[data-part=chip-text]]:outline-hidden';
/** The remove button is the full height of its chip: a 24 px target, out of the Tab order. */
const TW_CHIP_REMOVE =
  'inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border-none bg-transparent enabled:hover:bg-accent enabled:hover:text-on-accent focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed';

const CSS_CHIPS = `
  .cbx16 [data-part='chip'] [data-empty-tortilla-component-name='chip'] {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    min-height: 24px;
    padding-inline-start: 8px;
    border-radius: 9999px;
    background: var(--demo-accent-soft);
    color: var(--demo-accent-fg);
    font-size: 12px;
    line-height: calc(16 / 12);
    font-weight: 500;
  }
  /* A chip walked into with ArrowLeft: an inset ring on the whole chip, so it never touches
     the next one. */
  .cbx16 [data-part='chip'] [data-empty-tortilla-component-name='chip']:has([data-part='chip-text']:focus-visible) {
    outline: 2px solid var(--demo-ring);
    outline-offset: -2px;
  }
  .cbx16 [data-part='chip-text'] {
    outline: 2px solid transparent;
  }
  /* The remove button is the full height of its chip: a 24 px target, out of the Tab order. */
  .cbx16 [data-part='chip'] [data-part='close-button'] {
    display: inline-flex;
    box-sizing: border-box;
    width: 24px;
    height: 24px;
    margin: 0;
    padding: 0;
    align-items: center;
    justify-content: center;
    border: none;
    border-radius: 9999px;
    background: none;
    color: inherit;
    font: inherit;
    cursor: pointer;
  }
  .cbx16 [data-part='chip'] [data-part='close-button']:hover:not(:disabled) {
    background: var(--demo-accent);
    color: var(--demo-on-accent);
  }
  /* Inside the button: a ring outside it would cross the chip's text. */
  .cbx16 [data-part='chip'] [data-part='close-button']:focus-visible {
    outline: 2px solid var(--demo-ring);
    outline-offset: -2px;
  }
  .cbx16 [data-part='chip'] [data-part='close-button']:disabled {
    cursor: not-allowed;
  }
`;

// -- Multiple ------------------------------------------------------------------------

const playMultiple = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const input = canvas.getByRole('combobox');
  await userEvent.click(input);
  await userEvent.type(input, 'ch');
  await userEvent.keyboard('{ArrowDown}{Enter}');
  await waitFor(() =>
    expect(canvas.getByRole('button', { name: 'Remove Cherry' })).toBeInTheDocument(),
  );
  expect(canvas.getByRole('listbox')).toHaveAttribute('aria-multiselectable', 'true');
  // The arrow path: back from the start of the field onto the last value (the list closes on
  // the way), Delete takes it out and focus goes to the one before it; Escape returns.
  await userEvent.keyboard('{ArrowLeft}');
  const grid = canvas.getByRole('grid', { name: 'Fruits selected values' });
  await waitFor(() => expect(within(grid).getByText('Cherry')).toHaveFocus());
  await userEvent.keyboard('{Delete}');
  await waitFor(() => expect(within(grid).getByText('Fig')).toHaveFocus());
  // Focus moves by the values, ahead of the render that takes the chip off the page.
  await waitFor(() =>
    expect(canvas.queryByRole('button', { name: 'Remove Cherry' })).not.toBeInTheDocument(),
  );
  await userEvent.keyboard('{Escape}');
  await waitFor(() => expect(input).toHaveFocus());
};

export const TailwindMultiple: Story = {
  name: 'Tailwind — Multiple',
  parameters: { tailwind: true },
  args: {
    ...TW_FIELD,
    label: 'Fruits',
    placeholder: 'Add fruits…',
    multiple: true,
    clearable: true,
    name: 'fruits',
    defaultValue: ['apple', 'fig'],
    helperText: 'Enter toggles an option; Backspace removes the last one.',
    chipClass: TW_CHIP,
    chipRemoveClass: TW_CHIP_REMOVE,
  },
  render: (args) => renderCombobox(args),
  play: inTestRunner(playMultiple),
};

export const CSSMultiple: Story = {
  name: 'CSS — Multiple',
  parameters: { tailwind: false },
  args: {
    label: 'Fruits',
    placeholder: 'Add fruits…',
    multiple: true,
    clearable: true,
    name: 'fruits',
    defaultValue: ['apple', 'fig'],
    helperText: 'Enter toggles an option; Backspace removes the last one.',
  },
  render: (args) => html`
    <style>
      ${CSS_FIELD + CSS_CHIPS}
    </style>
    <div class="cbx16">${renderCombobox(args)}</div>
  `,
  play: inTestRunner(playMultiple),
};

// -- Groups --------------------------------------------------------------------------

const GROUPED_FOOD = [
  { value: 'surprise', label: 'Chef’s surprise' },
  { value: 'apple', label: 'Apple', group: 'Fruit' },
  { value: 'banana', label: 'Banana', group: 'Fruit' },
  { value: 'cherry', label: 'Cherry', group: 'Fruit' },
  { value: 'carrot', label: 'Carrot', group: 'Vegetables' },
  { value: 'celery', label: 'Celery', group: 'Vegetables' },
  { value: 'leek', label: 'Leek', group: 'Vegetables', disabled: true },
  { value: 'cheddar', label: 'Cheddar', group: 'Cheese' },
  { value: 'comte', label: 'Comté', group: 'Cheese' },
];

const playGroups = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  await userEvent.click(canvas.getByRole('combobox'));
  await waitFor(() => expect(canvas.getByRole('group', { name: 'Fruit' })).toBeInTheDocument());
};

export const TailwindGroups: Story = {
  name: 'Tailwind — Groups',
  parameters: { tailwind: true },
  args: {
    ...TW_FIELD,
    label: 'Ingredient',
    placeholder: 'Search ingredients…',
    options: GROUPED_FOOD,
    diacriticInsensitive: true,
    // A rule between groups (and under the ungrouped options that come first); the heading is
    // the popup's group label.
    groupClass:
      'block border-line [&:not(:first-child)]:mt-1 [&:not(:first-child)]:border-t [&:not(:first-child)]:pt-1 [&>[data-part=group-label]]:block [&>[data-part=group-label]]:px-3 [&>[data-part=group-label]]:pb-1 [&>[data-part=group-label]]:pt-2 [&>[data-part=group-label]]:text-xs [&>[data-part=group-label]]:font-medium [&>[data-part=group-label]]:text-fg-subtle [&>ul]:m-0 [&>ul]:list-none [&>ul]:p-0',
  },
  render: (args) => renderComboboxOptions(args),
  play: inTestRunner(playGroups),
};

export const CSSGroups: Story = {
  name: 'CSS — Groups',
  parameters: { tailwind: false },
  args: {
    label: 'Ingredient',
    placeholder: 'Search ingredients…',
    options: GROUPED_FOOD,
    diacriticInsensitive: true,
  },
  render: (args) => html`
    <style>
      ${CSS_FIELD} .cbx16 [data-part='group'] {
        display: block;
      }
      /* A rule between groups, and under the ungrouped options that come first. */
      .cbx16 [data-part='group']:not(:first-child) {
        margin-top: 4px;
        padding-top: 4px;
        border-top: 1px solid var(--demo-line);
      }
      .cbx16 [data-part='group-label'] {
        display: block;
        padding: 8px 12px 4px;
        font-size: 12px;
        line-height: calc(16 / 12);
        font-weight: 500;
        color: var(--demo-fg-subtle);
      }
    </style>
    <div class="cbx16">${renderComboboxOptions(args)}</div>
  `,
  play: inTestRunner(playGroups),
};

// -- Async: loading, prompt, open on focus -----------------------------------------------

export const TailwindAsync: Story = {
  name: 'Tailwind — Async',
  parameters: { tailwind: true },
  args: {
    ...TW_FIELD,
    ...asyncArgs,
    // The ring turns only when motion is welcome; still, it reads as a busy mark beside the text.
    loadingClass:
      'flex items-center gap-2 px-3 py-2 text-sm text-fg-subtle before:h-3 before:w-3 before:rounded-full before:border-2 before:border-line-strong before:border-t-accent motion-safe:before:animate-spin',
  },
  render: (args) => renderComboboxOptions(args, { onInputChange: asyncSearch() }),
  play: inTestRunner(playAsync),
};

export const CSSAsync: Story = {
  name: 'CSS — Async',
  parameters: { tailwind: false },
  args: { ...asyncArgs },
  render: (args) => html`
    <style>
      ${CSS_FIELD} .cbx16 [data-part='loading'] {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .cbx16 [data-part='loading'][hidden] {
        display: none;
      }
      /* The ring turns only when motion is welcome; still, it reads as a busy mark. */
      .cbx16 [data-part='loading']::before {
        content: '';
        box-sizing: border-box;
        width: 12px;
        height: 12px;
        border-radius: 50%;
        border: 2px solid var(--demo-line-strong);
        border-top-color: var(--demo-accent);
      }
      @keyframes cbx16-spin {
        to {
          transform: rotate(360deg);
        }
      }
      @media (prefers-reduced-motion: no-preference) {
        .cbx16 [data-part='loading']::before {
          animation: cbx16-spin 1s linear infinite;
        }
      }
    </style>
    <div class="cbx16">${renderComboboxOptions(args, { onInputChange: asyncSearch() })}</div>
  `,
  play: inTestRunner(playAsync),
};

// -- Match highlight -----------------------------------------------------------------------

const playHighlight = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const input = canvas.getByRole('combobox');
  await userEvent.click(input);
  await userEvent.type(input, 'er');
  await waitFor(() =>
    expect(canvasElement.querySelector('mark[data-part="match"]')).toHaveTextContent('er'),
  );
};

const highlightArgs = {
  label: 'Fruit',
  placeholder: 'Try "er", or "elb" with fuzzy',
  highlightMatches: true,
  filterMode: ['startsWith', 'wordStartsWith', 'contains', 'fuzzy'],
  helperText: 'The matched text is marked, by the mode that ranked the option.',
};

export const TailwindHighlight: Story = {
  name: 'Tailwind — Highlight',
  parameters: { tailwind: true },
  args: {
    ...TW_FIELD,
    ...highlightArgs,
    // Heavier and underlined as well as coloured: the match never rests on colour alone.
    matchClass: 'bg-transparent font-bold text-accent-fg underline underline-offset-2',
  },
  render: (args) => renderCombobox(args),
  play: inTestRunner(playHighlight),
};

export const CSSHighlight: Story = {
  name: 'CSS — Highlight',
  parameters: { tailwind: false },
  args: { ...highlightArgs },
  render: (args) => html`
    <style>
      /* Heavier and underlined as well as coloured: the match never rests on colour alone. */
      ${CSS_FIELD} .cbx16 [data-part='match'] {
        background: none;
        color: var(--demo-accent-fg);
        font-weight: 700;
        text-decoration: underline;
        text-underline-offset: 2px;
      }
    </style>
    <div class="cbx16">${renderCombobox(args)}</div>
  `,
  play: inTestRunner(playHighlight),
};

// -- Free text -------------------------------------------------------------------------------
// allowCustomValue: the suggestions are an assist, not a constraint. Whatever is typed is the
// value on Enter or blur, matching option or not, and the text is never reverted; a query that
// matches nothing just leaves the list closed (there is no "No options" state to show).

const JOB_TITLES = [
  'Accessibility specialist',
  'Design engineer',
  'Engineering manager',
  'Frontend engineer',
  'Product designer',
  'Product manager',
  'Technical writer',
  'UX researcher',
];

const freeTextArgs = {
  label: 'Job title',
  placeholder: 'e.g. Product designer',
  helperText: 'Pick a suggestion or type your own title.',
  allowCustomValue: true,
  clearable: true,
  name: 'jobTitle',
  autocomplete: 'organization-title',
  options: JOB_TITLES,
};

const playFreeText = async ({ args, canvasElement }: { args: any; canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const input = canvas.getByRole('combobox');
  await userEvent.click(input);
  await userEvent.type(input, 'Chief tortilla officer{Enter}');
  await waitFor(() =>
    expect(args.onEmptyTortillaComboboxChange).toHaveBeenCalledWith(
      expect.objectContaining({ detail: 'Chief tortilla officer' }),
    ),
  );
  // Free text is never reverted to an option's label.
  expect(input).toHaveValue('Chief tortilla officer');
};

export const TailwindFreeText: Story = {
  name: 'Tailwind — Free text',
  parameters: { tailwind: true },
  args: { ...TW_FIELD, ...freeTextArgs },
  render: (args) => renderComboboxOptions(args),
  play: inTestRunner(playFreeText),
};

export const CSSFreeText: Story = {
  name: 'CSS — Free text',
  parameters: { tailwind: false },
  args: { ...freeTextArgs },
  render: (args) => html`
    <style>
      ${CSS_FIELD}
    </style>
    <div class="cbx16">${renderComboboxOptions(args)}</div>
  `,
  play: inTestRunner(playFreeText),
};

/**
 * The create row: the plus on an accent tile and the text in the accent colour, heavier, so it
 * never reads as one more suggestion; after the suggestions, a rule sets it apart.
 */
const TW_CREATE_LABEL =
  'inline-flex items-center gap-2 font-medium text-accent-fg [&>[data-part=create-icon]]:inline-grid [&>[data-part=create-icon]]:size-5 [&>[data-part=create-icon]]:shrink-0 [&>[data-part=create-icon]]:place-items-center [&>[data-part=create-icon]]:rounded-sm [&>[data-part=create-icon]]:bg-accent [&>[data-part=create-icon]]:text-base [&>[data-part=create-icon]]:text-on-accent [&>[data-part=create-icon]]:leading-none';
const TW_CREATE_OPTION = `${TW_OPTION} [&:has([data-part=create-label]):not(:first-child)]:relative [&:has([data-part=create-label]):not(:first-child)]:mt-2 [&:has([data-part=create-label]):not(:first-child)]:before:absolute [&:has([data-part=create-label]):not(:first-child)]:before:inset-x-1 [&:has([data-part=create-label]):not(:first-child)]:before:-top-1 [&:has([data-part=create-label]):not(:first-child)]:before:h-px [&:has([data-part=create-label]):not(:first-child)]:before:bg-line`;
/** A created value (none of the options): a dashed accent edge on the surface, not the tint. */
const TW_CHIP_CREATED =
  '[[data-custom=true]>&]:border [[data-custom=true]>&]:border-dashed [[data-custom=true]>&]:border-accent [[data-custom=true]>&]:bg-surface';

export const TailwindCreatable: Story = {
  name: 'Tailwind — Creatable',
  parameters: { tailwind: true },
  args: {
    ...TW_FIELD,
    ...creatableArgs,
    optionClass: TW_CREATE_OPTION,
    createLabelClass: TW_CREATE_LABEL,
    chipClass: `${TW_CHIP} ${TW_CHIP_CREATED}`,
    chipRemoveClass: TW_CHIP_REMOVE,
  },
  render: (args) => renderComboboxOptions(args),
  play: inTestRunner(playCreatable),
};

export const CSSCreatable: Story = {
  name: 'CSS — Creatable',
  parameters: { tailwind: false },
  args: { ...creatableArgs },
  render: (args) => html`
    <style>
      ${CSS_FIELD +
      CSS_CHIPS}
      /* The create row: the plus on an accent tile and the text in the accent colour, heavier,
         so it never reads as one more suggestion; after the suggestions, a rule sets it apart. */
      .cbx16 [data-part='create-label'] {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        font-weight: 500;
        color: var(--demo-accent-fg);
      }
      .cbx16 [data-part='create-icon'] {
        display: inline-grid;
        flex-shrink: 0;
        place-items: center;
        width: 20px;
        height: 20px;
        border-radius: var(--demo-radius-sm);
        background: var(--demo-accent);
        color: var(--demo-on-accent);
        font-size: 16px;
        line-height: 1;
      }
      .cbx16 [data-part='option']:has([data-part='create-label']):not(:first-child) {
        position: relative;
        margin-top: 8px;
      }
      .cbx16 [data-part='option']:has([data-part='create-label']):not(:first-child)::before {
        content: '';
        position: absolute;
        inset-inline: 4px;
        top: -4px;
        height: 1px;
        background: var(--demo-line);
      }
      /* A created value (none of the options): a dashed accent edge on the surface, not the
         tint. */
      .cbx16 [data-part='chip'][data-custom='true'] > [data-empty-tortilla-component-name='chip'] {
        border: 1px dashed var(--demo-accent);
        background: var(--demo-surface);
      }
    </style>
    <div class="cbx16">${renderComboboxOptions(args)}</div>
  `,
  play: inTestRunner(playCreatable),
};
