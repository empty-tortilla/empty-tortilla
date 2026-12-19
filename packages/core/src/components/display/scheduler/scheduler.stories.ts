import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { ref } from 'lit/directives/ref.js';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';
import type { SchedulerEvent } from './scheduler-utils';

const meta: Meta = {
  title: 'Display/Scheduler',
  component: 'empty-tortilla-scheduler',
  tags: ['autodocs'],
  args: {
    live: 'polite',
    titleLive: 'polite',
    allDayEventLabel: '{title}, all day, {start}',
    multiDayEventLabel: '{title}, all day, {start} to {end}',
    allDayLabel: 'All day',
    dayLabel: 'Day',
    disabled: false,
    endHour: 24,
    eventLabel: '{title}, {start} to {end}',
    firstDayOfWeek: 0,
    label: 'Calendar',
    locale: 'en',
    monthLabel: 'Month',
    movable: false,
    movedLabel: '{title} moved to {start}',
    grabbedLabel:
      '{title} picked up, {start}. Use the arrow keys to move it, Enter to drop it, Escape to cancel.',
    cancelledLabel: 'Move cancelled, {title} back at {start}',
    moveHint: 'Press Space to move',
    dayEventsLabel: { one: '{count} event', other: '{count} events' },
    dayEventsHint: { one: 'Press Enter to go to it', other: 'Press Enter to go to them' },
    eventPositionLabel: '{position} of {count}',
    nextLabel: 'Next',
    previousLabel: 'Previous',
    readonly: false,
    slotMinutes: 30,
    startHour: 0,
    todayLabel: 'Today',
    toolbarLabel: 'Calendar controls',
    weekLabel: 'Week',
    onEmptyTortillaSchedulerEventClick: fn(),
    onEmptyTortillaSchedulerEventMove: fn(),
    onEmptyTortillaSchedulerDateSelect: fn(),
    onEmptyTortillaSchedulerChange: fn(),
  },
  argTypes: {
    live: { control: 'select', options: ['polite', 'assertive', 'off'] },
    titleLive: { control: 'select', options: ['polite', 'assertive', 'off'] },
    events: { control: 'object' },
    view: { control: 'inline-radio', options: ['day', 'week', 'month'] },
    defaultView: { control: 'inline-radio', options: ['day', 'week', 'month'] },
    date: { control: 'text' },
    defaultDate: { control: 'text' },
    locale: { control: 'text' },
    firstDayOfWeek: { control: { type: 'number', min: 0, max: 6 } },
    startHour: { control: { type: 'number', min: 0, max: 23 } },
    endHour: { control: { type: 'number', min: 1, max: 24 } },
    slotMinutes: { control: 'number' },
    movable: { control: 'boolean' },
    readonly: { control: 'boolean' },
    disabled: { control: 'boolean' },
    label: { control: 'text' },
    toolbarLabel: { control: 'text' },
    previousLabel: { control: 'text' },
    todayLabel: { control: 'text' },
    nextLabel: { control: 'text' },
    dayLabel: { control: 'text' },
    weekLabel: { control: 'text' },
    monthLabel: { control: 'text' },
    allDayLabel: { control: 'text' },
    eventLabel: { control: 'text' },
    allDayEventLabel: { control: 'text' },
    multiDayEventLabel: { control: 'text' },
    movedLabel: { control: 'text' },
    grabbedLabel: { control: 'text' },
    cancelledLabel: { control: 'text' },
    moveHint: { control: 'text' },
    dayEventsLabel: { control: 'object' },
    dayEventsHint: { control: 'object' },
    eventPositionLabel: { control: 'text' },
    outerClass: { control: 'text' },
    titlebarClass: { control: 'text' },
    titleClass: { control: 'text' },
    toolbarClass: { control: 'text' },
    navClass: { control: 'text' },
    navButtonClass: { control: 'text' },
    viewsClass: { control: 'text' },
    viewButtonClass: { control: 'text' },
    monthClass: { control: 'text' },
    calendarClass: { control: 'text' },
    monthGridClass: { control: 'text' },
    monthWeekdayClass: { control: 'text' },
    monthDayCellClass: { control: 'text' },
    monthDayButtonClass: { control: 'text' },
    monthDayContentClass: { control: 'text' },
    timeGridClass: { control: 'text' },
    dayHeaderClass: { control: 'text' },
    allDayLabelClass: { control: 'text' },
    allDayCellClass: { control: 'text' },
    timeLabelClass: { control: 'text' },
    slotClass: { control: 'text' },
    eventClass: { control: 'text' },
  },
};
export default meta;
type Story = StoryObj;

const EVENTS = [
  { id: 'standup', title: 'Stand-up', start: '2026-04-13T09:30', end: '2026-04-13T09:45' },
  { id: 'design', title: 'Design review', start: '2026-04-15T09:00', end: '2026-04-15T10:30' },
  { id: 'lunch', title: 'Team lunch', start: '2026-04-15T12:00', end: '2026-04-15T13:00' },
  { id: 'offsite', title: 'Offsite', start: '2026-04-14', end: '2026-04-16' },
  { id: 'release', title: 'Release 2.0', start: '2026-04-16T15:00', end: '2026-04-16T16:00' },
  {
    id: 'payroll',
    title: 'Payroll',
    start: '2026-04-17T14:00',
    end: '2026-04-17T15:00',
    readonly: true,
  },
  { id: 'board', title: 'Board meeting', start: '2026-04-23T10:00', end: '2026-04-23T12:00' },
  { id: 'retro', title: 'Retro', start: '2026-04-24T16:00', end: '2026-04-24T17:00' },
];

/** The scheduler emits; the page owns the array. This is the whole of a consumer's move handler. */
const applyMove = (e: CustomEvent) => {
  const el = e.currentTarget as HTMLElement & { events: typeof EVENTS };
  const { event, start, end, allDay } = e.detail;
  el.events = el.events.map((ev) =>
    ev.id === event.id ? { ...ev, start, end, ...(allDay === undefined ? {} : { allDay }) } : ev,
  );
};

/** Every prop bound through args so any story's Controls panel works. */
const render = (args: Record<string, any>) => html`
  <empty-tortilla-scheduler
    .live=${args.live ?? 'polite'}
    .titleLive=${args.titleLive ?? 'polite'}
    .events=${args.events ?? EVENTS}
    .view=${args.view ?? 'month'}
    .defaultView=${args.defaultView}
    .date=${args.date ?? '2026-04-15'}
    .defaultDate=${args.defaultDate}
    .locale=${args.locale ?? 'en'}
    .firstDayOfWeek=${args.firstDayOfWeek ?? 0}
    .startHour=${args.startHour ?? 0}
    .endHour=${args.endHour ?? 24}
    .slotMinutes=${args.slotMinutes ?? 30}
    .movable=${Boolean(args.movable)}
    ?readonly=${Boolean(args.readonly)}
    ?disabled=${Boolean(args.disabled)}
    .label=${args.label ?? 'Calendar'}
    .toolbarLabel=${args.toolbarLabel ?? 'Calendar controls'}
    .previousLabel=${args.previousLabel ?? 'Previous'}
    .todayLabel=${args.todayLabel ?? 'Today'}
    .nextLabel=${args.nextLabel ?? 'Next'}
    .dayLabel=${args.dayLabel ?? 'Day'}
    .weekLabel=${args.weekLabel ?? 'Week'}
    .monthLabel=${args.monthLabel ?? 'Month'}
    .allDayLabel=${args.allDayLabel ?? 'All day'}
    .eventLabel=${args.eventLabel ?? '{title}, {start} to {end}'}
    .allDayEventLabel=${args.allDayEventLabel ?? '{title}, all day, {start}'}
    .multiDayEventLabel=${args.multiDayEventLabel ?? '{title}, all day, {start} to {end}'}
    .movedLabel=${args.movedLabel ?? '{title} moved to {start}'}
    .grabbedLabel=${args.grabbedLabel}
    .cancelledLabel=${args.cancelledLabel}
    .moveHint=${args.moveHint}
    .dayEventsLabel=${args.dayEventsLabel ?? { one: '{count} event', other: '{count} events' }}
    .dayEventsHint=${args.dayEventsHint ?? {
      one: 'Press Enter to go to it',
      other: 'Press Enter to go to them',
    }}
    .eventPositionLabel=${args.eventPositionLabel ?? '{position} of {count}'}
    .outerClass=${args.outerClass}
    .titlebarClass=${args.titlebarClass}
    .titleClass=${args.titleClass}
    .toolbarClass=${args.toolbarClass}
    .navClass=${args.navClass}
    .navButtonClass=${args.navButtonClass}
    .viewsClass=${args.viewsClass}
    .viewButtonClass=${args.viewButtonClass}
    .monthClass=${args.monthClass}
    .calendarClass=${args.calendarClass}
    .monthGridClass=${args.monthGridClass}
    .monthWeekdayClass=${args.monthWeekdayClass}
    .monthDayCellClass=${args.monthDayCellClass}
    .monthDayButtonClass=${args.monthDayButtonClass}
    .monthDayContentClass=${args.monthDayContentClass}
    .timeGridClass=${args.timeGridClass}
    .dayHeaderClass=${args.dayHeaderClass}
    .allDayLabelClass=${args.allDayLabelClass}
    .allDayCellClass=${args.allDayCellClass}
    .timeLabelClass=${args.timeLabelClass}
    .slotClass=${args.slotClass}
    .eventClass=${args.eventClass}
    @emptyTortillaSchedulerEventClick=${args.onEmptyTortillaSchedulerEventClick}
    @emptyTortillaSchedulerEventMove=${(e: CustomEvent) => {
      applyMove(e);
      args.onEmptyTortillaSchedulerEventMove(e);
    }}
    @emptyTortillaSchedulerDateSelect=${args.onEmptyTortillaSchedulerDateSelect}
    @emptyTortillaSchedulerChange=${args.onEmptyTortillaSchedulerChange}
  ></empty-tortilla-scheduler>
`;

// ── Unstyled ───────────────────────────────────────────────────────────────
// The month view is the calendar with events under the days; the week and day views are one
// CSS grid with no heights of their own. Only the grid placement is the component's.

/**
 * Bare by design: the toolbar, the month grid and the events with no styles, laid out as the
 * browser lays them out by default. From the keyboard the days are one Tab stop: the arrows
 * cross them, Enter (or F2) on a day with events goes to its events, the arrows go from one to
 * the next, and Escape comes back to the day.
 */
export const Default: Story = {
  args: { events: EVENTS },
  render: (args) => render(args),
  play: inTestRunner(async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('region', { name: 'Calendar' })).toBeInTheDocument();
    expect(canvasElement.querySelector('[data-part="title"]')).toHaveTextContent('April 2026');
    // The day says it holds events and how to reach them; Enter goes in, Escape comes back.
    const day = canvasElement.querySelector<HTMLElement>(
      '[data-part="day-cell"][data-date="2026-04-15"] [data-part="day-button"]',
    )!;
    expect(day).toHaveAccessibleDescription('3 events. Press Enter to go to them');
    day.focus();
    await userEvent.keyboard('{Enter}');
    const offsite = canvasElement.querySelector<HTMLElement>(
      '[data-event-id="offsite"][data-date="2026-04-15"]',
    )!;
    await waitFor(() => expect(offsite).toHaveFocus());
    expect(offsite).toHaveAccessibleDescription('1 of 3');
    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() =>
      expect(canvas.getByRole('button', { name: /^Design review/ })).toHaveFocus(),
    );
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(day).toHaveFocus());
    expect(args.onEmptyTortillaSchedulerDateSelect).not.toHaveBeenCalled();
    await userEvent.click(canvas.getByRole('button', { name: /^Design review/ }));
    expect(args.onEmptyTortillaSchedulerEventClick).toHaveBeenCalledTimes(1);
    expect(args.onEmptyTortillaSchedulerEventClick.mock.calls[0][0].detail.event.id).toBe('design');
    await userEvent.click(canvas.getByRole('button', { name: 'Next' }));
    await waitFor(() =>
      expect(canvasElement.querySelector('[data-part="title"]')).toHaveTextContent('May 2026'),
    );
    expect(args.onEmptyTortillaSchedulerChange).toHaveBeenCalledTimes(1);
  }),
};

