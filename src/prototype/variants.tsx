// PROTOTYPE — throwaway. Рабочий экран: A — портрет (телефон), B — альбом (планшет на подставке).
import { useState } from 'react'
import { CHART, DONE } from './chart'
import { ChartView } from './ChartView'
import { JumpDialog, pairLabel, rowLabel, type WakeStatus } from './shared'
import type { Highlight, Knit } from './store'

type VProps = { knit: Knit; wake: WakeStatus }

const HIGHLIGHTS: { key: Highlight; label: string; hint: string }[] = [
  { key: 'focus', label: 'Фокус', hint: 'остальное плавно гаснет' },
  { key: 'progress', label: 'Прогресс', hint: 'провязанное тонировано' },
  { key: 'ruler', label: 'Линейка', hint: 'только полоса' },
]

function useSheets(knit: Knit, wake: WakeStatus) {
  const [open, setOpen] = useState<'jump' | 'menu' | null>(null)
  const close = () => setOpen(null)
  const sheet =
    open === 'jump' ? (
      <JumpDialog knit={knit} onClose={close} />
    ) : open === 'menu' ? (
      <Menu knit={knit} wake={wake} onClose={close} onJump={() => setOpen('jump')} />
    ) : null
  return { openJump: () => setOpen('jump'), openMenu: () => setOpen('menu'), sheet }
}

function Menu({ knit, wake, onClose, onJump }: VProps & { onClose: () => void; onJump: () => void }) {
  const time = knit.current.savedAt ? new Date(knit.current.savedAt).toLocaleString('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—'
  const w = { on: 'Экран не гаснет', off: 'Экран может погаснуть', unsupported: 'Экран может погаснуть — отключите автоблокировку', error: 'Экран может погаснуть — отключите автоблокировку' }[wake]
  return (
    <div className="p-modal-backdrop" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="p-sheet">
        <div className="p-sheet-head">
          <div>
            <b>{knit.current.title}</b>
          </div>
          <button className="p-icon" onClick={onClose} aria-label="Закрыть">✕</button>
        </div>

        <div className="p-sheet-label">Подсветка ряда</div>
        <div className="p-seg wide" role="group">
          {HIGHLIGHTS.map((h) => (
            <button key={h.key} className={knit.highlight === h.key ? 'on' : ''} onClick={() => knit.setHighlight(h.key)}>
              {h.label}
              <small>{h.hint}</small>
            </button>
          ))}
        </div>

        <div className="p-sheet-label">Кнопки на планшете</div>
        <div className="p-seg wide" role="group">
          <button className={knit.panelSide === 'left' ? 'on' : ''} onClick={() => knit.setPanelSide('left')}>Слева</button>
          <button className={knit.panelSide === 'right' ? 'on' : ''} onClick={() => knit.setPanelSide('right')}>Справа</button>
        </div>

        <button className="p-sheet-row" onClick={onJump}>Перейти к ряду…</button>

        <div className="p-sheet-foot">
          Сохранено на этом устройстве · {time}
          <br />
          {w} · двойное касание по схеме — вся ширина / крупно
        </div>
      </div>
    </div>
  )
}

function SaveError({ knit }: { knit: Knit }) {
  if (!knit.saveError) return null
  return <div className="p-save-error">Не удалось сохранить — ряд может потеряться после закрытия</div>
}

function DoneBanner({ knit }: { knit: Knit }) {
  if (knit.current.active !== DONE) return null
  return (
    <div className="p-done">
      <strong>Деталь готова</strong>
      <span>Все ряды до {CHART.lastPrinted}-го провязаны</span>
      <button onClick={knit.back}>Вернуться к {CHART.lastPrinted}-му</button>
    </div>
  )
}

/** Номер ряда: вспыхивает при каждой смене (key = active). */
function RowNumber({ knit, className, onClick }: { knit: Knit; className: string; onClick: () => void }) {
  const a = knit.current.active
  return (
    <button className={className} onClick={onClick} aria-label="Перейти к ряду">
      <span key={String(a)} className="p-flash">{rowLabel(a)}</span>
      <small>{a === DONE ? '' : pairLabel(a)}</small>
    </button>
  )
}

export function VariantA({ knit, wake }: VProps) {
  const { openJump, openMenu, sheet } = useSheets(knit, wake)
  const a = knit.current.active
  return (
    <div className="va">
      <header className="va-top">
        <button className="p-icon" onClick={openMenu} aria-label="Меню">☰</button>
        <RowNumber knit={knit} className="va-row" onClick={openJump} />
        <span className="p-icon-spacer" />
      </header>
      <SaveError knit={knit} />
      <ChartView active={a} highlight={knit.highlight} accent={knit.current.accent} anchor={0.62} initialZoom="readable" zoomKey="PROTOTYPE-kcr-zoom-A" className="va-chart" />
      <footer className="va-bottom">
        <button className="btn-back" onClick={knit.back} disabled={a === CHART.firstPrinted} aria-label="Назад">▼</button>
        <button className="btn-fwd" onClick={knit.forward} disabled={a === DONE}>
          {a === DONE ? 'Готово' : a >= CHART.lastPrinted ? `${a}-й провязан` : `${a}–${a + 1} провязаны`}
          <span className="btn-fwd-arrow">▲</span>
        </button>
      </footer>
      <DoneBanner knit={knit} />
      {sheet}
    </div>
  )
}

export function VariantB({ knit, wake }: VProps) {
  const { openJump, openMenu, sheet } = useSheets(knit, wake)
  const a = knit.current.active
  return (
    <div className={`vb ${knit.panelSide === 'left' ? 'left' : ''}`}>
      <ChartView active={a} highlight={knit.highlight} accent={knit.current.accent} anchor={0.62} initialZoom="fit" zoomKey="PROTOTYPE-kcr-zoom-B" className="vb-chart" />
      <aside className="vb-panel">
        <div className="vb-panel-top">
          <button className="p-icon" onClick={openMenu} aria-label="Меню">☰</button>
        </div>
        <RowNumber knit={knit} className="vb-num" onClick={openJump} />
        <button className="vb-fwd" onClick={knit.forward} disabled={a === DONE}>
          <span className="vb-arrow">▲</span>
          <span>{a === DONE ? 'Готово' : 'Дальше'}</span>
          {a !== DONE && a < CHART.lastPrinted && <small>к {a + 2}-му</small>}
        </button>
        <button className="vb-back" onClick={knit.back} disabled={a === CHART.firstPrinted}>
          ▼ Назад{a !== DONE && a > CHART.firstPrinted ? ` к ${a - 2}-му` : ''}
        </button>
      </aside>
      <SaveError knit={knit} />
      <DoneBanner knit={knit} />
      {sheet}
    </div>
  )
}
