import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { ref } from 'lit/directives/ref.js';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Form/PasswordInput',
  component: 'empty-tortilla-password-input',
  tags: ['autodocs'],
  args: {
    live: 'polite',
    errorLive: 'polite',
    disabled: false,
    hideLabel: 'Hide password',
    invalid: false,
    label: 'Password',
    readonly: false,
    required: false,
    showLabel: 'Show password',
    hideOnSubmit: true,
    revealedAnnouncement: 'Your password is visible',
    hiddenAnnouncement: 'Your password is hidden',
    onEmptyTortillaPasswordInputInput: fn(),
    onEmptyTortillaPasswordInputChange: fn(),
    onEmptyTortillaPasswordInputSubmit: fn(),
    onEmptyTortillaPasswordInputFocus: fn(),
    onEmptyTortillaPasswordInputBlur: fn(),
    onEmptyTortillaPasswordInputRevealedChange: fn(),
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
    requiredMessage: { control: 'text' },
    ariaLabelledby: { control: 'text' },
    invalid: { control: 'boolean' },
    disabled: { control: 'boolean' },
    required: { control: 'boolean' },
    readonly: { control: 'boolean' },
    revealed: { control: 'boolean' },
    showLabel: { control: 'text' },
    hideLabel: { control: 'text' },
    name: { control: 'text' },
    autocomplete: { control: 'text' },
    maxlength: { control: 'number' },
    minlength: { control: 'number' },
    inputId: { control: 'text' },
    ariaDescribedby: { control: 'text' },
    ariaLabel: { control: 'text' },
    outerClass: { control: 'text' },
    labelClass: { control: 'text' },
    inputWrapperClass: { control: 'text' },
    prefixClass: { control: 'text' },
    inputClass: { control: 'text' },
    helperClass: { control: 'text' },
    errorClass: { control: 'text' },
    toggleButtonClass: { control: 'text' },
    strengthClass: { control: 'text' },
    hideOnSubmit: { control: 'boolean' },
    revealedAnnouncement: { control: 'text' },
    hiddenAnnouncement: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

/** Every prop bound through args so any story's Controls panel works. */
const renderPasswordInput = (
  args: Record<string, any>,
  slot: ReturnType<typeof html> = html``,
) => html`
  <empty-tortilla-password-input
    .live=${args.live ?? 'polite'}
    .errorLive=${args.errorLive ?? 'polite'}
    .label=${args.label ?? 'Password'}
    .placeholder=${args.placeholder}
    .helperText=${args.helperText}
    .errorText=${args.errorText}
    .value=${args.value}
    .defaultValue=${args.defaultValue}
    .requiredMessage=${args.requiredMessage}
    .ariaLabelledby=${args.ariaLabelledby}
    ?invalid=${Boolean(args.invalid)}
    ?disabled=${Boolean(args.disabled)}
    ?required=${Boolean(args.required)}
    ?readonly=${Boolean(args.readonly)}
    ?revealed=${Boolean(args.revealed)}
    .showLabel=${args.showLabel}
    .hideLabel=${args.hideLabel}
    .name=${args.name}
    .autocomplete=${args.autocomplete}
    .maxlength=${args.maxlength}
    .minlength=${args.minlength}
    .inputId=${args.inputId}
    .ariaDescribedby=${args.ariaDescribedby}
    .ariaLabel=${args.ariaLabel}
    .outerClass=${args.outerClass}
    .labelClass=${args.labelClass}
    .inputWrapperClass=${args.inputWrapperClass}
    .prefixClass=${args.prefixClass}
    .inputClass=${args.inputClass}
    .helperClass=${args.helperClass}
    .errorClass=${args.errorClass}
    .toggleButtonClass=${args.toggleButtonClass}
    .strengthClass=${args.strengthClass}
    .hideOnSubmit=${args.hideOnSubmit ?? true}
    .revealedAnnouncement=${args.revealedAnnouncement ?? 'Your password is visible'}
    .hiddenAnnouncement=${args.hiddenAnnouncement ?? 'Your password is hidden'}
    @emptyTortillaPasswordInputInput="${args.onEmptyTortillaPasswordInputInput}"
    @emptyTortillaPasswordInputChange="${args.onEmptyTortillaPasswordInputChange}"
    @emptyTortillaPasswordInputSubmit="${args.onEmptyTortillaPasswordInputSubmit}"
    @emptyTortillaPasswordInputFocus="${args.onEmptyTortillaPasswordInputFocus}"
    @emptyTortillaPasswordInputBlur="${args.onEmptyTortillaPasswordInputBlur}"
    @emptyTortillaPasswordInputRevealedChange="${args.onEmptyTortillaPasswordInputRevealedChange}"
  >
    ${slot}
  </empty-tortilla-password-input>
`;

/**
 * The field of the `Tailwind — …` stories: the theme's text control. Its `suffix` part is a
 * flex box and the toggle a block-level flex button, so the toggle is centred in the box rather
 * than sitting on the text baseline of an inline line box. The input inside is
 * bare, so the bordered wrapper carries its focus outline — keyed to the input itself
 * (`has-[input:focus-visible]:`) rather than `focus-within:`, so a focused toggle inside the
 * field shows only its own outline — and the states the text-field reports on it
 * (`data-state="invalid|readonly|disabled"`).
 */
const TW_WRAPPER =
  'flex h-9 items-center rounded-md border border-line-strong bg-surface [&_[data-part=suffix]]:flex has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-ring data-[state=invalid]:border-danger data-[state=readonly]:bg-subtle data-[state=disabled]:cursor-not-allowed data-[state=disabled]:opacity-50';
/** The input fills the 36px box: the box, not the input, sets the height. */
const TW_INPUT =
  'h-full min-w-0 flex-1 bg-transparent px-3 text-sm text-fg placeholder:text-fg-subtle outline-hidden disabled:cursor-not-allowed';
/**
 * The built-in show/hide toggle: a 28px ghost button inside the field, its outline inset so it
 * never touches the field's border. Its minimum width fits the longer of "Show password" and
 * "Hide password", so the field does not change width when the label flips.
 */
const TW_TOGGLE =
  'me-1 flex h-7 min-w-[calc(7.5em+16px)] cursor-pointer items-center justify-center rounded-sm px-2 text-xs font-medium text-fg-muted hover:bg-muted hover:text-fg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed';
/** The field stacks label, box and helper 6px apart; its outer element is reached from `outerClass`. */
const FIELD_TW =
  '[&_[data-empty-tortilla-component-name=field]]:flex [&_[data-empty-tortilla-component-name=field]]:flex-col [&_[data-empty-tortilla-component-name=field]]:gap-1.5';
const TW_OUTER = `flex flex-col gap-1.5 ${FIELD_TW}`;

/**
 * The same field for the `CSS — …` stories, scoped to their wrappers. With no Tailwind
 * preflight the input and the button bring the browser's own border, background and font,
 * so each is reset here.
 */
const CSS_FIELD = html`
  <style>
    :is(.css-pw-demo, .css-pw-tooltip-demo, .css-signin, .css-pw-strength)
      [data-empty-tortilla-component-name='password-input'] {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    :is(.css-pw-demo, .css-pw-tooltip-demo, .css-signin, .css-pw-strength)
      [data-empty-tortilla-component-name='field'] {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    :is(.css-pw-demo, .css-pw-tooltip-demo, .css-signin, .css-pw-strength)
      label[data-empty-tortilla-component-name='label'] {
      font-size: 14px;
      line-height: 20px;
      font-weight: 500;
      color: var(--demo-fg);
    }
    :is(.css-pw-demo, .css-pw-tooltip-demo, .css-signin, .css-pw-strength)
      [data-part='required-indicator'] {
      margin-inline-start: 2px;
      color: var(--demo-danger-fg);
    }
    :is(.css-pw-demo, .css-pw-tooltip-demo, .css-signin, .css-pw-strength)
      [data-part='input-wrapper'] {
      display: flex;
      align-items: center;
      box-sizing: border-box;
      block-size: 36px;
      border: 1px solid var(--demo-line-strong);
      border-radius: var(--demo-radius);
      background: var(--demo-surface);
    }
    /* The outline is keyed to the input itself rather than :focus-within, so a focused
       toggle inside the field shows only its own outline. */
    :is(.css-pw-demo, .css-pw-tooltip-demo, .css-signin, .css-pw-strength)
      [data-part='input-wrapper']:has(input:focus-visible) {
      outline: 2px solid var(--demo-ring);
      outline-offset: 2px;
    }
    :is(.css-pw-demo, .css-pw-tooltip-demo, .css-signin, .css-pw-strength)
      [data-part='input-wrapper'][data-state='invalid'] {
      border-color: var(--demo-danger);
    }
    :is(.css-pw-demo, .css-pw-tooltip-demo, .css-signin, .css-pw-strength)
      [data-part='input-wrapper'][data-state='readonly'] {
      background: var(--demo-subtle);
    }
    :is(.css-pw-demo, .css-pw-tooltip-demo, .css-signin, .css-pw-strength)
      [data-part='input-wrapper'][data-state='disabled'] {
      opacity: 0.5;
      cursor: not-allowed;
    }
    :is(.css-pw-demo, .css-pw-tooltip-demo, .css-signin, .css-pw-strength) [data-part='input'] {
      flex: 1;
      box-sizing: border-box;
      block-size: 100%;
      min-width: 0;
      margin: 0;
      padding: 0 12px;
      border: none;
      background: transparent;
      color: var(--demo-fg);
      font: inherit;
      font-size: 14px;
      line-height: 20px;
      outline: 2px solid transparent;
    }
    :is(.css-pw-demo, .css-pw-tooltip-demo, .css-signin, .css-pw-strength)
      [data-part='input']::placeholder {
      color: var(--demo-fg-subtle);
      opacity: 1;
    }
    :is(.css-pw-demo, .css-pw-tooltip-demo, .css-signin, .css-pw-strength)
      [data-part='input']:disabled {
      cursor: not-allowed;
    }
    /* A flex box, and a block-level flex button in it: the toggle is centred in the field
       rather than sitting on the text baseline of an inline line box. */
    :is(.css-pw-demo, .css-pw-tooltip-demo, .css-signin, .css-pw-strength) [data-part='suffix'] {
      display: flex;
    }
    /* A 28px ghost button, as wide as the longer of its two labels so the field never shifts. */
    :is(.css-pw-demo, .css-pw-tooltip-demo, .css-signin, .css-pw-strength)
      [data-part='toggle-button']
      button {
      display: flex;
      align-items: center;
      justify-content: center;
      box-sizing: border-box;
      block-size: 28px;
      min-inline-size: calc(7.5em + 16px);
      margin: 0;
      margin-inline-end: 4px;
      padding: 0 8px;
      border: none;
      border-radius: var(--demo-radius-sm);
      background: none;
      color: var(--demo-fg-muted);
      font: inherit;
      font-size: 12px;
      line-height: 16px;
      font-weight: 500;
      cursor: pointer;
    }
    :is(.css-pw-demo, .css-pw-tooltip-demo, .css-signin, .css-pw-strength)
      [data-part='toggle-button']
      button:hover {
      background: var(--demo-muted);
      color: var(--demo-fg);
    }
    :is(.css-pw-demo, .css-pw-tooltip-demo, .css-signin, .css-pw-strength)
      [data-part='toggle-button']
      button:focus-visible {
      outline: 2px solid var(--demo-ring);
      outline-offset: -2px;
    }
    :is(.css-pw-demo, .css-pw-tooltip-demo, .css-signin, .css-pw-strength)
      [data-part='toggle-button']
      button:disabled {
      cursor: not-allowed;
    }
    :is(.css-pw-demo, .css-pw-tooltip-demo, .css-signin, .css-pw-strength) [data-part='helper'] {
      font-size: 12px;
      line-height: 16px;
      color: var(--demo-fg-subtle);
    }
    :is(.css-pw-demo, .css-pw-tooltip-demo, .css-signin, .css-pw-strength) [data-part='error'] {
      font-size: 12px;
      line-height: 16px;
      color: var(--demo-danger-fg);
    }
  </style>
`;

/**
 * Bare by design: the label, a native password input and the "Show password" button as plain
 * text; press it to reveal what you typed.
 */
export const Default: Story = {
  args: { label: 'Password', placeholder: 'Enter your password' },
  render: (args) => renderPasswordInput(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByLabelText('Password');
    expect(input).toHaveAttribute('type', 'password');
  }),
};

