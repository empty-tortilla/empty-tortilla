import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Form/TimePicker',
  component: 'empty-tortilla-time-picker',
  tags: ['autodocs'],
  args: {
    live: 'polite',
    errorLive: 'polite',
    inputMode: 'text',
    hourPlaceholder: 'hh',
    minutePlaceholder: 'mm',
    secondPlaceholder: 'ss',
    periodPlaceholder: '--',
    disableAnimations: false,
    disabled: false,
    hourCycle: 24,
    hourLabel: 'Hour',
    inline: false,
    invalid: false,
    invalidInputAnnouncement: 'Could not understand "{text}" — reverted to previous value',
    label: 'Meeting time',
    locale: 'en',
    minuteLabel: 'Min',
    minuteStep: 1,
    periodLabel: 'AM/PM',
    placeholder: 'Pick a time',
    panelLabel: 'Pick a time',
    panelNameFormat: '{panel} — {label}',
    selectedAnnouncement: 'Selected: {value}',
    defaultOpen: false,
    strategy: 'absolute',
    onEmptyTortillaTimePickerInvalidInput: fn(),
    placement: 'bottom-start',
    readonly: false,
    required: false,
    secondLabel: 'Sec',
    secondStep: 1,
    showSeconds: false,
    onEmptyTortillaTimePickerChange: fn(),
    onEmptyTortillaTimePickerOpen: fn(),
    onEmptyTortillaTimePickerClose: fn(),
  },
  argTypes: {
    name: { control: 'text' },
    defaultValue: { control: 'text' },
    defaultOpen: { control: 'boolean' },
    strategy: { control: 'inline-radio', options: ['absolute', 'fixed'] },
    zIndex: { control: 'number' },
    requiredMessage: { control: 'text' },
    ariaLabel: { control: 'text' },
    live: { control: 'select', options: ['polite', 'assertive', 'off'] },
    errorLive: { control: 'select', options: ['polite', 'assertive', 'off'] },
    footerClass: { control: 'text' },
    inputMode: { control: 'inline-radio', options: ['text', 'segmented'] },
    hourPlaceholder: { control: 'text' },
    minutePlaceholder: { control: 'text' },
    secondPlaceholder: { control: 'text' },
    periodPlaceholder: { control: 'text' },
    segmentsClass: { control: 'text' },
    segmentClass: { control: 'text' },
    separatorClass: { control: 'text' },
    openButtonClass: { control: 'text' },
    label: { control: 'text' },
    placeholder: { control: 'text' },
    panelLabel: { control: 'text' },
    panelNameFormat: { control: 'text' },
    selectedAnnouncement: { control: 'text' },
    value: { control: 'text' },
    minuteStep: { control: 'number' },
    hourCycle: { control: 'select', options: [12, 24] },
    showSeconds: { control: 'boolean' },
    open: { control: 'boolean' },
    inline: { control: 'boolean' },
    disabled: { control: 'boolean' },
    readonly: { control: 'boolean' },
    invalid: { control: 'boolean' },
    helperText: { control: 'text' },
    errorText: { control: 'text' },
    secondStep: { control: 'number' },
    locale: { control: 'text' },
    required: { control: 'boolean' },
    disableAnimations: { control: 'boolean' },
    outerClass: { control: 'text' },
    labelClass: { control: 'text' },
    inputWrapperClass: { control: 'text' },
    triggerClass: { control: 'text' },
    iconClass: { control: 'text' },
    panelClass: { control: 'text' },
    columnsClass: { control: 'text' },
    columnClass: { control: 'text' },
    columnLabelClass: { control: 'text' },
    columnListClass: { control: 'text' },
    optionClass: { control: 'text' },
    helperClass: { control: 'text' },
    errorClass: { control: 'text' },
    invalidInputAnnouncement: { control: 'text' },
    hourLabel: { control: 'text' },
    minuteLabel: { control: 'text' },
    secondLabel: { control: 'text' },
    periodLabel: { control: 'text' },
    placement: {
      control: 'select',
      options: [
        'top',
        'top-start',
        'top-end',
        'bottom',
        'bottom-start',
        'bottom-end',
        'left',
        'left-start',
        'left-end',
        'right',
        'right-start',
        'right-end',
      ],
    },
  },
};

export default meta;
type Story = StoryObj;

