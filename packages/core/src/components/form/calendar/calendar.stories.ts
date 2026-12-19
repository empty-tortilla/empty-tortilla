import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Form/Calendar',
  component: 'empty-tortilla-calendar',
  tags: ['autodocs'],
  args: {
    live: 'polite',
    viewSelector: false,
    chooseMonthLabel: '{label}, choose month and year',
    chooseYearLabel: '{label}, choose year',
    backToDaysLabel: '{label}, back to days',
    previousYearLabel: 'Previous year',
    nextYearLabel: 'Next year',
    previousYearsLabel: 'Previous years',
    nextYearsLabel: 'Next years',
    firstDayOfWeek: 0,
    focusedDate: '2026-04-15',
    locale: 'en',
    monthFormat: 'long',
    navigation: true,
    numberOfMonths: 1,
    nextMonthLabel: 'Next month',
    previousMonthLabel: 'Previous month',
    range: false,
    weekdayFormat: 'narrow',
    required: false,
    selectedAnnouncement: 'Selected: {value}',
    rangeStartAnnouncement: '{value} selected as the start, choose the end date',
    selectedDayLabel: '{date}, selected',
    onEmptyTortillaCalendarSelect: fn(),
    onEmptyTortillaCalendarChange: fn(),
  },
  argTypes: {
    live: { control: 'select', options: ['polite', 'assertive', 'off'] },
    viewSelector: { control: 'boolean' },
    chooseMonthLabel: { control: 'text' },
    chooseYearLabel: { control: 'text' },
    backToDaysLabel: { control: 'text' },
    previousYearLabel: { control: 'text' },
    nextYearLabel: { control: 'text' },
    previousYearsLabel: { control: 'text' },
    nextYearsLabel: { control: 'text' },
    viewGridClass: { control: 'text' },
    viewButtonClass: { control: 'text' },
    focusedDate: { control: 'text' },
    value: { control: 'object' },
    defaultValue: { control: 'object' },
    name: { control: 'text' },
    required: { control: 'boolean' },
    requiredMessage: { control: 'text' },
    ariaLabel: { control: 'text' },
    selectedAnnouncement: { control: 'text' },
    rangeStartAnnouncement: { control: 'text' },
    selectedDayLabel: { control: 'text' },
    range: { control: 'boolean' },
    minDate: { control: 'text' },
    maxDate: { control: 'text' },
    disabledDates: { control: 'object' },
    isDateUnavailable: {
      control: false,
      description: 'A function — set by the "Unavailable dates" stories (weekends and holidays).',
    },
    numberOfMonths: { control: { type: 'number', min: 1, max: 4 } },
    monthsClass: { control: 'text' },
    monthPanelClass: { control: 'text' },
    monthCaptionClass: { control: 'text' },
    disabled: { control: 'boolean' },
    readonly: { control: 'boolean' },
    navigation: { control: 'boolean' },
    firstDayOfWeek: { control: { type: 'number', min: 0, max: 6 } },
    locale: { control: 'text' },
    weekdayFormat: { control: { type: 'inline-radio' }, options: ['narrow', 'short'] },
    monthFormat: { control: { type: 'inline-radio' }, options: ['long', 'short'] },
    outerClass: { control: 'text' },
    headerClass: { control: 'text' },
    previousButtonClass: { control: 'text' },
    nextButtonClass: { control: 'text' },
    monthYearClass: { control: 'text' },
    gridClass: { control: 'text' },
    weekdaysRowClass: { control: 'text' },
    weekdayClass: { control: 'text' },
    weekRowClass: { control: 'text' },
    dayCellClass: { control: 'text' },
    renderDay: { control: false },
    dayDescription: { control: false },
    dayContentClass: { control: 'text' },
    dayButtonClass: { control: 'text' },
    previousMonthLabel: { control: 'text' },
    nextMonthLabel: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

/** Every prop bound through args so any story's Controls panel works. */
const renderCalendar = (args: Record<string, any>, slot: ReturnType<typeof html> = html``) => html`
  <empty-tortilla-calendar
    .live=${args.live ?? 'polite'}
    .focusedDate=${args.focusedDate ?? '2026-04-15'}
    .value=${args.value}
    .defaultValue=${args.defaultValue}
    .name=${args.name}
    ?required=${Boolean(args.required)}
    .requiredMessage=${args.requiredMessage}
    .ariaLabel=${args.ariaLabel ?? null}
    .selectedAnnouncement=${args.selectedAnnouncement ?? 'Selected: {value}'}
    .rangeStartAnnouncement=${args.rangeStartAnnouncement ??
    '{value} selected as the start, choose the end date'}
    .selectedDayLabel=${args.selectedDayLabel ?? '{date}, selected'}
    ?range=${Boolean(args.range)}
    @emptyTortillaCalendarChange="${args.onEmptyTortillaCalendarChange}"
    .minDate=${args.minDate}
    .maxDate=${args.maxDate}
    .disabledDates=${args.disabledDates}
    .isDateUnavailable=${args.isDateUnavailable}
    .numberOfMonths=${args.numberOfMonths ?? 1}
    .monthsClass=${args.monthsClass}
    .monthPanelClass=${args.monthPanelClass}
    .monthCaptionClass=${args.monthCaptionClass}
    .disabled=${args.disabled}
    .readonly=${args.readonly}
    .navigation=${args.navigation ?? true}
    .firstDayOfWeek=${args.firstDayOfWeek}
    .locale=${args.locale}
    .weekdayFormat=${args.weekdayFormat}
    .monthFormat=${args.monthFormat}
    .outerClass=${args.outerClass}
    .headerClass=${args.headerClass}
    .previousButtonClass=${args.previousButtonClass}
    .nextButtonClass=${args.nextButtonClass}
    .monthYearClass=${args.monthYearClass}
    .gridClass=${args.gridClass}
    .weekdaysRowClass=${args.weekdaysRowClass}
    .weekdayClass=${args.weekdayClass}
    .weekRowClass=${args.weekRowClass}
    .dayCellClass=${args.dayCellClass}
    .renderDay=${args.renderDay}
    .dayDescription=${args.dayDescription}
    .dayContentClass=${args.dayContentClass}
    .dayButtonClass=${args.dayButtonClass}
    @emptyTortillaCalendarSelect=${args.onEmptyTortillaCalendarSelect}
    .previousMonthLabel=${args.previousMonthLabel ?? 'Previous month'}
    .nextMonthLabel=${args.nextMonthLabel ?? 'Next month'}
    .viewSelector=${args.viewSelector ?? false}
    .chooseMonthLabel=${args.chooseMonthLabel ?? '{label}, choose month and year'}
    .chooseYearLabel=${args.chooseYearLabel ?? '{label}, choose year'}
    .backToDaysLabel=${args.backToDaysLabel ?? '{label}, back to days'}
    .previousYearLabel=${args.previousYearLabel ?? 'Previous year'}
    .nextYearLabel=${args.nextYearLabel ?? 'Next year'}
    .previousYearsLabel=${args.previousYearsLabel ?? 'Previous years'}
    .nextYearsLabel=${args.nextYearsLabel ?? 'Next years'}
    .viewGridClass=${args.viewGridClass}
    .viewButtonClass=${args.viewButtonClass}
  >
    ${slot}
  </empty-tortilla-calendar>
`;

/**
 * Bare by design: the month caption, its previous and next buttons and the day grid as plain
 * buttons in rows; click a day to select it.
 */
export const Default: Story = {
  args: { focusedDate: '2026-04-15' },
  render: (args) => renderCalendar(args),
  play: inTestRunner(async ({ args, canvasElement }) => {
    await waitFor(() => {
      expect(canvasElement.querySelector('[data-part="grid"]')).toBeTruthy();
    });
    const dayBtn = canvasElement.querySelector<HTMLElement>(
      '[data-date="2026-04-15"] [data-part="day-button"]',
    );
    expect(dayBtn).toBeTruthy();
    await userEvent.click(dayBtn!);
    expect(args.onEmptyTortillaCalendarSelect).toHaveBeenCalledOnce();
  }),
};

export const WithSelected: Story = {
  name: 'With selected date',
  args: { focusedDate: '2026-04-15', value: '2026-04-10' },
  render: (args) => renderCalendar(args),
  play: inTestRunner(async ({ canvasElement }) => {
    await waitFor(() => {
      const selected = canvasElement.querySelector(
        '[data-date="2026-04-10"] [data-part="day-button"][data-state="selected"]',
      );
      expect(selected).toBeTruthy();
    });
  }),
};

export const WithMinMax: Story = {
  name: 'With min/max dates',
  args: { focusedDate: '2026-04-15', minDate: '2026-04-10', maxDate: '2026-04-25' },
  render: (args) => renderCalendar(args),
  play: inTestRunner(async ({ canvasElement }) => {
    await waitFor(() => {
      const disabledDays = canvasElement.querySelectorAll(
        '[data-part="day-button"][data-state="disabled"]',
      );
      expect(disabledDays.length).toBeGreaterThan(0);
    });
  }),
};

// ── Disabled ───────────────────────────────────────────────────────────────
// The whole grid off: navigation and every day button are natively disabled and no
// selection is emitted. Individually ruled-out dates (minDate/maxDate/disabledDates)
// keep their aria-disabled treatment instead, so they stay reachable in the grid.
// The same state arrives on its own when the calendar sits in a disabled
// <fieldset> — it is form-associated for exactly that.

export const Disabled: Story = {
  args: { disabled: true, focusedDate: '2026-04-15' },
  render: (args) => renderCalendar(args),
  play: inTestRunner(async ({ args, canvasElement }) => {
    const root = canvasElement.querySelector('[data-empty-tortilla-component-name="calendar"]')!;
    expect(root).toHaveAttribute('data-state', 'disabled');
    expect(canvasElement.querySelector('[data-part="next-button"]')).toBeDisabled();

    const days = Array.from(
      canvasElement.querySelectorAll('[data-part="day-button"]'),
    ) as HTMLButtonElement[];
    days.forEach((day) => expect(day).toBeDisabled());

    days[10].click();
    expect(args.onEmptyTortillaCalendarSelect).not.toHaveBeenCalled();
  }),
};

/** A chosen date (10 April) you can move to with the keyboard and read, but not change. */
export const Readonly: Story = {
  parameters: { stateMarks: true },
  args: { readonly: true, focusedDate: '2026-04-15', value: '2026-04-10' },
  render: (args) => renderCalendar(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const host = canvasElement.querySelector('empty-tortilla-calendar')!;
    // Read-only is not disabled: the value is locked, the control is not switched off.
    expect(host).toHaveAttribute('readonly');
    expect(
      canvasElement.querySelectorAll('input[disabled], select[disabled], button[disabled]'),
    ).toHaveLength(0);
  }),
};