export const ToggleVisibility: Story = {
  name: 'Toggle visibility',
  args: { label: 'Password', value: 'hunter2' },
  render: (args) => renderPasswordInput(args),
  play: inTestRunner(async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const toggle = canvas.getByRole('button', { name: 'Show password' });
    await userEvent.click(toggle);
    await waitFor(() => {
      expect(canvas.getByLabelText('Password')).toHaveAttribute('type', 'text');
    });
    expect(args.onEmptyTortillaPasswordInputRevealedChange).toHaveBeenCalledWith(
      expect.objectContaining({ detail: true }),
    );
    await userEvent.click(canvas.getByRole('button', { name: 'Hide password' }));
    await waitFor(() => {
      expect(canvas.getByLabelText('Password')).toHaveAttribute('type', 'password');
    });
  }),
};

export const WithHelper: Story = {
  name: 'With helper text',
  args: { label: 'Password', helperText: 'Must be at least 8 characters.' },
  render: (args) => renderPasswordInput(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Must be at least 8 characters.')).toBeInTheDocument();
  }),
};

export const Invalid: Story = {
  args: { label: 'Password', invalid: true, errorText: 'Password is too short.' },
  render: (args) => renderPasswordInput(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Password is too short.')).toBeInTheDocument();
  }),
};

