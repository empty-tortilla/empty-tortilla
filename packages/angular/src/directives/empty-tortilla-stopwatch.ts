/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaStopwatch } from '@empty-tortilla/core/components/empty-tortilla-stopwatch.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaStopwatch,
  inputs: ['announceEvery', 'announceTemplate', 'autostart', 'displayClass', 'faceLive', 'label', 'lapTemplate', 'live', 'locale', 'outerClass', 'running', 'separatorClass', 'showHours', 'showMilliseconds', 'unitClass'],
  methods: ['start', 'pause', 'reset', 'lap', 'laps']
})
@Component({
  selector: 'empty-tortilla-stopwatch',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['announceEvery', 'announceTemplate', 'autostart', 'displayClass', 'faceLive', 'label', 'lapTemplate', 'live', 'locale', 'outerClass', 'running', 'separatorClass', 'showHours', 'showMilliseconds', 'unitClass'],
  outputs: ['emptyTortillaStopwatchTick', 'emptyTortillaStopwatchChange', 'emptyTortillaStopwatchLap'],
})
export class EmptyTortillaStopwatch {
  protected el: HTMLEmptyTortillaStopwatchElement;
  @Output() emptyTortillaStopwatchTick = new EventEmitter<EmptyTortillaStopwatchCustomEvent<IEmptyTortillaStopwatchStopwatchTickDetail>>();
  @Output() emptyTortillaStopwatchChange = new EventEmitter<EmptyTortillaStopwatchCustomEvent<boolean>>();
  @Output() emptyTortillaStopwatchLap = new EventEmitter<EmptyTortillaStopwatchCustomEvent<IEmptyTortillaStopwatchStopwatchLap>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaStopwatchCustomEvent } from '@empty-tortilla/core/components';
import type { StopwatchTickDetail as IEmptyTortillaStopwatchStopwatchTickDetail } from '@empty-tortilla/core/components';
import type { StopwatchLap as IEmptyTortillaStopwatchStopwatchLap } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaStopwatch extends Components.EmptyTortillaStopwatch {
  /**
   * Every second while running, with the elapsed milliseconds.
   */
  emptyTortillaStopwatchTick: EventEmitter<EmptyTortillaStopwatchCustomEvent<IEmptyTortillaStopwatchStopwatchTickDetail>>;
  /**
   * `running` changed after load, whoever changed it (`start()`, `pause()`, the prop).
`autostart` fires nothing.
   */
  emptyTortillaStopwatchChange: EventEmitter<EmptyTortillaStopwatchCustomEvent<boolean>>;
  /**
   * `lap()` recorded a lap.
   */
  emptyTortillaStopwatchLap: EventEmitter<EmptyTortillaStopwatchCustomEvent<IEmptyTortillaStopwatchStopwatchLap>>;
}


