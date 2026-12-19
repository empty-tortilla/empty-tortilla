import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { ref } from 'lit/directives/ref.js';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Form/Input Mask',
  component: 'empty-tortilla-input-mask',
  tags: ['autodocs'],
  args: {
    live: 'polite',
    errorLive: 'polite',
    autocomplete: 'off',
    disabled: false,
    invalid: false,
    label: 'Phone',
    mask: '(999) 999-9999',
    readonly: false,
    required: false,
    unmask: false,
    onEmptyTortillaInputMaskInput: fn(),
    onEmptyTortillaInputMaskChange: fn(),
    onEmptyTortillaInputMaskSubmit: fn(),
    onEmptyTortillaInputMaskComplete: fn(),
    onEmptyTortillaInputMaskFocus: fn(),
    onEmptyTortillaInputMaskBlur: fn(),
  },
  argTypes: {
    live: { control: 'select', options: ['polite', 'assertive', 'off'] },
    errorLive: { control: 'select', options: ['polite', 'assertive', 'off'] },
    label: { control: 'text' },
    helperText: { control: 'text' },
    errorText: { control: 'text' },
    placeholder: { control: 'text' },
    mask: { control: 'text' },
    maskPlaceholder: { control: 'text' },
    unmask: { control: 'boolean' },
    value: { control: 'text' },
    defaultValue: { control: 'text' },
    invalid: { control: 'boolean' },
    disabled: { control: 'boolean' },
    required: { control: 'boolean' },
    requiredMessage: { control: 'text' },
    ariaLabelledby: { control: 'text' },
    readonly: { control: 'boolean' },
    name: { control: 'text' },
    fieldInputMode: { control: 'text' },
    autocomplete: { control: 'text' },
    inputId: { control: 'text' },
    ariaDescribedby: { control: 'text' },
    ariaLabel: { control: 'text' },
    outerClass: { control: 'text' },
    labelClass: { control: 'text' },
    inputWrapperClass: { control: 'text' },
    inputClass: { control: 'text' },
    helperClass: { control: 'text' },
    errorClass: { control: 'text' },
  },
};
export default meta;
type Story = StoryObj;

/** Every prop bound through args so any story's Controls panel works. */
const render = (args: Record<string, any>) => html`
  <empty-tortilla-input-mask
    .live=${args.live ?? 'polite'}
    .errorLive=${args.errorLive ?? 'polite'}
    .label=${args.label ?? 'Phone'}
    .helperText=${args.helperText}
    .errorText=${args.errorText}
    .placeholder=${args.placeholder}
    .mask=${args.mask ?? '(999) 999-9999'}
    .maskPlaceholder=${args.maskPlaceholder}
    .unmask=${args.unmask ?? false}
    .value=${args.value}
    .defaultValue=${args.defaultValue}
    ?invalid=${Boolean(args.invalid)}
    ?disabled=${Boolean(args.disabled)}
    ?required=${Boolean(args.required)}
    .requiredMessage=${args.requiredMessage}
    ?readonly=${Boolean(args.readonly)}
    .name=${args.name}
    .fieldInputMode=${args.fieldInputMode}
    .autocomplete=${args.autocomplete ?? 'off'}
    .inputId=${args.inputId}
    .ariaDescribedby=${args.ariaDescribedby}
    .ariaLabel=${args.ariaLabel ?? null}
    .ariaLabelledby=${args.ariaLabelledby}
    .outerClass=${args.outerClass}
    .labelClass=${args.labelClass}
    .inputWrapperClass=${args.inputWrapperClass}
    .inputClass=${args.inputClass}
    .helperClass=${args.helperClass}
    .errorClass=${args.errorClass}
    @emptyTortillaInputMaskInput=${args.onEmptyTortillaInputMaskInput}
    @emptyTortillaInputMaskChange=${args.onEmptyTortillaInputMaskChange}
    @emptyTortillaInputMaskSubmit=${args.onEmptyTortillaInputMaskSubmit}
    @emptyTortillaInputMaskComplete=${args.onEmptyTortillaInputMaskComplete}
    @emptyTortillaInputMaskFocus=${args.onEmptyTortillaInputMaskFocus}
    @emptyTortillaInputMaskBlur=${args.onEmptyTortillaInputMaskBlur}
  ></empty-tortilla-input-mask>
`;