export const Disabled: Story = {
  args: { label: 'Password', value: 'locked', disabled: true },
  render: (args) => renderPasswordInput(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByLabelText('Password')).toBeDisabled();
    expect(canvas.getByRole('button', { name: 'Show password' })).toBeDisabled();
  }),
};

// ── With strength meter ──────────────────────────────────────────────────────
// This component computes nothing — the story owns the (deliberately naive) scoring
// logic and just fills the `strength` slot, standing in for a real consumer app.

const scoreByLength = (value: string) =>
  value.length >= 12 ? 'Strong' : value.length >= 8 ? 'Okay' : 'Too weak';

/** Type to see the word under the field change: under 8 characters is "Too weak", 8 is "Okay", 12 is "Strong". */
export const WithStrengthMeter: Story = {
  name: 'With strength meter',
  args: { label: 'New password' },
  // The story scores each value the field emits and writes the word into the `strength` slot.
  render: (args) => html`
    <div
      @emptyTortillaPasswordInputInput=${(e: CustomEvent<string>) => {
        const word = (e.currentTarget as HTMLElement).querySelector(
          '[data-testid="strength-label"]',
        );
        if (word) word.textContent = scoreByLength(e.detail ?? '');
      }}
    >
      ${renderPasswordInput(
        args,
        html`<span
          slot="strength"
          data-testid="strength-label"
          ${ref((el) => {
            if (el) el.textContent = scoreByLength(args.value ?? '');
          })}
        ></span>`,
      )}
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByLabelText('New password');
    const strengthEl = canvasElement.querySelector<HTMLElement>('[data-testid="strength-label"]')!;
    expect(strengthEl).toHaveTextContent('Too weak');
    await userEvent.type(input, 'a-much-longer-passphrase');
    await waitFor(() => expect(strengthEl).toHaveTextContent('Strong'));
  }),
};

// ── With tooltip toggle ────────────────────────────────────────────────────
// The `show-icon`/`hide-icon` slots only override the *content* of this component's
// own <button> — fine for an icon, but a focusable element (like a tooltip's own
// real trigger) can't nest inside another <button> (invalid HTML). The `toggle`
// slot hands over the whole control instead: this component renders a plain,
// non-interactive wrapper and only relays the click bubbling up from whatever's
// inside, so empty-tortilla-button's own inner <button> is the sole, genuinely
// focusable element — same technique `empty-tortilla-command-palette` uses for
// its own `trigger` slot. This is also the library's real "complex trigger"
// composition: empty-tortilla-tooltip + empty-tortilla-button + empty-tortilla-icon,
// with the tooltip resolving focus/aria-describedby onto button's real inner
// <button> rather than the non-focusable custom-element wrapper (see tooltip's
// own JSDoc/tests for that resolution).

// The `toggle` slot hands the whole control to the page, so the page keeps it in step with
// `revealed`: on each change it renames the button, rewrites the tooltip and swaps
// the icon. The first render takes all three from `args.revealed`.
const toggleName = (revealed: boolean) => (revealed ? 'Hide password' : 'Show password');
const toggleIcon = (revealed: boolean) => (revealed ? 'lucide:eye-off' : 'lucide:eye');

const syncTooltipToggle = (e: CustomEvent<boolean>) => {
  if (!(e.target as HTMLElement).matches('empty-tortilla-password-input')) return;
  const root = e.currentTarget as HTMLElement;
  const revealed = Boolean(e.detail);
  const button = root.querySelector<HTMLElement & { ariaLabel?: string }>('[data-demo="toggle"]');
  if (button) button.ariaLabel = toggleName(revealed);
  const tip = root.querySelector('[data-demo="toggle-tip"]');
  if (tip) tip.textContent = toggleName(revealed);
  root.querySelector('[data-demo="toggle-icon"]')?.setAttribute('icon', toggleIcon(revealed));
};

/** The tooltip's text, written by `ref` (not a lit text binding) so `syncTooltipToggle` can rewrite it. */
const tipText = (revealed: boolean) =>
  ref((el) => {
    if (el) el.textContent = toggleName(revealed);
  });

/** Reveal the password: the button's name and tooltip change to "Hide password" and the icon to a crossed-out eye. */
export const WithTooltipToggle: Story = {
  name: 'With tooltip toggle (icon + tooltip)',
  args: { label: 'Password', value: 'hunter2' },
  render: (args) => html`
    <div @emptyTortillaPasswordInputRevealedChange=${syncTooltipToggle}>
      ${renderPasswordInput(
        args,
        html`
          <empty-tortilla-tooltip slot="toggle" placement="top">
            <empty-tortilla-button
              slot="trigger"
              data-demo="toggle"
              .ariaLabel=${toggleName(Boolean(args.revealed))}
            >
              <empty-tortilla-icon
                data-demo="toggle-icon"
                icon=${toggleIcon(Boolean(args.revealed))}
              ></empty-tortilla-icon>
            </empty-tortilla-button>
            <span data-demo="toggle-tip" ${tipText(Boolean(args.revealed))}></span>
          </empty-tortilla-tooltip>
        `,
      )}
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByLabelText('Password');
    expect(input).toHaveAttribute('type', 'password');
    // The wrapper this component renders around a custom toggle is a <div> —
    // empty-tortilla-button's own real <button> is the only <button> inside it.
    const wrapper = canvasElement.querySelector('[data-part="toggle-button"]')!;
    expect(wrapper.tagName).toBe('DIV');
    expect(wrapper.querySelectorAll('button')).toHaveLength(1);

    await userEvent.click(canvas.getByRole('button', { name: 'Show password' }));
    await waitFor(() => {
      expect(input).toHaveAttribute('type', 'text');
      expect(canvas.getByRole('button', { name: 'Hide password' })).toBeInTheDocument();
    });
  }),
};

