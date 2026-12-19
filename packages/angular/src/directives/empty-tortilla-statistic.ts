/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaStatistic } from '@empty-tortilla/core/components/empty-tortilla-statistic.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaStatistic,
  inputs: ['description', 'descriptionClass', 'label', 'labelClass', 'locale', 'numberFormat', 'outerClass', 'prefixClass', 'suffixClass', 'trend', 'trendClass', 'trendLabel', 'trendValue', 'value', 'valueClass', 'valuePrefix', 'valueSuffix']
})
@Component({
  selector: 'empty-tortilla-statistic',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['description', 'descriptionClass', 'label', 'labelClass', 'locale', 'numberFormat', 'outerClass', 'prefixClass', 'suffixClass', 'trend', 'trendClass', 'trendLabel', 'trendValue', 'value', 'valueClass', 'valuePrefix', 'valueSuffix'],
})
export class EmptyTortillaStatistic {
  protected el: HTMLEmptyTortillaStatisticElement;
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


export declare interface EmptyTortillaStatistic extends Components.EmptyTortillaStatistic {}


