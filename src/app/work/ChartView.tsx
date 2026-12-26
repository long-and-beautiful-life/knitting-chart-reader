// Схема на рабочем экране: картинка и слои подсветки в одном сдвигаемом и масштабируемом слое.
// Порядок слоёв: тон «Прогресса» и мазок → картинка (умножение, значки читаются сквозь мазок) → затухание и нить.
import { type PointerEvent, useEffect, useEffectEvent, useId, useLayoutEffect, useRef, useState } from 'react'
import { rowBox } from '../model/rows.ts'
import { type Active, type ReadyChart, DONE, type Highlight } from '../model/types.ts'
import { ACCENTS } from '../style/palette.ts'
import { createGestures } from './gestures.ts'
import { useChartImage } from './useChartImage.ts'
import { type Box, isAway, placeRow, scales, toggleZoom, type View, zoomAt } from './viewport.ts'
import { readZoom, writeZoom } from './zoomMemory.ts'

type Props = {
  chart: ReadyChart
  highlight: Highlight
  /** Альбом: по умолчанию вся ширина схемы; портрет — читаемая клетка. */
  landscape: boolean
  /** Нижний край мазка, px от верха схемы (сюда приходит нить от клубка); null — схема готова. */
  onBand?: (bandY: number | null) => void
}

/**
 * Вид схемы и для чего он посчитан. animate — переход к нему плавный (шаг, «к ряду N», двойное касание);
 * zoomed — масштаб выбран пользователем, его стоит запомнить.
 */
type Placed = { layout: string; active: Active; view: View; animate: boolean; zoomed: boolean }

/** На сколько строк растягивается переход к затемнению в «Фокусе». */
const FADE_ROWS = 5

