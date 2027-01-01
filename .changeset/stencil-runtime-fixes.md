---
'@empty-tortilla/core': patch
---

Built with Stencil 4.45.8, which fixes the runtime compiled into the components: a parent keeps
track of the right children while they load, SVG content after a `<foreignObject>` is still drawn as
SVG, and an object in the data passed to a component is never taken for an element to render. No API
changes.
