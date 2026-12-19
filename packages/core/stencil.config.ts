import { Config } from '@stencil/core';
import { reactOutputTarget } from '@stencil/react-output-target';
import { vueOutputTarget as stencilVueOutputTarget } from '@stencil/vue-output-target';
import { angularOutputTarget } from '@stencil/angular-output-target';
import fs from 'node:fs';
import path from 'node:path';

// ── Pre-hydration hiding. Every component renders its markup from JavaScript, so until its
// first render a tag is raw: no parts, no label, loose children. These rules keep each tag
// invisible until Stencil marks it `hydrated`. They hold no styling: no colour, size or layout.
//
// - `dist/prehydrate.css`, linked in <head>, covers the first paint, before any script runs.
//   One rule over every shipped tag, gated on `scripting: enabled` so a page without JavaScript
//   is never hidden.
// - At runtime, each component module registers a rule for its own tag
//   (src/global/prehydrate.ts), before it is defined: it covers the gap between
//   `customElements.define` and the first render, whichever single component a page imports.
//   It only matches `:defined`, so a tag the page never imports is never hidden.
//
// Either way a tag that has not rendered after 3 s is shown anyway (a failed script, a
// component that throws). `:where()` keeps the specificity at zero: any consumer rule wins.
const PREHYDRATE_HIDE = 'visibility:hidden;animation:empty-tortilla-prehydrate 0s 3s forwards';
const PREHYDRATE_KEYFRAMES = '@keyframes empty-tortilla-prehydrate{to{visibility:visible}}';
// Stencil loads this file as CommonJS; `process.cwd()` is a fallback, never reached there.
const coreRoot = typeof __dirname === 'string' ? __dirname : process.cwd();
const componentsDir = path.join(coreRoot, 'src/components');
const prehydrateModule = path.join(coreRoot, 'src/global/prehydrate.ts');