export const Week: Story = {
  args: { events: EVENTS, view: 'week', startHour: 8, endHour: 18 },
  render: (args) => html`
    <style>
      .sch-min [data-part='slot'] {
        min-height: 16px;
      }
    </style>
    <div class="sch-min">${render(args)}</div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    expect(canvasElement.querySelectorAll('[data-part="day-header"]')).toHaveLength(7);
    expect(canvasElement.querySelectorAll('[data-part="time-label"]')).toHaveLength(10);
    const design = canvasElement.querySelector<HTMLElement>('[data-event-id="design"]')!;
    expect(design.style.gridRow).toBe('5 / 8');
  }),
};

export const Day: Story = {
  args: { events: EVENTS, view: 'day', startHour: 8, endHour: 18 },
  render: (args) => html`
    <style>
      .sch-min [data-part='slot'] {
        min-height: 16px;
      }
    </style>
    <div class="sch-min">${render(args)}</div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    expect(canvasElement.querySelectorAll('[data-part="day-header"]')).toHaveLength(1);
    expect(canvasElement.querySelector('[data-part="title"]')).toHaveTextContent(
      'Wednesday, April 15, 2026',
    );
  }),
};

/**
 * `movable`: drag an event onto another cell or slot, or focus it, press Space to pick it up
 * and use the arrows (Enter drops it, Escape puts it back) — Left/Right a day, Up/Down a week here (a slot in the week and day views). In the week and
 * day views an event also crosses between the all-day row and the grid: drop a timed event
 * on an all-day cell (or press Up from the top row) and it becomes all-day; drop an all-day
 * one on a slot (or press Down from the all-day row) and it becomes timed. The story's move
 * handler updates `events`, `allDay` included; the component only asked.
 */
export const Movable: Story = {
  args: { events: EVENTS, movable: true },
  render: (args) => render(args),
  play: inTestRunner(async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const design = canvas.getByRole('button', { name: /^Design review/ });
    design.focus();
    // An arrow alone moves nothing — it goes to the day's next event; Space picks one up first.
    await userEvent.keyboard('{ArrowRight}');
    expect(args.onEmptyTortillaSchedulerEventMove).not.toHaveBeenCalled();
    await waitFor(() => expect(canvas.getByRole('button', { name: /^Team lunch/ })).toHaveFocus());
    await userEvent.keyboard('{ArrowLeft}');
    await waitFor(() => expect(design).toHaveFocus());
    // Where it sits in its day (after the all-day Offsite), then how to move it.
    expect(design).toHaveAccessibleDescription('2 of 3. Press Space to move');
    await userEvent.keyboard('[Space]');
    // The grab state renders on the next frame.
    await waitFor(() => expect(design).toHaveAttribute('data-state', 'dragging'));
    expect(args.onEmptyTortillaSchedulerEventClick).not.toHaveBeenCalled();
    // Picked up: the status gave the keys; the hint to pick it up is gone.
    expect(design).toHaveAccessibleDescription('');
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(() => expect(args.onEmptyTortillaSchedulerEventMove).toHaveBeenCalledTimes(1));
    expect(args.onEmptyTortillaSchedulerEventMove.mock.calls[0][0].detail.start).toBe(
      '2026-04-16T09:00',
    );
    await waitFor(() =>
      expect(
        canvasElement.querySelector('[data-date="2026-04-16"] [data-event-id="design"]'),
      ).toBeInTheDocument(),
    );
    await waitFor(() =>
      expect(canvas.getByRole('button', { name: /^Design review/ })).toHaveFocus(),
    );
    // Focus moved to the button in the new cell: the move is its description, read with its
    // name, since a live message queued before a focus change is dropped by readers.
    expect(canvas.getByRole('button', { name: /^Design review/ })).toHaveAccessibleDescription(
      'Design review moved to Apr 16, 9:00 AM',
    );
    expect(canvasElement.querySelector('[data-part="status"]')).not.toHaveTextContent('moved');
    // Enter drops it where it is.
    await userEvent.keyboard('{Enter}');
    await waitFor(() =>
      expect(canvas.getByRole('button', { name: /^Design review/ })).toHaveAttribute(
        'data-state',
        'default',
      ),
    );
    expect(canvas.getByRole('button', { name: /^Design review/ })).toHaveAccessibleDescription(
      '2 of 3. Press Space to move',
    );
    // Readonly events stay put.
    canvas.getByRole('button', { name: /^Payroll/ }).focus();
    await userEvent.keyboard('[Space]{ArrowRight}');
    expect(args.onEmptyTortillaSchedulerEventMove).toHaveBeenCalledTimes(1);
  }),
};

export const French: Story = {
  name: 'Locale (fr, Monday first)',
  args: {
    events: EVENTS,
    view: 'week',
    locale: 'fr',
    firstDayOfWeek: 1,
    startHour: 8,
    endHour: 18,
    previousLabel: 'Précédent',
    todayLabel: "Aujourd'hui",
    nextLabel: 'Suivant',
    dayLabel: 'Jour',
    weekLabel: 'Semaine',
    monthLabel: 'Mois',
    allDayLabel: 'Journée',
    dayEventsLabel: { one: '{count} événement', other: '{count} événements' },
    dayEventsHint: 'Entrée pour y aller',
    eventPositionLabel: '{position} sur {count}',
  },
  render: (args) => render(args),
  play: inTestRunner(async ({ canvasElement }) => {
    expect(canvasElement.querySelector('[data-part="day-header"]')).toHaveTextContent('lun. 13');
    expect(canvasElement.querySelector('[data-part="all-day-label"]')).toHaveTextContent('Journée');
  }),
};

export const Disabled: Story = {
  args: { events: EVENTS, disabled: true, movable: true },
  render: (args) => render(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('button', { name: 'Next' })).toBeDisabled();
    expect(canvas.getByRole('button', { name: /^Design review/ })).toBeDisabled();
  }),
};

/**
 * `readonly`: the wall calendar. Events are still clickable and the views still switch, but
 * nothing moves (whatever `movable` says) and a day click selects nothing.
 */
export const ReadOnly: Story = {
  name: 'Read-only',
  args: { events: EVENTS, readonly: true, movable: true },
  render: (args) => render(args),
  play: inTestRunner(async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    expect(canvasElement.querySelector('empty-tortilla-scheduler')).toHaveAttribute('readonly');
    const design = canvas.getByRole('button', { name: /^Design review/ });
    expect(design).toHaveAttribute('data-state', 'readonly');
    await userEvent.click(design);
    expect(args.onEmptyTortillaSchedulerEventClick).toHaveBeenCalledTimes(1);
    design.focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(args.onEmptyTortillaSchedulerEventMove).not.toHaveBeenCalled();
    await userEvent.click(
      canvasElement.querySelector('[data-part="day-button"][aria-label*="23"]')!,
    );
    expect(args.onEmptyTortillaSchedulerDateSelect).not.toHaveBeenCalled();
    await userEvent.click(canvas.getByRole('button', { name: 'Week' }));
    await waitFor(() =>
      expect(canvasElement.querySelector('[data-part="time-grid"]')).toBeTruthy(),
    );
  }),
};

// ── Styled: Tailwind / CSS pair ────────────────────────────────────────────
// The same design twice, on the demo theme: a card, a title with a segmented view switch, the
// month as a grid of tall cells with event chips, the week as hour rows with tinted blocks.
// Start in the week view; the switch shows the month. The same classes and rules dress the
// read-only month pair below — one design, two schedules.
//
// An event is a tinted chip with a bar on its leading edge: the accent by default, the amber
// status colour for `ev-alt`, and the event's own `color` when it has one — there the bar is
// the colour as saved, the fill a light mix of it into the surface, and the text the theme's
// own, so any colour a person picks stays readable in both themes.

/** The styled fixture: two alternate-coloured events, and one that crosses midnight. */
const STYLED_EVENTS = [
  ...EVENTS.map((ev) =>
    ev.id === 'offsite' || ev.id === 'payroll' ? { ...ev, class: 'ev-alt' } : ev,
  ),
  { id: 'deploy', title: 'Deploy window', start: '2026-04-15T22:00', end: '2026-04-16T02:00' },
];

/** The Tailwind design, shared by the styled pair and the read-only month pair. */
const TAILWIND_CLASSES = {
  outerClass:
    'w-full max-w-[56rem] overflow-x-auto rounded-lg border border-line bg-surface p-4 font-sans text-sm text-fg shadow-sm',
  titlebarClass: 'mb-4 flex flex-wrap items-center justify-between gap-3',
  titleClass: 'text-lg font-semibold text-fg',
  toolbarClass: 'flex flex-wrap items-center gap-3',
  navClass: 'flex items-center gap-1',
  navButtonClass:
    'inline-flex h-8 cursor-pointer items-center rounded-md border border-line-strong bg-surface px-2.5 text-sm font-medium text-fg hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50',
  viewsClass: 'flex gap-0.5 rounded-md bg-muted p-0.5',
  viewButtonClass:
    'cursor-pointer rounded-sm px-2.5 py-1 text-sm font-medium text-fg-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50 aria-pressed:bg-surface aria-pressed:text-fg aria-pressed:shadow-sm',
  monthGridClass: 'w-full table-fixed border-collapse',
  monthWeekdayClass: 'pb-2 text-start text-xs font-semibold uppercase tracking-wide text-fg-subtle',
  monthDayCellClass:
    'h-24 border border-line p-1 align-top data-[drop-target=true]:bg-accent-soft data-[drop-target=true]:outline-2 data-[drop-target=true]:-outline-offset-2 data-[drop-target=true]:outline-accent data-[drop-target=true]:outline-dashed [&[data-outside-month=true]:not([data-drop-target=true])]:bg-subtle',
  // Today is the filled disc; the date the view is on is the neutral one. Each also changes
  // the weight, and neither borrows the focus ring's look.
  monthDayButtonClass:
    'grid h-7 w-7 cursor-pointer place-items-center rounded-full text-sm hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50 data-[state=selected]:font-semibold data-[today=true]:bg-accent data-[today=true]:font-semibold data-[today=true]:text-on-accent data-[today=true]:hover:bg-accent-hover [[readonly]_&]:cursor-default [&[data-outside-month=true]:not([data-today=true])]:text-fg-subtle [&[data-state=selected]:not([data-today=true])]:bg-emphasis',
  monthDayContentClass: 'mt-1 flex flex-col gap-0.5',
  // The empty corner above the time column sticks with the column headers and covers the
  // labels scrolling under it.
  timeGridClass:
    'max-h-[34rem] overflow-y-auto rounded-lg border border-line [&>[data-part=corner]]:sticky [&>[data-part=corner]]:top-0 [&>[data-part=corner]]:z-10 [&>[data-part=corner]]:border-b [&>[data-part=corner]]:border-line [&>[data-part=corner]]:bg-surface',
  // Inside the scrolling grid the focus outline is drawn inwards, where nothing clips it.
  dayHeaderClass:
    'sticky top-0 z-10 cursor-pointer border-s border-b border-line bg-surface py-2 text-center text-xs font-semibold tracking-wide text-fg-subtle uppercase hover:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50 data-[today=true]:text-accent-fg data-[today=true]:underline data-[today=true]:decoration-2 data-[today=true]:underline-offset-4 [[readonly]_&]:cursor-default',
  allDayLabelClass: 'border-b border-line px-2 py-1 text-end text-[11px] leading-4 text-fg-subtle',
  allDayCellClass:
    'flex min-h-8 flex-col gap-0.5 border-s border-b border-line p-1 data-[drop-target=true]:bg-accent-soft data-[drop-target=true]:outline-2 data-[drop-target=true]:-outline-offset-2 data-[drop-target=true]:outline-accent data-[drop-target=true]:outline-dashed',
  timeLabelClass: '-translate-y-1.5 pe-2 text-end text-[11px] leading-none text-fg-subtle',
  slotClass:
    'min-h-6 border-s border-line data-[drop-target=true]:bg-accent-soft data-[drop-target=true]:outline-2 data-[drop-target=true]:-outline-offset-2 data-[drop-target=true]:outline-accent data-[drop-target=true]:outline-dashed data-[hour-start=true]:border-t',
  eventClass:
    'm-px flex min-h-6 min-w-0 cursor-pointer flex-col items-start overflow-hidden [[data-part=day-content]>&]:justify-center [[data-part=all-day-cell]>&]:justify-center rounded-md border-s-[3px] border-accent bg-accent-soft px-1.5 py-0.5 text-start text-xs text-accent-fg hover:shadow-md focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50 data-[color]:border-[color:var(--empty-tortilla-event-color)] data-[color]:bg-[color-mix(in_srgb,var(--empty-tortilla-event-color)_18%,var(--demo-surface))] data-[color]:text-fg data-[continued=true]:rounded-t-none data-[continues=true]:rounded-b-none data-[state=dragging]:opacity-50 data-[state=readonly]:cursor-default [&_[data-part=event-subtitle]]:max-w-full [&_[data-part=event-subtitle]]:truncate [&_[data-part=event-subtitle]]:text-[10px] [&_[data-part=event-subtitle]]:leading-[14px] [&_[data-part=event-time]]:text-[10px] [&_[data-part=event-time]]:leading-[14px] [&_[data-part=event-title]]:max-w-full [&_[data-part=event-title]]:truncate [&_[data-part=event-title]]:font-medium [&.ev-alt]:border-warning [&.ev-alt]:bg-warning-soft [&.ev-alt]:text-warning-fg',
};

