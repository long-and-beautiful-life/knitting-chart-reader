/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import { pwaOptions } from './src/app/install/pwaOptions.ts'

// `npm run prototype` (режим prototype): та же index.html, но с точкой входа и заголовком прототипа.
const prototypeEntry: Plugin = {
  name: 'prototype-entry',
  transformIndexHtml: (html) =>
    html
      .replace('/src/app/main.tsx', '/src/prototype/main.tsx')
      .replace('<title>Rowline</title>', '<title>Линейка для схем · прототип</title>'),
}

export default defineConfig(({ mode }) => ({
  // Установка и офлайн — только у приложения, не у прототипа.
  plugins: [react(), mode === 'prototype' ? prototypeEntry : VitePWA(pwaOptions)],
  server: { host: true },
  // css: base.css?raw в palette.test.ts — без этого Vitest отдаёт CSS пустым.
  test: { include: ['src/**/*.test.{ts,tsx}'], css: true },
}))
