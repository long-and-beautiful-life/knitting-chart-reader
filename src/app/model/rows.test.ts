import { describe, expect, it } from 'vitest'
import { type Calibration, DONE } from './types.ts'
import { back, forward, normalizeRow, pairsDone, progress, rowBox, rowCount } from './rows.ts'

/** Тестовая схема «Мотив № 5»: замерено по картинке 1122×2648, ряды 1–213 через один, снизу вверх. */
const MOTIF5: Calibration = {
  image: { width: 1122, height: 2648 },
  grid: { left: 9, right: 1089, top: 27, bottom: 2595 },
  firstRow: 1,
  lastRow: 213,
  step: 2,
}

/** Маленькая схема другой формы: ряды 1–19, строки по 30 px. */
const SMALL: Calibration = {
  image: { width: 400, height: 340 },
  grid: { left: 20, right: 380, top: 10, bottom: 310 },
  firstRow: 1,
  lastRow: 19,
  step: 2,
}

describe('rowCount', () => {
  it('counts printed rows (pairs) on motif5', () => {
    expect(rowCount(MOTIF5)).toBe(107)
  })

  it('counts printed rows of any calibration', () => {
    expect(rowCount(SMALL)).toBe(10)
  })
})

describe('normalizeRow', () => {
  it('moves an even (wrong-side) row to its printed pair row', () => {
    expect(normalizeRow(MOTIF5, 152)).toBe(151)
  })

  it('rounds a fractional number to the nearest row first', () => {
    expect(normalizeRow(MOTIF5, 138.6)).toBe(139)
    expect(normalizeRow(MOTIF5, 0.5)).toBe(1)
  })

  it('keeps a printed row as is', () => {
    expect(normalizeRow(MOTIF5, 137)).toBe(137)
  })

  it('clamps to the first and last row of the chart', () => {
    expect(normalizeRow(MOTIF5, 0)).toBe(1)
    expect(normalizeRow(MOTIF5, 500)).toBe(213)
    expect(normalizeRow(SMALL, 25)).toBe(19)
  })
})

describe('forward', () => {
  it('marks the pair done and moves to the next printed row', () => {
    expect(forward(MOTIF5, 137)).toBe(139)
  })

  it('finishes the chart after its last row', () => {
    expect(forward(MOTIF5, 213)).toBe(DONE)
    expect(forward(SMALL, 19)).toBe(DONE)
  })

  it('stays done', () => {
    expect(forward(MOTIF5, DONE)).toBe(DONE)
  })
})

describe('back', () => {
  it('returns to the previous printed row', () => {
    expect(back(MOTIF5, 139)).toBe(137)
  })

  it('stays on the first row', () => {
    expect(back(MOTIF5, 1)).toBe(1)
  })

  it('returns from done to the last row', () => {
    expect(back(MOTIF5, DONE)).toBe(213)
    expect(back(SMALL, DONE)).toBe(19)
  })
})

describe('pairsDone', () => {
  it('counts pairs below the active row; the current pair is not knitted yet', () => {
    expect(pairsDone(MOTIF5, 1)).toBe(0)
    expect(pairsDone(MOTIF5, 137)).toBe(68)
    expect(pairsDone(MOTIF5, 213)).toBe(106)
  })

  it('counts every pair when the chart is done', () => {
    expect(pairsDone(MOTIF5, DONE)).toBe(107)
    expect(pairsDone(SMALL, DONE)).toBe(10)
  })
})

describe('progress', () => {
  it('is the knitted share of pairs, 0…1', () => {
    expect(progress(MOTIF5, 1)).toBe(0)
    expect(progress(SMALL, 11)).toBe(0.5)
    expect(progress(MOTIF5, DONE)).toBe(1)
  })
})

describe('rowBox', () => {
  it('places rows bottom-up on the motif5 grid, 24 px each', () => {
    expect(rowBox(MOTIF5, 1)).toEqual({ top: 2571, height: 24 })
    expect(rowBox(MOTIF5, 137)).toEqual({ top: 939, height: 24 })
    expect(rowBox(MOTIF5, 213)).toEqual({ top: 27, height: 24 })
  })

  it('uses the grid of the given chart', () => {
    expect(rowBox(SMALL, 1)).toEqual({ top: 280, height: 30 })
    expect(rowBox(SMALL, 19)).toEqual({ top: 10, height: 30 })
  })
})
