// Картинка схемы в прокрутке под неподвижной линией посередине: середина окна — точка y на картинке.
// Сверху и снизу — поля в пол-окна, чтобы под линию вставали и крайние строки.
import { type ReactNode, useLayoutEffect, useRef, useState } from 'react'

type Props = {
  url: string
  size: { width: number; height: number }
  /** Масштаб поверх «по ширине окна». */
  zoom: number
  /** Куда прокрутить: точка картинки под серединой окна. Меняется — прокручиваем. */
  target: number
  onY: (y: number) => void
  label: string
  /** Слои в координатах картинки: под ней (мазок) и над ней (сетка, нить). */
  under?: ReactNode
  over?: ReactNode
  /** Неподвижная линия посередине окна. */
  marker?: ReactNode
}

/** Поля по бокам, px: картинка не прилипает к краю. */
const SIDE = 16

export function MarkViewer({ url, size, zoom, target, onY, label, under, over, marker }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const [dims, setDims] = useState({ w: 0, h: 0 })
  const y = useRef(target)

  useLayoutEffect(() => {
    const el = box.current!
    const ro = new ResizeObserver(() => setDims({ w: el.clientWidth, h: el.clientHeight }))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const s = dims.w ? (Math.max(dims.w - SIDE * 2, 50) / size.width) * zoom : 0

  // Новая цель — к ней; новый масштаб или окно — та же точка остаётся под линией.
  useLayoutEffect(() => {
    y.current = target
  }, [target])
  // Своя же прокрутка сюда тоже приходит (цель = текущая точка) — не трогаем scrollTop, иначе iOS гасит инерцию.
  useLayoutEffect(() => {
    const el = box.current!
    if (s && Math.abs(el.scrollTop - y.current * s) >= 0.5) el.scrollTop = y.current * s
  }, [s, target, dims.h])

  return (
    <div className="mark">
      <div
        ref={box}
        className="mark-scroll chart-sheet"
        tabIndex={0}
        role="region"
        aria-label={label}
        onScroll={(e) => {
          if (!s) return
          y.current = Math.min(size.height, Math.max(0, e.currentTarget.scrollTop / s))
          onY(y.current)
        }}
      >
        {s > 0 && (
          <>
            <div style={{ height: dims.h / 2 }} />
            <div className="mark-image" style={{ width: size.width * s, height: size.height * s }}>
              <div className="chart-layer" style={{ width: size.width, height: size.height, transform: `scale(${s})` }}>
                {under}
                <img src={url} width={size.width} height={size.height} draggable={false} alt="" />
                {over}
              </div>
            </div>
            <div style={{ height: dims.h / 2 }} />
          </>
        )}
      </div>
      {/* Середина видимой области без полосы прокрутки — та же, что в расчёте y; линия 2 px — по центру. */}
      {marker && dims.h > 0 && (
        <div className="mark-line" style={{ top: dims.h / 2 - 1 }}>
          {marker}
        </div>
      )}
    </div>
  )
}
