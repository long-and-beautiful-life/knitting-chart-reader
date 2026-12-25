// Слушает клавиатуру и шагает по рядам, пока enabled (рабочий экран без листов).
import { useEffect, useEffectEvent } from 'react'
import { isTyping, keyAction } from './keys.ts'

export function useKeys(enabled: boolean, onForward: () => void, onBack: () => void) {
  const onKey = useEffectEvent((e: KeyboardEvent) => {
    const action = keyAction(
      { key: e.key, repeat: e.repeat, typing: e.isComposing || isTyping(e.target), modified: e.ctrlKey || e.altKey || e.metaKey },
      enabled,
    )
    if (!action) return
    e.preventDefault() // пробел иначе нажал бы кнопку в фокусе или прокрутил страницу
    if (action === 'forward') onForward()
    else onBack()
  })
  // Кнопка в фокусе (☰ после закрытия листа) нажимается пробелом на keyup; гасим и его, чтобы шаг не открыл ещё и меню.
  const onKeyUp = useEffectEvent((e: KeyboardEvent) => {
    if (enabled && e.key === ' ' && !isTyping(e.target)) e.preventDefault()
  })
  useEffect(() => {
    const down = (e: KeyboardEvent) => onKey(e)
    const up = (e: KeyboardEvent) => onKeyUp(e)
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
    }
  }, [])
}
