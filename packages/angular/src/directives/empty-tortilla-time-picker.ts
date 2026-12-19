/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaTimePicker } from '@empty-tortilla/core/components/empty-tortilla-time-picker.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaTimePicker,
  inputs: ['ariaLabel', 'ariaLabelledby', 'columnClass', 'columnLabelClass', 'columnListClass', 'columnsClass', 'defaultOpen', 'defaultValue', 'disableAnimations', 'disabled', 'errorClass', 'errorLive', 'errorText', 'footerClass', 'helperClass', 'helperText', 'hourCycle', 'hourLabel', 'hourPlaceholder', 'iconClass', 'inline', 'inputMode', 'inputWrapperClass', 'invalid', 'invalidInputAnnouncement', 'label', 'labelClass', 'live', 'locale', 'minuteLabel', 'minutePlaceholder', 'minuteStep', 'name', 'open', 'openButtonClass', 'optionClass', 'outerClass', 'panelClass', 'panelLabel', 'panelNameFormat', 'periodLabel', 'periodPlaceholder', 'placeholder', 'placement', 'readonly', 'required', 'requiredMessage', 'secondLabel', 'secondPlaceholder', 'secondStep', 'segmentClass', 'segmentsClass', 'selectedAnnouncement', 'separatorClass', 'showSeconds', 'strategy', 'triggerClass', 'value', 'zIndex'],
  methods: ['show', 'hide']
})
@Component({
  selector: 'empty-tortilla-time-picker',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['ariaLabel', 'ariaLabelledby', 'columnClass', 'columnLabelClass', 'columnListClass', 'columnsClass', 'defaultOpen', 'defaultValue', 'disableAnimations', 'disabled', 'errorClass', 'errorLive', 'errorText', 'footerClass', 'helperClass', 'helperText', 'hourCycle', 'hourLabel', 'hourPlaceholder', 'iconClass', 'inline', 'inputMode', 'inputWrapperClass', 'invalid', 'invalidInputAnnouncement', 'label', 'labelClass', 'live', 'locale', 'minuteLabel', 'minutePlaceholder', 'minuteStep', 'name', 'open', 'openButtonClass', 'optionClass', 'outerClass', 'panelClass', 'panelLabel', 'panelNameFormat', 'periodLabel', 'periodPlaceholder', 'placeholder', 'placement', 'readonly', 'required', 'requiredMessage', 'secondLabel', 'secondPlaceholder', 'secondStep', 'segmentClass', 'segmentsClass', 'selectedAnnouncement', 'separatorClass', 'showSeconds', 'strategy', 'triggerClass', 'value', 'zIndex'],
  outputs: ['emptyTortillaTimePickerChange', 'emptyTortillaTimePickerOpen', 'emptyTortillaTimePickerClose', 'emptyTortillaTimePickerInvalidInput'],
})
export class EmptyTortillaTimePicker {
  protected el: HTMLEmptyTortillaTimePickerElement;
  @Output() emptyTortillaTimePickerChange = new EventEmitter<EmptyTortillaTimePickerCustomEvent<string | null>>();
  @Output() emptyTortillaTimePickerOpen = new EventEmitter<EmptyTortillaTimePickerCustomEvent<void>>();
  @Output() emptyTortillaTimePickerClose = new EventEmitter<EmptyTortillaTimePickerCustomEvent<void>>();
  @Output() emptyTortillaTimePickerInvalidInput = new EventEmitter<EmptyTortillaTimePickerCustomEvent<{ text: string }>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaTimePickerCustomEvent } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaTimePicker extends Components.EmptyTortillaTimePicker {
  /**
   * The user changed the time: the ISO time "HH:mm" or "HH:mm:ss", or `null` when cleared.
Cancelable: `preventDefault()` restores the previous value.
   */
  emptyTortillaTimePickerChange: EventEmitter<EmptyTortillaTimePickerCustomEvent<string | null>>;
  /**
   * The panel opened — by the user, `show()` or `open` set from script. Never at load
(`defaultOpen`).
   */
  emptyTortillaTimePickerOpen: EventEmitter<EmptyTortillaTimePickerCustomEvent<void>>;
  /**
   * The panel closed — by the user, `hide()` or `open` set from script.
   */
  emptyTortillaTimePickerClose: EventEmitter<EmptyTortillaTimePickerCustomEvent<void>>;
  /**
   * Typed text could not be read as a time and was reverted: `{ text }` is what was typed. The
picker also shows and announces `invalidInputAnnouncement`.
   */
  emptyTortillaTimePickerInvalidInput: EventEmitter<EmptyTortillaTimePickerCustomEvent<{ text: string }>>;
}


