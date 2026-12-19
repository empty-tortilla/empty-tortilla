import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Form/InputGroup',
  component: 'empty-tortilla-input-group',
  tags: ['autodocs'],
  args: {
    disabled: false,
    invalid: false,
  },
  argTypes: {
    invalid: { control: 'boolean' },
    disabled: { control: 'boolean' },
    outerClass: { control: 'text' },
    startClass: { control: 'text' },
    endClass: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

/** Every prop bound through args so any story's Controls panel works. */
const renderInputGroup = (
  args: Record<string, any>,
  slot: ReturnType<typeof html> = html`<input
    type="text"
    inputmode="decimal"
    aria-label="Amount"
    placeholder="0.00"
  />`,
) => html`
  <empty-tortilla-input-group
    ?invalid=${Boolean(args.invalid)}
    ?disabled=${Boolean(args.disabled)}
    .outerClass=${args.outerClass}
    .startClass=${args.startClass}
    .endClass=${args.endClass}
  >
    <span slot="start">$</span>
    ${slot}
    <span slot="end">USD</span>
  </empty-tortilla-input-group>
`;

/**
 * Bare by design: the "$" and "USD" addons inline around a native input; joining them into one
 * field is the stylesheet's job.
 */
export const Default: Story = {
  render: (args) => renderInputGroup(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('$')).toBeInTheDocument();
    expect(canvas.getByText('USD')).toBeInTheDocument();
    expect(canvas.getByRole('textbox')).toBeInTheDocument();
  }),
};

/**
 * `invalid` only mirrors the wrapped control's state onto the wrapper (`data-state="invalid"`)
 * for styling; the input itself says it is invalid with `aria-invalid`, as here.
 */
export const Invalid: Story = {
  parameters: { stateMarks: true },
  args: { invalid: true },
  render: (args) =>
    renderInputGroup(
      args,
      html`<input
        type="text"
        inputmode="decimal"
        aria-label="Amount"
        placeholder="0.00"
        aria-invalid=${args.invalid ? 'true' : 'false'}
      />`,
    ),
};

export const Disabled: Story = {
  args: { disabled: true },
  render: (args) =>
    renderInputGroup(
      args,
      html`<input
        type="text"
        inputmode="decimal"
        aria-label="Amount"
        placeholder="0.00"
        disabled
      />`,
    ),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('textbox')).toBeDisabled();
  }),
};

// ── With icon ──────────────────────────────────────────────────────────────
// A search box: an icon in `start`, no `end` content at all — the wrapper's own
// slots render empty when unused, matching every other slot pair in this library.
// This is also the library-integration point for a generic wrapper like this one:
// it interoperates with empty-tortilla components as slot content (an icon here,
// a native <select> in WithSelect below), not by composing one specific input
// internally — see the component's own JSDoc for why.

export const WithIcon: Story = {
  name: 'With icon (search box)',
  render: (args) => html`
    <empty-tortilla-input-group
      ?invalid=${Boolean(args.invalid)}
      ?disabled=${Boolean(args.disabled)}
      .outerClass=${args.outerClass}
      .startClass=${args.startClass}
      .endClass=${args.endClass}
    >
      <empty-tortilla-icon slot="start" icon="lucide:search"></empty-tortilla-icon>
      <input type="search" aria-label="Search" placeholder="Search…" />
    </empty-tortilla-input-group>
  `,
};

// ── With a non-input control ─────────────────────────────────────────────────
// Demonstrates the "wraps *any* control" claim concretely, not just in prose: a
// native <select> — not an <input> of any type — wrapped the exact same way.
// Nothing about this component is text-field-specific.

