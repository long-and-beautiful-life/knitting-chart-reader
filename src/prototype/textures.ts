// PROTOTYPE — throwaway. Плакатные знаки вязки: светлый узор поверх цвета схемы.
import type { CSSProperties } from 'react'
import type { Texture } from './palette'

const svg = (w: number, h: number, body: string) =>
  `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}'>${body}</svg>`)}")`

const L = "stroke='#fff' stroke-opacity='.38' fill='none' stroke-linecap='round'"

const PATTERNS: Record<Texture, string> = {
  stockinette: svg(14, 12, `<path d='M1.5 2 L7 10 L12.5 2' ${L} stroke-width='2.2'/>`),
  garter: svg(16, 9, `<path d='M0 5 Q4 0 8 5 T16 5' ${L} stroke-width='2.2'/>`),
  rib: svg(14, 10, `<rect width='7' height='10' fill='#fff' fill-opacity='.22'/><rect x='7' width='7' height='10' fill='#000' fill-opacity='.1'/>`),
  rice: svg(14, 14, `<g ${L} stroke-width='3'><path d='M2 3.5 h3'/><path d='M9 10.5 h3'/></g>`),
  cable: svg(
    36,
    32,
    `<path d='M1 0 V32 M35 0 V32' stroke='#000' stroke-opacity='.16' stroke-width='3'/>` +
      `<g ${L} stroke-width='4'>` +
      `<path d='M11 0 C11 8 25 8 25 16'/><path d='M11 16 C11 24 25 24 25 32'/>` +
      `<path d='M25 0 C25 3 23 5 21 6'/><path d='M15 10 C13 11 11 13 11 16'/>` +
      `<path d='M25 16 C25 19 23 21 21 22'/><path d='M15 26 C13 27 11 29 11 32'/>` +
      `</g>`,
  ),
  aran: svg(
    36,
    36,
    `<path d='M18 1 L35 18 L18 35 L1 18 Z' ${L} stroke-width='3.4'/>` +
      `<circle cx='18' cy='18' r='3.4' fill='#fff' fill-opacity='.45'/>` +
      [0, 36].flatMap((x) => [0, 36].map((y) => `<circle cx='${x}' cy='${y}' r='2.4' fill='#fff' fill-opacity='.3'/>`)).join(''),
  ),
  honeycomb: svg(
    24,
    32,
    `<g ${L} stroke-width='2.8'>` +
      `<path d='M0 8 C5 -1 19 -1 24 8 C19 17 5 17 0 8'/>` +
      `<path d='M-12 24 C-7 15 7 15 12 24 C7 33 -7 33 -12 24'/>` +
      `<path d='M12 24 C17 15 31 15 36 24 C31 33 17 33 12 24'/>` +
      `</g>`,
  ),
}

export function textureStyle(t: Texture): CSSProperties {
  return { backgroundImage: PATTERNS[t] }
}

/** URL узора — для SVG-<image> внутри образца. */
export function textureUrl(t: Texture): string {
  return PATTERNS[t].slice(5, -2)
}

export const TEXTURE_NAMES: Record<Texture, string> = {
  stockinette: 'Лицевая гладь',
  garter: 'Платочная',
  rib: 'Резинка',
  rice: 'Рис',
  cable: 'Косы',
  aran: 'Араны',
  honeycomb: 'Соты',
}

/** Размер плитки узора — для SVG-<pattern>. */
export const TILE: Record<Texture, [number, number]> = {
  stockinette: [14, 12],
  garter: [16, 9],
  rib: [14, 10],
  rice: [14, 14],
  cable: [36, 32],
  aran: [36, 36],
  honeycomb: [24, 32],
}
