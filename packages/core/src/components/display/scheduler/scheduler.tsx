import {
  Component,
  Element,
  Event,
  EventEmitter,
  Listen,
  Method,
  Prop,
  State,
  Watch,
  h,
} from '@stencil/core';
import { startPointerDrag } from '../../../utils/drag';
import { hasModifier } from '../../../utils/keys';
import { quoteSelectorValue } from '../../../utils/selector';
import { inlineArrowKeys } from '../../../utils/direction';
import { fillTemplate, formatCount, type CountTemplate } from '../../../utils/format';
import { formatNumber } from '../../../utils/number-format';
import { SrStatus, nextAnnouncement } from '../../../utils/sr-status';
import { resolveLocale, weekInfo } from '../../../utils/locale';
import { uniqueId } from '../../../utils/id';
import { focusWhenReady } from '../../../utils/focusable';
import { liveAttrs, type LiveMode } from '../../../utils/live';
import { joinParts } from '../../../utils/announcer';
import { addDays, todayISO } from '../../form/calendar/calendar-utils';
import {
  DEFAULT_DURATION,
  addMinutes,
  eventDates,
  eventsOn,
  eventSpanOn,
  formatDatetime,
  formatDayHeader,
  formatTime,
  formatViewTitle,
  gridColumns,
  gridRowRange,
  gridRowSpan,
  isAllDay,
  joinDatetime,
  minutesBetween,
  toAllDay,
  toTimed,
  shiftDate,
  shiftEvent,
  slotSpan,
  splitDatetime,
  viewDays,
  type SchedulerEvent,
  type SchedulerView,
} from './scheduler-utils';

/** The detail of `emptyTortillaSchedulerEventMove`. */
export interface SchedulerEventMoveDetail {
  event: SchedulerEvent;
  start: string;
  end?: string;
  allDay?: boolean;
}

/** The detail of `emptyTortillaSchedulerChange`. */
export interface SchedulerChangeDetail {
  view: SchedulerView;
  date: string;
}

/** How long a finger rests on an event before it is picked up (the platform press-and-hold). */
const LONG_PRESS_MS = 500;
const GRABBED_LABEL =
  '{title} picked up, {start}. Use the arrow keys to move it, Enter to drop it, Escape to cancel.';
const CANCELLED_LABEL = 'Move cancelled, {title} back at {start}';
const MOVE_HINT = 'Press Space to move';
const MULTI_DAY_LABEL = '{title}, all day, {start} to {end}';
const DAY_EVENTS: CountTemplate = { one: '{count} event', other: '{count} events' };
const DAY_EVENTS_HINT: CountTemplate = {
  one: 'Press Enter to go to it',
  other: 'Press Enter to go to them',
};
const EVENT_POSITION = '{position} of {count}';

/** How long a move waits for the consumer to apply it before focus stops following it. */
const PENDING_FOCUS_MS = 10_000;

const sameMonth = (a: string, b: string) => a.slice(0, 7) === b.slice(0, 7);

/** The copy a move leaves behind, and where it is drawn (see `drawEvents`). */
interface Leaving {
  /** The event as it was before the move. */
  ev: SchedulerEvent;
  /** The date of the copy focus is on. */
  date: string;
  /** The event drawn just before it in its box; none when it is the first. */
  after?: string;
  /** Its box's position in the view: the column, or the cell of the month grid. */
  place: number;
}

/**
 * A button kept for the instant focus takes to reach its replacement: out of sight and out of
 * the layout, still focused.
 */
const LEAVING_STYLE = {
  position: 'absolute',
  opacity: '0',
  pointerEvents: 'none',
  inset: '0 auto auto 0',
};

