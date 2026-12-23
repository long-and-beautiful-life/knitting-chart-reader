// Цвета «шерстяного плаката» для SVG (атрибуты fill/stroke не понимают var()).
// Постоянные краски продублированы CSS-переменными в base.css; совпадение проверяет palette.test.ts.
import type { CSSProperties } from 'react'

/** Постоянные краски: бумага, лист схемы, тушь, горчица мазка. */
export const PAPER = '#f4ecdc'
export const SHEET = '#fbf6ea'
export const INK = '#1b1815'
export const MUSTARD = '#e9a91f'
/** Мелкие подписи горчицей — темнее мазка ради читаемости. */
export const MUSTARD_TEXT = '#c08407'
/** Кремовый текст по акцентному цвету (клубок, кнопки). */
export const CREAM = '#fbf6ea'

/** Восемь акцентов схемы. Горчицы среди них нет: она занята мазком. */
export const ACCENTS = [
  { id: 'tomato', name: 'томат', hex: '#e0392b' },
  { id: 'blue', name: 'синий', hex: '#2f5d9e' },
  { id: 'pine', name: 'хвоя', hex: '#2f6b4f' },
  { id: 'rust', name: 'ржавчина', hex: '#c4622d' },
  { id: 'rose', name: 'розовый', hex: '#c94f78' },
  { id: 'plum', name: 'слива', hex: '#8c3f6e' },
  { id: 'teal', name: 'морская волна', hex: '#2f8c8c' },
  { id: 'charcoal', name: 'уголь', hex: '#3a3836' },
] as const

export type Accent = (typeof ACCENTS)[number]
export type AccentId = Accent['id']

/** Акцент схемы как CSS-переменная --accent для её экрана. */
export function accentVars(accent: Accent): CSSProperties {
  return { '--accent': accent.hex } as CSSProperties
}
