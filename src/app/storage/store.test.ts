import { describe, expect, it } from 'vitest'
import { BACK, SLEEVE, stored } from './fixtures.ts'
import { BACKUP_PREFIX, createLibraryStore, type KeyValue, STORAGE_KEY } from './store.ts'

/** localStorage в памяти; «перезагрузка» — новое хранилище поверх того же объекта. */
function memory(initial: Record<string, string> = {}): KeyValue & { data: Map<string, string> } {
  const data = new Map(Object.entries(initial))
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
  }
}

const NOW = () => new Date('2026-12-24T09:30:00.000Z')

/** Резервные копии повреждённых данных, от старых к новым. */
function backups(disk: { data: Map<string, string> }): string[] {
  return [...disk.data.keys()].filter((k) => k.startsWith(BACKUP_PREFIX)).sort().map((k) => disk.data.get(k)!)
}

describe('library store', () => {
  it('reopens the same chart on the same row after a reload', () => {
    const disk = memory({ [STORAGE_KEY]: JSON.stringify(stored()) })
    createLibraryStore(disk, NOW).forward()

    const reloaded = createLibraryStore(disk, NOW).getSnapshot()
    expect(reloaded.library.settings.lastChartId).toBe(BACK.id)
    expect(reloaded.library.charts.find((c) => c.id === BACK.id)).toMatchObject({ active: 139, savedAt: '2026-12-24T09:30:00.000Z' })
  })

  it('reports a failed save and clears it after the next successful one', () => {
    const disk = memory({ [STORAGE_KEY]: JSON.stringify(stored()) })
    const store = createLibraryStore(disk, NOW)
    const setItem = disk.setItem
    disk.setItem = () => {
      throw new DOMException('Quota exceeded', 'QuotaExceededError')
    }
    store.forward()
    expect(store.getSnapshot().saveError).toBe(true)
    // В памяти шаг всё равно сделан: вязать можно дальше.
    expect(store.getSnapshot().library.charts.find((c) => c.id === BACK.id)?.active).toBe(139)

    disk.setItem = setItem
    store.forward()
    expect(store.getSnapshot().saveError).toBe(false)
    expect(createLibraryStore(disk, NOW).getSnapshot().library.charts.find((c) => c.id === BACK.id)?.active).toBe(141)
  })

  it('keeps damaged data as a backup instead of overwriting it', () => {
    const raw = JSON.stringify(stored({ charts: [{ ...BACK, accent: '#ff00ff' }, SLEEVE] }))
    const disk = memory({ [STORAGE_KEY]: raw })
    const store = createLibraryStore(disk, NOW)
    expect(store.getSnapshot().library.charts).toEqual([SLEEVE])
    expect(backups(disk)).toEqual([raw])
  })

  it('keeps every damaged original, not just the latest', () => {
    const first = '{broken'
    const disk = memory({ [STORAGE_KEY]: first })
    createLibraryStore(disk, NOW).forward()
    const second = JSON.stringify(stored({ version: 2 }))
    disk.setItem(STORAGE_KEY, second)
    createLibraryStore(disk, () => new Date('2026-12-25T08:00:00.000Z'))
    expect(backups(disk)).toEqual([first, second])
  })

  it('makes no backup when the data is intact', () => {
    const disk = memory({ [STORAGE_KEY]: JSON.stringify(stored()) })
    createLibraryStore(disk, NOW).forward()
    expect(backups(disk)).toEqual([])
  })

  it('saves nothing when a step changes nothing', () => {
    const atFirstRow = JSON.stringify(stored({ charts: [{ ...BACK, active: 1 }] }))
    const disk = memory({ [STORAGE_KEY]: atFirstRow })
    const store = createLibraryStore(disk, NOW)
    store.back()
    expect(disk.data.get(STORAGE_KEY)).toBe(atFirstRow)
    expect(store.getSnapshot().library.charts[0].savedAt).toBe(BACK.savedAt)
  })

  it('starts empty when the device storage cannot be read', () => {
    const disk = memory()
    disk.getItem = () => {
      throw new DOMException('Denied', 'SecurityError')
    }
    expect(createLibraryStore(disk, NOW).getSnapshot().library.charts).toEqual([])
  })

  it('remembers the chart opened last', () => {
    const disk = memory({ [STORAGE_KEY]: JSON.stringify(stored()) })
    createLibraryStore(disk, NOW).open(SLEEVE.id)
    expect(createLibraryStore(disk, NOW).getSnapshot().library.settings.lastChartId).toBe(SLEEVE.id)
  })

  it('ignores opening a chart that does not exist', () => {
    const store = createLibraryStore(memory({ [STORAGE_KEY]: JSON.stringify(stored()) }), NOW)
    store.open('c-gone')
    expect(store.getSnapshot().library.settings.lastChartId).toBe(BACK.id)
  })
})
