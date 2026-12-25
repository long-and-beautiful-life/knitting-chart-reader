// Булавка, которой приколота стопка, — айдентика (согласуется с владелицей). Плоско, как на плакате:
// красная головка с тенью-полумесяцем и бликом, игла уходит в образец.
import type { Ref } from 'react'
import { ROUGH } from '../style/PaperDefs.tsx'

const RED = '#d23729'

export function Pin({ headRef }: { headRef?: Ref<SVGCircleElement> }) {
  return (
    <svg className="pin" width="30" height="34" viewBox="0 0 30 34" aria-hidden>
      <g filter={ROUGH}>
        <path d="M15 15 L19.5 31" stroke="#7a6f63" strokeWidth="2" strokeLinecap="round" />
        <circle ref={headRef} cx="15" cy="12" r="9.5" fill={RED} />
        <path d="M23.6 8.4 A9.5 9.5 0 0 1 8.2 18.8 Q19 18 23.6 8.4 Z" fill="#000" fillOpacity=".22" />
        <ellipse cx="11.6" cy="8.6" rx="3" ry="2.2" transform="rotate(-30 11.6 8.6)" fill="#fbf6ea" fillOpacity=".75" />
      </g>
    </svg>
  )
}
