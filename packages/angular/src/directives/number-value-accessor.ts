import { Directive, ElementRef, forwardRef } from '@angular/core';
import { NG_VALUE_ACCESSOR } from '@angular/forms';

import { ValueAccessor } from './value-accessor';

@Directive({
  /* tslint:disable-next-line:directive-selector */
  selector: 'empty-tortilla-number-field, empty-tortilla-slider, empty-tortilla-rating, empty-tortilla-knob, empty-tortilla-pagination, empty-tortilla-stepper',
  host: {
    '(emptyTortillaNumberFieldChange)': 'handleChangeEvent($event.target?.["value"])',
    '(emptyTortillaSliderChange)': 'handleChangeEvent($event.target?.["value"])',
    '(emptyTortillaRatingChange)': 'handleChangeEvent($event.target?.["value"])',
    '(emptyTortillaKnobChange)': 'handleChangeEvent($event.target?.["value"])',
    '(emptyTortillaPaginationChange)': 'handleChangeEvent($event.target?.["page"])',
    '(emptyTortillaStepperChange)': 'handleChangeEvent($event.target?.["step"])'
  },
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => NumericValueAccessor),
      multi: true
    }
  ]
})
export class NumericValueAccessor extends ValueAccessor {
  constructor(el: ElementRef) {
    super(el);
  }
  override registerOnChange(fn: (_: number | null) => void) {
    super.registerOnChange(value => {
      fn(value === '' ? null : parseFloat(value));
    });
  }
}
