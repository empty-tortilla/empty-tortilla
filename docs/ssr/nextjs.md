# Next.js (App Router)

`@empty-tortilla/core` ships native custom elements. They are registered in the browser; the
server sends the bare tag. `@empty-tortilla/react` handles the registration for you; use it
from a `"use client"` component.

## 1. Install

```bash
pnpm add @empty-tortilla/core @empty-tortilla/react
```

## 2. Loader component (raw tags only)

> Skip this step if every component you use comes from `@empty-tortilla/react`: each one
> defines its own element when imported, and the loader as well would ship the library twice.
> The loader is for raw `<empty-tortilla-*>` tags.

Create `app/providers/empty-tortilla-loader.tsx`:

```tsx
'use client';

import { useEffect } from 'react';

export function EmptyTortillaLoader() {
  useEffect(() => {
    import('@empty-tortilla/core/loader').then(({ defineCustomElements }) => {
      defineCustomElements();
    });
  }, []);
  return null;
}
```

Mount it once in `app/layout.tsx`:

```tsx
import { EmptyTortillaLoader } from './providers/empty-tortilla-loader';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <EmptyTortillaLoader />
        {children}
      </body>
    </html>
  );
}
```

## 3. Use components in client components

```tsx
'use client';
import { EmptyTortillaButton } from '@empty-tortilla/react';

export default function Page() {
  return (
    <EmptyTortillaButton onEmptyTortillaButtonClick={() => alert('hi')}>Go</EmptyTortillaButton>
  );
}
```

On the server the wrapper outputs the bare tag with its attributes; the element renders once
its script has run in the browser, so no `next/dynamic` is needed. Link the pre-hydration
stylesheet in `<head>` so the bare tags are not painted in between: see
[Avoiding the flash before upgrade](../../README.md#avoiding-the-flash-before-upgrade).
