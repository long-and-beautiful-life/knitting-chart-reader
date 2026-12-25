import { describe, expect, it } from 'vitest'
import { createGestures } from './gestures.ts'

describe('gestures', () => {
  it('pans with one finger', () => {
    const g = createGestures()
    g.down(1, { x: 100, y: 100 })
    expect(g.move(1, { x: 130, y: 80 })).toEqual({ kind: 'pan', dx: 30, dy: -20 })
    expect(g.move(1, { x: 140, y: 80 })).toEqual({ kind: 'pan', dx: 10, dy: 0 })
  })

  it('pinches with two fingers around the point between them', () => {
    const g = createGestures()
    g.down(1, { x: 100, y: 100 })
    g.down(2, { x: 200, y: 100 })
    // Второй палец отъехал на 50: расстояние 100 → 150 (×1.5), середина 150 → 175.
    expect(g.move(2, { x: 250, y: 100 })).toEqual({ kind: 'pinch', at: { x: 175, y: 100 }, factor: 1.5, dx: 25, dy: 0 })
  })

  it('carries on as a pan without a jump when one finger of a pinch lifts', () => {
    const g = createGestures()
    g.down(1, { x: 100, y: 100 })
    g.down(2, { x: 200, y: 100 })
    expect(g.up(2, 50)).toBeNull()
    expect(g.move(1, { x: 110, y: 100 })).toEqual({ kind: 'pan', dx: 10, dy: 0 })
  })

  it('ignores a finger it never saw go down', () => {
    expect(createGestures().move(7, { x: 1, y: 1 })).toBeNull()
  })

  describe('double tap', () => {
    const tap = (g: ReturnType<typeof createGestures>, id: number, at: number) => {
      g.down(id, { x: 300, y: 300 })
      return g.up(id, at + 60)
    }

    it('is two short taps within 320 ms', () => {
      const g = createGestures()
      expect(tap(g, 1, 0)).toBe('end')
      expect(tap(g, 2, 200)).toBe('doubleTap')
    })

    it('is not two taps further apart', () => {
      const g = createGestures()
      tap(g, 1, 0)
      expect(tap(g, 2, 400)).toBe('end')
    })

    it('does not count a third tap as another double tap', () => {
      const g = createGestures()
      tap(g, 1, 0)
      tap(g, 2, 150)
      expect(tap(g, 3, 300)).toBe('end')
    })

    it('does not count a pan as a tap', () => {
      const g = createGestures()
      tap(g, 1, 0)
      g.down(2, { x: 300, y: 300 })
      g.move(2, { x: 310, y: 300 })
      expect(g.up(2, 200)).toBe('end')
    })

    it('does not count a pinch as a tap', () => {
      const g = createGestures()
      tap(g, 1, 0)
      g.down(2, { x: 300, y: 300 })
      g.down(3, { x: 400, y: 300 })
      g.up(3, 150)
      expect(g.up(2, 160)).toBe('end')
    })

    it('ignores a tap that started on «к ряду N», not on the chart', () => {
      // Касание схемы, затем кнопка в пределах 320 мс: кнопка не пускает к схеме начало касания, а конец доходит.
      const g = createGestures()
      tap(g, 1, 0)
      expect(g.up(2, 200)).toBeNull()
    })

    it('does not count a cancelled touch as a tap', () => {
      // Касание перехватила система (жест iPad): это не касание схемы, и следующее не должно стать двойным.
      const g = createGestures()
      g.down(1, { x: 300, y: 300 })
      g.cancel(1)
      expect(tap(g, 2, 150)).toBe('end')
    })

    it('starts over after returning to the row', () => {
      const g = createGestures()
      tap(g, 1, 0)
      g.forgetTap()
      expect(tap(g, 2, 150)).toBe('end')
    })
  })
})
