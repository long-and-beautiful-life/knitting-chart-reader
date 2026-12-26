// Настройки vite-plugin-pwa: манифест для установки и service worker, который кэширует только файлы приложения.
// Данные вязальщицы (localStorage, IndexedDB) в кэш не попадают — их сеть не отдаёт, они и так на устройстве.
import type { VitePWAOptions } from 'vite-plugin-pwa'
import { PAPER } from '../style/palette.ts'

export const pwaOptions: Partial<VitePWAOptions> = {
  registerType: 'autoUpdate',
  injectRegister: 'script-defer',
  // Иконки и манифест и так попадают в кэш по globPatterns и от самого плагина — без повторов.
  includeManifestIcons: false,
  // start_url и scope плагин берёт из base Vite: на GitHub Pages приложение живёт в подпапке, а не в корне.
  manifest: {
    name: 'Rowline',
    short_name: 'Rowline',
    description: 'Линейка для вязальных схем: где я сейчас, ряд за рядом',
    lang: 'ru',
    display: 'standalone',
    orientation: 'any',
    background_color: PAPER,
    theme_color: PAPER,
    icons: [
      { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: 'icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  },
  workbox: {
    // Всё, что собирает Vite, плюс пример схемы и иконки; манифест плагин добавляет сам. Без сети приложение открывается целиком.
    globPatterns: ['**/*.{js,css,html,svg,png}'],
    navigateFallback: 'index.html',
    cleanupOutdatedCaches: true,
    // Новая версия берёт управление сразу, но страницу не перезагружает: вязальщицу посреди ряда не дёргаем,
    // новое приложение откроется при следующем запуске.
    skipWaiting: true,
    clientsClaim: true,
    // Пример схемы нужен только прототипу.
    globIgnores: ['charts/**'],
  },
}
