// Разметка схемы: нижняя строка и её номер → верхняя строка и её номер → проверка сетки и мазка.
import { type CSSProperties, useEffect, useRef, useState } from 'react'
import { rowBox, rowCount } from '../model/rows.ts'
import type { Calibration, Chart, Project } from '../model/types.ts'
import { ACCENTS, accentVars, INK } from '../style/palette.ts'
import { BigNumber } from '../work/art/BigNumber.tsx'
import { Layers } from '../work/ChartView.tsx'
import { chartTitle } from '../work/labels.ts'
import { useChartImage } from '../work/useChartImage.ts'
import { calibrationFrom } from './calibrate.ts'
import { MarkViewer } from './MarkViewer.tsx'
import './upload.css'

type Props = { chart: Chart; project?: Project; onBack: () => void; onDone: (cal: Calibration) => void }
type Size = { width: number; height: number }
type Step = 'bottom' | 'top' | 'check'

const ZOOMS = [1, 2, 4]

export function CalibrateScreen({ chart, project, onBack, onDone }: Props) {
  const url = useChartImage(chart.imageId)
  const [size, setSize] = useState<Size | null>(null)
  const [broken, setBroken] = useState(false)
  const title = chartTitle(chart, project)

  // Размер картинки — после загрузки, в колбэке.
  useEffect(() => {
    if (typeof url !== 'string') return
    const img = new Image()
    img.onload = () => setSize({ width: img.naturalWidth, height: img.naturalHeight })
    img.onerror = () => setBroken(true)
    img.src = url
    return () => {
      img.onload = null
      img.onerror = null
    }
  }, [url])

  return (
    <main className="upload calibrate" aria-label={`Разметка: ${title}`} style={accentVars(chart.accent) as CSSProperties}>
      <header className="upload-head">
        <button type="button" className="caps board-up" onClick={onBack}>
          ← Мои схемы
        </button>
        <h1 aria-label={title}>
          <BigNumber value={title} color={INK} height={36} />
        </h1>
      </header>
      {(url === null || broken) && <p className="upload-error">Картинка схемы не нашлась на устройстве или не открылась</p>}
      {typeof url === 'string' && size && <Steps chart={chart} url={url} size={size} onDone={onDone} />}
    </main>
  )
}

