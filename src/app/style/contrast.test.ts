import { describe, expect, it } from 'vitest'
import { ACCENT_IDS } from '../model/types.ts'
import { contrast } from './contrast.ts'
import { ACCENTS, CREAM } from './palette.ts'

describe('contrast', () => {
  it('follows the WCAG formula', () => {
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 5)
    expect(contrast('#777777', '#777777')).toBe(1)
    // Опорное значение WCAG: серый #767676 на белом — 4,54:1.
    expect(contrast('#767676', '#ffffff')).toBeCloseTo(4.54, 2)
  })
})

describe('yarn ball label', () => {
  it.each(ACCENT_IDS)('cream text on the %s ball is at least 4.5:1', (id) => {
    expect(contrast(CREAM, ACCENTS[id].ball)).toBeGreaterThanOrEqual(4.5)
  })

  it('darkens only the balls that need it (owner decision, ROW-8)', () => {
    expect(Object.fromEntries(ACCENT_IDS.map((id) => [id, ACCENTS[id].ball]))).toEqual({
      tomato: '#d23729',
      blue: '#2f5d9e',
      pine: '#2f6b4f',
      rust: '#b0592a',
      rose: '#b94a6f',
      plum: '#8c3f6e',
      teal: '#2c7c7b',
      charcoal: '#3a3836',
    })
  })
})
