// PROTOTYPE — throwaway. Схема + слои подсветки в одном трансформируемом контейнере.
// Порядок слоёв: мазок и тон «Прогресса» → картинка (умножение) → затухание и нить.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { type Active, CHART, DONE, ROW_H, rowTop } from './chart'
import type { Highlight } from './store'

type T = { s: number; tx: number; ty: number }

type Props = {
  active: Active
  highlight: Highlight
  /** Цвет схемы: нить и тон «Прогресса». */
  accent: string
  /** Нижний край активного ряда в px контейнера схемы; null — «готово» или ещё не размечено. */
  onBand?: (b: { y: number } | null) => void
  /** Где по высоте окна держать активную строку (0 — верх, 1 — низ). */
  anchor: number
  /** 'fit' — вся ширина схемы; 'readable' — клетка не меньше READABLE_CELL px, схема прижата вправо. */
  initialZoom: 'fit' | 'readable'
  zoomKey: string
  className?: string
}

const PAD = 8
const READABLE_CELL = 18
/** На сколько строк растягивается градиент в «Фокусе». */
const FADE_ROWS = 5
const FAR = CHART.width * 6

export function ChartView({ active, highlight, accent, onBand, anchor, initialZoom, zoomKey, className }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ w: 0, h: 0 })
  const [t, setT] = useState<T | null>(null)
  const [animate, setAnimate] = useState(false)
  const prevActive = useRef(active)
  const pointers = useRef(new Map<number, { x: number; y: number }>())
  const gesture = useRef<{ dist: number; mid: { x: number; y: number }; moved: number } | null>(null)
  const lastTap = useRef(0)

  useLayoutEffect(() => {
    const el = box.current!
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const fit = size.w ? (size.w - PAD * 2) / CHART.width : 1
  const readable = Math.max(fit, READABLE_CELL / ROW_H)
  const minS = fit * 0.5
  const maxS = Math.max(readable, fit) * 4

  const place = (s: number, keepTx?: number): T => {
    const y = active === DONE ? CHART.grid.top : rowTop(active) + ROW_H / 2
    const wide = CHART.width * s > size.w - PAD * 2
    // Лицевой ряд читается справа налево — если схема не влезает, прижимаем её вправо.
    const tx = keepTx ?? (wide ? size.w - PAD - CHART.width * s : (size.w - CHART.width * s) / 2)
    const ty = size.h * (active === DONE ? 0.15 : anchor) - y * s
    return { s, tx, ty }
  }

  // Первая раскладка и смена размера окна (поворот устройства).
  useEffect(() => {
    if (!size.w) return
    const saved = Number(localStorage.getItem(zoomKey))
    setAnimate(false)
    setT(place(clamp(saved || (initialZoom === 'fit' ? fit : readable), minS, maxS)))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size.w, size.h])

  // Смена ряда: плавно подвести строку под линейку, масштаб и горизонтальный сдвиг не трогаем.
  useEffect(() => {
    const prev = prevActive.current
    prevActive.current = active
    if (prev === active) return
    if (!size.w) return
    setAnimate(true)
    setT((p) => (p ? place(p.s, p.tx) : p))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active])

  const bandY = t && active !== DONE ? (rowTop(active) + ROW_H + 2) * t.s + t.ty : null
  useLayoutEffect(() => {
    onBand?.(bandY === null ? null : { y: bandY })
  }, [bandY, onBand])

  const recenter = () => {
    setAnimate(true)
    setT((p) => (p ? place(p.s) : p))
  }

  const toggleZoom = () => {
    if (!t) return
    const near = (a: number, b: number) => Math.abs(a - b) / b < 0.05
    const options = readable > fit * 1.05 ? [fit, readable] : [fit, fit * 2]
    const next = near(t.s, options[0]) ? options[1] : options[0]
    localStorage.setItem(zoomKey, String(next))
    setAnimate(true)
    setT(place(next))
  }

  const local = (e: { clientX: number; clientY: number }) => {
    const r = box.current!.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }

  const pinchInfo = () => {
    const ps = [...pointers.current.values()]
    if (ps.length < 2) return { dist: 0, mid: ps[0] ?? { x: 0, y: 0 } }
    const [a, b] = ps
    return { dist: Math.hypot(a.x - b.x, a.y - b.y), mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } }
  }

  const onDown = (e: React.PointerEvent) => {
    box.current!.setPointerCapture(e.pointerId)
    pointers.current.set(e.pointerId, local(e))
    const moved = pointers.current.size === 1 ? 0 : gesture.current?.moved ?? 0
    gesture.current = { ...pinchInfo(), moved }
  }

  const onMove = (e: React.PointerEvent) => {
    if (!pointers.current.has(e.pointerId) || !gesture.current) return
    pointers.current.set(e.pointerId, local(e))
    const g = gesture.current
    const now = pinchInfo()
    const dx = now.mid.x - g.mid.x
    const dy = now.mid.y - g.mid.y
    const moved = g.moved + Math.abs(dx) + Math.abs(dy)
    setAnimate(false)
    setT((p) => {
      if (!p) return p
      let { s, tx, ty } = p
      tx += dx
      ty += dy
      if (g.dist && now.dist) {
        const ns = clamp(s * (now.dist / g.dist), minS, maxS)
        const k = ns / s
        tx = now.mid.x - (now.mid.x - tx) * k
        ty = now.mid.y - (now.mid.y - ty) * k
        s = ns
      }
      return { s, tx, ty }
    })
    gesture.current = { ...now, moved }
  }

  const onUp = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId)
    const moved = gesture.current?.moved ?? 0
    if (pointers.current.size > 0) {
      gesture.current = { ...pinchInfo(), moved }
      return
    }
    gesture.current = null
    if (t) localStorage.setItem(zoomKey, String(t.s))
    if (moved < 8) {
      const now = performance.now()
      if (now - lastTap.current < 320) {
        lastTap.current = 0
        toggleZoom()
      } else lastTap.current = now
    }
  }

  const onWheel = (e: React.WheelEvent) => {
    setAnimate(false)
    const m = local(e)
    setT((p) => {
      if (!p) return p
      if (e.ctrlKey || e.metaKey) {
        const ns = clamp(p.s * Math.exp(-e.deltaY * 0.01), minS, maxS)
        const k = ns / p.s
        localStorage.setItem(zoomKey, String(ns))
        return { s: ns, tx: m.x - (m.x - p.tx) * k, ty: m.y - (m.y - p.ty) * k }
      }
      return { ...p, tx: p.tx - e.deltaX, ty: p.ty - e.deltaY }
    })
  }

  // «К ряду N», если активная строка ушла далеко от своего места.
  let away = false
  if (t && active !== DONE) {
    const c = (rowTop(active) + ROW_H / 2) * t.s + t.ty
    away = Math.abs(c - size.h * anchor) > Math.max(ROW_H * t.s * 3, size.h * 0.2)
  }

  const top = active === DONE ? 0 : rowTop(active)
  const bottom = top + ROW_H
  const fade = FADE_ROWS * ROW_H
  const on = active !== DONE
  const box3 = { width: CHART.width, height: CHART.height, viewBox: `0 0 ${CHART.width} ${CHART.height}`, overflow: 'visible' as const }

  return (
    <div
      ref={box}
      className={`wp-chart ${className ?? ''}`}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      onWheel={onWheel}
    >
      {t && (
        <div
          className="wp-chart-layer"
          style={{
            width: CHART.width,
            height: CHART.height,
            transform: `translate(${t.tx}px, ${t.ty}px) scale(${t.s})`,
            transition: animate ? 'transform 260ms cubic-bezier(.2,.7,.2,1)' : 'none',
          }}
        >
          <svg {...box3} className="wp-under">
            {on && highlight === 'progress' && <rect x={-FAR} y={bottom} width={FAR * 3} height={FAR} fill={accent} opacity={0.12} />}
            {on && <path d={bandPath(active, top - 2, bottom + 2)} className="wp-band" />}
          </svg>
          <img src={CHART.src} width={CHART.width} height={CHART.height} draggable={false} alt="" />
          <svg {...box3} className="wp-over">
            <defs>
              <linearGradient id="fade-up" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" className="wp-dim-stop far" />
                <stop offset="1" className="wp-dim-stop near" />
              </linearGradient>
              <linearGradient id="fade-down" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" className="wp-dim-stop near" />
                <stop offset="1" className="wp-dim-stop far" />
              </linearGradient>
            </defs>
            {on && highlight === 'focus' && (
              <>
                <rect x={-FAR} y={-FAR} width={FAR * 3} height={FAR + top - fade} className="wp-dim" />
                <rect x={-FAR} y={top - fade} width={FAR * 3} height={fade} fill="url(#fade-up)" />
                <rect x={-FAR} y={bottom} width={FAR * 3} height={fade} fill="url(#fade-down)" />
                <rect x={-FAR} y={bottom + fade} width={FAR * 3} height={FAR} className="wp-dim" />
              </>
            )}
            {on && <line x1={-FAR} x2={FAR * 2} y1={bottom + 2} y2={bottom + 2} stroke={accent} className="wp-chart-thread" />}
          </svg>
        </div>
      )}
      {away && (
        <button className="wp-return" onPointerDown={(e) => e.stopPropagation()} onClick={recenter}>
          к ряду {active}
        </button>
      )}
    </div>
  )
}

/** Мазок с чуть волнистыми краями; волна постоянна для ряда. */
function bandPath(row: number, y0: number, y1: number): string {
  const STEP = 40
  const from = -100
  const to = CHART.width + 100
  const wob = (i: number, k: number) => Math.sin(row * 12.9898 + i * 78.233 + k) * 1.5
  const xs: number[] = []
  for (let x = from; x <= to; x += STEP) xs.push(x)
  const topEdge = xs.map((x, i) => `L${x} ${(y0 + wob(i, 0)).toFixed(1)}`).join(' ')
  const botEdge = [...xs].reverse().map((x, i) => `L${x} ${(y1 + wob(i, 3)).toFixed(1)}`).join(' ')
  return `M${-FAR} ${y0} ${topEdge} L${FAR * 2} ${y0} L${FAR * 2} ${y1} ${botEdge} L${-FAR} ${y1} Z`
}

function clamp(v: number, a: number, b: number) {
  return Math.min(b, Math.max(a, v))
}