/** Every prop bound through args so any story's Controls panel works. */
const renderTimePicker = (
  args: Record<string, any>,
  slot: ReturnType<typeof html> = html``,
) => html`
  <empty-tortilla-time-picker
    .live=${args.live ?? 'polite'}
    .errorLive=${args.errorLive ?? 'polite'}
    .label=${args.label ?? 'Meeting time'}
    .placeholder=${args.placeholder ?? 'Pick a time'}
    .panelLabel=${args.panelLabel ?? 'Pick a time'}
    .panelNameFormat=${args.panelNameFormat ?? '{panel} — {label}'}
    .selectedAnnouncement=${args.selectedAnnouncement ?? 'Selected: {value}'}
    .helperText=${args.helperText}
    .errorText=${args.errorText}
    .value=${args.value}
    .minuteStep=${args.minuteStep}
    .secondStep=${args.secondStep}
    ?show-seconds=${Boolean(args.showSeconds)}
    .hourCycle=${args.hourCycle}
    .locale=${args.locale}
    .open=${args.open}
    .inline=${args.inline}
    ?disabled=${Boolean(args.disabled)}
    ?readonly=${Boolean(args.readonly)}
    ?invalid=${Boolean(args.invalid)}
    ?required=${Boolean(args.required)}
    ?disable-animations=${Boolean(args.disableAnimations)}
    .outerClass=${args.outerClass}
    .labelClass=${args.labelClass}
    .inputWrapperClass=${args.inputWrapperClass}
    .triggerClass=${args.triggerClass}
    .iconClass=${args.iconClass}
    .panelClass=${args.panelClass}
    .columnsClass=${args.columnsClass}
    .columnClass=${args.columnClass}
    .columnLabelClass=${args.columnLabelClass}
    .columnListClass=${args.columnListClass}
    .optionClass=${args.optionClass}
    .helperClass=${args.helperClass}
    .errorClass=${args.errorClass}
    @emptyTortillaTimePickerChange="${args.onEmptyTortillaTimePickerChange}"
    @emptyTortillaTimePickerOpen="${args.onEmptyTortillaTimePickerOpen}"
    @emptyTortillaTimePickerClose="${args.onEmptyTortillaTimePickerClose}"
    @emptyTortillaTimePickerInvalidInput="${args.onEmptyTortillaTimePickerInvalidInput}"
    .name=${args.name}
    .defaultValue=${args.defaultValue}
    ?default-open=${Boolean(args.defaultOpen)}
    .strategy=${args.strategy ?? 'absolute'}
    .zIndex=${args.zIndex}
    .requiredMessage=${args.requiredMessage}
    .ariaLabel=${args.ariaLabel ?? null}
    .invalidInputAnnouncement=${args.invalidInputAnnouncement ??
    'Could not understand "{text}" — reverted to previous value'}
    .hourLabel=${args.hourLabel ?? 'Hour'}
    .minuteLabel=${args.minuteLabel ?? 'Min'}
    .secondLabel=${args.secondLabel ?? 'Sec'}
    .periodLabel=${args.periodLabel ?? 'AM/PM'}
    .placement=${args.placement ?? 'bottom-start'}
    .inputMode=${args.inputMode ?? 'text'}
    .hourPlaceholder=${args.hourPlaceholder ?? 'hh'}
    .minutePlaceholder=${args.minutePlaceholder ?? 'mm'}
    .secondPlaceholder=${args.secondPlaceholder ?? 'ss'}
    .periodPlaceholder=${args.periodPlaceholder ?? '--'}
    .segmentsClass=${args.segmentsClass}
    .segmentClass=${args.segmentClass}
    .separatorClass=${args.separatorClass}
    .openButtonClass=${args.openButtonClass}
    .footerClass=${args.footerClass}
  >
    ${slot}
  </empty-tortilla-time-picker>
`;

/**
 * Geometry only, for the behaviour stories after Default. A time picker's columns have no
 * intrinsic layout: with no stylesheet the 24 hours and 60 minutes stack into one 650px
 * column, as the bare Default shows. Two rules set the columns side by side, each a short
 * list that scrolls on its own, without contributing any colour. The look lives in the
 * styled pair further down.
 */
const COLUMN_GEOMETRY = html`
  <style>
    .tp-geometry [data-part='columns'] {
      display: flex;
      /* Enough to tell one column from the next; without it the headers read as
         one run-on word ("HourMin") and the story looks broken rather than plain. */
      gap: 12px;
    }
    .tp-geometry [data-part='column-list'] {
      /* display:block first: this part is an empty-tortilla-listbox, and a custom
         element is inline by default — an inline box ignores height and overflow, so
         without this the other two rules do nothing at all. */
      display: block;
      max-block-size: 14rem;
      overflow-y: auto;
    }
  </style>
`;

// ── Unstyled ───────────────────────────────────────────────────────────────

/**
 * Bare by design: the label, the trigger field and, once opened, the panel in the page flow
 * with the hour and minute lists one under the other (scroll the page to reach a late
 * minute). The stories after this one add only the column geometry; the look lives in the
 * styled pair further down.
 */
export const Default: Story = {
  name: '24-hour, no value',
  args: { label: 'Meeting time', placeholder: 'Pick a time' },
  render: (args) => renderTimePicker(args),
  play: inTestRunner(async ({ args, canvasElement }) => {
    const trigger = canvasElement.querySelector<HTMLElement>('[data-part="trigger"]')!;
    await userEvent.click(trigger);
    expect(args.onEmptyTortillaTimePickerOpen).toHaveBeenCalledOnce();
    await waitFor(() => {
      expect(canvasElement.querySelector('[data-part="panel"]')).not.toHaveAttribute('hidden');
    });
    // Bare, the lists stack in the flow, and every option is still there to click.
    const hourOptions = () =>
      canvasElement.querySelectorAll<HTMLElement>(
        '[data-part="column"][data-column="hour"] [data-part="option"]',
      );
    await waitFor(() => expect(hourOptions().length).toBe(24));
  }),
};

