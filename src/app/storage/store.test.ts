import { describe, expect, it } from 'vitest'
import { BACK, FRONT, MOTIF5, SETTINGS, SLEEVE, stored, SWEATER } from './fixtures.ts'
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

  it('keeps highlight mode and column side after a reload', () => {
    const disk = memory({ [STORAGE_KEY]: JSON.stringify(stored()) })
    const store = createLibraryStore(disk, NOW)
    store.setHighlight('progress')
    store.setColumnSide('right')

    expect(createLibraryStore(disk, NOW).getSnapshot().library.settings).toMatchObject({ highlight: 'progress', columnSide: 'right' })
  })

  it('saves nothing when a setting is picked again', () => {
    const disk = memory({ [STORAGE_KEY]: JSON.stringify(stored()) })
    const store = createLibraryStore(disk, NOW)
    const before = store.getSnapshot()
    store.setHighlight(SETTINGS.highlight)
    store.setColumnSide(SETTINGS.columnSide)
    expect(store.getSnapshot()).toBe(before)
  })

  it('jumps to a row of the current chart and keeps it after a reload', () => {
    const disk = memory({ [STORAGE_KEY]: JSON.stringify(stored()) })
    createLibraryStore(disk, NOW).jump(151)

    const back = createLibraryStore(disk, NOW).getSnapshot().library.charts.find((c) => c.id === BACK.id)
    expect(back).toMatchObject({ active: 151, savedAt: '2026-12-24T09:30:00.000Z' })
  })

  it('jumps from a finished chart back into its rows, through the same pairing as the dialog', () => {
    const disk = memory({ [STORAGE_KEY]: JSON.stringify(stored({ settings: { ...SETTINGS, lastChartId: SLEEVE.id } })) })
    const store = createLibraryStore(disk, NOW)
    store.jump(152)
    expect(store.getSnapshot().library.charts.find((c) => c.id === SLEEVE.id)?.active).toBe(151)
  })

  it('tells when it last wrote to the device: the newest chart at start, then every successful save', () => {
    const later = { ...SLEEVE, savedAt: '2026-12-23T12:00:00.000Z' }
    const disk = memory({ [STORAGE_KEY]: JSON.stringify(stored({ charts: [BACK, later] })) })
    let now = new Date('2026-12-24T09:30:00.000Z')
    const store = createLibraryStore(disk, () => now)
    expect(store.getSnapshot().savedAt).toBe('2026-12-23T12:00:00.000Z')

    store.setHighlight('progress')
    expect(store.getSnapshot().savedAt).toBe('2026-12-24T09:30:00.000Z')

    now = new Date('2026-12-24T10:00:00.000Z')
    disk.setItem = () => {
      throw new DOMException('Quota exceeded', 'QuotaExceededError')
    }
    store.setColumnSide('right')
    expect(store.getSnapshot()).toMatchObject({ saveError: true, savedAt: '2026-12-24T09:30:00.000Z' })
  })

  it('ignores a jump to a number that is not a number', () => {
    const disk = memory({ [STORAGE_KEY]: JSON.stringify(stored()) })
    const store = createLibraryStore(disk, NOW)
    const before = store.getSnapshot()
    store.jump(NaN)
    expect(store.getSnapshot()).toBe(before)
  })

  it('has no save time on an empty library', () => {
    expect(createLibraryStore(memory(), NOW).getSnapshot().savedAt).toBeNull()
  })

  it('keeps the board view after a reload', () => {
    const disk = memory({ [STORAGE_KEY]: JSON.stringify(stored()) })
    createLibraryStore(disk, NOW).setBoardView('byProject')
    expect(createLibraryStore(disk, NOW).getSnapshot().library.settings.boardView).toBe('byProject')
  })
})

