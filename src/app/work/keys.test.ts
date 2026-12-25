import { describe, expect, it } from 'vitest'
import { isTyping, keyAction } from './keys.ts'

const press = (key: string, over: Partial<Parameters<typeof keyAction>[0]> = {}) =>
  keyAction({ key, repeat: false, typing: false, modified: false, ...over }, true)

describe('keyAction', () => {
  it('пробел и ↑ — вперёд, ↓ — назад', () => {
    expect(press(' ')).toBe('forward')
    expect(press('ArrowUp')).toBe('forward')
    expect(press('ArrowDown')).toBe('back')
  })
  it('прочие клавиши ничего не делают', () => {
    expect(press('Enter')).toBeNull()
    expect(press('ArrowLeft')).toBeNull()
    expect(press('a')).toBeNull()
  })
  it('удержание не повторяет шаг', () => {
    expect(press(' ', { repeat: true })).toBeNull()
  })
  it('молчит при вводе текста и с модификаторами', () => {
    expect(press(' ', { typing: true })).toBeNull()
    expect(press('ArrowUp', { modified: true })).toBeNull()
  })
  it('молчит, когда выключено: доска, открытый лист, «готово»', () => {
    expect(keyAction({ key: ' ', repeat: false, typing: false, modified: false }, false)).toBeNull()
  })
})

describe('isTyping', () => {
  const el = (tagName: string, isContentEditable = false) => ({ tagName, isContentEditable }) as unknown as EventTarget
  it('поля ввода и редактируемый текст — да, кнопки и пустота — нет', () => {
    expect(isTyping(el('INPUT'))).toBe(true)
    expect(isTyping(el('TEXTAREA'))).toBe(true)
    expect(isTyping(el('SELECT'))).toBe(true)
    expect(isTyping(el('DIV', true))).toBe(true)
    expect(isTyping(el('BUTTON'))).toBe(false)
    expect(isTyping(null)).toBe(false)
  })
})
