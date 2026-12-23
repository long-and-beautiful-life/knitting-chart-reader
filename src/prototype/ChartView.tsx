// PROTOTYPE — throwaway. Схема + SVG-слой подсветки в одном трансформируемом контейнере.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { type Active, CHART, DONE, ROW_H, rowTop } from './chart'
import type { Highlight } from './shared'

type T = { s: number; tx: number; ty: number }

type Props = {
  active: Active
  highlight: Highlight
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

export function ChartView({ active, highlight, anchor, initialZoom, zoomKey, className }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ w: 0, h: 0 })
  const [t, setT] = useState<T | null>(null)
  const [animate, setAnimate] = useState(false)
  const [trail, setTrail] = useState<{ row: number; key: number } | null>(null)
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
    if (prev !== DONE && prev !== active) setTrail({ row: prev, key: Date.now() })
    if (!size.w) return
    setAnimate(true)
    setT((p) => (p ? place(p.s, p.tx) : p))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active])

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

  return (
    <div
      ref={box}
      className={`p-chart ${className ?? ''}`}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      onWheel={onWheel}
    >
      {t && (
        <div
          className="p-chart-layer"
          style={{
            width: CHART.width,
            height: CHART.height,
            transform: `translate(${t.tx}px, ${t.ty}px) scale(${t.s})`,
            transition: animate ? 'transform 260ms cubic-bezier(.2,.7,.2,1)' : 'none',
          }}
        >
          <img src={CHART.src} width={CHART.width} height={CHART.height} draggable={false} alt="" />
          <svg width={CHART.width} height={CHART.height} viewBox={`0 0 ${CHART.width} ${CHART.height}`} overflow="visible">
            <defs>
              <linearGradient id="fade-up" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" className="p-dim-stop far" />
                <stop offset="1" className="p-dim-stop near" />
              </linearGradient>
              <linearGradient id="fade-down" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" className="p-dim-stop near" />
                <stop offset="1" className="p-dim-stop far" />
              </linearGradient>
            </defs>

            {active !== DONE && highlight === 'focus' && (
              <>
                <rect x={-FAR} y={-FAR} width={FAR * 3} height={FAR + top - fade} className="p-dim" />
                <rect x={-FAR} y={top - fade} width={FAR * 3} height={fade} fill="url(#fade-up)" />
                <rect x={-FAR} y={bottom} width={FAR * 3} height={fade} fill="url(#fade-down)" />
                <rect x={-FAR} y={bottom + fade} width={FAR * 3} height={FAR} className="p-dim" />
              </>
            )}
            {active !== DONE && highlight === 'progress' && (
              <rect x={-FAR} y={bottom} width={FAR * 3} height={FAR} className="p-done-rows" />
            )}

            {trail && trail.row !== active && (
              <rect key={trail.key} x={-FAR} y={rowTop(trail.row)} width={FAR * 3} height={ROW_H} className="p-trail" />
            )}

            {active !== DONE && (
              <g>
                <rect x={-FAR} y={top} width={FAR * 3} height={ROW_H} className="p-band" />
                <line x1={-FAR} x2={FAR * 2} y1={top} y2={top} className="p-band-edge" />
                <line x1={-FAR} x2={FAR * 2} y1={bottom} y2={bottom} className="p-band-edge" />
              </g>
            )}
          </svg>
        </div>
      )}
      {away && (
        <button className="p-return" onPointerDown={(e) => e.stopPropagation()} onClick={recenter}>
          ↩ К ряду {active}
        </button>
      )}
    </div>
  )
}

function clamp(v: number, a: number, b: number) {
  return Math.min(b, Math.max(a, v))
}
