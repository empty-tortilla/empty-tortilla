import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const CITIES = [
  'Paris',
  'Prague',
  'Perth',
  'London',
  'Lisbon',
  'Lima',
  'Madrid',
  'Manila',
  'Berlin',
  'Bangkok',
];

const meta: Meta = {
  title: 'Form/Autocomplete',
  component: 'empty-tortilla-autocomplete',
  tags: ['autodocs'],
  args: {
    live: 'polite',
    errorLive: 'polite',
    autocomplete: 'off',
    disabled: false,
    filterMode: 'contains',
    highlightMatches: false,
    invalid: false,
    loading: false,
    loadingText: 'Loading…',
    selectedAnnouncement: '{label} selected',
    // The count said once typing pauses; one text, or one per plural form.
    resultsLabel: { one: '{count} result', other: '{count} results' },
    label: 'City',
    readonly: false,
    required: false,
    requiredMessage: 'Fill in this field',
    placement: 'bottom-start',
    strategy: 'absolute',
    suggestions: CITIES,
    onEmptyTortillaAutocompleteInput: fn(),
    onEmptyTortillaAutocompleteChange: fn(),
    onEmptyTortillaAutocompleteFocus: fn(),
    onEmptyTortillaAutocompleteBlur: fn(),
  },
  argTypes: {
    live: { control: 'select', options: ['polite', 'assertive', 'off'] },
    errorLive: { control: 'select', options: ['polite', 'assertive', 'off'] },
    label: { control: 'text' },
    placeholder: { control: 'text' },
    helperText: { control: 'text' },
    errorText: { control: 'text' },
    value: { control: 'text' },
    defaultValue: { control: 'text' },
    suggestions: {
      control: false,
      description: 'string[] — set via a story fixture, not a Controls text field',
    },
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
    minQueryLength: { control: 'number' },
    maxResults: { control: 'number' },
    loading: { control: 'boolean' },
    loadingText: { control: 'text' },
    selectedAnnouncement: { control: 'text' },
    resultsLabel: { control: 'object' },
    // Unset: the page's language (the closest `lang`), for the count's digits.
    locale: { control: 'text' },
    highlightMatches: { control: 'boolean' },
    invalid: { control: 'boolean' },
    disabled: { control: 'boolean' },
    required: { control: 'boolean' },
    requiredMessage: { control: 'text' },
    readonly: { control: 'boolean' },
    name: { control: 'text' },
    autocomplete: { control: 'text' },
    inputId: { control: 'text' },
    ariaDescribedby: { control: 'text' },
    ariaLabel: { control: 'text' },
    ariaLabelledby: { control: 'text' },
    placement: {
      control: 'select',
      options: ['bottom-start', 'bottom', 'bottom-end', 'top-start', 'top', 'top-end'],
    },
    strategy: { control: 'inline-radio', options: ['absolute', 'fixed'] },
    zIndex: { control: 'number' },
    outerClass: { control: 'text' },
    labelClass: { control: 'text' },
    inputWrapperClass: { control: 'text' },
    inputClass: { control: 'text' },
    panelClass: { control: 'text' },
    optionClass: { control: 'text' },
    helperClass: { control: 'text' },
    errorClass: { control: 'text' },
    loadingClass: { control: 'text' },
    matchClass: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

/** Every prop bound through args so any story's Controls panel works. */
const renderAutocomplete = (args: Record<string, any>) => html`
  <empty-tortilla-autocomplete
    .live=${args.live ?? 'polite'}
    .errorLive=${args.errorLive ?? 'polite'}
    .label=${args.label ?? 'City'}
    .placeholder=${args.placeholder}
    .helperText=${args.helperText}
    .errorText=${args.errorText}
    .value=${args.value}
    .defaultValue=${args.defaultValue}
    .suggestions=${args.suggestions ?? CITIES}
    .filterMode=${args.filterMode ?? 'contains'}
    .minQueryLength=${args.minQueryLength}
    .maxResults=${args.maxResults}
    ?loading=${Boolean(args.loading)}
    .loadingText=${args.loadingText ?? 'Loading…'}
    .selectedAnnouncement=${args.selectedAnnouncement ?? '{label} selected'}
    .resultsLabel=${args.resultsLabel ?? { one: '{count} result', other: '{count} results' }}
    .locale=${args.locale}
    ?highlight-matches=${Boolean(args.highlightMatches)}
    .loadingClass=${args.loadingClass}
    .matchClass=${args.matchClass}
    ?invalid=${Boolean(args.invalid)}
    ?disabled=${Boolean(args.disabled)}
    ?required=${Boolean(args.required)}
    .requiredMessage=${args.requiredMessage ?? 'Fill in this field'}
    ?readonly=${Boolean(args.readonly)}
    .name=${args.name}
    .autocomplete=${args.autocomplete ?? 'off'}
    .inputId=${args.inputId}
    .ariaDescribedby=${args.ariaDescribedby}
    .ariaLabel=${args.ariaLabel}
    .ariaLabelledby=${args.ariaLabelledby}
    .placement=${args.placement ?? 'bottom-start'}
    .strategy=${args.strategy ?? 'absolute'}
    .zIndex=${args.zIndex}
    .outerClass=${args.outerClass}
    .labelClass=${args.labelClass}
    .inputWrapperClass=${args.inputWrapperClass}
    .inputClass=${args.inputClass}
    .panelClass=${args.panelClass}
    .optionClass=${args.optionClass}
    .helperClass=${args.helperClass}
    .errorClass=${args.errorClass}
    @emptyTortillaAutocompleteInput="${args.onEmptyTortillaAutocompleteInput}"
    @emptyTortillaAutocompleteChange="${args.onEmptyTortillaAutocompleteChange}"
    @emptyTortillaAutocompleteFocus="${args.onEmptyTortillaAutocompleteFocus}"
    @emptyTortillaAutocompleteBlur="${args.onEmptyTortillaAutocompleteBlur}"
  ></empty-tortilla-autocomplete>
`;

/**
 * Bare by design: the label, a plain text input and, once you type, the matching cities as a
 * plain list in the page flow. Type "pr" to see Prague.
 */
export const Default: Story = {
  args: { placeholder: 'Type a city…' },
  render: (args) => renderAutocomplete(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole('combobox');
    await userEvent.type(input, 'pr');
    await waitFor(() => {
      expect(canvas.getByRole('option', { name: 'Prague' })).toBeInTheDocument();
    });
  }),
};

/**
 * Type a city that is not in the list, such as "Nowhereville", then press Tab: no suggestion
 * shows, and the text you typed is kept as the value.
 */
export const FreeText: Story = {
  name: 'Free text (no matching suggestion)',
  render: (args) => renderAutocomplete(args),
  play: inTestRunner(async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole('combobox');
    await userEvent.type(input, 'Nowhereville');
    expect(canvas.queryByRole('option')).not.toBeInTheDocument();
    await userEvent.tab();
    expect(args.onEmptyTortillaAutocompleteChange).toHaveBeenCalledWith(
      expect.objectContaining({ detail: 'Nowhereville' }),
    );
    expect(input).toHaveValue('Nowhereville');
  }),
};

