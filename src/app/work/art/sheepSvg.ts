// Рисунок овцы-прогресса — иллюстрация владелицы («спящая овечка», sleepy-kit v2). Овца спит, на ней сверху вниз растёт
// свитер: линия вязания опускается на долю провязанного, под ней — руно, с неё свисает нить. При 1 — целый свитер
// с резинкой по низу. Рисунок — как в наборе, без печатного «дрожания» края. Система координат 0…202 × 0…136.
const WOOL = '#fffaf0'
const INK = '#211d19'
/** Контур руна — тёмно-зелёный, как в наборе. */
const LINE = '#203a36'

const BODY =
  'M29 68 Q20 49 39 42 Q41 26 56 29 Q63 14 78 21 C82 9 98 9 104 15 C111 3 134 6 138 16 Q162 8 163 26 Q188 25 184 46 C201 51 198 68 190 73 Q200 90 181 96 Q178 114 157 108 Q143 122 125 111 Q109 127 97 112 Q82 124 69 114 L70 91 Q56 98 48 87Z'
const GARMENT = 'M52 28 C82 3 149 -2 174 27 Q202 51 192 94 Q188 108 179 110 L70 112 Q78 64 52 28Z'

const path = (d: string, fill = 'none', stroke = LINE, width = 3) => `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`
const repeat = (n: number, fn: (i: number) => string) => Array.from({ length: n }, (_, i) => fn(i)).join('')

/** SVG овцы. progress — доля провязанного 0…1; color — цвет пряжи (#rrggbb); id — уникальный на странице. */
export function sheepSvg(progress: number, color: string, id: string): string {
  const p = Math.max(0, Math.min(1, progress || 0))
  // Разметка собирается строкой: цвет и id попадают в атрибуты — пропускаем только заведомо безопасные.
  if (!/^#[0-9a-f]{6}$/i.test(color) || !/^[-a-zA-Z0-9_]+$/.test(id)) throw new Error('sheepSvg: нужен цвет #rrggbb и простой id')
  /** Линия вязания: всё выше — свитер. */
  const y = 18 + 84 * p
  const cut = `M0 0H202V${y} Q185 ${y - 4} 167 ${y} T130 ${y} T94 ${y} T56 ${y} H0Z`
  const clip = (name: string, d: string) => `<clipPath id="${id}${name}"><path d="${d}"/></clipPath>`
  const group = (name: string, content: string) => `<g clip-path="url(#${id}${name})">${content}</g>`
  const collar =
    path('M55 25Q61 17 73 18 Q92 45 84 92L69 97 Q79 56 55 25Z', WOOL, color, 3.3) +
    repeat(9, (i) => {
      const t = i / 8
      return path(`M${59 + 15 * t + 6 * Math.sin(Math.PI * t)} ${30 + 60 * t}l11 -3`, 'none', color, 2.8)
    })
  const loops = path(
    'M65 48C91 48 134 6 112 13C94 19 87 56 117 45 C144 35 160 6 144 14 C130 20 108 59 143 48 C165 41 178 20 166 26 Q149 37 167 48 Q181 55 196 37 M63 86 C101 89 144 39 121 53 C97 67 96 101 137 80 C170 63 176 39 157 54 C132 73 141 103 192 65',
    'none',
    WOOL,
    3.5,
  )
  const hem =
    path('M70 94 Q120 101 192 92 Q193 112 183 114 Q134 121 69 115Z', color, color) +
    repeat(15, (i) => path(`M${74 + i * 7.9} ${98 + 3 * Math.sin(i * 0.25) - i * 0.13}l-1 13`, 'none', WOOL, 3.6))
  const face = path('M24 61 C11 89 31 107 46 99 Q66 92 61 60 Q48 40 24 61Z', INK, INK) + path('M30 79 C34 88 47 83 49 72', 'none', WOOL, 2.8)
  const fringe = path('M13 53 Q8 43 22 38 Q24 25 38 30 Q48 17 58 28 Q68 29 69 40 Q73 52 61 55 Q56 61 47 55 Q41 63 33 60 Q24 71 18 66 Q3 70 13 53Z', WOOL)
  const ears = path('M23 66C5 83 -1 105 9 101 Q16 98 23 66Z M53 51C65 40 96 42 95 52 C94 60 72 57 53 51Z', INK, WOOL, 2.3)
  const fleece = p === 0 ? path(BODY, WOOL) : p === 1 ? '' : group('under', path(BODY, WOOL))
  const sweater =
    p === 0
      ? ''
      : group('cut', path(GARMENT, color, color) + group('coat', loops)) +
        collar +
        (p === 1
          ? hem
          : // рабочий край и свисающая с него нить
            group('coat', path(cut, 'none', color, 3.6)) + path(`M129 ${y}c17 18 -27 26 -7 ${30 - 6 * p}q4 2 9 0`, 'none', color, 3.2))
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 202 136" stroke-linejoin="round" stroke-linecap="round"><defs>' +
    clip('cut', cut) +
    clip('coat', GARMENT) +
    clip('under', `M0 ${y - 5}H202V140H0Z`) +
    '</defs>' +
    path('M71 101.4C35 104 33 117 74 111', WOOL, INK, 3.6) +
    (p > 0 && p < 1 ? path('M54 39 Q62 24 86 23 L145 21 Q178 26 185 61 L180 99 L70 99Z', WOOL, 'none') : '') +
    fleece +
    sweater +
    face +
    fringe +
    ears +
    '</svg>'
  )
}
