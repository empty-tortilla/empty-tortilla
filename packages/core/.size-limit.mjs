// Budgets are the measured size (brotli, with dependencies, as `size-limit` reports it) rounded
// up to the next 5 kB — the rule since 2026-09-07, replacing the old 10 kB primitive /
// 20 kB composite tiers. Re-measure with `pnpm --filter @empty-tortilla/core size` and move an
// entry to the next step only when a change legitimately crosses one; a bump is a review item.
// Tree-shaken entries are measured in isolation — at runtime the popover/field/listbox chunks
// are shared, so an app pays for them once, not per component.
export default [
  {
    name: '@empty-tortilla/core (custom-elements entry)',
    path: 'dist/components/index.js',
    limit: '10 kB',
  },
  {
    name: '@empty-tortilla/core (lazy bundle)',
    path: 'dist/esm/empty-tortilla.js',
    // 200 → 220 kB (2026-11-15): a round of fixes across the library (keyboard and touch
    // alternatives, focus return, validity anchors, the shared select trigger, dialog
    // composition) grew the whole library by ~21 kB brotli (+11%), spread across most components;
    // no single chunk grew over 4.2 kB.
    // 220 → 205 kB (2026-11-19): the ES2021 build target (native `?.` and `??`) brought it to
    // 203.2 kB.
    // 205 → 220 kB (2026-11-22): the library audit fixes (every value control submits
    // from its host, the value model, a11y and i18n fixes); measured 219.05 kB.
    // 220 → 225 kB (2026-11-22, later): the follow-up fixes to combobox, cascader, transfer, file-upload,
    // data-table, code-block, chat-scroller, marquee and textarea; measured 220.80 kB.
    // 225 → 230 kB (2026-11-28): the screen-reader pass fixes (one announcer, `utils/announcer.ts`, shared by alert, toast-provider, chat-scroller and form; scheduler and form focus fixes), +1.9 kB brotli; measured 225.58 kB.
    // 230 → 235 kB (2026-12-01): the screen-reader pass's open items (the scheduler's in-place
    // hand-over, the timeline's confirmation, toggle-group `deselectable`, the field looking
    // through an input-group, `timeLabel`); measured 230.53 kB, +0.7 kB.
    // 235 → 240 kB (2026-12-13): the combobox's chips are a grid the arrow keys walk, as the
    // tag-input's tags are (+1.03 kB in the combobox alone), the application regions around the
    // resizable handle and the data-table's grip, the scheduler's plural hint; measured 235.10 kB,
    // +1.04 kB.
    limit: '240 kB',
    // Stencil's lazy-loader entry uses `import.meta.url` to resolve its
    // resourcesUrl, which only makes sense in "esm" output. size-limit's
    // esbuild checker bundles every entry as "iife" by default, so without
    // this override esbuild emits an "import.meta" is not available with
    // the "iife" output format" warning (and `import.meta.url` collapses
    // to an empty string, though that has no effect on the reported size).
    //
    // The `.map` loader: Stencil's loader imports a chunk as
    // `./${bundleId}.entry.js${retry query}` (4.43 had no query), and esbuild resolves a
    // template that ends in an expression to every file starting with the fixed part, so each
    // chunk's `.entry.js.map` beside it too, which it has no loader for. They are not code:
    // read them as empty.
    modifyEsbuildConfig(config) {
      return { ...config, format: 'esm', loader: { ...config.loader, '.map': 'empty' } };
    },
  },
  {
    name: '@empty-tortilla/react (all components)',
    path: '../react/dist/index.js',
    // 200 → 225 kB (2026-11-15): a round of fixes across the library (keyboard and touch
    // alternatives, focus return, validity anchors, the shared select trigger, dialog
    // composition) grew the whole library by ~21 kB brotli (+11%), spread across most components;
    // no single chunk grew over 4.2 kB.
    // 225 → 210 kB (2026-11-19): the ES2021 build target (native `?.` and `??`) brought it to
    // 206.5 kB.
    // 210 → 225 kB (2026-11-22): the library audit fixes (every value control submits
    // from its host, the value model, a11y and i18n fixes); measured 223.56 kB.
    // 225 → 230 kB (2026-11-22, later): the follow-up fixes to combobox, cascader, transfer, file-upload,
    // data-table, code-block, chat-scroller, marquee and textarea; measured 225.36 kB.
    // 230 → 235 kB (2026-11-28): the screen-reader pass fixes (one announcer, `utils/announcer.ts`, shared by alert, toast-provider, chat-scroller and form; scheduler and form focus fixes), +1.9 kB brotli; measured 230.09 kB.
    // 235 → 240 kB (2026-12-06): the NVDA pass fixes (a popup's trigger says collapsed before
    // focus returns, the count's still copy in the description of text-field and chat-composer,
    // the form summary's content handed over while it has focus, the tour's step announcement,
    // the listbox's lent cursor, the calendar and scheduler grids in an application); measured
    // 235.25 kB, 254 B over.
    // 240 → 245 kB (2026-12-13): the tag-input never leaves focus on nothing (a tag and its
    // editor both on the page until focus has gone from the one to the other, tags keyed by
    // their text), and a grid, a treegrid and a tree take focus for their Tab stop
    // (`utils/hand-focus.ts`); measured 240.45 kB, 450 B over, +0.79 kB.
    limit: '245 kB',
  },
  {
    name: '@empty-tortilla/vue (all components)',
    path: '../vue/dist/index.js',
    // 200 → 205 kB (2026-11-15): the six cross-cutting fixes together (ids, focus, pointer,
    // keys, forms, reconnect) measured 202.17 kB; each alone stayed under 200 kB.
    // 205 → 235 kB (2026-11-15): a round of fixes across the library (keyboard and touch
    // alternatives, focus return, validity anchors, the shared select trigger, dialog
    // composition) grew the whole library by ~21 kB brotli (+11%), spread across most components;
    // no single chunk grew over 4.2 kB.
    // 235 → 220 kB (2026-11-19): the ES2021 build target (native `?.` and `??`) brought it to
    // 218.0 kB.
    // 220 → 235 kB (2026-11-22): the library audit fixes (every value control submits
    // from its host, the value model, a11y and i18n fixes); measured 234.72 kB.
    // 235 → 240 kB (2026-11-22, later): the follow-up fixes to combobox, cascader, transfer, file-upload,
    // data-table, code-block, chat-scroller, marquee and textarea; measured 236.45 kB.
    // 240 → 245 kB (2026-11-26): an open popover panel is placed again when its size or its
    // anchor's changes (`placeOnResize` in utils/floating, +0.34 kB); measured 240.02 kB.
    // 245 → 250 kB (2026-11-28): the tags grid, the field's prop forwarding
    // (`utils/describe-control.ts`), the scheduler's time grid and focus hand-over, popover
    // `focusOnOpen`; measured 245.06 kB.
    // 250 → 255 kB (2026-12-13): the combobox's chips are a grid the arrow keys walk, as the
    // tag-input's tags are (+1.03 kB in the combobox alone), the application regions around the
    // resizable handle and the data-table's grip, the scheduler's plural hint; measured 250.24 kB,
    // +1.12 kB.
    limit: '255 kB',
  },
  {
    name: '@empty-tortilla/svelte (all components)',
    path: '../svelte/dist/index.js',
    // 200 → 215 kB (2026-11-15): a round of fixes across the library (keyboard and touch
    // alternatives, focus return, validity anchors, the shared select trigger, dialog
    // composition) grew the whole library by ~21 kB brotli (+11%), spread across most components;
    // no single chunk grew over 4.2 kB.
    // 215 → 200 kB (2026-11-19): the ES2021 build target (native `?.` and `??`) brought it to
    // 198.9 kB.
    // 200 → 205 kB (2026-11-21): every component now registers its own pre-hydration
    // rule (src/global/prehydrate.ts, ~0.27 kB brotli, shared by all); measured 200.22 kB.
    // 205 → 215 kB (2026-11-22): the library audit fixes (every value control submits
    // from its host, the value model, a11y and i18n fixes); measured 214.59 kB.
    // 215 → 220 kB (2026-11-22, later): the follow-up fixes to combobox, cascader, transfer, file-upload,
    // data-table, code-block, chat-scroller, marquee and textarea; measured 216.64 kB.
    // 220 → 225 kB (2026-11-28): the screen-reader pass fixes (one announcer, `utils/announcer.ts`, shared by alert, toast-provider, chat-scroller and form; scheduler and form focus fixes), +1.9 kB brotli; measured 221.37 kB.
    // 225 → 230 kB (2026-11-28): the tags grid, the field's prop forwarding
    // (`utils/describe-control.ts`), the scheduler's time grid and focus hand-over, popover
    // `focusOnOpen`; measured 225.34 kB.
    // 230 → 235 kB (2026-12-13): the combobox's chips are a grid the arrow keys walk, as the
    // tag-input's tags are (+1.03 kB in the combobox alone), the application regions around the
    // resizable handle and the data-table's grip, the scheduler's plural hint; measured 230.68 kB,
    // +0.98 kB.
    limit: '235 kB',
  },
  // One wrapper component, imported by name from the package entry: what an app that uses a
  // single button pays. It must stay close to the core button alone; if it jumps towards the
  // "all components" figure, importing one wrapper defines the whole library again. The
  // framework itself (a peer the app already has) is left out.
  {
    name: '@empty-tortilla/react (one component: button)',
    path: '../react/dist/index.js',
    import: '{ EmptyTortillaButton }',
    ignore: ['react', 'react-dom'],
    limit: '15 kB',
  },
  {
    name: '@empty-tortilla/vue (one component: button)',
    path: '../vue/dist/index.js',
    import: '{ EmptyTortillaButton }',
    ignore: ['vue'],
    limit: '15 kB',
  },
  {
    name: '@empty-tortilla/angular (one component: button)',
    path: '../angular/dist/fesm2022/index.js',
    import: '{ EmptyTortillaButton }',
    ignore: ['@angular/core', '@angular/common', '@angular/forms', 'rxjs'],
    limit: '15 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken accordion)',
    path: 'dist/components/empty-tortilla-accordion.js',
    limit: '10 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken accordion-item)',
    path: 'dist/components/empty-tortilla-accordion-item.js',
    // 10 → 15 kB (2026-12-20): Stencil 4.43.3 → 4.45.7. Its runtime, which every entry carries,
    // grew by about 0.35 kB brotli, and reading `attr="false"` on the form controls
    // (`booleanAttribute`) adds 0.06 kB to it; measured 10.27 kB.
    limit: '15 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken action-bar)',
    path: 'dist/components/empty-tortilla-action-bar.js',
    limit: '15 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken affix)',
    path: 'dist/components/empty-tortilla-affix.js',
    limit: '10 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken alert)',
    path: 'dist/components/empty-tortilla-alert.js',
    // 10 → 15 kB (2026-12-01): measured 10,001 B, 1 B over. Alert's own source did not change:
    // it was at 9,998 B, and the timeline now shares its announcer, which moved 3 B.
    limit: '15 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken alert-dialog)',
    path: 'dist/components/empty-tortilla-alert-dialog.js',
    // 15 → 20 kB (2026-12-20): Stencil 4.43.3 → 4.45.7. Its runtime, which every entry carries,
    // grew by about 0.35 kB brotli, and reading `attr="false"` on the form controls
    // (`booleanAttribute`) adds 0.06 kB to it; measured 15.22 kB.
    limit: '20 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken aspect-ratio)',
    path: 'dist/components/empty-tortilla-aspect-ratio.js',
    limit: '10 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken autocomplete)',
    path: 'dist/components/empty-tortilla-autocomplete.js',
    // 35 → 30 kB (2026-11-19): the ES2021 build target (native `?.` and `??`) brought it to
    // 29.9 kB.
    // 30 → 35 kB (2026-11-21): every component now registers its own pre-hydration
    // rule (src/global/prehydrate.ts, ~0.27 kB brotli, shared by all); measured 30.23 kB.
    // 35 → 40 kB (2026-11-28): the screen-reader fixes — the combobox it composes now speaks
    // through the shared announcer (utils/announcer.ts), says the result count through Intl
    // (formatCount) and settles a pick's confirmation; measured 36.29 kB. A review item.
    // 40 → 45 kB (2026-12-20): Stencil 4.43.3 → 4.45.7. Its runtime, which every entry carries,
    // grew by about 0.35 kB brotli, and reading `attr="false"` on the form controls
    // (`booleanAttribute`) adds 0.06 kB to it; measured 40.35 kB.
    limit: '45 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken avatar)',
    path: 'dist/components/empty-tortilla-avatar.js',
    // 10 → 15 kB (2026-12-20): Stencil 4.43.3 → 4.45.7. Its runtime, which every entry carries,
    // grew by about 0.35 kB brotli, and reading `attr="false"` on the form controls
    // (`booleanAttribute`) adds 0.06 kB to it; measured 10.13 kB.
    limit: '15 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken avatar-group)',
    path: 'dist/components/empty-tortilla-avatar-group.js',
    // 25 → 30 kB (2026-11-22): the library audit fixes (every value control submits
    // from its host, the value model, a11y and i18n fixes); measured 25.05 kB.
    limit: '30 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken background-image)',
    path: 'dist/components/empty-tortilla-background-image.js',
    limit: '10 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken badge)',
    path: 'dist/components/empty-tortilla-badge.js',
    limit: '10 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken bleed)',
    path: 'dist/components/empty-tortilla-bleed.js',
    limit: '10 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken block-ui)',
    path: 'dist/components/empty-tortilla-block-ui.js',
    limit: '15 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken breadcrumb)',
    path: 'dist/components/empty-tortilla-breadcrumb.js',
    limit: '25 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken breadcrumb-item)',
    path: 'dist/components/empty-tortilla-breadcrumb-item.js',
    limit: '10 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken button)',
    path: 'dist/components/empty-tortilla-button.js',
    limit: '10 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken button-group)',
    path: 'dist/components/empty-tortilla-button-group.js',
    limit: '10 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken calendar)',
    path: 'dist/components/empty-tortilla-calendar.js',
    // 15 → 20 kB (2026-11-22): the library audit fixes (every value control submits
    // from its host, the value model, a11y and i18n fixes); measured 17.00 kB.
    limit: '20 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken card)',
    path: 'dist/components/empty-tortilla-card.js',
    limit: '10 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken carousel)',
    path: 'dist/components/empty-tortilla-carousel.js',
    limit: '15 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken carousel-slide)',
    path: 'dist/components/empty-tortilla-carousel-slide.js',
    limit: '10 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken cascader)',
    path: 'dist/components/empty-tortilla-cascader.js',
    // 30 → 35 kB (2026-11-15): the audit fixes added the shared select trigger,
    // `required`/`requiredMessage` validity and listbox composition.
    // 35 → 30 kB (2026-11-19): the ES2021 build target (native `?.` and `??`) brought it to
    // 29.6 kB.
    // 30 → 35 kB (2026-11-21): the per-component pre-hydration rule, and the cascader now
    // re-reads an option whose props change after load; measured 30.04 kB.
    // 35 → 40 kB (2026-11-28): the composed popover's `focusOnOpen` (off here) and listbox's
    // list-marker style and `ariaDescribedby`; measured 35.03 kB.
    limit: '40 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken cascader-option)',
    path: 'dist/components/empty-tortilla-cascader-option.js',
    limit: '10 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken checkbox)',
    path: 'dist/components/empty-tortilla-checkbox.js',
    limit: '15 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken checkbox-group)',
    path: 'dist/components/empty-tortilla-checkbox-group.js',
    limit: '15 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken chip)',
    path: 'dist/components/empty-tortilla-chip.js',
    limit: '10 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken code-block)',
    path: 'dist/components/empty-tortilla-code-block.js',
    limit: '10 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken collapsible)',
    path: 'dist/components/empty-tortilla-collapsible.js',
    limit: '10 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken color-picker)',
    path: 'dist/components/empty-tortilla-color-picker.js',
    // 20 → 25 kB (2026-11-15): the audit fixes added the range-value model (keyboard steps shared
    // with slider/knob) and channel write-back.
    limit: '25 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken combobox)',
    path: 'dist/components/empty-tortilla-combobox.js',
    // 30 → 35 kB (2026-11-15): the audit fixes added IME/modifier guards, typeahead, the validity
    // anchor and focus return.
    // 35 → 30 kB (2026-11-19): the ES2021 build target (native `?.` and `??`) brought it to
    // 29.3 kB.
    // 30 → 35 kB (2026-11-22): the library audit fixes (every value control submits
    // from its host, the value model, a11y and i18n fixes); measured 32.80 kB.
    // 35 → 40 kB (2026-11-28): the screen-reader fixes — every message through the shared
    // announcer (utils/announcer.ts), the result count through Intl (formatCount), a pick's
    // confirmation settled after the input is presented again; measured 35.41 kB. A review item.
    limit: '40 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken combobox-option)',
    path: 'dist/components/empty-tortilla-combobox-option.js',
    limit: '10 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken command-palette)',
    path: 'dist/components/empty-tortilla-command-palette.js',
    // 25 → 30 kB (2026-11-22): the built-in `shortcut` prop (Alt+K default, configurable); measured 26.02 kB.
    limit: '30 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken command-palette-group)',
    path: 'dist/components/empty-tortilla-command-palette-group.js',
    limit: '10 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken command-palette-item)',
    path: 'dist/components/empty-tortilla-command-palette-item.js',
    limit: '10 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken context-menu)',
    path: 'dist/components/empty-tortilla-context-menu.js',
    // 25 → 20 kB (2026-11-19): the ES2021 build target (native `?.` and `??`) brought it to
    // 19.6 kB.
    // 20 → 25 kB (2026-11-22): the library audit fixes (every value control submits
    // from its host, the value model, a11y and i18n fixes); measured 21.15 kB.
    limit: '25 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken copy-button)',
    path: 'dist/components/empty-tortilla-copy-button.js',
    // 10 → 15 kB (2026-11-22): the library audit fixes (every value control submits
    // from its host, the value model, a11y and i18n fixes); measured 10.02 kB.
    limit: '15 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken data-table)',
    path: 'dist/components/empty-tortilla-data-table.js',
    // 35 → 40 kB (2026-11-22): popover positioning against the visible trigger box, three-state sort; measured 35.07 kB.
    limit: '40 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken data-table-column)',
    path: 'dist/components/empty-tortilla-data-table-column.js',
    limit: '10 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken data-table-primitive)',
    path: 'dist/components/empty-tortilla-data-table-primitive.js',
    limit: '10 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken date-picker)',
    path: 'dist/components/empty-tortilla-date-picker.js',
    // 40 → 45 kB (2026-11-22): the library audit fixes (every value control submits
    // from its host, the value model, a11y and i18n fixes); measured 44.82 kB.
    // 45 → 50 kB (2026-11-22): popover anchor fix, first-frame focus, calendar icon slots; measured 45.48 kB.
    limit: '50 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken date-time-picker)',
    path: 'dist/components/empty-tortilla-date-time-picker.js',
    // 40 → 45 kB (2026-11-15): the audit fixes added the date and time pickers it composes (segment
    // beforeinput, calendar keyboard fixes).
    // 45 → 40 kB (2026-11-19): the ES2021 build target (native `?.` and `??`) brought it to
    // 39.3 kB.
    // 40 → 50 kB (2026-11-22): the library audit fixes (every value control submits
    // from its host, the value model, a11y and i18n fixes); measured 45.88 kB.
    // 50 → 55 kB (2026-12-20): Stencil 4.43.3 → 4.45.7. Its runtime, which every entry carries,
    // grew by about 0.35 kB brotli, and reading `attr="false"` on the form controls
    // (`booleanAttribute`) adds 0.06 kB to it; measured 50.33 kB.
    limit: '55 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken descriptions)',
    path: 'dist/components/empty-tortilla-descriptions.js',
    limit: '10 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken dropdown-menu)',
    path: 'dist/components/empty-tortilla-dropdown-menu.js',
    // 20 → 25 kB (2026-11-26): the popover it composes places its panel again when the panel's
    // size or the anchor's changes (`placeOnResize` in utils/floating, +0.31 kB); measured
    // 20.20 kB.
    limit: '25 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken dialog)',
    path: 'dist/components/empty-tortilla-dialog.js',
    limit: '15 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken editable)',
    path: 'dist/components/empty-tortilla-editable.js',
    limit: '15 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken empty-state)',
    path: 'dist/components/empty-tortilla-empty-state.js',
    limit: '10 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken fab)',
    path: 'dist/components/empty-tortilla-fab.js',
    // 10 → 15 kB (2026-11-15): the back-to-top focus hand-off imports utils/focusable (the
    // tabbable walk, a chunk the overlays already share) to find where focus lands.
    limit: '15 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken field)',
    path: 'dist/components/empty-tortilla-field.js',
    // 10 → 15 kB (2026-11-22): the library audit fixes (every value control submits
    // from its host, the value model, a11y and i18n fixes); measured 10.06 kB.
    limit: '15 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken fieldset)',
    path: 'dist/components/empty-tortilla-fieldset.js',
    // 10 → 15 kB (2026-11-15): utils/id.ts's secure-context fallback (~0.2 kB, a chunk shared
    // by every component, so an app pays it once) took it just over 10 kB.
    limit: '15 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken file-upload)',
    path: 'dist/components/empty-tortilla-file-upload.js',
    // 15 → 20 kB (2026-11-22): the library audit fixes (every value control submits
    // from its host, the value model, a11y and i18n fixes); measured 16.40 kB.
    limit: '20 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken form)',
    path: 'dist/components/empty-tortilla-form.js',
    // 15 → 20 kB (2026-11-22): the library audit fixes (every value control submits
    // from its host, the value model, a11y and i18n fixes); measured 15.57 kB.
    limit: '20 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken figure)',
    path: 'dist/components/empty-tortilla-figure.js',
    // 10 → 15 kB (2026-11-15): utils/id.ts's secure-context fallback (~0.2 kB, a chunk shared
    // by every component, so an app pays it once) took it just over 10 kB.
    limit: '15 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken icon)',
    path: 'dist/components/empty-tortilla-icon.js',
    limit: '20 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken image)',
    path: 'dist/components/empty-tortilla-image.js',
    limit: '10 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken infinite-scroll)',
    path: 'dist/components/empty-tortilla-infinite-scroll.js',
    limit: '15 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken input-group)',
    path: 'dist/components/empty-tortilla-input-group.js',
    limit: '10 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken input-mask)',
    path: 'dist/components/empty-tortilla-input-mask.js',
    // 15 → 20 kB (2026-11-22): the library audit fixes (every value control submits
    // from its host, the value model, a11y and i18n fixes); measured 16.97 kB.
    limit: '20 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken input-otp)',
    path: 'dist/components/empty-tortilla-input-otp.js',
    // 15 → 20 kB (2026-11-28): the composed field forwards a library control's name and
    // description (`utils/describe-control.ts`); measured 15.01 kB.
    limit: '20 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken kbd)',
    path: 'dist/components/empty-tortilla-kbd.js',
    limit: '10 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken label)',
    path: 'dist/components/empty-tortilla-label.js',
    limit: '10 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken link)',
    path: 'dist/components/empty-tortilla-link.js',
    limit: '10 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken listbox)',
    path: 'dist/components/empty-tortilla-listbox.js',
    // 15 → 20 kB (2026-11-22): the library audit fixes (every value control submits
    // from its host, the value model, a11y and i18n fixes); measured 15.56 kB.
    limit: '20 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken listbox-option)',
    path: 'dist/components/empty-tortilla-listbox-option.js',
    limit: '10 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken mark)',
    path: 'dist/components/empty-tortilla-mark.js',
    limit: '10 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken marquee)',
    path: 'dist/components/empty-tortilla-marquee.js',
    // 10 → 15 kB (2026-11-21): every component now registers its own pre-hydration
    // rule (src/global/prehydrate.ts, ~0.27 kB brotli, shared by all); measured 10.07 kB.
    limit: '15 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken mention)',
    path: 'dist/components/empty-tortilla-mention.js',
    // 25 → 30 kB (2026-11-15): the suggestion list is the composed listbox — 27.09 kB.
    // 30 → 35 kB (2026-11-22): the library audit fixes (every value control submits
    // from its host, the value model, a11y and i18n fixes); measured 31.23 kB.
    limit: '35 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken menu)',
    path: 'dist/components/empty-tortilla-menu.js',
    // 10 → 15 kB (2026-12-20): Stencil 4.43.3 → 4.45.7. Its runtime, which every entry carries,
    // grew by about 0.35 kB brotli, and reading `attr="false"` on the form controls
    // (`booleanAttribute`) adds 0.06 kB to it; measured 10.29 kB.
    limit: '15 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken menu-item)',
    path: 'dist/components/empty-tortilla-menu-item.js',
    limit: '10 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken menubar)',
    path: 'dist/components/empty-tortilla-menubar.js',
    // 10 → 15 kB (2026-12-20): Stencil 4.43.3 → 4.45.7. Its runtime, which every entry carries,
    // grew by about 0.35 kB brotli, and reading `attr="false"` on the form controls
    // (`booleanAttribute`) adds 0.06 kB to it; measured 10.14 kB.
    limit: '15 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken menubar-menu)',
    path: 'dist/components/empty-tortilla-menubar-menu.js',
    // 20 → 25 kB (2026-11-22): the library audit fixes (every value control submits
    // from its host, the value model, a11y and i18n fixes); measured 20.26 kB.
    limit: '25 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken meter)',
    path: 'dist/components/empty-tortilla-meter.js',
    // 10 → 15 kB (2026-12-20): Stencil 4.43.3 → 4.45.7. Its runtime, which every entry carries,
    // grew by about 0.35 kB brotli, and reading `attr="false"` on the form controls
    // (`booleanAttribute`) adds 0.06 kB to it; measured 10.18 kB.
    limit: '15 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken navigation-menu)',
    path: 'dist/components/empty-tortilla-navigation-menu.js',
    // 10 → 15 kB (2026-11-22): the library audit fixes (every value control submits
    // from its host, the value model, a11y and i18n fixes); measured 10.06 kB.
    limit: '15 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken navigation-menu-item)',
    path: 'dist/components/empty-tortilla-navigation-menu-item.js',
    // 10 → 15 kB (2026-11-21): every component now registers its own pre-hydration
    // rule (src/global/prehydrate.ts, ~0.27 kB brotli, shared by all); measured 10.08 kB.
    limit: '15 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken number-field)',
    path: 'dist/components/empty-tortilla-number-field.js',
    // 15 → 20 kB (2026-11-22): the library audit fixes (every value control submits
    // from its host, the value model, a11y and i18n fixes); measured 18.60 kB.
    limit: '20 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken pagination)',
    path: 'dist/components/empty-tortilla-pagination.js',
    // 10 → 15 kB (2026-12-20): Stencil 4.43.3 → 4.45.7. Its runtime, which every entry carries,
    // grew by about 0.35 kB brotli, and reading `attr="false"` on the form controls
    // (`booleanAttribute`) adds 0.06 kB to it; measured 10.41 kB.
    limit: '15 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken password-input)',
    path: 'dist/components/empty-tortilla-password-input.js',
    // 15 → 20 kB (2026-11-22): the library audit fixes (every value control submits
    // from its host, the value model, a11y and i18n fixes); measured 16.96 kB.
    limit: '20 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken popconfirm)',
    path: 'dist/components/empty-tortilla-popconfirm.js',
    limit: '20 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken popover)',
    path: 'dist/components/empty-tortilla-popover.js',
    limit: '20 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken progress)',
    path: 'dist/components/empty-tortilla-progress.js',
    limit: '10 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken radio)',
    path: 'dist/components/empty-tortilla-radio.js',
    // 10 → 15 kB (2026-11-22): the library audit fixes (every value control submits
    // from its host, the value model, a11y and i18n fixes); measured 11.60 kB.
    limit: '15 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken radio-group)',
    path: 'dist/components/empty-tortilla-radio-group.js',
    limit: '15 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken rating)',
    path: 'dist/components/empty-tortilla-rating.js',
    // 15 → 20 kB (2026-12-20): Stencil 4.43.3 → 4.45.7. Its runtime, which every entry carries,
    // grew by about 0.35 kB brotli, and reading `attr="false"` on the form controls
    // (`booleanAttribute`) adds 0.06 kB to it; measured 15.20 kB.
    limit: '20 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken reorder)',
    path: 'dist/components/empty-tortilla-reorder.js',
    limit: '15 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken reorder-item)',
    path: 'dist/components/empty-tortilla-reorder-item.js',
    limit: '10 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken resizable-group)',
    path: 'dist/components/empty-tortilla-resizable-group.js',
    limit: '15 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken resizable-handle)',
    path: 'dist/components/empty-tortilla-resizable-handle.js',
    limit: '10 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken resizable-panel)',
    path: 'dist/components/empty-tortilla-resizable-panel.js',
    limit: '10 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken rich-text)',
    path: 'dist/components/empty-tortilla-rich-text.js',
    // 25 → 35 kB (2026-11-15): the label/helper/error chrome is the composed field (and
    // label), and the mention list the composed listbox — 30.49 kB.
    // 35 → 40 kB (2026-11-22): the library audit fixes (every value control submits
    // from its host, the value model, a11y and i18n fixes); measured 35.73 kB.
    limit: '40 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken scheduler)',
    path: 'dist/components/empty-tortilla-scheduler.js',
    // 20 → 25 kB (2026-11-22): the library audit fixes (every value control submits
    // from its host, the value model, a11y and i18n fixes); measured 24.16 kB.
    // 25 → 30 kB (2026-11-28): the screen-reader fixes — the APG grid Tab model in every
    // view (the days one Tab stop, Enter/F2 into a day's events, a roving tabindex over them),
    // each day's count and hint and each event's position (formatCount, Intl), the calendar's
    // `dayDescription`; measured 26.13 kB. A review item.
    limit: '30 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken scroll-area)',
    path: 'dist/components/empty-tortilla-scroll-area.js',
    limit: '10 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken select)',
    path: 'dist/components/empty-tortilla-select.js',
    // 30 → 35 kB (2026-11-22): the library audit fixes (every value control submits
    // from its host, the value model, a11y and i18n fixes); measured 30.71 kB.
    limit: '35 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken separator)',
    path: 'dist/components/empty-tortilla-separator.js',
    limit: '10 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken sheet)',
    path: 'dist/components/empty-tortilla-sheet.js',
    // 2026-11-15: the touch-drag fixes (tap after a drag, title grab) and the shared Escape
    // layering took it to 15.4 kB.
    limit: '20 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken sidebar)',
    path: 'dist/components/empty-tortilla-sidebar.js',
    limit: '10 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken signature-pad)',
    path: 'dist/components/empty-tortilla-signature-pad.js',
    // 15 → 20 kB (2026-11-22): the library audit fixes (every value control submits
    // from its host, the value model, a11y and i18n fixes); measured 15.15 kB.
    limit: '20 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken skeleton)',
    path: 'dist/components/empty-tortilla-skeleton.js',
    limit: '10 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken slider)',
    path: 'dist/components/empty-tortilla-slider.js',
    // 15 → 20 kB (2026-11-22): the library audit fixes (every value control submits
    // from its host, the value model, a11y and i18n fixes); measured 15.73 kB.
    limit: '20 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken spinner)',
    path: 'dist/components/empty-tortilla-spinner.js',
    limit: '10 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken spoiler)',
    path: 'dist/components/empty-tortilla-spoiler.js',
    limit: '10 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken split-button)',
    path: 'dist/components/empty-tortilla-split-button.js',
    limit: '25 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken statistic)',
    path: 'dist/components/empty-tortilla-statistic.js',
    limit: '10 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken status)',
    path: 'dist/components/empty-tortilla-status.js',
    limit: '10 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken stepper)',
    path: 'dist/components/empty-tortilla-stepper.js',
    // 10 → 15 kB (2026-12-20): Stencil 4.43.3 → 4.45.7. Its runtime, which every entry carries,
    // grew by about 0.35 kB brotli, and reading `attr="false"` on the form controls
    // (`booleanAttribute`) adds 0.06 kB to it; measured 10.19 kB.
    limit: '15 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken stepper-item)',
    path: 'dist/components/empty-tortilla-stepper-item.js',
    limit: '10 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken switch)',
    path: 'dist/components/empty-tortilla-switch.js',
    // 10 → 15 kB (2026-11-22): the library audit fixes (every value control submits
    // from its host, the value model, a11y and i18n fixes); measured 11.69 kB.
    limit: '15 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken tab-panel)',
    path: 'dist/components/empty-tortilla-tab-panel.js',
    limit: '10 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken watermark)',
    path: 'dist/components/empty-tortilla-watermark.js',
    limit: '10 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken table-of-contents)',
    path: 'dist/components/empty-tortilla-table-of-contents.js',
    limit: '10 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken tabs)',
    path: 'dist/components/empty-tortilla-tabs.js',
    limit: '15 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken tag-input)',
    path: 'dist/components/empty-tortilla-tag-input.js',
    // 15 → 20 kB (2026-11-22): the library audit fixes (every value control submits
    // from its host, the value model, a11y and i18n fixes); measured 16.86 kB.
    limit: '20 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken text)',
    path: 'dist/components/empty-tortilla-text.js',
    limit: '10 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken text-field)',
    path: 'dist/components/empty-tortilla-text-field.js',
    // 15 → 20 kB (2026-11-28): the composed field forwards a library control's name and
    // description (`utils/describe-control.ts`); measured 15.2 kB.
    limit: '20 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken textarea)',
    path: 'dist/components/empty-tortilla-textarea.js',
    // 15 → 20 kB (2026-11-22): the library audit fixes (every value control submits
    // from its host, the value model, a11y and i18n fixes); measured 16.05 kB.
    limit: '20 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken time-picker)',
    path: 'dist/components/empty-tortilla-time-picker.js',
    // 30 → 35 kB (2026-11-15): fix round C moved the trigger markup into the shared
    // utils/typeable-trigger-shell (with the segmented label slot) and scrolls the inline
    // columns to the selection.
    // 35 → 30 kB (2026-11-19): the ES2021 build target (native `?.` and `??`) brought it to
    // 29.5 kB.
    // 30 → 35 kB (2026-11-22): the library audit fixes (every value control submits
    // from its host, the value model, a11y and i18n fixes); measured 34.27 kB.
    // 35 → 40 kB (2026-11-26): its popup is a popover, which now re-places a panel when the
    // panel or its anchor changes size (ResizeObserver); measured 35.28 kB.
    limit: '40 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken timeline)',
    path: 'dist/components/empty-tortilla-timeline.js',
    // 10 → 15 kB (2026-12-01): a selection is confirmed through the shared announcer
    // (`utils/announcer.ts`); measured 10.38 kB.
    limit: '15 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken timeline-item)',
    path: 'dist/components/empty-tortilla-timeline-item.js',
    limit: '10 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken toast)',
    path: 'dist/components/empty-tortilla-toast.js',
    // 10 → 15 kB (2026-11-28): the composed alert reads itself through `utils/announcer.ts`
    // (one complete announcement for every reader), +1.2 kB; measured 10.51 kB.
    limit: '15 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken toast-provider)',
    path: 'dist/components/empty-tortilla-toast-provider.js',
    limit: '15 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken toggle)',
    path: 'dist/components/empty-tortilla-toggle.js',
    limit: '10 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken toggle-group)',
    path: 'dist/components/empty-tortilla-toggle-group.js',
    limit: '15 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken toggle-group-item)',
    path: 'dist/components/empty-tortilla-toggle-group-item.js',
    limit: '10 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken toolbar)',
    path: 'dist/components/empty-tortilla-toolbar.js',
    // 10 → 15 kB (2026-12-20): Stencil 4.43.3 → 4.45.7. Its runtime, which every entry carries,
    // grew by about 0.35 kB brotli, and reading `attr="false"` on the form controls
    // (`booleanAttribute`) adds 0.06 kB to it; measured 10.06 kB.
    limit: '15 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken tooltip)',
    path: 'dist/components/empty-tortilla-tooltip.js',
    // 20 → 25 kB (2026-12-10): the hand-QA fixes — a tooltip shown to keyboard focus stays
    // when a pointer passes over and leaves (WCAG 1.4.13, persistent), and the band between
    // trigger and bubble counts as hovered, as the docs said `closeDelay` made it. Measured
    // 20.22 kB, 0.3 kB over the old limit.
    limit: '25 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken tour)',
    path: 'dist/components/empty-tortilla-tour.js',
    // 20 → 25 kB (2026-11-22): the library audit fixes (every value control submits
    // from its host, the value model, a11y and i18n fixes); measured 20.60 kB.
    limit: '25 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken tour-step)',
    path: 'dist/components/empty-tortilla-tour-step.js',
    limit: '10 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken transfer)',
    path: 'dist/components/empty-tortilla-transfer.js',
    // 20 → 25 kB (2026-11-15): the audit fixes added listbox multi-select cursor seeding, Shift
    // anchors and the panes' keyboard move buttons.
    // 25 → 20 kB (2026-11-19): the ES2021 build target (native `?.` and `??`) brought it to
    // 19.6 kB.
    // 20 → 25 kB (2026-11-21): every component now registers its own pre-hydration
    // rule (src/global/prehydrate.ts, ~0.27 kB brotli, shared by all); measured 20.02 kB.
    limit: '25 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken tree)',
    path: 'dist/components/empty-tortilla-tree.js',
    limit: '15 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken tree-item)',
    path: 'dist/components/empty-tortilla-tree-item.js',
    limit: '10 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken pull-to-refresh)',
    path: 'dist/components/empty-tortilla-pull-to-refresh.js',
    // 10 → 15 kB (2026-11-21): every component now registers its own pre-hydration
    // rule (src/global/prehydrate.ts, ~0.27 kB brotli, shared by all); measured 10.06 kB.
    limit: '15 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken skip-nav)',
    path: 'dist/components/empty-tortilla-skip-nav.js',
    // 10 → 15 kB (2026-12-20): Stencil 4.43.3 → 4.45.7. Its runtime, which every entry carries,
    // grew by about 0.35 kB brotli, and reading `attr="false"` on the form controls
    // (`booleanAttribute`) adds 0.06 kB to it; measured 10.02 kB.
    limit: '15 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken focus-trap)',
    path: 'dist/components/empty-tortilla-focus-trap.js',
    // 10 → 15 kB (2026-11-22): the library audit fixes (every value control submits
    // from its host, the value model, a11y and i18n fixes); measured 10.43 kB.
    limit: '15 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken timer)',
    path: 'dist/components/empty-tortilla-timer.js',
    limit: '15 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken stopwatch)',
    path: 'dist/components/empty-tortilla-stopwatch.js',
    // 10 → 15 kB (2026-11-22): the library audit fixes (every value control submits
    // from its host, the value model, a11y and i18n fixes); measured 10.33 kB.
    limit: '15 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken relative-time)',
    path: 'dist/components/empty-tortilla-relative-time.js',
    // 15 → 10 kB (2026-11-19): the ES2021 build target (native `?.` and `??`) brought it to
    // 9.99 kB.
    // 10 → 15 kB (2026-11-21): every component now registers its own pre-hydration
    // rule (src/global/prehydrate.ts, ~0.27 kB brotli, shared by all); measured 10.23 kB.
    limit: '15 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken chat-scroller)',
    path: 'dist/components/empty-tortilla-chat-scroller.js',
    limit: '15 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken chat-composer)',
    path: 'dist/components/empty-tortilla-chat-composer.js',
    // 35 → 38 kB (2026-10-01): the link panel composes text-field (with field and label).
    // 38 → 40 kB (2026-11-15): the six cross-cutting fixes together (IME/modifier guards,
    // validity anchor, helper slot, reconnect wiring) measured 38.11 kB; each alone was under.
    // 40 → 45 kB (2026-11-15): rich mode's editor composes field and listbox — 43.51 kB.
    // 45 → 50 kB (2026-11-22): the library audit fixes (every value control submits
    // from its host, the value model, a11y and i18n fixes); measured 49.66 kB.
    // 50 → 55 kB (2026-11-22, later): the composed file-upload and textarea grew;
    // measured 50.03 kB.
    limit: '55 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken rolling-number)',
    path: 'dist/components/empty-tortilla-rolling-number.js',
    limit: '10 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken knob)',
    path: 'dist/components/empty-tortilla-knob.js',
    limit: '15 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken masonry)',
    path: 'dist/components/empty-tortilla-masonry.js',
    limit: '10 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken overflow-list)',
    path: 'dist/components/empty-tortilla-overflow-list.js',
    // 20 → 25 kB (2026-11-15): it measured 19.99–20.07 kB, on the line, across identical sources
    // (Stencil's vdom `key` hashes differ per checkout path, so brotli wobbles by ~±20 B). The
    // later fixes then added the shared focusable chunk (via menu) and menu-item's URL policy
    // (utils/sanitize-href).
    limit: '25 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken floating-panel)',
    path: 'dist/components/empty-tortilla-floating-panel.js',
    // 2026-11-15: composes the non-modal dialog (owner decision) and adds the step controls.
    limit: '20 kB',
  },
  {
    name: '@empty-tortilla/core (tree-shaken image-cropper)',
    path: 'dist/components/empty-tortilla-image-cropper.js',
    // 15 → 20 kB (2026-11-15): composes empty-tortilla-field and -label for its label, helper
    // and error (owner decision, C7), which took it to 15.0 kB.
    // 20 → 15 kB (2026-11-19): the ES2021 build target (native `?.` and `??`) brought it to
    // 14.6 kB.
    // 15 → 20 kB (2026-11-22): the library audit fixes (every value control submits
    // from its host, the value model, a11y and i18n fixes); measured 17.27 kB.
    limit: '20 kB',
  },
];
