// Вязаный образец: пунктир — вся схема, снизу растёт вязаная часть с фактурой, сверху на спице — петли.
// Фактура — иллюстрация владелицы (textures.ts) со своим неровным краем; спица и петли — айдентика.
import { useId } from 'react'
import type { Texture } from '../model/types.ts'
import { INK, PAPER } from '../style/palette.ts'
import { ROUGH } from '../style/PaperDefs.tsx'
import type { SwatchLayout } from './swatch.ts'
import { knit, KNIT_H, KNIT_W } from './textures.ts'

const WOOD = '#b68845'
const WOOD_DARK = '#8c6530'
/** Шаг петель на спице, px. */
const LOOP = 10

type Props = { layout: SwatchLayout; color: string; texture: Texture; seed: number }

export function Swatch({ layout: { w, h, knitH, done, needle }, color, texture, seed }: Props) {
  const id = useId()
  const y = h - knitH
  const loops = Math.floor(w / LOOP)
  const art = knitH > 0 ? knit(texture, color, seed) : null
  return (
    <svg className="swatch-art" width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden>
      {art && (
        <defs>
          {/* Неровный край рисунка — обтравкой, а не закраской бумагой: в стопке образцы лежат друг на друге. */}
          <clipPath id={`${id}rim`}>
            <path d={`${art.rim}Z`} />
          </clipPath>
          {/* Связанная часть — низ образца: рисунок привязан к низу и не «едет», пока она растёт. */}
          <clipPath id={`${id}knit`}>
            <rect x="-4" y={y} width={w + 8} height={knitH + 4} />
          </clipPath>
        </defs>
      )}
      {!done && <rect x="1" y="1" width={w - 2} height={h - 2} rx="5" fill="none" stroke={INK} strokeOpacity=".32" strokeWidth="1.6" strokeDasharray="6 5" />}
      {art && (
        <g clipPath={`url(#${id}knit)`}>
          <g transform={`scale(${w / KNIT_W} ${h / KNIT_H})`}>
            <g clipPath={`url(#${id}rim)`}>
              <g dangerouslySetInnerHTML={{ __html: art.body }} />
              <path d={art.grain} fill={PAPER} opacity=".36" />
            </g>
          </g>
        </g>
      )}
      {needle && (
        <g filter={ROUGH}>
          <g transform={`rotate(-1.2 ${w / 2} ${y - 3})`}>
            {Array.from({ length: loops }, (_, i) => (
              <ellipse key={i} cx={(i + .5) * LOOP} cy={y - 3} rx="3.4" ry="5" fill="none" stroke={color} strokeWidth="2.6" />
            ))}
            <path d={`M-16 ${y - 3} L${w + 14} ${y - 3}`} stroke={WOOD} strokeWidth="4.2" strokeLinecap="round" />
            {/* заострённый кончик */}
            <path d={`M${w + 14} ${y - 5.1} L${w + 24} ${y - 3} L${w + 14} ${y - 0.9} Z`} fill={WOOD} />
            <path d={`M-14 ${y - 4.4} L${w + 12} ${y - 4.4}`} stroke="#fbf6ea" strokeOpacity=".35" strokeWidth="1" strokeLinecap="round" />
            <circle cx={-19} cy={y - 3} r="5.4" fill={WOOD_DARK} />
            {/* Передняя дужка каждой петли обвивает спицу поверх дерева. */}
            {Array.from({ length: loops }, (_, i) => (
              <path key={i} d={`M${i * LOOP + 3} ${y - 7} q-2 4 3 9`} fill="none" stroke={color} strokeWidth="3.4" strokeLinecap="round" />
            ))}
          </g>
        </g>
      )}
    </svg>
  )
}