describe('adding a chart', () => {
  const ids = () => {
    let n = 0
    return () => `id-${++n}`
  }

  it('adds an uncalibrated chart to an existing project and keeps it after a reload', () => {
    const disk = memory({ [STORAGE_KEY]: JSON.stringify(stored()) })
    const id = createLibraryStore(disk, NOW, ids()).addChart({ name: 'Перед', project: { id: SWEATER.id }, imageId: 'img-new' })

    const { library } = createLibraryStore(disk, NOW).getSnapshot()
    expect(library.projects).toEqual([SWEATER])
    expect(library.charts.at(-1)).toMatchObject({
      id,
      name: 'Перед',
      projectId: SWEATER.id,
      imageId: 'img-new',
      calibration: null,
      active: 0,
      savedAt: '2026-12-24T09:30:00.000Z',
    })
  })

  it('creates a new project for the chart', () => {
    const store = createLibraryStore(memory({ [STORAGE_KEY]: JSON.stringify(stored()) }), NOW, ids())
    const id = store.addChart({ name: 'Наволочка', project: { name: 'Подушка' }, imageId: 'img-new' })
    const { projects, charts } = store.getSnapshot().library
    const pillow = projects.find((p) => p.name === 'Подушка')!
    expect(pillow.id).not.toBe(id)
    expect(charts.find((c) => c.id === id)?.projectId).toBe(pillow.id)
  })

  it('picks a colour and texture not used by the other charts', () => {
    const store = createLibraryStore(memory({ [STORAGE_KEY]: JSON.stringify(stored()) }), NOW, ids())
    for (let i = 0; i < 5; i++) store.addChart({ name: `Деталь ${i}`, project: { id: SWEATER.id }, imageId: `img-${i}` })
    const charts = store.getSnapshot().library.charts
    expect(new Set(charts.map((c) => c.accent)).size).toBe(charts.length)
    expect(new Set(charts.map((c) => c.texture)).size).toBe(charts.length - 1) // у BACK и SLEEVE одна фактура
  })

  it('does not make the new chart current', () => {
    const store = createLibraryStore(memory({ [STORAGE_KEY]: JSON.stringify(stored()) }), NOW, ids())
    store.addChart({ name: 'Перед', project: { id: SWEATER.id }, imageId: 'img-new' })
    expect(store.getSnapshot().library.settings.lastChartId).toBe(BACK.id)
  })

  it('rolls back and reports when the chart could not be written', () => {
    const disk = memory({ [STORAGE_KEY]: JSON.stringify(stored()) })
    const store = createLibraryStore(disk, NOW, ids())
    disk.setItem = () => {
      throw new DOMException('Quota exceeded', 'QuotaExceededError')
    }
    expect(store.addChart({ name: 'Перед', project: { name: 'Подушка' }, imageId: 'img-new' })).toBeNull()
    expect(store.getSnapshot()).toMatchObject({ saveError: false, library: { projects: [SWEATER], charts: [BACK, SLEEVE] } })
  })

  it('does not open an uncalibrated chart', () => {
    const store = createLibraryStore(memory({ [STORAGE_KEY]: JSON.stringify(stored({ charts: [BACK, SLEEVE, FRONT] })) }), NOW)
    store.open(FRONT.id)
    expect(store.getSnapshot().library.settings.lastChartId).toBe(BACK.id)
  })
})

describe('calibrating a chart', () => {
  it('a new chart starts on its first row, opens and survives a reload', () => {
    const disk = memory({ [STORAGE_KEY]: JSON.stringify(stored({ charts: [BACK, SLEEVE, FRONT] })) })
    const store = createLibraryStore(disk, NOW)
    store.calibrate(FRONT.id, MOTIF5)
    store.open(FRONT.id)

    const { library } = createLibraryStore(disk, NOW).getSnapshot()
    expect(library.charts.find((c) => c.id === FRONT.id)).toMatchObject({ calibration: MOTIF5, active: 1, savedAt: '2026-12-24T09:30:00.000Z' })
    expect(library.settings.lastChartId).toBe(FRONT.id)
  })

  it('recalibrating keeps the row, moved into the new grid', () => {
    const store = createLibraryStore(memory({ [STORAGE_KEY]: JSON.stringify(stored()) }), NOW)
    store.calibrate(BACK.id, { ...MOTIF5, lastRow: 101 })
    expect(store.getSnapshot().library.charts.find((c) => c.id === BACK.id)?.active).toBe(101)
    store.calibrate(SLEEVE.id, MOTIF5)
    expect(store.getSnapshot().library.charts.find((c) => c.id === SLEEVE.id)?.active).toBe('done')
  })

  it('ignores an unknown chart', () => {
    const store = createLibraryStore(memory({ [STORAGE_KEY]: JSON.stringify(stored()) }), NOW)
    const before = store.getSnapshot()
    store.calibrate('gone', MOTIF5)
    expect(store.getSnapshot()).toBe(before)
  })
})

