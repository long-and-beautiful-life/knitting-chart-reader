// Тестовые данные хранилища: одно изделие, две схемы на калибровке motif5.
import type { Calibration, Chart, Project, ReadyChart, Settings } from '../model/types.ts'
import { FORMAT_VERSION } from './library.ts'

export const MOTIF5: Calibration = {
  image: { width: 1122, height: 2648 },
  grid: { left: 9, right: 1089, top: 27, bottom: 2595 },
  firstRow: 1,
  lastRow: 213,
  step: 2,
}

export const SWEATER: Project = { id: 'p-sweater', name: 'Свитер с косами' }

export const BACK: ReadyChart = {
  id: 'c-back',
  name: 'Спинка',
  projectId: SWEATER.id,
  accent: 'tomato',
  texture: 'cable',
  imageId: 'img-back',
  calibration: MOTIF5,
  active: 137,
  savedAt: '2026-12-23T10:00:00.000Z',
}

export const SLEEVE: ReadyChart = { ...BACK, id: 'c-sleeve', name: 'Рукав', accent: 'blue', imageId: 'img-sleeve', active: 'done' }

export const SETTINGS: Settings = { highlight: 'ruler', columnSide: 'left', boardView: 'flat', lastChartId: BACK.id }

/** Сохранённые данные в том виде, как они лежат на устройстве; поля можно подменить. */
export function stored(over: Record<string, unknown> = {}): Record<string, unknown> {
  return { version: FORMAT_VERSION, projects: [SWEATER], charts: [BACK, SLEEVE], settings: SETTINGS, ...over }
}

/** Только что загруженная, ещё не размеченная схема. */
export const FRONT: Chart = { ...BACK, id: 'c-front', name: 'Перед', accent: 'pine', imageId: 'img-front', calibration: null, active: 0 }
