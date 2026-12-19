/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaCascader } from '@empty-tortilla/core/components/empty-tortilla-cascader.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaCascader,
  inputs: ['ariaDescribedby', 'ariaLabel', 'ariaLabelledby', 'branchIndicatorClass', 'branchText', 'changeOnSelect', 'chevronClass', 'columnClass', 'defaultOpen', 'defaultValue', 'disabled', 'errorClass', 'errorLive', 'errorText', 'helperClass', 'helperText', 'invalid', 'label', 'labelClass', 'listboxClass', 'name', 'open', 'optionClass', 'optionLabelClass', 'orientation', 'outerClass', 'panelClass', 'panelColumnsClass', 'placeholder', 'placement', 'popoverClass', 'popupLabel', 'readonly', 'required', 'requiredMessage', 'separator', 'strategy', 'treeClass', 'treeItemClass', 'triggerButtonClass', 'triggerId', 'triggerLabelClass', 'value', 'zIndex'],
  methods: ['show', 'hide']
})
@Component({
  selector: 'empty-tortilla-cascader',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['ariaDescribedby', 'ariaLabel', 'ariaLabelledby', 'branchIndicatorClass', 'branchText', 'changeOnSelect', 'chevronClass', 'columnClass', 'defaultOpen', 'defaultValue', 'disabled', 'errorClass', 'errorLive', 'errorText', 'helperClass', 'helperText', 'invalid', 'label', 'labelClass', 'listboxClass', 'name', 'open', 'optionClass', 'optionLabelClass', 'orientation', 'outerClass', 'panelClass', 'panelColumnsClass', 'placeholder', 'placement', 'popoverClass', 'popupLabel', 'readonly', 'required', 'requiredMessage', 'separator', 'strategy', 'treeClass', 'treeItemClass', 'triggerButtonClass', 'triggerId', 'triggerLabelClass', 'value', 'zIndex'],
  outputs: ['emptyTortillaCascaderChange', 'emptyTortillaCascaderOpen', 'emptyTortillaCascaderClose'],
})
export class EmptyTortillaCascader {
  protected el: HTMLEmptyTortillaCascaderElement;
  @Output() emptyTortillaCascaderChange = new EventEmitter<CustomEvent<string[] | null>>();
  @Output() emptyTortillaCascaderOpen = new EventEmitter<CustomEvent<void>>();
  @Output() emptyTortillaCascaderClose = new EventEmitter<CustomEvent<void>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


export declare interface EmptyTortillaCascader extends Components.EmptyTortillaCascader {
  /**
   * Fires with the committed path whenever the user selects a leaf (or a branch, with
`changeOnSelect`); `null` when a form reset empties it. Cancelable: `preventDefault()`
keeps the previous path.
   */
  emptyTortillaCascaderChange: EventEmitter<CustomEvent<string[] | null>>;
  /**
   * The panel opened (a gesture, `open`, `show()`); never at load.
   */
  emptyTortillaCascaderOpen: EventEmitter<CustomEvent<void>>;
  /**
   * The panel closed (a gesture, a pick, `open`, `hide()`).
   */
  emptyTortillaCascaderClose: EventEmitter<CustomEvent<void>>;
}


