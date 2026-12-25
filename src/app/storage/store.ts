// Библиотека в памяти + сохранение на устройство при каждом изменении.
import { back, forward, normalizeRow } from '../model/rows.ts'
import { pickLook } from '../model/look.ts'
import { type Active, type BoardView, type Calibration, type Chart, type ChartId, type ColumnSide, DONE, type Highlight, type ProjectId, type Settings } from '../model/types.ts'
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

/** Новая схема: имя, изделие — существующее (id) или новое (имя), ключ уже сохранённой картинки. */
export type NewChart = { name: string; project: { id: ProjectId } | { name: string }; imageId: string }

export function createLibraryStore(storage: KeyValue, now: () => Date = () => new Date(), newId: () => string = randomId) {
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

  /** Изменение, которое без записи на устройство бессмысленно (добавить, перенести, удалить): не записалось — откат.
   *  Иначе после перезагрузки схема «вернулась» бы, а её картинку мы бы уже стёрли. */
  function commitOrRollback(library: Library): boolean {
    const before = snapshot
    commit(library)
    if (!snapshot.saveError) return true
    snapshot = before
    listeners.forEach((l) => l())
    return false
  }

  /** Изделия без схем не живут: опустевшее исчезает; текущая — только существующая. */
  function tidy(library: Library): Library {
    const used = new Set(library.charts.map((c) => c.projectId))
    const { lastChartId } = library.settings
    return {
      ...library,
      projects: library.projects.filter((p) => used.has(p.id)),
      settings: lastChartId && !library.charts.some((c) => c.id === lastChartId) ? { ...library.settings, lastChartId: null } : library.settings,
    }
  }

  /** Удаление схем; ключи их картинок — тому, кто сотрёт их из IndexedDB. null — не записалось, ничего не удалено. */
  function removeCharts(gone: (c: Chart) => boolean, dropProject?: ProjectId): string[] | null {
    const { library } = snapshot
    const removed = library.charts.filter(gone)
    if (removed.length === 0 && !library.projects.some((p) => p.id === dropProject)) return []
    const next = tidy({ ...library, charts: library.charts.filter((c) => !gone(c)), projects: library.projects.filter((p) => p.id !== dropProject) })
    // Картинку, которой пользуется оставшаяся схема, не трогаем.
    const kept = new Set(next.charts.map((c) => c.imageId))
    return commitOrRollback(next) ? [...new Set(removed.map((c) => c.imageId))].filter((id) => !kept.has(id)) : null
  }

  /** Сдвиг активной строки текущей схемы. */
  function move(step: (cal: Calibration, a: Active) => Active) {
    const { library } = snapshot
    const chart = library.charts.find((c) => c.id === library.settings.lastChartId)
    if (!chart?.calibration) return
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
      // Неразмеченную вязать нельзя — она не становится текущей.
      if (!library.charts.some((c) => c.id === id && c.calibration !== null)) return
      commit({ ...library, settings: { ...library.settings, lastChartId: id } })
    },
    forward: () => move(forward),
    back: () => move(back),
    /** «Перейти к ряду»: изнаночный — к своей лицевой паре; работает и из «готово». */
    jump(n: number) {
      if (Number.isFinite(n)) move((cal) => normalizeRow(cal, n))
    },
    /** Загруженная схема, ещё не размеченная; текущей не становится.
     *  null — не записалась на устройство: тогда её нет и в памяти (иначе пропала бы после перезагрузки). */
    addChart({ name, project, imageId }: NewChart): ChartId | null {
      const { library } = snapshot
      const projects = 'id' in project ? library.projects : [...library.projects, { id: newId(), name: project.name }]
      const chart: Chart = {
        id: newId(),
        name,
        projectId: 'id' in project ? project.id : projects.at(-1)!.id,
        ...pickLook(library.charts),
        imageId,
        calibration: null,
        active: 0,
        savedAt: now().toISOString(),
      }
      return commitOrRollback({ ...library, projects, charts: [...library.charts, chart] }) ? chart.id : null
    },
    /** Разметка: новая схема начинается с первого ряда; переразметка оставляет ряд, подогнав его к новой сетке. */
    calibrate(id: ChartId, calibration: Calibration) {
      const { library } = snapshot
      const chart = library.charts.find((c) => c.id === id)
      if (!chart) return
      const active: Active =
        chart.calibration === null ? calibration.firstRow : chart.active === DONE ? DONE : normalizeRow(calibration, chart.active)
      const done = { ...chart, calibration, active, savedAt: now().toISOString() }
      commit({ ...library, charts: library.charts.map((c) => (c === chart ? done : c)) })
    },
    /** Новое имя и изделие (то же, другое или новое). false — не записалось. */
    editChart(id: ChartId, { name, project }: Omit<NewChart, 'imageId'>): boolean {
      const { library } = snapshot
      if (!library.charts.some((c) => c.id === id)) return false
      if ('id' in project && !library.projects.some((p) => p.id === project.id)) return false
      const projects = 'id' in project ? library.projects : [...library.projects, { id: newId(), name: project.name }]
      const projectId = 'id' in project ? project.id : projects.at(-1)!.id
      const charts = library.charts.map((c) => (c.id === id ? { ...c, name, projectId } : c))
      return commitOrRollback(tidy({ ...library, projects, charts }))
    },
    deleteChart: (id: ChartId) => removeCharts((c) => c.id === id),
    renameProject(id: ProjectId, name: string): boolean {
      const { library } = snapshot
      if (!library.projects.some((p) => p.id === id)) return false
      return commitOrRollback({ ...library, projects: library.projects.map((p) => (p.id === id ? { ...p, name } : p)) })
    },
    /** Изделие вместе со всеми схемами. */
    deleteProject: (id: ProjectId) => removeCharts((c) => c.projectId === id, id),
    /** Восстановление из копии: всё прежнее заменяется. false — не записалось, осталось как было. */
    replaceAll: (library: Library) => commitOrRollback(tidy(library)),
    setHighlight: (h: Highlight) => setting('highlight', h),
    setColumnSide: (s: ColumnSide) => setting('columnSide', s),
    setBoardView: (v: BoardView) => setting('boardView', v),
  }
}

export type LibraryStore = ReturnType<typeof createLibraryStore>

/** randomUUID есть только в защищённом контексте (https, localhost); по http с iPad в локальной сети — запасной вариант. */
export function randomId(): string {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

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
