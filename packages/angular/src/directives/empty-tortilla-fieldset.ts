/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaFieldset } from '@empty-tortilla/core/components/empty-tortilla-fieldset.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaFieldset,
  inputs: ['disabled', 'endClass', 'errorClass', 'errorLive', 'errorText', 'groupRole', 'helperClass', 'helperText', 'invalid', 'label', 'legendClass', 'outerClass', 'readonly', 'required', 'requiredIndicatorClass', 'requiredIndicatorText', 'requiredText', 'startClass']
})
@Component({
  selector: 'empty-tortilla-fieldset',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['disabled', 'endClass', 'errorClass', 'errorLive', 'errorText', 'groupRole', 'helperClass', 'helperText', 'invalid', 'label', 'legendClass', 'outerClass', 'readonly', 'required', 'requiredIndicatorClass', 'requiredIndicatorText', 'requiredText', 'startClass'],
})
export class EmptyTortillaFieldset {
  protected el: HTMLEmptyTortillaFieldsetElement;
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


export declare interface EmptyTortillaFieldset extends Components.EmptyTortillaFieldset {}