/**
 * The styled grids span the whole day and scroll; this parks the scroll at 8 AM once the grid
 * exists, the way a consumer would on load. The scheduler's own layout is untouched.
 */
const scrollToMorning = (scope: HTMLElement): boolean => {
  const grid = scope.querySelector<HTMLElement>('[data-part="time-grid"]');
  const eight = grid?.querySelector<HTMLElement>('[data-part="slot"][data-time="08:00"]');
  if (!grid || !eight) return false;
  // The column headers stick to the top of the grid: stop below them, with room for the
  // 8 AM label, which sits on its hour line.
  const header = grid.querySelector<HTMLElement>('[data-part="day-header"]');
  grid.scrollTop = eight.offsetTop - grid.offsetTop - (header?.offsetHeight ?? 0) - 8;
  return true;
};
/**
 * On the wrapper: scrolls once the grid exists (the scheduler renders after the wrapper is
 * committed, so this polls briefly rather than assuming a ready hook), and again after a view
 * change.
 */
const morning = () =>
  ref((el) => {
    const scope = el as HTMLElement | undefined;
    if (!scope) return;
    let tries = 0;
    const attempt = () => {
      if (scrollToMorning(scope) || ++tries > 40) return;
      setTimeout(attempt, 50);
    };
    attempt();
  });
const morningOnChange = (e: Event) => scrollToMorning(e.currentTarget as HTMLElement);

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    view: 'week',
    startHour: 0,
    endHour: 24,
    movable: true,
    events: STYLED_EVENTS,
    ...TAILWIND_CLASSES,
  },
  render: (args) =>
    html`<div ${morning()} @emptyTortillaSchedulerChange=${morningOnChange}>${render(args)}</div>`,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvasElement.querySelector('[data-part="time-grid"]')!.className).toContain(
      'rounded-lg',
    );
    await userEvent.click(canvas.getByRole('button', { name: 'Month' }));
    await waitFor(() =>
      expect(canvasElement.querySelector('[data-part="day-cell"]')!.className).toContain('h-24'),
    );
  }),
};

/** The CSS design, shared the same way. */
const SCHEDULER_CSS = html`
  <style>
    .sch-demo,
    .sch-demo * {
      box-sizing: border-box;
    }
    .sch-demo {
      width: 100%;
      max-width: 896px;
      overflow-x: auto;
      padding: 16px;
      border: 1px solid var(--demo-line);
      border-radius: var(--demo-radius-lg);
      background: var(--demo-surface);
      box-shadow: var(--demo-shadow-sm);
      color: var(--demo-fg);
      font-family: ui-sans-serif, system-ui, sans-serif;
      font-size: 14px;
      line-height: 20px;
    }
    .sch-demo [data-part='titlebar'] {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      margin-bottom: 16px;
    }
    .sch-demo [data-part='title'] {
      font-size: 18px;
      font-weight: 600;
      line-height: 28px;
    }
    .sch-demo [role='toolbar'] {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 12px;
    }
    .sch-demo [data-part='nav'] {
      display: flex;
      align-items: center;
      gap: 4px;
    }
    .sch-demo [data-part='nav'] button {
      display: inline-flex;
      align-items: center;
      height: 32px;
      padding: 0 10px;
      border: 1px solid var(--demo-line-strong);
      border-radius: var(--demo-radius);
      background: var(--demo-surface);
      color: var(--demo-fg);
      font: inherit;
      font-weight: 500;
      cursor: pointer;
    }
    .sch-demo [data-part='nav'] button:hover {
      background: var(--demo-muted);
    }
    /* The view switch: a pill on a track. */
    .sch-demo [data-part='views'] {
      display: flex;
      gap: 2px;
      padding: 2px;
      border-radius: var(--demo-radius);
      background: var(--demo-muted);
    }
    .sch-demo [data-part='view-button'] {
      padding: 4px 10px;
      border: 0;
      border-radius: var(--demo-radius-sm);
      background: transparent;
      color: var(--demo-fg-muted);
      font: inherit;
      font-weight: 500;
      cursor: pointer;
    }
    .sch-demo [data-part='view-button']:hover {
      color: var(--demo-fg);
    }
    .sch-demo [data-part='view-button'][aria-pressed='true'] {
      background: var(--demo-surface);
      box-shadow: var(--demo-shadow-sm);
      color: var(--demo-fg);
    }
    .sch-demo button:focus-visible {
      outline: 2px solid var(--demo-ring);
      outline-offset: 2px;
    }
    /* Month: the composed calendar. */
    .sch-demo [data-part='grid'] {
      width: 100%;
      table-layout: fixed;
      border-collapse: collapse;
    }
    .sch-demo [data-part='weekday'] {
      padding: 0 0 8px;
      color: var(--demo-fg-subtle);
      font-size: 12px;
      font-weight: 600;
      line-height: 16px;
      letter-spacing: 0.025em;
      text-align: start;
      text-transform: uppercase;
    }
    .sch-demo [data-part='day-cell'] {
      height: 96px;
      padding: 4px;
      border: 1px solid var(--demo-line);
      vertical-align: top;
    }
    .sch-demo [data-part='day-cell'][data-outside-month='true'] {
      background: var(--demo-subtle);
    }
    /* Today is the filled disc; the date the view is on is the neutral one. Each also changes
       the weight, and neither borrows the focus ring's look. */
    .sch-demo [data-part='day-button'] {
      display: grid;
      place-items: center;
      width: 28px;
      height: 28px;
      padding: 0;
      border: 0;
      border-radius: 9999px;
      background: none;
      color: inherit;
      font: inherit;
      cursor: pointer;
    }
    .sch-demo [data-part='day-button']:hover {
      background: var(--demo-muted);
    }
    .sch-demo [data-part='day-button'][data-outside-month='true'] {
      color: var(--demo-fg-subtle);
    }
    .sch-demo [data-part='day-button'][data-state='selected'] {
      background: var(--demo-emphasis);
      font-weight: 600;
    }
    .sch-demo [data-part='day-button'][data-today='true'] {
      background: var(--demo-accent);
      color: var(--demo-on-accent);
      font-weight: 600;
    }
    .sch-demo [data-part='day-button'][data-today='true']:hover {
      background: var(--demo-accent-hover);
    }
    .sch-demo [data-part='day-content'] {
      display: flex;
      flex-direction: column;
      gap: 2px;
      margin-top: 4px;
    }
    /* Week and day: the time grid. */
    .sch-demo [data-part='time-grid'] {
      max-height: 544px;
      overflow-y: auto;
      border: 1px solid var(--demo-line);
      border-radius: var(--demo-radius-lg);
    }
    .sch-demo [data-part='day-header'] {
      position: sticky;
      top: 0;
      z-index: 10;
      padding: 8px 0;
      border: 0;
      border-bottom: 1px solid var(--demo-line);
      border-inline-start: 1px solid var(--demo-line);
      background: var(--demo-surface);
      color: var(--demo-fg-subtle);
      font: inherit;
      font-size: 12px;
      font-weight: 600;
      line-height: 16px;
      letter-spacing: 0.025em;
      text-transform: uppercase;
      cursor: pointer;
    }
    .sch-demo [data-part='day-header']:hover {
      background: var(--demo-muted);
    }
    .sch-demo [data-part='day-header'][data-today='true'] {
      color: var(--demo-accent-fg);
      text-decoration: underline;
      text-decoration-thickness: 2px;
      text-underline-offset: 4px;
    }
    /* The empty corner above the time column sticks with the column headers and covers the
       labels scrolling under it. */
    .sch-demo [data-part='corner'] {
      position: sticky;
      top: 0;
      z-index: 10;
      border-bottom: 1px solid var(--demo-line);
      background: var(--demo-surface);
    }
    .sch-demo [data-part='all-day-label'] {
      padding: 4px 8px;
      border-bottom: 1px solid var(--demo-line);
      color: var(--demo-fg-subtle);
      font-size: 11px;
      line-height: 16px;
      text-align: end;
    }
    .sch-demo [data-part='all-day-cell'] {
      display: flex;
      flex-direction: column;
      gap: 2px;
      min-height: 32px;
      padding: 4px;
      border-bottom: 1px solid var(--demo-line);
      border-inline-start: 1px solid var(--demo-line);
    }
    .sch-demo [data-part='time-label'] {
      padding-inline-end: 8px;
      color: var(--demo-fg-subtle);
      font-size: 11px;
      line-height: 1;
      text-align: end;
      transform: translateY(-6px);
    }
    .sch-demo [data-part='slot'] {
      min-height: 24px;
      border-inline-start: 1px solid var(--demo-line);
    }
    .sch-demo [data-part='slot'][data-hour-start='true'] {
      border-top: 1px solid var(--demo-line);
    }
    /* Where a dragged event would land: a tint and a dashed edge, not the tint alone. */
    .sch-demo [data-part='day-cell'][data-drop-target='true'],
    .sch-demo [data-part='all-day-cell'][data-drop-target='true'],
    .sch-demo [data-part='slot'][data-drop-target='true'] {
      background: var(--demo-accent-soft);
      outline: 2px dashed var(--demo-accent);
      outline-offset: -2px;
    }
    /* Events, in every view: a tinted chip with a bar on its leading edge. */
    .sch-demo [data-part='event'] {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      min-width: 0;
      min-height: 24px;
      margin: 1px;
      padding: 2px 6px;
      overflow: hidden;
      border: 0;
      border-inline-start: 3px solid var(--demo-accent);
      border-radius: var(--demo-radius);
      background: var(--demo-accent-soft);
      color: var(--demo-accent-fg);
      font: inherit;
      font-size: 12px;
      line-height: 16px;
      text-align: start;
      cursor: pointer;
    }
    /* A one-line chip in a month cell or the all-day row: its line in the middle. */
    .sch-demo [data-part='day-content'] > [data-part='event'],
    .sch-demo [data-part='all-day-cell'] > [data-part='event'] {
      justify-content: center;
    }
    .sch-demo [data-part='event']:hover {
      box-shadow: var(--demo-shadow);
    }
    /* Inside the scrolling grid the focus outline is drawn inwards, where nothing clips it. */
    .sch-demo [data-part='day-header']:focus-visible,
    .sch-demo [data-part='event']:focus-visible {
      outline-offset: -2px;
    }
    .sch-demo [data-part='event'][data-state='readonly'] {
      cursor: default;
    }
    .sch-demo [data-part='event'][data-state='dragging'] {
      opacity: 0.5;
    }
    .sch-demo [data-part='event'].ev-alt {
      border-color: var(--demo-warning);
      background: var(--demo-warning-soft);
      color: var(--demo-warning-fg);
    }
    /* An event with its own colour: the bar is the colour as saved, the fill an 18% tint of
       it mixed into the surface, and the text the theme's, so any colour stays readable. */
    .sch-demo [data-part='event'][data-color] {
      border-color: var(--empty-tortilla-event-color);
      background: color-mix(in srgb, var(--empty-tortilla-event-color) 18%, var(--demo-surface));
      color: var(--demo-fg);
    }
    .sch-demo [data-part='event-time'] {
      font-size: 10px;
      line-height: 14px;
    }
    .sch-demo [data-part='event-title'] {
      max-width: 100%;
      overflow: hidden;
      font-weight: 500;
      white-space: nowrap;
      text-overflow: ellipsis;
    }
    .sch-demo [data-part='event-subtitle'] {
      display: block;
      max-width: 100%;
      overflow: hidden;
      font-size: 10px;
      line-height: 14px;
      white-space: nowrap;
      text-overflow: ellipsis;
    }
    /* A multi-day event's copies: square edges where it carries on. */
    .sch-demo [data-part='event'][data-continues='true'] {
      border-bottom-right-radius: 0;
      border-bottom-left-radius: 0;
    }
    .sch-demo [data-part='event'][data-continued='true'] {
      border-top-left-radius: 0;
      border-top-right-radius: 0;
    }
    .sch-demo button:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }
    /* Read-only: a day or a column header selects nothing, so it does not point. */
    [readonly] .sch-demo [data-part='day-button'],
    [readonly] .sch-demo [data-part='day-header'] {
      cursor: default;
    }
  </style>
`;

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  // No Tailwind at all: these rules are the whole design, ready to paste into your own
  // stylesheet.
  parameters: { tailwind: false },
  args: {
    view: 'week',
    startHour: 0,
    endHour: 24,
    movable: true,
    events: STYLED_EVENTS,
    outerClass: 'sch-demo',
  },
  render: (args) =>
    html`${SCHEDULER_CSS}
      <div ${morning()} @emptyTortillaSchedulerChange=${morningOnChange}>${render(args)}</div>`,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const slot = canvasElement.querySelector<HTMLElement>('[data-part="slot"]')!;
    expect(getComputedStyle(slot).minHeight).toBe('24px');
    await userEvent.click(canvas.getByRole('button', { name: 'Month' }));
    await waitFor(() =>
      expect(getComputedStyle(canvasElement.querySelector('[data-part="day-cell"]')!).height).toBe(
        '96px',
      ),
    );
  }),
};

