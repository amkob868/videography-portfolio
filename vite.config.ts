import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';
import { localMediaPlugin } from './vite/local-media-plugin.ts';
import { seoPlugin } from './vite/seo-plugin.ts';
import { sitemapPlugin } from './vite/sitemap-plugin.ts';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), localMediaPlugin(), seoPlugin(), sitemapPlugin()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: { port: 5173, strictPort: false },
  preview: { port: 4173 },
  build: {
    target: 'es2022',
    sourcemap: false,
    // Fingerprinted assets land in /assets and get immutable cache headers on deploy.
    assetsDir: 'assets',
  },
});
