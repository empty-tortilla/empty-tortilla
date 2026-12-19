import { defineConfig } from 'vite';
import angular from '@analogjs/vite-plugin-angular';

// `@empty-tortilla/angular` resolves to its built `dist` through the package's exports map, as
// it does for an app that installs it: the AOT compile below links the published partial
// declarations, so a build that Angular cannot consume fails here.
export default defineConfig({
  resolve: {
    dedupe: ['@angular/core', '@angular/common', '@angular/forms', '@angular/platform-browser'],
  },
  plugins: [angular()],
  server: { port: 5176 },
  preview: { port: 5176 },
});