// ── Styled: read-only month pair ───────────────────────────────────────────
// The wall calendar: the same design in the month view with `readonly` — chips to look at
// and click, nothing to drag, no day selection. The old calendar "Month view" stories were
// this; a month display is a read-only scheduler, not a calendar variant.

export const TailwindReadOnlyMonth: Story = {
  name: 'Tailwind — Read-only month',
  parameters: { tailwind: true },
  args: { view: 'month', readonly: true, events: STYLED_EVENTS, ...TAILWIND_CLASSES },
  render: (args) => render(args),
  play: inTestRunner(async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await waitFor(() =>
      expect(canvasElement.querySelector('[data-part="day-cell"]')!.className).toContain('h-24'),
    );
    const design = canvas.getByRole('button', { name: /^Design review/ });
    expect(design).toHaveAttribute('data-state', 'readonly');
    await userEvent.click(design);
    expect(args.onEmptyTortillaSchedulerEventClick).toHaveBeenCalledTimes(1);
    await userEvent.click(
      canvasElement.querySelector('[data-part="day-button"][aria-label*="23"]')!,
    );
    expect(args.onEmptyTortillaSchedulerDateSelect).not.toHaveBeenCalled();
  }),
};

export const CSSReadOnlyMonth: Story = {
  name: 'CSS — Read-only month',
  parameters: { tailwind: false },
  args: { view: 'month', readonly: true, events: STYLED_EVENTS, outerClass: 'sch-demo' },
  render: (args) => html`${SCHEDULER_CSS} ${render(args)}`,
  play: inTestRunner(async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await waitFor(() =>
      expect(getComputedStyle(canvasElement.querySelector('[data-part="day-cell"]')!).height).toBe(
        '96px',
      ),
    );
    const design = canvas.getByRole('button', { name: /^Design review/ });
    expect(getComputedStyle(design).cursor).toBe('default');
    await userEvent.click(design);
    expect(args.onEmptyTortillaSchedulerEventClick).toHaveBeenCalledTimes(1);
    design.focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(args.onEmptyTortillaSchedulerEventMove).not.toHaveBeenCalled();
  }),
};

// ── Styled: day view pair ──────────────────────────────────────────────────
// One column instead of seven: the agenda for a single day, the view a phone opens on. The
// same design on a narrower card, so each chip has the width to show its subtitle (where
// and with whom) under the time and title. Drag a chip or use the arrows to move it a slot.

/** The styled fixture with a line of detail on the day's events. */
const DAY_EVENTS = STYLED_EVENTS.map((ev) => {
  if (ev.id === 'design') return { ...ev, subtitle: 'Room 4 with Ada and Grace' };
  if (ev.id === 'lunch') return { ...ev, subtitle: 'The courtyard café' };
  if (ev.id === 'deploy') return { ...ev, subtitle: 'On call: Linus' };
  return ev;
});

export const TailwindDayView: Story = {
  name: 'Tailwind — Day view',
  parameters: { tailwind: true },
  args: {
    view: 'day',
    startHour: 0,
    endHour: 24,
    movable: true,
    events: DAY_EVENTS,
    ...TAILWIND_CLASSES,
    outerClass:
      'w-full max-w-md overflow-x-auto rounded-lg border border-line bg-surface p-4 font-sans text-sm text-fg shadow-sm',
  },
  render: (args) =>
    html`<div ${morning()} @emptyTortillaSchedulerChange=${morningOnChange}>${render(args)}</div>`,
  play: inTestRunner(async ({ canvasElement }) => {
    expect(canvasElement.querySelectorAll('[data-part="day-header"]')).toHaveLength(1);
    expect(canvasElement.querySelector('[data-event-id="design"]')).toHaveTextContent(
      'Room 4 with Ada and Grace',
    );
    expect(canvasElement.querySelector('[data-part="time-grid"]')!.className).toContain(
      'rounded-lg',
    );
  }),
};

export const CSSDayView: Story = {
  name: 'CSS — Day view',
  parameters: { tailwind: false },
  args: {
    view: 'day',
    startHour: 0,
    endHour: 24,
    movable: true,
    events: DAY_EVENTS,
    outerClass: 'sch-demo sch-demo-day',
  },
  render: (args) =>
    html`${SCHEDULER_CSS}
      <style>
        /* The same card, narrowed to a phone's width for the single column. */
        .sch-demo.sch-demo-day {
          max-width: 448px;
        }
      </style>
      <div ${morning()} @emptyTortillaSchedulerChange=${morningOnChange}>${render(args)}</div>`,
  play: inTestRunner(async ({ canvasElement }) => {
    expect(canvasElement.querySelectorAll('[data-part="day-header"]')).toHaveLength(1);
    const card = canvasElement.querySelector<HTMLElement>('.sch-demo-day')!;
    expect(getComputedStyle(card).maxWidth).toBe('448px');
  }),
};

// ── Styled: edit in a dialog ───────────────────────────────────────────────
// The scheduler only reports a click; what happens next is the page's. Here a click opens a
// composed `empty-tortilla-dialog` with two `empty-tortilla-date-time-picker`s for the start
// and end and an `empty-tortilla-rich-text` description that mentions people — Save writes
// the three back into the page-owned `events` array and the grid re-renders from it.

/** Who can be mentioned in a description. */
const PEOPLE = [
  { value: 'ada', label: 'Ada Lovelace', description: 'Maths' },
  { value: 'alan', label: 'Alan Turing', description: 'Logic' },
  { value: 'grace', label: 'Grace Hopper', description: 'COBOL' },
  { value: 'linus', label: 'Linus Torvalds', description: 'Kernels' },
];

/** The first line of a description's text: what the event's box shows under its title. */
const firstLine = (html: string) => {
  const text = new DOMParser().parseFromString(html, 'text/html').body.textContent ?? '';
  return text.replace(/\s+/g, ' ').trim();
};

const mention = (value: string, label: string) =>
  `<span data-part="mention" data-trigger="@" data-value="${value}" contenteditable="false">@${label}</span>`;

// demo-theme-raw-start: an event's own colour is data — the value the colour picker edits and
// the page saves with the event. It is the same in both themes; the styles tint from it.
/** The colour the editor opens on for an event that has none of its own. */
const DEFAULT_EVENT_COLOR = '#4f46e5';
/** The rose swatch: the Release event's colour, and the one the play picks. */
const ROSE = '#e11d48';
/** The swatches the editor's colour picker offers. */
const EVENT_SWATCHES = '#4f46e5,#0284c7,#059669,#d97706,#e11d48,#7c3aed';
// demo-theme-raw-end

/** The styled events, two of them carrying a saved description in `data`. */
const EDITABLE_EVENTS: SchedulerEvent[] = STYLED_EVENTS.map((ev) => {
  if (ev.id === 'design') {
    const description = `<p>Walk through the new grid with ${mention('grace', 'Grace Hopper')}&nbsp;before the release.</p>`;
    return { ...ev, subtitle: firstLine(description), data: { description } };
  }
  if (ev.id === 'release') {
    const description = `<p>${mention('ada', 'Ada Lovelace')}&nbsp;ships it.</p>`;
    return { ...ev, color: ROSE, subtitle: firstLine(description), data: { description } };
  }
  return ev;
});

type EditorScope = HTMLElement & {
  querySelector<E extends Element = Element>(s: string): E | null;
};
const editorParts = (scope: EditorScope) => ({
  dialog: scope.querySelector<HTMLElement & { show(): Promise<void>; hide(): Promise<void> }>(
    'empty-tortilla-dialog',
  )!,
  titleField: scope.querySelector<HTMLElement & { value?: string }>('[data-field="title"]')!,
  start: scope.querySelector<HTMLElement & { value?: string }>('[data-field="start"]')!,
  end: scope.querySelector<HTMLElement & { value?: string }>('[data-field="end"]')!,
  description: scope.querySelector<HTMLElement & { value?: string }>('empty-tortilla-rich-text')!,
  color: scope.querySelector<HTMLElement & { value?: string }>('[data-field="color"]')!,
  colorTrigger: scope.querySelector<HTMLElement>('[data-field="color-trigger"]')!,
  colorPop: scope.querySelector<HTMLElement & { open: boolean }>('.colour-pop')!,
  scheduler: scope.querySelector<HTMLElement & { events: typeof EDITABLE_EVENTS }>(
    'empty-tortilla-scheduler',
  )!,
  title: scope.querySelector<HTMLElement>('[data-editing-title]')!,
});

/**
 * The colour picker's `value` is a controlled prop — it reports a choice but does not change
 * itself — so the last choice is kept on the element and read back on save.
 */
const pickColor = (e: CustomEvent<string>) => {
  const picker = e.currentTarget as HTMLElement;
  picker.dataset.picked = e.detail;
  // The square that opened the popover shows the choice straight away.
  const square = picker
    .closest('empty-tortilla-popover')
    ?.querySelector<HTMLElement>('[data-field="color-trigger"]');
  if (square) square.style.background = e.detail;
};

/** A date-only event (all-day) fills the pickers with midnight; the time is dropped on save. */
const toDateTime = (v: string | undefined) => (v && v.length === 10 ? `${v}T00:00` : v);

/** Click → fill the dialog from the event and open it. */
const openEditor = (e: CustomEvent<{ event: (typeof EDITABLE_EVENTS)[number] }>) => {
  const scope = (e.currentTarget as HTMLElement).closest<HTMLElement>('[data-sch]')!;
  const parts = editorParts(scope);
  const ev = e.detail.event;
  scope.dataset.editing = ev.id;
  parts.title.textContent = ev.title;
  parts.titleField.value = ev.title;
  parts.start.value = toDateTime(ev.start);
  parts.end.value = toDateTime(ev.end) ?? '';
  parts.description.value = (ev.data as { description?: string } | undefined)?.description ?? '';
  parts.color.value = ev.color ?? DEFAULT_EVENT_COLOR;
  parts.colorTrigger.style.background = ev.color ?? DEFAULT_EVENT_COLOR;
  delete parts.color.dataset.picked;
  void parts.dialog.show();
};

