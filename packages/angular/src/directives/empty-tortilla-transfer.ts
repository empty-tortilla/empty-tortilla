/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaTransfer } from '@empty-tortilla/core/components/empty-tortilla-transfer.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaTransfer,
  inputs: ['ariaDescribedby', 'ariaLabel', 'ariaLabelledby', 'controlsClass', 'countLabel', 'defaultValue', 'disabled', 'dragCountLabel', 'dragPreviewClass', 'dragToMove', 'headerClass', 'itemsMovedLabel', 'listboxClass', 'live', 'locale', 'moveAll', 'moveAllToSourceLabel', 'moveAllToTargetLabel', 'moveButtonClass', 'moveDownLabel', 'moveToSourceLabel', 'moveToTargetLabel', 'moveUpLabel', 'movedLabel', 'movedToPaneLabel', 'name', 'optionClass', 'orderableTarget', 'outerClass', 'paneClass', 'required', 'requiredMessage', 'selectAll', 'selectAllClass', 'selectAllLabel', 'sourceLabel', 'targetControlsClass', 'targetLabel', 'value']
})
@Component({
  selector: 'empty-tortilla-transfer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['ariaDescribedby', 'ariaLabel', 'ariaLabelledby', 'controlsClass', 'countLabel', 'defaultValue', 'disabled', 'dragCountLabel', 'dragPreviewClass', 'dragToMove', 'headerClass', 'itemsMovedLabel', 'listboxClass', 'live', 'locale', 'moveAll', 'moveAllToSourceLabel', 'moveAllToTargetLabel', 'moveButtonClass', 'moveDownLabel', 'moveToSourceLabel', 'moveToTargetLabel', 'moveUpLabel', 'movedLabel', 'movedToPaneLabel', 'name', 'optionClass', 'orderableTarget', 'outerClass', 'paneClass', 'required', 'requiredMessage', 'selectAll', 'selectAllClass', 'selectAllLabel', 'sourceLabel', 'targetControlsClass', 'targetLabel', 'value'],
  outputs: ['emptyTortillaTransferChange'],
})
export class EmptyTortillaTransfer {
  protected el: HTMLEmptyTortillaTransferElement;
  @Output() emptyTortillaTransferChange = new EventEmitter<EmptyTortillaTransferCustomEvent<string[]>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaTransferCustomEvent } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaTransfer extends Components.EmptyTortillaTransfer {
  /**
   * Fires with the new target-pane values whenever the user moves items in either direction
(or reorders them). Cancelable: `preventDefault()` puts them back.
   */
  emptyTortillaTransferChange: EventEmitter<EmptyTortillaTransferCustomEvent<string[]>>;
}