export const FrenchLocale: Story = {
  name: 'Locale (fr)',
  args: { focusedDate: '2026-04-15', locale: 'fr', monthFormat: 'long' },
  render: (args) => renderCalendar(args),
  play: inTestRunner(async ({ canvasElement }) => {
    await waitFor(() => {
      const label = canvasElement.querySelector('[data-part="month-year"]');
      expect(label?.textContent?.toLowerCase()).toMatch(/avril/);
    });
  }),
};

export const MondayFirst: Story = {
  name: 'First day = Monday',
  args: { focusedDate: '2026-04-15', firstDayOfWeek: 1 },
  render: (args) => renderCalendar(args),
  play: inTestRunner(async ({ canvasElement }) => {
    await waitFor(() => {
      const firstHeader = canvasElement.querySelector('[data-part="weekday"]');
      expect(firstHeader?.textContent?.toLowerCase()).toMatch(/m/);
    });
  }),
};

/**
 * Click a day, or Tab into the grid, then: the arrow keys move by day and week, Home and End go
 * to the ends of the week, PageUp and PageDown move by month (with Shift, by year), and Enter or
 * Space picks the day.
 */
export const KeyboardNav: Story = {
  name: 'Keyboard navigation',
  args: { focusedDate: '2026-04-15' },
  render: (args) => renderCalendar(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const day = canvasElement.querySelector<HTMLElement>(
      '[data-date="2026-04-15"] [data-part="day-button"]',
    )!;
    day.focus();
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(() => {
      const nextFocused = canvasElement.querySelector(
        '[data-date="2026-04-16"] [data-part="day-button"]',
      );
      expect(document.activeElement).toBe(nextFocused);
    });
  }),
};