export const WithSelect: Story = {
  name: 'With a non-input control (select)',
  render: (args) => html`
    <empty-tortilla-input-group
      ?invalid=${Boolean(args.invalid)}
      ?disabled=${Boolean(args.disabled)}
      .outerClass=${args.outerClass}
      .startClass=${args.startClass}
      .endClass=${args.endClass}
    >
      <empty-tortilla-icon slot="start" icon="lucide:globe"></empty-tortilla-icon>
      <select aria-label="Country">
        <option>United States</option>
        <option>France</option>
        <option>Tunisia</option>
      </select>
    </empty-tortilla-input-group>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('combobox', { name: 'Country' })).toBeInTheDocument();
  }),
};

// ── Tailwind styled ────────────────────────────────────────────────────────

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    outerClass:
      'flex w-full max-w-80 items-center gap-1.5 rounded-md border border-line-strong bg-surface px-3 has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-ring [&[data-state=invalid]]:border-danger [&[data-state=disabled]]:cursor-not-allowed [&[data-state=disabled]]:opacity-50',
    startClass: 'text-sm text-fg-muted',
    endClass: 'text-sm text-fg-muted',
  },
  render: (args) =>
    renderInputGroup(
      args,
      html`<input
        type="text"
        inputmode="decimal"
        aria-label="Amount"
        placeholder="0.00"
        ?disabled=${Boolean(args.disabled)}
        aria-invalid=${args.invalid ? 'true' : 'false'}
        class="h-8.5 min-w-0 flex-1 bg-transparent text-sm text-fg outline-hidden placeholder:text-fg-subtle disabled:cursor-not-allowed"
      />`,
    ),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole('textbox');
    await input.focus();
    expect(canvas.getByText('$')).toBeInTheDocument();
  }),
};

// ── CSS styled ─────────────────────────────────────────────────────────────

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  render: (args) => html`
    <style>
      .css-input-group-demo [data-empty-tortilla-component-name='input-group'] {
        display: flex;
        align-items: center;
        gap: 6px;
        box-sizing: border-box;
        width: 100%;
        max-width: 320px;
        padding: 0 12px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
      }
      .css-input-group-demo
        [data-empty-tortilla-component-name='input-group']:has(input:focus-visible) {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .css-input-group-demo
        [data-empty-tortilla-component-name='input-group'][data-state='invalid'] {
        border-color: var(--demo-danger);
      }
      .css-input-group-demo
        [data-empty-tortilla-component-name='input-group'][data-state='disabled'] {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .css-input-group-demo [data-part='start'],
      .css-input-group-demo [data-part='end'] {
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg-muted);
      }
      /* The row's height less the border, no vertical padding: the browser centres the text. */
      .css-input-group-demo input {
        flex: 1;
        min-width: 0;
        box-sizing: border-box;
        height: 34px;
        margin: 0;
        border: none;
        outline: 2px solid transparent;
        padding: 0;
        font: inherit;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg);
        background: transparent;
      }
      .css-input-group-demo input::placeholder {
        color: var(--demo-fg-subtle);
      }
      .css-input-group-demo input:disabled {
        cursor: not-allowed;
      }
    </style>
    <div class="css-input-group-demo">
      ${renderInputGroup(
        args,
        html`<input
          type="text"
          inputmode="decimal"
          aria-label="Amount"
          placeholder="0.00"
          ?disabled=${Boolean(args.disabled)}
          aria-invalid=${args.invalid ? 'true' : 'false'}
        />`,
      )}
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('$')).toBeInTheDocument();
  }),
};

// ── Pair: phone input ────────────────────────────────────────────────────────────
// A country select in the start addon picks the dial code and the national mask; the field is
// an input mask. Every input-group prop is bound as the helper does; the addons are the story's.

const PHONE_COUNTRIES = [
  { code: 'US', dial: '+1', flag: '🇺🇸', mask: '(999) 999-9999', sample: '(555) 123-4567' },
  { code: 'FR', dial: '+33', flag: '🇫🇷', mask: '9 99 99 99 99', sample: '6 12 34 56 78' },
  { code: 'TN', dial: '+216', flag: '🇹🇳', mask: '99 999 999', sample: '20 123 456' },
  { code: 'GB', dial: '+44', flag: '🇬🇧', mask: '9999 999999', sample: '7700 900123' },
];

const onPhoneCountry = (e: CustomEvent<string | string[]>) => {
  const root = (e.currentTarget as HTMLElement).closest<HTMLElement>('[data-phone]')!;
  const country = PHONE_COUNTRIES.find((c) => c.code === e.detail) ?? PHONE_COUNTRIES[0];
  const mask = root.querySelector('empty-tortilla-input-mask') as HTMLElement & {
    mask: string;
    placeholder?: string;
    value?: string;
  };
  mask.value = '';
  mask.mask = country.mask;
  mask.placeholder = country.sample;
  root.querySelector<HTMLElement>('[data-dial]')!.textContent = country.dial;
};

const phonePlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const country = canvas.getByRole('combobox', { name: 'Country' }) as HTMLSelectElement;
  const phone = canvas.getByRole('textbox', { name: 'Phone number' }) as HTMLInputElement;
  expect(canvas.getByText('+1')).toBeInTheDocument();
  await userEvent.type(phone, '5551234567');
  await waitFor(() => expect(phone).toHaveValue('(555) 123-4567'));
  await userEvent.selectOptions(country, 'FR');
  await waitFor(() => expect(canvas.getByText('+33')).toBeInTheDocument());
  await waitFor(() => expect(phone).toHaveValue(''));
  await userEvent.type(phone, '612345678');
  await waitFor(() => expect(phone).toHaveValue('6 12 34 56 78'));
};

const renderPhoneInput = (
  args: Record<string, any>,
  cls: {
    label: string;
    select: string;
    dial: string;
    input: string;
    flag: string;
    mask?: string;
  },
) => html`
  <empty-tortilla-input-group
    ?invalid=${Boolean(args.invalid)}
    ?disabled=${Boolean(args.disabled)}
    .outerClass=${args.outerClass}
    .startClass=${args.startClass}
    .endClass=${args.endClass}
  >
    <empty-tortilla-select
      slot="start"
      label="Country"
      label-class=${cls.label}
      value="US"
      ?disabled=${Boolean(args.disabled)}
      .selectClass=${cls.select}
      @emptyTortillaSelectChange=${onPhoneCountry}
    >
      ${PHONE_COUNTRIES.map(
        (c) => html`<option value=${c.code}>${c.flag} ${c.code} ${c.dial}</option>`,
      )}
    </empty-tortilla-select>
    <span slot="start" data-dial class=${cls.dial}>+1</span>
    <empty-tortilla-input-mask
      label="Phone number"
      label-class=${cls.label}
      mask="(999) 999-9999"
      placeholder="(555) 123-4567"
      field-input-mode="tel"
      autocomplete="tel-national"
      ?disabled=${Boolean(args.disabled)}
      ?invalid=${Boolean(args.invalid)}
      class=${cls.mask ?? ''}
      .inputClass=${cls.input}
    ></empty-tortilla-input-mask>
    <empty-tortilla-icon
      slot="end"
      icon="lucide:phone"
      size="16"
      class=${cls.flag}
    ></empty-tortilla-icon>
  </empty-tortilla-input-group>
`;

/**
 * The country, the dial code and the number are text in three different boxes (a native select,
 * a span, an input). The select and the input share the row's inner height, so the browser
 * centres their text alike, and the dial code's line box is centred with them. The select draws
 * its own inset focus ring; the group's ring is for the number only, so the two never stack.
 */
export const TailwindPhoneInput: Story = {
  name: 'Tailwind — Phone input',
  parameters: { tailwind: true },
  args: {
    ...TailwindStyled.args,
    outerClass:
      'flex w-full max-w-96 items-center gap-2 rounded-md border border-line-strong bg-surface pe-3 has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-ring [&[data-state=invalid]]:border-danger [&[data-state=disabled]]:cursor-not-allowed [&[data-state=disabled]]:opacity-50',
    startClass: 'flex items-center gap-2 text-sm text-fg-muted',
    endClass: 'flex text-fg-muted',
  },
  render: (args) => html`
    <div data-phone>
      ${renderPhoneInput(args, {
        label: 'sr-only',
        select:
          'h-8.5 cursor-pointer rounded-s-[5px] border-0 border-e border-line bg-subtle ps-3 pe-8 text-sm text-fg outline-hidden focus:bg-surface focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed',
        dial: 'text-sm tabular-nums text-fg-muted',
        input:
          'h-8.5 w-full min-w-0 bg-transparent text-sm text-fg outline-hidden placeholder:text-fg-subtle disabled:cursor-not-allowed',
        flag: 'text-fg-muted',
        mask: 'min-w-0 flex-1',
      })}
    </div>
  `,
  play: inTestRunner(phonePlay),
};

