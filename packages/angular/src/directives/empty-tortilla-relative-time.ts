/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaRelativeTime } from '@empty-tortilla/core/components/empty-tortilla-relative-time.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaRelativeTime,
  inputs: ['absoluteAfter', 'absoluteFormat', 'datetime', 'labels', 'locale', 'numeric', 'outerClass', 'textClass', 'tick', 'unitStyle', 'variant'],
  methods: ['refresh']
})
@Component({
  selector: 'empty-tortilla-relative-time',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['absoluteAfter', 'absoluteFormat', 'datetime', 'labels', 'locale', 'numeric', 'outerClass', 'textClass', 'tick', 'unitStyle', 'variant'],
  outputs: ['emptyTortillaRelativeTimeChange'],
})
export class EmptyTortillaRelativeTime {
  protected el: HTMLEmptyTortillaRelativeTimeElement;
  @Output() emptyTortillaRelativeTimeChange = new EventEmitter<EmptyTortillaRelativeTimeCustomEvent<IEmptyTortillaRelativeTimeRelativeTimeFace>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaRelativeTimeCustomEvent } from '@empty-tortilla/core/components';
import type { RelativeTimeFace as IEmptyTortillaRelativeTimeRelativeTimeFace } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaRelativeTime extends Components.EmptyTortillaRelativeTime {
  /**
   * The phrase changed: as time passes, or after a prop change. Not fired for the first face.
   */
  emptyTortillaRelativeTimeChange: EventEmitter<EmptyTortillaRelativeTimeCustomEvent<IEmptyTortillaRelativeTimeRelativeTimeFace>>;
}