/** Save → the three fields go back into the page's array; the scheduler re-renders from it. */
const saveEditor = (e: Event) => {
  const scope = (e.currentTarget as HTMLElement).closest<HTMLElement>('[data-sch]')!;
  const parts = editorParts(scope);
  const id = scope.dataset.editing;
  const allDay = parts.scheduler.events.find((ev) => ev.id === id)?.start.length === 10;
  const cut = (v?: string) => (allDay ? v?.slice(0, 10) : v);
  parts.scheduler.events = parts.scheduler.events.map((ev) =>
    ev.id === id
      ? {
          ...ev,
          title: parts.titleField.value?.trim() || ev.title,
          start: cut(parts.start.value) ?? ev.start,
          end: cut(parts.end.value) || ev.end,
          color: parts.color.dataset.picked ?? parts.color.value,
          // The box in the grid is named by its content: the description's first line.
          subtitle: firstLine(parts.description.value ?? ''),
          data: { ...(ev.data as object), description: parts.description.value ?? '' },
        }
      : ev,
  );
  void parts.dialog.hide();
};

const cancelEditor = (e: Event) => {
  void editorParts(
    (e.currentTarget as HTMLElement).closest<HTMLElement>('[data-sch]')!,
  ).dialog.hide();
};

/** The dialog and its fields; each design passes its own classes. */
const renderEditor = (
  cls: {
    dialog: Record<string, string>;
    title: Record<string, string>;
    picker: Record<string, string>;
    richText: Record<string, string>;
    color: Record<string, string>;
    field: string;
    cancelBtn: string;
    saveBtn: string;
    toolbarBtn: string;
    body: string;
    actions: string;
  },
  toolbar: (c: string) => unknown,
) => html`
  <empty-tortilla-dialog
    .overlayClass=${cls.dialog.overlayClass}
    .panelClass=${cls.dialog.panelClass}
    .headerClass=${cls.dialog.headerClass}
    .titleClass=${cls.dialog.titleClass}
    .closeButtonClass=${cls.dialog.closeBtnClass}
    .footerClass=${cls.dialog.footerClass}
  >
    <span slot="title">Edit <span data-editing-title></span></span>
    <div class=${cls.body}>
      <empty-tortilla-text-field
        data-field="title"
        class=${cls.field}
        label="Title"
        .outerClass=${cls.title.outerClass}
        .labelClass=${cls.title.labelClass}
        .inputWrapperClass=${cls.title.inputWrapperClass}
        .inputClass=${cls.title.inputClass}
      ></empty-tortilla-text-field>
      <empty-tortilla-date-time-picker
        data-field="start"
        label="Starts"
        minute-step="15"
        .outerClass=${cls.picker.outerClass}
        .labelClass=${cls.picker.labelClass}
        .inputWrapperClass=${cls.picker.inputWrapperClass}
        .triggerClass=${cls.picker.triggerClass}
        .iconClass=${cls.picker.iconClass}
        .openButtonClass=${cls.picker.openButtonClass}
        .panelClass=${cls.picker.panelClass}
        .calendarSectionClass=${cls.picker.calendarSectionClass}
        .timeSectionClass=${cls.picker.timeSectionClass}
        .calendarOuterClass=${cls.picker.calendarOuterClass}
        .calendarHeaderClass=${cls.picker.calendarHeaderClass}
        .calendarGridClass=${cls.picker.calendarGridClass}
        .calendarDayCellClass=${cls.picker.calendarDayCellClass}
        .calendarDayButtonClass=${cls.picker.calendarDayButtonClass}
        .columnsClass=${cls.picker.columnsClass}
        .columnClass=${cls.picker.columnClass}
        .columnLabelClass=${cls.picker.columnLabelClass}
        .columnListClass=${cls.picker.columnListClass}
        .optionClass=${cls.picker.optionClass}
      ></empty-tortilla-date-time-picker>
      <empty-tortilla-date-time-picker
        data-field="end"
        label="Ends"
        minute-step="15"
        .outerClass=${cls.picker.outerClass}
        .labelClass=${cls.picker.labelClass}
        .inputWrapperClass=${cls.picker.inputWrapperClass}
        .triggerClass=${cls.picker.triggerClass}
        .iconClass=${cls.picker.iconClass}
        .openButtonClass=${cls.picker.openButtonClass}
        .panelClass=${cls.picker.panelClass}
        .calendarSectionClass=${cls.picker.calendarSectionClass}
        .timeSectionClass=${cls.picker.timeSectionClass}
        .calendarOuterClass=${cls.picker.calendarOuterClass}
        .calendarHeaderClass=${cls.picker.calendarHeaderClass}
        .calendarGridClass=${cls.picker.calendarGridClass}
        .calendarDayCellClass=${cls.picker.calendarDayCellClass}
        .calendarDayButtonClass=${cls.picker.calendarDayButtonClass}
        .columnsClass=${cls.picker.columnsClass}
        .columnClass=${cls.picker.columnClass}
        .columnLabelClass=${cls.picker.columnLabelClass}
        .columnListClass=${cls.picker.columnListClass}
        .optionClass=${cls.picker.optionClass}
      ></empty-tortilla-date-time-picker>
      <empty-tortilla-rich-text
        class=${cls.field}
        label="Description"
        placeholder="What is this about? Type @ to mention someone"
        empty-text="No one matches"
        .options=${PEOPLE}
        .outerClass=${cls.richText.outerClass}
        .labelClass=${cls.richText.labelClass}
        .toolbarClass=${cls.richText.toolbarClass}
        .editorClass=${cls.richText.editorClass}
        .placeholderClass=${cls.richText.placeholderClass}
        .mentionClass=${cls.richText.mentionClass}
        .listboxClass=${cls.richText.listboxClass}
        .optionClass=${cls.richText.optionClass}
        .emptyClass=${cls.richText.emptyClass}
      >
        ${toolbar(cls.toolbarBtn)}
      </empty-tortilla-rich-text>
      <div class=${cls.field}>
        <span class=${cls.color.fieldLabel}>Colour</span>
        <empty-tortilla-popover
          class="colour-pop"
          placement="bottom-start"
          .panelClass=${cls.color.panelClass}
        >
          <button
            slot="trigger"
            type="button"
            data-field="color-trigger"
            class=${cls.color.triggerClass}
            aria-label="Colour"
          ></button>
          <empty-tortilla-color-picker
            data-field="color"
            .ariaLabel=${'Colour'}
            swatches=${EVENT_SWATCHES}
            .outerClass=${cls.color.outerClass}
            .swatchClass=${cls.color.swatchClass}
            @emptyTortillaColorPickerChange=${pickColor}
          ></empty-tortilla-color-picker>
        </empty-tortilla-popover>
      </div>
    </div>
    <div slot="footer" class=${cls.actions}>
      <button type="button" class=${cls.cancelBtn} @click=${cancelEditor}>Cancel</button>
      <button type="button" class=${cls.saveBtn} @click=${saveEditor}>Save</button>
    </div>
  </empty-tortilla-dialog>
`;

const EDITOR_TOOLBAR = (cls = '') => html`
  <button slot="toolbar" data-command="bold" class=${cls}><strong>B</strong></button>
  <button slot="toolbar" data-command="italic" class=${cls}><em>I</em></button>
  <button slot="toolbar" data-command="insertUnorderedList" class=${cls}>• List</button>
`;

/** The same check for both designs: open from a click, mention someone, move it, save. */
const editorPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const scope = canvasElement.querySelector<HTMLElement>('[data-sch]')!;
  const parts = editorParts(scope);
  const overlay = () => scope.querySelector('empty-tortilla-dialog [data-part="overlay"]')!;
  expect(overlay()).toHaveAttribute('hidden');
  await userEvent.click(canvas.getByRole('button', { name: /^Design review/ }));
  await waitFor(() => expect(overlay()).not.toHaveAttribute('hidden'));
  expect(parts.title).toHaveTextContent('Design review');
  expect(parts.titleField.value).toBe('Design review');
  expect(parts.start.value).toBe('2026-04-15T09:00');
  expect(parts.end.value).toBe('2026-04-15T10:30');
  // The saved description came back with its mention chip.
  const editor = within(parts.description).getByRole('textbox', { name: 'Description' });
  await waitFor(() =>
    expect(editor.querySelector('[data-part="mention"]')).toHaveAttribute('data-value', 'grace'),
  );
  // Mention someone else at the end of it.
  await userEvent.click(editor);
  const sel = window.getSelection()!;
  sel.selectAllChildren(editor);
  sel.collapseToEnd();
  await userEvent.keyboard(' @al');
  await waitFor(() => expect(within(parts.description).getByRole('listbox')).toBeVisible());
  await userEvent.keyboard('{Enter}');
  await waitFor(() => expect(editor.querySelectorAll('[data-part="mention"]')).toHaveLength(2));
  // Rename it, move it to the next morning and save: the grid re-renders from the page's array.
  const titleInput = within(parts.titleField).getByRole('textbox', { name: 'Title' });
  await userEvent.clear(titleInput);
  await userEvent.type(titleInput, 'Design review, part 2');
  parts.start.value = '2026-04-16T11:00';
  parts.end.value = '2026-04-16T12:30';
  // The colour field opened on the event's colour (indigo when it has none); pick rose from
  // the swatches, the way a reader would.
  expect(parts.color.value).toBe(DEFAULT_EVENT_COLOR);
  expect(parts.colorTrigger.style.background).toMatch(/4f46e5|79, 70, 229/);
  await userEvent.click(parts.colorTrigger);
  await waitFor(() => expect(parts.colorPop.open).toBe(true));
  await userEvent.click(
    parts.color.querySelector(`[data-part="swatches"] [data-value="${ROSE}"]`)!,
  );
  await waitFor(() => expect(parts.color.dataset.picked).toBe(ROSE));
  expect(parts.colorTrigger.style.background).toMatch(/e11d48|225, 29, 72/);
  // Escape closes the popover only: the dialog is still there to save.
  await userEvent.keyboard('{Escape}');
  await waitFor(() => expect(parts.colorPop.open).toBe(false));
  expect(overlay()).not.toHaveAttribute('hidden');
  await userEvent.click(canvas.getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(overlay()).toHaveAttribute('hidden'));
  const saved = parts.scheduler.events.find((ev) => ev.id === 'design')!;
  expect(saved.title).toBe('Design review, part 2');
  expect(saved.start).toBe('2026-04-16T11:00');
  expect(saved.end).toBe('2026-04-16T12:30');
  expect((saved.data as { description: string }).description).toContain('data-value="alan"');
  expect(saved.color).toBe(ROSE);
  expect(saved.subtitle).toMatch(/Alan Turing/);
  await waitFor(() =>
    expect(
      canvas
        .getByRole('button', { name: /^Design review/ })
        .querySelector('[data-part="event-subtitle"]'),
    ).toHaveTextContent(/Alan Turing/),
  );
  await waitFor(() =>
    expect(canvas.getByRole('button', { name: /^Design review/ })).toHaveAttribute(
      'data-color',
      ROSE,
    ),
  );
  await waitFor(() =>
    expect(canvas.getByRole('button', { name: /^Design review/ })).toHaveAttribute(
      'aria-label',
      expect.stringContaining('11:00'),
    ),
  );
  // Reopen: the heading and the fields show what was saved.
  await userEvent.click(canvas.getByRole('button', { name: /^Design review, part 2/ }));
  await waitFor(() => expect(overlay()).not.toHaveAttribute('hidden'));
  expect(parts.title).toHaveTextContent('Design review, part 2');
  expect(parts.titleField.value).toBe('Design review, part 2');
  expect(parts.start.value).toBe('2026-04-16T11:00');
  expect(parts.color.value).toBe(ROSE);
  await waitFor(() => expect(editor.querySelectorAll('[data-part="mention"]')).toHaveLength(2));
  // Leave the modal closed — an open dialog locks page scroll in the docs page.
  await userEvent.click(canvas.getByRole('button', { name: 'Cancel' }));
  await waitFor(() => expect(overlay()).toHaveAttribute('hidden'));
};

