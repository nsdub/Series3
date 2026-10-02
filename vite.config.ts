/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { fileURLToPath, URL } from 'node:url'
import { readFileSync } from 'node:fs'

const version = readFileSync(new URL('./VERSION', import.meta.url), 'utf8').trim()

export default defineConfig({
  // Surfaced in Settings so a bug report can name the build it came from.
  define: { __APP_VERSION__: JSON.stringify(version) },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      // 'prompt' rather than 'autoUpdate': the app decides when to take an
      // update, so a reload never lands mid-question. See src/state/updates.ts.
      registerType: 'prompt',
      injectRegister: null,
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Series 3 — exam prep',
        short_name: 'Series 3',
        description: 'Series 3 exam drilling with a score, a streak and a real timed mock.',
        theme_color: '#0B0915',
        background_color: '#0B0915',
        display: 'standalone',
        orientation: 'portrait',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Everything the app loads must match here, or it is missing offline.
        // `npm run check:offline` fails the build when an emitted file is not
        // precached. The .woff files the font packages emit are left out on
        // purpose: they are fallbacks for browsers without woff2.
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        // skipWaiting is deliberately off. The new worker waits, the app is
        // told an update is ready, and it decides when to take it — which is
        // what keeps a reload from landing mid-question. Turning it on here
        // would let the new worker claim the page while the old code is still
        // running it.
        skipWaiting: false,
        clientsClaim: true,
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    // Node by default so the content and API suites stay fast; the few tests
    // that render components opt into jsdom with a docblock.
    environment: 'node',
    globals: false,
  },
})
