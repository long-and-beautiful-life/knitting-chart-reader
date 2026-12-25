// Овца-прогресс — айдентика: рисунок согласуется с владелицей и может быть заменён её иллюстрацией.
// На овце растёт свитер: от шеи к хвосту на долю провязанного. Система координат 0…214 × 0…122.
import { useId } from 'react'
import { CREAM, INK, MUSTARD } from '../../style/palette.ts'
import { ROUGH } from '../../style/PaperDefs.tsx'
import { NECK, sweaterEdge, TAIL } from '../sheep.ts'

const WOOL = '#fffaf0'
const CX = 102
const CY = 62
const RX = 60
const RY = 32
/** Горловина-резинка у шеи: проявляется, когда свитер дорос до её левого края. */
const BAND = NECK - 12

/** Руно: дуги, выгнутые наружу, по контуру эллипса; чуть разного размера, чтобы не выглядело штампом. */
function fleecePath(n = 18): string {
  const pts = Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2
    const wob = i % 3 === 0 ? 1.04 : i % 3 === 1 ? 0.98 : 1
    return [CX + RX * wob * Math.cos(t), CY + RY * wob * Math.sin(t)]
  })
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`
  for (let i = 1; i <= n; i++) {
    const [x0, y0] = pts[i - 1]
    const [x1, y1] = pts[i % n]
    const r = (Math.hypot(x1 - x0, y1 - y0) / 2) * 1.08
    d += ` A${r.toFixed(1)} ${r.toFixed(1)} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`
  }
  return d + 'Z'
}
const FLEECE = fleecePath()

/** Завитки руна — маленькие «улитки». */
const CURLS: [number, number][] = [
  [58, 52], [66, 72], [78, 40], [90, 60], [100, 80], [108, 44], [120, 64], [134, 48], [140, 76], [82, 80], [150, 60],
]

export function Sheep({ progress, color, width }: { progress: number; color: string; width: number }) {
  const id = useId()
  // Край свитера сдвигается transform-ом — рост плавный (CSS transition). При нуле свитер ждёт за шеей, вне тела.
  const edge = sweaterEdge(progress)
  return (
    <svg width={width} height={(width * 122) / 214} viewBox="0 0 214 122" className="sheep" aria-hidden>
      <defs>
        <clipPath id={`${id}body`}>
          <path d={FLEECE} />
        </clipPath>
        {/* Лицевая гладь: столбики «галочек». */}
        <pattern id={`${id}knit`} width="9" height="8" patternUnits="userSpaceOnUse">
          <path d="M1.2 1.5 L4.5 6.5 L7.8 1.5" fill="none" stroke={CREAM} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" opacity=".6" />
        </pattern>
      </defs>
      <g filter={ROUGH}>
        {/* ножки: задние чуть короче — стоят дальше */}
        <g stroke={INK} strokeWidth="3.4" strokeLinecap="round">
          <path d="M70 86 L67 112" />
          <path d="M86 90 L86 114" />
          <path d="M120 90 L122 114" />
          <path d="M138 86 L142 112" />
        </g>
        {/* хвостик */}
        <circle cx={CX - RX - 2} cy="54" r="7.5" fill={WOOL} stroke={INK} strokeWidth="2.2" />
        <path d={FLEECE} fill={WOOL} />
        <g fill="none" stroke={INK} strokeWidth="1.5" strokeLinecap="round" opacity=".45">
          {CURLS.map(([x, y]) => (
            <path key={`${x}-${y}`} d={`M${x} ${y} q4 -6 9 -1 q2 5 -4 6 q-3 -1 -2 -3`} />
          ))}
        </g>
        <g clipPath={`url(#${id}body)`}>
          <g className="sheep-sweater" style={{ transform: `translateX(${edge - (TAIL - 10)}px)` }}>
            <rect x={TAIL - 10} y="20" width="200" height="90" fill={color} />
            <rect x={TAIL - 10} y="20" width="200" height="90" fill={`url(#${id}knit)`} />
            {/* рабочий край — горчичная нить; при 0 и 1 он вне тела и не виден */}
            <rect x={TAIL - 10} y="20" width="4" height="90" fill={MUSTARD} />
          </g>
          <g className="sheep-band" style={{ opacity: edge <= BAND ? 1 : 0 }}>
            <rect x={BAND} y="20" width="30" height="90" fill="#000" fillOpacity=".12" />
            <g stroke={CREAM} strokeOpacity=".55" strokeWidth="1.5">
              {[0, 4.5, 9].map((dx) => (
                <path key={dx} d={`M${BAND + 3 + dx} 24 L${BAND + 3 + dx} 100`} />
              ))}
            </g>
          </g>
        </g>
        <path d={FLEECE} fill="none" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
        {/* голова: морда, ухо, чёлка из руна, глаз */}
        <ellipse cx="174" cy="44" rx="14" ry="19.5" transform="rotate(30 174 44)" fill={INK} />
        <path d="M163 31 q-12 -8 -17 1 q7 7 17 4 z" fill={INK} />
        <path d="M160 28 a5 5 0 0 1 8 -5 a5 5 0 0 1 9 1 a5 5 0 0 1 4 8" fill={WOOL} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
        <circle cx="178" cy="41" r="2.8" fill={WOOL} />
        <circle cx="178.8" cy="41.4" r="1.1" fill={INK} />
      </g>
    </svg>
  )
}
