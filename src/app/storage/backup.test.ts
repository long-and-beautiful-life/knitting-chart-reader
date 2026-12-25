import { describe, expect, it } from 'vitest'
import { BACK, FRONT, SETTINGS, SLEEVE, SWEATER } from './fixtures.ts'
import { BACKUP_KIND, backupFileName, makeBackup, missingImages, readBackup, restoreBackup } from './backup.ts'
import type { Library } from './library.ts'

const LIBRARY: Library = { projects: [SWEATER], charts: [BACK, SLEEVE, FRONT], settings: SETTINGS }
const PNG = new Blob([new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 0, 255, 128])], { type: 'image/png' })
const JPEG = new Blob([new Uint8Array([255, 216, 255, 224, 1, 2, 3])], { type: 'image/jpeg' })
const IMAGES: Record<string, Blob> = { 'img-back': PNG, 'img-sleeve': JPEG, 'img-front': PNG }
const get = async (id: string) => IMAGES[id]
const NOW = () => new Date('2026-12-25T14:00:00.000Z')

const bytes = async (b: Blob) => [...new Uint8Array(await b.arrayBuffer())]

describe('резервная копия', () => {
  it('библиотека и картинки → файл → те же схемы на тех же рядах и те же картинки', async () => {
    const text = await makeBackup(LIBRARY, get, NOW)
    const r = readBackup(text)
    if (!r.ok) throw new Error(r.error)
    expect(r.library).toEqual(LIBRARY)
    expect([...r.images.keys()].sort()).toEqual(['img-back', 'img-front', 'img-sleeve'])
    expect(await bytes(r.images.get('img-sleeve')!)).toEqual(await bytes(JPEG))
    expect(r.images.get('img-sleeve')!.type).toBe('image/jpeg')
    expect(await bytes(r.images.get('img-back')!)).toEqual(await bytes(PNG))
  })

  it('файл помечен как копия Rowline, с версией и временем', async () => {
    const data = JSON.parse(await makeBackup(LIBRARY, get, NOW))
    expect(data).toMatchObject({ kind: BACKUP_KIND, backupVersion: 1, createdAt: '2026-12-25T14:00:00.000Z', library: { version: 1 } })
    expect(data.images['img-back']).toMatch(/^data:image\/png;base64,/)
  })

  it('картинки, которой нет на устройстве, нет и в файле; схема всё равно восстанавливается', async () => {
    const r = readBackup(await makeBackup(LIBRARY, async (id) => (id === 'img-front' ? undefined : IMAGES[id]), NOW))
    if (!r.ok) throw new Error(r.error)
    expect(r.library.charts).toHaveLength(3)
    expect(r.images.has('img-front')).toBe(false)
  })

  it('чужой или битый файл — понятная ошибка', async () => {
    const notOurs = 'Это не резервная копия Rowline'
    expect(readBackup('{oops')).toEqual({ ok: false, error: notOurs })
    expect(readBackup('[1,2]')).toEqual({ ok: false, error: notOurs })
    expect(readBackup(JSON.stringify({ version: 1, projects: [], charts: [] }))).toEqual({ ok: false, error: notOurs })

    const good = JSON.parse(await makeBackup(LIBRARY, get, NOW))
    expect(readBackup(JSON.stringify({ ...good, backupVersion: 2 }))).toEqual({ ok: false, error: 'Копия из более новой версии Rowline — обновите приложение' })

    const damaged = 'Файл копии повреждён'
    const brokenChart = { ...good, library: { ...good.library, charts: [{ ...BACK, active: 'вчера' }] } }
    expect(readBackup(JSON.stringify(brokenChart))).toEqual({ ok: false, error: damaged })
    expect(readBackup(JSON.stringify({ ...good, images: { 'img-back': 'data:text/html;base64,PGI+' } }))).toEqual({ ok: false, error: damaged })
    expect(readBackup(JSON.stringify({ ...good, images: { 'img-back': 'data:image/png;base64,@@@' } }))).toEqual({ ok: false, error: damaged })
    expect(readBackup(JSON.stringify({ ...good, images: null }))).toEqual({ ok: false, error: damaged })
  })

  it('картинки, не нужные ни одной схеме, не восстанавливаются', async () => {
    const good = JSON.parse(await makeBackup(LIBRARY, get, NOW))
    const r = readBackup(JSON.stringify({ ...good, images: { ...good.images, 'img-stray': good.images['img-back'] } }))
    if (!r.ok) throw new Error(r.error)
    expect(r.images.has('img-stray')).toBe(false)
  })

  it('имя файла — с датой', () => {
    expect(backupFileName(NOW())).toBe('rowline-2026-12-25.json')
  })
})

describe('восстановление', () => {
  it('считает схемы без картинки в файле', () => {
    expect(missingImages({ library: LIBRARY, images: new Map([['img-back', PNG]]) })).toBe(2)
  })

  /** Подменное хранилище картинок в памяти. */
  function fakeImages(initial: Record<string, Blob>) {
    const data = new Map(Object.entries(initial))
    return {
      data,
      put: async (id: string, b: Blob) => void data.set(id, b),
      images: { keys: async () => [...data.keys()], remove: async (id: string) => void data.delete(id) },
    }
  }
  const backup = { library: LIBRARY, images: new Map([['img-back', PNG], ['img-sleeve', JPEG]]) }

  it('кладёт картинки из файла, заменяет библиотеку и убирает картинки, которых в копии нет', async () => {
    const store = fakeImages({ 'img-old': PNG, 'img-front': JPEG })
    let saved: Library | null = null
    const ok = await restoreBackup(backup, { ...store, inUse: new Set(['img-old']), replace: (l) => ((saved = l), true) })
    expect(ok).toBe(true)
    expect(saved).toBe(LIBRARY)
    // img-front нужна схеме из копии (её картинки в файле не было) — остаётся; img-old — ничья.
    expect([...store.data.keys()].sort()).toEqual(['img-back', 'img-front', 'img-sleeve'])
  })

  it('библиотека не записалась — прежние картинки на месте, записанные из копии убраны', async () => {
    const store = fakeImages({ 'img-old': PNG, 'img-back': JPEG })
    expect(await restoreBackup(backup, { ...store, inUse: new Set(['img-old', 'img-back']), replace: () => false })).toBe(false)
    expect([...store.data.keys()].sort()).toEqual(['img-back', 'img-old'])
  })

  it('картинка не записалась — библиотека прежняя', async () => {
    const store = fakeImages({ 'img-old': PNG })
    let replaced = false
    // Первая картинка легла, на второй место кончилось.
    const put = async (id: string, b: Blob) => {
      if (store.data.size > 1) throw new DOMException('Quota exceeded', 'QuotaExceededError')
      store.data.set(id, b)
    }
    await expect(restoreBackup(backup, { ...store, put, inUse: new Set(['img-old']), replace: () => (replaced = true) })).rejects.toThrow()
    expect(replaced).toBe(false)
    expect([...store.data.keys()]).toEqual(['img-old'])
  })
})
