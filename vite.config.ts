/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath, URL } from 'node:url'
import { readFileSync } from 'node:fs'

const version = readFileSync(new URL('./VERSION', import.meta.url), 'utf8').trim()

export default defineConfig({
  // Relative asset paths: the native shells load the build from their own
  // bundle, not from a site root.
  base: './',
  // Surfaced in Settings so a bug report can name the build it came from.
  define: { __APP_VERSION__: JSON.stringify(version) },
  plugins: [
    react(),
    tailwindcss(),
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