/**
 * Type "p", press ArrowDown to move to the first suggestion, then Enter: the field fills in
 * with Paris. Escape closes the list without picking.
 */
export const KeyboardNavigation: Story = {
  name: 'Keyboard navigation',
  render: (args) => renderAutocomplete(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole('combobox');
    await userEvent.type(input, 'p');
    await waitFor(() => {
      expect(canvas.getAllByRole('option').length).toBeGreaterThan(0);
    });
    await userEvent.keyboard('{ArrowDown}{Enter}');
    await waitFor(() => {
      expect(input).toHaveValue('Paris');
    });
  }),
};

export const WithHelper: Story = {
  name: 'With helper text',
  args: { helperText: 'Start typing to see suggestions.' },
  render: (args) => renderAutocomplete(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Start typing to see suggestions.')).toBeInTheDocument();
  }),
};

export const Invalid: Story = {
  args: { invalid: true, errorText: 'Please choose a valid city.', value: 'Nowhereville' },
  render: (args) => renderAutocomplete(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Please choose a valid city.')).toBeInTheDocument();
  }),
};

export const Disabled: Story = {
  args: { value: 'Paris', disabled: true },
  render: (args) => renderAutocomplete(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('combobox')).toBeDisabled();
  }),
};

export const Fuzzy: Story = {
  name: 'Fuzzy filterMode',
  args: { filterMode: 'fuzzy', placeholder: 'Try "bnk" for Bangkok' },
  render: (args) => renderAutocomplete(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole('combobox');
    await userEvent.type(input, 'bnk');
    await waitFor(() => {
      expect(canvas.getByRole('option', { name: 'Bangkok' })).toBeInTheDocument();
    });
  }),
};

