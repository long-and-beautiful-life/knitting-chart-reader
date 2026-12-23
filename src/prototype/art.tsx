// PROTOTYPE — throwaway. Рисованные примитивы «шерстяного плаката». Фильтры только внутри SVG.
import { type ReactNode, useLayoutEffect, useRef, useState } from 'react'

export const INK = '#1b1815'
export const CREAM = '#fbf6ea'
export const MUSTARD = '#e9a91f'

/** Общие фильтры: неровный печатный край и зерно бумаги. Рендерится один раз в корне. */
export function ArtDefs() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden>
      <defs>
        <filter id="wp-rough" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="7" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="3.2" />
        </filter>
        <filter id="wp-grain" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="3" />
          <feColorMatrix values="0 0 0 0 .35  0 0 0 0 .28  0 0 0 0 .18  0 0 0 .22 0" />
        </filter>
      </defs>
    </svg>
  )
}

/** Зерно бумаги поверх всего экрана. */
export function Grain() {
  return (
    <svg className="wp-grain" aria-hidden>
      <rect width="100%" height="100%" filter="url(#wp-grain)" />
    </svg>
  )
}

/** Клубок: круг с витками. children — SVG-текст в системе координат 0…136. */
export function YarnBall({ color, size, children }: { color: string; size: number; children?: ReactNode }) {
  return (
    <svg width={size} height={size} viewBox="0 0 136 136" className="wp-ball" aria-hidden>
      <g filter="url(#wp-rough)">
        <circle cx="68" cy="68" r="62" fill={color} />
        <g fill="none" stroke="#000" strokeOpacity=".22" strokeWidth="2.2" strokeLinecap="round">
          <path d="M14 50 Q68 18 122 52" />
          <path d="M9 72 Q66 34 127 76" />
          <path d="M16 96 Q70 58 120 98" />
          <path d="M40 14 Q20 68 46 124" />
          <path d="M96 13 Q120 66 92 124" />
        </g>
      </g>
      {children}
    </svg>
  )
}

/** Круг тушью со стрелкой вниз — «назад». */
export function BackArrow({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 56 56" aria-hidden>
      <g filter="url(#wp-rough)" fill="none" stroke={INK} strokeLinecap="round" strokeLinejoin="round">
        <circle cx="28" cy="28" r="24" strokeWidth="2.4" />
        <path d="M28 17 V38 M19 30 L28 39 L37 30" strokeWidth="2.6" />
      </g>
    </svg>
  )
}

/** Крупный номер с неровным краем; ширина по содержимому. */
export function BigNumber({ value, color, height }: { value: string; color: string; height: number }) {
  const ref = useRef<SVGTextElement>(null)
  const [w, setW] = useState(value.length * 62)
  useLayoutEffect(() => {
    const b = ref.current?.getBBox()
    if (b && b.width) setW(Math.ceil(b.width) + 8)
  }, [value])
  return (
    <svg height={height} viewBox={`0 0 ${w} 100`} width={(w / 100) * height} className="wp-bignum" aria-hidden>
      <text
        ref={ref}
        x="2"
        y="86"
        filter="url(#wp-rough)"
        fill={color}
        fontFamily="Futura, 'Avenir Next', sans-serif"
        fontWeight="700"
        fontSize="118"
        letterSpacing="-5"
      >
        {value}
      </text>
    </svg>
  )
}
