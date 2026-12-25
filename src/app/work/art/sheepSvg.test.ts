import { describe, expect, it } from 'vitest'
import { sheepSvg } from './sheepSvg.ts'

describe('sheepSvg', () => {
  it('без прогресса — овца без свитера: цвета пряжи в рисунке нет', () => {
    expect(sheepSvg(0, '#c8452f', 'a')).not.toContain('#c8452f')
  })

  it('линия вязания опускается на долю провязанного', () => {
    // y = 18 + 84·p: при половине — 60.
    expect(sheepSvg(0.5, '#c8452f', 'a')).toContain('M0 0H202V60 ')
    expect(sheepSvg(0.25, '#c8452f', 'a')).toContain('M0 0H202V39 ')
  })

  it('готово — целый свитер с резинкой, без рабочего края и руна под ним', () => {
    const done = sheepSvg(1, '#c8452f', 'a')
    expect(done).toContain('M70 94 Q120 101 192 92')
    expect(done).not.toContain('url(#aunder)')
    expect(sheepSvg(0.5, '#c8452f', 'a')).toContain('url(#aunder)')
  })

  it('прогресс вне 0…1 и не число — как 0 или 1', () => {
    expect(sheepSvg(-3, '#c8452f', 'a')).toBe(sheepSvg(0, '#c8452f', 'a'))
    expect(sheepSvg(7, '#c8452f', 'a')).toBe(sheepSvg(1, '#c8452f', 'a'))
    expect(sheepSvg(Number.NaN, '#c8452f', 'a')).toBe(sheepSvg(0, '#c8452f', 'a'))
  })

  it('у двух овец на странице свои id обтравок', () => {
    expect(sheepSvg(0.5, '#c8452f', 'one')).toContain('id="onecut"')
    expect(sheepSvg(0.5, '#c8452f', 'two')).not.toContain('id="onecut"')
  })

  it('не вставляет в разметку ничего, кроме цвета #rrggbb и простого id', () => {
    expect(() => sheepSvg(0.5, 'red"/><script>', 'a')).toThrow()
    expect(() => sheepSvg(0.5, '#c8452f', 'a"b')).toThrow()
  })
})
