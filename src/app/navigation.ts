// Экраны приложения и выбор экрана при запуске.
import type { ChartId } from './model/types.ts'

export type View = 'work' | 'board'

/** Запуск открывает последнюю схему сразу; если её нет — доску «Мои схемы». */
export function startView(lastChartId: ChartId | null): View {
  return lastChartId === null ? 'board' : 'work'
}