// ── Tailwind styled ────────────────────────────────────────────────────────

/** Chevrons for the month navigation, shared by the Tailwind and the CSS stories. */
const NAV_ICONS = html`
  <empty-tortilla-icon
    slot="previous-icon"
    icon="lucide:chevron-left"
    size="16"
  ></empty-tortilla-icon>
  <empty-tortilla-icon slot="next-icon" icon="lucide:chevron-right" size="16"></empty-tortilla-icon>
`;

// A card from the demo theme. The padding gives 4 px back under 360 px, so the seven 36 px
// days still fit a 320 px screen (WCAG 1.4.10). Today is a ring and a heavier weight rather
// than a colour of its own, so it composes with every other state.
export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    focusedDate: '2026-04-15',
    value: '2026-04-10',
    minDate: '2026-04-03',
    maxDate: '2026-05-20',
    outerClass:
      'w-fit max-w-full select-none rounded-lg border border-line bg-surface p-2 shadow-sm min-[360px]:p-3',
    headerClass: 'mb-2 flex items-center justify-between gap-2',
    previousButtonClass:
      'grid h-8 w-8 cursor-pointer place-items-center rounded-md text-fg-muted motion-safe:transition-colors enabled:hover:bg-muted enabled:hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50 rtl:-scale-x-100',
    nextButtonClass:
      'grid h-8 w-8 cursor-pointer place-items-center rounded-md text-fg-muted motion-safe:transition-colors enabled:hover:bg-muted enabled:hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50 rtl:-scale-x-100',
    monthYearClass: 'text-sm font-semibold tracking-tight text-fg',
    gridClass: 'w-full border-separate border-spacing-0.5',
    weekdayClass: 'pb-2 text-xs font-semibold uppercase tracking-widest text-fg-subtle',
    dayCellClass: 'p-0 text-center',
    dayButtonClass:
      'h-9 w-9 cursor-pointer rounded-md text-sm text-fg motion-safe:transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring data-[state=selected]:focus-visible:-outline-offset-4 data-[state=selected]:focus-visible:outline-on-accent data-[state=default]:hover:bg-muted data-[state=focused]:hover:bg-muted data-[today=true]:font-semibold data-[today=true]:ring-1 data-[today=true]:ring-inset data-[today=true]:ring-accent data-[state=selected]:bg-accent data-[state=selected]:font-medium data-[state=selected]:text-on-accent data-[state=selected]:hover:bg-accent-hover data-[outside-month=true]:text-fg-subtle data-[state=disabled]:cursor-not-allowed data-[state=disabled]:text-fg-disabled',
  },
  render: (args) => renderCalendar(args, NAV_ICONS),
  play: inTestRunner(async ({ canvasElement }) => {
    await waitFor(() => {
      expect(canvasElement.querySelector('[data-part="grid"]')).toBeTruthy();
    });
  }),
};

// ── Plain CSS styled ───────────────────────────────────────────────────────

/**
 * The calendar card of the CSS stories — the same design as the Tailwind ones, from the demo
 * theme's custom properties. Tailwind is off in these stories, so there is no preflight: every
 * reset the design relies on is written out, under the wrapper class.
 */
