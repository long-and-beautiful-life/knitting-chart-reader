// Фактуры образцов — айдентика: рисунок согласуется с владелицей и может быть заменён её иллюстрациями.
// Плитка узора: светлые петли и тёмные тени поверх цвета схемы — как плакатный знак вязки.
import type { Texture } from '../model/types.ts'

/** Светлая петля и тень. Цвет схемы лежит снизу, так что узор работает на любом из двенадцати цветов. */
const LIGHT = "stroke='#fbf6ea' fill='none' stroke-linecap='round' stroke-linejoin='round'"
const SHADE = "stroke='#000' fill='none' stroke-linecap='round' stroke-linejoin='round'"

type Tile = { w: number; h: number; body: string }

/** Петля лицевой глади: две ножки «сердечком», чуть изогнутые. */
const vStitch = (x: number, y: number, w: number, h: number, sw = 2.1, op = 0.5) =>
  `<path d='M${x} ${y} Q${x + w * 0.18} ${y + h * 0.62} ${x + w / 2} ${y + h}' ${LIGHT} stroke-width='${sw}' stroke-opacity='${op}'/>` +
  `<path d='M${x + w} ${y} Q${x + w * 0.82} ${y + h * 0.62} ${x + w / 2} ${y + h}' ${LIGHT} stroke-width='${sw}' stroke-opacity='${op}'/>`

/** Изнаночная «бусина» — короткая выпуклая дуга. */
const bump = (x: number, y: number, w: number, op = 0.45, sw = 2.4) =>
  `<path d='M${x} ${y} Q${x + w / 2} ${y - w * 0.45} ${x + w} ${y}' ${LIGHT} stroke-width='${sw}' stroke-opacity='${op}'/>`

const TILES: Record<Texture, Tile> = {
  // Лицевая гладь: столбики петель-«галочек», между столбиками лёгкая тень.
  stockinette: {
    w: 14,
    h: 12,
    body: `<path d='M0 0 V12' ${SHADE} stroke-width='1' stroke-opacity='.1'/>` + vStitch(2, 1.5, 10, 9.5),
  },
  // Платочная: рубчики-валики через ряд; нижний — в тени, со сдвигом.
  garter: {
    w: 16,
    h: 10,
    body:
      `<path d='M0 3.4 Q4 0.4 8 3.4 T16 3.4' ${LIGHT} stroke-width='2.4' stroke-opacity='.48'/>` +
      `<path d='M-4 8.4 Q0 5.6 4 8.4 T12 8.4 T20 8.4' ${SHADE} stroke-width='2' stroke-opacity='.16'/>`,
  },
  // Резинка: столбик лицевых петель и утопленный столбик изнаночных.
  rib: {
    w: 16,
    h: 12,
    body:
      `<rect x='8.5' width='7.5' height='12' fill='#000' fill-opacity='.16'/>` +
      vStitch(1.6, 1.5, 5.8, 9.5, 2, 0.55) +
      `<path d='M10 4 Q12.2 2.4 14.4 4' ${SHADE} stroke-width='1.6' stroke-opacity='.22'/>` +
      `<path d='M10 10 Q12.2 8.4 14.4 10' ${SHADE} stroke-width='1.6' stroke-opacity='.22'/>`,
  },
  // Рис: лицевая и изнаночная вперемешку, в шахматном порядке.
  rice: {
    w: 20,
    h: 20,
    body: vStitch(2.5, 2, 6, 6.5, 2, 0.5) + bump(12, 7.5, 6, 0.42) + bump(2, 17.5, 6, 0.42) + vStitch(12.5, 12, 6, 6.5, 2, 0.5),
  },
  // Косы: жгут из двух прядей — верхняя с тенью, нижняя разорвана под ней; по бокам изнаночная дорожка.
  cable: {
    w: 36,
    h: 32,
    body:
      `<rect width='4' height='32' fill='#000' fill-opacity='.16'/><rect x='32' width='4' height='32' fill='#000' fill-opacity='.16'/>` +
      `<g ${SHADE} stroke-width='5' stroke-opacity='.18'><path d='M12.5 1 C12.5 9 26.5 9 26.5 17'/><path d='M12.5 17 C12.5 25 26.5 25 26.5 33'/></g>` +
      `<g ${LIGHT} stroke-width='4.2' stroke-opacity='.55'>` +
      `<path d='M11 0 C11 8 25 8 25 16'/><path d='M11 16 C11 24 25 24 25 32'/>` +
      `<path d='M25 0 C25 3 23.4 5 21.4 6.2'/><path d='M14.6 9.8 C12.6 11 11 13 11 16'/>` +
      `<path d='M25 16 C25 19 23.4 21 21.4 22.2'/><path d='M14.6 25.8 C12.6 27 11 29 11 32'/>` +
      `</g>`,
  },
  // Араны: ромбы двойной «бегущей» петлёй, внутри шишечка, по углам — рис.
  aran: {
    w: 36,
    h: 36,
    body:
      `<path d='M18 2 L34 18 L18 34 L2 18 Z' ${SHADE} stroke-width='3.2' stroke-opacity='.16' transform='translate(0 1.4)'/>` +
      `<path d='M18 1 L35 18 L18 35 L1 18 Z' ${LIGHT} stroke-width='3' stroke-opacity='.5'/>` +
      `<circle cx='18' cy='18' r='3.6' fill='#fbf6ea' fill-opacity='.55'/>` +
      `<circle cx='18.8' cy='19' r='3.6' ${SHADE} stroke-width='1.2' stroke-opacity='.16'/>` +
      bump(-2, 2, 4) + bump(34, 2, 4) + bump(-2, 36, 4) + bump(34, 36, 4) + bump(16, 9, 4, 0.3, 1.8) + bump(16, 30, 4, 0.3, 1.8),
  },
  // Соты: переплетённые «ячейки» в шахматном порядке, с тенью снизу.
  honeycomb: {
    w: 24,
    h: 32,
    body:
      `<g ${SHADE} stroke-width='2.6' stroke-opacity='.15' transform='translate(0 1.6)'>` +
      `<path d='M0 8 C5 -1 19 -1 24 8 C19 17 5 17 0 8'/><path d='M-12 24 C-7 15 7 15 12 24 C7 33 -7 33 -12 24'/><path d='M12 24 C17 15 31 15 36 24 C31 33 17 33 12 24'/></g>` +
      `<g ${LIGHT} stroke-width='2.6' stroke-opacity='.5'>` +
      `<path d='M0 8 C5 -1 19 -1 24 8 C19 17 5 17 0 8'/><path d='M-12 24 C-7 15 7 15 12 24 C7 33 -7 33 -12 24'/><path d='M12 24 C17 15 31 15 36 24 C31 33 17 33 12 24'/></g>`,
  },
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

/** Размер плитки — для SVG-<pattern>. */
export function textureTile(t: Texture): { w: number; h: number } {
  return { w: TILES[t].w, h: TILES[t].h }
}

/** Разметка плитки — кладётся прямо в SVG-<pattern>. Без data-URL-картинки: Safari рисует её в узоре
 *  асинхронно и порой пусто, а прямую разметку — сразу и чётко на любой плотности экрана. */
export function textureMarkup(t: Texture): string {
  return TILES[t].body
}
