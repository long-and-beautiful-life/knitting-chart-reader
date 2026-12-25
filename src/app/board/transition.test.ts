import { describe, expect, it, vi } from 'vitest'
import { flightName, withTransition } from './transition.ts'

describe('withTransition', () => {
  it('есть API и движение разрешено — смена внутри перехода', () => {
    const order: string[] = []
    const start = vi.fn((cb: () => void) => {
      order.push('start')
      cb()
    })
    withTransition({ start, reducedMotion: () => false }, () => order.push('update'))
    expect(start).toHaveBeenCalledOnce()
    expect(order).toEqual(['start', 'update'])
  })

  it('без API — мгновенная смена', () => {
    const update = vi.fn()
    withTransition({ start: undefined, reducedMotion: () => false }, update)
    expect(update).toHaveBeenCalledOnce()
  })

  it('«уменьшение движения» — мгновенная смена', () => {
    const start = vi.fn()
    const update = vi.fn()
    withTransition({ start, reducedMotion: () => true }, update)
    expect(start).not.toHaveBeenCalled()
    expect(update).toHaveBeenCalledOnce()
  })
})

describe('flightName', () => {
  it('годный CSS-идентификатор для любого id, разные id — разные имена', () => {
    expect(flightName('c1')).toBe('c-c1')
    expect(flightName('7f3a-uuid')).toBe('c-7f3a-uuid')
    expect(flightName('a b.c')).toMatch(/^[A-Za-z][A-Za-z0-9_-]*$/)
    expect(flightName('a b')).not.toBe(flightName('a.b'))
    expect(flightName('a_b')).not.toBe(flightName('a_5f_b'))
  })
})