// ── Tailwind styled ────────────────────────────────────────────────────────

// The label, helper and error live in the composed field, one level below `outerClass`, so
// the label carries its own spacing. The helper and error text are dressed from the root
// here; `helperClass` / `errorClass` take the same utilities directly.
export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    placeholder: 'Type a city…',
    outerClass:
      'relative flex w-64 max-w-full flex-col [&_[data-part=helper]]:mt-1.5 [&_[data-part=helper]]:block [&_[data-part=helper]]:text-xs [&_[data-part=helper]]:text-fg-subtle [&_[data-part=error]]:mt-1.5 [&_[data-part=error]]:block [&_[data-part=error]]:text-xs [&_[data-part=error]]:text-danger-fg',
    labelClass: 'mb-1.5 block text-sm font-medium text-fg',
    inputWrapperClass:
      'flex h-9 items-center rounded-md border border-line-strong bg-surface focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring data-[state=invalid]:border-danger data-[state=readonly]:bg-subtle data-[state=disabled]:cursor-not-allowed data-[state=disabled]:opacity-50',
    inputClass:
      'h-full min-w-0 flex-1 bg-transparent px-3 text-sm text-fg outline-hidden placeholder:text-fg-subtle disabled:cursor-not-allowed',
    panelClass: 'z-10 min-w-full rounded-lg border border-line bg-surface p-1 shadow-md',
    optionClass:
      'cursor-pointer rounded-md px-3 py-2 text-sm text-fg data-[state~=selected]:bg-accent-soft data-[state~=selected]:font-medium data-[state~=selected]:text-accent-fg data-[state~=active]:bg-muted',
  },
  render: (args) => renderAutocomplete(args),
  play: inTestRunner(async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole('combobox');
    await userEvent.type(input, 'p');
    expect(args.onEmptyTortillaAutocompleteInput).toHaveBeenCalled();
  }),
};

// ── CSS styled ─────────────────────────────────────────────────────────────

/**
 * The field of the CSS stories — the same design as the Tailwind ones, from the demo theme's
 * custom properties. Tailwind is off in them, so there is no preflight: every reset the design
 * relies on is written out, under the wrapper class. The root is the composed combobox's own
 * element (the autocomplete host only wraps it); the option state is matched with ~= because a
 * row can be selected and active at once.
 */
const AUTOCOMPLETE_CSS = `
      .css-autocomplete-demo [data-empty-tortilla-component-name='combobox'] {
        position: relative;
        display: flex;
        flex-direction: column;
        width: 256px;
        max-width: 100%;
      }
      .css-autocomplete-demo [data-empty-tortilla-component-name='label'] {
        display: block;
        margin-bottom: 6px;
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        color: var(--demo-fg);
      }
      .css-autocomplete-demo [data-part='input-wrapper'] {
        display: flex;
        align-items: center;
        box-sizing: border-box;
        height: 36px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
      }
      .css-autocomplete-demo [data-part='input-wrapper']:focus-within {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .css-autocomplete-demo [data-part='input-wrapper'][data-state='invalid'] {
        border-color: var(--demo-danger);
      }
      .css-autocomplete-demo [data-part='input-wrapper'][data-state='readonly'] {
        background: var(--demo-subtle);
      }
      .css-autocomplete-demo [data-part='input-wrapper'][data-state='disabled'] {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .css-autocomplete-demo [data-part='input'] {
        flex: 1;
        min-width: 0;
        box-sizing: border-box;
        height: 100%;
        margin: 0;
        padding: 0 12px;
        border: none;
        border-radius: 0;
        background: transparent;
        color: var(--demo-fg);
        font: inherit;
        font-size: 14px;
        line-height: 20px;
        /* The wrapper draws the focus outline; transparent, not none, so forced colors
           still paint one on the input itself. */
        outline: 2px solid transparent;
      }
      .css-autocomplete-demo [data-part='input']::placeholder {
        color: var(--demo-fg-subtle);
        opacity: 1;
      }
      .css-autocomplete-demo [data-part='input']:disabled {
        cursor: not-allowed;
      }
      .css-autocomplete-demo [data-part='listbox'] [data-part='panel'] {
        z-index: 10;
        box-sizing: border-box;
        min-width: 100%;
        padding: 4px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow);
      }
      .css-autocomplete-demo [data-empty-tortilla-component-name='listbox'] {
        margin: 0;
        padding: 0;
        list-style: none;
      }
      .css-autocomplete-demo [data-part='option'] {
        padding: 8px 12px;
        border-radius: var(--demo-radius);
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg);
        cursor: pointer;
      }
      .css-autocomplete-demo [data-part='option'][data-state~='selected'] {
        background: var(--demo-accent-soft);
        color: var(--demo-accent-fg);
        font-weight: 500;
      }
      .css-autocomplete-demo [data-part='option'][data-state~='active'] {
        background: var(--demo-muted);
      }
      .css-autocomplete-demo [data-part='helper'],
      .css-autocomplete-demo [data-part='error'] {
        display: block;
        margin-top: 6px;
        font-size: 12px;
        line-height: 16px;
      }
      .css-autocomplete-demo [data-part='helper'] {
        color: var(--demo-fg-subtle);
      }
      .css-autocomplete-demo [data-part='error'] {
        color: var(--demo-danger-fg);
      }
`;

