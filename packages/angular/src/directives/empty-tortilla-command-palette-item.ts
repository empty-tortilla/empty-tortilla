/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaCommandPaletteItem } from '@empty-tortilla/core/components/empty-tortilla-command-palette-item.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaCommandPaletteItem,
  inputs: ['description', 'disabled', 'group', 'keywords', 'label', 'value']
})
@Component({
  selector: 'empty-tortilla-command-palette-item',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['description', 'disabled', 'group', 'keywords', 'label', { name: 'value', required: true }],
})
export class EmptyTortillaCommandPaletteItem {
  protected el: HTMLEmptyTortillaCommandPaletteItemElement;
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


export declare interface EmptyTortillaCommandPaletteItem extends Components.EmptyTortillaCommandPaletteItem {}