const CALENDAR_CSS = `
      .css-calendar-demo {
        display: inline-block;
        max-inline-size: 100%;
      }
      .css-calendar-demo *,
      .css-calendar-demo *::before,
      .css-calendar-demo *::after {
        box-sizing: border-box;
      }
      /* No preflight here: an icon's svg is a block, so it centres in its box. */
      .css-calendar-demo svg {
        display: block;
      }
      /* The calendar hides its header, its months and the grid it is not showing with the
         hidden attribute; no display rule below may bring them back. */
      .css-calendar-demo [hidden] {
        display: none !important;
      }
      .css-calendar-demo [data-empty-tortilla-component-name='calendar'] {
        width: fit-content;
        max-width: 100%;
        /* 4 px less than on a wider screen: seven 36 px days fit 320 px (WCAG 1.4.10). */
        padding: 8px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-sm);
        user-select: none;
      }
      @media (min-width: 360px) {
        .css-calendar-demo [data-empty-tortilla-component-name='calendar'] {
          padding: 12px;
        }
      }
      .css-calendar-demo [data-part='header'] {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        margin-bottom: 8px;
      }
      .css-calendar-demo [data-part='previous-button'],
      .css-calendar-demo [data-part='next-button'] {
        display: grid;
        place-items: center;
        width: 32px;
        height: 32px;
        margin: 0;
        padding: 0;
        border: none;
        border-radius: var(--demo-radius);
        background: transparent;
        color: var(--demo-fg-muted);
        font: inherit;
        font-size: 16px;
        line-height: 1;
        cursor: pointer;
      }
      .css-calendar-demo [data-part='previous-button']:enabled:hover,
      .css-calendar-demo [data-part='next-button']:enabled:hover {
        background: var(--demo-muted);
        color: var(--demo-fg);
      }
      .css-calendar-demo [data-part='previous-button']:disabled,
      .css-calendar-demo [data-part='next-button']:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
      /* The chevrons point the way the months run. */
      .css-calendar-demo [data-part='previous-button']:dir(rtl),
      .css-calendar-demo [data-part='next-button']:dir(rtl) {
        transform: scaleX(-1);
      }
      .css-calendar-demo [data-part='previous-button']:focus-visible,
      .css-calendar-demo [data-part='next-button']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .css-calendar-demo [data-part='month-year'] {
        font-size: 14px;
        line-height: 20px;
        font-weight: 600;
        letter-spacing: -0.025em;
        color: var(--demo-fg);
      }
      .css-calendar-demo [data-part='grid'] {
        width: 100%;
        border-collapse: separate;
        border-spacing: 2px;
      }
      .css-calendar-demo [data-part='weekday'] {
        padding: 0 0 8px;
        font-size: 12px;
        line-height: 16px;
        font-weight: 600;
        text-align: center;
        text-transform: uppercase;
        letter-spacing: 0.1em;
        color: var(--demo-fg-subtle);
      }
      .css-calendar-demo [data-part='day-cell'] {
        padding: 0;
        text-align: center;
      }
      .css-calendar-demo [data-part='day-button'] {
        width: 36px;
        height: 36px;
        margin: 0;
        padding: 0;
        border: none;
        border-radius: var(--demo-radius);
        background: transparent;
        color: var(--demo-fg);
        font: inherit;
        font-size: 14px;
        line-height: 20px;
        cursor: pointer;
      }
      /* Inside the day: the days sit 2px apart, so a ring outside one would cross its
         neighbours. On the selected day it is the light ring inside the fill. */
      .css-calendar-demo [data-part='day-button']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      .css-calendar-demo [data-part='day-button'][data-state='selected']:focus-visible {
        outline-color: var(--demo-on-accent);
        outline-offset: -4px;
      }
      .css-calendar-demo [data-part='day-button'][data-state='default']:hover,
      .css-calendar-demo [data-part='day-button'][data-state='focused']:hover {
        background: var(--demo-muted);
      }
      /* Today: a ring and a heavier weight, not a colour of its own, so it composes with
         every state below. */
      .css-calendar-demo [data-part='day-button'][data-today='true'] {
        font-weight: 600;
        box-shadow: inset 0 0 0 1px var(--demo-accent);
      }
      .css-calendar-demo [data-part='day-button'][data-outside-month='true'] {
        /* Enabled days keep 4.5:1; only disabled ones fade further. */
        color: var(--demo-fg-subtle);
      }
      .css-calendar-demo [data-part='day-button'][data-state='selected'] {
        background: var(--demo-accent);
        color: var(--demo-on-accent);
        font-weight: 500;
      }
      .css-calendar-demo [data-part='day-button'][data-state='selected']:hover {
        background: var(--demo-accent-hover);
      }
      .css-calendar-demo [data-part='day-button'][data-state='disabled'] {
        color: var(--demo-fg-disabled);
        cursor: not-allowed;
      }
      @media (prefers-reduced-motion: no-preference) {
        .css-calendar-demo [data-part='previous-button'],
        .css-calendar-demo [data-part='next-button'],
        .css-calendar-demo [data-part='day-button'] {
          transition:
            color 0.15s,
            background-color 0.15s;
        }
      }
`;

/**
 * A CSS story: the shared card, the rules of that story (written under its own scope class,
 * so the stories do not restyle one another on the docs page) and the calendar.
 */
const renderCssCalendar = (args: Record<string, any>, scope = '', css = '') => html`
  <style>
    ${CALENDAR_CSS}${css}
  </style>
  <div class="css-calendar-demo ${scope}">${renderCalendar(args, NAV_ICONS)}</div>
`;

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  args: {
    focusedDate: '2026-04-15',
    value: '2026-04-10',
    minDate: '2026-04-03',
    maxDate: '2026-05-20',
  },
  render: (args) => renderCssCalendar(args),
  play: inTestRunner(async ({ canvasElement }) => {
    await waitFor(() => {
      expect(canvasElement.querySelector('[data-part="grid"]')).toBeTruthy();
    });
  }),
};

// ── renderDay ──────────────────────────────────────────────────────────────
// Whatever goes under a day's number: a dot, a count, a badge. This is the prop on its own;
// a month of events to look at — and to click, move, or switch to a week or a day — is
// `empty-tortilla-scheduler`, which composes this calendar with `renderDay` for its month
// view (its *Read-only* stories are the wall-calendar display, `readonly` there).

