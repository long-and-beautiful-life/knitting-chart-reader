// Библиотека в памяти + сохранение на устройство при каждом изменении.
import { back, forward } from '../model/rows.ts'
import type { Active, Calibration } from '../model/types.ts'
import { FORMAT_VERSION, type Library, parseLibrary } from './library.ts'

/** Нужная часть localStorage; в тестах — подмена в памяти. */
export type KeyValue = Pick<Storage, 'getItem' | 'setItem'>

export const STORAGE_KEY = 'rowline'
/** Исходники данных, из которых при чтении пришлось что-то отбросить, — чтобы их можно было восстановить.
 *  Ключ: префикс + время чтения; каждая копия своя, старые не затираются. */
export const BACKUP_PREFIX = 'rowline-damaged:'

/** saveError — последнее изменение не удалось записать на устройство (в памяти оно есть). */
export type Snapshot = { library: Library; saveError: boolean }

export function createLibraryStore(storage: KeyValue, now: () => Date = () => new Date()) {
  let snapshot: Snapshot = { library: load(storage, now), saveError: false }
  const listeners = new Set<() => void>()

  function commit(library: Library) {
    let saveError = false
    try {
      storage.setItem(STORAGE_KEY, JSON.stringify({ version: FORMAT_VERSION, ...library }))
    } catch {
      saveError = true
    }
    snapshot = { library, saveError }
    listeners.forEach((l) => l())
  }

  /** Сдвиг активной строки текущей схемы. */
  function move(step: (cal: Calibration, a: Active) => Active) {
    const { library } = snapshot
    const chart = library.charts.find((c) => c.id === library.settings.lastChartId)
    if (!chart) return
    const active = step(chart.calibration, chart.active)
    if (active === chart.active) return
    const moved = { ...chart, active, savedAt: now().toISOString() }
    commit({ ...library, charts: library.charts.map((c) => (c === chart ? moved : c)) })
  }

  return {
    getSnapshot: () => snapshot,
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    /** Открыть схему: с неё начнётся следующий запуск. */
    open(id: string) {
      const { library } = snapshot
      if (!library.charts.some((c) => c.id === id)) return
      commit({ ...library, settings: { ...library.settings, lastChartId: id } })
    },
    forward: () => move(forward),
    back: () => move(back),
  }
}

export type LibraryStore = ReturnType<typeof createLibraryStore>

/** Читает библиотеку; повреждённый исходник откладывает в отдельную резервную копию. */
function load(storage: KeyValue, now: () => Date): Library {
  let raw: string | null
  try {
    raw = storage.getItem(STORAGE_KEY)
  } catch {
    return parseLibrary(null).library
  }
  const { library, damaged } = parseLibrary(raw)
  if (damaged && raw !== null) {
    try {
      storage.setItem(BACKUP_PREFIX + now().toISOString(), raw)
    } catch {
      // Резервная копия не записалась — работаем с тем, что прочли.
    }
  }
  return library
}
