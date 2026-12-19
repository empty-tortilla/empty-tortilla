/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaField } from '@empty-tortilla/core/components/empty-tortilla-field.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaField,
  inputs: ['controlClass', 'controlWrapperClass', 'disabled', 'endClass', 'errorClass', 'errorLive', 'errorText', 'for', 'helperClass', 'helperText', 'hideLabel', 'invalid', 'label', 'labelClass', 'labelId', 'outerClass', 'required', 'requiredIndicatorClass', 'requiredIndicatorText', 'startClass', 'state']
})
@Component({
  selector: 'empty-tortilla-field',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['controlClass', 'controlWrapperClass', 'disabled', 'endClass', 'errorClass', 'errorLive', 'errorText', 'for', 'helperClass', 'helperText', 'hideLabel', 'invalid', 'label', 'labelClass', 'labelId', 'outerClass', 'required', 'requiredIndicatorClass', 'requiredIndicatorText', 'startClass', 'state'],
})
export class EmptyTortillaField {
  protected el: HTMLEmptyTortillaFieldElement;
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


export declare interface EmptyTortillaField extends Components.EmptyTortillaField {}


