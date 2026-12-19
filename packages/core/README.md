# @empty-tortilla/core

![Accessibility: work in progress](https://img.shields.io/badge/accessibility-work%20in%20progress-orange.svg)

Headless web components built with [Stencil](https://stenciljs.com/). No default
styles: you style each component with class props (Tailwind or your own classes) or with its
`data-part` / `data-state` attributes. Accessibility is a work in progress: not yet tested with
every screen reader, browser and device.

```bash
npm install @empty-tortilla/core
```

Import only the components you use. Each import registers its tag:

```ts
import '@empty-tortilla/core/components/empty-tortilla-button.js';
```

```html
<empty-tortilla-button label="Save"></empty-tortilla-button>
```

Or register every tag lazily, each one loading when it first appears on the page:

```ts
import { defineCustomElements } from '@empty-tortilla/core/loader';
defineCustomElements();
```

To keep tags hidden until their first render on server-rendered or static pages, link
`@empty-tortilla/core/prehydrate.css` in `<head>`.

Wrappers for React, Vue, Angular and Svelte: `@empty-tortilla/react`, `@empty-tortilla/vue`,
`@empty-tortilla/angular`, `@empty-tortilla/svelte`.

Documentation, every component and its props: https://github.com/empty-tortilla/empty-tortilla

MIT licence.