export const WithValue: Story = {
  name: 'With pre-selected time',
  args: { value: '14:30' },
  render: (args) =>
    html`${COLUMN_GEOMETRY}
      <div class="tp-geometry">${renderTimePicker(args)}</div>`,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const trigger = canvasElement.querySelector<HTMLInputElement>('[data-part="trigger"]')!;
    expect(trigger.value).toContain('14:30');
    await userEvent.click(trigger);
    expect(args.onEmptyTortillaTimePickerOpen).toHaveBeenCalledOnce();

    // The geometry makes each column a short list that scrolls on its own. Assert it: a panel
    // that merely opened is how the columns once rendered 650px tall, running off the page.
    const list = () =>
      canvasElement.querySelector<HTMLElement>(
        '[data-part="column"][data-column="hour"] [data-part="column-list"]',
      )!;
    // Poll: the panel unhides on Stencil's next render, and layout is measured after.
    await waitFor(() => expect(list().clientHeight).toBeGreaterThan(0));
    expect(list().clientHeight).toBeLessThan(300);
    expect(list().scrollHeight).toBeGreaterThan(list().clientHeight);

    // And a time can actually be chosen from the open panel (its columns render on opening).
    const hourOptions = () =>
      canvasElement.querySelectorAll<HTMLElement>(
        '[data-part="column"][data-column="hour"] [data-part="option"]',
      );
    await waitFor(() => expect(hourOptions().length).toBeGreaterThan(9));
    await userEvent.click(hourOptions()[9]!);
    await waitFor(() =>
      expect(
        canvasElement.querySelector<HTMLElement & { value?: string }>('empty-tortilla-time-picker')!
          .value,
      ).toBe('09:30'),
    );
  }),
};

/**
 * Click into the field and type a time, such as "3:45 PM" or "15:45", then press Enter or Tab
 * away. Text that is not a time is not kept: the field goes back to the last time it had and
 * says so to screen readers.
 */
export const ManualEntry: Story = {
  name: 'Manual entry — type a time',
  args: {
    label: 'Meeting time',
    placeholder: 'Pick a time',
    helperText: 'Type a time such as 3:45 PM or 15:45, then press Enter',
  },
  render: (args) =>
    html`${COLUMN_GEOMETRY}
      <div class="tp-geometry">${renderTimePicker(args)}</div>`,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const trigger = canvasElement.querySelector<HTMLInputElement>('[data-part="trigger"]')!;
    await userEvent.type(trigger, '3:45 PM');
    await userEvent.keyboard('{Enter}');
    await waitFor(() => {
      expect(args.onEmptyTortillaTimePickerChange).toHaveBeenCalledOnce();
    });
    const call = args.onEmptyTortillaTimePickerChange.mock.calls[0][0];
    expect(call.detail).toBe('15:45');
    await waitFor(() => {
      expect(trigger.value).toContain('15:45');
    });
  }),
};

export const TwelveHour: Story = {
  name: '12-hour with AM/PM',
  args: { hourCycle: 12, value: '14:30' },
  render: (args) =>
    html`${COLUMN_GEOMETRY}
      <div class="tp-geometry">${renderTimePicker(args)}</div>`,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const trigger = canvasElement.querySelector<HTMLElement>('[data-part="trigger"]')!;
    await userEvent.click(trigger);
    expect(args.onEmptyTortillaTimePickerOpen).toHaveBeenCalledOnce();
    await waitFor(() => {
      expect(canvasElement.querySelector('[data-part="panel"]')).not.toHaveAttribute('hidden');
    });
  }),
};

export const QuarterHour: Story = {
  name: '15-minute steps',
  args: { minuteStep: 15, value: '14:30' },
  render: (args) =>
    html`${COLUMN_GEOMETRY}
      <div class="tp-geometry">${renderTimePicker(args)}</div>`,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const trigger = canvasElement.querySelector<HTMLElement>('[data-part="trigger"]')!;
    await userEvent.click(trigger);
    expect(args.onEmptyTortillaTimePickerOpen).toHaveBeenCalledOnce();
    await waitFor(() => {
      expect(canvasElement.querySelector('[data-part="panel"]')).not.toHaveAttribute('hidden');
    });
  }),
};

export const WithSeconds: Story = {
  name: 'Show seconds column',
  args: { showSeconds: true, value: '14:30:45' },
  render: (args) =>
    html`${COLUMN_GEOMETRY}
      <div class="tp-geometry">${renderTimePicker(args)}</div>`,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const trigger = canvasElement.querySelector<HTMLElement>('[data-part="trigger"]')!;
    await userEvent.click(trigger);
    expect(args.onEmptyTortillaTimePickerOpen).toHaveBeenCalledOnce();
    await waitFor(() => {
      expect(canvasElement.querySelector('[data-part="panel"]')).not.toHaveAttribute('hidden');
    });
  }),
};

export const WithHelperText: Story = {
  name: 'With helper text',
  args: { helperText: 'Select a time for your meeting' },
  render: (args) =>
    html`${COLUMN_GEOMETRY}
      <div class="tp-geometry">${renderTimePicker(args)}</div>`,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Select a time for your meeting')).toBeInTheDocument();
  }),
};

