// Клубок «Дальше» — айдентика: рисунок согласуется с владелицей и может быть заменён её иллюстрацией.
// Нарисован в системе координат 0…136; подпись — дети (SVG-текст в той же системе).
import { type ReactNode, useId } from 'react'
import { CREAM } from '../../style/palette.ts'
import { ROUGH } from '../../style/PaperDefs.tsx'

export function YarnBall({ color, size, children }: { color: string; size: number; children?: ReactNode }) {
  const clip = useId()
  return (
    <svg width={size} height={size} viewBox="0 0 136 136" className="yarn-ball" aria-hidden>
      <defs>
        <clipPath id={clip}>
          <circle cx="68" cy="68" r="61" />
        </clipPath>
      </defs>
      <g filter={ROUGH}>
        <circle cx="68" cy="68" r="62" fill={color} />
        <g clipPath={`url(#${clip})`} fill="none" strokeLinecap="round">
          {/* Тень снизу справа — объём без градиента, плоско, как на плакате. */}
          <path d="M128 60 A62 62 0 0 1 52 128 Q100 112 128 60 Z" fill="#000" fillOpacity=".14" stroke="none" />
          {/* Две намотки под разными углами: тёмные нити и светлые блики между ними. */}
          <g stroke="#000" strokeOpacity=".2" strokeWidth="2.2">
            <path d="M2 54 Q60 22 134 40" />
            <path d="M2 72 Q64 38 134 58" />
            <path d="M6 92 Q70 56 134 78" />
            <path d="M16 110 Q76 76 130 98" />
          </g>
          <g stroke="#000" strokeOpacity=".16" strokeWidth="2">
            <path d="M36 4 Q16 70 50 134" />
            <path d="M56 2 Q40 70 74 134" />
          </g>
          <g stroke={CREAM} strokeOpacity=".2" strokeWidth="1.6">
            <path d="M4 63 Q62 30 134 49" />
            <path d="M10 101 Q73 66 132 88" />
            <path d="M46 3 Q28 70 62 134" />
          </g>
        </g>
      </g>
      {children}
    </svg>
  )
}

/** Подпись на клубке: крупное слово и мелкая строка под ним. */
export function BallLabel({ title, sub }: { title: string; sub?: string }) {
  return (
    <g fill={CREAM} textAnchor="middle" style={{ fontFamily: 'var(--sans)' }}>
      <text x="68" y={sub ? 67 : 75} fontWeight="700" fontSize="19" letterSpacing="1.5">
        {title}
      </text>
      {sub && (
        <text x="68" y="90" fontWeight="600" fontSize="15">
          {sub}
        </text>
      )}
    </g>
  )
}
