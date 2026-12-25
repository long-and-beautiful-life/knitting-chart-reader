import { describe, expect, it } from 'vitest'
import { NECK, PARKED, sweaterEdge, TAIL } from './sheep.ts'

describe('sweaterEdge', () => {
  it('при 0 свитер ждёт за шеей, вне тела — первый шаг тоже вырастает плавно', () => {
    expect(sweaterEdge(0)).toBe(PARKED)
    expect(PARKED).toBeGreaterThan(NECK)
  })
  it('растёт от шеи к хвосту пропорционально доле', () => {
    expect(sweaterEdge(0.5)).toBe((NECK + TAIL) / 2)
    expect(sweaterEdge(0.25)).toBeGreaterThan(sweaterEdge(0.5))
  })
  it('при 1 закрывает тело целиком, с запасом за хвостом', () => {
    expect(sweaterEdge(1)).toBeLessThan(TAIL)
  })
  it('долю за пределами 0…1 зажимает', () => {
    expect(sweaterEdge(-1)).toBe(sweaterEdge(0))
    expect(sweaterEdge(2)).toBe(sweaterEdge(1))
  })
})
