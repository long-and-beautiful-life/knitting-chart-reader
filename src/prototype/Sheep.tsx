// PROTOTYPE — throwaway. Овца, на которой растёт свитер: прогресс схемы вместо полоски.
import { useId } from 'react'
import { CREAM, INK, MUSTARD } from './art'

const CX = 104
const CY = 64
const RX = 58
const RY = 31
const LEFT = CX - RX // хвост
const NECK = 160 // где свитер начинается у шеи

/** Пушистое тело: дуги, выгнутые наружу, по контуру эллипса. */
function fleecePath(n = 16): string {
  const pts = Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2
    return [CX + RX * Math.cos(t), CY + RY * Math.sin(t)]
  })
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`
  for (let i = 1; i <= n; i++) {
    const [x0, y0] = pts[i - 1]
    const [x1, y1] = pts[i % n]
    const r = (Math.hypot(x1 - x0, y1 - y0) / 2) * 1.05
    d += ` A${r.toFixed(1)} ${r.toFixed(1)} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`
  }
  return d + 'Z'
}
const FLEECE = fleecePath()

const CURLS = [
  [56, 56], [66, 76], [76, 44], [92, 62], [104, 82], [110, 46], [124, 66], [138, 50], [140, 80], [84, 80],
]

export function Sheep({ progress, color, width }: { progress: number; color: string; width: number }) {
  const id = useId().replace(/:/g, '')
  const p = Math.min(1, Math.max(0, progress))
  // Свитер растёт от шеи к хвосту; при p=1 закрывает тело целиком.
  const from = p >= 1 ? LEFT - 12 : NECK - (NECK - LEFT) * p
  const knit = `url(#knit-${id})`
  return (
    <svg width={width} height={(width * 122) / 214} viewBox="0 0 214 122" className="wp-sheep" aria-hidden>
      <defs>
        <clipPath id={`body-${id}`}>
          <path d={FLEECE} />
        </clipPath>
        <pattern id={`knit-${id}`} width="11" height="10" patternUnits="userSpaceOnUse">
          <path d="M1.5 2 L5.5 8 L9.5 2" fill="none" stroke={CREAM} strokeWidth="1.5" strokeLinecap="round" opacity=".75" />
        </pattern>
      </defs>
      <g filter="url(#wp-rough)">
        <g stroke={INK} strokeWidth="3.2" strokeLinecap="round">
          <path d="M72 88 L69 114" />
          <path d="M88 92 L88 115" />
          <path d="M122 92 L124 115" />
          <path d="M138 88 L142 114" />
        </g>
        <circle cx="45" cy="58" r="7" fill="#fffaf0" stroke={INK} strokeWidth="2.2" />
        <path d={FLEECE} fill="#fffaf0" />
        <g fill="none" stroke={INK} strokeWidth="1.6" strokeLinecap="round" opacity=".5">
          {CURLS.map(([x, y]) => (
            <path key={`${x}-${y}`} d={`M${x} ${y} q5 -7 10 0 q-5 6 -8 1`} />
          ))}
        </g>
        {p > 0 && (
          <g clipPath={`url(#body-${id})`}>
            <rect x={from} y="20" width={200 - from} height="90" fill={color} />
            <rect x={from} y="20" width={200 - from} height="90" fill={knit} />
            {p < 1 && <rect x={from} y="20" width="5" height="90" fill={MUSTARD} />}
          </g>
        )}
        <path d={FLEECE} fill="none" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
        <ellipse cx="176" cy="44" rx="14" ry="19" transform="rotate(28 176 44)" fill={INK} />
        <path d="M165 30 q-11 -7 -15 2 q7 6 16 3 z" fill={INK} />
        <circle cx="180" cy="40" r="2.6" fill="#fffaf0" />
      </g>
    </svg>
  )
}