export const Default: Story = {
  args: { helperText: 'Format: (555) 123-4567' },
  render: (args) => render(args),
  play: inTestRunner(async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByLabelText('Phone') as HTMLInputElement;
    await userEvent.type(input, '5551234567');
    expect(input).toHaveValue('(555) 123-4567');
    expect(args.onEmptyTortillaInputMaskComplete).toHaveBeenCalledTimes(1);
  }),
};

/**
 * The behaviour that separates a working mask from a broken one. Type into the middle of a
 * filled value and the caret must stay where you typed — a naive rewrite sends it to the end,
 * and every keystroke after that lands in the wrong place.
 */
export const CaretStaysPut: Story = {
  name: 'The caret stays put',
  args: { defaultValue: '5551234567', helperText: 'Click before the 1 and type a digit' },
  render: (args) => render(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByLabelText('Phone') as HTMLInputElement;
    // "(555) |123-4567" — caret before the first digit of the exchange.
    input.focus();
    input.setSelectionRange(6, 6);
    await userEvent.type(input, '9', { initialSelectionStart: 6, initialSelectionEnd: 6 });
    expect(input).toHaveValue('(555) 912-3456');
    await waitFor(() => expect(input.selectionStart).toBe(7));
  }),
};

/**
 * With the caret just after a literal, backspace deletes that literal — which the mask then
 * reinserts, leaving the value unchanged and the key apparently dead. It deletes the nearest
 * character the user actually typed instead.
 */
export const BackspaceOverLiterals: Story = {
  name: 'Backspace over literals',
  args: { defaultValue: '5551' },
  render: (args) => render(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByLabelText('Phone') as HTMLInputElement;
    expect(input).toHaveValue('(555) 1');
    input.focus();
    input.setSelectionRange(7, 7);
    await userEvent.keyboard('{Backspace}');
    expect(input).toHaveValue('(555');
    // The next press must still remove a digit rather than fighting the ")" and the space.
    await userEvent.keyboard('{Backspace}');
    expect(input).toHaveValue('(55');
  }),
};

export const WithPlaceholder: Story = {
  name: 'Placeholder slots',
  args: { maskPlaceholder: '_', helperText: 'The shape is visible before you start' },
  render: (args) => render(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByLabelText('Phone') as HTMLInputElement;
    expect(input).toHaveValue('(___) ___-____');
    // initialSelectionStart, because userEvent tracks its own caret rather than reading the
    // one the component sets after each keystroke — without it the second digit is typed
    // past the end of the placeholder text and dropped.
    await userEvent.type(input, '55', { initialSelectionStart: 1, initialSelectionEnd: 1 });
    await waitFor(() => expect(input).toHaveValue('(55_) ___-____'));
  }),
};

