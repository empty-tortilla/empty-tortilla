/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaEmptyState } from '@empty-tortilla/core/components/empty-tortilla-empty-state.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaEmptyState,
  inputs: ['actionsClass', 'description', 'descriptionClass', 'heading', 'iconClass', 'live', 'outerClass', 'status', 'titleClass']
})
@Component({
  selector: 'empty-tortilla-empty-state',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['actionsClass', 'description', 'descriptionClass', 'heading', 'iconClass', 'live', 'outerClass', 'status', 'titleClass'],
})
export class EmptyTortillaEmptyState {
  protected el: HTMLEmptyTortillaEmptyStateElement;
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


export declare interface EmptyTortillaEmptyState extends Components.EmptyTortillaEmptyState {}


