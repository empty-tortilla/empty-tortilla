/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaLabel } from '@empty-tortilla/core/components/empty-tortilla-label.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaLabel,
  inputs: ['as', 'contentSlotName', 'endClass', 'for', 'label', 'labelId', 'outerClass', 'required', 'requiredIndicatorClass', 'requiredIndicatorText', 'requiredText', 'startClass', 'state']
})
@Component({
  selector: 'empty-tortilla-label',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['as', 'contentSlotName', 'endClass', 'for', 'label', 'labelId', 'outerClass', 'required', 'requiredIndicatorClass', 'requiredIndicatorText', 'requiredText', 'startClass', 'state'],
})
export class EmptyTortillaLabel {
  protected el: HTMLEmptyTortillaLabelElement;
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


export declare interface EmptyTortillaLabel extends Components.EmptyTortillaLabel {}