/**
 * `empty-tortilla-scheduler` — events on a day, a week or a month, clickable and movable.
 *
 * The display counterpart of the picker `empty-tortilla-calendar`, which it composes for the
 * month view. Events are data (`events`), never DOM: the component draws them, announces
 * them, lets the user click and move them, and *emits* — it does not edit the array. Update
 * `events` in the `emptyTortillaSchedulerEventMove` handler and the move shows; ignore it and the
 * event snaps back.
 *
 * ```html
 * <empty-tortilla-scheduler view="week" date="2026-04-15" movable></empty-tortilla-scheduler>
 * <script>
 *   el.events = [{ id: '1', title: 'Design review', start: '2026-04-15T09:00', end: '2026-04-15T10:00' }];
 *   el.addEventListener('emptyTortillaSchedulerEventMove', (e) => { … update events … });
 * </script>
 * ```
 *
 * ## Keyboard: the days are one Tab stop, Enter goes to their events
 * The APG grid model, in all three views. The days are the grid's one Tab stop: a month cell's
 * day (the composed calendar's own model — the arrows across days, RTL-aware, Home/End to the
 * week's ends, PageUp/PageDown by month, Shift+PageUp/PageDown by year), or a week or day
 * column's header (the inline arrows across days, RTL-aware, Home/End to the week's first and
 * last day, PageUp/PageDown to the same day of the previous or next week — a day back or on in
 * the day view). An arrow or a page onto a day the view does not show moves the view to it, as
 * the calendar pages its month (`emptyTortillaSchedulerChange` fires, the title follows).
 *
 * A day with events says so after its name, as its description: how many (`dayEventsLabel`,
 * "3 events") and how to reach them (`dayEventsHint`, "Press Enter to go to them"; "… to it" on
 * a day with one), as one text with a pause between ("3 events. Press Enter to go to them").
 * Enter or F2
 * on it moves focus to its first event. A day's events are a roving tabindex: the focused one is
 * the Tab stop while focus is among them, Up/Down and the inline arrows go to the previous and
 * next, Home/End to the first and last, and Escape or F2 goes back to the day. Each says where
 * it sits after its name ("2 of 3", `eventPositionLabel`), then `moveHint` when it moves, as one
 * text ("2 of 3. Press Space to move"). Tab
 * from an event leaves the grid and Shift+Tab goes back to its day; once focus has left the
 * events, the day is the only stop again. Enter on a day without events, Space on any day, and
 * a click select the date, as before (`emptyTortillaSchedulerDateSelect`).
 *
 * A multi-day event is drawn once per date, and each copy is one of its own date's events
 * only. A keyboard move keeps focus on the copy that was held, on the day it landed on, and
 * that day becomes the grid's day (Escape returns there); after a drag, focus goes to the copy
 * on the day it was dropped on.
 *
 * On a touch screen reader a double-tap is a click (a date selection), and no gesture sends
 * Enter to a day. The events stay in the page, right after their day: the roving tabindex only
 * takes them out of the Tab order, never out of the accessibility tree, so the reader's own
 * swipe from a day reaches its events, as browsing does on a desktop.
 *
 * ## The week and day views are a grid
 * As the month view's calendar is a table, the time grid is an ARIA grid (`role="grid"`, named
 * by the view's range, "Apr 12 – 18, 2026"): a header row (`header-row`) of column headers
 * (`column-header`), each holding its day's button, then a row of days (`days-row`), one cell
 * per day (`day-column`) holding its all-day cell, its slots and its events. Orca switches to
 * focus mode inside a grid, so the arrows, Enter and Escape reach the day stop and the events
 * in a day; in a group of buttons, as this once was, it stayed in browse mode and the arrows
 * moved its own cursor. NVDA (and JAWS) switch only when the focused element itself is a cell,
 * and a day is a button inside one: so the grid sits in a `role="application"` wrapper named
 * like it (as the month view's calendar wraps its grids), the role that hands the keys to the
 * widget in every reader. The wrapper is `display: contents`: no box, no change of layout. A reader's table commands walk the days by column
 * header, and the touch readers swipe through header, cell and events in reading order. The
 * all-day and hour labels are `aria-hidden`: they are layout, and every event says whether it
 * is all day and when. The rows and cells are `display: contents`, so every part stays the
 * item of the one CSS grid the view always was, placed by its own grid column and row:
 * stylesheets, the drop targets and the drag are unchanged.
 *
 * ## Moving an event has two routes
 * A pointer drag onto another day cell, all-day cell or time slot; or the keyboard on the
 * focused event. The keyboard route has a grab mode, so an arrow key pressed to scroll never
 * reschedules anything: Space picks the event up (`grabbedLabel` is announced), then the inline
 * arrows move it a day (RTL-aware), Up/Down a week in the month view and one slot in the week
 * and day views; Enter or Space drops it where it is, and Escape puts it back where it was
 * picked up. Enter on an event that is not picked up clicks it, as on any button. Every movable
 * event is described by `moveHint`. Both routes emit the same `emptyTortillaSchedulerEventMove`
 * with the event, its new `start` and `end` (duration kept), and the move is announced
 * (`movedLabel`; `cancelledLabel` for Escape, whose move goes back to the start).
 *
 * The move is announced once it is applied — once `events` holds the event where it was moved
 * — and through the channel a screen reader cannot lose. An applied move usually draws the
 * event in another cell: a new button, which gets focus, and every reader announces a focus
 * change, discarding a live message queued just before it. So when focus goes to a new button,
 * the move's message is that button's description (`[data-part="move-note"]`, hidden, read
 * with its name on focus: "Team lunch, Apr 16, 12:00 PM to 1:00 PM, Team lunch moved to
 * Apr 16, 12:00 PM"), and the live status says nothing; when focus stays where it was (the same
 * button, moved within its day, or focus outside the scheduler), the status says it. The
 * description goes back to `moveHint` when focus leaves the button or the event is dropped. A
 * refused move is not announced. While an event is picked up it is described by nothing but
 * that message — no "Press Space to move" — since `grabbedLabel`, announced on Space, already
 * gave the keys.
 *
 * Focus goes from the old button straight to the new one, never through `<body>`: a focused
 * element that is removed sends focus to the document, and every reader announces that
 * ("leaving table, leaving region, Calendar, region …") before the new button. So when an
 * applied move draws the event in another cell (another day, or between the all-day row and
 * the time grid), the focused copy is kept for that render, out of sight (`data-leaving`,
 * `opacity: 0`, out of the layout), the new copy takes focus from it, and it goes. The copy is
 * drawn where it was — in the same box, after the same event — because an element the
 * renderer moves loses focus as a removed one does.
 *
 * The same holds when the view itself moves. A column (and a cell of the month's grid) is one
 * element whatever date it shows, so a move that takes the event into another week or month
 * keeps the copy in its box through the change, with the day's other events beside it (all out
 * of sight for that one render), and a key that takes a column header past the view's edge
 * (an arrow, PageUp/PageDown) keeps that header in its column until the new day's has focus.
 *
 * A mouse drag starts once the pointer has moved 4 px. On touch (and pen) a swipe over an
 * event scrolls the grid as anywhere else; the event is picked up by a press and hold
 * (500 ms without moving), shows `data-state="dragging"`, and from then on the finger drags it
 * and the page stays put. A drag the browser cancels drops nothing.
 *
 * An event also crosses between the all-day row and the time grid, by both routes: a timed
 * event dropped on an all-day cell becomes all-day on that day (Up from the top row does the
 * same), and an all-day event dropped on a slot becomes timed there, one hour long (Down
 * from the all-day row puts it at the first visible hour). Such a move carries `allDay` in
 * the event detail — apply it with `start` and `end`, since an event flagged `allDay: true`
 * would otherwise stay on the all-day row whatever its new `start` says. In the month view
 * an event moves by days only.
 *
 * A keyboard move never takes the event out of sight: Down stops at the last visible slot (as
 * Up converts at the first), and a move onto a day the view does not show moves the view with
 * it once applied (`date` follows, `emptyTortillaSchedulerChange` fires). Focus stays on the moved event
 * once `events` holds its new position — applied in the handler or later, after a server check.
 * A refused move leaves the view and the focus as they were, and a move applied after the user
 * has focused something else does not take focus back.
 *
 * ## The month view is the calendar
 * `empty-tortilla-calendar` with its navigation hidden, `renderDay` supplying the events and
 * `dayDescription` the day's count and hint, so its keyboard model (one Tab stop, arrows across
 * days) and locale handling carry over. The scheduler adds only Enter and F2 on a day with
 * events, taken before the calendar sees them; every other key, and every other calendar, is
 * the calendar's own. Its Tab stop follows the scheduler's day (the day an event moved to, the
 * day Escape returns to), and a day the calendar pages to takes the scheduler's `date` with it.
 * A day click there — and on a week/day column header — emits `emptyTortillaSchedulerDateSelect`;
 * switching to the day view from it is the consumer's call.
 *
 * ## Read-only
 * `readonly` is the wall calendar: events stay clickable and the views switch, but nothing
 * moves and a day click selects nothing. It is what a month "display" is — there is no
 * separate component for one.
 *
 * ## Slots
 * - `previous-icon` / `next-icon` — an icon for the previous / next button, in place of the
 *   `previousLabel` / `nextLabel` text; the buttons keep those labels as their `aria-label`
 *
 * ## Styling
 * - **Tailwind**: `outerClass`, `titlebarClass`, `titleClass`, `toolbarClass`, `navClass`,
 *   `navButtonClass`, `viewsClass`, `viewButtonClass`, `monthClass`, `calendarClass`,
 *   `monthGridClass`, `monthWeekdayClass`, `monthDayCellClass`, `monthDayButtonClass`,
 *   `monthDayContentClass`, `timeGridClass`, `dayHeaderClass`, `allDayLabelClass`,
 *   `allDayCellClass`, `timeLabelClass`, `slotClass`, `eventClass`
 * - **State CSS**: `[data-empty-tortilla-component-name="scheduler"][data-view="day"|"week"|"month"]`, `[readonly]`;
 *   `[data-part="event"][data-state="default"|"readonly"|"dragging"]`, `[data-all-day]`,
 *   `[data-continued]` / `[data-continues]` (a multi-day event's copies after its first date /
 *   before its last — a timed one that crosses midnight is drawn on every date it covers),
 *   `[data-leaving]` (what a move or a change of week leaves — an event's copy, the events
 *   beside it, a column header — for the instant focus takes to reach the new one),
 *   `[data-color]` with `--empty-tortilla-event-color` set to the event's `color` (tint from
 *   it: `background: color-mix(in srgb, var(--empty-tortilla-event-color) 18%, white)`);
 *   `[data-part="slot"][data-hour-start]`; `[data-drop-target]` on the cell or slot under a drag;
 *   `[data-today]` on the day header and column; `[data-part="view-button"][aria-pressed]`
 *
 * The time grid is one CSS grid (`auto` for the time column, one `1fr` per day, one row per
 * slot); slot height is the stylesheet's (`[data-part="slot"] { min-height: … }`).
 * @part titlebar - Title row
 * @part title - The current month, week span or day (`aria-live`)
 * @part toolbar - Wrapper around the composed toolbar (navigation + views, one Tab stop)
 * @part nav - Previous / Today / Next group
 * @part previous-button - Previous
 * @part today-button - Today
 * @part next-button - Next
 * @part views - View switch group
 * @part view-button - One view button (`aria-pressed`)
 * @part month - Wrapper around the composed calendar (month view)
 * @part time-grid - The time grid (week and day views), a `role="grid"` named by the view's range
 * @part header-row - Its first `role="row"` (`display: contents`): the column headers
 * @part column-header - A day's `role="columnheader"` (`display: contents`) around its button
 * @part corner - Empty cell above the time column (`aria-hidden`)
 * @part day-header - A column's date `<button>` (the time grid's roving Tab stop)
 * @part day-description - A column header's hidden description: its events' count and the hint
 * @part all-day-label - The all-day row's label (`aria-hidden`)
 * @part all-day-cell - A column's all-day cell
 * @part time-label - An hour label in the time column (`aria-hidden`)
 * @part days-row - The grid's second `role="row"` (`display: contents`): the days
 * @part day-column - A day's `role="gridcell"` (`display: contents`): its all-day cell, slots and events
 * @part slot - One time slot
 * @part event - An event `<button>`
 * @part event-title - Its title
 * @part event-subtitle - Its `subtitle`, when it has one
 * @part event-time - Its start time (timed events, on the date it starts)
 * @part event-position - The hidden description of where an event sits among its day's events,
 *   then `moveHint` when it moves
 * @part move-note - The hidden description of the button focus moves to after a move: the
 *   move's message (see "Moving an event")
 * @part status - Screen-reader announcements
 */
@Component({
  tag: 'empty-tortilla-scheduler',
  shadow: false,
})
export class EmptyTortillaScheduler {
  @Element() host!: HTMLElement;

  /** The events to show. */
  @Prop() events: SchedulerEvent[] = [];

  /** The active view. */
  @Prop({ mutable: true, reflect: true }) view: SchedulerView = 'month';

  /** Initial view (uncontrolled). */
  @Prop() defaultView?: SchedulerView;

  /** The date the view is on (ISO `YYYY-MM-DD`); today when unset. */
  @Prop({ mutable: true, reflect: true }) date?: string;

  /** Initial date (uncontrolled). */
  @Prop() defaultDate?: string;

  /**
   * BCP 47 locale for every label. Unset: the closest `lang` attribute, then the page's, then
   * the browser's.
   */
  @Prop() locale?: string;

  /** The first day of the week, 0 = Sunday … 6 = Saturday. Unset: the locale's own. */
  @Prop() firstDayOfWeek?: number;

  /** First hour shown in the week and day views. */
  @Prop() startHour: number = 0;

  /** Hour the week and day views end at (exclusive). */
  @Prop() endHour: number = 24;

  /** Minutes per time slot. */
  @Prop() slotMinutes: number = 30;

  /** Lets events be moved, by pointer and by keyboard. */
  @Prop() movable: boolean = false;

  /**
   * A read-only schedule: events cannot be moved (whatever `movable` says) and a day or
   * column header click selects nothing. Navigation, the view switch and event clicks keep
   * working — this is a calendar to look at, not to edit. Reflected for styling.
   */
  @Prop({ reflect: true }) readonly?: boolean;

  /** Disables every control. */
  @Prop({ reflect: true }) disabled?: boolean;

  /** Accessible name of the region. */
  @Prop() label: string = 'Calendar';

  /** Accessible name of the controls toolbar. */
  @Prop() toolbarLabel: string = 'Calendar controls';

  /** Previous button text. */
  @Prop() previousLabel: string = 'Previous';

  /** Today button text. */
  @Prop() todayLabel: string = 'Today';

  /** Next button text. */
  @Prop() nextLabel: string = 'Next';

  /** Day view button text. */
  @Prop() dayLabel: string = 'Day';

  /** Week view button text. */
  @Prop() weekLabel: string = 'Week';

  /** Month view button text. */
  @Prop() monthLabel: string = 'Month';

  /** All-day row label. */
  @Prop() allDayLabel: string = 'All day';

  /** Accessible name of a timed event; `{title}`, `{start}`, `{end}`.
   * `{subtitle}` is available too (empty when the event has none).
   */
  @Prop() eventLabel: string = '{title}, {start} to {end}';

