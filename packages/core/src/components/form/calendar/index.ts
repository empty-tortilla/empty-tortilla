export { EmptyTortillaCalendar } from './calendar';
export type { DateRange, DateValue } from './calendar';

export interface CalendarProps {
  focusedDate?: string;
  value?: string | string[] | null;
  defaultValue?: string | string[];
  name?: string;
  required?: boolean;
  requiredMessage?: string;
  ariaLabel?: string | null;
  range?: boolean;
  minDate?: string;
  maxDate?: string;
  disabledDates?: string[] | string;
  disabled?: boolean;
  readonly?: boolean;
  firstDayOfWeek?: number;
  locale?: string;
  weekdayFormat?: 'narrow' | 'short';
  monthFormat?: 'long' | 'short';
  previousMonthLabel?: string;
  nextMonthLabel?: string;
  outerClass?: string;
  headerClass?: string;
  previousButtonClass?: string;
  nextButtonClass?: string;
  monthYearClass?: string;
  gridClass?: string;
  weekdaysRowClass?: string;
  weekdayClass?: string;
  weekRowClass?: string;
  dayCellClass?: string;
  dayButtonClass?: string;
}
