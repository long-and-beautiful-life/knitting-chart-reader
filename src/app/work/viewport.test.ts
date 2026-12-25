import { describe, expect, it } from 'vitest'
import type { Calibration } from '../model/types.ts'
import { DONE } from '../model/types.ts'
import { isAway, placeRow, scales, toggleZoom, zoomAt } from './viewport.ts'

/** motif5: картинка 1122×2648, ряды 1–213 по 24 px; ряд 137 — y 939…963, ряд 139 — y 915…939. */
const MOTIF5: Calibration = {
  image: { width: 1122, height: 2648 },
  grid: { left: 9, right: 1089, top: 27, bottom: 2595 },
  firstRow: 1,
  lastRow: 213,
  step: 2,
}

/** Окно, в которое motif5 влезает по ширине ровно в масштабе 1 (поля по 8 px). */
const BOX = { w: 1138, h: 1000 }

describe('placeRow', () => {
  it('puts the middle of the active row at 62 % of the height', () => {
    // Середина ряда 137 — y 951; 0.62 × 1000 = 620.
    expect(placeRow(MOTIF5, BOX, 137, 1)).toEqual({ s: 1, tx: 8, ty: 620 - 951 })
  })

  it('moves the chart, not the band, on a step', () => {
    const before = placeRow(MOTIF5, BOX, 137, 1)
    const after = placeRow(MOTIF5, BOX, 139, 1)
    // Середина ряда 139 — y 927: схема опустилась на строку, середина ряда снова на 620.
    expect(after.ty - before.ty).toBe(24)
    expect(927 + after.ty).toBe(620)
  })

  it('pins a chart wider than the window to the right: knit rows are read right to left', () => {
    // Ширина 1122 в окне 600: правый край схемы — у правого поля (600 − 8).
    expect(placeRow(MOTIF5, { w: 600, h: 1000 }, 137, 1).tx).toBe(600 - 8 - 1122)
  })

  it('keeps the zoom and sideways shift it is given', () => {
    expect(placeRow(MOTIF5, BOX, 137, 2, -300)).toEqual({ s: 2, tx: -300, ty: 620 - 951 * 2 })
  })

  it('shows the top of the chart near the top when it is done', () => {
    // Верх сетки (y 27) — на 15 % высоты.
    expect(placeRow(MOTIF5, BOX, DONE, 1).ty).toBe(150 - 27)
  })
})

/** Узкое окно: вся ширина motif5 — масштаб 584/1122, читаемая клетка 18 px — масштаб 18/24 = 0.75. */
const NARROW = { w: 600, h: 1000 }
const FIT_NARROW = 584 / 1122

describe('scales', () => {
  it('fits the whole width and makes a cell at least 18 px readable', () => {
    expect(scales(MOTIF5, NARROW)).toEqual({ fit: FIT_NARROW, readable: 0.75, min: FIT_NARROW / 2, max: 3 })
  })

  it('does not call a zoom below the full width readable', () => {
    expect(scales(MOTIF5, BOX)).toEqual({ fit: 1, readable: 1, min: 0.5, max: 4 })
  })
})

describe('toggleZoom', () => {
  it('switches between the full width and a readable cell, keeping the row in place', () => {
    const fitted = placeRow(MOTIF5, NARROW, 137, FIT_NARROW)
    const readable = toggleZoom(MOTIF5, NARROW, fitted, 137)
    expect(readable).toEqual(placeRow(MOTIF5, NARROW, 137, 0.75))
    expect(toggleZoom(MOTIF5, NARROW, readable, 137)).toEqual(fitted)
  })

  it('doubles the zoom when the full width is already readable', () => {
    expect(toggleZoom(MOTIF5, BOX, placeRow(MOTIF5, BOX, 137, 1), 137).s).toBe(2)
    expect(toggleZoom(MOTIF5, BOX, placeRow(MOTIF5, BOX, 137, 2), 137).s).toBe(1)
  })

  it('returns to the full width from any other zoom', () => {
    expect(toggleZoom(MOTIF5, NARROW, placeRow(MOTIF5, NARROW, 137, 2.4), 137).s).toBe(FIT_NARROW)
  })
})

describe('isAway', () => {
  const placed = placeRow(MOTIF5, BOX, 137, 1)
  const moved = (dy: number) => ({ ...placed, ty: placed.ty + dy })

  it('is false while the row is on its place or nearby', () => {
    expect(isAway(MOTIF5, BOX, placed, 137)).toBe(false)
    // Порог — 20 % высоты окна (200 px), он больше трёх строк (72 px).
    expect(isAway(MOTIF5, BOX, moved(-199), 137)).toBe(false)
  })

  it('is true once the row is moved far from its place', () => {
    expect(isAway(MOTIF5, BOX, moved(201), 137)).toBe(true)
    expect(isAway(MOTIF5, BOX, moved(-201), 137)).toBe(true)
  })

  it('uses three rows as the threshold when the zoom is large', () => {
    // Масштаб 4: строка 96 px, три строки — 288 px > 200.
    const big = placeRow(MOTIF5, BOX, 137, 4)
    expect(isAway(MOTIF5, BOX, { ...big, ty: big.ty + 287 }, 137)).toBe(false)
    expect(isAway(MOTIF5, BOX, { ...big, ty: big.ty + 289 }, 137)).toBe(true)
  })

  it('is false when the chart is done: there is no row to return to', () => {
    expect(isAway(MOTIF5, BOX, moved(900), DONE)).toBe(false)
  })
})

describe('zoomAt', () => {
  const limits = { min: 0.5, max: 4 }
  const view = { s: 1, tx: 8, ty: -331 }

  it('keeps the point under the fingers in place', () => {
    // Точка экрана (500, 400) — это точка картинки (492, 731); после ×2 она там же.
    const z = zoomAt(view, { x: 500, y: 400 }, 2, limits)
    expect(z.s).toBe(2)
    expect(492 * z.s + z.tx).toBe(500)
    expect(731 * z.s + z.ty).toBe(400)
  })

  it('stops at the zoom limits', () => {
    expect(zoomAt(view, { x: 500, y: 400 }, 10, limits).s).toBe(4)
    expect(zoomAt(view, { x: 500, y: 400 }, 0.1, limits).s).toBe(0.5)
  })
})
