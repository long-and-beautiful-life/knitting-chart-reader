// PROTOTYPE — throwaway. Калибровка тестовой схемы «Мотив № 5» и геометрия строк.
// Сетка измерена по исходнику 1122×2648: горизонтальные линии y=27…2595 (шаг 24),
// вертикальные x=9…1089 (45 столбцов по 24).

export const CHART = {
  src: '/charts/motif5.png',
  width: 1122,
  height: 2648,
  grid: { left: 9, right: 1089, top: 27, bottom: 2595 },
  firstPrinted: 1,
  lastPrinted: 213,
  step: 2,
} as const

export const ROW_COUNT = (CHART.lastPrinted - CHART.firstPrinted) / CHART.step + 1 // 107
export const ROW_H = (CHART.grid.bottom - CHART.grid.top) / ROW_COUNT // 24
export const GRID_W = CHART.grid.right - CHART.grid.left

/** Верхняя граница нарисованной строки (нумерация снизу вверх). */
export function rowTop(row: number): number {
  const index = (row - CHART.firstPrinted) / CHART.step
  return CHART.grid.bottom - (index + 1) * ROW_H
}

/** Режим пар: активной бывает только нарисованная (нечётная) строка. */
export function normalizeRow(n: number): number {
  const clamped = Math.min(CHART.lastPrinted, Math.max(CHART.firstPrinted, Math.round(n)))
  const offset = (clamped - CHART.firstPrinted) % CHART.step
  return clamped - offset
}

export const DONE = 'done' as const
export type Active = number | typeof DONE

export function forward(a: Active): Active {
  if (a === DONE) return DONE
  return a >= CHART.lastPrinted ? DONE : a + CHART.step
}

export function back(a: Active): Active {
  if (a === DONE) return CHART.lastPrinted
  return Math.max(CHART.firstPrinted, a - CHART.step)
}

/** Провязанные пары: текущая пара не в счёт; «готово» — все пары. */
export function pairsDone(a: Active): number {
  return a === DONE ? ROW_COUNT : (a - CHART.firstPrinted) / CHART.step
}

/** Доля провязанного, 0…1. */
export function progress(a: Active): number {
  return pairsDone(a) / ROW_COUNT
}
