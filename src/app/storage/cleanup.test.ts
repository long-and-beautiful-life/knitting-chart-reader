import { describe, expect, it } from 'vitest'
import { pruneImages, removeImages } from './cleanup.ts'

/** Хранилище картинок в памяти; remove может падать на заданных ключах. */
function fakeImages(keys: string[], failOn: string[] = []) {
  const left = new Set(keys)
  return {
    left,
    keys: async () => [...left],
    remove: async (id: string) => {
      if (failOn.includes(id)) throw new Error('locked')
      left.delete(id)
    },
  }
}

describe('removeImages', () => {
  it('удаляет картинки удалённых схем; сбой одной не мешает остальным', async () => {
    const store = fakeImages(['a', 'b', 'c'], ['b'])
    await removeImages(['a', 'b'], store.remove)
    expect([...store.left]).toEqual(['b', 'c'])
  })
})

describe('pruneImages', () => {
  it('оставляет только картинки живых схем', async () => {
    const store = fakeImages(['img-1', 'img-2', 'img-old', 'img-orphan'])
    await pruneImages(new Set(['img-1', 'img-2']), store)
    expect([...store.left].sort()).toEqual(['img-1', 'img-2'])
  })

  it('хранилище не читается — ничего не трогаем, без исключений', async () => {
    await expect(
      pruneImages(new Set(), {
        keys: async () => {
          throw new Error('no db')
        },
        remove: async () => {},
      }),
    ).resolves.toBeUndefined()
  })
})
