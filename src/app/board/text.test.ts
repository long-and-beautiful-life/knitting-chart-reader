import { describe, expect, it } from 'vitest'
import { DONE } from '../model/types.ts'
import { BACK, MOTIF5, SLEEVE } from '../storage/fixtures.ts'
import { boardSummary, plural, swatchTag } from './text.ts'

describe('plural', () => {
  it('1 схема, 2 схемы, 5 схем, 11 схем, 21 схема, 112 схем', () => {
    const p = (n: number) => `${n} ${plural(n, 'схема', 'схемы', 'схем')}`
    expect([1, 2, 4, 5, 11, 12, 14, 21, 22, 25, 112].map(p)).toEqual([
      '1 схема', '2 схемы', '4 схемы', '5 схем', '11 схем', '12 схем', '14 схем', '21 схема', '22 схемы', '25 схем', '112 схем',
    ])
  })
})

describe('swatchTag', () => {
  it('в работе — ряд из последнего напечатанного', () => {
    expect(swatchTag(MOTIF5, 137)).toEqual({ before: 'ряд ', status: '137', after: ' из 213', text: 'ряд 137 из 213' })
  })
  it('готовая — «готово · N рядов» с окончанием', () => {
    expect(swatchTag(MOTIF5, DONE)).toEqual({ before: '', status: 'готово', after: ' · 213 рядов', text: 'готово · 213 рядов' })
    expect(swatchTag({ ...MOTIF5, lastRow: 21 }, DONE).text).toBe('готово · 21 ряд')
    expect(swatchTag({ ...MOTIF5, lastRow: 3 }, DONE).text).toBe('готово · 3 ряда')
  })

  it('неразмеченная — «не размечена»', () => {
    expect(swatchTag(null, 0)).toEqual({ before: '', status: 'не размечена', after: '', text: 'не размечена' })
  })
})

describe('boardSummary', () => {
  it('сколько схем и сколько готово; без готовых — только число схем', () => {
    expect(boardSummary([BACK, SLEEVE])).toBe('2 схемы · 1 готова')
    expect(boardSummary([BACK])).toBe('1 схема')
    expect(boardSummary([SLEEVE, { ...SLEEVE, id: 'b' }, { ...SLEEVE, id: 'c' }, BACK, BACK])).toBe('5 схем · 3 готовы')
    expect(boardSummary(Array.from({ length: 6 }, (_, i) => ({ ...SLEEVE, id: String(i) })))).toBe('6 схем · 6 готово')
    expect(boardSummary([])).toBe('0 схем')
  })
})
