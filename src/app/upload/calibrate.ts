// Разметка: из середин нижней и верхней строк и их номеров — сетка рядов на картинке.
import type { Calibration } from '../model/types.ts'
import { isCalibration } from '../storage/library.ts'

/** Отметка: середина строки на картинке (px от верха) и её напечатанный номер. */
export type Mark = { y: number; row: number }
export type CalibrationResult = { ok: true; cal: Calibration } | { ok: false; error: string }

export function calibrationFrom(image: { width: number; height: number }, bottom: Mark, top: Mark, step: number): CalibrationResult {
  if (![bottom.row, top.row].every((n) => Number.isSafeInteger(n) && n >= 0)) return { ok: false, error: 'Номера строк — целые числа' }
  if (top.row <= bottom.row) return { ok: false, error: 'Номер верхней строки должен быть больше нижней' }
  if ((top.row - bottom.row) % step !== 0) return { ok: false, error: 'При номерах через один оба номера одной чётности: 1 и 213, 2 и 120' }
  if (top.y >= bottom.y) return { ok: false, error: 'Верхняя строка на картинке оказалась ниже нижней' }
  // Между серединами крайних строк — (строк − 1) высот строки; края сетки — ещё по полстроки наружу.
  const lines = (top.row - bottom.row) / step + 1
  const height = (bottom.y - top.y) / (lines - 1)
  const cal: Calibration = {
    image: { width: image.width, height: image.height },
    grid: { left: 0, right: image.width, top: top.y - height / 2, bottom: bottom.y + height / 2 },
    firstRow: bottom.row,
    lastRow: top.row,
    step,
  }
  // Те же правила, что при чтении с устройства: иначе схема не переживёт перезагрузку.
  if (!isCalibration(cal)) return { ok: false, error: 'Строки не помещаются на картинке — проверьте отметки и номера' }
  return { ok: true, cal }
}
