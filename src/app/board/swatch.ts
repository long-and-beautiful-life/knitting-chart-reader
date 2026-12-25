// Раскладка образца на доске: размер и наклон постоянны для схемы, вязаная часть — по прогрессу.
import { progress } from '../model/rows.ts'
import { type Chart, DONE } from '../model/types.ts'

/** Три размера образца, px: разнобой, как на настоящей доске. Пропорции — как у рисунка фактуры (216 × 252). */
const SIZES: [number, number][] = [
  [216, 252],
  [180, 210],
  [150, 175],
]
const MAX_TILT = 2.5

/** FNV-1a: одно и то же id — одно и то же число на любом устройстве. */
function hash(s: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193)
  return h >>> 0
}

/** Зерно случайности рисунка фактуры: у каждой схемы свой лёгкий разнобой петель и края, один и тот же везде. */
export function knitSeed(chartId: string): number {
  return hash(chartId + '#knit')
}

export type SwatchLayout = {
  w: number
  h: number
  /** Наклон, градусы, −2,5…2,5. */
  tilt: number
  /** Высота вязаной части снизу, px. */
  knitH: number
  done: boolean
  /** Спица с петлями на верхнем краю вязаного — пока не готово. */
  needle: boolean
  /** Нить к клубку в углу — у текущей неготовой схемы. */
  thread: boolean
}

export function swatchLayout(chart: Chart, current: boolean): SwatchLayout {
  const [w, h] = SIZES[hash(chart.id + '#size') % SIZES.length]
  const tilt = ((hash(chart.id) % 1001) / 1000) * 2 * MAX_TILT - MAX_TILT
  const done = chart.active === DONE
  // Неразмеченная — только набор на спице: вязать её ещё нельзя. Пустая рамка — всегда наименьшая,
  // чтобы не спорить с образцами, где уже есть вязаное.
  if (chart.calibration === null) {
    const [sw, sh] = SIZES[SIZES.length - 1]
    return { w: sw, h: sh, tilt, knitH: 0, done: false, needle: true, thread: false }
  }
  const knitH = done ? h : h * progress(chart.calibration, chart.active)
  return { w, h, tilt, knitH, done, needle: !done, thread: current && !done }
}
