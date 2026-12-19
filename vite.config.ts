import { defineConfig } from 'vitest/config';
import { resolve } from 'node:path';

// BASE_PATH permite publicar no GitHub Pages (subpasta /cardapio-digital-nfc/)
// e na Vercel/Netlify (raiz "/") com o mesmo código.
const base = process.env.BASE_PATH ?? '/';

export default defineConfig({
  base,
  build: {
    target: 'es2020',
    cssCodeSplit: true,
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        admin: resolve(import.meta.dirname, 'admin.html'),
      },
    },
  },
  test: {
    include: ['tests/unit/**/*.test.ts'],
    environment: 'node',
  },
});
