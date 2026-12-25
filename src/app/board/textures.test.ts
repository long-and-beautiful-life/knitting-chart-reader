import { describe, expect, it } from 'vitest'
import { ACCENT_IDS, TEXTURES } from '../model/types.ts'
import { ACCENTS } from '../style/palette.ts'
import { knit, knitSvg, TEXTURE_NAMES } from './textures.ts'

describe('textures', () => {
  it.each(TEXTURES)('образец «%s» — закрытые элементы без повторных атрибутов (иначе браузер его не покажет)', (t) => {
    const svg = knit(t, '#c8452f').body
    // Каждый элемент закрыт: разметка вставляется как есть, незакрытый тег съел бы соседей.
    expect(svg.match(/<(path|rect|g)\b/g)?.length).toBe((svg.match(/\/>/g)?.length ?? 0) + (svg.match(/<\/g>/g)?.length ?? 0))
    for (const [, attrs] of svg.matchAll(/<\w+([^>]*)>/g)) {
      const names = [...attrs.matchAll(/\s([\w-]+)=/g)].map((m) => m[1])
      expect(new Set(names).size).toBe(names.length)
    }
    expect(svg).not.toMatch(/NaN|undefined|Infinity/)
    expect(TEXTURE_NAMES[t]).toBeTruthy()
  })

  it('одна схема — один и тот же образец; у другой схемы — свой разнобой петель', () => {
    expect(knit('cable', '#c8452f', 5)).toEqual(knit('cable', '#c8452f', 5))
    expect(knit('cable', '#c8452f', 5).body).not.toBe(knit('cable', '#c8452f', 6).body)
  })

  it('фон образца — цвет схемы, для любого из акцентов', () => {
    for (const id of ACCENT_IDS) expect(knit('stockinette', ACCENTS[id].hex).body.startsWith(`<rect width="216" height="252" fill="${ACCENTS[id].hex}"/>`)).toBe(true)
  })

  it('неровный край — замкнутый контур внутри образца', () => {
    const pts = [...knit('rib', '#c8452f').rim.matchAll(/[ML]([\d.]+) ([\d.]+)/g)].map((m) => [Number(m[1]), Number(m[2])])
    expect(pts.length).toBeGreaterThan(400)
    for (const [x, y] of pts) {
      expect(x).toBeGreaterThanOrEqual(0)
      expect(x).toBeLessThanOrEqual(216)
      expect(y).toBeGreaterThanOrEqual(0)
      expect(y).toBeLessThanOrEqual(252)
    }
  })

  it('не вставляет в разметку ничего, кроме цвета #rrggbb', () => {
    expect(() => knit('rib', 'red"/><script>')).toThrow()
  })

  it('целый образец — корректный SVG с краем цвета бумаги', () => {
    const svg = knitSvg('wheat', '#c8452f', 97, '#f4ecdc')
    expect(svg.startsWith('<svg ')).toBe(true)
    expect(svg.endsWith('</svg>')).toBe(true)
    expect(svg).toContain('fill="#f4ecdc" fill-rule="evenodd"')
  })
})
