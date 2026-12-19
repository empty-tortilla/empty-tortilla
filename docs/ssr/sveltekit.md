# SvelteKit

`@empty-tortilla/core` ships native custom elements. SvelteKit renders them to
HTML on the server; load the custom-elements loader in the browser to upgrade
them.

## 1. Install

```bash
pnpm add @empty-tortilla/core
```

Use the loader below, not `@empty-tortilla/svelte`: that package registers every tag at once,
while the loader fetches each component the first time the page uses it. Both together would
ship the library twice.

## 2. Loader

Create `src/lib/empty-tortilla.ts`:

```ts
export async function loadEmptyTortilla() {
  if (typeof window === 'undefined') return;
  const { defineCustomElements } = await import('@empty-tortilla/core/loader');
  await defineCustomElements();
}
```

Invoke it once in `src/routes/+layout.svelte`:

```svelte
<script lang="ts">
  import { onMount } from 'svelte';
  import { loadEmptyTortilla } from '$lib/empty-tortilla';
  onMount(loadEmptyTortilla);
</script>

<slot />
```

## 3. Use components

```svelte
<script lang="ts">
  let count = $state(0);
</script>

<empty-tortilla-button onemptyTortillaButtonClick={() => count++}>
  clicked {count}
</empty-tortilla-button>
```

The loader in the layout registers the tag; the page imports nothing.

## SSR notes

- The server sends each tag as plain HTML with its attributes; nothing inside it exists until
  the browser registers the element. Link the pre-hydration stylesheet in `<head>` so the bare
  tags are not painted in between: see
  [Avoiding the flash before upgrade](../../README.md#avoiding-the-flash-before-upgrade).
- Ids inside a component are generated in the browser, so the server's HTML holds none. Where
  your own markup must refer to a control's inner input, give it an id yourself (`inputId`, on
  the form controls that have it).
