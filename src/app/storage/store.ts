// Библиотека в памяти + сохранение на устройство при каждом изменении.
import { back, forward, normalizeRow } from '../model/rows.ts'
import type { Active, BoardView, Calibration, ColumnSide, Highlight, Settings } from '../model/types.ts'
import { FORMAT_VERSION, type Library, parseLibrary } from './library.ts'

/** Нужная часть localStorage; в тестах — подмена в памяти. */
export type KeyValue = Pick<Storage, 'getItem' | 'setItem'>

export const STORAGE_KEY = 'rowline'
/** Исходники данных, из которых при чтении пришлось что-то отбросить, — чтобы их можно было восстановить.
 *  Ключ: префикс + время чтения; каждая копия своя, старые не затираются. */
export const BACKUP_PREFIX = 'rowline-damaged:'

/** saveError — последнее изменение не удалось записать на устройство (в памяти оно есть).
 *  savedAt — когда данные последний раз успешно легли на устройство (ISO); до первой записи — самая свежая схема. */
export type Snapshot = { library: Library; saveError: boolean; savedAt: string | null }

export function createLibraryStore(storage: KeyValue, now: () => Date = () => new Date()) {
  const loaded = load(storage, now)
  let snapshot: Snapshot = { library: loaded, saveError: false, savedAt: newestSave(loaded) }
  const listeners = new Set<() => void>()

  function commit(library: Library) {
    let { savedAt } = snapshot
    let saveError = false
    try {
      storage.setItem(STORAGE_KEY, JSON.stringify({ version: FORMAT_VERSION, ...library }))
      savedAt = now().toISOString()
    } catch {
      saveError = true
    }
    snapshot = { library, saveError, savedAt }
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

  /** Смена одной настройки; тот же выбор ничего не пишет. */
  function setting<K extends 'highlight' | 'columnSide' | 'boardView'>(key: K, value: Settings[K]) {
    const { library } = snapshot
    if (library.settings[key] === value) return
    commit({ ...library, settings: { ...library.settings, [key]: value } })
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
    /** «Перейти к ряду»: изнаночный — к своей лицевой паре; работает и из «готово». */
    jump(n: number) {
      if (Number.isFinite(n)) move((cal) => normalizeRow(cal, n))
    },
    setHighlight: (h: Highlight) => setting('highlight', h),
    setColumnSide: (s: ColumnSide) => setting('columnSide', s),
    setBoardView: (v: BoardView) => setting('boardView', v),
  }
}

export type LibraryStore = ReturnType<typeof createLibraryStore>

/** Время самой свежей записи среди схем — до первой записи в этом запуске. */
function newestSave(library: Library): string | null {
  let newest: string | null = null
  for (const { savedAt } of library.charts) if (newest === null || Date.parse(savedAt) > Date.parse(newest)) newest = savedAt
  return newest
}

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
