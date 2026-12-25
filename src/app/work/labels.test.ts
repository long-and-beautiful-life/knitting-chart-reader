import { describe, expect, it } from 'vitest'
import { type Calibration, DONE } from '../model/types.ts'
import { ballLabel, rowNote } from './labels.ts'

const MOTIF5: Calibration = {
  image: { width: 1122, height: 2648 },
  grid: { left: 9, right: 1089, top: 27, bottom: 2595 },
  firstRow: 1,
  lastRow: 213,
  step: 2,
}
/** Схема, где напечатан каждый ряд: изнаночных пар нет. */
const EVERY_ROW: Calibration = { ...MOTIF5, firstRow: 1, lastRow: 40, step: 1, grid: { ...MOTIF5.grid, top: 35, bottom: 995 } }

describe('ballLabel', () => {
  it('names the row «Дальше» leads to', () => {
    expect(ballLabel(MOTIF5, 137)).toBe('к 139-му')
    expect(ballLabel(EVERY_ROW, 7)).toBe('к 8-му')
  })

  it('says the chart finishes after the last row', () => {
    expect(ballLabel(MOTIF5, 213)).toBe('и готово')
  })

  it('is empty when the chart is done', () => {
    expect(ballLabel(MOTIF5, DONE)).toBe('')
  })
})

describe('rowNote', () => {
  it('names the wrong-side row of the pair', () => {
    expect(rowNote(MOTIF5, 137)).toBe('и 138-й изнаночный')
    expect(rowNote(MOTIF5, 1)).toBe('и 2-й изнаночный')
  })

  it('does not promise a wrong-side row after the last row', () => {
    expect(rowNote(MOTIF5, 213)).toBe('последний ряд')
  })

  it('says the piece is done', () => {
    expect(rowNote(MOTIF5, DONE)).toBe('деталь готова')
  })

  it('has nothing to add when every row is printed', () => {
    expect(rowNote(EVERY_ROW, 7)).toBe('')
    expect(rowNote(EVERY_ROW, 40)).toBe('последний ряд')
  })
})
