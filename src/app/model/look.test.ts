import { describe, expect, it } from 'vitest'
import { type Look, pickLook } from './look.ts'

describe('pickLook', () => {
  it('gives a new chart the colour and texture no other chart has', () => {
    const taken: Look[] = [
      { accent: 'tomato', texture: 'stockinette' },
      { accent: 'blue', texture: 'garter' },
      { accent: 'pine', texture: 'rib' },
      { accent: 'rust', texture: 'rice' },
      { accent: 'rose', texture: 'cable' },
      { accent: 'teal', texture: 'aran' },
      { accent: 'charcoal', texture: 'stockinette' },
    ]
    // Заняты все цвета, кроме сливы, и все фактуры, кроме сот.
    for (const r of [0, 0.5, 0.999]) {
      expect(pickLook(taken, () => r)).toEqual({ accent: 'plum', texture: 'honeycomb' })
    }
  })

  it('picks randomly among the free ones', () => {
    expect(pickLook([], () => 0)).toEqual({ accent: 'tomato', texture: 'stockinette' })
    expect(pickLook([], () => 0.999)).toEqual({ accent: 'charcoal', texture: 'honeycomb' })
  })

  it('still picks one when everything is taken', () => {
    const taken: Look[] = [
      { accent: 'tomato', texture: 'stockinette' },
      { accent: 'blue', texture: 'garter' },
      { accent: 'pine', texture: 'rib' },
      { accent: 'rust', texture: 'rice' },
      { accent: 'rose', texture: 'cable' },
      { accent: 'plum', texture: 'aran' },
      { accent: 'teal', texture: 'honeycomb' },
      { accent: 'charcoal', texture: 'stockinette' },
    ]
    expect(pickLook(taken, () => 0.5)).toEqual({ accent: 'rose', texture: 'rice' })
  })
})
