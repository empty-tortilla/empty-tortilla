# @empty-tortilla/react

![Accessibility: work in progress](https://img.shields.io/badge/accessibility-work%20in%20progress-orange.svg)

React components for [empty-tortilla](https://github.com/empty-tortilla/empty-tortilla), the
headless web components. React 18 or 19. Accessibility is a work in progress.

```bash
npm install @empty-tortilla/react
```

```tsx
import { EmptyTortillaButton } from '@empty-tortilla/react';

export function Save() {
  return <EmptyTortillaButton label="Save" onEmptyTortillaButtonClick={() => save()} />;
}
```

Importing a component registers its custom element and nothing else, so an app ships only the
components it uses. Every event is an `on<EventName>` prop. The modules carry `'use client'`, so
they work in the Next.js App Router.

Documentation, every component and its props: https://github.com/empty-tortilla/empty-tortilla

MIT licence.
