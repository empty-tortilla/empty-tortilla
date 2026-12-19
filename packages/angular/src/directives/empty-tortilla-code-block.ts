/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaCodeBlock } from '@empty-tortilla/core/components/empty-tortilla-code-block.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaCodeBlock,
  inputs: ['actionsClass', 'code', 'codeClass', 'label', 'language', 'lineNumbersClass', 'maxHeight', 'outerClass', 'preClass', 'showLineNumbers', 'startLine', 'wrap']
})
@Component({
  selector: 'empty-tortilla-code-block',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['actionsClass', 'code', 'codeClass', 'label', 'language', 'lineNumbersClass', 'maxHeight', 'outerClass', 'preClass', 'showLineNumbers', 'startLine', 'wrap'],
})
export class EmptyTortillaCodeBlock {
  protected el: HTMLEmptyTortillaCodeBlockElement;
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


export declare interface EmptyTortillaCodeBlock extends Components.EmptyTortillaCodeBlock {}


