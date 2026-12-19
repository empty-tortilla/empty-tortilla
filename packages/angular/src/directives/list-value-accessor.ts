// Hand-written (not generated): the output target's accessors write `''` for an empty form
// value, which a list-valued control would read as a list of one empty string.
import { Directive, ElementRef, forwardRef } from '@angular/core';
import { NG_VALUE_ACCESSOR } from '@angular/forms';

import { ValueAccessor } from './value-accessor.js';

/** `ngModel` / `formControl` for the controls whose value is a list of strings. */
@Directive({
  /* tslint:disable-next-line:directive-selector */
  selector:
    'empty-tortilla-checkbox-group, empty-tortilla-tag-input, empty-tortilla-cascader, empty-tortilla-transfer, empty-tortilla-toggle-group, empty-tortilla-accordion',
  host: {
    '(emptyTortillaCheckboxGroupChange)': 'handleChangeEvent($event.target?.["value"])',
    '(emptyTortillaTagInputChange)': 'handleChangeEvent($event.target?.["value"])',
    '(emptyTortillaCascaderChange)': 'handleChangeEvent($event.target?.["value"])',
    '(emptyTortillaTransferChange)': 'handleChangeEvent($event.target?.["value"])',
    '(emptyTortillaToggleGroupChange)': 'handleChangeEvent($event.target?.["value"])',
    '(emptyTortillaAccordionChange)': 'handleChangeEvent($event.target?.["value"])',
  },
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => ListValueAccessor),
      multi: true,
    },
  ],
})
export class ListValueAccessor extends ValueAccessor {
  constructor(el: ElementRef) {
    super(el);
  }
  override writeValue(value: string[] | null | undefined) {
    this.el.nativeElement.value = this.lastValue = value == null ? [] : [...value];
  }
}
