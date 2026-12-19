import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import type { StorybookConfig } from '@storybook/web-components-vite';
import type { Plugin } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import remarkGfm from 'remark-gfm';
import { stencilDocsPlugin } from './stencil-docs-plugin.ts';
import { stencilCustomElementsPlugin } from './stencil-custom-elements-plugin.ts';
import { stalledImagePlugin } from './stalled-image-plugin.ts';

const config: StorybookConfig = {
  stories: ['../docs/**/*.mdx', '../../../packages/core/src/components/**/*.stories.@(ts|tsx)'],

  // The favicon is the logo's mark, the same file the site serves. (The sidebar's brand and the
  // rest of the look are in manager.ts.) Mapping it to /favicon.svg is what makes Storybook
  // pick it up, but the page then links it under its own name, which a built Storybook only
  // has if it is served there as well.
  staticDirs: [
    { from: '../../../logos/mark.svg', to: '/favicon.svg' },
    { from: '../../../logos/mark.svg', to: '/mark.svg' },
  ],

  addons: [
    {
      name: getAbsolutePath('@storybook/addon-docs'),
      options: {
        mdxPluginOptions: {
          mdxCompileOptions: {
            remarkPlugins: [remarkGfm],
          },
        },
      },
    },
    getAbsolutePath('@storybook/addon-a11y'),
    getAbsolutePath('@storybook/addon-vitest'),
    getAbsolutePath('@storybook/addon-mcp'),
  ],

  framework: {
    name: getAbsolutePath('@storybook/web-components-vite'),
    options: {},
  },

  viteFinal: async (config) => {
    const distPath = resolve(import.meta.dirname, '../../../packages/core/dist');
    // Trigger a full-page reload whenever Stencil rebuilds dist — custom elements
    // can't be re-registered mid-session, so a full reload is the only safe option.
    const stencilHmrPlugin: Plugin = {
      name: 'stencil-hmr',
      configureServer(server) {
        server.watcher.add(distPath);
        server.watcher.on('change', (file) => {
          if (file.startsWith(distPath)) {
            server.ws.send({ type: 'full-reload' });
          }
        });
      },
    };
    config.plugins = [
      ...(config.plugins ?? []),
      stencilDocsPlugin(),
      stencilCustomElementsPlugin(),
      stalledImagePlugin(),
      tailwindcss(),
      stencilHmrPlugin,
    ];
    config.build = {
      ...config.build,
      // Browsers with native `light-dark()`, as on the site (apps/site/vite.config.ts). Below
      // these the minifier rewrites it into variables switched by `prefers-color-scheme`,
      // which the `color-scheme` the Theme switch sets cannot reach: in a built Storybook
      // the canvas would stay in the operating system's theme whatever the switch says.
      cssTarget: ['chrome123', 'edge123', 'firefox120', 'safari17.5'],
      chunkSizeWarningLimit: Infinity,
      rolldownOptions: {
        ...((config.build as any)?.rolldownOptions ?? {}),
        output: {
          ...((config.build as any)?.rolldownOptions?.output ?? {}),
          manualChunks: (id: string) => {
            if (id.includes('node_modules/react') || id.includes('node_modules/react-dom')) {
              return 'vendor-react';
            }
            if (id.includes('node_modules/lit') || id.includes('node_modules/@lit')) {
              return 'vendor-lit';
            }
            if (id.includes('node_modules/@storybook')) {
              return 'vendor-storybook';
            }
          },
        },
      },
    };
    return config;
  },
};

export default config;

function getAbsolutePath(value: string): any {
  return dirname(fileURLToPath(import.meta.resolve(`${value}/package.json`)));
}
