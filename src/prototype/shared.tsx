// PROTOTYPE — throwaway. Общее состояние, клавиатура, wake lock, ввод номера ряда.
import { useCallback, useEffect, useRef, useState } from 'react'
import { type Active, CHART, DONE, normalizeRow } from './chart'

import { PaperSheet } from './Sheets'
import type { Knit } from './store'

function isTyping(t: EventTarget | null) {
  const el = t as HTMLElement | null
  return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable)
}

/** Пробел / ↑ — вперёд, ↓ — назад. Удержание клавиши не повторяет действие. */
export function useKeys(knit: Knit, enabled = true) {
  const ref = useRef({ knit, enabled })
  ref.current = { knit, enabled }
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (!ref.current.enabled || isTyping(e.target) || e.repeat) return
      if (e.key === ' ' || e.key === 'ArrowUp') {
        e.preventDefault()
        ref.current.knit.forward()
      } else if (e.key === 'ArrowDown') {
        e.preventDefault()
        ref.current.knit.back()
      }
    }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [])
}

export type WakeStatus = 'on' | 'off' | 'unsupported' | 'error'

export function useWakeLock(): WakeStatus {
  const [status, setStatus] = useState<WakeStatus>('off')
  useEffect(() => {
    const nav = navigator as Navigator & { wakeLock?: { request(t: 'screen'): Promise<{ release(): Promise<void>; addEventListener(e: string, f: () => void): void }> } }
    if (!nav.wakeLock) {
      setStatus('unsupported')
      return
    }
    let lock: { release(): Promise<void> } | null = null
    const acquire = async () => {
      if (document.visibilityState !== 'visible') return
      try {
        const l = await nav.wakeLock!.request('screen')
        lock = l
        setStatus('on')
        l.addEventListener('release', () => setStatus('off'))
      } catch {
        setStatus('error')
      }
    }
    acquire()
    document.addEventListener('visibilitychange', acquire)
    // Safari выдаёт блокировку только после жеста пользователя.
    window.addEventListener('pointerup', acquire, { once: true })
    return () => {
      document.removeEventListener('visibilitychange', acquire)
      lock?.release()
    }
  }, [])
  return status
}

/** Подпись на клубке: куда шагнёт «Дальше». */
export function stepLabel(a: Active): string {
  if (a === DONE) return ''
  return a >= CHART.lastPrinted ? 'и готово' : `к ${a + 2}-му`
}

export function JumpDialog({ knit, onClose }: { knit: Knit; onClose: () => void }) {
  const [v, setV] = useState(knit.current.active === DONE ? '' : String(knit.current.active))
  const n = Number(v)
  const valid = v !== '' && Number.isFinite(n) && n >= CHART.firstPrinted && n <= CHART.lastPrinted + 1
  const target = valid ? normalizeRow(n) : null
  const submit = useCallback(() => {
    if (target !== null) {
      knit.jump(target)
      onClose()
    }
  }, [target, knit, onClose])
  return (
    <PaperSheet onClose={onClose} accent={knit.current.accent}>
      <form
        className="wp-jump"
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
      >
        <label className="wp-jump-title" htmlFor="jump">Перейти к ряду</label>
        <input id="jump" autoFocus inputMode="numeric" pattern="[0-9]*" value={v} onChange={(e) => setV(e.target.value.replace(/\D/g, ''))} />
        <p className="wp-jump-hint">
          {target === null
            ? `Номер от ${CHART.firstPrinted} до ${CHART.lastPrinted}`
            : target !== n
              ? `${n}-й идёт в паре с ${target}-м — откроется ${target}-й`
              : `Откроется ${target}-й (и ${target + 1}-й изнанка)`}
        </p>
        <div className="wp-jump-acts">
          <button type="button" className="wp-link" onClick={onClose}>Отмена</button>
          <button type="submit" className="wp-btn" disabled={target === null}>Перейти</button>
        </div>
      </form>
    </PaperSheet>
  )
}
