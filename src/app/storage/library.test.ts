import { describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS } from '../model/types.ts'
import { BACK, FRONT, MOTIF5, SETTINGS, SLEEVE, stored, SWEATER } from './fixtures.ts'
import { parseLibrary } from './library.ts'

const EMPTY = { projects: [], charts: [], settings: DEFAULT_SETTINGS }

describe('parseLibrary', () => {
  it('reads intact saved data as is', () => {
    expect(parseLibrary(JSON.stringify(stored()))).toEqual({
      library: { projects: [SWEATER], charts: [BACK, SLEEVE], settings: SETTINGS },
      damaged: false,
    })
  })

  it('starts empty on first launch', () => {
    expect(parseLibrary(null)).toEqual({ library: EMPTY, damaged: false })
  })

  it('starts empty instead of crashing when the data is not JSON', () => {
    expect(parseLibrary('{not json')).toEqual({ library: EMPTY, damaged: true })
  })

  it('does not guess at another format version', () => {
    expect(parseLibrary(JSON.stringify(stored({ version: 2 })))).toEqual({ library: EMPTY, damaged: true })
    expect(parseLibrary(JSON.stringify(stored({ version: undefined })))).toEqual({ library: EMPTY, damaged: true })
  })

  it('starts empty when the data is not an object', () => {
    for (const raw of ['null', '42', '"text"', '[1,2]']) {
      expect(parseLibrary(raw)).toEqual({ library: EMPTY, damaged: true })
    }
  })

  describe('drops a broken chart and keeps the rest', () => {
    const broken: [string, Record<string, unknown>][] = [
      ['a colour outside the palette', { accent: '#e0392b' }],
      ['an unknown texture', { texture: 'lace' }],
      ['no name', { name: undefined }],
      ['a numeric id', { id: 7 }],
      ['no image', { imageId: undefined }],
      ['no save time', { savedAt: null }],
      ['a save time that is not a date', { savedAt: 'yesterday' }],
      ['a blank name', { name: '   ' }],
      ['an even (wrong-side) active row', { active: 138 }],
      ['an active row beyond the chart', { active: 215 }],
      ['a fractional active row', { active: 137.5 }],
      ['an unknown active state', { active: 'finished' }],
      ['no calibration', { calibration: undefined }],
      ['a zero step', { calibration: { ...MOTIF5, step: 0 } }],
      ['a fractional step', { calibration: { ...MOTIF5, step: 1.5 } }],
      ['an absurd row number', { calibration: { ...MOTIF5, step: 1, lastRow: 1e300 } }],
      ['rows not divisible by the step', { calibration: { ...MOTIF5, lastRow: 214 } }],
      ['rows upside down', { calibration: { ...MOTIF5, firstRow: 213, lastRow: 1 } }],
      ['a grid outside the image', { calibration: { ...MOTIF5, grid: { ...MOTIF5.grid, bottom: 3000 } } }],
      ['an inverted grid', { calibration: { ...MOTIF5, grid: { ...MOTIF5.grid, top: 2595, bottom: 27 } } }],
      ['a grid with text coordinates', { calibration: { ...MOTIF5, grid: { ...MOTIF5.grid, left: '9' } } }],
    ]
    it.each(broken)('%s', (_, change) => {
      const raw = JSON.stringify(stored({ charts: [{ ...BACK, ...change }, SLEEVE] }))
      expect(parseLibrary(raw)).toEqual({
        library: { projects: [SWEATER], charts: [SLEEVE], settings: { ...SETTINGS, lastChartId: null } },
        damaged: true,
      })
    })
  })

  it('gives charts saved with the old palette their nearest new colour, without calling it damage', () => {
    const old = [
      { ...BACK, id: 'a', accent: 'tomato' },
      { ...BACK, id: 'b', accent: 'blue' },
      { ...BACK, id: 'c', accent: 'charcoal' },
      { ...BACK, id: 'd', accent: 'rose' },
    ]
    const { library, damaged } = parseLibrary(JSON.stringify(stored({ charts: old, settings: { ...SETTINGS, lastChartId: 'a' } })))
    expect(library.charts.map((c) => c.accent)).toEqual(['brick', 'denim', 'cinnamon', 'rose'])
    expect(damaged).toBe(false)
  })

  it('gives charts saved with the old textures their nearest new one, without calling it damage', () => {
    const old = [
      { ...BACK, id: 'a', texture: 'aran' },
      { ...BACK, id: 'b', texture: 'honeycomb' },
      { ...BACK, id: 'c', texture: 'cable' },
    ]
    const { library, damaged } = parseLibrary(JSON.stringify(stored({ charts: old, settings: { ...SETTINGS, lastChartId: 'a' } })))
    expect(library.charts.map((c) => c.texture)).toEqual(['diamonds', 'chain', 'cable'])
    expect(damaged).toBe(false)
  })

  it('drops a chart whose project is gone', () => {
    const raw = JSON.stringify(stored({ charts: [{ ...BACK, projectId: 'p-lost' }, SLEEVE] }))
    expect(parseLibrary(raw).library.charts).toEqual([SLEEVE])
    expect(parseLibrary(raw).damaged).toBe(true)
  })

  it('drops a broken project together with its charts', () => {
    const raw = JSON.stringify(stored({ projects: [{ ...SWEATER, name: 42 }] }))
    expect(parseLibrary(raw)).toEqual({
      library: { projects: [], charts: [], settings: { ...SETTINGS, lastChartId: null } },
      damaged: true,
    })
  })

  it('keeps the first of two charts with the same id', () => {
    const raw = JSON.stringify(stored({ charts: [BACK, { ...SLEEVE, id: BACK.id }] }))
    expect(parseLibrary(raw)).toMatchObject({ library: { charts: [BACK] }, damaged: true })
  })

  it('treats lists that are not lists as damage', () => {
    expect(parseLibrary(JSON.stringify(stored({ charts: 'none' })))).toMatchObject({ library: { charts: [] }, damaged: true })
    expect(parseLibrary(JSON.stringify(stored({ projects: undefined })))).toMatchObject({ library: { projects: [] }, damaged: true })
  })

  it('falls back to defaults field by field when settings are damaged', () => {
    const raw = JSON.stringify(stored({ settings: { highlight: 'glow', columnSide: 'left', boardView: 7, lastChartId: 'c-gone' } }))
    expect(parseLibrary(raw)).toMatchObject({
      library: { settings: { highlight: 'focus', columnSide: 'left', boardView: 'byProject', lastChartId: null } },
      damaged: true,
    })
  })

  it('uses default settings when there are none', () => {
    const raw = JSON.stringify(stored({ settings: 'none' }))
    expect(parseLibrary(raw)).toMatchObject({ library: { settings: DEFAULT_SETTINGS }, damaged: true })
  })

  it('keeps a chart that is not calibrated yet', () => {
    const raw = JSON.stringify(stored({ charts: [BACK, FRONT] }))
    expect(parseLibrary(raw)).toMatchObject({ library: { charts: [BACK, FRONT] }, damaged: false })
  })

  it('drops an uncalibrated chart that claims progress', () => {
    const raw = JSON.stringify(stored({ charts: [BACK, { ...FRONT, active: 5 }] }))
    expect(parseLibrary(raw)).toMatchObject({ library: { charts: [BACK] }, damaged: true })
  })

  it('does not reopen an uncalibrated chart on launch', () => {
    const raw = JSON.stringify(stored({ charts: [BACK, FRONT], settings: { ...SETTINGS, lastChartId: FRONT.id } }))
    expect(parseLibrary(raw).library.settings.lastChartId).toBeNull()
  })
})