const COUNTS: Record<string, number> = {
  '2026-04-02': 1,
  '2026-04-07': 2,
  '2026-04-15': 1,
  '2026-04-16': 1,
  '2026-04-23': 3,
};

/** A count badge under the days that have something on. */
const countBadge = (date: string) => {
  const count = COUNTS[date];
  if (!count) return '';
  const badge = document.createElement('span');
  badge.className = 'count';
  badge.textContent = String(count);
  return badge;
};

/**
 * What a screen reader says after a day's name (`dayDescription`): the badge is a bare number
 * for the eye, so the day says what it counts. Hidden, so it is not met a second time when
 * browsing past the badge.
 */
const countDescription = (date: string) => {
  const count = COUNTS[date];
  if (!count) return undefined;
  return count === 1 ? '1 booking' : `${count} bookings`;
};

export const RenderDay: Story = {
  name: 'Custom day content (renderDay)',
  args: { focusedDate: '2026-04-15', renderDay: countBadge, dayDescription: countDescription },
  render: (args) => html`
    <style>
      .rd-demo .count {
        display: inline-block;
        min-width: 1.25em;
        margin-top: 2px;
        border-radius: 999px;
        background: var(--demo-accent-soft);
        color: var(--demo-accent-fg);
        font-size: 11px;
        text-align: center;
      }
    </style>
    <div class="rd-demo">${renderCalendar(args)}</div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    await waitFor(() => {
      expect(canvasElement.querySelectorAll('[data-part="day-content"]').length).toBeGreaterThan(
        27,
      );
    });
    expect(canvasElement.querySelectorAll('.count')).toHaveLength(5);
    const button23 = canvasElement.querySelector<HTMLElement>(
      '[data-part="day-button"][aria-label*="23"]',
    )!;
    expect(button23.parentElement!.querySelector('.count')).toHaveTextContent('3');
    // The number is for the eye; the day says what it counts.
    expect(button23).toHaveAccessibleDescription('3 bookings');
  }),
};

// The styled pair: a bookings calendar, a count pill under each day that has something on.
// Every cell keeps a 16 px content row (a min-height, so it grows with text spacing) whether or
// not it has a pill, so the weeks stay level; the row takes the pill's font size and line
// height, because the calendar wraps the content in an inline span that would otherwise carry
// the cell's taller line. The pill is the accent tint, and it is a number,
// so nothing is told by colour alone.

/** `countBadge` with the given classes on the pill, for the Tailwind story. */
const countBadgeWith = (className: string) => (date: string) => {
  const badge = countBadge(date);
  if (badge) badge.className = className;
  return badge;
};

const dayContentPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  await waitFor(() => {
    expect(canvasElement.querySelectorAll('[data-part="day-content"]').length).toBeGreaterThan(27);
  });
  const cell = canvasElement.querySelector('[data-part="day-cell"][data-date="2026-04-23"]')!;
  expect(cell.querySelector('[data-part="day-content"]')).toHaveTextContent('3');
};

export const TailwindDayContent: Story = {
  name: 'Tailwind — Custom day content',
  parameters: { tailwind: true },
  args: {
    ...TailwindStyled.args,
    minDate: undefined,
    maxDate: undefined,
    renderDay: countBadgeWith(
      'inline-block min-w-4 rounded-full bg-accent-soft px-1 text-xs leading-4 font-medium text-accent-fg',
    ),
    dayCellClass: 'p-0 pb-1 text-center align-top',
    dayContentClass: 'flex min-h-4 justify-center text-xs leading-4',
  },
  render: TailwindStyled.render,
  play: inTestRunner(dayContentPlay),
};

const DAY_CONTENT_CSS = `
      .css-calendar-demo.css-calendar-day-content [data-part='day-cell'] {
        padding: 0 0 4px;
        vertical-align: top;
      }
      /* The pill's own font size and line height, so the inline wrapper the calendar puts
         around the content is no taller than the pill. */
      .css-calendar-demo.css-calendar-day-content [data-part='day-content'] {
        display: flex;
        justify-content: center;
        min-height: 16px;
        font-size: 12px;
        line-height: 16px;
      }
      .css-calendar-demo.css-calendar-day-content .count {
        display: inline-block;
        min-width: 16px;
        padding: 0 4px;
        border-radius: 9999px;
        background: var(--demo-accent-soft);
        color: var(--demo-accent-fg);
        font-size: 12px;
        line-height: 16px;
        font-weight: 500;
      }
`;

export const CSSDayContent: Story = {
  name: 'CSS — Custom day content',
  parameters: { tailwind: false },
  args: { ...CSSStyled.args, minDate: undefined, maxDate: undefined, renderDay: countBadge },
  render: (args) => renderCssCalendar(args, 'css-calendar-day-content', DAY_CONTENT_CSS),
  play: inTestRunner(dayContentPlay),
};

// ── Range ──────────────────────────────────────────────────────────────────

// The ends are `selected`, the inside `in-range`, `data-range` says which end.
const rangePlay = async ({
  args,
  canvasElement,
}: {
  args: Record<string, any>;
  canvasElement: HTMLElement;
}) => {
  const day = (iso: string) =>
    canvasElement.querySelector<HTMLElement>(`[data-date="${iso}"] [data-part="day-button"]`)!;
  expect(day('2026-04-08')).toHaveAttribute('data-range', 'start');
  expect(day('2026-04-10')).toHaveAttribute('data-state', 'in-range');
  await userEvent.click(day('2026-04-20'));
  await userEvent.click(day('2026-04-17'));
  // One Change, on the second day: the first is pending until the span is whole.
  await waitFor(() => expect(args.onEmptyTortillaCalendarChange).toHaveBeenCalledTimes(1));
  const last = (args.onEmptyTortillaCalendarChange as ReturnType<typeof fn>).mock.calls.at(-1)![0];
  expect(last.detail).toEqual(['2026-04-17', '2026-04-20']);
  await waitFor(() => expect(day('2026-04-18')).toHaveAttribute('data-state', 'in-range'));
};

/**
 * Two clicks pick a span: the first sets the start, the second the end. In between, the day under
 * the pointer (or the keyboard focus) previews the span. 8 to 12 April is chosen to begin with.
 */
export const Range: Story = {
  args: { range: true, value: ['2026-04-08', '2026-04-12'] },
  render: (args) => renderCalendar(args),
  play: inTestRunner(rangePlay),
};

const RANGE_ARGS = { range: true, value: ['2026-04-08', '2026-04-12'] };

/**
 * Two clicks pick a span: the first sets the start, the second the end. In between, the day under
 * the pointer (or the keyboard focus) previews the span. 8 to 12 April is chosen to begin with.
 */
export const TailwindRange: Story = {
  name: 'Tailwind — Range',
  parameters: { tailwind: true },
  args: {
    ...TailwindStyled.args,
    ...RANGE_ARGS,
    // Cells touch along a week so the span reads as one strip: the ends keep their outer
    // corners, the inside is the accent tint, and a preview (before the second click) is the
    // neutral hover fill. The preview rule stacks two variants so it outranks the tint.
    gridClass: 'w-full border-separate border-spacing-x-0 border-spacing-y-0.5',
    dayCellClass:
      'p-0 text-center data-[range=middle]:bg-accent-soft data-[range=start]:rounded-s-md data-[range=start]:bg-accent-soft data-[range=end]:rounded-e-md data-[range=end]:bg-accent-soft data-[preview=true]:data-[range]:bg-muted',
    dayButtonClass:
      (TailwindStyled.args!.dayButtonClass as string) +
      ' data-[state=in-range]:text-accent-fg data-[state=in-range]:hover:ring-1 data-[state=in-range]:hover:ring-inset data-[state=in-range]:hover:ring-accent',
  },
  render: TailwindStyled.render,
  play: inTestRunner(rangePlay),
};

/** Scoped under its own class (with the wrapper's, to outrank the shared card rules). */
const RANGE_CSS = `
      /* Range: cells touch along a week so the span reads as one strip. The ends keep their
         outer corners, the inside is the accent tint, and the preview before the second
         click is the neutral hover fill. */
      .css-calendar-demo.css-calendar-range [data-part='grid'] {
        border-spacing: 0 2px;
      }
      .css-calendar-demo.css-calendar-range [data-part='day-cell'][data-range] {
        background: var(--demo-accent-soft);
      }
      .css-calendar-demo.css-calendar-range [data-part='day-cell'][data-range='start'] {
        border-start-start-radius: var(--demo-radius);
        border-end-start-radius: var(--demo-radius);
      }
      .css-calendar-demo.css-calendar-range [data-part='day-cell'][data-range='end'] {
        border-start-end-radius: var(--demo-radius);
        border-end-end-radius: var(--demo-radius);
      }
      .css-calendar-demo.css-calendar-range [data-part='day-cell'][data-range][data-preview='true'] {
        background: var(--demo-muted);
      }
      .css-calendar-demo.css-calendar-range [data-part='day-button'][data-state='in-range'] {
        color: var(--demo-accent-fg);
      }
      .css-calendar-demo.css-calendar-range [data-part='day-button'][data-state='in-range']:hover {
        box-shadow: inset 0 0 0 1px var(--demo-accent);
      }
`;

/**
 * Two clicks pick a span: the first sets the start, the second the end. In between, the day under
 * the pointer (or the keyboard focus) previews the span. 8 to 12 April is chosen to begin with.
 */
export const CSSRange: Story = {
  name: 'CSS — Range',
  parameters: { tailwind: false },
  args: { ...RANGE_ARGS, minDate: '2026-04-03', maxDate: '2026-05-20' },
  render: (args) => renderCssCalendar(args, 'css-calendar-range', RANGE_CSS),
  play: inTestRunner(rangePlay),
};

// ── Month and year selector (`viewSelector`) ───────────────────────────────
// The month-year label is a button: months of the year, then a twelve-year page, so a far
// date is two picks away. Arrows rove the grid (three columns of months, four of years),
// Escape steps back a view.

const viewSelectorPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const label = canvasElement.querySelector<HTMLButtonElement>('[data-part="month-year"]')!;
  expect(label.tagName).toBe('BUTTON');
  await userEvent.click(label);
  await waitFor(() =>
    expect(canvasElement.querySelectorAll('[data-part="view-button"]').length).toBe(12),
  );
  await userEvent.click(label);
  await waitFor(() =>
    expect(canvasElement.querySelector('[data-part="view-grid"]')).toHaveAttribute(
      'data-view',
      'years',
    ),
  );
  // 2026 sits on the 2016–2027 page; the next page holds 2029.
  await userEvent.click(canvasElement.querySelector<HTMLElement>('[data-part="next-button"]')!);
  await userEvent.click(await canvas.findByRole('button', { name: '2029' }));
  await waitFor(() =>
    expect(canvasElement.querySelector('[data-part="view-grid"]')).toHaveAttribute(
      'data-view',
      'months',
    ),
  );
  await userEvent.click(await canvas.findByRole('button', { name: 'June' }));
  await waitFor(() => expect(label).toHaveTextContent('June 2029'));
};

export const ViewSelector: Story = {
  name: 'Month and year selector',
  args: { viewSelector: true, focusedDate: '2026-04-15', value: '2026-04-10' },
  render: (args) => renderCalendar(args),
  play: inTestRunner(viewSelectorPlay),
};

// The label is a ghost button; the month or year on view carries a ring until it is also the
// selected one, which is the accent fill.
const VIEW_TW = {
  monthYearClass:
    'h-8 cursor-pointer whitespace-nowrap rounded-md px-2 text-sm font-semibold tracking-tight text-fg motion-safe:transition-colors enabled:hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50',
  viewGridClass: 'grid grid-cols-3 gap-1 data-[view=years]:grid-cols-4',
  viewButtonClass:
    'h-9 cursor-pointer rounded-md px-2 text-sm text-fg motion-safe:transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-[state=default]:hover:bg-muted data-[state=default]:data-[current=true]:ring-1 data-[state=default]:data-[current=true]:ring-inset data-[state=default]:data-[current=true]:ring-line-strong data-[state=selected]:bg-accent data-[state=selected]:font-medium data-[state=selected]:text-on-accent data-[state=selected]:hover:bg-accent-hover data-[state=disabled]:cursor-not-allowed data-[state=disabled]:text-fg-disabled',
};

export const TailwindViewSelector: Story = {
  name: 'Tailwind — Month and year selector',
  parameters: { tailwind: true },
  args: {
    ...TailwindStyled.args,
    minDate: undefined,
    maxDate: undefined,
    viewSelector: true,
    ...VIEW_TW,
  },
  render: TailwindStyled.render,
  play: inTestRunner(viewSelectorPlay),
};

const VIEW_CSS = `
      /* The label is a ghost button here. */
      .css-calendar-demo.css-calendar-views button[data-part='month-year'] {
        margin: 0;
        height: 32px;
        padding: 0 8px;
        border: none;
        border-radius: var(--demo-radius);
        background: transparent;
        color: var(--demo-fg);
        font: inherit;
        font-size: 14px;
        line-height: 20px;
        font-weight: 600;
        letter-spacing: -0.025em;
        white-space: nowrap;
        cursor: pointer;
      }
      .css-calendar-demo.css-calendar-views button[data-part='month-year']:enabled:hover {
        background: var(--demo-muted);
      }
      .css-calendar-demo.css-calendar-views button[data-part='month-year']:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .css-calendar-demo.css-calendar-views button[data-part='month-year']:focus-visible,
      .css-calendar-demo.css-calendar-views [data-part='view-button']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .css-calendar-demo.css-calendar-views [data-part='view-grid'] {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 4px;
      }
      .css-calendar-demo.css-calendar-views [data-part='view-grid'][data-view='years'] {
        grid-template-columns: repeat(4, minmax(0, 1fr));
      }
      .css-calendar-demo.css-calendar-views [data-part='view-button'] {
        height: 36px;
        margin: 0;
        padding: 0 8px;
        border: none;
        border-radius: var(--demo-radius);
        background: transparent;
        color: var(--demo-fg);
        font: inherit;
        font-size: 14px;
        line-height: 20px;
        cursor: pointer;
      }
      .css-calendar-demo.css-calendar-views [data-part='view-button'][data-state='default']:hover {
        background: var(--demo-muted);
      }
      /* The month or year on view, until it is also the selected one. */
      .css-calendar-demo.css-calendar-views
        [data-part='view-button'][data-state='default'][data-current='true'] {
        box-shadow: inset 0 0 0 1px var(--demo-line-strong);
      }
      .css-calendar-demo.css-calendar-views [data-part='view-button'][data-state='selected'] {
        background: var(--demo-accent);
        color: var(--demo-on-accent);
        font-weight: 500;
      }
      .css-calendar-demo.css-calendar-views [data-part='view-button'][data-state='selected']:hover {
        background: var(--demo-accent-hover);
      }
      .css-calendar-demo.css-calendar-views [data-part='view-button'][data-state='disabled'] {
        color: var(--demo-fg-disabled);
        cursor: not-allowed;
      }
      @media (prefers-reduced-motion: no-preference) {
        .css-calendar-demo.css-calendar-views button[data-part='month-year'],
        .css-calendar-demo.css-calendar-views [data-part='view-button'] {
          transition:
            color 0.15s,
            background-color 0.15s;
        }
      }
`;

export const CSSViewSelector: Story = {
  name: 'CSS — Month and year selector',
  parameters: { tailwind: false },
  // The Styled story's min/max would disable 2029: cleared here.
  args: {
    ...CSSStyled.args,
    minDate: undefined,
    maxDate: undefined,
    viewSelector: true,
    focusedDate: '2026-04-15',
  },
  render: (args) => renderCssCalendar(args, 'css-calendar-views', VIEW_CSS),
  play: inTestRunner(viewSelectorPlay),
};

// ── Several months (`numberOfMonths`) ──────────────────────────────────────
// Two grids side by side, so a span can be drawn across the month boundary. The arrows walk
// from one grid into the next; prev/next page by two months; a day owned by the neighbouring
// grid is an empty cell, never a second button.

const twoMonthsPlay = async ({
  args,
  canvasElement,
}: {
  args: Record<string, any>;
  canvasElement: HTMLElement;
}) => {
  await waitFor(() => expect(canvasElement.querySelectorAll('[data-part="grid"]')).toHaveLength(2));
  const day = (iso: string) =>
    canvasElement.querySelector<HTMLElement>(`[data-date="${iso}"] [data-part="day-button"]`)!;
  await userEvent.click(day('2026-04-27'));
  await userEvent.click(day('2026-05-04'));
  await waitFor(() => expect(args.onEmptyTortillaCalendarChange).toHaveBeenCalledTimes(1));
  await waitFor(() => expect(day('2026-05-01')).toHaveAttribute('data-state', 'in-range'));
};

const TWO_MONTHS_ARGS = {
  numberOfMonths: 2,
  range: true,
  value: undefined,
  focusedDate: '2026-04-15',
};

export const TailwindTwoMonths: Story = {
  name: 'Tailwind — Two months',
  parameters: { tailwind: true },
  args: {
    ...TailwindRange.args,
    ...TWO_MONTHS_ARGS,
    minDate: undefined,
    maxDate: undefined,
    // The header names the span; each grid carries its own caption above its weekdays.
    monthYearClass: 'text-sm font-semibold tracking-tight text-fg',
    monthsClass: 'flex flex-wrap gap-6',
    monthCaptionClass:
      'mb-1 text-center text-xs font-semibold uppercase tracking-widest text-fg-subtle',
  },
  render: TailwindRange.render,
  play: inTestRunner(twoMonthsPlay),
};

const TWO_MONTHS_CSS = `
      /* The grids sit side by side and wrap under one another on a narrow screen. */
      .css-calendar-demo.css-calendar-months [data-part='months'] {
        display: flex;
        flex-wrap: wrap;
        gap: 24px;
      }
      .css-calendar-demo.css-calendar-months [data-part='month-caption'] {
        margin-bottom: 4px;
        text-align: center;
        font-size: 12px;
        line-height: 16px;
        font-weight: 600;
        letter-spacing: 0.1em;
        text-transform: uppercase;
        color: var(--demo-fg-subtle);
      }
`;

export const CSSTwoMonths: Story = {
  name: 'CSS — Two months',
  parameters: { tailwind: false },
  args: { ...TWO_MONTHS_ARGS },
  render: (args) =>
    renderCssCalendar(args, 'css-calendar-range css-calendar-months', RANGE_CSS + TWO_MONTHS_CSS),
  play: inTestRunner(twoMonthsPlay),
};

// ── Unavailable dates (`isDateUnavailable`) ─────────────────────────────────

const HOLIDAYS = ['2026-04-03', '2026-04-06'];
/** Weekends and two holidays: the shape of a booking calendar. */
const weekendsAndHolidays = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  const dow = new Date(y, m - 1, d).getDay();
  return dow === 0 || dow === 6 || HOLIDAYS.includes(iso);
};

const unavailablePlay = async ({
  args,
  canvasElement,
}: {
  args: Record<string, any>;
  canvasElement: HTMLElement;
}) => {
  const day = (iso: string) =>
    canvasElement.querySelector<HTMLElement>(`[data-date="${iso}"] [data-part="day-button"]`)!;
  await waitFor(() => expect(day('2026-04-11')).toHaveAttribute('aria-disabled', 'true'));
  expect(day('2026-04-06')).toHaveAttribute('aria-disabled', 'true');
  await userEvent.click(day('2026-04-11'));
  expect(args.onEmptyTortillaCalendarSelect).not.toHaveBeenCalled();
  await userEvent.click(day('2026-04-14'));
  await waitFor(() => expect(args.onEmptyTortillaCalendarSelect).toHaveBeenCalledTimes(1));
};

const UNAVAILABLE_ARGS = {
  isDateUnavailable: weekendsAndHolidays,
  focusedDate: '2026-04-15',
  value: undefined,
  minDate: undefined,
  maxDate: undefined,
};

/**
 * `isDateUnavailable` rules days out with a function, alongside `minDate`, `maxDate` and
 * `disabledDates`. Here: weekends and two public holidays, 3 and 6 April. Those days stay
 * reachable with the arrow keys (announced as unavailable) but cannot be picked.
 */
export const TailwindUnavailable: Story = {
  name: 'Tailwind — Unavailable dates',
  parameters: { tailwind: true },
  args: {
    ...TailwindStyled.args,
    ...UNAVAILABLE_ARGS,
    // Struck through as well as faded: a day ruled out is not told by colour alone.
    dayButtonClass:
      (TailwindStyled.args!.dayButtonClass as string) + ' data-[state=disabled]:line-through',
  },
  render: TailwindStyled.render,
  play: inTestRunner(unavailablePlay),
};

const UNAVAILABLE_CSS = `
      /* Struck through as well as faded: a day ruled out is not told by colour alone. */
      .css-calendar-demo.css-calendar-unavailable [data-part='day-button'][data-state='disabled'] {
        text-decoration: line-through;
      }
`;

/**
 * `isDateUnavailable` rules days out with a function, alongside `minDate`, `maxDate` and
 * `disabledDates`. Here: weekends and two public holidays, 3 and 6 April. Those days stay
 * reachable with the arrow keys (announced as unavailable) but cannot be picked.
 */
export const CSSUnavailable: Story = {
  name: 'CSS — Unavailable dates',
  parameters: { tailwind: false },
  args: { ...UNAVAILABLE_ARGS },
  render: (args) => renderCssCalendar(args, 'css-calendar-unavailable', UNAVAILABLE_CSS),
  play: inTestRunner(unavailablePlay),
};
