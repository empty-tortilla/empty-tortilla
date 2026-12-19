/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaTimeline } from '@empty-tortilla/core/components/empty-tortilla-timeline.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaTimeline,
  inputs: ['ariaLabel', 'ariaLabelledby', 'disabled', 'listClass', 'live', 'orientation', 'outerClass', 'selectedAnnouncement']
})
@Component({
  selector: 'empty-tortilla-timeline',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['ariaLabel', 'ariaLabelledby', 'disabled', 'listClass', 'live', 'orientation', 'outerClass', 'selectedAnnouncement'],
  outputs: ['emptyTortillaTimelineChange'],
})
export class EmptyTortillaTimeline {
  protected el: HTMLEmptyTortillaTimelineElement;
  @Output() emptyTortillaTimelineChange = new EventEmitter<EmptyTortillaTimelineCustomEvent<{ value: string; label: string }>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaTimelineCustomEvent } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaTimeline extends Components.EmptyTortillaTimeline {
  /**
   * Relays each item's click. A convenience so you can listen once at the
parent instead of on every item — this component never reads `selected`
anywhere, so emitting this is the *only* thing it does in response to a
click; updating `selected` on the right item is entirely up to you.
   */
  emptyTortillaTimelineChange: EventEmitter<EmptyTortillaTimelineCustomEvent<{ value: string; label: string }>>;
}


