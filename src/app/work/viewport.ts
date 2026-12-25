// Где схема лежит в окне: масштаб и сдвиг. Координаты картинки → экран: x·s + tx, y·s + ty.
import { rowBox } from '../model/rows.ts'
import { type Active, type Calibration, DONE } from '../model/types.ts'

export type View = { s: number; tx: number; ty: number }
export type Box = { w: number; h: number }

/** Высота окна, на которой держится активный ряд (доля сверху). Мазок неподвижен — движется схема. */
const ANCHOR = 0.62
/** Где держать верх схемы, когда она готова. */
const DONE_ANCHOR = 0.15
/** Поля по бокам схемы, px. */
const PAD = 8

/** Вид, при котором активный ряд стоит на своей высоте. Масштаб s и сдвиг вбок tx (если дан) сохраняются. */
export function placeRow(cal: Calibration, box: Box, active: Active, s: number, keepTx?: number): View {
  const width = cal.image.width * s
  // Не влезает по ширине — прижимаем вправо: лицевой ряд читается справа налево.
  const tx = keepTx ?? (width > box.w - PAD * 2 ? box.w - PAD - width : (box.w - width) / 2)
  if (active === DONE) return { s, tx, ty: box.h * DONE_ANCHOR - cal.grid.top * s }
  const row = rowBox(cal, active)
  return { s, tx, ty: box.h * ANCHOR - (row.top + row.height / 2) * s }
}

/** Клетка не мельче этого, px на экране, — чтобы значки читались. */
const READABLE_CELL = 18

/** Масштабы схемы в окне: вся ширина, читаемая клетка и пределы щипка. */
export function scales(cal: Calibration, box: Box): { fit: number; readable: number; min: number; max: number } {
  const fit = (box.w - PAD * 2) / cal.image.width
  const readable = Math.max(fit, READABLE_CELL / rowBox(cal, cal.firstRow).height)
  return { fit, readable, min: fit / 2, max: readable * 4 }
}

/** Двойное касание: вся ширина ↔ читаемая клетка (или ×2, если вся ширина и так читаема). Ряд — на своём месте. */
export function toggleZoom(cal: Calibration, box: Box, view: View, active: Active): View {
  const { fit, readable } = scales(cal, box)
  const zoomed = readable > fit * 1.05 ? readable : fit * 2
  const atFit = Math.abs(view.s - fit) / fit < 0.05
  return placeRow(cal, box, active, atFit ? zoomed : fit)
}

/** Активный ряд ушёл далеко от своего места — пора показать «к ряду N». */
export function isAway(cal: Calibration, box: Box, view: View, active: Active): boolean {
  if (active === DONE) return false
  const row = rowBox(cal, active)
  const center = (row.top + row.height / 2) * view.s + view.ty
  return Math.abs(center - box.h * ANCHOR) > Math.max(row.height * view.s * 3, box.h * 0.2)
}

/** Масштаб в factor раз вокруг точки экрана (между пальцами, под курсором); точка остаётся на месте. */
export function zoomAt(view: View, at: { x: number; y: number }, factor: number, limits: { min: number; max: number }): View {
  const s = Math.min(limits.max, Math.max(limits.min, view.s * factor))
  const k = s / view.s
  return { s, tx: at.x - (at.x - view.tx) * k, ty: at.y - (at.y - view.ty) * k }
}
