# empty-tortilla

Headless web components built with [Stencil.js](https://stenciljs.com/). Zero default
styles — you own the look via Tailwind utility classes or plain CSS. Accessibility is a work in
progress.

[![CI](https://github.com/empty-tortilla/empty-tortilla/actions/workflows/ci.yml/badge.svg)](https://github.com/empty-tortilla/empty-tortilla/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)
[![Accessibility: work in progress](https://img.shields.io/badge/accessibility-work%20in%20progress-orange.svg)](#features)

## Features

- 122 components (143 custom elements)
- Framework-agnostic — native web components with auto-generated wrappers for React, Vue and Angular, and a one-import package for Svelte
- Headless — no built-in styles; style via Tailwind class props or `data-part` / `data-state` CSS selectors
- Accessibility is a work in progress: keyboard handling, ARIA and screen reader announcements
  are built in and scanned with axe-core, aiming at WCAG 2.1 AA, but not yet tested with every
  screen reader, browser and device
- TypeScript-first

## Packages

| Package                   | Description                                                  |
| ------------------------- | ------------------------------------------------------------ |
| `@empty-tortilla/core`    | Web components (Stencil, framework-agnostic)                 |
| `@empty-tortilla/react`   | React wrappers                                               |
| `@empty-tortilla/vue`     | Vue 3 wrappers                                               |
| `@empty-tortilla/angular` | Angular standalone components                                |
| `@empty-tortilla/svelte`  | Registers every component for Svelte (no wrapper components) |

## Installation

### Vanilla / SolidJS

```bash
npm install @empty-tortilla/core
```

Import only the components you use. Each import registers its tag, and a bundler leaves the
rest out:

```ts
import '@empty-tortilla/core/components/empty-tortilla-button.js';
```

…or register every tag lazily through the loader, each one loading the first time it appears on
the page:

```ts
import { defineCustomElements } from '@empty-tortilla/core/loader';
defineCustomElements();
```

Pick one of the two. With a framework wrapper below, use neither: the wrappers register their
components themselves.

**SolidJS — JSX shim.** Add a `src/custom-elements.d.ts` so TypeScript accepts
`<empty-tortilla-*>` tags in Solid JSX:

```ts
import type { JSX } from 'solid-js';

type AnyElementProps = JSX.HTMLAttributes<HTMLElement> & Record<string, unknown>;

declare module 'solid-js' {
  namespace JSX {
    interface IntrinsicElements {
      'empty-tortilla-button': AnyElementProps;
      // …add any other tags you use
    }
  }
}
```

Then in components, use Solid's `on:` namespace to bind custom events:

```tsx
<empty-tortilla-button
  label="Click me"
  on:emptyTortillaButtonClick={() => console.log('clicked')}
/>
```

A full worked example lives in [`apps/solid-smoke/`](./apps/solid-smoke).

### React

React 18 or 19.

```bash
npm install @empty-tortilla/react
```

```tsx
import { EmptyTortillaButton } from '@empty-tortilla/react';

export function App() {
  return (
    <EmptyTortillaButton
      label="Click me"
      outerClass="px-4 py-2 rounded bg-blue-500 text-white"
      onEmptyTortillaButtonClick={() => console.log('clicked')}
    />
  );
}
```

Importing a component registers its custom element and nothing else, so an app ships only the
components it imports. Every event is an `on<EventName>` prop.

### Vue

Vue 3.4.38 or later.

```bash
npm install @empty-tortilla/vue
```

```vue
<script setup>
import { ref } from 'vue';
import { EmptyTortillaButton, EmptyTortillaTextField } from '@empty-tortilla/vue';
const name = ref('');
</script>

<template>
  <EmptyTortillaTextField v-model="name" label="Name" />
  <EmptyTortillaButton label="Click me" outer-class="px-4 py-2 rounded bg-blue-500 text-white" />
</template>
```

Importing a component registers its custom element and nothing else. Every value control
supports `v-model`.

### Angular

Angular 21 or later.

```bash
npm install @empty-tortilla/angular
```

The wrappers are standalone components: add them to a component's `imports`. For `ngModel` and
reactive forms, add the control's value accessor too.

```ts
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  EmptyTortillaButton,
  EmptyTortillaTextField,
  TextValueAccessor,
} from '@empty-tortilla/angular';

@Component({
  selector: 'app-root',
  imports: [FormsModule, EmptyTortillaButton, EmptyTortillaTextField, TextValueAccessor],
  template: `
    <empty-tortilla-text-field label="Name" [(ngModel)]="name"></empty-tortilla-text-field>
    <empty-tortilla-button
      label="Click me"
      (emptyTortillaButtonClick)="onClick()"
    ></empty-tortilla-button>
  `,
})
export class AppComponent {
  name = '';
  onClick() {}
}
```

The accessors: `TextValueAccessor` (text, date and time fields, OTP, mask, mention, rich text
and the like), `NumericValueAccessor` (number field, slider, rating, knob, pagination, stepper),
`BooleanValueAccessor` (checkbox, switch), `PressedValueAccessor` (toggle), `SelectValueAccessor`
(select, combobox, listbox), `RadioValueAccessor` (radio group) and `ListValueAccessor` (checkbox
group, toggle group, tag input, cascader, transfer, accordion).

**Zoneless:** the wrappers don't require Zone.js. Bootstrap with `provideZonelessChangeDetection()`:

```ts
import { bootstrapApplication } from '@angular/platform-browser';
import { provideZonelessChangeDetection } from '@angular/core';
import { AppComponent } from './app/app.component';

bootstrapApplication(AppComponent, {
  providers: [provideZonelessChangeDetection()],
});
```

If your workspace pins multiple `@angular/core` versions (common in monorepos), add a `resolve.dedupe` for `@angular/*` in your bundler config to prevent `NG0203` from duplicated injection contexts. See `apps/angular-smoke/vite.config.ts` for a worked example.

### Svelte

```bash
npm install @empty-tortilla/svelte
```

Svelte renders custom elements as they are, so there are no wrapper components. Import the
package once (it registers every tag), then use the tags:

```svelte
<script>
  import '@empty-tortilla/svelte';
</script>

<empty-tortilla-button
  label="Click me"
  outerClass="px-4 py-2 rounded bg-blue-500 text-white"
  onemptyTortillaButtonClick={() => console.log('clicked')}
></empty-tortilla-button>
```

Events are `on` plus the event name in Svelte 5 (`on:emptyTortillaButtonClick` in Svelte 4). To
ship only a few components, import them from core instead of the package:
`import '@empty-tortilla/core/components/empty-tortilla-button.js'`.

### Server-side rendering

The components render in the browser. On the server a wrapper outputs the bare tag with its
attributes, and the element upgrades once the page's scripts run. Use a wrapper or one of the
core imports above, never both: the wrapper already registers its component, and adding the
loader ships the library a second time for nothing. Link the pre-hydration stylesheet (below) so
the tags stay hidden until they render. Framework guides:
[Next.js](./docs/ssr/nextjs.md), [Nuxt](./docs/ssr/nuxt.md),
[SvelteKit](./docs/ssr/sveltekit.md).

The packages import in plain Node (each has an `exports` map; the wrappers are ES modules, and
core has ESM and CommonJS entries), so Vitest, Jest and SSR servers load them without a bundler. `@empty-tortilla/angular` is partially compiled, like
any Angular library: an Angular build links it.

## Avoiding the flash before upgrade

Every component draws its markup from JavaScript. Until that first render a tag is raw: no
`data-part` elements for your CSS to match, no label, slotted children sitting loose. A page
whose HTML arrives before its scripts (static HTML, server rendering, a CMS template) would paint
that raw state for a moment, then jump. Two pieces stop it. Neither holds any styling: no colour,
size or layout, only `visibility` until each component has rendered.

**Built in.** Importing any component, even a single one, adopts a rule that keeps each _defined_
component invisible until its first render, when Stencil gives it the `hydrated` class. That
covers the gap between registration and render. It cannot act before your scripts load, so on its
own it is enough for client-rendered apps (React, Vue, Angular and Svelte SPAs), where the markup
and the components arrive together.

**One stylesheet in `<head>`** for pages whose HTML is there before the scripts run:

```html
<link rel="stylesheet" href="/node_modules/@empty-tortilla/core/dist/prehydrate.css" />
```

With a bundler, link it from the HTML page rather than importing it from a script. A dev
server (Vite's, for one) adds script-imported CSS only after the page has painted, which is the
very flash this prevents. A stylesheet of your own can pull it in:

```css
/* src/prehydrate.css, linked first in <head> */
@import '@empty-tortilla/core/prehydrate.css';
```

It hides every `empty-tortilla-*` tag until it is `hydrated`, from the first paint.

- **No JavaScript, no hiding.** The rule is inside `@media (scripting: enabled)`.
- **Never stuck hidden.** A tag that has not rendered after 3 seconds (a failed script, a
  component that is never imported) is shown anyway.
- **Yours to override.** Both rules have zero specificity (`:where()`), so any rule of yours
  that sets `visibility` on a component wins.
- **CSP-friendly.** The built-in rule is a constructed stylesheet, which `style-src` does not
  govern, so a strict Content Security Policy needs no nonce for it.

With the lazy loader (`defineCustomElements()`) the built-in rule is Stencil's own instead: a
`<style>` element with ordinary specificity, which a strict `style-src` needs a nonce for
(`<meta name="csp-nonce" content="…">`).

If you write your own version, select on `:not(.hydrated)`, not `:not(:defined)`. An element is
`:defined` as soon as its tag is registered, which is before Stencil's asynchronous first render,
so `:defined` reveals it a frame too early, still raw.

## Styling

Every component is unstyled by default. There are two ways to style:

**Tailwind — class props:**

```html
<empty-tortilla-button
  label="Save"
  outer-class="px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700"
></empty-tortilla-button>
```

**CSS — attribute selectors:** the element a component renders carries
`data-empty-tortilla-component-name`, the elements inside it a `data-part`, and stateful ones a
`data-state`.

```css
[data-empty-tortilla-component-name='button'] {
  padding: 0.5rem 1rem;
  background: indigo;
  color: white;
}
[data-empty-tortilla-component-name='button'][data-state='disabled'] {
  opacity: 0.5;
}
```

## Components

122 components in 121 component folders (143 custom-element tags) across 7 categories:

| Category      | Components                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `display`     | avatar, avatar-group, background-image, badge, breadcrumb, card, carousel, chip, code-block, data-table, data-table-primitive, descriptions, empty-state, figure, icon, image, kbd, link, mark, marquee, overflow-list, progress, relative-time, rolling-number, scheduler, scroll-area, separator, spoiler, statistic, status, stopwatch, text, timeline, timer, tree, watermark                                                                  |
| `feedback`    | action-bar, alert, block-ui, chat-scroller, infinite-scroll, meter, pull-to-refresh, skeleton, spinner, toast                                                                                                                                                                                                                                                                                                                                      |
| `form`        | autocomplete, calendar, cascader, checkbox, checkbox-group, chat-composer, color-picker, combobox, date-picker, date-time-picker, editable, field, fieldset, file-upload, form, image-cropper, input-group, input-mask, input-otp, knob, label, listbox, mention, number-field, password-input, radio, radio-group, rating, rich-text, select, signature-pad, slider, switch, tag-input, text-field, textarea, time-picker, toggle-group, transfer |
| `interactive` | accordion, button, button-group, copy-button, fab, focus-trap, pagination, reorder, split-button, tabs, toggle, toolbar                                                                                                                                                                                                                                                                                                                            |
| `layout`      | affix, aspect-ratio, bleed, masonry, resizable-panel                                                                                                                                                                                                                                                                                                                                                                                               |
| `navigation`  | menu, menubar, navigation-menu, sidebar, skip-nav, stepper, table-of-contents                                                                                                                                                                                                                                                                                                                                                                      |
| `overlay`     | alert-dialog, collapsible, command-palette, context-menu, dialog, dropdown-menu, floating-panel, popconfirm, popover, sheet, tooltip, tour                                                                                                                                                                                                                                                                                                         |

## Website and Storybook

The public site lives in [`apps/site`](./apps/site). The landing page explains the library and
renders a dozen components under one small stylesheet you can switch off. `components/` is a
showcase with a page per element (`components/?c=empty-tortilla-switch`): the live story in a
frame, a picker for the element's other stories, its props, events, slots and parts from
Stencil's `docs.json`, and a button that opens the story in Storybook in a new tab. GitHub Pages
serves the site at `/` and Storybook at `/storybook/`.

```bash
pnpm site           # site on http://localhost:5180, Storybook at /storybook/ (the last storybook:build)
pnpm pages:build    # builds core, Storybook and the site into apps/site/dist, for the root
pnpm pages:preview  # same, then serves it
```

The site has a domain of its own, so it is built for `/`: the base path is the same in Actions
as on a laptop, and nothing is derived from the repository's name. A copy published without a
domain, at `<owner>.github.io/<repo>/`, sets `SITE_BASE=/<repo>/` and `SITE_URL` (its public
address) where the deploy and After release workflows build.

The site and Storybook show their version in a version picker. The site at the root is the
newest release, so what it shows is what npm installs. Each release keeps a snapshot of the
whole site, Storybook included, under `/v/<version>/`. While `master` holds changes to the
packages that no release has, its site is published under `/next/`, marked unstable, and says
on every page that it is not released. The picker switches between them all. How the root
follows the releases, how a release gets its builds, and how to build them again, is in
[CONTRIBUTING.md](./CONTRIBUTING.md#versions-on-the-site).