function Steps({ chart, url, size, onDone }: { chart: Chart; url: string; size: Size; onDone: (cal: Calibration) => void }) {
  const old = chart.calibration
  const [step, setStep] = useState<Step>('bottom')
  // Середины строк на картинке; при переразметке — по старой сетке.
  const [bottomY, setBottomY] = useState(() => (old ? rowBox(old, old.firstRow).top + rowBox(old, old.firstRow).height / 2 : size.height * 0.97))
  const [topY, setTopY] = useState(() => (old ? rowBox(old, old.lastRow).top + rowBox(old, old.lastRow).height / 2 : size.height * 0.03))
  const [bottomRow, setBottomRow] = useState(old ? String(old.firstRow) : '1')
  const [topRow, setTopRow] = useState(old ? String(old.lastRow) : '')
  // Шаг больше 2 на практике не встречается; переразметка такой схемы начнётся с «каждая строка».
  const [everyOther, setEveryOther] = useState(old ? old.step === 2 : false)
  // На телефоне по ширине окна строки в пару пикселей — начинаем крупнее.
  const [zoom, setZoom] = useState(() => (window.innerWidth < 600 ? 2 : 1))
  const [error, setError] = useState<string | null>(null)
  const [checkRow, setCheckRow] = useState<number | null>(null)
  // Новый шаг — фокус на его заголовок: кнопка, которой перешли, исчезла.
  const heading = useRef<HTMLHeadingElement>(null)
  const firstStep = useRef(true)
  useEffect(() => {
    if (firstStep.current) firstStep.current = false
    else heading.current?.focus()
  }, [step])
  const go = (next: Step) => {
    setError(null)
    setStep(next)
  }

  const result = calibrationFrom(size, { y: bottomY, row: Number(bottomRow) }, { y: topY, row: Number(topRow) }, everyOther ? 2 : 1)
  const cal = result.ok ? result.cal : null
  const accent = ACCENTS[chart.accent].hex
  const digits = (v: string) => v.replace(/\D/g, '').slice(0, 5)

  const toCheck = () => {
    if (!result.ok) return setError(result.error)
    setError(null)
    const mid = result.cal.firstRow + Math.floor(rowCount(result.cal) / 2) * result.cal.step
    setCheckRow(mid)
    go('check')
  }

  const row = cal && checkRow !== null ? Math.min(cal.lastRow, Math.max(cal.firstRow, checkRow)) : null
  const box = cal && row !== null ? rowBox(cal, row) : null
  const viewer =
    step === 'check' && cal && row !== null && box ? (
      <MarkViewer
        key="check"
        url={url}
        size={size}
        zoom={zoom}
        target={box.top + box.height / 2}
        onY={() => {}}
        label="Схема с сеткой строк"
        under={<Layers chart={{ ...chart, calibration: cal, active: row }} highlight="ruler" part="under" />}
        over={
          <>
            <Grid cal={cal} color={accent} />
            <Layers chart={{ ...chart, calibration: cal, active: row }} highlight="ruler" part="over" />
          </>
        }
      />
    ) : (
      <MarkViewer
        key={step}
        url={url}
        size={size}
        zoom={zoom}
        target={step === 'bottom' ? bottomY : topY}
        onY={step === 'bottom' ? setBottomY : setTopY}
        label={step === 'bottom' ? 'Схема: прокрутите к нижней строке' : 'Схема: прокрутите к верхней строке'}
        marker={<span className="caps mark-tag">{step === 'bottom' ? 'середина нижней строки' : 'середина верхней строки'}</span>}
      />
    )

  return (
    <div className="calibrate-body">
      <div className="calibrate-view">
        {viewer}
        <div className="calibrate-zoom" role="group" aria-label="Масштаб">
          {ZOOMS.map((z) => (
            <button key={z} type="button" className={zoom === z ? 'on' : ''} aria-pressed={zoom === z} onClick={() => setZoom(z)}>
              ×{z}
            </button>
          ))}
        </div>
      </div>

      <form
        className="calibrate-panel"
        onSubmit={(e) => {
          e.preventDefault()
          if (step === 'bottom') go('top')
          else if (step === 'top') toCheck()
          else if (cal) onDone(cal)
        }}
      >
        <p className="caps upload-lbl">Шаг {step === 'bottom' ? 1 : step === 'top' ? 2 : 3} из 3</p>
        {step === 'bottom' && (
          <>
            <h2 ref={heading} tabIndex={-1}>
              Нижняя строка
            </h2>
            <p className="upload-text">Прокрутите схему так, чтобы линия легла на середину самой нижней строки. Введите её номер.</p>
            <label className="caps upload-lbl" htmlFor="cal-bottom">
              Номер нижней строки
            </label>
            <input id="cal-bottom" className="calibrate-num" inputMode="numeric" autoComplete="off" value={bottomRow} onChange={(e) => setBottomRow(digits(e.target.value))} />
          </>
        )}
        {step === 'top' && (
          <>
            <h2 ref={heading} tabIndex={-1}>
              Верхняя строка
            </h2>
            <p className="upload-text">Теперь — середина самой верхней строки и её номер.</p>
            <label className="caps upload-lbl" htmlFor="cal-top">
              Номер верхней строки
            </label>
            <input
              id="cal-top"
              className="calibrate-num"
              inputMode="numeric"
              autoComplete="off"
              value={topRow}
              aria-describedby={error ? 'cal-error' : undefined}
              onChange={(e) => {
                setTopRow(digits(e.target.value))
                setError(null)
              }}
            />
            <label className="calibrate-check">
              <input
                type="checkbox"
                checked={everyOther}
                onChange={(e) => {
                  setEveryOther(e.target.checked)
                  setError(null)
                }}
              />
              <span>
                Номера через один (1, 3, 5…)
                <small>На схеме только лицевые ряды; изнаночный вяжется по той же строке</small>
              </span>
            </label>
          </>
        )}
        {step === 'check' && cal && row !== null && box && (
          <>
            <h2 ref={heading} tabIndex={-1}>
              Проверка
            </h2>
            <p className="upload-text">Линии сетки должны лечь между строками по всей схеме. Подвигайте мазок по строкам.</p>
            <label className="caps upload-lbl" htmlFor="cal-row">
              Строка {row}
            </label>
            <input
              id="cal-row"
              type="range"
              className="calibrate-range"
              min={cal.firstRow}
              max={cal.lastRow}
              step={cal.step}
              value={row}
              onChange={(e) => setCheckRow(Number(e.target.value))}
            />
            <p className="upload-hint">
              {rowCount(cal)} строк · ряды {cal.firstRow}–{cal.lastRow} · строка {box.height.toFixed(1).replace('.', ',')} px
            </p>
          </>
        )}
        {error && (
          <p id="cal-error" className="upload-error" role="alert">
            {error}
          </p>
        )}
        <div className="calibrate-acts">
          {step !== 'bottom' && (
            <button type="button" className="btn-link" onClick={() => go(step === 'check' ? 'top' : 'bottom')}>
              Назад
            </button>
          )}
          <button type="submit" className="btn-pill" disabled={step === 'bottom' ? bottomRow === '' : step === 'top' ? topRow === '' : false}>
            {step === 'check' ? `Готово — вязать с ряда ${cal?.firstRow}` : 'Дальше'}
          </button>
        </div>
      </form>
    </div>
  )
}

/** Границы строк поверх картинки — видно, совпала ли сетка по всей схеме. */
function Grid({ cal, color }: { cal: Calibration; color: string }) {
  const n = rowCount(cal)
  const h = (cal.grid.bottom - cal.grid.top) / n
  const lines = Array.from({ length: n + 1 }, (_, i) => cal.grid.bottom - i * h)
  return (
    <svg className="chart-svg" width={cal.image.width} height={cal.image.height} viewBox={`0 0 ${cal.image.width} ${cal.image.height}`} aria-hidden>
      {lines.map((y, i) => (
        <line key={i} x1={cal.grid.left} x2={cal.grid.right} y1={y} y2={y} stroke={color} strokeWidth={1} opacity={0.55} vectorEffect="non-scaling-stroke" />
      ))}
    </svg>
  )
}
