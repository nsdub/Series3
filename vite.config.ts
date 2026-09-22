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
      registerType: 'autoUpdate',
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
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        // Without these an installed app keeps serving the build it was
        // installed with: the new worker sits waiting behind the old one and
        // never takes over. Claiming clients immediately and dropping stale
        // precaches means a push reaches the home-screen app on next open.
        skipWaiting: true,
        clientsClaim: true,
        cleanupOutdatedCaches: true,
        // Fonts come from Google's CDN, so they are cached explicitly —
        // otherwise the app loses its typography the moment it goes offline,
        // which is exactly when it is most likely to be used.
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\//,
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'google-fonts-stylesheets' },
          },
          {
            urlPattern: /^https:\/\/fonts\.gstatic\.com\//,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-webfonts',
              expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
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