// ── With tooltip toggle — styled ─────────────────────────────────────────────
// Same real empty-tortilla-tooltip + empty-tortilla-button + empty-tortilla-icon
// combo as WithTooltipToggle above, styled two ways — showing that styling the
// slotted-in components is just styling those components normally (their own
// `*Class` props / `[data-part]` selectors), independent of this component.

export const WithTooltipToggleTailwindStyled: Story = {
  name: 'Tailwind — With tooltip toggle',
  parameters: { tailwind: true },
  args: {
    label: 'Password',
    value: 'hunter2',
    outerClass: `w-full max-w-72 ${TW_OUTER}`,
    labelClass: 'text-sm font-medium text-fg',
    inputWrapperClass: TW_WRAPPER,
    inputClass: TW_INPUT,
  },
  render: (args) => html`
    <div @emptyTortillaPasswordInputRevealedChange=${syncTooltipToggle}>
      ${renderPasswordInput(
        args,
        html`
          <empty-tortilla-tooltip
            slot="toggle"
            placement="top"
            outer-class="rounded-md bg-fg px-2 py-1 text-xs text-canvas shadow-md"
            arrow-class="bg-fg"
          >
            <empty-tortilla-button
              slot="trigger"
              data-demo="toggle"
              .ariaLabel=${toggleName(Boolean(args.revealed))}
              outer-class="me-1 flex size-7 cursor-pointer items-center justify-center rounded-sm text-fg-muted motion-safe:transition-colors hover:bg-muted hover:text-fg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
              label-class="flex items-center leading-none"
            >
              <empty-tortilla-icon
                data-demo="toggle-icon"
                icon=${toggleIcon(Boolean(args.revealed))}
                size="16px"
                outer-class="align-middle"
              ></empty-tortilla-icon>
            </empty-tortilla-button>
            <span data-demo="toggle-tip" ${tipText(Boolean(args.revealed))}></span>
          </empty-tortilla-tooltip>
        `,
      )}
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByLabelText('Password');
    expect(input).toHaveAttribute('type', 'password');
    await userEvent.click(canvas.getByRole('button', { name: 'Show password' }));
    await waitFor(() => {
      expect(input).toHaveAttribute('type', 'text');
      expect(canvas.getByRole('button', { name: 'Hide password' })).toBeInTheDocument();
    });
  }),
};

export const WithTooltipToggleCSSStyled: Story = {
  name: 'CSS — With tooltip toggle',
  parameters: { tailwind: false },
  args: { label: 'Password', value: 'hunter2' },
  render: (args) => html`
    ${CSS_FIELD}
    <style>
      .css-pw-tooltip-demo [data-empty-tortilla-component-name='password-input'] {
        inline-size: 100%;
        max-inline-size: 288px;
      }
      /* The icon button inside the field: a 28px ghost button, its outline inset. */
      .css-pw-tooltip-demo button[data-empty-tortilla-component-name='button'] {
        display: flex;
        align-items: center;
        justify-content: center;
        box-sizing: border-box;
        inline-size: 28px;
        min-inline-size: 0;
        block-size: 28px;
        margin: 0;
        margin-inline-end: 4px;
        padding: 0;
        border: none;
        border-radius: var(--demo-radius-sm);
        background: none;
        color: var(--demo-fg-muted);
        font: inherit;
        cursor: pointer;
      }
      @media (prefers-reduced-motion: no-preference) {
        .css-pw-tooltip-demo button[data-empty-tortilla-component-name='button'] {
          transition:
            background-color 0.15s ease,
            color 0.15s ease;
        }
      }
      .css-pw-tooltip-demo button[data-empty-tortilla-component-name='button']:hover {
        background: var(--demo-muted);
        color: var(--demo-fg);
      }
      .css-pw-tooltip-demo button[data-empty-tortilla-component-name='button']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      .css-pw-tooltip-demo button[data-empty-tortilla-component-name='button'] [data-part='label'] {
        display: flex;
        align-items: center;
        line-height: 1;
      }
      /* Explicit width/height, not just font-size: iconify-icon's internal SVG
         sizes itself via a "1em" *SVG attribute* (not a CSS property), which
         doesn't reliably resolve against an inherited shadow-host font-size at
         this nesting depth — it silently fell back to a hardcoded ~32px default
         instead of the intended 16px. Forcing width/height directly on the host
         sidesteps that entirely, since the browser's own box model always wins
         over whatever the shadow content tries to size itself to internally. */
      .css-pw-tooltip-demo empty-tortilla-icon [data-empty-tortilla-component-name='icon'] {
        display: block;
        width: 16px;
        height: 16px;
        font-size: 16px;
        color: inherit;
        vertical-align: middle;
      }
      /* Scoped to the tooltip's own component-name attribute, not a bare
         [data-part] — the toggle button is *also* a descendant of
         empty-tortilla-tooltip (its trigger slot content), which an unscoped
         descendant selector here would incorrectly also match. The
         bubble is the inverse surface. */
      .css-pw-tooltip-demo empty-tortilla-tooltip [data-empty-tortilla-component-name='tooltip'] {
        padding: 4px 8px;
        border-radius: var(--demo-radius);
        background: var(--demo-fg);
        color: var(--demo-bg);
        font-size: 12px;
        line-height: 16px;
        box-shadow: var(--demo-shadow);
      }
      .css-pw-tooltip-demo empty-tortilla-tooltip [data-part='arrow'] {
        background: var(--demo-fg);
      }
    </style>
    <div class="css-pw-tooltip-demo" @emptyTortillaPasswordInputRevealedChange=${syncTooltipToggle}>
      ${renderPasswordInput(
        args,
        html`
          <empty-tortilla-tooltip slot="toggle" placement="top">
            <empty-tortilla-button
              slot="trigger"
              data-demo="toggle"
              .ariaLabel=${toggleName(Boolean(args.revealed))}
            >
              <empty-tortilla-icon
                data-demo="toggle-icon"
                icon=${toggleIcon(Boolean(args.revealed))}
              ></empty-tortilla-icon>
            </empty-tortilla-button>
            <span data-demo="toggle-tip" ${tipText(Boolean(args.revealed))}></span>
          </empty-tortilla-tooltip>
        `,
      )}
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByLabelText('Password');
    expect(input).toHaveAttribute('type', 'password');
    await userEvent.click(canvas.getByRole('button', { name: 'Show password' }));
    await waitFor(() => {
      expect(input).toHaveAttribute('type', 'text');
      expect(canvas.getByRole('button', { name: 'Hide password' })).toBeInTheDocument();
    });
  }),
};

