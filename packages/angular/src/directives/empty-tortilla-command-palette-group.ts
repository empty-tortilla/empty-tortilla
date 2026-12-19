/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaCommandPaletteGroup } from '@empty-tortilla/core/components/empty-tortilla-command-palette-group.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaCommandPaletteGroup,
  inputs: ['groupClass', 'label', 'value']
})
@Component({
  selector: 'empty-tortilla-command-palette-group',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['groupClass', { name: 'label', required: true }, 'value'],
})
export class EmptyTortillaCommandPaletteGroup {
  protected el: HTMLEmptyTortillaCommandPaletteGroupElement;
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


export declare interface EmptyTortillaCommandPaletteGroup extends Components.EmptyTortillaCommandPaletteGroup {}