export const OtherMasks: Story = {
  // Gallery: several fixed masks side by side, so there is nothing for a control to drive.
  parameters: { controls: { disable: true } },
  name: 'Other masks',
  render: () => html`
    <div style="display:grid;gap:16px;max-width:320px">
      ${render({ label: 'Card number', mask: '9999 9999 9999 9999', autocomplete: 'cc-number' })}
      ${render({ label: 'Expiry', mask: '99/99', helperText: 'MM/YY', autocomplete: 'cc-exp' })}
      ${render({
        label: 'Postcode',
        mask: 'aa9a 9aa',
        helperText: 'UK format, e.g. SW1A 1AA',
        // Letters and digits: the full keyboard, asked for explicitly.
        fieldInputMode: 'text',
        autocomplete: 'postal-code',
      })}
      ${render({
        label: 'Serial',
        mask: '\\9***-****',
        helperText: 'Always starts with a literal 9',
      })}
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const postcode = canvas.getByLabelText('Postcode') as HTMLInputElement;
    await userEvent.type(postcode, 'sw1a1aa');
    expect(postcode).toHaveValue('sw1a 1aa');

    const serial = canvas.getByLabelText('Serial') as HTMLInputElement;
    await userEvent.type(serial, 'ab12');
    // The escaped 9 is a literal, so the typed characters start after it — and the "-" in the
    // middle of the mask is emitted once there is something after it.
    await waitFor(() => expect(serial).toHaveValue('9ab1-2'));
  }),
};

/**
 * A mask made only of digits sets `inputmode="numeric"` by itself, so a phone or tablet shows
 * the number pad. On a desktop it looks like any other masked field.
 */
export const NumericKeypad: Story = {
  name: 'Numeric keypad',
  args: { mask: '9999 9999 9999 9999', label: 'Card number' },
  render: (args) => render(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // A digits-only mask brings up the numeric keypad on touch without being asked.
    expect(canvas.getByLabelText('Card number')).toHaveAttribute('inputmode', 'numeric');
  }),
};

/**
 * Both fields show "(555) 123-4567". Press Submit to see what the form sends: the text as shown,
 * or with `unmask` only the digits.
 */
export const SubmittedValue: Story = {
  // Gallery: several fixed masks side by side, so there is nothing for a control to drive.
  parameters: { controls: { disable: true } },
  name: 'What the form receives',
  render: () => html`
    <form
      style="display:grid;gap:16px;max-width:320px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif"
      @submit=${(e: Event) => {
        e.preventDefault();
        const form = e.currentTarget as HTMLFormElement;
        form.querySelector('output')!.textContent = Array.from(new FormData(form).entries())
          .map(([name, value]) => `${name}: ${String(value)}`)
          .join('\n');
      }}
    >
      ${render({ label: 'Formatted', name: 'formatted', defaultValue: '5551234567' })}
      ${render({ label: 'Unmasked', name: 'unmasked', unmask: true, defaultValue: '5551234567' })}
      <button type="submit" style="justify-self:start">Submit</button>
      <output style="white-space:pre-line">Press Submit to see what the form sends.</output>
    </form>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const form = canvasElement.querySelector('form')!;
    const data = new FormData(form);
    // Both fields show "(555) 123-4567"; only one submits it.
    expect(data.get('formatted')).toBe('(555) 123-4567');
    expect(data.get('unmasked')).toBe('5551234567');
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Submit' }));
    await waitFor(() =>
      expect(canvasElement.querySelector('output')).toHaveTextContent(
        'formatted: (555) 123-4567 unmasked: 5551234567',
      ),
    );
  }),
};

export const Invalid: Story = {
  args: { invalid: true, errorText: 'Enter a complete phone number', defaultValue: '555' },
  render: (args) => render(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByLabelText('Phone')).toHaveAttribute('aria-invalid', 'true');
    expect(canvas.getByRole('alert')).toHaveTextContent('Enter a complete phone number');
  }),
};

// ── Styled (Tailwind / CSS pair) ───────────────────────────────────────────
// A monospace field, because a mask only stops jumping under the eye when every
// character is the same width.

