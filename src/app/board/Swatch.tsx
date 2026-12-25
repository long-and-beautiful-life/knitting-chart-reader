// Вязаный образец: пунктир — вся схема, снизу растёт вязаная часть с фактурой, сверху на спице — петли.
// Спица и петли — айдентика (согласуется с владелицей).
import { type Ref, useId } from 'react'
import type { Texture } from '../model/types.ts'
import { INK } from '../style/palette.ts'
import { ROUGH } from '../style/PaperDefs.tsx'
import type { SwatchLayout } from './swatch.ts'
import { textureMarkup, textureTile } from './textures.ts'

const WOOD = '#b68845'
const WOOD_DARK = '#8c6530'
/** Шаг петель на спице, px. */
const LOOP = 10

type Props = { layout: SwatchLayout; color: string; texture: Texture; knobRef?: Ref<SVGCircleElement> }

export function Swatch({ layout: { w, h, knitH, done, needle }, color, texture, knobRef }: Props) {
  const id = useId()
  const tile = textureTile(texture)
  const y = h - knitH
  const loops = Math.floor((w - 6) / LOOP)
  return (
    <svg className="swatch-art" width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden>
      <defs>
        {/* Узор привязан к низу образца: растущая часть не «едет» по фактуре. */}
        <pattern id={`${id}tex`} width={tile.w} height={tile.h} patternUnits="userSpaceOnUse" y={h % tile.h}>
          <g dangerouslySetInnerHTML={{ __html: textureMarkup(texture) }} />
        </pattern>
      </defs>
      {!done && <rect x="1" y="1" width={w - 2} height={h - 2} rx="5" fill="none" stroke={INK} strokeOpacity=".32" strokeWidth="1.6" strokeDasharray="6 5" />}
      {knitH > 0 && (
        <g filter={ROUGH}>
          <rect x="0" y={y} width={w} height={knitH} rx="4" fill={color} />
          <rect x="0" y={y} width={w} height={knitH} rx="4" fill={`url(#${id}tex)`} />
        </g>
      )}
      {needle && (
        <g filter={ROUGH}>
          {/* петли сидят на спице: сначала петли, поверх — спица, будто продета сквозь них */}
          {Array.from({ length: loops }, (_, i) => (
            <ellipse key={i} cx={8 + i * LOOP} cy={y - 3} rx="3.3" ry="4.6" fill="none" stroke={color} strokeWidth="2.2" />
          ))}
          <g transform={`rotate(-1.2 ${w / 2} ${y - 3})`}>
            <path d={`M-16 ${y - 3} L${w + 14} ${y - 3}`} stroke={WOOD} strokeWidth="4.2" strokeLinecap="round" />
            {/* заострённый кончик */}
            <path d={`M${w + 14} ${y - 5.1} L${w + 24} ${y - 3} L${w + 14} ${y - 0.9} Z`} fill={WOOD} />
            <path d={`M-14 ${y - 4.4} L${w + 12} ${y - 4.4}`} stroke="#fbf6ea" strokeOpacity=".35" strokeWidth="1" strokeLinecap="round" />
            <circle ref={knobRef} cx={-19} cy={y - 3} r="5.4" fill={WOOD_DARK} />
          </g>
        </g>
      )}
    </svg>
  )
}