export const Invalid: Story = {
  args: { invalid: true, errorText: 'A time is required' },
  render: (args) =>
    html`${COLUMN_GEOMETRY}
      <div class="tp-geometry">${renderTimePicker(args)}</div>`,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('A time is required')).toBeInTheDocument();
    const trigger = canvasElement.querySelector<HTMLElement>('[data-part="trigger"]')!;
    expect(trigger).toHaveAttribute('data-state', 'invalid');
  }),
};

export const Disabled: Story = {
  args: { disabled: true, value: '14:30' },
  render: (args) =>
    html`${COLUMN_GEOMETRY}
      <div class="tp-geometry">${renderTimePicker(args)}</div>`,
  play: inTestRunner(async ({ canvasElement }) => {
    const trigger = canvasElement.querySelector<HTMLElement>('[data-part="trigger"]')!;
    expect(trigger).toBeDisabled();
  }),
};

export const Readonly: Story = {
  args: { readonly: true, value: '14:30' },
  render: (args) =>
    html`${COLUMN_GEOMETRY}
      <div class="tp-geometry">${renderTimePicker(args)}</div>`,
  play: inTestRunner(async ({ canvasElement }) => {
    const host = canvasElement.querySelector('empty-tortilla-time-picker')!;
    // Read-only is not disabled: the value is locked, the control is not switched off.
    expect(host).toHaveAttribute('readonly');
    expect(
      canvasElement.querySelectorAll('input[disabled], select[disabled], button[disabled]'),
    ).toHaveLength(0);
  }),
};

// ── Tailwind styled ────────────────────────────────────────────────────────

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    value: '14:30',
    helperText: 'Times are shown in your local timezone',
    outerClass: 'relative inline-block w-52 max-w-full',
    labelClass: 'mb-1.5 block text-sm font-medium text-fg',
    // A text control from the demo theme (36px, as every text control): the inner input is
    // bare, so the outline is the wrapper's (focus-within), and an open panel is told by the
    // accent edge.
    inputWrapperClass:
      'flex h-9 w-full items-center gap-2 rounded-md border border-line-strong bg-surface px-3 motion-safe:transition-colors focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring has-[[data-part=open-button]:focus-visible]:outline-transparent data-[state=open]:border-accent data-[state=invalid]:border-danger data-[state=readonly]:bg-subtle data-[state=disabled]:cursor-not-allowed data-[state=disabled]:opacity-50',
    triggerClass:
      'w-full min-w-0 flex-1 truncate border-none bg-transparent p-0 text-sm tabular-nums text-fg outline-hidden placeholder:text-fg-subtle disabled:cursor-not-allowed',
    iconClass: 'inline-flex shrink-0 text-fg-subtle',
    // The open button after the input: a square, with the icon centred.
    openButtonClass:
      '-me-2 ms-auto grid size-7 shrink-0 cursor-pointer place-items-center rounded-sm text-fg-subtle motion-safe:transition-colors hover:bg-muted hover:text-fg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50',
    // The popup recipe.
    panelClass:
      'absolute z-10 overflow-hidden rounded-lg border border-line bg-surface shadow-md motion-safe:transition-[opacity,translate] motion-safe:duration-150 motion-safe:ease-out motion-safe:starting:translate-y-1 motion-safe:starting:opacity-0',
    columnsClass: 'flex divide-x divide-line',
    // 64px columns that share any width a footer adds, so the rules reach the panel's edge.
    columnClass: 'flex min-w-16 flex-1 flex-col',
    columnLabelClass:
      'border-b border-line py-2 text-center text-xs font-medium uppercase tracking-wider text-fg-subtle',
    // Each column is a listbox: the list is the Tab stop (an inset outline, as the panel
    // clips), the option under the keyboard cursor is the muted fill — or, on the selected
    // option, a ring while the list has focus.
    columnListClass:
      'flex h-56 flex-col gap-0.5 overflow-y-auto scroll-py-1 p-1 [scrollbar-width:thin] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring',
    optionClass:
      'flex h-8 w-full shrink-0 cursor-pointer items-center justify-center rounded-md text-sm tabular-nums text-fg motion-safe:transition-colors data-[state=default]:hover:bg-muted data-[state=active]:bg-muted data-[state~=selected]:bg-accent data-[state~=selected]:text-on-accent data-[state=selected_active]:in-focus-visible:ring-2 data-[state=selected_active]:in-focus-visible:ring-inset data-[state=selected_active]:in-focus-visible:ring-on-accent data-[state=disabled]:cursor-not-allowed data-[state=disabled]:text-fg-disabled',
    helperClass: 'mt-1.5 block text-xs text-fg-subtle',
  },
  render: (args) =>
    renderTimePicker(
      args,
      html`<empty-tortilla-icon slot="icon" icon="lucide:clock" size="16"></empty-tortilla-icon>`,
    ),
  play: inTestRunner(async ({ args, canvasElement }) => {
    const trigger = canvasElement.querySelector<HTMLElement>('[data-part="trigger"]')!;
    await userEvent.click(trigger);
    expect(args.onEmptyTortillaTimePickerOpen).toHaveBeenCalledOnce();
    await waitFor(() => {
      expect(canvasElement.querySelector('[data-part="panel"]')).not.toHaveAttribute('hidden');
    });
  }),
};

// ── Plain CSS styled ───────────────────────────────────────────────────────

