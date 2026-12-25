// Лист бумаги с неровным краем поверх экрана. Нативный <dialog>: фокус внутри, Esc закрывает, фон не кликается.
// Поле с data-autofocus получает фокус при открытии.
import { type ReactNode, useLayoutEffect, useRef } from 'react'
import { type AccentId } from '../../model/types.ts'
import { accentVars } from '../../style/palette.ts'
import { ROUGH } from '../../style/PaperDefs.tsx'
import './sheets.css'

/** accent — цвет схемы; у листов доски (изделие, резервная копия) его нет — тушь. */
type Props = { label: string; accent?: AccentId; wide?: boolean; onClose: () => void; children: ReactNode }

export function PaperSheet({ label, accent, wide, onClose, children }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  /** Касание началось на затемнении, а не на листе. */
  const downOnVeil = useRef(false)
  useLayoutEffect(() => {
    const d = dialog.current!
    d.showModal()
    // autoFocus React-а срабатывает до showModal, пока диалог скрыт, — фокусируем сами.
    const first = d.querySelector<HTMLElement>('[data-autofocus]')
    first?.focus()
    if (first instanceof HTMLInputElement) first.select()
    return () => d.close()
  }, [])
  return (
    <dialog
      ref={dialog}
      className={`sheet ${wide ? 'wide' : ''}`}
      style={accentVars(accent)}
      aria-label={label}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      // Браузер может закрыть диалог и без cancel (повторный Esc, «назад» на Android) — держим состояние в согласии.
      // Событие close приходит позже; от нашего же close() при перемонтировании (StrictMode) диалог уже снова открыт.
      onClose={() => {
        if (!dialog.current?.open) onClose()
      }}
      // Касание мимо листа закрывает его — по click, а не pointerdown: иначе на iOS click после снятия
      // листа достался бы кнопке под пальцем (клубок шагнул бы на ряд).
      onPointerDown={(e) => {
        downOnVeil.current = e.target === e.currentTarget
      }}
      onClick={(e) => {
        if (downOnVeil.current && e.target === e.currentTarget) onClose()
      }}
    >
      <svg className="sheet-paper" preserveAspectRatio="none" aria-hidden>
        <rect width="100%" height="100%" fill="var(--sheet)" filter={ROUGH} />
      </svg>
      <div className="sheet-body">{children}</div>
    </dialog>
  )
}
