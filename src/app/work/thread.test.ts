import { describe, expect, it } from 'vitest'
import { PULL_MS, randomThreadShape, threadEnds, threadMotion, threadPath } from './thread.ts'

/** Альбом 1180×820: схема слева 0…860, клубок в колонке справа; верх клубка — (1020, 660). */
const LAND = { chart: { left: 0, top: 0, right: 860, bottom: 820 }, ball: { x: 1020, y: 660 } }
/** Колонка слева: схема 320…1180, клубок — (160, 660). */
const LEFT = { chart: { left: 320, top: 0, right: 1180, bottom: 820 }, ball: { x: 160, y: 660 } }
/** Портрет 430×900: схема посередине 16…414 × 116…846, клубок внизу справа — (370, 800). */
const PORT = { chart: { left: 16, top: 116, right: 414, bottom: 846 }, ball: { x: 370, y: 800 } }

describe('threadEnds', () => {
  it('runs from the ball to the band at the chart edge next to the column', () => {
    expect(threadEnds({ ...LAND, layout: 'right', bandY: 510 })).toEqual({
      from: { x: 1020, y: 666 },
      to: { x: 860, y: 510 },
      dir: -1,
    })
  })

  it('mirrors when the column is on the left', () => {
    expect(threadEnds({ ...LEFT, layout: 'left', bandY: 510 })).toEqual({
      from: { x: 160, y: 666 },
      to: { x: 320, y: 510 },
      dir: 1,
    })
  })

  it('counts the band from the top of the chart', () => {
    expect(threadEnds({ ...PORT, layout: 'portrait', bandY: 450 })?.to).toEqual({ x: 414, y: 566 })
  })

  it('goes past the same edge when the row is scrolled out of the chart in landscape', () => {
    expect(threadEnds({ ...LAND, layout: 'right', bandY: -90 })?.to).toEqual({ x: 860, y: -40 })
    expect(threadEnds({ ...LAND, layout: 'right', bandY: 900 })?.to).toEqual({ x: 860, y: 860 })
  })

  it('hides in portrait while the row is out of the chart', () => {
    expect(threadEnds({ ...PORT, layout: 'portrait', bandY: -10 })).toBeNull()
    expect(threadEnds({ ...PORT, layout: 'portrait', bandY: 731 })).toBeNull()
  })

  it('is gone when the chart is done', () => {
    expect(threadEnds({ ...LAND, layout: 'right', bandY: null })).toBeNull()
  })
})

describe('thread motion', () => {
  it('передаёт движение от клубка к полотну и останавливается', () => {
    expect(threadMotion(0)).toEqual({ pull: 0, sway: 0 })
    expect(threadMotion(60).pull).toBeGreaterThan(0)
    expect(threadMotion(60).sway).toBe(0)
    expect(threadMotion(160).sway).toBeGreaterThan(0)
    expect(threadMotion(280).pull).toBeLessThan(0)
    expect(threadMotion(PULL_MS)).toEqual({ pull: 0, sway: 0 })
  })

  it.each(['right', 'left', 'portrait'] as const)('после движения возвращается к случайно выбранному изгибу (%s)', (layout) => {
    const box = layout === 'portrait' ? PORT : layout === 'left' ? LEFT : LAND
    const ends = threadEnds({ ...box, layout, bandY: 450 })!
    const shapes = [0, .25, .5, .75].map(value => randomThreadShape(() => value))
    const curves = shapes.map(shape => threadPath(ends, layout === 'portrait', shape))
    expect(new Set(curves).size).toBe(shapes.length)
    expect(shapes.map(shape => threadPath(ends, layout === 'portrait', shape, PULL_MS))).toEqual(curves)
  })

  it.each(['right', 'left', 'portrait'] as const)('не отрывает нить от ряда и клубка (%s)', (layout) => {
    const box = layout === 'portrait' ? PORT : layout === 'left' ? LEFT : LAND
    const portrait = layout === 'portrait'
    const ends = threadEnds({ ...box, layout, bandY: 450 })!
    const shape = randomThreadShape(() => .5)
    const rest = threadPath(ends, portrait, shape)
    expect(threadPath(ends, portrait, shape, 100)).not.toBe(rest)
    expect(threadPath(ends, portrait, shape, PULL_MS)).toBe(rest)
    for (let t = 0; t <= PULL_MS; t += 30) {
      const path = threadPath(ends, portrait, shape, t)
      const points = path.match(/-?[0-9]+[.][0-9]+/g)!.map(Number)
      expect(points.slice(0, 2)).toEqual([ends.from.x, ends.from.y])
      expect(points.slice(-2)).toEqual([ends.to.x, ends.to.y])
      const xs = points.filter((_, i) => i % 2 === 0)
      if (layout === 'left') expect(Math.max(...xs)).toBe(ends.to.x)
      if (layout === 'right') expect(Math.min(...xs)).toBe(ends.to.x)
      if (portrait) expect(Math.max(...xs)).toBeLessThan(430)
    }
  })
})
