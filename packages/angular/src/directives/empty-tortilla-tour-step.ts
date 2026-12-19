/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaTourStep } from '@empty-tortilla/core/components/empty-tortilla-tour-step.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaTourStep,
  inputs: ['active', 'description', 'descriptionClass', 'heading', 'outerClass', 'placement', 'target', 'titleClass', 'value']
})
@Component({
  selector: 'empty-tortilla-tour-step',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['active', 'description', 'descriptionClass', 'heading', 'outerClass', 'placement', 'target', 'titleClass', 'value'],
})
export class EmptyTortillaTourStep {
  protected el: HTMLEmptyTortillaTourStepElement;
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


export declare interface EmptyTortillaTourStep extends Components.EmptyTortillaTourStep {}


