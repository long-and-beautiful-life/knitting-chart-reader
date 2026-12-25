// Нить от клубка к мазку: где начинается и где кончается. Координаты — от угла рабочего экрана.

export type Point = { x: number; y: number }
export type Rect = { left: number; top: number; right: number; bottom: number }

/** Раскладка: альбом с колонкой справа или слева, портрет (клубок под схемой). */
export type ThreadLayout = 'right' | 'left' | 'portrait'

export type ThreadEnds = {
  from: Point
  to: Point
  /** Куда от клубка лежит схема: −1 — влево, 1 — вправо. */
  dir: -1 | 1
}

/** Насколько за край схемы уходит нить, когда ряд прокручен за край, px. */
const PAST_EDGE = 40

/**
 * Концы нити. bandY — нижний край мазка от верха схемы; null — схема готова, нити нет.
 * Нить кончается на мазке у края схемы со стороны колонки. Ряд за краем: в альбоме нить уходит за тот же край,
 * в портрете прячется — уводить её некуда, схема посреди экрана.
 */
export function threadEnds(p: { layout: ThreadLayout; chart: Rect; ball: Point; bandY: number | null }): ThreadEnds | null {
  if (p.bandY === null) return null
  const { chart } = p
  const y = chart.top + p.bandY
  const outside = y < chart.top || y > chart.bottom
  if (outside && p.layout === 'portrait') return null
  const left = p.layout === 'left'
  return {
    from: { x: p.ball.x, y: p.ball.y + 6 },
    to: {
      x: left ? chart.left : chart.right,
      y: y < chart.top ? chart.top - PAST_EDGE : y > chart.bottom ? chart.bottom + PAST_EDGE : y,
    },
    dir: left ? 1 : -1,
  }
}
