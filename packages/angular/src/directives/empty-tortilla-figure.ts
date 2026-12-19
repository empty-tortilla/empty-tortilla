/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaFigure } from '@empty-tortilla/core/components/empty-tortilla-figure.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaFigure,
  inputs: ['ariaLabel', 'caption', 'captionClass', 'contentClass', 'contentRole', 'description', 'descriptionClass', 'empty', 'emptyDescription', 'emptyHeading', 'emptyLive', 'headerClass', 'heading', 'legendClass', 'loading', 'loadingLabel', 'loadingLive', 'outerClass', 'ratio', 'tableCaption', 'tableClass', 'tableColumns', 'tableData', 'tableVisible', 'titleClass']
})
@Component({
  selector: 'empty-tortilla-figure',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['ariaLabel', 'caption', 'captionClass', 'contentClass', 'contentRole', 'description', 'descriptionClass', 'empty', 'emptyDescription', 'emptyHeading', 'emptyLive', 'headerClass', 'heading', 'legendClass', 'loading', 'loadingLabel', 'loadingLive', 'outerClass', 'ratio', 'tableCaption', 'tableClass', 'tableColumns', 'tableData', 'tableVisible', 'titleClass'],
})
export class EmptyTortillaFigure {
  protected el: HTMLEmptyTortillaFigureElement;
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


export declare interface EmptyTortillaFigure extends Components.EmptyTortillaFigure {}


