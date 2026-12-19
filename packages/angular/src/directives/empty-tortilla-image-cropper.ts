/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaImageCropper } from '@empty-tortilla/core/components/empty-tortilla-image-cropper.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaImageCropper,
  inputs: ['alt', 'ariaDescribedby', 'ariaLabel', 'ariaLabelledby', 'aspectRatio', 'controlButtonClass', 'controlsClass', 'controlsLabel', 'cropClass', 'cropLabel', 'crossOrigin', 'defaultValue', 'disabled', 'errorClass', 'errorLive', 'errorText', 'handleClass', 'helperClass', 'helperText', 'imageClass', 'imageHeight', 'imageWidth', 'initialArea', 'invalid', 'keyboardStep', 'label', 'labelClass', 'live', 'locale', 'minHeight', 'minWidth', 'moveDownLabel', 'moveLeftLabel', 'moveRightLabel', 'moveUpLabel', 'name', 'narrowerLabel', 'outerClass', 'readonly', 'readonlyLabel', 'required', 'requiredLabel', 'requiredMessage', 'shorterLabel', 'showControls', 'src', 'stageClass', 'tallerLabel', 'value', 'widerLabel'],
  methods: ['getCrop', 'setCrop', 'reset', 'toCanvas', 'toDataURL', 'toBlob']
})
@Component({
  selector: 'empty-tortilla-image-cropper',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['alt', 'ariaDescribedby', 'ariaLabel', 'ariaLabelledby', 'aspectRatio', 'controlButtonClass', 'controlsClass', 'controlsLabel', 'cropClass', 'cropLabel', 'crossOrigin', 'defaultValue', 'disabled', 'errorClass', 'errorLive', 'errorText', 'handleClass', 'helperClass', 'helperText', 'imageClass', 'imageHeight', 'imageWidth', 'initialArea', 'invalid', 'keyboardStep', 'label', 'labelClass', 'live', 'locale', 'minHeight', 'minWidth', 'moveDownLabel', 'moveLeftLabel', 'moveRightLabel', 'moveUpLabel', 'name', 'narrowerLabel', 'outerClass', 'readonly', 'readonlyLabel', 'required', 'requiredLabel', 'requiredMessage', 'shorterLabel', 'showControls', 'src', 'stageClass', 'tallerLabel', 'value', 'widerLabel'],
  outputs: ['emptyTortillaImageCropperInput', 'emptyTortillaImageCropperChange', 'emptyTortillaImageCropperLoad'],
})
export class EmptyTortillaImageCropper {
  protected el: HTMLEmptyTortillaImageCropperElement;
  @Output() emptyTortillaImageCropperInput = new EventEmitter<EmptyTortillaImageCropperCustomEvent<IEmptyTortillaImageCropperCropRect>>();
  @Output() emptyTortillaImageCropperChange = new EventEmitter<EmptyTortillaImageCropperCustomEvent<IEmptyTortillaImageCropperCropRect>>();
  @Output() emptyTortillaImageCropperLoad = new EventEmitter<EmptyTortillaImageCropperCustomEvent<{ width: number; height: number }>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaImageCropperCustomEvent } from '@empty-tortilla/core/components';
import type { CropRect as IEmptyTortillaImageCropperCropRect } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaImageCropper extends Components.EmptyTortillaImageCropper {
  /**
   * Fires on every step of a move or resize, with the rect in natural px.
   */
  emptyTortillaImageCropperInput: EventEmitter<EmptyTortillaImageCropperCustomEvent<IEmptyTortillaImageCropperCropRect>>;
  /**
   * Fires once per gesture — pointer release, each key press, each control button — with the
rect in natural px. Cancelable: `preventDefault()` puts the box back.
   */
  emptyTortillaImageCropperChange: EventEmitter<EmptyTortillaImageCropperCustomEvent<IEmptyTortillaImageCropperCropRect>>;
  /**
   * Fires when the image (or its known size) is available.
   */
  emptyTortillaImageCropperLoad: EventEmitter<EmptyTortillaImageCropperCustomEvent<{ width: number; height: number }>>;
}