// ── Tailwind styled ────────────────────────────────────────────────────────

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    label: 'Password',
    helperText: "We'll never share your password.",
    placeholder: 'Enter your password',
    outerClass: `w-full max-w-80 ${TW_OUTER}`,
    labelClass: 'text-sm font-medium text-fg',
    inputWrapperClass: TW_WRAPPER,
    inputClass: TW_INPUT,
    toggleButtonClass: TW_TOGGLE,
    helperClass: 'text-xs text-fg-subtle',
  },
  render: (args) => renderPasswordInput(args),
  play: inTestRunner(async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByLabelText('Password');
    await userEvent.type(input, 'test123');
    expect(args.onEmptyTortillaPasswordInputInput).toHaveBeenCalled();
    await userEvent.click(canvas.getByRole('button', { name: 'Show password' }));
    await waitFor(() => {
      expect(input).toHaveAttribute('type', 'text');
      expect(canvas.getByRole('button', { name: 'Hide password' })).toBeInTheDocument();
    });
  }),
};

// ── CSS styled ─────────────────────────────────────────────────────────────

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  args: {
    label: 'Password',
    helperText: "We'll never share your password.",
    placeholder: 'Enter your password',
  },
  render: (args) => html`
    ${CSS_FIELD}
    <style>
      .css-pw-demo [data-empty-tortilla-component-name='password-input'] {
        inline-size: min(20rem, 100%);
      }
    </style>
    <div class="css-pw-demo">${renderPasswordInput(args)}</div>
  `,
  play: inTestRunner(async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByLabelText('Password');
    await userEvent.type(input, 'hello');
    expect(args.onEmptyTortillaPasswordInputInput).toHaveBeenCalled();
  }),
};

