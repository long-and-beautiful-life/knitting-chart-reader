// Один фрагмент схемы для выбора картинки и сравнения режимов подсветки.
import type { Highlight } from '../../model/types.ts'

export function ChartSample({ mode }: { mode: Highlight }) {
  return (
    <svg className="chart-sample" viewBox="0 0 80 54" aria-hidden>
      <rect x="4" y="2" width="70" height="50" fill="var(--sheet)" />
      {mode === 'progress' && <rect x="4" y="32" width="70" height="20" fill="var(--accent)" opacity=".32" />}
      <path d="M1 22L77 21L78 32L2 33Z" fill="var(--mustard)" />
      {[0, 1, 2, 3, 4].map((i) => (
        <g key={i} transform={`translate(4 ${2 + i * 10})`} opacity={mode === 'focus' ? [0.2, 0.55, 1, 0.55, 0.2][i] : 1} stroke="var(--ink)" fill="none">
          <path d="M0 0H70V10H0ZM10 0V10M20 0V10M30 0V10M40 0V10M50 0V10M60 0V10" strokeOpacity=".48" strokeWidth=".8" />
          <path d={i % 2 ? 'M2 5h6M15 2v6M22 8l6-6M35 2v6M42 2l6 6M55 2v6M62 5h6' : 'M5 2v6M12 8l6-6M25 2v6M32 5h6M45 2v6M52 2l6 6M65 2v6'} strokeWidth="1.6" />
        </g>
      ))}
      <path d="M1 32H75Q79 32 79 37" fill="none" stroke="var(--accent, var(--ink))" strokeWidth="1.8" />
    </svg>
  )
}
