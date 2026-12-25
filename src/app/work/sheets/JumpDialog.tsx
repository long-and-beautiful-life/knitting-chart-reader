// «Перейти к ряду»: ввод номера с подсказкой, какой ряд откроется.
import { useState } from 'react'
import { type AccentId, type Active, type Calibration, DONE } from '../../model/types.ts'
import { jumpTarget } from '../jump.ts'
import { PaperSheet } from './PaperSheet.tsx'

type Props = { cal: Calibration; active: Active; accent: AccentId; onJump: (row: number) => void; onClose: () => void }

export function JumpDialog({ cal, active, accent, onJump, onClose }: Props) {
  const [value, setValue] = useState(active === DONE ? '' : String(active))
  const { row, hint } = jumpTarget(cal, value)
  return (
    <PaperSheet label="Перейти к ряду" accent={accent} onClose={onClose}>
      <form
        className="sheet-jump"
        onSubmit={(e) => {
          e.preventDefault()
          if (row === null) return
          onJump(row)
          onClose()
        }}
      >
        <label className="sheet-jump-title" htmlFor="jump-row">
          Перейти к ряду
        </label>
        <input
          id="jump-row"
          data-autofocus
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete="off"
          value={value}
          onChange={(e) => setValue(e.target.value.replace(/\D/g, ''))}
          aria-describedby="jump-hint"
        />
        <p id="jump-hint" className="sheet-jump-hint" aria-live="polite">
          {hint}
        </p>
        <div className="sheet-jump-acts">
          <button type="button" className="btn-link" onClick={onClose}>
            Отмена
          </button>
          <button type="submit" className="btn-pill" disabled={row === null}>
            Перейти
          </button>
        </div>
      </form>
    </PaperSheet>
  )
}
