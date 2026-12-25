import { describe, expect, it } from 'vitest'
import { type Calibration, DONE } from '../model/types.ts'
import { ballLabel, chartTitle, progressLabel, rowNote } from './labels.ts'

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

describe('progressLabel', () => {
  it('считает провязанные пары: текущая пара не в счёт, «готово» — все', () => {
    expect(progressLabel(MOTIF5, 1)).toBe('связано 0 из 107 пар')
    expect(progressLabel(MOTIF5, 137)).toBe('связано 68 из 107 пар')
    expect(progressLabel(MOTIF5, 213)).toBe('связано 106 из 107 пар')
    expect(progressLabel(MOTIF5, DONE)).toBe('связано 107 из 107 пар')
  })
  it('без изнаночных пар считает ряды', () => {
    expect(progressLabel(EVERY_ROW, 11)).toBe('связано 10 из 40 рядов')
  })
})

describe('chartTitle', () => {
  const chart = { name: 'Спинка' } as Parameters<typeof chartTitle>[0]
  it('«Изделие · Схема»; без изделия или при одинаковом имени — только схема', () => {
    expect(chartTitle(chart, { id: 'p', name: 'Свитер' })).toBe('Свитер · Спинка')
    expect(chartTitle(chart)).toBe('Спинка')
    expect(chartTitle({ ...chart, name: 'Шарф' }, { id: 'p', name: 'Шарф' })).toBe('Шарф')
  })
})
