/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaScheduler } from '@empty-tortilla/core/components/empty-tortilla-scheduler.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaScheduler,
  inputs: ['allDayCellClass', 'allDayEventLabel', 'allDayLabel', 'allDayLabelClass', 'calendarClass', 'cancelledLabel', 'date', 'dayEventsHint', 'dayEventsLabel', 'dayHeaderClass', 'dayLabel', 'defaultDate', 'defaultView', 'disabled', 'endHour', 'eventClass', 'eventLabel', 'eventPositionLabel', 'events', 'firstDayOfWeek', 'grabbedLabel', 'label', 'live', 'locale', 'monthClass', 'monthDayButtonClass', 'monthDayCellClass', 'monthDayContentClass', 'monthGridClass', 'monthLabel', 'monthWeekdayClass', 'movable', 'moveHint', 'movedLabel', 'multiDayEventLabel', 'navButtonClass', 'navClass', 'nextLabel', 'outerClass', 'previousLabel', 'readonly', 'slotClass', 'slotMinutes', 'startHour', 'timeGridClass', 'timeLabelClass', 'titleClass', 'titleLive', 'titlebarClass', 'todayLabel', 'toolbarClass', 'toolbarLabel', 'view', 'viewButtonClass', 'viewsClass', 'weekLabel'],
  methods: ['next', 'previous', 'today', 'goTo', 'setView']
})
@Component({
  selector: 'empty-tortilla-scheduler',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['allDayCellClass', 'allDayEventLabel', 'allDayLabel', 'allDayLabelClass', 'calendarClass', 'cancelledLabel', 'date', 'dayEventsHint', 'dayEventsLabel', 'dayHeaderClass', 'dayLabel', 'defaultDate', 'defaultView', 'disabled', 'endHour', 'eventClass', 'eventLabel', 'eventPositionLabel', 'events', 'firstDayOfWeek', 'grabbedLabel', 'label', 'live', 'locale', 'monthClass', 'monthDayButtonClass', 'monthDayCellClass', 'monthDayContentClass', 'monthGridClass', 'monthLabel', 'monthWeekdayClass', 'movable', 'moveHint', 'movedLabel', 'multiDayEventLabel', 'navButtonClass', 'navClass', 'nextLabel', 'outerClass', 'previousLabel', 'readonly', 'slotClass', 'slotMinutes', 'startHour', 'timeGridClass', 'timeLabelClass', 'titleClass', 'titleLive', 'titlebarClass', 'todayLabel', 'toolbarClass', 'toolbarLabel', 'view', 'viewButtonClass', 'viewsClass', 'weekLabel'],
  outputs: ['emptyTortillaSchedulerEventClick', 'emptyTortillaSchedulerEventMove', 'emptyTortillaSchedulerDateSelect', 'emptyTortillaSchedulerChange'],
})
export class EmptyTortillaScheduler {
  protected el: HTMLEmptyTortillaSchedulerElement;
  @Output() emptyTortillaSchedulerEventClick = new EventEmitter<EmptyTortillaSchedulerCustomEvent<{ event: IEmptyTortillaSchedulerSchedulerEvent }>>();
  @Output() emptyTortillaSchedulerEventMove = new EventEmitter<EmptyTortillaSchedulerCustomEvent<IEmptyTortillaSchedulerSchedulerEventMoveDetail>>();
  @Output() emptyTortillaSchedulerDateSelect = new EventEmitter<EmptyTortillaSchedulerCustomEvent<{ date: string }>>();
  @Output() emptyTortillaSchedulerChange = new EventEmitter<EmptyTortillaSchedulerCustomEvent<IEmptyTortillaSchedulerSchedulerChangeDetail>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaSchedulerCustomEvent } from '@empty-tortilla/core/components';
import type { SchedulerEvent as IEmptyTortillaSchedulerSchedulerEvent } from '@empty-tortilla/core/components';
import type { SchedulerEventMoveDetail as IEmptyTortillaSchedulerSchedulerEventMoveDetail } from '@empty-tortilla/core/components';
import type { SchedulerChangeDetail as IEmptyTortillaSchedulerSchedulerChangeDetail } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaScheduler extends Components.EmptyTortillaScheduler {
  /**
   * An event was clicked (or activated by keyboard).
   */
  emptyTortillaSchedulerEventClick: EventEmitter<EmptyTortillaSchedulerCustomEvent<{ event: IEmptyTortillaSchedulerSchedulerEvent }>>;
  /**
   * An event was moved; `start`/`end` are where it should now be. `allDay` is present when
the move took the event across the all-day row and the time grid. Update `events` to apply.
   */
  emptyTortillaSchedulerEventMove: EventEmitter<EmptyTortillaSchedulerCustomEvent<IEmptyTortillaSchedulerSchedulerEventMoveDetail>>;
  /**
   * A day was clicked, in the month grid or a column header.
   */
  emptyTortillaSchedulerDateSelect: EventEmitter<EmptyTortillaSchedulerCustomEvent<{ date: string }>>;
  /**
   * The user changed the view or the date: the view buttons, previous, today or next, an arrow
key that took focus to a day the view did not show, or a keyboard move the view followed.
Setting `view` or `date`, or calling a method, fires nothing.
   */
  emptyTortillaSchedulerChange: EventEmitter<EmptyTortillaSchedulerCustomEvent<IEmptyTortillaSchedulerSchedulerChangeDetail>>;
}