/**
 * The picker of the CSS stories — the same design as the Tailwind ones, from the demo theme's
 * custom properties. Tailwind is off in these stories, so there is no preflight: every reset
 * the design relies on is written out, under the wrapper class.
 */
const TIME_PICKER_CSS = `
      .css-time-picker-demo {
        display: block;
        max-inline-size: 100%;
        font-family: ui-sans-serif, system-ui, sans-serif;
      }
      .css-time-picker-demo *,
      .css-time-picker-demo *::before,
      .css-time-picker-demo *::after {
        box-sizing: border-box;
      }
      .css-time-picker-demo
        > empty-tortilla-time-picker
        > [data-empty-tortilla-component-name='time-picker'] {
        position: relative;
        display: inline-block;
        width: 208px;
        max-width: 100%;
      }
      .css-time-picker-demo
        empty-tortilla-label
        > [data-empty-tortilla-component-name='label'] {
        display: block;
        margin-bottom: 6px;
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        color: var(--demo-fg);
      }
      /* A text control (36px, as every text control): the inner input is bare, so the
         outline is the wrapper's, and an open panel is told by the accent edge. */
      .css-time-picker-demo [data-part='input-wrapper'] {
        display: flex;
        align-items: center;
        gap: 8px;
        width: 100%;
        height: 36px;
        padding: 0 12px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
        cursor: text;
      }
      .css-time-picker-demo [data-part='input-wrapper']:focus-within {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .css-time-picker-demo [data-part='input-wrapper'][data-state='open'] {
        border-color: var(--demo-accent);
      }
      .css-time-picker-demo [data-part='input-wrapper'][data-state='invalid'] {
        border-color: var(--demo-danger);
      }
      .css-time-picker-demo [data-part='input-wrapper'][data-state='readonly'] {
        background: var(--demo-subtle);
      }
      .css-time-picker-demo [data-part='input-wrapper'][data-state='disabled'] {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .css-time-picker-demo [data-part='trigger'] {
        flex: 1;
        width: 100%;
        min-width: 0;
        margin: 0;
        padding: 0;
        border: none;
        background: transparent;
        font: inherit;
        font-size: 14px;
        line-height: 20px;
        font-variant-numeric: tabular-nums;
        color: var(--demo-fg);
        text-align: start;
        outline: 2px solid transparent;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .css-time-picker-demo [data-part='trigger']::placeholder {
        color: var(--demo-fg-subtle);
      }
      .css-time-picker-demo [data-part='trigger']:disabled {
        cursor: not-allowed;
      }
      .css-time-picker-demo [data-part='icon'] {
        display: inline-flex;
        flex-shrink: 0;
        color: var(--demo-fg-subtle);
      }
      /* A block box, so the icon sits on the field's centre line, not on a text baseline. */
      .css-time-picker-demo [data-part='icon'] svg {
        display: block;
      }
      /* The open button after the input (and after the segments): a square, with the icon
         centred. */
      .css-time-picker-demo [data-part='input-wrapper']:has([data-part='open-button']:focus-visible) {
        outline-color: transparent;
      }
      .css-time-picker-demo [data-part='open-button'] {
        display: grid;
        place-items: center;
        flex-shrink: 0;
        width: 28px;
        height: 28px;
        margin: 0;
        margin-inline: auto -8px;
        padding: 0;
        border: 0;
        border-radius: var(--demo-radius-sm);
        background: transparent;
        color: var(--demo-fg-subtle);
        font: inherit;
        cursor: pointer;
      }
      .css-time-picker-demo [data-part='open-button']:hover {
        background: var(--demo-muted);
        color: var(--demo-fg);
      }
      /* Inside the field box: an inset ring, clear of the box's edge. */
      .css-time-picker-demo [data-part='open-button']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      .css-time-picker-demo [data-part='open-button']:disabled {
        cursor: not-allowed;
        opacity: 0.5;
      }
      @media (prefers-reduced-motion: no-preference) {
        .css-time-picker-demo [data-part='open-button'] {
          transition:
            color 0.15s,
            background-color 0.15s;
        }
      }
      /* The popup recipe. The theme's display on the panel must not override the
         popover's [hidden]. */
      .css-time-picker-demo [data-part='panel'][hidden] {
        display: none;
      }
      .css-time-picker-demo [data-part='panel'] {
        position: absolute;
        z-index: 10;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow);
        overflow: hidden;
      }
      @media (prefers-reduced-motion: no-preference) {
        .css-time-picker-demo [data-part='panel'] {
          transition:
            opacity 0.15s ease-out,
            translate 0.15s ease-out;
        }
        @starting-style {
          .css-time-picker-demo [data-part='panel'] {
            opacity: 0;
            translate: 0 4px;
          }
        }
      }
      .css-time-picker-demo [data-part='columns'] {
        display: flex;
      }
      /* 64px columns that share any width a footer adds, so the rules reach the panel's edge. */
      .css-time-picker-demo [data-part='column'] {
        display: flex;
        flex: 1;
        flex-direction: column;
        min-width: 64px;
      }
      /* The rule between columns is the end edge of every column but the last. */
      .css-time-picker-demo [data-part='column']:not(:last-child) {
        border-inline-end: 1px solid var(--demo-line);
      }
      .css-time-picker-demo [data-part='column-label'] {
        display: block;
        padding: 8px 0;
        border-bottom: 1px solid var(--demo-line);
        font-size: 12px;
        line-height: 16px;
        font-weight: 500;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        text-align: center;
        color: var(--demo-fg-subtle);
      }
      /* Each column is a listbox: its list is the Tab stop (an inset outline, as the panel
         clips), the option under the keyboard cursor is the muted fill. The list keeps the
         browser's own margin and 40px padding-inline-start otherwise. */
      .css-time-picker-demo [data-part='column-list'] > [role='listbox'] {
        display: flex;
        flex-direction: column;
        gap: 2px;
        height: 224px;
        margin: 0;
        padding: 4px;
        list-style: none;
        overflow-y: auto;
        overflow-x: hidden;
        scroll-padding: 4px;
        scrollbar-width: thin;
      }
      .css-time-picker-demo [data-part='column-list'] > [role='listbox']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      .css-time-picker-demo [data-part='option'] {
        display: flex;
        flex-shrink: 0;
        align-items: center;
        justify-content: center;
        width: 100%;
        height: 32px;
        border-radius: var(--demo-radius);
        font-size: 14px;
        line-height: 20px;
        font-variant-numeric: tabular-nums;
        color: var(--demo-fg);
        cursor: pointer;
      }
      /* The option's data-state is a token list (selected active): match by token. */
      .css-time-picker-demo [data-part='option'][data-state='default']:hover,
      .css-time-picker-demo [data-part='option'][data-state='active'] {
        background: var(--demo-muted);
      }
      .css-time-picker-demo [data-part='option'][data-state~='selected'] {
        background: var(--demo-accent);
        color: var(--demo-on-accent);
      }
      /* While the list has focus, the keyboard cursor on the selected option is a ring. */
      .css-time-picker-demo [role='listbox']:focus-visible [data-part='option'][data-state='selected active'] {
        box-shadow: inset 0 0 0 2px var(--demo-on-accent);
      }
      .css-time-picker-demo [data-part='option'][data-state='disabled'] {
        color: var(--demo-fg-disabled);
        cursor: not-allowed;
      }
      .css-time-picker-demo [data-part='helper'] {
        display: block;
        margin-top: 6px;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      @media (prefers-reduced-motion: no-preference) {
        .css-time-picker-demo [data-part='input-wrapper'],
        .css-time-picker-demo [data-part='option'] {
          transition:
            color 0.15s,
            background-color 0.15s,
            border-color 0.15s;
        }
      }`;

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  args: { value: '14:30', helperText: 'Times are shown in your local timezone' },
  render: (args) => html`
    <style>
      ${TIME_PICKER_CSS}
    </style>
    <div class="css-time-picker-demo">
      ${renderTimePicker(
        args,
        html`<empty-tortilla-icon slot="icon" icon="lucide:clock" size="16"></empty-tortilla-icon>`,
      )}
    </div>
  `,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const trigger = canvasElement.querySelector<HTMLElement>('[data-part="trigger"]')!;
    await userEvent.click(trigger);
    expect(args.onEmptyTortillaTimePickerOpen).toHaveBeenCalledOnce();
  }),
};