export const CSSPhoneInput: Story = {
  name: 'CSS — Phone input',
  parameters: { tailwind: false },
  render: (args) => html`
    <style>
      .phone-demo [data-empty-tortilla-component-name='input-group'] {
        display: flex;
        align-items: center;
        gap: 8px;
        box-sizing: border-box;
        width: min(384px, 100%);
        padding-inline-end: 12px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
      }
      /* The number's ring; the select draws its own, inset, so the two never stack. */
      .phone-demo [data-empty-tortilla-component-name='input-group']:has(input:focus-visible) {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .phone-demo [data-empty-tortilla-component-name='input-group'][data-state='invalid'] {
        border-color: var(--demo-danger);
      }
      .phone-demo [data-empty-tortilla-component-name='input-group'][data-state='disabled'] {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .phone-demo [data-empty-tortilla-component-name='input-group'] > [data-part='start'] {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg-muted);
      }
      .phone-demo .phone-visually-hidden {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip: rect(0 0 0 0);
        white-space: nowrap;
      }
      /* The row's inner height: the group's border is the edge. */
      .phone-demo select {
        box-sizing: border-box;
        height: 34px;
        margin: 0;
        padding-block: 0;
        padding-inline: 12px 32px;
        border: 0;
        border-inline-end: 1px solid var(--demo-line);
        border-start-start-radius: calc(var(--demo-radius) - 1px);
        border-end-start-radius: calc(var(--demo-radius) - 1px);
        border-start-end-radius: 0;
        border-end-end-radius: 0;
        background: var(--demo-subtle);
        font: inherit;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg);
        outline: 2px solid transparent;
        cursor: pointer;
      }
      .phone-demo select:focus {
        background: var(--demo-surface);
      }
      .phone-demo select:focus-visible {
        outline-color: var(--demo-ring);
        outline-offset: -2px;
      }
      .phone-demo select:disabled,
      .phone-demo empty-tortilla-input-mask input:disabled {
        cursor: not-allowed;
      }
      /* The number's own face, so the dial code centres on the row as the number does. */
      .phone-demo [data-dial] {
        font-size: 14px;
        font-variant-numeric: tabular-nums;
        line-height: 20px;
        color: var(--demo-fg-muted);
      }
      .phone-demo empty-tortilla-input-mask {
        flex: 1;
        min-width: 0;
      }
      .phone-demo empty-tortilla-input-mask input {
        box-sizing: border-box;
        width: 100%;
        height: 34px;
        margin: 0;
        padding: 0;
        border: 0;
        background: transparent;
        font: inherit;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg);
        outline: 2px solid transparent;
      }
      .phone-demo empty-tortilla-input-mask input::placeholder {
        color: var(--demo-fg-subtle);
      }
      .phone-demo [data-empty-tortilla-component-name='input-group'] > [data-part='end'] {
        display: flex;
        color: var(--demo-fg-muted);
      }
      .phone-demo [data-empty-tortilla-component-name='input-group'] > [data-part='end'] svg {
        display: block;
      }
    </style>
    <div class="phone-demo" data-phone>
      ${renderPhoneInput(args, {
        label: 'phone-visually-hidden',
        select: '',
        dial: '',
        input: '',
        flag: '',
      })}
    </div>
  `,
  play: inTestRunner(phonePlay),
};

// ── Pair: an icon and an action addon (search with a clear button) ─────────────
// The other pairs put text or a select in the addons; here the start addon is a decorative
// icon and the end addon is a real button, a second Tab stop inside the group. The button
// hides while the field is empty (the input's placeholder is showing), clears the field and
// hands focus back to it. The native search-cancel glyph is turned off so there is one clear.

const clearSearch = (e: Event) => {
  const group = (e.currentTarget as HTMLElement).closest('empty-tortilla-input-group')!;
  const input = group.querySelector('input')!;
  input.value = '';
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.focus();
};

/** The helper's bindings with the story's own addons: `start`, the control, `end`. */
const renderInputGroupWith = (
  args: Record<string, any>,
  start: ReturnType<typeof html>,
  control: ReturnType<typeof html>,
  end: ReturnType<typeof html>,
) => html`
  <empty-tortilla-input-group
    ?invalid=${Boolean(args.invalid)}
    ?disabled=${Boolean(args.disabled)}
    .outerClass=${args.outerClass}
    .startClass=${args.startClass}
    .endClass=${args.endClass}
  >
    ${start} ${control} ${end}
  </empty-tortilla-input-group>
`;

const renderSearch = (args: Record<string, any>, cls: { input: string; button: string }) =>
  renderInputGroupWith(
    args,
    html`<empty-tortilla-icon slot="start" icon="lucide:search" size="16"></empty-tortilla-icon>`,
    html`<input
      type="search"
      enterkeyhint="search"
      autocomplete="off"
      aria-label="Search products"
      placeholder="Search products…"
      value="trail running shoes"
      ?disabled=${Boolean(args.disabled)}
      aria-invalid=${args.invalid ? 'true' : 'false'}
      class=${cls.input}
    />`,
    html`<button
      slot="end"
      type="button"
      aria-label="Clear search"
      ?disabled=${Boolean(args.disabled)}
      class=${cls.button}
      @click=${clearSearch}
    >
      <empty-tortilla-icon icon="lucide:x" size="16"></empty-tortilla-icon>
    </button>`,
  );

const searchPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const input = canvas.getByRole('searchbox', { name: 'Search products' });
  const clear = canvas.getByRole('button', { name: 'Clear search' });
  expect(input).toHaveValue('trail running shoes');
  await userEvent.click(clear);
  expect(input).toHaveValue('');
  expect(input).toHaveFocus();
  await waitFor(() => expect(getComputedStyle(clear).visibility).toBe('hidden'));
};

export const TailwindSearchWithClear: Story = {
  name: 'Tailwind — Search with clear button',
  parameters: { tailwind: true },
  args: {
    outerClass:
      'group/search flex w-full max-w-80 items-center gap-2 rounded-md border border-line-strong bg-surface ps-3 pe-1 has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-ring [&[data-state=invalid]]:border-danger [&[data-state=disabled]]:cursor-not-allowed [&[data-state=disabled]]:opacity-50',
    startClass: 'flex text-fg-subtle',
    endClass: 'flex',
  },
  render: (args) =>
    renderSearch(args, {
      input:
        'h-8.5 min-w-0 flex-1 bg-transparent text-sm text-fg outline-hidden placeholder:text-fg-subtle disabled:cursor-not-allowed [&::-webkit-search-cancel-button]:appearance-none',
      button:
        'grid size-7 cursor-pointer place-items-center rounded-sm text-fg-muted hover:enabled:bg-muted hover:enabled:text-fg focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ring disabled:cursor-not-allowed group-has-[input:placeholder-shown]/search:invisible [&_svg]:block',
    }),
  play: inTestRunner(searchPlay),
};

export const CSSSearchWithClear: Story = {
  name: 'CSS — Search with clear button',
  parameters: { tailwind: false },
  render: (args) => html`
    <style>
      .search-demo [data-empty-tortilla-component-name='input-group'] {
        display: flex;
        align-items: center;
        gap: 8px;
        box-sizing: border-box;
        width: min(320px, 100%);
        padding-inline: 12px 4px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
      }
      /* The field's ring; the clear button draws its own, so the two never stack. */
      .search-demo [data-empty-tortilla-component-name='input-group']:has(input:focus-visible) {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .search-demo [data-empty-tortilla-component-name='input-group'][data-state='invalid'] {
        border-color: var(--demo-danger);
      }
      .search-demo [data-empty-tortilla-component-name='input-group'][data-state='disabled'] {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .search-demo [data-part='start'] {
        display: flex;
        color: var(--demo-fg-subtle);
      }
      /* An inline svg sits on the text baseline, above the centre; a block one does not. */
      .search-demo [data-part='start'] svg {
        display: block;
      }
      .search-demo [data-part='end'] {
        display: flex;
      }
      /* The row's inner height, no vertical padding: the browser centres the text in it. */
      .search-demo input {
        flex: 1;
        min-width: 0;
        box-sizing: border-box;
        height: 34px;
        margin: 0;
        padding: 0;
        border: 0;
        background: transparent;
        font: inherit;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg);
        outline: 2px solid transparent;
      }
      .search-demo input::placeholder {
        color: var(--demo-fg-subtle);
      }
      .search-demo input::-webkit-search-cancel-button {
        appearance: none;
      }
      .search-demo button {
        display: grid;
        place-items: center;
        box-sizing: border-box;
        width: 28px;
        height: 28px;
        margin: 0;
        padding: 0;
        border: 0;
        border-radius: var(--demo-radius-sm);
        background: transparent;
        color: var(--demo-fg-muted);
        font: inherit;
        cursor: pointer;
      }
      .search-demo button svg {
        display: block;
      }
      .search-demo button:hover:enabled {
        background: var(--demo-muted);
        color: var(--demo-fg);
      }
      .search-demo input:disabled,
      .search-demo button:disabled {
        cursor: not-allowed;
      }
      .search-demo button:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 0;
      }
      .search-demo
        [data-empty-tortilla-component-name='input-group']:has(input:placeholder-shown)
        button {
        visibility: hidden;
      }
    </style>
    <div class="search-demo">${renderSearch(args, { input: '', button: '' })}</div>
  `,
  play: inTestRunner(searchPlay),
};
