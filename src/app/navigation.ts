// Экраны приложения и переходы между ними.
import type { ChartId, ProjectId } from './model/types.ts'

/** Рабочий экран текущей схемы, главная доска «Мои схемы» или доска одного изделия (нырок в стопку). */
export type View = { screen: 'work' } | { screen: 'board' } | { screen: 'project'; projectId: ProjectId }

export type NavAction =
  /** Касание стопки. */
  | { type: 'openProject'; projectId: ProjectId }
  /** Касание образца или «Дальше» со стартового экрана. */
  | { type: 'openChart' }
  /** «← Мои схемы» на доске изделия. */
  | { type: 'up' }
  /** Пункт меню «Мои схемы», «К моим схемам»: всегда главная доска. */
  | { type: 'myCharts' }

/** Запуск открывает последнюю схему сразу; если её нет — доску «Мои схемы». */
export function startView(lastChartId: ChartId | null): View {
  return lastChartId === null ? { screen: 'board' } : { screen: 'work' }
}

export function navigate(view: View, action: NavAction): View {
  switch (action.type) {
    case 'openProject':
      return { screen: 'project', projectId: action.projectId }
    case 'openChart':
      return { screen: 'work' }
    case 'up':
      return view.screen === 'project' ? { screen: 'board' } : view
    case 'myCharts':
      return { screen: 'board' }
  }
}
