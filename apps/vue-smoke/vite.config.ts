import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

export default defineConfig({
  plugins: [
    vue({
      template: {
        compilerOptions: { isCustomElement: (tag) => tag.startsWith('empty-tortilla-') },
      },
    }),
  ],
  server: { port: 5174 },
  preview: { port: 5174 },
});
