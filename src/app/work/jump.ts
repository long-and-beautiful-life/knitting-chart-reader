// «Перейти к ряду»: какой ряд откроется по введённому номеру и что сказать вязальщице.
import { normalizeRow } from '../model/rows.ts'
import type { Calibration } from '../model/types.ts'

/** row — ряд, который откроется; null — номер не годится (пусто, не число, вне схемы). */
export function jumpTarget(cal: Calibration, input: string): { row: number | null; hint: string } {
  const n = /^\d+$/.test(input.trim()) ? Number(input) : NaN
  if (!(n >= cal.firstRow && n <= cal.lastRow)) return { row: null, hint: `Номер от ${cal.firstRow} до ${cal.lastRow}` }
  const row = normalizeRow(cal, n)
  if (row !== n) return { row, hint: `${n}-й — изнаночный к ${row}-му, откроется ${row}-й` }
  if (row === cal.lastRow) return { row, hint: `Откроется ${row}-й — последний ряд` }
  return { row, hint: cal.step === 2 ? `Откроется ${row}-й (и ${row + 1}-й изнаночный)` : `Откроется ${row}-й` }
}
