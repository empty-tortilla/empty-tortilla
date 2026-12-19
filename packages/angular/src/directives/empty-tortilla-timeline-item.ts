/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaTimelineItem } from '@empty-tortilla/core/components/empty-tortilla-timeline-item.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaTimelineItem,
  inputs: ['connectorClass', 'contentClass', 'disabled', 'itemClass', 'label', 'labelClass', 'markerClass', 'outerClass', 'selected', 'value']
})
@Component({
  selector: 'empty-tortilla-timeline-item',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['connectorClass', 'contentClass', 'disabled', 'itemClass', 'label', 'labelClass', 'markerClass', 'outerClass', 'selected', 'value'],
  outputs: ['emptyTortillaTimelineItemClick'],
})
export class EmptyTortillaTimelineItem {
  protected el: HTMLEmptyTortillaTimelineItemElement;
  @Output() emptyTortillaTimelineItemClick = new EventEmitter<EmptyTortillaTimelineItemCustomEvent<{ value: string; label: string }>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaTimelineItemCustomEvent } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaTimelineItem extends Components.EmptyTortillaTimelineItem {
  /**
   * Fires on click (when not disabled). The parent timeline relays it as
`emptyTortillaTimelineChange` (a convenience — listen at either level); neither
level updates `selected` on your behalf. Also fires on Enter/Space when
this item's button has focus — free native `<button>` activation
behavior, no custom key handling needed here.
   */
  emptyTortillaTimelineItemClick: EventEmitter<EmptyTortillaTimelineItemCustomEvent<{ value: string; label: string }>>;
}


