// Фактуры образцов — иллюстрации владелицы (набор rowline-v4): десять вязок, каждая рисуется целым образцом
// 216 × 252 со своим неровным краем и крапом бумаги. Рисунок перенесён из набора как есть; тот же цвет и то же
// «зерно» случайности (seed) дают тот же образец на любом устройстве.
import type { Texture } from '../model/types.ts'

/** Размер образца в системе координат рисунка. */
export const KNIT_W = 216
export const KNIT_H = 252

/** Порядок — как в наборе: номер фактуры — её индекс здесь. */
const ORDER: readonly Texture[] = ['stockinette', 'garter', 'rib', 'rice', 'cable', 'doubleCable', 'braid', 'diamonds', 'chain', 'wheat']

export const TEXTURE_NAMES: Record<Texture, string> = {
  stockinette: 'Лицевая гладь',
  garter: 'Платочная вязка',
  rib: 'Резинка 2×2',
  rice: 'Жемчужный узор',
  cable: 'Жгут',
  doubleCable: 'Двойная коса',
  braid: 'Коса из трёх прядей',
  diamonds: 'Ромбы',
  chain: 'Цепочка',
  wheat: 'Колос',
}

export type Knit = {
  /** Полотно: фон цвета схемы и петли. */
  body: string
  /** Неровный край: контур, внутри которого образец виден (за ним — бумага). */
  rim: string
  /** Крап бумаги поверх полотна — рисуется цветом бумаги с прозрачностью .36. */
  grain: string
}

const cache = new Map<string, Knit>()

/** Образец фактуры в цвете схемы. seed — зерно случайности (лёгкий разнобой петель и края). */
export function knit(texture: Texture, color: string, seed = 97): Knit {
  // Разметка собирается строкой: цвет попадает в атрибуты — пропускаем только #rrggbb.
  if (!/^#[0-9a-f]{6}$/i.test(color)) throw new Error('knit: нужен цвет #rrggbb')
  const key = `${texture}|${color}|${seed}`
  const hit = cache.get(key)
  if (hit) return hit
  const made = draw(ORDER.indexOf(texture), color, seed >>> 0)
  cache.set(key, made)
  return made
}

/** Образец целиком, как его отдаёт набор: полотно, край закрашен бумагой, крап. */
export function knitSvg(texture: Texture, color: string, seed = 97, paper = '#f1e9d6'): string {
  const k = knit(texture, color, seed)
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${KNIT_W}" height="${KNIT_H}" viewBox="0 0 ${KNIT_W} ${KNIT_H}" overflow="hidden">` +
    k.body +
    `<path fill="${paper}" fill-rule="evenodd" d="M0 0H216V252H0Z${k.rim}Z"/>` +
    `<path fill="${paper}" opacity=".36" d="${k.grain}"/></svg>`
  )
}

