// PROTOTYPE — throwaway. Окна поверх рабочего экрана: меню и «Деталь готова».
import type { CSSProperties, ReactNode } from 'react'
import { Grain } from './art'
import { CHART } from './chart'
import type { WakeStatus } from './shared'
import { Sheep } from './Sheep'
import type { Highlight, Knit } from './store'

/** Лист бумаги с неровным краем на затемнённом фоне. */
export function PaperSheet({ children, onClose, accent, wide }: { children: ReactNode; onClose(): void; accent: string; wide?: boolean }) {
  return (
    <div className="wp-veil" style={{ '--accent': accent } as CSSProperties} onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`wp-sheet ${wide ? 'wide' : ''}`}>
        <svg className="wp-sheet-paper" preserveAspectRatio="none" aria-hidden>
          <rect width="100%" height="100%" fill="#fbf6ea" filter="url(#wp-rough)" />
        </svg>
        <div className="wp-sheet-body">{children}</div>
      </div>
    </div>
  )
}

const HIGHLIGHTS: { key: Highlight; label: string; hint: string }[] = [
  { key: 'focus', label: 'Фокус', hint: 'остальное плавно гаснет' },
  { key: 'progress', label: 'Прогресс', hint: 'провязанное тонировано' },
  { key: 'ruler', label: 'Линейка', hint: 'только мазок и нить' },
]

const WAKE: Record<WakeStatus, string> = {
  on: 'Экран не гаснет',
  off: 'Экран может погаснуть',
  unsupported: 'Экран может погаснуть — отключите автоблокировку',
  error: 'Экран может погаснуть — отключите автоблокировку',
}

function Choice<T extends string>({ value, options, onPick }: { value: T; options: { key: T; label: string; hint?: string }[]; onPick(v: T): void }) {
  return (
    <div className="wp-choice" role="group">
      {options.map((o) => (
        <button key={o.key} className={value === o.key ? 'on' : ''} aria-pressed={value === o.key} onClick={() => onPick(o.key)}>
          <span>{o.label}</span>
          {o.hint && <small>{o.hint}</small>}
        </button>
      ))}
    </div>
  )
}

export function Menu({ knit, wake, onClose, onJump, onBoard }: { knit: Knit; wake: WakeStatus; onClose(): void; onJump(): void; onBoard(): void }) {
  const saved = knit.current.savedAt
  const time = saved ? new Date(saved).toLocaleString('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—'
  return (
    <PaperSheet onClose={onClose} accent={knit.current.accent} wide>
      <div className="wp-sheet-head">
        <b>{knit.current.title}</b>
        <button className="wp-x" onClick={onClose} aria-label="Закрыть">✕</button>
      </div>

      <div className="wp-caps wp-sheet-lbl">Подсветка ряда</div>
      <Choice value={knit.highlight} options={HIGHLIGHTS} onPick={knit.setHighlight} />

      <div className="wp-caps wp-sheet-lbl">Кнопки на планшете</div>
      <Choice
        value={knit.panelSide}
        options={[
          { key: 'left', label: 'Слева' },
          { key: 'right', label: 'Справа' },
        ]}
        onPick={knit.setPanelSide}
      />

      <div className="wp-sheet-links">
        <button onClick={onJump}>Перейти к ряду…</button>
        <button onClick={onBoard}>Мои схемы</button>
      </div>

      <div className="wp-sheet-foot">
        Сохранено на этом устройстве · {time}
        <br />
        {WAKE[wake]} · двойное касание по схеме — вся ширина / крупно
      </div>
    </PaperSheet>
  )
}

export function DoneScreen({ knit, onBoard }: { knit: Knit; onBoard(): void }) {
  return (
    <div className="wp-done" style={{ '--accent': knit.current.accent } as CSSProperties}>
      <div className="wp-caps wp-done-title">{knit.current.title}</div>
      <Sheep progress={1} color={knit.current.accent} width={320} />
      <strong>Деталь готова</strong>
      <span>Все ряды до {CHART.lastPrinted}-го провязаны</span>
      <div className="wp-done-acts">
        <button className="wp-btn" onClick={onBoard}>К моим схемам</button>
        <button className="wp-link" onClick={knit.back}>Вернуться к {CHART.lastPrinted}-му</button>
      </div>
      <Grain />
    </div>
  )
}