// ── The Vue wrappers' runtime. `@stencil/vue-output-target` writes every wrapper with an import
// of its own runtime (`@stencil/vue-output-target/runtime`) and has no option for it. That makes
// the output target, a build tool whose types import `vue-router`, a dependency of every Vue
// app. The wrappers import the Vue package's own copy instead (packages/vue/src/runtime.ts):
// this `vueOutputTarget` is the output target with that one import pointed at the copy in each
// file it writes. The build fails if a wrapper is written without the import, as it would
// after an upgrade that renames it: the copy must then be compared with the new runtime.
const VUE_RUNTIME_IMPORT = /(['"])@stencil\/vue-output-target\/runtime\1/g;
const VUE_LOCAL_RUNTIME = "'../runtime.js'";
const vueOutputTarget: typeof stencilVueOutputTarget = (options) => {
  const target = stencilVueOutputTarget(options);
  return {
    ...target,
    async generator(stencilConfig, compilerCtx, buildCtx, docs) {
      const pointed: string[] = [];
      const missed: string[] = [];
      const localFs: typeof compilerCtx.fs = Object.create(compilerCtx.fs);
      localFs.writeFile = (file, text, writeOptions) => {
        const local = text.replace(VUE_RUNTIME_IMPORT, VUE_LOCAL_RUNTIME);
        if (local !== text) pointed.push(file);
        else if (text.includes('defineContainer')) missed.push(file);
        return compilerCtx.fs.writeFile(file, local, writeOptions);
      };
      const localCtx: typeof compilerCtx = Object.create(compilerCtx);
      localCtx.fs = localFs;
      await target.generator(stencilConfig, localCtx, buildCtx, docs);
      if (!pointed.length || missed.length) {
        throw new Error(
          'vue output target: no import of @stencil/vue-output-target/runtime to point at ' +
            `packages/vue/src/runtime.ts in ${missed.length ? missed.join(', ') : 'any wrapper'}`,
        );
      }
    },
  };
};

export const config: Config = {
  namespace: 'empty-tortilla',
  env: { PREHYDRATE_HIDE, PREHYDRATE_KEYFRAMES },
  // Each component module starts with `hidePrehydration('<its tag>')`. Not Stencil's
  // `globalScript`: in the custom-elements build that runs only from `components/index.js`,
  // which a per-component import (`components/empty-tortilla-button.js`) never loads. Only the
  // custom-elements build (`proxyCustomElement`): the lazy loader hides its tags itself.
  rollupPlugins: {
    after: [
      {
        name: 'prehydrate-register',
        transform(code: string, id: string) {
          const file = id.split('?')[0];
          if (!file.startsWith(componentsDir + path.sep) || !file.endsWith('.tsx')) return null;
          if (/\.(spec|e2e|stories)\.tsx$/.test(file) || !code.includes('proxyCustomElement'))
            return null;
          const tag = fs
            .readFileSync(file, 'utf8')
            .match(/@Component\(\{[^}]*?\btag:\s*'([^']+)'/s)?.[1];
          if (!tag) return null;
          // Prepended on the module's first line, with no newline: `map: null` tells Rollup the
          // lines did not move, and they do not, so every source map past this plugin (the
          // coverage merge reads them) still points each line at its own .tsx line.
          return {
            code:
              `import { hidePrehydration as __etHide } from ${JSON.stringify(prehydrateModule)};` +
              `__etHide(${JSON.stringify(tag)});${code}`,
            map: null,
          };
        },
      },
    ],
  },
  // Source maps for every output: the e2e coverage (V8 over the `www` build) and the
  // Storybook coverage (over `dist/components`) map their hits back to `src/` through them.
  // See `scripts/coverage-merge.mjs`.
  sourceMap: true,
  // `COVERAGE=1 stencil build`: the production outputs without the terser pass, because
  // minification is where Stencil drops the maps — a plain prod build maps only its
  // pre-minified intermediates. Never what ships: `pnpm coverage` runs a normal build after.
  minifyJs: !process.env.COVERAGE,
  testing: {
    browserHeadless: 'new',
    setupFilesAfterEnv: ['<rootDir>/src/test-setup.ts'],
  },
  outputTargets: [
    {
      type: 'dist-custom-elements',
      customElementsExportBehavior: 'auto-define-custom-elements',
      externalRuntime: false,
    },
    {
      type: 'dist',
    },
    {
      type: 'www',
      serviceWorker: null,
      copy: [{ src: '**/*.html' }, { src: '**/*.css' }],
    },
    {
      type: 'docs-json',
      file: 'dist/docs.json',
    },
    {
      type: 'custom',
      name: 'prehydrate-css',
      async generator(_config, compilerCtx, _buildCtx, docs) {
        const tags = docs.components.map((c) => c.tag).sort();
        const css =
          '/* @empty-tortilla/core: hides each component until its first render, so a page\n' +
          '   never shows raw tags. No styling. Link it in <head>; see the README. */\n' +
          `@media (scripting: enabled){:where(${tags}):where(:not(.hydrated)){${PREHYDRATE_HIDE}}` +
          `${PREHYDRATE_KEYFRAMES}}\n`;
        // Through Stencil's file system, not node:fs: Stencil empties dist/ while the output
        // targets run, and a direct write can land before that and be wiped.
        await compilerCtx.fs.writeFile(path.join(coreRoot, 'dist/prehydrate.css'), css);
      },
    },
    // One module per wrapper (`esModules`), so importing one wrapper loads that component only:
    // each module imports its own core component, and the wrapper packages are side-effect
    // free, so a bundler drops the modules an app never imports.
    reactOutputTarget({
      outDir: '../react/src/components',
      esModules: true,
    }),
    vueOutputTarget({
      componentCorePackage: '@empty-tortilla/core',
      proxiesFile: '../vue/src/components/index.ts',
      includeImportCustomElements: true,
      esModules: true,
      // NOTE: `elements` is matched via `String.prototype.includes`/`Array.prototype.includes`
      // by @stencil/vue-output-target, so a bare string here does a *substring* match against
      // every component's tag name, not an exact match. Always wrap in an array — a single-element
      // array uses exact array-membership matching instead. Without this, e.g. 'empty-tortilla-text'
      // silently matched the 'empty-tortilla-text-field' entry as a substring and
      // got bogus v-model wiring to a non-existent 'value' prop.
      componentModels: [
        {
          elements: ['empty-tortilla-text-field'],
          targetAttr: 'value',
          event: 'emptyTortillaTextFieldChange',
        },
        {
          elements: ['empty-tortilla-textarea'],
          targetAttr: 'value',
          event: 'emptyTortillaTextareaChange',
        },
        {
          elements: ['empty-tortilla-rich-text'],
          targetAttr: 'value',
          event: 'emptyTortillaRichTextChange',
        },
        {
          elements: ['empty-tortilla-signature-pad'],
          targetAttr: 'value',
          event: 'emptyTortillaSignaturePadChange',
        },
        {
          elements: ['empty-tortilla-number-field'],
          targetAttr: 'value',
          event: 'emptyTortillaNumberFieldChange',
        },
        {
          elements: ['empty-tortilla-checkbox'],
          targetAttr: 'checked',
          event: 'emptyTortillaCheckboxChange',
        },
        {
          elements: ['empty-tortilla-switch'],
          targetAttr: 'checked',
          event: 'emptyTortillaSwitchChange',
        },
        {
          elements: ['empty-tortilla-radio-group'],
          targetAttr: 'value',
          event: 'emptyTortillaRadioGroupChange',
        },
        {
          elements: ['empty-tortilla-select'],
          targetAttr: 'value',
          event: 'emptyTortillaSelectChange',
        },
        {
          elements: ['empty-tortilla-slider'],
          targetAttr: 'value',
          event: 'emptyTortillaSliderChange',
        },
        {
          elements: ['empty-tortilla-combobox'],
          targetAttr: 'value',
          event: 'emptyTortillaComboboxChange',
        },
        {
          elements: ['empty-tortilla-tag-input'],
          targetAttr: 'value',
          event: 'emptyTortillaTagInputChange',
        },
        {
          elements: ['empty-tortilla-color-picker'],
          targetAttr: 'value',
          event: 'emptyTortillaColorPickerChange',
        },
        {
          elements: ['empty-tortilla-listbox'],
          targetAttr: 'value',
          event: 'emptyTortillaListboxChange',
        },
        {
          elements: ['empty-tortilla-password-input'],
          targetAttr: 'value',
          event: 'emptyTortillaPasswordInputChange',
        },
        {
          elements: ['empty-tortilla-editable'],
          targetAttr: 'value',
          event: 'emptyTortillaEditableChange',
        },
        {
          elements: ['empty-tortilla-autocomplete'],
          targetAttr: 'value',
          event: 'emptyTortillaAutocompleteChange',
        },
        {
          elements: ['empty-tortilla-date-picker'],
          targetAttr: 'value',
          event: 'emptyTortillaDatePickerChange',
        },
        {
          elements: ['empty-tortilla-time-picker'],
          targetAttr: 'value',
          event: 'emptyTortillaTimePickerChange',
        },
        {
          elements: ['empty-tortilla-date-time-picker'],
          targetAttr: 'value',
          event: 'emptyTortillaDateTimePickerChange',
        },
        {
          elements: ['empty-tortilla-input-otp'],
          targetAttr: 'value',
          event: 'emptyTortillaInputOtpChange',
        },
        {
          elements: ['empty-tortilla-input-mask'],
          targetAttr: 'value',
          event: 'emptyTortillaInputMaskChange',
        },
        {
          elements: ['empty-tortilla-mention'],
          targetAttr: 'value',
          event: 'emptyTortillaMentionChange',
        },
        {
          elements: ['empty-tortilla-chat-composer'],
          targetAttr: 'value',
          event: 'emptyTortillaChatComposerChange',
        },
        {
          elements: ['empty-tortilla-rating'],
          targetAttr: 'value',
          event: 'emptyTortillaRatingChange',
        },
        {
          elements: ['empty-tortilla-knob'],
          targetAttr: 'value',
          event: 'emptyTortillaKnobChange',
        },
        {
          elements: ['empty-tortilla-toggle'],
          targetAttr: 'pressed',
          event: 'emptyTortillaToggleChange',
        },
        {
          elements: ['empty-tortilla-toggle-group'],
          targetAttr: 'value',
          event: 'emptyTortillaToggleGroupChange',
        },
        {
          elements: ['empty-tortilla-checkbox-group'],
          targetAttr: 'value',
          event: 'emptyTortillaCheckboxGroupChange',
        },
        {
          elements: ['empty-tortilla-cascader'],
          targetAttr: 'value',
          event: 'emptyTortillaCascaderChange',
        },
        {
          elements: ['empty-tortilla-transfer'],
          targetAttr: 'value',
          event: 'emptyTortillaTransferChange',
        },
        {
          elements: ['empty-tortilla-calendar'],
          targetAttr: 'value',
          event: 'emptyTortillaCalendarChange',
        },
        {
          elements: ['empty-tortilla-image-cropper'],
          targetAttr: 'value',
          event: 'emptyTortillaImageCropperChange',
        },
        {
          elements: ['empty-tortilla-tabs'],
          targetAttr: 'value',
          event: 'emptyTortillaTabsChange',
        },
        {
          elements: ['empty-tortilla-navigation-menu'],
          targetAttr: 'value',
          event: 'emptyTortillaNavigationMenuChange',
        },
        {
          elements: ['empty-tortilla-menubar'],
          targetAttr: 'value',
          event: 'emptyTortillaMenubarChange',
        },
        {
          elements: ['empty-tortilla-pagination'],
          targetAttr: 'page',
          event: 'emptyTortillaPaginationChange',
        },
        {
          elements: ['empty-tortilla-stepper'],
          targetAttr: 'step',
          event: 'emptyTortillaStepperChange',
        },
        {
          elements: ['empty-tortilla-sidebar'],
          targetAttr: 'collapsed',
          event: 'emptyTortillaSidebarChange',
        },
        {
          elements: ['empty-tortilla-accordion'],
          targetAttr: 'value',
          event: 'emptyTortillaAccordionChange',
        },
      ],
    }),
    angularOutputTarget({
      componentCorePackage: '@empty-tortilla/core',
      directivesProxyFile: '../angular/src/directives/proxies.ts',
      directivesArrayFile: '../angular/src/directives/index.ts',
      outputType: 'standalone',
      esModules: true,
      // The list-valued controls (checkbox-group, tag-input, cascader, transfer, toggle-group) and the toggle's
      // `pressed` have hand-written accessors in packages/angular/src/directives: the generated
      // ones write `''` and `checked`.
      valueAccessorConfigs: [
        {
          elementSelectors: ['empty-tortilla-text-field'],
          event: 'emptyTortillaTextFieldChange',
          targetAttr: 'value',
          type: 'text',
        },
        {
          elementSelectors: ['empty-tortilla-color-picker'],
          event: 'emptyTortillaColorPickerChange',
          targetAttr: 'value',
          type: 'text',
        },
        {
          elementSelectors: ['empty-tortilla-textarea'],
          event: 'emptyTortillaTextareaChange',
          targetAttr: 'value',
          type: 'text',
        },
        {
          elementSelectors: ['empty-tortilla-password-input'],
          event: 'emptyTortillaPasswordInputChange',
          targetAttr: 'value',
          type: 'text',
        },
        {
          elementSelectors: ['empty-tortilla-editable'],
          event: 'emptyTortillaEditableChange',
          targetAttr: 'value',
          type: 'text',
        },
        {
          elementSelectors: ['empty-tortilla-autocomplete'],
          event: 'emptyTortillaAutocompleteChange',
          targetAttr: 'value',
          type: 'text',
        },
        {
          elementSelectors: ['empty-tortilla-rich-text'],
          event: 'emptyTortillaRichTextChange',
          targetAttr: 'value',
          type: 'text',
        },
        {
          elementSelectors: ['empty-tortilla-signature-pad'],
          event: 'emptyTortillaSignaturePadChange',
          targetAttr: 'value',
          type: 'text',
        },
        {
          elementSelectors: ['empty-tortilla-number-field'],
          event: 'emptyTortillaNumberFieldChange',
          targetAttr: 'value',
          type: 'number',
        },
        {
          elementSelectors: ['empty-tortilla-slider'],
          event: 'emptyTortillaSliderChange',
          targetAttr: 'value',
          type: 'number',
        },
        {
          elementSelectors: ['empty-tortilla-select'],
          event: 'emptyTortillaSelectChange',
          targetAttr: 'value',
          type: 'select',
        },
        {
          elementSelectors: ['empty-tortilla-combobox'],
          event: 'emptyTortillaComboboxChange',
          targetAttr: 'value',
          type: 'select',
        },
        {
          elementSelectors: ['empty-tortilla-listbox'],
          event: 'emptyTortillaListboxChange',
          targetAttr: 'value',
          type: 'select',
        },
        {
          elementSelectors: ['empty-tortilla-radio-group'],
          event: 'emptyTortillaRadioGroupChange',
          targetAttr: 'value',
          type: 'radio',
        },
        {
          elementSelectors: ['empty-tortilla-checkbox'],
          event: 'emptyTortillaCheckboxChange',
          targetAttr: 'checked',
          type: 'boolean',
        },
        {
          elementSelectors: ['empty-tortilla-switch'],
          event: 'emptyTortillaSwitchChange',
          targetAttr: 'checked',
          type: 'boolean',
        },
        {
          elementSelectors: ['empty-tortilla-date-picker'],
          event: 'emptyTortillaDatePickerChange',
          targetAttr: 'value',
          type: 'text',
        },
        {
          elementSelectors: ['empty-tortilla-time-picker'],
          event: 'emptyTortillaTimePickerChange',
          targetAttr: 'value',
          type: 'text',
        },
        {
          elementSelectors: ['empty-tortilla-date-time-picker'],
          event: 'emptyTortillaDateTimePickerChange',
          targetAttr: 'value',
          type: 'text',
        },
        {
          elementSelectors: ['empty-tortilla-input-otp'],
          event: 'emptyTortillaInputOtpChange',
          targetAttr: 'value',
          type: 'text',
        },
        {
          elementSelectors: ['empty-tortilla-input-mask'],
          event: 'emptyTortillaInputMaskChange',
          targetAttr: 'value',
          type: 'text',
        },
        {
          elementSelectors: ['empty-tortilla-mention'],
          event: 'emptyTortillaMentionChange',
          targetAttr: 'value',
          type: 'text',
        },
        {
          elementSelectors: ['empty-tortilla-chat-composer'],
          event: 'emptyTortillaChatComposerChange',
          targetAttr: 'value',
          type: 'text',
        },
        {
          elementSelectors: ['empty-tortilla-rating'],
          event: 'emptyTortillaRatingChange',
          targetAttr: 'value',
          type: 'number',
        },
        {
          elementSelectors: ['empty-tortilla-knob'],
          event: 'emptyTortillaKnobChange',
          targetAttr: 'value',
          type: 'number',
        },
        {
          elementSelectors: ['empty-tortilla-calendar'],
          event: 'emptyTortillaCalendarChange',
          targetAttr: 'value',
          type: 'text',
        },
        {
          elementSelectors: ['empty-tortilla-tabs'],
          event: 'emptyTortillaTabsChange',
          targetAttr: 'value',
          type: 'text',
        },
        {
          elementSelectors: ['empty-tortilla-navigation-menu'],
          event: 'emptyTortillaNavigationMenuChange',
          targetAttr: 'value',
          type: 'text',
        },
        {
          elementSelectors: ['empty-tortilla-menubar'],
          event: 'emptyTortillaMenubarChange',
          targetAttr: 'value',
          type: 'text',
        },
        {
          elementSelectors: ['empty-tortilla-pagination'],
          event: 'emptyTortillaPaginationChange',
          targetAttr: 'page',
          type: 'number',
        },
        {
          elementSelectors: ['empty-tortilla-stepper'],
          event: 'emptyTortillaStepperChange',
          targetAttr: 'step',
          type: 'number',
        },
      ],
    }),
  ],
};