/** The composed field's own element stacks its label, box, helper and error, 6px apart. */
const FIELD_STACK =
  '[&_[data-empty-tortilla-component-name=field]]:flex [&_[data-empty-tortilla-component-name=field]]:flex-col [&_[data-empty-tortilla-component-name=field]]:gap-1.5';

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    helperText: 'Format: (555) 123-4567',
    maskPlaceholder: '_',
    // The label, the box, the helper and the error are the composed field's children: the
    // field stacks them, 6px apart.
    outerClass: `max-w-xs ${FIELD_STACK}`,
    labelClass: 'text-sm font-medium text-fg data-[state=disabled]:text-fg-disabled',
    inputWrapperClass: 'flex',
    inputClass:
      'h-9 w-full rounded-md border border-line-strong bg-surface px-3 font-mono text-sm text-fg placeholder:text-fg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-[state=invalid]:border-danger read-only:bg-subtle disabled:cursor-not-allowed disabled:opacity-50',
    helperClass: 'block text-xs text-fg-subtle empty:hidden',
    errorClass: 'block text-xs text-danger-fg empty:hidden',
  },
  render: (args) => render(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByLabelText('Phone') as HTMLInputElement;
    expect(input.className).toContain('font-mono');
    // Same reason as the placeholder story: userEvent keeps its own caret and ignores the one
    // the component sets, and with a placeholder the value is always full length so the two
    // disagree. A real browser honours the component's caret — see the e2e for the proof.
    await userEvent.type(input, '5551234567', { initialSelectionStart: 1, initialSelectionEnd: 1 });
    await waitFor(() => expect(input).toHaveValue('(555) 123-4567'));
  }),
};

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  // No Tailwind at all: these rules are the whole design.
  parameters: { tailwind: false },
  args: {
    helperText: 'Format: (555) 123-4567',
    maskPlaceholder: '_',
    outerClass: 'im-demo',
  },
  render: (args) => html`
    <style>
      .im-demo {
        max-inline-size: 20rem;
      }
      /* The label, the box, the helper and the error are the composed field's children. */
      .im-demo [data-empty-tortilla-component-name='field'] {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .im-demo [data-empty-tortilla-component-name='label'] {
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        color: var(--demo-fg);
      }
      .im-demo [data-empty-tortilla-component-name='label'][data-state='disabled'] {
        color: var(--demo-fg-disabled);
      }
      .im-demo [data-part='input-wrapper'] {
        display: flex;
      }
      /* A fixed height, no vertical padding: the browser centres the text in it. */
      .im-demo [data-part='input'] {
        inline-size: 100%;
        block-size: 36px;
        box-sizing: border-box;
        margin: 0;
        padding: 0 12px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
        /* Monospace so the mask does not shift under the eye as digits land. */
        font-family:
          ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New',
          monospace;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg);
      }
      .im-demo [data-part='input']::placeholder {
        color: var(--demo-fg-subtle);
      }
      .im-demo [data-part='input']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .im-demo [data-part='input'][data-state='invalid'] {
        border-color: var(--demo-danger);
      }
      .im-demo [data-part='input']:read-only {
        background: var(--demo-subtle);
      }
      .im-demo [data-part='input']:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .im-demo [data-part='helper'],
      .im-demo [data-part='error'] {
        display: block;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .im-demo [data-part='error'] {
        color: var(--demo-danger-fg);
      }
      .im-demo [data-part='helper']:empty,
      .im-demo [data-part='error']:empty {
        display: none;
      }
    </style>
    ${render(args)}
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByLabelText('Phone') as HTMLInputElement;
    expect(getComputedStyle(input).fontFamily).toContain('monospace');
    // Same reason as the placeholder story: userEvent keeps its own caret and ignores the one
    // the component sets, and with a placeholder the value is always full length so the two
    // disagree. A real browser honours the component's caret — see the e2e for the proof.
    await userEvent.type(input, '5551234567', { initialSelectionStart: 1, initialSelectionEnd: 1 });
    await waitFor(() => expect(input).toHaveValue('(555) 123-4567'));
  }),
};

// ── Pair: payment card ───────────────────────────────────────────────────────────
// The brand is read off the leading digits; American Express swaps the mask to its 4-6-5 shape
// (the component re-masks the digits already typed). A network badge sits at the end of the
// input: our own card glyph plus the detected network's name as plain text ("Card" until the
// digits name one). No logos: the card networks' marks are trademarks governed by each
// network's brand guidelines, so a demo ships none and names the network in words instead —
// nominative use. The detection and the swap are story-side; the mask only receives a new `mask`.

type CardBrand = { name: string; short: string; test: RegExp; mask: string };

const CARD_BRANDS: CardBrand[] = [
  { name: 'Visa', short: 'visa', test: /^4/, mask: '9999 9999 9999 9999' },
  { name: 'Mastercard', short: 'mc', test: /^(5[1-5]|2[2-7])/, mask: '9999 9999 9999 9999' },
  { name: 'Amex', short: 'amex', test: /^3[47]/, mask: '9999 999999 99999' },
  { name: 'Discover', short: 'disc', test: /^6(011|5)/, mask: '9999 9999 9999 9999' },
];
const GENERIC_CARD_MASK = '9999 9999 9999 9999';

const onCardInput = (args: Record<string, any>) => (e: CustomEvent<string>) => {
  args.onEmptyTortillaInputMaskInput?.(e);
  const root = (e.currentTarget as HTMLElement).closest<HTMLElement>('[data-card]')!;
  const mask = root.querySelector('empty-tortilla-input-mask') as HTMLElement & { mask: string };
  // The detail is the formatted text; the card networks are told apart by its digits.
  const brand = CARD_BRANDS.find((b) => b.test.test(e.detail.replace(/\D/g, '')));
  const next = brand?.mask ?? GENERIC_CARD_MASK;
  if (mask.mask !== next) mask.mask = next;
  const badge = root.querySelector<HTMLElement>('[data-card-brand]')!;
  badge.setAttribute('aria-label', brand ? `${brand.name} card` : 'Card');
  badge.toggleAttribute('data-known', Boolean(brand));
  root.toggleAttribute('data-known', Boolean(brand));
  badge.querySelector<HTMLElement>('[data-card-network]')!.textContent = brand?.name ?? 'Card';
  root.setAttribute('data-brand', brand?.short ?? 'none');
};

const cardPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const input = canvas.getByLabelText('Card number') as HTMLInputElement;
  const root = canvasElement.querySelector('[data-card]')!;
  // The badge is mounted into the field's suffix once the composed text-field has rendered.
  await waitFor(() =>
    expect(canvasElement.querySelector('[data-part="suffix"] [data-card-brand]')).toBeTruthy(),
  );
  const badge = canvasElement.querySelector('[data-card-brand]')!;
  const network = () => badge.querySelector('[data-card-network]')!.textContent;
  expect(badge).toHaveAttribute('aria-label', 'Card');
  expect(network()).toBe('Card');
  await userEvent.type(input, '378282246310005');
  await waitFor(() => expect(input).toHaveValue('3782 822463 10005'));
  expect(badge).toHaveAttribute('aria-label', 'Amex card');
  expect(network()).toBe('Amex');
  expect(root).toHaveAttribute('data-brand', 'amex');
  await userEvent.clear(input);
  await userEvent.type(input, '4242424242424242');
  await waitFor(() => expect(input).toHaveValue('4242 4242 4242 4242'));
  expect(badge).toHaveAttribute('aria-label', 'Visa card');
  expect(network()).toBe('Visa');
  expect(root).toHaveAttribute('data-brand', 'visa');
  // No logo anywhere: the badge is one generic glyph and words.
  expect(badge.querySelectorAll('svg')).toHaveLength(1);
  // Still in the suffix after all those re-renders.
  expect(badge.closest('[data-part="suffix"]')).not.toBeNull();
};

/**
 * The badge's only drawing: a generic card glyph of our own (a rounded rectangle, a stripe and
 * a chip), the same for every network. The network itself is named in words next to it. A
 * string, not a template: the badge is built by hand (below).
 */
const CARD_GLYPH_SVG = `
  <svg data-card-glyph viewBox="0 0 28 20" aria-hidden="true">
    <rect x="1" y="1" width="26" height="18" rx="3" fill="none" stroke="currentColor" stroke-width="1.6" />
    <rect x="1" y="5" width="26" height="3.5" fill="currentColor" />
    <rect x="5" y="12" width="6" height="3" rx="1" fill="currentColor" opacity="0.7" />
  </svg>
