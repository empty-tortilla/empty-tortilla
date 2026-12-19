/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaDataTableColumn } from '@empty-tortilla/core/components/empty-tortilla-data-table-column.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaDataTableColumn,
  inputs: ['colHidden', 'colKey', 'header', 'maxWidth', 'minWidth', 'sortable', 'type', 'width']
})
@Component({
  selector: 'empty-tortilla-data-table-column',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['colHidden', { name: 'colKey', required: true }, 'header', 'maxWidth', 'minWidth', 'sortable', 'type', 'width'],
})
export class EmptyTortillaDataTableColumn {
  protected el: HTMLEmptyTortillaDataTableColumnElement;
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


export declare interface EmptyTortillaDataTableColumn extends Components.EmptyTortillaDataTableColumn {}


