// Изделия, схемы и настройки на устройстве: формат хранения и полная проверка при чтении.
import { normalizeRow } from '../model/rows.ts'
import {
  ACCENT_IDS,
  type AccentId,
  BOARD_VIEWS,
  type Calibration,
  type Chart,
  COLUMN_SIDES,
  DEFAULT_SETTINGS,
  DONE,
  HIGHLIGHTS,
  type Project,
  type Settings,
  type Texture,
  TEXTURES,
} from '../model/types.ts'

/** Всё, что приложение помнит, кроме картинок. */
export type Library = { projects: Project[]; charts: Chart[]; settings: Settings }

/** Версия формата хранения; меняется при несовместимых изменениях. */
export const FORMAT_VERSION = 1

const EMPTY: Library = { projects: [], charts: [], settings: DEFAULT_SETTINGS }

/** damaged — часть сохранённого пришлось отбросить. */
export type Parsed = { library: Library; damaged: boolean }

/** Сохранённые данные → библиотека. Никогда не бросает: что не прошло проверку, отбрасывается. */
export function parseLibrary(raw: string | null): Parsed {
  if (raw === null) return { library: EMPTY, damaged: false }
  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch {
    return { library: EMPTY, damaged: true }
  }
  if (!isRecord(data) || data.version !== FORMAT_VERSION) return { library: EMPTY, damaged: true }

  const projects = keep(data.projects, isProject)
  const projectIds = new Set(projects.items.map((p) => p.id))
  const charts = keep(renameLooks(data.charts), (c): c is Chart => isChart(c) && projectIds.has(c.projectId))
  // Запуск открывает последнюю схему — только размеченную.
  const settings = readSettings(data.settings, new Set(charts.items.filter((c) => c.calibration !== null).map((c) => c.id)))
  return {
    library: { projects: projects.items, charts: charts.items, settings: settings.value },
    damaged: projects.dropped || charts.dropped || settings.dropped,
  }
}

/** Цвета прежней палитры, которых больше нет, — их ближайшие в «Бабушкином сундуке» (ROW-28).
 *  Остальные прежние имена (rust, pine, teal, plum, rose) остались. Версию формата это не меняет. */
const OLD_ACCENTS: Record<string, AccentId> = { tomato: 'brick', blue: 'denim', charcoal: 'cinnamon' }

/** Фактуры прежнего набора, которых больше нет, — их ближайшие в наборе владелицы (ROW-28). */
const OLD_TEXTURES: Record<string, Texture> = { aran: 'diamonds', honeycomb: 'chain' }

/** Схемы, сохранённые до смены палитры и фактур, получают новые имена; запись обновится при первом сохранении. */
function renameLooks(charts: unknown): unknown {
  if (!Array.isArray(charts)) return charts
  return charts.map((c) => {
    if (!isRecord(c)) return c
    const accent = typeof c.accent === 'string' && Object.hasOwn(OLD_ACCENTS, c.accent) ? OLD_ACCENTS[c.accent] : c.accent
    const texture = typeof c.texture === 'string' && Object.hasOwn(OLD_TEXTURES, c.texture) ? OLD_TEXTURES[c.texture] : c.texture
    return accent === c.accent && texture === c.texture ? c : { ...c, accent, texture }
  })
}

/** Настройки по полям: неверное поле — значение по умолчанию; последняя схема — только существующая. */
function readSettings(x: unknown, chartIds: Set<string>): { value: Settings; dropped: boolean } {
  if (!isRecord(x)) return { value: DEFAULT_SETTINGS, dropped: true }
  const value: Settings = {
    highlight: oneOf(HIGHLIGHTS, x.highlight) ? x.highlight : DEFAULT_SETTINGS.highlight,
    columnSide: oneOf(COLUMN_SIDES, x.columnSide) ? x.columnSide : DEFAULT_SETTINGS.columnSide,
    boardView: oneOf(BOARD_VIEWS, x.boardView) ? x.boardView : DEFAULT_SETTINGS.boardView,
    lastChartId: typeof x.lastChartId === 'string' && chartIds.has(x.lastChartId) ? x.lastChartId : null,
  }
  const dropped = (Object.keys(value) as (keyof Settings)[]).some((k) => value[k] !== x[k])
  return { value, dropped }
}

/** Годные элементы списка; из повторов id — первый. dropped — что-то отброшено или это вовсе не список. */
function keep<T extends { id: string }>(x: unknown, ok: (item: unknown) => item is T): { items: T[]; dropped: boolean } {
  if (!Array.isArray(x)) return { items: [], dropped: true }
  const ids = new Set<string>()
  const items = x.filter((item): item is T => {
    if (!ok(item) || ids.has(item.id)) return false
    ids.add(item.id)
    return true
  })
  return { items, dropped: items.length !== x.length }
}

function isRecord(x: unknown): x is Record<string, unknown> {
  return typeof x === 'object' && x !== null && !Array.isArray(x)
}

function isText(x: unknown): x is string {
  return typeof x === 'string' && x.trim().length > 0
}

function oneOf<T>(values: readonly T[], x: unknown): x is T {
  return values.includes(x as T)
}

function isProject(x: unknown): x is Project {
  return isRecord(x) && isText(x.id) && isText(x.name)
}

function isChart(x: unknown): x is Chart {
  return (
    isRecord(x) &&
    isText(x.id) &&
    isText(x.name) &&
    isText(x.projectId) &&
    oneOf(ACCENT_IDS, x.accent) &&
    oneOf(TEXTURES, x.texture) &&
    isText(x.imageId) &&
    isText(x.savedAt) &&
    !Number.isNaN(Date.parse(x.savedAt)) &&
    // Неразмеченная — без прогресса; размеченная — активная строка в сетке или «готово».
    (x.calibration === null
      ? x.active === 0
      : isCalibration(x.calibration) &&
        (x.active === DONE || (Number.isInteger(x.active) && normalizeRow(x.calibration, x.active as number) === x.active)))
  )
}

/** Калибровка, по которой ряды ложатся в сетку: целый шаг, ряды кратны шагу, сетка внутри картинки,
 *  строка не тоньше пикселя (иначе абсурдные номера заставили бы перебирать миллиарды рядов). */
export function isCalibration(x: unknown): x is Calibration {
  if (!isRecord(x) || !isRecord(x.image) || !isRecord(x.grid)) return false
  const { image, grid, firstRow, lastRow, step } = x
  const numbers = [image.width, image.height, grid.left, grid.right, grid.top, grid.bottom, firstRow, lastRow, step]
  if (!numbers.every((n) => typeof n === 'number' && Number.isFinite(n))) return false
  const [width, height, left, right, top, bottom, first, last, s] = numbers as number[]
  return (
    Number.isSafeInteger(s) &&
    s >= 1 &&
    Number.isSafeInteger(first) &&
    Number.isSafeInteger(last) &&
    first <= last &&
    (last - first) % s === 0 &&
    (last - first) / s + 1 <= bottom - top &&
    0 <= left &&
    left < right &&
    right <= width &&
    0 <= top &&
    top < bottom &&
    bottom <= height
  )
}