`;

/**
 * The badge lives in the field's `suffix` part, so it sits on the input's own row — centred
 * by the wrapper's flex — whatever the label and helper add above and below. input-mask
 * forwards no suffix slot, so the story builds the badge and moves it there once the composed
 * text-field has rendered; Stencil leaves a foreign node inside the part alone on re-render.
 * `ref` on the root: runs once per mounted root.
 */
const mountCardBadge = (el: Element | undefined) => {
  if (!el) return;
  const root = el as HTMLElement;
  if (root.querySelector('[data-card-brand]')) return;
  const badge = document.createElement('span');
  badge.setAttribute('data-card-brand', '');
  badge.setAttribute('role', 'img');
  badge.setAttribute('aria-label', 'Card');
  if (root.dataset.badgeClass) badge.className = root.dataset.badgeClass;
  badge.innerHTML = `${CARD_GLYPH_SVG}<span data-card-network>Card</span>`;
  let tries = 0;
  const place = () => {
    const suffix = root.querySelector<HTMLElement>('[data-part="suffix"]');
    if (suffix) suffix.appendChild(badge);
    else if (tries++ < 120) requestAnimationFrame(place);
  };
  place();
};

/* Shared by both variants: the badge's layout and the swap animation; colours are the variant's. */
const CARD_MARK_CSS = `
  [data-card] [data-part='suffix'] {
    display: inline-flex;
    align-items: center;
  }
  [data-card] [data-card-brand] {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    flex: none;
    min-height: 24px;
    padding-inline: 6px 8px;
    border-radius: 9999px;
    font: 600 12px/16px ui-sans-serif, system-ui, sans-serif;
    letter-spacing: 0.02em;
    pointer-events: none;
  }
  [data-card] [data-card-glyph] {
    width: 18px;
    height: 13px;
    flex: none;
  }
  [data-card] [data-card-network] {
    display: inline-block;
    white-space: nowrap;
  }
  @keyframes card-network-in {
    from { opacity: 0; transform: translateY(-3px); }
    to { opacity: 1; transform: none; }
  }
  @media (prefers-reduced-motion: no-preference) {
    [data-card] [data-card-brand] {
      transition: color 0.2s ease, background-color 0.2s ease;
    }
    [data-card] [data-card-network] {
      animation: card-network-in 0.25s cubic-bezier(0.2, 0.8, 0.2, 1);
    }
  }
