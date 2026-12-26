import { describe, expect, it } from 'vitest'
import { DONE } from '../model/types.ts'
import { BACK, FRONT, SLEEVE } from '../storage/fixtures.ts'
import { swatchLayout } from './swatch.ts'

const ids = Array.from({ length: 200 }, (_, i) => `chart-${i}`)

describe('swatchLayout', () => {
  it('наклон до 2,5° в обе стороны, постоянный для схемы', () => {
    const tilts = ids.map((id) => swatchLayout({ ...BACK, id }, false).tilt)
    expect(Math.max(...tilts.map(Math.abs))).toBeLessThanOrEqual(2.5)
    expect(tilts.some((t) => t < -1) && tilts.some((t) => t > 1)).toBe(true)
    expect(swatchLayout(BACK, false).tilt).toBe(swatchLayout({ ...BACK, active: 41 }, true).tilt)
  })

  it('размер образца постоянный для схемы и из нескольких', () => {
    const sizes = new Set(ids.map((id) => swatchLayout({ ...BACK, id }, false).w))
    expect(sizes.size).toBeGreaterThan(1)
    expect(swatchLayout(BACK, false).w).toBe(swatchLayout({ ...BACK, active: 1 }, false).w)
  })

  it('неразмеченная — всегда наименьший образец: пустая рамка не спорит с вязаными', () => {
    const sizes = new Set(ids.map((id) => swatchLayout({ ...FRONT, id }, false).w))
    expect([...sizes]).toEqual([150])
    expect(Math.min(...ids.map((id) => swatchLayout({ ...BACK, id }, false).w))).toBe(150)
  })

  it('вязаная часть растёт снизу на долю провязанного', () => {
    const at137 = swatchLayout(BACK, false)
    expect(at137.knitH).toBeCloseTo((at137.h * 68) / 107)
    expect(swatchLayout({ ...BACK, active: 1 }, false).knitH).toBe(0)
  })

  it('готовая — целый образец, без спицы и пунктира', () => {
    const done = swatchLayout(SLEEVE, false)
    expect(done).toMatchObject({ done: true, knitH: done.h, needle: false })
  })

  it('отметка «вяжу сейчас» — только у текущей неготовой схемы', () => {
    expect(swatchLayout(BACK, true).knitting).toBe(true)
    expect(swatchLayout(BACK, false).knitting).toBe(false)
    expect(swatchLayout({ ...SLEEVE, active: DONE }, true).knitting).toBe(false)
  })

  it('неразмеченная — только набор на спице, без отметки', () => {
    const l = swatchLayout(FRONT, true)
    expect(l).toMatchObject({ knitH: 0, done: false, needle: true, knitting: false })
  })
})