// ── Inline ─────────────────────────────────────────────────────────────────
// The columns on their own — no trigger, no popover. This is the shape
// empty-tortilla-date-time-picker embeds for its whole time half.

export const Inline: Story = {
  args: { label: 'Start time', value: '09:30', inline: true },
  render: (args) =>
    html`${COLUMN_GEOMETRY}
      <div class="tp-geometry">${renderTimePicker(args)}</div>`,
  play: inTestRunner(async ({ canvasElement }) => {
    expect(canvasElement.querySelector('[data-part="trigger"]')).toBeNull();
    expect(canvasElement.querySelector('[data-part="panel"]')).toBeNull();
    expect(canvasElement.querySelector('[data-part="columns"]')).toBeInTheDocument();
    const hours = canvasElement.querySelectorAll<HTMLElement>(
      '[data-part="column"][data-column="hour"] [data-part="option"]',
    );
    hours[11].click();
    await waitFor(() =>
      expect(
        canvasElement.querySelector<HTMLElement & { value?: string }>('empty-tortilla-time-picker')!
          .value,
      ).toBe('11:30'),
    );
  }),
};

// ── Styled: inline (Tailwind / CSS pair) ─────────────────────────────────────
// No field, no popup: the columns are the control, so the popup's card moves onto them — the
// same surface, edge, column rules and option states as the Styled pair's panel.

const inlinePickPlay = async ({
  args,
  canvasElement,
}: {
  args: any;
  canvasElement: HTMLElement;
}) => {
  expect(canvasElement.querySelector('[data-part="trigger"]')).toBeNull();
  const hours = canvasElement.querySelectorAll<HTMLElement>(
    '[data-part="column"][data-column="hour"] [data-part="option"]',
  );
  await userEvent.click(hours[11]!);
  await waitFor(() => expect(args.onEmptyTortillaTimePickerChange).toHaveBeenCalled());
  expect(args.onEmptyTortillaTimePickerChange.mock.calls.at(-1)[0].detail).toBe('11:30');
};