`;

const renderCardMask = (args: Record<string, any>) => html`
  <empty-tortilla-input-mask
    .live=${args.live ?? 'polite'}
    .errorLive=${args.errorLive ?? 'polite'}
    .label=${args.label ?? 'Card number'}
    .helperText=${args.helperText}
    .errorText=${args.errorText}
    .placeholder=${args.placeholder}
    .mask=${args.mask ?? GENERIC_CARD_MASK}
    .maskPlaceholder=${args.maskPlaceholder}
    .unmask=${args.unmask ?? false}
    .value=${args.value}
    .defaultValue=${args.defaultValue}
    ?invalid=${Boolean(args.invalid)}
    ?disabled=${Boolean(args.disabled)}
    ?required=${Boolean(args.required)}
    .requiredMessage=${args.requiredMessage}
    ?readonly=${Boolean(args.readonly)}
    .name=${args.name}
    .fieldInputMode=${args.fieldInputMode}
    .autocomplete=${args.autocomplete ?? 'cc-number'}
    .inputId=${args.inputId}
    .ariaDescribedby=${args.ariaDescribedby}
    .ariaLabel=${args.ariaLabel ?? null}
    .ariaLabelledby=${args.ariaLabelledby}
    .outerClass=${args.outerClass}
    .labelClass=${args.labelClass}
    .inputWrapperClass=${args.inputWrapperClass}
    .inputClass=${args.inputClass}
    .helperClass=${args.helperClass}
    .errorClass=${args.errorClass}
    @emptyTortillaInputMaskInput=${onCardInput(args)}
    @emptyTortillaInputMaskChange=${args.onEmptyTortillaInputMaskChange}
    @emptyTortillaInputMaskSubmit=${args.onEmptyTortillaInputMaskSubmit}
    @emptyTortillaInputMaskComplete=${args.onEmptyTortillaInputMaskComplete}
    @emptyTortillaInputMaskFocus=${args.onEmptyTortillaInputMaskFocus}
    @emptyTortillaInputMaskBlur=${args.onEmptyTortillaInputMaskBlur}
  ></empty-tortilla-input-mask>
