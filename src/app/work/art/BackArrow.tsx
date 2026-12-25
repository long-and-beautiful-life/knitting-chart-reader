// Круг тушью со стрелкой вниз — «назад».
import { INK } from '../../style/palette.ts'
import { ROUGH } from '../../style/PaperDefs.tsx'

export function BackArrow({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 56 56" aria-hidden>
      <g filter={ROUGH} fill="none" stroke={INK} strokeLinecap="round" strokeLinejoin="round">
        <circle cx="28" cy="28" r="24" strokeWidth="2.4" />
        <path d="M28 17 V38 M19 30 L28 39 L37 30" strokeWidth="2.6" />
      </g>
    </svg>
  )
}