export const TailwindInline: Story = {
  name: 'Tailwind — Inline',
  parameters: { tailwind: true },
  args: {
    ...TailwindStyled.args,
    label: 'Start time',
    value: '09:30',
    inline: true,
    helperText: 'Shown in your local timezone',
    outerClass: 'inline-block max-w-full',
    columnsClass:
      'inline-flex max-w-full divide-x divide-line overflow-hidden rounded-lg border border-line bg-surface shadow-sm',
  },
  render: (args) => renderTimePicker(args),
  play: inTestRunner(inlinePickPlay),
};

/** The inline columns as a card, on top of the CSS — Styled stylesheet. */
const INLINE_CSS = `
      .css-time-picker-inline
        > empty-tortilla-time-picker
        > [data-empty-tortilla-component-name='time-picker'] {
        width: auto;
      }
      .css-time-picker-inline [data-part='columns'] {
        display: inline-flex;
        max-inline-size: 100%;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-sm);
        overflow: hidden;
      }
`;

export const CSSInline: Story = {
  name: 'CSS — Inline',
  parameters: { tailwind: false },
  args: {
    label: 'Start time',
    value: '09:30',
    inline: true,
    helperText: 'Shown in your local timezone',
  },
  render: (args) => html`
    <style>
      ${TIME_PICKER_CSS}
      ${INLINE_CSS}
    </style>
    <div class="css-time-picker-demo css-time-picker-inline">${renderTimePicker(args)}</div>
  `,
  play: inTestRunner(inlinePickPlay),
};

// ── Segmented input ────────────────────────────────────────────────────────
// The styled pairs reuse the Styled stories' classes and stylesheet: only the trigger differs.

const CLOCK_ICON = html`<empty-tortilla-icon
  slot="icon"
  icon="lucide:clock"
  size="16"
></empty-tortilla-icon>`;

const typeSegmentedTime = async (canvasElement: HTMLElement, args: any) => {
  const segments = canvasElement.querySelectorAll<HTMLElement>('[data-part="segment"]');
  expect(segments.length).toBeGreaterThanOrEqual(2);
  segments[0].focus();
  await userEvent.keyboard('0930');
  await waitFor(() => expect(args.onEmptyTortillaTimePickerChange).toHaveBeenCalled());
  expect(args.onEmptyTortillaTimePickerChange.mock.calls.at(-1)[0].detail).toBe('09:30');
};

export const Segmented: Story = {
  name: 'Segmented input',
  args: { label: 'Meeting time', inputMode: 'segmented' },
  render: (args) => renderTimePicker(args, CLOCK_ICON),
  play: inTestRunner(async ({ args, canvasElement }) => typeSegmentedTime(canvasElement, args)),
};

/** The styled pair is 12-hour: three segments, the third the day period. */
const typeTwelveHourSegments = async (canvasElement: HTMLElement, args: any) => {
  const segments = canvasElement.querySelectorAll<HTMLElement>('[data-part="segment"]');
  expect(segments.length).toBe(3);
  segments[0].focus();
  await userEvent.keyboard('0930p');
  await waitFor(() => expect(args.onEmptyTortillaTimePickerChange).toHaveBeenCalled());
  expect(args.onEmptyTortillaTimePickerChange.mock.calls.at(-1)[0].detail).toBe('21:30');
};

// The focused segment is the accent fill and the field carries the outline; the open button
// has its own outline, so the field's steps aside while the button holds focus.
export const TailwindSegmented: Story = {
  name: 'Tailwind — Segmented',
  parameters: { tailwind: true },
  args: {
    ...TailwindStyled.args,
    value: undefined,
    inputMode: 'segmented',
    hourCycle: 12,
    segmentsClass: 'flex min-w-0 items-center text-sm tabular-nums text-fg',
    segmentClass:
      'inline-block min-w-6 rounded-sm px-0.5 py-0.5 text-center outline-hidden data-[state=empty]:not-focus:text-fg-subtle focus:bg-accent focus:text-on-accent',
    separatorClass: 'px-0.5 text-fg-subtle',
  },
  render: (args) => renderTimePicker(args, CLOCK_ICON),
  play: inTestRunner(async ({ args, canvasElement }) =>
    typeTwelveHourSegments(canvasElement, args),
  ),
};

/** The segments and the open button, on the same theme as the CSS — Styled story. */
const SEGMENT_CSS = `
      .css-time-picker-demo [data-part='segments'] {
        display: flex;
        align-items: center;
        min-width: 0;
        font-size: 14px;
        line-height: 20px;
        font-variant-numeric: tabular-nums;
        color: var(--demo-fg);
      }
      .css-time-picker-demo [data-part='segment'] {
        display: inline-block;
        min-width: 24px;
        padding: 2px;
        line-height: 20px;
        text-align: center;
        border-radius: var(--demo-radius-sm);
        outline: 2px solid transparent;
      }
      .css-time-picker-demo [data-part='segment'][data-state='empty'] {
        color: var(--demo-fg-subtle);
      }
      .css-time-picker-demo [data-part='segment']:focus {
        background: var(--demo-accent);
        color: var(--demo-on-accent);
      }
      .css-time-picker-demo [data-part='separator'] {
        padding: 0 2px;
        color: var(--demo-fg-subtle);
      }
`;