  /** Accessible name of an all-day event on one date; `{title}`, `{start}`, `{end}`, `{subtitle}`. */
  @Prop() allDayEventLabel: string = '{title}, all day, {start}';

  /**
   * Accessible name of an all-day event that covers several dates (every copy of it, one per
   * date); `{title}`, `{start}` (its first date), `{end}` (its last), `{subtitle}`. A timed event
   * that crosses midnight is named by `eventLabel`, whose start and end carry their dates.
   */
  @Prop() multiDayEventLabel: string = MULTI_DAY_LABEL;

  /** Announced after a move; `{title}`, `{start}`. */
  @Prop() movedLabel: string = '{title} moved to {start}';

  /** Announced when Space picks an event up; `{title}`, `{start}`. */
  @Prop() grabbedLabel: string = GRABBED_LABEL;

  /** Announced when Escape puts a picked-up event back; `{title}`, `{start}`. */
  @Prop() cancelledLabel: string = CANCELLED_LABEL;

  /** How to move an event with the keyboard: the description of every movable event. */
  @Prop() moveHint: string = MOVE_HINT;

  /**
   * How a day with events says so, after its name: the first part of the description of its
   * button (a month cell's day, a week or day column's header). `{count}` is the number of
   * events, in `locale`. One text, or one per plural form (`{ one, other, … }`; JSON in HTML).
   * A day without events says nothing. See "Keyboard".
   */
  @Prop() dayEventsLabel: CountTemplate = DAY_EVENTS;

  /**
   * How to reach a day's events from the day: said after `dayEventsLabel`, on every day with
   * events. One text, or one per plural form of the day's count (`{ one, other, … }`; JSON in
   * HTML), so a day with one event is not told to go to "them". An empty string says nothing.
   */
  @Prop() dayEventsHint: CountTemplate = DAY_EVENTS_HINT;

  /**
   * Where an event sits among its day's events, said after its name: `{position}` and
   * `{count}`, in `locale` ("2 of 3"). An empty string says nothing.
   */
  @Prop() eventPositionLabel: string = EVENT_POSITION;

  /** CSS class(es) on the outer element. */
  @Prop() outerClass?: string;
  /** CSS class(es) on the title row. */
  @Prop() titlebarClass?: string;
  /** CSS class(es) on the title. */
  @Prop() titleClass?: string;
  /** CSS class(es) on the composed toolbar. */
  @Prop() toolbarClass?: string;
  /** CSS class(es) on the navigation group. */
  @Prop() navClass?: string;
  /** CSS class(es) on the previous, today and next buttons. */
  @Prop() navButtonClass?: string;
  /** CSS class(es) on the view group. */
  @Prop() viewsClass?: string;
  /** CSS class(es) on each view button. */
  @Prop() viewButtonClass?: string;
  /** CSS class(es) on the month wrapper. */
  @Prop() monthClass?: string;
  /** CSS class(es) on the composed calendar's outer element. */
  @Prop() calendarClass?: string;
  /** CSS class(es) on the calendar's grid. */
  @Prop() monthGridClass?: string;
  /** CSS class(es) on the calendar's weekday headers. */
  @Prop() monthWeekdayClass?: string;
  /** CSS class(es) on the calendar's day cells. */
  @Prop() monthDayCellClass?: string;
  /** CSS class(es) on the calendar's day buttons. */
  @Prop() monthDayButtonClass?: string;
  /** CSS class(es) on the calendar's day-content wrapper (the events). */
  @Prop() monthDayContentClass?: string;
  /** CSS class(es) on the time grid. */
  @Prop() timeGridClass?: string;
  /** CSS class(es) on each day header button. */
  @Prop() dayHeaderClass?: string;
  /** CSS class(es) on the all-day row label. */
  @Prop() allDayLabelClass?: string;
  /** CSS class(es) on each all-day cell. */
  @Prop() allDayCellClass?: string;
  /** CSS class(es) on each time label. */
  @Prop() timeLabelClass?: string;
  /** CSS class(es) on each time slot. */
  @Prop() slotClass?: string;
  /** CSS class(es) on each event button. */
  @Prop() eventClass?: string;

  /**
   * How urgently a screen reader hears this component's announcements, such as an event moved by keyboard: `'polite'` (default) waits for a pause, `'assertive'` interrupts, `'off'` says nothing.
   */
  @Prop() live: LiveMode = 'polite';

  /**
   * How urgently a screen reader hears the period title after moving to another day, week or month: `'polite'` (default) waits for a pause, `'assertive'` interrupts, `'off'` says nothing.
   */
  @Prop() titleLive: LiveMode = 'polite';

  /** An event was clicked (or activated by keyboard). */
  @Event() emptyTortillaSchedulerEventClick!: EventEmitter<{ event: SchedulerEvent }>;

  /**
   * An event was moved; `start`/`end` are where it should now be. `allDay` is present when
   * the move took the event across the all-day row and the time grid. Update `events` to apply.
   */
  @Event() emptyTortillaSchedulerEventMove!: EventEmitter<SchedulerEventMoveDetail>;

  /** A day was clicked, in the month grid or a column header. */
  @Event() emptyTortillaSchedulerDateSelect!: EventEmitter<{ date: string }>;

  /**
   * The user changed the view or the date: the view buttons, previous, today or next, an arrow
   * key that took focus to a day the view did not show, or a keyboard move the view followed.
   * Setting `view` or `date`, or calling a method, fires nothing.
   */
  @Event() emptyTortillaSchedulerChange!: EventEmitter<SchedulerChangeDetail>;

  @State() private message = '';
  @State() private draggingId?: string;

  /**
   * The event a move asked to keep focus on, and where: resolved once `events` holds it at that
   * `start` (the consumer may apply the move later than the next render, or refuse it), dropped
   * when focus goes anywhere else or after `PENDING_FOCUS_MS`.
   */
  private pendingFocus?: {
    id: string;
    start: string;
    date: string;
    at: number;
    text: string;
    /** The event as it was before the move: what its leaving copy is drawn from. */
    from: SchedulerEvent;
  };
  /**
   * The copy a move leaves behind (the event as it was, on the date of the focused copy), kept
   * in the DOM, out of sight, until focus is on the copy the move drew: the focused button is
   * never removed under focus (see "Moving an event").
   */
  @State() private leaving?: Leaving;
  /**
   * The column header that held focus when a key moved the view past its edge, kept out of
   * sight in its own column until focus is on the new day's header (see "Keyboard").
   */
  @State() private leavingHeader?: { date: string; column: number };
  /** Stops waiting for the new copy to be drawn (the month view's calendar draws it). */
  private stopHandOver?: () => void;
  /**
   * The message of an applied move, as the description of the event's button on `date` — the
   * button focus is about to move to (see the class doc). Cleared when focus leaves it.
   */
  @State() private note?: { id: string; date: string; text: string };
  private noteId = uniqueId('scheduler-move-note');
  /**
   * The event Space picked up, where it was then (Escape puts it back there), and the date of
   * the copy that was picked up (focus comes back to that copy).
   */
  @State() private grab?: {
    id: string;
    start: string;
    end?: string;
    allDay: boolean;
    date: string;
  };
  /** The day that is the grid's one Tab stop, and where Escape from its events goes back to. */
  @State() private focusDay?: string;
  /**
   * The composed calendar's `focusedDate`: where the scheduler puts its Tab stop — the view's
   * date (set, navigated to, or a view switch), or the day of an event that took focus. It
   * changes only when the scheduler moves the stop, never to echo the calendar's own arrows or
   * paging: the calendar is ahead of any render that would echo them, and an echo a key press
   * behind would pull its Tab stop (and its month) back.
   */
  @State() private calendarDay?: string;
  /** The date is following the calendar's own paging: its Tab stop is already there. */
  private followingCalendar = false;
  /** The event (its copy on one date) that holds the Tab stop while focus is among a day's events. */
  @State() private activeEvent?: { id: string; date: string };
  /** A day the arrows moved to in a view that did not show it: focused once that view renders. */
  private dayFocusPending = false;
  private descId = uniqueId('scheduler-desc');
  private dragMoved = false;
  private dropEl: Element | null = null;

  componentWillLoad() {
    if (this.defaultView !== undefined) this.view = this.defaultView;
    if (!this.date) this.date = this.defaultDate ?? todayISO();
    this.calendarDay = this.date;
  }

  /** A new date — any but the one the calendar paged to itself — takes the calendar's stop with it. */
  @Watch('date')
  onDateChange(date?: string) {
    if (!this.followingCalendar) this.calendarDay = date;
  }

  /** A new view draws a new calendar, from the view's date. */
  @Watch('view')
  onViewChange() {
    this.calendarDay = this.currentDate;
  }

  /** A move being applied: focus hands over without passing through `<body>`. */
  @Watch('events')
  onEventsChange() {
    this.prepareHandOver();
  }

  /** Whether `events` holds the pending move: the event on the day and minute it was moved to. */
  private moveApplied(pending: { id: string; start: string }): SchedulerEvent | undefined {
    // The consumer may echo the datetime in another spelling ('…T09:00:00'): compare day and minute.
    const want = splitDatetime(pending.start);
    return (this.events ?? []).find((ev) => {
      if (ev.id !== pending.id) return false;
      const got = splitDatetime(ev.start);
      return got.date === want.date && got.minutes === want.minutes;
    });
  }

