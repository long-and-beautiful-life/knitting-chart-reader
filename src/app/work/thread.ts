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

/** Короткий рывок у клубка и запаздывающая волна у схемы. В покое обе равны нулю. */
export const PULL_MS = 780

export function threadMotion(ms: number) {
  const wave = (delay: number) => {
    const t = (ms - delay) / (PULL_MS - delay)
    return t <= 0 || t >= 1 ? 0 : Math.sin(4 * Math.PI * t) * (1 - t) ** 3
  }
  return { pull: wave(0), sway: wave(90) }
}

// Координаты относительно клубка: вдоль нити к схеме и вверх.
// Две контрольные точки и конец первого изгиба. От лёгкой дуги до свободной петли.
const CURLS = [
  [-44, 48,  24, 82,  42, 48],
  [ 74, 38,   4, 98,   6, 48],
  [-28, 62,  58, 76,  18, 34],
  [ 52, 32, -34, 82,  15, 72],
] as const

/** Выбираем изгиб при открытии рабочего экрана. */
export function randomThreadShape(random = Math.random) {
  return {
    curl: CURLS[Math.floor(random() * CURLS.length)],
    width: .75 + random() * .5,
    height: .75 + random() * .5,
    drape: random() * 2 - 1,
  }
}

export type ThreadShape = ReturnType<typeof randomThreadShape>

/** Двигаются только изгибы. Оба конца всегда совпадают с клубком и границей текущего ряда. */
export function threadPath({ from, to, dir }: ThreadEnds, portrait: boolean, shape: ThreadShape, ms = 0): string {
  const { pull, sway } = threadMotion(ms)
  const { curl, width, height, drape } = shape
  const [ax, ay, bx, by, cx, cy] = curl
  const p = (x: number, y: number) => `${x.toFixed(1)} ${y.toFixed(1)}`
  const { x, y } = from
  const { x: end, y: row } = to
  // Продолжаем завиток по касательной, чтобы при натяжении не появлялся излом.
  const start = (scaleX: number, scaleY: number) => {
    const loop = (u: number, v: number) => p(x + u * scaleX, y - v * scaleY)
    const exit = loop(cx + (cx - bx) * .6, cy + (cy - by) * .6)
    return `M${p(x, y)} C${loop(ax, ay)} ${loop(bx, by)} ${loop(cx, cy)} C${exit}`
  }
  if (portrait) {
    // От клубка уходим вправо под схемой. До ряда идём в узком поле шириной 16 px.
    const edge = end + 8
    const offset = drape * 5
    const reach = Math.min(1, (edge - x) / 60) * width * .53
    const lift = height * .24 * (1 - .4 * pull)
    const bend = Math.min(16, Math.max(0, (y - row) / 2))
    return [
      `${start(reach, lift)} ${p(edge, y + 14 - pull * 12)} ${p(edge, y - bend)}`,
      `C${p(edge + offset + 3 * pull, y - bend)} ${p(edge - offset - 3 * sway, row + bend)} ${p(edge, row + bend)}`,
      `Q${p(edge, row)} ${p(end, row)}`,
    ].join(' ')
  }

  // Когда ряд высоко, изгиб уходит к краю листа, обходя овцу и счётчик.
  const rise = y - row
  const slack = Math.max(0, Math.min(1, (280 - Math.abs(rise)) / 130))
  const bend = Math.max(-44, Math.min(88, rise * .51)) + slack * drape * 25 - 18 * sway
  const near = end - dir * (18 + (42 + drape * 16) * slack + 10 * sway)
  // Общая касательная двух сегментов не даёт нити заломиться у края схемы.
  const dx = dir * (4 + 28 * slack)
  const dy = Math.max(-36, Math.min(36, rise * .24))
  const scaleX = width * Math.min(1, Math.abs(end - x) / 150) * (1 - .38 * pull)
  const scaleY = height * (1 - .32 * pull)
  return [
    `${start(dir * scaleX, scaleY)} ${p(near - dx, y - bend + dy)} ${p(near, y - bend)}`,
    `C${p(near + dx, y - bend - dy)} ${p(end - dir * (32 + 15 * sway), row)} ${p(end, row)}`,
  ].join(' ')
}
