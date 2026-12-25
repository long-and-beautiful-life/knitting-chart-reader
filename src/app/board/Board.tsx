// Доска «Мои схемы»: каждая схема — вязаный образец с биркой. Нить тянется от клубка в углу к спице текущей схемы.
import { type CSSProperties, type Ref, useLayoutEffect, useRef, useState } from 'react'
import { type Chart, DONE } from '../model/types.ts'
import type { Library } from '../storage/library.ts'
import { ACCENTS, accentVars, INK } from '../style/palette.ts'
import { ROUGH_THIN } from '../style/PaperDefs.tsx'
import { chartTitle } from '../work/labels.ts'
import { BigNumber } from '../work/art/BigNumber.tsx'
import { YarnBall } from '../work/art/YarnBall.tsx'
import { swatchLayout } from './swatch.ts'
import { Swatch } from './Swatch.tsx'
import { boardSummary, swatchTag } from './text.ts'
import './board.css'

type Point = { x: number; y: number }

export function Board({ library, onOpen }: { library: Library; onOpen: (chartId: string) => void }) {
  const { charts, projects, settings } = library
  const current = charts.find((c) => c.id === settings.lastChartId)
  // «Вяжу сейчас»: текущая и неготовая — только тогда подпись, клубок в углу и нить.
  const knitting = current && current.active !== DONE ? current : undefined
  const root = useRef<HTMLElement>(null)
  const ball = useRef<HTMLDivElement>(null)
  const knob = useRef<SVGCircleElement>(null)
  const [ends, setEnds] = useState<{ from: Point; to: Point; height: number } | null>(null)

  // Концы нити — в координатах содержимого доски (слой нити прокручивается вместе с ней).
  // Меряем в колбэках ResizeObserver и прокрутки; переподписка при смене схем.
  useLayoutEffect(() => {
    const el = root.current!
    const measure = () => {
      if (!knob.current || !ball.current) return setEnds(null)
      const r = el.getBoundingClientRect()
      const b = ball.current.getBoundingClientRect()
      const k = knob.current.getBoundingClientRect()
      setEnds({
        from: { x: b.left - r.left + b.width / 2, y: b.top - r.top + 4 + el.scrollTop },
        to: { x: k.left - r.left + k.width / 2, y: k.top - r.top + k.height / 2 + el.scrollTop },
        height: el.scrollHeight,
      })
    }
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    el.addEventListener('scroll', measure, { passive: true })
    return () => {
      ro.disconnect()
      el.removeEventListener('scroll', measure)
    }
  }, [charts, current?.id])

  const accent = knitting ? ACCENTS[knitting.accent].hex : INK
  return (
    <main ref={root} className="board" aria-label="Мои схемы">
      <header className="board-head">
        <h1 aria-label="Мои схемы">
          <BigNumber value="Мои схемы" color={INK} height={44} />
        </h1>
        <span className="caps board-sum">{boardSummary(charts)}</span>
      </header>

      <div className="board-grid">
        {charts.map((chart) => (
          <SwatchCard
            key={chart.id}
            chart={chart}
            title={chartTitle(chart, projects.find((p) => p.id === chart.projectId))}
            current={chart.id === current?.id}
            knobRef={knob}
            onOpen={onOpen}
          />
        ))}
        {/* Загрузка схем — ROW-17; до неё кнопка неактивна. */}
        <button type="button" className="board-new" disabled>
          <span aria-hidden>+</span>
          Новая схема
        </button>
      </div>

      {knitting && (
        <div ref={ball} className="board-ball" aria-hidden>
          <YarnBall color={ACCENTS[knitting.accent].ball} size={60} />
        </div>
      )}
      {ends && (
        <svg className="board-thread" style={{ height: ends.height }} aria-hidden>
          <path d={threadPath(ends.from, ends.to)} fill="none" stroke={accent} strokeWidth="2.4" strokeLinecap="round" filter={ROUGH_THIN} />
        </svg>
      )}
    </main>
  )
}

function threadPath(f: Point, t: Point): string {
  const p = (x: number, y: number) => `${x.toFixed(1)} ${y.toFixed(1)}`
  return `M${p(f.x, f.y)} C${p(f.x + 40, f.y - 90)}, ${p(t.x - 70, t.y + 80)}, ${p(t.x, t.y)}`
}

type CardProps = { chart: Chart; title: string; current: boolean; knobRef: Ref<SVGCircleElement>; onOpen: (id: string) => void }

function SwatchCard({ chart, title, current, knobRef, onOpen }: CardProps) {
  const layout = swatchLayout(chart, current)
  const tag = swatchTag(chart.calibration, chart.active)
  return (
    <button
      type="button"
      className="swatch"
      style={{ ...accentVars(chart.accent), transform: `rotate(${layout.tilt.toFixed(2)}deg)` } as CSSProperties}
      onClick={() => onOpen(chart.id)}
      aria-label={`${title}, ${tag.text}${layout.thread ? ', вяжу сейчас' : ''}`}
    >
      {layout.thread && <span className="caps swatch-now">вяжу сейчас</span>}
      <Swatch layout={layout} color={ACCENTS[chart.accent].hex} texture={chart.texture} knobRef={layout.thread ? knobRef : undefined} />
      <span className="swatch-tag" style={{ transform: `rotate(${(-layout.tilt * 1.4).toFixed(2)}deg)` }}>
        <b>{title}</b>
        <i>
          {tag.before}
          <em>{tag.status}</em>
          {tag.after}
        </i>
      </span>
    </button>
  )
}
