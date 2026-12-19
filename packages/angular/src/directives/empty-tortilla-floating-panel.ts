/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaFloatingPanel } from '@empty-tortilla/core/components/empty-tortilla-floating-panel.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaFloatingPanel,
  inputs: ['bodyClass', 'boundary', 'closeButtonClass', 'closeLabel', 'closeOnEscape', 'defaultOpen', 'footerClass', 'headerClass', 'heading', 'height', 'hideCloseButton', 'keyboardStep', 'label', 'live', 'locale', 'maxHeight', 'maxWidth', 'minHeight', 'minWidth', 'movable', 'moveAnnouncement', 'moveDownLabel', 'moveHandleClass', 'moveHandleLabel', 'moveLeftLabel', 'moveRightLabel', 'moveUpLabel', 'narrowerLabel', 'open', 'panelClass', 'resizable', 'resizeAnnouncement', 'resizeHandleClass', 'resizeHandleLabel', 'shorterLabel', 'stepControlClass', 'stepControls', 'stepControlsClass', 'stepControlsLabel', 'strategy', 'tallerLabel', 'titleClass', 'widerLabel', 'width', 'x', 'y', 'zIndex'],
  methods: ['show', 'hide', 'moveTo', 'resizeTo']
})
@Component({
  selector: 'empty-tortilla-floating-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['bodyClass', 'boundary', 'closeButtonClass', 'closeLabel', 'closeOnEscape', 'defaultOpen', 'footerClass', 'headerClass', 'heading', 'height', 'hideCloseButton', 'keyboardStep', 'label', 'live', 'locale', 'maxHeight', 'maxWidth', 'minHeight', 'minWidth', 'movable', 'moveAnnouncement', 'moveDownLabel', 'moveHandleClass', 'moveHandleLabel', 'moveLeftLabel', 'moveRightLabel', 'moveUpLabel', 'narrowerLabel', 'open', 'panelClass', 'resizable', 'resizeAnnouncement', 'resizeHandleClass', 'resizeHandleLabel', 'shorterLabel', 'stepControlClass', 'stepControls', 'stepControlsClass', 'stepControlsLabel', 'strategy', 'tallerLabel', 'titleClass', 'widerLabel', 'width', 'x', 'y', 'zIndex'],
  outputs: ['emptyTortillaFloatingPanelOpen', 'emptyTortillaFloatingPanelClose', 'emptyTortillaFloatingPanelMove', 'emptyTortillaFloatingPanelResize', 'emptyTortillaFloatingPanelChange'],
})
export class EmptyTortillaFloatingPanel {
  protected el: HTMLEmptyTortillaFloatingPanelElement;
  @Output() emptyTortillaFloatingPanelOpen = new EventEmitter<CustomEvent<void>>();
  @Output() emptyTortillaFloatingPanelClose = new EventEmitter<CustomEvent<void>>();
  @Output() emptyTortillaFloatingPanelMove = new EventEmitter<CustomEvent<{ x: number; y: number }>>();
  @Output() emptyTortillaFloatingPanelResize = new EventEmitter<CustomEvent<{ width: number; height: number }>>();
  @Output() emptyTortillaFloatingPanelChange = new EventEmitter<CustomEvent<IEmptyTortillaFloatingPanelFloatingPanelRect>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { FloatingPanelRect as IEmptyTortillaFloatingPanelFloatingPanelRect } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaFloatingPanel extends Components.EmptyTortillaFloatingPanel {
  /**
   * Fires when the panel opens, however it was opened (never for the state it loads in).
   */
  emptyTortillaFloatingPanelOpen: EventEmitter<CustomEvent<void>>;
  /**
   * Fires when the panel closes, however it was closed, after any exit animation.
   */
  emptyTortillaFloatingPanelClose: EventEmitter<CustomEvent<void>>;
  /**
   * Fires on every step of a move (pointer, keys or step controls).
   */
  emptyTortillaFloatingPanelMove: EventEmitter<CustomEvent<{ x: number; y: number }>>;
  /**
   * Fires on every step of a resize (pointer, keys or step controls).
   */
  emptyTortillaFloatingPanelResize: EventEmitter<CustomEvent<{ width: number; height: number }>>;
  /**
   * Fires once per gesture — pointer release, each key press or step control — with the whole rect.
   */
  emptyTortillaFloatingPanelChange: EventEmitter<CustomEvent<IEmptyTortillaFloatingPanelFloatingPanelRect>>;
}