export const CSSSegmented: Story = {
  name: 'CSS — Segmented',
  parameters: { tailwind: false },
  // The Tailwind twin's args: the same 12-hour field, the same helper.
  args: {
    label: 'Meeting time',
    inputMode: 'segmented',
    hourCycle: 12,
    helperText: 'Times are shown in your local timezone',
  },
  render: (args) => html`
    <style>
      ${TIME_PICKER_CSS}
      ${SEGMENT_CSS}
    </style>
    <div class="css-time-picker-demo">${renderTimePicker(args, CLOCK_ICON)}</div>
  `,
  play: inTestRunner(async ({ args, canvasElement }) =>
    typeTwelveHourSegments(canvasElement, args),
  ),
};

// ── Done button (a consumer's own dismiss, in the panel's `footer` slot) ────
// The component offers the slot and the mutable `open`; the button and what it does are the
// story's. Escape and a click outside still close the panel as before.

/** Clears the value through the mutable prop; the panel stays open for a new pick. */
const clearTimePicker = (e: Event) => {
  const host = (e.target as HTMLElement).closest('empty-tortilla-time-picker') as HTMLElement & {
    value?: string;
  };
  host.value = '';
};

const closeTimePicker = (e: Event) => {
  const host = (e.target as HTMLElement).closest('empty-tortilla-time-picker') as HTMLElement & {
    open: boolean;
  };
  host.open = false;
};

const doneButtonPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  await userEvent.click(canvasElement.querySelector<HTMLElement>('[data-part="trigger"]')!);
  await waitFor(() =>
    expect(canvasElement.querySelector('[data-part="panel"]')).not.toHaveAttribute('hidden'),
  );
  await userEvent.click(canvas.getByRole('button', { name: 'Clear' }));
  await waitFor(() =>
    expect(canvasElement.querySelector<HTMLInputElement>('[data-part="trigger"]')!.value).toBe(''),
  );
  await userEvent.click(canvas.getByRole('button', { name: 'Done' }));
  await waitFor(() =>
    expect(canvasElement.querySelector('[data-part="panel"]')).toHaveAttribute('hidden'),
  );
};

// Clear is the ghost button, Done the primary one: compact (32px) buttons sharing the footer's
// width, as the panel is narrow.
export const TailwindDoneButton: Story = {
  name: 'Tailwind — Done button',
  parameters: { tailwind: true },
  args: {
    ...TailwindStyled.args,
    footerClass: 'flex gap-2 border-t border-line p-2',
  },
  render: (args) =>
    renderTimePicker(
      args,
      html`${CLOCK_ICON}
        <button
          slot="footer"
          type="button"
          class="inline-flex h-8 flex-1 cursor-pointer items-center justify-center rounded-md px-2.5 text-sm font-medium text-fg motion-safe:transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          @click=${clearTimePicker}
        >
          Clear
        </button>
        <button
          slot="footer"
          type="button"
          class="inline-flex h-8 flex-1 cursor-pointer items-center justify-center rounded-md bg-accent px-2.5 text-sm font-medium text-on-accent motion-safe:transition-colors hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          @click=${closeTimePicker}
        >
          Done
        </button>`,
    ),
  play: inTestRunner(doneButtonPlay),
};

const DONE_CSS = `
      .css-time-picker-demo [data-part='footer'] {
        display: flex;
        gap: 8px;
        padding: 8px;
        border-top: 1px solid var(--demo-line);
      }
      .css-time-picker-demo [data-part='footer'] button {
        display: inline-flex;
        flex: 1;
        align-items: center;
        justify-content: center;
        height: 32px;
        margin: 0;
        padding: 0 10px;
        border: 0;
        border-radius: var(--demo-radius);
        background: var(--demo-accent);
        color: var(--demo-on-accent);
        font: inherit;
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        cursor: pointer;
      }
      .css-time-picker-demo [data-part='footer'] button:hover {
        background: var(--demo-accent-hover);
      }
      .css-time-picker-demo [data-part='footer'] button[data-secondary] {
        background: transparent;
        color: var(--demo-fg);
      }
      .css-time-picker-demo [data-part='footer'] button[data-secondary]:hover {
        background: var(--demo-muted);
      }
      .css-time-picker-demo [data-part='footer'] button:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      @media (prefers-reduced-motion: no-preference) {
        .css-time-picker-demo [data-part='footer'] button {
          transition:
            color 0.15s,
            background-color 0.15s;
        }
      }
`;

export const CSSDoneButton: Story = {
  name: 'CSS — Done button',
  parameters: { tailwind: false },
  args: { value: '14:30', helperText: 'Times are shown in your local timezone' },
  render: (args) => html`
    <style>
      ${TIME_PICKER_CSS}
      ${DONE_CSS}
    </style>
    <div class="css-time-picker-demo">
      ${renderTimePicker(
        args,
        html`${CLOCK_ICON}
          <button slot="footer" type="button" data-secondary @click=${clearTimePicker}>
            Clear
          </button>
          <button slot="footer" type="button" @click=${closeTimePicker}>Done</button>`,
      )}
    </div>
  `,
  play: inTestRunner(doneButtonPlay),
};
