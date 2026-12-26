import { describe, expect, it } from 'vitest'
import { PAPER } from '../style/palette.ts'
import { pwaOptions } from './pwaOptions.ts'

describe('pwaOptions', () => {
  const manifest = pwaOptions.manifest as Exclude<typeof pwaOptions.manifest, false | undefined>

  it('устанавливается как отдельное приложение, по-русски, на бумажном фоне', () => {
    expect(manifest).toMatchObject({ name: 'Rowline', lang: 'ru', display: 'standalone', background_color: PAPER, theme_color: PAPER })
  })

  it('адреса не привязаны к корню сайта — на GitHub Pages приложение живёт в подпапке', () => {
    for (const key of ['id', 'start_url', 'scope']) expect(manifest).not.toHaveProperty(key)
    for (const icon of manifest.icons ?? []) expect(icon.src).not.toMatch(/^\//)
    expect(pwaOptions.workbox?.navigateFallback).not.toMatch(/^\//)
  })

  it('иконки 192 и 512 и отдельная maskable для Android', () => {
    const icons = manifest.icons ?? []
    expect(icons.map((i) => i.sizes)).toEqual(expect.arrayContaining(['192x192', '512x512']))
    expect(icons.some((i) => i.purpose === 'maskable')).toBe(true)
  })

  it('кэшируются файлы приложения всех собираемых типов, навигация без сети — index.html', () => {
    const globs = pwaOptions.workbox?.globPatterns?.join() ?? ''
    for (const ext of ['js', 'css', 'html', 'svg', 'png']) expect(globs).toContain(ext)
    expect(pwaOptions.workbox?.navigateFallback).toBe('index.html')
  })

  it('ничего не берётся из сети по ходу работы — данные вязальщицы не кэшируются', () => {
    expect(pwaOptions.workbox?.runtimeCaching).toBeUndefined()
  })
})
