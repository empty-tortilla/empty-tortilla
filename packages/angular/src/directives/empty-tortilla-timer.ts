/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaTimer } from '@empty-tortilla/core/components/empty-tortilla-timer.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaTimer,
  inputs: ['announceEvery', 'announceOverdueOnStart', 'announceTemplate', 'autostart', 'completeLabel', 'datetime', 'displayClass', 'duration', 'faceLive', 'label', 'labels', 'live', 'locale', 'maxUnits', 'mode', 'outerClass', 'running', 'separatorClass', 'showHours', 'showMilliseconds', 'unitClass', 'unitDisplay'],
  methods: ['start', 'pause', 'reset']
})
@Component({
  selector: 'empty-tortilla-timer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['announceEvery', 'announceOverdueOnStart', 'announceTemplate', 'autostart', 'completeLabel', 'datetime', 'displayClass', 'duration', 'faceLive', 'label', 'labels', 'live', 'locale', 'maxUnits', 'mode', 'outerClass', 'running', 'separatorClass', 'showHours', 'showMilliseconds', 'unitClass', 'unitDisplay'],
  outputs: ['emptyTortillaTimerTick', 'emptyTortillaTimerComplete', 'emptyTortillaTimerChange'],
})
export class EmptyTortillaTimer {
  protected el: HTMLEmptyTortillaTimerElement;
  @Output() emptyTortillaTimerTick = new EventEmitter<EmptyTortillaTimerCustomEvent<IEmptyTortillaTimerTimerTickDetail>>();
  @Output() emptyTortillaTimerComplete = new EventEmitter<EmptyTortillaTimerCustomEvent<void>>();
  @Output() emptyTortillaTimerChange = new EventEmitter<EmptyTortillaTimerCustomEvent<boolean>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaTimerCustomEvent } from '@empty-tortilla/core/components';
import type { TimerTickDetail as IEmptyTortillaTimerTimerTickDetail } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaTimer extends Components.EmptyTortillaTimer {
  /**
   * Every change of the face: each second in countdown mode, each change of the smallest shown unit in relative mode.
   */
  emptyTortillaTimerTick: EventEmitter<EmptyTortillaTimerCustomEvent<IEmptyTortillaTimerTimerTickDetail>>;
  /**
   * The countdown reached zero: the duration ran out, or the deadline passed. A relative timer
whose clock starts past its deadline fires it once at that start, unless
`announceOverdueOnStart` is `false`.
   */
  emptyTortillaTimerComplete: EventEmitter<EmptyTortillaTimerCustomEvent<void>>;
  /**
   * `running` changed after load, whoever changed it (`start()`, `pause()`, the prop, or the
countdown completing). `autostart` does not fire it.
   */
  emptyTortillaTimerChange: EventEmitter<EmptyTortillaTimerCustomEvent<boolean>>;
}


