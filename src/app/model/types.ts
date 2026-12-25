// Изделие, схема и настройки — то, что приложение хранит на устройстве.

/** Схема довязана: после последнего ряда. */
export const DONE = 'done'
/** Активная строка схемы или «готово». */
export type Active = number | typeof DONE

/** Акцентный цвет схемы — палитра «Бабушкин сундук»: кирпич, ржавчина, корица, олива, мох, хвоя, морская волна,
 *  деним, индиго, слива, малина, пыльная роза. Краски — в style/palette.ts. */
export const ACCENT_IDS = ['brick', 'rust', 'cinnamon', 'olive', 'moss', 'pine', 'teal', 'denim', 'indigo', 'plum', 'raspberry', 'rose'] as const
export type AccentId = (typeof ACCENT_IDS)[number]

/** Привязка рядов к картинке схемы. Напечатанные номера — снизу вверх, через step (режим пар: 1, 3, 5…). */
export type Calibration = {
  /** Размер исходной картинки, px. */
  image: { width: number; height: number }
  /** Края сетки на картинке, px: от нижней границы первого ряда до верхней границы последнего. */
  grid: { left: number; right: number; top: number; bottom: number }
  /** Номер нижней строки схемы. */
  firstRow: number
  /** Номер верхней строки схемы; lastRow − firstRow делится на step. */
  lastRow: number
  /** Шаг напечатанных номеров, ≥ 1: 2 — на схеме только лицевые ряды, изнаночный идёт в паре. */
  step: number
}

/** Фактура образца на доске: гладь, платочная, резинка 2×2, жемчужный узор, жгут, двойная коса, коса из трёх прядей, ромбы, цепочка, колос. */
export const TEXTURES = ['stockinette', 'garter', 'rib', 'rice', 'cable', 'doubleCable', 'braid', 'diamonds', 'chain', 'wheat'] as const
export type Texture = (typeof TEXTURES)[number]

export type ProjectId = string
export type ChartId = string

/** Изделие: свитер, подушка… Объединяет схемы. */
export type Project = {
  id: ProjectId
  name: string
}

/** Схема — картинка с калибровкой и своим прогрессом. Только что загруженная ещё не размечена: calibration — null. */
export type Chart = {
  id: ChartId
  /** Короткое название внутри изделия: «Спинка», «Рукав». */
  name: string
  projectId: ProjectId
  accent: AccentId
  texture: Texture
  /** Ключ картинки в хранилище на устройстве. */
  imageId: string
  calibration: Calibration | null
  /** Активная строка или «готово». Истории и отмены нет — только она. У неразмеченной — 0. */
  active: Active
  /** Когда активная строка менялась в последний раз, ISO-строка. */
  savedAt: string
}

/** Размеченная схема: её можно вязать. */
export type ReadyChart = Chart & { calibration: Calibration }

export function isReady(chart: Chart): chart is ReadyChart {
  return chart.calibration !== null
}

/** Подсветка ряда: соседние строки гаснут / провязанное приглушено / только мазок. */
export const HIGHLIGHTS = ['focus', 'progress', 'ruler'] as const
export type Highlight = (typeof HIGHLIGHTS)[number]

/** Сторона колонки с номером и клубком в альбомной ориентации. */
export const COLUMN_SIDES = ['right', 'left'] as const
export type ColumnSide = (typeof COLUMN_SIDES)[number]

/** Вид доски «Мои схемы». */
export const BOARD_VIEWS = ['byProject', 'flat'] as const
export type BoardView = (typeof BOARD_VIEWS)[number]

export type Settings = {
  highlight: Highlight
  columnSide: ColumnSide
  boardView: BoardView
  /** Последняя открытая схема: с неё начинается запуск. */
  lastChartId: ChartId | null
}

export const DEFAULT_SETTINGS: Settings = {
  highlight: 'focus',
  columnSide: 'right',
  boardView: 'byProject',
  lastChartId: null,
}
