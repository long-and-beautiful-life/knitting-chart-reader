// Цвета «шерстяного плаката» для SVG (атрибуты fill/stroke не понимают var()).
// Постоянные краски продублированы CSS-переменными в base.css; совпадение проверяет palette.test.ts.
import type { CSSProperties } from 'react'
import type { AccentId } from '../model/types.ts'

/** Постоянные краски: бумага, лист схемы, тушь, горчица мазка. */
export const PAPER = '#f4ecdc'
export const SHEET = '#fbf6ea'
export const INK = '#1b1815'
export const MUSTARD = '#e9a91f'
/** Мелкие подписи горчицей — темнее мазка ради читаемости. */
export const MUSTARD_TEXT = '#c08407'
/** Кремовый текст по акцентному цвету (клубок, кнопки). */
export const CREAM = '#fbf6ea'

/** Краски восьми акцентов схемы. Горчицы среди них нет: она занята мазком. */
export const ACCENTS: Record<AccentId, { name: string; hex: string }> = {
  tomato: { name: 'томат', hex: '#e0392b' },
  blue: { name: 'синий', hex: '#2f5d9e' },
  pine: { name: 'хвоя', hex: '#2f6b4f' },
  rust: { name: 'ржавчина', hex: '#c4622d' },
  rose: { name: 'розовый', hex: '#c94f78' },
  plum: { name: 'слива', hex: '#8c3f6e' },
  teal: { name: 'морская волна', hex: '#2f8c8c' },
  charcoal: { name: 'уголь', hex: '#3a3836' },
}

/** Акцент схемы как CSS-переменная --accent для её экрана. */
export function accentVars(accent: AccentId): CSSProperties {
  return { '--accent': ACCENTS[accent].hex } as CSSProperties
}
