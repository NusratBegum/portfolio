import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  build: {
    target: 'es2022', // lagoon.js waits for its models at the top level; a browser too old for that shows the plain page
    chunkSizeWarningLimit: 700,
    sourcemap: true,
  },
});