function draw(id: number, color: string, seed: number): Knit {
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const f = (x: number) => +x.toFixed(2)
  const mix = (to: string, t: number) =>
    '#' +
    color
      .slice(1)
      .match(/../g)!
      .map((hex, i) =>
        Math.round(parseInt(hex, 16) * (1 - t) + parseInt(to.slice(i * 2, i * 2 + 2), 16) * t)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  const dark = mix('160813', 0.52)
  const low = mix('1e0a13', 0.28)
  let s = `<rect width="216" height="252" fill="${color}"/>`

  /** Петля: изнаночная (p) — тёмный валик, лицевая — светлое «сердечко» с тенью. */
  function mark(x: number, y: number, p: boolean | number, t = 0.5, w = 1, h = 1, a = 0) {
    const d = p
      ? 'M-7 0Q-7 -2.7 -4 -2.7L4 -2.5C8 -2.7 8 2.4 4 2.5L-4 2.8Q-7 2.7 -7 0'
      : 'M0 7.6C-3.2 6 -9 -4 -7 -7Q-4 -9 .2 1C2 -4 5 -9 7 -7Q9 -4 1.8 7 0 7.6'
    const ink = p ? mix('190917', 0.38 + 0.12 * rand()) : mix('fff1db', t + 0.11 * rand() - 0.055)
    s += `<g transform="translate(${f(x + rand() - 0.5)} ${f(y + rand() - 0.5)}) rotate(${f(a + rand() * 9 - 4.5)}) scale(${f(w * (0.95 + 0.08 * rand()))} ${f(h)})">`
    if (!p) s += `<path fill="${low}" d="${d}" transform="translate(-.6 2) scale(1.15 1.09)"/>`
    s += `<path fill="${ink}" d="${d}"/></g>`
  }

  // Фон: гладь, платочная, резинка, жемчужный — своим порядком петель; под косами и узорами — изнаночная.
  for (let j = 0; j < 14; j++)
    for (let i = 0; i < 12; i++) {
      const p = [false, true, i % 4 >= 2, (i + j) % 2][id] ?? true
      if (id === 1) {
        for (const k of [-4, 4]) mark(i * 18 + 9, j * 18 + 9 + k, true)
      } else mark(i * 18 + 9, j * 18 + 9, p, 0.49 + 0.04 * Math.sin(i + j * 0.7), 1, p ? 1 : 0.93)
    }

  /** Полоса лицевых петель вдоль кривой fn — ромбы, цепочка, колос. */
  function band(fn: (u: number) => number, y0: number, y1: number, n: number, tone?: number) {
    const pts: string[] = []
    const width = n * 6
    for (const side of [-1, 1])
      for (let y = y0; y <= y1; y += 2) {
        const u = side < 0 ? y : y1 + y0 - y
        pts.push(f(fn(u) + side * width + rand() * 0.65) + ',' + u)
      }
    const path = 'M' + pts.join(' ')
    s += `<path d="${path}Z" fill="${color}"/><path d="${path.replace(' ' + pts[pts.length / 2] + ' ', ' M' + pts[pts.length / 2] + ' ')}" fill="none" stroke="${dark}" stroke-width="3"/>`
    const rows = Math.round((y1 - y0) / 16)
    const cols = n === 2 ? 1 : Math.round(n * 0.72)
    for (let j = 0; j < rows; j++) {
      const y = y0 + ((j + 0.5) * (y1 - y0)) / rows
      const m = (fn(y + 1) - fn(y - 1)) / 2
      for (let i = 0; i < cols; i++)
        mark(fn(y) - width + ((i + 0.5) * 2 * width) / cols, y, false, tone ?? (m > 0 ? 0.38 : 0.61), Math.min(1.18, width / cols / 8.8), (y1 - y0) / rows / 17, -Math.atan(m) * 52)
    }
  }

  /** Прядь косы: контур и обе половинки каждой петли ложатся на одну кривую. */
  function strand(xAt: (y: number) => number, start: number, end: number, width: number, rows: number, over: boolean, cols: number) {
    const step = (end - start) / rows
    function xy(y: number, offset: number) {
      const slope = (xAt(y + 0.05) - xAt(y - 0.05)) / 0.1
      const dx = offset / Math.hypot(1, slope)
      return f(xAt(y) + dx) + ',' + f(y - dx * slope)
    }
    const edge = (side: number) => Array.from({ length: rows * 6 + 1 }, (_, i) => xy(start + (step * i) / 6, (side * width) / 2))
    const l = edge(-1)
    const r = edge(1)
    const outline = 'M' + l.join(' ') + 'L' + r.slice().reverse().join(' ') + 'Z'
    const shade = over ? mix('fff1db', 0.15) : color
    s += `<path fill="${shade}" d="${outline}"/><path d="M${l.join(' ')}M${r.join(' ')}" fill="none" stroke="${dark}" stroke-width="3.6" stroke-linejoin="round"/>`
    for (let j = 0; j < rows; j++) {
      const y = start + (j + 0.5) * step
      const depth = Math.sin((Math.PI * (j + 0.5)) / rows) ** 2
      const tone = 0.49 + (over ? 0.16 : -0.28) * depth
      for (let k = 0; k < cols; k++) {
        const mid = ((k + 0.5) / cols - 0.5) * width
        for (const side of [-1, 1]) {
          const span = ((side * (width - 3)) / cols) * 0.48
          const p = (a: number, b: number) => xy(y + step * b, mid + a * span)
          const d =
            'M' + p(0.03, j === rows - 1 ? 0.5 : 0.64) +
            'C' + p(0.46, 0.44) + ' ' + p(1.09, -0.09) + ' ' + p(0.93, j === 0 ? -0.5 : -0.62) +
            'C' + p(0.46, -0.5) + ' ' + p(-0.06, -0.15) + ' ' + p(0.03, j === rows - 1 ? 0.5 : 0.64) + 'Z'
          s += `<path d="${d}" fill="${mix('fff1db', tone + rand() * 0.07 + (side < 0 ? 0.02 : -0.04))}"/>`
        }
      }
    }
  }

  /** Жгут из двух прядей: одна проходит поверх другой. */
  function rope(cx: number, amplitude: number, pitch: number, width: number, rows: number, direction: number) {
    for (let i = -2; i <= 2; i++) {
      const center = 126 + i * pitch
      for (const side of [-1, 1])
        strand((y) => cx - direction * side * amplitude * Math.sin((Math.PI * (y - center)) / pitch), center - pitch / 2, center + pitch / 2, width, rows, side === 1, 2)
    }
  }

  if (id === 4) rope(108, 30, 124, 54, 8, 1)
  if (id === 5) {
    rope(56, 21, 96, 34, 7, 1)
    rope(160, 21, 96, 34, 7, -1)
  }
  if (id === 6) {
    const pitch = 54
    for (let i = -3; i <= 3; i++) {
      const center = 126 + i * pitch
      const sign = i % 2 ? -1 : 1
      for (const [phase, over] of [
        [-Math.PI / 2, false],
        [(5 * Math.PI) / 6, false],
        [Math.PI / 6, true],
      ] as const) {
        strand((y) => 108 + sign * 53 * Math.sin(phase + ((y - center) * Math.PI) / (3 * pitch)), center - pitch / 2, center + pitch / 2, 48, 4, over, 2)
      }
    }
  }
  if (id === 7) for (const z of [-1, 1]) for (let y = -72; y < 252; y += 72) for (const x of [0, 72, 144, 216]) band((u) => x + z * (36 - (u - y)), y, y + 72, 2)
  if (id === 8) for (const x of [54, 162]) for (let y = -108; y < 252; y += 108) for (const z of [-1, 1]) band((u) => x + z * 30 * Math.sin(((u - y) * Math.PI) / 108), y, y + 108, 2)
  if (id === 9) for (const x of [54, 162]) for (let y = -72; y < 252; y += 72) for (const z of [-1, 1]) band((u) => x + z * (10 + (28 * (u - y)) / 72), y, y + 72, 2)

  // Неровный, «рваный» край по периметру.
  let rim = ''
  for (let i = 0; i < 4; i++) {
    const len = i % 2 ? 252 : 216
    for (let u = 4; u <= len - 4; u += 2) {
      const v = f(1.3 + rand() * 1.7 + 0.75 * Math.cos(u * 0.32) + Math.max(0, 8 - Math.min(u, len - u)) * 0.65)
      rim +=
        (u === 4 && i === 0 ? 'M' : 'L') +
        [
          [u, v],
          [216 - v, u],
          [216 - u, 252 - v],
          [v, 252 - u],
        ][i].join(' ')
    }
  }
  let grain = ''
  for (let i = 0; i < 340; i++) grain += `M${f(rand() * 216)} ${f(rand() * 252)}l.4 -.6 .6 .3 -.3 .7Z`
  return { body: s, rim, grain }
}