// ── Sign-in form ─────────────────────────────────────────────────
// What the field does inside a form: show the password, then submit — it is masked again, so it
// is not left readable on the next screen (or on this one after an error). Each show/hide is
// announced, and the input has spell checking and auto-capitalisation off. The demo form
// cancels the real submission and reports it instead.

const signInSubmit = (e: SubmitEvent) => {
  e.preventDefault();
  const form = e.target as HTMLFormElement;
  const out = form.querySelector<HTMLElement>('[data-demo="result"]');
  if (out) out.textContent = 'Submitted. The password is masked again.';
};

export const TailwindSignIn: Story = {
  name: 'Tailwind — Sign-in form',
  parameters: { tailwind: true },
  args: {
    label: 'Password',
    name: 'password',
    autocomplete: 'current-password',
    required: true,
    outerClass: TW_OUTER,
    labelClass:
      'text-sm font-medium text-fg [&_[data-part=required-indicator]]:ms-0.5 [&_[data-part=required-indicator]]:text-danger-fg',
    inputWrapperClass: TW_WRAPPER,
    inputClass: TW_INPUT,
    toggleButtonClass:
      'me-1 flex h-7 min-w-[calc(7.5em+16px)] cursor-pointer items-center justify-center rounded-sm px-2 text-xs font-medium text-accent-fg hover:bg-accent-soft focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring',
  },
  render: (args) => html`
    <form class="flex w-full max-w-80 flex-col gap-4" @submit=${signInSubmit}>
      <label class="flex flex-col gap-1.5 text-sm font-medium text-fg">
        Email
        <input
          type="email"
          name="email"
          autocomplete="username"
          value="ada@example.com"
          class="h-9 rounded-md border border-line-strong bg-surface px-3 font-normal text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        />
      </label>
      ${renderPasswordInput(args)}
      <button
        type="submit"
        class="inline-flex h-9 cursor-pointer items-center justify-center rounded-md bg-accent px-3 text-sm font-medium text-on-accent hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        Sign in
      </button>
      <p data-demo="result" role="status" class="m-0 min-h-5 text-sm text-fg-muted"></p>
    </form>
  `,
};

