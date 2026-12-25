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

/**
 * Краски восьми акцентов схемы. Горчицы среди них нет: она занята мазком.
 * ball — цвет клубка «Дальше»: кремовая подпись на нём не ниже 4,5:1. Там, где акцента для этого мало,
 * клубок темнее (подмешано 7–14 % туши), а номер, нить и образец остаются цвета hex (решение владелицы, ROW-8).
 */
export const ACCENTS: Record<AccentId, { name: string; hex: string; ball: string }> = {
  tomato: { name: 'томат', hex: '#e0392b', ball: '#d23729' },
  blue: { name: 'синий', hex: '#2f5d9e', ball: '#2f5d9e' },
  pine: { name: 'хвоя', hex: '#2f6b4f', ball: '#2f6b4f' },
  rust: { name: 'ржавчина', hex: '#c4622d', ball: '#b0592a' },
  rose: { name: 'розовый', hex: '#c94f78', ball: '#b94a6f' },
  plum: { name: 'слива', hex: '#8c3f6e', ball: '#8c3f6e' },
  teal: { name: 'морская волна', hex: '#2f8c8c', ball: '#2c7c7b' },
  charcoal: { name: 'уголь', hex: '#3a3836', ball: '#3a3836' },
}

/** Акцент схемы как CSS-переменная --accent для её экрана. */
export function accentVars(accent: AccentId): CSSProperties {
  return { '--accent': ACCENTS[accent].hex } as CSSProperties
}