const TAILWIND_EDITOR = {
  title: {
    outerClass: 'block',
    labelClass: 'mb-1.5 block text-sm font-medium text-fg',
    // The box carries the focus outline; the input inside it is bare. No gap: the empty
    // prefix and suffix slots would push the text off the padding.
    inputWrapperClass:
      'flex min-h-9 w-full items-center rounded-md border border-line-strong bg-surface px-3 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring',
    inputClass:
      'w-full min-w-0 flex-1 border-none bg-transparent p-0 text-sm text-fg outline-hidden placeholder:text-fg-subtle',
  },
  dialog: {
    // The overlay scrolls and the panel centres itself with auto margins, so on a short
    // screen the whole dialog — a picker hanging under a field included — can be reached.
    overlayClass: 'fixed inset-0 z-50 flex overflow-y-auto bg-overlay p-4',
    panelClass:
      'm-auto w-full max-w-lg rounded-xl border border-line bg-surface p-4 text-fg shadow-lg sm:p-6',
    headerClass: 'mb-4 flex items-center justify-between gap-3',
    titleClass: 'text-lg font-semibold text-fg',
    closeBtnClass:
      'grid h-8 w-8 shrink-0 cursor-pointer place-items-center rounded-md text-xl leading-none text-fg-muted hover:bg-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
    footerClass: 'mt-6 flex flex-wrap justify-end gap-3',
  },
  picker: {
    outerClass: 'relative block',
    labelClass: 'mb-1.5 block text-sm font-medium text-fg',
    inputWrapperClass:
      'flex min-h-9 w-full items-center gap-2 rounded-md border border-line-strong bg-surface px-3 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring has-[[data-part=open-button]:focus-visible]:outline-transparent',
    triggerClass:
      'w-full min-w-0 flex-1 truncate border-none bg-transparent p-0 text-sm text-fg tabular-nums outline-hidden placeholder:text-fg-subtle',
    iconClass: 'shrink-0 text-fg-subtle',
    // The button after the input that opens the panel: a 28px square, 4px in from the box's
    // edge, with the chevron centred and its own inset ring.
    openButtonClass:
      '-me-2 grid size-7 shrink-0 cursor-pointer place-items-center rounded-sm text-fg-subtle motion-safe:transition-colors enabled:hover:bg-muted enabled:hover:text-fg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed [&_svg]:block [&_svg]:size-4',
    // Calendar above the time columns on a phone, beside them from 640 px up.
    panelClass:
      'absolute z-20 flex w-max flex-col overflow-hidden rounded-lg border border-line bg-surface shadow-md sm:flex-row',
    calendarSectionClass: 'border-b border-line p-2 sm:border-e sm:border-b-0 sm:p-3',
    timeSectionClass: 'relative h-44 sm:h-auto sm:w-32',
    calendarOuterClass: 'w-fit select-none',
    calendarHeaderClass:
      'mb-2 flex items-center justify-between gap-2 [&>button]:grid [&>button]:h-8 [&>button]:w-8 [&>button]:cursor-pointer [&>button]:place-items-center [&>button]:rounded-md [&>button]:text-fg-muted [&>button:focus-visible]:outline-2 [&>button:focus-visible]:outline-offset-2 [&>button:focus-visible]:outline-ring [&>button:hover]:bg-muted [&>button:hover]:text-fg [&>span]:text-sm [&>span]:font-semibold [&>span]:text-fg',
    calendarGridClass:
      'w-full border-separate border-spacing-0.5 [&_th]:pb-2 [&_th]:text-[11px] [&_th]:font-semibold [&_th]:tracking-widest [&_th]:text-fg-subtle [&_th]:uppercase',
    calendarDayCellClass: 'p-0 text-center',
    // The picked day is the filled one; today is underlined and bold, whichever it sits on.
    calendarDayButtonClass:
      'h-9 w-9 cursor-pointer rounded-md text-sm text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-[state=default]:hover:bg-muted data-[state=selected]:bg-accent data-[state=selected]:font-medium data-[state=selected]:text-on-accent data-[today=true]:font-semibold data-[today=true]:underline data-[today=true]:underline-offset-4 [&[data-outside-month=true]:not([data-state=selected])]:text-fg-subtle [&[data-today=true]:not([data-state=selected])]:text-accent-fg',
    columnsClass: 'absolute inset-0 flex divide-x divide-line',
    columnClass: 'flex min-w-0 flex-1 flex-col',
    columnLabelClass:
      'border-b border-line py-2 text-center text-[11px] font-semibold tracking-widest text-fg-subtle uppercase',
    // The list is the Tab stop: it carries the focus outline (drawn inwards, it scrolls), and
    // the option the arrow keys are on is the highlighted one.
    columnListClass:
      'flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto p-1 [scrollbar-width:thin] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring',
    optionClass:
      'flex h-8 w-full shrink-0 cursor-pointer items-center justify-center rounded-md text-sm text-fg tabular-nums data-[state=active]:bg-muted data-[state=default]:hover:bg-muted data-[state~=selected]:bg-accent data-[state~=selected]:font-semibold data-[state~=selected]:text-on-accent',
  },
  richText: {
    outerClass: 'relative',
    labelClass: 'mb-1.5 block text-sm font-medium text-fg',
    toolbarClass: 'flex gap-1 rounded-t-md border border-b-0 border-line-strong bg-subtle p-1',
    // Chips that arrive inside a saved `value` carry no class of their own (`mentionClass`
    // goes on the ones the editor inserts), so the editor styles them by part.
    editorClass:
      'min-h-24 rounded-b-md border border-line-strong bg-surface px-3 py-2 text-sm text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&_[data-part=mention]]:rounded-sm [&_[data-part=mention]]:bg-accent-soft [&_[data-part=mention]]:px-1 [&_[data-part=mention]]:font-medium [&_[data-part=mention]]:text-accent-fg [&_ul]:list-disc [&_ul]:ps-5',
    placeholderClass: 'pointer-events-none absolute px-3 py-2 text-sm text-fg-subtle',
    mentionClass: 'rounded-sm bg-accent-soft px-1 font-medium text-accent-fg',
    listboxClass:
      'z-30 m-0 max-h-56 w-64 list-none overflow-auto rounded-lg border border-line bg-surface p-1 text-sm shadow-md',
    optionClass:
      'flex cursor-pointer items-baseline gap-2 rounded-md px-2 py-1.5 text-fg data-[state=active]:bg-muted [&_[data-part=option-description]]:text-xs [&_[data-part=option-description]]:text-fg-subtle',
    emptyClass: 'px-2 py-1.5 text-sm text-fg-subtle',
  },
  color: {
    fieldLabel: 'mb-1.5 block text-sm font-medium text-fg',
    triggerClass:
      'block size-9 cursor-pointer rounded-md border border-line-strong shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
    panelClass: 'z-30 w-64 rounded-lg border border-line bg-surface p-3 shadow-md',
    outerClass: 'block',
    // A swatch is its colour inside a gap and a thin ring; the picked one has a thick ring.
    swatchClass:
      'size-6 cursor-pointer rounded-full border-2 border-surface p-0 ring-1 ring-line-strong hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-safe:transition-transform aria-checked:ring-2 aria-checked:ring-fg',
  },
  field: 'sm:col-span-2',
  body: 'grid grid-cols-1 gap-4 sm:grid-cols-2',
  // The slotted wrapper steps aside so the footer's own gap spaces the two buttons.
  actions: 'contents',
  cancelBtn:
    'inline-flex h-9 cursor-pointer items-center rounded-md border border-line-strong bg-surface px-4 text-sm font-medium text-fg hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
  saveBtn:
    'inline-flex h-9 cursor-pointer items-center rounded-md border border-accent bg-accent px-4 text-sm font-medium text-on-accent hover:border-accent-hover hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
  toolbarBtn:
    'min-w-8 cursor-pointer rounded-md px-2 py-1 text-sm text-fg hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-pressed:bg-emphasis aria-pressed:inset-ring aria-pressed:inset-ring-line-strong',
};

/**
 * Click an event to edit it. The scheduler only reports the click; the page opens a dialog with
 * start and end pickers, a colour and a description where `@` mentions people. Save writes the
 * changes back into the page's own `events` array and the grid redraws from it; Cancel leaves
 * the event as it was.
 */
export const TailwindEditInDialog: Story = {
  name: 'Tailwind — Edit in a dialog',
  parameters: { tailwind: true },
  args: {
    view: 'week',
    startHour: 0,
    endHour: 24,
    movable: true,
    events: EDITABLE_EVENTS,
    ...TAILWIND_CLASSES,
  },
  render: (args) => html`
    <style>
      /* The placeholder overlays the editor: keep it in the editor's box, below the toolbar. */
      .sch-editor-tw empty-tortilla-rich-text [data-part='editor'] {
        position: relative;
      }
      .sch-editor-tw empty-tortilla-rich-text [data-part='placeholder'] {
        top: auto;
        transform: translateY(-100%);
      }
      /* The colour picker's area, strip and hex row have no class props: by part, scoped. */
      .sch-editor-tw [data-part='gradient'] {
        inline-size: 100%;
        block-size: 6rem;
        border-radius: var(--demo-radius);
        overflow: hidden;
        cursor: crosshair;
      }
      /* The two thumbs sit on colour, not on a surface: a disc in one tone inside a ring in
         the other shows on any of it. */
      .sch-editor-tw [data-part='gradient-thumb'],
      .sch-editor-tw [data-part='hue-slider'] [data-part='thumb'] {
        inline-size: 14px;
        block-size: 14px;
        border: 2px solid var(--demo-surface);
        border-radius: 9999px;
        background: var(--demo-surface);
        box-shadow: 0 0 0 1px var(--demo-fg);
      }
      .sch-editor-tw [data-part='hue-slider'] {
        position: relative;
        display: block;
        block-size: 12px;
        margin-block-start: 10px;
        border-radius: 9999px;
        overflow: hidden;
      }
      /* The strip clips its input, so the strip shows the input's focus. */
      .sch-editor-tw [data-part='hue-slider'] [data-part='input'] {
        inline-size: 100%;
        block-size: 12px;
        cursor: pointer;
        appearance: none;
        background: transparent;
        outline: 2px solid transparent;
      }
      .sch-editor-tw [data-part='gradient']:focus-visible,
      .sch-editor-tw [data-part='hue-slider']:focus-within,
      .sch-editor-tw [data-part='hex-input']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      /* One rule per engine: a selector list with a -moz- pseudo-element is dropped whole by
         Chrome, and vice versa. */
      .sch-editor-tw [data-part='hue-slider'] [data-part='input']::-webkit-slider-thumb {
        appearance: none;
        inline-size: 0;
        block-size: 0;
        border: 0;
        background: transparent;
      }
      .sch-editor-tw [data-part='hue-slider'] [data-part='input']::-moz-range-thumb {
        inline-size: 0;
        block-size: 0;
        border: 0;
        background: transparent;
      }
      .sch-editor-tw [data-part='hue-slider'] [data-part='input']::-webkit-slider-runnable-track {
        background: transparent;
      }
      .sch-editor-tw [data-part='hue-slider'] [data-part='input']::-moz-range-track {
        background: transparent;
      }
      .sch-editor-tw [data-part='input-row'] {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-block-start: 10px;
      }
      .sch-editor-tw [data-part='preview'] {
        inline-size: 28px;
        block-size: 28px;
        flex-shrink: 0;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius);
      }
      .sch-editor-tw [data-part='hex-input'] {
        flex: 1;
        min-inline-size: 0;
        padding: 5px 8px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
        color: var(--demo-fg);
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
        font-size: 12px;
      }
      .sch-editor-tw [data-part='swatches'] {
        margin-block-start: 10px;
      }
      .sch-editor-tw [data-part='swatches'] [data-empty-tortilla-component-name='toggle-group'] {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }
    </style>
    <div
      class="sch-editor-tw font-sans"
      data-sch
      ${morning()}
      @emptyTortillaSchedulerChange=${morningOnChange}
    >
      ${render({
        ...args,
        onEmptyTortillaSchedulerEventClick: (e: CustomEvent) => {
          openEditor(e);
          args.onEmptyTortillaSchedulerEventClick(e);
        },
      })}
      ${renderEditor(TAILWIND_EDITOR, EDITOR_TOOLBAR)}
    </div>
  `,
  play: inTestRunner(async (ctx) => {
    await editorPlay(ctx);
    expect(
      ctx.canvasElement.querySelector('empty-tortilla-dialog [data-part="panel"]')!.className,
    ).toContain('rounded-xl');
  }),
};

/**
 * The CSS design for the dialog and its fields, on the same theme as `.sch-demo`. The wrapper
 * holds the scheduler as well, so every rule names the component it dresses: the picker's
 * day buttons and the scheduler's are both `day-button`, the rich text's toolbar and the
 * scheduler's both `toolbar`.
 */
