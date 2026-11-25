import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative base so the build works on GitHub Pages under any repo name.
  base: './',
  worker: { format: 'es' },
  build: {
    rollupOptions: {
      input: { main: 'index.html', about: 'about.html' },
    },
  },
  test: {
    include: ['tests/**/*.test.ts'],
    testTimeout: 120_000,
    hookTimeout: 120_000,
  },
});
