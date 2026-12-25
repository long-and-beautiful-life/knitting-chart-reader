// Огромный номер ряда с неровным краем. SVG (фильтр — только внутри SVG), ширина — по тексту.
import { useLayoutEffect, useRef } from 'react'
import { ROUGH } from '../../style/PaperDefs.tsx'

/** Высота строки в системе координат номера. */
const H = 100

export function BigNumber({ value, color, height }: { value: string; color: string; height: number }) {
  const svg = useRef<SVGSVGElement>(null)
  const text = useRef<SVGTextElement>(null)
  // Ширину знаем только после отрисовки шрифта: подгоняем рамку прямо в DOM, без лишней перерисовки.
  // Номер перемонтируется по key при каждом шаге, так что React не перепишет подогнанную рамку своей прикидкой.
  useLayoutEffect(() => {
    const w = Math.ceil(text.current!.getBBox().width) + 8
    svg.current!.setAttribute('viewBox', `0 0 ${w} ${H}`)
    svg.current!.setAttribute('width', String((w / H) * height))
  }, [value, height])
  return (
    <svg ref={svg} height={height} viewBox={`0 0 ${value.length * 62} ${H}`} className="big-number" preserveAspectRatio="xMinYMid meet" aria-hidden>
      <text
        ref={text}
        x="2"
        y="86"
        filter={ROUGH}
        fill={color}
        style={{ fontFamily: 'var(--digits)' }}
        fontWeight="700"
        fontSize="118"
        letterSpacing="-5"
      >
        {value}
      </text>
    </svg>
  )
}
