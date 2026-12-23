// PROTOTYPE — throwaway. Рабочий экран «шерстяной плакат»: альбом — колонка сбоку, портрет — номер сверху, клубок снизу.
import { type CSSProperties, useLayoutEffect, useRef, useState } from 'react'
import { BackArrow, BigNumber, YarnBall } from './art'
import { CHART, DONE, pairsDone, progress, ROW_COUNT } from './chart'
import { ChartView } from './ChartView'
import { BallLabel } from './Gallery'
import { stepLabel, type WakeStatus } from './shared'
import { Sheep } from './Sheep'
import type { Knit } from './store'
import { Thread } from './Thread'

type Props = { knit: Knit; wake: WakeStatus; landscape: boolean; onMenu(): void; onJump(): void }
type Geo = { from: { x: number; y: number }; to: { x: number; y: number }; dir: number }

export function WorkScreen({ knit, landscape, onMenu, onJump }: Props) {
  const a = knit.current.active
  const done = a === DONE
  const left = landscape && knit.panelSide === 'left'
  const root = useRef<HTMLDivElement>(null)
  const chartBox = useRef<HTMLDivElement>(null)
  const ball = useRef<HTMLButtonElement>(null)
  const [band, setBand] = useState<{ y: number } | null>(null)
  const [geo, setGeo] = useState<Geo | null>(null)
  const [tick, setTick] = useState(0)

  useLayoutEffect(() => {
    const ro = new ResizeObserver(() => setTick((n) => n + 1))
    ro.observe(root.current!)
    return () => ro.disconnect()
  }, [])

  useLayoutEffect(() => {
    if (!band || !root.current || !chartBox.current || !ball.current) return setGeo(null)
    const r = root.current.getBoundingClientRect()
    const c = chartBox.current.getBoundingClientRect()
    const b = ball.current.getBoundingClientRect()
    // Схема лежит слева от клубка, кроме альбома с колонкой слева.
    const dir = left ? 1 : -1
    const edgeX = (left ? c.left : c.right) - r.left
    let y = c.top - r.top + band.y
    const outside = y < c.top - r.top || y > c.bottom - r.top
    // В портрете схема посреди экрана: уводить нить за её край некуда — прячем, пока ряд вне схемы.
    if (outside && !landscape) return setGeo(null)
    if (y < c.top - r.top) y = c.top - r.top - 40
    if (y > c.bottom - r.top) y = c.bottom - r.top + 40
    setGeo({ from: { x: b.left - r.left + b.width / 2, y: b.top - r.top + 6 }, to: { x: edgeX, y }, dir })
  }, [band, left, landscape, tick])

  const style = { '--accent': knit.current.accent } as CSSProperties
  const number = (
    <button className="ws-num" onClick={onJump} aria-label="Перейти к ряду">
      <span className="wp-caps ws-lbl">Ряд</span>
      <span key={String(a)} className="ws-stamp">
        {done ? <span className="ws-done-word">Готово</span> : <BigNumber value={String(a)} color={knit.current.accent} height={landscape ? 104 : 60} />}
      </span>
    </button>
  )
  const sub = <div className="ws-sub">{done ? 'деталь готова' : a >= CHART.lastPrinted ? 'последний ряд' : `и ${a + 1}-й изнаночный`}</div>
  const sheep = (
    <div className="ws-sheep">
      <Sheep progress={progress(a)} color={knit.current.accent} width={landscape ? 200 : 118} />
      <div className="ws-cap">
        связано {pairsDone(a)} из {ROW_COUNT} пар
      </div>
    </div>
  )
  const title = (
    <div className="ws-head">
      <span className="wp-caps ws-title">{knit.current.title}</span>
      <button className="ws-menu" onClick={onMenu} aria-label="Меню">☰</button>
    </div>
  )
  const actions = (
    <div className="ws-acts">
      <button className="ws-back" onClick={knit.back} disabled={a === CHART.firstPrinted} aria-label="Назад">
        <BackArrow size={landscape ? 56 : 52} />
        <span className="wp-caps">назад</span>
      </button>
      <button ref={ball} className="ws-ball" onClick={knit.forward} disabled={done} aria-label="Дальше">
        <YarnBall color={knit.current.accent} size={landscape ? 136 : 96}>
          <BallLabel title={done ? 'ГОТОВО' : 'ДАЛЬШЕ'} sub={done ? undefined : stepLabel(a)} />
        </YarnBall>
      </button>
    </div>
  )
  const chart = (
    <div ref={chartBox} className="ws-chart">
      <ChartView
        active={a}
        highlight={knit.highlight}
        accent={knit.current.accent}
        onBand={setBand}
        anchor={0.62}
        initialZoom={landscape ? 'fit' : 'readable'}
        zoomKey={landscape ? 'PROTOTYPE-wool-zoom-L' : 'PROTOTYPE-wool-zoom-P'}
        className="ws-chart-view"
      />
    </div>
  )

  return (
    <div ref={root} className={`ws ${landscape ? 'land' : 'port'} ${left ? 'left' : ''}`} style={style}>
      {knit.saveError && <div className="ws-save-error">Не удалось сохранить — ряд может потеряться после закрытия</div>}
      {landscape ? (
        <>
          {chart}
          <aside className="ws-col">
            {title}
            {number}
            {sub}
            {sheep}
            {actions}
          </aside>
        </>
      ) : (
        <>
          {title}
          <div className="ws-info">
            <div>
              {number}
              {sub}
            </div>
            {sheep}
          </div>
          {chart}
          {actions}
        </>
      )}
      {geo && !done && <Thread from={geo.from} to={geo.to} dir={geo.dir} up={!landscape} color={knit.current.accent} />}
    </div>
  )
}
