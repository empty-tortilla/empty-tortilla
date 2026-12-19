/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaEditable } from '@empty-tortilla/core/components/empty-tortilla-editable.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaEditable,
  inputs: ['actionsClass', 'ariaDescribedby', 'ariaLabel', 'ariaLabelledby', 'cancelButtonClass', 'cancelLabel', 'confirmButtonClass', 'confirmLabel', 'defaultEditing', 'defaultValue', 'disabled', 'displayClass', 'editing', 'errorClass', 'errorLive', 'errorText', 'helperClass', 'helperText', 'inputClass', 'invalid', 'keepOpenOnBlur', 'label', 'labelClass', 'multiline', 'name', 'outerClass', 'placeholder', 'readonly', 'required', 'requiredMessage', 'requiredText', 'rows', 'showActions', 'value'],
  methods: ['edit', 'setFocus']
})
@Component({
  selector: 'empty-tortilla-editable',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['actionsClass', 'ariaDescribedby', 'ariaLabel', 'ariaLabelledby', 'cancelButtonClass', 'cancelLabel', 'confirmButtonClass', 'confirmLabel', 'defaultEditing', 'defaultValue', 'disabled', 'displayClass', 'editing', 'errorClass', 'errorLive', 'errorText', 'helperClass', 'helperText', 'inputClass', 'invalid', 'keepOpenOnBlur', 'label', 'labelClass', 'multiline', 'name', 'outerClass', 'placeholder', 'readonly', 'required', 'requiredMessage', 'requiredText', 'rows', 'showActions', 'value'],
  outputs: ['emptyTortillaEditableChange', 'emptyTortillaEditableEdit'],
})
export class EmptyTortillaEditable {
  protected el: HTMLEmptyTortillaEditableElement;
  @Output() emptyTortillaEditableChange = new EventEmitter<EmptyTortillaEditableCustomEvent<string>>();
  @Output() emptyTortillaEditableEdit = new EventEmitter<EmptyTortillaEditableCustomEvent<boolean>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaEditableCustomEvent } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaEditable extends Components.EmptyTortillaEditable {
  /**
   * Fires when the user commits a changed text (Enter, leaving the editor, the confirm
button), with the text. Cancelable: `preventDefault()` restores the text from before the
edit. Also fires once after a form reset that changed the text.
   */
  emptyTortillaEditableChange: EventEmitter<EmptyTortillaEditableCustomEvent<string>>;
  /**
   * Fires when the user opens or closes the editor (commit or cancel).
   */
  emptyTortillaEditableEdit: EventEmitter<EmptyTortillaEditableCustomEvent<boolean>>;
}


