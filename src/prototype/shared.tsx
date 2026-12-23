// PROTOTYPE — throwaway. Общее состояние, клавиатура, wake lock, ввод номера ряда.
import { useCallback, useEffect, useRef, useState } from 'react'
import { type Active, back, CHART, DONE, forward, normalizeRow } from './chart'

export type Highlight = 'ruler' | 'focus' | 'progress'
export type PanelSide = 'right' | 'left'

const KEY = 'PROTOTYPE-kcr-state-wipe-me'

type Saved = { active: Active; highlight: Highlight; panelSide: PanelSide; savedAt: string }

function load(): Saved {
  const base: Saved = { active: CHART.firstPrinted, highlight: 'focus', panelSide: 'right', savedAt: '' }
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return { ...base, ...(JSON.parse(raw) as Partial<Saved>) }
  } catch {
    /* prototype */
  }
  return base
}

export function useKnit() {
  const [state, setState] = useState<Saved>(load)
  const [saveError, setSaveError] = useState(false)
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state))
      setSaveError(false)
    } catch {
      setSaveError(true)
    }
  }, [state])
  const patch = (f: (s: Saved) => Partial<Saved>) =>
    setState((s) => ({ ...s, ...f(s), savedAt: new Date().toISOString() }))
  return {
    ...state,
    saveError,
    forward: () => patch((s) => ({ active: forward(s.active) })),
    back: () => patch((s) => ({ active: back(s.active) })),
    jump: (n: number) => patch(() => ({ active: normalizeRow(n) })),
    setHighlight: (highlight: Highlight) => patch(() => ({ highlight })),
    setPanelSide: (panelSide: PanelSide) => patch(() => ({ panelSide })),
  }
}
export type Knit = ReturnType<typeof useKnit>

function isTyping(t: EventTarget | null) {
  const el = t as HTMLElement | null
  return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable)
}

/** Пробел / ↑ — вперёд, ↓ — назад. Удержание клавиши не повторяет действие. */
export function useKeys(knit: Knit) {
  const ref = useRef(knit)
  ref.current = knit
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (isTyping(e.target) || e.repeat) return
      if (e.key === ' ' || e.key === 'ArrowUp') {
        e.preventDefault()
        ref.current.forward()
      } else if (e.key === 'ArrowDown') {
        e.preventDefault()
        ref.current.back()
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

export function rowLabel(a: Active) {
  return a === DONE ? 'Готово' : String(a)
}

export function pairLabel(a: Active) {
  if (a === DONE) return 'Деталь готова'
  return a >= CHART.lastPrinted ? `${a}-й — последний ряд` : `+ ${a + 1}-й изнанка`
}

export function JumpDialog({ knit, onClose }: { knit: Knit; onClose: () => void }) {
  const [v, setV] = useState(knit.active === DONE ? '' : String(knit.active))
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
    <div className="p-modal-backdrop" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <form
        className="p-modal"
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
      >
        <label className="p-modal-title" htmlFor="jump">Перейти к ряду</label>
        <input id="jump" autoFocus inputMode="numeric" pattern="[0-9]*" value={v} onChange={(e) => setV(e.target.value.replace(/\D/g, ''))} />
        <p className="p-modal-hint">
          {target === null
            ? `Номер от ${CHART.firstPrinted} до ${CHART.lastPrinted}`
            : target !== n
              ? `${n}-й идёт в паре с ${target}-м — откроется ${target}-й`
              : `Откроется ${target}-й (и ${target + 1}-й изнанка)`}
        </p>
        <div className="p-modal-actions">
          <button type="button" onClick={onClose}>Отмена</button>
          <button type="submit" className="primary" disabled={target === null}>Перейти</button>
        </div>
      </form>
    </div>
  )
}
