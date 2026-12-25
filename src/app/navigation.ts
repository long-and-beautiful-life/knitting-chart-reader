// Экраны приложения и переходы между ними.
import type { ChartId, ProjectId } from './model/types.ts'

/** Главная доска «Мои схемы» или доска одного изделия (нырок в стопку). */
export type BoardScreen = { screen: 'board' } | { screen: 'project'; projectId: ProjectId }

/** Рабочий экран текущей схемы, доска, форма «Новая схема» или разметка схемы; back — доска, куда вернёт «←». */
export type View =
  | { screen: 'work' }
  | BoardScreen
  | { screen: 'new'; back: BoardScreen }
  | { screen: 'calibrate'; chartId: ChartId; back: BoardScreen }

export type NavAction =
  /** Касание стопки. */
  | { type: 'openProject'; projectId: ProjectId }
  /** Касание образца или «Дальше» со стартового экрана. */
  | { type: 'openChart' }
  /** «←»: с доски изделия — на главную, с формы и разметки — на доску, откуда пришли. */
  | { type: 'up' }
  /** Плитка «+ Новая схема». */
  | { type: 'newChart' }
  /** Разметка: после загрузки (projectId — изделие новой схемы) или касанием неразмеченного образца. */
  | { type: 'calibrate'; chartId: ChartId; projectId?: ProjectId }
  /** Пункт меню «Мои схемы», «К моим схемам»: всегда главная доска. */
  | { type: 'myCharts' }

/** Запуск открывает последнюю схему сразу; если её нет — доску «Мои схемы». */
export function startView(lastChartId: ChartId | null): View {
  return lastChartId === null ? { screen: 'board' } : { screen: 'work' }
}

/** Доска, которая видна на этом экране или куда с него вернёт «←». */
export function boardOf(view: View): BoardScreen {
  if (view.screen === 'board' || view.screen === 'project') return view
  return view.screen === 'work' ? { screen: 'board' } : view.back
}

export function navigate(view: View, action: NavAction): View {
  switch (action.type) {
    case 'openProject':
      return { screen: 'project', projectId: action.projectId }
    case 'openChart':
      return { screen: 'work' }
    case 'up':
      if (view.screen === 'project') return { screen: 'board' }
      return view.screen === 'new' || view.screen === 'calibrate' ? view.back : view
    case 'newChart':
      return { screen: 'new', back: boardOf(view) }
    case 'calibrate': {
      // Пришли с доски изделия, а схему положили в другое — «←» ведёт на доску того, куда положили.
      const back = boardOf(view)
      const moved = view.screen === 'new' && back.screen === 'project' && action.projectId !== undefined
      return { screen: 'calibrate', chartId: action.chartId, back: moved ? { screen: 'project', projectId: action.projectId! } : back }
    }
    case 'myCharts':
      return { screen: 'board' }
  }
}
