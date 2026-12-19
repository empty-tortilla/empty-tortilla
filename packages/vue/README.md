# @empty-tortilla/vue

![Accessibility: work in progress](https://img.shields.io/badge/accessibility-work%20in%20progress-orange.svg)

Vue 3 components for [empty-tortilla](https://github.com/empty-tortilla/empty-tortilla), the
headless web components. Vue 3.4.38 or later. Accessibility is a work in progress.

```bash
npm install @empty-tortilla/vue
```

```vue
<script setup>
import { ref } from 'vue';
import { EmptyTortillaTextField } from '@empty-tortilla/vue';
const name = ref('');
</script>

<template>
  <EmptyTortillaTextField v-model="name" label="Name" />
</template>
```

Importing a component registers its custom element and nothing else, so an app ships only the
components it uses. The value controls support `v-model`.

Documentation, every component and its props: https://github.com/empty-tortilla/empty-tortilla

MIT licence.