  /**
   * Before the render that draws an applied move (see "Moving an event"). When the focused
   * copy will not be in that render — its event left that date, or that row (the all-day row or
   * the time grid) — the browser would move focus to `<body>` as it goes, and every reader
   * announces that ("leaving table, leaving region …") before the new copy takes focus. So the
   * copy is drawn once more, out of sight (`data-leaving`), and the move's message is put on the
   * new copy now, so `componentDidRender` can focus it straight from the old one.
   */
  private prepareHandOver() {
    const pending = this.pendingFocus;
    if (!pending || typeof document === 'undefined') return;
    const active = document.activeElement as HTMLElement | null;
    if (!active || !this.host.contains(active)) return;
    if (active.getAttribute('data-part') !== 'event') return;
    if (active.getAttribute('data-event-id') !== pending.id) return;
    const date = active.getAttribute('data-date');
    const ev = this.moveApplied(pending);
    if (!date || !ev) return;
    // Still drawn on that date, in the same row: the same button, which keeps focus itself.
    const span = eventDates(ev);
    const onDate = date >= span.first && date <= span.last;
    const sameRow = this.currentView === 'month' || isAllDay(ev) === isAllDay(pending.from);
    if (onDate && sameRow) return;
    // Where the copy is, so that it is drawn again exactly there: after the same event, in the
    // same box. Drawn anywhere else, the renderer would move its element, and a moved element
    // loses focus as a removed one does.
    let before = active.previousElementSibling;
    while (before && before.getAttribute('data-part') === 'event-position')
      before = before.previousElementSibling;
    const after =
      before?.getAttribute('data-part') === 'event'
        ? (before.getAttribute('data-event-id') ?? undefined)
        : undefined;
    const boxes =
      this.currentView === 'month' ? '[data-part="day-cell"]' : '[data-part="day-column"]';
    const box = active.closest(boxes);
    const place = box ? Array.from(this.host.querySelectorAll(boxes)).indexOf(box) : -1;
    this.leaving = { ev: pending.from, date, after, place };
    this.note = { id: pending.id, date: pending.date, text: pending.text };
  }

  /** Focus is on the copy the move drew: the leaving copy goes. */
  private endHandOver() {
    this.stopHandOver?.();
    this.stopHandOver = undefined;
    if (this.leaving) this.leaving = undefined;
  }

  componentDidRender() {
    if (this.dayFocusPending) {
      this.dayFocusPending = false;
      // Straight from the header that was kept for this render to the new day's.
      if (this.focusDay) this.dayButton(this.focusDay)?.focus();
      if (this.leavingHeader) this.leavingHeader = undefined;
    }
    const pending = this.pendingFocus;
    if (!pending) return;
    if (Date.now() - pending.at > PENDING_FOCUS_MS) {
      this.pendingFocus = undefined;
      return;
    }
    // Not applied yet (or refused): the event is still where it was — wait for `events`.
    const want = splitDatetime(pending.start);
    if (!this.moveApplied(pending)) return;
    // Focus is somewhere the user put it, outside the scheduler: leave it there, and say it.
    const active = document.activeElement;
    if (active && active !== document.body && !this.host.contains(active)) {
      this.pendingFocus = undefined;
      this.say(pending.text);
      return;
    }
    // Applied onto a day the view does not show: the view follows the event, focus after that
    // render. (Once the view's date is that day it is on its way: the month's calendar draws
    // it in a render of its own, and the hand-over below waits for it.)
    if (!this.isShown(pending.date) && this.currentDate !== pending.date) {
      this.navigate(pending.date);
      return;
    }
    // The copy in the day the held copy landed on (a multi-day event is drawn once per date).
    const selector = `[data-part="event"][data-event-id=${quoteSelectorValue(pending.id)}]:not([data-leaving])`;
    const find = () =>
      this.host.querySelector<HTMLElement>(
        `${selector}[data-date=${quoteSelectorValue(pending.date)}]`,
      ) ??
      this.host.querySelector<HTMLElement>(`${selector}[data-date="${want.date}"]`) ??
      this.host.querySelector<HTMLElement>(selector);
    if (this.leaving) {
      // The old copy holds focus until the new one is drawn: in the week and day views it is
      // drawn by this render, in the month view by the composed calendar's own render, still
      // to come — focused the moment it is there, before that frame paints.
      const drawn = () =>
        this.host.querySelector<HTMLElement>(
          `${selector}[data-date=${quoteSelectorValue(pending.date)}]`,
        );
      const target = drawn();
      if (target) {
        this.pendingFocus = undefined;
        target.focus();
        this.endHandOver();
      } else if (!this.stopHandOver)
        this.stopHandOver = focusWhenReady(() => (this.pendingFocus ? drawn() : false), {
          root: this.host,
        });
      return;
    }
    const button = find();
    if (!button) return;
    if (button === active) {
      // Focus never left the button: no focus announcement will carry it, the status does.
      this.pendingFocus = undefined;
      this.say(pending.text);
      return;
    }
    // Focus moves to a new button: its focus announcement carries the message, as its
    // description, which a queued live message would not survive. Rendered first, then focus.
    const date = button.getAttribute('data-date') ?? want.date;
    const note = this.note;
    if (!note || note.id !== pending.id || note.date !== date || note.text !== pending.text) {
      this.note = { id: pending.id, date, text: pending.text };
      return;
    }
    this.pendingFocus = undefined;
    button.focus();
    this.endHandOver();
  }

  /** A message for the live status; a repeat of the last one is still read. */
  private say(text: string) {
    this.note = undefined;
    this.message = nextAnnouncement(this.message, text);
  }

  /**
   * Focus that lands anywhere but the event being moved — in the scheduler or out — ends the
   * wait for it. Focus is also what the roving Tab stops follow (see "Keyboard"): an event
   * focused is the stop among its day's events, and its day the grid's; anything else focused
   * puts the events back out of the Tab order.
   */
  @Listen('focusin', { target: 'document' })
  onFocusIn(e: FocusEvent) {
    const target = e.target as HTMLElement | null;
    const inside = !!target && this.host.contains(target);
    const button = inside ? target?.closest?.('[data-part="event"]') : null;
    const id = button?.getAttribute('data-event-id') ?? undefined;
    const date = button?.getAttribute('data-date') ?? undefined;
    // Focus reached the copy a move drew (or went anywhere else): the leaving copy goes.
    if (this.leaving && !button?.hasAttribute('data-leaving')) {
      if (this.pendingFocus && id === this.pendingFocus.id) this.pendingFocus = undefined;
      this.endHandOver();
    }
    if (this.pendingFocus && id !== this.pendingFocus.id) this.pendingFocus = undefined;
    // Focus moved to anything else: the picked-up event stays where it was put.
    if (this.grab && id !== this.grab.id) this.grab = undefined;
    // The note belongs to the button focus was moved to; anywhere else, it has been heard.
    const note = this.note;
    if (note && (id !== note.id || date !== note.date)) this.note = undefined;
    if (id !== undefined && date) {
      this.setActiveEvent({ id, date });
      this.setFocusDay(date);
      if (
        this.currentView === 'month' &&
        sameMonth(date, this.currentDate) &&
        this.calendarDay !== date
      )
        this.calendarDay = date;
      return;
    }
    this.setActiveEvent(undefined);
    const day = inside && target ? this.dayAt(target) : undefined;
    if (!day) return;
    this.setFocusDay(day.date);
    // The calendar paged itself to show the day (an arrow or PageDown past the month's edge):
    // the view follows it, title and all. A neighbouring month's day drawn in this grid does not.
    if (this.currentView === 'month' && !day.outside && !sameMonth(day.date, this.currentDate)) {
      this.followingCalendar = true;
      this.navigate(day.date);
      this.followingCalendar = false;
    }
  }

  /**
   * The event copy that holds the Tab stop, or none. Written to the DOM at once as well as to
   * state: a Tab pressed before the next render must already find the stops where they are.
   */
  private setActiveEvent(next: { id: string; date: string } | undefined) {
    const prev = this.activeEvent;
    if (prev?.id === next?.id && prev?.date === next?.date) return;
    this.host
      .querySelectorAll('[data-part="event"][tabindex="0"]')
      .forEach((el) => el.setAttribute('tabindex', '-1'));
    if (next)
      this.host
        .querySelector(
          `[data-part="event"][data-event-id=${quoteSelectorValue(next.id)}][data-date=${quoteSelectorValue(next.date)}]:not([data-leaving])`,
        )
        ?.setAttribute('tabindex', '0');
    this.activeEvent = next;
  }

  /** The grid's day; in the week and day views written to the headers at once, as the events are. */
  private setFocusDay(date: string) {
    if (this.focusDay === date) return;
    this.focusDay = date;
    if (this.currentView === 'month') return;
    const headers = Array.from(this.host.querySelectorAll('[data-part="day-header"]'));
    if (!headers.some((el) => el.getAttribute('data-date') === date)) return;
    for (const el of headers)
      el.setAttribute('tabindex', el.getAttribute('data-date') === date ? '0' : '-1');
  }

  /** The day a focused element is, when it is one: a month cell's day or a column's header. */
  private dayAt(el: HTMLElement): { date: string; outside: boolean } | undefined {
    const part = el.getAttribute?.('data-part');
    if (part === 'day-header') {
      const date = el.getAttribute('data-date');
      return date ? { date, outside: false } : undefined;
    }
    if (part !== 'day-button') return undefined;
    const cell = el.closest?.('[data-part="day-cell"]');
    const date = cell?.getAttribute('data-date');
    return date
      ? { date, outside: cell?.getAttribute('data-outside-month') === 'true' }
      : undefined;
  }

