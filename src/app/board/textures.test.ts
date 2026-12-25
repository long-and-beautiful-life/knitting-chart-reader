import { describe, expect, it } from 'vitest'
import { TEXTURES } from '../model/types.ts'
import { TEXTURE_NAMES, textureMarkup } from './textures.ts'

describe('textures', () => {
  it.each(TEXTURES)('плитка «%s» — закрытые элементы без повторных атрибутов (иначе браузер плитку не покажет)', (t) => {
    const svg = textureMarkup(t)
    // Каждый элемент закрыт: разметка вставляется как есть, незакрытый тег съел бы соседей.
    expect(svg.match(/<(path|rect|circle|g)\b/g)?.length).toBe((svg.match(/\/>/g)?.length ?? 0) + (svg.match(/<\/g>/g)?.length ?? 0))
    for (const [, attrs] of svg.matchAll(/<\w+([^>]*)>/g)) {
      const names = [...attrs.matchAll(/\s([\w-]+)=/g)].map((m) => m[1])
      expect(new Set(names).size).toBe(names.length)
    }
    expect(TEXTURE_NAMES[t]).toBeTruthy()
  })
})
