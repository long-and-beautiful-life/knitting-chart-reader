// Рабочий экран «шерстяной плакат»: альбом — схема и колонка сбоку (сторона настраивается), портрет — номер сверху,
// клубок снизу. От клубка к мазку тянется нить, овца показывает провязанное.
import { useLayoutEffect, useRef, useState } from 'react'
import { progress } from '../model/rows.ts'
import { type ReadyChart, type ColumnSide, DONE, type Highlight, type Project } from '../model/types.ts'
import { ACCENTS, accentVars } from '../style/palette.ts'
import { BackArrow } from './art/BackArrow.tsx'
import { BigNumber } from './art/BigNumber.tsx'
import { Sheep } from './art/Sheep.tsx'
import { BallLabel, YarnBall } from './art/YarnBall.tsx'
import { ChartView } from './ChartView.tsx'
import { ballLabel, chartTitle, progressLabel, rowNote } from './labels.ts'
import { Thread } from './Thread.tsx'
import { type Point, type Rect, randomThreadShape, threadEnds, type ThreadLayout } from './thread.ts'
import { useLandscape, useShortLandscape } from './useLandscape.ts'
import './work.css'

type Props = {
  chart: ReadyChart
  project?: Project
  highlight: Highlight
  columnSide: ColumnSide
  onForward: () => void
  onBack: () => void
  /** Касание номера — «Перейти к ряду». */
  onJump: () => void
  /** Кнопка ☰ — меню. */
  onMenu: () => void
  /** «← Мои схемы» — прямо на доску, без меню. */
  onBoard: () => void
}

export function WorkScreen({ chart, project, highlight, columnSide, onForward, onBack, onJump, onMenu, onBoard }: Props) {
  const landscape = useLandscape()
  // Телефон боком: овцы нет, номер и клубок мельче — иначе клубок уходит под край (решение владелицы, ROW-26).
  const compact = useShortLandscape()
  const layout: ThreadLayout = landscape ? columnSide : 'portrait'
  const { active, calibration: cal } = chart
  const done = active === DONE
  const accent = ACCENTS[chart.accent]

  const root = useRef<HTMLElement>(null)
  const chartBox = useRef<HTMLDivElement>(null)
  const ball = useRef<HTMLButtonElement>(null)
  // При прокрутке нить может временно исчезать, поэтому форму держит экран.
  const [shape] = useState(randomThreadShape)
  const [bandY, setBandY] = useState<number | null>(null)
  const [spots, setSpots] = useState<{ chart: Rect; ball: Point } | null>(null)

  // Где схема и клубок на экране. Меряем в колбэке ResizeObserver (он срабатывает и сразу при подписке, до отрисовки);
  // переподписка на смену раскладки и схемы — места меняются без смены размеров (колонка слева/справа, перенос заголовка).
  useLayoutEffect(() => {
    const measure = () => {
      const r = root.current!.getBoundingClientRect()
      const c = chartBox.current!.getBoundingClientRect()
      const b = ball.current!.getBoundingClientRect()
      setSpots({
        chart: { left: c.left - r.left, top: c.top - r.top, right: c.right - r.left, bottom: c.bottom - r.top },
        ball: { x: b.left + b.width / 2 - r.left, y: b.top - r.top },
      })
    }
    const ro = new ResizeObserver(measure)
    for (const el of [root.current!, chartBox.current!, ball.current!]) ro.observe(el)
    return () => ro.disconnect()
  }, [layout, chart.id])

  const ends = spots && threadEnds({ layout, ...spots, bandY })

  const title = (
    <div className="work-head">
      <div className="work-head-main">
        <button type="button" className="btn-up work-up" onClick={onBoard}>
          ← Мои схемы
        </button>
        <span className="caps work-title">{chartTitle(chart, project)}</span>
      </div>
      <button type="button" className="work-menu" onClick={onMenu} aria-label="Меню">
        ☰
      </button>
    </div>
  )
  const number = (
    <div className="work-number">
      <button
        type="button"
        className="work-num"
        onClick={onJump}
        aria-label={done ? 'Готово, перейти к ряду' : `Ряд ${active}, перейти к ряду`}
      >
        <span className="caps work-lbl">Ряд</span>
        <span key={String(active)} className="work-stamp" data-testid="row">
          {done ? (
            <span className="work-done-word">Готово</span>
          ) : (
            <BigNumber value={String(active)} color={accent.hex} height={compact ? 64 : landscape ? 104 : 60} />
          )}
        </span>
      </button>
      <div className="work-note">{rowNote(cal, active)}</div>
    </div>
  )
  const sheep = (
    <div className="work-sheep">
      <Sheep progress={progress(cal, active)} color={accent.hex} width={landscape ? 200 : 118} />
      <div className="work-cap">{progressLabel(cal, active)}</div>
    </div>
  )
  const actions = (
    <div className="work-acts">
      <button type="button" className="work-back" onClick={onBack} disabled={active === cal.firstRow} aria-label="Назад">
        <BackArrow size={compact ? 44 : landscape ? 56 : 52} />
        <span className="caps">назад</span>
      </button>
      <button type="button" ref={ball} className="work-ball" onClick={onForward} disabled={done}
        aria-label={done ? 'Готово' : `Дальше, ${ballLabel(cal, active)}`}
      >
        <YarnBall color={accent.ball} size={compact ? 96 : landscape ? 136 : 104}>
          <BallLabel title={done ? 'ГОТОВО' : 'ДАЛЬШЕ'} sub={ballLabel(cal, active) || undefined} />
        </YarnBall>
      </button>
    </div>
  )
  const chartView = (
    <div ref={chartBox} className="work-chart">
      <ChartView chart={chart} highlight={highlight} landscape={landscape} onBand={setBandY} />
    </div>
  )

  return (
    <main
      ref={root}
      className={`work ${landscape ? 'land' : 'port'} ${compact ? 'compact' : ''} ${layout === 'left' ? 'left' : ''}`}
      style={accentVars(chart.accent)}
      aria-label="Рабочий экран"
    >
      {landscape ? (
        <>
          {chartView}
          <aside className="work-col">
            {title}
            {number}
            {!compact && sheep}
            {actions}
          </aside>
        </>
      ) : (
        <>
          {title}
          <div className="work-info">
            {number}
            {sheep}
          </div>
          {chartView}
          {actions}
        </>
      )}
      {ends && active !== DONE && <Thread shape={shape} row={active} ends={ends} portrait={!landscape} color={accent.hex} />}
    </main>
  )
}
