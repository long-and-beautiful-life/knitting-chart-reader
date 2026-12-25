// Меню рабочего экрана: подсветка ряда, сторона колонки, переходы и строка о сохранении.
import { useId } from 'react'
import { type AccentId, type ColumnSide, type Highlight } from '../../model/types.ts'
import { savedLine } from '../labels.ts'
import { PaperSheet } from './PaperSheet.tsx'

const HIGHLIGHT_OPTIONS: Option<Highlight>[] = [
  { key: 'focus', label: 'Фокус', hint: 'остальное плавно гаснет' },
  { key: 'progress', label: 'Прогресс', hint: 'провязанное тонировано' },
  { key: 'ruler', label: 'Линейка', hint: 'только мазок и нить' },
]
const SIDE_OPTIONS: Option<ColumnSide>[] = [
  { key: 'left', label: 'Слева' },
  { key: 'right', label: 'Справа' },
]

type Option<T> = { key: T; label: string; hint?: string }

function Choice<T extends string>({ label, value, options, onPick }: { label: string; value: T; options: Option<T>[]; onPick: (v: T) => void }) {
  const id = useId()
  return (
    <>
      <div id={id} className="caps sheet-lbl">
        {label}
      </div>
      <div className="sheet-choice" role="group" aria-labelledby={id}>
      {options.map((o) => (
        <button key={o.key} type="button" className={value === o.key ? 'on' : ''} aria-pressed={value === o.key} onClick={() => onPick(o.key)}>
          <span>{o.label}</span>
          {o.hint && <small>{o.hint}</small>}
        </button>
      ))}
      </div>
    </>
  )
}

type Props = {
  title: string
  accent: AccentId
  highlight: Highlight
  columnSide: ColumnSide
  savedAt: string | null
  saveError: boolean
  /** Гаснет ли экран — ROW-11; пока строки нет. */
  wake?: string
  onHighlight: (h: Highlight) => void
  onColumnSide: (s: ColumnSide) => void
  onJump: () => void
  /** Лист «Схема»: название, изделие, удаление. */
  onChart: () => void
  /** Переразметка: сетка легла не так — отметить строки заново. */
  onRecalibrate: () => void
  onBoard: () => void
  onClose: () => void
}

export function Menu(p: Props) {
  return (
    <PaperSheet label="Меню" accent={p.accent} wide onClose={p.onClose}>
      <div className="sheet-head">
        <b>{p.title}</b>
        <button type="button" className="sheet-x" onClick={p.onClose} aria-label="Закрыть">
          ✕
        </button>
      </div>

      <Choice label="Подсветка ряда" value={p.highlight} options={HIGHLIGHT_OPTIONS} onPick={p.onHighlight} />

      <Choice label="Кнопки на планшете" value={p.columnSide} options={SIDE_OPTIONS} onPick={p.onColumnSide} />

      <div className="sheet-links">
        <button type="button" onClick={p.onJump}>
          Перейти к ряду…
        </button>
        <button type="button" onClick={p.onChart}>
          Схема…
        </button>
        <button type="button" onClick={p.onRecalibrate}>
          Переразметить схему…
        </button>
        <button type="button" onClick={p.onBoard}>
          Мои схемы
        </button>
      </div>

      <div className={`sheet-foot ${p.saveError ? 'error' : ''}`}>
        {savedLine(p.savedAt, p.saveError)}
        <br />
        {p.wake ? `${p.wake} · ` : ''}двойное касание по схеме — вся ширина / крупно
      </div>
    </PaperSheet>
  )
}
