# @empty-tortilla/angular

![Accessibility: work in progress](https://img.shields.io/badge/accessibility-work%20in%20progress-orange.svg)

Angular standalone components for
[empty-tortilla](https://github.com/empty-tortilla/empty-tortilla), the headless web
components. Angular 21 or later. Accessibility is a work in progress.

```bash
npm install @empty-tortilla/angular
```

```ts
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { EmptyTortillaTextField, TextValueAccessor } from '@empty-tortilla/angular';

@Component({
  selector: 'app-name',
  imports: [FormsModule, EmptyTortillaTextField, TextValueAccessor],
  template: `<empty-tortilla-text-field
    label="Name"
    [(ngModel)]="name"
  ></empty-tortilla-text-field>`,
})
export class NameComponent {
  name = '';
}
```

Importing a component registers its custom element and nothing else, so an app ships only the
components it uses. For `ngModel` and reactive forms, add the value accessor for the control:
`TextValueAccessor`, `NumericValueAccessor`, `BooleanValueAccessor`, `SelectValueAccessor`,
`RadioValueAccessor`, `ListValueAccessor` (checkbox group, toggle group, tag input, cascader,
transfer, accordion) or `PressedValueAccessor` (toggle).

Documentation, every component and its props: https://github.com/empty-tortilla/empty-tortilla

MIT licence.
