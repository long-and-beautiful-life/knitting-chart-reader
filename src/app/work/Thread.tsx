// Анимация только при смене ряда. Прокрутка и масштабирование двигают сам конец нити.
import { useLayoutEffect, useRef, useState } from 'react'
import { ROUGH_THIN } from '../style/PaperDefs.tsx'
import { PULL_MS, threadPath, type ThreadEnds, type ThreadShape } from './thread.ts'

type Props = { shape: ThreadShape; ends: ThreadEnds; portrait: boolean; color: string; row: number }

export function Thread({ shape, ends, portrait, color, row }: Props) {
  const previous = useRef(row)
  const [elapsed, setElapsed] = useState(0)
  useLayoutEffect(() => {
    if (previous.current === row) return
    previous.current = row
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    const start = performance.now()
    let frame: number
    const tick = (now: number) => {
      const ms = now - start
      if (ms >= PULL_MS || reduced.matches) {
        setElapsed(0)
        return
      }
      setElapsed(ms)
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [row])

  return (
    <svg className="work-thread" aria-hidden>
      <path d={threadPath(ends, portrait, shape, elapsed)} fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" filter={ROUGH_THIN} />
    </svg>
  )
}
