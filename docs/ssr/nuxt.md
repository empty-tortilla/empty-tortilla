# Nuxt 3

`@empty-tortilla/core` ships native custom elements; `@empty-tortilla/vue`
wraps them. They must be registered browser-side.

## 1. Install

```bash
pnpm add @empty-tortilla/core @empty-tortilla/vue
```

## 2. Allow custom elements in the Vue compiler

`nuxt.config.ts`:

```ts
export default defineNuxtConfig({
  vue: {
    compilerOptions: {
      isCustomElement: (tag) => tag.startsWith('empty-tortilla-'),
    },
  },
});
```

## 3. Client-only plugin (raw tags only)

> Skip this step if every component you use comes from `@empty-tortilla/vue`: each one defines
> its own element when imported, and the loader as well would ship the library twice. The
> loader is for raw `<empty-tortilla-*>` tags.

Create `plugins/empty-tortilla.client.ts`:

```ts
export default defineNuxtPlugin(async () => {
  const { defineCustomElements } = await import('@empty-tortilla/core/loader');
  await defineCustomElements();
});
```

The `.client.ts` suffix ensures Nuxt skips this plugin during SSR — only the
browser hydration pass calls `defineCustomElements()`.

## 4. Use components

```vue
<script setup lang="ts">
import { EmptyTortillaButton } from '@empty-tortilla/vue';
const count = ref(0);
</script>

<template>
  <EmptyTortillaButton @empty-tortilla-button-click="count++">
    clicked {{ count }}
  </EmptyTortillaButton>
</template>
```

SSR renders the bare tag; the element renders in the browser once its wrapper module (or, for
raw tags, the plugin) has loaded. Link the pre-hydration stylesheet in `<head>` so the bare tags
are not painted in between: see
[Avoiding the flash before upgrade](../../README.md#avoiding-the-flash-before-upgrade).
