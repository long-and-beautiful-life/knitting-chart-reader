// Ряды схемы, посчитанные из её калибровки.
import { type Active, type Calibration, DONE } from './types.ts'

/** Число напечатанных строк — пар «лицевой + изнаночный». */
export function rowCount(cal: Calibration): number {
  return (cal.lastRow - cal.firstRow) / cal.step + 1
}

/** Ряд, который станет активным при переходе к номеру n: ближайший целый, в пределах схемы, ненапечатанный (изнаночный) — к своей паре снизу. */
export function normalizeRow(cal: Calibration, n: number): number {
  const clamped = Math.min(cal.lastRow, Math.max(cal.firstRow, Math.round(n)))
  return clamped - ((clamped - cal.firstRow) % cal.step)
}

/** «Дальше»: пара провязана — к следующей напечатанной строке, после последней — «готово». */
export function forward(cal: Calibration, a: Active): Active {
  if (a === DONE) return DONE
  const next = a + cal.step
  return next > cal.lastRow ? DONE : next
}

/** «Назад»: к предыдущей строке; с первой — никуда; из «готово» — к последней. */
export function back(cal: Calibration, a: Active): Active {
  if (a === DONE) return cal.lastRow
  return Math.max(cal.firstRow, a - cal.step)
}

/** Провязанные пары: всё ниже активной строки (текущая пара не в счёт); «готово» — все. */
export function pairsDone(cal: Calibration, a: Active): number {
  return a === DONE ? rowCount(cal) : (a - cal.firstRow) / cal.step
}

/** Доля провязанного, 0…1: овца, образец на доске. */
export function progress(cal: Calibration, a: Active): number {
  return pairsDone(cal, a) / rowCount(cal)
}

/** Где строка лежит на картинке, px: верхняя граница и высота. Нумерация снизу вверх. */
export function rowBox(cal: Calibration, row: number): { top: number; height: number } {
  const height = (cal.grid.bottom - cal.grid.top) / rowCount(cal)
  const index = (row - cal.firstRow) / cal.step
  return { top: cal.grid.bottom - (index + 1) * height, height }
}
