/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaMark } from '@empty-tortilla/core/components/empty-tortilla-mark.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaMark,
  inputs: ['announce', 'announceEnd', 'announceStart', 'outerClass', 'text']
})
@Component({
  selector: 'empty-tortilla-mark',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['announce', 'announceEnd', 'announceStart', 'outerClass', 'text'],
})
export class EmptyTortillaMark {
  protected el: HTMLEmptyTortillaMarkElement;
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


export declare interface EmptyTortillaMark extends Components.EmptyTortillaMark {}


