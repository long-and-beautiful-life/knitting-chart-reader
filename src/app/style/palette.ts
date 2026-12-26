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
export const MUSTARD_TEXT = '#855900'
/** Кремовый текст по акцентному цвету (клубок, кнопки). */
export const CREAM = '#fbf6ea'

/**
 * Краски двенадцати акцентов схемы — палитра «Бабушкин сундук» (решение владелицы, ROW-28).
 * Горчицы среди них нет: она занята мазком; цвета, сливающегося с тушью, тоже нет.
 * ball — цвет клубка «Дальше»: кремовая подпись на нём не ниже 4,5:1. Там, где акцента для этого мало,
 * клубок темнее (подмешано 1–20 % туши), а номер, нить и образец остаются цвета hex.
 */
export const ACCENTS: Record<AccentId, { name: string; hex: string; ball: string }> = {
  brick: { name: 'кирпич', hex: '#c8452f', ball: '#c6452f' },
  rust: { name: 'ржавчина', hex: '#b5622e', ball: '#aa5d2c' },
  cinnamon: { name: 'корица', hex: '#7a4a32', ball: '#7a4a32' },
  olive: { name: 'олива', hex: '#6f7437', ball: '#6f7437' },
  moss: { name: 'мох', hex: '#4d6b3c', ball: '#4d6b3c' },
  pine: { name: 'хвоя', hex: '#2f5f4a', ball: '#2f5f4a' },
  teal: { name: 'морская волна', hex: '#2e7d7a', ball: '#2e7c79' },
  denim: { name: 'деним', hex: '#3f6594', ball: '#3f6594' },
  indigo: { name: 'индиго', hex: '#3c4a80', ball: '#3c4a80' },
  plum: { name: 'слива', hex: '#7a3f6b', ball: '#7a3f6b' },
  raspberry: { name: 'малина', hex: '#b23f5e', ball: '#b23f5e' },
  rose: { name: 'пыльная роза', hex: '#c26f7c', ball: '#a15e67' },
}

/** Акцент схемы как CSS-переменная --accent для её экрана. Без акцента (листы доски) — тушь. */
export function accentVars(accent?: AccentId): CSSProperties {
  const paint = accent && ACCENTS[accent]
  return { '--accent': paint?.hex ?? INK, '--accent-strong': paint?.ball ?? INK } as CSSProperties
}
