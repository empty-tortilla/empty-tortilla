/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaCalendar } from '@empty-tortilla/core/components/empty-tortilla-calendar.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaCalendar,
  inputs: ['ariaDescribedby', 'ariaLabel', 'ariaLabelledby', 'backToDaysLabel', 'chooseMonthLabel', 'chooseYearLabel', 'dayButtonClass', 'dayCellClass', 'dayContentClass', 'dayDescription', 'defaultValue', 'disabled', 'disabledDates', 'firstDayOfWeek', 'focusedDate', 'gridClass', 'headerClass', 'isDateUnavailable', 'live', 'locale', 'maxDate', 'minDate', 'monthCaptionClass', 'monthFormat', 'monthPanelClass', 'monthYearClass', 'monthsClass', 'name', 'navigation', 'nextButtonClass', 'nextMonthLabel', 'nextYearLabel', 'nextYearsLabel', 'numberOfMonths', 'outerClass', 'previousButtonClass', 'previousMonthLabel', 'previousYearLabel', 'previousYearsLabel', 'range', 'rangeStartAnnouncement', 'readonly', 'renderDay', 'required', 'requiredMessage', 'selectedAnnouncement', 'selectedDayLabel', 'value', 'viewButtonClass', 'viewGridClass', 'viewSelector', 'weekRowClass', 'weekdayClass', 'weekdayFormat', 'weekdaysRowClass']
})
@Component({
  selector: 'empty-tortilla-calendar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['ariaDescribedby', 'ariaLabel', 'ariaLabelledby', 'backToDaysLabel', 'chooseMonthLabel', 'chooseYearLabel', 'dayButtonClass', 'dayCellClass', 'dayContentClass', 'dayDescription', 'defaultValue', 'disabled', 'disabledDates', 'firstDayOfWeek', 'focusedDate', 'gridClass', 'headerClass', 'isDateUnavailable', 'live', 'locale', 'maxDate', 'minDate', 'monthCaptionClass', 'monthFormat', 'monthPanelClass', 'monthYearClass', 'monthsClass', 'name', 'navigation', 'nextButtonClass', 'nextMonthLabel', 'nextYearLabel', 'nextYearsLabel', 'numberOfMonths', 'outerClass', 'previousButtonClass', 'previousMonthLabel', 'previousYearLabel', 'previousYearsLabel', 'range', 'rangeStartAnnouncement', 'readonly', 'renderDay', 'required', 'requiredMessage', 'selectedAnnouncement', 'selectedDayLabel', 'value', 'viewButtonClass', 'viewGridClass', 'viewSelector', 'weekRowClass', 'weekdayClass', 'weekdayFormat', 'weekdaysRowClass'],
  outputs: ['emptyTortillaCalendarChange', 'emptyTortillaCalendarSelect'],
})
export class EmptyTortillaCalendar {
  protected el: HTMLEmptyTortillaCalendarElement;
  @Output() emptyTortillaCalendarChange = new EventEmitter<EmptyTortillaCalendarCustomEvent<IEmptyTortillaCalendarDateValue>>();
  @Output() emptyTortillaCalendarSelect = new EventEmitter<EmptyTortillaCalendarCustomEvent<string>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaCalendarCustomEvent } from '@empty-tortilla/core/components';
import type { DateValue as IEmptyTortillaCalendarDateValue } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaCalendar extends Components.EmptyTortillaCalendar {
  /**
   * The user picked a value: the ISO date, `[start, end]` with `range` (on the second day), or
`null`. Cancelable: `preventDefault()` restores the previous value.
   */
  emptyTortillaCalendarChange: EventEmitter<EmptyTortillaCalendarCustomEvent<IEmptyTortillaCalendarDateValue>>;
  /**
   * A day was activated (clicked, Enter or Space), with its ISO date — every activation,
the first day of a range and a day that is already picked included. Fires after the Change.
   */
  emptyTortillaCalendarSelect: EventEmitter<EmptyTortillaCalendarCustomEvent<string>>;
}


