#!/usr/bin/env node
/**
 * Installs the five packages the way an adopter gets them, and checks they work there.
 *
 * Packs each package (`pnpm pack`, so `workspace:*` becomes the real version and `files`
 * decides what ships), installs the tarballs into an empty folder with plain npm (only
 * `dependencies` come along, no workspace links, no devDependencies), then:
 *
 * 1. every tarball carries its README and LICENSE;
 * 2. every package imports in plain Node (Node's own resolver: `exports`, `type`, file
 *    extensions), as Vitest, Jest and SSR servers load them;
 * 3. React and Vue render a wrapper to a string on the server;
 * 4. TypeScript resolves each package's types under `NodeNext` and `Bundler`;
 * 5. every declaration file an adopter can import compiles with `skipLibCheck: false`, and
 *    every element type is assignable to `HTMLElement` (see `libCheck` below);
 * 6. a Vue app with no router installed (a second folder: the Vue wrapper, core, vue and
 *    TypeScript only) compiles with `skipLibCheck: false` and no error at all, whoever's
 *    declarations it is in.
 *
 * The packages must be built first (`pnpm build`). Needs the npm registry for the peers
 * (react, vue, angular, svelte, typescript). Usage: `pnpm test:packages [--keep]`.
 */
import { execFileSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const PACKAGES = ['core', 'react', 'vue', 'angular', 'svelte'];
const keep = process.argv.includes('--keep');
const work = mkdtempSync(join(tmpdir(), 'empty-tortilla-packages-'));
const packs = join(work, 'packs');
const app = join(work, 'app');
const vueApp = join(work, 'vue-app');

const run = (cmd, args, cwd) =>
  execFileSync(cmd, args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
const failures = [];
const check = (name, fn) => {
  try {
    fn();
    console.log(`  ok    ${name}`);
  } catch (error) {
    failures.push(name);
    const detail = String(error.stderr || error.stdout || error.message).trim();
    console.log(`  FAIL  ${name}\n${detail.replace(/^/gm, '        ')}`);
  }
};

/**
 * Every import specifier of an installed package that has types: its `exports` entries with a
 * `types` condition, a `*` entry once per matching file.
 */
const typedSpecifiers = (name, appDir = app) => {
  const dir = join(appDir, 'node_modules/@empty-tortilla', name);
  const { exports } = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
  const specifiers = [];
  for (const [key, target] of Object.entries(exports)) {
    if (typeof target !== 'object' || !target.types) continue;
    const specifier = `@empty-tortilla/${name}${key.slice(1)}`;
    if (!key.includes('*')) {
      specifiers.push(specifier);
      continue;
    }
    const [folder, suffix] = target.types.split('*');
    for (const file of readdirSync(join(dir, folder)).sort()) {
      if (file.endsWith(suffix))
        specifiers.push(specifier.replace('*', file.slice(0, -suffix.length)));
    }
  }
  return specifiers;
};

/** tsc's output as one string per diagnostic (a message's indented detail lines stay with it). */
const diagnosticsOf = (output) =>
  output.split('\n').reduce((list, line) => {
    if (/^\s/.test(line) && list.length) list[list.length - 1] += `\n${line}`;
    else if (line.trim()) list.push(line);
    return list;
  }, []);

/**
 * The package a diagnostic's file belongs to, when it is someone else's: a path under
 * `node_modules` that is not `@empty-tortilla/<name>/…` itself. Our own declarations, the
 * consumer file and diagnostics without a file give `null`.
 */
const thirdPartyOf = (diagnostic) => {
  const file = /^(.+?)\(\d+,\d+\): /.exec(diagnostic)?.[1].replaceAll('\\', '/');
  const at = file?.lastIndexOf('node_modules/') ?? -1;
  if (at < 0) return null;
  const [scope, name] = file.slice(at + 'node_modules/'.length).split('/');
  if (scope === '@empty-tortilla') return null;
  return scope.startsWith('@') ? `${scope}/${name}` : scope;
};

/**
 * Compiles a consumer that imports every typed entry of the five packages, and assigns every
 * element to `HTMLElement`, with `skipLibCheck: false`: the adopter's compiler then checks our
 * declaration files against its own lib.dom. A prop whose type is not identical to the
 * same-named member of `HTMLElement` (`ariaLabel: string`, `inputMode: 'text' | 'segmented'`)
 * fails there with TS2320, and nothing in this repo's own builds notices.
 *
 * Lib checking also reports errors inside other packages' declarations, which are not ours to
 * fix: those are counted and named, and only diagnostics in `@empty-tortilla/*` files or in
 * the consumer file fail the check.
 *
 * `strict` fails on those too. It is for a package whose own dependencies must not break an
 * adopter's build: the Vue wrapper once depended on `@stencil/vue-output-target`, whose types
 * import `vue-router`, and every Vue app without a router failed there with TS2307 while this
 * check named the error and passed.
 */
const libCheck = (
  resolution,
  module,
  { appDir = app, packages = PACKAGES, strict = false } = {},
) => {
  const specifiers = packages.flatMap((name) => typedSpecifiers(name, appDir));
  const { components } = JSON.parse(
    readFileSync(join(appDir, 'node_modules/@empty-tortilla/core/dist/docs.json'), 'utf8'),
  );
  writeFileSync(
    join(appDir, 'libcheck.ts'),
    [
      ...specifiers.map((specifier, i) => `import * as m${i} from '${specifier}';`),
      `export const modules = [${specifiers.map((_, i) => `m${i}`).join(', ')}];`,
      ...components.map(
        ({ tag }, i) => `export const e${i}: HTMLElement = document.createElement('${tag}');`,
      ),
      '',
    ].join('\n'),
  );
  let output = '';
  try {
    run(
      join(appDir, 'node_modules/.bin/tsc'),
      [
        '--noEmit',
        '--strict',
        '--skipLibCheck',
        'false',
        '--pretty',
        'false',
        '--module',
        module,
        '--moduleResolution',
        resolution,
        '--target',
        'ES2022',
        '--lib',
        'ES2022,DOM,DOM.Iterable',
        '--experimentalDecorators',
        'libcheck.ts',
      ],
      appDir,
    );
  } catch (error) {
    if (typeof error.stdout !== 'string') throw error;
    output = error.stdout;
    // No diagnostics on stdout: tsc itself did not run.
    if (!output.trim()) throw error;
  }
  const ours = [];
  const theirs = new Map();
  const all = diagnosticsOf(output);
  for (const diagnostic of all) {
    const owner = thirdPartyOf(diagnostic);
    if (owner) theirs.set(owner, (theirs.get(owner) ?? 0) + 1);
    else ours.push(diagnostic);
  }
  if (strict) {
    if (all.length) throw new Error(`${all.length} error(s), of any origin:\n${all.join('\n')}`);
  } else if (theirs.size) {
    const list = [...theirs].map(([owner, count]) => `${owner} (${count})`).join(', ');
    console.log(`  note  ignored errors inside third-party declarations: ${list}`);
  }
  if (ours.length) {
    throw new Error(`${ours.length} error(s) in our declarations:\n${ours.join('\n')}`);
  }
  return { specifiers: specifiers.length, tags: components.length };
};

try {
  console.log(`Packing into ${packs}`);
  const tarballs = {};
  for (const name of PACKAGES) {
    const out = run(
      'pnpm',
      ['pack', '--json', '--pack-destination', packs],
      join(ROOT, 'packages', name),
    );
    const json = JSON.parse(out.slice(out.indexOf('{')));
    const files = json.files.map((f) => f.path);
    tarballs[name] = json.filename;
    check(`${name}: tarball has README.md and LICENSE`, () => {
      for (const want of ['README.md', 'LICENSE', 'package.json']) {
        if (!files.includes(want)) throw new Error(`missing ${want}`);
      }
    });
    check(`${name}: tarball has no story, e2e or test helpers`, () => {
      const leaked = files.filter((f) =>
        /story-utils|e2e-keys|e2e-frames|test-utils|\.spec\.|\.e2e\./.test(f),
      );
      if (leaked.length) throw new Error(leaked.join('\n'));
    });
  }

  const tgz = (name) => `file:${tarballs[name]}`;
  mkdirSync(app);
  writeFileSync(
    join(app, 'package.json'),
    JSON.stringify(
      {
        name: 'adopter',
        private: true,
        type: 'module',
        dependencies: {
          '@empty-tortilla/core': tgz('core'),
          '@empty-tortilla/react': tgz('react'),
          '@empty-tortilla/vue': tgz('vue'),
          '@empty-tortilla/angular': tgz('angular'),
          '@empty-tortilla/svelte': tgz('svelte'),
          '@angular/common': '^21.0.0',
          '@angular/compiler': '^21.0.0',
          '@angular/core': '^21.0.0',
          '@angular/forms': '^21.0.0',
          react: '^19.0.0',
          'react-dom': '^19.0.0',
          rxjs: '^7.8.0',
          svelte: '^5.0.0',
          typescript: '^5.9.0',
          vue: '^3.5.0',
          '@types/react': '^19.0.0',
        },
        // The wrappers depend on `@empty-tortilla/core@<version>`, which is not on the
        // registry yet: point them at the packed one.
        overrides: { '@empty-tortilla/core': '$@empty-tortilla/core' },
      },
      null,
      2,
    ),
  );
  console.log(`Installing the tarballs into ${app} (npm)`);
  check('npm install of the five tarballs', () =>
    run('npm', ['install', '--no-audit', '--no-fund', '--loglevel=error'], app),
  );

  const node = (name, code) =>
    check(name, () => run('node', ['--input-type=module', '-e', code], app));
  node(
    'core: import in Node',
    `await import('@empty-tortilla/core'); await import('@empty-tortilla/core/loader'); await import('@empty-tortilla/core/components/empty-tortilla-button.js');`,
  );
  node(
    'react: import in Node',
    `const m = await import('@empty-tortilla/react'); if (!m.EmptyTortillaButton) throw new Error('no EmptyTortillaButton');`,
  );
  node(
    'vue: import in Node',
    `const m = await import('@empty-tortilla/vue'); if (!m.EmptyTortillaButton) throw new Error('no EmptyTortillaButton');`,
  );
  // A partially compiled Angular library needs the app's compiler (the linker in a build, or
  // `@angular/compiler` for JIT, as here).
  node(
    'angular: import in Node',
    `await import('@angular/compiler'); const m = await import('@empty-tortilla/angular'); if (!m.EmptyTortillaButton || !m.TextValueAccessor) throw new Error('missing exports');`,
  );
  node('svelte: import in Node', `await import('@empty-tortilla/svelte');`);
  node(
    'react: renderToString',
    `import { createElement } from 'react';
     import { renderToString } from 'react-dom/server';
     import { EmptyTortillaButton } from '@empty-tortilla/react';
     const html = renderToString(createElement(EmptyTortillaButton, { label: 'Save' }));
     if (!html.includes('<empty-tortilla-button')) throw new Error(html);`,
  );
  node(
    'vue: renderToString',
    `import { createSSRApp, h } from 'vue';
     import { renderToString } from 'vue/server-renderer';
     import { EmptyTortillaButton } from '@empty-tortilla/vue';
     const html = await renderToString(createSSRApp({ render: () => h(EmptyTortillaButton, { label: 'Save' }) }));
     if (!html.includes('<empty-tortilla-button')) throw new Error(html);`,
  );

  writeFileSync(
    join(app, 'types.ts'),
    `import '@empty-tortilla/core/components/empty-tortilla-button.js';
import type { JSX } from '@empty-tortilla/core';
import { EmptyTortillaButton as ReactButton } from '@empty-tortilla/react';
import { EmptyTortillaButton as VueButton } from '@empty-tortilla/vue';
import { EmptyTortillaButton as NgButton, TextValueAccessor } from '@empty-tortilla/angular';
import '@empty-tortilla/svelte';
const props: JSX.EmptyTortillaButton = { label: 'Save' };
export const used = [ReactButton, VueButton, NgButton, TextValueAccessor, props];
`,
  );
  for (const resolution of ['NodeNext', 'Bundler']) {
    const module = resolution === 'NodeNext' ? 'NodeNext' : 'ESNext';
    check(`types resolve (moduleResolution ${resolution})`, () =>
      run(
        join(app, 'node_modules/.bin/tsc'),
        [
          '--noEmit',
          '--strict',
          '--skipLibCheck',
          '--module',
          module,
          '--moduleResolution',
          resolution,
          '--target',
          'ES2022',
          '--lib',
          'ES2022,DOM',
          '--experimentalDecorators',
          'types.ts',
        ],
        app,
      ),
    );
    check(
      `declarations pass lib checking (skipLibCheck false, moduleResolution ${resolution})`,
      () => libCheck(resolution, module),
    );
  }

  // A Vue app with no router, on its own: in the folder above, another framework's packages
  // could supply a module the Vue wrapper's types need. Nothing is ignored here.
  mkdirSync(vueApp);
  writeFileSync(
    join(vueApp, 'package.json'),
    JSON.stringify(
      {
        name: 'vue-adopter',
        private: true,
        type: 'module',
        dependencies: {
          '@empty-tortilla/core': tgz('core'),
          '@empty-tortilla/vue': tgz('vue'),
          typescript: '^5.9.0',
          vue: '^3.5.0',
        },
        overrides: { '@empty-tortilla/core': '$@empty-tortilla/core' },
      },
      null,
      2,
    ),
  );
  console.log(`Installing the Vue wrapper alone into ${vueApp} (npm)`);
  check('vue alone: npm install, and no vue-router or output target comes with it', () => {
    run('npm', ['install', '--no-audit', '--no-fund', '--loglevel=error'], vueApp);
    for (const name of ['vue-router', '@stencil/vue-output-target']) {
      if (existsSync(join(vueApp, 'node_modules', name))) throw new Error(`${name} was installed`);
    }
  });
  for (const resolution of ['NodeNext', 'Bundler']) {
    const module = resolution === 'NodeNext' ? 'NodeNext' : 'ESNext';
    check(
      `vue alone: no error of any origin (skipLibCheck false, moduleResolution ${resolution})`,
      () => libCheck(resolution, module, { appDir: vueApp, packages: ['vue'], strict: true }),
    );
  }
} finally {
  if (keep) console.log(`Kept ${work}`);
  else rmSync(work, { recursive: true, force: true });
}

if (failures.length) {
  console.error(`\n${failures.length} check(s) failed.`);
  process.exit(1);
}
console.log('\nAll package checks passed.');
