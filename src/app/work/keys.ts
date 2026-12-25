// Клавиши рабочего экрана: пробел и ↑ — «Дальше», ↓ — «назад».

/** typing — фокус в поле ввода; modified — зажат Ctrl/Alt/Cmd (системные сочетания не перехватываем; Shift не в счёт). */
export type KeyPress = { key: string; repeat: boolean; typing: boolean; modified: boolean }

/** enabled — открыт рабочий экран, листов поверх нет. Удержание клавиши шаг не повторяет. */
export function keyAction(k: KeyPress, enabled: boolean): 'forward' | 'back' | null {
  if (!enabled || k.repeat || k.typing || k.modified) return null
  if (k.key === ' ' || k.key === 'ArrowUp') return 'forward'
  if (k.key === 'ArrowDown') return 'back'
  return null
}

/** Набирает ли человек текст: поле ввода, textarea, редактируемый элемент. */
export function isTyping(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null
  return !!el && (['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName) || el.isContentEditable === true)
}
