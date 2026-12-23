// Экраны приложения и выбор экрана при запуске.

export type View = 'work' | 'board'

/** Запуск открывает последнюю схему сразу; если её нет — доску «Мои схемы». */
export function startView(lastChartId: string | null): View {
  return lastChartId === null ? 'board' : 'work'
}
