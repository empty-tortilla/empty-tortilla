/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaAvatar } from '@empty-tortilla/core/components/empty-tortilla-avatar.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaAvatar,
  inputs: ['alt', 'fallbackClass', 'imageClass', 'initialsMax', 'label', 'labelClass', 'labelPlacement', 'live', 'name', 'outerClass', 'showSkeleton', 'skeletonClass', 'src', 'wrapperClass']
})
@Component({
  selector: 'empty-tortilla-avatar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['alt', 'fallbackClass', 'imageClass', 'initialsMax', 'label', 'labelClass', 'labelPlacement', 'live', 'name', 'outerClass', 'showSkeleton', 'skeletonClass', 'src', 'wrapperClass'],
  outputs: ['emptyTortillaAvatarLoad', 'emptyTortillaAvatarError'],
})
export class EmptyTortillaAvatar {
  protected el: HTMLEmptyTortillaAvatarElement;
  @Output() emptyTortillaAvatarLoad = new EventEmitter<EmptyTortillaAvatarCustomEvent<void>>();
  @Output() emptyTortillaAvatarError = new EventEmitter<EmptyTortillaAvatarCustomEvent<void>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaAvatarCustomEvent } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaAvatar extends Components.EmptyTortillaAvatar {
  /**
   * Fires when the image finishes loading.
   */
  emptyTortillaAvatarLoad: EventEmitter<EmptyTortillaAvatarCustomEvent<void>>;
  /**
   * Fires when the image fails to load.
   */
  emptyTortillaAvatarError: EventEmitter<EmptyTortillaAvatarCustomEvent<void>>;
}