`;

const cardArgs = {
  label: 'Card number',
  mask: GENERIC_CARD_MASK,
  placeholder: '1234 5678 9012 3456',
  fieldInputMode: 'numeric',
  autocomplete: 'cc-number',
  helperText: 'Try 4242 4242 4242 4242, 5555 5555 5555 4444 or 3782 822463 10005',
  maskPlaceholder: undefined,
};

export const TailwindPaymentCard: Story = {
  name: 'Tailwind — Payment card',
  parameters: { tailwind: true },
  args: {
    ...TailwindStyled.args,
    ...cardArgs,
    outerClass: `w-80 max-w-full ${FIELD_STACK}`,
    inputWrapperClass:
      'flex items-center rounded-md border border-line-strong bg-surface pe-1.5 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring data-[state=invalid]:border-danger data-[state=readonly]:bg-subtle data-[state=disabled]:cursor-not-allowed data-[state=disabled]:opacity-50',
    inputClass:
      'h-8.5 min-w-0 flex-1 rounded-md border-0 bg-transparent ps-3 pe-2 font-mono text-sm tracking-wider text-fg outline-hidden placeholder:text-fg-subtle disabled:cursor-not-allowed',
  },
  render: (args) => html`
    <style>
      ${CARD_MARK_CSS}
    </style>
    <div
      ${ref(mountCardBadge)}
      data-card
      data-brand="none"
      data-badge-class="bg-muted text-fg-muted group-data-[known]/card:bg-accent group-data-[known]/card:text-on-accent"
      class="group/card w-80 max-w-full"
    >
      ${renderCardMask(args)}
    </div>
  `,
  play: inTestRunner(cardPlay),
};

export const CSSPaymentCard: Story = {
  name: 'CSS — Payment card',
  parameters: { tailwind: false },
  args: { ...cardArgs, outerClass: 'card-demo' },
  render: (args) => html`
    <style>
      .card-wrap {
        width: 320px;
        max-width: 100%;
      }
      /* The label, the box, the helper and the error are the composed field's children. */
      .card-demo [data-empty-tortilla-component-name='field'] {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .card-demo [data-empty-tortilla-component-name='label'] {
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        color: var(--demo-fg);
      }
      .card-demo [data-empty-tortilla-component-name='label'][data-state='disabled'] {
        color: var(--demo-fg-disabled);
      }
      /* The wrapper draws the box; the input and the badge are its flex items. */
      .card-demo [data-part='input-wrapper'] {
        display: flex;
        align-items: center;
        padding-inline-end: 6px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
      }
      .card-demo [data-part='input-wrapper'][data-state='invalid'] {
        border-color: var(--demo-danger);
      }
      .card-demo [data-part='input-wrapper'][data-state='readonly'] {
        background: var(--demo-subtle);
      }
      .card-demo [data-part='input-wrapper'][data-state='disabled'] {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .card-demo [data-part='input']:disabled {
        cursor: not-allowed;
      }
      .card-demo [data-part='input-wrapper']:focus-within {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      /* The row's inner height, no vertical padding: the browser centres the text in it. */
      .card-demo [data-part='input'] {
        flex: 1;
        min-width: 0;
        box-sizing: border-box;
        height: 34px;
        margin: 0;
        padding-block: 0;
        padding-inline: 12px 8px;
        border: 0;
        background: transparent;
        font-family:
          ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New',
          monospace;
        font-size: 14px;
        line-height: 20px;
        letter-spacing: 0.05em;
        color: var(--demo-fg);
        outline: 2px solid transparent;
      }
      .card-demo [data-part='input']::placeholder {
        color: var(--demo-fg-subtle);
      }
      .card-demo [data-part='helper'],
      .card-demo [data-part='error'] {
        display: block;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .card-demo [data-part='error'] {
        color: var(--demo-danger-fg);
      }
      .card-demo [data-part='helper']:empty,
      .card-demo [data-part='error']:empty {
        display: none;
      }
      /* The network badge: muted until the leading digits name a network, then solid. */
      .card-wrap [data-card-brand] {
        background: var(--demo-muted);
        color: var(--demo-fg-muted);
      }
      .card-wrap:not([data-brand='none']) [data-card-brand] {
        background: var(--demo-accent);
        color: var(--demo-on-accent);
      }
      ${CARD_MARK_CSS}
    </style>
    <div ${ref(mountCardBadge)} class="card-wrap" data-card data-brand="none">
      ${renderCardMask(args)}
    </div>
  `,
  play: inTestRunner(cardPlay),
};
