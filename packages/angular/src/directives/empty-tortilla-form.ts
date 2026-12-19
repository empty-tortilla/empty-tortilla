/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaForm } from '@empty-tortilla/core/components/empty-tortilla-form.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaForm,
  inputs: ['busy', 'busyLabel', 'busyLive', 'contentClass', 'disabled', 'focusFirstInvalid', 'invalidLabel', 'locale', 'nativeSubmit', 'outerClass', 'overlayClass', 'resetOnSubmit', 'spinnerClass', 'summary', 'summaryClass', 'summaryHeadingClass', 'summaryLabel', 'summaryLinkClass', 'summaryListClass', 'summaryLive', 'validateOn', 'warnOnLeave'],
  methods: ['validate', 'submit', 'reset', 'getValues', 'setValues', 'setErrors', 'clearErrors', 'isDirty']
})
@Component({
  selector: 'empty-tortilla-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['busy', 'busyLabel', 'busyLive', 'contentClass', 'disabled', 'focusFirstInvalid', 'invalidLabel', 'locale', 'nativeSubmit', 'outerClass', 'overlayClass', 'resetOnSubmit', 'spinnerClass', 'summary', 'summaryClass', 'summaryHeadingClass', 'summaryLabel', 'summaryLinkClass', 'summaryListClass', 'summaryLive', 'validateOn', 'warnOnLeave'],
  outputs: ['emptyTortillaFormSubmit', 'emptyTortillaFormInvalid', 'emptyTortillaFormChange'],
})
export class EmptyTortillaForm {
  protected el: HTMLEmptyTortillaFormElement;
  @Output() emptyTortillaFormSubmit = new EventEmitter<EmptyTortillaFormCustomEvent<IEmptyTortillaFormFormSubmitDetail>>();
  @Output() emptyTortillaFormInvalid = new EventEmitter<EmptyTortillaFormCustomEvent<{ errors: IEmptyTortillaFormFormError[] }>>();
  @Output() emptyTortillaFormChange = new EventEmitter<EmptyTortillaFormCustomEvent<IEmptyTortillaFormFormChangeDetail>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaFormCustomEvent } from '@empty-tortilla/core/components';
import type { FormSubmitDetail as IEmptyTortillaFormFormSubmitDetail } from '@empty-tortilla/core/components';
import type { FormError as IEmptyTortillaFormFormError } from '@empty-tortilla/core/components';
import type { FormChangeDetail as IEmptyTortillaFormFormChangeDetail } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaForm extends Components.EmptyTortillaForm {
  /**
   * Fires when a submit passes validation.
   */
  emptyTortillaFormSubmit: EventEmitter<EmptyTortillaFormCustomEvent<IEmptyTortillaFormFormSubmitDetail>>;
  /**
   * Fires when a submit fails validation, with every error.
   */
  emptyTortillaFormInvalid: EventEmitter<EmptyTortillaFormCustomEvent<{ errors: IEmptyTortillaFormFormError[] }>>;
  /**
   * Fires on every edit (and `setValues`), with the values and whether the form is dirty.
   */
  emptyTortillaFormChange: EventEmitter<EmptyTortillaFormCustomEvent<IEmptyTortillaFormFormChangeDetail>>;
}


