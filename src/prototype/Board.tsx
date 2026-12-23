// PROTOTYPE — throwaway. Доска «Мои схемы»: каждая схема — вязаный образец с биркой.
import { type CSSProperties, useId, useLayoutEffect, useRef, useState } from 'react'
import { BigNumber, INK, YarnBall } from './art'
import { CHART, DONE, progress } from './chart'
import { pickFor, tiltFor } from './palette'
import type { Knit, Knitting } from './store'
import { TILE, textureUrl } from './textures'

const SIZES: [number, number][] = [
  [232, 250],
  [190, 176],
  [150, 150],
]

function plural(n: number, one: string, few: string, many: string) {
  const m10 = n % 10
  const m100 = n % 100
  if (m10 === 1 && m100 !== 11) return one
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few
  return many
}

function Swatch({ k, current, needleRef }: { k: Knitting; current: boolean; needleRef?: React.Ref<SVGCircleElement> }) {
  const id = useId().replace(/:/g, '')
  const [w, h] = SIZES[pickFor(k.id, SIZES.length)]
  const done = k.active === DONE
  const p = progress(k.active)
  const knitH = done ? h : Math.max(0, h * p)
  const y = h - knitH
  const [tw, th] = TILE[k.texture]
  const loops = Math.floor((w - 8) / 11)
  return (
    <svg className="bd-swatch-art" width={w} height={h} viewBox={`0 0 ${w} ${h}`} overflow="visible" aria-hidden>
      <defs>
        <pattern id={`tex-${id}`} width={tw} height={th} patternUnits="userSpaceOnUse" y={h % th}>
          <image href={textureUrl(k.texture)} width={tw} height={th} />
        </pattern>
      </defs>
      {!done && <rect x="1" y="1" width={w - 2} height={h - 2} rx="5" fill="none" stroke={INK} strokeOpacity=".32" strokeWidth="1.6" strokeDasharray="6 5" />}
      {knitH > 0 && (
        <g filter="url(#wp-rough)">
          <rect x="0" y={y} width={w} height={knitH} rx="4" fill={k.accent} />
          <rect x="0" y={y} width={w} height={knitH} rx="4" fill={`url(#tex-${id})`} />
        </g>
      )}
      {!done && (
        <g>
          {Array.from({ length: loops }, (_, i) => (
            <circle key={i} cx={8 + i * 11} cy={y - 3} r="3.4" fill="none" stroke={k.accent} strokeWidth="2" />
          ))}
          <g transform={`rotate(-1.2 ${w / 2} ${y - 2})`}>
            <line x1={-16} x2={w + 20} y1={y - 2} y2={y - 2} stroke="#b68845" strokeWidth="4" strokeLinecap="round" />
            <circle ref={current ? needleRef : undefined} cx={-18} cy={y - 2} r="5" fill="#8c6530" />
          </g>
        </g>
      )}
    </svg>
  )
}

export function Board({ knit, onOpen }: { knit: Knit; onOpen(id: string): void }) {
  const root = useRef<HTMLDivElement>(null)
  const ball = useRef<HTMLDivElement>(null)
  const needle = useRef<SVGCircleElement>(null)
  const [path, setPath] = useState<{ d: string; h: number } | null>(null)
  const [tick, setTick] = useState(0)
  const cur = knit.current
  const doneCount = knit.charts.filter((c) => c.active === DONE).length
  const n = knit.charts.length

  useLayoutEffect(() => {
    const ro = new ResizeObserver(() => setTick((x) => x + 1))
    ro.observe(root.current!)
    const el = root.current!
    const on = () => setTick((x) => x + 1)
    el.addEventListener('scroll', on, { passive: true })
    return () => {
      ro.disconnect()
      el.removeEventListener('scroll', on)
    }
  }, [])

  useLayoutEffect(() => {
    if (!needle.current || !ball.current || !root.current) return setPath(null)
    const r = root.current.getBoundingClientRect()
    const b = ball.current.getBoundingClientRect()
    const t = needle.current.getBoundingClientRect()
    // Слой нити прокручивается вместе с доской — переводим в координаты содержимого.
    const sy = root.current.scrollTop
    const fx = b.left - r.left + b.width / 2
    const fy = b.top - r.top + 4 + sy
    const tx = t.left - r.left + t.width / 2
    const ty = t.top - r.top + t.height / 2 + sy
    const p = (x: number, y: number) => `${x.toFixed(1)} ${y.toFixed(1)}`
    setPath({ d: `M${p(fx, fy)} C${p(fx + 40, fy - 90)}, ${p(tx - 70, ty + 80)}, ${p(tx, ty)}`, h: root.current.scrollHeight })
  }, [tick, cur.id, knit.charts])

  return (
    <div ref={root} className="bd">
      <header className="bd-head">
        <h1 aria-label="Мои схемы">
          <BigNumber value="Мои схемы" color={INK} height={44} />
        </h1>
        <span className="wp-caps bd-sum">
          {n} {plural(n, 'схема', 'схемы', 'схем')}
          {doneCount > 0 && ` · ${doneCount} ${plural(doneCount, 'готова', 'готовы', 'готовы')}`}
        </span>
      </header>

      <div className="bd-grid">
        {knit.charts.map((k) => {
          const current = k.id === cur.id
          const tilt = tiltFor(k.id)
          return (
            <button
              key={k.id}
              className="bd-swatch"
              style={{ '--c': k.accent, transform: `rotate(${tilt.toFixed(2)}deg)` } as CSSProperties}
              onClick={() => onOpen(k.id)}
              aria-label={`${k.title}, ${k.active === DONE ? 'готово' : `ряд ${k.active}`}`}
            >
              {current && <span className="wp-caps bd-now">вяжу сейчас</span>}
              <Swatch k={k} current={current} needleRef={needle} />
              <span className="bd-tag" style={{ transform: `rotate(${(-tilt * 1.4).toFixed(2)}deg)` }}>
                <b>{k.title}</b>
                {k.active === DONE ? (
                  <i>
                    <em>готово</em> · {CHART.lastPrinted} рядов
                  </i>
                ) : (
                  <i>
                    ряд <em>{k.active}</em> из {CHART.lastPrinted}
                  </i>
                )}
              </span>
            </button>
          )
        })}
        <div className="bd-new" aria-disabled="true">
          <span>+</span>
          Новая схема
        </div>
      </div>

      <div ref={ball} className="bd-ball">
        <YarnBall color={cur.accent} size={60} />
      </div>
      {path && (
        <svg className="bd-thread" style={{ height: path.h }} aria-hidden>
          <path d={path.d} fill="none" stroke={cur.accent} strokeWidth="2.4" strokeLinecap="round" filter="url(#wp-rough)" />
        </svg>
      )}
    </div>
  )
}
