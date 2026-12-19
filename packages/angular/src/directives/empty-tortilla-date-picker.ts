/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaDatePicker } from '@empty-tortilla/core/components/empty-tortilla-date-picker.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaDatePicker,
  inputs: ['ariaLabel', 'ariaLabelledby', 'backToDaysLabel', 'calendarDayButtonClass', 'calendarDayCellClass', 'calendarGridClass', 'calendarHeaderClass', 'calendarMonthCaptionClass', 'calendarMonthYearClass', 'calendarMonthsClass', 'calendarNavButtonClass', 'calendarOuterClass', 'calendarSectionClass', 'calendarViewButtonClass', 'calendarViewGridClass', 'calendarWeekdayClass', 'chooseMonthLabel', 'chooseYearLabel', 'columnClass', 'columnLabelClass', 'columnListClass', 'columnsClass', 'dayLabel', 'dayPlaceholder', 'defaultOpen', 'defaultValue', 'disableAnimations', 'disabled', 'disabledDates', 'displayFormat', 'errorClass', 'errorLive', 'errorText', 'firstDayOfWeek', 'footerClass', 'helperClass', 'helperText', 'hourCycle', 'hourLabel', 'hourPlaceholder', 'iconClass', 'inputMode', 'inputWrapperClass', 'invalid', 'invalidInputAnnouncement', 'isDateUnavailable', 'label', 'labelClass', 'live', 'locale', 'maxDate', 'minDate', 'minuteLabel', 'minutePlaceholder', 'minuteStep', 'monthLabel', 'monthPlaceholder', 'name', 'nextMonthLabel', 'nextYearLabel', 'nextYearsLabel', 'numberOfMonths', 'open', 'openButtonClass', 'optionClass', 'outerClass', 'panelClass', 'panelLabel', 'panelNameFormat', 'periodLabel', 'periodPlaceholder', 'placeholder', 'placement', 'previousMonthLabel', 'previousYearLabel', 'previousYearsLabel', 'range', 'rangeDisplayFormat', 'rangeEndLabel', 'rangeSegmentsClass', 'rangeStartAnnouncement', 'rangeStartLabel', 'readonly', 'required', 'requiredMessage', 'secondLabel', 'secondPlaceholder', 'secondStep', 'segmentClass', 'segmentsClass', 'selectedAnnouncement', 'selectedDayLabel', 'separatorClass', 'showSeconds', 'showTime', 'strategy', 'timeLabel', 'timeSectionClass', 'triggerClass', 'unavailableDateAnnouncement', 'value', 'viewSelector', 'weekdayFormat', 'yearLabel', 'yearPlaceholder', 'zIndex'],
  methods: ['show', 'hide']
})
@Component({
  selector: 'empty-tortilla-date-picker',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['ariaLabel', 'ariaLabelledby', 'backToDaysLabel', 'calendarDayButtonClass', 'calendarDayCellClass', 'calendarGridClass', 'calendarHeaderClass', 'calendarMonthCaptionClass', 'calendarMonthYearClass', 'calendarMonthsClass', 'calendarNavButtonClass', 'calendarOuterClass', 'calendarSectionClass', 'calendarViewButtonClass', 'calendarViewGridClass', 'calendarWeekdayClass', 'chooseMonthLabel', 'chooseYearLabel', 'columnClass', 'columnLabelClass', 'columnListClass', 'columnsClass', 'dayLabel', 'dayPlaceholder', 'defaultOpen', 'defaultValue', 'disableAnimations', 'disabled', 'disabledDates', 'displayFormat', 'errorClass', 'errorLive', 'errorText', 'firstDayOfWeek', 'footerClass', 'helperClass', 'helperText', 'hourCycle', 'hourLabel', 'hourPlaceholder', 'iconClass', 'inputMode', 'inputWrapperClass', 'invalid', 'invalidInputAnnouncement', 'isDateUnavailable', 'label', 'labelClass', 'live', 'locale', 'maxDate', 'minDate', 'minuteLabel', 'minutePlaceholder', 'minuteStep', 'monthLabel', 'monthPlaceholder', 'name', 'nextMonthLabel', 'nextYearLabel', 'nextYearsLabel', 'numberOfMonths', 'open', 'openButtonClass', 'optionClass', 'outerClass', 'panelClass', 'panelLabel', 'panelNameFormat', 'periodLabel', 'periodPlaceholder', 'placeholder', 'placement', 'previousMonthLabel', 'previousYearLabel', 'previousYearsLabel', 'range', 'rangeDisplayFormat', 'rangeEndLabel', 'rangeSegmentsClass', 'rangeStartAnnouncement', 'rangeStartLabel', 'readonly', 'required', 'requiredMessage', 'secondLabel', 'secondPlaceholder', 'secondStep', 'segmentClass', 'segmentsClass', 'selectedAnnouncement', 'selectedDayLabel', 'separatorClass', 'showSeconds', 'showTime', 'strategy', 'timeLabel', 'timeSectionClass', 'triggerClass', 'unavailableDateAnnouncement', 'value', 'viewSelector', 'weekdayFormat', 'yearLabel', 'yearPlaceholder', 'zIndex'],
  outputs: ['emptyTortillaDatePickerChange', 'emptyTortillaDatePickerOpen', 'emptyTortillaDatePickerClose', 'emptyTortillaDatePickerInvalidInput'],
})
export class EmptyTortillaDatePicker {
  protected el: HTMLEmptyTortillaDatePickerElement;
  @Output() emptyTortillaDatePickerChange = new EventEmitter<EmptyTortillaDatePickerCustomEvent<IEmptyTortillaDatePickerDateValue>>();
  @Output() emptyTortillaDatePickerOpen = new EventEmitter<EmptyTortillaDatePickerCustomEvent<void>>();
  @Output() emptyTortillaDatePickerClose = new EventEmitter<EmptyTortillaDatePickerCustomEvent<void>>();
  @Output() emptyTortillaDatePickerInvalidInput = new EventEmitter<EmptyTortillaDatePickerCustomEvent<IEmptyTortillaDatePickerDatePickerInvalidInput>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaDatePickerCustomEvent } from '@empty-tortilla/core/components';
import type { DateValue as IEmptyTortillaDatePickerDateValue } from '@empty-tortilla/core/components';
import type { DatePickerInvalidInput as IEmptyTortillaDatePickerDatePickerInvalidInput } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaDatePicker extends Components.EmptyTortillaDatePicker {
  /**
   * The user changed the value (and a form reset that changed it): the ISO date (datetime with
`showTime`, `[start, end]` with `range`), or `null` when cleared. Cancelable:
`preventDefault()` restores the previous value.
   */
  emptyTortillaDatePickerChange: EventEmitter<EmptyTortillaDatePickerCustomEvent<IEmptyTortillaDatePickerDateValue>>;
  /**
   * The panel opened — by the user, `show()` or `open` set from script. Never at load
(`defaultOpen`).
   */
  emptyTortillaDatePickerOpen: EventEmitter<EmptyTortillaDatePickerCustomEvent<void>>;
  /**
   * The panel closed — by the user, `hide()` or `open` set from script.
   */
  emptyTortillaDatePickerClose: EventEmitter<EmptyTortillaDatePickerCustomEvent<void>>;
  /**
   * Typed text (or a segmented entry) was refused and reverted: `{ text, reason }`, the reason
`'unparseable'` or `'unavailable'` (a date the calendar rules out).
   */
  emptyTortillaDatePickerInvalidInput: EventEmitter<EmptyTortillaDatePickerCustomEvent<IEmptyTortillaDatePickerDatePickerInvalidInput>>;
}


