/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaDateTimePicker } from '@empty-tortilla/core/components/empty-tortilla-date-time-picker.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaDateTimePicker,
  inputs: ['ariaLabel', 'ariaLabelledby', 'backToDaysLabel', 'calendarDayButtonClass', 'calendarDayCellClass', 'calendarGridClass', 'calendarHeaderClass', 'calendarMonthCaptionClass', 'calendarMonthYearClass', 'calendarMonthsClass', 'calendarNavButtonClass', 'calendarOuterClass', 'calendarSectionClass', 'calendarViewButtonClass', 'calendarViewGridClass', 'calendarWeekdayClass', 'chooseMonthLabel', 'chooseYearLabel', 'columnClass', 'columnLabelClass', 'columnListClass', 'columnsClass', 'dayLabel', 'dayPlaceholder', 'defaultOpen', 'defaultValue', 'disableAnimations', 'disabled', 'disabledDates', 'displayFormat', 'errorClass', 'errorLive', 'errorText', 'firstDayOfWeek', 'footerClass', 'helperClass', 'helperText', 'hourCycle', 'hourLabel', 'hourPlaceholder', 'iconClass', 'inputMode', 'inputWrapperClass', 'invalid', 'invalidInputAnnouncement', 'isDateUnavailable', 'label', 'labelClass', 'live', 'locale', 'maxDate', 'minDate', 'minuteLabel', 'minutePlaceholder', 'minuteStep', 'monthLabel', 'monthPlaceholder', 'name', 'nextMonthLabel', 'nextYearLabel', 'nextYearsLabel', 'numberOfMonths', 'open', 'openButtonClass', 'optionClass', 'outerClass', 'panelClass', 'panelLabel', 'panelNameFormat', 'periodLabel', 'periodPlaceholder', 'placeholder', 'placement', 'previousMonthLabel', 'previousYearLabel', 'previousYearsLabel', 'readonly', 'required', 'requiredMessage', 'secondLabel', 'secondPlaceholder', 'secondStep', 'segmentClass', 'segmentsClass', 'selectedAnnouncement', 'selectedDayLabel', 'separatorClass', 'showSeconds', 'strategy', 'timeLabel', 'timeSectionClass', 'triggerClass', 'unavailableDateAnnouncement', 'value', 'viewSelector', 'weekdayFormat', 'yearLabel', 'yearPlaceholder', 'zIndex'],
  methods: ['show', 'hide']
})
@Component({
  selector: 'empty-tortilla-date-time-picker',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['ariaLabel', 'ariaLabelledby', 'backToDaysLabel', 'calendarDayButtonClass', 'calendarDayCellClass', 'calendarGridClass', 'calendarHeaderClass', 'calendarMonthCaptionClass', 'calendarMonthYearClass', 'calendarMonthsClass', 'calendarNavButtonClass', 'calendarOuterClass', 'calendarSectionClass', 'calendarViewButtonClass', 'calendarViewGridClass', 'calendarWeekdayClass', 'chooseMonthLabel', 'chooseYearLabel', 'columnClass', 'columnLabelClass', 'columnListClass', 'columnsClass', 'dayLabel', 'dayPlaceholder', 'defaultOpen', 'defaultValue', 'disableAnimations', 'disabled', 'disabledDates', 'displayFormat', 'errorClass', 'errorLive', 'errorText', 'firstDayOfWeek', 'footerClass', 'helperClass', 'helperText', 'hourCycle', 'hourLabel', 'hourPlaceholder', 'iconClass', 'inputMode', 'inputWrapperClass', 'invalid', 'invalidInputAnnouncement', 'isDateUnavailable', 'label', 'labelClass', 'live', 'locale', 'maxDate', 'minDate', 'minuteLabel', 'minutePlaceholder', 'minuteStep', 'monthLabel', 'monthPlaceholder', 'name', 'nextMonthLabel', 'nextYearLabel', 'nextYearsLabel', 'numberOfMonths', 'open', 'openButtonClass', 'optionClass', 'outerClass', 'panelClass', 'panelLabel', 'panelNameFormat', 'periodLabel', 'periodPlaceholder', 'placeholder', 'placement', 'previousMonthLabel', 'previousYearLabel', 'previousYearsLabel', 'readonly', 'required', 'requiredMessage', 'secondLabel', 'secondPlaceholder', 'secondStep', 'segmentClass', 'segmentsClass', 'selectedAnnouncement', 'selectedDayLabel', 'separatorClass', 'showSeconds', 'strategy', 'timeLabel', 'timeSectionClass', 'triggerClass', 'unavailableDateAnnouncement', 'value', 'viewSelector', 'weekdayFormat', 'yearLabel', 'yearPlaceholder', 'zIndex'],
  outputs: ['emptyTortillaDateTimePickerChange', 'emptyTortillaDateTimePickerOpen', 'emptyTortillaDateTimePickerClose', 'emptyTortillaDateTimePickerInvalidInput'],
})
export class EmptyTortillaDateTimePicker {
  protected el: HTMLEmptyTortillaDateTimePickerElement;
  @Output() emptyTortillaDateTimePickerChange = new EventEmitter<EmptyTortillaDateTimePickerCustomEvent<string | null>>();
  @Output() emptyTortillaDateTimePickerOpen = new EventEmitter<EmptyTortillaDateTimePickerCustomEvent<void>>();
  @Output() emptyTortillaDateTimePickerClose = new EventEmitter<EmptyTortillaDateTimePickerCustomEvent<void>>();
  @Output() emptyTortillaDateTimePickerInvalidInput = new EventEmitter<EmptyTortillaDateTimePickerCustomEvent<IEmptyTortillaDateTimePickerDatePickerInvalidInput>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaDateTimePickerCustomEvent } from '@empty-tortilla/core/components';
import type { DatePickerInvalidInput as IEmptyTortillaDateTimePickerDatePickerInvalidInput } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaDateTimePicker extends Components.EmptyTortillaDateTimePicker {
  /**
   * The user changed the value (and a form reset that changed it): the ISO datetime, or `null`
when cleared. Cancelable: `preventDefault()` restores the previous value.
   */
  emptyTortillaDateTimePickerChange: EventEmitter<EmptyTortillaDateTimePickerCustomEvent<string | null>>;
  /**
   * The panel opened — by the user, `show()` or `open` set from script. Never at load
(`defaultOpen`).
   */
  emptyTortillaDateTimePickerOpen: EventEmitter<EmptyTortillaDateTimePickerCustomEvent<void>>;
  /**
   * The panel closed — by the user, `hide()` or `open` set from script.
   */
  emptyTortillaDateTimePickerClose: EventEmitter<EmptyTortillaDateTimePickerCustomEvent<void>>;
  /**
   * Typed text was refused and reverted: `{ text, reason }` (see `date-picker`).
   */
  emptyTortillaDateTimePickerInvalidInput: EventEmitter<EmptyTortillaDateTimePickerCustomEvent<IEmptyTortillaDateTimePickerDatePickerInvalidInput>>;
}


