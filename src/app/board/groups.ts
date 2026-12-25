// Что лежит на доске: по изделиям — стопки (2+ схемы) и одиночные образцы; плоско — каждая схема отдельно.
import type { BoardView, Chart, ChartId, Project } from '../model/types.ts'
import { plural } from './text.ts'

export type BoardItem =
  | { kind: 'swatch'; chart: Chart }
  /** charts — снизу вверх: текущая схема последней, то есть сверху. */
  | { kind: 'stack'; project: Project; charts: Chart[]; current: boolean }

export function boardItems(charts: readonly Chart[], projects: readonly Project[], view: BoardView, currentId: ChartId | null): BoardItem[] {
  if (view === 'flat') return charts.map((chart) => ({ kind: 'swatch', chart }))
  const items: BoardItem[] = []
  const seen = new Set<string>()
  for (const chart of charts) {
    if (seen.has(chart.projectId)) continue
    seen.add(chart.projectId)
    const own = charts.filter((c) => c.projectId === chart.projectId)
    const project = projects.find((p) => p.id === chart.projectId)
    if (own.length < 2 || !project) {
      own.forEach((c) => items.push({ kind: 'swatch', chart: c }))
      continue
    }
    const top = own.filter((c) => c.id === currentId)
    items.push({ kind: 'stack', project, charts: [...own.filter((c) => c.id !== currentId), ...top], current: top.length > 0 })
  }
  return items
}

/** Бирка стопки: только имя изделия и число схем. */
export function stackTag(project: Project, count: number): { title: string; text: string } {
  return { title: project.name, text: `${count} ${plural(count, 'схема', 'схемы', 'схем')}` }
}