  /**
   * Enter or F2 on a month cell's day with events: to its events, before the composed calendar
   * takes the key as a pick. Captured on the host, so the calendar's own model is untouched for
   * every other day and every other calendar.
   */
  @Listen('keydown', { capture: true })
  onDayKeyDownCapture(e: KeyboardEvent) {
    if (this.currentView !== 'month' || this.disabled) return;
    if ((e.key !== 'Enter' && e.key !== 'F2') || hasModifier(e, [])) return;
    const target = e.target as HTMLElement | null;
    if (!target || target.getAttribute?.('data-part') !== 'day-button') return;
    const day = this.host.contains(target) ? this.dayAt(target) : undefined;
    if (!day || !this.enterEvents(day.date)) return;
    e.preventDefault();
    e.stopPropagation();
  }

  // ─── Public API ─────────────────────────────────────────────────────────────

  /** Step forwards: a day, a week or a month. Fires no event. */
  @Method()
  async next(): Promise<void> {
    this.navigate(shiftDate(this.currentDate, this.currentView, 1), false);
  }

  /** Step backwards. Fires no event. */
  @Method()
  async previous(): Promise<void> {
    this.navigate(shiftDate(this.currentDate, this.currentView, -1), false);
  }

  /** Jump to today. Fires no event. */
  @Method()
  async today(): Promise<void> {
    this.navigate(todayISO(), false);
  }

  /** Show a date. Fires no event. */
  @Method()
  async goTo(date: string): Promise<void> {
    this.navigate(date, false);
  }

  /** Switch view. Fires no event. */
  @Method()
  async setView(view: SchedulerView): Promise<void> {
    this.switchView(view, false);
  }

  // ─── Helpers ────────────────────────────────────────────────────────────────

  private get currentView(): SchedulerView {
    return this.view ?? 'month';
  }

  private get currentDate(): string {
    return this.date ?? todayISO();
  }

  /** `moveHint`; an empty one turns the description off. */
  private get hint(): string {
    return this.moveHint ?? MOVE_HINT;
  }

  private get slot(): number {
    return this.slotMinutes ?? 30;
  }

  /** The locale every label speaks: the prop, else the page's. */
  private get resolvedLocale(): string {
    return resolveLocale(this.host, this.locale);
  }

  /** The first day of the week: the prop, else the locale's. */
  private get firstDay(): number {
    const own = this.firstDayOfWeek;
    if (typeof own === 'number' && Number.isInteger(own) && own >= 0 && own <= 6) return own;
    return weekInfo(this.resolvedLocale).firstDay;
  }

  private navigate(date: string, user = true) {
    if (date === this.currentDate) return;
    this.date = date;
    if (user) this.emptyTortillaSchedulerChange.emit({ view: this.currentView, date });
  }

  private switchView(view: SchedulerView, user: boolean) {
    if (view === this.currentView) return;
    this.view = view;
    if (user) this.emptyTortillaSchedulerChange.emit({ view, date: this.currentDate });
  }

  private canMove(ev: SchedulerEvent): boolean {
    return Boolean(this.movable) && !ev.readonly && !this.disabled && !this.readonly;
  }

  /** `from`: the date of the copy being moved, which focus follows by the same number of days. */
  private moveEvent(ev: SchedulerEvent, days: number, minutes: number, from?: string) {
    if (!days && !minutes) return;
    const next = shiftEvent(ev, days, minutes);
    this.applyMove(ev, next, undefined, from === undefined ? undefined : addDays(from, days));
  }

  /** A timed event onto the all-day row, or an all-day one into the grid at `minutes`. */
  private convertEvent(ev: SchedulerEvent, date: string, minutes?: number) {
    const allDay = minutes === undefined;
    this.applyMove(
      ev,
      { ...(allDay ? toAllDay(date) : toTimed(ev, date, minutes)), allDay },
      undefined,
      date,
    );
  }

  /**
   * `focusDate`: the date whose copy of the event focus goes to once the move is applied (the
   * day the held copy landed on), kept within the event's new dates; its first date by default.
   */
  private applyMove(
    ev: SchedulerEvent,
    next: { start: string; end?: string; allDay?: boolean },
    label: string = this.movedLabel ?? '{title} moved to {start}',
    focusDate?: string,
  ) {
    const { start, end, allDay } = next;
    if (start === ev.start && end === ev.end && allDay === undefined) return;
    // Announced once applied, by the status or as the moved button's description (class doc).
    const text = fillTemplate(label, {
      title: ev.title,
      subtitle: ev.subtitle ?? '',
      start: formatDatetime(start, this.resolvedLocale),
    });
    const span = eventDates({ ...ev, start, end, ...(allDay === undefined ? {} : { allDay }) });
    const date =
      focusDate === undefined
        ? span.first
        : focusDate < span.first
          ? span.first
          : focusDate > span.last
            ? span.last
            : focusDate;
    this.pendingFocus = { id: ev.id, start, date, at: Date.now(), text, from: ev };
    this.emptyTortillaSchedulerEventMove.emit({
      event: ev,
      start,
      end,
      ...(allDay === undefined ? {} : { allDay }),
    });
    // A move onto a day the view does not show moves the view once it is applied (componentDidRender).
  }

  /** Whether the current view draws `date`: its days, or the month grid's cells (outside days too). */
  private isShown(date: string): boolean {
    if (this.currentView !== 'month')
      return viewDays(this.currentDate, this.currentView, this.firstDay).includes(date);
    return !!this.host.querySelector(`[data-part="day-cell"][data-date="${date}"]`);
  }

  // ─── The roving Tab stops (see "Keyboard") ─────────────────────────────────

  /** The month view's day the calendar keeps as its Tab stop (see `calendarDay`). */
  private get calendarFocus(): string {
    return this.calendarDay ?? this.currentDate;
  }

  /** The week or day view's column header that is the Tab stop. */
  private rovingDay(days: string[]): string {
    const day = this.focusDay;
    if (day && days.includes(day)) return day;
    return days.includes(this.currentDate) ? this.currentDate : days[0];
  }

  /** A day's own button: a month cell's day, or a week or day column's header. */
  private dayButton(date: string): HTMLElement | null {
    const at = `[data-date=${quoteSelectorValue(date)}]`;
    return this.currentView === 'month'
      ? this.host.querySelector<HTMLElement>(`[data-part="day-cell"]${at} [data-part="day-button"]`)
      : this.host.querySelector<HTMLElement>(`[data-part="day-header"]${at}`);
  }

  /** A day's events as drawn, in reading order: the copies drawn on that date. */
  private dayEventButtons(date: string): HTMLElement[] {
    return Array.from(
      this.host.querySelectorAll<HTMLElement>(
        `[data-part="event"][data-date=${quoteSelectorValue(date)}]:not([data-leaving])`,
      ),
    ).filter((b) => !b.hasAttribute('disabled'));
  }

  /** Enter or F2 on a day: focus to its first event. `false` when it has none. */
  private enterEvents(date: string): boolean {
    const first = this.dayEventButtons(date)[0];
    if (!first) return false;
    first.focus();
    return true;
  }

  /**
   * The events the current view draws on a day, in the order it draws them: all of them in a
   * month cell; in the week and day views the all-day ones, then the timed ones that reach into
   * the visible hours.
   */
  private dayEvents(date: string): SchedulerEvent[] {
    const on = eventsOn(this.events ?? [], date);
    if (this.currentView === 'month') return on;
    const start = this.startHour ?? 0;
    const end = this.endHour ?? 24;
    return on.filter((ev) => isAllDay(ev) || slotSpan(ev, start, end, this.slot, date) !== null);
  }

  /**
   * What a day with events says after its name: its count, then how to reach them, as one text
   * with a pause between ("3 events. Press Enter to go to them"): two descriptions ran together
   * ("3 events Press Enter to go to them"). Empty when there is nothing to say.
   */
  private dayDescription(count: number): string {
    if (!count || this.disabled) return '';
    return joinParts(
      [
        formatCount(this.dayEventsLabel ?? DAY_EVENTS, count, this.resolvedLocale),
        formatCount(this.dayEventsHint ?? DAY_EVENTS_HINT, count, this.resolvedLocale),
      ].filter(Boolean),
    );
  }

  /** The id of an event copy's position text: one per date and position, never the event's own id. */
  private positionId(date: string, position: number): string {
    return `${this.descId}-${date}-${position}`;
  }