const EDITOR_CSS = html`
  <style>
    .sch-editor {
      font-family: ui-sans-serif, system-ui, sans-serif;
    }
    .sch-editor * {
      box-sizing: border-box;
    }
    /* No Tailwind preflight here: the hidden attribute must still win over the display rules below. */
    .sch-editor [hidden] {
      display: none !important;
    }
    /* Dialog. The overlay scrolls and the panel centres itself with auto margins, so on a
       short screen the whole dialog (a picker hanging under a field included) can be reached. */
    .sch-editor [data-empty-tortilla-component-name='dialog'] > [data-part='overlay'] {
      position: fixed;
      inset: 0;
      z-index: 50;
      display: flex;
      overflow-y: auto;
      padding: 16px;
      background: var(--demo-overlay);
    }
    /* The dialog's own panel only: the mention list's popover inside it has a panel part too. */
    .sch-editor
      [data-empty-tortilla-component-name='dialog']
      > [data-part='overlay']
      > [data-part='panel'] {
      width: 100%;
      max-width: 512px;
      margin: auto;
      padding: 16px;
      border: 1px solid var(--demo-line);
      border-radius: var(--demo-radius-xl);
      background: var(--demo-surface);
      box-shadow: var(--demo-shadow-lg);
      color: var(--demo-fg);
      line-height: 1.5;
    }
    /* The panel's own header only (it sits in the panel's focus trap): the sliders in the
       colour picker have a header part too. */
    .sch-editor
      [data-empty-tortilla-component-name='dialog']
      [data-empty-tortilla-component-name='focus-trap']
      > [data-part='header'] {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      margin-bottom: 16px;
    }
    .sch-editor [data-empty-tortilla-component-name='dialog'] [data-part='title'] {
      margin: 0;
      color: var(--demo-fg);
      font-size: 18px;
      font-weight: 600;
      line-height: 28px;
    }
    .sch-editor [data-empty-tortilla-component-name='dialog'] [data-part='close-button'] {
      display: grid;
      place-items: center;
      flex-shrink: 0;
      width: 32px;
      height: 32px;
      padding: 0;
      border: 0;
      border-radius: var(--demo-radius);
      background: none;
      color: var(--demo-fg-muted);
      font: inherit;
      font-size: 20px;
      line-height: 1;
      cursor: pointer;
    }
    .sch-editor [data-empty-tortilla-component-name='dialog'] [data-part='close-button']:hover {
      background: var(--demo-muted);
      color: var(--demo-fg);
    }
    .sch-editor [data-empty-tortilla-component-name='dialog'] [data-part='footer'] {
      display: flex;
      flex-wrap: wrap;
      justify-content: flex-end;
      gap: 12px;
      margin-top: 24px;
    }
    /* The slotted wrapper steps aside so the footer's own gap spaces the two buttons. */
    .sch-editor .actions {
      display: contents;
    }
    .sch-editor .body {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: 16px;
    }
    .sch-editor .btn {
      display: inline-flex;
      align-items: center;
      box-sizing: border-box;
      height: 36px;
      padding: 0 16px;
      border: 1px solid var(--demo-line-strong);
      border-radius: var(--demo-radius);
      background: var(--demo-surface);
      color: var(--demo-fg);
      font: inherit;
      font-size: 14px;
      font-weight: 500;
      line-height: 20px;
      cursor: pointer;
    }
    .sch-editor .btn:hover {
      background: var(--demo-muted);
    }
    .sch-editor .btn-primary {
      border-color: var(--demo-accent);
      background: var(--demo-accent);
      color: var(--demo-on-accent);
    }
    .sch-editor .btn-primary:hover {
      border-color: var(--demo-accent-hover);
      background: var(--demo-accent-hover);
    }
    /* Fields: one box for the title input and the two pickers, the input bare inside it and
       the box carrying the focus outline. */
    .sch-editor label:not(empty-tortilla-slider *),
    .sch-editor [data-part='label']:not(empty-tortilla-slider *),
    .sch-editor .colour-label {
      display: block;
      margin-bottom: 6px;
      color: var(--demo-fg);
      font-size: 14px;
      font-weight: 500;
      line-height: 20px;
    }
    .sch-editor [data-part='input-wrapper'] {
      display: flex;
      align-items: center;
      gap: 8px;
      min-height: 36px;
      padding: 0 12px;
      border: 1px solid var(--demo-line-strong);
      border-radius: var(--demo-radius);
      background: var(--demo-surface);
    }
    /* No gap in the title box: its empty prefix and suffix slots would push the text in. */
    .sch-editor empty-tortilla-text-field [data-part='input-wrapper'] {
      gap: 0;
    }
    .sch-editor empty-tortilla-text-field [data-part='input'],
    .sch-editor empty-tortilla-date-time-picker input[data-part='trigger'] {
      flex: 1;
      width: 100%;
      min-width: 0;
      padding: 0;
      border: 0;
      background: transparent;
      color: var(--demo-fg);
      font: inherit;
      font-size: 14px;
      line-height: 20px;
      outline: 2px solid transparent;
    }
    .sch-editor empty-tortilla-date-time-picker input[data-part='trigger'] {
      overflow: hidden;
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
      text-overflow: ellipsis;
    }
    .sch-editor [data-part='input-wrapper'] input::placeholder {
      color: var(--demo-fg-subtle);
      opacity: 1;
    }
    /* The button after a picker's input that opens its panel: a 28px square, 4px in from the
       box's edge, with the chevron centred. */
    .sch-editor [data-part='open-button'] {
      display: grid;
      place-items: center;
      flex-shrink: 0;
      width: 28px;
      height: 28px;
      margin: 0;
      margin-inline-end: -8px;
      padding: 0;
      border: 0;
      border-radius: var(--demo-radius-sm);
      background: transparent;
      color: var(--demo-fg-subtle);
      font: inherit;
      cursor: pointer;
    }
    .sch-editor [data-part='open-button'] svg {
      display: block;
      width: 16px;
      height: 16px;
    }
    .sch-editor [data-part='open-button']:enabled:hover {
      background: var(--demo-muted);
      color: var(--demo-fg);
    }
    .sch-editor [data-part='open-button']:disabled {
      cursor: not-allowed;
    }
    @media (prefers-reduced-motion: no-preference) {
      .sch-editor [data-part='open-button'] {
        transition:
          color 0.15s,
          background-color 0.15s;
      }
    }
    /* Date & time pickers */
    .sch-editor [data-empty-tortilla-component-name='date-time-picker'] {
      position: relative;
      display: block;
    }
    /* Calendar above the time columns on a phone, beside them from 640 px up. */
    .sch-editor empty-tortilla-date-time-picker [data-part='panel'] {
      position: absolute;
      z-index: 20;
      display: flex;
      flex-direction: column;
      /* Sized by its content, not by the input it hangs under. */
      width: max-content;
      overflow: hidden;
      border: 1px solid var(--demo-line);
      border-radius: var(--demo-radius-lg);
      background: var(--demo-surface);
      box-shadow: var(--demo-shadow);
    }
    .sch-editor empty-tortilla-date-time-picker [data-part='calendar-section'] {
      padding: 8px;
      border-bottom: 1px solid var(--demo-line);
    }
    .sch-editor empty-tortilla-date-time-picker [data-part='time-section'] {
      position: relative;
      height: 176px;
    }
    .sch-editor empty-tortilla-date-time-picker [data-empty-tortilla-component-name='calendar'] {
      width: fit-content;
      user-select: none;
    }
    /* Scoped to the picker: the composed slider inside the colour picker has a header part too. */
    .sch-editor empty-tortilla-date-time-picker [data-part='header'] {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      margin-bottom: 8px;
    }
    .sch-editor empty-tortilla-date-time-picker [data-part='previous-button'],
    .sch-editor empty-tortilla-date-time-picker [data-part='next-button'] {
      display: grid;
      place-items: center;
      width: 32px;
      height: 32px;
      padding: 0;
      border: 0;
      border-radius: var(--demo-radius);
      background: none;
      color: var(--demo-fg-muted);
      font: inherit;
      cursor: pointer;
    }
    .sch-editor empty-tortilla-date-time-picker [data-part='previous-button']:hover,
    .sch-editor empty-tortilla-date-time-picker [data-part='next-button']:hover {
      background: var(--demo-muted);
      color: var(--demo-fg);
    }
    .sch-editor empty-tortilla-date-time-picker [data-part='month-year'] {
      color: var(--demo-fg);
      font-size: 14px;
      font-weight: 600;
      line-height: 20px;
    }
    .sch-editor empty-tortilla-date-time-picker [data-part='grid'] {
      width: 100%;
      border-collapse: separate;
      border-spacing: 2px;
    }
    .sch-editor empty-tortilla-date-time-picker [data-part='weekday'] {
      padding: 0 0 8px;
      color: var(--demo-fg-subtle);
      font-size: 11px;
      font-weight: 600;
      letter-spacing: 0.1em;
      text-align: center;
      text-transform: uppercase;
    }
    .sch-editor empty-tortilla-date-time-picker [data-part='day-cell'] {
      padding: 0;
      text-align: center;
    }
    /* The picked day is the filled one; today is underlined and bold, whichever it sits on. */
    .sch-editor empty-tortilla-date-time-picker [data-part='day-button'] {
      width: 36px;
      height: 36px;
      padding: 0;
      border: 0;
      border-radius: var(--demo-radius);
      background: none;
      color: var(--demo-fg);
      font: inherit;
      font-size: 14px;
      line-height: 20px;
      cursor: pointer;
    }
    .sch-editor
      empty-tortilla-date-time-picker
      [data-part='day-button'][data-state='default']:hover {
      background: var(--demo-muted);
    }
    .sch-editor
      empty-tortilla-date-time-picker
      [data-part='day-button'][data-outside-month='true'] {
      color: var(--demo-fg-subtle);
    }
    .sch-editor empty-tortilla-date-time-picker [data-part='day-button'][data-today='true'] {
      color: var(--demo-accent-fg);
      font-weight: 600;
      text-decoration: underline;
      text-underline-offset: 4px;
    }
    .sch-editor empty-tortilla-date-time-picker [data-part='day-button'][data-state='selected'] {
      background: var(--demo-accent);
      color: var(--demo-on-accent);
      font-weight: 500;
    }
    .sch-editor
      empty-tortilla-date-time-picker
      [data-part='day-button'][data-state='selected'][data-today='true'] {
      font-weight: 600;
    }
    .sch-editor empty-tortilla-date-time-picker [data-part='columns'] {
      position: absolute;
      inset: 0;
      display: flex;
    }
    .sch-editor empty-tortilla-date-time-picker [data-part='column'] {
      display: flex;
      flex: 1;
      flex-direction: column;
      min-width: 0;
    }
    .sch-editor empty-tortilla-date-time-picker [data-part='column'] + [data-part='column'] {
      border-inline-start: 1px solid var(--demo-line);
    }
    .sch-editor empty-tortilla-date-time-picker [data-part='column-label'] {
      padding: 8px 0;
      border-bottom: 1px solid var(--demo-line);
      color: var(--demo-fg-subtle);
      font-size: 11px;
      font-weight: 600;
      letter-spacing: 0.1em;
      text-align: center;
      text-transform: uppercase;
    }
    /* The column is a composed listbox: its <ul> is a plain list until told otherwise. It is
       the Tab stop, so it carries the focus outline (drawn inwards, it scrolls), and the
       option the arrow keys are on is the highlighted one. */
    .sch-editor empty-tortilla-date-time-picker [data-part='column-list'] [role='listbox'] {
      display: flex;
      flex: 1;
      flex-direction: column;
      gap: 2px;
      min-height: 0;
      margin: 0;
      padding: 4px;
      overflow-y: auto;
      list-style: none;
      scrollbar-width: thin;
    }
    .sch-editor
      empty-tortilla-date-time-picker
      [data-part='column-list']
      [role='listbox']:focus-visible {
      outline: 2px solid var(--demo-ring);
      outline-offset: -2px;
    }
    .sch-editor empty-tortilla-date-time-picker [data-part='option'] {
      display: flex;
      flex-shrink: 0;
      align-items: center;
      justify-content: center;
      width: 100%;
      height: 32px;
      border-radius: var(--demo-radius);
      color: var(--demo-fg);
      font-size: 14px;
      font-variant-numeric: tabular-nums;
      line-height: 20px;
      cursor: pointer;
    }
    .sch-editor empty-tortilla-date-time-picker [data-part='option'][data-state='active'],
    .sch-editor empty-tortilla-date-time-picker [data-part='option'][data-state='default']:hover {
      background: var(--demo-muted);
    }
    .sch-editor empty-tortilla-date-time-picker [data-part='option'][data-state~='selected'] {
      background: var(--demo-accent);
      color: var(--demo-on-accent);
      font-weight: 600;
    }
    /* Rich text description */
    .sch-editor empty-tortilla-rich-text [data-empty-tortilla-component-name='rich-text'] {
      position: relative;
    }
    .sch-editor empty-tortilla-rich-text [data-part='toolbar'] [role='toolbar'] {
      display: flex;
      gap: 4px;
      padding: 4px;
      border: 1px solid var(--demo-line-strong);
      border-bottom: 0;
      border-radius: var(--demo-radius) var(--demo-radius) 0 0;
      background: var(--demo-subtle);
    }
    .sch-editor empty-tortilla-rich-text [data-part='toolbar'] button {
      min-width: 32px;
      padding: 4px 8px;
      border: 0;
      border-radius: var(--demo-radius);
      background: transparent;
      color: var(--demo-fg);
      font: inherit;
      font-size: 14px;
      line-height: 20px;
      cursor: pointer;
    }
    .sch-editor empty-tortilla-rich-text [data-part='toolbar'] button:hover {
      background: var(--demo-muted);
    }
    /* A format that is on: the pressed fill and an edge, not the fill alone. */
    .sch-editor empty-tortilla-rich-text [data-part='toolbar'] button[aria-pressed='true'] {
      background: var(--demo-emphasis);
      box-shadow: inset 0 0 0 1px var(--demo-line-strong);
    }
    .sch-editor empty-tortilla-rich-text [data-part='editor'] {
      min-height: 96px;
      padding: 8px 12px;
      border: 1px solid var(--demo-line-strong);
      border-radius: 0 0 var(--demo-radius) var(--demo-radius);
      background: var(--demo-surface);
      color: var(--demo-fg);
      font-size: 14px;
      line-height: 20px;
    }
    .sch-editor empty-tortilla-rich-text [data-part='editor'] ul {
      margin: 0;
      padding-inline-start: 20px;
      list-style: disc;
    }
    .sch-editor empty-tortilla-rich-text [data-part='editor'] p {
      margin: 0;
    }
    .sch-editor empty-tortilla-rich-text [data-part='placeholder'] {
      position: absolute;
      margin-top: -96px;
      padding: 8px 12px;
      color: var(--demo-fg-subtle);
      font-size: 14px;
      line-height: 20px;
      pointer-events: none;
    }
    .sch-editor empty-tortilla-rich-text [data-part='mention'] {
      padding: 0 4px;
      border-radius: var(--demo-radius-sm);
      background: var(--demo-accent-soft);
      color: var(--demo-accent-fg);
      font-weight: 500;
    }
    /* The listbox's own list element sits inside the listbox part's box. */
    .sch-editor empty-tortilla-rich-text [data-part='listbox'] [role='listbox'] {
      margin: 0;
      padding: 0;
    }
    .sch-editor empty-tortilla-rich-text [data-part='listbox'] {
      z-index: 30;
      width: 256px;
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
    .sch-editor empty-tortilla-rich-text [data-part='option'] {
      display: flex;
      align-items: baseline;
      gap: 8px;
      padding: 6px 8px;
      border-radius: var(--demo-radius);
      color: var(--demo-fg);
      cursor: pointer;
    }
    .sch-editor empty-tortilla-rich-text [data-part='option'][data-state='active'] {
      background: var(--demo-muted);
    }
    .sch-editor empty-tortilla-rich-text [data-part='option-description'] {
      color: var(--demo-fg-subtle);
      font-size: 12px;
      line-height: 16px;
    }
    .sch-editor empty-tortilla-rich-text [data-part='empty'] {
      padding: 6px 8px;
      color: var(--demo-fg-subtle);
      font-size: 14px;
      line-height: 20px;
    }
    /* Colour picker */
    .sch-editor .colour-trigger {
      display: block;
      width: 36px;
      height: 36px;
      padding: 0;
      border: 1px solid var(--demo-line-strong);
      border-radius: var(--demo-radius);
      box-shadow: var(--demo-shadow-sm);
      cursor: pointer;
    }
    /* The picker's popover: its panel is positioned by the component, painted here. */
    .sch-editor .colour-pop [data-part='panel'] {
      z-index: 30;
      width: 256px;
      padding: 12px;
      border: 1px solid var(--demo-line);
      border-radius: var(--demo-radius-lg);
      background: var(--demo-surface);
      box-shadow: var(--demo-shadow);
    }
    .sch-editor .colour {
      display: block;
      width: 100%;
    }
    .sch-editor [data-part='gradient'] {
      width: 100%;
      height: 96px;
      border-radius: var(--demo-radius);
      overflow: hidden;
      cursor: crosshair;
    }
    /* The two thumbs sit on colour, not on a surface: a disc in one tone inside a ring in the
       other shows on any of it. */
    .sch-editor [data-part='gradient-thumb'],
    .sch-editor [data-part='hue-slider'] [data-part='thumb'] {
      width: 14px;
      height: 14px;
      border: 2px solid var(--demo-surface);
      border-radius: 9999px;
      background: var(--demo-surface);
      box-shadow: 0 0 0 1px var(--demo-fg);
    }
    .sch-editor [data-part='hue-slider'] {
      position: relative;
      display: block;
      height: 12px;
      margin-top: 10px;
      border-radius: 9999px;
      overflow: hidden;
    }
    /* The strip clips its input, so the strip shows the input's focus. */
    .sch-editor [data-part='hue-slider'] [data-part='input'] {
      width: 100%;
      height: 12px;
      margin: 0;
      cursor: pointer;
      appearance: none;
      background: transparent;
      outline: 2px solid transparent;
    }
    /* One rule per engine: a selector list with a -moz- pseudo-element is dropped whole by
       Chrome, and vice versa. */
    .sch-editor [data-part='hue-slider'] [data-part='input']::-webkit-slider-thumb {
      appearance: none;
      width: 0;
      height: 0;
      border: 0;
      background: transparent;
    }
    .sch-editor [data-part='hue-slider'] [data-part='input']::-moz-range-thumb {
      width: 0;
      height: 0;
      border: 0;
      background: transparent;
    }
    .sch-editor [data-part='hue-slider'] [data-part='input']::-webkit-slider-runnable-track {
      background: transparent;
    }
    .sch-editor [data-part='hue-slider'] [data-part='input']::-moz-range-track {
      background: transparent;
    }
    .sch-editor [data-part='input-row'] {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-top: 10px;
    }
    .sch-editor [data-part='preview'] {
      width: 28px;
      height: 28px;
      flex-shrink: 0;
      border: 1px solid var(--demo-line);
      border-radius: var(--demo-radius);
    }
    .sch-editor [data-part='hex-input'] {
      flex: 1;
      min-width: 0;
      padding: 5px 8px;
      border: 1px solid var(--demo-line-strong);
      border-radius: var(--demo-radius);
      background: var(--demo-surface);
      color: var(--demo-fg);
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 12px;
    }
    .sch-editor [data-part='swatches'] {
      margin-top: 10px;
    }
    .sch-editor [data-part='swatches'] [data-empty-tortilla-component-name='toggle-group'] {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }
    /* A swatch is its colour inside a gap and a thin ring; the picked one has a thick ring. */
    .sch-editor [data-part='swatches'] button {
      width: 24px;
      height: 24px;
      padding: 0;
      border: 2px solid var(--demo-surface);
      border-radius: 9999px;
      box-shadow: 0 0 0 1px var(--demo-line-strong);
      cursor: pointer;
    }
    .sch-editor [data-part='swatches'] button:hover {
      transform: scale(1.1);
    }
    .sch-editor [data-part='swatches'] button[aria-checked='true'] {
      box-shadow: 0 0 0 2px var(--demo-fg);
    }
    /* Focus: one outline for every control the dialog adds. */
    .sch-editor .btn:focus-visible,
    .sch-editor .colour-trigger:focus-visible,
    .sch-editor [data-part='close-button']:focus-visible,
    .sch-editor [data-part='input-wrapper']:focus-within,
    .sch-editor empty-tortilla-date-time-picker button:focus-visible,
    .sch-editor empty-tortilla-rich-text [data-part='toolbar'] button:focus-visible,
    .sch-editor empty-tortilla-rich-text [data-part='editor']:focus-visible,
    .sch-editor [data-part='gradient']:focus-visible,
    .sch-editor [data-part='hue-slider']:focus-within,
    .sch-editor [data-part='hex-input']:focus-visible,
    .sch-editor [data-part='swatches'] button:focus-visible {
      outline: 2px solid var(--demo-ring);
      outline-offset: 2px;
    }
    /* The open button sits inside the field box: its ring is inset, and the box drops its
       own meanwhile. */
    .sch-editor empty-tortilla-date-time-picker [data-part='open-button']:focus-visible {
      outline-offset: -2px;
    }
    .sch-editor [data-part='input-wrapper']:has([data-part='open-button']:focus-visible) {
      outline-color: transparent;
    }
    @media (min-width: 640px) {
      .sch-editor
        [data-empty-tortilla-component-name='dialog']
        > [data-part='overlay']
        > [data-part='panel'] {
        padding: 24px;
      }
      .sch-editor .body {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
      .sch-editor .wide {
        grid-column: span 2;
      }
      .sch-editor empty-tortilla-date-time-picker [data-part='panel'] {
        flex-direction: row;
      }
      .sch-editor empty-tortilla-date-time-picker [data-part='calendar-section'] {
        padding: 12px;
        border-bottom: 0;
        border-inline-end: 1px solid var(--demo-line);
      }
      .sch-editor empty-tortilla-date-time-picker [data-part='time-section'] {
        width: 128px;
        height: auto;
      }
    }
    @media (prefers-reduced-motion: no-preference) {
      .sch-editor [data-part='swatches'] button {
        transition: transform 0.12s ease;
      }
    }
  </style>
`;

