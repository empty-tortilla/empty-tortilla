# @empty-tortilla/core

## 0.1.1

### Patch Changes

- 0febca2: Built with Stencil 4.45.8, which fixes the runtime compiled into the components: a parent keeps
  track of the right children while they load, SVG content after a `<foreignObject>` is still drawn as
  SVG, and an object in the data passed to a component is never taken for an element to render. No API
  changes.

## 0.1.0

### Minor Changes

- 8329b13: First public release: 122 headless web components (143 custom elements), with packages for
  React, Vue, Angular and Svelte. Accessibility is a work in progress.
