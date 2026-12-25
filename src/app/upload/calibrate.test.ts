import { describe, expect, it } from 'vitest'
import { rowBox, rowCount } from '../model/rows.ts'
import { MOTIF5 } from '../storage/fixtures.ts'
import { calibrationFrom } from './calibrate.ts'

const IMAGE = MOTIF5.image

describe('calibrationFrom', () => {
  it('motif5: середины нижней и верхней строк → сетка прототипа, строка 24 px, ряды 1–213', () => {
    const r = calibrationFrom(IMAGE, { y: 2583, row: 1 }, { y: 39, row: 213 }, 2)
    expect(r).toEqual({ ok: true, cal: { image: IMAGE, grid: { left: 0, right: 1122, top: 27, bottom: 2595 }, firstRow: 1, lastRow: 213, step: 2 } })
    if (!r.ok) return
    expect(rowCount(r.cal)).toBe(107)
    expect(rowBox(r.cal, 1)).toEqual({ top: 2571, height: 24 })
  })

  it('отметка чуть мимо середины — строка почти та же', () => {
    const r = calibrationFrom(IMAGE, { y: 2586, row: 1 }, { y: 37, row: 213 }, 2)
    expect(r.ok && Math.abs(rowBox(r.cal, 1).height - 24) < 0.1).toBe(true)
  })

  it('каждая строка пронумерована — шаг 1', () => {
    const r = calibrationFrom({ width: 400, height: 1000 }, { y: 905, row: 1 }, { y: 95, row: 82 }, 1)
    expect(r).toMatchObject({ ok: true, cal: { grid: { top: 90, bottom: 910 }, firstRow: 1, lastRow: 82, step: 1 } })
  })

  it('верхний номер не больше нижнего', () => {
    expect(calibrationFrom(IMAGE, { y: 2583, row: 213 }, { y: 39, row: 1 }, 2)).toEqual({
      ok: false,
      error: 'Номер верхней строки должен быть больше нижней',
    })
  })

  it('номера через один — разница чётная', () => {
    expect(calibrationFrom(IMAGE, { y: 2583, row: 1 }, { y: 39, row: 212 }, 2)).toEqual({
      ok: false,
      error: 'При номерах через один оба номера одной чётности: 1 и 213, 2 и 120',
    })
  })

  it('верхняя линия ниже нижней', () => {
    expect(calibrationFrom(IMAGE, { y: 39, row: 1 }, { y: 2583, row: 213 }, 2)).toEqual({
      ok: false,
      error: 'Верхняя строка на картинке оказалась ниже нижней',
    })
  })

  it('строки тоньше пикселя или сетка за краем картинки — отметки не те', () => {
    const bad = { ok: false, error: 'Строки не помещаются на картинке — проверьте отметки и номера' }
    expect(calibrationFrom(IMAGE, { y: 2583, row: 1 }, { y: 2500, row: 999 }, 1)).toEqual(bad)
    expect(calibrationFrom(IMAGE, { y: 2640, row: 1 }, { y: 39, row: 213 }, 2)).toEqual(bad)
  })

  it('номера — целые, не меньше нуля', () => {
    expect(calibrationFrom(IMAGE, { y: 2583, row: -1 }, { y: 39, row: 213 }, 2)).toMatchObject({ ok: false })
    expect(calibrationFrom(IMAGE, { y: 2583, row: 1.5 }, { y: 39, row: 213 }, 2)).toMatchObject({ ok: false })
  })
})
