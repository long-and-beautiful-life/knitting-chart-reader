// Рисунок овцы-прогресса — иллюстрация владелицы («спящая овечка», sleepy-kit v3). Овца спит, на ней вяжется свитер:
// сначала воротник у шеи, потом спинка — косой рабочий край опускается, с него свисает нить, — в конце резинка
// по низу. Рисунок — как в наборе, без печатного «дрожания» края. Система координат 0…202 × 0…136.

const WOOL = '#fffaf0'
const INK = '#211d19'
/** Контур руна — тёмно-зелёный, как в наборе. */
const LINE = '#203a36'

/** Доли свитера, в рядах образцовой детали из набора: воротник, спинка, резинка. */
const ROWS = 107
const NECK_ROWS = 10
const BACK_ROWS = 86
const RIB_ROWS = 11

const OUTLINE =
  'M29 68 Q20 49 39 42 Q41 26 56 29 Q63 21 78 21 C82 9 98 9 104 15 C111 3 134 6 138 16 Q162 8 163 26 Q185 28 181 46 C197 51 196 68 189 73 Q198 90 181 96 Q178 114 157 108 Q143 122 125 111 Q109 127 97 112 Q82 124 69 114 L70 94'
const GARMENT = 'M60 26 C85 1 149 -2 174 25 Q203 50 193 94 Q191 113 183 114 Q134 121 69 115 L70 94 Q79 51 60 26Z'

const path = (d: string, fill = 'none', stroke = LINE, width: number | string = 3) =>
  `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`
const repeat = (n: number, fn: (i: number) => string) => Array.from({ length: n }, (_, i) => fn(i)).join('')

/** SVG овцы. progress — доля провязанного 0…1; color — цвет пряжи (#rrggbb); id — уникальный на странице. */
export function sheepSvg(progress: number, color: string, id: string): string {
  const p = Math.max(0, Math.min(1, progress || 0))
  // Разметка собирается строкой: цвет и id попадают в атрибуты — пропускаем только заведомо безопасные.
  if (!/^#[0-9a-f]{6}$/i.test(color) || !/^[-a-zA-Z0-9_]+$/.test(id)) throw new Error('sheepSvg: нужен цвет #rrggbb и простой id')
  // Сначала воротник, потом спинка, потом резинка по низу — каждая часть 0…1.
  const neck = Math.min(1, (p * ROWS) / NECK_ROWS)
  const back = Math.max(0, Math.min(1, (p * ROWS - NECK_ROWS) / BACK_ROWS))
  const rib = Math.max(0, (p * ROWS - (NECK_ROWS + BACK_ROWS)) / RIB_ROWS)
  const body = OUTLINE + (neck ? ' Q79 56 55 25Z' : ' Q56 98 48 87Z')
  // Рабочий край: одна и та же линия режет и свитер (выше), и руно (ниже) — шов общий, включая косое плечо.
  const y = 5 + back * 87 + rib * 30 - 40 * Math.max(0, 1 - back * 6)
  const tilt = 19 * (1 - back) + 40 * Math.max(0, 1 - back * 6)
  const edge = `M0 ${y + tilt} L70 ${y + tilt} Q100 ${y + tilt * 0.5 + 4} 130 ${y} T190 ${y - tilt} L204 ${y - tilt}`
  const cut = `${edge} V-120 H0Z`
  const clip = (name: string, d: string) => `<clipPath id="${id}${name}"><path d="${d}"/></clipPath>`
  const group = (name: string, content: string) => `<g clip-path="url(#${id}${name})">${content}</g>`
  const dx = 15 * neck
  const fleece = neck ? path(body, WOOL, 'none') + path(OUTLINE, 'none', LINE) : path(body, WOOL)
  const collar = neck
    ? path(`M55 25l${dx} ${-6 * neck} q24 31 14 72 l${-dx} ${6 * neck} Q79 56 55 25Z`, WOOL, color, 1.8 + neck * 1.4) +
      (neck > 0.18
        ? repeat(9, (i) => {
            const t = 0.07 + 0.107 * i
            return path(`M${55 + 48 * t - 34 * t * t} ${25 + 62 * t + 10 * t * t}l${dx} ${-5 * neck}`, 'none', color, 2.6)
          })
        : '')
    : ''
  const loops = path(
    'M65 48C91 48 134 6 112 13C94 19 87 56 117 45 C144 35 160 6 144 14 C130 20 108 59 143 48 C165 41 178 20 166 26 Q149 37 167 48 Q181 55 196 37 M63 86 C101 89 144 39 121 53 C97 67 96 101 137 80 C170 63 176 39 157 54 C132 73 141 103 192 65',
    'none',
    WOOL,
    3.5,
  )
  const hem = repeat(15, (i) => path(`M${74 + i * 7.9} ${98 + 3 * Math.sin(i * 0.25) - i * 0.13}l-1 13`, 'none', WOOL, 3.6))
  const face = path('M24 61 C11 89 31 107 46 99 Q66 92 61 60 Q48 40 24 61Z', INK, INK) + path('M30 79 C34 88 47 83 49 72', 'none', WOOL, 2.8)
  const fringe = path('M13 53 Q8 43 22 38 Q24 25 38 30 Q48 17 58 28 Q68 29 69 40 Q73 52 61 55 Q56 61 47 55 Q41 63 33 60 Q24 71 18 66 Q3 70 13 53Z', WOOL)
  const ears = path('M23 66C5 83 -1 105 9 101 Q16 98 23 66Z M53 51C65 40 96 42 95 52 C94 60 72 57 53 51Z', INK, WOOL, 2.3)
  const active = back > 0
  // Нить свисает с рабочего края; появляется не сразу и укорачивается у самого низа.
  const thread = back > 0.18 && p < 1 ? path(`M130 ${y - 1}c17 18 -27 26 -7 30q4 2 9 0`, 'none', color, 3.2) : ''
  const tail = thread
    ? `<g transform="translate(130 ${y - 1}) scale(${Math.min(1, (back - 0.18) * 12, (135 - y) / 34)}) translate(-130 ${1 - y})">${thread}</g>`
    : ''
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 202 136" stroke-linejoin="round" stroke-linecap="round"><defs>' +
    clip('cut', cut) +
    clip('coat', GARMENT) +
    clip('under', `${edge} V140 H0Z`) +
    '</defs>' +
    path('M71 101.4C35 104 33 117 74 111', WOOL, INK, 3.6) +
    (active ? group('under', fleece) : fleece) +
    (active ? group('cut', path(GARMENT, color, color) + group('coat', loops + hem + path(edge, 'none', color, 3.5))) + tail : '') +
    collar +
    face +
    fringe +
    ears +
    '</svg>'
  )
}