  /**
   * The keys of a column header (week and day views): the inline arrows across days (RTL-aware),
   * Home/End to the view's first and last day, PageUp/PageDown to the same day of the previous
   * or next week (a day, in the day view), an arrow past the view's edge moving the view; Enter
   * or F2 to the day's events. Enter on a day with none stays the button's own: a click.
   */
  private handleDayKeyDown = (e: KeyboardEvent, date: string) => {
    if (this.disabled || hasModifier(e, [])) return;
    if (e.key === 'Enter' || e.key === 'F2') {
      if (!this.enterEvents(date)) return;
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    const days = viewDays(this.currentDate, this.currentView, this.firstDay);
    const { prevKey, nextKey } = inlineArrowKeys(this.host);
    // PageUp/PageDown: the view's own step (a week, or a day), as the calendar pages its month.
    const page = this.currentView === 'week' ? 7 : 1;
    let next: string;
    if (e.key === prevKey) next = addDays(date, -1);
    else if (e.key === nextKey) next = addDays(date, 1);
    else if (e.key === 'Home' && days.length > 1) next = days[0];
    else if (e.key === 'End' && days.length > 1) next = days[days.length - 1];
    else if (e.key === 'PageUp') next = addDays(date, -page);
    else if (e.key === 'PageDown') next = addDays(date, page);
    else return;
    e.preventDefault();
    if (next === date) return;
    this.setFocusDay(next);
    if (days.includes(next)) {
      this.dayButton(next)?.focus();
      return;
    }
    // Past the view's edge: the view moves, and focus lands on the day once it is drawn. The
    // header focus is on stays for that render (`leavingHeader`), so focus goes from it
    // straight to the new one and never to `<body>`.
    this.leavingHeader = { date, column: days.indexOf(date) };
    this.dayFocusPending = true;
    this.navigate(next);
  };

  /**
   * The keys of an event that is not picked up: Up/Down and the inline arrows to the previous
   * and next event of its day, Home/End to the first and last, Escape or F2 back to the day.
   */
  private roveEvents(e: KeyboardEvent, date: string): void {
    const buttons = this.dayEventButtons(date);
    const index = buttons.indexOf(e.currentTarget as HTMLElement);
    const { prevKey, nextKey } = inlineArrowKeys(this.host);
    let next: number;
    if (e.key === 'Escape' || e.key === 'F2') {
      const day = this.dayButton(date);
      if (!day) return;
      e.preventDefault();
      e.stopPropagation();
      day.focus();
      return;
    }
    if (e.key === 'ArrowUp' || e.key === prevKey) next = index - 1;
    else if (e.key === 'ArrowDown' || e.key === nextKey) next = index + 1;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = buttons.length - 1;
    else return;
    e.preventDefault();
    e.stopPropagation();
    if (index === -1 || next < 0 || next >= buttons.length || next === index) return;
    buttons[next].focus();
  }

  private eventName(ev: SchedulerEvent): string {
    const locale = this.resolvedLocale;
    if (isAllDay(ev)) {
      // An all-day event's `end` is its last date, inclusive.
      const { first, last } = eventDates(ev);
      const template =
        first === last
          ? (this.allDayEventLabel ?? '{title}, all day, {start}')
          : (this.multiDayEventLabel ?? MULTI_DAY_LABEL);
      return fillTemplate(template, {
        title: ev.title,
        subtitle: ev.subtitle ?? '',
        start: formatDatetime(first, locale),
        end: formatDatetime(last, locale),
      });
    }
    return fillTemplate(this.eventLabel ?? '{title}, {start} to {end}', {
      title: ev.title,
      subtitle: ev.subtitle ?? '',
      start: formatDatetime(ev.start, locale),
      end: formatDatetime(ev.end ?? addMinutes(ev.start, DEFAULT_DURATION), locale),
    });
  }

  // ─── Handlers ───────────────────────────────────────────────────────────────

  /** The composed calendar's own event: swallowed and re-emitted as a date selection. */
  @Listen('emptyTortillaCalendarSelect')
  onCalendarSelect(e: CustomEvent<string>) {
    e.stopPropagation();
    // Picked from the keyboard, the calendar's Tab stop is on the day already: the date follows
    // it, no echo. A click on another day, or a neighbouring month's, takes the stop there.
    const stop = this.dayButton(e.detail)?.getAttribute('tabindex') === '0';
    this.followingCalendar = stop && sameMonth(e.detail, this.currentDate);
    this.selectDate(e.detail);
    this.followingCalendar = false;
  }

  private selectDate(date: string) {
    if (this.disabled || this.readonly) return;
    this.date = date;
    this.emptyTortillaSchedulerDateSelect.emit({ date });
  }

  private handleEventClick = (e: MouseEvent, ev: SchedulerEvent) => {
    e.stopPropagation();
    if (this.dragMoved) {
      // The click that ends a drag is not a click on the event.
      this.dragMoved = false;
      return;
    }
    this.emptyTortillaSchedulerEventClick.emit({ event: ev });
  };

  /**
   * Space picks the event up, Enter or Space drops it, Escape puts it back. Only a picked-up
   * event moves with the arrows, so an arrow pressed to scroll the page reschedules nothing;
   * on an event that is not picked up, the arrows go from event to event of its day and Escape
   * back to the day (`roveEvents`). `date` is the date of this copy of the event.
   */
  private handleEventKeyDown = (e: KeyboardEvent, ev: SchedulerEvent, date: string) => {
    // Only bare keys: Alt+ArrowLeft is the browser's Back, Cmd/Ctrl+Arrow and Shift+Arrow are
    // not this binding's — none of them reschedules or moves focus.
    if (hasModifier(e, [])) return;
    const movable = this.canMove(ev);
    const grabbed = movable && this.grab?.id === ev.id;
    if (movable && (e.key === ' ' || e.key === 'Spacebar')) {
      // The button's own click on Space would be an event click: this key is the grab.
      e.preventDefault();
      e.stopPropagation();
      if (grabbed) this.drop();
      else this.pickUp(ev, date);
      return;
    }
    if (!grabbed) {
      this.roveEvents(e, date);
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      this.drop();
      return;
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      this.cancelGrab(ev);
      return;
    }
    const view = this.currentView;
    const allDay = isAllDay(ev);
    const { prevKey, nextKey } = inlineArrowKeys(this.host);
    const { date: startDate, minutes: at } = splitDatetime(ev.start);
    const firstMinute = (this.startHour ?? 0) * 60;
    let days = 0;
    let minutes = 0;
    if (e.key === prevKey && view !== 'day') days = -1;
    else if (e.key === nextKey && view !== 'day') days = 1;
    else if (e.key === 'ArrowUp') {
      if (view === 'month') days = -7;
      else if (allDay) return;
      else if (at - this.slot < firstMinute) {
        // Up from the top of the grid: onto the all-day row rather than out of view.
        e.preventDefault();
        e.stopPropagation();
        this.convertEvent(ev, startDate);
        return;
      } else minutes = -this.slot;
    } else if (e.key === 'ArrowDown') {
      if (view === 'month') days = 7;
      else if (allDay) {
        // Down from the all-day row: into the grid at its first visible hour.
        e.preventDefault();
        e.stopPropagation();
        this.convertEvent(ev, startDate, firstMinute);
        return;
      } else if (at + this.slot >= (this.endHour ?? 24) * 60) {
        // Down from the last visible slot: it stays, rather than moving out of view.
        e.preventDefault();
        e.stopPropagation();
        return;
      } else minutes = this.slot;
    } else return;
    e.preventDefault();
    e.stopPropagation();
    this.moveEvent(ev, days, minutes, date);
  };

  /** Space's click comes on keyup: swallowed, the keydown was the grab. */
  private handleEventKeyUp = (e: KeyboardEvent, ev: SchedulerEvent) => {
    if (!this.canMove(ev) || hasModifier(e, [])) return;
    if (e.key === ' ' || e.key === 'Spacebar') e.preventDefault();
  };

  /** Focus stays on the button: the status announces it (with the keys to use). */
  private pickUp(ev: SchedulerEvent, date: string) {
    this.grab = { id: ev.id, start: ev.start, end: ev.end, allDay: isAllDay(ev), date };
    this.say(
      fillTemplate(this.grabbedLabel ?? GRABBED_LABEL, {
        title: ev.title,
        subtitle: ev.subtitle ?? '',
        start: formatDatetime(ev.start, this.resolvedLocale),
      }),
    );
  }

  private drop() {
    this.grab = undefined;
    this.note = undefined;
  }

  /** Escape: a move back to where the event was picked up, announced as a cancel. */
  private cancelGrab(ev: SchedulerEvent) {
    const origin = this.grab;
    this.grab = undefined;
    if (!origin) return;
    if (origin.start === ev.start && origin.end === ev.end) {
      // Nothing to move back: focus stays, the status says it.
      this.say(
        fillTemplate(this.cancelledLabel ?? CANCELLED_LABEL, {
          title: ev.title,
          subtitle: ev.subtitle ?? '',
          start: formatDatetime(ev.start, this.resolvedLocale),
        }),
      );
      return;
    }
    const allDay = origin.allDay !== isAllDay(ev) ? origin.allDay : undefined;
    this.applyMove(
      ev,
      { start: origin.start, end: origin.end, ...(allDay === undefined ? {} : { allDay }) },
      this.cancelledLabel ?? CANCELLED_LABEL,
      // Back to the copy that was picked up.
      origin.date,
    );
  }

  private handleEventPointerDown = (e: PointerEvent, ev: SchedulerEvent) => {
    if (!this.canMove(ev) || e.button !== 0) return;
    this.grab = undefined;
    let moved = false;
    const started = startPointerDrag(
      e,
      {
        onStart: () => {
          this.draggingId = ev.id;
        },
        onMove: (pe) => {
          moved = true;
          this.dragMoved = true;
          this.setDropTarget(this.dropTargetAt(pe.clientX, pe.clientY)?.el ?? null);
        },
        onEnd: (pe, live) => {
          this.setDropTarget(null);
          this.draggingId = undefined;
          // The click that ends a mouse drag is dispatched with the release, before this timer;
          // a touch drag (and a cancelled one) has none, and the flag must not eat the next one.
          if (moved)
            setTimeout(() => {
              this.dragMoved = false;
            }, 0);
          // A cancelled pointer (the browser took the gesture) aborts the drag, never drops it.
          if (!live || !moved || pe.type !== 'pointerup') return;
          const target = this.dropTargetAt(pe.clientX, pe.clientY);
          if (target) this.applyDrop(ev, target);
        },
      },
      e.currentTarget as Element,
      // A mouse drags after 4 px, so a click stays a click. A finger on an event in a scrolling
      // grid is usually a scroll: touch and pen pick the event up with a press and hold.
      // One drag per scheduler: the events share the drag state.
      { distance: 4, holdMs: LONG_PRESS_MS, owner: this.host },
    );
    if (started) this.dragMoved = false;
  };

  /** What lies under the pointer: a month day cell, an all-day cell, or a slot (found by height in its column). */
  private dropTargetAt(
    x: number,
    y: number,
  ): { el: Element; date: string; minutes?: number; allDay?: boolean } | null {
    const hit = document.elementFromPoint?.(x, y);
    if (!hit || !this.host.contains(hit)) return null;
    const allDayCell = hit.closest<HTMLElement>('[data-part="all-day-cell"]');
    if (allDayCell?.dataset.date)
      return { el: allDayCell, date: allDayCell.dataset.date, allDay: true };
    const column = hit.closest<HTMLElement>('[data-part="day-column"]');
    if (column) {
      const slots = Array.from(column.querySelectorAll<HTMLElement>('[data-part="slot"]'));
      const slot =
        slots.find((s) => {
          const r = s.getBoundingClientRect();
          return y >= r.top && y < r.bottom;
        }) ?? null;
      if (!slot?.dataset.time || !column.dataset.date) return null;
      const [h, m] = slot.dataset.time.split(':').map(Number);
      return { el: slot, date: column.dataset.date, minutes: h * 60 + m };
    }
    const dayCell = hit.closest<HTMLElement>('[data-part="day-cell"]');
    if (dayCell?.dataset.date) return { el: dayCell, date: dayCell.dataset.date };
    return null;
  }

  private setDropTarget(el: Element | null) {
    if (el === this.dropEl) return;
    this.dropEl?.removeAttribute('data-drop-target');
    el?.setAttribute('data-drop-target', 'true');
    this.dropEl = el;
  }

  private applyDrop(
    ev: SchedulerEvent,
    target: { date: string; minutes?: number; allDay?: boolean },
  ) {
    const allDay = isAllDay(ev);
    // In the time grid, a timed event on the all-day row becomes all-day and an all-day one
    // on a slot becomes timed; the month grid moves both by days.
    if (this.currentView !== 'month' && allDay !== Boolean(target.allDay)) {
      this.convertEvent(ev, target.date, target.allDay ? undefined : target.minutes);
      return;
    }
    const from = splitDatetime(ev.start);
    const days = minutesBetween(from.date, target.date) / 1440;
    const minutes = target.minutes === undefined || allDay ? 0 : target.minutes - from.minutes;
    if (!days && !minutes) return;
    // Focus goes to the copy on the day it was dropped on.
    this.applyMove(ev, shiftEvent(ev, days, minutes), undefined, target.date);
  }

  private handleViewClick = (view: SchedulerView) => {
    this.switchView(view, true);
  };

  // ─── Render ─────────────────────────────────────────────────────────────────

  /**
   * The events of one box — a month cell, a column's all-day cell or its timed events (`inRow`
   * picks the box's own) — with what a move leaves in it (see "Moving an event").
   *
   * `place` is the box's position in the view (the column, or the cell of the month grid),
   * which is one element whatever date it shows. The copy focus is still on is drawn again in
   * the box it was in, after the event it came after: the renderer then patches its element
   * where it is. Drawn anywhere else it would be moved, and a moved element loses focus as a
   * removed one does. When the view has moved on (the event went to another week or month), the
   * box shows another date: the old date's events are drawn before the new date's, out of
   * sight, for that one render, so the copy still sits among the elements it sat among.
   */
  private drawEvents(
    date: string,
    place: number,
    inRow: (ev: SchedulerEvent) => boolean,
    draw: (
      ev: SchedulerEvent,
      date: string,
      position: number,
      count: number,
      leaving?: 'ghost' | 'bystander',
    ) => unknown,
  ): unknown[] {
    const row = (on: string, as?: 'bystander') => {
      const all = this.dayEvents(on);
      return all
        .map((ev, n) => ({ ev, node: inRow(ev) ? draw(ev, on, n + 1, all.length, as) : null }))
        .filter((item) => item.node != null);
    };
    const left = this.leaving;
    if (!left || left.place !== place || !inRow(left.ev)) return row(date).map((i) => i.node);
    const ghost = { ev: left.ev, node: draw(left.ev, left.date, 0, 0, 'ghost') };
    const withGhost = (items: { ev: SchedulerEvent; node: unknown }[]) => {
      const rest = items.filter((i) => i.ev.id !== left.ev.id);
      const at = left.after === undefined ? -1 : rest.findIndex((i) => i.ev.id === left.after);
      rest.splice(at + 1, 0, ghost);
      return rest.map((i) => i.node);
    };
    if (left.date === date) return withGhost(row(date));
    return [...withGhost(row(left.date, 'bystander')), ...row(date).map((i) => i.node)];
  }

  /**
   * One event on one date. A multi-day event renders once per date it covers; the copies on the
   * dates after its first carry `data-continued` (and show no start time), the ones before its
   * last `data-continues`, so a stylesheet can open the matching edges. `position` is where this
   * copy sits among the day's events (`dayEvents`), 1-based, of `count`.
   */
  private renderEvent(
    ev: SchedulerEvent,
    date: string,
    position: number,
    count: number,
    style?: Record<string, string>,
    leaving?: 'ghost' | 'bystander',
  ) {
    // `ghost`: the copy a move leaves, still focused. `bystander`: another event of the day that
    // copy was on, kept beside it when the view has moved on (see `drawEvents`).
    const ghost = leaving === 'ghost';
    const allDay = isAllDay(ev);
    const movable = this.canMove(ev);
    const { continued, continues } = eventSpanOn(ev, date);
    const grabbed = this.grab?.id === ev.id;
    const state =
      this.draggingId === ev.id || grabbed
        ? 'dragging'
        : ev.readonly || !movable
          ? 'readonly'
          : 'default';
    const note = this.note;
    const noted = !!note && note.id === ev.id && note.date === date;
    const locale = this.resolvedLocale;
    // Where it sits among its day's events, then how to move it: one text, with a pause.
    const positionText = joinParts(
      [
        fillTemplate(this.eventPositionLabel ?? EVENT_POSITION, {
          position: formatNumber(position, locale),
          count: formatNumber(count, locale),
        }),
        movable ? this.hint : '',
      ].filter(Boolean),
    );
    const positionId = positionText && !ghost ? this.positionId(date, position) : undefined;
    // The move's message on the button focus goes to; nothing else while picked up (class doc).
    const describedby = noted ? this.noteId : grabbed ? undefined : positionId;
    const active = this.activeEvent;
    return [
      <button
        // One element per event and date: a move within its day keeps the focused button.
        key={`${ev.id}@${date}`}
        type="button"
        data-part="event"
        data-event-id={ev.id}
        data-date={date}
        data-state={state}
        data-all-day={allDay ? 'true' : undefined}
        data-continued={continued ? 'true' : undefined}
        data-continues={continues ? 'true' : undefined}
        data-color={ev.color || undefined}
        class={[this.eventClass, ev.class].filter(Boolean).join(' ') || undefined}
        data-leaving={leaving ? 'true' : undefined}
        style={{
          ...(style ?? {}),
          // No touch-action: a swipe over an event scrolls (a touch drag is a long-press), and
          // the press must not select the title or open the callout.
          ...(movable
            ? { userSelect: 'none', WebkitUserSelect: 'none', WebkitTouchCallout: 'none' }
            : {}),
          ...(ev.color ? { '--empty-tortilla-event-color': ev.color } : {}),
          // The copy a move leaves, kept for the instant focus takes to reach the new one
          // ("Moving an event"): out of sight and out of the layout, still focused.
          ...(leaving ? LEAVING_STYLE : {}),
        }}
        disabled={this.disabled}
        // roving: declarative — out of the Tab order unless focus is among its day's events
        // (then the focused one is the stop); the day is the grid's stop ("Keyboard").
        tabIndex={active && active.id === ev.id && active.date === date ? 0 : -1}
        aria-label={this.eventName(ev)}
        aria-describedby={describedby}
        onClick={(e) => this.handleEventClick(e, ev)}
        onKeyDown={(e) => this.handleEventKeyDown(e, ev, date)}
        onKeyUp={(e) => this.handleEventKeyUp(e, ev)}
        onPointerDown={(e) => this.handleEventPointerDown(e, ev)}
      >
        {!allDay && !continued && (
          <span data-part="event-time">
            {formatTime(splitDatetime(ev.start).minutes, this.resolvedLocale)}
          </span>
        )}
        <span data-part="event-title">{ev.title}</span>
        {ev.subtitle && <span data-part="event-subtitle">{ev.subtitle}</span>}
      </button>,
      // `hidden`: read as the button's description, never met on its own while browsing.
      positionId && (
        <span key={`${ev.id}@${date}:position`} id={positionId} data-part="event-position" hidden>
          {positionText}
        </span>
      ),
    ];
  }

  private renderMonth() {
    const events = this.events ?? [];
    return (
      <div data-part="month" class={this.monthClass}>
        <empty-tortilla-calendar
          /* live-not-forwarded: navigation is off, so the heading that speaks is hidden; the title speaks, see `titleLive` */
          data-composed="scheduler"
          navigation={false}
          selectedAnnouncement=""
          rangeStartAnnouncement=""
          focusedDate={this.calendarFocus}
          value={this.currentDate}
          locale={this.resolvedLocale}
          firstDayOfWeek={this.firstDay}
          weekdayFormat="short"
          disabled={this.disabled}
          readonly={this.readonly}
          renderDay={(iso: string, index: number) =>
            this.drawEvents(
              iso,
              index,
              () => true,
              (ev, date, position, count, leaving) =>
                this.renderEvent(ev, date, position, count, undefined, leaving),
            )
          }
          dayDescription={(iso: string) => this.dayDescription(eventsOn(events, iso).length)}
          outerClass={this.calendarClass}
          gridClass={this.monthGridClass}
          weekdayClass={this.monthWeekdayClass}
          dayCellClass={this.monthDayCellClass}
          dayButtonClass={this.monthDayButtonClass}
          dayContentClass={this.monthDayContentClass}
        ></empty-tortilla-calendar>
      </div>
    );
  }

  private renderTimeGrid(title: string) {
    const locale = this.resolvedLocale;
    const view = this.currentView;
    const days = viewDays(this.currentDate, view, this.firstDay);
    const startHour = this.startHour ?? 0;
    const endHour = this.endHour ?? 24;
    const slot = this.slot;
    const slotCount = Math.max(1, Math.ceil(((endHour - startHour) * 60) / slot));
    const perHour = 60 % slot === 0 ? 60 / slot : 1;
    const labelCount = Math.ceil(slotCount / perHour);
    const today = todayISO();
    const FIRST_SLOT_ROW = 3;
    // Each day's events in the order they are drawn: all-day ones, then the timed ones in view.
    const perDay = new Map(days.map((d) => [d, this.dayEvents(d)]));
    const roving = this.rovingDay(days);
    const leavingHeader = this.leavingHeader;
    // The rows and cells are `display: contents`: every part stays the item of the one CSS grid
    // it always was, placed by its own grid-column/row (see "The week and day views are a grid").
    const contents = { display: 'contents' };

    return (
      <div
        data-part="time-grid"
        class={this.timeGridClass}
        role="grid"
        aria-label={title}
        style={{
          display: 'grid',
          gridTemplateColumns: gridColumns(days.length),
        }}
      >
        <div data-part="header-row" role="row" style={contents}>
          <div data-part="corner" aria-hidden="true" style={{ gridColumn: '1', gridRow: '1' }} />
          {days.map((d, i) => {
            const description = this.dayDescription(perDay.get(d)?.length ?? 0);
            const descriptionId = `${this.descId}-day-${d}`;
            return (
              <div
                // One element per column, whatever its date: a header kept through a change of
                // week stays in the element it was in, where nothing moves it.
                key={`column@${i}`}
                data-part="column-header"
                role="columnheader"
                style={contents}
              >
                {leavingHeader && leavingHeader.column === i && leavingHeader.date !== d && (
                  // The header focus is still on, for this one render (see `leavingHeader`):
                  // the same element (same key), first in its column, out of sight.
                  <button
                    key={`header@${leavingHeader.date}`}
                    type="button"
                    data-part="day-header"
                    data-date={leavingHeader.date}
                    data-leaving="true"
                    class={this.dayHeaderClass}
                    style={LEAVING_STYLE}
                    tabIndex={-1}
                  >
                    {formatDayHeader(leavingHeader.date, locale)}
                  </button>
                )}
                <button
                  // One element per date: an arrow into another week focuses a new button, announced.
                  key={`header@${d}`}
                  type="button"
                  data-part="day-header"
                  data-date={d}
                  data-today={d === today ? 'true' : undefined}
                  class={this.dayHeaderClass}
                  style={{ gridColumn: String(i + 2), gridRow: '1' }}
                  disabled={this.disabled}
                  // roving: declarative — the headers are the time grid's one Tab stop ("Keyboard").
                  tabIndex={d === roving ? 0 : -1}
                  aria-current={d === today ? 'date' : undefined}
                  aria-describedby={description ? descriptionId : undefined}
                  onClick={() => this.selectDate(d)}
                  onKeyDown={(e) => this.handleDayKeyDown(e, d)}
                >
                  {formatDayHeader(d, locale)}
                </button>
                {description && (
                  // `hidden`: the header's description, never met on its own while browsing.
                  <span id={descriptionId} data-part="day-description" hidden>
                    {description}
                  </span>
                )}
              </div>
            );
          })}
        </div>
        {/* Layout, not content: each event says whether it is all day, and when it is. */}
        <div
          data-part="all-day-label"
          class={this.allDayLabelClass}
          aria-hidden="true"
          style={{ gridColumn: '1', gridRow: '2' }}
        >
          {this.allDayLabel ?? 'All day'}
        </div>
        {Array.from({ length: labelCount }, (_, i) => (
          <div
            data-part="time-label"
            class={this.timeLabelClass}
            aria-hidden="true"
            style={{
              gridColumn: '1',
              gridRow: gridRowSpan(FIRST_SLOT_ROW + i * perHour, perHour),
            }}
          >
            {formatTime(startHour * 60 + i * perHour * slot, locale)}
          </div>
        ))}
        <div data-part="days-row" role="row" style={contents}>
          {days.map((d, c) => (
            <div
              // One element per column, whatever its date (see `drawEvents`).
              key={`day@${c}`}
              data-part="day-column"
              data-date={d}
              data-today={d === today ? 'true' : undefined}
              role="gridcell"
              style={contents}
            >
              <div
                data-part="all-day-cell"
                data-date={d}
                class={this.allDayCellClass}
                style={{ gridColumn: String(c + 2), gridRow: '2' }}
              >
                {this.drawEvents(d, c, isAllDay, (ev, date, position, count, leaving) =>
                  this.renderEvent(ev, date, position, count, undefined, leaving),
                )}
              </div>
              {Array.from({ length: slotCount }, (_, i) => {
                const minutes = startHour * 60 + i * slot;
                return (
                  <div
                    data-part="slot"
                    data-time={joinDatetime(d, minutes).slice(11)}
                    data-hour-start={minutes % 60 === 0 ? 'true' : undefined}
                    class={this.slotClass}
                    style={{ gridColumn: String(c + 2), gridRow: String(FIRST_SLOT_ROW + i) }}
                  />
                );
              })}
              {this.drawEvents(
                d,
                c,
                (ev) => !isAllDay(ev),
                (ev, date, position, count, leaving) => {
                  if (leaving)
                    return this.renderEvent(ev, date, position, count, undefined, leaving);
                  const span = slotSpan(ev, startHour, endHour, slot, date);
                  if (!span) return null;
                  return this.renderEvent(ev, date, position, count, {
                    gridColumn: String(c + 2),
                    gridRow: gridRowRange(FIRST_SLOT_ROW + span.from, FIRST_SLOT_ROW + span.to),
                    minHeight: '0',
                  });
                },
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }

  render() {
    const view = this.currentView;
    const title = formatViewTitle(this.currentDate, view, this.resolvedLocale, this.firstDay);
    const views: { id: SchedulerView; text: string }[] = [
      { id: 'day', text: this.dayLabel ?? 'Day' },
      { id: 'week', text: this.weekLabel ?? 'Week' },
      { id: 'month', text: this.monthLabel ?? 'Month' },
    ];

    return (
      <div
        data-empty-tortilla-component-name="scheduler"
        data-view={view}
        data-state={this.disabled ? 'disabled' : 'default'}
        role="region"
        aria-label={this.label ?? 'Calendar'}
        class={this.outerClass}
      >
        <div data-part="titlebar" class={this.titlebarClass}>
          <div
            data-part="title"
            class={this.titleClass}
            {...liveAttrs(this.titleLive, 'polite', { role: false })}
            aria-atomic="true"
          >
            {title}
          </div>
          <div data-part="toolbar">
            <empty-tortilla-toolbar
              label={this.toolbarLabel ?? 'Calendar controls'}
              outerClass={this.toolbarClass}
            >
              <div data-part="nav" class={this.navClass}>
                <button
                  type="button"
                  data-part="previous-button"
                  class={this.navButtonClass}
                  disabled={this.disabled}
                  aria-label={this.previousLabel ?? 'Previous'}
                  onClick={() => this.navigate(shiftDate(this.currentDate, this.currentView, -1))}
                >
                  <slot name="previous-icon">{this.previousLabel ?? 'Previous'}</slot>
                </button>
                <button
                  type="button"
                  data-part="today-button"
                  class={this.navButtonClass}
                  disabled={this.disabled}
                  onClick={() => this.navigate(todayISO())}
                >
                  {this.todayLabel ?? 'Today'}
                </button>
                <button
                  type="button"
                  data-part="next-button"
                  class={this.navButtonClass}
                  disabled={this.disabled}
                  aria-label={this.nextLabel ?? 'Next'}
                  onClick={() => this.navigate(shiftDate(this.currentDate, this.currentView, 1))}
                >
                  <slot name="next-icon">{this.nextLabel ?? 'Next'}</slot>
                </button>
              </div>
              <div data-part="views" class={this.viewsClass}>
                {views.map((v) => (
                  <button
                    type="button"
                    data-part="view-button"
                    data-view={v.id}
                    class={this.viewButtonClass}
                    aria-pressed={view === v.id ? 'true' : 'false'}
                    disabled={this.disabled}
                    onClick={() => this.handleViewClick(v.id)}
                  >
                    {v.text}
                  </button>
                ))}
              </div>
            </empty-tortilla-toolbar>
          </div>
        </div>
        {view === 'month' ? (
          this.renderMonth()
        ) : (
          // The arrows, Enter, Space and the Page keys are the grid's, for every reader (see
          // "The week and day views are a grid"). No box of its own: the grid stays where it was.
          <div role="application" aria-label={title} style={{ display: 'contents' }}>
            {this.renderTimeGrid(title)}
          </div>
        )}
        {this.movable && !this.readonly && (
          // `hidden`: read as the description it is, never met on its own while browsing.
          <span id={this.noteId} data-part="move-note" hidden>
            {this.note?.text ?? ''}
          </span>
        )}
        <SrStatus part="status" text={this.message} live={this.live} />
      </div>
    );
  }
}
