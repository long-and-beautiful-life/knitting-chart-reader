import { describe, expect, it } from 'vitest'
import { ACCENT_IDS } from '../model/types.ts'
import { contrast } from './contrast.ts'
import { ACCENTS, CREAM, INK, MUSTARD } from './palette.ts'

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
    const darker = ACCENT_IDS.filter((id) => ACCENTS[id].ball !== ACCENTS[id].hex)
    expect(darker).toEqual(['brick', 'rust', 'teal', 'rose'])
    for (const id of darker) expect(contrast(CREAM, ACCENTS[id].hex)).toBeLessThan(4.52)
  })

  it('no accent blends into the ink or the mustard band', () => {
    for (const id of ACCENT_IDS) {
      expect(contrast(ACCENTS[id].hex, INK)).toBeGreaterThan(2)
      expect(contrast(ACCENTS[id].hex, MUSTARD)).toBeGreaterThan(1.5)
    }
  })
})
