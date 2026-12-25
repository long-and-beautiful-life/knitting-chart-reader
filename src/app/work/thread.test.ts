import { describe, expect, it } from 'vitest'
import { threadEnds } from './thread.ts'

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
