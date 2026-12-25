// Шаг листа сменился (форма ↔ подтверждение) — фокус на поле или кнопку с data-autofocus нового шага.
// Иначе нажатая кнопка исчезает, и фокус падает на <body>. При открытии фокусирует сам PaperSheet.
import { useEffect, useRef } from 'react'

export function useStepFocus(step: unknown) {
  const anchor = useRef<HTMLDivElement>(null)
  const first = useRef(true)
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    anchor.current?.closest('dialog')?.querySelector<HTMLElement>('[data-autofocus]')?.focus()
  }, [step])
  return anchor
}
