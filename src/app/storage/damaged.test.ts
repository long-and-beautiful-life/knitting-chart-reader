import { describe, expect, it } from 'vitest'
import { damagedCopies, damagedFile, type DamagedStorage, dropDamaged } from './damaged.ts'

function fake(entries: Record<string, string>): DamagedStorage & { data: Map<string, string> } {
  const data = new Map(Object.entries(entries))
  return {
    data,
    get length() {
      return data.size
    },
    key: (i) => [...data.keys()][i] ?? null,
    getItem: (k) => data.get(k) ?? null,
    removeItem: (k) => void data.delete(k),
  }
}

describe('отложенные повреждённые данные', () => {
  const s = () => fake({ rowline: '{}', 'rowline-damaged:2026-12-24T10:00:00.000Z': 'b', 'rowline-damaged:2026-12-23T10:00:00.000Z': 'a', other: 'x' })

  it('находит только их, от старых к новым', () => {
    expect(damagedCopies(s()).map((c) => c.raw)).toEqual(['a', 'b'])
  })

  it('выгружаются как есть одним файлом', () => {
    const data = JSON.parse(damagedFile(damagedCopies(s())))
    expect(data).toEqual({ kind: 'rowline-damaged', copies: { 'rowline-damaged:2026-12-23T10:00:00.000Z': 'a', 'rowline-damaged:2026-12-24T10:00:00.000Z': 'b' } })
  })

  it('удаляются, остальное остаётся', () => {
    const st = s()
    dropDamaged(st, damagedCopies(st))
    expect([...st.data.keys()]).toEqual(['rowline', 'other'])
  })
})