const CSS_EDITOR = {
  title: {},
  dialog: {},
  picker: {},
  richText: {},
  color: {
    fieldLabel: 'colour-label',
    triggerClass: 'colour-trigger',
    outerClass: 'colour',
  },
  field: 'wide',
  body: 'body',
  actions: 'actions',
  cancelBtn: 'btn',
  saveBtn: 'btn btn-primary',
  toolbarBtn: '',
};

/**
 * Click an event to edit it — the same editor as the Tailwind story, in plain CSS. The scheduler only reports the click; the page opens a dialog with
 * start and end pickers, a colour and a description where `@` mentions people. Save writes the
 * changes back into the page's own `events` array and the grid redraws from it; Cancel leaves
 * the event as it was.
 */
export const CSSEditInDialog: Story = {
  name: 'CSS — Edit in a dialog',
  // No Tailwind at all: these rules are the whole design, ready to paste into your own
  // stylesheet.
  parameters: { tailwind: false },
  args: {
    view: 'week',
    startHour: 0,
    endHour: 24,
    movable: true,
    events: EDITABLE_EVENTS,
    outerClass: 'sch-demo',
  },
  render: (args) => html`
    ${SCHEDULER_CSS} ${EDITOR_CSS}
    <div class="sch-editor" data-sch ${morning()} @emptyTortillaSchedulerChange=${morningOnChange}>
      ${render({
        ...args,
        onEmptyTortillaSchedulerEventClick: (e: CustomEvent) => {
          openEditor(e);
          args.onEmptyTortillaSchedulerEventClick(e);
        },
      })}
      ${renderEditor(CSS_EDITOR, EDITOR_TOOLBAR)}
    </div>
  `,
  play: inTestRunner(async (ctx) => {
    await editorPlay(ctx);
    expect(
      getComputedStyle(
        ctx.canvasElement.querySelector('empty-tortilla-dialog [data-part="panel"]')!,
      ).borderRadius,
    ).toBe('12px');
  }),
};