/** A CSS story: the shared field, that story's own rules (under its scope class) and the field. */
const renderCssAutocomplete = (args: Record<string, any>, scope = '', css = '') => html`
  <style>
    ${AUTOCOMPLETE_CSS}${css}
  </style>
  <div class="css-autocomplete-demo ${scope}">${renderAutocomplete(args)}</div>
`;

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  args: { placeholder: 'Type a city…' },
  render: (args) => renderCssAutocomplete(args),
  play: inTestRunner(async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole('combobox');
    await userEvent.type(input, 'p');
    expect(args.onEmptyTortillaAutocompleteInput).toHaveBeenCalled();
  }),
};

// ── Highlighted matches and a loading row ──────────────────────────────────
// The search-as-you-type variation: each suggestion wraps the text the query matched in a
// `match` mark, and while results are on their way (`loading`) the list holds one status row
// instead of options. The mark is told by weight and an underline, never by colour alone, and
// it takes the row's own colour so it reads the same on the hover fill and the selected tint.

const searchPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  await userEvent.type(canvas.getByRole('combobox'), 'ma');
  await waitFor(() => {
    expect(canvasElement.querySelectorAll('[data-part="match"]').length).toBeGreaterThan(0);
  });
  expect(canvas.getByRole('option', { name: 'Madrid' })).toBeInTheDocument();
};

export const TailwindHighlightMatches: Story = {
  name: 'Tailwind — Highlighted matches',
  parameters: { tailwind: true },
  args: {
    ...TailwindStyled.args,
    placeholder: 'Search cities…',
    highlightMatches: true,
    filterMode: 'wordStartsWith',
    matchClass:
      'bg-transparent font-semibold text-current underline decoration-accent decoration-2 underline-offset-2',
    loadingClass: 'px-3 py-2 text-sm text-fg-subtle',
  },
  render: (args) => renderAutocomplete(args),
  play: inTestRunner(searchPlay),
};

const SEARCH_CSS = `
      /* The mark: weight and an underline, in the row's own colour. The browser paints a
         mark yellow on black by default, so both are reset. */
      .css-autocomplete-demo.css-autocomplete-search [data-part='match'] {
        background: transparent;
        color: inherit;
        font-weight: 600;
        text-decoration: underline;
        text-decoration-color: var(--demo-accent);
        text-decoration-thickness: 2px;
        text-underline-offset: 2px;
      }
      /* The status row shown in place of the options while loading. */
      .css-autocomplete-demo.css-autocomplete-search [data-part='loading'] {
        padding: 8px 12px;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg-subtle);
      }
`;

export const CSSHighlightMatches: Story = {
  name: 'CSS — Highlighted matches',
  parameters: { tailwind: false },
  args: { placeholder: 'Search cities…', highlightMatches: true, filterMode: 'wordStartsWith' },
  render: (args) => renderCssAutocomplete(args, 'css-autocomplete-search', SEARCH_CSS),
  play: inTestRunner(searchPlay),
};