export const CSSSignIn: Story = {
  name: 'CSS — Sign-in form',
  parameters: { tailwind: false },
  args: {
    label: 'Password',
    name: 'password',
    autocomplete: 'current-password',
    required: true,
    outerClass: 'css-signin-pw',
  },
  render: (args) => html`
    ${CSS_FIELD}
    <style>
      .css-signin {
        display: grid;
        /* minmax(0, 1fr), not the implicit auto column: an auto column grows to the
           password field's min-content and pushes the form past a 320 px screen. */
        grid-template-columns: minmax(0, 1fr);
        gap: 16px;
        box-sizing: border-box;
        width: 100%;
        max-width: 320px;
        margin: 0;
        font-size: 14px;
        line-height: 20px;
      }
      .css-signin > label,
      .css-signin label[data-empty-tortilla-component-name='label'] {
        font-weight: 500;
        color: var(--demo-fg);
      }
      .css-signin > label {
        display: grid;
        gap: 6px;
      }
      .css-signin input[type='email'] {
        box-sizing: border-box;
        width: 100%;
        min-width: 0;
        block-size: 36px;
        margin: 0;
        padding: 0 12px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
        color: var(--demo-fg);
        font: inherit;
        font-weight: 400;
      }
      .css-signin input[type='email']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .css-signin [data-part='toggle-button'] button {
        color: var(--demo-accent-fg);
      }
      .css-signin [data-part='toggle-button'] button:hover {
        background: var(--demo-accent-soft);
        color: var(--demo-accent-fg);
      }
      .css-signin button[type='submit'] {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        box-sizing: border-box;
        block-size: 36px;
        margin: 0;
        padding: 0 12px;
        border: 0;
        border-radius: var(--demo-radius);
        background: var(--demo-accent);
        color: var(--demo-on-accent);
        font: inherit;
        font-weight: 500;
        cursor: pointer;
      }
      .css-signin button[type='submit']:hover {
        background: var(--demo-accent-hover);
      }
      .css-signin button[type='submit']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .css-signin [data-demo='result'] {
        margin: 0;
        min-height: 20px;
        color: var(--demo-fg-muted);
      }
    </style>
    <form class="css-signin" @submit=${signInSubmit}>
      <label>
        Email
        <input type="email" name="email" autocomplete="username" value="ada@example.com" />
      </label>
      ${renderPasswordInput(args)}
      <button type="submit">Sign in</button>
      <p data-demo="result" role="status"></p>
    </form>
  `,
};

// ── Strength meter (styled) ────────────────────────────────────────────────
// A sign-up field with the `strength` slot filled: four bars and a word under the field. As in
// `With strength meter`, the component computes nothing; the story scores the value (length,
// mixed case, a digit or symbol — deliberately naive) on every input event that bubbles out of
// the field, and on first render for the seeded value. The word is the state, not the bar
// colour alone, and it describes the input (`ariaDescribedby`) so a screen reader hears it.

const STRENGTH_WORDS = ['Enter a password', 'Weak', 'Fair', 'Good', 'Strong'];
const STRENGTH_TONES = ['', 'danger', 'warning', 'success', 'success'];

const scorePassword = (value: string) => {
  if (!value) return 0;
  const checks = [
    value.length >= 8,
    value.length >= 12,
    /[a-z]/.test(value) && /[A-Z]/.test(value),
    /[^A-Za-z]/.test(value),
  ];
  return Math.max(1, checks.filter(Boolean).length);
};

/** Writes the score onto the meter: `data-tone` on it, `data-on` on each lit bar, the word. */
const paintStrength = (meter: HTMLElement, value: string) => {
  const level = scorePassword(value);
  meter.dataset.tone = STRENGTH_TONES[level];
  meter.querySelectorAll('[data-demo="bar"]').forEach((bar, i) => {
    bar.toggleAttribute('data-on', i < level);
  });
  const word = meter.querySelector('[data-demo="strength-text"]');
  if (word) word.textContent = level ? `Strength: ${STRENGTH_WORDS[level]}` : STRENGTH_WORDS[0];
};

const onStrengthInput = (e: Event) => {
  const host = e.currentTarget as HTMLElement;
  const meter = host.querySelector<HTMLElement>('[data-demo="meter"]');
  if (meter) paintStrength(meter, (e as CustomEvent<string>).detail ?? '');
};

const meterRef = (value: string) =>
  ref((el) => {
    if (el) paintStrength(el as HTMLElement, value);
  });

const strengthPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const input = canvas.getByLabelText('New password');
  const word = canvasElement.querySelector('[data-demo="strength-text"]')!;
  await waitFor(() => expect(word).toHaveTextContent('Strength: Good'));
  await userEvent.clear(input);
  await userEvent.type(input, 'abc');
  await waitFor(() => expect(word).toHaveTextContent('Strength: Weak'));
  await userEvent.type(input, 'DEFghij-12345');
  await waitFor(() => expect(word).toHaveTextContent('Strength: Strong'));
};

const TW_BAR =
  'h-1 flex-1 rounded-full bg-muted motion-safe:transition-colors group-data-[tone=danger]:data-on:bg-danger group-data-[tone=warning]:data-on:bg-warning group-data-[tone=success]:data-on:bg-success';

export const TailwindStrengthMeter: Story = {
  name: 'Tailwind — Strength meter',
  parameters: { tailwind: true },
  args: {
    label: 'New password',
    name: 'new-password',
    autocomplete: 'new-password',
    minlength: 8,
    value: 'tortilla2026',
    helperText: 'At least 8 characters.',
    ariaDescribedby: 'pw-strength-tw',
    outerClass: `w-full max-w-80 ${TW_OUTER}`,
    labelClass: 'text-sm font-medium text-fg',
    inputWrapperClass: TW_WRAPPER,
    inputClass: TW_INPUT,
    toggleButtonClass: TW_TOGGLE,
    helperClass: 'text-xs text-fg-subtle',
  },
  render: (args) => html`
    <div @emptyTortillaPasswordInputInput=${onStrengthInput}>
      ${renderPasswordInput(
        args,
        html`
          <div
            slot="strength"
            data-demo="meter"
            class="group flex flex-col gap-1.5"
            ${meterRef(args.value ?? '')}
          >
            <div data-demo="bars" class="flex gap-1" aria-hidden="true">
              <span data-demo="bar" class=${TW_BAR}></span>
              <span data-demo="bar" class=${TW_BAR}></span>
              <span data-demo="bar" class=${TW_BAR}></span>
              <span data-demo="bar" class=${TW_BAR}></span>
            </div>
            <span
              id="pw-strength-tw"
              data-demo="strength-text"
              aria-live="polite"
              class="text-xs font-medium text-fg-muted group-data-[tone=danger]:text-danger-fg group-data-[tone=warning]:text-warning-fg group-data-[tone=success]:text-success-fg"
            ></span>
          </div>
        `,
      )}
    </div>
  `,
  play: inTestRunner(strengthPlay),
};

export const CSSStrengthMeter: Story = {
  name: 'CSS — Strength meter',
  parameters: { tailwind: false },
  args: {
    label: 'New password',
    name: 'new-password',
    autocomplete: 'new-password',
    minlength: 8,
    value: 'tortilla2026',
    helperText: 'At least 8 characters.',
    ariaDescribedby: 'pw-strength-css',
  },
  render: (args) => html`
    ${CSS_FIELD}
    <style>
      .css-pw-strength [data-empty-tortilla-component-name='password-input'] {
        inline-size: 100%;
        max-inline-size: 320px;
      }
      .css-pw-strength [data-demo='meter'] {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .css-pw-strength [data-demo='bars'] {
        display: flex;
        gap: 4px;
      }
      .css-pw-strength [data-demo='bar'] {
        flex: 1;
        block-size: 4px;
        border-radius: 9999px;
        background: var(--demo-muted);
      }
      @media (prefers-reduced-motion: no-preference) {
        .css-pw-strength [data-demo='bar'] {
          transition: background-color 0.15s ease;
        }
      }
      .css-pw-strength [data-tone='danger'] [data-demo='bar'][data-on] {
        background: var(--demo-danger);
      }
      .css-pw-strength [data-tone='warning'] [data-demo='bar'][data-on] {
        background: var(--demo-warning);
      }
      .css-pw-strength [data-tone='success'] [data-demo='bar'][data-on] {
        background: var(--demo-success);
      }
      .css-pw-strength [data-demo='strength-text'] {
        font-size: 12px;
        line-height: 16px;
        font-weight: 500;
        color: var(--demo-fg-muted);
      }
      .css-pw-strength [data-tone='danger'] [data-demo='strength-text'] {
        color: var(--demo-danger-fg);
      }
      .css-pw-strength [data-tone='warning'] [data-demo='strength-text'] {
        color: var(--demo-warning-fg);
      }
      .css-pw-strength [data-tone='success'] [data-demo='strength-text'] {
        color: var(--demo-success-fg);
      }
    </style>
    <div class="css-pw-strength" @emptyTortillaPasswordInputInput=${onStrengthInput}>
      ${renderPasswordInput(
        args,
        html`
          <div slot="strength" data-demo="meter" ${meterRef(args.value ?? '')}>
            <div data-demo="bars" aria-hidden="true">
              <span data-demo="bar"></span>
              <span data-demo="bar"></span>
              <span data-demo="bar"></span>
              <span data-demo="bar"></span>
            </div>
            <span id="pw-strength-css" data-demo="strength-text" aria-live="polite"></span>
          </div>
        `,
      )}
    </div>
  `,
  play: inTestRunner(strengthPlay),
};