export function ChartView({ chart, highlight, landscape, onBand }: Props) {
  const cal = chart.calibration
  const { active } = chart
  const image = useChartImage(chart.imageId)
  const frame = useRef<HTMLDivElement>(null)
  const [box, setBox] = useState<Box>({ w: 0, h: 0 })
  const [gestures] = useState(createGestures)
  const [placed, setPlaced] = useState<Placed | null>(null)

  useLayoutEffect(() => {
    const el = frame.current!
    const ro = new ResizeObserver(() => setBox({ w: el.clientWidth, h: el.clientHeight }))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  /**
   * Вид для текущих схемы, ориентации, окна и ряда — выводится из прошлого вида при отрисовке, без эффектов:
   * - другая схема, поворот или новый размер окна — масштаб запомненный или по умолчанию, ряд на месте;
   * - шаг — схема плавно подводит новую строку под неподвижный мазок, масштаб и сдвиг вбок остаются.
   */
  const layout = `${chart.id}:${landscape}:${box.w}x${box.h}`
  const resolve = (prev: Placed | null): Placed => {
    if (!prev || prev.layout !== layout) {
      const { fit, readable, min, max } = scales(cal, box)
      const s = clamp(readZoom(chart.id, landscape) ?? (landscape ? fit : readable), min, max)
      return { layout, active, view: placeRow(cal, box, active, s), animate: false, zoomed: false }
    }
    if (prev.active !== active)
      return { ...prev, active, view: placeRow(cal, box, active, prev.view.s, prev.view.tx), animate: true }
    return prev
  }
  const current = box.w ? resolve(placed) : null
  // Запоминаем выведенный вид сразу при отрисовке (так React советует подстраивать состояние под новые свойства).
  if (current && current !== placed) setPlaced(current)
  const view = current?.view ?? null
  /** Новый вид от текущего. zoom — пользователь сам поменял масштаб. */
  const setView = (next: (v: View) => View, how: { animate: boolean; zoom?: boolean }) =>
    setPlaced((p) => {
      const base = resolve(p)
      return { ...base, view: next(base.view), animate: how.animate, zoomed: base.zoomed || !!how.zoom }
    })

  // Запоминаем масштаб, выбранный пользователем, — уже отрисованный, а не промежуточный.
  const zoomToRemember = current?.zoomed ? current.view.s : null
  useEffect(() => {
    if (zoomToRemember !== null) writeZoom(chart.id, landscape, zoomToRemember)
  }, [zoomToRemember, chart.id, landscape])

  const limits = scales(cal, box)

  const local = (e: { clientX: number; clientY: number }) => {
    const r = frame.current!.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }

  const onDown = (e: PointerEvent) => {
    frame.current!.setPointerCapture(e.pointerId)
    gestures.down(e.pointerId, local(e))
  }

  const onMove = (e: PointerEvent) => {
    const g = gestures.move(e.pointerId, local(e))
    if (!g || !view) return
    setView(
      (v) => {
        const panned = { ...v, tx: v.tx + g.dx, ty: v.ty + g.dy }
        return g.kind === 'pinch' ? zoomAt(panned, g.at, g.factor, limits) : panned
      },
      { animate: false, zoom: g.kind === 'pinch' },
    )
  }

  const onUp = (e: PointerEvent) => {
    if (gestures.up(e.pointerId, performance.now()) === 'doubleTap' && view)
      setView((v) => toggleZoom(cal, box, v, active), { animate: true, zoom: true })
  }

  // Колесо и щипок трекпада (ctrl/⌘ + колесо). Свой обработчик, не onWheel: React вешает его пассивным,
  // и тогда нельзя запретить браузеру масштабировать всю страницу. Safari присылает щипок трекпада
  // отдельными событиями gesture* — их тоже гасим, масштаб схемы им не управляется.
  const onWheel = useEffectEvent((e: WheelEvent) => {
    e.preventDefault()
    if (!view) return
    const at = local(e)
    if (e.ctrlKey || e.metaKey)
      setView((v) => zoomAt(v, at, Math.exp(-e.deltaY * 0.01), limits), { animate: false, zoom: true })
    else setView((v) => ({ ...v, tx: v.tx - e.deltaX, ty: v.ty - e.deltaY }), { animate: false })
  })
  useEffect(() => {
    const el = frame.current!
    const wheel = (e: WheelEvent) => onWheel(e)
    const block = (e: Event) => e.preventDefault()
    el.addEventListener('wheel', wheel, { passive: false })
    el.addEventListener('gesturestart', block)
    el.addEventListener('gesturechange', block)
    return () => {
      el.removeEventListener('wheel', wheel)
      el.removeEventListener('gesturestart', block)
      el.removeEventListener('gesturechange', block)
    }
  }, [])

  const backToRow = () => {
    gestures.forgetTap()
    setView((v) => placeRow(cal, box, active, v.s), { animate: true })
  }

  const away = view !== null && isAway(cal, box, view, active)

  // Нижний край мазка на экране — для нити. Линия под рядом рисуется на 2 px ниже строки (см. Layers).
  const row = active === DONE ? null : rowBox(cal, active)
  const bandY = view && row ? (row.top + row.height + 2) * view.s + view.ty : null
  useLayoutEffect(() => {
    if (!onBand) return
    // Пока CSS сдвигает слой, целевая координата ещё не совпадает с видимой линией.
    const box = frame.current!
    const layer = current?.animate && box.querySelector('.chart-layer')
    const line = layer && layer.querySelector('.chart-thread')
    if (!line || !layer) {
      onBand(bandY)
      return
    }
    let raf: number
    const follow = () => {
      if (layer.getAnimations().some((a) => a.playState === 'running')) {
        onBand(line.getBoundingClientRect().top - box.getBoundingClientRect().top)
        raf = requestAnimationFrame(follow)
      } else {
        onBand(bandY)
      }
    }
    follow()
    return () => cancelAnimationFrame(raf)
  }, [bandY, current, onBand, image])

  return (
    <div
      ref={frame}
      className="chart-view chart-sheet"
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={(e) => gestures.cancel(e.pointerId)}
    >
      {view && image !== 'loading' && (
        <div
          className="chart-layer"
          style={{
            width: cal.image.width,
            height: cal.image.height,
            transform: `translate(${view.tx}px, ${view.ty}px) scale(${view.s})`,
            transition: current?.animate ? 'transform 260ms cubic-bezier(.2,.7,.2,1)' : 'none',
          }}
        >
          <Layers chart={chart} highlight={highlight} part="under" />
          {image ? (
            <img src={image} width={cal.image.width} height={cal.image.height} draggable={false} alt="" />
          ) : (
            <p className="chart-missing">Картинка схемы не нашлась на устройстве</p>
          )}
          <Layers chart={chart} highlight={highlight} part="over" />
        </div>
      )}
      {away && (
        <button type="button" className="btn-link chart-return" onPointerDown={(e) => e.stopPropagation()} onClick={backToRow}>
          к ряду {active}
        </button>
      )}
    </div>
  )
}

/** Слои подсветки в координатах картинки. Под картинкой — тон и мазок, над ней — затухание и нить. */
export function Layers({ chart, highlight, part }: { chart: ReadyChart; highlight: Highlight; part: 'under' | 'over' }) {
  const id = useId()
  const { calibration: cal, active } = chart
  const { width, height } = cal.image
  if (active === DONE) return null
  const row = rowBox(cal, active)
  const top = row.top
  const bottom = row.top + row.height
  const fade = FADE_ROWS * row.height
  // Слои уходят далеко за края картинки, чтобы при сдвиге и уменьшении не было видно их концов.
  const far = width * 6
  const accent = ACCENTS[chart.accent].hex
  const svg = { width, height, viewBox: `0 0 ${width} ${height}`, className: 'chart-svg', 'aria-hidden': true }

  if (part === 'under')
    return (
      <svg {...svg}>
        {highlight === 'progress' && <rect x={-far} y={bottom} width={far * 3} height={far} fill={accent} opacity={0.12} />}
        <path d={bandPath(active, width, far, top - 2, bottom + 2)} className="chart-band" />
      </svg>
    )

  return (
    <svg {...svg}>
      <defs>
        <linearGradient id={`${id}-up`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className="chart-dim-stop far" />
          <stop offset="1" className="chart-dim-stop near" />
        </linearGradient>
        <linearGradient id={`${id}-down`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className="chart-dim-stop near" />
          <stop offset="1" className="chart-dim-stop far" />
        </linearGradient>
      </defs>
      {highlight === 'focus' && (
        <>
          <rect x={-far} y={-far} width={far * 3} height={far + top - fade} className="chart-dim" />
          <rect x={-far} y={top - fade} width={far * 3} height={fade} fill={`url(#${id}-up)`} />
          <rect x={-far} y={bottom} width={far * 3} height={fade} fill={`url(#${id}-down)`} />
          <rect x={-far} y={bottom + fade} width={far * 3} height={far} className="chart-dim" />
        </>
      )}
      <line x1={-far} x2={far * 2} y1={bottom + 2} y2={bottom + 2} stroke={accent} className="chart-thread" />
    </svg>
  )
}

/** Мазок с чуть волнистыми краями; волна постоянна для ряда. */
function bandPath(row: number, width: number, far: number, y0: number, y1: number): string {
  const STEP = 40
  const wob = (i: number, k: number) => Math.sin(row * 12.9898 + i * 78.233 + k) * 1.5
  const xs: number[] = []
  for (let x = -100; x <= width + 100; x += STEP) xs.push(x)
  const topEdge = xs.map((x, i) => `L${x} ${(y0 + wob(i, 0)).toFixed(1)}`).join(' ')
  const botEdge = [...xs].reverse().map((x, i) => `L${x} ${(y1 + wob(i, 3)).toFixed(1)}`).join(' ')
  return `M${-far} ${y0} ${topEdge} L${far * 2} ${y0} L${far * 2} ${y1} ${botEdge} L${-far} ${y1} Z`
}

function clamp(v: number, min: number, max: number) {
  return Math.min(max, Math.max(min, v))
}
