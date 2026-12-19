# @empty-tortilla/svelte

![Accessibility: work in progress](https://img.shields.io/badge/accessibility-work%20in%20progress-orange.svg)

Registers every [empty-tortilla](https://github.com/empty-tortilla/empty-tortilla) web
component for Svelte. Svelte renders custom elements as they are, so there are no wrapper
components: import the package once, then use the tags. Accessibility is a work in progress.

```bash
npm install @empty-tortilla/svelte
```

```svelte
<script>
  import '@empty-tortilla/svelte';
</script>

<empty-tortilla-button label="Save" onemptyTortillaButtonClick={() => save()}
></empty-tortilla-button>
```

Events are `on` plus the event name in Svelte 5 (`on:emptyTortillaButtonClick` in Svelte 4).
The package registers all components. To ship only a few, import them from core instead:
`import '@empty-tortilla/core/components/empty-tortilla-button.js'`.

Documentation, every component and its props: https://github.com/empty-tortilla/empty-tortilla

MIT licence.
