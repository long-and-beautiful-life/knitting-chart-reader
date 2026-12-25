import { describe, expect, it } from 'vitest'
import { ACCENT_IDS, TEXTURES } from './types.ts'
import { type Look, pickLook } from './look.ts'

/** Каждый цвет занят по разу; фактуры — по кругу. */
const all: Look[] = ACCENT_IDS.map((accent, i) => ({ accent, texture: TEXTURES[i % TEXTURES.length] }))

describe('pickLook', () => {
  it('gives a new chart the colour and texture no other chart has', () => {
    // Заняты все цвета, кроме сливы, и все фактуры, кроме сот.
    const taken = all.filter((l) => l.accent !== 'plum').map((l) => (l.texture === 'honeycomb' ? { ...l, texture: 'rib' as const } : l))
    for (const r of [0, 0.5, 0.999]) {
      expect(pickLook(taken, () => r)).toEqual({ accent: 'plum', texture: 'honeycomb' })
    }
  })

  it('picks randomly among the free ones', () => {
    expect(pickLook([], () => 0)).toEqual({ accent: 'brick', texture: 'stockinette' })
    expect(pickLook([], () => 0.999)).toEqual({ accent: 'rose', texture: 'honeycomb' })
  })

  it('still picks one when everything is taken', () => {
    expect(pickLook(all, () => 0.5)).toEqual({ accent: 'teal', texture: 'rice' })
  })
})