describe('editing and deleting', () => {
  const PILLOW = { id: 'p-pillow', name: 'Подушка' }
  const FRONT_P = { ...FRONT, id: 'c-pfront', projectId: PILLOW.id, imageId: 'img-pfront' }
  const disk = () => memory({ [STORAGE_KEY]: JSON.stringify(stored({ projects: [SWEATER, PILLOW], charts: [BACK, SLEEVE, FRONT_P] })) })
  const ids = () => {
    let n = 0
    return () => `id-${++n}`
  }

  it('renames a chart and keeps it after a reload', () => {
    const d = disk()
    expect(createLibraryStore(d, NOW).editChart(BACK.id, { name: 'Спинка с косой', project: { id: SWEATER.id } })).toBe(true)
    const back = createLibraryStore(d, NOW).getSnapshot().library.charts.find((c) => c.id === BACK.id)
    expect(back).toMatchObject({ name: 'Спинка с косой', projectId: SWEATER.id, active: 137 })
  })

  it('moves the last chart of a project away — the empty project disappears', () => {
    const store = createLibraryStore(disk(), NOW)
    store.editChart(FRONT_P.id, { name: 'Перед', project: { id: SWEATER.id } })
    const { projects, charts } = store.getSnapshot().library
    expect(projects).toEqual([SWEATER])
    expect(charts.find((c) => c.id === FRONT_P.id)?.projectId).toBe(SWEATER.id)
  })

  it('moves a chart into a new project', () => {
    const store = createLibraryStore(disk(), NOW, ids())
    store.editChart(SLEEVE.id, { name: 'Рукав', project: { name: 'Кардиган' } })
    const { projects, charts } = store.getSnapshot().library
    const cardigan = projects.find((p) => p.name === 'Кардиган')!
    expect(charts.find((c) => c.id === SLEEVE.id)?.projectId).toBe(cardigan.id)
    expect(projects.map((p) => p.name)).toEqual(['Свитер с косами', 'Подушка', 'Кардиган'])
  })

  it('deletes a chart: gives back its image to remove, forgets it as current, drops an empty project', () => {
    const d = disk()
    const store = createLibraryStore(d, NOW)
    expect(store.deleteChart(BACK.id)).toEqual(['img-back'])
    expect(store.deleteChart(FRONT_P.id)).toEqual(['img-pfront'])
    const { library } = createLibraryStore(d, NOW).getSnapshot()
    expect(library.charts.map((c) => c.id)).toEqual([SLEEVE.id])
    expect(library.projects).toEqual([SWEATER])
    expect(library.settings.lastChartId).toBeNull()
  })

  it('renames a project', () => {
    const d = disk()
    expect(createLibraryStore(d, NOW).renameProject(PILLOW.id, 'Подушка «Домик»')).toBe(true)
    expect(createLibraryStore(d, NOW).getSnapshot().library.projects[1]).toEqual({ id: PILLOW.id, name: 'Подушка «Домик»' })
  })

  it('deletes a project with all its charts and their images', () => {
    const d = disk()
    expect(createLibraryStore(d, NOW).deleteProject(SWEATER.id)).toEqual(['img-back', 'img-sleeve'])
    const { library } = createLibraryStore(d, NOW).getSnapshot()
    expect(library.projects).toEqual([PILLOW])
    expect(library.charts.map((c) => c.id)).toEqual([FRONT_P.id])
    expect(library.settings.lastChartId).toBeNull()
  })

  it('a change that could not be written is rolled back; images are not given away', () => {
    const d = disk()
    const store = createLibraryStore(d, NOW)
    const before = store.getSnapshot().library
    d.setItem = () => {
      throw new DOMException('Quota exceeded', 'QuotaExceededError')
    }
    expect(store.deleteChart(BACK.id)).toBeNull()
    expect(store.deleteProject(SWEATER.id)).toBeNull()
    expect(store.editChart(BACK.id, { name: 'X', project: { id: SWEATER.id } })).toBe(false)
    expect(store.renameProject(SWEATER.id, 'X')).toBe(false)
    expect(store.getSnapshot().library).toEqual(before)
  })

  it('deleting a chart that is not current keeps the current one', () => {
    const store = createLibraryStore(disk(), NOW)
    store.deleteChart(SLEEVE.id)
    expect(store.getSnapshot().library.settings.lastChartId).toBe(BACK.id)
  })

  it('an image still used by a remaining chart is not given away', () => {
    const shared = { ...SLEEVE, imageId: BACK.imageId }
    const d = memory({ [STORAGE_KEY]: JSON.stringify(stored({ projects: [SWEATER, PILLOW], charts: [BACK, shared, FRONT_P] })) })
    expect(createLibraryStore(d, NOW).deleteChart(BACK.id)).toEqual([])
  })

  it('a chart cannot be moved into a project that does not exist', () => {
    const store = createLibraryStore(disk(), NOW)
    const before = store.getSnapshot()
    expect(store.editChart(BACK.id, { name: 'Спинка', project: { id: 'gone' } })).toBe(false)
    expect(store.getSnapshot()).toBe(before)
  })

  it('unknown ids change nothing', () => {
    const store = createLibraryStore(disk(), NOW)
    const before = store.getSnapshot()
    expect(store.deleteChart('gone')).toEqual([])
    expect(store.deleteProject('gone')).toEqual([])
    expect(store.getSnapshot()).toBe(before)
  })
})

describe('restoring from a backup', () => {
  it('replaces everything and keeps it after a reload', () => {
    const d = memory({ [STORAGE_KEY]: JSON.stringify(stored()) })
    const PILLOW = { id: 'p-pillow', name: 'Подушка' }
    const restored = { projects: [PILLOW], charts: [{ ...FRONT, projectId: PILLOW.id }], settings: { ...SETTINGS, lastChartId: null } }
    expect(createLibraryStore(d, NOW).replaceAll(restored)).toBe(true)
    expect(createLibraryStore(d, NOW).getSnapshot().library).toEqual(restored)
  })

  it('a restore that could not be written leaves everything as it was', () => {
    const d = memory({ [STORAGE_KEY]: JSON.stringify(stored()) })
    const store = createLibraryStore(d, NOW)
    const before = store.getSnapshot().library
    d.setItem = () => {
      throw new DOMException('Quota exceeded', 'QuotaExceededError')
    }
    expect(store.replaceAll({ projects: [], charts: [], settings: SETTINGS })).toBe(false)
    expect(store.getSnapshot().library).toEqual(before)
  })
})
