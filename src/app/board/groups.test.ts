import { describe, expect, it } from 'vitest'
import type { Chart, Project } from '../model/types.ts'
import { BACK } from '../storage/fixtures.ts'
import { boardItems, projectBoard, shortTitle, stackTag } from './groups.ts'

const P = (id: string, name: string): Project => ({ id, name })
const C = (id: string, projectId: string, name = id): Chart => ({ ...BACK, id, projectId, name })

// Набор из задачи: два изделия по две схемы и три одиночных.
const projects = [P('sweater', 'Свитер с косами'), P('pillow', 'Подушка «Домик»'), P('hat', 'Шапка'), P('socks', 'Носки'), P('scarf', 'Шарф')]
const charts = [
  C('back', 'sweater', 'Спинка'),
  C('hat1', 'hat'),
  C('sleeve', 'sweater', 'Рукав'),
  C('front', 'pillow', 'Перед'),
  C('socks1', 'socks'),
  C('pback', 'pillow', 'Спинка'),
  C('scarf1', 'scarf'),
]
const kinds = (items: ReturnType<typeof boardItems>) => items.map((i) => (i.kind === 'stack' ? `stack:${i.project.id}` : `swatch:${i.chart.id}`))

describe('boardItems', () => {
  it('по изделиям: 2 стопки и 3 образца, в порядке первого появления изделия', () => {
    expect(kinds(boardItems(charts, projects, 'byProject', null))).toEqual([
      'stack:sweater', 'swatch:hat1', 'stack:pillow', 'swatch:socks1', 'swatch:scarf1',
    ])
  })

  it('плоско: каждая схема — свой образец', () => {
    expect(kinds(boardItems(charts, projects, 'flat', null))).toEqual(charts.map((c) => `swatch:${c.id}`))
  })

  it('текущая схема лежит сверху своей стопки', () => {
    const [sweater] = boardItems(charts, projects, 'byProject', 'back')
    expect(sweater.kind === 'stack' && sweater.charts.map((c) => c.id)).toEqual(['sleeve', 'back'])
    const [plain] = boardItems(charts, projects, 'byProject', null)
    expect(plain.kind === 'stack' && plain.charts.map((c) => c.id)).toEqual(['back', 'sleeve'])
  })

  it('стопка знает, что в ней текущая схема', () => {
    const items = boardItems(charts, projects, 'byProject', 'pback')
    expect(items.map((i) => i.kind === 'stack' && i.current)).toEqual([false, false, true, false, false])
  })
})

describe('stackTag', () => {
  it('имя изделия и число схем', () => {
    expect(stackTag(projects[0], 2)).toEqual({ title: 'Свитер с косами', text: '2 схемы' })
    expect(stackTag(projects[1], 5)).toEqual({ title: 'Подушка «Домик»', text: '5 схем' })
  })
})

describe('projectBoard', () => {
  it('только схемы изделия, в порядке доски, с короткими бирками и своей сводкой', () => {
    const done = charts.map((c) => (c.id === 'sleeve' ? { ...c, active: 'done' as const } : c))
    const board = projectBoard(done, projects, 'sweater')
    expect(board?.project.name).toBe('Свитер с косами')
    expect(board?.charts.map((c) => c.id)).toEqual(['back', 'sleeve'])
    expect(board?.summary).toBe('2 схемы · 1 готова')
    expect(board?.charts.map(shortTitle)).toEqual(['Спинка', 'Рукав'])
  })

  it('исчезнувшее изделие — нет доски (вернёмся на главную)', () => {
    expect(projectBoard(charts, projects, 'nope')).toBeNull()
  })
})
